// West front of the Chemistry Building: the overhang and Lecture Hall lobby, the pocket court and the Chemistry entrance (IMG_5732, IMG_5733).
import type { Boulder, FittedBeam, Pavement, Slab, SlabTone, Volume } from "./buildingSpecs";
import { onWall, pane, quad, type Wall } from "./garlandKit";

type Span = [number, number];
const RAD = Math.PI / 180;
const entry: Wall = { axis: "w", at: 137, out: -1 };
const hall: Wall = { axis: "w", at: 120.8, out: -1 };
const around = (c: number, half: number): Span => [c - half, c + half];
const block = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): Slab => ({ u, w, y0, h, tone });
const bar = (from: FittedBeam["from"], to: FittedBeam["to"], width: number, tone: SlabTone, depth = width): FittedBeam => ({ from, to, width, depth, tone });
const stations = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const box = (u: Span, w: Span, eave: number, y0: number | undefined, look: Partial<Volume>): Volume =>
  ({ u, w, eave, roof: "flat", ...(y0 === undefined ? {} : { y0 }), ...look });

/** A pale sheet under a part. The mesh pass darkens the underside of every warm stone tone to 42 percent (trimUnderside), which
 * turns ceilings and ledges black. This neutral white is left alone and picks up the warm light from the ground. */
export const soffit = (u: Span, w: Span, y: number): Slab => block([u[0] + 0.022, u[1] - 0.022], [w[0] + 0.022, w[1] - 0.022], y - 0.008, 0.002, "sportsplexRoof");
/** The parts, each with a pale underside. */
export const underlit = (parts: Slab[]): Slab[] => parts.flatMap((s) => [s, soffit(s.u, s.w, s.y0 ?? 0)]);

/** Finer, darker brick than the campus tile: red with some plum. Only the four sides are drawn. */
export const BRICK = "brick_garland_hall";
export const brickBlock = (u: Span, w: Span, y0: number, h: number, turn = 0): Slab => ({ u, w, y0, h, facade: BRICK, ...(turn ? { turn } : {}) });

const octagon = (u: number, w: number, r: number, n = 8): Span[] =>
  stations(0, 360, n).slice(0, n).map((a): Span => [u + r * Math.cos((a + 180 / n) * RAD), w + r * Math.sin((a + 180 / n) * RAD)]);
const drum = (u: number, w: number, r: number, y0: number, eave: number, look: Partial<Volume>, n = 8): Volume =>
  ({ ...box(around(u, r), around(w, r), eave, y0, look), outline: octagon(u, w, r, n) });
/** Eight sided brick column: pale foot, cast stone head with a flared lip and a chamfer back in, and a round neck to `top`. */
export const stoneColumn = (u: number, w: number, top: number): Volume[] => {
  const head = top - 0.78, stone: Partial<Volume> = { solidWall: "mcnCream", roofColor: "membrane" };
  return [
    drum(u, w, 1.05, 0.6, 2.06, stone),
    drum(u, w, 0.97, 2.06, head - 0.98, { facade: BRICK }),
    drum(u, w, HEAD_R, head - 1, head - 0.46, stone), drum(u, w, HEAD_R + 0.07, head - 0.46, head - 0.14, stone),
    ...stations(0, 1, 5).slice(0, 5).map((t): Volume => drum(u, w, 1.05 - 0.27 * t, head - 0.14 + 0.17 * t, head - 0.09 + 0.17 * t, stone)),
    drum(u, w, 0.74, head - 0.05, top, { solidWall: "stvPrecast" }, 16),
  ];
};
const HEAD_R = 1.02;
/** Pale undersides for the two ledges of a column head, one strip a side. */
export const columnLedges = (u: number, w: number, top: number): Slab[] => [[0.96, HEAD_R, 1.78], [HEAD_R - 0.02, HEAD_R + 0.07, 1.24]].flatMap(([r0, r1, down]) => stations(0, 315, 7).map((a): Slab => {
  const flat = Math.cos(22.5 * RAD), mid = ((r0! + r1!) / 2) * flat, long = r1! * Math.sin(22.5 * RAD);
  const cu = u + mid * Math.cos(a * RAD), cw = w + mid * Math.sin(a * RAD);
  return { ...soffit(around(cu, ((r1! - r0!) / 2) * flat + 0.02), around(cw, long + 0.02), top - down!), turn: a };
}));
/** Cast stone wall light: a thick lipped block that steps in toward the wall below. */
export const stoneLight = (u: number, w: number, side: 1 | -1, y: number): Slab[] => {
  const out = (a: number, b: number): Span => side > 0 ? [u + a, u + b] : [u - b, u - a];
  return [...underlit([block(out(-0.1, 0.36), around(w, 0.2), y + 0.12, 0.13, "mcnCream"), block(out(-0.1, 0.26), around(w, 0.16), y, 0.12, "mcnCream")]),
    block(out(-0.1, 0.15), around(w, 0.11), y - 0.1, 0.1, "stvPrecast")];
};

