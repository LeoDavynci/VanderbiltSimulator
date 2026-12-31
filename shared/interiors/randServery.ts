// The servery of Rand Dining (rooms 228 and 239): curved counters, tiled columns with big utensils, and the lights.
// Traced from the Ready drawing. Looks come from a December 2013 panorama (after the 2012 renovation), checked against
// 2018, 2023 and 2025 photos. Station names and screens change every year, so there are none.
import type { PlanBeam, PlanFixture, PlanPoint, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";

type Color = PlanFixture["color"];
const PX = 23.5; // pixels to a meter, as in randSarratt.ts
export const SERVERY_CEILING = 3;

const MAPLE: Color = [0.8, 0.58, 0.31, 1], STONE: Color = [0.5, 0.45, 0.41, 1], KICK: Color = [0.06, 0.06, 0.07, 1], GROOVE: Color = [0.55, 0.53, 0.5, 1];
const GREENS: Color[] = [[0.4, 0.5, 0.25, 1], [0.55, 0.62, 0.36, 1], [0.3, 0.39, 0.22, 1], [0.64, 0.66, 0.46, 1]], GROUT: Color = [0.47, 0.51, 0.36, 1];
const STEEL: Color = [0.62, 0.63, 0.64, 1], DARK_STEEL: Color = [0.3, 0.3, 0.31, 1], SOFFIT: Color = [0.95, 0.91, 0.82, 1], SLOT: Color = [0.035, 0.035, 0.045, 1];
const LIGHT: Color = [1, 0.98, 0.92, 1], PANE: Color = [0.8, 0.88, 0.88, 1];

const solid = (rect: PlanRect, h: number, color: Color, lift = 0): PlanFixture => ({ rect, y: lift, h, color, surface: "solid" });

/** Matching points along the customers' side of a counter and its back. */
interface Counter { front: readonly PlanPoint[]; back: readonly PlanPoint[]; hood?: false }
/** Read off an enlarged piece of the drawing: two pixels to one of the plan. */
const at = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, y]): PlanPoint => [900 + x / 2, 1140 + y / 2]);
const COUNTERS: Counter[] = [
  { // west
    front: at([[181, 352], [181, 465], [205, 488], [235, 508], [287, 508], [340, 494], [395, 487], [455, 495], [520, 520], [585, 551], [655, 573]]),
    back: at([[123, 352], [123, 490], [165, 528], [215, 566], [297, 566], [342, 552], [390, 545], [445, 553], [500, 572], [570, 605], [655, 632]]),
  },
  { // middle, round the corner into 239
    front: at([[705, 590], [760, 589], [805, 582], [850, 570], [895, 549], [940, 525], [985, 507], [1035, 500], [1090, 508], [1130, 526], [1165, 560], [1190, 600], [1205, 640], [1206, 685], [1195, 720], [1175, 757]]),
    back: at([[705, 645], [765, 641], [820, 630], [880, 611], [935, 588], [985, 567], [1015, 560], [1040, 557], [1080, 572], [1115, 590], [1133, 612], [1146, 638], [1152, 665], [1146, 690], [1134, 705], [1112, 717]]),
  },
  { // east, down to the ovens
    front: at([[1150, 760], [1134, 805], [1127, 850], [1132, 895], [1147, 940], [1170, 978], [1192, 1025], [1208, 1065], [1212, 1100], [1208, 1140], [1196, 1180], [1180, 1212]]),
    back: at([[1110, 722], [1085, 770], [1070, 820], [1068, 870], [1080, 930], [1105, 985], [1130, 1022], [1150, 1060], [1155, 1100], [1152, 1130], [1145, 1160], [1128, 1186]]),
  },
  { // south end
    front: at([[1113, 1248], [1091, 1283], [1090, 1345], [1098, 1364], [1122, 1377], [1170, 1377], [1498, 1377]]),
    back: at([[1040, 1248], [1037, 1283], [1037, 1345], [1052, 1392], [1085, 1422], [1122, 1431], [1498, 1431]]),
  },
  { // the rounded one in the corner by corridor C8
    front: at([[1195, 110], [1194, 180], [1185, 230], [1175, 270], [1177, 302], [1192, 322], [1215, 328], [1250, 314], [1290, 297], [1400, 297]]),
    back: at([[1240, 110], [1240, 180], [1240, 225], [1240, 240], [1241, 247], [1244, 252], [1248, 256], [1254, 260], [1290, 260], [1400, 260]]),
  },
  { front: at([[168, 263], [168, 122], [250, 122]]), back: at([[118, 263], [118, 72], [250, 72]]), hood: false },
  // Along the back of the mural wall, and the islands in front of it.
  ...[[1155, 1242], [1281, 1355]].map(([a, b]): Counter => ({ front: [[a!, 1198], [b!, 1198]], back: [[a!, 1176], [b!, 1176]], hood: false })),
  ...[[1152, 1235], [1275, 1358]].flatMap(([a, b]): Counter[] => [1221, 1251].map((y) => ({ front: [[a!, y], [b!, y]], back: [[a!, 1236], [b!, 1236]], hood: false }))),
];

