// Rand Hall and Sarratt Student Center, level 2, the main entrance level of both: one connected interior.
// Traced from the Ready drawings of the two buildings, joined by the four round lobby columns both sheets show.
// House rule from the owner: an area nobody is sure of is walled up behind an under construction sign ("blocked"), and
// nothing is black. Where no photo shows a finish it is inferred from the nearest photographed room: C3, C7, room 210,
// the east dining room 237, the hall south of it, the lift hall and the vestibules.
import type { InteriorPlan, PlanChair, PlanFixture, PlanOpening, PlanPrism, PlanRect, PlanRoom, PlanWall } from "../interiorPlan";
import { MURAL_LAYERS } from "./randMural";

type Color = PlanFixture["color"];
const STOREY = 4.05; // level 2 to level 3 on the outside fit
const CEILING = STOREY - 0.17; // just under the ceiling slab
const THIN = 3, THICK = 8; // pixels, 13 and 34 cm

// Doors and window frames are the dark bronze of the window photos.
const DOOR: Color = [0.42, 0.34, 0.27, 1], TRIM: Color = [0.27, 0.23, 0.2, 1];
// Every color below is read off a photo whose place could be found on the drawing.
// Promenade (owner's stair photo, 2019 door photo):
const PROMENADE: Color = [0.36, 0.345, 0.345, 1], SOFFIT: Color = [0.86, 0.85, 0.82, 1], OCHRE: Color = [0.55, 0.42, 0.17, 1];
const SAGE: Color = [0.6, 0.62, 0.57, 1], BRICK: Color = [0.52, 0.29, 0.2, 1], STREAKED: Color = [0.2, 0.205, 0.225, 1];
// Yard dining room 226 (owner's four dining photos, 2021 photo from the balcony above, 2023 and 2025 dining photos):
const CREAM: Color = [0.88, 0.85, 0.74, 1], CARPET: Color = [0.32, 0.305, 0.29, 1], YELLOW: Color = [0.9, 0.72, 0.12, 1];
const TABLE: Color = [0.72, 0.7, 0.66, 1], OAK: Color = [0.78, 0.5, 0.2, 1];
const COUNTER: Color = [0.62, 0.61, 0.58, 1], FABRIC: Color = [0.76, 0.67, 0.34, 1], PANEL: Color = [0.72, 0.62, 0.44, 1], DUSK: Color = [0.56, 0.48, 0.56, 1];
// Corridor C8 and the corner by the stair (owner's parcel locker photo, 2019 shopfront photo, 2012 stair photo):
const TILE: Color = [0.86, 0.84, 0.79, 1], BAND: Color = [0.27, 0.23, 0.21, 1], WHITE: Color = [0.93, 0.92, 0.89, 1], TAN: Color = [0.8, 0.68, 0.4, 1];
const LOCKER: Color = [0.29, 0.31, 0.36, 1];
// Rand Lounge (owner's booth photo, 2026 and 2024 lounge photos):
const GREY_TILE: Color = [0.5, 0.49, 0.48, 1], GOLD: Color = [0.82, 0.67, 0.36, 1], BOOTH: Color = [0.82, 0.77, 0.58, 1];
const CHARCOAL: Color = [0.29, 0.29, 0.3, 1], CUSHION: Color = [0.23, 0.23, 0.245, 1], DARK_TOP: Color = [0.35, 0.35, 0.36, 1];
const WOOD: Color = [0.72, 0.52, 0.3, 1], TAUPE: Color = [0.58, 0.56, 0.49, 1], RING: Color = [0.62, 0.55, 0.32, 1];

const x = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: THIN, openings });
const y = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: THIN, openings });
const painted = (color: Color, ...walls: PlanWall[]): PlanWall[] => walls.map((w) => ({ ...w, color }));
const outer = (wall: PlanWall): PlanWall => ({ ...wall, t: THICK });
const gap = (kind: PlanOpening["kind"]) => (a: number, b: number): PlanOpening => ({ kind, a, b });
const door = gap("door"), blocked = gap("blocked"), shut = gap("shut"), pane = gap("exteriorWindow"), glass = gap("window"), sidelight = gap("fullGlass");
const exit = (name: string, a: number, b: number): PlanOpening => ({ kind: "exit", a, b, name });
const room = (name: string, px: number, py: number): PlanRoom => ({ name, at: [px, py] });

