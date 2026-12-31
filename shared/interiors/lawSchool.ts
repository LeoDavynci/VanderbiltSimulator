// Vanderbilt Law School, the public ground floor at the 21st Avenue doors: front hall, double height lobby on the courtyard, commons and
// the west stair. There is no floor plan. The outline comes from the exterior fit (LAW_SCHOOL in shared/campusFitsAcademic.ts), positions
// and finishes from one 2015 panorama taken in the lobby, whose eye height sets the scale.
// Seen: lobby glazing, piers, commons, lounge, tables, coffers, stair of 17 risers, planters, red armchairs, desk. Inferred: every depth past
// about 15 m, the front hall east of the armchairs, the ends of both stairs, the room behind the commons screen and all of 21st Avenue.
// Everything is written in meters on the building grid: u runs toward 21st Avenue, w toward Owen. Heights are above this floor.
import type { FinishArea } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanFrame, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanSign, PlanTube, PlanWall } from "../interiorPlan";

type Color = PlanFixture["color"];
type Span = readonly [number, number];
const FRAME: PlanFrame = { px: [200, 1400], uw: [141.8, 143.7], pxPerM: 20, top: "-w" };
const px = (u: number, w: number): PlanPoint => [FRAME.px[0] + (u - FRAME.uw[0]) * FRAME.pxPerM, FRAME.px[1] + (w - FRAME.uw[1]) * FRAME.pxPerM];
const at = (u: number, w: number, y: number): PlanPoint3 => [...px(u, w), y];
const rect = (u: Span, w: Span): PlanRect => { const [x0, y0] = px(u[0], w[0]), [x1, y1] = px(u[1], w[1]); return [x0, x1, y0, y1]; };
const corners = (u: Span, w: Span): PlanPoint[] => [px(u[0], w[0]), px(u[1], w[0]), px(u[1], w[1]), px(u[0], w[1])];
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

const cream: Color = [0.9, 0.85, 0.73, 1], panel: Color = [0.88, 0.86, 0.79, 1], joint: Color = [0.55, 0.52, 0.46, 1], taupe: Color = [0.62, 0.57, 0.48, 1];
const cherry: Color = [0.3, 0.115, 0.07, 1], cherryDark: Color = [0.2, 0.06, 0.04, 1], slate: Color = [0.31, 0.35, 0.32, 1], stone: Color = [0.48, 0.45, 0.41, 1];
const mullion: Color = [0.075, 0.07, 0.075, 1], steel: Color = [0.66, 0.67, 0.68, 1], fascia: Color = [0.56, 0.61, 0.62, 1], pane: Color = [0.75, 0.84, 0.86, 1];
const black: Color = [0.05, 0.05, 0.055, 1], brass: Color = [0.78, 0.58, 0.22, 1], white: Color = [1.05, 1.04, 1, 1], tread: Color = [0.22, 0.2, 0.18, 1], nosing: Color = [0.42, 0.39, 0.34, 1];
const lamp: Color = [1, 0.95, 0.82, 1], warm: Color = [1, 0.85, 0.58, 1], red: Color = [0.55, 0.07, 0.06, 1], olive: Color = [0.37, 0.32, 0.22, 1], leafDark: Color = [0.13, 0.27, 0.12, 1], leafLight: Color = [0.36, 0.48, 0.25, 1];

/** Ceilings: hall and commons, the lobby, the galleries at both its ends, and the wells over the stairs. */
const LOW = 3, HIGH = 8.2, GALLERY = 6.2, WELL = 5.9, GALLERY_FLOOR = 3.5;
/** Lobby ends, back of the galleries and commons sides on u. Hall north wall, commons mouth and end, courtyard glass and wall south of the west stair on w. */
const LOBBY: Span = [158.2, 175.4], GALLERY_DEEP = 2, COMMONS: Span = [162.5, 173.7];
const NORTH = 143, MOUTH = 141.5, END = 122, GLASS = 147.8, SOUTH = 150, WEST_SOUTH = 148.1, WEST = 146, EAST = 212.4;
/** The flights: 17 risers seen, step depth usual. */
const RISERS = 17, RISER = 0.165, TREAD = 0.28, TOP = RISERS * RISER, RUN = RISERS * TREAD;
const STAIR = { foot: 157, w: [145.55, 148] as Span, end: 149.9 } as const;
const STUB = { foot: 193.5, w: [143.1, 145.3] as Span } as const;
const STUB_END = STUB.foot + RUN + 0.1;
const GLASS_TOP = 7.2, DOOR = 2.35;

const fixtures: PlanFixture[] = [], prisms: PlanPrism[] = [], beams: PlanBeam[] = [], tubes: PlanTube[] = [], signs: PlanSign[] = [], furniture: PlanFurniture[] = [];

/** Trim nobody bumps into, a lamp that only glows, something solid, and scenery overhead that stops the camera but never a walker. */
const box = (u: Span, w: Span, y: number, h: number, color: Color, surface?: PlanFixture["surface"]): void => { fixtures.push({ rect: rect(u, w), y, h, color, surface }); };
const beam = (from: PlanPoint3, to: PlanPoint3, size: readonly [number, number], color: Color): void => { beams.push({ from, to, size, color }); };
const glass = (u: Span, w: Span, y: number, h: number): void => { prisms.push({ points: corners(u, w), y, h, color: pane, glass: true }); };