interface PairLook { c: number; half: number; sill: number; head: number; bars: number[]; top: number }
/** White framed doors with sidelights on precast blocks and transoms over them. */
function pair(wall: Wall, { c, half, sill, head, bars, top }: PairLook): Slab[] {
  const run = around(c, half), low = sill + 0.92, d: Span = [0.08, 0.16];
  const post = (u: number, r: number, y0: number, y1: number, out: Span = d): Slab => onWall(wall, around(u, r), out, y0, y1 - y0, { tone: "white" });
  const rail = (span: Span, y: number, h: number, out: Span = d): Slab => onWall(wall, span, out, y, h, { tone: "white" });
  return [
    pane(wall, run, 0.115, sill, top - sill, "garlandInside", 0.16, 0.9),
    ...[-1, 1].flatMap((s): Slab[] => [
      post(c + s * (half - 0.035), 0.035, sill, top), post(c + s * 0.94, 0.045, sill, head, [0.08, 0.18]), post(c + s * 0.05, 0.04, sill, head),
      onWall(wall, around(c + s * (0.985 + half) / 2, (half - 0.985) / 2), [-0.05, 0.14], sill - 0.3, 0.6, { tone: "stvPrecast" }),
    ]),
    post(c, 0.03, head, top),
    rail(run, low, 0.055), rail(around(c, 0.9), low - 0.05, 0.13), rail(around(c, 0.9), sill, 0.2), rail(run, head - 0.06, 0.13, [0.08, 0.18]),
    ...bars.map((y) => rail(run, y - 0.03, 0.06)), rail(run, top - 0.07, 0.09),
  ];
}
/** A window wall: white posts and rails over one clear dark pane. */
function lights(wall: Wall, run: Span, y0: number, y1: number, cols: number, rails: number[]): Slab[] {
  return [
    pane(wall, run, 0.075, y0, y1 - y0, "garlandInside", 0.16, 0.9),
    ...stations(run[0], run[1], cols).map((u, i) => onWall(wall, i === 0 ? [u, u + 0.06] : i === cols ? [u - 0.06, u] : around(u, 0.03), [0.03, 0.12], y0, y1 - y0, { tone: "white" })),
    ...[y0, ...rails, y1 - 0.07].map((y) => onWall(wall, run, [0.03, 0.12], y, 0.06, { tone: "white" })),
  ];
}

