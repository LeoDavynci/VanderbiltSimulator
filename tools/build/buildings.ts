import { campusName } from "./campusNames";
// OSM buildings -> public/world/buildings.json (local meters, counter-clockwise footprints).
// Run: npm run build:world. Heights come from OSM tags, else lidar estimate if present, else 3 floors at 3.5 m.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { toLocal } from "../../shared/coords";
import { FOOTPRINT_SHIFT } from "../../shared/footprintShift";
import { courtyard, needsShell, SHELL } from "../../shared/shell";
import { gridPoint } from "../../shared/grid";
import { withAdditions } from "./additions";
import { DEMOLISHED, TRIMMED } from "./demolished";

export interface BuildingOut { id: string; name?: string; footprint: [number, number][]; holes?: [number, number][][]; height: number }
type Pt = { lat: number; lon: number };
interface OsmEl { type: string; id: number; tags?: Record<string, string>; geometry?: Pt[]; members?: { role: string; geometry?: Pt[] }[] }

type Ring = [number, number][];
const area2 = (p: Ring) => p.reduce((s, [x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]!; return s + (x * z2 - x2 * z); }, 0);
const toRing = (g: Pt[]): Ring => g.slice(0, -1).map((q) => { const p = toLocal(q); return [+p.x.toFixed(2), +p.z.toFixed(2)] as [number, number]; });
/** The mapped ring without a wing that has been taken down. */
const trimmed = (id: string, ring: Ring): Ring => {
  const t = TRIMMED.get(id);
  if (!t) return ring;
  const add = t.add.map(([u, w]) => gridPoint(t.grid, u, w).map((v) => +v.toFixed(2)) as [number, number]);
  return [...ring.slice(0, t.drop[0]), ...add, ...ring.slice(t.drop[1] + 1)];
};
const ccw = (r: Ring): Ring => (area2(r) < 0 ? [...r].reverse() : r);
const cw = (r: Ring): Ring => (area2(r) > 0 ? [...r].reverse() : r);
const inside = ([x, z]: [number, number], poly: Ring): boolean => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!, [xj, zj] = poly[j]!;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};

// Park buildings the lidar flight read as the trees above them, or that carry no height in OSM. Roof heights from the photos.
const PARK_HEIGHTS: Record<string, number> = {
  "way/130913355": 18.5, // Parthenon
  "way/544658964": 4.8, "way/544658965": 3, // Centennial Art Center and its garden store
  "way/544658963": 6.4, // Centennial Performing Arts Studios
  "way/633664647": 4.6, // Centennial Park Pavilion
  "way/490448839": 5.4, // Park Police Station
  "way/490448840": 4.6, // Croquet Cafe
  "way/469868216": 7.4, // Bandshell
  "way/633663546": 4.2, "way/780393147": 2.8, "way/633809107": 3, // lake gazebo, pump house, bandshell store
};

function heightOf(e: OsmEl, id: string, lidar: Record<string, number>): number {
  const tagH = parseFloat(e.tags?.height ?? "");
  const levels = parseFloat(e.tags?.["building:levels"] ?? "");
  const park = PARK_HEIGHTS[id];
  if (park !== undefined) return park;
  const h = Number.isFinite(tagH) ? tagH : Number.isFinite(levels) ? levels * 3.5 : (lidar[id] ?? 10.5);
  return +h.toFixed(1);
}

// Ways are single footprints. Relations (multipolygons) give one building per outer ring, with courtyard holes.
// shortcut: assumes each outer ring is one closed member way, true for all 20 relations here; join split rings if a new area needs it.
export function osmToBuildings(els: OsmEl[], lidar: Record<string, number> = {}): BuildingOut[] {
  const out: BuildingOut[] = [];
  for (const e of els) {
    if (!e.tags?.building || DEMOLISHED.has(`${e.type}/${e.id}`)) continue;
    if (e.type === "way" && e.geometry && e.geometry.length >= 4) {
      const id = `way/${e.id}`;
      const [dx, dz] = FOOTPRINT_SHIFT[id] ?? [0, 0];
      const footprint = ccw(trimmed(id, toRing(e.geometry))).map(([x, z]): [number, number] => [+(x + dx).toFixed(2), +(z + dz).toFixed(2)]);
      out.push({ id, name: campusName(id, e.tags.name), footprint, height: heightOf(e, id, lidar) });
    } else if (e.type === "relation" && e.members) {
      const outers = e.members.filter((m) => m.role === "outer" && (m.geometry?.length ?? 0) >= 4).map((m) => ccw(toRing(m.geometry!)));
      const inners = e.members.filter((m) => m.role === "inner" && (m.geometry?.length ?? 0) >= 4).map((m) => cw(toRing(m.geometry!)));
      const id = `relation/${e.id}`;
      outers.forEach((fp, i) => {
        const holes = inners.filter((h) => inside(h[0]!, fp));
        let height = heightOf(e, id, lidar);
        // Built after the lidar flight (opening_date), so the lidar sees a cleared site: use a courtyard shell instead of a solid slab.
        if (!holes.length && !e.tags!.height && needsShell(parseInt(e.tags!.opening_date ?? "0", 10), Math.abs(area2(fp)) / 2)) {
          const c = courtyard(fp);
          if (c) { holes.push(c); height = SHELL.height; }
        }
        out.push({ id: outers.length > 1 ? `${id}#${i}` : id, name: e.tags!.name, footprint: fp, ...(holes.length ? { holes } : {}), height });
      });
    }
  }
  return out;
}

if (process.argv[1]?.endsWith("buildings.ts")) {
  const els = withAdditions(JSON.parse(readFileSync("data/osm/campus.json", "utf8")).elements as OsmEl[]);
  const hp = "data/lidar/out/building-heights.json";
  const lidar = existsSync(hp) ? (JSON.parse(readFileSync(hp, "utf8")).heights as Record<string, number>) : {};
  const b = osmToBuildings(els, lidar);
  mkdirSync("public/world", { recursive: true });
  writeFileSync("public/world/buildings.json", JSON.stringify(b));
  console.log(`${b.length} buildings written (${Object.keys(lidar).length ? "with" : "without"} lidar heights)`);
}