const TILE = 0.16 * PX, GAP = 0.012 * PX;
function counter({ front, back, hood }: Counter): { prisms: PlanPrism[]; beams: PlanBeam[]; tubes: PlanTube[] } {
  const prisms: PlanPrism[] = [], beams: PlanBeam[] = [], tubes: PlanTube[] = [];
  for (let i = 1; i < front.length; i++) {
    const a = front[i - 1]!, b = front[i]!, c = back[i]!, d = back[i - 1]!, points = [a, b, c, d];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length] as const;
    const middle = [(a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2] as const;
    const side = -along[1] * middle[0] + along[0] * middle[1] > 0 ? 1 : -1, out = [-along[1] * side, along[0] * side] as const;
    /** A thin plate on the front, or behind it where `from` is negative. */
    const plate = (s0: number, s1: number, y: number, h: number, color: Color, from = 0, to = GAP): PlanPrism => {
      const p = (s: number, o: number): PlanPoint => [a[0] + along[0] * s + out[0] * o, a[1] + along[1] * s + out[1] * o];
      return { points: [p(s0, from), p(s1, from), p(s1, to), p(s0, to)], y, h, color };
    };
    prisms.push(
      { points, y: 0, h: 0.88, color: MAPLE, solid: true }, { points, y: 0.88, h: 0.05, color: STONE, solid: true },
      plate(0, length, 0, 0.1, KICK), plate(0, length, 0.1, 0.3, GROUT), plate(0, length, 0.4, 0.025, GROOVE), plate(0, length, 0.64, 0.015, GROOVE), plate(0, length, 0.85, 0.09, STONE, 0, 0.035 * PX),
      { ...plate(0, length, 0.98, 0.42, PANE, -0.12 * PX, -0.11 * PX), glass: true },
    );
    // Green mosaic: loose squares over the grout.
    const columns = Math.max(1, Math.round(length / TILE)), wide = length / columns;
    for (let n = 0; n < columns; n++) for (let row = 0; row < 2; row++) {
      prisms.push(plate(n * wide + GAP, (n + 1) * wide - GAP, 0.11 + row * 0.145, 0.13, GREENS[(n * 5 + row * 3 + i * 7 + n * row) % GREENS.length]!, GAP, 1.6 * GAP));
    }
    const rail = (p: PlanPoint, h: number): readonly [number, number, number] => [p[0] - out[0] * 0.12 * PX, p[1] - out[1] * 0.12 * PX, h];
    beams.push({ from: rail(a, 1.4), to: rail(b, 1.4), size: [0.03, 0.03], color: STEEL }, { from: rail(a, 0.93), to: rail(a, 1.4), size: [0.025, 0.025], color: STEEL });
    if (i === front.length - 1) beams.push({ from: rail(b, 0.93), to: rail(b, 1.4), size: [0.025, 0.025], color: STEEL });
    if (hood === false) continue;
    // The curved bulkhead over the counter, with a small light in its underside.
    prisms.push({ points, y: 2.42, h: SERVERY_CEILING - 2.43, color: SOFFIT });
    const x = (a[0] + b[0] + c[0] + d[0]) / 4, y = (a[1] + b[1] + c[1] + d[1]) / 4;
    tubes.push({ from: [x, y, 2.42], to: [x, y, 2.41], radius: 0.07, color: LIGHT, glow: true });
  }
  return { prisms, beams, tubes };
}

