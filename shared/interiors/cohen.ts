// Cohen Memorial Hall, two public floors. There is no floor plan: the shell and the mall door come from the exterior fit, and the inside
// from two 2013 panoramas, one of the rotunda and one of the upstairs gallery. South (-u) is left, the mall (+w) is down, 20 px to the meter.
// Seen: rotunda, split stair, columns, balustrade, cove, skylight, mosaic, aisle walls, and the gallery between its two doorways. Every picture
// frame is blank and the plinth is empty on purpose.
// Guessed: both ground floor side rooms, the entry, the front of the balcony, the front gallery and every wall no panorama shows.
import type { InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanStair, PlanTube, PlanWall } from "../interiorPlan";
import type { RoomFinish } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";

type Color = PlanFixture["color"];
type Span = readonly [number, number];
const stone: Color = [0.72, 0.69, 0.6, 1], shade: Color = [0.55, 0.52, 0.44, 1], cream: Color = [0.9, 0.85, 0.71, 1], white: Color = [0.88, 0.87, 0.83, 1];
const black: Color = [0.05, 0.05, 0.055, 1], mosaic: Color = [0.085, 0.085, 0.1, 1], pale: Color = [0.82, 0.8, 0.71, 1], cove: Color = [0.78, 0.93, 1, 1], vault: Color = [0.68, 0.82, 0.89, 1];
const concrete: Color = [0.29, 0.25, 0.2, 1], tan: Color = [0.74, 0.58, 0.34, 1], steel: Color = [0.62, 0.63, 0.64, 1], green: Color = [0.36, 0.42, 0.12, 1];
const wood: Color = [0.3, 0.17, 0.1, 1], blank: Color = [0.86, 0.85, 0.82, 1], lamp: Color = [1, 0.96, 0.86, 1], daylight: Color = [1.02, 1.12, 1.42, 1];

const PX = 20, C = 308, F2 = 4.85, STOREY = 4;
/** Feet of the flights: every riser is the same, 11 up to the landing, 8 along the back wall and 11 back to the balcony. */
const RISE = F2 / 30, LANDING = 11 * RISE, CORNER = 19 * RISE;
/** Half widths of the split stair from its middle: central flight, inner and outer edge of the return flights. */
const MID = 27, INNER = 80, OUTER = 115;
const SIDES = [-1, 1] as const;

const span = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
/** A left to right pair of columns, whichever side of the middle it is on. */
const across = (s: number, near: number, far: number): Span => (s > 0 ? [C + near, C + far] : [C - far, C - near]);
const box = (rect: PlanRect, y: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h: top - y, color, surface });
const solid = (rect: PlanRect, y: number, top: number, color: Color): PlanFixture => box(rect, y, top, color, "solid");
const about = ([x, y]: PlanPoint, w: number, d = w): PlanRect => [x - w / 2, x + w / 2, y - d / 2, y + d / 2];

const X = (at: number, from: number, to: number, openings: readonly PlanOpening[] = [], height?: number): PlanWall => ({ dir: "x", at, from, to, t: 4, openings, height });
const Y = (at: number, from: number, to: number, openings: readonly PlanOpening[] = [], height?: number): PlanWall => ({ dir: "y", at, from, to, t: 4, openings, height });
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const pair = (a: number, b: number, into: "left" | "right"): PlanOpening => ({ kind: "door", a, b, hinge: "both", into });
const shell = (front: readonly PlanOpening[] = []): PlanWall[] => [X(4, 4, 604), X(555, 4, 604, front), Y(4, 4, 555), Y(604, 4, 555)];

const rail = { cap: stone, post: stone, band: stone } as const;
/** Turned stone balusters over the thin uprights of a rail from a to b. */
function balusters(a: PlanPoint3, b: PlanPoint3): PlanTube[] {
  const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / PX / 0.18); // CONFIG.planInterior.balusterPitch, so each covers one upright
  return span(count).slice(1).filter((i) => i % 8).flatMap((i) => {
    const at = (h: number): PlanPoint3 => [a[0] + (b[0] - a[0]) * i / count, a[1] + (b[1] - a[1]) * i / count, a[2] + (b[2] - a[2]) * i / count + h];
    return [{ from: at(0.1), to: at(0.4), radius: 0.03, endRadius: 0.062, color: stone }, { from: at(0.4), to: at(0.98), radius: 0.062, endRadius: 0.03, color: stone }];
  });
}
/** A square stone post where rails meet. */
const newel = (at: PlanPoint, y: number, size = 7, h = 1.1): PlanFixture[] => [box(about(at, size), y, y + h, stone), box(about(at, size + 2), y + h, y + h + 0.07, stone), box(about(at, size + 1.5), y, y + 0.14, shade)];

