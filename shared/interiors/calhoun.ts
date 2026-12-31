// Calhoun Hall, READY 17. Register all five CAD sheets to the two stair cores on the
// upper-storey drawing. The long axis runs north to south, the portico is at the top.
// 203/204's 614 sq ft and the two 230 sq ft offices put the scale at 41.5 px/m.
// The annex covers the outdoor breezeway only from level 2 up.
import type { InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanRect, PlanRoom, PlanSign, PlanStair, PlanWall, Side } from "../interiorPlan";
import { outlineWalls, type OutlineGap } from "../planOutline";
import { academicView } from "./academicView";
import { furnishAcademic, type AcademicRoom } from "./academic";

type Color = PlanFixture["color"];
const SCALE = 41.5;
const ivory: Color = [0.92, 0.90, 0.84, 1], oak: Color = [0.42, 0.25, 0.14, 1], bronze: Color = [0.25, 0.19, 0.14, 1];
const brass: Color = [0.78, 0.59, 0.30, 1], steel: Color = [0.54, 0.56, 0.58, 1], black: Color = [0.07, 0.075, 0.09, 1];
const navy: Color = [0.16, 0.19, 0.23, 1], light: Color = [1, 0.98, 0.9, 1];
const x = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 5, openings });
const y = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 5, openings });
const door = (at: number, name?: string, width = 42): PlanOpening => ({ kind: "door", a: at - width / 2, b: at + width / 2, name });
const shut = (at: number, width = 38): PlanOpening => ({ ...door(at, undefined, width), kind: "shut" });
const glass = (a: number, b: number): PlanOpening => ({ kind: "window", a, b });
const box = (rect: PlanRect, y: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h, color, surface });
const exit = (dir: "x" | "y", at: number, c: number, width: number, name: string): OutlineGap =>
  ({ dir, at, a: c - width / 2, b: c + width / 2, name, kind: "exit" });

function perimeter(id: string): Pick<PlanFloor,"slabs" | "walls"> {
  const lower = id === "B", upper = !lower && id !== "1";
  const slabs: PlanRect[] = [
    [133, 488, 743, 1456], [488, 1508, 743, lower ? 1156 : 1403],
    [0, 133, 903, 1290], [567, 1434, 640, 743], [672, 1324, upper ? 570 : 548, 640],
  ];
  if (lower) slabs.push([488, 756, 1156, 1380], [1508, 1860, 1043, 1436]);
  else slabs.push([1508, 1860, 743, 1456], [1860, 2000, 903, 1290]);
  if (upper) slabs.push([520, 1472, 163, 570], [787, 1206, 95, 163]);
  const gaps: OutlineGap[] = [];
  const windows = (dir: "x" | "y", at: number, ...centres: number[]) => {
    for (const c of centres) gaps.push({ dir, at, a: c - 15, b: c + 15, kind: "window", head: lower ? 2.4 : 2.85 });
  };
  // The basement divisions at 005 and 006C and the first-floor 116B
  // partition land on the masonry between individual sash, not on the glass.
  windows("x", 743, 174, lower ? 258 : 267, 310, 353, 444);
  windows("x", 1456, 174, 267, lower ? 303 : 310, 353, 444);
  if (!lower) {
    windows("x", 743, 1548, 1641, 1684, 1727, 1819);
    windows("x", 1456, 1548, 1641, 1684, id === "1" ? 1738 : 1727, 1819);
  }
  windows("y", 0, 956, 1242);
  if (!lower) windows("y", 0, 1069, 1121);
  if (lower) {
    gaps.push(exit("y", 0, 1098, 76, "North pavilion"));
    windows("x", 548, 905, 955, 1045, 1095, 1254, 1294);
  } else {
    windows("y", 2000, 956, 1242);
    if (upper) windows("y", 2000, 1069, 1121);
    windows("x", 1403, 542, 586, 629, 706, 748, 793, 873, 1120, 1203, 1247, 1290, 1368, 1411, 1454);
  }
  if (upper) {
    windows("x", 1403, 954, 1000, 1041);
    windows("x", 95, 843, 945, 996, 1046, 1148);
    windows("x", 163, 565, 615, 692, 741, 1250, 1303, 1379, 1429);
    for (const at of [520, 1472]) windows("y", at, 215, 342, 392, 520);
  } else if (!lower) {
    // The two portico doors are visible beside the board in the panorama.
    for (const c of [731, 1269]) gaps.push({ ...shut(c, 76), dir: "x", at: 548 });
    gaps.push(exit("x", 1403, 1000, 100, "West arch"), exit("y", 2000, 1098, 80, "South pavilion"));
  }
  return { slabs, walls: outlineWalls(slabs, 12, gaps) };
}