/** Where the drawing has columns that people walk past. The one inside the corner counter is tiled too. */
const COLUMNS: readonly PlanPoint[] = [
  [1010, 1287], [1109, 1287], [1207, 1287], [1306, 1287], [1405, 1287], [1504, 1287], [1026, 1470], [1142, 1470], [1257, 1470], [1504, 1402], [1486, 1470], [1487, 1518], [1487, 1633], [1486, 1747],
];
const HALF: PlanPoint = [6, 9];
/** As short walls, so that they take the tile finish of the room. */
export const SERVERY_COLUMNS: PlanWall[] = COLUMNS.map(([x, y]) => (y === 1287
  ? { dir: "y", at: x, from: y - HALF[1], to: y + HALF[1], t: 2 * HALF[0] } : { dir: "y", at: x, from: y - HALF[0], to: y + HALF[0], t: 2 * HALF[0] }));

/** A utensil bigger than a person's arm on the walkway side of a column, as plain shapes. */
function utensil(x: number, kind: "spoon" | "whisk" | "ladle"): { tubes: PlanTube[]; beams: PlanBeam[] } {
  const y = 1287 + HALF[1] + 1.2, line = (from: readonly [number, number], to: readonly [number, number], size: number): PlanBeam =>
    ({ from: [x + from[0] * PX, y, from[1]], to: [x + to[0] * PX, y, to[1]], size: [size, size], color: STEEL });
  const handle: PlanTube = { from: [x, y, kind === "whisk" ? 1.75 : 1.55], to: [x, y, 2.35], radius: 0.016, endRadius: 0.028, color: DARK_STEEL };
  if (kind === "whisk") return { tubes: [handle], beams: [0.05, 0.1].flatMap((r) => [-r, r].flatMap((s) => [line([0, 1.75], [s, 1.42], 0.01), line([s, 1.42], [s * 0.7, 1.26], 0.01), line([s * 0.7, 1.26], [0, 1.2], 0.01)])) };
  const wide = kind === "spoon" ? 0.085 : 0.11, low = kind === "spoon" ? 1.2 : 1.32;
  return { tubes: [handle, { from: [x, y, 1.55], to: [x, y, 1.42], radius: 0.02, endRadius: wide, color: STEEL }, { from: [x, y, 1.42], to: [x, y, low], radius: wide, endRadius: wide / 3, color: STEEL }], beams: [] };
}

/** A track with four spotlights under the ceiling, pointing down and `lean` pixels toward the bottom of the plan. */
function track(x: number, y: number, lean: number): { tubes: PlanTube[]; beams: PlanBeam[] } {
  const top = SERVERY_CEILING - 0.05;
  return {
    beams: [{ from: [x - 18, y, top], to: [x + 18, y, top], size: [0.04, 0.04], color: DARK_STEEL }],
    tubes: [-15, -5, 5, 15].flatMap((d): PlanTube[] => {
      const head = [x + d, y, top - 0.09] as const, tip = [x + d, y + lean, top - 0.26] as const, end = [x + d, y + lean * 1.04, top - 0.27] as const;
      return [{ from: head, to: tip, radius: 0.035, endRadius: 0.06, color: STEEL }, { from: tip, to: end, radius: 0.048, color: LIGHT, glow: true }];
    }),
  };
}
const TRACKS = [
  ...[1158, 1257, 1355].map((x) => track(x, 1291, 4)), ...[1070, 1130, 1200, 1300, 1390, 1440].map((x, i) => track(x, [1378, 1368, 1385, 1420, 1384, 1376][i]!, 4)),
  track(1530, 1600, -4), track(1530, 1700, -4), track(1560, 1810, 4),
];

