// Rand Hall and Sarratt Student Center, level 2, the main entrance level of both: one connected interior.
// Traced from the Ready drawings of the two buildings, joined by the four round lobby columns both sheets show.
// House rule from the owner: an area nobody is sure of stays closed, and nothing is black. Where no photo shows a finish it
// is inferred from the nearest photographed room: C3, C7, room 210, the east dining room 237, the hall south of it, the lift
// hall and the vestibules. The two openings to level 3 and the hall over them are drawn here, because level 3 is not built yet.
import type { FinishArea, PlanColumn, RoomFinish } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type { InteriorPlan, PlanBeam, PlanFixture, PlanOpening, PlanPrism, PlanRect, PlanRoom, PlanTube, PlanWall } from "../interiorPlan";
import { randMural } from "./randMural";
import { SERVERY, SERVERY_CEILING, SERVERY_COLUMNS } from "./randServery";

type Color = PlanFixture["color"];
const STOREY = 4.05; // level 2 to level 3 on the outside fit
const CEILING = STOREY - 0.17; // just under the ceiling slab
const THIN = 3, THICK = 8; // pixels, 13 and 34 cm
const PX = 23.5; // pixels to a meter
const DINING = 3.2; // hung ceiling of the dining rooms, from the 2013 panorama

// Doors and window frames are the dark bronze of the window photos.
const DOOR: Color = [0.42, 0.34, 0.27, 1], TRIM: Color = [0.27, 0.23, 0.2, 1];
// Every color below is read off a photo whose place could be found on the drawing.
// Promenade (owner's stair photo, 2019 door photo):
const PROMENADE: Color = [0.36, 0.345, 0.345, 1], SOFFIT: Color = [0.86, 0.85, 0.82, 1], OCHRE: Color = [0.55, 0.42, 0.17, 1];
const SAGE: Color = [0.6, 0.62, 0.57, 1], STREAKED: Color = [0.2, 0.205, 0.225, 1];
// Yard dining room 226 (owner's four dining photos, 2021 photo from the balcony above, 2023 and 2025 dining photos):
const CREAM: Color = [0.88, 0.85, 0.74, 1], CARPET: Color = [0.32, 0.305, 0.29, 1], YELLOW: Color = [0.9, 0.72, 0.12, 1];
const TABLE: Color = [0.72, 0.7, 0.66, 1], OAK: Color = [0.78, 0.5, 0.2, 1], GREY: Color = [0.5, 0.48, 0.46, 1], SHADE: Color = [0.97, 0.95, 0.88, 1];
const COUNTER: Color = [0.62, 0.61, 0.58, 1], FABRIC: Color = [0.76, 0.67, 0.34, 1], PANEL: Color = [0.72, 0.62, 0.44, 1], DUSK: Color = [0.56, 0.48, 0.56, 1];
// Corridor C8 and the corner by the stair (owner's parcel locker photo, 2019 shopfront photo, 2012 stair photo):
const TILE: Color = [0.86, 0.84, 0.79, 1], BAND: Color = [0.27, 0.23, 0.21, 1], WHITE: Color = [0.93, 0.92, 0.89, 1], TAN: Color = [0.8, 0.68, 0.4, 1];
const LOCKER: Color = [0.29, 0.31, 0.36, 1], BEIGE_TILE: Color = [0.62, 0.55, 0.46, 1];
// Rand Lounge (owner's booth photo, 2026 and 2024 lounge photos):
const GREY_TILE: Color = [0.5, 0.49, 0.48, 1], GOLD: Color = [0.82, 0.67, 0.36, 1], BOOTH: Color = [0.82, 0.77, 0.58, 1];
const CHARCOAL: Color = [0.29, 0.29, 0.3, 1], CUSHION: Color = [0.23, 0.23, 0.245, 1], DARK_TOP: Color = [0.35, 0.35, 0.36, 1];
const WOOD: Color = [0.72, 0.52, 0.3, 1], TAUPE: Color = [0.58, 0.56, 0.49, 1], RING: Color = [0.62, 0.55, 0.32, 1];