// The west lobby seen through the doors is a shallow room with a real floor, ceiling, back wall and stair, so it shifts as you walk
// past. The playable interior loads separately and the glass stays closed.
const LOBBY_BACK = 141;
const back: Wall = { axis: "w", at: LOBBY_BACK, out: -1 };
/** One flight of the open stair along u: dark treads on a white stringer, with a picket rail on the glass side. */
const flight = (u0: number, u1: number, y0: number, y1: number, w: Span, n: number): { slabs: Slab[]; beams: FittedBeam[] } => {
  const at = (t: number, lift: number): FittedBeam["from"] => [u0 + t * (u1 - u0), w[0], y0 + t * (y1 - y0) + lift];
  const run = Math.abs(u1 - u0) / n;
  return {
    slabs: stations(0, 1, n).slice(1).map((t): Slab => block(around(at(t - 0.5 / n, 0)[0], run / 2 + 0.02), w, y0 + t * (y1 - y0) - 0.12, 0.1, "iron")),
    beams: [
      bar(at(0, -0.12), at(1, -0.12), 0.06, "stvBlind", 0.3), bar(at(0, 0.92), at(1, 0.92), 0.05, "iron"), bar(at(0, 0.62), at(1, 0.62), 0.03, "iron"),
      ...stations(0, 1, 2 * n).map((t) => bar(at(t, 0), at(t, 0.92), 0.022, "iron")),
    ],
  };
};
const lower = flight(-364.95, -369.3, 1.76, 4.06, [138.5, 139.9], 14), upperFlight = flight(-369.3, -366.3, 4.06, 5.85, [139.98, 140.95], 10);
export const WEST_BEAMS: FittedBeam[] = [
  ...lower.beams, ...upperFlight.beams,
  bar([-369.3, 138.5, 4.98], [-372.3, 138.5, 4.98], 0.05, "iron"), ...stations(-369.3, -372.3, 15).map((u) => bar([u, 138.5, 4.06], [u, 138.5, 4.98], 0.022, "iron")),
  // Steel guard loops project from both sides of the automatic doors.
  ...[-363.43, -361.37].flatMap((u): FittedBeam[] => [
    ...[2.1, 2.56].map((y) => bar([u, 135.65, y], [u, 136.86, y], 0.038, "recBench")),
    ...[135.65, 136.8].map((w) => bar([u, w, 1.5], [u, w, 2.56], 0.042, "recBench")),
  ]),
  // Blank A-frame sign by the north bay.
  ...[-1, 1].map((s) => bar([-345.35, 118.7 + s * 0.33, 1.6], [-345.35, 118.7 + s * 0.02, 2.52], 0.62, "bakerDark", 0.035)),
];

export const ENTRY_VOLUMES: Volume[] = [
  box([-372.5, -360.3], [LOBBY_BACK, 148], 6.5, undefined, { solidWall: "stvPrecast" }),
  box([-372.5, -372.2], [137, LOBBY_BACK], 6.5, undefined, { solidWall: "stvPrecast" }),
  box([-360.55, -360.3], [137, LOBBY_BACK], 6.5, undefined, { solidWall: "stvPrecast" }),
];
const stairWindow: Span = [-371.95, -368.42];
export const CHEMISTRY_ENTRY: Slab[] = [
  ...[-362.4, -366.1].flatMap((c) => pair(entry, { c, half: 1.55, sill: 1.76, head: 4.1, bars: [4.8], top: 6.15 })),
  ...lights(entry, stairWindow, 2.08, 6.15, 2, [2.68, 4.04, 4.8]),
  onWall(entry, stairWindow, [-0.05, 0.14], 1.4, 0.68, { tone: "stvPrecast" }),
  // Concrete piers stand well in front of the glass, on a slightly wider foot.
  ...[-372.25, -368.06, -364.25, -360.56].flatMap((u) => [
    onWall(entry, around(u, 0.25), [0, 0.42], 1.3, 5, { tone: "stvPrecast" }), onWall(entry, around(u, 0.265), [0, 0.435], 1.3, 0.95, { tone: "medCream" }),
  ]),
  ...underlit([onWall(entry, [-372.5, -360.3], [-0.2, 0.2], 6.14, 0.36, { tone: "stvPrecast" })]),
  // Cast stone light on the central pier.
  ...underlit([onWall(entry, around(-364.25, 0.17), [0.42, 0.7], 5.12, 0.16, { tone: "mcnCream" })]),
  onWall(entry, around(-364.25, 0.1), [0.42, 0.6], 4.98, 0.14, { tone: "stvPrecast" }),
  // The room: tan floor, pale back wall, the way through to the east doors with its black runner, light strips and the stair.
  block([-372.3, -360.5], [136.95, LOBBY_BACK], 1.35, 0.37, "zerfossPrecastDeep"),
  block([-372.3, -360.5], [137.2, LOBBY_BACK], 6.26, 0.2, "stvPrecast"),
  quad(back, [-372.2, -360.5], 0.03, 1.72, 4.5, "zerfossStone"),
  ...[-372.18, -360.56].map((u) => block(around(u, 0.03), [137.05, LOBBY_BACK], 1.72, 4.5, "zerfossStone")),
  quad(back, [-363.75, -361.35], 0.05, 1.72, 2.65, "garlandDim"),
  quad(back, [-363.05, -361.85], 0.07, 2.02, 1.95, "garlandShade"),
  quad(back, [-362.72, -362.2], 0.08, 1.72, 0.5, "iron"),
  block([-362.95, -361.85], [137.05, LOBBY_BACK], 1.72, 0.012, "iron"),
  ...[-366.1, -362.4].map((u) => block(around(u, 0.7), [138.2, 138.45], 6.06, 0.07, "festoon")),
  block([-372.3, -369.3], [138.5, LOBBY_BACK], 3.9, 0.16, "stvBlind"), ...lower.slabs, ...upperFlight.slabs,
];

