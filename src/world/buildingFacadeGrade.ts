import { TERRAIN_SPACING } from "../../shared/world";
import { toGrid } from "../../shared/grid";
import type { Massing } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { signedArea, tri, vert, type MeshData, type Pt, type RoofSlope, type V } from "./buildingGeometry";
import type { BuildingEntrance } from "./buildingEntrances";
import { doorOpening, openingStation, overlapsHeight, type FacadeOpening } from "./buildingFacadeOpenings";
import { pointInRing } from "./buildingParts";

const F = CONFIG.facade;

/** The rendered terrain uses two planes per grid cell, split from (1, 0) to (0, 1). */
export function terrainSurfaceAt(heightAt: HeightAt, x: number, z: number): number {
  const step = TERRAIN_SPACING;
  const x0 = Math.floor(x / step) * step, z0 = Math.floor(z / step) * step;
  const u = (x - x0) / step, v = (z - z0) / step;
  const a = heightAt(x0 + step, z0), b = heightAt(x0, z0 + step);
  if (u + v <= 1) return (1 - u - v) * heightAt(x0, z0) + u * a + v * b;
  return (u + v - 1) * heightAt(x0 + step, z0 + step) + (1 - v) * a + (1 - u) * b;
}

/** Include the ends and every point where a line crosses a terrain triangle edge. */
export function* terrainStations(a: Pt, b: Pt): Iterable<number> {
  yield 0;
  yield 0.5;
  yield 1;
  const step = TERRAIN_SPACING;
  for (const [start, end] of [[a[0], b[0]], [a[1], b[1]], [a[0] + a[1], b[0] + b[1]]] as const) {
    for (let i = Math.floor(Math.min(start, end) / step) + 1; i * step < Math.max(start, end); i++) {
      yield (i * step - start) / (end - start);
    }
  }
}

/** The foundation follows terrain, founded courtyard surfaces and opt-in walkable decks. */
export function facadeGround(mass: Massing | undefined, baseY: number, heightAt: HeightAt): HeightAt {
  const decks = mass?.slabs?.filter((slab) => slab.facadeGrade && slab.y0 !== undefined) ?? [];
  const courtSurfaces = mass?.pavements?.filter((surface) => surface.foundation === true) ?? [];
  return (x, z) => {
    const ground = terrainSurfaceAt(heightAt, x, z);
    let high = Number.isFinite(ground) ? ground : baseY;
    if (decks.length || courtSurfaces.length) {
      const [u, w] = toGrid(mass!.grid, x, z);
      for (const deck of decks) {
        if (u >= deck.u[0] && u <= deck.u[1] && w >= deck.w[0] && w <= deck.w[1]) {
          high = Math.max(high, baseY + deck.y0! + deck.h);
        }
      }
      for (const surface of courtSurfaces) {
        if (pointInRing(u, w, surface.points)) high = Math.max(high, baseY + surface.y);
      }
    }
    return high;
  };
}

export interface PaintedWindow { w: number; h: number; sill: number; style?: string }
// A fitted wall may replace a whole elevation, or supply its own glazing
// while still using the normal grade, door and corner exclusion tests.
export type FittedWall = boolean | ((opening: FacadeOpening) => void);
interface SitedFacade {
  start: number;
  bottom: number;
  top: number;
  floors: number;
  bayWidth: number;
  groundAt: HeightAt;
  foundation: readonly number[];
  entrances: readonly BuildingEntrance[];
  window: PaintedWindow;
  groundWindow?: PaintedWindow; // window of the lowest storey, when it differs and is recorded for modeling
  groundWindows?: MeshData; // wall mesh for the lowest storey only, with its own tile (per-floor override)
  blank?: { upper: MeshData; ground: MeshData }; // windowless tiles for blocked bays and below grade, instead of the flat foundation colour
  panels?: readonly FacadeOpening[];
  blocked?: (opening: FacadeOpening) => boolean;
  recordWindow?: (opening: FacadeOpening, row: number) => void;
  fittedWall?: (a: Pt, b: Pt, normal: V) => FittedWall;
  hole?: boolean;
  slope?: RoofSlope;
}

interface Band { bottom: number; floor: number; raised: boolean }