const stairs: PlanStair[] = [];
const levels = ["B", "1", "2", "3", "4"];
const handrail = { post: bronze, cap: oak, band: steel, grip: 0.071 };
for (const [i, from] of levels.slice(0, -1).entries()) {
  const to = levels[i + 1]!;
  stairs.push(
    { from, to, rect: [576, 666, 650, 818], shape: "switchback", openSteel: handrail, up: "top", firstLane: "left" },
    { from, to, rect: [1333, 1425, 650, 818], shape: "switchback", openSteel: handrail, up: "top", firstLane: "right" },
  );
}

function storey(id: string, elevation: number, height: number) {
  const outline = perimeter(id), walls = [...outline.walls];
  const signs: PlanSign[] = [];
  const rooms: PlanRoom[] = [], decor: AcademicRoom[] = [], fixtures: PlanFixture[] = [], beams: PlanBeam[] = [];
  const room = (name: string, rect: PlanRect, front: Side, kind: AcademicRoom["kind"] = "office", at?: PlanPoint, options?: Pick<AcademicRoom, "aisle" | "lectern" | "tableColor">) => {
    const [a,b,c,d] = rect;
    rooms.push({ name, at: at ?? [(a+b)/2, (c+d)/2] });
    decor.push({ name, rect, kind, front, ...options });
  };
  // Mechanical spaces either side of the stairs and the small service closets stay closed.
  walls.push(
    y(567, 743, 894, shut(855)), y(1434, 743, 894, shut(855)),
    y(675, id === "1" || id === "B" ? 548 : 570, 894, door(853)),
    y(1324, id === "1" || id === "B" ? 548 : 570, 894, door(853)),
    x(894, 488, 675), x(894, 1324, 1508),
    y(488, 743, 1050), y(566, 894, 1010), x(1010, 488, 566),
  );
  // Matching bronze floor plates over the stair landings and lift call station.
  for (const c of [621, 1379]) {
    fixtures.push(box([c-22,c+22,887,892],1.25,0.55,bronze));
    signs.push({ at:[c,886], faces:"top", text:"Level " + id, style:"number", y:1.36, width:0.87, height:0.33 });
    fixtures.push(box([c-11,c+11,844,866],height-0.235,0.06,ivory),
      box([c-10,c+10,845,865],height-0.242,0.02,light,"glow"));
  }
  // Stepped bronze and opal glass ceiling light outside the elevator.
  fixtures.push(box([582,614,936,968],height-0.205,0.06,bronze),
    box([584,612,938,966],height-0.24,0.045,brass),
    box([586,610,940,964],height-0.302,0.064,light,"glow"));
  signs.push({ at:[570,952], faces:"right", text:"Level " + id, style:"number", y:2.51, width:0.87, height:0.33 });
  if (id !== "B") {
    // The stalls back onto the long corridor, opposite the paired mirrors.
    for (const [side,wall] of [[-1, id === "1" ? 948 : 997], [1, id === "1" ? 1052 : 997]] as const) {
      const x = wall + side * 26;
      const divider = wall + side * 52;
      fixtures.push(box([divider-1,divider+1,988,1047],0.16,1.69,steel,"solid"),
        box([x-9,x+9,1016,1043],0.03,0.39,ivory,"solid"),
        box([x-10,x+10,1035,1045],0.42,0.42,ivory),
        box([x-4,x+4,1039,1041],0.84,0.025,steel));
    }
  }
  const finish = (lights: PlanPoint[]) => furnishAcademic({
    id, y: elevation, slabs: outline.slabs, walls, rooms, fixtures, beams, signs, lights, hideLamps: true,
  }, SCALE, height, "calhoun", decor);
  return { walls, rooms, room, fixtures, beams, signs, finish };
}
type Storey = ReturnType<typeof storey>;

