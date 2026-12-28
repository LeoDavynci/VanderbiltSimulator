// Renovated Garland, READY 18. Plot the complete vector sheets at 140.45 pixels per sheet unit,
// with east up and Library Lawn at the bottom. A common origin at the west portal registers
// the historic wing to fitGarland. The teaching rooms and east labs set the scale by area.
import type { GuardFinish, InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanGuard, PlanOpening, PlanPoint, PlanRect, PlanRoom, PlanSign, PlanStair, PlanTube, PlanWall, Side } from "../interiorPlan";
import { outlineWalls, type OutlineGap } from "../planOutline";
import { academicView } from "./academicView";
import { furnishAcademic, type AcademicRoom } from "./academic";

const SCALE = 36;
type Color = PlanFixture["color"];
const cream: Color = [0.89, 0.87, 0.82, 1], nickel: Color = [0.59, 0.58, 0.55, 1], oak: Color = [0.66, 0.43, 0.25, 1];
const slate: Color = [0.18, 0.19, 0.19, 1], bronze: Color = [0.32, 0.29, 0.25, 1], dark: Color = [0.09, 0.1, 0.11, 1];
const mint: Color = [0.44, 0.66, 0.61, 1], teal: Color = [0.17, 0.38, 0.37, 1], light: Color = [1, 1.06, 1.2, 1];
const guard: GuardFinish = { cap: nickel, post: bronze, band: slate, apron: cream, grip: 0.05 };
const x = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 4, openings });
const y = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 4, openings });
const door = (at: number, name?: string, width = 39): PlanOpening => ({ a: at - width / 2, b: at + width / 2, kind: "door", name });
const shut = (at: number): PlanOpening => ({ ...door(at), kind: "shut" });
const glass = (a: number, b: number): PlanOpening => ({ a, b, kind: "fullGlass" });
const open = (a: number, b: number): PlanOpening => ({ a, b, kind: "open" });
const brickWindows = (centres: number[]): PlanOpening[] => centres.flatMap((c) => [-37, 0, 37].map((d) => ({ a: c + d - 15, b: c + d + 15, kind: "window" as const })));
const exit = (dir: "x" | "y", at: number, centre: number, width: number, name: string): OutlineGap => ({ ...door(centre, name, width), kind: "exit", dir, at });
const box = (rect: PlanRect, y: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h, color, surface });

// Two 1928 end pavilions, a narrower spine and the new glazed wing. The glass joint is set back from the south gable.
const old: PlanRect[] = [[20, 340, 680, 1425], [340, 1785, 680, 1245], [1785, 2090, 680, 1425]];
const wing: PlanRect[] = [[340, 2090, 100, 490], [340, 2010, 490, 680]];
const atrium: PlanRect = [640, 1540, 600, 780];
const loungeVoid: PlanRect = [1698, 2090, 100, 385];
const pavilionWindows = [790, 930, 1175, 1315];

function envelope(id: string, footprint: PlanRect[]): PlanWall[] {
  const gaps: OutlineGap[] = [];
  const row = (dir: "x" | "y", at: number, openings: PlanOpening[]) => {
    gaps.push(...openings.map((o) => ({ ...o, dir, at })));
  };
  row("y", 20, brickWindows(pavilionWindows));
  row("y", 2090, brickWindows(pavilionWindows));
  row("x", 1425, brickWindows([100, 254, 1865, 2010]));
  row("x", 680, brickWindows([100, 255]));
  row("y", 340, id === "B" ? [glass(106, 474)] : [glass(106, 474), glass(488, 675)]);
  if (id === "1") {
    gaps.push(exit("x", 1245, 1058, 86, "Library Lawn"), exit("y", 2090, 1022, 72, "South lawn"), exit("y", 2010, 539, 62, "Garden terrace"));
  }
  if (id === "B") {
    gaps.push(exit("y", 340, 578, 76, "North plaza"), exit("x", 100, 390, 42, "Rock garden"));
    row("x", 100, [glass(430, 1610)]);
  } else {
    row("x", 1245, brickWindows([600, 755, 905, 1209, 1360, 1512, ...(id === "1" ? [] : [1058])]));
    for (const centre of [495, 620, 740, 860, 980, 1100, 1219, 1340, 1460, 1580]) {
      row("x", 100, [{ a: centre - 34, b: centre + 34, kind: "window" }]);
    }
    for (const c of [1820, 1960]) row("x", 100, [-34, 0, 34].map((offset) => glass(c + offset - 12, c + offset + 12)));
    row("y", 2090, [-35, 0, 35].map((offset) => glass(247 + offset, 272 + offset)));
  }
  return outlineWalls(footprint, 10, gaps).map((wall) => ({
    ...wall, openings: wall.openings?.map((o) => o.kind === "exit" && o.name !== "Library Lawn" && o.name !== "South lawn" ? { ...o, glazed: true } : o),
  }));
}