const LOBBY: PlanRect[] = [
  [281, 500, 668, 736], [500, 621, 676, 736], [895, 981, 577, 736], [981, 1010, 577, 607], [981, 1010, 718, 736],
  [281, 1010, 736, 932], [1010, 1021, 765, 932], [219, 281, 835, 940], [281, 550, 932, 940],
];
const slabs: PlanRect[] = [
  ...LOBBY, [213, 281, 615, 835], [981, 1038, 607, 718],
  [835, 886, 932, 1204], [835, 914, 1204, 1338], [800, 914, 1338, 1411], [846, 914, 1411, 1654],
  [557, 724, 932, 1031], [557, 669, 1031, 1067],
  [1021, 1505, 751, 932], [1045, 1602, 932, 1165], [1505, 1588, 751, 827], [1505, 1688, 827, 932], [1688, 1788, 878, 932],
  [1632, 1712, 932, 1288], [1612, 1730, 1288, 1400], [1730, 1776, 1288, 1400],
  [1643, 1655, 1400, 1521], [1655, 1952, 1400, 1864],
  [1604, 1834, 1864, 1973], [1664, 1834, 1973, 2235], [1834, 1911, 1864, 2092], [1834, 1911, 2332, 2374],
  [1261, 1309, 2054, 2235], [1238, 1261, 2100, 2174], [1166, 1261, 2212, 2235],
  [1166, 1834, 2235, 2374], [1064, 1166, 2335, 2374], [1023, 1064, 2357, 2374], [1023, 1911, 2374, 2403],
  [1199, 1911, 2403, 2472], [1199, 1705, 2472, 2635],
];

const sarratt: PlanWall[] = [
  // Vestibule on the west court. Its north door and the raised lobby 209 lead to floor heights the sheet does not give.
  outer(y(213, 615, 835, shut(693, 714), exit("Sarratt Upper Lobby", 734, 755), shut(776, 798))),
  x(615, 213, 281, blocked(246, 268)),
  ...painted(BRICK, y(281, 615, 835, door(693, 714), sidelight(714, 734), door(734, 755), sidelight(755, 776), door(776, 798))),
  x(835, 213, 281),
  ...painted(BRICK, outer(x(668, 281, 500)), y(500, 668, 676)), ...painted(BRICK, x(676, 500, 621, blocked(515, 606)), y(621, 676, 736), x(736, 621, 895, blocked(626, 890)), y(895, 577, 736, blocked(600, 715))),
  outer(x(577, 895, 1010, pane(917, 998))), y(1010, 577, 607),
  // Glass vestibule to the dining terrace.
  x(607, 981, 1038), x(718, 981, 1038),
  y(981, 607, 718, door(630, 650), door(654, 674), door(678, 698)),
  y(1038, 607, 718, shut(630, 650), exit("Rand Lobby", 654, 674), shut(678, 698)),
  y(1010, 718, 765), x(765, 1010, 1021),
  // The landing over the cinema steps.
  y(219, 835, 940, blocked(841, 899)), outer(x(940, 219, 545)),
];

const randWest: PlanWall[] = [
  x(932, 545, 1021, door(637, 679), { kind: "open", a: 839, b: 882 }), x(932, 1021, 1045),
  y(557, 932, 1067, pane(955, 990), pane(1008, 1043)), x(1067, 557, 669, blocked(639, 666)),
  y(724, 932, 1031), x(1031, 669, 724), y(669, 1031, 1067),
  y(835, 932, 1338, blocked(953, 976), blocked(1132, 1155), blocked(1292, 1313)),
  y(886, 932, 1204), x(1053, 835, 886, door(841, 882)), x(1204, 835, 914, door(841, 882)),
  x(1338, 800, 835), y(800, 1338, 1411, blocked(1350, 1394)), x(1411, 800, 846),
  y(846, 1411, 1654, blocked(1582, 1614)), y(914, 1204, 1654, blocked(1534, 1555)),
  x(1654, 846, 914, blocked(852, 908)),
];

