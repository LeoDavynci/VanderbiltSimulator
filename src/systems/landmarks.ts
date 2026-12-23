import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { addCampusLandmarks, allLandmarks, LANDMARKS } from "../ui/landmarks";
import type { BuildingJson } from "../world/buildings";

type Pt = readonly [number, number];

/** Distance in meters from (x, z) to a polygon footprint. 0 when inside. */
export function distToFootprint(x: number, z: number, poly: readonly Pt[]): number {
  let inside = false;
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j]!, b = poly[i]!, ax = a[0], az = a[1], bx = b[0], bz = b[1]; // indexed reads: array destructuring allocated an iterator per call
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return inside ? 0 : best;
}

/** Ids of undiscovered landmarks whose building is within radius of (x, z). */
export function landmarksInRange(
  x: number, z: number, radius: number, footprints: ReadonlyMap<string, readonly Pt[]>, found: ReadonlySet<string>,
): string[] {
  return allLandmarks().filter((l) => {
    const fp = footprints.get(l.id);
    return fp && !found.has(l.id) && distToFootprint(x, z, fp) <= radius;
  }).map((l) => l.id);
}

// Emits landmarkFound the first time the player walks near a named building. Menus persists the discovery.
export class LandmarkDiscovery implements System {
  private footprints = new Map<string, readonly Pt[]>();
  private heroes = new Map<string, readonly Pt[]>();
  private found: Set<string>;
  private names = new Set<string>(); // OSM names of the found places, for the map
  private timer = 0;

  constructor(private events: EventBus, discovered: readonly string[], private pos: () => { x: number; z: number }) {
    this.found = new Set(discovered);
  }

  /** Call once building data arrives. Landmarks with no matching OSM name are skipped with a warning. */
  setBuildings(buildings: readonly BuildingJson[]): void {
    addCampusLandmarks(buildings);
    for (const l of allLandmarks()) {
      const b = buildings.find((x) => x.id === l.id || x.name === l.osmName);
      if (b) { this.footprints.set(l.id, b.footprint); if (LANDMARKS.includes(l)) this.heroes.set(l.id, b.footprint); }
      else console.warn(`landmark ${l.id}: no OSM building named "${l.osmName}"`);
    }
    this.restore([...this.found]);
  }

  /** Replace what has been found, when the map data or an account's progress arrives. */
  restore(ids: readonly string[]): void {
    this.found = new Set(ids);
    this.names = new Set(allLandmarks().filter((l) => this.found.has(l.id)).map((l) => l.osmName));
  }

  /** Footprints of the hero landmarks that matched a building: the speedrun and the hunt use only these, not every named building. */
  get targets(): ReadonlyMap<string, readonly Pt[]> { return this.heroes; }

  buildingName(id:string):string|undefined{return allLandmarks().find(l=>l.id===id)?.osmName}

  nearby():string[]{
    const {x,z}=this.pos();
    return allLandmarks().filter(l=>{
      const fp=this.footprints.get(l.id);
      return fp&&distToFootprint(x,z,fp)<=CONFIG.ui.discoverRadiusM;
    }).map(l=>l.osmName);
  }

  isFound(id: string): boolean { return this.found.has(id); }

  /** Has the player found the place with this OSM building name? */
  knows(osmName: string): boolean { return this.names.has(osmName); }

  /** How many of the places in the loaded map have been found. */
  progress(): { found: number; total: number } {
    return { found: [...this.footprints.keys()].filter((id) => this.found.has(id)).length, total: this.footprints.size };
  }

  update(dt: number): void {
    if ((this.timer -= dt) > 0 || this.footprints.size === 0) return;
    this.timer = CONFIG.ui.discoverCheckSec;
    const { x, z } = this.pos();
    for (const id of landmarksInRange(x, z, CONFIG.ui.discoverRadiusM, this.footprints, this.found)) {
      this.found.add(id);
      const l = allLandmarks().find((m) => m.id === id)!;
      this.names.add(l.osmName);
      this.events.emit("landmarkFound", { id, name: l.name });
    }
  }
}