function level(id: string, elevation: number, height: number) {
  const walls: PlanWall[] = [], rooms: PlanRoom[] = [], fixtures: PlanFixture[] = [], tubes: PlanTube[] = [];
  const signs: PlanSign[] = [], guards: PlanGuard[] = [], beams: PlanBeam[] = [], furniture: AcademicRoom[] = [];
  // The glazed addition encloses the old gable. It still separates the offices from the gallery.
  if (["1", "2", "3"].includes(id)) walls.push(x(680, 1785, 2010));
  const mark = (name: string, at: PlanPoint) => rooms.push({ name, at });
  const room = (name: string, rect: PlanRect, kind: AcademicRoom["kind"], front: Side) => {
    mark(name, [(rect[0] + rect[1]) / 2, (rect[2] + rect[3]) / 2]);
    furniture.push({ name, rect, kind, front, aisle: kind === "lab" ? 1.17 : 0.98,
      lectern: name === "101" || name === "001" ? "left" : "right" });
  };
  const finish = (slabs: PlanRect[], lights: PlanPoint[], extras: Partial<PlanFloor> = {}) => furnishAcademic({
    id, y: elevation, slabs, walls, fixtures, tubes, guards, beams, signs, rooms, lights, hideLamps: true, ...extras,
  }, SCALE, height, "garland", furniture);
  return { walls, fixtures, tubes, guards, beams, signs, room, mark, finish };
}
type Level = ReturnType<typeof level>;

// East elevator is entered from the north cross passage. The small car opens on the original corridor.
function lifts(f: Level) {
  f.walls.push(y(498, 650, 780), x(650, 498, 640), y(640, 650, 780),
    x(1145, 1345, 1440), y(1345, 1145, 1245), y(1440, 1145, 1245));
}

function first() {
  const f = level("1", 0, 4.15), { walls, room, mark } = f;
  const slabs = [...old, ...wing];
  walls.push(...envelope("1", slabs));
  lifts(f);
  // The two end stairs and vestibule face one long hall. The electrical rooms remain closed.
  walls.push(y(340, 780, 1245, door(829, "102"), door(1048, "101")), x(1005, 20, 340),
    x(1008, 340, 998, door(422, undefined, 67), open(620, 800)), x(1008, 1110, 1785, open(1265, 1307), door(1698, undefined, 68)),
    y(990, 1095, 1245), y(1125, 1095, 1245), x(1095, 990, 1125, door(1058, undefined, 75)),
    x(1121, 550, 990, door(664, "123"), door(716, "125"), door(885, "127")),
    x(1121, 1125, 1345, door(1155, "131"), door(1310, "133")),
    ...[550, 688, 810, 1234].map((at) => y(at, 1121, 1245)),
    y(1575, 1100, 1245), x(1100, 1440, 1575, shut(1472)), y(1440, 1100, 1145),
    x(780, 498, 937, ...brickWindows([564, 705, 845])), x(780, 1188, 1640, ...brickWindows([1270, 1415, 1552])),
    y(490, 780, 1008), y(648, 780, 930), y(768, 780, 930), y(836, 904, 930),
    x(930, 648, 836, shut(735), shut(811)), x(904, 836, 930), y(930, 780, 1008),
    y(648, 930, 1008, door(977)), y(836, 930, 1008, door(967)),
    y(1188, 780, 1008), y(1352, 780, 1008), x(944, 1188, 1352, door(1288)),
    y(1640, 780, 1008, door(818, "134")), y(1785, 680, 1425, door(860, undefined, 54)));
  room("101", [20, 340, 1005, 1425], "classroom", "top");
  room("102", [20, 340, 680, 1005], "classroom", "bottom");
  room("120", [490, 625, 780, 1008], "restroom", "left");
  room("126", [836, 930, 904, 1008], "restroom", "right");
  room("132", [1188, 1330, 805, 944], "restroom", "left");
  room("134", [1352, 1640, 780, 1008], "seminar", "left");
  for (const [name, a, b] of [["123", 550, 688], ["125", 688, 810], ["127", 810, 990], ["131", 1125, 1234], ["133", 1234, 1345]] as const) {
    room(name, [a, b, 1121, 1245], "office", "bottom");
  }
  // Office group off the study commons. The central south doors look out on the lawn.
  walls.push(x(824, 1785, 2090, door(1885, "141"), door(1938, "142")), y(1911, 680, 824),
    y(1962, 824, 963, door(926, "143")), x(963, 1962, 2090),
    x(1145, 1785, 2090, open(1900, 1965)), x(1275, 1785, 1900), x(1275, 1965, 2090),
    y(1900, 1145, 1330, door(1185, "147"), door(1299, "146")), y(1965, 1145, 1330, door(1185, "144"), door(1299, "145")),
    x(1330, 1900, 1965), y(1932, 1330, 1425));
  room("141", [1785, 1911, 680, 824], "office", "top");
  room("142", [1911, 2090, 680, 824], "office", "top");
  room("143", [1962, 2090, 824, 963], "office", "right");
  for (const [a, b, front, high, low] of [[1785, 1900, "left", "147", "146"], [1965, 2090, "right", "144", "145"]] as const) {
    room(high, [a, b, 1145, 1275], "office", front);
    room(low, [a, b, 1275, 1425], "office", front);
  }
  room("140", [1785, 1960, 891, 1033], "lounge", "left");
  mark("128 Lobby", [1058, 895]);
  // Low oak seats and a campus directory leave the centre of the entry clear.
  for (const u of [947, 1170]) {
    f.fixtures.push(box([u - 11, u + 11, 845, 940], 0.09, 0.32, bronze, "solid"));
    for (const v of [861, 892, 923]) {
      f.fixtures.push({ ...box([u - 12, u + 12, v - 15, v + 15], 0.41, 0.055, oak),
        seat: { faces: u === 947 ? "right" : "left", rise: 0 } });
    }
  }
  f.fixtures.push(box([933, 936, 840, 944], 1.12, 1.16, bronze));
  f.signs.push({ at: [937, 892], faces: "right", width: 2.74, y: 1.16, height: 1.07, style: "screen",
    text: "Garland Hall\n1    Miller Mixing Bowl    /    Study commons\n2    Teaching labs          3    Research" });
  mark("Miller Mixing Bowl", [1040, 565]);
  walls.push(x(490, 340, 1615, door(495, "160"), door(975, "160 south"), door(1155, "162"), door(1573, "162 south")),
    y(1097, 100, 490), y(1615, 100, 490), x(490, 1615, 2090, door(1734, undefined, 72), door(1945, undefined, 42)),
    y(1855, 490, 680, door(600, undefined, 70)));
  room("160", [452, 1097, 100, 490], "classroom", "right");
  room("162", [1097, 1615, 100, 490], "classroom", "left");
  mark("164 Study", [1795, 402]);
  pavilion(f);
  gallery(f, 1);
  return f.finish(slabs, [[164, 1050], [608, 286], [740, 1055], [1060, 665], [1350, 291], [1470, 1050], [1870, 340], [1930, 1060]], { openAbove: [atrium, loungeVoid] });
}