// Wide corridor with paired side halls leading to the stairs. The ribs and hanging
// bronze lanterns repeat the shallow point of the limestone arch on the front.
function corridor(f: Storey, height: number): void {
  f.rooms.push({name:"Main corridor", at:[956,1100]});
  for (const c of [488, 777, 1220, 1508]) {
    const spring = height - 1.0;
    for (const side of [-1, 1]) {
      const edge = 1102 + side * 47;
      f.fixtures.push(box([c-4,c+4,edge-3,edge+3], 0, spring, oak), box([c-6,c+6,edge-5,edge+5], spring-0.09, 0.12, brass));
      const rib = [[47,0],[44,0.21],[37,0.37],[25,0.50],[10,0.60],[0,0.65]] as const;
      for (let i=1; i<rib.length; i++) {
        const [a,b] = rib[i-1]!, [d,e] = rib[i]!;
        f.beams.push({ from:[c,1102+side*a,spring+b], to:[c,1102+side*d,spring+e], size:[0.16,0.12], color:oak });
      }
    }
    f.fixtures.push(box([c-1,c+1,1101,1103], spring+0.43, 0.18, bronze), box([c-5,c+5,1097,1107], spring+0.16, 0.27, light, "glow"));
    for (const h of [0.12,0.43]) f.fixtures.push(box([c-6,c+6,1096,1108],spring+h,0.04,bronze));
  }
}

// 109: 72 upholstered tablet chairs in banks, a broad blue chalkboard, side screens,
// two instructor tables and acoustic ceiling beams, based on the A&S panorama.
function lectureHall(f: Storey): void {
  const parts = f.fixtures;
  f.signs.push({ at:[1000,559.5], faces:"bottom", width:5.3, height:1.35, y:0.92,
    style:"chalk", text:"The economics of waiting in line\nHow long is too long for a biscuit?\nCompare the morning rush with an afternoon visit." });
  f.rooms.push({ name: "109", at: [1000, 725] });
  parts.push(box([820,1180,819,868],0,0.012,navy));
  for (const side of [-1, 1]) for (let row=0; row<4; row++) for (let i=0; i<9; i++) {
    const c = 1000+side*(36+i*27), r = 666+row*42;
    parts.push(
      box([c-4,c+4,r-4,r+4],0,0.39,black),
      { ...box([c-11,c+11,r-10,r+9],0.37,0.09,[0.25,0.25,0.27,1]), seat:{ faces:"top", rise:0 } },
      box([c-11,c+11,r+8,r+12],0.36,0.55,[0.19,0.19,0.21,1]),
      box([c-9,c+9,r+7,r+13],0.87,0.08,[0.22,0.23,0.25,1]),
      box([c+10,c+13,r-8,r+8],0.36,0.28,black),
      box([c+9,c+14,r-8,r+9],0.62,0.045,bronze),
    );
    if ((i+row)%3 === 0) parts.push(box([c-1,c+14,r-12,r-4],0.65,0.03,steel));
  }
  parts.push(
    box([819,1181,555,558],0.85,1.5,steel), box([822,1178,558,559],0.89,1.42,[0.2,0.29,0.37,1]),
    box([819,1181,557,564],0.85,0.04,steel), box([851,866,560,562],0.89,0.04,ivory),
    box([1195,1231,592,616],0,1.04,oak,"solid"), box([1192,1234,590,618],1.04,0.07,brass),
    box([1200,1228,593,611],1.11,0.09,black), box([1204,1224,608,611],1.2,0.28,black),
    box([983,1017,705,723],3.21,0.13,ivory), box([997,1003,712,718],3.34,0.53,steel),
  );
  for (const c of [950,1050]) {
    parts.push(box([c-45,c+45,590,614],0.72,0.055,ivory,"solid"));
    for (const d of [-38,38]) parts.push(box([c+d-2,c+d+2,594,610],0,0.72,black));
  }
  for (const c of [795,1205]) {
    parts.push(box([c-5,c+5,555,820],3.56,0.32,ivory), box([c-30,c+30,810,814],2.15,0.86,black));
    f.signs.push({ at:[c,809.5], faces:"top", width:1.36, height:0.78, y:2.19,
      style:"screen", text:"Calhoun 109\nPair discussion\nTwo minutes remaining" });
  }
  // Ceiling diffusers, grille blades, downturned projector lens and a row
  // of speakers along the two beams in the lecture room panorama.
  for (const c of [755, 925, 1075, 1245]) for (const r of [638, 790]) {
    parts.push(box([c-11,c+11,r-11,r+11],3.805,0.046,steel));
    for (const k of [9,6,3]) parts.push(box([c-k,c+k,r-k,r+k],3.77 + k*0.003,0.012,ivory));
  }
  parts.push(box([988,996,703,706],3.235,0.085,black), box([990,994,702,704],3.25,0.05,light,"glow"));
  for (const c of [795,1205]) for (const r of [587, 765])
    parts.push(box([c-4,c+4,r-4,r+4],3.36,0.2,black), box([c-3,c+3,r+4,r+5],3.38,0.16,navy));
  // Equipment rack, podium monitor, control pad and flexible microphone.
  parts.push(box([1200,1226,615,617],0.12,0.85,black),box([1205,1223,611,612],1.22,0.23,navy),
    box([1194,1203,601,611],1.115,0.025,steel),box([1195,1202,602,610],1.14,0.01,navy));
  for (const h of [0.21,0.38,0.55,0.72,0.89])
    parts.push(box([1201,1225,617,618],h,0.085,navy),box([1203,1205,618,619],h+0.03,0.018,light,"glow"));
  f.beams.push({from:[1226,596,1.11],to:[1226,598,1.49],size:[0.022,0.022],color:black},
    {from:[1226,598,1.49],to:[1222,610,1.56],size:[0.026,0.026],color:black});
  for (const c of [950,1050]) parts.push(box([c-21,c-8,597,606],0.78,0.04,oak),
    box([c-20,c-9,597,605],0.82,0.01,ivory),box([c-19,c-12,602,603],0.83,0.014,black));
  for (let c=728; c<1300; c+=109) for (let r=600; r<810; r+=77) parts.push(box([c-24,c+24,r-11,r+11],3.77,0.07,light,"glow"));
}

