import type { Fence, FittedDoor, FittedSign, Massing, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { gridPoint, toGrid } from "./grid";
import { onFace, onWall, slab, unit, type Face, type Span } from "./scarrittKit";
import type { Plan } from "./wallBands";

// Parts shared by the two Aertson towers at 21st Avenue South and Broadway (fitKimptonAertson.ts, fitAertsonMidtown.ts): fitted windows on flat
// stucco walls, hung balconies, French balconies, parapets and condenser fields. N is +u, E is +w.

export const r2 = (n: number): number => Math.round(n * 100) / 100;
export const walled = (s: Slab, facade: string): Slab => ({ ...s, facade });
/** Path along a wall with outside on its left, as wall bands need it. */
export const facePath = (face: Face, at: number, [a, b]: Span): Plan =>
  face === "S" ? [[at, b], [at, a]] : face === "N" ? [[at, a], [at, b]] : face === "E" ? [[b, at], [a, at]] : [[a, at], [b, at]];
const alongW = (face: Face): boolean => face === "N" || face === "S";
const out = (face: Face): 1 | -1 => (face === "N" || face === "E" ? 1 : -1);
/** Storey heights: n values from the first, a pitch apart. */
export const storeys = (first: number, n: number, pitch: number): number[] => Array.from({ length: n }, (_, i) => r2(first + i * pitch));
/** Spans of one width around their middles. */
export const about = (width: number, ...centers: number[]): Span[] => centers.map((c) => [c - width / 2, c + width / 2]);

const MIX: WallBand["glass"][] = [["smoke", "night", "smoke"], ["smoke", "teal", "night", "smoke"], ["night", "smoke", "seagreen"]];
export type Look = Partial<Omit<WallBand, "path" | "y" | "h" | "bays">>;
/** Windows between c0 and c1 on every sill height. Equal ones share a band; the glass tints shift from window to window. */
export function windows(face: Face, at: number, spans: readonly Span[], y: number[], h: number, look: Look = {}): WallBand[] {
  const groups = new Map<string, Span[]>();
  spans.forEach((s, i) => { const k = `${(s[1] - s[0]).toFixed(2)}|${i % MIX.length}`; groups.set(k, [...(groups.get(k) ?? []), s]); });
  return [...groups].map(([k, g]): WallBand => {
    const width = Number(k.split("|")[0]), a = r2(Math.min(...g.map((s) => s[0])) - 0.5), b = r2(Math.max(...g.map((s) => s[1])) + 0.5), mid = (a + b) / 2, sign = face === "N" || face === "W" ? 1 : -1;
    return { path: facePath(face, at, [a, b]), y: y.map(r2), h, glass: MIX[Number(k.split("|")[1])]!, calm: 0.6, frame: "iron", pitch: width > 1.2 ? width / 2 : width, rails: [h * 0.28],
      bays: { width, every: b - a, at: g.map((s) => r2(sign * ((s[0] + s[1]) / 2 - mid))) }, ...look };
  });
}
/** Unbroken glazing from c0 to c1. */
export const curtain = (face: Face, at: number, c: Span, y: number[], h: number, lights: number, look: Look = {}): WallBand =>
  ({ path: facePath(face, at, c), y: y.map(r2), h, glass: ["smoke", "smoke", "night", "smoke", "seagreen"], calm: 0.6, frame: "iron", pitch: (c[1] - c[0]) / lights, ...look });

const pt = (face: Face, at: number, front: number, c: number): [number, number] => (alongW(face) ? [at + out(face) * front, c] : [c, at + out(face) * front]);
/** Balconies one over the other: a floor slab `deep` in front of the wall and a rail round its three free sides. floors are the walking heights. */
export function balconies(face: Face, at: number, [a, b]: Span, floors: readonly number[], deep: number, tone: SlabTone, rail: { tone?: SlabTone; pitch?: number; thick?: number; height?: number } = {}): { slabs: Slab[]; fences: Fence[] } {
  const thick = rail.thick ?? 0.24;
  return { slabs: floors.map((y) => onFace(face, at, [a, b], r2(y - thick), thick, deep, tone)),
    fences: floors.map((y) => ({ points: [pt(face, at, 0.05, a + 0.06), pt(face, at, deep - 0.06, a + 0.06), pt(face, at, deep - 0.06, b - 0.06), pt(face, at, 0.05, b - 0.06)], y: r2(y), height: rail.height ?? 1.05, pitch: rail.pitch ?? 0.3, tone: rail.tone ?? "iron" })) };
}
/** French balcony: a rail close to the wall in front of a tall window. */
export const juliets = (face: Face, at: number, spans: readonly Span[], sills: readonly number[], tone: SlabTone = "iron"): Fence[] =>
  spans.flatMap(([a, b]) => sills.map((y): Fence => ({ points: [pt(face, at, 0.02, a), pt(face, at, 0.2, a), pt(face, at, 0.2, b), pt(face, at, 0.02, b)], y: r2(y), height: 1, pitch: 0.24, tone })));

/** Parapet inside the edge of a flat roof. */
export const rim = (u: Span, w: Span, y: number, h: number, facade: string, cap: SlabTone, sides = "NSEW", thick = 0.3): Slab[] =>
  ([["N", u[1], w], ["S", u[0], w], ["E", w[1], u], ["W", w[0], u]] as [Face, number, Span][]).filter(([f]) => sides.includes(f)).flatMap(([f, at, c]) => [walled(onFace(f, at, c, y - 0.3, h + 0.3, 0.01, "stone", thick), facade), onFace(f, at, c, y + h, 0.1, 0.06, cap, thick + 0.06)]);
/** Rows of condensers standing on the roof. */
export const condensers = (us: readonly number[], ws: readonly number[], y: number): Slab[] => [
  slab([us[0]! - 0.6, us.at(-1)! + 0.6], [ws[0]! - 0.6, ws.at(-1)! + 0.6], y, 0.1, "recPole"), ...us.flatMap((u) => ws.flatMap((w) => [unit(u, w, y + 0.1, 0.85, 0.85, 0.95, "bakerMetal"), unit(u, w, y + 1.05, 0.55, 0.55, 0.03, "aertsonDark")]))];
/** Evenly spaced values from a to b. */
export const every = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => r2(n > 1 ? a + ((b - a) * i) / (n - 1) : a));
/** Wall lantern. */
export const lantern = (face: Face, at: number, c: number, y: number, h = 0.7): Slab[] => [onFace(face, at, [c - 0.11, c + 0.11], y, h, 0.18, "festoon"), onFace(face, at, [c - 0.14, c + 0.14], y + h, 0.08, 0.22, "iron"), onFace(face, at, [c - 0.14, c + 0.14], y - 0.08, 0.08, 0.22, "iron")];
export const sign = (face: Face, at: number, c: number, y0: number, width: number, height: number, text: string, bg: string, fg: string, more: Partial<FittedSign> = {}): FittedSign => ({ ...onWall(face, at, c), y0, width, height, text, bg, fg, ...more });
export const entry = (face: Face, at: number, c: number, y: number, width: number, height: number, more: Partial<FittedDoor> = {}): FittedDoor => ({ ...onWall(face, at, c), y, width, height, glazed: true, ...more });
export const post = (u: number, w: number, y0: number, y1: number, radius: number, tone: SlabTone): Tube => ({ from: [u, w, y0], to: [u, w, y1], radius, tone });

