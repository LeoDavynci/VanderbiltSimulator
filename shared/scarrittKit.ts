import type { ArchHood, FeatureWindow, FittedDoor, FittedSign, GroundPaint, Massing, Pavement, PavementTone, ParapetGable, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";

// Parts shared by the collegiate Gothic buildings around Scarritt Place: ledge stone halls with slate gables behind coped parapets, limestone
// mullioned windows, stepped buttresses and low lawn walls. Grid: u runs north, w east. Used by fitScarritt.ts and offcampus/scarritt.ts.

export type Span = [number, number];
/** Which way a wall looks: N is +u, E is +w. */
export type Face = "N" | "S" | "E" | "W";
export type Wall = "stone_scarritt" | "stone_archives";

const TONE: Record<Wall, SlabTone> = { stone_scarritt: "scarrittStone", stone_archives: "archivesStone" };
const TRIM: SlabTone = "limestone";
const alongW = (face: Face): boolean => face === "N" || face === "S";
const out = (face: Face): 1 | -1 => (face === "N" || face === "E" ? 1 : -1);
/** Place on a wall: `at` is the wall line, c runs along it. */
export const onWall = (face: Face, at: number, c: number) => ({ ...(alongW(face) ? { u: at, w: c } : { u: c, w: at, axis: "w" as const }), ...(out(face) < 0 ? { flip: true } : {}) });

export const slab = (u: Span, w: Span, y0: number, h: number, tone: SlabTone, more: Partial<Slab> = {}): Slab => ({ u, w, y0, h, tone, ...more });
/** A box from its middle and size. */
export const unit = (u: number, w: number, y0: number, du: number, dw: number, h: number, tone: SlabTone, turn?: number): Slab =>
  slab([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], y0, h, tone, turn ? { turn } : {});
/** A box against a wall: c0 to c1 along it, from `back` inside to `front` in front of it. */
export const onFace = (face: Face, at: number, [c0, c1]: Span, y0: number, h: number, front: number, tone: SlabTone = TRIM, back = 0.05): Slab => {
  const deep: Span = out(face) > 0 ? [at - back, at + front] : [at - front, at + back];
  return alongW(face) ? slab(deep, [c0, c1], y0, h, tone) : slab([c0, c1], deep, y0, h, tone);
};

/** Slate roofed hall. The ridge runs the long way unless said otherwise. */
export const hall = (u: Span, w: Span, eave: number, ridge: number, more: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, ridge, ridgeAlong: u[1] - u[0] > w[1] - w[0] ? "u" : "w", roof: "gable", roofColor: "scarrittSlate", bands: [], gableTrim: 0.18, ...more });
export const block = (u: Span, w: Span, eave: number, more: Partial<Volume> = {}): Volume => ({ u, w, eave, roof: "flat", roofColor: "membrane", bands: [], coping: true, ...more });

/** How far a coped gable stands out from the wall under it: a window that rises into one goes on `at` plus this, with `foot` down to its sill. */
export const PROUD = 0.145;
/** Coped end wall standing above its roof, with square shoulders. eave and rise are the roof's own. */
export const gable = (wall: Wall, face: Face, at: number, center: number, width: number, eave: number, rise: number, more: Partial<ParapetGable> = {}): ParapetGable =>
  ({ ...onWall(face, at, center), width, eave, rise, above: 0.55, apex: 0.5, kneeler: [0.9, 0.75], tone: TONE[wall], facade: wall, ...more });

/** One row of stone mullioned windows. */
export const row = (face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, columns: number, more: Partial<FeatureWindow> = {}): FeatureWindow[] =>
  centers.map((c) => ({ ...onWall(face, at, c), y, height, width, columns, trimTone: TRIM, trim: 0.17, glazing: "pane", glassTone: "garlandPane", ...more }));
/** Pointed lights under one arch. */
export const lancets = (face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, columns: number, arch: number, more: Partial<FeatureWindow> = {}): FeatureWindow[] =>
  row(face, at, centers, y, height, width, columns, { arch, lancets: true, ...more });
/** Carved limestone panels between two rows of windows. */
export const panels = (face: Face, at: number, centers: readonly number[], y: number, width: number, h: number): Slab[] => centers.map((c) => onFace(face, at, [c - width / 2, c + width / 2], y, h, 0.06));