function first(): PlanFloor {
  const f=storey("1",0,4.04);
  corridor(f,4.04);
  f.walls.push(
    x(1050,124,675,door(446,"103"),shut(527),shut(632)), x(1156,124,904,door(446,"104"),door(584,"106"),door(751,"108")),
    y(124,903,1290,door(1075,"102B",42),door(1128,"102A",46)), x(1100,0,124), y(405,1050,1156,door(1101,"102")),
    y(488,1156,1403),y(667,1156,1403),y(835,1156,1403),
    x(1010,566,675),y(675,1010,1050),
    x(827,675,820,door(738,"109 north")),x(827,1180,1324,door(1263,"109 south")),
    y(820,827,871),y(1180,827,871),x(871,820,1180),
    x(906,780,1220,shut(1152)), y(780,906,1050,door(960)),y(1220,906,1050,door(960)),
    y(948,906,1050),y(1052,906,1050),x(1050,780,1220,shut(1000)),
    x(1050,1324,2000,shut(1427),shut(1483),door(1547,"117")), y(1324,894,1050),y(1508,743,1050),
    x(966,1380,1508),y(1380,966,1050),y(1454,966,1050), y(1860,903,1290,shut(999),door(1098,undefined,77),door(1203,"116AA")),
    x(1156,1096,2000,door(1246,"114"),door(1416,"114B"),door(1545,"116D"),door(1682,"116"),door(1803,"116A")),
    y(1166,1156,1403),y(1337,1156,1403),y(1508,1156,1403),y(1655,1156,1286),y(1774,1156,1286),
    x(1286,1508,1860,door(1690,"116C"),door(1746,"116B")),y(1715,1286,1456),
    y(904,1156,1246,door(1200,"110")),y(1096,1156,1246,door(1200,"114A")),
    x(1246,904,1096,door(1000,undefined,86)), y(935,1246,1403),y(1065,1246,1403),
  );
  f.room("103",[133,488,743,1050],"bottom","classroom");
  f.room("104",[133,488,1156,1456],"left","classroom");
  f.room("117",[1508,1860,743,1050],"left","classroom");
  f.room("102",[162,353,1050,1156],"top");
  f.room("102A",[0,124,1100,1290],"left");f.room("102B",[0,124,903,1100],"left");
  f.room("106",[488,667,1156,1403],"bottom");f.room("108",[667,835,1156,1403],"bottom");
  f.room("110",[835,904,1156,1403],"left");f.room("114A",[1096,1166,1156,1403],"right");
  f.room("114",[1166,1337,1156,1403],"bottom");f.room("114B",[1337,1508,1156,1403],"bottom");
  f.room("116D",[1508,1655,1156,1286],"bottom");f.room("116",[1655,1774,1156,1251],"right");
  f.room("116A",[1774,1860,1156,1286],"bottom");f.room("116AA",[1860,2000,1156,1290],"right");
  f.room("116C",[1508,1715,1286,1456],"left");f.room("116B",[1715,1860,1286,1456],"right");
  f.room("100LA",[780,948,906,1050],"top","restroom");f.room("100LB",[1052,1220,906,1050],"top","restroom");
  f.room("West lobby",[935,1065,1246,1403],"left","hall");
  f.rooms.push({name:"Elevator lobby",at:[612,950]});
  lectureHall(f);
  return f.finish([[315,900],[330,1290],[688,1078],[990,734],[1000,1177],[1300,1040],[1700,900],[1695,1293]]);
}