const bays = [[1036, 1103], [1115, 1202], [1213, 1301], [1312, 1400], [1411, 1499]] as const;
const eastBays = [[1408, 1508], [1524, 1625], [1640, 1740], [1755, 1857]] as const;
const randNorth: PlanWall[] = [
  // The owner's mural photo shows this opening and the window beside it, with the round promenade columns behind the glass.
  y(1021, 751, 932, glass(762, 820), door(862, 905)), outer(x(751, 1021, 1505, ...bays.map(([a, b]) => pane(a, b)))), y(1505, 751, 842, pane(758, 783)), x(751, 1505, 1588, exit("Rand Dining", 1525, 1568)), y(1588, 751, 827),
  x(827, 1505, 1588, door(1528, 1571)), outer(x(827, 1588, 1688, pane(1616, 1667))),
  // The stair up from the corner.
  y(1688, 827, 878, blocked(831, 874)), x(878, 1688, 1788, blocked(1692, 1784)), y(1788, 878, 932, blocked(882, 928)), ...painted(TAN, x(932, 1712, 1788)),
  // Tray return, and the shutters of the servery.
  y(1045, 984, 1165, blocked(1132, 1152)), y(1128, 932, 984), x(984, 1045, 1128, blocked(1050, 1123)), x(932, 1045, 1128),
  // Between the shutters: a mural of a dusk sky, kept to its main color, and a gold panel.
  x(1165, 1045, 1155, blocked(1048, 1155)), ...painted(DUSK, x(1165, 1155, 1306)), ...painted(PANEL, x(1165, 1306, 1359)), x(1165, 1359, 1602, blocked(1359, 1502)),
  y(1602, 932, 1165), x(932, 1602, 1632), y(1632, 932, 948), ...painted(TAN, y(1632, 948, 1100)), y(1632, 1100, 1215),
  y(1643, 1215, 1302, blocked(1239, 1260), blocked(1273, 1294)), x(1215, 1632, 1643), x(1302, 1612, 1643), y(1612, 1302, 1400, blocked(1306, 1392)),
  y(1712, 932, 1288, blocked(982, 1015), blocked(1238, 1262)), x(1288, 1712, 1776), y(1730, 1288, 1400, door(1324, 1366)),
  y(1776, 1288, 1400, exit("Rand North", 1324, 1366)),
];

const randEast: PlanWall[] = [
  x(1400, 1612, 1643), outer(x(1400, 1712, 1952)), y(1643, 1400, 1521), x(1521, 1643, 1655),
  y(1655, 1521, 1864, blocked(1553, 1822)),
  outer(y(1952, 1400, 1864, ...eastBays.map(([a, b]) => pane(a, b)))),
  outer(x(1864, 1604, 1952, door(1664, 1713))),
  // Vestibule on the Neely path, with its stair down, and the small hall behind the side door.
  y(1834, 1864, 2235, door(1888, 1909), door(1935, 1956)), ...painted(WHITE, y(1834, 2235, 2374, door(2340, 2368))),
  y(1911, 1864, 2092, shut(1888, 1909), exit("Rand east doors, north pair", 1935, 1956), exit("Rand east doors, south pair", 2007, 2028), shut(2053, 2073)),
  x(2092, 1834, 1911, blocked(1840, 1905)),
  x(2332, 1834, 1911, blocked(1840, 1905)), x(2374, 1834, 1911),
  outer(y(1911, 2332, 2472, exit("Rand side door", 2341, 2362), pane(2401, 2458))),
];

