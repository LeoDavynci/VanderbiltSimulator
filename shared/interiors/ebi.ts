import type { InteriorPlan, PlanFloor, PlanOpening, PlanWall, Side, PlanRoom, PlanPoint, PlanRect, PlanStair, PlanFixture, PlanBeam, PlanPathWall } from "../interiorPlan";
import type { FinishArea } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import { ebiUnit, ebiUnitSpan, type EbiUnit } from "./ebiUnits";
import { joinRooms, once } from "./sutherlandRooms";

// Metres from the west jamb wall of the E4/E5 lobby, along West End and towards Alumni Lawn.
const x = (at: number, from: number, to: number, openings?: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 0.13, openings });
const y = (at: number, from: number, to: number, openings?: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 0.13, openings });

// Cooktop and oven on the front of a north-wall base cabinet.
export function ebiRange(fixtures: PlanFixture[], u: number, front: number) {
  const steel = [0.68, 0.69, 0.7, 1] as const, glass = [0.09, 0.1, 0.12, 1] as const;
  fixtures.push(
    { rect: [u - 0.38, u + 0.38, front - 0.59, front], y: 0.86, h: 0.025, color: glass, surface: "detail" },
    { rect: [u - 0.38, u + 0.38, front, front + 0.03], y: 0.05, h: 0.81, color: steel, surface: "detail" },
    { rect: [u - 0.31, u + 0.31, front + 0.03, front + 0.04], y: 0.17, h: 0.39, color: glass, surface: "detail" },
    { rect: [u - 0.32, u + 0.32, front + 0.04, front + 0.09], y: 0.61, h: 0.035, color: steel, surface: "detail" });
  for (const dx of [-0.18, 0.18]) for (const dz of [-0.44, -0.17]) {
    fixtures.push({ rect: [u + dx - 0.1, u + dx + 0.1, front + dz - 0.1, front + dz + 0.1], y: 0.885, h: 0.01, color: steel, surface: "detail" });
  }
}

// Switchback footprints include the landing on the corridor side.
const cores: { rect: PlanRect; up: "top" | "bottom" | "left" | "right"; first: number; last: number }[] = [
  { rect: [20, 25.5, -11, -4.6], up: "top", first: 1, last: 4 },
  { rect: [7.4, 11.2, 21.6, 28], up: "top", first: 2, last: 4 },
  { rect: [36, 39.8, 21.6, 28], up: "top", first: 2, last: 4 },
  { rect: [-58.8, -52.4, 13, 16.8], up: "right", first: 2, last: 3 },
  { rect: [-53, -49, -4.9, 1.5], up: "bottom", first: 2, last: 4 },
  { rect: [-39.1, -32.7, 28, 31.8], up: "left", first: 1, last: 3 },
];

/** Every room, suite and bathroom that stands behind a hall door, with the floor it takes up. */
export const EBI_UNITS: { floor: string; code: string; slabs: readonly PlanRect[]; stair?: PlanRect }[] = [];
const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" } as const satisfies Record<Side, Side>;
/** Meters. Walls this close to the same line are one wall. */
const JOIN = 0.05;

