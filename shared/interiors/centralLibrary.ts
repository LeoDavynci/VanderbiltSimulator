// Central Library, floor 4: the 1941 west block that the lawn doors lead to. Walls are traced from the published floor plan
// and the Parkes Armistead Room follows a 2013 panorama. The panorama also catches the lobby floor, panelling and arches.
// The rest of the lobby, the café and the community room have no photo: their finishes and furniture are estimates.
// Simplified: the climbs behind the lawn doors are level, and the small jogs of the north and south walls are straight.
import type { FinishArea } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type {
  InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanTube, PlanWall, Side,
} from "../interiorPlan";

type Color = PlanFixture["color"];
const M = 14.62; // plan pixels in a meter
const CEILING = 4.2;
const SHELF = 1.1; // top of the low bookcases

const gum: Color = [0.52, 0.28, 0.12, 1], gumEdge: Color = [0.62, 0.35, 0.16, 1], gumDark: Color = [0.32, 0.16, 0.07, 1];
const maple: Color = [0.72, 0.45, 0.2, 1], sage: Color = [0.62, 0.67, 0.56, 1], cream: Color = [0.86, 0.81, 0.66, 1];
const stone: Color = [0.7, 0.68, 0.62, 1], steel: Color = [0.62, 0.63, 0.64, 1], metal: Color = [0.4, 0.41, 0.42, 1], black: Color = [0.07, 0.07, 0.08, 1];
const clothGreen: Color = [0.31, 0.35, 0.33, 1], lamp: Color = [1, 0.97, 0.9, 1], leaf: Color = [0.24, 0.42, 0.2, 1];

const fixtures: PlanFixture[] = [], prisms: PlanPrism[] = [], beams: PlanBeam[] = [], tubes: PlanTube[] = [];
const furniture: PlanFurniture[] = [], lights: PlanPoint[] = [];