const LOUNGE = [1318, 1431, 1546, 1659]; // the dividers of the lounge booths
const randSouth: PlanWall[] = [
  y(1604, 1864, 1973, blocked(1880, 1968)), x(1973, 1604, 1664), y(1664, 1973, 2235),
  { ...x(2235, 1309, 1664), color: GOLD }, y(1309, 2054, 2235, blocked(2058, 2174)),
  x(2054, 1261, 1309, blocked(1265, 1286)),
  y(1261, 2054, 2100), x(2100, 1238, 1261), y(1238, 2100, 2174), x(2174, 1238, 1261), y(1261, 2174, 2212),
  x(2212, 1166, 1261, blocked(1175, 1218)), y(1166, 2212, 2358, blocked(2255, 2277), blocked(2282, 2304)),
  x(2335, 1064, 1166), y(1064, 2335, 2357), x(2357, 1023, 1064, blocked(1037, 1058)),
  y(1023, 2357, 2403, blocked(2366, 2391)), x(2403, 1023, 1199, blocked(1064, 1085), blocked(1104, 1126)),
  ...painted(TAUPE, y(1199, 2403, 2635, blocked(2601, 2622)),
    outer(x(2635, 1199, 1705, pane(1229, 1286), pane(1344, 1401), pane(1459, 1516), pane(1574, 1631)))),
  ...painted(TAUPE, outer(y(1705, 2472, 2635)), outer(x(2472, 1705, 1911, pane(1738, 1767), pane(1825, 1883)))),
  // Backs of the four booth bays. The height is judged by eye from the lounge photo.
  ...[x(2320, 1318, 1661), ...LOUNGE.map((px) => y(px, 2320, 2377))].map((w) => ({ ...w, height: 1.2, color: BOOTH })),
];

/** A square column up to the ceiling, `side` pixels wide. The drawing pairs some of them; the photos show one square shaft. */
const post = (px: number, py: number, side: number, color: Color = CREAM): PlanFixture =>
  ({ rect: [px - side / 2, px + side / 2, py - side / 2, py + side / 2], y: 0, h: STOREY - 0.15, color, surface: "solid" });
const BAYS = [1109, 1207, 1306, 1405, 1504];
const posts: PlanFixture[] = [
  post(908, 750, 16), post(556, 926, 32),
  ...BAYS.slice(0, 4).map((px) => post(px, 833, 14)), ...BAYS.slice(1).map((px) => post(px, 942, 14)), ...BAYS.map((px) => post(px, 1007, 8, WHITE)),
  ...[1518, 1633, 1748].flatMap((py) => [post(1718, py, 8, WHITE), post(1826, py, 14), post(1944, py, 14)]),
  post(1718, 1979, 12), post(1670, 2094, 12),
  // Dark along the booths, light round the wood floor.
  ...[1257, 1373, 1488, 1603, 1718].map((px) => post(px, 2331, 14, CHARCOAL)),
  ...[2461, 2590].flatMap((py) => [1315, 1430, 1545, 1660].map((px) => post(px, py, 12))),
];

