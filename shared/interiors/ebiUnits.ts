// The bedrooms, suites and bathrooms of the EBI residence. Each stands behind its own door on the hall (ebi.ts), so people open the door and walk in.
// Room types come from the Ready room list, the order of the rooms in a suite from its floor plans: a private hall behind the entrance, the rooms along
// it and a bedroom across each end. Sizes repeat by type. The furniture is the housing office's loft set, shared with Sutherland House
// (sutherlandRooms.ts), and room 2018D has what its photos show.
import type { PlanPoint, PlanRect } from "../interiorPlan";
import { LONG, Room, type Place, type StudentRooms } from "./sutherlandRooms";

type Color = readonly [number, number, number, number];
type Span = readonly [number, number];
type Type = "single" | "double" | "bath" | "wc" | "shared" | "suite";

const types = new Map<string, Type>();
const list = (type: Type, codes: string): void => { for (const code of codes.split(" ")) types.set(code, type); };
list("single", "1022 1023 1025 1029 1037 1041 1043 1044 1102 1104 1105 1106 1107 1109 1111 1113");
list("single", "2007 2008 2014 2016 2018A 2018B 2018C 2018D 2019 2021 2023 2029 2033 2035 2037 2039 2041 2043 2045 2057 2059 2063 2065 2067 2069 2071 2073 2104 2105 2106 2107 2111 2113 2116 2118 2122 2128 2129 2130 2131 2133 2135 2141 2143");
list("single", "3001 3003 3006 3007 3009 3014 3016 3017 3018A 3018B 3018C 3018D 3019 3024 3027 3029 3031 3032 3033 3035 3038 3039 3040 3042 3045 3046 3055 3057 3059 3063 3065 3069 3071 3104 3105 3106 3107 3111 3113 3116 3118 3121 3122 3128 3129 3130 3131 3133 3135 3141 3143");
list("single", "4019 4029 4031 4033 4037 4104 4106 4107 4111 4113 4116 4118 4122 4127 4128 4130 4131 4133 4136 4137 4138 4139 4140 4141 4143 4150");
list("double", "1021 1039 1108 1110 2005 2012 2028 2109 2108 2110 2125 2137 2142 3002 3005 3008 3012 3026 3034 3037 3043 3044 3047 3049 3073 3108 3109 3110 3125 3137 3139 3142 4009 4013 4015 4108 4109 4135 4142 4146 4156");
list("suite", "1020 1042 1112 2006 2022 2032 2049 2051 2112 2119 2124 2132 2140 3000 3004 3022 3030 3051 3112 3119 3124 3132 3140 4000 4016 4020 4112 4119 4124 4132 4154");
list("wc", "1038 1115 1116E 2013 2120 2138 3144 4125");
list("shared", "1103 2026 2103 2123 3011 3077 3103 3123 3138 4105 4152");
list("bath", "1027 1031 2017 2018E 2031 2047 2061 2115 2144 3015 3018E 3025 3041 3061 3067 3115 3120 4014 4035 4120 4148 4158");
/** Bedrooms with a bathroom of their own, numbered after the room with an A. */
const ENSUITE: ReadonlySet<string> = new Set(["1029", "1043", "2012", "2063", "2106", "3012", "3063", "3106", "4037"]);
/** What stands along a suite's hall: bedrooms by letter, the living room, bathrooms, and the private stair of 3000 and its upper floor. */
const CELLS: Readonly<Record<string, string>> = { "1020": "E D living C-bath B A", "1042": "D C living E-bath EA-bath B A", "3000": "D C living G-bath stair B A", "4000": "E stair F" };

/** Pixels, 20 to the meter: width and depth by type, then the cells of a suite. */
const PX = 20, T = 1.25;
const SIZE: Readonly<Record<Exclude<Type, "suite">, Span>> = { single: [62, 96], double: [78, 104], bath: [48, 58], wc: [42, 46], shared: [80, 104] };
const FIT: Readonly<Record<string, Span>> = { B: [58, 96], C: [58, 96], D: [62, 84], E: [42, 58] }; // the rooms of suite 018, round its living room
const SUITE = { deep: 98, hall: 25, bed: 58, living: 84, bath: 42, stair: 76, stairDeep: 128 };
/** Where a room's door is along the hall, from the room's start, and the entrance of a suite from the start of its living room. */
const DOOR: Span = [6, 25];
const CEILING = 2.85, SILL: Span = [0.72, 2.55];