function floor(level: number): PlanFloor {
  const id = String(level);
  const units: EbiUnit[] = [], fronts: PlanWall[] = [];
  const unit = (code: string, on: Side, at: number, start: number, back = false): PlanOpening => {
    const { width, door } = ebiUnitSpan(code), way = back ? -1 : 1, level = on === "top" || on === "bottom", out = on === "top" || on === "left" ? 1 : -1;
    const built = ebiUnit(code, level ? { x: start, y: at, right: way, down: out } : { x: at, y: start, right: way, down: out, turned: true });
    units.push(built);
    EBI_UNITS.push({ floor: id, code, slabs: built.slabs, ...(built.stair ? { stair: built.stair } : {}) });
    fronts.push({ dir: level ? "x" : "y", at, from: Math.min(start, start + way * width), to: Math.max(start, start + way * width), t: 0.13 });
    const [a, b] = door.map((d) => start + way * d).sort((p, q) => p - q) as [number, number];
    return { kind: "door", a, b, hinge: back ? "b" : "a", into: OPPOSITE[on], sign: { text: code, on } };
  };
  /** Doors of the rooms along a hall wall, one after another from `start`. A room marked "<" lies the other way from there. `at` is the wall, `on` its hall side. */
  const row = (on: Side, at: number, start: number, ...suffixes: string[]): PlanOpening[] => suffixes.map((suffix) => {
    const back = suffix.startsWith("<"), code = id + (back ? suffix.slice(1) : suffix), opening = unit(code, on, at, start, back);
    if (!back) start += ebiUnitSpan(code).width;
    return opening;
  });
  const doors = (on: Side, ...positions: [number, string][]): PlanOpening[] =>
    positions.map(([at, suffix]) => ({ kind: "shut", a: at - 0.48, b: at + 0.48, sign: { text: id + suffix, on } }));
  const upper = level > 1;
  const central = level === 2 || level === 3;
  const west = upper ? -61 : -29.5;
  const east = upper ? 46 : 43;
  const slabs: PlanRect[] = [
    [west, 4.8, -7, -4.9],
    [4.8, 8.8, -10, -2.4],
    [8.8, east, -4.6, -2.4],
  ];
  const rooms: PlanRoom[] = [
    { name: "Lift lobby", at: [6.6, -6] },
    { name: "West End hall", at: [west + 2, -6] },
    { name: "Kirkland hall", at: [29, -3.5] },
  ];
  const lights: PlanPoint[] = [
    [6.6, -7],
    [13, -3.5],
    [22.7, -3.5],
    [32, -3.5],
    ...(upper ? [[east - 1, -3.5] as PlanPoint] : []),
  ];
  for (let u = west + 2; u < 2; u += 9) lights.push([u, central && (u === -41 || u === -32) ? -7.8 : -6]);
  const fixtures: PlanFixture[] = [];
  const areas: FinishArea[] = [];
  const paths: PlanPathWall[] = [];
  const beams: PlanBeam[] = [];
  const walnut = [0.32, 0.16, 0.09, 1] as const;
  const leather = [0.55, 0.37, 0.26, 1] as const;
  const portal = (a: number, b: number, text: string, on: Side = "bottom"): PlanOpening =>
    ({ kind: "door", a, b, sign: { text: id + text, on } });
  const swing = (a: number, b: number, text: string, on: Side): PlanOpening =>
    ({ ...portal(a, b, text, on), hinge: "a", into: OPPOSITE[on] });
  const windowAt = (at: number, half = 0.24): PlanOpening => ({ kind: "window", a: at - half, b: at + half });
  const cross: PlanOpening = { kind: "open", a: central ? -31 : -28.7, b: -21.7 };
  const north =
    level === 1
      ? [...row("bottom", -7, -29.3, "020"), ...row("bottom", -7, -0.7, "022")]
      : level === 4
        ? [...row("bottom", -7, -60.9, "013", "014", "015", "016"), ...row("bottom", -7, -21.8, "020"), ...row("bottom", -7, -3.7, "156", "158")]
        : [...row("bottom", -7, -59.1, "<012", "014", "016"), swing(-41.6, -40.5, "018", "bottom"), ...row("bottom", -7, -21.8, "022"),
           ...(level === 3 ? row("bottom", -7, -3.7, "024") : [])];
  const south =
    level === 1
      ? row("top", -4.9, -21.5, "021", "023", "025", "027", "029")
      : level === 4
        ? [...row("top", -4.9, -60.9, "009"), ...row("top", -4.9, -48.8, "019"), ...row("top", -4.9, -21.5, "029", "031", "033", "035", "037")]
        : level === 3
          ? [...row("top", -4.9, -48.8, "017", "019"), ...doors("top", [-40, "021"], [-36, "023"]), ...row("top", -4.9, -21.5, "055", "057", "059", "061", "063")]
          : [...row("top", -4.9, -55.4, "013"), ...row("top", -4.9, -48.8, "017", "019", "021", "023"), ...doors("top", [-35.5, "025"]),
             swing(-18.1, -17, "055", "top"), ...row("top", -4.9, -15.8, "057", "059", "061", "063")];
  const walls: PlanWall[] = [
    y(4.8, -10, -7, level === 2 ? [swing(-9.4, -8.3, "024", "right")] : undefined),
    y(8.8, -10, -4.6),
    x(
      -4.6,
      8.8,
      20,
      upper ? row("bottom", -4.6, 11.1, "104", "106") : row("bottom", -4.6, 10.65, "102", "104", "106"),
    ),
    x(-4.6, 25.5, east, row("bottom", -4.6, 25.7, "108", ...(level === 4 ? [] : ["110"]), "112")),
    x(
      -2.4,
      8.8,
      upper ? 44 : east,
      level === 1
        ? [...row("top", -2.4, 12, "103", "105", "107"), { kind: "exit", name: "East courtyard", a: 23.1, b: 24.1 }, ...row("top", -2.4, 24.6, "109", "111", "113", "115", "116E")]
        : [...doors("top", [10, "101"]), ...(level === 4 ? [...row("top", -2.4, 12, "105", "107", "109", "111", "113"), ...doors("top", [31, "115"])]
          : row("top", -2.4, 12, "103", "105", "107", "109", "111", "113", "115"))],
    ),
    y(west, -7, -4.9, level >= 3 ? [swing(-6.6, -5.4, "010", "right")] : undefined),
    x(-7, west, 4.8, upper ? [...north, portal(-27.8, -25.2, central ? "020" : "018")] : north),
    x(-4.9, west, 4.8, [...south, cross, ...(central ? [{ kind: "open" as const, a: -61, b: -58.8 }] : []), ...(upper ? [{ kind: "open" as const, a: -53, b: -49 }] : [])]),
  ];
  const furniture: PlanFurniture[] = [];
  function bayStudy(u: number, w: number, depth: number, code: string) {
    const end = w + depth;
    slabs.push([u - 2.4, u + 2.4, w, end], [u - 1.8, u + 1.8, end, end + 0.8]);
    walls.push(y(u - 2.4, w, end), y(u + 2.4, w, end), x(end, u - 2.4, u - 1.8), x(end, u + 1.8, u + 2.4),
      x(end + 0.8, u - 1, u + 1, [windowAt(u - 0.45, 0.32), windowAt(u + 0.45, 0.32)]));
    for (const side of [-1, 1]) paths.push({ points: [[u + side * 1.8, end], [u + side, end + 0.8]], t: 0.13, openings: [windowAt(0.56)] });
    rooms.push({ name: code + " study", at: [u, w + 1] });
    lights.push([u, w + depth / 2]);
    furniture.push({ kind: "pedestalTable", at: [u, end - 1.7], count: 4 },
      { kind: "bookcase", at: [u - 2.1, w + 1.3], turn: 90, size: [1.8, 0.35, 1.8] });
  }
  if (!upper) {
    // A short hall runs from the lifts to the vault between the two courtyards.
    slabs.push([5.2, 7.2, -2.4, 1.75]);
    walls.push(
      y(4.8, -4.9, -2.4), x(-2.4, 4.8, 5.2), x(-2.4, 7.2, 8.8),
      y(5.2, -2.4, 1.75, [...row("right", 5.2, -2.3, "031"), ...doors("right", [0.9, "033"])]),
      y(7.2, -2.4, 1.75, doors("left", [-1.2, "101"], [0.8, "035"])),
      x(1.75, 5.2, 7.2, [{ kind: "exit", name: "Courtyard vault", a: 5.75, b: 6.75 }]),
      y(east, -4.6, -2.4),
    );
    lights.push([6.2, 0]);
  }
  // The lift bank faces a lounge on every level, including the courtyard entrance floor.
  const lounge = upper ? "102" : "100";
  slabs.push([2.6, 11, -14, -10], [5, 8.6, -15, -14]);
  walls.push(x(-10, 2.6, 11, [portal(5.1, 8.3, lounge)]), y(2.6, -14, -10), y(11, -14, -10),
    x(-14, 2.6, 5), x(-14, 8.6, 11), x(-15, 6, 7.6, [windowAt(6.4), windowAt(7.2)]));
  paths.push({ points: [[5, -14], [6, -15]], t: 0.13, openings: [windowAt(0.7)] },
             { points: [[7.6, -15], [8.6, -14]], t: 0.13, openings: [windowAt(0.7)] });
  rooms.push({ name: id + lounge + " lounge", at: [6.7, -11] });
  lights.push([6.7, -12]);
  furniture.push(
    { kind: "pedestalTable", at: [4, -12], count: 4 },
    { kind: "sofa", at: [9.1, -13.4], turn: 180, color: leather },
    { kind: "armchair", at: [10.3, -11.5], turn: -90, color: leather },
    { kind: "roundTable", at: [9, -12], size: [0.85, 0.85, 0.45], color: walnut },
  );
  if (level === 2) {
    slabs.push([0.6, 4.8, -10, -7]);
    walls.push(y(0.6, -10, -7), x(-10, 0.6, 2.6));
    rooms.push({ name: "2024 kitchen", at: [3.6, -8.5] });
    areas.push({ rect: [0.6, 4.8, -10, -7], floor: { kind: "tile" } });
    fixtures.push({ rect: [2.1, 3.3, -8.7, -8.4], y: 2.81, h: 0.035, surface: "glow", color: [1, 0.96, 0.88, 1] });
    ebiRange(fixtures, 2.55, -9.3);
    furniture.push({ kind: "fridge", at: [1.15, -7.55], turn: 90 },
      { kind: "sinkCounter", at: [1, -8.96], turn: 90, count: 1, size: [1.75, 0.6] },
      { kind: "drawers", at: [2.65, -9.6], turn: 180, size: [2.3, 0.6, 0.86] });
  }
  // Recess the second lift bank behind the corridor and leave the west court route clear.
  slabs.push([-28.7, -21.7, -4.9, -2.5]);
  walls.push(x(-2.5, -28.7, -21.7), y(-21.7, -4.9, -2.5));
  if (level === 4) walls.push(y(-28.7, -4.9, -2.5));
  if (!upper) {
    // An open vault cuts the ground floor west wing off from the lifts, so each side has its own doors outside. Stair 1 joins them upstairs.
    const outside = (a: number, name: string): PlanOpening => ({ kind: "exit", name, a: a - 0.5, b: a + 0.5 });
    slabs.push([-30.8, -28.7, -4.9, -1.9], [-30.8, -28.7, 1.4, 32], [-32.7, -30.8, 28, 31.8], [-35.2, -30.8, 9.9, 11.9]);
    walls.push(x(-4.9, -30.8, west), y(-30.8, -4.9, -1.9), y(-28.7, -2.5, -1.9), x(-1.9, -30.8, -28.7, [outside(-29.75, "North vault")]),
      x(1.4, -30.8, -28.7),
      y(-30.8, 1.4, 32, [...row("right", -30.8, 1.5, "038", "037"), ...row("right", -30.8, 12, "041", "043", "044"), ...doors("right", [27.3, "000S1"]),
        { kind: "open", a: 9.9, b: 11.9 }, { kind: "open", a: 28, b: 31.8 }]),
      x(28, -32.7, -30.8), x(31.8, -32.7, -30.8),
      y(-28.7, 1.4, 32, [...doors("left", [2.5, "036"]), ...row("left", -28.7, 4, "039", "042")]),
      x(32, -30.8, -28.7, [outside(-29.75, "South vault")]),
      x(9.9, -35.2, -30.8), x(11.9, -35.2, -30.8), y(-35.2, 9.9, 11.9, [outside(10.9, "West courts")]));
    rooms.push({ name: "West wing", at: [-29.75, 14] }, { name: "West court door", at: [-33, 10.9] });
    lights.push([-29.75, 5], [-29.75, 14], [-29.75, 25]);
  }
  if (level === 4) lights.push([-25, -4]);
  rooms.push({ name: "West lift lobby", at: [-25.5, -4] });
  if (upper) {
    slabs.push([4.8, 7, -2.4, 28], [44, 46, -2.4, 28], [4.8, 46, 28, 30.2]);
    walls.push(
      x(-2.4, 7, 8.8),
      y(4.8, -4.9, 30.2, level === 4 ? row("right", 4.8, -4.7, "154") : row("right", 4.8, -4.7, "144", "142", "140", "138")),
      y(7, -2.4, 28, row("left", 7, 2.6, "143", "141", ...(level === 2 ? [] : ["139"]), "137", ...(level === 4 ? ["135"] : []))),
      y(44, -2.4, 28, [...row("right", 44, -2.2, "119"), ...(level === 3 ? row("right", 44, 15.7, "121") : doors("right", [17, "121"]))]),
      y(46, -4.6, 30.2, [...(central ? [swing(-2.1, -0.9, "114", "left")] : doors("left", [-1.5, "114"])), ...row("left", 46, 0.7, "116", "118", "120", "122", "124")]),
      x(28, 7, 44, [
        { kind: "open", a: 7.4, b: 11.2 },
        ...(central ? [...row("bottom", 28, 11.4, "135", "133", "131", "129"), ...doors("bottom", [25.2, "127"]), ...row("bottom", 28, 26.6, "125", "123")]
          : [...row("bottom", 28, 11.4, "133", "131"), ...doors("bottom", [19.5, "129"]), ...row("bottom", 28, 21.5, "127", "125")]),
        { kind: "open", a: 36, b: 39.8 },
      ]),
      x(30.2, level >= 3 ? 7 : 4.8, 46, [
        ...(level === 2 ? doors("top", [9, "136"]) : [swing(8.4, 9.6, level === 3 ? "136" : "134", "top")]),
        ...(level === 4 ? [] : doors("top", [12.8, "134"])),
        ...row("top", 30.2, 14.6, "132", "130", "128"),
        swing(41.8, 43, "126", "top"),
      ]),
      y(40, 30.2, 35),
      y(44.8, 30.2, 35),
      x(35, 40, 44.8, [{ kind: "window", a: 40.7, b: 44.1 }]),
    );
    slabs.push([40, 44.8, 30.2, 35]);
    rooms.push({ name: id + "126 study", at: [42.4, 31.1] });
    lights.push([42.4, 33]);
    fixtures.push({ rect: [41.9, 42.9, 32.85, 33.15], y: 2.81, h: 0.035, surface: "glow", color: [1, 0.96, 0.88, 1] });
    furniture.push({ kind: "roundTable", at: [42.4, 33], count: 4 }, { kind: "bookcase", at: [40.3, 32.6], turn: 90, size: [2, 0.35, 1.8] });
    rooms.push({ name: "East court", at: [45, 14] }, { name: "South hall", at: [18, 29] });
    lights.push([6, 2], [6, 11], [6, 20], [45, 5], [45, 14], [45, 23], [7, 29], [17, 29], [27, 29], [37, 29]);
    if (central) {
      slabs.push([46, 50, -3.5, 0.5]);
      walls.push(x(-3.5, 46, 50), x(0.5, 46, 50), y(50, -3.5, 0.5, [windowAt(-1.5, 1.1)]));
      rooms.push({ name: id + "114 study", at: [47, -1.5] });
      furniture.push({ kind: "pedestalTable", at: [48.5, -1.5], count: 4 });
    }
  }
  if (central) {
    // The west court hall widens at the offset before continuing along the stair wall.
    slabs.push([-31, -28.7, -4.9, 10], [-32.7, -28.7, 10, 14], [-32.7, -30.4, 14, 42], [-32.7, -4, 42, 44.2]);
    walls.push(
      y(-31, -4.9, 10, level === 2 ? row("right", -31, -4.7, "029", "031", "033") : row("right", -31, -4.7, "025", "027", "029")),
      x(10, -32.7, -31), x(14, -30.4, -28.7),
      y(-28.7, -2.5, 14, row("left", -28.7, 0, "051")),
      y(-32.7, 10, 44.2, [
        { kind: "open", a: 28, b: 31.8 },
        ...(level === 2 ? [...row("right", -32.7, 10.1, "035", "037", "039", "041", "043"), ...row("right", -32.7, 32, "045", "047")] :
          [...row("right", -32.7, 10.1, "031", "033", "035", "037"), ...row("right", -32.7, 32, "039", "041", "077", "026")]),
      ]),
      y(-30.4, 14, 42, row("left", -30.4, 18.1, "049", ...(level === 2 ? [] : ["047", "045", "043"]))),
      x(42, -30.4, -4, [...doors("bottom", [-27, "075"]), ...row("bottom", 42, -23.5, "073", "071", "069", "067", "065"),
        ...(level === 2 ? doors("bottom", [-5.5, "000S7"]) : [])]),
      x(44.2, -32.7, -4, level === 2 ? row("top", 44.2, -32.5, "026", "028", "032") :
        [swing(-28, -26.6, "028", "top"), ...row("top", 44.2, -24.7, "030", "032")]),
    );
    if (level === 3) {
      slabs.push([-4, 7, 42, 44.2], [4.8, 7, 30.2, 42]);
      walls.push(
        x(42, -4, 4.8),
        x(44.2, -4, 7, [{ kind: "open", a: 3.8, b: 5.8 }]),
        y(4.8, 30.2, 42, row("right", 4.8, 33, "046")),
        y(7, 30.2, 44.2, row("left", 7, 34.1, "044", "042", "040")),
      );
      lights.push([6, 35], [5, 43]);
    } else walls.push(y(-4, 42, 44.2));
    rooms.push({ name: "West court", at: [-31.55, 21] }, { name: "Alumni Lawn hall", at: [-6, 43] });
    lights.push([-30, 2], [-30, 11], [-31.55, 20], [-31.55, 29], [-31.55, 38], [-24, 43], [-15, 43], [-6, 43]);
    if (level === 2) {
      slabs.push([-21.6, -16, -4.9, -0.1]);
      walls.push(y(-21.6, -4.9, -0.1), y(-16, -4.9, -0.1), x(-0.1, -21.6, -16, [windowAt(-20, 0.55), windowAt(-18, 0.55)]));
      areas.push({ rect: [-21.6, -16, -4.9, -0.1], floor: { kind: "tile" } });
      rooms.push({ name: "2055 kitchen", at: [-17.6, -3.75] });
      lights.push([-19, -2.5]);
      furniture.push({ kind: "fridge", at: [-21, -4.3], turn: 90 },
        { kind: "sinkCounter", at: [-21.18, -2.5], turn: 90, size: [2.5, 0.62] },
        { kind: "drawers", at: [-19.5, -4.5], turn: 180, size: [2, 0.64, 0.86] },
        { kind: "pedestalTable", at: [-17.7, -1.9], count: 4 });
      ebiRange(fixtures, -19.9, -4.18);
    } else {
      slabs.push([3.8, 5.8, 44.2, 50]);
      walls.push(y(3.8, 44.2, 50, row("right", 3.8, 44.4, "034")), y(5.8, 44.2, 50, row("left", 5.8, 44.4, "038")),
        x(50, 2.4, 7.2, [swing(4.15, 5.45, "036", "top")]));
      bayStudy(-27.3, 44.2, 6.3, "3028");
      bayStudy(4.8, 50, 3.8, "3036");
    }
    // Four bedrooms and a bath open onto the suite hall.
    slabs.push([-48, -33, -8.6, -7], [-43, -39, -12, -8.6], [-42.8, -39.2, -13, -12]);
    walls.push(
      y(-48, -8.6, -7, row("right", -48, -7, "<018A")),
      x(-8.6, -48, -43, row("bottom", -8.6, -48, "018B", "018E")),
      x(-8.6, -39, -33, row("bottom", -8.6, -39, "018C")),
      y(-33, -8.6, -7, row("left", -33, -7, "<018D")),
      y(-43, -12, -8.6), y(-39, -12, -8.6),
      x(-12, -43, -42.8), x(-12, -39.2, -39), x(-13, -41.8, -40.2, [windowAt(-41, 0.42)]),
    );
    paths.push({ points: [[-42.8, -12], [-41.8, -13]], t: 0.13, openings: [windowAt(0.7, 0.38)] },
      { points: [[-40.2, -13], [-39.2, -12]], t: 0.13, openings: [windowAt(0.7, 0.38)] });
    if (level === 2) {
      // A strand of lights follows the three faces of the bay.
      const bay = [[-42.7, -11.9], [-41.75, -12.85], [-40.25, -12.85], [-39.3, -11.9]] as const;
      for (let i = 1; i < bay.length; i++) {
        const [a, b] = bay[i - 1]!, [c, d] = bay[i]!;
        let from: PlanBeam["from"] = [a, b, 2.49];
        for (let k = 1; k <= 8; k++) {
          const t = k / 8, u = a + (c - a) * t, w = b + (d - b) * t, h = 2.49 - 0.22 * Math.sin(Math.PI * t);
          const to: PlanBeam["to"] = [u, w, h];
          beams.push({ from, to, size: [0.009, 0.009], color: walnut });
          fixtures.push({ rect: [u - 0.016, u + 0.016, w - 0.016, w + 0.016], y: h - 0.046, h: 0.05, color: [1, 0.83, 0.52, 1], surface: "glow" });
          from = to;
        }
      }
    }
    areas.push({ rect: [-48, -33, -8.6, -7], floor: { kind: "wood", color: [0.49, 0.29, 0.19, 1] } },
      { rect: [-43, -39, -13, -8.6], floor: { kind: "wood", color: [0.49, 0.29, 0.19, 1] },
      ceiling: { kind: "plain", height: 2.85 } });
    rooms.push({ name: id + "018 living room", at: [-41, -9] }, { name: id + "018 suite hall", at: [-34, -7.8] });
    lights.push([-41, -10]);
    furniture.push(
      { kind: "armchair", at: [-42, -11.65], turn: 155, color: [0.64, 0.46, 0.31, 1] },
      { kind: "armchair", at: [-40.35, -11.65], turn: -155, color: [0.72, 0.62, 0.5, 1] },
      { kind: "sofa", at: [-39.6, -9.82], turn: -90, color: walnut },
    );
    const ash = [0.31, 0.26, 0.24, 1] as const;
    fixtures.push(
      { rect: [-41.42, -40.92, -12.23, -11.73], y: 0.06, h: 0.48, color: ash, surface: "solid" },
      { rect: [-41.55, -40.45, -10.56, -9.76], y: 0.06, h: 0.36, color: ash, surface: "solid" },
    );
  }
  if (upper) {
    const annex = level !== 3;
    slabs.push([-28.7, -24.2, -12, -7], [-28.7, -24.2, -13.2, -12]);
    walls.push(y(-28.7, -12, -7), y(-24.2, -12, -7, annex ? [portal(-11.8, -10.6, central ? "020A" : "018A", "left")] : undefined),
      x(-13.2, -27.5, -25.4, [windowAt(-27.15), windowAt(-26.45), windowAt(-25.75)]));
    paths.push({ points: [[-28.7, -12], [-27.5, -13.2]], t: 0.13, openings: [windowAt(0.85)] },
      { points: [[-25.4, -13.2], [-24.2, -12]], t: 0.13, openings: [windowAt(0.85)] });
    if (annex) {
      slabs.push([-24.2, -22, -12, -9.9]);
      walls.push(x(-12, -24.2, -22), x(-9.9, -24.2, -22), y(-22, -12, -9.9));
      rooms.push({ name: id + (central ? "020A" : "018A") + " annex", at: [-23.5, -11] });
      furniture.push({ kind: "bookcase", at: [-22.3, -11], turn: -90, size: [1.5, 0.35, 1.7] });
    }
    rooms.push({ name: id + (central ? "020" : "018") + " lounge", at: [-25.5, -9.4] });
    lights.push([-26.4, -10]);
    for (const u of [-26.93, -25.97]) furniture.push({ kind: "armchair", at: [u, -12.16], turn: 180, color: leather });
    for (const w of [-11.38, -10.43]) furniture.push({ kind: "armchair", at: [-28.1, w], turn: 90, color: leather });
    furniture.push({ kind: "roundTable", at: [-26.45, -10.8], size: [0.88, 0.88, 0.42], color: [0.63, 0.4, 0.24, 1], trim: walnut });
    for (const u of [-27.94, -26.87]) {
      furniture.push({ kind: "table", at: [u, -8.55], size: [1.06, 0.76], color: [0.91, 0.87, 0.8, 1] });
      for (const side of [-1, 1]) furniture.push({ kind: "diningChair", at: [u, -8.55 + side * 0.56], turn: side === 1 ? 0 : 180, color: walnut, trim: walnut });
    }
    areas.push({ rect: [-28.7, -24.2, -13.2, -7], ceiling: { kind: "tile", height: 2.85 } });
    const strip = (rect: PlanRect) => fixtures.push({ rect, y: 2.817, h: 0.026, surface: "glow", color: [1, 0.96, 0.88, 1] });
    for (const u of [-27.8, -25.1]) strip([u, u + 0.05, -11.7, -7.9]);
    for (const w of [-11.7, -7.95]) strip([-27.75, -25.1, w, w + 0.05]);
    fixtures.push({ rect: [-24.31, -24.27, -9.7, -7.7], y: 0.94, h: 1.18, color: [0.68, 0.7, 0.69, 1], surface: "detail" });
    // Carpet borders and wayfinding at the west lift lobby.
    const trim = (rect: PlanRect, y: number, h: number) => fixtures.push({ rect, y, h, color: walnut, surface: "detail" });
    trim([-28.7, -21.7, -7, -6.8], 0, 0.012);
    walls.push(y(-31, -7, -4.9, [{ kind: "door", a: -6.82, b: -5.08 }]));
    trim([-31, -30.8, -7, -4.9], 0, 0.012);
    for (const u of [-30.52, -30.03, -29.54]) {
      const rect: PlanRect = [u - 0.22, u + 0.22, -6.87, -6.45];
      const color = u === -29.54 ? [0.51, 0.51, 0.5, 1] as const : [0.06, 0.2, 0.48, 1] as const;
      fixtures.push({ rect, y: 0, h: 0.76, color, surface: "solid" },
        { rect: [u - 0.23, u + 0.23, -6.88, -6.44], y: 0.76, h: 0.07, color: [0.08, 0.08, 0.09, 1], surface: "detail" },
        { rect, y: 0.83, h: 0.05, color, surface: "detail" },
        { rect: [u - 0.13, u + 0.13, -6.73, -6.59], y: 0.88, h: 0.01, color: [0.04, 0.04, 0.04, 1], surface: "detail" });
    }
    fixtures.push({ rect: [-29.18, -28.48, -6.93, -6.89], y: 1.27, h: 0.57, color: [0.86, 0.81, 0.72, 1], surface: "detail" });
    trim([-29.19, -28.47, -6.89, -6.87], 1.77, 0.08);
    for (const u of [-29.08, -28.88, -28.68]) {
      for (const w of [1.37, 1.64]) trim([u, u + 0.18, -6.89, -6.87], w, 0.02);
      for (const edge of [u, u + 0.16]) trim([edge, edge + 0.02, -6.89, -6.87], 1.39, 0.25);
    }
    // Suspended exit marker over the west corridor.
    trim([-30.87, -30.8, -6.72, -6.18], 2.53, 0.29);
    fixtures.push({ rect: [-30.8, -30.79, -6.7, -6.2], y: 2.55, h: 0.25, surface: "glow", color: [1, 0.96, 0.89, 1] });
    const red = [0.93, 0.08, 0.04, 1] as const;
    for (const [a, b, c, d] of [[0, 0, 0, 1], [0, 0, 0.6, 0], [0, 0.5, 0.5, 0.5], [0, 1, 0.6, 1],
      [0.85, 0, 1.45, 1], [0.85, 1, 1.45, 0], [1.75, 0, 1.75, 1], [2, 1, 2.7, 1], [2.35, 0, 2.35, 1]] as const)
      beams.push({ from: [-30.77, -6.25 - a * 0.15, 2.59 + b * 0.17], to: [-30.77, -6.25 - c * 0.15, 2.59 + d * 0.17],
        color: red, size: [0.024, 0.024], glow: true });
    if (central) {
      trim([-30.94, -30.89, -4.67, -2.97], 0.87, 1.22);
      fixtures.push({ rect: [-30.93, -30.87, -4.62, -3.02], y: 0.92, h: 1.12, color: [0.09, 0.51, 0.68, 1], surface: "detail" });
      for (const [i, w] of [-4.46, -4.12, -3.8, -3.45].entries()) fixtures.push({
        rect: [-30.87, -30.86, w, w + 0.26], y: 1.09 + (i % 2) * 0.23, h: 0.39, color: [1, 0.92 - i * 0.09, 0.74, 1], surface: "detail" });
    }
  }
  if (central) {
    const end = level === 3 ? 31 : 19;
    slabs.push([-61, -58.8, -4.9, end]);
    walls.push(
      y(-61, -4.9, end, level === 2 ? row("right", -61, -4.8, "008", "006") : row("right", -61, -3.9, "008", "006", "004", "002")),
      y(-58.8, -4.9, end, [{ kind: "open", a: 13, b: 16.8 }, ...(level === 2 ? [...doors("left", [-4, "015"], [0, "011"]), ...row("left", -58.8, 3.5, "007"), ...row("left", -58.8, 16.9, "005")]
        : [...row("left", -58.8, -4.7, "015", "011", "007", "009"), ...row("left", -58.8, 16.9, "005", "003", "001")])]),
      // Suite 3000 lies across the end of the wing, with a stair of its own to two rooms upstairs.
      x(end, -61, -58.8, level === 3 ? row("top", 31, -66.475, "000") : undefined),
    );
    rooms.push({ name: "West wing", at: [-59.9, 10] });
    lights.push([-60, 2], [-60, 12]);
    if (level === 3) {
      lights.push([-60, 21], [-60, 29]);
      rooms.push({ name: "West wing return", at: [-59.9, 28] });
    }
  }
  if (level >= 3) {
    slabs.push([-64.6, -61, -7, -4]);
    walls.push(x(-7, -64.6, -61), x(-4, -64.6, -61), y(-64.6, -7, -4, [windowAt(-5.5, 0.85)]));
    if (!central) walls.push(y(-61, -4.9, -4));
    rooms.push({ name: id + "010 study", at: [-61.7, -6] });
    furniture.push({ kind: "pedestalTable", at: [-63.1, -5.8], count: 4 });
    lights.push([-63, -5.8]);
  }
  if (level === 3) {
    slabs.push([7, 11, 30.2, 34]);
    walls.push(y(11, 30.2, 34), x(34, 7, 11, [windowAt(9, 1)]));
    rooms.push({ name: "3136 study", at: [9, 31] });
    furniture.push({ kind: "pedestalTable", turn: 90, at: [9, 32.55], count: 4 });
    lights.push([9, 32.2]);
  }
  if (level === 4) {
    slabs.push([4.8, 7, 30.2, 50], [7, 11, 30.2, 34]);
    walls.push(y(4.8, 30.2, 50, [...row("right", 4.8, 30.4, "152", "150", "148"), ...row("right", 4.8, 45.9, "146")]),
      y(7, 30.2, 50, row("left", 7, 34.1, "136", "138", "140", "142")),
      x(34, 7, 11), y(11, 30.2, 34, [windowAt(32, 0.8)]),
      x(50, 3.5, 8.3, [swing(5.2, 6.5, "144", "top")]));
    furniture.push({ kind: "pedestalTable", at: [9, 32.65], count: 4 });
    rooms.push({ name: "4134 study", at: [9, 31] });
    lights.push([8, 32.5], [6, 39], [6, 46]);
    bayStudy(5.9, 50, 3.8, "4144");
    for (const w of [32, 35, 38, 41, 44, 47]) fixtures.push({ rect: [5.8, 6, w, w + 0.2], y: 2.815, h: 0.03,
      surface: "glow", color: [1, 0.96, 0.88, 1] });
  }
  // The upper floor of suite 3000, over its stair.
  if (level === 4) unit("4000", "top", 31, -57.275);
  // The swing-door kit includes its own casing.
  for (const { dir, at, openings } of walls) for (const opening of openings ?? []) {
    if (opening.kind !== "door" || opening.hinge) continue;
    const { a, b, head = 2.3 } = opening;
    const frame = (lo: number, hi: number, y: number, h: number) => {
      const rect: PlanRect = dir === "x" ? [lo, hi, at - 0.11, at + 0.11] : [at - 0.11, at + 0.11, lo, hi];
      fixtures.push({ rect, y, h, color: walnut, surface: "detail" });
    };
    for (const edge of [a, b]) frame(edge - 0.04, edge + 0.04, 0, head);
    frame(a - 0.04, b + 0.04, head, 0.09);
  }
  for (const { rect, up, first, last } of cores) {
    if (level < first || level > last) continue;
    const [a, b, c, d] = rect;
    slabs.push(rect);
    if (up !== "right") walls.push(y(a, c, d));
    if (up !== "left") walls.push(y(b, c, d));
    if (up !== "bottom") walls.push(x(c, a, b));
    if (up !== "top") walls.push(x(d, a, b));
  }
  // Rooms that reach past the end of their hall need the rest of the wall it stands on.
  for (const f of fronts) {
    let open: [number, number][] = [[f.from, f.to]];
    for (const w of walls) if (w.dir === f.dir && Math.abs(w.at - f.at) < JOIN) open = open.flatMap(([a, b]): [number, number][] => [[a, Math.min(b, w.from)], [Math.max(a, w.to), b]].filter(([p, q]) => q! - p! > JOIN) as [number, number][]);
    walls.push(...open.map(([from, to]) => ({ ...f, from, to })));
  }
  const inside = joinRooms(units.map((u) => u.rooms));
  return {
    id,
    y: (level - 1) * 4,
    finish: {
      floor: { kind: "carpet", color: [0.55, 0.46, 0.38, 1] },
      ceiling: { kind: "tile", height: 2.85, lights: { kind: "can", every: [3, 3] } },
      wall: { kind: "paint", color: [0.89, 0.84, 0.73, 1] },
      base: { height: 0.11, color: walnut },
    },
    slabs: [...slabs, ...units.flatMap((u) => u.slabs)],
    walls: once([...walls, ...inside.walls], JOIN),
    rooms: [...rooms, ...inside.rooms],
    lights,
    furniture: [...furniture, ...inside.furniture],
    paths,
    beams: [...beams, ...inside.beams],
    areas: [...areas, ...inside.areas],
    fixtures: [...fixtures, ...inside.fixtures],
    hideLamps: true,
  };
}