const floorPaint = (rect: PlanRect, color: Color): PlanFixture => ({ rect, y: 0, h: 0.01, color, surface: "detail" });
// The lamps hang just under the ceiling and light it at a flat angle, so its paint is brightened to read as white.
const lit = ([r, g, b]: Color): Color => [r * 1.55, g * 1.74, b * 1.95, 1];
const CARPETED: PlanRect[] = [
  [1021, 1505, 751, 848], [1128, 1602, 932, 984], [1045, 1602, 984, 1165], [1712, 1952, 1400, 1864],
  [557, 724, 932, 1031], [557, 669, 1031, 1067], [835, 886, 932, 1204], [835, 914, 1204, 1338], [800, 914, 1338, 1411], [846, 914, 1411, 1654],
];
const BLACK_CARPET: PlanRect[] = [[1199, 1834, 2320, 2461], [1199, 1315, 2461, 2635], [1315, 1705, 2590, 2635], [1705, 1911, 2403, 2472]];
// The floor is pale tile and the ceiling white wherever nothing is listed here.
const paint: PlanFixture[] = [
  ...LOBBY.map((r): PlanFixture => ({ rect: r, y: CEILING, h: 0.015, color: lit(SOFFIT), surface: "detail" })),
  ...LOBBY.slice(2).map((r) => floorPaint(r, PROMENADE)), ...[...LOBBY.slice(0, 2), ...BLACK_CARPET].map((r) => floorPaint(r, STREAKED)),
  // Carpet on both sides of the tiled lane that runs from the promenade door to the corner, and in the back corridors.
  ...CARPETED.map((r) => floorPaint(r, CARPET)),
  // The dark band along the counters and the shop.
  floorPaint([1021, 1632, 920, 932], BAND), floorPaint([1690, 1788, 920, 932], BAND), floorPaint([1690, 1712, 932, 1864], BAND),
  // The lounge: a grey strip along the gold wall, black carpet, and a wood floor under the three rings.
  floorPaint([1309, 1664, 2235, 2252], GREY_TILE), floorPaint([1315, 1705, 2461, 2590], WOOD),
];
/** The pattern of a carpet: one strip in every cell, turned a quarter in every other one. Sizes in pixels. */
const weave = ([x0, x1, y0, y1]: PlanRect, cell: number, width: number, length: number, tones: readonly Color[]): PlanPrism[] =>
  Array.from({ length: Math.floor((x1 - x0) / cell) * Math.floor((y1 - y0) / cell) }, (_, k) => {
    const cols = Math.floor((x1 - x0) / cell), i = k % cols, j = Math.floor(k / cols);
    const slide = (i * 5 + j * 11) % Math.max(1, cell - width), [w, h] = (i + j) % 2 ? [length, width] : [width, length];
    const px = x0 + i * cell + (w === width ? slide : 0), py = y0 + j * cell + (w === width ? 0 : slide);
    return { points: [[px, py], [px + w, py], [px + w, py + h], [px, py + h]], y: 0.025, h: 0, color: tones[(i * 7 + j * 13) % tones.length]! };
  });
const STREAKS: Color[] = [[0.5, 0.43, 0.22, 1], [0.42, 0.42, 0.42, 1], [0.29, 0.3, 0.33, 1]];
const carpets: PlanPrism[] = [
  ...CARPETED.flatMap((r) => weave(r, 14, 7, 14, [[0.27, 0.255, 0.245, 1], [0.37, 0.355, 0.335, 1], [0.29, 0.28, 0.28, 1]])),
  ...[...LOBBY.slice(0, 2), ...BLACK_CARPET].flatMap((r) => weave(r, 12, 0.5, 12, STREAKS)),
  ...weave([855, 1005, 862, 930], 12, 0.5, 12, STREAKS).filter((p) => p.points.every(([px, py]) => ((px - 930) / 75) ** 2 + ((py - 930) / 68) ** 2 < 1)), // on the curve by the promenade door
];