// The office corridors at opposite ends turn back on themselves. Their middle legs flank a narrow light well.
function suites(f: Level, n: number) {
  for (const south of [false, true]) {
    const at = (u: number) => south ? 2110 - u : u;
    const row = (v: number, a: number, b: number) => x(v, Math.min(at(a), at(b)), Math.max(at(a), at(b)));
    const entry = (v: number, i: number) => door(v, String(n * 100 + (south ? 40 : 0) + i));
    const cells = [680, 842, 987, 1132, 1277, 1425];
    f.walls.push(y(at(157), 680, 1425, ...[811, 929, 1045, 1245, 1308].map((v, i) => entry(v, 10 - i))),
      y(at(216), 680, 1425, open(847, 911), ...[813, 953, 1019, 1245, 1308].map((v, i) => entry(v, i + 1))));
    // Two offices share the short return of the cross-passage. The inner meeting room opens on that passage.
    const outer = south ? 1785 : 340;
    f.walls.push(y(outer, 680, 1008, door(878, undefined, 54)), y(outer, 1008, 1425),
      row(842, 216, south ? 325 : 340), row(917, 216, south ? 325 : 340));
    for (let i = 0; i < 5; i++) {
      const a = cells[i]!, b = cells[i + 1]!, base = n * 100 + (south ? 40 : 0);
      if (i) f.walls.push(row(a, 20, 157));
      f.room(String(base + 10 - i), [Math.min(at(20), at(157)), Math.max(at(20), at(157)), a, b], "office", south ? "right" : "left");
      if (i > 1) f.walls.push(row(a, 216, south ? 325 : 340));
      f.room(String(base + i + 1), [Math.min(at(216), outer), Math.max(at(216), outer), i === 1 ? 917 : a, b], i ? "office" : "seminar", south ? "left" : "right");
    }
  }
}