const x = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: THIN, openings });
const y = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: THIN, openings });
const outer = (wall: PlanWall): PlanWall => ({ ...wall, t: THICK });
const gap = (kind: PlanOpening["kind"]) => (a: number, b: number): PlanOpening => ({ kind, a, b });
const door = gap("door"), shut = gap("shut"), pane = gap("exteriorWindow"), glass = gap("window"), sidelight = gap("fullGlass");
const exit = (name: string, a: number, b: number): PlanOpening => ({ kind: "exit", a, b, name });
/** A wide opening with its security grille rolled up into the lintel. */
const grille = (a: number, b: number): PlanOpening => ({ kind: "door", a, b, head: 2.7 });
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
  [914, 1602, 1165, 1302], [914, 1612, 1302, 1512], [1612, 1643, 1400, 1521], [1375, 1655, 1512, 1864], [1375, 1485, 1864, 1922], // servery 228 and 239
  [1261, 1309, 2054, 2235], [1238, 1261, 2100, 2174], [1166, 1261, 2212, 2235],
  [1166, 1834, 2235, 2374], [1064, 1166, 2335, 2374], [1023, 1064, 2357, 2374], [1023, 1911, 2374, 2403],
  [1199, 1911, 2403, 2472], [1199, 1705, 2472, 2635],
];

const sarratt: PlanWall[] = [
  // Vestibule on the west court. Its north door and the raised lobby 209 lead to floor heights the sheet does not give.
  outer(y(213, 615, 835, shut(693, 714), exit("Sarratt Upper Lobby", 734, 755), shut(776, 798))),
  x(615, 213, 281, shut(246, 268)),
  y(281, 615, 835, door(693, 714), sidelight(714, 734), door(734, 755), sidelight(755, 776), door(776, 798)),
  x(835, 213, 281),
  outer(x(668, 281, 500)), y(500, 668, 676), x(676, 500, 621), y(621, 676, 736), x(736, 621, 895), y(895, 577, 736),
  outer(x(577, 895, 1010, pane(917, 998))), y(1010, 577, 607),
  // Glass vestibule to the dining terrace.
  x(607, 981, 1038), x(718, 981, 1038),
  y(981, 607, 718, door(630, 650), door(654, 674), door(678, 698)),
  y(1038, 607, 718, shut(630, 650), exit("Rand Lobby", 654, 674), shut(678, 698)),
  y(1010, 718, 765), x(765, 1010, 1021),
  // The landing over the cinema steps.
  y(219, 835, 940, shut(841, 899)), outer(x(940, 219, 545)),
];

const randWest: PlanWall[] = [
  x(932, 545, 1021, door(637, 679), { kind: "open", a: 839, b: 882 }), x(932, 1021, 1045),
  y(557, 932, 1067, pane(955, 990), pane(1008, 1043)), x(1067, 557, 669, shut(639, 666)),
  y(724, 932, 1031), x(1031, 669, 724), y(669, 1031, 1067),
  y(835, 932, 1338, shut(953, 976), shut(1132, 1155), shut(1292, 1313)),
  y(886, 932, 1204), x(1053, 835, 886, door(841, 882)), x(1204, 835, 914, door(841, 882)),
  x(1338, 800, 835), y(800, 1338, 1411, shut(1350, 1394)), x(1411, 800, 846),
  y(846, 1411, 1654, shut(1582, 1614)), y(914, 1165, 1654, shut(1534, 1555)),
  x(1654, 846, 914, shut(852, 908)),
];

const bays = [[1036, 1103], [1115, 1202], [1213, 1301], [1312, 1400], [1411, 1499]] as const;
const eastBays = [[1408, 1508], [1524, 1625], [1640, 1740], [1755, 1857]] as const;
const randNorth: PlanWall[] = [
  // The owner's mural photo shows this opening and the window beside it, with the round promenade columns behind the glass.
  y(1021, 751, 932, glass(762, 820), door(862, 905)), outer(x(751, 1021, 1505, ...bays.map(([a, b]) => ({ ...pane(a, b), head: 3.05 })))), y(1505, 751, 842, pane(758, 783)), x(751, 1505, 1588, exit("Rand Dining", 1525, 1568)), y(1588, 751, 827),
  x(827, 1505, 1588, door(1528, 1571)), outer(x(827, 1588, 1688, pane(1616, 1667))),
  // The stair up from the corner.
  y(1688, 827, 878, shut(831, 874)), x(878, 1688, 1788), y(1788, 878, 932, shut(882, 928)), x(932, 1712, 1788),
  // Tray return, and the wide openings of the servery.
  y(1045, 984, 1168, shut(1132, 1152)), y(1128, 932, 984), x(984, 1045, 1128), x(932, 1045, 1128),
  // Between the openings: a mural of a dusk sky, kept to its main color, and a gold panel.
  x(1165, 1045, 1602, grille(1048, 1155), grille(1359, 1502)),
  y(1602, 932, 1302), x(932, 1602, 1632), y(1632, 932, 1215),
  y(1643, 1215, 1302, shut(1239, 1260), shut(1273, 1294)), x(1215, 1632, 1643), x(1302, 1602, 1643), y(1612, 1302, 1400, grille(1306, 1392)),
  y(1712, 932, 1288, shut(982, 1015), shut(1238, 1262)), x(1288, 1712, 1776), y(1730, 1288, 1400, door(1324, 1366)),
  y(1776, 1288, 1400, exit("Rand North", 1324, 1366)),
];