/** Cream panelled pier with cherry sides on a slate foot. `out` is how far it stands off its wall, which lies at `w`, toward `side`. */
function pier(u: number, w: number, side: 1 | -1, out: number, sconce = true): void {
  const deep = (d: number): Span => side > 0 ? [w, w + d] : [w - d, w];
  box([u - 0.45, u + 0.45], deep(out), 0, LOW, panel, "solid");
  for (const s of [-1, 1]) box(s < 0 ? [u - 0.56, u - 0.45] : [u + 0.45, u + 0.56], deep(out + 0.03), 0, LOW, cherry, "solid");
  box([u - 0.59, u + 0.59], deep(out + 0.05), 0, 0.35, slate, "solid");
  for (const y of [1.05, 1.75, 2.45]) box([u - 0.45, u + 0.45], deep(out + 0.005), y, 0.02, joint);
  if (sconce) wallLamp(u, w + side * (out + 0.06));
}
function wallLamp(u: number, w: number): void {
  tubes.push({ from: at(u, w, 1.9), to: at(u, w, 2.3), radius: 0.09, color: warm, glow: true });
  for (const y of [1.92, 1.98, 2.2, 2.26]) tubes.push({ from: at(u, w, y), to: at(u, w, y + 0.02), radius: 0.1, color: steel });
}
/** A framed print on a wall that faces `faces`. (u, w) is on the wall face. */
function print(u: number, w: number, faces: "top" | "right" | "bottom" | "left", width: number, text: string, low = 1.25): void {
  const out = faces === "top" || faces === "left" ? -1 : 1, across = faces === "top" || faces === "bottom", height = width * 0.625, h = width / 2 + 0.04;
  const off = (a: number): Span => a > 0 ? [0, a] : [a, 0], [d0, d1] = off(out * 0.04);
  box(across ? [u - h, u + h] : [u + d0, u + d1], across ? [w + d0, w + d1] : [w - h, w + h], low - 0.04, height + 0.08, black);
  signs.push({ at: across ? px(u, w + out * 0.05) : px(u + out * 0.05, w), faces, y: low, width, height, text, style: "art" });
  // The shared prints carry a caption along the bottom. A strip of mat covers it.
  const [m0, m1] = off(out * 0.056), half = width * 0.43;
  box(across ? [u - half, u + half] : [u + m0, u + m1], across ? [w + m0, w + m1] : [w - half, w + half], low + height * 0.07, height * 0.1, [0.93, 0.89, 0.78, 1]);
}
/** Steps as solid blocks climbing toward `dir` on u, with a glass balustrade and brass rail on the open side `rail` (a w). */
function flight(foot: number, dir: 1 | -1, w: Span, rail: number, walkable: boolean): void {
  const along = (a: number, b: number): Span => dir > 0 ? [foot + a, foot + b] : [foot - b, foot - a];
  for (let i = 0; i < RISERS; i++) {
    const top = (i + 1) * RISER, u = along(i * TREAD, (i + 1) * TREAD);
    prisms.push({ points: corners(u, w), y: 0, h: top, color: tread, solid: true, tier: walkable });
    box(along(i * TREAD - 0.012, i * TREAD + 0.05), w, top - 0.03, 0.034, nosing);
    glass(u, [rail - 0.02, rail + 0.02], top, 0.88);
  }
  const line = (a: number): PlanPoint3 => at(foot + dir * a, rail, (a / TREAD) * RISER + 0.95 + RISER);
  beam(line(0), line(RUN), [0.07, 0.06], brass);
  for (let i = 0; i <= 4; i++) { const a = 0.05 + i * (RUN - 0.1) / 4, [x, y, h] = line(a); beam([x, y, h - 0.98], [x, y, h], [0.04, 0.04], mullion); }
}
/** Dark framed glazing in the plane w. Verticals stand at `posts`, bars at `bars`. A door pair is drawn shut, with push bars toward `side`. */
function glazing(u: Span, w: number, top: number, posts: readonly number[], bars: readonly number[], side: 1 | -1, doors?: Span): void {
  glass(u, [w - 0.02, w + 0.02], 0, top);
  for (const p of [u[0] + 0.05, ...posts, u[1] - 0.05]) box([p - 0.05, p + 0.05], [w - 0.09, w + 0.09], 0, top, mullion);
  for (const y of [0, ...bars, top - 0.1]) box(u, [w - 0.08, w + 0.08], y, 0.1, mullion);
  if (!doors) return;
  const mid = (doors[0] + doors[1]) / 2;
  for (const [a, b] of [[doors[0], mid - 0.01], [mid + 0.01, doors[1]]] as const) {
    for (const [p, q] of [[a, a + 0.11], [b - 0.11, b]] as const) box([p, q], [w - 0.05, w + 0.05], 0.02, DOOR, mullion);
    box([a, b], [w - 0.05, w + 0.05], 0.02, 0.28, mullion);
    tubes.push({ from: at(a + 0.06, w + side * 0.11, 1.02), to: at(b - 0.06, w + side * 0.11, 1.02), radius: 0.02, color: steel });
  }
}
/** Tapered black pot with soil. Broad leaves in a mound, or a tall plant of bare canes under drooping leaves. */
function planter(u: number, w: number, tall: boolean): void {
  prisms.push({ points: times(12, (i) => px(u + 0.27 * Math.cos(i * Math.PI / 6), w + 0.27 * Math.sin(i * Math.PI / 6))), y: 0, h: 0.72, color: black, solid: true });
  tubes.push({ from: at(u, w, 0), to: at(u, w, 0.74), radius: 0.24, endRadius: 0.35, color: black }, { from: at(u, w, 0.68), to: at(u, w, 0.78), radius: 0.38, color: black });
  const frond = (y: number, turn: number, reach: number, rise: number, wide: number, color: Color): void => {
    const a = turn * Math.PI / 180, point = (r: number, h: number): PlanPoint3 => at(u + r * Math.cos(a), w + r * Math.sin(a), y + h);
    beam(point(0.02, 0), point(reach * 0.55, rise), [wide, 0.014], color);
    beam(point(reach * 0.55, rise), point(reach, rise * 0.35), [wide * 0.6, 0.012], color);
  };
  if (!tall) {
    for (let i = 0; i < 30; i++) frond(0.8 + (i % 3) * 0.14, i * 137.5, 0.36 + (i % 4) * 0.06, 0.16 + (i % 3) * 0.13, 0.13, i % 2 ? leafLight : leafDark);
    return;
  }
  for (const [i, turn] of [20, 140, 260].entries()) {
    const a = turn * Math.PI / 180;
    tubes.push({ from: at(u, w, 0.7), to: at(u + 0.16 * Math.cos(a), w + 0.16 * Math.sin(a), 1.75 + i * 0.22), radius: 0.018, color: [0.45, 0.36, 0.24, 1] });
  }
  for (let i = 0; i < 54; i++) frond(1.1 + (i % 9) * 0.14, i * 137.5, 0.42 + (i % 5) * 0.07, 0.12 + (i % 4) * 0.06, 0.06, i % 3 ? leafDark : leafLight);
}