const box = (rect: PlanRect, y: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): void => {
  fixtures.push({ rect, y, h, color, surface });
};
/** A flat piece on a wall face that looks to `face`, from `a` to `b` along it and `out` meters thick. */
function onWall(face: Side, at: number, a: number, b: number, y: number, h: number, out: number, color: Color, surface?: PlanFixture["surface"]): void {
  const d = out * M;
  box(face === "top" ? [a, b, at - d, at] : face === "bottom" ? [a, b, at, at + d] : face === "left" ? [at - d, at, a, b] : [at, at + d, a, b], y, h, color, surface);
}
/** The row of small notches along the top of the woodwork. */
function cornice(face: Side, at: number, a: number, b: number, height: number, out: number): void {
  const notches = Math.max(1, Math.round((b - a) / M / 0.17)), pitch = (b - a) / notches;
  for (let i = 0; i < notches; i++) onWall(face, at, a + pitch * (i + 0.18), a + pitch * (i + 0.82), height, 0.05, out, gumEdge);
}
/** Gothic panelling: rails, stiles and the notched cornice, over a wall that is already the darker wood. */
function panels(face: Side, at: number, a: number, b: number, height: number): void {
  const long = (b - a) / M;
  for (const [y, h] of [[0, 0.18], [height * 0.36, 0.08], [height * 0.64, 0.08], [height - 0.36, 0.08], [height - 0.07, 0.07]] as const) {
    onWall(face, at, a, b, y, h, y === 0 || h === 0.07 ? 0.055 : 0.035, gumEdge);
  }
  const bays = Math.max(1, Math.round(long / 0.42)), half = 0.035 * M;
  for (let i = 0; i <= bays; i++) {
    const c = Math.min(b - half, Math.max(a + half, a + (b - a) * i / bays));
    onWall(face, at, c - half, c + half, 0.18, height - 0.54, 0.035, gumEdge);
  }
  cornice(face, at, a, b, height, 0.055);
}
/** A panelled pier with plaster above it. */
function pier([l, r, t, b]: PlanRect, height: number, plaster: Color, ...faces: Side[]): void {
  box([l, r, t, b], 0, height, gum, "solid");
  box([l + 0.4, r - 0.4, t + 0.4, b - 0.4], height, CEILING + 0.05 - height, plaster, "solid");
  for (const f of faces) {
    if (f === "top" || f === "bottom") panels(f, f === "top" ? t : b, l, r, height);
    else panels(f, f === "left" ? l : r, t, b, height);
  }
}
/** A shallow plaster arch in the ceiling, along x or y on the line `at`, with the wall above it. */
function arch(dir: "x" | "y", at: number, from: number, to: number, thick: number, spring: number, crown: number, color: Color): void {
  const parts = 12, deep = 0.5, half = thick * M / 2;
  const height = (i: number): number => spring + (crown - spring) * (1 - Math.abs(i / parts * 2 - 1) ** 2.4);
  for (let i = 0; i < parts; i++) {
    const a = from + (to - from) * i / parts, b = from + (to - from) * (i + 1) / parts, p = height(i), q = height(i + 1);
    // Shifted square to the slope, so that the lower corners of neighbouring pieces meet on the curve.
    const slope = (q - p) / ((b - a) / M), up = deep / 2 / Math.hypot(1, slope), along = -slope * up * M;
    const point = (c: number, h: number) => (dir === "x" ? [c + along, at, h + up] : [at, c + along, h + up]) as [number, number, number];
    beams.push({ from: point(a, p), to: point(b, q), size: [thick, deep], color });
    const y = Math.max(p, q) + 0.01;
    if (y < CEILING) box(dir === "x" ? [a, b, at - half, at + half] : [at - half, at + half, a, b], y, CEILING + 0.05 - y, color);
  }
}
/** Square light panels in the ceiling. The lamps that light the rooms are in `lights`. */
function panelLights(points: readonly PlanPoint[]): void {
  for (const [x, y] of points) box([x - 4.4, x + 4.4, y - 4.4, y + 4.4], CEILING - 0.025, 0.02, lamp, "glow");
}
/** Bookcases side by side along a wall face, about a meter each. */
function shelves(face: Side, at: number, a: number, b: number, height: number, count: number): void {
  const deep = 0.34, n = Math.max(1, Math.round((b - a) / M)), wide = (b - a) / n, off = deep / 2 * M;
  const turn = { top: 0, right: 90, bottom: 180, left: 270 }[face];
  for (let i = 0; i < n; i++) {
    const c = a + wide * (i + 0.5);
    furniture.push({ kind: "bookcase", turn, color: gumEdge, count, size: [wide / M, deep, height],
      at: face === "top" ? [c, at - off] : face === "bottom" ? [c, at + off] : face === "left" ? [at - off, c] : [at + off, c] });
  }
}
/** Closed elevator doors. The cars do not run: only this floor is built. */
function lift(face: Side, at: number, centre: number): void {
  onWall(face, at, centre - 9.5, centre + 9.5, 0, 2.3, 0.05, gumDark);
  onWall(face, at, centre - 8, centre + 8, 0, 2.15, 0.07, steel);
  onWall(face, at, centre - 0.2, centre + 0.2, 0, 2.15, 0.075, black);
}
/** A shallow glazed case in the panelling, with a few old volumes. */
function showcase(face: Side, at: number, a: number, b: number): void {
  onWall(face, at, a, b, 0.85, 1.35, 0.06, gumDark);
  onWall(face, at, a + 1.5, b - 1.5, 0.95, 1.15, 0.065, cream);
  for (let c = a + 5, i = 0; c < b - 5; c += 7, i++) onWall(face, at, c - 2, c + 2, 1.15 + (i % 2) * 0.35, 0.34, 0.09, ([[0.36, 0.13, 0.1, 1], [0.16, 0.24, 0.35, 1], [0.24, 0.33, 0.2, 1]] as const)[i % 3]!);
}
const plant = ([x, y]: PlanPoint, on: number): void => {
  tubes.push({ from: [x, y, on], to: [x, y, on + 0.24], radius: 0.11, endRadius: 0.15, color: [0.5, 0.2, 0.12, 1] },
    { from: [x, y, on + 0.24], to: [x, y, on + 0.5], radius: 0.13, endRadius: 0.3, color: leaf }, { from: [x, y, on + 0.5], to: [x, y, on + 0.8], radius: 0.3, endRadius: 0.08, color: leaf });
};
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const windows = (...spans: readonly (readonly [number, number])[]): PlanOpening[] => spans.map(([a, b]) => ({ kind: "window", a, b }));
const x = (at: number, from: number, to: number, t: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t, openings });
const y = (at: number, from: number, to: number, t: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t, openings });

