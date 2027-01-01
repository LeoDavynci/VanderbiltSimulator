// Neely Auditorium, the black box theater: one room with seats on four sides of a round thrust stage. There is no detailed floor plan of the
// room, so sizes were measured from one panorama of a public virtual tour (2013) and tied to the outside walls. North (-w) is up.
// Seen: disc and loose steps, seat rows, decks, pipe rails, catwalk, lamps, covered windows. Guessed: both doors, everything behind the
// flats, and the south windows (a mirror of the north ones). The scenery of the show in the picture is left out: plain flats and drapes
// stand there instead. All helpers take grid meters: u runs to the stage, w to the south.
import type { InteriorPlan, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanSign, PlanTube, PlanWall } from "../interiorPlan";

type Color = PlanFixture["color"];
type Range = readonly [number, number];
const black: Color = [0.075, 0.072, 0.07, 1], flat: Color = [0.145, 0.135, 0.125, 1], charcoal: Color = [0.215, 0.195, 0.18, 1], seam: Color = [0.27, 0.245, 0.225, 1];
const steel: Color = [0.29, 0.37, 0.365, 1], pipe: Color = [0.4, 0.47, 0.465, 1], joist: Color = [0.15, 0.18, 0.18, 1], alloy: Color = [0.6, 0.6, 0.58, 1];
const cloth: Color = [0.36, 0.47, 0.49, 1], pan: Color = [0.29, 0.39, 0.41, 1], shell: Color = [0.09, 0.09, 0.1, 1], wood: Color = [0.6, 0.36, 0.18, 1], oldWood: Color = [0.33, 0.18, 0.1, 1];
const carpet: Color = [0.3, 0.275, 0.25, 1], stage: Color = [0.34, 0.205, 0.155, 1], stageEdge: Color = [0.2, 0.12, 0.095, 1], teal: Color = [0.14, 0.36, 0.4, 1];
const bulb: Color = [1, 0.96, 0.86, 1], red: Color = [0.95, 0.1, 0.08, 1];

const PX = 50;
const x = (u: number): number => (u + 80) * PX, y = (w: number): number => (w - 52) * PX;
const at = (u: number, w: number): PlanPoint => [x(u), y(w)];
const at3 = (u: number, w: number, h: number): PlanPoint3 => [x(u), y(w), h];
const steps = (from: number, to: number, pitch: number): number[] => {
  const n = Math.max(1, Math.round((to - from) / pitch));
  return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
};

const fixtures: PlanFixture[] = [], prisms: PlanPrism[] = [], beams: PlanBeam[] = [], tubes: PlanTube[] = [], signs: PlanSign[] = [];

const box = ([u0, u1]: Range, [w0, w1]: Range, low: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): void => {
  const rect: PlanRect = [x(u0), x(u1), y(w0), y(w1)];
  fixtures.push({ rect, y: low, h: top - low, color, surface });
};
/** Something people stand on or bump into. It counts as a step, so the floor checks walk over it and the route tests cover it. */
const block = (points: readonly PlanPoint[], low: number, top: number, color: Color): void => {
  prisms.push({ points, y: low, h: top - low, color, solid: true, tier: true });
};
const slab = ([u0, u1]: Range, [w0, w1]: Range, low: number, top: number, color: Color): void => block([at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)], low, top, color);
/** A platform down to the floor: black below, with its floor covering on top. */
const tier = (u: Range, w: Range, top: number, cover: Color): void => {
  slab(u, w, 0, top - 0.05, black);
  slab(u, w, top - 0.05, top, cover);
};
const tube = (from: PlanPoint3, to: PlanPoint3, radius: number, color: Color, glow?: true): void => { tubes.push({ from, to, radius, color, ...(glow && { glow }) }); };

/** Two pipes on posts along a deck edge. The pipes are square, so they collide and nobody walks or steps over the edge. */
const RAIL = 0.05;
function rail([u0, u1]: Range, [w0, w1]: Range, deck: number): void {
  for (const h of [0.45, 0.95]) slab([u0, u1], [w0, w1], deck + h, deck + h + RAIL, pipe);
  const alongU = u1 - u0 > w1 - w0, u = (u0 + u1) / 2, w = (w0 + w1) / 2;
  for (const a of alongU ? steps(u0 + 0.04, u1 - 0.04, 1.8) : steps(w0 + 0.04, w1 - 0.04, 1.8)) {
    const [pu, pw] = alongU ? [a, w] : [u, a];
    tube(at3(pu, pw, deck - 0.2), at3(pu, pw, deck + 1), 0.032, pipe);
  }
}