// All three public storeys preserve the historic facade inside the new atrium.
function upper(n: 2 | 3) {
  const lab = n === 2, f = level(String(n), lab ? 4.15 : 8.3, 4.15), { walls, room } = f;
  const edge = lab ? 1190 : 1440;
  const slabs: PlanRect[] = [[20, 340, 680, 1425], [1785, 2090, 680, 1425], [340, 1785, 780, 1245],
    [340, 640, 600, 780], [edge, 1785, 600, 780], [1785, 2010, 600, 680],
    [340, 2010, 490, 600], [340, lab ? 1698 : 2090, 100, 490]];
  if (lab) slabs.push([1698, 2090, 385, 490]);
  walls.push(...envelope(String(n), [...old, ...wing]));
  lifts(f);
  suites(f, n);
  const label = (suffix: number) => String(n * 100 + suffix);
  walls.push(x(780, 498, 1640, ...brickWindows([564, 705, 845, 990, 1132, 1270, 1415, 1552])),
    x(1008, 340, 1785, door(416, undefined, 68), open(584, 666), door(811, label(26)), door(lab ? 991 : 1137, label(28)), open(1260, 1310), door(1698, undefined, 68)),
    y(490, 780, 1008), y(580, 910, 1008, door(949)), x(910, 490, 645, door(612)), y(645, 780, 910),
    x(928, 645, 768, shut(738)), y(768, 780, 1008), y(lab ? 875 : 911, 780, 1008),
    y(1188, 780, 1008), y(1352, 780, 1008), x(928, 1188, 1352, door(1287)), y(1640, 780, 1008, door(816, label(34))),
    y(1575, 1100, 1245), x(1100, 1440, 1575, shut(1472)), y(1440, 1100, 1145));
  if (lab) {
    walls.push(y(1054, 780, 896), x(896, 1054, 1188, door(1120, "228A")));
    room("228A", [1054, 1188, 780, 896], "office", "top");
  }
  room(label(20), [490, 580, 910, 1008], "restroom", "left");
  room(label(22), [490, 631, 780, 910], "restroom", "left");
  room(label(26), [768, lab ? 875 : 911, 780, 1008], lab ? "office" : "lab", lab ? "top" : "right");
  room(label(28), [lab ? 875 : 911, lab ? 1054 : 1188, 780, 1008], lab ? "office" : "lab", lab ? "top" : "left");
  room(label(32), [1188, 1330, 794, 928], "restroom", "left");
  room(label(34), [1352, 1640, 780, 1008], "seminar", "left");
  const bays = lab ? [550, 666, 777, 895, 1009, 1126, 1235, 1345] : [550, 666, 777, 895, 1126, 1235, 1345];
  const doors: PlanOpening[] = [];
  bays.slice(1).forEach((b, i) => {
    const a = bays[i]!, code = label(21 + i * 2 + (!lab && i >= 4 ? 2 : 0));
    walls.push(y(a, 1100, 1245));
    doors.push(door(i % 2 ? a + 29 : b - 29, code));
    room(code, [a, b, 1100, 1245], !lab && i === 3 ? "lab" : "office", !lab && i === 3 ? "right" : "bottom");
  });
  walls.push(x(1100, 550, 1345, ...doors), y(1345, 1100, 1145));
  if (lab) {
    const east = [340, 704, 822, 1170, 1518, 1698];
    // The final lab wraps west round the open study lounge.
    walls.push(x(490, 340, 1698, door(421, "260"), door(776, "262"), door(1114, "264"), door(1395, "266"), door(1600, "268")),
      ...east.slice(1, -1).map((c) => y(c, 100, 490)),
      y(1698, 100, 490, glass(125, 368)), x(385, 1698, 2090, glass(1725, 2020)));
    east.slice(1).forEach((b, i) => room(String(260 + i * 2), [east[i]!, b, 100, 490], i === 1 ? "office" : "lab", i === 4 ? "left" : "right"));
  } else {
    const offices = (xs: number[], a: number, b: number, start: number) => {
      const doors: PlanOpening[] = [];
      xs.slice(1).forEach((end, i) => {
        const begin = xs[i]!, code = String(start + 2 * i);
        if (i) walls.push(y(begin, a, b));
        doors.push(door(i % 2 ? begin + 27 : end - 27, code));
        room(code, [begin, end, a, b], "office", a === 100 ? "top" : "bottom");
      });
      walls.push(x(a === 100 ? b : a, xs[0]!, xs.at(-1)!, ...doors));
    };
    offices([474, 586, 702, 818, 934, 1050, 1166, 1282, 1398, 1514, 1630, 1746, 1860, 1974, 2090], 100, 255, 364);
    offices([510, 615, 720, 825, 930, 1035, 1140, 1245, 1350, 1455, 1560], 345, 490, 365);
    offices([1725, 1847, 1968, 2090], 345, 490, 389);
    walls.push(y(474, 100, 255), ...[510, 1560, 1725].map((u) => y(u, 345, 490)), x(490, 510, 1560), x(490, 1725, 2090));
    room("360", [350, 465, 100, 245], "lounge", "top");
  }
  f.mark("Gallery", [1040, 550]);
  gallery(f, n);
  return f.finish(slabs, [[165, 1050], [558, 288], [720, 1055], [1060, 540], [1360, 310], [1450, 1050], [1840, 530], [1950, 1060]],
    { canopy: lab ? [] : [atrium] });
}