// Walls. Each stands with its middle on the edge of the floor.
const wall = (dir: "x" | "y", line: number, from: number, to: number, extra: Pick<PlanWall, "openings" | "height"> = {}): PlanWall =>
  dir === "x" ? { dir, at: px(0, line)[1], from: px(from, 0)[0], to: px(to, 0)[0], t: 4, ...extra } : { dir, at: px(line, 0)[0], from: px(0, from)[1], to: px(0, to)[1], t: 4, ...extra };
const gap = (dir: "x" | "y", a: number, b: number, opening: Omit<PlanOpening, "a" | "b">): PlanOpening => {
  const on = (p: number): number => dir === "x" ? px(p, 0)[0] : px(0, p)[1];
  return { a: on(a), b: on(b), ...opening };
};
const walls: PlanWall[] = [
  wall("x", NORTH, WEST, LOBBY[0], { openings: [gap("x", 151.6, 152.6, { kind: "shut" })] }), wall("y", LOBBY[0], MOUTH, NORTH), wall("x", MOUTH, LOBBY[0], COMMONS[0]),
  wall("x", MOUTH, COMMONS[1], LOBBY[1]), wall("y", LOBBY[1], MOUTH, NORTH),
  wall("x", NORTH, LOBBY[1], EAST, { openings: [gap("x", 205.2, 206.2, { kind: "shut" })] }),
  wall("y", EAST, NORTH, SOUTH, { height: LOW + 0.02, openings: [gap("y", 143.3, 144.7, { kind: "fullGlass" }), gap("y", 144.9, 148.3, { kind: "exit", name: "21st Avenue", glazed: true }), gap("y", 148.5, 149.8, { kind: "fullGlass" })] }),
  wall("x", SOUTH, LOBBY[1], EAST, { openings: [gap("x", 199.6, 200.6, { kind: "shut" })] }), wall("y", LOBBY[1], GLASS, SOUTH),
  wall("y", LOBBY[0], GLASS - 0.1, WEST_SOUTH), wall("x", WEST_SOUTH, WEST, LOBBY[0]),
  wall("y", WEST, NORTH, WEST_SOUTH, { openings: [gap("y", 143.7, 144.7, { kind: "shut" })] }),
  wall("y", STAIR.end, STAIR.w[0], WEST_SOUTH), wall("y", STUB_END, NORTH, STUB.w[1]),
  wall("y", COMMONS[0], END, MOUTH), wall("y", COMMONS[1], END, MOUTH), wall("x", END, COMMONS[0], 166.9), wall("x", END, 173.1, COMMONS[1]),
];

// Courtyard side of the lobby: tall bays between piers, with a shut door pair on each side of the pier the panorama faces.
const PIERS = [160.2, 164.7, 169.2, 173.7], PIER = 0.62, DOOR_PIER = 2;
for (let i = 0; i <= PIERS.length; i++) {
  const a = i ? PIERS[i - 1]! + PIER : LOBBY[0] + 0.1, b = i < PIERS.length ? PIERS[i]! - PIER : LOBBY[1] - 0.1;
  const doors: Span | undefined = i === DOOR_PIER ? [b - 2.1, b - 0.1] : i === DOOR_PIER + 1 ? [a + 0.1, a + 2.1] : undefined;
  if (!doors) {
    glazing([a, b], GLASS, GLASS_TOP, b - a > 2 ? [a + (b - a) / 3, a + (b - a) * 2 / 3] : [], [0.9, DOOR + 0.05, 3.7, 5, 6.2], -1);
    continue;
  }
  const mid = (doors[0] + doors[1]) / 2, beside: Span = i === DOOR_PIER ? [a, doors[0]] : [doors[1], b];
  glazing([a, b], GLASS, GLASS_TOP, [i === DOOR_PIER ? doors[0] - 0.05 : doors[1] + 0.05], [DOOR + 0.05, 3.7, 5, 6.2], -1, doors);
  // Above the doors a middle post carries the grid on, and the sidelight has a rail.
  box([mid - 0.05, mid + 0.05], [GLASS - 0.09, GLASS + 0.09], DOOR + 0.05, GLASS_TOP - DOOR - 0.05, mullion);
  box(beside, [GLASS - 0.08, GLASS + 0.08], 0.9, 0.1, mullion);
}
for (const u of PIERS) {
  box([u - PIER - 0.03, u + PIER + 0.03], [GLASS - 0.25, GLASS + 0.1], 0, HIGH, cream, "solid");
  box([u - 0.42, u + 0.42], [GLASS - 0.45, GLASS - 0.25], 0, GLASS_TOP, cherry, "solid");
  box([u - 0.45, u + 0.45], [GLASS - 0.48, GLASS - 0.25], 0, 0.38, slate, "solid");
  for (let y = 1; y < GLASS_TOP; y += 0.62) box([u - 0.42, u + 0.42], [GLASS - 0.455, GLASS - 0.45], y, 0.012, cherryDark);
  wallLamp(u, GLASS - 0.5);
}
box(LOBBY, [GLASS - 0.12, GLASS + 0.12], GLASS_TOP, HIGH + 0.15 - GLASS_TOP, cream, "solid");
box(LOBBY, [GLASS - 0.3, GLASS - 0.12], GLASS_TOP, 0.12, fascia);