/** A tip-up theater seat with its feet on `base`, its middle at (u, w), facing the stage. The sheets of cloth lean back on a black shell. */
type Way = "right" | "bottom" | "top";
function seat(u: number, w: number, base: number, faces: Way): void {
  const s = faces === "top" ? -1 : 1;
  /** Forward and sideways of the seat, in meters, to grid ranges. */
  const place = ([a0, a1]: Range, [b0, b1]: Range): [Range, Range] => faces === "right" ? [[u + a0, u + a1], [w + b0, w + b1]] : [[u + b0, u + b1], s > 0 ? [w + a0, w + a1] : [w - a1, w - a0]];
  const part = (a: Range, b: Range, low: number, top: number, color: Color): void => box(...place(a, b), base + low, base + top, color);
  const point = (a: number, h: number): PlanPoint3 => faces === "right" ? at3(u + a, w, base + h) : at3(u, w + s * a, base + h);
  part([-0.14, 0.25], [-0.23, 0.23], 0.41, 0.46, pan);
  fixtures[fixtures.length - 1]!.seat = { faces, rise: base };
  part([-0.14, 0.23], [-0.22, 0.22], 0.22, 0.41, shell);
  beams.push({ from: point(-0.193, 0.55), to: point(-0.313, 0.91), size: [0.47, 0.06], color: cloth });
  beams.push({ from: point(-0.19, 0.4), to: point(-0.35, 0.88), size: [0.44, 0.03], color: shell });
  for (const b of [-0.265, 0.265]) {
    part([-0.2, 0.12], [b - 0.02, b + 0.02], 0.6, 0.635, shell);
    part([-0.04, 0], [b - 0.013, b + 0.013], 0, 0.6, shell);
  }
}
const SEAT = 0.56;
/** Middles of `n` seats side by side round `middle`. */
const row = (middle: number, n: number): number[] => Array.from({ length: n }, (_, i) => middle + (i - (n - 1) / 2) * SEAT);

// The room, meters. Walls are 0.4 m thick on these lines.
const WEST = -76.6, EAST = -59.4, NORTH = 55.6, SOUTH = 76.1, HALF = 0.2;
const STOREY = 7.55, DECK = 1.6, STAGE = 0.78;
/** Fronts of the west deck and of the side decks, and where the side decks end at the stage. */
const HOUSE = -73.75, BANK = 60.7, GALLERY = 72.2, WINGS = -62.9;

// House seats on low risers, facing the stage. The last row reaches across the aisle.
const HOUSE_W: Range = [61.85, 69.95];
for (const [u, top] of [[[-71.7, -70.8], 0.2], [[-72.75, -71.7], 0.4], [[HOUSE, -72.75], 0.6]] as const) {
  tier(u, HOUSE_W, top, carpet);
  box([u[1], u[1] + 0.02], HOUSE_W, top - 0.07, top - 0.01, alloy);
}
for (const [u, base, n] of [[-70.4, 0, 12], [-71.3, 0.2, 12], [-72.35, 0.4, 12], [-73.35, 0.6, 14]] as const) {
  for (let i = 0; i < n; i++) seat(u, HOUSE_W[1] - 0.33 - i * SEAT, base, "right");
}

// West deck, level with both doors: two rows and a control table.
tier([WEST + HALF, HOUSE], [NORTH + HALF, SOUTH - HALF], DECK, oldWood);
tier([WEST + HALF, -75.1], [62.4, 69.4], 1.9, wood);
box([HOUSE, HOUSE + 0.02], [HOUSE_W[0], GALLERY], DECK - 0.3, DECK, steel);
for (const w of row(65.9, 12)) {
  seat(-74.72, w, DECK, "right");
  seat(-75.95, w, 1.9, "right");
}
box([-74.24, -73.84], [64, 66.4], DECK + 0.7, DECK + 0.75, oldWood, "solid");
box([-74.18, -73.9], [64.5, 65.3], DECK + 0.75, DECK + 0.83, shell);
for (const u of [-74.2, -73.88]) for (const w of [64.05, 66.35]) box([u - 0.02, u + 0.02], [w - 0.02, w + 0.02], DECK, DECK + 0.7, shell);
rail([HOUSE - RAIL, HOUSE], [61.9, GALLERY], DECK);
rail([HOUSE - RAIL, HOUSE], [58.95, BANK], DECK);