const walls: PlanWall[] = [
  // Parkes Armistead Room and the instruction room west of it
  x(372, 844, 1492, 8, ...windows([870, 902], [932, 962], [1015, 1047], [1079, 1090]), { kind: "open", a: 1103, b: 1165 },
    ...windows([1178, 1189], [1224, 1255], [1293, 1333], [1372, 1402], [1437, 1468])),
  x(510, 844, 1492, 10, ...windows([870, 902]), { kind: "open", a: 1006, b: 1056 }, { kind: "open", a: 1074, b: 1126 }, shut(1142, 1156), ...windows([1437, 1468])),
  y(844, 372, 510, 7),
  y(1492, 372, 510, 8, { kind: "open", a: 418, b: 460 }),
  { ...y(970, 372, 411, 2, { kind: "door", a: 388, b: 408 }), style: "glass" },
  y(970, 411, 477, 3),
  { ...y(970, 477, 510, 2, { kind: "door", a: 480, b: 500 }), style: "glass" },
  // west front: lawn doors and the portal
  y(921, 510, 608, 6, { kind: "exit", name: "Northwest lawn doors", a: 532, b: 552, out: "left" }),
  x(608, 921, 930, 6),
  y(930, 608, 953, 7, ...windows([625, 643], [672, 695], [718, 733]), { kind: "exit", name: "Library lawn portal", a: 763, b: 797, head: 2.8, out: "left" },
    ...windows([828, 843], [860, 890], [918, 936])),
  x(953, 921, 930, 6),
  y(921, 953, 1051, 6, { kind: "exit", name: "Southwest lawn doors", a: 1010, b: 1031, out: "left" }),
  // northwest hall: the stair to the other floors is shut off
  y(941, 510, 570, 3, { kind: "door", a: 516, b: 530, hinge: "a", into: "left" }, { kind: "door", a: 552.5, b: 568, hinge: "b", into: "left" }),
  y(957, 510, 550.5, 3), x(550.5, 957, 987, 3), y(987, 510, 550.5, 3, shut(522, 538)),
  y(1010, 510, 570, 6, { kind: "door", a: 531, b: 555, head: 2.5 }),
  x(570, 921, 1010, 3), y(979, 570, 608, 4), x(608, 979, 1006, 4), y(1006, 570, 608, 4),
  // vestibule and the shafts beside it
  x(758, 930, 960, 4), x(802, 930, 960, 4),
  y(960, 740, 818, 4, { kind: "door", a: 763, b: 797, hinge: "both", into: "right" }),
  x(740, 930, 977, 4), x(818, 930, 981, 4),
  y(977, 703, 740, 4), x(703, 977, 1006, 4), y(1006, 703, 750, 4), x(750, 960, 1006, 4),
  y(981, 818, 856, 4), x(856, 981, 1006, 4), y(1006, 809, 856, 4), x(809, 960, 1006, 4),
  // southwest hall
  x(951, 930, 1005, 4), y(1005, 951, 993, 4), x(993, 921, 1010, 4),
  y(942, 993, 1051, 3, { kind: "door", a: 996, b: 1011, hinge: "a", into: "left" }, { kind: "door", a: 1030, b: 1045, hinge: "b", into: "left" }),
  y(1010, 993, 1051, 6, { kind: "door", a: 1012, b: 1028, hinge: "a", into: "left" }),
  // east side of the lobby: everything beyond is shut
  y(1136, 510, 812, 6, shut(603, 628), shut(767, 792)), x(812, 1136, 1159, 4), y(1159, 812, 946, 4, shut(822, 836)), x(946, 1136, 1159, 4), y(1136, 946, 1051, 6),
  // south wing
  x(1051, 846, 1397, 8, ...windows([872, 902]), { kind: "open", a: 1016, b: 1055 }, shut(1143, 1157), shut(1299, 1313), shut(1372, 1387)),
  y(846, 1051, 1181, 7, { kind: "exit", name: "Southwest patio door", a: 1108, b: 1129, out: "left" }),
  x(1181, 846, 1397, 8, ...windows([872, 903], [1018, 1051], [1080, 1093]), { kind: "open", a: 1103, b: 1173 }, ...windows([1181, 1193], [1225, 1257], [1293, 1337], [1366, 1390])),
  y(1008, 1051, 1181, 4, { kind: "door", a: 1059, b: 1077, hinge: "a", into: "left" }),
  y(1073, 1051, 1181, 4, { kind: "open", a: 1084, b: 1149 }),
  y(1064, 1092, 1141, 3, { kind: "door", a: 1103, b: 1130, hinge: "both", into: "right" }),
  y(1397, 1051, 1181, 6, shut(1106, 1129)),
  // behind the café counter
  x(1084, 984, 1008, 3), y(984, 1084, 1157, 3, shut(1128, 1143)), x(1157, 912, 984, 3, shut(938, 953)), y(912, 1157, 1181, 3),
];