// The lower level runs out to grade at the north plaza. Its south end stops under the last cross-passage.
function basement() {
  const f = level("B", -4.1, 4.1), { walls, room } = f;
  const slabs: PlanRect[] = [[20, 340, 680, 1425], [340, 1785, 680, 1245], [340, 1785, 100, 680], [1785, 2090, 100, 490]];
  walls.push(...envelope("B", slabs));
  lifts(f);
  walls.push(y(340, 680, 1425, open(980, 1095)), x(971, 20, 340, door(292, "002")), x(1100, 20, 340, door(291, "001")),
    x(1008, 340, 1470, door(419, undefined, 73), door(936), open(980, 1025), door(1125), shut(1190)), x(1008, 1470, 1785, shut(1560)),
    y(490, 780, 1008), x(780, 498, 1785, open(646, 789), door(859), door(1010), door(1350, undefined, 64), door(1510)),
    y(832, 780, 1008, door(955)), y(890, 840, 1008, door(945)), y(980, 780, 1008), y(1090, 780, 1008), y(1280, 780, 1008), y(1470, 780, 1008),
    x(1097, 550, 1070, shut(630), door(974, "023")), y(550, 1097, 1245), y(707, 1097, 1245), y(1070, 1097, 1245),
    x(1150, 1070, 1345, door(1260)), x(1130, 1440, 1570, shut(1509)), y(1570, 1130, 1245));
  room("001", [20, 340, 1100, 1425], "classroom", "top");
  room("002", [20, 340, 680, 971], "classroom", "bottom");
  room("020", [490, 832, 876, 1008], "restroom", "top");
  room("022", [890, 980, 860, 1008], "restroom", "top");
  room("024", [980, 1090, 780, 1008], "lounge", "right");
  room("023", [707, 1070, 1097, 1245], "classroom", "bottom");
  room("029", [1070, 1345, 1150, 1245], "restroom", "bottom");
  // McCormack Lecture Hall, glass transom over the prefunction area and service rooms at the far end.
  walls.push(y(870, 100, 703, door(323, "064"), door(543, "064 north")), y(1620, 100, 703, door(160), door(655)),
    x(703, 870, 1620), x(500, 340, 675, open(562, 656)),
    y(1770, 100, 490, shut(182), shut(352)), x(242, 1770, 2090), x(384, 1770, 2090), x(490, 1785, 2090));
  room("060", [340, 545, 142, 488], "lounge", "bottom");
  f.mark("062 Study", [744, 540]);
  f.mark("064 Active learning", [910, 325]);
  lecture(f);
  return f.finish(slabs, [[168, 1050], [487, 302], [752, 343], [830, 1064], [1035, 278], [1127, 571], [1430, 310], [1420, 975]]);
}

function attic() {
  const f = level("4", 12.45, 3.6);
  // The service loft over the new wing is reached from E2. The separate old roof cavity is closed.
  const slabs: PlanRect[] = [[420, 1780, 200, 490], [420, 640, 490, 780]];
  f.walls.push(...outlineWalls(slabs, 6), y(498, 650, 780), x(650, 498, 640), y(640, 650, 780));
  f.mark("403 Mechanical loft", [670, 360]);
  for (let i = 0; i < 7; i++) {
    const a = 568 + i * 176;
    f.fixtures.push(box([a, a + 120, 236, 307], 0, 1.64, nickel, "solid"), box([a + 3, a + 46, 303, 309], 0.3, 1.1, slate),
      box([a, a + 95, 420, 478], 0, 1.5, bronze, "solid"), box([a, a + 55, 332, 338], 3, 0.06, light, "glow"));
    for (let j = 0; j < 7; j++) f.fixtures.push(box([a + 4, a + 45, 309, 311], 0.42 + j * 0.14, 0.04, nickel));
    f.tubes.push({ from: [a + 67, 275, 1.64], to: [a + 67, 275, 2.8], color: nickel, radius: 0.25 });
  }
  for (const v of [267, 279, 434]) f.tubes.push({ from: [425, v, 2.8], to: [1775, v, 2.8], color: slate, radius: 0.16 });
  return f.finish(slabs, [[517, 570], [706, 360], [1098, 360], [1510, 360]]);
}

const stairs: PlanStair[] = [
  ...["B", "1", "2"].flatMap((from, i): PlanStair[] => [390, 1620].map((a) => ({
    from, to: String(i + 1), up: "bottom", rect: [a, a + 100, 1080, 1233], shape: "switchback",
  }))),
  { from: "B", to: "1", up: "left", shape: "straight", rect: [606, 816, 594, 645], openSteel: guard },
  { from: "1", to: "2", up: "left", shape: "switchback", rect: [1195, 1395, 610, 730], openSteel: guard },
  { from: "2", to: "3", up: "right", shape: "switchback", rect: [1498, 1694, 610, 730], openSteel: guard },
];