const HALL_BACK = 123.4;
const bays: Span[] = [[-359, -354.62], [-353.1, -347.9], [-346.1, -341.6]];
export const HALL_VOLUMES: Volume[] = [
  box([-360.3, -334], [HALL_BACK, 148], 6.5, undefined, { solidWall: "stvAshlar" }),
  ...([[-360.3, bays[0]![0]], [bays[0]![1], bays[1]![0]], [bays[1]![1], bays[2]![0]], [bays[2]![1], -334]] as Span[])
    .map((u) => box(u, [120.8, HALL_BACK], 4.82, undefined, { solidWall: "stvAshlar" })),
  box([-360.3, -334], [120.8, HALL_BACK], 6.5, 4.82, { solidWall: "stvAshlar" }),
];
const hallBack: Wall = { axis: "w", at: HALL_BACK, out: -1 };
/** A side bay: a narrow light by the column, a stone post, then a wide pair of lights on a low stone sill. */
const sideBay = ([a, b]: Span, narrow: 1 | -1): Slab[] => {
  const cut = narrow > 0 ? b - 1.05 : a + 1.05, slim: Span = narrow > 0 ? [cut + 0.13, b] : [a, cut - 0.13], wide: Span = narrow > 0 ? [a, cut - 0.13] : [cut + 0.13, b];
  return [
    ...lights(hall, slim, 1.98, 4.82, 1, [2.42, 4.02]), ...lights(hall, wide, 1.98, 4.82, 2, [2.42, 4.02]),
    onWall(hall, around(cut, 0.15), [-0.1, 0.2], 1.5, 3.35, { tone: "stvPrecast" }),
    onWall(hall, [a, b], [-0.1, 0.13], 1.5, 0.48, { tone: "stvPrecast" }),
  ];
};
const slatWall = (run: Span, y0: number, y1: number): Slab[] => [
  quad(hallBack, run, 0.03, y0, y1 - y0, "zerfossBronze"),
  ...stations(y0, y1, Math.round((y1 - y0) / 0.31)).slice(1).map((y) => onWall(hallBack, run, [0.03, 0.12], y - 0.29, 0.24, { tone: "recYellow" })),
];
const joints = (run: Span, y: number, rows: number, course: number, length: number): Slab[] => Array.from({ length: rows }, (_, i): Slab[] => [
  quad(hall, run, 0.022, y + i * course, 0.012, "zerfossPrecastDeep"),
  ...stations(0, Math.floor((run[1] - run[0]) / length), Math.floor((run[1] - run[0]) / length)).map((k) => run[0] + k * length + (i % 2 ? length / 2 : 0.02))
    .filter((u) => u < run[1]).map((u) => quad(hall, [u, u + 0.012], 0.022, y + i * course, course, "zerfossPrecastDeep")),
]).flat();
export const LECTURE_ENTRY: Slab[] = [
  ...[-349.27, -351.73].flatMap((c): Slab[] => [
    ...pair(hall, { c, half: 1.16, sill: 1.66, head: 4.0, bars: [], top: 4.8 }),
    ...[-0.1, 0.1].map((d) => onWall(hall, around(c + d, 0.012), [0.18, 0.23], 2.45, 0.42, { tone: "slate" })),
    onWall(hall, around(c, 0.86), [0.2, 1.15], 1.6, 0.035, { tone: "bakerDark" }),
  ]),
  onWall(hall, around(-350.5, 0.09), [-0.05, 0.24], 1.5, 3.33, { tone: "stvPrecast" }),
  ...[-353.02, -347.98].map((u) => onWall(hall, around(u, 0.08), [-0.05, 0.2], 1.5, 3.33, { tone: "stvPrecast" })),
  // Smooth header the whole length of the wall with a joint every panel, and small coursed blocks up to the ceiling.
  onWall(hall, [-360.2, -334.1], [0, 0.07], 4.82, 0.72, { tone: "stvPrecast" }),
  ...stations(-359.1, -335.1, 15).map((u) => quad(hall, [u, u + 0.015], 0.1, 4.82, 0.72, "zerfossPrecastDeep")),
  ...joints([-360.2, -334.1], 5.58, 3, 0.29, 0.62), ...joints([-341.4, -334.1], 1.6, 8, 0.4, 1.1),
  ...sideBay(bays[0]!, 1), ...sideBay(bays[2]!, -1),
  // Dark doorway in the north wall under a stone lintel.
  quad(hall, [-338.6, -337.2], 0.03, 1.6, 2.35, "garlandInside"), onWall(hall, [-338.9, -336.9], [0, 0.08], 3.95, 0.3, { tone: "stvPrecast" }),
  // Inside: brown floor, yellow slats over a dark base, teal panels, pinned notices and hanging lamps.
  block([-359.2, -341.4], [120.75, HALL_BACK], 1.3, 0.35, "zerfossStone"),
  ...slatWall([-352.75, -350.75], 1.7, 4.8), ...slatWall([-350.05, -347.9], 3.1, 4.8),
  quad(hallBack, [-353.1, -352.7], 0.06, 1.7, 3.1, "stvSage"), quad(hallBack, [-350.8, -350], 0.06, 1.7, 3.1, "stvSage"),
  quad(hallBack, [-350, -347.9], 0.05, 1.7, 1.4, "zerfossStone"),
  ...[-349.75, -349.3, -348.86, -348.4].flatMap((u, i) => [0, 1].map((k) => quad(hallBack, around(u, 0.15), 0.08, 2.35 + 0.42 * k + 0.05 * (i % 2), 0.32, (["stvBlind", "signBlue", "garlandOak", "stvBlind"] as const)[(i + k) % 4]!))),
  ...([bays[0]!, bays[2]!]).flatMap((b): Slab[] => [quad(hallBack, b, 0.03, 1.65, 3.2, "zerfossStone"), quad(hallBack, [b[0] + 0.4, b[0] + 1.9], 0.05, 1.65, 2.3, "stvSage"), quad(hallBack, b, 0.05, 4.1, 0.7, "zerfossBronze")]),
  ...[-357.8, -355.6, -352.3, -349.8, -345, -342.6].flatMap((u) => [block(around(u, 0.09), around(122.3, 0.09), 4.28, 0.2, "garlandGlow"), block(around(u, 0.012), around(122.3, 0.012), 4.48, 0.4, "iron")]),
];