// Parkes Armistead Room: panelled piers carry seven arches across the room. Crossing bookcases, long tables and armchairs.
const PIER = 3, CASE = 2.85;
for (const [cx, half, deep] of [[1000, 7, 9], [1064, 7, 10], [1203, 8, 11], [1274, 7, 8], [1349, 8, 8], [1419, 7, 9]] as const) {
  pier([cx - half, cx + half, 376, 376 + deep], PIER, sage, "bottom", "left", "right");
  pier([cx - half, cx + half, 505 - deep + 3, 505], PIER, sage, "top", "left", "right");
  arch("y", cx, 376 + deep, 508 - deep, 0.62, 3.05, 3.72, sage);
}
for (const [a, b] of [[1007, 1057], [1071, 1195], [1211, 1267], [1281, 1341], [1357, 1412], [1426, 1487]] as const) {
  shelves("bottom", 376, a, b, SHELF, 3);
  onWall("bottom", 376, a, b, SHELF, 0.05, 0.4, gumEdge, "solid");
}
for (const [a, b] of [[1158, 1195], [1211, 1267], [1281, 1341], [1357, 1412]] as const) {
  shelves("top", 505, a, b, 2.35, 6);
  onWall("top", 505, a, b, 2.35, CASE - 2.35, 0.34, gum);
  onWall("top", 505, a, b, CASE - 0.08, 0.08, 0.38, gumEdge);
  cornice("top", 505, a, b, CASE, 0.38);
}
shelves("top", 505, 1426, 1487, SHELF, 3);
onWall("top", 505, 1426, 1487, SHELF, 0.05, 0.4, gumEdge, "solid");
shelves("top", 505, 1127, 1141, 2.35, 6);
for (const [a, b] of [[383, 418], [460, 499]] as const) { // tall cases either side of the east bay
  shelves("left", 1488, a, b, 2.35, 6);
  onWall("left", 1488, a, b, 2.35, CASE - 2.35, 0.34, gum);
  cornice("left", 1488, a, b, CASE, 0.34);
}
for (const [face, at, a, b] of [["right", 1103, 367, 376], ["left", 1165, 367, 376], ["bottom", 418, 1488, 1497], ["top", 460, 1488, 1497]] as const) onWall(face, at, a, b, 0, CEILING, 0.15, sage); // thick enough to hide the ends of the bay walls
// both bays have a deep ledge at the height of the bookcases
prisms.push({ points: [[1103, 370], [1112, 359], [1156, 359], [1165, 370], [1165, 376], [1103, 376]], y: 0, h: SHELF + 0.05, color: gumEdge, solid: true },
  { points: [[1483, 418], [1494, 418], [1502, 426], [1502, 452], [1494, 460], [1483, 460]], y: 0, h: SHELF + 0.05, color: gumEdge, solid: true });
plant([1120, 368], SHELF + 0.05);
plant([1148, 366], SHELF + 0.05);
box([1131, 1138, 370, 375], SHELF + 0.05, 0.06, [0.9, 0.87, 0.76, 1]); // the open dictionary
for (const cx of [1203, 1273, 1326, 1382]) {
  shelves("left", cx, 396, 484, SHELF, 3);
  shelves("right", cx, 396, 484, SHELF, 3);
  box([cx - 5.6, cx + 5.6, 395, 485], SHELF, 0.05, gumEdge, "solid");
}
function readingTable(cx: number, cy: number, wide = 2.3): void {
  furniture.push({ kind: "table", at: [cx, cy], size: [wide, 1.1], color: gum, trim: gumDark });
  for (const side of [-1, 1]) for (const i of [-1, 0, 1]) {
    furniture.push({ kind: "diningChair", at: [cx + i * wide * 0.32 * M, cy + side * 0.8 * M], turn: side < 0 ? 180 : 0, color: gumEdge, trim: gum });
  }
}
for (const [cx, wide] of [[1168, 2.3], [1238, 2.3], [1300, 2], [1354, 2], [1412, 2], [1455, 2]] as const) for (const cy of [413, 467]) readingTable(cx, cy, wide);
readingTable(1018, 432, 2.1);
readingTable(1049, 432, 2.1);
for (const cy of [412, 465]) {
  for (const side of [-1, 1]) {
    for (const dx of [-11.5, 11.5]) furniture.push({ kind: "armchair", at: [1103 + dx, cy + side * 6.6], turn: side < 0 ? 0 : 180, color: clothGreen });
    furniture.push({ kind: "coffeeTable", at: [1103, cy + side * 6.6], size: [0.6, 0.6, 0.45], color: maple, trim: maple });
  }
}
furniture.push({ kind: "bin", at: [1064, 490], color: [0.5, 0.54, 0.6, 1] });
// the wall to the lobby: cream over the way in, and beside it a panelled screen under an arched light
arch("x", 510, 1006, 1056, 10 / M, 2.55, 3.55, cream);
box([1074, 1126, 505, 515], 0, 2.7, gum, "solid");
panels("top", 505, 1074, 1126, 2.7);
panels("bottom", 515, 1074, 1126, 2.7);
box([1074, 1126, 509.5, 510.5], 2.7, 1, gum, "glass");
box([1096, 1104, 507, 513], 2.7, 1.1, gumEdge);
arch("x", 510, 1074, 1126, 10 / M, 2.75, 3.6, sage);
for (const [face, at] of [["right", 1006], ["left", 1056]] as const) onWall(face, at, 504.5, 515.5, 0, 2.55, 0.03, gum);
// flush wood panels between the two glass doors of the instruction room, whose clear leaves stand open
for (const at of [387.2, 500.4]) {
  box([955, 969, at, at + 0.4], 0.05, 2.2, steel, "glass");
  box([956, 957, at - 0.4, at + 0.8], 0.9, 0.4, metal);
}
box([972, 994, 411, 477], 0, 3, maple, "solid");
onWall("left", 968.2, 411, 477, 0, 2.4, 0.05, maple);
for (const at of [433, 455]) onWall("right", 994, at - 0.15, at + 0.15, 0, 3, 0.004, gumDark);
onWall("right", 994, 411, 477, 1.12, 0.02, 0.004, gumDark);

