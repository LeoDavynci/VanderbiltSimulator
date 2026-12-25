import type { ArchHood, FittedSign, GroundPaint, Massing, Ramp, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { homewoodSite } from "./homewoodSite";
import { arc, clockwise, inset, planVolume, type Plan } from "./wallBands";

// Homewood Suites by Hilton (way/662260823), grid 58: u runs toward 24th Avenue, w toward West End. A U of seven floors open to West End, with a cut
// corner at Elliston Place and 24th. Walls from the map outline checked on nine Earth views, heights from the lidar, window rows and columns
// unprojected from the wall views. The court and the streets round it are homewoodSite.ts.

type Point = [number, number];
type Span = readonly [number, number];
/** A wall direction. deg is the heading of the wall as you walk round the outside clockwise, so outside is on the left. Places along it are read in
 *  the wall's own coordinate (w, u, s along the cut corner or t along Elliston), distances out from the wall line as `out`. */
interface Wall { deg: number; way: 1 | -1; from: number; at: number }
const RAD = Math.PI / 180, CUT = 33.5, ELL = 13.3, CENTRE = 383.2;
const wall = (deg: number, way: 1 | -1, from = 0) => (at: number): Wall => ({ deg, way, from, at });
const east = wall(90, 1), front = wall(180, -1), west = wall(270, -1); // facing +u, +w and -u, along w, u and w
const corner = wall(CUT, 1, -CENTRE), porch = wall(CUT + 180, -1, CENTRE), elliston = wall(-ELL, -1), court = wall(180 - ELL, 1); // along s, s, t, t
const place = (f: Wall, x: number, out = 0): Point => {
  const a = f.way * x + f.from, n = f.at + out, c = Math.cos(f.deg * RAD), s = Math.sin(f.deg * RAD);
  return [a * c + n * s, a * s - n * c];
};
/** Where wall f meets wall g, in f's own coordinate. */
const meet = (f: Wall, g: Wall): number => {
  const d = (f.deg - g.deg) * RAD, a = (g.at - f.at * Math.cos(d)) / -Math.sin(d);
  return (a - f.from) / f.way;
};
/** Ordered the way the wall runs. */
const ends = (f: Wall, [a, b]: Span): Span => (b - a) * f.way > 0 ? [a, b] : [b, a];
const block = (f: Wall, [a, b]: Span, y0: number, h: number, [near, far]: Span, tone: SlabTone, more: Partial<Slab> = {}): Slab => {
  const [u, w] = place(f, (a + b) / 2, (near + far) / 2), half = Math.abs(b - a) / 2, deep = Math.abs(far - near) / 2;
  return { u: [u - half, u + half], w: [w - deep, w + deep], turn: f.deg, y0, h, tone, ...more };
};
const patch = (f: Wall, span: Span, y0: number, h: number, out: number, tone: SlabTone): Slab => block(f, span, y0, h, [out, out], tone, { only: "-w" });
const slab = (f: Wall, [a, b]: Span, [near, far]: Span): Plan => clockwise([place(f, a, near), place(f, b, near), place(f, b, far), place(f, a, far)]);

const BASE = 7.3, MID = 21.6, ROOF = 25.2, TOP = 26.95; // ground floor roof, foot of the cream top floor, deck, parapet
const ROWS = [8.75, 11.65, 15.05, 17.8, 20.5], HIGH = 23.4, WIDE = 1.6, TALL = 1.55; // window centres of the brick floors, the cream floor, size
const TOWER: Span[] = [[7.95, 2.25], [10.6, 2.3], [13.95, 2.4], [16.75, 2.4], [19.45, 2.5], [22.25, 2.4]]; // sill and height of the big windows
const brick = { facade: "homewood_brick", blankFacade: "homewood_brick" } as const, cream = { solidWall: "homewoodStucco", roofColor: "homewoodRoof" } as const, stone = { facade: "homewood_ashlar", blankFacade: "homewood_ashlar", roofColor: "homewoodRoof" } as const;

interface Bay { f: Wall; x: Span; skin?: "brick" | "stone"; wins?: number[]; tall?: number[]; arch?: number[]; from?: number; bare?: true; slot?: true }
const bay = (f: Wall, a: number, b: number, skin?: Bay["skin"], more: Partial<Bay> = {}): Bay => ({ f, x: [a, b], skin, ...more });

const N = 304.5, CORNER = 4.7, CHAMFER = 11.8;
// Every wall of the upper floors, clockwise from the cut corner along 24th Avenue.
const BAYS: Bay[] = [
  bay(east(-N - 1), meet(east(-N - 1), corner(CORNER)), -203.5, "brick", { wins: [-205.3] }), bay(east(-N), -203.5, -198.1, "brick", { wins: [-200.8] }),
  bay(east(-N - 1), -198.1, -195, undefined, { wins: [-196.5] }), bay(east(-N), -195, -187, "brick", { wins: [-192.8, -189] }),
  bay(east(-N - 1), -187, -183.7, undefined, { wins: [-185.3] }), bay(east(-N), -183.7, -177.4, "brick", { wins: [-181.8], tall: [-179.2] }),
  bay(east(-N), -177.4, -174.4), bay(east(-N - 1.2), -174.4, -172.8, undefined, { slot: true }), bay(east(-N), -172.8, -164.6, "brick"),
  bay(front(-164.6), -N, -309, "brick", { wins: [-307], arch: [-307] }), bay(front(-162.3), -309, -318.4, "stone", { bare: true }), bay(front(-164.6), -318.4, -322.4, "brick", { wins: [-320.4], arch: [-320.4] }),
  bay(west(322.4), -164.6, -173, "brick"), bay(west(321.2), -173, -174.4, undefined, { slot: true }), bay(west(322.4), -174.4, -177.1),
  bay(west(322.4), -177.1, -182.5, "brick", { wins: [-181.7], tall: [-179] }), bay(west(323.4), -182.5, -187.4, "brick", { wins: [-185.2] }),
  bay(west(321.4), -187.4, -189.8, undefined, { wins: [-188.6] }), bay(west(322.2), -189.8, -194.6, "brick", { wins: [-192.6] }),
  bay(west(321.2), -194.6, meet(west(321.2), porch(CHAMFER)), undefined, { wins: [-196.2] }),
  bay(porch(CHAMFER), meet(porch(CHAMFER), west(321.2)), 3.4, "brick", { wins: [4.9], arch: [4.9] }), bay(porch(14.7), 3.4, -5, undefined, { bare: true }), bay(porch(CHAMFER), -5, -7.6, "brick", { wins: [-6.4], arch: [-6.4] }),
  bay(court(-274), 277.4, 283.4, "brick", { wins: [279.6], bare: true }), bay(court(-275.9), 283.4, 286.6, undefined, { wins: [285] }), bay(court(-274.5), 286.6, 291.8, "brick", { wins: [289.1] }),
  bay(court(-275.6), 291.8, meet(court(-275.6), east(-360.4)), "brick", { wins: [292.9, 301.1], tall: [295.3, 298.4, 303.6] }),
  bay(east(-360.4), meet(east(-360.4), court(-275.6)), -194.9, undefined, { wins: [-196.6] }), bay(east(-359.4), -194.9, -188.4, "brick", { wins: [-192.9, -189.6] }), bay(east(-358.2), -188.4, -183.2, "brick", { wins: [-185.7] }),
  bay(east(-359.1), -183.2, -177.4, "brick", { wins: [-181.8], tall: [-179] }), bay(east(-359.7), -177.4, -165.4, "brick", { wins: [-173.9] }),
  bay(front(-165.4), -359.7, -363.5, "brick", { wins: [-361.6], arch: [-361.6] }), bay(front(-163.2), -363.5, -373.5, "stone", { bare: true }), bay(front(-165.4), -373.5, -377.3, "brick", { wins: [-375.4], arch: [-375.4] }),
  bay(west(377.3), -165.4, -173.9, "brick"), bay(west(376.1), -173.9, -175.5, undefined, { slot: true }), bay(west(377.3), -175.5, -177.9), bay(west(377.3), -177.9, -184.7, "brick", { wins: [-182.7], tall: [-180] }),
  bay(west(376.1), -184.7, -187.5, undefined, { wins: [-186.1] }), bay(west(377), -187.5, -195.6, "brick", { wins: [-189.7, -193.3] }), bay(west(375.9), -195.6, -202.7, undefined, { wins: [-197.1, -201.1] }),
  bay(west(376.9), -202.7, -207.2, "brick", { wins: [-204.7] }), bay(west(375.4), -207.2, meet(west(375.4), elliston(293.9))),
  bay(elliston(293.9), meet(elliston(293.9), west(375.4)), 312, undefined, { wins: [313.6] }), bay(elliston(293), 312, 310.7, undefined, { slot: true }), bay(elliston(293.9), 310.7, 303.5, undefined, { wins: [308.6, 304.9] }),
  bay(elliston(294.8), 303.5, 290.8, "brick", { wins: [301.6, 293], tall: [298.8, 295.8] }), bay(elliston(293), 290.8, 288, undefined, { wins: [289.4] }), bay(elliston(294.3), 288, 279.9, "brick", { wins: [285.9, 281.9] }),
  bay(elliston(293), 279.9, 276.7, undefined, { wins: [278.3], from: 2 }), bay(elliston(294.8), 276.7, 271.9, "brick", { wins: [274.3] }), bay(elliston(293.7), 271.9, meet(elliston(293.7), corner(CORNER)), "brick", { wins: [270.7] }),
  bay(corner(CORNER), meet(corner(CORNER), elliston(293.7)), -8.6, "brick", { wins: [-13.4, -10.2] }), bay(corner(5.3), -8.6, -5, undefined, { bare: true }), bay(corner(7.2), -5, 3.4, undefined, { bare: true }), bay(corner(5.3), 3.4, 6.4, undefined, { bare: true }),
  bay(corner(CORNER), 6.4, meet(corner(CORNER), east(-N - 1)), "brick", { wins: [8.3, 12] }),
];

// Ground floor, one plane along Elliston; the low u end toward West End is an open car passage and starts at PASSAGE.
const PASSAGE = -177.5, LOW = 331.4;
const LOW_WING: Plan = [[-304.6, -164.6], [-308.8, -164.6], [-308.9, -162.4], [-326.2, -162.1], [-326.3, -163.8], [-LOW, -163.8], [-LOW, -169.1], [-330.7, -169.9], [-330, -170.7], [-329.2, -172], [-328.5, -173.8], [-327.9, -175.6], [-327.5, -177.8], [-322.4, -177.8]];
const LOBBY = porch(18.6);
const nodes = (list: Bay[]): Plan => list.flatMap(({ f, x: [a, b] }) => [place(f, a), place(f, b)]);
const tidy = (ring: Plan): Plan => ring.filter(([u, w], i) => { const [v, x] = ring[(i + ring.length - 1) % ring.length]!; return Math.hypot(u - v, w - x) > 0.05; });
const upTo = (list: Bay[], f: Bay): Bay[] => list.slice(0, list.indexOf(f));
const eastWall = BAYS.filter((b) => b.f.deg === 90 && b.f.at > -310), highCourt = BAYS.filter((b) => b.f.deg === 270 && b.f.at < 330 && b.x[0] <= -177.1 && b.x[1] >= -190);
const backWall = BAYS.filter((b) => b.f.deg === 180 - ELL).slice(1), lowCourt = BAYS.filter((b) => b.f.deg === 90 && b.f.at < -350), lowWall = BAYS.filter((b) => b.f.deg === 270 && b.f.at > 370 && !b.slot);
const shoulder = BAYS.filter((b) => b.f.deg === 180 && b.f.at < -163 && b.x[1] < -350);
const rear: Plan = [place(elliston(293.9), meet(elliston(293.9), west(375.4))), place(elliston(293.9), 303.5), place(elliston(294.8), 303.5), place(elliston(294.8), meet(elliston(294.8), corner(CORNER)))];
const lobbyRing: Plan = [[-322.2, -189.8], place(LOBBY, meet(LOBBY, west(322.2))), place(LOBBY, -7.4), place(court(-274), 282.4), place(court(-274), 283.4)];
const eastRing = nodes(eastWall.slice(0, -1)), courtRing = [...nodes(highCourt), ...lobbyRing, ...nodes(backWall)];
/** The whole ground floor, and its walled part. */
const GROUND = tidy([...eastRing, ...LOW_WING, ...courtRing, ...nodes(lowCourt), ...nodes(shoulder), ...nodes(lowWall), ...rear]);
const WALLED = tidy([...eastRing, ...LOW_WING, ...courtRing, ...nodes(upTo(lowCourt, lowCourt.at(-1)!)), [-359.7, PASSAGE], [-377.3, PASSAGE], ...nodes(lowWall.filter((b) => b.x[1] < PASSAGE - 1)), ...rear]);

/** Mouldings along part of a ring: a strip on every edge that wanted() keeps, from `inner` behind the wall line to `outer` in front, mitred. */
function course(ring: Plan, [inner, outer]: Span, y0: number, y1: number, tone: SlabTone, wanted: (i: number) => boolean = () => true, more: Partial<Slab> = {}): Slab[] {
  const heading = (i: number): number => { const [u, w] = ring[i % ring.length]!, [v, x] = ring[(i + 1) % ring.length]!; return Math.atan2(x - w, v - u); };
  const grow = (i: number): number => { const t = heading(i + ring.length) - heading(i + ring.length - 1), turn = Math.atan2(Math.sin(t), Math.cos(t)); return turn > 0 ? outer * Math.min(1.2, Math.tan(turn / 2)) : 0; };
  return ring.flatMap(([u, w], i): Slab[] => {
    const [v, x] = ring[(i + 1) % ring.length]!, len = Math.hypot(v - u, x - w);
    if (len < 0.1 || !wanted(i)) return [];
    const a = heading(i), low = -grow(i), high = len + grow(i + 1), half = (high - low) / 2, s = (low + high) / 2, n = (inner + outer) / 2, deep = (outer - inner) / 2;
    const cu = u + Math.cos(a) * s + Math.sin(a) * n, cw = w + Math.sin(a) * s - Math.cos(a) * n;
    return [{ u: [cu - half, cu + half], w: [cw - deep, cw + deep], turn: a / RAD, y0, h: y1 - y0, tone, ...more }];
  });
}
type Step = [out: number, y0: number];
/** A stepped moulding. Each step is only a face that runs up behind the next one, so from the street no black undersides show; a thin cap closes it. */
const mould = (ring: Plan, top: number, steps: Step[], wanted?: (i: number) => boolean): Slab[] => [
  ...steps.flatMap(([out, y0], i) => course(ring, [out, out], y0, top, i === steps.length - 1 ? "homewoodStucco" : i % 2 ? "homewoodTrim" : "medTan", wanted, { only: "-w" })),
  ...course(ring, [-0.25, steps.at(-1)![0] - 0.03], top - 0.05, top, "homewoodStucco", wanted)];
const crown = (top: number): [number, Step[]] => [top, [[0.05, top - 1.25], [0.08, top - 1.15], [0.2, top - 0.7], [0.32, top - 0.5], [0.43, top - 0.32], [0.55, top - 0.17]]];
const BASE_COURSE: [number, Step[]] = [7.75, [[0.05, 6.65], [0.09, 6.72], [0.2, 7], [0.3, 7.18], [0.4, 7.38], [0.5, 7.58]]], MID_COURSE: [number, Step[]] = [22, [[0.08, 21.2], [0.18, 21.4], [0.3, 21.62], [0.42, 21.82]]];

/** Glazing across a wall, x and width in the wall's coordinate. */
const glazing = (f: Wall, x: number, width: number, y: number[], h: number, more: Partial<WallBand> = {}, out = 0.05): WallBand => {
  const [a, b] = ends(f, [x - width / 2, x + width / 2]);
  return { path: [place(f, a, out), place(f, b, out)], y, h, glass: "night", frame: "iron", pitch: 0.62, calm: 0.75, bar: 0.07, ...more };
};
/** Punched windows of one column. On brick each has a cream lintel and sill, tall ones a wall unit grille below. */
function column(f: Wall, x: number, { brick, tall, rows }: { brick: boolean; tall?: boolean; rows: number[] }): WallBand[] {
  const low = rows.map((y) => y - TALL / 2), out: WallBand[] = [glazing(f, x, WIDE, low, TALL, { glass: "smoke", frame: "pewter", pitch: 0.8, rails: [0.72], calm: 0.9 })];

  const trim = (y: number[], h: number, wide: number): WallBand => glazing(f, x, wide, y, h, { frame: "cream", open: true, pitch: 9, bar: h + 0.04 }, 0.07);
  if (brick) out.push(trim(low.filter((_, i) => rows[i] !== HIGH).map((y) => y + TALL + 0.06), 0.14, WIDE + 0.16));
  out.push(trim(low.map((y) => y - (tall ? 0.62 : 0.16)), 0.07, WIDE + 0.16));
  return out;
}
const hood = (f: Wall, x: number, y: number, width: number, height: number, rise: number, more: Partial<ArchHood> = {}): ArchHood => {
  const [u, w] = place(f, x, 0.05);
  return { u, w, turn: f.deg - 90, y, width, height, rise, frame: 0.16, frameTone: "homewoodStucco", panel: "zerfossGlassSky", ...more };
};
const sign = (f: Wall, x: number, y0: number, width: number, height: number, text: string, fontScale = 1): FittedSign => {
  const [u, w] = place(f, x, 0.12);
  return { u, w, turn: f.deg - 90, y0, width, height, text, bg: "#e2dacb", fg: "#1c4a5e", fontScale };
};

const volumes: Volume[] = [
  planVolume(clockwise(tidy(nodes(BAYS))), ROOF, { ...cream, y0: 7 }),
  planVolume(clockwise(WALLED), BASE, stone),
  planVolume(clockwise([[-359.7, PASSAGE - 0.4], ...nodes(shoulder), [-377.3, PASSAGE - 0.4]]), BASE, { ...stone, y0: 6 }), // over the car passage
];
const slabs: Slab[] = [], wallBands: WallBand[] = [], hoods: ArchHood[] = [], signs: FittedSign[] = [], tubes: Tube[] = [], ramps: Ramp[] = [];

for (const { f, x, skin, wins = [], tall = [], arch = [], from = 0, slot } of BAYS) {
  // Grey grilles of the room units under the tall windows.
  for (const c of tall) slabs.push(...[...ROWS.slice(from), HIGH].map((y) => patch(f, [c - WIDE / 2, c + WIDE / 2], y - TALL / 2 - 0.48, 0.44, 0.1, "zerfossUnit")));
  const clay = skin === "brick", over = clay ? 0.05 : 0;
  if (clay) volumes.push(planVolume(slab(f, [x[0] - Math.sign(x[1] - x[0]) * 0.05, x[1] + Math.sign(x[1] - x[0]) * 0.05], [over, -1.5]), MID, { ...brick, y0: 7.1 }));
  const face = { ...f, at: f.at + over }, rows = ROWS.slice(from);
  for (const c of [...wins, ...tall]) {
    wallBands.push(...column(face, c, { brick: clay, tall: tall.includes(c), rows }));
    if (!arch.includes(c)) wallBands.push(...column(f, c, { brick: false, tall: tall.includes(c), rows: [HIGH] }));
  }
  for (const c of arch) { hoods.push(hood(f, c, 22.35, 1.95, 2.35, 0.6)); wallBands.push(glazing(f, c, 1.55, [22.55], 1.4, { glass: "smoke", frame: "pewter", pitch: 0.8, rails: [0.75], calm: 0.9 }, 0.14)); }
  if (slot) slabs.push(patch(f, x, 7.8, 16.9, 0.01, "olinShade")); // deep in shade
  if (slot) wallBands.push(glazing(f, (x[0] + x[1]) / 2, 1.15, [...ROWS, HIGH].map((y) => y - 0.85), 1.7, { frame: "pewter", glass: "dark", pitch: 0.6, rails: [0.85] }));
}

// Parapets and mouldings. The bays that end in a tower of their own go without, and a side face belongs to the bay that stands out.
const upper = tidy(nodes(BAYS)), owner = upper.map(([u, w], i): Bay | undefined => {
  const [v, x] = upper[(i + 1) % upper.length]!;
  return BAYS.find(({ f, x: [a, b] }) => { const [p, q] = [place(f, a), place(f, b)]; return Math.hypot(p[0] - u, p[1] - w) < 0.06 && Math.hypot(q[0] - v, q[1] - x) < 0.06; });
});
const beside = (i: number): (Bay | undefined)[] => owner[i] ? [owner[i]] : [owner[(i + upper.length - 1) % upper.length], owner[(i + 1) % upper.length]];
const plain = (i: number): boolean => beside(i).every((b) => !b?.bare);
// Slabs grow 2 cm on every side, so the parapet stands 3 cm back: its dark underside showed as a thin line on the wall.
slabs.push(...course(upper, [-0.45, -0.03], ROOF - 0.1, TOP, "homewoodStucco", plain), ...mould(upper, ...crown(TOP), plain), ...mould(upper, ...MID_COURSE, (i) => plain(i) && beside(i).every((b) => !b?.slot)), ...mould(GROUND, ...BASE_COURSE), ...course(GROUND, [-0.4, -0.03], BASE - 0.1, 7.7, "homewoodStucco"));
// The slots run up through the mouldings; a lintel closes them under the crown.
for (const { f, x } of BAYS.filter((b) => b.slot)) slabs.push(block(f, x, 24.7, TOP - 24.7, [0, 1.1], "homewoodStucco"));

// West End bays: stone to the moulding over the third floor, two columns of tall windows, small windows with grilles on the sides.
for (const { f, x } of BAYS.filter((b) => b.skin === "stone")) {
  const mid = (x[0] + x[1]) / 2, half = Math.abs(x[1] - x[0]) / 2, ring = slab(f, x, [0, -3]);
  volumes.push(planVolume(ring, 27.55, { ...cream, y0: 25 }), planVolume(slab(f, [mid - half - 0.05, mid + half + 0.05], [0.05, -1.5]), 13.2, { ...stone, y0: 7.1 }));
  slabs.push(...mould(ring, ...crown(27.55)), ...mould(slab(f, x, [0, -1.8]), 13.85, [[0.08, 12.95], [0.14, 13.1], [0.26, 13.35], [0.4, 13.6]]));
  for (const c of [-1.4, 1.4]) wallBands.push(...TOWER.map(([y, h], i) => glazing(f, mid + c, 1.8, [y], h, { rails: [h - 0.55] }, i < 2 ? 0.06 : 0.03)));
  slabs.push(patch(f, [mid - 2.7, mid + 2.7], 25.2, 0.4, 0.12, "homewoodTrim"), patch(f, [mid - 2.6, mid + 2.6], 25.1, 0.12, 0.09, "medTan"));
  for (const c of [-3.05, 0, 3.05]) slabs.push(block(f, [mid + c - 0.28, mid + c + 0.28], 13.85, 11.2, [0, 0.09], "homewoodStucco")); // pilasters
  for (const side of [east(x[0]), west(-x[1])]) {
    const w = f.at - 1.15;
    wallBands.push(glazing(side, w, 0.95, [...ROWS, HIGH].map((y) => y - 0.75), 1.45, { glass: "dark", frame: "pewter", pitch: 0.95 }, 0.06));
    for (const y of [...ROWS, HIGH]) slabs.push(patch(side, [w + 0.62, w + 0.98], y - 0.7, 0.62, 0.08, "zerfossPrecastDeep"));
  }
}

/** A sign tower: big windows in two columns under one low arch, the name, and on the roof a U of parapet with a sloped back. */
function signTower(f: Wall, top: number, rows: Span[]): void {
  const mid = -0.8, half = 4.2, back = -5.4, ring = slab(f, [mid - half, mid + half], [0, back]);
  const edge = ring.map(([u, w], i) => { const [v, x] = ring[(i + 1) % 4]!, n = Math.sin(f.deg * RAD) * (u + v) / 2 - Math.cos(f.deg * RAD) * (w + x) / 2; return n > f.at + back + 0.1; });
  slabs.push(...course(ring, [-0.45, -0.03], 25, top, "homewoodStucco", (i) => edge[i]!), ...mould(ring, ...crown(top), (i) => edge[i]!));
  const [u, w] = place(f, mid, back / 2 - 0.2), deep = -back / 2 - 0.2;
  ramps.push({ u: [u - half + 0.4, u + half - 0.4], w: [w - deep, w + deep], y: [top - 1.4, ROOF + 0.2], axis: "w", turn: f.deg, tone: "homewoodRoof" });
  // and two sloped sides that fold into it.
  for (const [c, y] of [[mid - half + 1.15, [top - 0.5, ROOF + 1]], [mid + half - 1.15, [ROOF + 1, top - 0.5]]] as const) {
    const [cu, cw] = place(f, c, back / 2 - 0.2);
    ramps.push({ u: [cu - 0.8, cu + 0.8], w: [cw - deep, cw + deep], y: f.way > 0 ? [...y] : [y[1], y[0]], turn: f.deg, tone: "homewoodRoof" });
  }
  for (const c of [-1.55, 1.55]) wallBands.push(...rows.map(([y, h]) => glazing(f, mid + c, 2.3, [y], h, { pitch: 0.77, rails: [h - 0.55] })));
  hoods.push(hood(f, mid, 24.45, 5.9, 1.25, 1.05, { frame: 0.22, panel: "glass" }));
  slabs.push(block(f, [mid - 0.36, mid + 0.36], 22, 3.35, [0, 0.2], "homewoodStucco"), block(f, [mid - 3.6, mid - 2.85], 14.2, 11, [0, 0.1], "homewoodStucco"), block(f, [mid + 2.85, mid + 3.6], 14.2, 11, [0, 0.1], "homewoodStucco"));
  // The two low kerbs on the deck that run between the towers.
  for (const c of [mid - half, mid + half]) if (f === signs2) slabs.push(block(f, [c - 0.2, c + 0.2], ROOF - 0.1, 1.05, [back, -17], "homewoodStucco"));
  if (f === signs2) return void signs.push(sign(f, mid, top - 2.85, 7.6, 1.5, "HOMEWOOD", 1.5), sign(f, mid, top - 3.85, 6.4, 1.15, "SUITES by Hilton", 1.5));
  // The court tower has the newer sign: a duck over the name and a blue oval under it.
  const bodies: [x: number, y: number, rx: number, ry: number, tone: SlabTone][] = [[0.1, 1.95, 0.8, 0.3, "teal"], [-0.55, 2.3, 0.3, 0.24, "teal"], [-0.95, 2.25, 0.22, 0.08, "teal"], [0, 4.9, 1.25, 0.38, "signBlue"]];
  for (const [x, y, rx, ry, tone] of bodies) for (let k = -3; k <= 3; k++) { const half = rx * Math.sqrt(1 - (k / 3.5) ** 2); slabs.push(patch(f, [mid - x - half, mid - x + half], top - y + (k - 0.5) * ry / 3.5, ry / 3.5, 0.08, tone)); }
  signs.push(sign(f, mid, top - 3.35, 4.7, 1, "HOMEWOOD", 1.5), sign(f, mid, top - 4.35, 3.1, 1, "SUITES", 1.5), { ...sign(f, mid, top - 5.2, 1.9, 0.6, "Hilton", 1.4), bg: "#2e6bbd", fg: "#ffffff" });
}
const signs1 = porch(14.7), signs2 = corner(7.2);
signTower(signs1, 31.2, TOWER); signTower(signs2, 30.2, TOWER.slice(2));
slabs.push(...mould(slab(signs1, [-5, 3.4], [0, -2.4]), 13.8, [[0.12, 13.1], [0.2, 13.3], [0.3, 13.5]]));
// Glass strips in the piers beside the Elliston tower.
for (const x of [-6.2, 4.4]) wallBands.push(...TOWER.slice(2).map(([y, h]) => glazing(corner(5.3), x, x < 0 ? 1.9 : 1.6, [y], h, { pitch: 0.9, rails: [h - 0.55] })));
slabs.push(...course(slab(corner(5.3), [-8.6, 6.4], [0, -2]), [-0.4, -0.03], ROOF - 0.1, TOP, "homewoodStucco"), ...mould(slab(corner(5.3), [-8.6, 6.4], [0, -2]), ...crown(TOP)));

// Elevator tower at the inner corner of the court, one more window over the usual rows.
const lift = court(-274), liftRing = slab(lift, [277.4, 283.4], [0, -7]);
volumes.push(planVolume(liftRing, 30.35, { ...cream, y0: 21.6 }));
slabs.push(...mould(liftRing, ...crown(30.3)), ...mould(slab(lift, [277.4, 283.4], [0, -1.7]), ...MID_COURSE));
wallBands.push(...column(lift, 279.6, { brick: false, rows: [26.6] }));
// Brick infill of the lower floors in the first Elliston recess, open below.
const infill = elliston(294.6);
volumes.push(planVolume(slab(infill, [276.6, 280], [0, -1.7]), 13.75, { ...brick, y0: 10.2 }));
slabs.push(...mould(slab(infill, [276.6, 280], [0, -1.7]), 14, [[0.08, 13.3], [0.18, 13.5], [0.3, 13.75]]));
wallBands.push(...column(infill, 278.3, { brick: true, rows: [ROWS[1]!] }), ...column(elliston(293), 278.3, { brick: false, rows: [ROWS[0]!] }));

// Curved corner pavilion: arcade, a row of windows, roof terrace with a rail behind the cornice.
const TERRACE = 14.2, ROUND = { s: -0.7, n: -5.2, r: 18.7 }, cut = corner(0);
const [ru, rw] = place(cut, ROUND.s, ROUND.n), reach = Math.asin(8.9 / ROUND.r) / RAD;
const drum = arc(ru, rw, ROUND.r, CUT - 90 - reach, CUT - 90 + reach, 16); // walked toward 24th Avenue
const PAVILION: Plan = clockwise([place(cut, 11.5, 3), place(cut, 11.5, 9.2), place(cut, 8.2, 9.2), ...[...drum].reverse(), place(cut, -9.6, 9.4), place(cut, -12.7, 9.4), place(cut, -12.7, 3)]);
volumes.push(planVolume(PAVILION, TERRACE, { ...stone, roofColor: "catPodiumRoof" }));
const open = (i: number): boolean => { const [u, w] = PAVILION[i]!, [v, x] = PAVILION[(i + 1) % PAVILION.length]!, s = Math.sin(CUT * RAD), c = Math.cos(CUT * RAD); return s * (u + v) / 2 - c * (w + x) / 2 > 4.9; };
slabs.push(...mould(PAVILION, 9.25, [[0.06, 8.1], [0.12, 8.3], [0.24, 8.6], [0.36, 8.95]], open), ...mould(PAVILION, 14.35, [[0.06, 12.75], [0.14, 12.95], [0.28, 13.35], [0.45, 13.85]], open), ...course(PAVILION, [-0.35, -0.03], 14.1, 14.6, "homewoodStucco", open));
for (let i = 0; i < 8; i++) {
  const a = CUT - 90 + (i - 3.5) * reach * 0.235, deg = a + 90, [u, w] = arc(ru, rw, ROUND.r, a, a, 1)[0]!;
  const f: Wall = { deg, way: 1, from: u * Math.cos(deg * RAD) + w * Math.sin(deg * RAD), at: u * Math.sin(deg * RAD) - w * Math.cos(deg * RAD) };
  hoods.push(hood(f, 0, 2, 2, 4, 1, { panel: "stvGlass" }));
  slabs.push(patch(f, [-0.04, 0.04], 2, 3.8, 0.26, "zerfossBronze"), ...[2.9, 4.75].map((y) => patch(f, [-0.84, 0.84], y, 0.07, 0.26, "zerfossBronze")));
  wallBands.push(glazing(f, 0, 1.5, [10.2], 2.2, { pitch: 0.75, rails: [1.1] }, 0.09));
  slabs.push(block(f, [0.95, 1.13], 9.9, 2.8, [0, 0.14], "homewoodStucco"), block(f, [-1.13, -0.95], 9.9, 2.8, [0, 0.14], "homewoodStucco"));
}
for (const [x, n] of [[9.9, 9.2], [-11.2, 9.4]] as const) wallBands.push(glazing(corner(n), x, 1.9, [2.6], 3.4, { rails: [0.9, 2.6], pitch: 0.95 }), glazing(corner(n), x, 1.9, [10.2], 2.2, { rails: [1.1], pitch: 0.95 }));
// Terrace: fins that fall away from the tower, sofas round low tables on green mats, round tables, a grill against the wall.
for (const x of [-5.1, 3.5]) { const [u, w] = place(cut, x, 9.2); ramps.push({ u: [u - 0.2, u + 0.2], w: [w - 2, w + 2], y: [TERRACE + 1.1, TERRACE + 3.2], axis: "w", turn: cut.deg, tone: "homewoodStucco", canopyThickness: 3.3 }); }
for (const [x, n] of [[6.4, 8.2], [0.6, 10], [-7.4, 8.6]] as const) {
  slabs.push(block(cut, [x - 1.35, x + 1.35], TERRACE, 0.05, [n - 1.35, n + 1.35], "ivy"), block(cut, [x - 0.5, x + 0.5], TERRACE, 0.35, [n - 0.5, n + 0.5], "homewoodTrim"));
  for (const [dx, dn, a, b] of [[0.98, 0, 0.27, 0.75], [-0.98, 0, 0.27, 0.75], [0, 0.98, 0.6, 0.27]] as const) slabs.push(block(cut, [x + dx - a, x + dx + a], TERRACE, 0.5, [n + dn - b, n + dn + b], "bakerMetal"));
}
const patioTables: NonNullable<Massing["patioTables"]> = ([[-2.4, 10.3], [9.8, 6.7], [-11.1, 7.2]] as const).map(([x, n]) => { const [u, w] = place(cut, x, n); return { u, w, y: TERRACE, tone: "bakerMetal" }; });

// Ground floor glazing, wall by wall.
const shop = (f: Wall, [a, b]: Span, y: number, h: number, more: Partial<WallBand> = {}): void => { wallBands.push(glazing(f, (a + b) / 2, Math.abs(b - a), [y], h, { pitch: 1.05, calm: 0.7, ...more })); };
for (const span of [[272.2, 274.7], [276, 277.6], [279, 283.4], [284.9, 290.9], [291.9, 296.8], [297.9, 302]] as const) { shop(elliston(294.8), span, 2.85, 3.15, { rails: [1.25, 2.6], pitch: 1.2 }); shop(elliston(294.8), span, 1.7, 1.1, { glass: "onyx", calm: 0.9, pitch: 1.2 }); }
shop(elliston(294.8), [302, 303], 1.2, 2.1, { pitch: 1 }); shop(elliston(294.8), [302, 303], 3.4, 2.6);
for (const span of [[-324.2, -317], [-315.6, -310.8]] as const) { shop(front(-162.15), span, 3, 2.4, { rails: [1.1, 1.95], pitch: 1.2 }); slabs.push(patch(front(-162.2), span, 5.45, 0.75, 0.1, "zerfossPrecastDeep")); }
shop(front(-163.8), [-330.9, -330], 3.3, 2.7); shop(front(-163.8), [-329.7, -328.9], 3.3, 2.7); shop(front(-163.8), [-328.4, -326.8], 3, 2.9, { rails: [2.1] });
for (const x of [-196.6, -200.9]) shop(east(x < -198 ? -N : -N - 1), [x - 0.75, x + 0.75], 3, 2.95, { rails: [1.1, 2.3], pitch: 0.75 });
shop(east(-N - 1), [-206.1, -204.6], 3, 2.95, { rails: [1.1, 2.3], pitch: 0.75 });
for (const { f, wins = [], tall = [] } of [...lowCourt, ...backWall, ...highCourt]) for (const x of [...wins, ...tall]) if (x !== -173.9 && !(f.deg === 270 && x > -183)) shop(f, [x - 0.95, x + 0.95], 2.9, 3.1, { rails: [2.2], pitch: 0.95 });
// Three windows on the curved wall of the low wing, the glass doors of the lobby.
for (const i of [6, 8, 10]) { const [u, w] = LOW_WING[i]!, [v, x] = LOW_WING[i + 1]!, m: Plan = [[(u * 3 + v) / 4, (w * 3 + x) / 4], [(u + v * 3) / 4, (w + x * 3) / 4]], l = Math.hypot(v - u, x - w), at = (p: Point): Point => [p[0] + (x - w) / l * 0.05, p[1] - (v - u) / l * 0.05]; if (l > 1.2) wallBands.push({ path: m.map(at), y: [3.1], h: 2.8, glass: "night", frame: "iron", pitch: 0.9, rails: [2], calm: 0.35, bar: 0.07 }); }
shop(LOBBY, [-4, 1.6], 2.75, 3, { rails: [2.1], pitch: 1.4, glass: "night" }); shop(LOBBY, [6.6, 8], 2.9, 3.1, { rails: [2.2] });
// Low u wall: louvre, dark loading opening, grey door panel.
slabs.push(patch(west(375.4), [-209.8, -207.6], 4.4, 1.8, 0.1, "zerfossUnit"), patch(west(376), [-202.4, -199.3], 0.9, 4.9, 0.1, "catDark"), patch(west(376.9), [-207, -202.9], 0.9, 5.3, 0.08, "zerfossUnit"));

// Open car passage under the low u corner on West End: piers, a wide low arch under the bay, a soffit.
const pier = (u: Span, w: Span): void => { volumes.push(planVolume([[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]].map(([a, b]): Point => [a!, b!]), 6.1, stone)); };
pier([-377.25, -375.9], [-166.9, -165.45]); pier([-373.45, -372.1], [-166.4, -163.25]); pier([-364.9, -363.55], [-166.4, -163.25]); pier([-361.1, -359.75], [-166.9, -165.45]);
for (let i = 0; i < 10; i++) { const a = -372.1 + i * 0.72, x = (a + 0.36 + 368.5) / 3.6, low = 5.25 + 0.75 * Math.sqrt(Math.max(0, 1 - x * x)); slabs.push({ u: [a, a + 0.72], w: [-163.9, -163.27], y0: low, h: 6.4 - low, tone: "homewoodStucco" }); }
for (const [u, w] of [[[-377.25, -376.6], [-173.9, -165.5]], [[-360.4, -359.75], [-177.5, -165.5]], [[-377.2, -373.5], [-166.1, -165.45]], [[-363.5, -359.8], [-166.1, -165.45]]] as const) slabs.push({ u: [...u], w: [...w], y0: 5.55, h: 0.6, tone: "homewoodStucco" });
pier([-377.25, -376.3], [-177.6, -173.9]);
slabs.push(patch(front(PASSAGE + 0.05), [-376.3, -360.4], 0.8, 5.2, 0.05, "zerfossStone")); // its back wall lies in shade

// Wall signs, up-lit lamps on the ground floor, floodlights over its cornice.
for (const [f, x] of [[east(-N), -168.7], [west(377.3), -169.6]] as const) signs.push(sign(f, x, 23.95, 7.7, 1.6, "HOMEWOOD", 1.5), sign(f, x, 22.6, 7, 1.4, "SUITES by Hilton", 1.5));
const lamp = (f: Wall, x: number, y = 5.2): void => { const [u, w] = place(f, x, 0.2); tubes.push({ from: [u, w, y - 0.5], to: [u, w, y], radius: 0.035, tone: "zerfossUnit" }, { from: [u, w, y - 0.05], to: [u, w, y + 0.16], radius: 0.06, endRadius: 0.17, tone: "zerfossUnit", mouth: "white" }); };
for (const x of [275.3, 278.3, 284.2, 291.4, 297.3, 303.3]) lamp(elliston(294.8), x, 4.7);
for (const x of [-325.3, -316.3, -309.8]) lamp(front(-162.2), x); for (const x of [-372.8, -364.2]) lamp(front(-163.25), x, 4.9);
for (const x of [-5.6, 3.2]) lamp(LOBBY, x); for (const x of [290.4, 294.1, 296.9, 299.8]) lamp(court(x > 291.8 ? -275.6 : -274.5), x);
for (const [f, x] of [[east(-N), -200], [east(-N), -190.8], [east(-N), -180.6], [west(377.3), -183.8], [west(377), -188.4], [west(377), -194.8], [elliston(294.8), 283.9], [elliston(294.8), 297.3], [elliston(294.8), 302.6], [front(-162.3), -311.6], [front(-162.3), -316.6], [front(-163.2), -366.2], [front(-163.2), -371]] as const)
  slabs.push(block(f, [x - 0.25, x + 0.25], 7.95, 0.16, [0.35, 0.6], "catDark"));

// Porte cochere: a ribbed barrel roof across the drive on two stone piers.
const SPAN = 12, RISE = 1.5, EDGE = 8.75, STRIPS = 10, RIBS = 17, axis = porch(25.45), long = 13.7;
const bow = (x: number): number => { const r = (SPAN * SPAN / 4 + RISE * RISE) / (2 * RISE); return EDGE + Math.sqrt(r * r - x * x) - (r - RISE); };
for (let i = 0; i < STRIPS; i++) {
  const a = -SPAN / 2 + i * SPAN / STRIPS, b = a + SPAN / STRIPS, half = SPAN / STRIPS / 2 + 0.01;
  // The strip runs down the wall heading, which is toward low s. The ribs lie in the sheet: on top of it they flickered from the air.
  for (let k = 0; k < RIBS * 2; k++) {
    const pitch = long / RIBS, rib = k % 2, wide = rib ? pitch * 0.24 : pitch * 0.76, [u, w] = place(axis, -1.2 - (a + b) / 2, -long / 2 + pitch * (Math.floor(k / 2) + (rib ? 0.88 : 0.38)));
    ramps.push({ u: [u - half, u + half], w: [w - wide / 2, w + wide / 2], y: [bow(a), bow(b)], turn: axis.deg, tone: rib ? "homewoodTrim" : "homewoodCanopy", canopyThickness: 0.2 });
  }
  // A light soffit, and a deep fascia along both arched ends.
  const [u, w] = place(axis, -1.2 - (a + b) / 2);
  ramps.push({ u: [u - half - 0.04, u + half + 0.04], w: [w - long / 2 + 0.1, w + long / 2 - 0.1], y: [bow(a) - 0.21, bow(b) - 0.21], turn: axis.deg, tone: "homewoodCanopy", canopyThickness: 0.06, paleSoffit: true });
  for (const n of [-long / 2, long / 2]) { const [eu, ew] = place(axis, -1.2 - (a + b) / 2, n); ramps.push({ u: [eu - half, eu + half], w: [ew - 0.09, ew + 0.09], y: [bow(a) + 0.06, bow(b) + 0.06], turn: axis.deg, tone: "homewoodTrim", canopyThickness: 0.6, paleSoffit: true }); }
}
for (const s of [-4.1, 1.7]) {
  const post = porch(30.2);
  volumes.push(planVolume(slab(post, [s - 0.55, s + 0.55], [-0.55, 0.55]), 8.9, stone));
  slabs.push(block(post, [s - 0.7, s + 0.7], 8.65, 0.22, [-0.7, 0.7], "homewoodStucco"));
  lamp(porch(30.75), s);
}
for (let k = 0; k < 4; k++) slabs.push(block(axis, [-3.4 + k * 1.5, -3 + k * 1.5], 8.95, 0.35, [long / 2 - 2.6, long / 2 - 2.2], "catDark"));

// Roof plant.
const plant = (u: Span, w: Span, y0: number, h: number, tone: SlabTone = "bakerMetal", turn = 0): void => { slabs.push({ u: [...u], w: [...w], y0, h, tone, turn }); };
for (const [u, w] of [[[-311, -305.6], [-177.4, -173.9]], [[-366.8, -360.8], [-177.7, -174]]] as const) {
  const ring: Plan = [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]];
  volumes.push(planVolume(ring, 28.3, { ...cream, y0: 25 })); slabs.push(...course(clockwise(ring), [-0.35, -0.03], 28.2, 29, "homewoodStucco"), ...mould(clockwise(ring), 29.1, [[0.1, 28.2], [0.2, 28.5], [0.35, 28.8]]));
}
plant([-373.7, -371.4], [-177.4, -174.3], ROOF, 1.6, "white"); plant([-370.4, -369], [-174.6, -172.2], ROOF, 1.3); plant([-370.4, -367.2], [-175.8, -175.1], ROOF, 0.9, "white");
for (const [u, w, cols] of [[-312.4, -186.5, 2], [-368, -191.3, 3]] as const) {
  plant([u - 1.4, u + 1.4], [w - cols * 1.05, w + cols * 1.05], ROOF, 2.7, "catWhite");
  for (let i = 0; i < cols; i++) for (const d of [-0.62, 0.62]) { const x = w + (i - (cols - 1) / 2) * 1.25; tubes.push({ from: [u + d, x, 27.9], to: [u + d, x, 28.05], radius: 0.5, tone: "bakerMetal", mouth: "catDark" }); }
}
plant([-313.1, -311.7], [-201.2, -190.2], ROOF, 1.15, "white"); plant([-368.6, -367.2], [-201, -196], ROOF, 1.15, "white"); plant([-314.2, -311.7], [-201.2, -199.7], ROOF, 1.2, "white"); plant([-315, -312.3], [-176.1, -174.7], ROOF, 1.3);
/** A round fan on top of a unit or a small round unit of its own. */
const fan = (u: number, w: number, y: number, foot = y - 0.1): void => { tubes.push({ from: [u, w, foot], to: [u, w, y], radius: 0.33, tone: "zerfossUnit", mouth: "catDark" }); };
for (const [u, w] of [[-314.4, -175.7], [-314.6, -175.1], [-369.4, -172.7], [-370, -172.9]] as const) fan(u, w, ROOF + 1.4);
for (const [u, w] of [[-312.8, -177.7], [-313.8, -177.8], [-339.8, -212.9], [-339.9, -212.1]] as const) fan(u, w, ROOF + 0.9, ROOF);
/** Rows of condensers, each a grey box with a dark fan. */
const units = (u: number, w: number, du: number, dw: number, n: number, turn: number): void => {
  for (let i = 0; i < n; i++) { const cu = u + du * i, cw = w + dw * i; plant([cu - 0.45, cu + 0.45], [cw - 0.45, cw + 0.45], ROOF + 0.25, 0.95, "bakerMetal", turn); fan(cu, cw, 26.5); }
};
units(-310.2, -206.4, -0.9, -0.5, 2, 30); units(-312.4, -205.4, -0.55, 0.95, 3, 30); units(-327.6, -215.1, -1.2, 0.1, 2, 0); units(-331.4, -214.4, -1, 0.3, 4, 13); units(-363, -207, -1.2, 0.3, 5, 13); units(-363, -205.9, -1.2, 0.3, 5, 13); units(-368.3, -183, 0, 1.15, 5, 0); units(-314.7, -196.3, -0.8, 0, 3, 0);
plant([-337.8, -334.2], [-214.6, -212.4], ROOF, 0.9, "white"); plant([-340.6, -339.4], [-216.2, -212.4], ROOF, 0.7); plant([-323.8, -319.2], [-209, -208.1], ROOF, 1, "white", 38.7);
for (const [u, w] of [[-316.5, -203.9], [-311, -198.4], [-308.8, -180], [-314.8, -179.6], [-312.8, -171.4], [-346, -214.4], [-350, -211.6], [-353, -207.6], [-360.5, -209], [-366, -194.4], [-371.8, -202.4], [-366, -167.4], [-322.8, -208.6]] as const) tubes.push({ from: [u, w, ROOF], to: [u, w, ROOF + 0.55], radius: 0.13, tone: "bakerMetal" });
for (const [u, w, lu, lw] of [[-313, -190.9, 15, 0.1], [-368, -198.4, 15, 0.1], [-318.6, -189.5, 0.08, 22], [-371.1, -186, 0.08, 24], [-316.5, -185.4, 4.5, 0.08], [-316.5, -174, 4.5, 0.08]] as const) plant([u - lu / 2, u + lu / 2], [w - lw / 2, w + lw / 2], ROOF, 0.12, "homewoodTrim");
plant([-371.4, -340.6], [-199.64, -199.56], ROOF, 0.12, "homewoodTrim", -12.8);