// The rock bed bulges into the court between the low wall at its west end and the wall by the doors.
const lipAt = (w: number): number => w >= 131.6 ? -368 : -367.72 + 1.95 * Math.sin(Math.PI * Math.min(1, Math.max(0, (w - 116.4) / 15.2)));
const BANDS = [120.3, 124.3, 128.3], BAND = 0.46;
const cuts = [...new Set([...stations(116.8, 131.6, 24), ...stations(131.6, 137, 4), ...BANDS, ...BANDS.map((b) => b + BAND), 118.65])].sort((a, b) => a - b);
const crest = (w: number): number => (lipAt(w) - 372.5) / 2;
export const POCKET_PAVING: Pavement[] = cuts.slice(1).flatMap((b, i): Pavement[] => {
  const a = cuts[i]!, bed = a > 118.6, u = (w: number): number => bed ? lipAt(w) : -372.5;
  const band = BANDS.some((x) => a >= x - 1e-6 && a < x + BAND - 1e-6);
  return [
    { points: [[u(a), a], [-360.3, a], [-360.3, b], [u(b), b]], tone: band ? "redBrick" : "paving" },
    ...(bed ? [
      { points: [[crest(a), a], [lipAt(a), a], [lipAt(b), b], [crest(b), b]] as Span[], tone: "planterSoil" as const, raise: [0.38, -0.05] as Span },
      { points: [[-372.5, a], [crest(a), a], [crest(b), b], [-372.5, b]] as Span[], tone: "planterSoil" as const, raise: [0.24, 0.38] as Span },
    ] : []),
  ];
});

/** River cobbles packed in staggered rows, smaller at the lip, with a few boulders on the crest. Moss covers all but the
 * drier brown heap toward the walk (IMG_5733 00:00). */