// instruction room
shelves("top", 505, 925, 966, 2.35, 6);
for (const cx of [880, 908, 936]) for (const cy of [412, 465]) {
  furniture.push({ kind: "table", at: [cx, cy], turn: 90, size: [2.2, 0.75], color: maple });
  for (const dy of [-10, 10]) furniture.push({ kind: "chair", at: [cx + 10, cy + dy], turn: 270, color: clothGreen });
}
onWall("right", 847.5, 415, 465, 0.95, 1.6, 0.06, steel);
onWall("right", 847.5, 416.5, 463.5, 1.05, 1.4, 0.065, [0.93, 0.94, 0.94, 1]);

// lobby: panelled columns with arches springing both ways
const ROWS = [571, 661, 734, 825, 900, 992] as const, WAINSCOT = 2.6;
for (const cy of ROWS) {
  pier([1056, 1074, cy - 5, cy + 5], WAINSCOT, cream, "top", "bottom", "left", "right");
  arch("x", cy, 1074, 1133, 0.5, 2.85, 3.85, cream);
  arch("x", cy, 1009, 1056, 0.5, 2.85, 3.85, cream);
}
[515, ...ROWS, 1047].forEach((from, i, all) => {
  const to = all[i + 1];
  if (to === undefined) return;
  arch("y", 1065, from + (i ? 5 : 0), to - (i < 6 ? 5 : 0), 0.5, 2.85, 3.85, cream);
  const mid = (from + to) / 2;
  panelLights([[1034, mid], [1088, mid], [1115, mid]]);
  lights.push([1034, mid], [1102, mid]);
});
pier([1056, 1074, 515, 521], WAINSCOT, cream, "bottom", "left", "right");
pier([1055, 1074, 1040, 1047], WAINSCOT, cream, "top", "left", "right");
for (const cy of [661, 898]) pier([980, 1008, cy - 5, cy + 5], WAINSCOT, cream, "top", "bottom", "left", "right");
for (const [a, b] of [[515, 603], [628, 767], [792, 814], [944, 1047]] as const) panels("left", 1133, a, b, WAINSCOT);
panels("left", 1157, 836, 944, WAINSCOT);
for (const [a, b] of [[513, 531], [555, 608], [703, 752], [807, 858], [949, 995], [995, 1012], [1028, 1047]] as const) panels("right", a === 513 || a === 555 || a >= 995 ? 1013 : 1008, a, a === 555 ? 570 : b, WAINSCOT);
panels("right", 1008, 570, 610, WAINSCOT);
panels("top", 1047, 1074, 1133, WAINSCOT);
for (const [face, at, a, b] of [
  ["bottom", 610, 979, 1006], ["bottom", 572, 934, 977], ["left", 977, 572, 610], ["top", 738, 934, 975], ["left", 975, 701, 738], ["top", 701, 975, 1006], // north window bay
  ["bottom", 820, 934, 979], ["left", 979, 820, 858], ["bottom", 858, 979, 1006], ["top", 949, 934, 1003], // south window bay
  ["bottom", 752, 962, 1006], ["top", 807, 962, 1006], ["top", 568, 943, 1007], ["bottom", 995, 944, 1007], ["top", 1047, 944, 1007], ["right", 1010, 1079, 1177],
] as const) panels(face, at, a, b, WAINSCOT);
for (const [a, b] of [[524, 558], [577, 599], [633, 654], [670, 704], [964, 986], [1003, 1036]] as const) showcase("left", 1132, a, b);
showcase("top", 1046, 1083, 1122);
lift("right", 1008.6, 589);
lift("right", 1007.6, 972);
arch("x", 1051, 1016, 1055, 8 / M, 2.55, 3.55, cream);
for (const gate of [760, 780, 800]) box([1007, 1016, gate - 0.8, gate + 0.8], 0, 1.35, metal, "solid"); // walk-through sensors
for (const gate of [1017, 1035, 1053]) box([gate - 0.8, gate + 0.8, 1037, 1045], 0, 1.35, metal, "solid");
// service desk, with a taller front in the middle
box([1119, 1131, 817, 940], 0, 0.98, gum, "solid");
box([1117.5, 1132, 816, 941], 0.98, 0.05, stone, "solid");
box([1116, 1123, 840, 886], 0, 1.14, gumEdge, "solid");
box([1115, 1124, 839, 887], 1.14, 0.05, stone, "solid");
panels("left", 1119, 817, 839, 0.95);
panels("left", 1119, 887, 940, 0.95);
for (const cy of [829, 864, 912]) {
  box([1126, 1126.8, cy - 4, cy + 4], 1.14, 0.34, black);
  box([1125.5, 1127.5, cy - 1, cy + 1], 1.03, 0.12, black);
  furniture.push({ kind: "officeChair", at: [1140, cy], turn: 270 });
}
// sitting corners in the two window bays
for (const [cx, cy] of [[952, 640], [952, 690], [952, 875], [952, 925]] as const) {
  furniture.push({ kind: "coffeeTable", at: [cx, cy], size: [0.9, 0.9, 0.42], color: gum, trim: gumDark });
  for (const side of [-1, 1]) furniture.push({ kind: "armchair", at: [cx, cy + side * 15], turn: side < 0 ? 180 : 0, color: clothGreen });
}
panelLights([[952, 640], [952, 690], [952, 850], [952, 915], [945, 780], [984, 780], [931, 541], [998, 541], [931, 1021], [972, 1021]]);
lights.push([952, 660], [952, 885], [945, 780], [985, 780], [932, 541], [998, 545], [932, 1021], [985, 1021], [1146, 880]);
// the middle of the southwest hall, between what are two short flights outside in
box([960, 984, 1013, 1027], 0, 1, gum, "solid");
box([959, 985, 1012, 1028], 1, 0.05, gumEdge, "solid");

