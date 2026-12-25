import type { Fence, GardenPlant, Massing, Pavement, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { join } from "./commonsHouseKit";
import { onFace, onWall, slab, unit, type Face, type Span } from "./scarrittKit";
import { arc, clockwise, planVolume, type Plan } from "./wallBands";

// The Adelicia (relation/9110352) on the 6.7 degree grid, u north, w east. Plan from the 2026 aerial, heights from the lidar (podium 22.4,
// tower 65, south screen wall 67.9, pergolas 24.3), openings measured on the Google Earth pictures. The base is the low ground on the north
// side; Adelicia Street in front of the pool side lies 2.2 to 3.4 m higher. Parts list: data/reference/adelicia/parts.md.

const STONE = "adelicia_plain", BRICK = "brick_house_taupe";
const DECK = 21.35, PARAPET = 22.4, ROOF = 65, SCREEN = 67.9, PENT = 58.4, SOFFIT = 64.3;
const FLOOR0 = 22.15, STOREY = 3.27, FLOORS = 11, floorY = (i: number): number => FLOOR0 + i * STOREY;
const walled = (s: Slab, facade: string): Slab => ({ ...s, facade });
const r2 = (n: number): number => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- Glass
const CALM = 0.85; // tinted glass, the sky shows only faintly in it
type Tint = "seafoam" | "seagreen" | "night";
/** Fixed shuffle: curtains drawn, open or dark, so that no two bays repeat. */
const tintOf = (bay: number, row: number): Tint => (["seafoam", "seagreen", "seagreen", "night", "seafoam", "seagreen", "night"] as const)[(bay * 5 + row * 3 + ((bay * row) % 4)) % 7]!;
/** Path along a wall with outside on its left, as wall bands need it. */
const facePath = (face: Face, at: number, [a, b]: Span): Plan =>
  face === "S" ? [[at, b], [at, a]] : face === "N" ? [[at, a], [at, b]] : face === "E" ? [[b, at], [a, at]] : [[a, at], [b, at]];
/** One glazed bay, floor over floor: split sets the lights across (fractions), every storey has a low transom. */
function glazedBay(path: Plan, id: number, rows: readonly number[], h: number, split: readonly { to: number; lights: number }[], rails: number[] = [0.62]): WallBand[] {
  const [[u0, w0], [u1, w1]] = [path[0]!, path[1]!], len = Math.hypot(u1 - u0, w1 - w0), at = (t: number): [number, number] => [r2(u0 + (u1 - u0) * t), r2(w0 + (w1 - w0) * t)];
  return split.flatMap(({ to, lights }, i) => {
    const from = i ? split[i - 1]!.to : 0;
    return (["seafoam", "seagreen", "night"] as const).flatMap((glass): WallBand[] => {
      const y = rows.filter((_, row) => tintOf(id, row) === glass).map(r2);
      return y.length ? [{ path: [at(from), at(to)], y, h, glass, calm: CALM, frame: "pewter", pitch: (len * (to - from)) / lights, rails }] : [];
    });
  });
}
const TOWER_BAY = [{ to: 0.18, lights: 1 }, { to: 0.82, lights: 2 }, { to: 1, lights: 1 }], PODIUM_BAY = [{ to: 0.24, lights: 1 }, { to: 0.76, lights: 2 }, { to: 1, lights: 1 }], HALF = [{ to: 1, lights: 2 }];
const storeys = Array.from({ length: FLOORS }, (_, i) => floorY(i) + 0.14);

// ---------------------------------------------------------------- Tower plan. The nose is a quarter circle between two straight pieces.
const NOSE = { u: 95.6, w: 460.3, r: 20.8 }, TURN = 463.2, BAY = 5.3, STRAIGHT = TURN - NOSE.w, QUARTER = (NOSE.r * Math.PI) / 2;
/** Point s metres along the nose from the last north pier, d metres inside its face. */
function nose(s: number, d: number): [number, number] {
  if (s < STRAIGHT) return [r2(NOSE.u + NOSE.r - d), r2(TURN - s)];
  const a = Math.min((s - STRAIGHT) / NOSE.r, Math.PI / 2), past = Math.max(0, s - STRAIGHT - QUARTER);
  return [r2(NOSE.u + (NOSE.r - d) * Math.cos(a) - past), r2(NOSE.w - (NOSE.r - d) * Math.sin(a))];
}
const NOSE_BAYS = 7, noseLine = (d: number, step = BAY / 2): Plan => Array.from({ length: Math.round((NOSE_BAYS * BAY) / step) + 1 }, (_, i) => nose(i * step, d));
const S_FACE = 88.2, N_FACE = NOSE.u + NOSE.r, E_FACE = 525.4, W_FACE = NOSE.w - NOSE.r;
const S_COL = (k: number): number => 442 + 5.387 * k, N_COL = (k: number): number => 517.8 - 5.46 * k, E_COL = [93.3, 96.2, 100.35, 105.75, 109.85, 115.3];
const S_BALCONY = [3, 6, 9, 12], N_BALCONY = [1, 4, 7];
/** Tower storeys: glass set back behind the frame, balcony bays set back deeper. */
const core: Plan = clockwise([
  ...noseLine(2), [89, W_FACE + 2],
  ...S_BALCONY.flatMap((k): Plan => [[89, S_COL(k)], [90.7, S_COL(k)], [90.7, S_COL(k + 1)], [89, S_COL(k + 1)]]),
  [89, 524.7], [E_COL[2]!, 524.7], [E_COL[2]!, 523], [E_COL[3]!, 523], [E_COL[3]!, 524.7], [115.7, 524.7],
  ...N_BALCONY.flatMap((k): Plan => [[115.7, N_COL(k)], [114, N_COL(k)], [114, N_COL(k + 1)], [115.7, N_COL(k + 1)]]), [115.7, TURN],
]);
const penthouse: Plan = clockwise([...noseLine(3.2), [90, W_FACE + 3.2], [90, 522.4], [113.2, 522.4]]);
const crown = (d: number): Plan => clockwise([...noseLine(d), [90.4, W_FACE + d], [90.4, E_FACE - d], [N_FACE - d, E_FACE - d]]);
const canopyRing: Plan = clockwise([...noseLine(-1.2), [90.5, W_FACE - 1.2], [90.5, TURN + 0.2]]);
const lobby: Plan = clockwise([...noseLine(0.9), [90.5, W_FACE + 0.9], [90.5, TURN + 0.2]]);

const pier = (face: Face, at: number, c: number, y0: number, top: number, width = 0.78, deep = 0.95): Slab => onFace(face, at, [c - width / 2, c + width / 2], y0, top - y0, 0, "adeliciaStone", deep);
/** Balcony pair: middle pier, precast floor edges, metal rails. at is the frame plane, [a, b] the bay. */
function balconies(face: Face, at: number, [a, b]: Span, width: number): { slabs: Slab[]; fences: Fence[] } {
  const line = (c: number): [number, number] => (face === "N" || face === "S" ? [at + (face === "S" ? 0.25 : -0.25), c] : [c, at - 0.25]);
  const ys = Array.from({ length: FLOORS }, (_, i) => floorY(i));
  return { slabs: [pier(face, at, (a + b) / 2, DECK, PENT - 0.8, width), ...ys.map((y) => onFace(face, at, [a, b], y - 0.3, 0.42, -0.12, "adeliciaStone", 2.3))],
    fences: ys.map((y) => ({ points: [line(a + 0.4), line(b - 0.4)], y: y + 0.12, height: 1, pitch: 0.42, tone: "adeliciaStone" })) };
}
const southBalconies = S_BALCONY.map((k) => balconies("S", S_FACE, [S_COL(k), S_COL(k + 1)], 0.62)), northBalconies = N_BALCONY.map((k) => balconies("N", N_FACE, [N_COL(k + 1), N_COL(k)], 0.55));
const eastBalconies = balconies("E", E_FACE, [E_COL[2]!, E_COL[3]!], 0.55);
/** Box along one half bay of the nose. */
const noseBox = (i: number, d: number, deep: number, y0: number, h: number, tone: SlabTone, over = 0.12): Slab => {
  const [a, b] = nose(i * BAY / 2, d), [c, e] = nose((i + 1) * BAY / 2, d), len = Math.hypot(c - a, e - b), turn = r2((Math.atan2(e - b, c - a) * 180) / Math.PI), u = (a + c) / 2, w = (b + e) / 2;
  return { u: [r2(u - len / 2 - over), r2(u + len / 2 + over)], w: [r2(w - deep / 2), r2(w + deep / 2)], turn, y0, h, tone };
};
const nosePier = (k: number): Slab => {
  const [u, w] = nose(k * BAY, 0.45), s = k * BAY, a = s < STRAIGHT ? 0 : Math.min(90, ((s - STRAIGHT) / NOSE.r) * (180 / Math.PI));
  return { u: [u - 0.6, u + 0.6], w: [w - 0.4, w + 0.4], turn: r2(-a), y0: -0.5, h: PENT - 0.3, tone: "adeliciaStone" };
};
const halves = Array.from({ length: NOSE_BAYS * 2 }, (_, i) => i);
const bandRow = (y: number, h: number, tone: SlabTone): Slab[] => Array.from({ length: 15 }, (_, k) => k).filter((k) => !S_BALCONY.includes(k)).map((k) => onFace("S", S_FACE + 0.12, [S_COL(k), S_COL(k + 1)], y - h / 2, h, 0, tone, 0.8));
const tower: Partial<Massing> = {
  volumes: [
    planVolume(lobby, DECK, { solidWall: "medPlant", roofColor: "recWhite" }), planVolume(canopyRing, 6.25, { y0: 5.55, solidWall: "medSilver", roofColor: "recWhite" }),
    planVolume(core, PENT - 0.2, { y0: DECK - 0.1, solidWall: "medTeal", roofColor: "recWhite" }), planVolume(penthouse, SOFFIT, { y0: PENT - 0.3, solidWall: "medTeal", roofColor: "recWhite" }),
    planVolume(crown(-0.15), ROOF - 0.1, { y0: SOFFIT, facade: STONE, floors: 1, roofColor: "recWhite" }), planVolume(crown(1.7), ROOF + 0.35, { y0: ROOF - 0.2, facade: STONE, floors: 1, roofColor: "recWhite" }),
    // South screen wall and its two solid ends
    { u: [S_FACE, 90.6], w: [W_FACE - 0.4, E_FACE], y0: SOFFIT, eave: SCREEN, roof: "flat", facade: STONE, floors: 1, bands: [], roofColor: "recWhite" },
    { u: [S_FACE, 90.9], w: [W_FACE - 0.4, 442.1], eave: SOFFIT + 0.1, roof: "flat", facade: STONE, floors: 16, bands: [], roofColor: "recWhite" },
    { u: [S_FACE, 90.9], w: [522.75, E_FACE], y0: DECK, eave: SOFFIT + 0.1, roof: "flat", facade: STONE, floors: 12, bands: [], roofColor: "recWhite" },
  ],
  slabs: [
    ...Array.from({ length: 14 }, (_, k) => pier("S", S_FACE, S_COL(k + 1), DECK, SOFFIT)), ...Array.from({ length: 10 }, (_, k) => pier("N", N_FACE, N_COL(k), DECK, PENT - 0.8)), pier("N", N_FACE, 524.6, DECK, PENT - 0.8, 1.2),
    ...E_COL.map((u) => pier("E", E_FACE, u, DECK, PENT - 0.8, u > 115 ? 1 : 0.55)), slab([S_FACE - 0.3, 89], [W_FACE + 2, 523], SOFFIT - 0.15, 0.4, "recPole"),
    // Bands every three storeys on the south side, silver floor bars between them and on the other sides
    ...[2, 5, 8].flatMap((i) => bandRow(floorY(i), 0.72, "adeliciaStone")), ...[1, 3, 4, 6, 7, 9, 10].flatMap((i) => bandRow(floorY(i), 0.26, "medSilver").map((s) => ({ ...s, u: [88.7, 89.1] as Span }))),
    ...Array.from({ length: FLOORS }, (_, i) => floorY(i)).flatMap((y): Slab[] => [
      ...([[N_COL(0), 524.6], [N_COL(1), N_COL(0)], [N_COL(3), N_COL(2)], [N_COL(4), N_COL(3)], [N_COL(6), N_COL(5)], [N_COL(7), N_COL(6)], [N_COL(9), N_COL(8)], [TURN, N_COL(9)]] as Span[]).filter(([a, b]) => b - a > 1).map((c) => onFace("N", 116, c, y - 0.14, 0.28, 0, "medSilver", 0.4)),
      onFace("E", 525, [91, E_COL[2]!], y - 0.14, 0.28, 0, "medSilver", 0.4), onFace("E", 525, [E_COL[3]!, 115.8], y - 0.14, 0.28, 0, "medSilver", 0.4),
    ]),
    // Wide silver mullion up the middle of every glazed bay, corner posts of the penthouse
    ...Array.from({ length: 15 }, (_, k) => k).filter((k) => !S_BALCONY.includes(k)).map((k) => onFace("S", 88.98, [S_COL(k) + 2.6, S_COL(k) + 2.79], FLOOR0 - 0.7, PENT - FLOOR0, 0.08, "medSilver")),
    ...[...Array.from({ length: 10 }, (_, k) => k).filter((k) => !N_BALCONY.includes(k)).map((k) => (N_COL(k) + Math.max(N_COL(k + 1), TURN)) / 2), 521.1].map((c) => onFace("N", 115.72, [c - 0.1, c + 0.1], FLOOR0 - 0.7, PENT - FLOOR0, 0.08, "medSilver")),
    ...[97.7, 107.8, 112.5].map((c) => onFace("E", 524.72, [c - 0.1, c + 0.1], FLOOR0 - 0.7, PENT - FLOOR0, 0.08, "medSilver")), unit(115.9, 524.9, PENT, 0.9, 0.9, SOFFIT - PENT, "adeliciaStone"),
    // Penthouse terrace edge all round
    onFace("S", S_FACE, [441.5, 523.5], PENT - 0.8, 0.85, 0.02, "adeliciaStone", 1), onFace("N", N_FACE, [TURN, E_FACE], PENT - 0.8, 0.85, 0.06, "adeliciaStone", 1), onFace("E", E_FACE, [90.9, N_FACE], PENT - 0.8, 0.85, 0.06, "adeliciaStone", 1), ...halves.map((i) => noseBox(i, 0.45, 1, PENT - 0.8, 0.85, "adeliciaStone")),
    // Nose: piers to the ground, a floor edge per storey, a deep sill where the balconies start
    ...Array.from({ length: NOSE_BAYS + 1 }, (_, k) => nosePier(k)), ...halves.flatMap((i) => Array.from({ length: FLOORS }, (_, f) => noseBox(i, 1.15, 1.9, floorY(f) - 0.28, 0.34, "adeliciaStone"))), ...halves.map((i) => noseBox(i, 0.6, 0.8, DECK - 0.45, 0.9, "adeliciaStone")),
    ...[...southBalconies, ...northBalconies, eastBalconies].flatMap((b) => b.slabs),
  ],
  fences: [
    ...[...southBalconies, ...northBalconies, eastBalconies].flatMap((b) => b.fences), ...Array.from({ length: FLOORS }, (_, f): Fence => ({ points: noseLine(0.4), y: floorY(f) + 0.06, height: 1, pitch: 0.42, tone: "recPole" })),
  ],
  wallBands: [
    ...Array.from({ length: 15 }, (_, k) => k).flatMap((k) => S_BALCONY.includes(k)
      ? glazedBay(facePath("S", 90.7, [S_COL(k) + 0.1, S_COL(k + 1) - 0.1]), k, storeys, 2.7, HALF) : glazedBay(facePath("S", 89, [S_COL(k) + 0.35, S_COL(k + 1) - 0.35]), k, storeys, 3, TOWER_BAY)),
    ...Array.from({ length: 10 }, (_, k) => k).flatMap((k) => { const c: Span = [N_COL(k + 1), N_COL(k)]; return N_BALCONY.includes(k)
      ? glazedBay(facePath("N", 114, [c[0] + 0.1, c[1] - 0.1]), k + 20, storeys, 2.7, HALF) : glazedBay(facePath("N", 115.7, [Math.max(c[0], TURN) + 0.35, c[1] - 0.35]), k + 20, storeys, 3, TOWER_BAY); }),
    ...glazedBay(facePath("N", 115.7, [518.2, 524]), 33, storeys, 3, TOWER_BAY),
    ...([[91.2, 93], [93.6, 95.9], [96.5, 100.05], [106.05, 109.55], [110.15, 114.8]] as Span[]).flatMap((c, i) => glazedBay(facePath("E", 524.7, c), i + 40, storeys, 3, c[1] - c[0] < 3 ? HALF : [{ to: 0.5, lights: 1 }, { to: 1, lights: 2 }])),
    ...glazedBay(facePath("E", 523, [100.5, 105.6]), 47, storeys, 2.7, HALF),
    ...halves.map((i): WallBand => ({ path: [nose(((i + 1) * BAY) / 2, 2), nose((i * BAY) / 2, 2)], y: storeys.map(r2), h: 2.7, glass: ["night", "seagreen"], calm: CALM, frame: "pewter", pitch: 1.35 })),
    // Penthouse, louvres of the garage behind the nose, lobby glass under the canopy
    { path: [[90, 522.4], [90, W_FACE + 3.2]], y: [PENT], h: 5.8, glass: ["seafoam", "seagreen", "seagreen"], calm: CALM, frame: "pewter", pitch: 1.35, rails: [2.9] },
    { path: [[113.2, TURN], [113.2, 522.4]], y: [PENT], h: 5.8, glass: ["seagreen", "night"], calm: CALM, frame: "pewter", pitch: 1.35, rails: [2.9] }, { path: [[113.2, 522.4], [90.9, 522.4]], y: [PENT], h: 5.8, glass: ["seafoam", "seagreen"], calm: CALM, frame: "pewter", pitch: 1.35, rails: [2.9] },
    { path: [...noseLine(3.2)].reverse(), y: [PENT], h: 5.8, glass: ["seagreen", "night"], calm: CALM, frame: "pewter", pitch: 1.35, rails: [2.9] },
    { path: [...noseLine(0.9)].reverse(), y: [6.5, 10.15, 13.8, 17.45], h: 3.55, glass: "night", calm: CALM, frame: "silver", pitch: 1.35, rails: [0.32, 0.64, 0.96, 1.28, 1.6, 1.92, 2.24, 2.56, 2.88, 3.2] },
    ...halves.map((i): WallBand => ({ path: [nose(((i + 1) * BAY) / 2, 0.9), nose((i * BAY) / 2, 0.9)], y: [0.7], h: 4.8, glass: i % 2 ? ["seagreen", "night", "night"] : ["night", "night", "seagreen"], calm: CALM, frame: "silver", pitch: BAY / 6, rails: [1.1, 3.5] })),
  ],
};
// Clear glass rail in front of the penthouse terrace
const glassRail = (face: Face, at: number, c: Span): Slab[] => [{ ...onFace(face, at, c, PENT + 0.05, 1, 0, "stadiumFrosted", 0.05), mirror: { clear: 0.4, calm: 0.85 } }, onFace(face, at, c, PENT + 1.02, 0.07, 0.03, "recWhite", 0.08)];
tower.slabs!.push(...Array.from({ length: 15 }, (_, k) => k).flatMap((k) => glassRail("S", S_FACE + 0.35, [S_COL(k) + 0.4, S_COL(k + 1) - 0.4])), ...glassRail("N", N_FACE - 0.15, [TURN, E_FACE - 0.1]), ...glassRail("E", E_FACE - 0.15, [91, N_FACE - 0.1]),
  ...halves.flatMap((i): Slab[] => [{ ...noseBox(i, 0.15, 0.05, PENT + 0.05, 1, "stadiumFrosted", 0), mirror: { clear: 0.4, calm: 0.85 } }, noseBox(i, 0.15, 0.09, PENT + 1.02, 0.07, "recWhite", 0.02)]));

// ---------------------------------------------------------------- Podium
const P_S = 72.25, P_N = 119.9, P_E = 527.3, P_W = 460, SKIN = 0.35, BAYS = Array.from({ length: 8 }, (_, k) => 464.45 + 8.17 * k), OPEN = 5.3, HEAD = 19.9, S_SILL = 7.4, N_SILL = 7.2;
/** Wall skin in front of the recessed bays: piers between the openings, a sill course and a header. */
const skin = (face: Face, at: number, [a, b]: Span, [low, high]: Span, openings: readonly Span[], [sill, head]: Span, wall: string): Slab[] => {
  const edges = [a, ...openings.flat(), b];
  return [...openings.map((_, i): Slab => walled(onFace(face, at, [edges[i * 2]!, edges[i * 2 + 1]!], sill, head - sill, 0, "stone", SKIN + 0.02), wall)), walled(onFace(face, at, [edges.at(-2)!, b], sill, head - sill, 0, "stone", SKIN + 0.02), wall),
    ...(high > head ? [walled(onFace(face, at, [a, b], head, high - head, 0, "stone", SKIN + 0.02), wall)] : []), ...(sill > low ? [walled(onFace(face, at, [a, b], low, sill - low, 0, "stone", SKIN + 0.02), wall)] : [])];
};
const bayOpen = BAYS.map((c): Span => [c - OPEN / 2, c + OPEN / 2]), gaps: Span[] = [P_W, ...bayOpen.flat(), P_E].reduce<Span[]>((l, v, i, all) => (i % 2 ? l : [...l, [v, all[i + 1]!]]), []);
const DEEP = 3.4; // open parking floors behind the north and east frames
/** Open parking bay: silver bars, a floor edge and a barrier on every level, darkness behind. */
const garageBay = (face: Face, at: number, [a, b]: Span, sill: number, levels: number, pitch: number, posts: readonly number[]): Slab[] => [
  ...posts.map((t) => { const c = a + (b - a) * t; return onFace(face, at, [c - 0.09, c + 0.09], sill, levels * pitch, -0.12, "medSilver", 0.3); }), ...Array.from({ length: levels }, (_, i) => sill + (i + 1) * pitch).slice(0, -1).map((y) => onFace(face, at, [a, b], y - 0.09, 0.18, -0.12, "medSilver", 0.3)),
  ...Array.from({ length: levels }, (_, i) => sill + i * pitch).flatMap((y) => [onFace(face, at, [a, b], y - 0.55, 0.32, -SKIN, "patio", DEEP), ...[0.35, 0.6, 0.85].map((d) => onFace(face, at, [a, b], y - 0.2 + d, 0.05, -0.4, "aertsonSlate", 0.45))]),
];
const EAST_OPEN: Span[] = [[90.6, 95.4], [97, 109], [110.7, 115.4]];
const podium: Partial<Massing> = {
  volumes: [
    { u: [P_S + SKIN, P_N - DEEP], w: [P_W, P_E - SKIN], y0: 0, eave: DECK - 0.1, roof: "flat", facade: STONE, floors: 5, bands: [], roofColor: "recWhite" }, { u: [P_N - DEEP - 0.1, P_N - SKIN], w: [P_W, P_E - SKIN], y0: 20.4, eave: DECK, roof: "flat", facade: STONE, floors: 5, bands: [], roofColor: "recWhite" },
    { u: [74.3, 90], w: [441.2, P_W + 0.1], eave: DECK, roof: "flat", facade: BRICK, floors: 5, bands: [], roofColor: "recWhite" },
    { u: [77.4, 87], w: [P_E - 0.1, 529.4], eave: 10.8, roof: "flat", facade: STONE, floors: 3, bands: [], coping: true, roofColor: "recWhite" },
  ],
  slabs: [
    // South: limestone over brick
    ...skin("S", P_S, [P_W, P_E], [9.9, PARAPET], bayOpen, [9.9, HEAD], STONE), ...skin("S", P_S - 0.18, [P_W, P_E], [-0.5, 9.9], bayOpen, [S_SILL - 0.15, 9.9], BRICK),
    ...gaps.flatMap(([a, b]) => [onFace("S", P_S - 0.18, [a - 0.05, b + 0.05], 9.9, 0.22, 0.12, "adeliciaStone", 0.3), onFace("S", P_S - 0.18, [a, b], 10.12, 0.3, 0.04, "adeliciaStone", 0.3), ...[7.35, 8.45, 9.4].map((y) => onFace("S", P_S - 0.18, [a, b], y, 0.15, 0.015, "adeliciaStone"))]),
    ...BAYS.slice(0, 7).map((c) => onFace("S", P_S, [c + 4.085 - 0.5, c + 4.085 + 0.5], 10.4, 10.3, 0.14, "adeliciaStone")), ...bayOpen.map((c) => onFace("S", P_S - 0.18, c, S_SILL - 0.2, 0.2, 0.08, "adeliciaStone", 0.5)),
    ...([[P_W, 518.5]] as Span[]).flatMap((c) => [3.6, 4.75, 5.9].map((y) => onFace("S", P_S - 0.18, c, y, 0.15, 0.015, "adeliciaStone"))),
    // North: the same frame over open parking floors
    ...skin("N", P_N, [P_W, P_E], [6.5, PARAPET], bayOpen, [N_SILL, HEAD], STONE), onFace("N", P_N, [P_W - 0.1, P_E], 6.35, 0.3, 0.2, "adeliciaStone"), onFace("N", P_N, [P_W - 0.05, P_E], 6.65, 0.3, 0.1, "adeliciaStone"),
    ...BAYS.slice(0, 7).map((c) => onFace("N", P_N, [c + 4.085 - 0.5, c + 4.085 + 0.5], 7, 13.7, 0.14, "adeliciaStone")),
    walled(onFace("N", P_N + 0.04, [P_W, P_E], -0.5, 6.9, 0, "stone", SKIN + 0.06), BRICK),
    ...skin("E", P_E, [P_S - 0.18, P_N], [-0.5, PARAPET], EAST_OPEN, [4.1, 20], STONE), onFace("W", P_W, [P_N - 4.2, P_N], 6.35, 0.6, 0.15, "adeliciaStone"), walled(onFace("W", P_W, [P_N - 4.4, P_N + 0.04], -0.5, 6.9, 0.04, "stone"), BRICK), walled(onFace("W", P_W, [P_N - 4.4, P_N], 6.4, PARAPET - 6.4, 0, "stone", SKIN), STONE),
    walled(onFace("W", P_W, [P_S - 0.18, 74.4], -0.5, 10.4, 0.18, "stone", 0.3), BRICK), walled(onFace("W", P_W, [P_S, 74.4], 9.9, PARAPET - 9.9, 0, "stone", 0.3), STONE), onFace("W", P_W, [P_S - 0.2, 74.4], 9.9, 0.45, 0.24, "adeliciaStone"),
    onFace("N", P_N - DEEP, [P_W + 0.3, P_E - SKIN], 6.4, 14, 0.02, "garlandInside"), slab([90, 116.6], [P_E - SKIN, P_E - SKIN + 0.02], 4, 16.4, "garlandInside"),
    ...bayOpen.flatMap((c) => garageBay("N", P_N, c, N_SILL, 4, 3.175, [0.26, 0.76])), ...EAST_OPEN.flatMap((c, i) => garageBay("E", P_E, c, 4.1, 5, 3.18, i === 1 ? [0.11, 0.3, 0.5, 0.71, 0.88] : [0.26, 0.76])),
    ...bayOpen.flatMap(([a, b]) => [0.24, 0.76].map((t) => { const c = a + (b - a) * t; return onFace("S", P_S + SKIN - 0.02, [c - 0.09, c + 0.09], S_SILL, HEAD - S_SILL, 0.14, "medSilver"); })), ...bayOpen.flatMap((c) => [1, 2, 3].map((i) => onFace("S", P_S + SKIN - 0.02, c, S_SILL + i * 3.125 - 0.11, 0.2, 0.13, "medSilver"))),
    // Copings: a drip course below the parapet and a cap on it
    ...([["S", P_S, [P_W - 0.1, P_E + 0.1]], ["N", P_N, [P_W - 0.1, P_E + 0.1]], ["E", P_E, [P_S, P_N]]] as [Face, number, Span][]).flatMap(([f, at, c]) => [onFace(f, at, c, 20.75, 0.22, 0.16, "adeliciaStone"), onFace(f, at, c, PARAPET - 0.18, 0.2, 0.14, "kimptonGreige", SKIN + 0.1)]),
    // Brick connector parapet
    walled(slab([74.3, 74.6], [451, P_W], DECK, 1.05, "stone"), BRICK), walled(slab([84.3, 88.3], [441.2, 441.5], DECK, 1.05, "stone"), BRICK), slab([74.25, 74.65], [451, P_W], PARAPET, 0.1, "kimptonGreige"), slab([84.3, 88.3], [441.15, 441.55], PARAPET, 0.1, "kimptonGreige"),
  ],
  wallBands: [
    ...bayOpen.flatMap((c, k) => glazedBay(facePath("S", P_S + SKIN, c), k + 60, [0, 1, 2, 3].map((r) => S_SILL + r * 3.125), 3.05, PODIUM_BAY, [0.45])),
    // Connector: three windows a storey, two on the west return
    ...[453, 455.8, 458.6].flatMap((w, i) => [8.2, 12.9, 17.6].map((y, j): WallBand => ({ path: facePath("S", 74.3, [w - 0.85, w + 0.85]), y: [y], h: 2.25, glass: tintOf(i, j), calm: CALM, frame: "pewter", pitch: 0.85, rails: [0.6] }))),
    ...[85.2, 87].flatMap((u): WallBand[] => [{ path: facePath("W", 441.2, [u - 0.65, u + 0.65]), y: [8.2, 12.9, 17.6], h: 2.25, glass: "seagreen", calm: CALM, frame: "pewter", pitch: 1.3, rails: [0.6] }]),
    { path: facePath("S", 74.3, [452.2, 459.4]), y: [2.2], h: 3.3, glass: "night", calm: CALM, frame: "pewter", pitch: 1.2, rails: [2.4] }, { path: facePath("W", 441.2, [84.6, 88]), y: [1.4], h: 4, glass: "night", calm: CALM, frame: "pewter", pitch: 1.1, rails: [2.6] },
  ],
};

// North base, east to west: roll doors, louvres, the open service bay, two glazed bays with a door
const nFront = P_N + 0.04, roll = (c: Span, y0: number, h: number, tone: SlabTone): Slab[] => [onFace("N", nFront, c, y0, h, 0.03, tone), ...Array.from({ length: Math.floor(h / 0.42) }, (_, i) => onFace("N", nFront, c, y0 + 0.4 + i * 0.42, 0.05, 0.06, "aertsonSlate"))];
const northBase: Partial<Massing> = {
  slabs: [
    onFace("N", nFront, [518.6, 524.8], 0.2, 5, 0.03, "divinityDark"), onFace("N", nFront, [518.6, 524.8], 3, 0.2, 0.08, "adeliciaStone"), ...roll([510, 514.6], 0.3, 4.9, "garlandInside"), ...roll([514.6, 517.2], 0.3, 4.9, "aertsonDark"),
    ...([[501.4, 508.9], [493.3, 500.7]] as Span[]).flatMap((c) => [...roll([c[0] + 2.6, c[1]], 0.3, 4.9, "garlandInside"), ...roll([c[0], c[0] + 2.6], 0.3, 4.9, "aertsonDark")]),
    onFace("N", nFront, [485.2, 492.4], 0.2, 5, 0.02, "garlandInside"), onFace("N", nFront, [485.2, 492.4], 4.7, 0.5, 0.06, "aertsonDark"), ...roll([477, 484.2], 0.3, 4.9, "garlandInside"),
    ...[1.1, 2.3, 3.5, 4.7, 5.6].map((y) => onFace("N", nFront, [P_W, P_E], y, 0.05, 0.012, "kimptonGreige")), ...[469.9, 461.6].map((w) => onFace("N", nFront, [w, w + 5.6], 0.35, 0.16, 0.1, "adeliciaStone")),
  ],
  wallBands: [470, 461.7].map((w): WallBand => ({ path: facePath("N", nFront, [w, w + 5.4]), y: [0.5], h: 4.7, glass: ["seagreen", "seafoam", "seagreen"], calm: CALM, frame: "pewter", pitch: 1.35, rails: [0.8, 3.4] })),
  doors: [{ ...onWall("N", nFront + 0.1, 474.7), y: 0.4, width: 1, height: 2.3, glazed: true }],
};

// ---------------------------------------------------------------- Rotunda
const DRUM = { u: 79.3, w: 445.3, r: 6.2 }, SOUTH = 180;
const ring = (r: number, steps = 32): Plan => clockwise(arc(DRUM.u, DRUM.w, r, 0, 360, steps).slice(0, steps));
const round = (r: number, y0: number, eave: number, more: Partial<Volume>): Volume => planVolume(ring(r), eave, { y0, floors: 1, ...more });
/** Point on the drum, a in degrees from south toward west. */
const drumAt = (a: number, r: number, along = 0): [number, number] => { const t = ((SOUTH + a) * Math.PI) / 180; return [r2(DRUM.u + r * Math.cos(t) - along * Math.sin(t)), r2(DRUM.w + r * Math.sin(t) + along * Math.cos(t))]; };
const drumWindow = (a: number, width: number, y: number[], h: number, glass: WallBand["glass"], more: Partial<WallBand> = {}): WallBand => ({ path: [drumAt(a, DRUM.r + 0.03, -width / 2), drumAt(a, DRUM.r + 0.03, width / 2)], y, h, glass, calm: CALM, frame: "pewter", pitch: 1.2, ...more });
const drumBox = (a: number, width: number, [near, far]: Span, y0: number, h: number, tone: SlabTone): Slab => { const [u, w] = drumAt(a, (near + far) / 2); return { ...unit(u, w, y0, far - near, width, h, tone), turn: a }; };
const WINDOWS_AT = [-63, -39, -15, 9, 33, 57, 81, 105];
const rotunda: Partial<Massing> = {
  volumes: [
    round(DRUM.r, 0, DECK + 0.75, { y0: undefined, facade: BRICK, floors: 5, roofColor: "adeliciaRoof" }), round(DRUM.r + 0.22, 10.9, 11.25, { facade: STONE }), round(DRUM.r + 0.12, 11.25, 11.6, { facade: STONE }), round(DRUM.r + 0.18, DECK + 0.55, PARAPET, { facade: STONE, roofColor: "adeliciaRoof" }),
    round(4.4, PARAPET - 0.1, 25, { solidWall: "medPlant" }), round(6.35, 25, 25.35, { solidWall: "medSilver" }), round(6.62, 25.35, 25.7, { solidWall: "medSilver" }), round(6.82, 25.7, 26, { solidWall: "medSilver", roofColor: "adeliciaRoof" }), round(5.6, 26, 26.12, { solidWall: "medSilver", roofColor: "adeliciaRoof" }), round(3, 26.1, 26.2, { solidWall: "medSilver", roofColor: "adeliciaRoof" }), round(0.9, 26.2, 26.35, { solidWall: "medSilver", roofColor: "adeliciaRoof" }),
  ],
  slabs: [
    ...Array.from({ length: 10 }, (_, i) => drumBox(i * 36, 0.8, [5, 5.75], PARAPET, 2.65, "adeliciaStone")),
    ...[62, 2].flatMap((a) => [drumBox(a, 4.2, [5.6, 7.7], 5.6, 0.14, "medSilver"), drumBox(a, 4.2, [7.6, 7.72], 5.5, 0.3, "medSilver")]),
  ],
  wallBands: [
    ...WINDOWS_AT.map((a, i) => drumWindow(a, 1, [12.9, 17.6], 2.25, i % 3 ? "night" : "seagreen", { rails: [0.6] })), ...[-55, 2, 62].map((a) => drumWindow(a, a === -55 ? 0.95 : 2.4, [8.4], 1.35, "night")),
    ...[62, 2].map((a) => drumWindow(a, 3.2, [1.5], 3.9, "night", { rails: [2.6], pitch: 1.05 })),
  ],
};

// ---------------------------------------------------------------- Pool deck
const D = DECK + 0.02, bed = (u: Span, w: Span, h = 0.45): Slab[] => [slab(u, w, D, h, "adeliciaStone"), slab([u[0] + 0.18, u[1] - 0.18], [w[0] + 0.18, w[1] - 0.18], D + h, 0.05, "mulch")];
const lounger = (u: number, w: number, head: 1 | -1): Slab[] => [slab([u - 1, u + 1], [w - 0.33, w + 0.33], D + 0.25, 0.1, "recWhite"), unit(u + head * 0.85, w, D + 0.35, 0.3, 0.66, 0.35, "recWhite"), unit(u, w, D, 1.6, 0.5, 0.25, "recPole")];
const pergola = (w: number): Slab[] => [
  ...[72.95, 75.2].flatMap((u) => [w - 2.2, w + 2.2].map((c) => unit(u, c, D, 0.2, 0.2, 2.6, "aertsonSlate"))), ...[72.95, 75.2].map((u) => slab([u - 0.08, u + 0.08], [w - 2.5, w + 2.5], D + 2.6, 0.2, "aertsonSlate")), ...Array.from({ length: 17 }, (_, i) => unit(74.05, w - 2.4 + i * 0.3, D + 2.8, 3, 0.12, 0.14, "recPole")),
];
const pit = (u: Span, w: Span): Slab[] => [slab(u, [w[0], w[0] + 0.3], D, 1.05, "adeliciaStone"), slab(u, [w[1] - 0.3, w[1]], D, 1.05, "adeliciaStone"), slab([u[1] - 0.3, u[1]], w, D, 1.05, "adeliciaStone"), slab([u[0], u[0] + 0.3], w, D, 1.05, "adeliciaStone"), slab([u[0] + 0.3, u[1] - 0.3], [w[0] + 0.3, w[1] - 0.3], D, 0.03, "garlandInside"),
  ...Array.from({ length: 6 }, (_, i) => slab([u[0] + 0.3, u[1] - 0.3], [w[0] + 1.2 + i * 0.5, w[0] + 1.6 + i * 0.5], D + 0.03, 0.05 + i * 0.05, "patio"))];
const bench = (u: number, w: number, du: number, dw: number): Slab => unit(u, w, D, du, dw, 0.45, "recWhite");
const deck: Partial<Massing> = {
  slabs: [
    slab([72.6, 88.3], [P_W, 527], DECK - 0.1, 0.12, "adeliciaDeck"), slab([74.6, 88.3], [441.5, P_W], DECK - 0.1, 0.12, "adeliciaDeck"), slab([88.3, 119.6], [E_FACE - 0.5, 527], DECK - 0.1, 0.12, "adeliciaDeck"), slab([115.8, 119.6], [P_W + 0.3, 526], DECK - 0.1, 0.12, "patio"),
    // Darker paving: bands beside the pool, the mat before the doors, the grill corner
    ...([[[72.7, 88.2], [475.9, 477.7]], [[81.4, 84.9], [483.4, 487]], [[72.7, 76.2], [483.4, 487]], [[81.4, 84.9], [500, 503.6]], [[72.7, 76.2], [500, 503.6]], [[72.7, 86], [509.2, 511.1]], [[84.3, 88.2], [490, 497.3]], [[75.4, 78.1], [465.8, 470.8]], [[75.4, 78.1], [509.2, 513.3]], [[74.8, 80], [460.1, 463.2]], [[72.7, 88.2], [518.4, 519.4]]] as [Span, Span][]).map(([u, w]) => slab(u, w, D, 0.02, "recPole")),
    // Pool with its cut-in terraces
    slab([75.95, 81.65], [477.6, 509.3], D, 0.06, "recWhite"), slab([76.2, 81.4], [477.9, 509], D + 0.02, 0.06, "villagePool"), ...([[81, 81.4], [76.2, 76.65]] as Span[]).flatMap((u) => [slab(u, [483.4, 487], D + 0.02, 0.08, "recPole"), slab(u, [500, 503.6], D + 0.02, 0.08, "recPole")]), slab([80.4, 81.4], [491.5, 495.6], D + 0.05, 0.05, "recWhite"),
    ...[479, 481, 482.8, 484.6, 486.4, 501.2, 503, 505.2, 507, 509].flatMap((w) => lounger(86, w, 1)), ...[479, 480.8, 482.4, 484.3, 488.2, 489.8, 497.6, 499.2, 501.6, 503.2, 505, 506.6].flatMap((w) => lounger(74.1, w, -1)), ...[472.2, 493.5, 514.8].flatMap(pergola),
    // Beds, hedges, stair pits
    ...bed([86.2, 88.1], [442.4, 468.6]), slab([86.5, 87.6], [446, 467.8], D + 0.45, 1, "ivy"), ...bed([82.9, 88.1], [469, 475.7], 0.3), ...bed([83, 86], [452.2, 459.2], 0.3), ...bed([80.2, 82.6], [458.6, 463.8], 0.3), ...bed([75.2, 77.6], [457.6, 460.6], 0.3), ...bed([83, 88.1], [511.4, 519.9], 0.3), ...bed([87.2, 88.1], [477.8, 484.8]), ...bed([87.2, 88.1], [501.4, 511.2]), ...bed([80.6, 82.6], [523, 526.6], 0.6), ...bed([72.8, 75.8], [524.2, 526.6], 0.6),
    ...pit([82.9, 86], [459.4, 464.7]), ...pit([82.8, 87], [520.3, 526.6]),
    // White benches by the rotunda, sofas and grill counter at the two ends
    bench(82.6, 455.2, 0.6, 2.4), bench(81.2, 454.2, 1.6, 0.6), bench(81.2, 457, 1.6, 0.8), bench(77.4, 454.6, 0.6, 1.8), bench(76.2, 454.2, 1.8, 0.6), bench(76.2, 457, 1.8, 0.6),
    unit(75, 463.6, D, 2.4, 0.7, 0.95, "recPole"), unit(74.6, 463.6, D + 0.95, 0.8, 0.75, 0.3, "aertsonDark"), bench(80, 524.6, 0.8, 2.2), bench(78.6, 523.2, 1.2, 0.8), bench(77.2, 524.6, 0.8, 2), bench(75.2, 522.7, 2.2, 0.7), unit(78.6, 524.6, D, 0.9, 0.9, 0.35, "adeliciaTan"), unit(74.6, 518.2, D, 0.7, 2.6, 0.95, "recPole"),
    // Entrance canopy off the tower on four brick piers, with a terrace rail on top
    slab([86.1, 88.4], [485, 501.2], 26.3, 0.5, "recPole"), slab([86.05, 86.25], [484.95, 501.25], 26.2, 0.65, "adeliciaStone"), ...[485.4, 490.5, 495.9, 500.8].map((w) => walled(unit(86.6, w, D, 0.7, 0.75, 4.95, "stone"), BRICK)),
  ],
  fences: [{ points: [[88.1, 485.1], [86.2, 485.1], [86.2, 501.1], [88.1, 501.1]], y: 26.8, height: 1, pitch: 0.5, tone: "recPole" }, { points: [[82.8, 441.4], [88, 441.4]], y: PARAPET, height: 0.5, pitch: 0.5, tone: "recPole" }],
  doors: [492, 494.4].map((w) => ({ ...onWall("S", 88.85, w), y: DECK + 0.1, width: 1.9, height: 3, glazed: true as const, openAir: true as const })),
  patioTables: ([[84.6, 473.6], [82, 471.5], [80.6, 516.2], [79.4, 517.4]] as const).map(([u, w]) => ({ u, w, y: D, tone: "recWhite" as const, cafe: true as const })),
};
/** Ground under the podium: plants are set out from it, not from the base. */
const soil = (u: number, w: number): number => 1.1 + (w - 445) * 0.0267 - (u - 85) * 0.045;
const deckPlants: GardenPlant[] = ([
  ...[453, 454.6, 456.2, 457.8].map((w) => [83.6, w, 0.8, 0.6]), ...[453.4, 456, 458.4].map((w) => [85.2, w, 0.7, 0.8]), ...[459.5, 463].map((w) => [81.4, w, 0.8, 0.7]), ...[458.4, 459.8].map((w) => [76.4, w, 0.8, 0.6]), ...[470.4, 471.8, 473.2, 474.6].map((w) => [87.4, w, 0.6, 0.45]), ...[470.2, 472, 474].map((w) => [85, w, 0.6, 0.6]),
  ...[479, 480.6, 482.2, 483.8, 502.4, 504, 505.6, 507.2, 508.8, 510.4].map((w) => [87.6, w, 0.75, 0.6]), ...[512.4, 514, 515.6, 517.2, 518.8].map((w) => [86.6, w, 0.8, 0.6]), ...[513, 515.4, 517.6].map((w) => [84.4, w, 0.6, 0.6]), [81.6, 524, 1, 0.9], [81.6, 525.6, 0.9, 0.8], [74.2, 525.3, 1.1, 0.9],
] as [number, number, number, number][]).map(([u, w, h, r], i) => ({ kind: i % 4 === 3 ? "tanTuft" : "evergreen", u, w, h, r, seed: i + 1, y: r2(D + 0.3 - soil(u, w)) }));
/** Solid cores of the deck planting, so the beds stay green from far off where the leaves are not drawn. */
const deckShrubs: Tube[] = deckPlants.flatMap(({ u, w, h, r, kind }, i): Tube[] => {
  const tone: SlabTone = kind === "tanTuft" ? "paving" : i % 3 ? "ivy" : "umbrellaGreen", foot = D + 0.25;
  return [{ from: [u, w, foot], to: [u, w, foot + h * 0.55], radius: r * 0.75, endRadius: r * 0.95, tone }, { from: [u, w, foot + h * 0.55], to: [u, w, foot + h * 0.95], radius: r * 0.95, endRadius: r * 0.35, tone }];
});

// ---------------------------------------------------------------- Roof
/** Condenser fields: rows (u) and columns (w) of single units on a frame. */
const FIELDS: { us: number[]; ws: number[] }[] = [
  { us: [110, 108.3, 106.4, 104.7], ws: [458.3, 459.8, 461.1, 463, 464.8, 466.8, 468.5] }, { us: [101.4, 99.8, 98.3, 96.7], ws: [447.3, 449.3, 451.1, 453, 454.9, 456.3, 457.9] }, { us: [101.5, 99.7, 97.8, 95.9], ws: [465.6, 467, 468.6, 470.3, 471.7, 473] },
  { us: [110, 108, 106.2, 104.4], ws: [481.6, 483, 484.4, 486.3, 487.7, 489] }, { us: [102.1, 100.6, 98.9, 97.4, 95.8], ws: [488, 489.5] }, { us: [93.6], ws: [481.6, 483.3, 485, 486.3] },
  { us: [109.9, 107.9, 106.1, 104.3, 102.2, 100.3, 98.4, 96.5], ws: [497, 498.7, 500.2, 501.8, 503.2, 504.8] }, { us: [107.8, 106.3, 104.7, 102.8, 100.9, 99, 97.2], ws: [511.6, 513.4, 515.3, 517.2] },
];
const TOP = ROOF + 0.35;
const roof: Partial<Massing> = {
  volumes: [
    { u: [95.5, 101.8], w: [476, 485.7], y0: TOP - 0.2, eave: 68.1, roof: "flat", facade: STONE, floors: 1, bands: [], coping: true, roofColor: "aertsonSlate" }, { u: [95.7, 101.2], w: [459, 462.2], y0: TOP - 0.2, eave: 68, roof: "flat", facade: STONE, floors: 1, bands: [], coping: true, roofColor: "aertsonSlate" }, { u: [101, 103.4], w: [459, 463.6], y0: TOP - 0.2, eave: 68, roof: "flat", facade: STONE, floors: 1, bands: [], coping: true, roofColor: "aertsonSlate" },
  ],
  slabs: [
    ...FIELDS.flatMap(({ us, ws }) => [slab([us.at(-1)! - 0.7, us[0]! + 0.7], [ws[0]! - 0.7, ws.at(-1)! + 0.7], TOP, 0.12, "recPole"), ...us.flatMap((u) => ws.flatMap((w) => [unit(u, w, TOP + 0.12, 0.92, 0.92, 1, "bakerMetal"), unit(u, w, TOP + 1.12, 0.56, 0.56, 0.03, "aertsonDark")]))]),
    unit(105, 474.9, TOP, 2.8, 1.9, 1.7, "recWhite"), unit(105, 473.5, TOP, 2.6, 0.8, 1.7, "recPole"), unit(100.8, 493.8, TOP, 3.4, 1.7, 1.7, "recWhite"), unit(100.8, 495.1, TOP, 3, 0.8, 1.7, "recPole"), unit(94, 508.3, TOP, 3.8, 2.5, 1.5, "bakerMetal"), unit(93.4, 461, TOP, 3, 2.8, 1.4, "bakerMetal"), unit(101, 508.6, TOP, 1.2, 2.2, 1.2, "bakerMetal"),
  ],
  tubes: [508.3, 461].map((w): Tube => ({ from: [92, w, TOP + 0.9], to: [91.2, w, TOP + 0.9], radius: 0.55, endRadius: 0.7, tone: "recWhite", mouth: "aertsonDark" })),
};

// ---------------------------------------------------------------- Adelicia Street
const LANDING = 4.3, WALL = P_S - 0.18, STREET = (w: number): number => 2.2 + ((w - 460) * 1.1) / 58; // sidewalk height, it climbs to the east
const DOORS = Array.from({ length: 7 }, (_, k) => ({ c: r2(464.8 + 8.17 * k), text: String(1918 - 2 * k) }));
/** Patches of vine on the face and sides of a portal pier. */
const ivy = (front: number, c: number, g: number, seed: number): Slab[] => Array.from({ length: 14 }, (_, i): Slab => {
  const at = (seed * 3 + i * 5) % 11, wide = 0.12 + (at % 3) * 0.07, shift = ((at % 5) - 2) * 0.15;
  return slab([front - 0.03 - (at % 3) * 0.02, front + 0.05], [r2(c + shift - wide / 2), r2(c + shift + wide / 2)], r2(g + 0.1 + i * 0.34), 0.6 + (at % 4) * 0.2, (["mulch", "calhounOlive", "stripDeck"] as const)[at % 3]!);
});
function stoop({ c, text }: { c: number; text: string }, k: number): Partial<Massing> {
  const g = STREET(c), front = 70.05, VINE = "uclubFrame" as const, risers = Math.round((LANDING - g) / 0.17), rise = (LANDING - g) / risers, foot = c + 1.75;
  return {
    slabs: [
      // Portal: two ivy covered piers and a deep head, concrete landing between them
      ...[-1.25, 1.25].flatMap((d) => [slab([front, WALL], [c + d - 0.42, c + d + 0.42], g - 0.4, 8.05 - g + 0.4, VINE), ...ivy(front, c + d, g, k * 2 + (d > 0 ? 1 : 0))]),
      slab([front, WALL], [c - 1.67, c + 1.67], 6.95, 1.1, VINE), slab([front - 0.05, front], [c - 1.4, c - 0.9], 7.1, 0.6, "stripDeck"), slab([front - 0.05, front], [c - 0.5, c - 0.1], 7.3, 0.7, "mulch"), slab([front - 0.07, front], [c + 0.2, c + 1.1], 7.6, 0.4, "calhounOlive"), slab([front - 0.03, WALL], [c - 0.85, c + 0.85], 6.65, 0.32, "adeliciaStone"), slab([front - 0.04, WALL], [c - 1.72, c + 1.72], 8.05, 0.12, "adeliciaStone"),
      slab([front - 0.05, WALL], [c - 0.85, c + 0.85], g - 0.5, LANDING - g + 0.5, "adeliciaStone"), onFace("S", WALL, [c - 0.62, c + 0.62], LANDING, 2.35, 0.03, "adeliciaStone"), onFace("S", WALL, [c - 0.5, c + 0.5], LANDING, 2.2, 0.05, "garlandInside"), onFace("S", WALL, [c + 0.34, c + 0.4], LANDING + 0.95, 0.18, 0.1, "medSilver"),
      // Balcony over the door, planted on its front
      slab([71.1, WALL], [c - 2.35, c + 2.35], S_SILL - 0.15, 0.17, "adeliciaStone"), slab([front + 0.1, front + 0.7], [c - 1.5, c + 1.5], 8.17, 0.2, "ivy"),
      // Steps along the wall, down to the east
      ...Array.from({ length: risers - 1 }, (_, i) => slab([70.95, WALL], [r2(foot - 0.15 + i * 0.29), r2(foot + 0.15 + i * 0.29)], g - 0.4, r2(LANDING - rise * (i + 1) - g + 0.4), "adeliciaStone")),
      // Beds with a low curb on both sides
      ...([[c - 3.9, c - 1.8], [c + 1.8, c + 3.5]] as Span[]).flatMap((w, i) => { const u: Span = [70.2, i ? 70.85 : WALL]; return [slab(u, w, g - 0.4, 0.62, "adeliciaStone"), slab([u[0] + 0.12, u[1] - 0.12], [w[0] + 0.12, w[1] - 0.12], g + 0.2, 0.06, "mulch")]; }),
      ...(k % 3 === 0 ? [slab([70.4, 71.7], [c - 3.8, c - 1.9], g + 0.2, 0.9, "ivy")] : []),
    ],
    wallBands: ([-2.55, 2.65] as const).map((d): WallBand => ({ path: facePath("S", WALL, [c + d - 0.47, c + d + 0.47]), y: [4.65], h: 1.6, glass: "night", calm: CALM, frame: "pewter", pitch: 0.47, rails: [0.8] })),
    fences: [
      { points: [[front + 0.05, c - 0.83], [front + 0.05, c + 0.83]], y: LANDING, height: 1, pitch: 0.16, tone: "recPole" }, { points: [[71.15, c - 1.7], [71.15, c - 2.3], [WALL, c - 2.3]], y: S_SILL, height: 1, pitch: 0.16, tone: "recPole" }, { points: [[71.15, c + 1.7], [71.15, c + 2.3], [WALL, c + 2.3]], y: S_SILL, height: 1, pitch: 0.16, tone: "recPole" },
      { points: [[71, foot], [71, r2(foot + (risers - 1) * 0.29)]], y: [LANDING, r2(g + rise)], height: 0.9, pitch: 1.1, tone: "recPole" },
    ],
    doors: [{ ...onWall("S", WALL - 0.05, c), y: LANDING, width: 1.05, height: 2.2, visual: false }],
    signs: [{ ...onWall("S", front - 0.05, c), y0: 6.68, width: 1.1, height: 0.27, text, bg: "transparent", fg: "#4a463f", fontScale: 1.6 }],
  };
}
const stoops = DOORS.map(stoop);
const lamp = (u: number, w: number, y: number, arm: 1 | -1): Tube[] => [{ from: [u, w, y - 0.4], to: [u, w, y + 0.9], radius: 0.16, endRadius: 0.1, tone: "iron" }, { from: [u, w, y + 0.9], to: [u, w, y + 5.4], radius: 0.08, endRadius: 0.06, tone: "iron" }, { from: [u, w, y + 5.35], to: [u + arm * 0.9, w, y + 5.75], radius: 0.045, tone: "iron" }, { from: [u + arm * 0.9, w, y + 5.1], to: [u + arm * 0.9, w, y + 5.8], radius: 0.26, endRadius: 0.08, tone: "iron" }, { from: [u + arm * 0.9, w, y + 4.75], to: [u + arm * 0.9, w, y + 5.1], radius: 0.16, endRadius: 0.25, tone: "recWhite" }];
const box4 = (u: Span, w: Span, tone: "commonsWalk" | "mulch" | "paving"): Pavement => ({ points: [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]], tone });
const STRIPS: Span[] = [[459.7, 464], [465.9, 472.3], [474.1, 480.4], [482.3, 488.6], [490.6, 497], [498.8, 505.1], [507, 518.7]], N_STRIPS: Span[] = [[447, 456], [461, 477], [494, 504], [506, 519]];
const hedgeBall = (u: number, w: number, h = 0.85, r = 0.55): GardenPlant => ({ kind: "evergreen", u, w, h, r, seed: Math.round(w * 7) });
const street: Partial<Massing> = {
  slabs: [
    // Garage entrance in the southeast corner, a yellow clearance bar under its lintel
    onFace("S", WALL, [518.5, 525.5], 2.8, 3.3, 0.03, "divinityDark"), onFace("S", WALL, [519.4, 525.1], 2.8, 2.1, 0.05, "olinGlass"), onFace("S", WALL, [518.8, 525.2], 5.72, 0.32, 0.16, "recYellow"), onFace("S", WALL, [518.4, 525.6], 6.1, 0.4, 0.1, "adeliciaStone"),
    // Canopy over the restaurant front, plaza planter and gate wall
    slab([72.2, 74.4], [449.6, 460.3], 5.7, 0.22, "medSilver"), slab([72.1, 72.3], [449.5, 460.3], 5.6, 0.42, "medSilver"), slab([84, 88.2], [439.8, 441.3], 5.4, 0.22, "medSilver"), slab([71, 73.3], [454.3, 457.4], 1.6, 1.15, "adeliciaStone"), slab([71.2, 73.1], [454.5, 457.2], 2.75, 0.3, "ivy"), slab([70.6, 70.9], [457.6, 460], 1.6, 1.8, "adeliciaStone"), slab([70.6, 73.9], [459.7, 460], 1.6, 1.8, "adeliciaStone"), slab([71.8, 73.4], [448, 450.2], 1.2, 0.85, "adeliciaStone"), slab([71.2, 71.8], [448, 450.2], 1.2, 0.6, "adeliciaStone"),
    // Rotunda terrace: low wall that follows the drum
    ...Array.from({ length: 13 }, (_, i) => drumBox(-14 + i * 9.6, 1.42, [7.7, 7.95], 0.4, 1.35, "adeliciaStone")),
    ...[480.2, 487.6, 510.6].flatMap((w) => [unit(68.3, w, STREET(w) - 0.2, 0.32, 0.3, 1.65, "iron"), unit(68.12, w, STREET(w) + 1, 0.04, 0.2, 0.3, "signBlue")]), unit(69.2, 447.4, 1.4, 0.55, 0.55, 1.05, "recPole"),
  ],
  signs: [{ ...onWall("S", WALL - 0.17, 520.6), y0: 5.73, width: 2.6, height: 0.3, text: "DO NOT ENTER", bg: "transparent", fg: "#1c1c1c", fontScale: 1.6 }, { ...onWall("S", WALL - 0.17, 523.9), y0: 5.73, width: 1.6, height: 0.3, text: "ENTER", bg: "transparent", fg: "#1c1c1c", fontScale: 1.6 }],
  fences: [{ points: Array.from({ length: 13 }, (_, i) => drumAt(-14 + i * 9.6, 7.82)), y: 1.75, height: 0.9, pitch: 0.35, tone: "recPole" }],
  tubes: [...deckShrubs, ...[441.6, 464.9, 489.4, 514].flatMap((w) => lamp(68.5, w, STREET(w), 1)), ...[466, 486, 505].flatMap((w) => lamp(123.6, w, 0.4, -1))],
  doors: [{ ...onWall("S", 74.25, 454.4), y: 2.25, width: 1.9, height: 2.3, glazed: true }, { ...onWall("S", 73.1, 445), y: 1.6, width: 1.6, height: 2.4, glazed: true, openAir: true }],
  pavements: [
    box4([67.9, 72], [440, 527.3], "commonsWalk"), box4([68, 72], [518.8, 525.4], "paving"), box4([70, 74.4], [449, 460], "commonsWalk"), ...STRIPS.map((w) => box4([68.05, 69.1], w, "mulch")),
    box4([119.9, 122.3], [476, 494], "paving"), ...([[460.3, 476], [494, 527]] as Span[]).map((w) => box4([119.95, 121], w, "mulch")), ...N_STRIPS.map((w) => box4([122.9, 124.1], w, "mulch")), box4([121, 122.9], [460, 527], "commonsWalk"),
    { points: [...arc(DRUM.u, DRUM.w, 8.1, 160, 290, 12), ...arc(DRUM.u, DRUM.w, 9.4, 290, 160, 12)], tone: "mulch" }, { points: [...noseLine(1, BAY), ...noseLine(-4.4, BAY).reverse()], tone: "commonsWalk" }, { points: [...noseLine(-0.1, BAY).slice(0, 6), ...noseLine(-1.7, BAY).slice(0, 6).reverse()], tone: "mulch" },
  ],
  plants: [
    ...deckPlants, ...Array.from({ length: 13 }, (_, i) => { const [u, w] = drumAt(-14 + i * 9.6, 8.7); return hedgeBall(u, w); }), ...[461.4, 462.8, 464.2, 465.6, 467, 470.4, 471.8, 473.2].map((w) => hedgeBall(120.5, w)), ...[509.4, 513.2, 517.6].map((w) => hedgeBall(120.5, w, 1.1, 0.6)),
    ...STRIPS.map((w, i): GardenPlant => ({ kind: "greenTree", u: 68.6, w: (w[0] + w[1]) / 2 + 1, h: 4.2, r: 1.2, seed: i + 40 })), ...DOORS.flatMap(({ c }, i): GardenPlant[] => [{ kind: "tanTuft", u: 70.5, w: c + 2.6, h: 0.5, r: 0.5, seed: i + 60 }, ...(i % 3 ? [hedgeBall(71, c - 2.5, 0.7, 0.5), hedgeBall(71.1, c - 3.3, 0.6, 0.45)] : [])]),
    ...[2, 4, 6, 8].map((i) => { const [u, w] = nose(i * 2.65 + 1, -1.5); return hedgeBall(u, w, 0.6, 0.5); }),
  ],
};

const { volumes = [], ...rest } = join(tower, podium, northBase, rotunda, deck, roof, ...stoops, street);
export const ADELICIA: Massing = { grid: 6.7, baseH: 0, bayWidth: 4.3, closedEaves: true, ...rest, volumes };