export const door = (face: Face, at: number, c: number, y: number, width: number, height: number, more: Partial<FittedDoor> = {}): FittedDoor =>
  ({ ...onWall(face, at, c), y, width, height, arch: width * 0.42, pointed: true, paint: "cedar", ...more });

/** Stepped buttress: each stage is [top, how far it stands out], widest first, with a weathered stone cap on every step. */
export const buttress = (wall: Wall, face: Face, at: number, c: number, width: number, stages: readonly [number, number][], foot = -0.5): Slab[] => stages.flatMap(([top, deep], i): Slab[] => {
  const low = i ? stages[i - 1]![0] : foot, span: Span = [c - width / 2, c + width / 2];
  return [{ ...onFace(face, at, span, low, top - low, deep, TONE[wall]), facade: wall }, onFace(face, at, [span[0] - 0.05, span[1] + 0.05], top, 0.16, deep + 0.06), onFace(face, at, span, top + 0.16, 0.16, deep * 0.72)];
});

/** String course round a block, `front` proud of it, as four strips. */
export const course = (u: Span, w: Span, y: number, h = 0.2, front = 0.09, sides = "NSEW", tone: SlabTone = TRIM): Slab[] =>
  ([["N", u[1], w], ["S", u[0], w], ["E", w[1], u], ["W", w[0], u]] as [Face, number, Span][]).filter(([f]) => sides.includes(f)).map(([f, at, [a, b]]) => onFace(f, at, [a - (alongW(f) ? front : 0), b + (alongW(f) ? front : 0)], y, h, front, tone));

/** Square stone chimney with a cap and clay pots. */
export const chimney = (u: number, w: number, y0: number, top: number, du: number, dw: number, tone: SlabTone = "scarrittStone", pots = 2): { slabs: Slab[]; tubes: Tube[] } => ({
  slabs: [unit(u, w, y0, du, dw, top - y0 - 0.2, tone), unit(u, w, top - 0.2, du + 0.24, dw + 0.24, 0.2, TRIM)],
  tubes: Array.from({ length: pots }, (_, i): Tube => {
    const d = (i - (pots - 1) / 2) * 0.55, at: [number, number] = du > dw ? [u + d, w] : [u, w + d];
    return { from: [...at, top], to: [...at, top + 0.45], radius: 0.17, tone: "limestone", mouth: "iron" };
  }),
});

/** Rain pipe with its hopper. */
export const downpipe = (face: Face, at: number, c: number, top: number, tone: SlabTone = "verdigris"): Slab[] => [onFace(face, at, [c - 0.055, c + 0.055], 0, top, 0.13, tone), onFace(face, at, [c - 0.13, c + 0.13], top - 0.3, 0.26, 0.22, tone)];

/** Board fence on the terrain round a yard: thin boards of one height between corner points on the grid lines. */
export const boardFence = (points: [number, number][], h: number): Slab[] => points.slice(1).map(([u, w], i): Slab => {
  const [a, b] = points[i]!;
  return { u: [Math.min(a, u) - 0.05, Math.max(a, u) + 0.05], w: [Math.min(b, w) - 0.05, Math.max(b, w) + 0.05], onGround: true, h, tone: "stripDeck" };
});

/** Low lawn wall of ledge stone under a flat cap, on the terrain: short lengths, so it follows the slope. */
export function lawnWall([u0, w0]: [number, number], [u1, w1]: [number, number], height: number, thick = 0.45, step = 5): Slab[] {
  const n = Math.max(1, Math.round(Math.hypot(u1 - u0, w1 - w0) / step)), at = (t: number): [number, number] => [u0 + (u1 - u0) * t, w0 + (w1 - w0) * t];
  return Array.from({ length: n }, (_, i): Slab => {
    const [a, b] = at(i / n), [c, d] = at((i + 1) / n), half = thick / 2;
    return { u: [Math.min(a, c) - (a === c ? half : 0), Math.max(a, c) + (a === c ? half : 0)], w: [Math.min(b, d) - (b === d ? half : 0), Math.max(b, d) + (b === d ? half : 0)],
      onGround: true, h: height, tone: "scarrittStone", ashlar: true, cap: true, capTone: TRIM };
  });
}

export const pave = (points: [number, number][], tone: Exclude<PavementTone, "deck">): Pavement => ({ points, tone });
export const paved = ([u0, u1]: Span, [w0, w1]: Span, tone: Exclude<PavementTone, "deck"> = "patio"): Pavement => pave([[u0, w0], [u1, w0], [u1, w1], [u0, w1]], tone);