// south hall and café
panelLights([[1040, 1080], [1040, 1116], [1040, 1152]]);
lights.push([1040, 1085], [1040, 1145]);
for (const [t, b] of [[1082, 1102], [1131, 1151]] as const) pier([1055, 1084, t, b], WAINSCOT, cream, "left", "right");
const counter = (points: readonly PlanPoint[], h = 1.02): void => {
  prisms.push({ points, y: 0, h, color: gum, solid: true }, { points, y: h, h: 0.04, color: stone, solid: true });
};
const front: readonly PlanPoint[] = [[915, 1103], [926, 1097], [940, 1091], [956, 1087.5], [983, 1084.5]];
const back: readonly PlanPoint[] = [[918, 1111], [932, 1103], [946, 1098.5], [958, 1097], [983, 1096]];
front.slice(1).forEach((p, i) => counter([front[i]!, p, back[i + 1]!, back[i]!]));
counter([[898, 1116], [908, 1113], [920, 1157], [910, 1157]]);
counter([[921, 1125], [962, 1114], [965, 1125], [924, 1137]], 0.88);
tubes.push({ from: [907, 1111, 0], to: [907, 1111, 1.02], radius: 0.76, color: gumEdge }, { from: [907, 1111, 1.02], to: [907, 1111, 1.07], radius: 0.82, color: stone });
counter([[899, 1106], [907, 1101], [915, 1106], [915, 1116], [907, 1121], [899, 1116]], 0.98); // what people bump into inside the round end
prisms.push({ points: [[958, 1088], [978, 1086], [979, 1093], [959, 1095]], y: 1.06, h: 0.36, color: [0.75, 0.84, 0.88, 1], glass: true }); // pastry case
for (const [cx, cy] of [[963, 1091], [968, 1090.5], [973, 1090]] as const) box([cx - 1.6, cx + 1.6, cy - 1.4, cy + 1.4], 1.06, 0.1, maple);
prisms.push({ points: [[930, 1124], [944, 1120], [947, 1128], [933, 1132]], y: 0.92, h: 0.42, color: steel, solid: true }, // espresso machine and grinder
  { points: [[950, 1119], [954, 1118], [955, 1123], [951, 1124]], y: 0.92, h: 0.5, color: black, solid: true });
