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
const loungeVoid: PlanRect = [1872, 2090, 100, 474];
// Center each triplet between the actual office partitions. The narrow eastern
// lights on the gable flank the three central sashes.
const pavilionWindows = [765, 913, 1211, 1353];
const sash = (c: number, half = 14): PlanOpening => ({ a: c - half, b: c + half, kind: "window" });

function envelope(id: string, footprint: PlanRect[]): PlanWall[] {
  const gaps: OutlineGap[] = [];
  const row = (dir: "x" | "y", at: number, openings: PlanOpening[]) => {
    gaps.push(...openings.map((o) => ({ ...o, dir, at })));
  };
  row("y", 20, brickWindows(pavilionWindows));
  row("y", 2090, brickWindows(id === "1" ? [765, 900, 1211, 1353] : pavilionWindows));
  row("x", 1425, brickWindows([100, 254, 1865, 2010]));
  row("x", 680, [sash(65), sash(125), sash(197), sash(234), sash(291), sash(2047)]);
  // Glazed north lobby and recessed joint. Keep the joint above the garden
  // terrace transparent on both gallery levels, even without a campus view.
  row("y", 340, id === "B" ? [glass(106, 498), glass(505, 536), glass(620, 673)] :
    [glass(106, 481), glass(498, 673)]);
  if (id !== "B") row("y", 2010, id === "1" ? [glass(574, 673)] : [glass(498, 673)]);
  if (id === "1") {
    gaps.push(exit("x", 1245, 1058, 86, "Library Lawn"), exit("y", 2090, 1022, 72, "South lawn"), exit("y", 2010, 539, 62, "Garden terrace"));
  }
  if (id === "B") {
    gaps.push(exit("y", 340, 578, 76, "North plaza"), exit("x", 100, 450, 42, "Rock garden"), exit("x", 100, 1728, 40, "Service court"));
    row("x", 100, [glass(347, 425), glass(476, 849), glass(861, 1580)]);
    row("x", 1245, brickWindows([758, 903]));
  } else {
    // The rooms change width between levels. Align the reveals with masonry,
    // leaving room for each intersecting partition and its dark casing.
    const lawn = id === "1" ? [619, 749, 900, 1179, 1289, 1508]
      : [608, 720, 836, 957, 1067, 1181, 1290, 1508];
    for (const c of lawn) row("x", 1245, [-33, 0, 33].map(d => sash(c + d, 13)));
    row("x", 100, [glass(347, 422)]);
    // Red panel wing, two singles and eight paired bays between the end piers.
    for (const c of [532, 644, 760, 876, 992, 1108, 1224, 1340, 1456, 1572]) {
      row("x", 100, [1108, 1572].includes(c) ? [sash(id === "1" && c === 1108 ? 1124 : c)] : [sash(c - 19), sash(c + 19)]);
    }
    // The two-storey study has a triplet facing east and two facing south.
    // The offices above it have the same arrangement with proper sills.
    const slots = (c: number) => [-33, 0, 33].map(offset =>
      id === "3" ? sash(c + offset, 12) : glass(c + offset - 11, c + offset + 11));
    row("x", 100, slots(1920));
    row("y", 2090, [...slots(192), ...slots(397)]);
  }
  return outlineWalls(footprint, 10, gaps).map((wall) => ({
    ...wall,
    // Continue each return as a single wall through the office, flush with the exterior masonry.
    from: wall.dir === "x" && wall.from === 2010 && wall.at === 680 && id !== "B" ? 1785
      : wall.dir === "x" && wall.from === 2010 && wall.at === 490 && id === "3" ? 1725 : wall.from,
    openings: wall.openings?.map(o => {
      if (o.kind === "window") return { ...o, head: wall.dir === "x" && wall.at === 100 ? 3.64 : 3.24 };
      if (o.kind === "exit" && o.name !== "Library Lawn" && o.name !== "South lawn")
        return { ...o, glazed: true, rise: o.name === "Service court" ? 1.54 : 0 };
      return o;
    }),
  }));
}