// Stair from the pit to the west deck, between the house and the north bank: 8 risers of 0.2 m. Pickets shut it off from the house.
const STAIR_W: Range = [60.75, 61.85], TREAD = 0.28, FOOT = -71.5;
for (let i = 1; i < 8; i++) {
  const nose = FOOT - TREAD * i;
  slab([i === 7 ? HOUSE : nose - TREAD, nose], STAIR_W, 0, 0.2 * i, carpet);
  box([nose, nose + 0.015], STAIR_W, 0.2 * i - 0.05, 0.2 * i - 0.005, alloy);
}
const picket = (u: Range, w: Range, low: number, top: number): void => slab(u, w, low, top, shell);
for (const u of steps(HOUSE + 0.06, FOOT - TREAD, 0.14)) picket([u - 0.012, u + 0.012], [61.86, 61.884], 0, 0.95 + 0.2 * (FOOT - u) / TREAD);
beams.push({ from: at3(HOUSE, 61.872, 0.97 + 0.2 * (FOOT - HOUSE) / TREAD), to: at3(FOOT - TREAD, 61.872, 1.17), size: [0.04, 0.04], color: shell });
for (const w of steps(62, HOUSE_W[1], 0.14)) box([HOUSE + 0.05, HOUSE + 0.07], [w - 0.01, w + 0.01], 0.6, DECK + 0.05, shell);
box([HOUSE + 0.04, HOUSE + 0.08], HOUSE_W, DECK + 0.05, DECK + 0.09, shell);

// North bank: five rows on boards, with half steps in the aisle at each end.
const BANK_ROWS = [[BANK, 0.66], [58.95, 0.94], [58.15, 1.22], [57.35, 1.5], [56.55, 1.78]] as const, AISLE = -72.5;
for (const [k, [front, top]] of BANK_ROWS.entries()) {
  const back = BANK_ROWS[k + 1]?.[0] ?? NORTH + HALF;
  const u: Range = [k === 4 ? AISLE : HOUSE, WINGS];
  if (k) tier(u, [back, front], top, wood);
  else {
    // The front edge hangs over a dark gap, on short posts.
    slab(u, [back, front - 0.3], 0, top - 0.25, black);
    slab(u, [back, front], top - 0.25, top, wood);
  }
  if (k) box(u, [front, front + 0.015], top - 0.06, top - 0.01, alloy);
  if (k && k < 4) for (const aisle of [[HOUSE, AISLE], [-63.9, WINGS]] as const) slab(aisle, [front, front + 0.4], BANK_ROWS[k - 1]![1], top - 0.14, wood);
  for (const u of row(-67.5, 12)) seat(u, back + 0.4, top, "bottom");
}
box([HOUSE, WINGS], [BANK, BANK + 0.02], 0.39, 0.64, steel);
for (const u of steps(-71, -64.2, 3.4)) tube(at3(u, BANK - 0.12, 0), at3(u, BANK - 0.12, 0.41), 0.06, steel);
rail([HOUSE, WINGS], [BANK, BANK + RAIL], 0.66);

// South deck, high enough to stand under its edge, and the two steps up to it from the west deck.
tier([HOUSE, -73.32], [GALLERY, SOUTH - HALF], 1.82, oldWood);
tier([-73.32, -72.9], [GALLERY, SOUTH - HALF], 2.03, oldWood);
slab([-72.9, WINGS], [72.9, SOUTH - HALF], 0, 2, black);
slab([-72.9, WINGS], [GALLERY, SOUTH - HALF], 2, 2.25, wood);
slab([-72.9, WINGS], [74.4, SOUTH - HALF], 2.25, 2.5, wood);
box([HOUSE, WINGS], [GALLERY - 0.02, GALLERY], 2, 2.24, steel);
for (const u of row(-66.7, 12)) {
  seat(u, 74, 2.25, "top");
  seat(u, SOUTH - HALF - 0.4, 2.5, "top");
}
rail([-72.9, WINGS], [GALLERY, GALLERY + RAIL], 2.25);
rail([HOUSE, -72.9], [GALLERY, GALLERY + RAIL], 1.93);
for (const u of [-73.68, -70.2, -66.5]) tube(at3(u, GALLERY - 0.09, 0), at3(u, GALLERY - 0.09, 2.1), 0.06, steel);
for (const h of [0.5, 0.95]) box([-72.9, WINGS], [72.82, 72.86], h, h + 0.04, joist);
for (const u of steps(-71, -65, 2)) tube(at3(u, 72.55, 1.93), at3(u, 72.55, 1.98), 0.09, bulb, true);
// Old boards show round the pit, at the foot of both side decks.
box([FOOT, -63.8], [BANK - 0.3, BANK + 0.3], 0, 0.012, oldWood);
box([-72.9, -63.8], [GALLERY - 0.3, 72.9], 0, 0.012, oldWood);