// Galleries over the lobby, as scenery: one at each end, and a bowed one over the commons mouth. Nobody can get up there.
for (const [end, s] of [[LOBBY[0], -1], [LOBBY[1], 1]] as const) {
  const deep = end + s * GALLERY_DEEP, u: Span = s < 0 ? [deep, end] : [end, deep], south = s < 0 ? WEST_SOUTH - 0.1 : GLASS + 0.1;
  box(u, [NORTH + 0.1, south], LOW, GALLERY_FLOOR - LOW, white, "platform");
  box([end - 0.04, end + 0.04], [NORTH + 0.1, GLASS - 0.1], GALLERY_FLOOR - 0.24, 0.26, fascia);
  box([end - 0.05, end + 0.05], [NORTH + 0.1, GLASS - 0.1], GALLERY, 0.3, fascia);
  glass([end - 0.015, end + 0.015], [NORTH + 0.1, GLASS - 0.1], GALLERY_FLOOR, 0.98);
  beam(at(end, NORTH + 0.1, GALLERY_FLOOR + 1), at(end, GLASS - 0.1, GALLERY_FLOOR + 1), [0.07, 0.05], cherry);
  for (let i = 0; i <= 3; i++) box([end - 0.025, end + 0.025], [NORTH + 0.15 + i * 1.5, NORTH + 0.19 + i * 1.5], GALLERY_FLOOR, 1, mullion);
  // Its back wall is the edge of the hall ceiling: a cherry door case and a lit sign of life behind the rail.
  box(s < 0 ? [deep, deep + 0.05] : [deep - 0.05, deep], [143.5, 144.5], GALLERY_FLOOR, 2.15, cherry);
  for (const w of [144.2, 146.4]) tubes.push({ from: at(end + s, w, GALLERY - 0.01), to: at(end + s, w, GALLERY - 0.03), radius: 0.1, color: lamp, glow: true });
  signs.push({ at: px(end - s * 0.06, 145.4), faces: s < 0 ? "right" : "left", y: LOW + 0.05, width: 0.42, height: 0.16, text: "EXIT", style: "exit" });
}
// The well over the west stair is shut off from the gallery beside it.
box([LOBBY[0] - GALLERY_DEEP - 0.05, LOBBY[0] - GALLERY_DEEP + 0.05], [STAIR.w[0] - 0.05, WEST_SOUTH], LOW, GALLERY - LOW, cream, "platform");
const BOW = 2.4, SEGMENTS = 14;
const bow = (i: number, out = 0): Span => { const t = i / SEGMENTS; return [LOBBY[0] + 0.12 + t * (LOBBY[1] - LOBBY[0] - 0.24), MOUTH + (BOW + out) * Math.sin(Math.PI * t) ** 0.6]; };
const bowed = (out: number): PlanPoint[] => times(SEGMENTS + 1, (i) => px(...bow(i, out)));
prisms.push({ points: bowed(0), y: LOW, h: GALLERY_FLOOR - LOW, color: white, solid: true }, { points: bowed(0.05), y: GALLERY_FLOOR - 0.12, h: 0.13, color: fascia });
for (let i = 0; i < SEGMENTS; i++) {
  const a = bow(i, -0.06), b = bow(i + 1, -0.06), rise = (y: number): [PlanPoint3, PlanPoint3] => [at(...a, y), at(...b, y)];
  beams.push({ from: at(...a, GALLERY_FLOOR + 0.48), to: at(...b, GALLERY_FLOOR + 0.48), size: [0.02, 0.92], color: pane, glass: true });
  beam(...rise(GALLERY_FLOOR + 1), [0.07, 0.05], cherry);
  if (i) beam(at(...a, GALLERY_FLOOR), at(...a, GALLERY_FLOOR + 1), [0.03, 0.03], mullion);
}
for (const i of [3, 5, 7, 9, 11]) { const [u, w] = bow(i, -1); tubes.push({ from: at(u, w, LOW - 0.002), to: at(u, w, LOW - 0.02), radius: 0.12, color: lamp, glow: true }); }
box(COMMONS, [MOUTH, MOUTH + 0.05], GALLERY_FLOOR, HIGH - GALLERY_FLOOR, cream);
for (const u of [COMMONS[0], 165.3, 168.1, 170.9, COMMONS[1]]) box([u - 0.16, u + 0.16], [MOUTH, MOUTH + 0.1], GALLERY_FLOOR, HIGH - GALLERY_FLOOR, cherry);

// Front hall: piers along both walls, armchairs, prints, a desk facing the doors and a second flight that is roped off.
const HALL_FACE = { north: NORTH + 0.1, south: SOUTH - 0.1 } as const;
for (const u of [177.9, 182.7, 187.5, 192.2, 208.4]) pier(u, HALL_FACE.north, 1, 0.3);
for (const u of [177.9, 182.7, 187.5, 192.2, 197, 203, 208.4]) pier(u, HALL_FACE.south, -1, 0.3);
for (const [i, u] of [180.3, 185.1, 189.85].entries()) { print(u, HALL_FACE.north, "bottom", 1.5, ["garland", "furman", "calhoun"][i]!); print(u, HALL_FACE.south, "top", 1.5, ["furman", "calhoun", "garland"][i]!); }
print(194.6, HALL_FACE.south, "top", 1.5, "furman");
for (const u of [184.5, 185.5, 189.4, 190.4]) furniture.push({ kind: "armchair", at: px(u, HALL_FACE.north + 0.5), turn: 180, size: [0.8, 0.8], color: red, trim: cherryDark });
furniture.push({ kind: "loungeChair", at: px(180.3, HALL_FACE.north + 0.4), turn: 180, size: [1.3, 0.6, 0.62], color: [0.72, 0.5, 0.28, 1], trim: cherryDark });
const COFFERS = [180.3, 185.1, 189.85, 194.6, 200, 205.7];
for (const u of COFFERS) {
  box([u - 1.4, u + 1.4], [145.55, 147.45], LOW + 0.29, 0.02, lamp, "glow");
  for (const d of [-0.5, 0.5]) {
    tubes.push({ from: at(u + d, 145.4, LOW - 0.12), to: at(u + d, 147.6, LOW - 0.12), radius: 0.035, color: white, glow: true });
    for (const w of [145.6, 147.4]) beam(at(u + d, w, LOW - 0.1), at(u + d, w, LOW + 0.29), [0.012, 0.012], steel);
  }
}
const DESK: { u: Span; w: Span } = { u: [203.2, 204], w: [146.3, 148.7] };
box(DESK.u, DESK.w, 0, 1.04, cherry, "solid");
box([DESK.u[0] - 0.05, DESK.u[1] + 0.05], [DESK.w[0] - 0.05, DESK.w[1] + 0.05], 1.04, 0.05, cherryDark);
box([DESK.u[0] - 0.02, DESK.u[1] + 0.02], [DESK.w[0] - 0.02, DESK.w[1] + 0.02], 0, 0.12, slate);
for (const w of [146.9, 147.5, 148.1]) for (const u of [DESK.u[0] - 0.006, DESK.u[1]]) box([u, u + 0.006], [w - 0.008, w + 0.008], 0.14, 0.88, cherryDark);
tubes.push({ from: at(203.6, 146.7, 1.09), to: at(203.6, 146.7, 1.38), radius: 0.02, color: brass }, { from: at(203.6, 146.7, 1.36), to: at(203.6, 146.7, 1.56), radius: 0.16, endRadius: 0.1, color: warm, glow: true });
box([203.55, 203.59], [147.35, 147.85], 1.2, 0.32, black);
box([203.5, 203.64], [147.5, 147.7], 1.09, 0.12, black);
furniture.push({ kind: "officeChair", at: px(202.5, 147.5), turn: 90 });
flight(STUB.foot, 1, STUB.w, STUB.w[1] + 0.03, false);
const ROPE = { u: STUB.foot - 0.35, w: [STUB.w[0] + 0.12, STUB.w[1] - 0.05] as Span };
for (const w of ROPE.w) tubes.push({ from: at(ROPE.u, w, 0), to: at(ROPE.u, w, 0.03), radius: 0.16, color: brass }, { from: at(ROPE.u, w, 0), to: at(ROPE.u, w, 0.98), radius: 0.03, color: brass });
prisms.push({ points: corners([ROPE.u - 0.02, ROPE.u + 0.02], [NORTH + 0.1, STUB.w[1]]), y: 0.8, h: 0.07, color: red, solid: true });