const WOOD: Color = [0.49, 0.29, 0.19, 1], BASE: Color = [0.32, 0.16, 0.09, 1], TILE: Color = [0.55, 0.55, 0.52, 1], WHITE_TILE: Color = [0.86, 0.85, 0.8, 1];
const PARTITION: Color = [0.72, 0.68, 0.6, 1], CURTAIN: Color = [0.88, 0.9, 0.9, 1], WALNUT: Color = [0.35, 0.17, 0.11, 1], LINEN: Color = [0.92, 0.88, 0.8, 1], MINT: Color = [0.64, 0.8, 0.77, 1], NAVY: Color = [0.12, 0.19, 0.31, 1];

export interface EbiUnit { rooms: StudentRooms; slabs: PlanRect[]; stair?: PlanRect }

const cellsOf = (code: string): string[] => (CELLS[code] ?? "D C living E-bath B A").split(" ");
const cellWide = (cell: string): number => (cell === "living" ? SUITE.living : cell === "stair" ? SUITE.stair : cell.endsWith("-bath") ? SUITE.bath : SUITE.bed);
const sizeOf = (code: string, type: Exclude<Type, "suite">): Span => (/018[B-E]$/.test(code) ? FIT[code.at(-1)!]! : SIZE[type]);

/** Meters along the hall that a unit takes, and where its door is from its start. */
export function ebiUnitSpan(code: string): { width: number; door: Span } {
  const type = types.get(code)!;
  if (type !== "suite") return { width: (sizeOf(code, type)[0] + (ENSUITE.has(code) ? SUITE.bath : 0)) / PX, door: [DOOR[0] / PX, DOOR[1] / PX] };
  const cells = cellsOf(code), before = cells.slice(0, cells.indexOf("living")).reduce((n, c) => n + cellWide(c), 0);
  return { width: cells.reduce((n, c) => n + cellWide(c), 0) / PX, door: [(before + DOOR[0]) / PX, (before + DOOR[1]) / PX] };
}

const panel = (room: Room, [a, b]: PlanPoint): void => room.box([a - 2, a + 2], [b - 10, b + 10], CEILING - 0.012, 0.01, [1, 0.97, 0.88, 1], "glow");
const area = (room: Room, a: Span, b: Span, wet: boolean): void => {
  room.out.areas.push({
    rect: room.rect(a, b), bands: [], ceiling: { kind: "plain", height: CEILING },
    ...(wet ? { floor: { kind: "tile" as const, size: 0.3, color: TILE }, wall: { kind: "tile" as const, size: 0.4, color: WHITE_TILE }, base: { color: BASE } } : { floor: { kind: "wood" as const, color: WOOD }, wall: false as const, base: { color: BASE, height: 0.11 } }),
  });
};

/** A bedroom in the rectangle a x b, its door toward the start of b, its window at the end. A loft set stands on each wall in `lofts`, an open closet
 * in the corner by the door. The hall side is `b[0]`. */
export function bedroom(room: Room, name: string, a: Span, b: Span, lofts: readonly ("left" | "right")[]): void {
  const low = a[0] + T, high = a[1] - T, near = b[0] + T, far = b[1] - T, both = lofts.length > 1, right = lofts.includes("right"), bed = far - LONG - 1;
  // The closet is in the corner away from the door.
  const door = !right && b[0] === 0 && a[1] - a[0] === SUITE.bed ? "right" : "left", closet: Span = door === "left" ? [a[0] + 31, high] : [low, a[1] - 31], edge = door === "left" ? closet[0] : closet[1];
  room.wall("y", [edge - T, edge + T], [b[0], b[0] + 14]); room.shelves(closet, [near, near + 10]);
  lofts.forEach((side, n) => (side === "right" ? room.loft(bed, high, "left", "low", "end", n) : room.loft(bed, low, "right", "low", "end", n)));
  const open: Span = both ? [low + 24, high - 24] : right ? [low, high - 24] : [low + 24, high], middle = (open[0] + open[1]) / 2, pane: Span = [middle - 12, middle + 12];
  room.wall("x", [a[0] - T, a[1] + T], [b[1] - T, b[1] + T], { kind: "window", span: pane });
  room.blinds("a", pane, far, -1, 1.5, SILL); room.poster("b", b[0] + 34, door === "left" ? low : high, door === "left" ? 1 : -1, room.pick([0, 1]));
  const bin = door === "left" ? low + 4 : high - 4;
  room.bins([bin, b[0] + 41], [bin, b[0] + 48]); room.rug([middle - 9, middle + 9], [far - 34, far - 10]);
  panel(room, [middle, (near + far) / 2]);
  room.name(name, [middle, b[0] + 32]);
}