export const GARLAND_INTERIOR: InteriorPlan = {
  get backdrop() { return academicView(this); },
  slug: "garland-hall", landmark: "Garland Hall", buildingId: "way/261715432",
  grid: 6.6, elevation: 2600, storey: 3.6,
  frame: { px: [1058, 1245], uw: [-171.5, 124.8], top: "+w", pxPerM: SCALE },
  floors: [basement(), first(), upper(2), upper(3), attic()], stairs,
  elevators: [
    { at: [1393, 1145], car: "E1", faces: "top", floors: ["B", "1", "2", "3"] },
    { at: [498, 706], car: "E2", faces: "left", floors: ["B", "1", "2", "3", "4"] },
  ],
  finish: { floor: [0.64, 0.61, 0.56, 1], wall: cream, ceiling: [0.91, 0.91, 0.89, 1], stair: nickel, rail: slate, door: oak },
  lightRange: 20, lightColor: [1, 0.96, 0.9], glass: { tint: [0.71, 0.88, 0.86], alpha: 0.19 },
};

// The old east facade now faces into the Miller Mixing Bowl. Rows of three dark-framed
// windows sit in brick between the pale structural columns. The light wells span the gallery.
function gallery(f: Level, n: number) {
  const { fixtures, guards, tubes } = f;
  const brick: Color = [0.59, 0.39, 0.30, 1];
  const bays = [705, 845, ...(n === 1 ? [] : [990, 1132]), 1270, 1415, 1552];
  for (const [i,c] of bays.entries()) {
    // Split the brick veneer at the midpoint of each neighbouring bay.
    const lo = i && c - bays[i - 1]! < 150 ? (bays[i - 1]! + c) / 2 : c - 70;
    const hi = i + 1 < bays.length && bays[i + 1]! - c < 150 ? (bays[i + 1]! + c) / 2 : c + 70;
    for (const [a, b, z, h] of [[lo, hi, 0, 0.9], [lo, hi, 2.4, 1.74], [lo, c - 52, 0.9, 1.5], [c + 52, hi, 0.9, 1.5],
      [c - 22, c - 15, 0.9, 1.5], [c + 15, c + 22, 0.9, 1.5]] as const) {
      fixtures.push({ ...box([a, b, 775, 778.3], z, h, brick), brickFace: "top" });
    }
    fixtures.push(box([c - 56, c + 56, 770, 778], 0.81, 0.09, cream));
    for (const d of [-37, 0, 37]) {
      fixtures.push(box([c + d - 15, c + d + 15, 774, 780], 2.37, 0.07, dark));
      for (const side of [-15, 15]) fixtures.push(box([c + d + side - 1, c + d + side + 1, 774, 780], 0.9, 1.5, dark));
    }
  }
  // The recessed bays over the old sash groups have a dark linear return
  // grille, short panel joints and three pin lights on the brick side.
  for (const u of [660, 916, 1120, 1390]) {
    if (n === 3) continue;
    fixtures.push(box([u, u + 111, 541, 545], 3.856, 0.025, slate));
    for (const v of [542, 544]) fixtures.push(box([u, u + 111, v, v + 0.5], 3.848, 0.012, nickel));
    for (let a = 1; a < 5; a++) fixtures.push(box([u + 22*a, u + 22*a + 0.46, 546, 598], 3.837, 0.15, nickel));
  }
  // Framed geometric studies on the solid wall opposite the historic facade.
  // The doors and the glass sidelights lie outside these three stretches.
  for (const [i, u] of [634, 866, 1283].entries()) {
    const ink = [teal, bronze, slate][(i + n) % 3]!;
    fixtures.push(box([u - 27, u + 27, 492, 494], 0.94, 1.42, dark),
      box([u - 26, u + 26, 494, 494.5], 0.97, 1.36, cream));
    for (let j = 0; j < 10; j++) {
      const h = 0.39 + Math.cos(j * 0.61 + i + n) * 0.3, a = u - 20 + j * 4;
      fixtures.push(box([a, a + 3, 494.5, 495], 1.16, h, ink),
        box([a, a + 3, 494.5, 495], 1.19 + h, 0.91 - h, j % 3 ? oak : mint));
    }
  }
  // Board-formed soffits and inset downlights over the gallery walk.
  for (let i = 0; i < 14; i++) {
    const x = 385 + i * 112;
    const depth = n === 3 ? 509 : 518;
    fixtures.push(box([x, x + 2, depth, 599], 3.928, 0.048, nickel));
    for (const dx of [36, 48]) fixtures.push(box([x + dx, x + dx + 4, 585, 589], 3.926, 0.055, light, "glow"));
  }
  for (const u of [917, 1200, 1485, 1623]) tubes.push({ from: [u, 755, 0], to: [u, 755, 4.15], color: cream, radius: 0.24 });
  if (n > 1) {
    const end = n === 2 ? 1190 : 1440;
    guards.push({ ...guard, y: 0, points: [[640, 775], [640, 600], [end, 600], [end, 775]] });
  }
  if (n === 3) {
    for (const u of [660, 916, 1120, 1390]) {
      fixtures.push(box([u, u + 112, 529, 770], 3.87, 0.1, light, "glow"));
      for (const at of [u - 5, u + 55, u + 115]) fixtures.push(box([at - 2, at + 2, 525, 772], 3.71, 0.24, cream));
    }
    fixtures.push(box([645, 1635, 768, 773], 3.84, 0.06, light, "glow"));
  }
  for (let i = 0; i < 9; i++) {
    const u = 405 + 169 * i;
    fixtures.push(box([u, u + 83, 550, 553], 3.72, 0.06, light, "glow"));
  }
  for (let u = 560; u < 1500; u += 117) fixtures.push(box([u, u + 71, 1055, 1059], 3.85, 0.04, light, "glow"));
}