/** A painted board on two black posts, readable from both sides. base is the ground there. */
export const board = (u: number, w: number, turn: number, base: number, sign: { text: string; subtitle?: string; bg: string; fg: string; width: number; height: number; low: number }): { slabs: Slab[]; signs: FittedSign[] } => {
  const { low, width, height, ...words } = sign, a = turn * Math.PI / 180, half = width / 2 + 0.06, post = (s: 1 | -1): Slab => unit(u - s * half * Math.sin(a), w + s * half * Math.cos(a), base - 0.3, 0.08, 0.08, low + height + 0.45, "iron", turn);
  return { slabs: [post(1), post(-1)], signs: [{ u, w, y0: base + low, width, height, turn, twoSided: true, border: "#1c1c1c", ...words }] };
};

/** Half octagon bay window on a wall: limestone frame round mullioned lights, slate cap edged in green copper. y0 is its sill course. */
export function oriel(face: Face, at: number, c: number, [y0, y1]: Span, width: number, deep: number, light: { y: number; h: number; columns: number }): { volumes: Volume[]; featureWindows: FeatureWindow[]; slabs: Slab[] } {
  const s = out(face), pt = (along: number, front: number): [number, number] => (alongW(face) ? [at + s * front, along] : [along, at + s * front]), h = width / 2, d = deep;
  const outline = [pt(c - h, -0.1), pt(c - h, 0), pt(c - h + d, d), pt(c + h - d, d), pt(c + h, 0), pt(c + h, -0.1)], us = outline.map(([u]) => u), ws = outline.map(([, w]) => w);
  const swing = face === "W" || face === "N" ? 45 : -45, more = { trimTone: TRIM, trim: 0.12, glazing: "pane", y: light.y, height: light.h, transomFraction: 0.5 } as const;
  const side = (e: 1 | -1): FeatureWindow => { const [u, w] = pt(c + e * (h - d / 2), d / 2); return { ...onWall(face, at, c), u, w, turn: e * swing, width: d * 0.95, columns: 1, ...more }; };
  return {
    volumes: [{ u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], outline, y0, eave: y1, roof: "flat", bands: [], solidWall: "stone", turretRoof: [[0.12, 1.06, "verdigris"], [0.55, 0.72, "scarrittSlate"], [0.66, 0.6, "verdigris"]] }],
    featureWindows: [{ ...onWall(face, at + s * d, c), width: width - 2 * d - 0.1, columns: light.columns, ...more }, side(1), side(-1)],
    slabs: [onFace(face, at, [c - h, c + h], y0 - 0.22, 0.22, d * 0.8), onFace(face, at, [c - h + 0.4, c + h - 0.4], y0 - 0.42, 0.2, d * 0.45)],
  };
}

/** Open pointed arch through a wall that runs under an upper storey: the stone face with its hole, from y up to the storey over it. */
export const archway = (face: Face, at: number, c: number, y: number, width: number, height: number, soffit: number): ArchHood =>
  ({ ...onWall(face, at, c), y, width, height, pointed: true, frameTone: "scarrittStone", opening: { width: 2.3, spring: 1.75, height: 3.05, orders: 2, step: 0.16, depthStep: 0.1, soffit, soffitTone: "limestone" } });


/** Asphalt parking lot with the stall lines of its rows: each row is its span across the bays, the first line, the pitch and the number of lines. dir says which way the row runs. */
export const lot = (points: [number, number][], rows: { across: Span; from: number; pitch: number; lines: number; dir: "u" | "w" }[]): GroundPaint[] => [
  { tone: "slate", layer: 0, paved: true, points },
  ...rows.flatMap(({ across: [a, b], from, pitch, lines, dir }) => Array.from({ length: lines }, (_, i): GroundPaint => {
    const c = from + i * pitch, l: Span = [Math.min(c, c + 0.12 * Math.sign(pitch)), Math.max(c, c + 0.12 * Math.sign(pitch))], [u, w]: [Span, Span] = dir === "u" ? [l, [a, b]] : [[a, b], l];
    return { tone: "recLine", layer: 1, points: [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]] };
  })),
];

/** Everything a Scarritt massing has in common: no plinth, real windows and closed eaves. */
export const scarritt = (grid: number, more: Omit<Massing, "grid">): Massing => ({ grid, baseH: 0, closedEaves: true, modeledWindows: true, ...more });