/** Room 2018D as in the photos: a low bed with drawers under it, a desk with a lamp, blinds and cards on the wall. */
function room2018D(room: Room, name: string, wide: number, deep: number): void {
  const far = deep - T, desk = far - 24;
  room.wall("x", [-T, wide + T], [deep - T, deep + T], { kind: "window", span: [20, 44] });
  room.blinds("a", [20, 44], far, -1, 1.5, SILL);
  room.put({ kind: "bed", size: [0.95, 2.06, 0.82], color: LINEN }, [T + 10, far - 21.5], "top"); room.put({ kind: "drawers", size: [1.1, 0.69, 0.66], color: WALNUT }, [T + 10, far - 24], "right");
  room.box([T + 3, T + 17], [far - 12, far - 4], 1.01, 0.1, MINT, "detail");
  room.put({ kind: "studyDesk", size: [1.7, 0.62, 0.76], count: 1, color: WALNUT }, [wide - T - 7, desk], "left");
  for (let i = 0; i < 18; i++) room.box([wide - T - 0.25, wide - T], [desk - 15 + (i % 6) * 5.2, desk - 10.8 + (i % 6) * 5.2], 1.14 + Math.floor(i / 6) * 0.28, 0.23, [MINT, WALNUT, LINEN, NAVY][i % 4]!, "detail");
  room.box([wide - 12, wide - 11.4], [desk + 11, desk + 11.6], 0.76, 0.34, WALNUT, "detail"); room.box([wide - 13.4, wide - 10], [desk + 9.6, desk + 13], 1.1, 0.13, LINEN, "glow");
  room.wall("y", [31 - T, 31 + T], [0, 14]); room.shelves([31, wide - T], [T, T + 10]); room.bins([T + 4, 30], [T + 4, 37]);
  panel(room, [30, deep / 2]); room.name(name, [30, 34]);
}

/** A bathroom with one toilet, its door on the hall side near the start of a, or in the wall on that side. */
export function bathroom(room: Room, name: string, a: Span, b: Span, shower: boolean): void {
  const low = a[0] + T, high = a[1] - T, near = b[0] + T, far = b[1] - T;
  area(room, a, b, true);
  room.wall("x", [a[0] - T, a[1] + T], [b[1] - T, b[1] + T]);
  room.put({ kind: "toilet", size: [0.38, 0.72, 0.8] }, [low + 9, far - 7.3], "top");
  room.put({ kind: "sinkCounter", count: 1, size: [0.8, 0.5] }, [high - 5, near + 15], "left"); room.put({ kind: "mirror", size: [0.7] }, [high - 0.2, near + 15], "left");
  if (shower) room.put({ kind: "showers", size: [0.92, 0.94], color: CURTAIN, trim: PARTITION }, [high - 9.3, far - 9.5], "top");
  room.put({ kind: "towels" }, [low + 1.2, far - 22], "right");
  panel(room, [(low + high) / 2, (near + far) / 2]); room.name(`${name} bath`, [low + 14, near + 21]);
}

/** A bathroom several rooms share: two showers across the end, two stalls and a counter with two sinks. */
function sharedBath(room: Room, name: string, [wide, deep]: Span): void {
  const high = wide - T, far = deep - T;
  area(room, [0, wide], [0, deep], true);
  room.wall("x", [-T, wide + T], [far, deep + T]);
  room.put({ kind: "showers", count: 2, size: [1.98, 0.945], color: CURTAIN, trim: PARTITION }, [high - 19.8, far - 9.5], "top");
  room.put({ kind: "stalls", count: 2, size: [1.56, 1.52], color: PARTITION }, [high - 15.2, 45], "left");
  for (const b of [37.2, 52.8]) room.put({ kind: "toilet" }, [high - 7.3, b], "left");
  room.put({ kind: "sinkCounter", count: 2, size: [1.4, 0.56] }, [T + 5.6, 52], "right"); room.put({ kind: "mirror", size: [1.3] }, [T + 0.2, 52], "right");
  room.put({ kind: "towels" }, [T + 1.2, 86], "right"); room.put({ kind: "bin", color: LINEN }, [T + 4, 72], "right");
  panel(room, [28, 24]); panel(room, [28, 74]); room.name(`${name} bath`, [28, 40]);
}