// Two-storey study room with sage swivel chairs, a communal desk and a suspended mobile.
function pavilion(f: Level) {
  const { fixtures, tubes } = f;
  for (const x of [1805, 1948]) {
    for (const [a, b, faces] of [[x - 29, 238, "right"], [x + 29, 238, "left"], [x, 196, "bottom"], [x, 282, "top"]] as const) {
      const dx = Math.sign(a - x) * 10, dy = Math.sign(b - 238) * 10;
      tubes.push({ from: [a, b, 0.03], to: [a, b, 0.09], color: slate, radius: 0.26 },
        { from: [a, b, 0.09], to: [a, b, 0.42], color: nickel, radius: 0.045 },
        { from: [a + dx, b + dy, 0.37], to: [a + dx * 1.4, b + dy * 1.4, 0.87], color: mint, radius: 0.18, endRadius: 0.235 });
      fixtures.push({ ...box([a - 10, a + 10, b - 10, b + 10], 0.34, 0.13, mint), seat: { faces, rise: 0 } });
    }
    tubes.push({ from: [x, 238, 0.04], to: [x, 238, 0.42], color: bronze, radius: 0.1 },
      { from: [x, 238, 0.42], to: [x, 238, 0.46], color: cream, radius: 0.44 });
  }
  for (let i = 0; i < 23; i++) {
    const t = i * 2.4, a = 1890 + Math.sin(t) * (46 + i * 2), b = 235 + Math.cos(t) * (35 + i * 2), h = 5.1 + (i % 6) * 0.29;
    tubes.push({ from: [1890, 235, 8.1], to: [a, b, h], radius: 0.009, color: dark },
      { from: [a, b, h], to: [a + Math.cos(t) * 10, b + Math.sin(t) * 10, h - 0.19], radius: 0.055, endRadius: 0.12, color: light, glow: true });
  }
  // Bench and shared reading table below the overhang alongside the lounge.
  fixtures.push(box([1755, 1908, 468, 485], 0, 0.41, oak, "solid"),
    box([1755, 1908, 478, 485], 0.41, 0.6, oak), box([1755, 1908, 464, 480], 0.41, 0.055, dark),
    box([1759, 1904, 435, 457], 0.705, 0.055, bronze, "solid"));
  for (const u of [1768, 1895]) fixtures.push(box([u, u + 2, 437, 455], 0.015, 0.69, dark));
  for (const u of [1776, 1812, 1848, 1884]) {
    fixtures.push({ ...box([u - 10, u + 10, 463, 478], 0.455, 0.025, dark), seat: { faces: "top", rise: 0, table: { ahead: 0.58, top: 0.76 } } });
  }
  for (let u = 1720; u < 2010; u += 5) fixtures.push(box([u, u + 3, 386, 488], 3.84, 0.13, oak));
  fixtures.push(box([1698, 2090, 382, 385], 3.77, 0.25, cream));
  for (let u = 1750; u < 2070; u += 48) fixtures.push(box([u, u + 33, 401, 404], 3.71, 0.04, light, "glow"));
  f.room("164 Commons", [1624, 1727, 123, 374], "lounge", "left");
}