/** The same parts drawn in another grid: everything keeps its place on the ground and turns by the angle between the two. */
export function fromGrid(part: Partial<Massing>, from: number, to: number): Partial<Massing> {
  const turn = from - to, at = (u: number, w: number): [number, number] => { const [x, z] = gridPoint(from, u, w), [a, b] = toGrid(to, x, z); return [r2(a), r2(b)]; };
  const ring = (points: [number, number][]): [number, number][] => points.map(([u, w]) => at(u, w));
  const boxed = <T extends { u: Span; w: Span; turn?: number }>(s: T): T => {
    const du = (s.u[1] - s.u[0]) / 2, dw = (s.w[1] - s.w[0]) / 2, [u, w] = at((s.u[0] + s.u[1]) / 2, (s.w[0] + s.w[1]) / 2);
    return { ...s, u: [u - du, u + du], w: [w - dw, w + dw], turn: (s.turn ?? 0) + turn };
  };
  const spot = <T extends { u: number; w: number }>(s: T): T => { const [u, w] = at(s.u, s.w); return { ...s, u, w }; };
  const facing = <T extends { u: number; w: number; turn?: number }>(s: T): T => ({ ...spot(s), turn: (s.turn ?? 0) + turn });
  const line = <T extends { points: [number, number][] }>(s: T): T => ({ ...s, points: ring(s.points) });
  const lifted = ([u, w, y]: [number, number, number]): [number, number, number] => [...at(u, w), y];
  const volume = (v: Volume): Volume => {
    if (!v.outline) return boxed(v);
    const outline = ring(v.outline), us = outline.map((p) => p[0]), ws = outline.map((p) => p[1]);
    return { ...v, outline, u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)] };
  };
  return {
    ...(part.volumes && { volumes: part.volumes.map(volume) }), ...(part.slabs && { slabs: part.slabs.map(boxed) }), ...(part.fences && { fences: part.fences.map(line) }), ...(part.pavements && { pavements: part.pavements.map(line) }),
    ...(part.wallBands && { wallBands: part.wallBands.map((b) => ({ ...b, path: ring(b.path) })) }), ...(part.tubes && { tubes: part.tubes.map((t) => ({ ...t, from: lifted(t.from), to: lifted(t.to) })) }), ...(part.beams && { beams: part.beams.map((t) => ({ ...t, from: lifted(t.from), to: lifted(t.to) })) }),
    ...(part.signs && { signs: part.signs.map(facing) }), ...(part.featureWindows && { featureWindows: part.featureWindows.map(facing) }), ...(part.doors && { doors: part.doors.map(facing) }), ...(part.patioTables && { patioTables: part.patioTables.map(spot) }), ...(part.plants && { plants: part.plants.map((p) => ("points" in p ? line(p) : spot(p))) }),
  };
}