// West stair, climbing to a shut door on its landing.
flight(STAIR.foot, -1, STAIR.w, STAIR.w[0] + 0.03, true);
const HEAD = STAIR.foot - RUN;
prisms.push({ points: corners([STAIR.end, HEAD], STAIR.w), y: 0, h: TOP, color: cream, solid: true, tier: true });
box([STAIR.end + 0.1, HEAD], STAIR.w, TOP, 0.012, tread);
glass([STAIR.end + 0.1, HEAD], [STAIR.w[0] + 0.01, STAIR.w[0] + 0.05], TOP, 0.98);
beam(at(STAIR.end + 0.1, STAIR.w[0] + 0.03, TOP + 1), at(HEAD, STAIR.w[0] + 0.03, TOP + 1), [0.07, 0.06], brass);
beam(at(STAIR.foot, STAIR.w[1] - 0.08, 0.95 + RISER), at(HEAD, STAIR.w[1] - 0.08, 0.95 + TOP), [0.06, 0.06], brass);
const LANDING = STAIR.end + 0.1;
box([LANDING, LANDING + 0.04], [146.05, 147.55], TOP, 2.2, mullion);
for (const [a, b] of [[146.14, 146.77], [146.83, 147.46]] as const) box([LANDING, LANDING + 0.06], [a, b], TOP, 2.1, cherry);
for (const w of [146.68, 146.9]) box([LANDING + 0.06, LANDING + 0.1], [w, w + 0.03], TOP + 0.95, 0.2, steel);
box([LANDING, LANDING + 0.03], [145.75, 147.85], TOP + 2.35, 0.55, [0.86, 0.96, 1.06, 1], "glow");
for (const w of [145.73, 146.4, 147.1, 147.8]) box([LANDING, LANDING + 0.05], [w, w + 0.06], TOP + 2.35, 0.55, mullion);
box([150.4, 156], [146.4, 147.1], WELL - 0.03, 0.02, lamp, "glow");
print(154.9, NORTH + 0.1, "bottom", 1.2, "calhoun");
pier(157.3, NORTH + 0.1, 1, 0.2, false);

// Commons: lounge on carpet behind a row of pillars, a slate aisle, and tables along the east wall under dish pendants.
// The first pillar stands in the mouth, across from one half sunk in the east wall.
const pillars: Span[] = [...[141.85, 138, 134, 130, 126].map((w): Span => [165, w]), [COMMONS[1], 141]];
for (const [u, w] of pillars) {
  box([u - 0.45, u + 0.45], [w - 0.4, w + 0.4], 0, LOW, panel, "solid");
  for (const s of [-1, 1]) box([u - 0.47, u + 0.47], s < 0 ? [w - 0.5, w - 0.4] : [w + 0.4, w + 0.5], 0, LOW, cherry, "solid");
  box([u - 0.5, u + 0.5], [w - 0.53, w + 0.53], 0, 0.35, slate, "solid");
  for (const y of [1.05, 1.75, 2.45]) box([u - 0.455, u + 0.455], [w - 0.4, w + 0.4], y, 0.02, joint);
  wallLamp(u + (u > 170 ? -0.52 : 0.52), w); // toward the aisle
}
for (const [i, w] of [136, 132, 128].entries()) furniture.push(
  { kind: "sofa", at: px(163.1, w), turn: 90, size: [2, 0.85], count: 3, color: olive, trim: cherryDark }, { kind: "coffeeTable", at: px(164.45, w), turn: 90, size: [1.1, 0.6], color: cherry, trim: cherryDark },
  ...[-0.55, 0.55].slice(0, i === 1 ? 1 : 2).map((d): PlanFurniture => ({ kind: "armchair", at: px(165.95, w + d), turn: 270, size: [0.85, 0.8], color: olive, trim: cherryDark })));