/** Keep the upper storeys aligned. Shorten or omit the lowest affected row, with a solid wall beneath it. */
export function windowBand(start: number, top: number, floors: number, grade: number, sill: number): Band {
  const step = (top - start) / floors;
  const minimum = Math.min(F.minWindowBand, step);
  const floor = Math.min(floors, Math.max(0, Math.ceil((grade - start + minimum * (1 - sill)) / step) - 1));
  const level = start + floor * step;
  const bottom = Math.max(level, Math.min(top, (grade - (level + step) * sill) / (1 - sill)));
  return { bottom, floor, raised: bottom > level };
}

/** Wall UVs stay in whole bays, including a full tile for a raised lowest row. */
export function addSitedWalls(windows: MeshData, foundation: MeshData, ring: readonly Pt[], f: SitedFacade): void {
  const winding = (signedArea(ring) > 0 ? 1 : -1) * (f.hole ? -1 : 1);
  const height = (f.top - f.start) / f.floors;
  const doorFrames = f.entrances.map(doorOpening);
  let u = 0;
  for (let edge = 0; edge < ring.length; edge++) {
    const a = ring[edge]!, b = ring[(edge + 1) % ring.length]!;
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < 1e-6) continue;
    const nx = winding * dz / length, nz = -winding * dx / length;
    const normal: V = [nx, 0, nz];
    const fitted = f.fittedWall?.(a, b, normal);
    if (fitted === true) continue;
    const bays = Math.max(1, Math.round(length / f.bayWidth));
    const at = (t: number): Pt => [a[0] + t * dx / bays, a[1] + t * dz / bays];
    const project = (opening: FacadeOpening, clearance?: number) =>
      openingStation(opening, a, dx / length, dz / length, nx, nz, clearance);
    const doors = doorFrames.flatMap((door) => {
      const along = project(door, CONFIG.entrances.siting.alignment);
      return along === undefined ? [] : [{ along, opening: door }];
    });
    const panels = (f.panels ?? []).flatMap((panel) => {
      const along = project(panel);
      return along === undefined ? [] : [{ along, opening: panel }];
    });
    const quad = (mesh: MeshData, left: number, right: number, y0: number, y1: number,
      v0: number, v1: number, color?: readonly number[]): void => {
      if (fitted || y0 >= y1) return;
      const p = at(left), q = at(right);
      const vertAt = (point: Pt, y: number, ux: number, v: number) => {
        const [x, z] = point;
        const offset = (f.slope?.offset(x, z) ?? 0) * Math.max(0, (y - f.start) / (f.top - f.start));
        return vert(mesh, [x, y + offset, z], normal, [u + ux, v], color);
      };
      const i = vertAt(p, y0, left, v0), j = vertAt(q, y0, right, v0);
      const k = vertAt(q, y1, right, v1), l = vertAt(p, y1, left, v1);
      tri(mesh, i, j, k, normal);
      tri(mesh, i, k, l, normal);
    };
    const layout = (bay: number): Band => {
      const p = at(bay), q = at(bay + 1);
      const outward: Pt = [nx * F.gradeProbe, nz * F.gradeProbe];
      let high = -Infinity;
      for (const offset of [[0, 0], outward] as const) {
        const from: Pt = [p[0] + offset[0], p[1] + offset[1]], to: Pt = [q[0] + offset[0], q[1] + offset[1]];
        for (const t of terrainStations(from, to)) {
          high = Math.max(high, f.groundAt(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t));
        }
      }
      const center = (bay + 0.5) * length / bays;
      const halfWindow = (f.window.w / F.bayWidth) * length / bays / 2 + CONFIG.entrances.siting.jambMargin;
      const sill = f.window.sill / F.floorHeight - F.windowTrimFraction;
      const obstruction = doors.reduce((top, door) => Math.abs(center - door.along) < halfWindow + door.opening.width / 2 ? Math.max(top, door.opening.y + door.opening.height) : top, -Infinity);
      const sag = Math.min(0, f.slope?.offset(...p) ?? 0, f.slope?.offset(...q) ?? 0);
      const grade = high + F.gradeClearance - sag;
      const band = windowBand(f.start, f.top, f.floors, grade, sill);
      if (band.floor === f.floors) return band;
      const ceiling = f.start + (band.floor + 1) * height;
      if (obstruction <= band.bottom + (ceiling - band.bottom) * sill) return band;
      // Allow a full tile above a door when it still fits, including over a raised threshold.
      return windowBand(f.start, f.top, f.floors, Math.max(grade, obstruction), sill);
    };
    const draw = (left: number, right: number, band: Band) => {
      const { bottom, floor, raised } = band;
      if (f.blank) { // stone only up to the first floor line: a bay raised over a high door stays brick above it
        const line = Math.min(bottom, f.start + height), v = (y: number) => (y - f.start) / height;
        quad(f.blank.ground, left, right, f.bottom, line, v(f.bottom), v(line));
        quad(f.blank.upper, left, right, line, bottom, v(line), v(bottom));
      } else quad(foundation, left, right, f.bottom, bottom, 0, 0, f.foundation);
      const begin = left * length / bays, end = right * length / bays;
      const candidates = [...doors, ...panels].filter(({ along, opening }) =>
        along + opening.width / 2 > begin && along - opening.width / 2 < end);
      if (fitted || candidates.length || f.blocked || f.recordWindow) {
        const cells: { bay: number; row: number; y0: number; y1: number; hidden: boolean }[] = [];
        for (let bay = left; bay < right; bay++) for (let row = floor; row < f.floors; row++) {
          const y0 = row === floor ? bottom : f.start + row * height;
          const y1 = f.start + (row + 1) * height;
          const center = (bay + 0.5) * length / bays;
          const win = row === 0 && f.groundWindow ? f.groundWindow : f.window;
          const w = (win.w / F.bayWidth + 2 * F.windowTrimFraction) * length / bays;
          const trim = F.windowTrimFraction * (y1 - y0);
          const lo = y0 + (y1 - y0) * win.sill / F.floorHeight - trim;
          const hi = lo + (y1 - y0) * win.h / F.floorHeight + 2 * trim;
          const [x, z] = at(bay + 0.5);
          const slope = f.slope?.offset(x, z) ?? 0;
          const sit = (y: number) => y + slope * Math.max(0, (y - f.start) / (f.top - f.start));
          const window = { x, z, nx, nz, y: sit(lo), width: w, height: sit(hi) - sit(lo), style: win.style };
          const hidden = candidates.some(({ along, opening }) => Math.abs(center - along) < (w + opening.width) / 2 &&
            overlapsHeight(opening, window.y, window.y + window.height));
          const blocked = hidden || f.blocked?.(window) === true;
          if (!blocked) {
            f.recordWindow?.(window, row);
            if (fitted) fitted(window);
          }
          if (!fitted && (candidates.length || f.blocked)) cells.push({ bay, row, y0, y1, hidden: blocked });
        }
        if (fitted) return;
        if (cells.some((cell) => cell.hidden)) {
          for (const { bay, row, y0, y1, hidden } of cells) {
            if (hidden && f.blank) quad(row === 0 ? f.blank.ground : f.blank.upper, bay, bay + 1, y0, y1, row, row + 1);
            else if (hidden) quad(foundation, bay, bay + 1, y0, y1, 0, 0, f.foundation);
            else quad(row === 0 && f.groundWindows ? f.groundWindows : windows, bay, bay + 1, y0, y1, row, row + 1);
          }
          return;
        }
      }
      const next = floor + 1, low = f.groundWindows;
      if (raised && floor < f.floors) quad(floor === 0 && low ? low : windows, left, right, bottom, f.start + next * height, floor, next);
      const from = raised ? next : floor, y0 = raised ? f.start + next * height : bottom;
      if (low && from === 0 && f.floors > 1) { // lowest storey on its own tile, the rest on the volume's tile
        quad(low, left, right, y0, f.start + height, 0, 1);
        quad(windows, left, right, f.start + height, f.top, 1, f.floors);
      } else quad(from === 0 && low ? low : windows, left, right, y0, f.top, from, f.floors);
    };
    let left = 0, run = layout(0);
    for (let bay = 1; bay < bays; bay++) {
      const next = layout(bay);
      if (next.floor === run.floor && next.bottom === run.bottom) continue;
      draw(left, bay, run);
      left = bay;
      run = next;
    }
    draw(left, bays, run);
    u += bays;
  }
}