const randEast: PlanWall[] = [
  x(1400, 1612, 1643), outer(x(1400, 1712, 1952)), y(1643, 1400, 1521), x(1521, 1643, 1655),
  y(1655, 1521, 1864, grille(1553, 1822)),
  outer(y(1952, 1400, 1864, ...eastBays.map(([a, b]) => pane(a, b)))),
  outer(x(1864, 1604, 1952, door(1664, 1713))),
  // Vestibule on the Neely path, with its stair down, and the small hall behind the side door.
  y(1834, 1864, 2235, door(1888, 1909), door(1935, 1956)), y(1834, 2235, 2374, door(2340, 2368)),
  y(1911, 1864, 2092, shut(1888, 1909), exit("Rand East", 1935, 1956), exit("Rand East", 2007, 2028), shut(2053, 2073)),
  x(2092, 1834, 1911),
  x(2332, 1834, 1911), x(2374, 1834, 1911),
  outer(y(1911, 2332, 2472, exit("Rand Side Door", 2341, 2362), pane(2401, 2458))),
];

const LOUNGE = [1318, 1431, 1546, 1659]; // the dividers of the lounge booths
const randSouth: PlanWall[] = [
  y(1604, 1864, 1973), x(1973, 1604, 1664), y(1664, 1973, 2235),
  x(2235, 1309, 1664), y(1309, 2054, 2235),
  x(2054, 1261, 1309, shut(1265, 1286)),
  y(1261, 2054, 2100), x(2100, 1238, 1261), y(1238, 2100, 2174), x(2174, 1238, 1261), y(1261, 2174, 2212),
  x(2212, 1166, 1261, shut(1175, 1218)), y(1166, 2212, 2358, shut(2255, 2277), shut(2282, 2304)),
  x(2335, 1064, 1166), y(1064, 2335, 2357), x(2357, 1023, 1064, shut(1037, 1058)),
  y(1023, 2357, 2403, shut(2366, 2391)), x(2403, 1023, 1199, shut(1064, 1085), shut(1104, 1126)),
  y(1199, 2403, 2635, shut(2601, 2622)),
  outer(x(2635, 1199, 1705, pane(1229, 1286), pane(1344, 1401), pane(1459, 1516), pane(1574, 1631))),
  outer(y(1705, 2472, 2635)), outer(x(2472, 1705, 1911, pane(1738, 1767), pane(1825, 1883))),
  // Backs of the four booth bays. The height is judged by eye from the lounge photo.
  ...[x(2320, 1318, 1661), ...LOUNGE.map((px) => y(px, 2320, 2377))].map((w) => ({ ...w, height: 1.2 })),
];

/** The servery of Rand Dining: its kitchens stay behind their doors. */
const servery: PlanWall[] = [
  x(1168, 914, 1045, shut(920, 945)), y(955, 1168, 1295), x(1512, 914, 1375, shut(1040, 1060), shut(1221, 1245)),
  y(1375, 1512, 1922, shut(1647, 1666), shut(1775, 1793)), x(1922, 1375, 1485, shut(1379, 1419)), y(1485, 1864, 1922), x(1864, 1485, 1604),
  ...SERVERY_COLUMNS,
];

const BAYS = [1109, 1207, 1306, 1405, 1504];
const column = (px: number, py: number, size: PlanColumn["size"], color: Color = CREAM, base?: Color): PlanColumn => ({ at: [px, py], size, color, base });
const round = (px: number, py: number): PlanColumn => ({ at: [px, py], size: 0.6, round: true, color: SAGE });
// The photos show one square shaft where the drawing has a pair.
const columns: PlanColumn[] = [
  ...[310, 409, 511, 610, 711, 810, 911].map((px) => round(px, 894)), round(711, 747), column(908, 750, 0.7), column(556, 926, 1.36),
  ...BAYS.slice(0, 4).map((px) => column(px, 833, [0.55, 0.8], CREAM, GREY)), ...BAYS.slice(1).map((px) => column(px, 942, [0.55, 0.85], CREAM, GREY)),
  ...BAYS.flatMap((px) => [column(px, 1057, 0.34, WHITE), column(px, 1173, 0.34, WHITE)]),
  ...[1518, 1633, 1748].flatMap((py) => [column(1718, py, 0.34, WHITE), column(1826, py, 0.6), column(1944, py, 0.6)]),
  column(1718, 1979, 0.5), column(1670, 2094, 0.5),
  // Dark along the booths, light round the wood floor.
  ...[1257, 1373, 1488, 1603, 1718].map((px) => column(px, 2331, 0.6, CHARCOAL)),
  ...[2461, 2590].flatMap((py) => [1315, 1430, 1545, 1660].map((px) => column(px, py, 0.5))),
];