const solid = (rect: PlanRect, h: number, color: Color, lift = 0): PlanFixture => ({ rect, y: lift, h, color, surface: "solid" });
/** A table on two posts, or one if it is short, longer from top to bottom of the plan. */
const table = (px: number, y0: number, y1: number, width: number, color: Color): PlanFixture[] => [
  solid([px - width / 2, px + width / 2, y0, y1], 0.04, color, 0.71),
  ...(y1 - y0 < 25 ? [(y0 + y1) / 2] : [y0 + 9, y1 - 9]).flatMap((py): PlanFixture[] => [
    { rect: [px - 1, px + 1, py - 1, py + 1], y: 0, h: 0.71, color: COUNTER, surface: "detail" },
    { rect: [px - 6, px + 6, py - 1.5, py + 1.5], y: 0.01, h: 0.05, color: COUNTER, surface: "detail" },
  ]),
];
/** A cushioned bench with `n` places. */
const bench = ([x0, x1, y0, y1]: PlanRect, faces: "left" | "right" | "bottom", n: number): PlanFixture[] => [
  solid([x0, x1, y0, y1], 0.38, CHARCOAL),
  ...Array.from({ length: n }, (_, i): PlanFixture => {
    const at = (a: number, b: number, k: number): number => a + ((b - a) * k) / n;
    return {
      rect: faces === "bottom" ? [at(x0, x1, i) + 0.2, at(x0, x1, i + 1) - 0.2, y0, y1] : [x0, x1, at(y0, y1, i) + 0.2, at(y0, y1, i + 1) - 0.2],
      y: 0.38, h: 0.08, color: CUSHION, seat: { faces, rise: 0 }, surface: "detail",
    };
  }),
];
const ROW = 49; // pixels from one table of a row to the next, half a column bay
const range = (n: number, from: number, step: number): number[] => Array.from({ length: n }, (_, i) => from + i * step);
// Two window booths to a bay, back to back, as the mullions in the photos show.
const BACKS = [1025, 1066, 1109, 1158, 1207, 1256, 1306, 1355, 1405, 1454, 1501];
// Long tables with four chairs a side: [middle, top end].
const LONG: (readonly [number, number])[] = [
  ...[992, 1065].flatMap((py) => range(10, 1084, ROW).map((px) => [px, py] as const)),
  ...[1431, 1547, 1662, 1777].flatMap((py) => [1772, 1870].map((px) => [px, py] as const)),
];
const SMALL = [1433, 1483, 1550, 1600, 1665, 1715, 1781, 1831]; // tables for two along the east windows
const furniture: PlanFixture[] = [
  // The yellow bar counters the drawing shows between the columns, and the yellow faces of those columns.
  ...([[1214, 1299], [1412, 1497]] as const).flatMap(([a, b]) => [
    solid([a, b, 936, 948], 1.03, YELLOW), solid([a, b, 932, 952], 0.04, COUNTER, 1.03),
    ...[a, b - 1].map((px): PlanFixture => ({ rect: [px, px + 1, 935, 949], y: 1.07, h: STOREY - 1.22, color: YELLOW, surface: "detail" })),
  ]),
  // The parcel lockers, in the shallow recess the drawing shows along the corridor, and the wall over the recess.
  solid([1634, 1647, 1105, 1200], 2.2, LOCKER), solid([1634, 1643, 948, 1213], STOREY - 2.55, CREAM, 2.4),
  // Window booths. The real cloth is a yellow and grey pattern.
  ...BACKS.map((px) => solid([px - 2, px + 2, 755, 792], 1.2, FABRIC)),
  ...BACKS.slice(1).flatMap((b, i) => {
    const a = BACKS[i]!;
    return [...bench([a + 2, a + 12, 755, 791], "right", 2), ...bench([b - 12, b - 2, 755, 791], "left", 2), ...table((a + b) / 2, 755, 791, b - a - 30, TABLE)];
  }),
  ...LONG.flatMap(([px, py]) => table(px, py, py + 57, 19, TABLE)), ...SMALL.flatMap((py) => table(1922, py - 9, py + 9, 18, TABLE)),
  // Lounge booths: a bench along each divider and the back, and a table in front of each divider.
  ...LOUNGE.slice(1).flatMap((b, i) => {
    const a = LOUNGE[i]!, mid = (a + b) / 2;
    return [
      ...bench([a + 2, a + 13, 2333, 2377], "right", 3), ...bench([b - 13, b - 2, 2333, 2377], "left", 3),
      ...bench([a + 2, mid - 9, 2322, 2333], "bottom", 2), ...bench([mid + 9, b - 2, 2322, 2333], "bottom", 2),
      ...table(a + 25, 2339, 2383, 17, DARK_TOP), ...table(b - 25, 2339, 2383, 17, DARK_TOP),
    ];
  }),
];
const chair = (px: number, py: number, faces: PlanChair["faces"], style: PlanChair["style"] = "wood", color: Color = OAK): PlanChair => ({ at: [px, py], faces, style, color });
const chairs: PlanChair[] = [
  ...LONG.flatMap(([px, py]) => range(4, py + 7, 14.3).flatMap((q) => [chair(px - 13, q, "right"), chair(px + 13, q, "left")])),
  ...SMALL.flatMap((py) => [chair(1922, py - 13, "bottom"), chair(1922, py + 13, "top")]),
  ...[1222, 1420].flatMap((from) => range(5, from, 17).map((px) => chair(px, 957, "top", "stool"))),
  ...LOUNGE.slice(1).flatMap((b, i) => [2347, 2361, 2375].flatMap((q) => [chair(LOUNGE[i]! + 37, q, "left", "shell", CUSHION), chair(b - 37, q, "right", "shell", CUSHION)])),
];