// The stage: a platform with a round thrust, and two loose units of two treads.
const DISC = { u: -65.3, w: 65.65, r: 3.4 };
const ring = (r: number): PlanPoint[] => Array.from({ length: 32 }, (_, i) => at(DISC.u + r * Math.cos(i * Math.PI / 16), DISC.w + r * Math.sin(i * Math.PI / 16)));
block(ring(DISC.r - 0.15), 0, STAGE - 0.14, black);
block(ring(DISC.r), STAGE - 0.14, STAGE - 0.02, stageEdge);
block(ring(DISC.r), STAGE - 0.02, STAGE, stage);
// 1 cm lower than the disc that lies over it, so the two tops do not flicker.
tier([-63.8, EAST - HALF], [BANK, GALLERY], STAGE - 0.01, stage);
for (const turn of [Math.PI, Math.PI * 235 / 180]) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const tread = (r0: number, r1: number, low: number, top: number, color: Color): void =>
    block(([[r0, -0.6], [r1, -0.6], [r1, 0.6], [r0, 0.6]] as const).map(([r, t]) => at(DISC.u + r * c - t * s, DISC.w + r * s + t * c)), low, top, color);
  for (const [r0, r1, top] of [[3.3, 3.72, 0.52], [3.72, 4.06, 0.26]] as const) {
    tread(r0, r1, 0, top - 0.05, black);
    tread(r0, r1, top - 0.05, top, stage);
  }
}

// Behind it: plain black flats with a way round both sides, drapes on a pipe, and a shut stage door. Tall flats close the dead corners.
const FLATS = -61.8;
const board = (u: Range, w: Range, low: number, top: number): void => box(u, w, low, top, flat, "solid");
board([FLATS - 0.04, FLATS + 0.04], [64.5, 69.3], STAGE - 0.02, 4.9);
board([FLATS - 0.04, FLATS + 0.04], [BANK, 61.8], STAGE - 0.02, 6.2);
board([FLATS - 0.04, FLATS + 0.04], [71.1, GALLERY], STAGE - 0.02, 6.2);
board([WINGS, WINGS + 0.08], [NORTH + HALF, BANK], 0, 6.2);
board([WINGS, WINGS + 0.08], [GALLERY, SOUTH - HALF], 0, 6.2);
board([WINGS + 0.08, EAST - HALF], [BANK - 0.08, BANK], 0, 6.2);
board([WINGS + 0.08, EAST - HALF], [GALLERY, GALLERY + 0.08], 0, 6.2);
for (const [i, w] of steps(64.2, 71.9, 0.22).entries()) box([-60.3 + (i % 2) * 0.07, -60.2 + (i % 2) * 0.07], [w - 0.11, w + 0.11], STAGE, 6, i % 2 ? flat : black);
tube(at3(-60.22, 64, 6.03), at3(-60.22, 72.1, 6.03), 0.03, pipe);
const BACK = EAST - HALF, STAGE_DOOR: Range = [62.2, 63.2];
box([BACK - 0.05, BACK], [STAGE_DOOR[0] - 0.08, STAGE_DOOR[1] + 0.08], STAGE - 0.02, STAGE + 2.2, black);
box([BACK - 0.08, BACK - 0.05], STAGE_DOOR, STAGE, STAGE + 2.12, teal);
box([BACK - 0.13, BACK - 0.08], [STAGE_DOOR[0] + 0.08, STAGE_DOOR[0] + 0.2], STAGE + 0.98, STAGE + 1.02, alloy);
tube(at3(BACK - 0.3, 62.7, STAGE + 2.5), at3(BACK - 0.3, 62.7, STAGE + 2.45), 0.09, bulb, true);

