import type { FeatureWindow, FittedBeam, Slab, SlabTone } from "./buildingSpecs";

// Shared parts of the utility cluster behind Sarratt: Power House, the plant west of it with its switchyard, and Bryan Building.
// All three use one grid so shared parts line up. Heights are above each building's own base (terrain bins: 0.28, 0.43 and 1.72 m).
// Plan positions were traced from the October 2025 top views (data/reference/power-house, plant-west, bryan-building), good to about 0.5 m.
export const PLANT_GRID = 60;

// Fixed fence runs and sliding leaves share their jambs in the plant grid.
export const plantGates = {
  drive: { u: -275.1, start: 167.1, end: 170.95, slide: 1 },
  walk: { u: -275.1, start: 174.8, end: 176.1, slide: -1 },
  east: { u: -180.5, start: 222, end: 226, slide: -1 },
} as const;
export const plantFence = { height: 2.85, pitch: 0.16 };

type Span = [number, number];
type Spot = [u: number, w: number, y: number];

export const box = (u: Span, w: Span, y0: number, y1: number, tone: SlabTone): Slab => ({ u, w, y0, h: y1 - y0, tone });

/** Thin panel or wall skin in one of the wall kinds. Four sides, no top. */
export const skin = (u: Span, w: Span, y0: number, y1: number, facade: string): Slab => ({ u, w, y0, h: y1 - y0, facade });

/** Raised roof edge around a box. */
export function rim(u: Span, w: Span, y: number, tone: SlabTone = "recWhite", h = 0.4, t = 0.3): Slab[] {
  return [
    box(u, [w[0], w[0] + t], y, y + h, tone), box(u, [w[1] - t, w[1]], y, y + h, tone),
    box([u[0], u[0] + t], [w[0] + t, w[1] - t], y, y + h, tone), box([u[1] - t, u[1]], [w[0] + t, w[1] - t], y, y + h, tone),
  ];
}

export const bar = (from: Spot, to: Spot, tone: SlabTone, size = 0.14): FittedBeam => ({ from, to, width: size, depth: size, tone });

/** Rooftop unit: a pale box centred on (u, w) with a dark fan deck on top. */
export const unit = (u: number, w: number, y: number, du: number, dw: number, h = 1.1): Slab[] => [
  box([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], y, y + h, "recUnit"),
  box([u - du * 0.36, u + du * 0.36], [w - dw * 0.38, w + dw * 0.38], y + h, y + h + 0.08, "recSlot"),
];

/** Solid board fence on the grid: a skin of upright boards with a rail on top. */
export function boards(u: Span, w: Span, y0: number, y1: number, facade: string, tone: SlabTone): Slab[] {
  return [skin(u, w, y0, y1, facade), box([u[0] - 0.04, u[1] + 0.04], [w[0] - 0.04, w[1] + 0.04], y1, y1 + 0.1, tone)];
}

/** Open steel stair: one sloped tread run and two handrails. */
export function steelStair(from: Spot, to: Spot, width: number, tone: SlabTone): FittedBeam[] {
  const alongU = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]);
  const side = ([u, w, y]: Spot, s: number, up: number): Spot => alongU ? [u, w + s * width / 2, y + up] : [u + s * width / 2, w, y + up];
  return [
    { from, to, width, depth: 0.18, tone },
    ...[-1, 1].flatMap((s) => [
      bar(side(from, s, 1), side(to, s, 1), tone, 0.07),
      ...[from, to].map((end) => bar(side(end, s, 0), side(end, s, 1), tone, 0.07)),
    ]),
  ];
}

/** Zigzag bracing between two heights along a straight run. */
export function truss(a: [number, number], b: [number, number], low: number, high: number, bays: number, tone: SlabTone, size = 0.16): FittedBeam[] {
  const at = (t: number, y: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y];
  return [
    bar(at(0, low), at(1, low), tone, size), bar(at(0, high), at(1, high), tone, size),
    ...Array.from({ length: bays }, (_, i) => bar(at(i / bays, i % 2 ? high : low), at((i + 1) / bays, i % 2 ? low : high), tone, size * 0.8)),
  ];
}

export const plainWindow = (at: Pick<FeatureWindow, "u" | "w" | "axis" | "flip">, y: number, width: number, height: number, trimTone: SlabTone = "recIron"): FeatureWindow =>
  ({ ...at, y, width, height, columns: 1, trim: 0.08, depth: 0.05, trimTone, glassTone: "blairGlass" });