/** One half of the split stair. Both halves share the central flight and its landing. */
const arm = (s: 1 | -1): PlanStair => {
  const x = (d: number): number => C + s * d;
  return {
    from: "1", to: "2", shape: "turning", openSteel: rail, rect: [C - OUTER, C + OUTER, 120, 215],
    runs: [
      { start: [[C - MID, 226], [C + MID, 226]], end: [[C - MID, 160], [C + MID, 160]], steps: 11, landing: { outline: [[C - MID, 122], [C + MID, 122], [C + MID, 160], [C - MID, 160]], via: [[C, 141]] } },
      { start: [[x(MID), 122], [x(MID), 150]], end: [[x(INNER), 122], [x(INNER), 150]], steps: 8, landing: { outline: [[x(INNER), 122], [x(OUTER), 122], [x(OUTER), 150], [x(INNER), 150]], via: [[x(97), 136]] } },
      { start: [[x(INNER), 150], [x(OUTER), 150]], end: [[x(INNER), 215], [x(OUTER), 215]], steps: 11 },
    ],
  };
};
const stairTubes: PlanTube[] = [
  ...SIDES.flatMap((s) => [
    ...balusters([C + s * MID, 226, 0], [C + s * MID, 160, LANDING]),
    ...[122, 150].flatMap((y) => balusters([C + s * MID, y, LANDING], [C + s * INNER, y, CORNER])),
    ...[INNER, OUTER].flatMap((d) => balusters([C + s * d, 150, CORNER], [C + s * d, 215, F2])),
  ]),
];
/** Masonry up to the underside of the side and return flights, in slices a step wide. */
const stairMasonry: PlanFixture[] = SIDES.flatMap((s) => [
  ...span(8).map((i) => solid([...across(s, MID + i * (INNER - MID) / 8, MID + (i + 1) * (INNER - MID) / 8), 122, 150], 0, LANDING + i * RISE - 0.1, stone)),
  ...span(11).map((i) => box([...across(s, INNER - 2, INNER + 2), 150 + i * 65 / 11, 150 + (i + 1) * 65 / 11], 2.69, CORNER + i * RISE - 0.05, stone)),
  ...newel([C + s * (MID + 5), 228], 0, 8), ...newel([C + s * (MID + 2), 155], LANDING, 6), ...newel([C + s * INNER, 151], CORNER, 5),
  box([...across(s, INNER - 3, INNER - 2), 168, 204], 0.35, 1.25, black), // radiator grille
]);

/** The bottom step bows out past the rails. */
const bottomStep: PlanPrism = { points: span(17).map((i): PlanPoint => [C - 40 * Math.cos(i / 16 * Math.PI), 221 + 15 * Math.sin(i / 16 * Math.PI)]), y: 0, h: RISE, color: stone, solid: true, tier: true };

/** The arched niche on the landing, with its plinth left empty. */
const NICHE = { r: 17, foot: LANDING, spring: 4.6 } as const;
const nicheParts: PlanFixture[] = [
  box([C - 14, C + 14, 122, 122.6], NICHE.foot, NICHE.spring, shade),
  ...span(5).map((i) => { const half = 15 * Math.sqrt(1 - ((i + 0.5) / 5) ** 2); return box([C - half, C + half, 122, 122.6], NICHE.spring + i * 0.15, NICHE.spring + (i + 1) * 0.15, shade); }),
  ...SIDES.map((s) => box(about([C + s * NICHE.r, 124.5], 6, 5), NICHE.spring - 0.14, NICHE.spring, stone)),
  solid([C - 7, C + 7, 123, 131], LANDING, LANDING + 1.2, white), box([C - 8, C + 8, 122.5, 132], LANDING + 1.2, LANDING + 1.27, white), box([C - 8, C + 8, 122.5, 132], LANDING, LANDING + 0.12, white),
  ...SIDES.map((s) => box([...across(s, 20, OUTER - 2), 122, 124], F2 - 0.16, F2, stone)), // band on top of the masonry
];
const nicheArch: PlanBeam[] = span(10).map((i) => {
  const at = (k: number): PlanPoint3 => { const a = k / 10 * Math.PI; return [C - NICHE.r * Math.cos(a), 124, NICHE.spring + NICHE.r / PX * Math.sin(a)]; };
  return { from: at(i), to: at(i + 1), size: [0.16, 0.16], color: stone };
});