// Both end stairs serve the side corridors on every floor. The 3rd floor MHS
// reception sweeps round an island of offices, while the 4th has a cross hall.
function upper(n: 2 | 3 | 4): PlanFloor {
  const f = storey(String(n), 4.04 + (n-2)*3.6, 3.6);
  const { room, walls } = f;
  corridor(f,3.6);
  walls.push(
    x(1010,566,675), y(675,894,1050,door(943)),x(1050,488,675,shut(528),shut(635)),
    x(1050,778,1217),y(778,907,1050,door(959)),y(1217,906,1050,door(959)),y(997,907,1050),x(907,778,1217),
    y(1324,894,1050),x(1050,1324,1508,shut(1458)),x(966,1383,1508),y(1383,966,1050),
    y(1508,743,1050),y(1508,1156,1403),y(488,1156,1403),
  );
  room(n+"00LA",[778,997,907,1050],"top","restroom");
  room(n+"00LB",[997,1217,907,1050],"top","restroom");
  f.rooms.push({name:"North stair lobby",at:[723,973]});
  f.rooms.push({name:"South stair lobby",at:[1274,973]});
  f.rooms.push({name:"Elevator",at:[610,952]});
  // The western range of offices changes partitions above the second floor.
  const row: [number,number,string][] = n===2
    ? [[667,584,"206"],[833,750,"208"],[936,870,"210"],[1072,1043,"212"],[1163,1119,"212A"],[1340,1245,"214"],[1508,1410,"214A"]]
    : [[667,584,"306"],[833,750,"308"],[976,870,"310"],[1163,1132,"312"],[1328,1245,"316"],[1508,1410,"318"]];
  let left = 488;
  for (const [end,centre,code] of row) {
    const number = n===4 ? String(Number(code) + (Number(code)<316 ? 104 : 102)) : code;
    walls.push(x(1156,left,end,door(centre,number)));
    if (end < 1508) walls.push(y(end,1156,1403));
    room(number,[left,end,1156,1403],"bottom");
    left=end;
  }
  if (n === 2) {
    walls.push(
      x(1050,133,488,door(444,"203")),x(1156,133,488,door(445,"204")),y(133,903,1290,door(1075,"201",42),door(1128,"202",46)),
      x(1100,0,133),y(407,1050,1156,door(1100,"204A")),
      x(1050,1508,1860,door(1542,"219")),x(1156,1508,1860,door(1588,"218")),y(1674,1050,1156,door(1100,"220")),
      y(1860,903,1050),y(1860,1156,1290),
      x(294,520,794,door(765,"211B")),y(710,294,570,door(401,"211A"),door(538,"211")),x(430,520,710),
      y(794,163,634),x(267,794,1212,door(900,"215H"),door(956,"215J"),door(1165,"215K")),
      y(925,95,267),y(1066,95,267),y(925,267,431,door(313,"215G")),y(1212,163,297),y(1357,163,297),
      x(297,1212,1472,door(1238,"215L"),glass(1264,1343),door(1384,"215M"),glass(1410,1460)),
      x(431,794,1229,door(956,"215F"),door(1008,"215E"),door(1146,"215D")),
      y(984,431,634),y(1120,431,565),x(565,984,1229),y(1229,431,744,glass(449,551),door(607,"215C"),door(714,"215B")),
      x(634,778,1229),y(778,634,907,door(755,"209")),y(1040,634,907),
      x(744,1040,1229),y(1214,744,907,door(767,"215A",40)),x(790,1214,1324,door(1255,"215")),
    );
    room("201",[0,133,903,1100],"left");room("202",[0,133,1100,1290],"left");
    room("203",[133,488,743,1050],"bottom","classroom");room("204",[133,488,1156,1456],"left","classroom",undefined,{aisle:1.05});
    room("204A",[175,355,1050,1156],"top");room("218",[1508,1860,1156,1456],"right","classroom",undefined,{aisle:1.1});
    room("219",[1508,1860,743,1050],"right","classroom");room("220",[1860,2000,903,1290],"right","office",[1930,1100]);
    room("209",[778,1040,634,907],"right","seminar");
    room("211",[520,710,430,570],"left");room("211A",[520,710,294,430],"left");room("211B",[520,794,163,294],"top");
    room("215",[1033,1120,267,431],"bottom","hall");room("215A",[1040,1214,744,907],"left");
    room("215B",[1040,1229,634,744],"left");room("215C",[984,1229,565,634],"left");
    room("215D",[1120,1229,431,565],"bottom");room("215E",[984,1120,431,565],"bottom");
    room("215F",[794,984,431,634],"bottom","seminar");room("215G",[794,925,267,431],"left");
    room("215H",[794,925,95,267],"top");room("215J",[925,1066,95,267],"top");room("215K",[1066,1212,95,267],"top");
    room("215L",[1212,1357,163,297],"top");room("215M",[1357,1472,163,297],"top");room("215N",[1324,1472,297,570],"right","library");
  } else {
    if (n===3) {
      walls.push(
        y(265,944,1210,door(968,"301B"),door(1170,"301A")),x(1210,214,265),y(214,1210,1284),x(944,133,333,door(305,"301C")),x(1098,0,265),
        y(333,743,1050),x(1050,333,488,door(457,"303")),x(1156,352,488,door(452,"304")),y(352,1156,1284),
        x(1284,133,488,door(260,"302A"),door(319,"302B")),y(290,1284,1456),
        x(1050,1508,1860,door(1542,"337"),door(1824,"337 side")),x(1156,1508,1860,door(1545,"320")),
        y(1580,1050,1156,door(1098)),y(1860,903,1290,door(1074,"339"),door(1128,"322")),x(1100,1860,2000),
        x(290,520,1472,glass(666,715),door(755,"315"),door(813,"317"),glass(847,901),door(1047,"319"),door(1102,"321"),door(1240,"323")),
        y(784,163,290),y(921,95,290),y(1075,95,290),y(1211,163,290),
        y(1284,290,570,glass(302,364),door(400,"325"),door(456,"327"),glass(489,550)),x(428,1284,1472),
        x(359,979,1215,door(1004,"331"),glass(1030,1087),door(1121,"329"),glass(1148,1204)),
        y(979,359,515),y(1097,359,515),y(1215,359,515),x(515,979,1215),
        y(1015,515,634),y(1193,515,634,glass(522,575),door(610,"333")),x(634,997,1215),
        y(997,634,907),y(1215,634,907,door(847,"335")),x(706,781,997,door(870,"309")),y(781,706,907),
        x(790,675,781,door(716,"311")),x(790,1215,1324,door(1274,"320C")),
      );
      room("301A",[0,265,1098,1284],"left");room("301B",[0,265,944,1098],"left");room("301C",[133,333,743,944],"top");
      room("302A",[133,290,1284,1456],"bottom");room("302B",[290,488,1284,1456],"bottom");
      room("303",[333,488,743,1050],"top");room("304",[352,488,1156,1284],"bottom");
      room("320",[1508,1860,1156,1456],"right","classroom");room("337",[1508,1860,743,1050],"right","classroom",undefined,{lectern:"left"});
      room("322",[1860,2000,1100,1290],"right");room("339",[1860,2000,903,1100],"right");
      room("309",[781,997,706,907],"bottom");room("335",[997,1215,634,907],"left","classroom");
      room("311",[738,959,330,522],"right","lounge");room("313",[520,738,290,570],"left","library");
      room("315",[520,784,163,290],"top");room("317",[784,921,95,290],"top");room("319",[921,1075,95,290],"top");
      room("321",[1075,1211,95,290],"top");room("323",[1211,1472,163,290],"top");
      room("325",[1284,1472,290,428],"right");room("327",[1284,1472,428,570],"right");
      room("331",[979,1097,359,515],"bottom");room("329",[1097,1215,359,515],"bottom");room("333",[1015,1193,515,634],"left");
      // Segmented desk following the curved MHS reception counter.
      for (let i=0; i<10; i++) {
        const point = (k: number, h: number) => [790+144*(1-Math.cos(k*Math.PI/20)),697-120*Math.sin(k*Math.PI/20),h] as const;
        for (const [h,t,w,color] of [[0.49,0.96,0.39,oak],[1,0.06,0.57,ivory],[0.17,0.045,0.42,brass]] as const)
          f.beams.push({from:point(i,h),to:point(i+1,h),size:[w,t],color});
      }
    } else {
      walls.push(
        y(221,914,1284,door(1070,"401"),door(1125,"402")),x(1098,0,221),
        x(914,133,488,door(253,"403"),door(315,"405")),y(287,743,914),
        y(357,914,1050),x(1050,357,488,door(449,"407")),x(1156,333,488,door(372,"408")),
        y(333,1156,1456,door(1253,"406")),x(1227,333,488),x(1284,133,333,door(297,"404")),
        x(1050,1508,1860,door(1542,"423")),y(1860,903,1290,door(1096,"422A")),
        y(1649,1050,1156,door(1098,"422")),x(1156,1508,1649,door(1547,"422 side")),
        x(1248,1508,1860,door(1637,"422C"),door(1690,"422B")),y(1664,1248,1456),
        y(719,163,481),x(562,675,1248,door(744,"415A"),door(835,"415")),x(481,719,793),y(793,481,562),
        x(323,719,1080,door(834,"415B")),y(906,95,323,door(235,"415C")),y(1080,95,323,door(235,"415F")),
        x(455,918,1248,door(974,"415D"),door(1177,"415E")),y(918,455,562),y(1121,455,562),
        y(1199,163,367),x(367,1199,1472,door(1297,"417"),door(1366,"419")),y(1328,163,367),
        y(1248,367,562),y(1318,412,570,door(452,"421")),x(412,1318,1472),
        x(634,778,1217,door(995,"413B")),y(778,634,907,door(662,"413A")),y(902,634,907),
        y(1089,634,907),y(1217,634,907,door(663,"413C")),
      );
      room("401",[0,221,914,1098],"left");room("402",[0,221,1098,1284],"left");
      room("403",[133,287,743,914],"top");room("405",[287,488,743,914],"top");room("407",[357,488,914,1050],"top");
      room("404",[133,333,1284,1456],"bottom");room("406",[333,488,1227,1456],"right");room("408",[333,488,1156,1227],"bottom");
      // The upper classroom panorama shows boards on the two return walls as well.
      for (const [a,b,c,d] of [[1511,1515,809,990],[1623,1816,1043,1047]] as const) {
        f.fixtures.push(box([a,b,c,d],0.9,1.3,steel),box([a-0.4,b+0.4,c-0.4,d+0.4],0.94,1.22,[0.23,0.32,0.36,1]));
      }
      room("423",[1508,1860,743,1050],"right","classroom",undefined,{tableColor:[0.33,0.19,0.125,1]});room("422",[1649,1860,1050,1248],"top","lounge");
      room("422A",[1860,2000,903,1290],"right","lab");room("422B",[1664,1860,1248,1456],"bottom");room("422C",[1508,1664,1248,1456],"bottom");
      room("413A",[778,902,634,907],"right");room("413B",[902,1089,634,907],"bottom","seminar");room("413C",[1089,1217,634,907],"left");
      room("415A",[520,719,163,570],"left","library");room("415B",[719,906,163,323],"top");
      room("415C",[906,1080,95,323],"top");room("415F",[1080,1199,95,323],"top");
      room("415D",[918,1121,455,562],"bottom");room("415E",[1121,1248,455,562],"bottom");
      room("415",[719,918,323,552],"left","lounge");room("417",[1199,1328,163,367],"top");room("419",[1328,1472,163,367],"top");
      room("421",[1318,1472,412,570],"right");
    }
  }
  return f.finish([[290,880],[315,1260],[720,1050],[1260,1050],[1675,880],[1700,1260],[805,368],[1245,359]]);
}