const FLOORS = [1, 2, 3, 4].map(floor);

export const EBI_RESIDENCE: InteriorPlan = {
  slug: "ebiResidence",
  buildingId: "relation/10625821",
  entranceNames: ["EBI residential halls"],
  grid: 58.9,
  elevation: 2100,
  storey: 4,
  dimensions: { snapPx: 0.01, windowSill: 0.72, windowHead: 2.57 },
  windowRows: 6,
  leverColor: [0.77, 0.76, 0.73, 1],
  plaque: { back: "#efe4d1", edge: "#574535", ink: "#42342b", stripe: "#91b2b5" },
  finish: { door: [0.53, 0.27, 0.15, 1] },
  frame: { px: [0, 0], uw: [-29.5, -94.85], pxPerM: 1, top: "-w" },
  floors: FLOORS,
  closedStairs: true,
  stairs: [...cores.flatMap(({ rect, up, first, last }) =>
    Array.from({ length: last - first }, (_, i): PlanStair => ({
      from: String(first + i),
      to: String(first + i + 1),
      rect,
      up,
      shape: "switchback",
    })),
  ), ...EBI_UNITS.flatMap(({ floor: from, stair }): PlanStair[] => (stair && from === "3" ? [{ from, to: "4", rect: stair, up: "bottom", shape: "switchback" }] : []))],
  elevators: [
    { car: "E2", at: [-26.6, -2.5], faces: "top", floors: ["1", "2", "3", "4"] },
    { car: "E3", at: [-24, -2.5], faces: "top", floors: ["1", "2", "3", "4"] },
    { car: "E4", at: [8.8, -8.7], faces: "left", floors: ["1", "2", "3", "4"] },
    { car: "E5", at: [8.8, -6.1], faces: "left", floors: ["1", "2", "3", "4"] },
  ],
};