// Mosaic floor: pale inlays a little above the black tile. Each cross is five small stones.
const INLAY = 0.016, MEDAL = { at: [C, 298] as PlanPoint, r: 24 } as const;
const flat = (points: readonly PlanPoint[], color: Color = pale, y = INLAY): PlanPrism => ({ points, y, h: 0, color });
const slab = ([x0, x1, y0, y1]: PlanRect, color?: Color): PlanPrism => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], color);
const disc = ([x, y]: PlanPoint, r: number, sides: number, color: Color, h: number): PlanPrism => flat(span(sides).map((i): PlanPoint => [x + r * Math.cos(i / sides * 2 * Math.PI), y + r * Math.sin(i / sides * 2 * Math.PI)]), color, h);
const loop = ([x0, x1, y0, y1]: PlanRect, t: number): PlanPrism[] => [[x0, x1, y0, y0 + t], [x0, x1, y1 - t, y1], [x0, x0 + t, y0 + t, y1 - t], [x1 - t, x1, y0 + t, y1 - t]].map((r) => slab(r as unknown as PlanRect));
const cross = (x: number, y: number): PlanPrism[] => ([[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([a, b]) => slab(about([x + a * 0.85, y + b * 0.85], 0.8)));
const BORDER: PlanRect = [240, 376, 236, 366], KEY = 7;
const crosses = (r: PlanRect, pitch: number): PlanPrism[] => span(Math.floor((r[3] - r[2]) / pitch) + 1).flatMap((j) => span(Math.floor((r[1] - r[0]) / pitch) + 1).flatMap((i) => {
  const x = r[0] + (i + (j % 2) / 2) * pitch, y = r[2] + j * pitch;
  return x > r[1] || Math.hypot(x - MEDAL.at[0], y - MEDAL.at[1]) < MEDAL.r + 3 ? [] : cross(x, y);
}));
/** Dashes between the two strips, stepping in and out like a key pattern. */
const key: PlanPrism[] = [
  ...span(26).flatMap((i) => [BORDER[2], BORDER[3] - KEY].map((y) => slab(about([BORDER[0] + 9 + i * 4.7, y + (i % 2 ? 2.8 : 4.2)], 3.4, 0.8)))),
  ...span(25).flatMap((i) => [BORDER[0], BORDER[1] - KEY].map((x) => slab(about([x + (i % 2 ? 2.8 : 4.2), BORDER[2] + 9 + i * 4.7], 0.8, 3.4)))),
];
const medallion: PlanPrism[] = [
  disc(MEDAL.at, MEDAL.r, 32, pale, INLAY), disc(MEDAL.at, MEDAL.r - 0.8, 32, mosaic, INLAY + 0.006),
  ...span(36).map((i) => disc([MEDAL.at[0] + 20.8 * Math.cos(i / 18 * Math.PI), MEDAL.at[1] + 20.8 * Math.sin(i / 18 * Math.PI)], 1.7, 8, pale, INLAY + 0.012)), disc(MEDAL.at, 20.4, 32, pale, INLAY + 0.012), disc(MEDAL.at, 3, 12, mosaic, INLAY + 0.018),
  ...span(10).flatMap((i): PlanPrism[] => {
    const a = i / 10 * 2 * Math.PI, at = (r: number, turn: number): PlanPoint => [MEDAL.at[0] + r * Math.cos(a + turn), MEDAL.at[1] + r * Math.sin(a + turn)];
    return [flat([at(5, 0), at(11, -0.12), at(17, 0), at(11, 0.12)], mosaic, INLAY + 0.018), disc(at(15.5, Math.PI / 10), 2.6, 10, mosaic, INLAY + 0.018), disc(at(15.5, Math.PI / 10), 1.6, 10, pale, INLAY + 0.024)];
  }),
];
const floorInlay: PlanPrism[] = [
  ...loop(BORDER, 0.9), ...loop([BORDER[0] + KEY, BORDER[1] - KEY, BORDER[2] + KEY, BORDER[3] - KEY], 0.9), ...key, ...medallion,
  ...crosses([252, 364, 248, 356], 9), ...SIDES.flatMap((s) => { const [a, b] = across(s, 88, 108); return [...loop([a - 3, b + 3, 221, 368], 0.7), ...crosses([a + 1, b, 228, 364], 9)]; }),
  ...crosses([214, 402, 424, 545], 13), ...SIDES.flatMap((s) => crosses([...across(s, 38, 72), 160, 226], 9)),
];

/** A blank picture against a wall face: `out` is the way the wall looks along the axis it is on. */
interface Hang { along: "x" | "y"; at: number; out: 1 | -1 }
function picture({ along, at, out }: Hang, mid: number, y: number, w: number, h: number, edge = 0.03, color: Color = black): PlanFixture[] {
  const part = (half: number, near: number, far: number, low: number, top: number, c: Color): PlanFixture => {
    const [a, b] = out > 0 ? [at + near, at + far] : [at - far, at - near], p = mid - half * PX, q = mid + half * PX;
    return box(along === "x" ? [p, q, a, b] : [a, b, p, q], low, top, c);
  };
  return [part(w / 2, 0.2, 0.9, y - h / 2, y + h / 2, color), part(w / 2 - edge, 0.9, 1.05, y - h / 2 + edge, y + h / 2 - edge, blank)];
}
const row = (on: Hang, mids: readonly number[], sizes: readonly Span[], edge?: number): PlanFixture[] => mids.flatMap((m, i) => { const [w, h] = sizes[i % sizes.length]!; return picture(on, m, 1.55, w, h, edge); });

/** Plain bowls in a glass case on a white base. */
const caseBowls = (s: 1 | -1): PlanTube[] => [32, 40, 48, 58].map((d, i) => ({ from: [C + s * d, 404, 0.8], to: [C + s * d, 404, 0.88 + i % 2 * 0.05], radius: 0.04, endRadius: 0.09 + i % 3 * 0.025, color: i % 2 ? shade : wood }));
const displayCase = (s: 1 | -1): PlanFixture[] => { const [a, b] = across(s, 26, 66); return [solid([a, b, 399, 409], 0, 0.76, white), box([a, b, 399, 409], 0.78, 1.66, white, "glass"), box([a, b, 399, 409], 1.66, 1.69, white)]; };
const deskCase: PlanFixture[] = [
  solid([196, 208, 248, 288], 0.72, 0.84, black), box([196, 208, 248, 288], 0.86, 1.02, white, "glass"), ...[249, 285].flatMap((y) => [197, 205].map((x) => box([x, x + 2, y, y + 2], 0, 0.72, black))),
  ...span(6).map((i) => box([200, 205, 251 + i * 6, 255 + i * 6], 0.84, 0.85, blank)),
];

/** Potted palm: fronds arch out of one crown, each with a row of leaflets down both sides. */
function palm([x, y]: PlanPoint): { pot: PlanPrism; tubes: PlanTube[]; beams: PlanBeam[] } {
  const beams = span(13).flatMap((i): PlanBeam[] => {
    const a = i * 2.4, reach = 12 + i % 3 * 3, top = 2.35 - i % 4 * 0.24, leaf: Color = [0.12 + i % 3 * 0.03, 0.3 + i % 4 * 0.04, 0.12, 1];
    const at = (t: number, side = 0, sag = 0): PlanPoint3 => [x + reach * t * Math.cos(a) - side * Math.sin(a), y + reach * t * Math.sin(a) + side * Math.cos(a), 0.6 + (top - 0.6) * Math.sin(t * 2.2) - sag];
    return [...span(4).map((k): PlanBeam => ({ from: at(k / 4), to: at((k + 1) / 4), size: [0.018, 0.018], color: leaf })),
      ...span(7).flatMap((k) => SIDES.map((s): PlanBeam => { const t = 0.34 + k * 0.1; return { from: at(t), to: at(t + 0.12, s * (6 - k * 0.6), 0.12), size: [0.045, 0.006], color: leaf }; }))];
  });
  return {
    pot: { points: disc([x, y], 4.4, 12, wood, 0).points, y: 0, h: 0.05, color: wood, solid: true },
    tubes: [{ from: [x, y, 0.05], to: [x, y, 0.4], radius: 0.15, endRadius: 0.27, color: wood }, { from: [x, y, 0.4], to: [x, y, 0.52], radius: 0.27, endRadius: 0.22, color: wood }, { from: [x, y, 0.5], to: [x, y, 0.7], radius: 0.05, color: shade }],
    beams,
  };
}
const palms = SIDES.map((s) => palm([C + s * 50, 204]));

// Columns with flared capitals under the beam that carries the balcony.
const COLUMN_TOP = 4.1;
const shafts: PlanPoint[] = [...[230, 386].flatMap((x) => [257, 298, 339].map((y): PlanPoint => [x, y])), ...[252, 270, 346, 364].map((x): PlanPoint => [x, 376])];
const capitals: PlanTube[] = shafts.flatMap(([x, y]) => [
  { from: [x, y, 3.62], to: [x, y, 3.68], radius: 0.24, color: stone }, { from: [x, y, 3.68], to: [x, y, 4], radius: 0.22, endRadius: 0.33, color: shade }, { from: [x, y, 0.12], to: [x, y, 0.2], radius: 0.27, endRadius: 0.22, color: black }]);
const BEAMS: readonly PlanRect[] = [[224, 237, 215, 382], [379, 392, 215, 382], [237, 379, 369, 382]];
const balconyBeam: PlanFixture[] = [
  ...shafts.map((p) => box(about(p, 13), 4, COLUMN_TOP, stone)),
  ...BEAMS.map((r) => box(r, COLUMN_TOP, 4.6, stone)),
  ...BEAMS.map(([a, b, c, d], i) => box([a - (i === 1 ? 2 : 0), b + (i === 0 ? 2 : 0), c - (i === 2 ? 2 : 0), d], 4.7, 4.83, stone)),
  ...SIDES.flatMap((s) => span(33).map((i) => box([...across(s, 69.6, 72), 217 + i * 4.6, 219.4 + i * 4.6], 4.6, 4.7, stone))), ...span(30).map((i) => box([241 + i * 4.6, 243.4 + i * 4.6, 366.6, 369], 4.6, 4.7, stone)),
  // Pilasters at the corners of the hall, beside the stair and at the way in from the entry.
  ...[[228, 212], [388, 212], [228, 378], [388, 378], [284, 412], [332, 412]].flatMap(([x, y]) => [solid(about([x!, y!], 8), 0, COLUMN_TOP, stone), box(about([x!, y!], 9.5), 0, 0.2, black), box(about([x!, y!], 10.5), 3.75, COLUMN_TOP, shade)]),
];

const bench = (rect: PlanRect, faces: "left" | "top"): PlanFixture[] => {
  const [a, b, c, d] = rect, middle = faces === "left" ? (c + d) / 2 : (a + b) / 2;
  const halves: PlanRect[] = faces === "left" ? [[a, b, c, middle], [a, b, middle, d]] : [[a, middle, c, d], [middle, b, c, d]];
  return [solid([a + 0.4, b - 0.4, c + 0.4, d - 0.4], 0.17, 0.44, tan), ...halves.map((r): PlanFixture => ({ ...box(r, 0.3, 0.45, tan), seat: { faces, rise: 0 } })), ...[a + 0.6, b - 1.6].flatMap((x) => [c + 0.6, d - 1.6].map((y) => box([x, x + 1, y, y + 1], 0, 0.17, steel)))];
};
const chairs: PlanFurniture["color"] = [0.2, 0.22, 0.25, 1];
const seminar = (x: number, rows: readonly number[]): PlanFurniture[] => rows.flatMap((y): PlanFurniture[] => [
  { kind: "table", at: [x, y], size: [3, 1.2], color: [0.5, 0.33, 0.2, 1], trim: black }, ...SIDES.flatMap((s) => [-20, 0, 20].map((d): PlanFurniture => ({ kind: "diningChair", at: [x + d, y + s * 16], turn: s > 0 ? 0 : 180, color: chairs, trim: black }))),
]);

const plaster: RoomFinish = { wall: { kind: "paint", color: cream }, base: { color: black, height: 0.2 } };
const mosaicFloor = { kind: "tile", size: 0.12, color: mosaic } as const;
const ceiling = (height: number, across = 2.6, down = 2.6): RoomFinish["ceiling"] => ({ kind: "plain", height, color: [1.1, 1.08, 1.02, 1], lights: { kind: "can", every: [across, down] } });

const ground: PlanFloor = {
  id: "1", y: 0, slabs: [[0, 608, 0, 559]], openAbove: [[C - INNER, C + INNER, 120, 376], [C - OUTER, C + OUTER, 120, 215]], hideLamps: true,
  walls: [
    ...shell([...[77, 147, 468, 538].map((x): PlanOpening => ({ kind: "exteriorWindow", a: x - 22, b: x + 22, head: 4.3 })), { kind: "exit", name: "Mall doors", a: 289, b: 327, glazed: true }]), X(120, 193, 423),
    Y(193, 120, 555, [pair(440, 480, "left")]), Y(423, 120, 555, [shut(222, 242), pair(440, 480, "right")]),
    ...[215, 374].flatMap((y) => [X(y, 193, 228, [shut(201, 220)]), X(y, 388, 423, [shut(396, 415)])]), Y(228, 374, 412), Y(388, 374, 412),
    X(412, 193, 423, [{ kind: "open", a: 288, b: 328 }]), Y(228, 150, 215, [], 2.7), Y(388, 150, 215, [], 2.7),
  ],
  columns: shafts.map((at) => ({ at, size: 0.42, round: true, color: stone, base: black })),
  finish: { ...plaster, floor: { kind: "concrete", color: concrete }, ceiling: ceiling(4.5) },
  areas: [
    { rect: [193, 423, 120, 555], floor: mosaicFloor, ceiling: ceiling(4.4, 1.8, 2) },
    { rect: [193, 423, 120, 215], ceiling: false, wall: { kind: "tile", size: 0.6, color: stone } },
  ],
  guards: SIDES.map((s) => ({ ...rail, y: LANDING, points: [[C + s * MID, 150], [C + s * MID, 160]] })),
  prisms: [...floorInlay, bottomStep, ...palms.map((p) => p.pot)], beams: [...nicheArch, ...palms.flatMap((p) => p.beams)],
  tubes: [
    ...stairTubes, ...capitals, ...palms.flatMap((p) => p.tubes), ...SIDES.flatMap(caseBowls),
    ...SIDES.map((s): PlanTube => ({ from: [C + s * NICHE.r, 124.5, NICHE.foot], to: [C + s * NICHE.r, 124.5, NICHE.spring - 0.14], radius: 0.1, endRadius: 0.085, color: stone })),
  ],
  fixtures: [
    ...stairMasonry, ...nicheParts, ...balconyBeam, ...SIDES.flatMap(displayCase), ...deskCase,
    // South aisle: two clusters of small frames. North aisle: two large ones.
    ...([[341, 1.77, 0.5, 0.42], [325, 2.62, 0.55, 0.45], [325, 2.05, 0.6, 0.55], [309, 1.77, 0.5, 0.48], [333, 1.15, 0.5, 0.42], [317, 1.15, 0.5, 0.42], [285, 2.2, 0.28, 0.38], [274, 2.25, 0.4, 0.52], [263, 2.2, 0.28, 0.38], [251, 2.17, 0.36, 0.3], [251, 1.75, 0.36, 0.3], [251, 1.33, 0.36, 0.36], [285, 1.75, 0.28, 0.3], [268, 1.6, 0.8, 0.6]] as const).flatMap(([y, h, w, tall]) => picture({ along: "y", at: 195, out: 1 }, y, h, w, tall)),
    ...[282, 326].flatMap((y) => picture({ along: "y", at: 421, out: -1 }, y, 1.6, 0.75, 1, 0.09, wood)),
    // Entry and side rooms.
    box([286, 330, 516, 549], 0.012, 0.03, [0.13, 0.13, 0.14, 1]), ...SIDES.flatMap((s) => bench([...across(s, 60, 100), 418, 429], "top")),
    ...row({ along: "x", at: 553, out: -1 }, [236, 262, 354, 380], [[0.7, 0.9]]),
    ...row({ along: "y", at: 6, out: 1 }, [90, 150, 210, 270, 330, 390, 450], [[1.1, 0.8], [0.8, 1.1]]), ...row({ along: "y", at: 602, out: -1 }, [90, 150, 210, 270, 330, 390, 450], [[0.8, 1.1], [1.1, 0.8]]),
    ...[98, 513].flatMap((x) => picture({ along: "x", at: 6, out: 1 }, x, 1.65, 3.2, 1.25, 0.04, steel)), // blank boards
  ],
  furniture: [
    ...seminar(98, [110, 220, 330]), ...seminar(513, [110, 220, 330]),
    ...[250, 300, 350].map((y): PlanFurniture => ({ kind: "bookcase", at: [182, y], turn: 270, size: [2.1, 0.36, 2.1], color: wood, count: 5 })), ...[30, 578].map((x): PlanFurniture => ({ kind: "bin", at: [x, 536] })),
  ],
  rooms: [{ name: "Rotunda", at: [C, 330] }, { name: "Entry", at: [C, 480] }, { name: "South aisle", at: [211, 325] }, { name: "North aisle", at: [405, 298] }, { name: "South seminar room", at: [98, 275] }, { name: "North seminar room", at: [513, 275] }],
  lights: [[C, 250, 4], [C, 330, 4], [250, 480], [366, 480], [211, 298], [405, 298], ...[90, 220, 350, 480].flatMap((y) => [98, 513].map((x): PlanPoint => [x, y]))],
};

// Over the rotunda: a cornice, a blue plaster cove with little vaults, and a skylight that glows and lights nothing. Heights above floor 2.
const COVE = { low: 2.9, high: 3.6 } as const, SKY = [235, 381, 169, 343] as const, HALL = [193, 423, 120, 376] as const, RIBS = { x: [271, 345], y: [206, 305] } as const;
const BENDS = [0, 25, 45, 65, 90] as const;
/** How far along its run and how high the cove is at an angle from the wall, 0 to 90 degrees. It is flat between bends. */
function curve(deg: number): Span {
  const n = Math.max(1, BENDS.findIndex((b) => b >= deg)), t = (deg - BENDS[n - 1]!) / (BENDS[n]! - BENDS[n - 1]!);
  const [a, b] = [BENDS[n - 1]!, BENDS[n]!].map((d) => d * Math.PI / 180) as [number, number], mix = (f: (x: number) => number): number => f(a) + (f(b) - f(a)) * t;
  return [1 - mix(Math.cos), COVE.low + (COVE.high - COVE.low) * mix(Math.sin)];
}
const COVE_SIDES = [
  { from: HALL[0], to: SKY[0], mid: (HALL[2] + HALL[3]) / 2, length: HALL[3] - HALL[2], down: true, vaults: 6 }, { from: HALL[1], to: SKY[1], mid: (HALL[2] + HALL[3]) / 2, length: HALL[3] - HALL[2], down: true, vaults: 6 },
  { from: HALL[2], to: SKY[2], mid: C, length: HALL[1] - HALL[0], down: false, vaults: 5 }, { from: HALL[3], to: SKY[3], mid: C, length: HALL[1] - HALL[0], down: false, vaults: 5 },
] as const;
const coveBeams: PlanBeam[] = COVE_SIDES.flatMap(({ from, to, mid, length, down, vaults }) => {
  const at = (along: number, deg: number, off = 0): PlanPoint3 => { const [d, h] = curve(deg), p = from + (to - from) * d; return down ? [p, along, h - off] : [along, p, h - off]; };
  const pitch = length / vaults, r = pitch * 0.42, slices = 12;
  return [
    ...BENDS.slice(1).map((deg, i): PlanBeam => ({ from: at(mid, BENDS[i]!), to: at(mid, deg), size: [length / PX, 0.03], color: cove })),
    // Small vaults cut into the foot of the cove, as round topped patches in slices.
    ...span(vaults).flatMap((i) => span(slices).flatMap((k) => {
      const x = (k + 0.5) / slices * 2 - 1, along = mid - length / 2 + (i + 0.5) * pitch + r * x, top = 4 + 52 * Math.sqrt(1 - x * x);
      return BENDS.slice(1).flatMap((bend, n): PlanBeam[] => top > BENDS[n]! ? [{ from: at(along, BENDS[n]!, 0.02), to: at(along, Math.min(top, bend), 0.02), size: [2 * r / slices / PX, 0.02], color: vault }] : []);
    })),
  ];
});
const lines = (from: number, to: number, count: number): number[] => span(count - 1).map((i) => from + (to - from) * (i + 1) / count);
const skylight: PlanFixture[] = [
  box(SKY, COVE.high + 0.02, COVE.high + 0.04, daylight, "glow"),
  ...[...lines(SKY[0], RIBS.x[0], 3), ...lines(RIBS.x[0], RIBS.x[1], 6), ...lines(RIBS.x[1], SKY[1], 3)].map((x) => box([x - 0.4, x + 0.4, SKY[2], SKY[3]], COVE.high - 0.02, COVE.high + 0.02, shade)),
  ...[...lines(SKY[2], RIBS.y[0], 3), ...lines(RIBS.y[0], RIBS.y[1], 8), ...lines(RIBS.y[1], SKY[3], 3)].map((y) => box([SKY[0], SKY[1], y - 0.4, y + 0.4], COVE.high - 0.02, COVE.high + 0.02, shade)),
  ...RIBS.x.map((x) => box([x - 4, x + 4, SKY[2], SKY[3]], COVE.high - 0.08, COVE.high + 0.01, stone)), ...RIBS.y.map((y) => box([SKY[0], SKY[1], y - 4, y + 4], COVE.high - 0.085, COVE.high + 0.01, stone)),
  ...[SKY[0], SKY[1]].map((x) => box([x - 5, x + 5, SKY[2] - 5, SKY[3] + 5], COVE.high - 0.1, COVE.high + 0.06, stone)), ...[SKY[2], SKY[3]].map((y) => box([SKY[0] - 5, SKY[1] + 5, y - 5, y + 5], COVE.high - 0.105, COVE.high + 0.06, stone)),
];
const skySpots: PlanTube[] = RIBS.x.flatMap((x) => RIBS.y.map((y): PlanTube => ({ from: [x, y, COVE.high - 0.08], to: [x, y, COVE.high - 0.12], radius: 0.11, color: lamp, glow: true })));
const cornice: PlanFixture[] = [
  ...[HALL[0] + 2, HALL[1] - 5].map((x) => box([x, x + 3, HALL[2], HALL[3]], COVE.low - 0.15, COVE.low + 0.02, stone)), box([HALL[0], HALL[1], 122, 125], COVE.low - 0.15, COVE.low + 0.02, stone),
  box([HALL[0], HALL[1], 376, 392], COVE.low, STOREY - 0.16, cream), box([HALL[0], HALL[1], 373, 393], COVE.low - 0.2, COVE.low + 0.02, stone), // the beam the front of the cove stands on
];

// Fine arts gallery: black track lines in the ceiling, spots that glow, louvered panels, vents and a projector.
const TOP = 3.6, TRACKS = { x: [26, 100, 170], y: [208, 320, 420] } as const;
const track = (rect: PlanRect): PlanFixture => box(rect, TOP - 0.012, TOP + 0.01, black);
const spots = (at: readonly PlanPoint[]): PlanTube[] => at.flatMap(([x, y]) => [{ from: [x, y, TOP], to: [x, y, TOP - 0.17], radius: 0.055, color: white }, { from: [x, y, TOP - 0.17], to: [x, y, TOP - 0.178], radius: 0.045, color: lamp, glow: true }]);
const panel = ([x, y]: PlanPoint): PlanFixture[] => [box(about([x, y], 14, 26), TOP - 0.012, TOP + 0.01, white), box(about([x, y], 11, 23), TOP - 0.018, TOP, shade), ...span(4).map((i) => box(about([x - 3.6 + i * 2.4, y], 0.8, 23), TOP - 0.03, TOP, white))];
const vent = (at: PlanPoint): PlanFixture[] => span(4).map((i) => box(about(at, 12 - i * 2.8), TOP - 0.012 - i * 0.007, TOP + 0.01, i % 2 ? shade : white));
const casing = (y: number): PlanFixture[] => [box([69.5, 73, y - 0.8, y + 0.8], 0, 2.8, white), box([109, 112.5, y - 0.8, y + 0.8], 0, 2.8, white), box([69.5, 112.5, y - 0.8, y + 0.8], 2.65, 2.8, white)];
const CANVAS: readonly Span[] = [[0.7, 0.95], [1.05, 1.05], [0.75, 1.45], [1.3, 0.9], [0.6, 1.2]];

const upper: PlanFloor = {
  id: "2", y: F2, slabs: [[0, 193, 0, 559], [423, 608, 0, 559], [193, 423, 0, 120], [193, 228, 215, 559], [388, 423, 215, 559], [228, 388, 376, 559]], canopy: [[193, 423, 120, 215], [228, 388, 215, 376]], hideLamps: true,
  walls: [...shell(), X(120, 193, 423), X(187, 4, 193), X(440, 4, 193, [{ kind: "door", a: 73, b: 109, head: 2.65 }]), Y(193, 120, 555, [pair(222, 258, "right")]), Y(423, 120, 555, [shut(270, 290)])],
  guards: [{ ...rail, y: 0, points: [[228, 215], [228, 376], [388, 376], [388, 215]] }],
  // Piers over the column pairs carry the front of the cove.
  columns: [252, 270, 346, 364].map((x) => ({ at: [x, 386], size: 0.3, color: stone })),
  finish: { ...plaster, floor: { kind: "concrete", color: concrete }, ceiling: { kind: "plain", height: TOP, color: [1.08, 1.05, 0.98, 1] } },
  areas: [{ rect: [193, 423, 120, 555], floor: mosaicFloor }, { rect: [193, 423, 120, 384], ceiling: false }, { rect: [193, 423, 384, 555], ceiling: ceiling(TOP, 2.2, 2.4) }],
  prisms: crosses([206, 410, 402, 545], 13), beams: coveBeams,
  tubes: [
    ...balusters([228, 215, 0], [228, 376, 0]), ...balusters([228, 376, 0], [388, 376, 0]), ...balusters([388, 376, 0], [388, 215, 0]), ...skySpots,
    ...spots([...[40, 68, 128, 156].flatMap((x) => TRACKS.y.filter((y) => y !== 320).map((y): PlanPoint => [x, y])), ...[228, 256, 284, 312, 340, 368, 396].flatMap((y) => [26, 170].map((x): PlanPoint => [x, y])), ...[36, 68, 132, 164].map((x): PlanPoint => [x, 500])]),
    { from: [160, 346, TOP], to: [160, 346, 3.34], radius: 0.025, color: black }, { from: [156, 348, 3.27], to: [155, 348, 3.27], radius: 0.05, color: black },
  ],
  fixtures: [
    ...cornice, ...skylight, ...[[228, 217], [388, 217], [228, 257], [388, 257], [228, 298], [388, 298], [228, 339], [388, 339], [228, 376], [388, 376], [261, 376], [355, 376]].flatMap(([x, y]) => newel([x!, y!], 0, 6)),
    ...TRACKS.x.map((x) => track([x - 0.5, x + 0.5, TRACKS.y[0], TRACKS.y[2]])), ...TRACKS.y.map((y) => track([TRACKS.x[0], TRACKS.x[2], y - 0.5, y + 0.5])), track([26, 170, 499.5, 500.5]),
    ...([[63, 240], [135, 240], [63, 372], [135, 372], [63, 480], [135, 480]] as const).flatMap(panel), ...([[63, 275], [135, 275], [63, 340], [135, 400], [100, 525]] as const).flatMap(vent),
    box(about([160, 346], 8, 7), 3.2, 3.34, white),
    ...bench([139, 152, 322, 366], "left"), ...bench([58, 100, 250, 263], "top"),
    solid([146, 153, 189, 234], 0, 3.2, green), box([145.6, 153.4, 189, 234.4], 0, 0.2, black), ...picture({ along: "y", at: 145.8, out: -1 }, 206, 1.55, 0.6, 0.85),
    ...casing(437.6), ...casing(442.4),
    ...row({ along: "y", at: 6, out: 1 }, [212, 244, 280, 318, 356, 392, 420], CANVAS), ...row({ along: "y", at: 191, out: -1 }, [280, 308, 342, 376, 410], CANVAS), ...row({ along: "x", at: 438, out: -1 }, [36, 148], [[1.1, 1.1]]), ...row({ along: "x", at: 189, out: 1 }, [36, 80, 120], CANVAS),
    ...row({ along: "y", at: 6, out: 1 }, [470, 500, 530], CANVAS), ...row({ along: "y", at: 191, out: -1 }, [470, 500, 530], CANVAS), ...row({ along: "x", at: 553, out: -1 }, [45, 98, 150], [[1.3, 0.9]]),
    ...row({ along: "y", at: 195, out: 1 }, [285, 320, 355, 470, 510], [[0.7, 0.9]]), ...row({ along: "y", at: 421, out: -1 }, [240, 320, 355, 470, 510], [[0.7, 0.9]]), ...row({ along: "x", at: 553, out: -1 }, [240, 285, 331, 376], [[1, 0.8]]),
    ...bench([288, 328, 500, 511], "top"),
  ],
  rooms: [{ name: "Balcony", at: [C, 460] }, { name: "South balcony", at: [210, 300] }, { name: "North balcony", at: [406, 300] }, { name: "Fine arts gallery", at: [98, 339] }, { name: "Front gallery", at: [90, 500] }],
  lights: [[C, 225, 3.2], [C, 310, 3.2], [250, 470], [366, 470], ...[240, 340, 410].flatMap((y) => [60, 140].map((x): PlanPoint => [x, y])), [60, 500], [140, 500]],
};

export const COHEN_INTERIOR: InteriorPlan = {
  slug: "cohen", buildingId: "way/486160405", grid: 5.7, elevation: 4300, storey: STOREY,
  frame: { px: [0, 0], uw: [-718.49, 363.39], pxPerM: PX, top: "-w" },
  finish: { wall: cream, ceiling: [0.93, 0.92, 0.88, 1], door: wood, stair: stone, rail: [0.62, 0.58, 0.48, 1] },
  glass: { tint: [0.93, 0.97, 0.96], alpha: 0.14 },
  floors: [ground, upper], stairs: [arm(-1), arm(1)],
};