// The basement stops at the plant room under the south wing. The two single
// washrooms are just off the lift. Service rooms remain behind closed doors.
function basement(): PlanFloor {
  const f=storey("B",-3.55,3.55), { walls, room, fixtures }=f;
  walls.push(
    x(1050,0,675,door(322,"007"),shut(530),shut(632)),x(1050,782,995,shut(962)),x(1156,0,488,door(252,"006")),
    x(928,0,488,door(253,"005"),door(332,"007A")),y(280,743,928),y(227,928,1050,door(959,"003")),y(360,928,1050,door(959,"007B")),
    y(227,1156,1298,door(1267,"006A")),x(1298,133,325,door(292,"006C")),x(1250,325,488),
    y(325,1250,1456,door(1274,"006B",40)),y(488,1050,1156,door(1098,undefined,69)),y(488,1156,1380),
    x(1156,488,756,door(576,"010")),y(613,1156,1380,door(1228,"010A")),
    x(1010,566,675),y(675,1010,1050),x(780,675,782),y(782,548,1050,shut(644,75),shut(743),shut(831,72),door(948),door(1002)),
    x(894,782,1324),x(976,782,865),y(865,894,1050),y(995,894,1156,shut(1098)),
    x(699,675,782),y(1186,548,894),x(970,1324,1508),y(1324,894,1050),y(1508,1043,1156,shut(1098)),
  );
  room("003",[0,227,928,1050],"left");room("005",[133,280,743,928],"top");
  room("006",[227,488,1156,1250],"right");room("006A",[0,227,1156,1290],"left");
  room("006B",[325,488,1250,1456],"bottom");room("006C",[133,325,1298,1456],"bottom");
  f.rooms.push({name:"007",at:[292,997]});room("007A",[280,488,743,928],"top");room("007B",[360,488,928,1050],"right");
  room("010",[488,613,1156,1380],"bottom");room("010A",[613,756,1156,1380],"bottom");
  room("000LA",[782,865,894,976],"right","restroom",[809,939]);room("000LB",[782,865,976,1050],"right","restroom",[809,1013]);
  // Shared departmental copy room between the three offices.
  fixtures.push(box([235,278,1021,1047],0,0.86,steel,"solid"),
    box([234,278,1019,1048],0.86,0.10,ivory),box([235,252,1020,1046],0.96,0.23,navy),
    box([236,251,1021,1047],1.19,0.035,ivory),box([261,277,1023,1037],0.96,0.08,black));
  for (const h of [0.19,0.41,0.63]) fixtures.push(box([243,270,1019,1022],h,0.045,black));
  // Snacks beside the basement elevator. Dark cabinet, lit trays and a coin return.
  fixtures.push(box([576,642,985,1007],0,1.88,black,"solid"),box([580,623,983,986],0.42,1.34,navy),
    box([579,625,982,985],1.76,0.045,light,"glow"),box([628,638,982,985],1.14,0.34,steel),
    box([630,636,981,983],1.36,0.05,black),box([586,618,984,985],0.14,0.18,bronze));
  for (let i=0;i<5;i++) {
    fixtures.push(box([580,623,982,985],0.42+i*0.26,0.035,steel));
    for (let j=0;j<6;j++) fixtures.push(box([581+j*7,586+j*7,981,984],0.47+i*0.26,0.18,[oak,brass,ivory,steel][(i+j)%4]!));
  }
  return f.finish([[175,1060],[350,868],[360,1310],[648,994],[816,1098],[617,710],[1374,710]]);
}

export const CALHOUN_INTERIOR: InteriorPlan = {
  get backdrop() { return academicView(this); },
  windowPanelsByWidth: true,
  slug: "calhoun-hall", buildingId: "way/261715433", landmark: "Calhoun Hall", grid: 5.2,
  frame: { px:[1000,1403], uw:[-92.5,117.6], pxPerM:SCALE, top:"+w" },
  elevation:2700, storey:3.6, floors:[basement(), first(), upper(2), upper(3), upper(4)],
  stairs, elevators:[{car:"A", at:[566,952], faces:"right", floors:levels}],
  lightColor:[1,0.94,0.85], lightRange:17,
  finish:{floor:[0.65,0.59,0.50,1], wall:[0.90,0.87,0.81,1], ceiling:ivory, door:oak, stair:[0.54,0.52,0.48,1], rail:bronze},
};
