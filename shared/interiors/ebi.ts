import type { InteriorPlan, PlanFloor, PlanOpening, PlanWall, Side, PlanRoom, PlanPoint, PlanRect, PlanStair } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";

// Metres from the west jamb wall of the E4/E5 lobby, along West End and towards Alumni Lawn.
const x = (at: number, from: number, to: number, openings?: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 0.13, openings });
const y = (at: number, from: number, to: number, openings?: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 0.13, openings });

// Switchback footprints include the landing on the corridor side.
const cores: { rect: PlanRect; up: "top" | "bottom" | "left"; first: number; last: number }[] = [
  { rect: [20, 25.5, -11, -4.6], up: "top", first: 1, last: 4 },
  { rect: [7.4, 11.2, 19.6, 26], up: "top", first: 2, last: 4 },
  { rect: [36, 39.8, 19.6, 26], up: "top", first: 2, last: 4 },
  { rect: [-53, -49, -4.9, 1.5], up: "bottom", first: 2, last: 4 },
  { rect: [-37.4, -31, 28, 31.8], up: "left", first: 2, last: 3 },
  { rect: [-8, -4.2, 35.6, 42], up: "top", first: 2, last: 3 },
];

function floor(level: number): PlanFloor {
  const id = String(level);
  const doors = (on: Side, ...positions: [number, string][]): PlanOpening[] =>
    positions.map(([at, suffix]) => ({ kind: "shut", a: at - 0.48, b: at + 0.48, sign: { text: id + suffix, on } }));
  const upper = level > 1;
  const central = level === 2 || level === 3;
  const west = upper ? -61 : -22;
  const east = upper ? 46 : 39;
  const slabs: PlanRect[] = [
    [west, 4.8, -7, -4.9],
    [4.8, 8.8, -10, -2.4],
    [8.8, east, -4.6, -2.4],
  ];
  const rooms: PlanRoom[] = [
    { name: "Lift lobby", at: [6.6, -6] },
    { name: "West End hall", at: [west + 2, -6] },
    { name: "Kirkland hall", at: [east - 3, -3.5] },
  ];
  const lights: PlanPoint[] = [
    [6.6, -7],
    [13, -3.5],
    [22.7, -3.5],
    [32, -3.5],
    [east - 1, -3.5],
  ];
  for (let u = west + 2; u < 2; u += 9) lights.push([u, -6]);
  const cross: PlanOpening[] = central ? [{ kind: "open", a: -31, b: -28.7 }] : [];
  const north =
    level === 1
      ? doors("bottom", [-17, "020B"], [-13, "020C"], [-7, "020D"], [-3, "020E"])
      : level === 4
        ? doors("bottom", [-55, "013"], [-49, "015"], [-43, "016"], [-17, "020"], [-10, "020B"], [-4, "020D"])
        : doors("bottom", [-57, "012"], [-53, "014"], [-49, "016"], [-43, "018"], [-17, "022"], [-9, "022C"], [-4, "022D"]);
  const south =
    level === 1
      ? doors("top", [-19, "021"], [-15, "023"], [-10, "025"], [-6, "027"], [-2, "029"])
      : level === 4
        ? doors("top", [-57, "009"], [-40, "019"], [-16, "029"], [-12, "031"], [-7, "033"], [-2, "037"])
        : doors("top", [-40, "019"], [-36, "021"], [-33, "023"], [-19, "025"], [-15, "026"], [-10, "028"]);
  const walls = [
    y(4.8, -10, -7),
    y(8.8, -10, -4.6),
    x(
      -4.6,
      8.8,
      20,
      level === 4
        ? doors("bottom", [10, "104"], [15, "106"])
        : doors("bottom", [10, upper ? "104" : "102"], [14, upper ? "106" : "104"], [17, upper ? "106A" : "106"]),
    ),
    x(-4.6, 25.5, east, doors("bottom", [28, "108"], [32, level === 4 ? "112A" : "110"], [37, "112"])),
    x(
      -2.4,
      8.8,
      upper ? 44 : east,
      doors(
        "top",
        [11, "101"],
        [15, level === 4 ? "105" : "103"],
        [18, level === 4 ? "107" : "105"],
        [22, level === 4 ? "109" : "107"],
        [26, level === 4 ? "111" : "109"],
        [30, level === 4 ? "112C" : "111"],
        [34, "113"],
        [37, "115"],
      ),
    ),
    y(west, -7, -4.9),
    x(-7, west, 4.8, [...north, ...cross]),
    x(-4.9, west, 4.8, [...south, ...cross, ...(upper ? [{ kind: "open" as const, a: -53, b: -49 }] : [])]),
  ];
  const furniture: PlanFurniture[] = [];
  if (!upper) {
    slabs.push([0, 4.8, 0, 2.8], [4.8, 8.8, -2.4, 2.8]);
    walls.push(
      y(0, 0, 2.8, [{ kind: "exit", name: "EBI courtyard", a: 0.65, b: 2.05 }]),
      x(0, 0, 4.8),
      x(2.8, 0, 8.8),
      y(8.8, -2.4, 2.8),
      y(4.8, -4.9, 0),
      x(-10, 4.8, 8.8),
      y(east, -4.6, -2.4),
    );
    lights.push([2, 1.4]);
  } else {
    // Lounge 102 caps the elevator lobby. The corridor wraps around the open east court.
    slabs.push([0, 9, -15.6, -10], [4.8, 7, -2.4, 26], [44, 46, -2.4, 26], [4.8, 46, 26, 28.2]);
    walls.push(
      x(-10, 0, 9, [{ kind: "open", a: 5, b: 8.4 }]),
      y(0, -15.6, -10),
      y(9, -15.6, -10),
      x(-15.6, 0, 9, [
        { kind: "window", a: 1, b: 3.5 },
        { kind: "window", a: 5.5, b: 8 },
      ]),
      x(-2.4, 7, 8.8),
      y(4.8, -4.9, 28.2, doors("right", [1, "144"], [6, "142"], [12, "140"], [18, level === 2 ? "140A" : "139"], [24, "138"])),
      y(7, -2.4, 26, doors("left", [2, "143"], [6, "141"], [16, "137"])),
      y(44, -2.4, 26, doors("right", [4, "118"], [9, "119"], [15, "120"], [21, "121"])),
      y(46, -4.6, 28.2, doors("left", [1, "114"], [6, "116"], [11, "122"], [15, "124"], [24, "128"])),
      x(26, 7, 44, [
        { kind: "open", a: 7.4, b: 11.2 },
        ...doors("bottom", [13, "135"], [17, "133"], [21, "131"], [25, "129"], [29, "127"], [33, "125"]),
        { kind: "open", a: 36, b: 39.8 },
      ]),
      x(28.2, level === 3 ? 7 : 4.8, 46, [
        ...doors("top", [9, "136"], [14, "134"], [19, "132"], [24, "130"], [37, "124A"]),
        { kind: "door", a: 41.8, b: 43 },
      ]),
      y(40, 28.2, 33),
      y(44.8, 28.2, 33),
      x(33, 40, 44.8, [{ kind: "window", a: 40.7, b: 44.1 }]),
    );
    slabs.push([40, 44.8, 28.2, 33]);
    rooms.push({ name: id + "126 study", at: [42.4, 29.1] });
    lights.push([42.4, 31]);
    furniture.push({ kind: "roundTable", at: [42.4, 31], count: 4 }, { kind: "bookcase", at: [40.3, 30.6], turn: 90, size: [2, 0.35, 1.8] });
    rooms.push({ name: id + "102 lounge", at: [5, -12] }, { name: "East court", at: [45, 14] }, { name: "South hall", at: [18, 27] });
    lights.push([4, -13], [6, 2], [6, 11], [6, 20], [45, 5], [45, 14], [45, 23], [7, 27], [17, 27], [27, 27], [37, 27]);
    furniture.push(
      { kind: "roundTable", at: [2.4, -12.9], count: 4 },
      { kind: "sofa", at: [6.6, -14.8], turn: 180, color: [0.43, 0.18, 0.14, 1] },
      { kind: "armchair", at: [8.2, -12.4], turn: -90 },
      { kind: "roundTable", at: [6.6, -13], size: [0.85, 0.85, 0.45] },
      { kind: "bookcase", at: [1.3, -10.3], size: [1.8, 0.35, 1.8] },
    );
  }
  if (central) {
    slabs.push([-31, -28.7, -4.9, 42], [-31, -4, 42, 44.2], [-34, -26, -12.8, -7]);
    walls.push(
      y(-31, -4.9, 44.2, [
        { kind: "open", a: 28, b: 31.8 },
        ...doors("right", [1, "029"], [7, "031"], [14, "037"], [18, "039"], [22, "041"], [26, "043"], [34, "045"]),
      ]),
      y(-28.7, -4.9, 42, doors("left", [8, "032"], [15, "033"], [20, "035"], [30, "047"])),
      x(42, -28.7, -4, [{ kind: "open", a: -8, b: -4.2 }, ...doors("bottom", [-22, "063"], [-17, "065"], [-13, "067"], [-9, "069"])]),
      x(44.2, -31, -4, doors("top", [-24, "051"], [-19, "055"], [-14, "057"], [-9, "059"])),

      y(-34, -12.8, -7),
      y(-26, -12.8, -7),
      x(-12.8, -34, -26, [
        { kind: "window", a: -33, b: -30.8 },
        { kind: "window", a: -29.2, b: -27 },
      ]),
    );
    if (level === 3) {
      slabs.push([-4, 7, 42, 44.2], [4.8, 7, 28.2, 42]);
      walls.push(
        x(42, -4, 4.8),
        x(44.2, -4, 7),
        y(4.8, 28.2, 42, doors("right", [37, "046"])),
        y(7, 28.2, 44.2, doors("left", [33, "044"], [38, "042"])),
      );
      lights.push([6, 35], [5, 43]);
    } else walls.push(y(-4, 42, 44.2));
    rooms.push({ name: id + "020 lounge", at: [-30, -9] }, { name: "West court", at: [-30, 21] }, { name: "Alumni Lawn hall", at: [-6, 43] });
    lights.push([-30, -10], [-30, 2], [-30, 11], [-30, 20], [-30, 29], [-30, 38], [-24, 43], [-15, 43], [-6, 43]);
    furniture.push(
      { kind: "sofa", at: [-32, -12], turn: 180 },
      { kind: "armchair", at: [-33.2, -9.5], turn: 90 },
      { kind: "roundTable", at: [-32, -10.3], size: [0.95, 0.95, 0.42] },
      { kind: "roundTable", at: [-28, -10.5], count: 4 },
    );
  }
  for (const { rect, up, first, last } of cores) {
    if (level < first || level > last) continue;
    const [a, b, c, d] = rect;
    slabs.push(rect);
    walls.push(y(a, c, d));
    if (up !== "left") walls.push(y(b, c, d));
    if (up !== "bottom") walls.push(x(c, a, b));
    if (up !== "top") walls.push(x(d, a, b));
  }
  return {
    id,
    y: (level - 1) * 4,
    finish: {
      floor: { kind: "carpetTile", color: [0.32, 0.33, 0.32, 1] },
      ceiling: { kind: "tile", height: 2.85, lights: { kind: "can", every: [3, 3] } },
      wall: { kind: "paint", color: [0.89, 0.84, 0.73, 1] },
      base: { height: 0.15, color: [0.29, 0.15, 0.08, 1] },
    },
    slabs,
    walls,
    rooms,
    lights,
    furniture,
  };
}

export const EBI_RESIDENCE: InteriorPlan = {
  slug: "ebiResidence",
  buildingId: "relation/10625821",
  entranceNames: ["EBI residential halls"],
  grid: 58.9,
  elevation: 2100,
  storey: 4,
  frame: { px: [0, 0], uw: [-29.5, -94.85], pxPerM: 1, top: "-w" },
  floors: [1, 2, 3, 4].map(floor),
  stairs: cores.flatMap(({ rect, up, first, last }) =>
    Array.from({ length: last - first }, (_, i): PlanStair => ({
      from: String(first + i),
      to: String(first + i + 1),
      rect,
      up,
      shape: "switchback",
    })),
  ),
  elevators: [
    { car: "E2", at: [-26.6, -4.9], faces: "top", floors: ["2", "3", "4"] },
    { car: "E3", at: [-24, -4.9], faces: "top", floors: ["2", "3", "4"] },
    { car: "E4", at: [8.8, -8.7], faces: "left", floors: ["1", "2", "3", "4"] },
    { car: "E5", at: [8.8, -6.1], faces: "left", floors: ["1", "2", "3", "4"] },
  ],
};