for (const [a, b] of [[1090, 1106], [1108, 1124]] as const) onWall("left", 982.5, a, b, 1.9, 0.8, 0.05, black); // blank menu boards
pier([944, 985, 1055, 1066], WAINSCOT, cream, "bottom", "left", "right");
for (const at of [[862, 1072], [888, 1066], [862, 1096], [881, 1140], [862, 1162], [896, 1166]] as const) furniture.push({ kind: "roundTable", at, size: [0.8], color: maple, trim: black, count: 2 });
panelLights([[872, 1090], [872, 1145], [925, 1078], [945, 1108], [945, 1145]]);
lights.push([875, 1085], [875, 1145], [940, 1080], [945, 1140]);

// community room: the same piers and arches as the reading room across the building
for (const cx of [1206, 1274, 1352]) {
  pier([cx - 9, cx + 9, 1055, 1062], PIER, cream, "bottom", "left", "right");
  pier([cx - 9, cx + 9, 1170, 1177], PIER, cream, "top", "left", "right");
  arch("y", cx, 1062, 1170, 0.62, 3.05, 3.72, cream);
}
prisms.push({ points: [[1103, 1177], [1165, 1177], [1173, 1183], [1162, 1195], [1114, 1195], [1105, 1184]], y: 0, h: 0.45, color: gumEdge, solid: true }); // window seat
onWall("right", 1103, 1177, 1186, 0, 1, 0.15, gum);
onWall("left", 1173, 1177, 1186, 0, 1, 0.15, gum);
for (const cx of [1115, 1165, 1240, 1312]) for (const cy of [1087, 1143]) {
  furniture.push({ kind: "table", at: [cx, cy], size: [1.8, 0.75], color: maple, trim: black });
  for (const side of [-1, 1]) for (const dx of [-7, 7]) furniture.push({ kind: "chair", at: [cx + dx, cy + side * 9.5], turn: side < 0 ? 180 : 0, color: clothGreen });
}
furniture.push({ kind: "sofa", at: [1372, 1070], turn: 180, color: clothGreen, size: [1.7, 0.85] }, { kind: "sofa", at: [1372, 1164], turn: 0, color: clothGreen, size: [1.7, 0.85] });
onWall("left", 1394, 1067, 1097, 1, 1.2, 0.08, black);
for (const cx of [1105, 1165, 1240, 1312, 1376]) {
  panelLights([[cx, 1080], [cx, 1098], [cx, 1134], [cx, 1152]]);
  lights.push([cx, 1090], [cx, 1142]);
}

// Reading and instruction room ceilings: pairs of panels in every bay.
for (const cx of [872, 925, 983, 1032, 1098, 1158, 1238, 1311, 1384, 1454]) {
  panelLights([[cx, 404], [cx, 422], [cx, 460], [cx, 478]]);
  lights.push([cx, 413], [cx, 469]);
}

const wainscot = [{ color: gum, to: WAINSCOT }];
const carpet = { kind: "carpetTile", color: [0.3, 0.26, 0.17, 1] } as const;
const areas: FinishArea[] = [
  { rect: [840, 1506, 354, 510], floor: carpet, ceiling: { kind: "tile", height: CEILING, color: [1.05, 1.02, 0.93, 1] }, wall: { kind: "paint", color: sage }, bands: [], base: { color: gum, height: 0.18 } },
  { rect: [1057, 1425, 440, 510], bands: [{ color: gum, to: CASE }] },
  { rect: [1003, 1057, 440, 510], wall: { kind: "paint", color: cream } },
  { rect: [843, 1008, 1051, 1200], bands: [{ color: gum, to: 1 }] },
  { rect: [1073, 1400, 1051, 1200], floor: { kind: "carpetTile", color: [0.27, 0.29, 0.3, 1] }, ceiling: { kind: "tile", height: CEILING }, bands: [{ color: gum, to: 1 }] },
];