function living(room: Room, name: string, a: Span, deep: number): void {
  const middle = (a[0] + a[1]) / 2, far = deep - T;
  room.wall("x", [a[0] - T, a[1] + T], [deep - T, deep + T], { kind: "window", span: [middle - 30, middle - 4] }, { kind: "window", span: [middle + 4, middle + 30] });
  // The kitchenette is on the bathroom's wall, which leaves the way to the other bedrooms free.
  room.put({ kind: "sinkCounter", count: 1, size: [1.4, 0.6] }, [a[1] - T - 6, 41], "left"); room.put({ kind: "fridge" }, [a[1] - T - 7.5, 64], "left");
  room.put({ kind: "sofa", color: WALNUT }, [middle, far - 11], "top"); room.put({ kind: "coffeeTable" }, [middle, far - 31], "top");
  room.put({ kind: "armchair", color: MINT }, [a[0] + 13, far - 34], "right");
  room.rug([middle - 24, middle + 24], [far - 44, far - 18]); panel(room, [middle, deep / 2]);
  room.name(`${name} lounge`, [middle, 32]);
}

function suite(room: Room, code: string): Pick<EbiUnit, "slabs" | "stair"> {
  const { deep, hall } = SUITE, cells = cellsOf(code), upstairs = code === "4000", home = upstairs ? "3000" : code;
  let at = 0, stair: PlanRect | undefined;
  const wide = cells.reduce((n, c) => n + cellWide(c), 0), slabs: PlanRect[] = [room.rect([0, wide], [0, deep])];
  area(room, [0, wide], [0, deep], false);
  room.wall("y", [-T, T], [0, deep]); room.wall("y", [wide - T, wide + T], [0, deep]);
  cells.forEach((cell, i) => {
    const a: Span = [at, at + cellWide(cell)], first = i === 0, last = i === cells.length - 1, name = home + cell.replace("-bath", ""), wet = cell.endsWith("-bath");
    at = a[1];
    // The bedrooms across the ends take in the width of the private hall, and open onto its end.
    if (first) { bedroom(room, name, a, [0, deep], ["left"]); room.wall("y", [a[1] - T, a[1] + T], [0, deep], room.door("y", [4, 22], "low", "left", name)); return; }
    if (last) { bedroom(room, name, a, [0, deep], ["right"]); room.wall("y", [a[0] - T, a[0] + T], [0, deep], room.door("y", [4, 22], "low", "right", name)); return; }
    if (i < cells.length - 2) room.wall("y", [a[1] - T, a[1] + T], [hall, deep]);
    if (cell === "living") { living(room, home, a, deep); return; }
    if (cell === "stair") {
      const end = hall + SUITE.stairDeep;
      stair = room.rect(a, [hall, end]); slabs.push(stair);
      for (const side of a) room.wall("y", [side - T, side + T], [hall, end]);
      room.wall("x", a, [end - T, end + T]);
      return;
    }
    room.wall("x", [a[0], a[1]], [hall - T, hall + T], room.door("x", [a[0] + DOOR[0], a[0] + DOOR[1]], "low", "bottom", name));
    if (wet) bathroom(room, name, a, [hall, deep], true);
    else bedroom(room, name, a, [hall, deep], ["right"]);
  });
  return { slabs, ...(stair ? { stair } : {}) };
}

/** Everything behind a unit's door, but for the wall on the hall. */
export function ebiUnit(code: string, place: Place): EbiUnit {
  const room = new Room({ ...place, scale: 1 / PX }, Number(code.slice(0, 4))), type = types.get(code)!;
  if (type === "suite") return { ...suite(room, code), rooms: room.out };
  const [wide, deep] = sizeOf(code, type), own = ENSUITE.has(code), slabs = [room.rect([0, wide], [0, deep])];
  room.wall("y", [-T, T], [0, deep]);
  room.wall("y", [wide - T, wide + T], [0, deep], ...(own ? [room.door("y", [22, 41], "low", "right", `${code}A`)] : []));
  if (type === "shared") sharedBath(room, code, [wide, deep]);
  else if (type !== "single" && type !== "double") bathroom(room, code, [0, wide], [0, deep], type === "bath");
  else {
    area(room, [0, wide], [0, deep], false);
    if (code === "2018D") room2018D(room, code, wide, deep);
    else bedroom(room, code, [0, wide], [0, deep], type === "double" ? ["left", "right"] : [own ? "left" : "right"]);
  }
  if (own) {
    slabs.push(room.rect([wide, wide + SUITE.bath], [0, 62])); bathroom(room, `${code}A`, [wide, wide + SUITE.bath], [0, 62], true);
    room.wall("y", [wide + SUITE.bath - T, wide + SUITE.bath + T], [0, 62]);
  }
  return { rooms: room.out, slabs };
}