export const POCKET_ROCKS: Boulder[] = Array.from({ length: 46 }, (_, row): Boulder[] => {
  const w = 119 + 0.385 * row, lip = lipAt(w) - (w > 131.4 ? 0.62 : 0.1), n = Math.round((lip + 372.5) / 0.43);
  return Array.from({ length: n }, (_, j): Boulder => {
    const seed = row * 17 + j, chance = (m: number): number => (seed * m + row * 0.37) % 1, r2 = (v: number): number => Math.round(v * 100) / 100;
    const s = (j === 0 ? 0.22 : 0.32) + 0.19 * chance(0.618) + (chance(0.7549) > 0.94 ? 0.1 : 0);
    const u = r2(lip - (j + 0.45 + 0.5 * (row % 2)) * (lip + 372.45) / (n + 0.5) + 0.12 * (chance(0.732) - 0.5));
    const dry = Math.hypot(u - lip, (w - 126.5) / 2.2) < 2.2 ? 0.75 : 0.28, pick = chance(0.531);
    return { u, w: r2(w + 0.12 * (chance(0.414) - 0.5)), size: [r2(s * 1.2), r2(s * (0.6 + 0.22 * chance(0.236))), r2(s * 0.95)],
      turn: (seed * 47) % 180, kind: pick >= dry ? "cobbleMoss" : pick < dry * 0.7 ? "cobbleBrown" : "cobbleGrey", seed: 60 + seed };
  });
}).flat();

// The long plaza wall: brick under a wide weathered limestone coping. Past its south end it turns back on itself and runs into the
// octagonal planter (5732-27 to 5732-30).
const PLAZA = { u: -352, w: 98, r: 10.5 };
const plazaAt = (r: number, deg: number): Span => [PLAZA.u + r * Math.cos(deg * RAD), PLAZA.w + r * Math.sin(deg * RAD)];
const plazaGround = (u: number, w: number): number => 1.26 - (u - PLAZA.u) * 0.018 + (w - PLAZA.w) * 0.015;
const turnBack = (t: number): Span => {
  const p: Span[] = [plazaAt(PLAZA.r, 67), [-349.3, 108.3], [-349.2, 110.6], [-347.1, 111.15]], k = 1 - t;
  const at = (i: 0 | 1): number => k ** 3 * p[0]![i] + 3 * k * k * t * p[1]![i] + 3 * k * t * t * p[2]![i] + t ** 3 * p[3]![i];
  return [at(0), at(1)];
};
const wallLine: Span[] = [...stations(-26.3, 67, 31).map((b) => plazaAt(PLAZA.r, b)), ...stations(0, 1, 9).slice(1).map(turnBack)];
export const PLAZA_WALL: Slab[] = wallLine.slice(1).flatMap(([u1, w1], i): Slab[] => {
  const [u0, w0] = wallLine[i]!, u = (u0 + u1) / 2, w = (w0 + w1) / 2, half = Math.hypot(u1 - u0, w1 - w0) / 2;
  const turn = Math.atan2(-(u1 - u0), w1 - w0) / RAD, g = plazaGround(u, w), stone = i % 5 === 4 ? 0.004 : 0.02;
  return [
    brickBlock(around(u, 0.25), around(w, half + 0.02), g - 0.35, 0.9, turn),
    { u: around(u, 0.37), w: around(w, half + stone), y0: g + 0.545, h: 0.17, turn, tone: "limestone", sit: { face: "-u", height: 0.7 } },
    { u: around(u, 0.31), w: around(w, half + stone), y0: g + 0.735, h: 0.03, turn, tone: "limestone" },
  ];
});
export const PLAZA_BEDS: Pavement[] = [
  { points: [plazaAt(13.65, 67), plazaAt(13.65, 58), plazaAt(13.65, 49), plazaAt(13.65, 40), plazaAt(13.65, 31), [-338, 108.3], [-334, 109.3], [-334, 113.6], [-347, 113.6], [-347, 111.5]], tone: "paving" },
  { points: [plazaAt(13.65, -8), plazaAt(13.65, 0), plazaAt(13.65, 10), plazaAt(13.65, 20), plazaAt(13.65, 31), [-338, 108.3], [-334, 109.3], [-332.5, 104], [-332.3, 95.6], [-335, 94.6]], tone: "ivy" },
  { points: [plazaAt(10.8, -25), plazaAt(10.8, -14), plazaAt(10.8, -3), plazaAt(13.4, 2), [-335.2, 94.4], [-338.6, 92.9]], tone: "pineStraw", raise: [0.12, 0.12] },
];