function lecture(f: Level) {
  const { fixtures, tubes } = f;
  // Twenty eight-seat collaboration tables, paired projection screens, acoustical carpet and linear pendants.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const u = 973 + i * 136, v = 187 + j * 134;
    // Flush power modules, brass sockets, and shared table stationery.
    fixtures.push(box([u - 5, u + 5, v - 2, v + 2], 0.77, 0.018, slate));
    for (const a of [-3, 0, 3]) fixtures.push(box([u + a - 1, u + a + 1, v - 1, v + 1], 0.789, 0.006, nickel));
    if ((i + j) % 2 === 0) fixtures.push(box([u + 10, u + 23, v - 12, v - 3], 0.77, 0.026, teal),
      box([u + 11, u + 22, v - 11, v - 4], 0.797, 0.008, cream),
      box([u + 13, u + 20, v - 6, v - 5.4], 0.805, 0.014, bronze));
    fixtures.push(box([u - 32, u + 32, v - 27, v + 27], 0.717, 0.05, cream, "solid"), box([u - 1, u + 1, v - 27, v + 27], 0.761, 0.008, nickel));
    for (const d of [-1, 1]) {
      fixtures.push(box([u + d * 21 - 2, u + d * 21 + 2, v - 18, v + 18], 0.02, 0.7, slate));
      for (const side of [-1, 1]) for (const end of [false, true]) {
        const a = u + d * (end ? 45 : 16), b = v + side * (end ? 14 : 41);
        const faces = end ? d > 0 ? "left" : "right" : side > 0 ? "top" : "bottom";
        fixtures.push({ ...box([a - 8, a + 8, b - 8, b + 8], 0.4, 0.06, slate), seat: { rise: 0, faces, table: { ahead: 0.52, top: 0.767 } } },
          box([a - 8, a + 8, b - 1, b + 1], 0.05, 0.035, nickel),
          box([a - 1, a + 1, b - 8, b + 8], 0.05, 0.035, nickel),
          box([a - 1, a + 1, b - 1, b + 1], 0.07, 0.34, slate),
          box(end ? [a + d * 8 - 1, a + d * 8 + 1, b - 7, b + 7] : [a - 7, a + 7, b + side * 8 - 1, b + side * 8 + 1], 0.46, 0.43, dark));
        for (const [dx, dy] of [[7, 0], [-7, 0], [0, 7], [0, -7]] as const)
          fixtures.push(box([a + dx - 1, a + dx + 1, b + dy - 1, b + dy + 1], 0, 0.054, dark));
      }
    }
  }
  const welcome = "McCormack Lecture Hall\nActive learning    /    Garland 064\nChoose a table and join your group.";
  const prompt = "A test of attention\nCount the passes in the video.\nWhat else did you notice?";
  for (const u of [973, 1150, 1350, 1515]) {
    fixtures.push(box([u - 72, u + 72, 695, 701], 0.87, 1.76, cream), box([u - 43, u + 43, 690, 696], 1.25, 1.33, dark));
    f.signs.push({ at: [u, 689.5], faces: "top", width: 2.31, height: 1.26, y: 1.28, style: "screen",
      text: u === 1350 || u === 973 ? welcome : prompt });
  }
  for (const v of [254, 414, 562]) {
    fixtures.push(box([1611, 1617, v - 40, v + 40], 1.25, 1.33, dark));
    f.signs.push({ at: [1610.5, v], faces: "left", width: 2.15, height: 1.26, y: 1.28, style: "screen",
      text: v === 414 ? welcome : prompt });
  }
  // Keep the soffit and pendants out of the open stair to the atrium.
  for (let v = 113; v < 690; v += 5) {
    const start = v + 3.5 >= 594 && v <= 645 ? 819 : v < 500 ? 348 : 670;
    fixtures.push(box([start, 1617, v, v + 3.5], 3.8, 0.12, oak));
  }
  for (const u of [420, 534, 642])
    for (const v of [135, 255, 375]) fixtures.push(box([u, u + 3, v, v + 86], 3.74, 0.065, light, "glow"));
  fixtures.push(box([842, 846, 499, 583], 3.68, 0.06, light, "glow"));
  for (let u = 735; u < 1610; u += 110) for (let v = 131; v < 622; v += 115) {
    if (u <= 816 && v + 100 >= 594) continue;
    fixtures.push(box([u, u + 3, v, v + 85], 3.68, 0.06, light, "glow"));
    tubes.push({ from: [u, v + 100, 3.82], to: [u, v + 100, 3.45], color: dark, radius: 0.045, endRadius: 0.14 });
  }
  // The glass-railed ramp descends alongside the concrete seat with inset wood pads.
  fixtures.push(box([545, 683, 150, 218], 0, 0.98, nickel, "platform"),
    { ...box([545, 606, 218, 491], 0, 0.98, nickel), uphill: "top" },
    { ...box([606, 683, 218, 286], 0, 0.98, nickel), uphill: "top" },
    box([684, 707, 260, 488], 0, 0.4, nickel, "solid"));
  for (let i = 0; i < 6; i++) {
    const v = 259 + i * 38;
    fixtures.push({ ...box([683, 708, v, v + 30], 0.4, 0.05, oak), seat: { faces: "right", rise: 0 } });
  }
  for (const u of [545, 606]) {
    f.beams.push({ from: [u, 218, 1.98], to: [u, 490, 1], size: [0.05, 0.05], color: nickel });
    for (let j = 0; j < 12; j++) {
      fixtures.push(box([u - 0.55, u + 0.55, 218 + j * 22.66, 240 + j * 22.66], 0.94 - j * 0.081, 1.02, mint, "glass"));
    }
  }
}