// The lamps hang just under the ceiling and light it at a flat angle, so its paint is brightened to read as white.
const lit = ([r, g, b]: Color): Color => [r * 1.55, g * 1.74, b * 1.95, 1];
const CARPETED: PlanRect[] = [
  [1021, 1505, 751, 848], [1128, 1602, 932, 984], [1045, 1602, 984, 1165], [1712, 1952, 1400, 1864],
  [557, 724, 932, 1031], [557, 669, 1031, 1067], [835, 886, 932, 1204], [835, 914, 1204, 1338], [800, 914, 1338, 1411], [846, 914, 1411, 1654],
];
const BLACK_CARPET: PlanRect[] = [[1199, 1834, 2320, 2461], [1199, 1315, 2461, 2635], [1315, 1705, 2590, 2635], [1705, 1911, 2403, 2472]];
const SERVERY_FLOOR: PlanRect = [914, 1655, 1165, 1922];
const paint = (rect: PlanRect, color: Color): FinishArea => ({ rect, wall: { kind: "paint", color } });
const brick = (rect: PlanRect): FinishArea => ({ rect, wall: { kind: "brick" } });
const tiled = (color: Color): RoomFinish["floor"] => ({ kind: "tile", size: 0.6, color });
const grid = (rect: PlanRect, height: number): FinishArea => ({ rect, ceiling: { kind: "tile", height, color: lit(WHITE) } });
// The floor is pale tile and the ceiling white wherever nothing is listed here.
const areas: FinishArea[] = [
  ...LOBBY.map((rect): FinishArea => ({ rect, ceiling: { kind: "plain", color: lit(SOFFIT) } })),
  ...LOBBY.slice(2).map((rect): FinishArea => ({ rect, floor: tiled(PROMENADE) })),
  ...[...LOBBY.slice(0, 2), ...BLACK_CARPET].map((rect): FinishArea => ({ rect, floor: { kind: "carpet", color: STREAKED } })),
  // Carpet on both sides of the tiled lane that runs from the promenade door to the corner, and in the back corridors.
  ...CARPETED.map((rect): FinishArea => ({ rect, floor: { kind: "carpet", color: CARPET } })),
  // The dark band along the counters and the shop.
  ...([[1021, 1632, 920, 932], [1690, 1788, 920, 932], [1690, 1712, 932, 1864]] as const).map((rect): FinishArea => ({ rect, floor: tiled(BAND) })),
  // The lounge: a grey strip along the gold wall, black carpet, and a wood floor under the three rings.
  { rect: [1309, 1664, 2235, 2252], floor: tiled(GREY_TILE) }, { rect: [1315, 1705, 2461, 2590], floor: { kind: "wood", color: WOOD } },
  // Servery: warm tile with a dark band along the columns, tiled walls with light and dark courses.
  { rect: SERVERY_FLOOR, floor: tiled(BEIGE_TILE), ceiling: { kind: "plain", height: SERVERY_CEILING, color: lit([0.95, 0.9, 0.8, 1]) }, wall: { kind: "tile", size: 0.15, color: [0.9, 0.87, 0.78, 1] } },
  { rect: [957, 1600, 1275, 1299], floor: tiled(BAND) },
  ...([[914, 1375, 1488, 1512], [1375, 1392, 1512, 1922]] as const).map((rect): FinishArea => ({ rect, wall: { kind: "tile", size: 0.3, color: [0.5, 0.46, 0.41, 1] }, bands: [1.15, 1.75].map((from) => ({ color: WHITE, from, to: from + 0.15 })) })),
  // Hung tile ceilings.
  ...([[1021, 1505, 751, 932], [1505, 1688, 827, 932], [1688, 1788, 878, 932], [1021, 1632, 932, 1165], [1632, 1712, 932, 1288], [1612, 1730, 1288, 1400], [1655, 1952, 1400, 1864]] as const).map((r) => grid(r, DINING)),
  ...([[835, 914, 932, 1338], [800, 914, 1338, 1654], [557, 724, 932, 1067]] as const).map((r) => grid(r, 2.8)),
  // Wall colors, on the side that shows them.
  brick([270, 295, 615, 835]), brick([281, 895, 660, 745]), brick([890, 905, 577, 745]),
  paint([1632, 1645, 948, 1100], TAN), paint([1712, 1788, 900, 932], TAN), paint([1155, 1306, 1150, 1165], DUSK), paint([1306, 1359, 1150, 1165], PANEL),
  paint([1309, 1664, 2235, 2252], GOLD), paint([1310, 1670, 2312, 2380], BOOTH), paint([1199, 1911, 2403, 2635], TAUPE),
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
const detail = (rect: PlanRect, from: number, to: number, color: Color): PlanFixture => ({ rect, y: from, h: to - from, color, surface: "detail" });
const glow = (rect: PlanRect, y: number, h: number, color: Color = SHADE): PlanFixture => ({ rect, y, h, color, surface: "glow" });

// The two openings between levels 2 and 3, placed by the outer walls and the south columns that both drawings show.
// The dining one starts at the yellow columns, the servery one lies behind the mural wall.
const DINING_VOID: PlanRect = [1113, 1402, 949, 1056], SERVERY_VOID: PlanRect = [1113, 1402, 1175, 1282];
const PARAPET = STOREY + 0.95, HALL_TOP = 7.3; // the panorama gives the parapet, the upper ceiling is judged under the gable outside
const HALL: PlanRect = [1021, 1602, 934, 1300];
const line = (from: PlanBeam["from"], to: PlanBeam["to"], width: number, color: Color): PlanBeam => ({ from, to, size: [width, width], color });
/** Edges of an opening: a closed parapet along its long side, bars across its ends. */
function opening([x0, x1, y0, y1]: PlanRect, ceiling: number, longSide: number, color: Color, ends: Color): { fixtures: PlanFixture[]; beams: PlanBeam[] } {
  return {
    fixtures: [
      detail([x0, x1, longSide - 3, longSide + 3], ceiling - 0.02, PARAPET, color), detail([x0, x1, longSide - 4, longSide + 4], PARAPET, PARAPET + 0.04, color),
      detail([x0, x1, longSide - 3.6, longSide + 3.6], STOREY - 0.03, STOREY, COUNTER),
      ...[x0, x1].map((px) => detail([px - 1.5, px + 1.5, y0, y1], ceiling - 0.02, STOREY + 0.02, ends)),
    ],
    beams: [x0, x1].flatMap((px) => [
      ...[0.2, 0.41, 0.62, 0.83, 1.05].map((h) => line([px, y0, STOREY + h], [px, y1, STOREY + h], h > 1 ? 0.05 : 0.025, TRIM)),
      ...[0, 0.25, 0.5, 0.75, 1].map((t) => line([px, y0 + (y1 - y0) * t, STOREY], [px, y0 + (y1 - y0) * t, STOREY + 1.05], 0.04, TRIM)),
    ]),
  };
}
const range = (n: number, from: number, step: number): number[] => Array.from({ length: n }, (_, i) => from + i * step);
const openings = [opening(DINING_VOID, DINING, 1055, GREY, CREAM), opening(SERVERY_VOID, SERVERY_CEILING, 1178, WHITE, WHITE)];
const TILE_PX = 1.22 * PX;
/** What the openings show of the hall above: walls, a tile ceiling with round lights, and drum lamps over the walkway. */
const hall: PlanFixture[] = [
  detail([HALL[0], HALL[1], HALL[2], 948], STOREY, HALL_TOP, WHITE), detail([HALL[0], HALL[1], 1283, HALL[3]], STOREY - 1.03, HALL_TOP, WHITE),
  ...[HALL[0], HALL[1]].map((px) => detail([px - 3, px + 3, HALL[2], HALL[3]], STOREY, HALL_TOP, WHITE)),
  detail(HALL, HALL_TOP, HALL_TOP + 0.1, [0.66, 0.68, 0.72, 1]),
  ...range(19, HALL[0] + TILE_PX, TILE_PX).map((px) => detail([px - 0.4, px + 0.4, HALL[2], HALL[3]], HALL_TOP - 0.01, HALL_TOP, GREY)),
  ...range(12, HALL[2] + TILE_PX, TILE_PX).map((py) => detail([HALL[0], HALL[1], py - 0.4, py + 0.4], HALL_TOP - 0.01, HALL_TOP, GREY)),
];
const hallLamps: PlanTube[] = [
  ...[975, 1030, 1205, 1255].flatMap((py) => range(5, 1140, 60).map((px): PlanTube => ({ from: [px, py, HALL_TOP - 0.01], to: [px, py, HALL_TOP - 0.03], radius: 0.12, color: SHADE, glow: true }))),
  ...[1155, 1257, 1359].flatMap((px): PlanTube[] => [
    { from: [px, 1115, HALL_TOP], to: [px, 1115, HALL_TOP - 0.5], radius: 0.01, color: TRIM }, { from: [px, 1115, HALL_TOP - 0.5], to: [px, 1115, HALL_TOP - 0.85], radius: 0.22, color: SHADE, glow: true },
  ]),
];
// Straight yellow beams from column to column, with the hall wall standing on them.
const BEAM = 2.95;
const yellow: PlanFixture[] = BAYS.slice(1).map((px, i) => detail([BAYS[i]! + (i ? 6.5 : 4), px - 6.5, 935, 949], BEAM, STOREY, YELLOW));

/** A long lamp on two wires that lights the ceiling. The room's own lamps do the lighting. */
const hanging = (px: number, py: number, long = 56, turned = false): { fixtures: PlanFixture[]; beams: PlanBeam[] } => {
  const across = (half: number, wide: number): PlanRect => (turned ? [px - wide, px + wide, py - half, py + half] : [px - half, px + half, py - wide, py + wide]);
  return {
    fixtures: [detail(across(long / 2, 2.2), 2.68, 2.74, lit(WHITE)), glow(across(long / 2 - 1, 1.6), 2.74, 0.02)],
    beams: [-1, 1].map((s): PlanBeam => {
      const [qx, qy] = turned ? [px, py + s * (long / 2 - 5)] : [px + s * (long / 2 - 5), py];
      return line([qx, qy, 2.74], [qx, qy, DINING], 0.008, COUNTER);
    }),
  };
};
const MID_BAYS = [1060, 1158, 1257, 1355, 1455];
const lamps = [
  ...[790, 890].flatMap((py) => MID_BAYS.map((px) => hanging(px, py))), hanging(1565, 890), ...[...MID_BAYS.slice(1), 1553].map((px) => hanging(px, 1110)), ...[975, 1040].flatMap((py) => [1455, 1553].map((px) => hanging(px, py))),
  hanging(1080, 1030, 40), ...[1460, 1575, 1690, 1805].flatMap((py) => [1772, 1885].map((px) => hanging(px, py, 56, true))),
];
// Paper white lamps on the columns, on the sides that face the tiled lane.
const sconces: PlanFixture[] = [...BAYS.slice(0, 4).map((px): PlanRect => [px - 2.4, px + 2.4, 842.4, 845]), ...BAYS.slice(1).map((px): PlanRect => [px - 2.4, px + 2.4, 929.4, 932])].map((r) => glow(r, 1.75, 0.45));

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
// Two window booths to a bay, back to back, as the mullions in the photos show.
const BACKS = [1025, 1066, 1109, 1158, 1207, 1256, 1306, 1355, 1405, 1454, 1501];
const ROW = 49; // pixels from one table of a row to the next, half a column bay
/** A table on posts, longer from top to bottom of the plan, with `count` chairs. */
const table = (px: number, y0: number, y1: number, width: number, color: Color, count = 0, height = 0.75): PlanFurniture =>
  ({ kind: "pedestalTable", at: [px, (y0 + y1) / 2], turn: 90, size: [(y1 - y0) / PX, width / PX, height], color, trim: COUNTER, count });
// The four next to the mural are high ones with bar stools, as in the 2021 and 2025 photos.
const south = range(10, 1084, ROW), HIGH = south.slice(2, 6);
const SMALL = [1433, 1483, 1550, 1600, 1665, 1715, 1781, 1831]; // tables for two along the east windows
const furniture: PlanFurniture[] = [
  // Long tables with four chairs a side.
  ...south.map((px) => table(px, 992, 1049, 19, TABLE, 8)), ...south.filter((px) => !HIGH.includes(px)).map((px) => table(px, 1069, 1126, 19, TABLE, 8)),
  ...[1431, 1547, 1662, 1777].flatMap((py) => [1772, 1870].map((px) => table(px, py, py + 57, 19, TABLE, 8))),
  ...HIGH.map((px) => table(px, 1069, 1126, 19, TABLE, 0, 1.05)),
  ...SMALL.map((py): PlanFurniture => ({ kind: "pedestalTable", at: [1922, py], size: [0.76, 0.76], color: TABLE, trim: COUNTER, count: 2 })),
  ...BACKS.slice(1).map((b, i) => table((BACKS[i]! + b) / 2, 755, 791, b - BACKS[i]! - 30, TABLE)),
  ...LOUNGE.slice(1).flatMap((b, i): PlanFurniture[] => {
    const a = LOUNGE[i]!;
    return [
      ...[a + 25, b - 25].map((px) => table(px, 2339, 2383, 17, DARK_TOP)),
      ...[2347, 2361, 2375].flatMap((q): PlanFurniture[] => [{ kind: "chair", at: [a + 40, q], turn: 270, color: CUSHION }, { kind: "chair", at: [b - 40, q], turn: 90, color: CUSHION }]),
    ];
  }),
];
/** An oak bar stool with a slatted back. `turn` is the side of the plan it faces. */
const stool = (px: number, py: number, faces: "left" | "right" | "top"): PlanFixture[] => {
  const [dx, dy] = faces === "left" ? [-1, 0] : faces === "right" ? [1, 0] : [0, -1], cm = PX / 100;
  /** A box `ahead` and to the `side` of the middle, in centimeters. */
  const part = (ahead: readonly [number, number], side: readonly [number, number], from: number, to: number): PlanFixture => {
    const xs = [0, 1].map((i) => px + (dx * ahead[i]! - dy * side[i]!) * cm), ys = [0, 1].map((i) => py + (dy * ahead[i]! + dx * side[i]!) * cm);
    return detail([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], from, to, OAK);
  };
  return [
    { ...part([-20, 20], [-20, 20], 0.72, 0.76), seat: { faces, rise: 0 } }, part([-21, -17], [-20, 20], 1.08, 1.16),
    ...[-19, 15].flatMap((s) => [part([-21, -17], [s, s + 4], 0, 1.1), part([15, 19], [s, s + 4], 0, 0.72)]), ...[-10, -2, 6].map((s) => part([-20, -18], [s, s + 4], 0.76, 1.1)), part([15, 18], [-16, 16], 0.25, 0.29),
  ];
};
const fixtures: PlanFixture[] = [
  // The yellow bar counters the drawing shows between the columns, and the yellow faces of those columns.
  ...([[1214, 1299], [1412, 1497]] as const).flatMap(([a, b]) => [
    solid([a, b, 936, 948], 1.03, YELLOW), solid([a, b, 932, 952], 0.04, COUNTER, 1.03),
    ...[a, b - 1].map((px) => detail([px, px + 1, 935, 949], 1.07, BEAM, YELLOW)), ...range(5, a + 8, 17).flatMap((px) => stool(px, 960, "top")),
  ]),
  ...HIGH.flatMap((px) => [1078, 1097, 1117].flatMap((py) => [...stool(px - 15, py, "right"), ...stool(px + 15, py, "left")])),
  // The parcel lockers, in the shallow recess the drawing shows along the corridor, and the wall over the recess.
  solid([1634, 1647, 1105, 1200], 2.2, LOCKER), solid([1634, 1643, 948, 1213], DINING - 2.4, CREAM, 2.4),
  // Window booths. The real cloth is a yellow and grey pattern.
  ...BACKS.map((px) => solid([px - 2, px + 2, 755, 792], 1.2, FABRIC)),
  ...BACKS.slice(1).flatMap((b, i) => [...bench([BACKS[i]! + 2, BACKS[i]! + 12, 755, 791], "right", 2), ...bench([b - 12, b - 2, 755, 791], "left", 2)]),
  // Lounge booths: a bench along each divider and the back.
  ...LOUNGE.slice(1).flatMap((b, i) => {
    const a = LOUNGE[i]!, mid = (a + b) / 2;
    return [
      ...bench([a + 2, a + 13, 2333, 2377], "right", 3), ...bench([b - 13, b - 2, 2333, 2377], "left", 3),
      ...bench([a + 2, mid - 9, 2322, 2333], "bottom", 2), ...bench([mid + 9, b - 2, 2322, 2333], "bottom", 2),
    ];
  }),
  ...yellow, ...hall, ...openings.flatMap((o) => o.fixtures), ...lamps.flatMap((l) => l.fixtures), ...sconces,
  ...randMural(1309, 2237, PX), ...SERVERY.fixtures,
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

export const RAND_SARRATT_INTERIOR: InteriorPlan = {
  slug: "randSarratt",
  buildingId: "way/1465205768",
  shares: ["way/1465205624"], // Sarratt
  // The post office, mail room, plaza, cinema and yard doors belong to level 1, which is not built yet.
  entranceNames: ["Rand Dining", "Rand Lobby", "Rand North", "Rand East", "Rand Side Door", "Sarratt Upper Lobby"],
  grid: 58.8,
  elevation: 1700,
  storey: STOREY,
  // 200 pixels to a sheet unit of 28 ft. Pinned halfway between the terrace door and the side door, about 0.6 % large
  // against the outside fit, so every exit stays within 1.1 m of its outside door.
  frame: { px: [1732, 1550], uw: [-110.455, 147.7], pxPerM: PX, top: "-w" },
  finish: { floor: TILE, wall: CREAM, ceiling: WHITE, door: DOOR, rail: TRIM, stair: TRIM },
  floors: [{
    id: "2", y: 0, slabs, openAbove: [DINING_VOID, SERVERY_VOID],
    walls: [...sarratt, ...randWest, ...randNorth, ...randEast, ...randSouth, ...servery],
    finish: { floor: tiled(TILE), ceiling: { kind: "plain", color: lit(WHITE) }, wall: { kind: "paint", color: CREAM } }, areas,
    columns, fixtures, furniture,
    prisms: [...carpets, ...SERVERY.prisms,
      // The dark carpet curve and the ochre ceiling over it. Shape and place are judged from one photo.
      curve(0, 0.02, STREAKED), curve(CEILING - 0.02, 0.02, lit(OCHRE)),
      ...[1372, 1488, 1603].flatMap((px) => [disc(px, 45, CEILING - 0.3, 0.3, lit(RING)), disc(px, 34, CEILING - 0.32, 0.02, lit(WHITE))])],
    beams: [...openings.flatMap((o) => o.beams), ...lamps.flatMap((l) => l.beams), ...SERVERY.beams],
    tubes: [...hallLamps, ...SERVERY.tubes],
    rooms: [
      room("promenade", 650, 820), room("west vestibule", 245, 780), room("terrace vestibule", 1010, 664), room("lounge 210", 620, 1000),
      room("corridor C7", 860, 1130), room("corridor C3", 880, 1480), room("yard dining", 1260, 890), room("yard vestibule", 1546, 790),
      room("corridor C8", 1672, 1100), room("path vestibule", 1753, 1345), room("east dining", 1820, 1575), room("path stair vestibule", 1872, 1980),
      room("side hall", 1872, 2354), room("lounge", 1490, 2520), room("lounge walk", 1400, 2285), room("lift hall", 1090, 2380),
      room("dining under the opening", 1330, 975), room("servery", 1257, 1330), room("servery islands", 1200, 1210), room("servery east", 1545, 1500), room("servery south", 1540, 1680),
    ],
    hideLamps: true,
    lights: [
      [330, 780], [480, 800], [640, 840], [800, 830], [950, 830], [940, 660], [360, 890], [245, 725], [1010, 664], [640, 990], [860, 1000], [860, 1130], [875, 1290], [880, 1480], [880, 1610],
      ...([[1070, 850], [1210, 850], [1355, 850], [1480, 850], [1620, 880], [1500, 1000], [1070, 1100], [1210, 1110], [1355, 1110], [1540, 1110]] as const).map(([a, b]) => [a, b, DINING] as const),
      [1200, 1005, HALL_TOP], [1320, 1005, HALL_TOP], [1200, 1230, HALL_TOP], [1320, 1230, HALL_TOP],
      [1546, 790], [1672, 1000, DINING], [1672, 1180, DINING], [1672, 1340, DINING], [1753, 1345],
      ...([[1000, 1250], [1080, 1340], [1220, 1340], [1360, 1330], [1500, 1320], [1545, 1450], [1545, 1590], [1545, 1720], [1545, 1810], [1080, 1450], [1300, 1470], [1430, 1600], [1430, 1760]] as const).map(([a, b]) => [a, b, SERVERY_CEILING] as const),
      ...[1480, 1620, 1780].map((py) => [1800, py, DINING] as const),
      [1870, 1980], [1740, 1960], [1750, 2100], [1872, 2354], [1330, 2290], [1500, 2290], [1680, 2280], [1790, 2280], [1250, 2300], [1090, 2380], [1240, 2130], [1250, 2540], [1400, 2525], [1545, 2525], [1690, 2500], [1830, 2440],
    ],
  }],
};