/** A lamp as long as a person in a black slot of the ceiling. The room's own lamps do the lighting. */
const slot = ([x0, x1, y0, y1]: PlanRect): PlanFixture[] => {
  const long = x1 - x0 > y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  return [
    { rect: [x0, x1, y0, y1], y: SERVERY_CEILING - 0.02, h: 0.012, color: SLOT, surface: "detail" },
    { rect: long ? [x0 + 5, x1 - 5, y - 2, y + 2] : [x - 2, x + 2, y0 + 5, y1 - 5], y: SERVERY_CEILING - 0.12, h: 0.06, color: LIGHT, surface: "glow" },
  ];
};
const SLOTS: PlanRect[] = [
  ...[1060, 1158, 1257, 1355, 1455, 1553].map((x): PlanRect => [x - 9, x + 9, 1300, x > 1300 && x < 1480 ? 1374 : 1366]),
  ...[1440, 1545, 1590, 1680, 1740, 1800].map((y): PlanRect => [1512, 1590, y - 9, y + 9]),
];

/** A till: a rounded desk with a screen, and room behind it for whoever sits there. */
const till = (x: number, y: number, turned: boolean): PlanFixture[] => (turned
  ? [solid([x - 38, x - 24, y - 24, y + 24], 0.9, MAPLE), ...[-24, 18].map((d) => solid([x - 24, x + 36, y + d, y + d + 6], 0.9, MAPLE)), solid([x - 40, x - 22, y - 25, y + 25], 0.04, STONE, 0.9), solid([x - 34, x - 32, y - 8, y + 8], 0.3, DARK_STEEL, 0.98)]
  : [solid([x - 24, x + 24, y + 24, y + 38], 0.9, MAPLE), ...[-24, 18].map((d) => solid([x + d, x + d + 6, y - 36, y + 24], 0.9, MAPLE)), solid([x - 25, x + 25, y + 22, y + 40], 0.04, STONE, 0.9), solid([x - 8, x + 8, y + 32, y + 34], 0.3, DARK_STEEL, 0.98)]);

/** Staff side: plain steel, sized from the drawing. */
const KITCHEN: PlanRect[] = [
  [920, 938, 1316, 1384], [922, 940, 1454, 1490], [922, 1021, 1490, 1510], [1096, 1133, 1494, 1510], [1151, 1177, 1494, 1510], [1280, 1366, 1494, 1510], [1060, 1112, 1436, 1475],
  [1379, 1411, 1590, 1642], [1379, 1397, 1675, 1747], [1379, 1397, 1795, 1854], [1411, 1456, 1653, 1725], [1530, 1600, 1168, 1180], [1583, 1600, 1180, 1250],
];
const HOODS: PlanRect[] = [[1056, 1116, 1432, 1479], [1407, 1460, 1649, 1729], [1280, 1366, 1484, 1510]];

const parts = COUNTERS.map(counter), utensils = ([[1109, "spoon"], [1207, "whisk"], [1306, "ladle"], [1405, "spoon"], [1010, "whisk"]] as const).map(([x, kind]) => utensil(x, kind));
export const SERVERY = {
  prisms: [
    ...parts.flatMap((p) => p.prisms),
    { points: [[1367, 1462], [1375, 1462], [1420, 1508], [1420, 1512], [1367, 1512]], y: 0, h: SERVERY_CEILING, color: SOFFIT, solid: true }, // the boxed in corner beside the kitchen doors
  ] satisfies PlanPrism[],
  beams: [...parts, ...utensils, ...TRACKS].flatMap((p) => p.beams),
  tubes: [...parts, ...utensils, ...TRACKS].flatMap((p) => p.tubes),
  fixtures: [
    ...KITCHEN.map((r) => solid(r, 0.9, STEEL)), ...HOODS.map((rect): PlanFixture => ({ rect, y: 2.05, h: SERVERY_CEILING - 2.06, color: STEEL, surface: "detail" })),
    ...till(1095, 1209, false), ...till(1429, 1209, false), ...till(1614, 1632, true), ...till(1614, 1739, true),
    // The long case beside corridor C8, and the closet at its end.
    solid([1597, 1621, 1409, 1524], 0.9, MAPLE), solid([1596, 1622, 1408, 1525], 0.04, STONE, 0.9), solid([1621, 1643, 1409, 1521], 2.1, STEEL), solid([1597, 1654, 1525, 1552], SERVERY_CEILING - 0.01, SOFFIT),
    ...SLOTS.flatMap(slot),
  ] satisfies PlanFixture[],
};