furniture.push({ kind: "sofa", at: px(163.1, 139.9), turn: 90, size: [2, 0.85], count: 3, color: olive, trim: cherryDark }, { kind: "coffeeTable", at: px(164.4, 139.9), turn: 90, size: [0.9, 0.55], color: cherry, trim: cherryDark });
for (const [i, w] of [139.6, 136, 132, 128].entries()) print(COMMONS[0] + 0.1, w, "right", i ? 1.6 : 2.2, ["calhoun", "garland", "furman", "calhoun"][i]!, 1.2);
furniture.push(...times(8, (i): PlanFurniture => ({ kind: "table", at: px(171.75, 138.9 - i * 2.1), turn: 90, size: [1.25, 0.75], color: [0.4, 0.36, 0.28, 1], trim: black, count: 4 })));
for (const w of [136.6, 132.4, 128.2, 124]) for (const d of [-0.42, 0.42]) box([COMMONS[1] - 0.2, COMMONS[1] - 0.1], [w + d - 0.06, w + d + 0.06], 0, LOW, cherry);
for (const w of [136.6, 132.4, 128.2, 124]) wallLamp(COMMONS[1] - 0.14, w);
for (const [i, w] of [138.6, 134.5, 130.3, 126.1].entries()) print(COMMONS[1] - 0.1, w, "left", 1.3, ["furman", "calhoun", "garland", "furman"][i]!);
const DISHES = [166.7, 171.4], ROWS = [138.6, 134.4, 130.2, 126];
for (const u of DISHES) for (const w of ROWS) {
  tubes.push({ from: at(u, w, LOW + 0.33), to: at(u, w, 2.62), radius: 0.012, color: steel }, { from: at(u, w, 2.68), to: at(u, w, 2.58), radius: 0.44, endRadius: 0.3, color: white },
    { from: at(u, w, 2.58), to: at(u, w, 2.55), radius: 0.24, endRadius: 0.2, color: lamp, glow: true });
}
for (const u of [168, 170]) box([u - 0.09, u + 0.09], [123, 140.5], LOW - 0.02, 0.015, white);
for (const w of [123, 140.32]) box([168.09, 169.91], [w, w + 0.18], LOW - 0.02, 0.015, white);
glazing([167, 173], END, 2.65, [168.95, 171.05], [], 1, [169, 171]);
box([166.9, 173.1], [END - 0.1, END + 0.1], 2.65, LOW - 2.65, cream, "solid");
signs.push({ at: px(170, END + 0.12), faces: "bottom", y: 2.75, width: 0.42, height: 0.16, text: "EXIT", style: "exit" });

planter(162.9, 146.9, true);
planter(175.2, 147, true);
planter(164.9, 143, false);
planter(173.2, 142.4, false);
// Litter bin in the same black as the pots.
prisms.push({ points: times(12, (i) => px(172.7 + 0.26 * Math.cos(i * Math.PI / 6), 140.9 + 0.26 * Math.sin(i * Math.PI / 6))), y: 0, h: 0.78, color: black, solid: true });
tubes.push({ from: at(172.7, 140.9, 0.72), to: at(172.7, 140.9, 0.82), radius: 0.36, color: black });

const area = (u: Span, w: Span, finish: Omit<FinishArea, "rect">): FinishArea => ({ rect: rect(u, w), ...finish });
const coffer = (height: number): Omit<FinishArea, "rect"> => ({ ceiling: { kind: "tile", height } });
const areas: FinishArea[] = [
  area(COMMONS, [END, MOUTH], { floor: { kind: "tile", size: 0.42, color: slate } }),
  area([COMMONS[0], 166.8], [END, 140.7], { floor: { kind: "carpet", color: [0.45, 0.4, 0.31, 1] }, bands: [{ color: cherry, from: 0.98, to: 1.06 }] }),
  area([168.2, 169.8], [123.3, 140.3], { ceiling: { kind: "plain", height: LOW, lights: { kind: "can", every: [1.6, 1.7] } } }),
  ...DISHES.flatMap((u) => ROWS.map((w) => area([u - 1.05, u + 1.05], [w - 1.1, w + 1.1], coffer(LOW + 0.35)))),
  ...COFFERS.map((u) => area([u - 1.6, u + 1.6], [145.35, 147.65], { ceiling: { kind: "plain", height: LOW + 0.33 } })),
  area(LOBBY, [MOUTH, GLASS], { ceiling: { kind: "plain", height: HIGH } }),
  area([LOBBY[0] - GALLERY_DEEP, LOBBY[0]], [NORTH, WEST_SOUTH], { ceiling: { kind: "plain", height: GALLERY } }),
  area([LOBBY[1], LOBBY[1] + GALLERY_DEEP], [NORTH, GLASS + 0.1], { ceiling: { kind: "plain", height: GALLERY } }),
  area([STAIR.end, LOBBY[0] - GALLERY_DEEP], [STAIR.w[0] - 0.05, WEST_SOUTH], { ceiling: { kind: "plain", height: WELL } }),
  area([STUB.foot + 1.2, STUB_END], [NORTH, STUB.w[1] + 0.1], { ceiling: { kind: "plain", height: WELL } }),
];