/** Lawn and trees outside the windows, which look into branches in the panorama. Their places are estimates. */
const backdrop: PlanBackdrop = {
  boxes: [
    { rect: [-600, 3000, -900, 2500], y: -1.6, h: 0.2, color: [0.42, 0.54, 0.29, 1] },
    // a line of trees far off, so no sky shows under the crowns
    ...([[-600, 3000, -900, -880], [-600, 3000, 2480, 2500], [-600, -580, -900, 2500], [2980, 3000, -900, 2500]] as const).map((rect) => ({ rect, y: -1.4, h: 7.5, color: [0.29, 0.41, 0.23, 1] as const })),
  ],
  prisms: ([[880, 250], [985, 200], [1080, 262], [1165, 215], [1260, 255], [1345, 190], [1440, 250], [1610, 380], [1650, 500], [700, 560], [640, 690], [650, 880], [710, 990],
    [880, 1330], [1030, 1290], [1140, 1340], [1260, 1300], [1390, 1330]] as const).flatMap(([cx, cy], i) => [0, 1, 2].flatMap((k) => {
    const round = (r: number, dx: number, dy: number): PlanPoint[] => Array.from({ length: 7 }, (_, j): PlanPoint => [cx + dx + r * M * Math.cos(j * 2 * Math.PI / 7 + i), cy + dy + r * M * Math.sin(j * 2 * Math.PI / 7 + i)]);
    const shade = 0.8 + (i + k) % 3 * 0.12;
    return [
      ...(k ? [] : [{ points: round(0.24, 0, 0), y: -1.5, h: 5, color: [0.3, 0.24, 0.18, 1] as const }]),
      { points: round(3 - k * 0.45, (k - 1) * 26, (i % 2 ? 1 - k : k - 1) * 18), y: 1.6 + k * 1.7, h: 2.8, color: [0.36 * shade, 0.5 * shade, 0.24 * shade, 1] as const },
    ];
  })),
  sun: [-0.4, 0.6, 1],
  shade: 0.7,
};

export const CENTRAL_LIBRARY_INTERIOR: InteriorPlan = {
  slug: "centralLibrary",
  buildingId: "way/544413710",
  landmark: "Jean & Alexander Heard Library",
  entranceNames: ["Central Library", "Central Library (NW Lawn)", "Central Library (SW Lawn)", "Central Library (SW Patio)"],
  grid: 5.6,
  elevation: 3400,
  storey: 4.55,
  spawnStep: 0.75, // the lawn doors open into halls 1.3 m deep
  frame: { px: [929, 780], uw: [-251.5, 229.2], pxPerM: M, top: "+u" },
  dimensions: { windowSill: 1.25, windowHead: 3.85 },
  windowRows: 2,
  windowPanelsByWidth: true,
  finish: { door: gumEdge, rail: [0.13, 0.12, 0.12, 1], wall: cream, ceiling: cream },
  backdrop,
  floors: [{
    id: "4", y: 0,
    slabs: [[841, 1496, 368, 510], [1100, 1168, 354, 368], [1496, 1506, 415, 463], [918, 1139, 510, 1051], [1139, 1161, 810, 948], [843, 1400, 1051, 1185], [1100, 1176, 1185, 1201]],
    walls,
    paths: [
      { points: [[1103, 372], [1112, 357], [1156, 357], [1165, 372]], t: 4, openings: windows([3, 14], [21, 31], [35, 45], [48, 58], [65, 76]) },
      { points: [[1492, 418], [1504, 426], [1504, 452], [1492, 460]], t: 4, openings: windows([3, 12], [16.5, 27], [29, 38.5], [43.5, 52]) },
      { points: [[1103, 1181], [1113, 1197], [1163, 1197], [1173, 1181]], t: 4, openings: windows([4, 16], [22, 33], [38, 49], [54, 65], [72, 84]) },
    ],
    finish: { floor: { kind: "tile", size: 0.61, color: [0.5, 0.49, 0.45, 1] }, ceiling: { kind: "plain", height: CEILING, color: [1.1, 1.08, 1, 1] }, wall: { kind: "paint", color: cream }, base: { color: gumEdge, height: 0.18 }, bands: wainscot },
    areas,
    rooms: [
      { name: "Lobby", at: [1034, 780] },
      { name: "Parkes Armistead Room", at: [1135, 440] },
      { name: "Parkes Armistead Room, east end", at: [1434, 440] },
      { name: "Instruction room", at: [955, 440] },
      { name: "Service desk", at: [1098, 880] },
      { name: "Northwest hall", at: [998, 543] },
      { name: "Southwest hall", at: [998, 1020] },
      { name: "North window bay", at: [968, 672] },
      { name: "South window bay", at: [968, 905] },
      { name: "South hall", at: [1035, 1116] },
      { name: "Café", at: [880, 1112] },
      { name: "Community room", at: [1205, 1115] },
    ],
    lights, hideLamps: true,
    fixtures, prisms, beams, tubes, furniture,
  }],
};