// Catwalk on three sides, only to look at. Its joists show from below, and arms tie it to the walls.
const UNDER = 4.04, TOP = 4.3, WALK = 1.4, RUN = { west: -74.05, north: 59.4, south: 72.3 };
const walkway = (u: Range, w: Range): void => {
  box(u, w, TOP - 0.1, TOP, black);
  const alongU = u[1] - u[0] > w[1] - w[0];
  for (const a of alongU ? steps(u[0] + 0.1, u[1] - 0.1, 0.32) : steps(w[0] + 0.1, w[1] - 0.1, 0.32)) {
    box(alongU ? [a - 0.025, a + 0.025] : [u[0] + 0.04, u[1] - 0.04], alongU ? [w[0] + 0.04, w[1] - 0.04] : [a - 0.025, a + 0.025], UNDER + 0.04, TOP - 0.1, joist);
  }
  for (const edge of [0, 1] as const) {
    if (alongU) box(u, edge ? [w[1] - 0.04, w[1]] : [w[0], w[0] + 0.04], UNDER, TOP + 0.02, steel);
    else box(edge ? [u[1] - 0.04, u[1]] : [u[0], u[0] + 0.04], w, UNDER, TOP + 0.02, steel);
  }
};
walkway([RUN.west, WINGS], [RUN.north - WALK, RUN.north]);
walkway([RUN.west, WINGS], [RUN.south, RUN.south + WALK]);
walkway([RUN.west - WALK, RUN.west], [RUN.north - WALK, RUN.south + WALK]);
for (const u of steps(RUN.west + 0.4, WINGS - 0.4, 3.4)) for (const [from, to] of [[NORTH + HALF, RUN.north - WALK], [RUN.south + WALK, SOUTH - HALF]] as const) box([u - 0.04, u + 0.04], [from, to], UNDER + 0.06, TOP - 0.06, joist);
for (const w of steps(RUN.north, RUN.south, 3.2)) box([WEST + HALF, RUN.west - WALK], [w - 0.04, w + 0.04], UNDER + 0.06, TOP - 0.06, joist);
const edges: readonly (readonly [PlanPoint, PlanPoint])[] = ([
  [[WINGS, RUN.north - WALK], [WINGS, RUN.north]], [[WINGS, RUN.north], [RUN.west, RUN.north]], [[RUN.west, RUN.north], [RUN.west, RUN.south]],
  [[RUN.west, RUN.south], [WINGS, RUN.south]], [[WINGS, RUN.south], [WINGS, RUN.south + WALK]],
]);
for (const [a, b] of edges) {
  // Set in from the edge so the pipes stand on the deck.
  for (const h of [0.38, 0.72, 1.07]) tube(at3(...a, TOP + h), at3(...b, TOP + h), 0.022, pipe);
  for (const t of steps(0, 1, 2 / Math.hypot(b[0] - a[0], b[1] - a[1]))) {
    const u = a[0] + (b[0] - a[0]) * t, w = a[1] + (b[1] - a[1]) * t;
    tube(at3(u, w, UNDER + 0.05), at3(u, w, TOP + 1.09), 0.026, pipe);
  }
}

// Tall windows behind black shutters in three panels, with a sill.
for (const [face, out] of [[NORTH + HALF, 1], [SOUTH - HALF, -1]] as const) {
  const deep = (a: number, b: number): Range => out > 0 ? [face + a, face + b] : [face - b, face - a];
  for (const u of [-73.9, -68.4, -62.95]) {
    const half = 0.95, [low, top] = [3.1, 5.7];
    box([u - half, u + half], deep(0, 0.02), low, top, black);
    for (const k of [0, 1, 2, 3]) { const a = u - half + k * (2 * half / 3); box([a - 0.035, a + 0.035], deep(0.02, 0.055), low, top, seam); }
    for (const h of [low, 4.9, top - 0.06]) box([u - half, u + half], deep(0.02, 0.05), h, h + 0.06, seam);
    box([u - half - 0.06, u + half + 0.06], deep(0, 0.12), low - 0.06, low, seam);
  }
}