/** Painted scenery: the courtyard south of the lobby, 21st Avenue past the front doors and the vestibule behind the commons screen. */
function outside(): PlanBackdrop {
  const boxes: PlanBackdrop["boxes"][number][] = [], shapes: NonNullable<PlanBackdrop["prisms"]>[number][] = [], lines: PlanBeam[] = [];
  const put = (u: Span, w: Span, y: number, h: number, color: Color): void => { boxes.push({ rect: rect(u, w), y, h, color }); };
  const line = (from: PlanPoint3, to: PlanPoint3, size: readonly [number, number], color: Color): void => { lines.push({ from, to, size, color }); };
  const ring = (u: number, w: number, r: number, sides: number, turn = 0): PlanPoint[] => times(sides, (i) => px(u + r * Math.cos(turn + i / sides * 2 * Math.PI), w + r * Math.sin(turn + i / sides * 2 * Math.PI)));
  const sky: Color = [0.98, 1.12, 1.32, 1], paving: Color = [0.6, 0.58, 0.54, 1], seam: Color = [0.42, 0.41, 0.38, 1], pale: Color = [0.86, 0.81, 0.7, 1], dark: Color = [0.16, 0.19, 0.21, 1];
  const brick: Color = [0.56, 0.27, 0.19, 1], cap: Color = [0.84, 0.81, 0.73, 1], soil: Color = [0.3, 0.42, 0.17, 1], silver: Color = [0.8, 0.82, 0.84, 1], bark: Color = [0.34, 0.26, 0.19, 1];
  const greens: Color[] = [[0.3, 0.46, 0.17, 1], [0.4, 0.55, 0.2, 1], [0.24, 0.38, 0.15, 1]];
  put([90, 290], [239, 240], -6, 60, sky); put([289, 290], [60, 240], -6, 60, sky); put([90, 91], [148.6, 240], -6, 60, sky); put([213, 290], [60, 61], -6, 60, sky);
  put([90, 290], [148.6, 240], 53, 1, sky); put([213, 290], [60, 148.6], 53, 1, sky);
  const tree = (u: number, w: number, y: number, high: number, spread: number): void => {
    line(at(u, w, y), at(u, w, y + high * 0.6), [0.24, 0.24], bark);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = i ? spread * 0.55 : 0;
      if (i) line(at(u, w, y + high * 0.35), at(u + r * Math.cos(a), w + r * Math.sin(a), y + high * (0.55 + (i % 3) * 0.1)), [0.1, 0.1], bark);
      shapes.push({ points: ring(u + r * Math.cos(a), w + r * Math.sin(a), spread * (0.45 + (i % 3) * 0.07), 7, i), y: y + high * (0.5 + (i % 4) * 0.1), h: high * 0.16, color: greens[i % 3]! });
    }
  };

  // Courtyard: two storey pale walls on three sides, the west one included, with dark window bays through both storeys.
  const [west, east] = LOBBY, near = GLASS + 0.25, far = 168.7, eaves = 8;
  put([west, east], [near - 0.1, far], -0.2, 0.18, paving);
  for (let w = near + 1.4; w < far; w += 1.6) put([west, east], [w, w + 0.03], -0.02, 0.006, seam);
  for (let u = west + 1.2; u < east; u += 1.9) put([u, u + 0.03], [near, far], -0.02, 0.006, seam);
  put([west - 0.3, west], [near + 0.15, far], -0.2, eaves + 0.2, pale); put([east, east + 0.3], [SOUTH + 0.25, far], -0.2, eaves + 0.2, pale); put([east - 0.2, east - 0.15], [near, SOUTH + 0.25], -0.2, eaves + 0.2, pale); // thin where the front hall lies behind it
  put([west - 0.3, east + 0.3], [far, far + 0.3], -0.2, eaves + 0.2, pale);
  put([west - 0.35, west + 0.08], [near + 0.15, far], eaves, 0.2, cap); put([east - 0.08, east + 0.35], [near + 0.15, far], eaves, 0.2, cap); put([west, east], [far - 0.08, far + 0.35], eaves, 0.2, cap);
  const bay = (u: Span, w: Span, foot: number): void => {
    const long = u[1] - u[0] > w[1] - w[0], a = long ? u : w, out = 0.05, wide = a[1] - a[0];
    put(u, w, foot, 7 - foot, dark);
    const strip = (p: number, q: number, y: number, h: number, color: Color): void => long ? put([p, q], [w[0] - out, w[1]], y, h, color) : put([u[0] - out, u[1] + out], [p, q], y, h, color);
    for (let i = 0; i <= 3; i++) { const p = a[0] + (wide - 0.08) * i / 3; strip(p, p + 0.08, foot, 7 - foot, mullion); }
    for (const y of [foot, 2.6, 4.2, 6.92]) strip(a[0], a[1], y, 0.08, mullion);
    strip(a[0], a[1], 3.1, 0.75, [0.24, 0.25, 0.26, 1]);
  };
  for (const w of [150.4, 154.6, 158.8, 163]) { bay([west, west + 0.05], [w, w + 2.3], 0.6); bay([east - 0.05, east], [w, w + 2.3], 0.6); }
  for (const u of [159.6, 165.65, 171.7]) bay([u, u + 2.3], [far - 0.05, far], u === 165.65 ? 0.05 : 0.6);
  // Brick planters down both sides, with a leg that turns in.
  for (const [u, w] of [[[west, west + 2.2], [149.6, 163]], [[west + 2.2, west + 4.4], [149.6, 151.2]], [[east - 2.2, east], [151, 165]], [[east - 4, east - 2.2], [151, 152.6]]] as const) {
    put(u, w, -0.02, 0.48, brick); put([u[0] - 0.06, u[1] + 0.06], [w[0] - 0.06, w[1] + 0.06], 0.46, 0.09, cap); put([u[0] + 0.25, u[1] - 0.25], [w[0] + 0.25, w[1] - 0.25], 0.55, 0.05, soil);
    const count = Math.round((w[1] - w[0]) / 0.9);
    for (let i = 0; i < count; i++) shapes.push({ points: ring((u[0] + u[1]) / 2 + (i % 2 ? 0.35 : -0.35), w[0] + (i + 0.5) * (w[1] - w[0]) / count, 0.42 + (i % 3) * 0.08, 7, i), y: 0.58, h: 0.3 + (i % 4) * 0.16, color: greens[i % 3]! });
  }
  for (const [u, w] of [[164.6, 154.2], [168.6, 153.6], [166.4, 157.4], [170, 158], [164.2, 161.2], [168.2, 162.2]] as const) {
    shapes.push({ points: ring(u, w, 0.45, 10), y: 0.7, h: 0.03, color: silver });
    line(at(u, w, 0), at(u, w, 0.7), [0.05, 0.05], silver);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + u, cu = u + 0.8 * Math.cos(a), cw = w + 0.8 * Math.sin(a), bu = u + 1.02 * Math.cos(a), bw = w + 1.02 * Math.sin(a), side = 0.2;
      shapes.push({ points: ring(cu, cw, 0.25, 4, a + Math.PI / 4), y: 0.43, h: 0.03, color: silver });
      for (const s of [-side, side]) line(at(bu - s * Math.sin(a), bw + s * Math.cos(a), 0), at(bu - s * Math.sin(a), bw + s * Math.cos(a), 0.82), [0.025, 0.025], silver);
      line(at(bu + side * Math.sin(a), bw - side * Math.cos(a), 0.76), at(bu - side * Math.sin(a), bw + side * Math.cos(a), 0.76), [0.02, 0.12], silver);
    }
  }
  tree(160.6, 156, 0.5, 9.5, 2.6); tree(173.4, 159.5, 0.5, 10.5, 2.7);

  // 21st Avenue: landing, two columns, the long flight down to the kerb, street trees and plain fronts across the road.
  const road = -3.55;
  put([EAST + 0.15, 222.5], [140.6, 152.6], -0.2, 0.18, cap);
  for (const w of [142.4, 149]) put([EAST + 0.3, 214.2], [w, w + 1.8], -0.2, 8.4, cap);
  for (let i = 0; i < 12; i++) put([222.5 + i * 0.55, 223.05 + i * 0.55], [142.3, 150.9], road, -road - (i + 1) * 0.29, i % 2 ? cap : paving);
  put([EAST + 0.3, 229], [61, 140.6], -4, 1.6, greens[0]!); put([EAST + 0.3, 229], [152.6, 239], -4, 1.6, greens[0]!);
  put([229, 234], [61, 239], road - 0.4, 0.4, paving); put([234, 248], [61, 239], road - 0.5, 0.35, [0.27, 0.27, 0.28, 1]); put([240.9, 241.1], [61, 239], road - 0.15, 0.01, [0.78, 0.66, 0.24, 1]);
  put([248, 289], [61, 239], road - 0.4, 0.4, greens[1]!);
  for (const [w0, w1, h, color] of [[96, 128, 9, brick], [134, 160, 12, pale], [166, 200, 8, brick]] as const) {
    put([262, 276], [w0, w1], road, h, color); put([261.8, 276], [w0 - 0.2, w1 + 0.2], road + h, 0.4, cap);
    for (let w = w0 + 1.5; w < w1 - 2; w += 3.2) for (let y = road + 1.2; y < road + h - 1.8; y += 3.4) put([261.9, 262], [w, w + 1.6], y, 1.9, dark);
  }
  for (const w of [118, 131, 143.5, 155, 168, 181]) tree(251 + (w % 3), w, road, 10 + (w % 4), 3.6);

  // Behind the commons screen: a bright vestibule with its own row of windows.
  put([166, 174], [116.4, END - 0.12], -0.2, 0.18, paving); put([166, 174], [116.4, END - 0.12], 3.1, 0.1, white);
  put([165.7, 166], [116.4, END - 0.12], -0.2, 3.4, cream); put([174, 174.3], [116.4, END - 0.12], -0.2, 3.4, cream); put([165.7, 174.3], [116.1, 116.4], -0.2, 3.4, cream);
  put([167, 173], [116.4, 116.45], 0.35, 2.4, sky);
  shapes.push(...[167.8, 169.6, 171.7].map((u, i) => ({ points: corners([u - 0.6, u + 0.7], [116.45, 116.47]), y: 0.35, h: 0.8 + i * 0.35, color: greens[i]! })));
  for (let i = 0; i <= 4; i++) put([166.95 + i * 1.5, 167.05 + i * 1.5], [116.4, 116.52], 0.3, 2.5, mullion);
  for (const y of [0.3, 1.1, 2.75]) put([167, 173], [116.4, 116.51], y, 0.08, mullion);
  return { boxes, prisms: shapes, beams: lines, sun: [0.25, -0.3, 1], shade: 0.7 };
}