function level(id: string, elevation: number, height: number) {
  const walls: PlanWall[] = [], rooms: PlanRoom[] = [], fixtures: PlanFixture[] = [], tubes: PlanTube[] = [];
  const signs: PlanSign[] = [], guards: PlanGuard[] = [], beams: PlanBeam[] = [], furniture: AcademicRoom[] = [];
  const mark = (name: string, at: PlanPoint) => rooms.push({ name, at });
  const room = (name: string, rect: PlanRect, kind: AcademicRoom["kind"], front: Side) => {
    mark(name, [(rect[0] + rect[1]) / 2, (rect[2] + rect[3]) / 2]);
    furniture.push({ name, rect, kind, front, aisle: kind === "lab" ? 1.17 : 0.98,
      lectern: name === "101" || name === "001" || name === "023" ? "left" : "right" });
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

const pair = (at: number, into: Side, width = 68): PlanOpening =>
  ({ ...door(at, undefined, width), hinge: "both", into });
const leaf = (at: number, into: Side, hinge: "a" | "b" = "a"): PlanOpening =>
  ({ ...door(at), hinge, into });

// The fire doors split the spine at the two stair lobbies. The upper hall
// is narrower and the two short links to the gallery are correspondingly longer.
function crossHall(f: Level, lower: boolean) {
  const t = lower ? 1008 : 1024, b = lower ? 1121 : 1100;
  const west = lower ? 584 : 578, east = lower ? 1534 : 1529;
  for (const at of [west, east]) f.walls.push(y(at, t, b, pair(1060, at === west ? "left" : "right", 65)));
  for (const u of [416, 1693]) {
    f.fixtures.push(box([u - 12, u + 12, 859, 901], 3.876, 0.115, cream),
      box([u - 10, u + 10, 861, 899], 3.86, 0.022, light, "glow"));
  }
  for (const at of [west, east]) f.fixtures.push(box([at - 14, at + 14, 1054, 1065], 3.86, 0.13, light, "glow"));
}

function first() {
  const f = level("1", 0, 4.15), { walls, room, mark } = f;
  const slabs = [...old, ...wing];
  walls.push(...envelope("1", slabs));
  lifts(f);
  crossHall(f, true);
  // The two end stairs and vestibule face one long hall. The electrical rooms remain closed.
  walls.push(y(340, 680, 1245, door(829, "102"), door(1048, "101")), x(1005, 20, 340),
    x(1008, 340, 998, pair(420, "bottom", 67), open(648, 836)), x(1008, 1110, 1785, shut(1230), open(1264, 1340), pair(1698, "bottom")),
    y(990, 1095, 1245), y(1125, 1095, 1245), x(1095, 990, 1125, pair(1058, "bottom", 75)),
    x(1121, 550, 990, door(664, "123"), door(716, "125"), door(885, "127")),
    y(1345, 1121, 1145), x(1121, 1125, 1345, door(1155, "131"), door(1310, "133")),
    ...[550, 688, 810, 1234].map((at) => y(at, 1121, 1245)),
    y(1575, 1100, 1245), x(1100, 1440, 1575, shut(1472)), y(1440, 1100, 1145),
    x(780, 490, 937, ...brickWindows([564, 705, 845])), x(780, 1188, 1640, ...brickWindows([1270, 1415, 1552])),
    y(490, 780, 1008), y(648, 780, 930), y(768, 780, 930), y(836, 904, 930),
    x(930, 648, 836, shut(735), shut(811)), x(904, 836, 930), y(930, 780, 1008),
    y(648, 930, 1008, door(977)), y(836, 930, 1008, door(967)),
    y(1188, 780, 1008), y(1352, 780, 1008), x(944, 1188, 1352, leaf(1288, "bottom")),
    y(1640, 780, 1008, door(818, "134")), y(1785, 680, 1245, leaf(861, "right", "b")));
  room("101", [20, 340, 1005, 1425], "classroom", "top");
  room("102", [20, 340, 680, 1005], "classroom", "bottom");
  room("120", [490, 625, 780, 1008], "restroom", "left");
  room("126", [836, 930, 904, 1008], "restroom", "right");
  room("132", [1188, 1352, 805, 944], "restroom", "right");
  walls.push(y(1264, 944, 1008));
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
    y(1097, 100, 490), y(1615, 100, 490), x(490, 1615, 2010, pair(1688, "top", 64), leaf(1945, "top")),
    y(1855, 490, 680, pair(600, "right", 70)));
  room("160", [452, 1097, 100, 490], "classroom", "right");
  room("162", [1097, 1615, 100, 490], "classroom", "left");
  mark("164 Study", [1795, 388]);
  for (const u of [1058, 1932, 1885]) {
    const z = u === 1058 ? 1160 : u === 1932 ? 588 : 1082;
    f.fixtures.push(box([u - 12, u + 12, z - 12, z + 12], 3.84, 0.14, light, "glow"));
  }
  pavilion(f);
  gallery(f, 1);
  return f.finish(slabs, [[164, 1050], [608, 286], [740, 1055], [1060, 665], [1350, 291], [1470, 1050], [1870, 340], [1930, 1060]], { openAbove: [atrium, loungeVoid] });
}

// Both end pavilions have a T-shaped passage. A pair of offices opens
// on the short arm. The last two offices wrap around the blind end.
function suites(f: Level, n: number) {
  for (const south of [false, true]) {
    const at = (u: number) => south ? 2110 - u : u;
    const row = (v: number, a: number, b: number, ...openings: PlanOpening[]) =>
      x(v, Math.min(at(a), at(b)), Math.max(at(a), at(b)), ...openings);
    const outer = south ? 325 : 340, base = n * 100 + (south ? 40 : 0);
    const label = (i: number) => String(base + i);
    const cell = (i: number, a: number, b: number, t: number, z: number) => {
      const side = i === 10 ? "top" : (i === 1 || i >= 5) === south ? "right" : "left";
      f.room(label(i), [Math.min(at(a), at(b)), Math.max(at(a), at(b)), t, z], "office", side);
    };
    const cross = south ? 892 : 886;
    f.walls.push(y(at(164), 680, 798), row(798, 143, 216, door(at(187), label(10))),
      y(at(216), 798, 826), row(826, 216, outer), row(cross, 205, outer),
      y(at(outer), 680, 1008, leaf(857, south ? "right" : "left"), door(923, label(1))),
      y(at(outer), 1008, 1245), row(1344, 143, 205), y(at(164), 1344, 1425),
      y(at(143), 798, 1344, ...[834, 883, 1024, 1259, 1309].map((v, i) => door(v, label(9 - i), 36))),
      y(at(205), cross, 1344, ...[south ? 1117 : 1039, 1259, 1309].map((v, i) => door(v, label(2 + i), 36))));
    for (const v of [857, 1002, 1142, 1284]) f.walls.push(row(v, 20, 143));
    for (const v of [1018, 1142, 1284]) f.walls.push(row(v, 205, outer));
    const bays = [680, 857, 1002, 1142, 1284, 1425];
    const inner = [cross, 1018, 1142, 1284, 1425];
    cell(10, 164, outer, 680, 798);
    for (let i = 0; i < 4; i++) {
      cell(i + 1, 205, outer, inner[i]!, inner[i + 1]!);
      cell(9 - i, 20, 143, bays[i]!, bays[i + 1]!);
    }
    cell(5, 20, 143, 1284, 1425);
    for (const z of [869, 1033, 1215, 1322]) {
      const u = at(174);
      f.fixtures.push(box([u - 7, u + 7, z - 14, z + 14], 3.86, 0.12, light, "glow"));
    }
  }
}

// All three public storeys preserve the historic facade inside the new atrium.
function upper(n: 2 | 3) {
  const lab = n === 2, f = level(String(n), lab ? 4.15 : 8.3, 4.15), { walls, room } = f;
  const edge = lab ? 1242 : 1424;
  const slabs: PlanRect[] = [[20, 340, 680, 1425], [1785, 2090, 680, 1425], [340, 1785, 780, 1245],
    [340, 640, 600, 780], [edge, 1785, 600, 780], [1785, 2010, 600, 680],
    [340, 2010, 490, 600], [340, lab ? 1872 : 2090, 100, 490]];
  if (lab) slabs.push([1872, 2090, 474, 490]);
  walls.push(...envelope(String(n), [...old, ...wing]));
  lifts(f);
  suites(f, n);
  crossHall(f, false);
  const label = (suffix: number) => String(n * 100 + suffix);
  walls.push(x(780, 490, 1640, ...brickWindows([564, 705, 845, 990, 1132, 1270, 1415, 1552])),
    x(1024, 340, 1785, pair(414, "bottom"), open(666, 730), door(844, label(26)), door(lab ? 987 : 1128, label(28)), open(1267, 1309), pair(1693, "bottom")),
    y(490, 780, 1024), y(580, 910, 1024, leaf(961, "left")), x(910, 490, 645, leaf(612, "top")), y(645, 780, 910),
    x(928, 645, 768, shut(738)), y(768, 780, 1024), y(lab ? 904 : 911, 780, 1024),
    y(1188, 780, 1024), y(1352, 780, 1024), x(928, 1188, 1352, leaf(1287, "bottom")), y(1640, 780, 1024, door(816, label(34))),
    y(1575, 1100, 1245), x(1100, 1440, 1575, shut(1472)), y(1440, 1100, 1145));
  if (lab) {
    walls.push(y(1054, 780, 896), x(896, 1054, 1188, door(1120, "228A")));
    room("228A", [1054, 1188, 780, 896], "office", "top");
  }
  room(label(20), [490, 580, 910, 1008], "restroom", "left");
  room(label(22), [490, 631, 780, 910], "restroom", "left");
  room(label(26), [768, lab ? 904 : 911, 780, 1008], lab ? "office" : "lab", lab ? "top" : "right");
  room(label(28), [lab ? 904 : 911, lab ? 1054 : 1188, 780, 1008], lab ? "office" : "lab", lab ? "top" : "left");
  room(label(32), [1188, 1330, 794, 928], "restroom", "left");
  room(label(34), [1352, 1640, 780, 1008], "seminar", "left");
  const bays = lab ? [550, 666, 777, 895, 1009, 1126, 1235, 1345] : [550, 666, 777, 895, 1126, 1235, 1345];
  const doors: PlanOpening[] = [];
  bays.slice(1).forEach((b, i) => {
    const a = bays[i]!, code = label(21 + i * 2 + (!lab && i >= 4 ? 2 : 0));
    walls.push(y(a, 1100, 1245));
    doors.push(door(i === 0 || i === 1 || i === 3 && lab || code.endsWith("31") ? b - 25 : a + 25, code));
    room(code, [a, b, 1100, 1245], !lab && i === 3 ? "lab" : "office", !lab && i === 3 ? "right" : "bottom");
  });
  walls.push(x(1100, 550, 1345, ...doors), y(1345, 1100, 1145));
  if (lab) {
    const east = [340, 692, 816, 1158, 1505, 1872];
    // The final lab wraps west round the open study lounge.
    walls.push(x(490, 340, 1872, door(401, "260"), open(697, 750), open(1509, 1599)),
      y(692, 100, 490, door(145, "260 / 262")), y(816, 100, 490, door(145, "262 / 264"), door(471, "264", 34)),
      y(1158, 100, 490), y(1505, 100, 490, door(464, "266", 42)),
      x(435, 692, 816, door(724, "262")), x(438, 1505, 1606, door(1553, "268")),
      y(1606, 438, 490), y(1872, 100, 490, glass(125, 462)), x(474, 1872, 2090, glass(1880, 2020)));
    east.slice(1).forEach((b, i) => room(String(260 + i * 2), [east[i]!, b, 100, i === 1 ? 435 : i === 4 ? 438 : 490], i === 1 ? "office" : "lab", i >= 3 ? "left" : "right"));
  } else {
    const offices = (xs: number[], a: number, b: number, start: number) => {
      const doors: PlanOpening[] = [];
      xs.slice(1).forEach((end, i) => {
        const begin = xs[i]!, code = String(start + 2 * i);
        if (i) walls.push(y(begin, a, b));
        doors.push(door(code === "393" ? begin + 26 : i % 2 ? begin + 27 : end - 27, code));
        room(code, [begin, end, a, b], "office", a === 100 ? "top" : "bottom");
      });
      walls.push(x(a === 100 ? b : a, xs[0]!, xs.at(-1)!, ...doors));
    };
    offices([474, 586, 702, 818, 934, 1050, 1166, 1282, 1398, 1514, 1630, 1746, 1860, 1974, 2090], 100, 255, 364);
    offices([510, 615, 720, 825, 930, 1035, 1140, 1190, 1295, 1398, 1502, 1605], 355, 490, 365);
    offices([1725, 1847, 1968, 2090], 345, 490, 389);
    walls.push(y(474, 100, 255), ...[510, 1605, 1677, 1725].map((u) => y(u, 330, 490)),
      x(330, 1605, 1677, pair(1641, "top", 60)), x(417, 1605, 1677), x(490, 510, 1677),
      y(462, 267, 490, leaf(467, "left", "b")), x(267, 462, 510), y(510, 267, 330), x(490, 462, 510));
    f.mark("387", [1641, 366]);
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
  // The west link skirts the lift and leads to the rear of the lecture
  // room. The store and the small anterooms do not connect the two corridors.
  walls.push(y(340, 680, 1245, open(1016, 1095)), x(971, 20, 340, door(292, "002")), x(1100, 20, 340, door(291, "001")),
    x(1008, 340, 1136, pair(419, "top", 73), pair(555, "top", 79), leaf(909, "top"), leaf(1042, "top")),
    x(1008, 1136, 1785, shut(1190), door(1310, "032"), shut(1560)),
    y(480, 801, 1008), x(778, 870, 1785, pair(1327, "bottom", 64), door(1490, "034")),
    x(801, 480, 870), y(814, 801, 930), x(930, 480, 870, leaf(530, "top"), leaf(735, "top")),
    y(870, 778, 1008), x(801, 870, 966), y(966, 778, 1008), x(847, 966, 1074, shut(1041)),
    y(1074, 778, 1008), y(1136, 778, 1008), y(1272, 778, 1008), y(1456, 778, 1008),
    x(915, 1136, 1272), x(1097, 550, 1060, shut(630), door(990, "023")), y(550, 1097, 1245), y(695, 1097, 1245), y(1060, 1097, 1245),
    x(1076, 1060, 1345, leaf(1094, "bottom")), x(1097, 1440, 1570, shut(1509)), y(1570, 1097, 1245));
  room("001", [20, 340, 1100, 1425], "classroom", "top");
  room("002", [20, 340, 680, 971], "classroom", "bottom");
  room("020", [480, 814, 802, 896], "restroom", "top");
  room("022", [870, 966, 801, 942], "restroom", "top");
  room("024", [966, 1074, 877, 978], "office", "left");
  room("023", [695, 1060, 1097, 1245], "classroom", "top");
  room("029", [1060, 1345, 1106, 1245], "restroom", "bottom");
  // McCormack Lecture Hall, glass transom over the prefunction area and service rooms at the far end.
  // Recessed classroom entries, a return to the court and its service rooms.
  walls.push({ ...y(855, 100, 710, door(292, "064"), door(553, "064 north")), height: 2.42 }, y(1610, 100, 710, door(156), door(666)),
    x(710, 855, 1694), x(588, 405, 578, pair(435, "bottom", 49)),
    y(855, 710, 778, leaf(749, "right")), y(1694, 100, 237), y(1694, 310, 710, shut(350), leaf(591,"left")),
    x(310, 1610, 1904, open(1700,1754)), x(375, 1610, 1694, shut(1646)), x(506, 1610, 1694),
    y(1760, 100, 242), y(1760, 310, 710, shut(357), shut(563)), x(242, 1760, 2090, shut(1794)),
    y(1904, 242, 490, shut(270)), x(490, 1785, 2090));
  room("060", [340, 465, 172, 489], "lounge", "bottom");
  f.mark("062 Study", [744, 540]);
  f.mark("064 Active learning", [910, 325]);
  room("032", [1272, 1456, 778, 1008], "office", "right");
  room("034", [1456, 1785, 816, 1008], "seminar", "right");
  // The stalls back onto the two short returns in the washroom. Keep the
  // cross aisle between the sinks and doors clear all the way along.
  for (const u of [571, 610, 649, 688, 761]) {
    f.fixtures.push(box([u,u+2,874,928],0.19,1.76,nickel,"solid"),
      box([u+10,u+28,897,922],0,0.42,cream,"solid"),
      box([u+2,u+36,874,876],0.19,1.73,slate),
      box([u+5,u+8,872,874],1,0.05,nickel));
  }
  // The stalls in 029 stop short of the entrance at the west end.
  for (const u of [1142, 1182, 1222, 1262, 1302]) {
    f.fixtures.push(box([u, u+2, 1079, 1137], 0.19, 1.74, nickel, "solid"),
      box([u+11, u+30, 1088, 1113], 0, 0.42, cream, "solid"), box([u+10, u+31, 1080, 1089], 0.41, 0.4, cream),
      box([u+3, u+37, 1135, 1137], 0.19, 1.71, slate), box([u+8, u+11, 1137, 1139], 1, 0.055, nickel));
  }
  // The solid back of E2 faces the bend to the atrium stair and study ramp.
  f.fixtures.push(box([642,646,674,756],0.92,1.22,slate));
  f.signs.push({ at: [646.4,715], faces: "right", width: 2.19, height: 1.13, y: 0.96, style: "screen",
    text: "Garland Hall    /    B\n060   Study      064   Lecture hall\nE2   Elevator     1   Atrium upstairs" });
  // AV store and equipment rack between the lecture room and service corridor.
  f.fixtures.push(box([1616,1660,512,533],0,1.95,slate,"solid"),
    box([1662,1688,514,534],0,0.9,nickel,"solid"), box([1656,1677,571,625],3.8,0.12,light,"glow"));
  for (let h = 0.25; h < 1.9; h += 0.24)
    f.fixtures.push(box([1618,1658,533,535],h,0.2,dark), box([1621,1634,535,536],h+0.07,0.04,mint));
  lecture(f);
  splitLevels(f);
  return f.finish(slabs, [[168, 1050], [487, 302], [752, 343], [830, 1064], [1035, 278], [1127, 571], [1430, 310], [1420, 975]]);
}

function attic() {
  const f = level("4", 12.45, 3.6);
  // The mechanical loft has a narrow return to E2 and a straight service stair near 360.
  const slabs: PlanRect[] = [[412, 1754, 210, 466], [412, 498, 466, 760], [498, 640, 650, 760]];
  f.walls.push(...outlineWalls(slabs, 6), y(498, 650, 760));
  f.mark("403 Mechanical loft", [670, 360]);
  for (let i = 0; i < 7; i++) {
    const a = 568 + i * 174;
    f.fixtures.push(box([a, a + 120, 236, 307], 0, 1.64, nickel, "solid"), box([a + 3, a + 46, 303, 309], 0.3, 1.1, slate),
      box([a, a + 95, 407, 460], 0, 1.5, bronze, "solid"), box([a, a + 55, 332, 338], 3, 0.06, light, "glow"));
    for (let j = 0; j < 7; j++) f.fixtures.push({ ...box([a + 4, a + 45, 309, 311], 0.42 + j * 0.14, 0.04, nickel), trimAlong: "x" });
    f.tubes.push({ from: [a + 67, 275, 1.64], to: [a + 67, 275, 2.8], color: nickel, radius: 0.25 });
  }
  for (const v of [267, 279, 434]) f.tubes.push({ from: [425, v, 2.8], to: [1749, v, 2.8], color: slate, radius: 0.16 });
  f.fixtures.push(box([433, 467, 533, 541], 3.1, 0.09, light, "glow"));
  return f.finish(slabs, [[452, 570], [706, 360], [1098, 360], [1510, 360]], {
    areas: [{ rect: [412, 1754, 210, 466], ceiling: { kind: "tile", long: true } }],
  });
}

const lobbyFlight: PlanRect = [614, 824, 594, 645];
const stairs: PlanStair[] = [
  ...["B", "1", "2"].flatMap((from, i): PlanStair[] => [390, 1620].map((a) => ({
    from, to: String(i + 1), up: "bottom", rect: [a, a + 100, 1080, 1233], shape: "switchback",
  }))),
  { from: "B", to: "1", up: "left", shape: "straight", rect: lobbyFlight, openSteel: guard },
  { from: "1", to: "2", up: "left", shape: "switchback", rect: [1246, 1398, 612, 738], openSteel: guard },
  { from: "2", to: "3", up: "left", shape: "switchback", rect: [1428, 1605, 612, 738], openSteel: guard },
  { from: "3", to: "4", up: "top", shape: "straight", rect: [465, 507, 273, 455] },
];

export const GARLAND_INTERIOR: InteriorPlan = {
  get backdrop() { return academicView(this); },
  windowPanelsByWidth: true,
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
      fixtures.push({ ...box([c + d - 15, c + d + 15, 774, 780], 2.37, 0.07, dark), trimAlong: "x" });
      for (const side of [-15, 15]) fixtures.push({ ...box([c + d + side - 1, c + d + side + 1, 774, 780], 0.9, 1.5, dark), trimAlong: "x" });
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
      fixtures.push({ ...box([a, a + 3, 494.5, 495], 1.16, h, ink), trimAlong: "x" },
        { ...box([a, a + 3, 494.5, 495], 1.19 + h, 0.91 - h, j % 3 ? oak : mint), trimAlong: "x" });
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
    const end = n === 2 ? 1242 : 1424;
    guards.push({ ...guard, y: 0, points: [[640, 775], [640, 600], [end, 600], [end, 775]] });
  }
  if (n === 3) {
    for (const u of [660, 916, 1120, 1390]) {
      fixtures.push(box([u, u + 112, 529, 770], 3.94, 0.04, light, "glow"));
      for (const a of [u - 7, u + 114]) {
        fixtures.push(box([a, a + 5, 526, 772], 3.58, 0.36, cream));
        for (const z of [570, 666, 745]) fixtures.push(box([a + 1, a + 4, z - 2, z + 2], 3.568, 0.015, light, "glow"));
      }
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
    const t = i * 2.4, a = 1976 + Math.sin(t) * (46 + i * 2), b = 235 + Math.cos(t) * (35 + i * 2), h = 5.1 + (i % 6) * 0.29;
    tubes.push({ from: [1976, 235, 8.1], to: [a, b, h], radius: 0.009, color: dark },
      { from: [a, b, h], to: [a + Math.cos(t) * 10, b + Math.sin(t) * 10, h - 0.19], radius: 0.055, endRadius: 0.12, color: light, glow: true });
  }
  // Bench and shared reading table below the overhang alongside the lounge.
  fixtures.push(box([1755, 1908, 468, 485], 0, 0.41, oak, "solid"),
    box([1755, 1908, 478, 485], 0.41, 0.6, oak), box([1755, 1908, 464, 480], 0.41, 0.055, dark),
    box([1759, 1904, 435, 457], 0.705, 0.055, bronze, "solid"));
  for (const u of [1768, 1895]) fixtures.push(box([u, u + 2, 437, 455], 0.015, 0.69, dark));
  for (const u of [1776, 1812, 1848, 1884]) {
    fixtures.push(box([u - 8, u + 8, 417, 419], 0.03, 0.04, bronze),
      box([u - 1, u + 1, 417, 419], 0.07, 0.34, nickel),
      { ...box([u - 8, u + 8, 410, 426], 0.41, 0.055, mint), seat: { faces: "bottom", rise: 0, table: { ahead: 0.78, top: 0.76 } } });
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
          // Both exposed sides of the steel feet and the post are enough
          // below the seat. The dark pads finish the ends of each runner.
          { ...box([a - 8, a + 8, b - 1, b + 1], 0.04, 0.044, nickel), trimAlong: "x" },
          { ...box([a - 1, a + 1, b - 8, b + 8], 0.04, 0.044, nickel), trimAlong: "y" },
          box([a - 1, a + 1, b - 1, b + 1], 0.07, 0.34, slate),
          { ...box(end ? [a + d * 8 - 1, a + d * 8 + 1, b - 7, b + 7] : [a - 7, a + 7, b + side * 8 - 1, b + side * 8 + 1], 0.46, 0.43, dark),
            trimAlong: end ? "y" : "x" });
        for (const sign of [-1, 1]) {
          const u = end ? a + 7 * sign : a, v = end ? b : b + 7 * sign;
          fixtures.push({ ...box([u-1,u+1,v-1,v+1],0,0.054,dark),trimAlong:end ? "x" : "y" });
        }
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
    fixtures.push(box([1601, 1607, v - 40, v + 40], 1.25, 1.33, dark));
    f.signs.push({ at: [1600.5, v], faces: "left", width: 2.15, height: 1.26, y: 1.28, style: "screen",
      text: v === 414 ? welcome : prompt });
  }
  // Keep the soffit and pendants out of the open stair to the atrium.
  for (let v = 113; v < 690; v += 6) {
    const start = v + 4.5 >= lobbyFlight[2] && v <= lobbyFlight[3] ? lobbyFlight[1] + 3 : v < 500 ? 348 : 670;
    fixtures.push(box([start, 1609, v, v + 4.5], 3.8, 0.12, oak));
  }
  for (const u of [420, 534, 642])
    for (const v of [135, 255, 375]) fixtures.push(box([u, u + 3, v, v + 86], 3.74, 0.065, light, "glow"));
  fixtures.push(box([842, 846, 499, 583], 3.68, 0.06, light, "glow"));
  for (let u = 735; u < 1610; u += 110) for (let v = 131; v < 622; v += 115) {
    if (u <= lobbyFlight[1] && v + 100 >= lobbyFlight[2]) continue;
    fixtures.push(box([u, u + 3, v, v + 85], 3.68, 0.06, light, "glow"));
    tubes.push({ from: [u, v + 100, 3.82], to: [u, v + 100, 3.45], color: dark, radius: 0.045, endRadius: 0.14 });
  }
  // The lecture hall's high glass band sits on the opaque partition.
  fixtures.push(box([854,856,105,707],2.42,1.38,mint,"glass"));
  for (const v of [105, 159, 215, 270, 314, 368, 422, 476, 531, 575, 640, 707])
    fixtures.push(box([852,858,v-1,v+1],2.42,1.38,dark));
  fixtures.push(box([852,858,105,707],2.39,0.06,dark));
  // Board joints and perimeter speakers.
  for (let u = 884; u < 1600; u += 47)
    fixtures.push(box([u,u+0.6,706,709], 0.12, 3.64, nickel));
  for (const u of [906, 1251, 1550]) fixtures.push(box([u-5,u+5,696,708], 3.05, 0.42, dark));
}

// The lower level has several changes of grade within the same storey.
// A continuous walking surface lies just beneath the nosings of each run.
function splitLevels(f: Level) {
  const { fixtures, beams } = f;
  function steps(rect: PlanRect, up: Side, base: number, rise: number, count: number) {
    const [l,r,t,b] = rect, horizontal = up === "left" || up === "right";
    const start = up === "left" ? r : up === "right" ? l : up === "top" ? b : t;
    const end = up === "left" ? l : up === "right" ? r : up === "top" ? t : b;
    const point = (v: number, side: number, h: number) => horizontal ? [v,side,h] as const : [side,v,h] as const;
    const piece = (a: number, z: number): PlanRect => horizontal ?
      [Math.min(a,z),Math.max(a,z),t,b] : [l,r,Math.min(a,z),Math.max(a,z)];
    fixtures.push({ ...box(rect,base,rise,nickel), uphill: up });
    for (let i=0; i<count; i++) {
      const a=start+(end-start)*i/count, z=start+(end-start)*(i+1)/count, h=rise*(i+1)/count;
      fixtures.push(box(piece(a,z),base,h,nickel), box(piece(a,a+(z-a)*0.14),base+h,0.01,dark));
    }
    for (const side of horizontal ? [t+1,b-1] : [l+1,r-1]) {
      beams.push({ from: point(start,side,base+0.96), to: point(end,side,base+rise+0.96), size:[0.06,0.06],color:bronze });
      for (let j=0; j<=count; j++) {
        const at=start+(end-start)*j/count, h=base+rise*j/count;
        beams.push({from:point(at,side,h),to:point(at,side,h+0.96),size:[0.035,0.035],color:bronze});
      }
    }
  }
  steps([631,688,136,236],"left",0,0.9,5);
  steps([570,630,514,580],"left",0,0.9,5);
  // The upper walk connects the two stair heads. The parallel ramp reaches it
  // from the clear area in front of 062. Neither end runs into a platform.
  fixtures.push(box([466,631,119,237],0,0.9,nickel,"platform"),
    box([466,570,237,582],0,0.9,nickel,"platform"),
    { ...box([570,631,237,456],0,0.9,nickel), uphill:"top" });
  // Frosted glass and continuous cap rails, with a lower brushed-steel grip.
  for (const [u,start,end,low] of [[466,119,582,0.9],[570,237,512,0.9],[631,237,456,0]] as const) {
    const span = end - start, panels = Math.ceil(span / 43);
    const grade = (v: number) => 0.9 + (low - 0.9) * (v - start) / span;
    for (const [offset, width, color] of [[1.04,0.06,bronze],[0.84,0.035,nickel]] as const) {
      const x = u + (offset === 1.04 ? 0 : u === 466 ? 4 : -4);
      beams.push({from:[x,start,0.9+offset],to:[x,end,low+offset],size:[width,width],color});
    }
    for (let j=0;j<panels;j++) {
      const v=start+span*j/panels, next=start+span*(j+1)/panels;
      beams.push({from:[u,v,grade(v)+0.52],to:[u,next,grade(next)+0.52],size:[0.033,1.03],color:mint,glass:true});
      fixtures.push(box([u-1,u+1,v-1,v+1],grade(v),1.04,nickel));
    }
  }
  // The curb closes the exposed side beneath the sloping glass.
  beams.push({from:[631,237,0.42],to:[631,456,-0.48],size:[0.065,0.98],color:nickel});
  fixtures.push(box([467,630,119,121],0.9,1.03,mint,"glass"),
    box([466,631,119,121],1.93,0.055,bronze), box([661,688,246,450],0,0.4,nickel,"solid"),
    box([661,689,246,450],0.01,0.075,dark));
  for (let i=0;i<6;i++) {
    const v=250+i*33;
    fixtures.push({ ...box([660,689,v,v+26],0.4,0.055,oak),seat:{faces:"right",rise:0} },
      box([686,689,v,v+26],0.3,0.11,oak));
  }
  steps([964,1044,718,773],"right",0,1.05,7);
  fixtures.push(box([1044,1101,717,774],0,1.05,nickel,"platform"),
    {...box([1101,1288,717,774],0,1.05,nickel),uphill:"left"});
  fixtures.push({ ...box([1700,1755,303,397],0,0.77,nickel), uphill:"top" });
  steps([1632,1691,175,237],"bottom",0,0.77,5);
  fixtures.push(box([1612,1758,237,303],0,0.77,nickel,"platform"));
  steps([1696,1758,174,237],"top",0.77,0.77,5);
  fixtures.push(box([1696,1758,103,174],0,1.54,nickel,"platform"));
}