// Both doors stand on the west deck, 1.6 m above the pit. Boards cover the wall opening, which reaches the floor, and carry the drawn leaves.
const DOORS = [["North door", 57.7], ["Front doors", 73.15]] as const, WIDE = 1.8, INSIDE = WEST + HALF;
const exits: PlanOpening[] = DOORS.map(([name, w]) => ({ kind: "exit", name, a: y(w - WIDE / 2), b: y(w + WIDE / 2), out: "left", glazed: true, rise: DECK }));
for (const [, w] of DOORS) {
  const half = WIDE / 2, head = DECK + 2.15;
  box([INSIDE - 0.045, INSIDE + 0.01], [w - half - 0.02, w + half + 0.02], 0, STOREY - 0.16, charcoal);
  for (const s of [-1, 1]) {
    box([INSIDE + 0.01, INSIDE + 0.05], s > 0 ? [w + 0.012, w + half - 0.08] : [w - half + 0.08, w - 0.012], DECK + 0.01, head - 0.08, teal);
    box([INSIDE + 0.05, INSIDE + 0.1], s > 0 ? [w + 0.12, w + 0.72] : [w - 0.72, w - 0.12], DECK + 0.98, DECK + 1.04, alloy);
    box([INSIDE + 0.01, INSIDE + 0.07], s > 0 ? [w + half - 0.08, w + half] : [w - half, w - half + 0.08], DECK, head, steel);
  }
  box([INSIDE + 0.01, INSIDE + 0.07], [w - half + 0.08, w + half - 0.08], head - 0.08, head, steel);
  box([INSIDE, INSIDE + 0.05], [w - 0.25, w + 0.25], head + 0.04, head + 0.25, red, "glow");
  signs.push({ at: at(INSIDE + 0.055, w), faces: "right", y: head + 0.055, width: 0.47, height: 0.18, text: "EXIT", style: "exit" });
}

// Lighting grid under the black ceiling: beams, wire, and round lamps hung from it.
const GRID = 6.72, INNER_U: Range = [WEST + HALF, EAST - HALF], INNER_W: Range = [NORTH + HALF, SOUTH - HALF];
for (const u of steps(...INNER_U, 2.1).slice(1, -1)) box([u - 0.04, u + 0.04], INNER_W, GRID, GRID + 0.14, joist);
for (const w of steps(...INNER_W, 2.5).slice(1, -1)) box(INNER_U, [w - 0.04, w + 0.04], GRID + 0.02, GRID + 0.12, joist);
for (const u of steps(...INNER_U, 0.8).slice(1, -1)) box([u - 0.012, u + 0.012], INNER_W, GRID + 0.145, GRID + 0.16, joist);
for (const w of steps(...INNER_W, 0.8).slice(1, -1)) box(INNER_U, [w - 0.012, w + 0.012], GRID + 0.162, GRID + 0.176, joist);
for (const u of [-74.9, -71, -67, -63.4]) for (const w of [58.3, 63.2, 68.3, 73.6]) {
  tube(at3(u, w, GRID + 0.02), at3(u, w, GRID - 0.36), 0.13, shell);
  tube(at3(u, w, GRID - 0.355), at3(u, w, GRID - 0.385), 0.125, bulb, true);
}

const wall = (dir: "x" | "y", line: number, from: number, to: number, openings: PlanOpening[] = []): PlanWall => ({ dir, at: line, from, to, t: 2 * HALF * PX, openings });

export const NEELY_INTERIOR: InteriorPlan = {
  slug: "neely-auditorium",
  buildingId: "way/261715435",
  landmark: "Neely Auditorium",
  grid: 59,
  elevation: 2500,
  storey: STOREY,
  frame: { px: at(-80, 52), uw: [-80, 52], pxPerM: PX, top: "-w" },
  finish: { floor: [0.36, 0.345, 0.325, 1], ceiling: black, wall: charcoal, door: teal, rail: steel },
  lightColor: [1, 0.92, 0.8],
  lightRange: 11, // shorter than usual, so the stage stands out
  floors: [{
    id: "1",
    y: 0,
    slabs: [[x(WEST), x(EAST), y(NORTH), y(SOUTH)]],
    walls: [
      wall("y", x(WEST), y(NORTH), y(SOUTH), exits),
      wall("y", x(EAST), y(NORTH), y(SOUTH)),
      wall("x", y(NORTH), x(WEST), x(EAST)),
      wall("x", y(SOUTH), x(WEST), x(EAST)),
    ],
    fixtures, prisms, beams, tubes, signs,
    rooms: [{ name: "Theater", at: at(-69.6, 62.6) }, { name: "Stage", at: at(DISC.u, DISC.w) }],
    // Three over the disc, then one for each bank of seats.
    lights: [at3(-65.3, 65.65, 5), at3(-66.6, 64, 5), at3(-64.4, 67.4, 5), at3(-72, 66, 6.2), at3(-68.6, 58.6, 6.2), at3(-68.6, 73.6, 6.2), at3(-75, 66, 5)],
    hideLamps: true,
  }],
};