export const LAW_SCHOOL_INTERIOR: InteriorPlan = {
  slug: "lawSchool",
  buildingId: "relation/7779786",
  entranceNames: ["front"],
  grid: 58.6,
  elevation: 4600,
  storey: 8.5,
  frame: FRAME,
  dimensions: { snapPx: 1 },
  glass: { tint: [0.86, 0.93, 0.92], alpha: 0.08 },
  lightColor: [1, 0.95, 0.85],
  finish: { floor: stone, wall: cream, ceiling: [0.93, 0.92, 0.89, 1], door: cherry, rail: mullion, stair: steel },
  backdrop: outside(),
  floors: [{
    id: "1",
    y: 0,
    // West of the lobby the floor ends at the wall beside the stair, and in front of the courtyard at the glass.
    slabs: [rect([WEST, LOBBY[0]], [NORTH, WEST_SOUTH]), rect(LOBBY, [MOUTH, GLASS]), rect([LOBBY[1], EAST], [NORTH, SOUTH]), rect(COMMONS, [END, MOUTH])],
    walls, fixtures, prisms, beams, tubes, signs, furniture, areas,
    finish: {
      floor: { kind: "tile", size: 0.8, color: stone },
      ceiling: { kind: "plain", height: LOW, lights: { kind: "can", every: [2.4, 1.5] } },
      wall: { kind: "paint", color: cream },
      base: { color: taupe, height: 0.3 },
    },
    rooms: [
      { name: "front doors", at: px(210.2, 146.6) }, { name: "reception desk", at: px(202, 145.9) }, { name: "front hall", at: px(187, 146.5) }, { name: "lobby", at: px(168.5, 145) },
      { name: "lounge", at: px(163.6, 134) }, { name: "commons tables", at: px(169.3, 131) }, { name: "commons end", at: px(169.5, 123.4) }, { name: "west hall", at: px(157.7, 144.5) }, { name: "west passage", at: px(147.6, 144.3) },
    ],
    lights: [
      ...[147.8, 154].map((u) => at(u, 144.3, 2.9)), at(152.5, 146.8, 5.6), ...[178, 184.5, 191, 197.5, 204, 210.5].map((u) => at(u, 146.5, 2.95)),
      ...[161, 166.8, 172.6].map((u) => at(u, 145.6, 6.6)), ...[138.6, 132.3, 126].flatMap((w) => [at(164.6, w, 2.9), at(170.9, w, 2.9)]),
    ],
    hideLamps: true,
  }],
};