/** A flat patch with a curved front: half an ellipse standing on the promenade's south wall. */
const curve = (py: number, h: number, color: Color): PlanPrism => ({
  points: Array.from({ length: 17 }, (_, i) => [930 - 75 * Math.cos((i * Math.PI) / 16), 930 - 68 * Math.sin((i * Math.PI) / 16)] as const),
  y: py, h, color,
});
/** One of the round ceiling coffers of the lounge. */
const disc = (px: number, radius: number, py: number, h: number, color: Color): PlanPrism => ({
  points: Array.from({ length: 24 }, (_, i) => [px + radius * Math.cos((i * Math.PI) / 12), 2525 + radius * Math.sin((i * Math.PI) / 12)] as const),
  y: py, h, color,
});

const ROUND = 7; // pixels, a 60 cm column
const round = (px: number, py: number): PlanPrism => ({
  points: Array.from({ length: 12 }, (_, i) => [px + ROUND * Math.cos((i * Math.PI) / 6), py + ROUND * Math.sin((i * Math.PI) / 6)] as const),
  y: 0, h: STOREY - 0.15, color: SAGE, solid: true,
});

export const RAND_SARRATT_INTERIOR: InteriorPlan = {
  slug: "randSarratt",
  buildingId: "way/1465205768",
  joined: ["way/1465205624"],
  doorReach: 4, // the post office, mail room, plaza, cinema and yard doors belong to level 1
  grid: 58.8,
  elevation: 1700,
  storey: STOREY,
  // 200 pixels to a sheet unit of 28 ft. Pinned halfway between the terrace door and the side door, about 0.6 % large
  // against the outside fit, so every exit stays within 1.6 m of its outside door.
  frame: { px: [1732, 1550], uw: [-110.455, 147.7], pxPerM: 23.5, top: "-w" },
  finish: { floor: TILE, wall: CREAM, ceiling: lit(WHITE), door: DOOR, rail: TRIM, stair: TRIM },
  lightRange: 26,
  floors: [{
    id: "2", y: 0, slabs,
    walls: [...sarratt, ...randWest, ...randNorth, ...randEast, ...randSouth],
    fixtures: [...posts, ...paint, ...furniture], chairs,
    murals: [{ from: [1309, 2236.5], to: [1664, 2236.5], layers: MURAL_LAYERS }],
    prisms: [...carpets, ...[310, 409, 511, 610, 711, 810, 911].map((px) => round(px, 894)), round(711, 747),
      // The dark carpet curve and the ochre ceiling over it. Shape and place are judged from one photo.
      curve(0, 0.02, STREAKED), curve(CEILING - 0.02, 0.02, lit(OCHRE)),
      ...[1372, 1488, 1603].flatMap((px) => [disc(px, 45, CEILING - 0.3, 0.3, lit(RING)), disc(px, 34, CEILING - 0.32, 0.02, lit(WHITE))])],
    rooms: [
      room("promenade", 650, 820), room("west vestibule", 245, 780), room("terrace vestibule", 1010, 664), room("lounge 210", 620, 1000),
      room("corridor C7", 860, 1130), room("corridor C3", 880, 1480), room("yard dining", 1260, 890), room("yard vestibule", 1546, 790),
      room("corridor C8", 1672, 1100), room("path vestibule", 1753, 1345), room("east dining", 1820, 1575), room("path stair vestibule", 1872, 1980),
      room("side hall", 1872, 2354), room("lounge", 1490, 2520), room("lounge walk", 1400, 2285), room("lift hall", 1090, 2380),
    ],
    // The room material takes ten lamps, so they go where there is something to see.
    lights: [[400, 800], [660, 830], [950, 830], [1200, 870], [1400, 1060], [1660, 1000], [1790, 1640], [1330, 2280], [1700, 2290], [1500, 2525]],
  }],
};