const site = homewoodSite();
// Seen from high up the ground layer is drawn over anything low, so it keeps clear under the canopy, the lobby, the low wing and the corner pavilion.
// The wider coat on top closes the slit of lawn along the edge.
const clear = ([[slab(porch(0), [-7.1, 4.7], [18.6, 32]), "homewoodCourt", "homewoodCourt"], [slab(porch(0), [-7.6, 9.2], [8, 18.6]), "homewoodRoof", "homewoodCourt"], [LOW_WING, "homewoodRoof", "paving"], [PAVILION, "catPodiumRoof", "paving"]] as [Plan, SlabTone, SlabTone][])
  .flatMap(([points, tone, rim]): GroundPaint[] => [{ points: clockwise(points), tone, layer: 0 }, { points: inset(points, rim === "homewoodCourt" ? -0.9 : -0.35), tone: rim, layer: 1 }]);
export const HOMEWOOD_SUITES: Massing = {
  grid: 58, baseH: 0, closedEaves: true,
  volumes: [...volumes.map((v) => ({ ...v, floors: 1 })), ...site.volumes], slabs: [...slabs, ...site.slabs], wallBands, hoods, ramps, tubes: [...tubes, ...site.tubes],
  signs: [...signs, ...site.signs], patioTables: [...patioTables, ...site.patioTables], fences: site.fences, plants: site.plants, boulders: site.boulders, pavements: site.pavements, groundPaint: [...clear, ...site.groundPaint],
  doors: [{ name: "main", u: place(LOBBY, -1.2)[0], w: place(LOBBY, -1.2)[1], turn: LOBBY.deg - 90, y: 2.75, width: 2.6, height: 2.5, glazed: true, storefront: true }],
};
