import { gridPoint, toGrid } from "../../shared/grid";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { emptyMesh, vert, tri, type V } from "./buildingGeometry";
import type { InteriorBuild, InteriorStorey } from "./interiorParts";
import type { BuildingEntrance } from "./buildingEntrances";
import { furnishBedroom } from "./warrenBedroom";
import { suite } from "./residenceSuite";
import { commons } from "./residenceCommons";
import { R, P, wingParts, iron, ivory, lamp, steel, type Wing, type Residence } from "./residenceParts";
import { residencePrint } from "./residencePrint";

// Horizontal axes are the long corridors of the plan-derived exterior volumes.
// Turning the local frame at each elbow keeps the glazing on the court side.
interface Hall {
  name: string;
  letter: string;
  turn: number;
  center: [number, number];
  start: number;
  end: number;
}
const elliston: Hall = { name: "Elliston", letter: "B", turn: 90, center: [211, -79.65], start: -26.7, end: 35.95 };
const delbruck: Hall = { name: "Delbruck", letter: "B", turn: 180, center: [185.5, -37.7], start: -19.5, end: 45.8 };
const rice: Hall = { name: "Rice", letter: "A", turn: -90, center: [82, -76.45], start: -44.5, end: 16.75 };
const smith: Hall = { name: "Smith", letter: "A", turn: 0, center: [118.45, -99.2], start: -30.45, end: 56.25 };

function frame(build: Residence, layer: InteriorStorey, hall: Hall, level: number) {
  const grid = KISSAM_GRID + hall.turn;
  const [u, w] = toGrid(grid, ...gridPoint(KISSAM_GRID, ...hall.center));
  return wingParts(build, layer, grid, u, w, level);
}

function outside(s: Wing, exits: BuildingEntrance[], x: number, side: number, label: string, width = 1.24, depth = 6) {
  const {
    box,
    world,
    grid,
    layer: { solid, detail, glow },
    build,
    y,
    sign,
  } = s;
  const [east, north] = world(x, depth * side),
    [nx, nz] = gridPoint(grid, 0, -side);
  exits.push({ x: east, z: north, nx, nz, y: R.elevation + y, width, height: 2.4, building: build.building, name: "Exit to " + label });
  const left = x - width / 2,
    right = x + width / 2;
  box(solid, left, right, (depth - 0.11) * side, (depth + 0.01) * side, 0, 2.52, [0.33, 0.45, 0.5, 1]);
  box(solid, left, right, (depth - 0.07) * side, (depth + 0.07) * side, 2.52, R.ceiling - 2.52, R.paper);
  for (const p of [left, right]) box(detail, p - 0.06, p + 0.06, (depth - 0.19) * side, depth * side, 0, 2.52, ivory);
  for (const z of [0, 0.98, 2.37]) box(detail, left, right, (depth - 0.19) * side, depth * side, z, 0.14, ivory);
  box(detail, left + 0.05, right - 0.05, (depth - 0.24) * side, (depth - 0.18) * side, 0.96, 0.052, steel);
  box(glow, x - 0.24, x + 0.24, (depth - 0.21) * side, (depth - 0.1) * side, 2.53, 0.18, [1, 0.12, 0.08, 1]);
  sign(x, (depth - 0.22) * side, 2.53, 0, -side, 0.46, 0.18, "EXIT");
}

function slab(s: Wing, a: number, b: number) {
  const {
    layer: { solid, detail, glow },
    box,
    finishFloor,
    disk,
  } = s;
  box(solid, a, b, -6, 6, -P.slab, P.slab, R.carpet);
  box(detail, a, b, -6, 6, R.ceiling, 0.13, ivory);
  finishFloor(a, b, -R.halfHall, R.halfHall);
  for (let x = a + 0.6; x < b; x += 0.61) box(detail, x, x + 0.021, -1.15, 1.15, R.ceiling - 0.018, 0.02, steel);
  for (const z of [-0.61, 0.61]) box(detail, a, b, z, z + 0.022, R.ceiling - 0.019, 0.02, steel);
  for (let x = a + 1.4; x < b; x += 2.95) {
    disk(detail, x, 0, R.ceiling - 0.037, 0.116, 0.037, steel);
    disk(glow, x, 0, R.ceiling - 0.05, 0.089, 0.04, lamp);
  }
}

function partition(s: Wing, a: number, b: number, side: number, at: number, label: string, white = false) {
  const {
      wall,
      box,
      door,
      layer: { solid },
    } = s,
    z = side * R.halfHall;
  const l = at - R.doorWidth / 2,
    r = at + R.doorWidth / 2;
  wall(a, l, z - 0.07, z + 0.07);
  wall(r, b, z - 0.07, z + 0.07);
  box(solid, l, r, z - 0.07, z + 0.07, P.doorHeight, R.ceiling - P.doorHeight, R.paper);
  door(at, z, true, -side, label, R.doorWidth, false, white);
}

function core(s: Wing, hall: Hall, exits: BuildingEntrance[]) {
  const {
    level,
    box,
    layer: { solid, detail, glow },
    wall,
    board,
    lift,
    finishFloor,
  } = s;
  const vestibule = level === 1 && hall === elliston;
  const gallery = vestibule;
  const h = R.halfHall;
  const paired = hall === smith || hall === delbruck;
  const liftSide = hall === smith || hall === elliston ? -1 : 1;
  slab(s, -10, -5.3);
  slab(s, 5.3, 10);
  for (const x of [-10, 10]) for (const side of [-1, 1]) wall(x - 0.07, x + 0.07, side > 0 ? h : -6, side > 0 ? 6 : -h);
  const bank = (side: number) => {
    const z = side * h;
    const cars = paired ? [-8.75, -6.55] : [-7.45];
    let last = -10;
    for (const [i, x] of cars.entries()) {
      wall(last, x - 0.66, z - 0.07, z + 0.07);
      box(solid, x - 0.66, x + 0.66, z - 0.07, z + 0.07, 2.4, R.ceiling - 2.4, R.paper);
      lift(x, z, side, hall.name + (i + 1));
      last = x + 0.66;
    }
    wall(last, -5.3, z - 0.07, z + 0.07);
  };
  wall(-10, -5.3, -6.07, -5.93);
  if (liftSide === -1) {
    bank(-1);
    if (level === 1) {
      // The lift and the kitchen share a service wall. The car opens toward the long hall.
      wall(-10, -5.3, -3.17, -3.02);
      box(detail, -10, -5.3, -6, -3.16, 0, 0.018, steel);
      box(glow, -8.5, -6.6, -4.1, -3.94, R.ceiling - 0.04, 0.04, lamp);
    }
  } else if (level === 1) {
    wall(-10, -5.3, -h - 0.07, -h + 0.07);
    box(detail, -10, -5.3, -6, -h, 0, 0.018, steel);
    box(glow, -8.5, -6.6, -3.8, -3.64, R.ceiling - 0.04, 0.04, lamp);
  } else {
    partition(s, -10, -5.3, -1, -7.6, "Bath", true);
    s.bath(-10, -5.3);
  }
  if (gallery) {
    outside(s, exits, -8.87, 1, "covered walk", 2.1);
    wall(-7.82, -5.3, 5.93, 6.07);
    finishFloor(-10, -5.3, h, 6);
    box(glow, -9.31, -9.1, 2.7, 4.4, R.ceiling - 0.046, 0.04, lamp);
    board(-5.41, 3.56, -1, 0, true, 3.1);
    s.fountain(-6.59, 5.92, -1);
  } else {
    wall(-10, -5.3, 5.93, 6.07);
    if (liftSide === 1) bank(1);
    else {
      wall(-10, -5.3, h - 0.07, h + 0.07);
      board(-7.6, h - 0.085, 0, -1, false, 2.92);
    }
  }
  if (level === 1 && liftSide === 1) board(-7.42, -h + 0.09, 0, 1, true, 3.22);
  // The white double doors swing into the lounge from a tiled vestibule.
  if (vestibule) {
    wall(5.3, 10, h - 0.07, h + 0.07);
    wall(5.3, 5.98, 5.93, 6.07);
    wall(7.22, 10, 5.93, 6.07);
    outside(s, exits, 6.6, 1, "Warren court");
    box(detail, 5.3, 10, h, 6, 0, 0.015, steel);
    box(detail, 5.34, 7.5, 2.12, 4.26, 0.017, 0.02, iron);
    box(detail, 5.89, 7.32, 4.7, 5.95, 0.017, 0.02, iron);
    wall(8.63, 8.78, h, 6);
    board(8.58, 3.4, -1, 0, false, 2.76);
    for (const z of [1.67, 4.97]) {
      box(detail, 5.19, 5.211, z - 0.43, z + 0.43, 0.18, 2.09, steel);
      box(detail, 5.39, 5.41, z - 0.43, z + 0.43, 0.18, 2.09, steel);
    }
    s.disk(glow, 6.8, 3.74, R.ceiling - 0.11, 0.26, 0.11, lamp);
  } else {
    wall(5.3, 10, 5.93, 6.07);
    wall(5.3, 10, h - 0.07, h + 0.07);
    s.fountain(8.86, h - 0.075, -1);
  }
  if (level === 0) {
    outside(s, exits, 8.8, -1, "21st Avenue", 1.92);
    wall(5.3, 7.84, -6.07, -5.93);
    wall(9.76, 10, -6.07, -5.93);
    finishFloor(5.3, 10, -6, -h);
    box(glow, 6.7, 8.7, -3.63, -3.5, R.ceiling - 0.06, 0.05, lamp);
  } else {
    wall(5.3, 10, -6.07, -5.93);
    partition(s, 5.3, 10, -1, 8.94, "Restroom", true);
    s.bath(5.3, 10);
    board(6.67, -h + 0.091, 0, 1);
  }
  if (level === 0) {
    slab(s, -5.3, 5.3);
    wall(-5.3, 5.3, -6.07, -5.93);
    wall(-5.3, 5.3, h - 0.07, h + 0.07, s.accent);
    wall(-5.38, -5.23, -6, -h);
    finishFloor(-5.3, 5.3, -6, -h);
    s.light(0, 0, 2.55);
    for (let i = -4; i <= 4; i++) {
      box(solid, i - 0.45, i + 0.45, -5.84, -5, 0, 1.16, ivory);
      box(detail, i - 0.37, i + 0.37, -5, -4.96, 0.23, 0.67, steel);
      box(detail, i - 0.28, i + 0.28, -4.96, -4.94, 0.29, 0.55, iron);
      box(detail, i - 0.38, i + 0.38, -4.98, -4.95, 0.97, 0.11, iron);
    }
  } else {
    const portal = level === 1 && (hall === smith || hall === delbruck);
    commons(s, vestibule, liftSide === -1, portal);
    if (portal) {
      // The Smith and Delbruck portals align with their towers. Their glazed
      // lobbies have an inner door beside the tables, unlike the Elliston side entry.
      const side = hall === smith ? -1 : 1;
      const edge = side < 0 ? 6 : 8.6;
      const depth = edge + 3.1;
      box(solid, -5.3, 5.3, side * edge, side * depth, -P.slab, P.slab, steel);
      box(detail, -5.3, 5.3, side * edge, side * depth, R.ceiling, 0.13, ivory);
      for (const j of [-1, 1]) {
        wall(5.3 * j - 0.07, 5.3 * j + 0.07, Math.min(side * edge, side * depth), Math.max(side * edge, side * depth));
        wall(j < 0 ? -5.3 : 1.28, j < 0 ? -1.28 : 5.3, side * depth - 0.07, side * depth + 0.07);
        s.disk(glow, j * 2, side * (depth - 1.56), R.ceiling - 0.085, 0.3, 0.08, lamp);
      }
      board(5.19, side * (edge + 1.5), -1, 0, false, 2.25);
      box(detail, -1.26, 1.26, side * (depth - 1.65), side * (depth - 0.09), 0, 0.026, iron);
      outside(s, exits, 0, side, hall === smith ? "Moore court" : "Delbruck court", 2.56, depth);
    }
  }
}

// Soft wall washes below the downlights without another point light per door.
function wallWash(s: Wing, a: number, b: number, side: number) {
  const m = s.layer.detail;
  const [nx, nz] = gridPoint(s.grid, 0, -side),
    n: V = [nx, 0, nz];
  const xCount = 8,
    yCount = 6;

  for (let j = 0; j <= yCount; j++)
    for (let i = 0; i <= xCount; i++) {
      const k = i / xCount,
        h = j / yCount;
      const [x, z] = s.world(a + (b - a) * k, side * (R.halfHall - 0.074));
      const beam = Math.exp(-((k - 0.5) ** 2) * (8 + 32 * h) - (h - 0.68) ** 2 * 5);
      const factor = 0.94 + beam * 0.33;
      const index = vert(
        m,
        [x, s.y + 0.11 + h * (R.ceiling - 0.12), z],
        n,
        [0, 0],
        [R.paper[0] * factor, R.paper[1] * factor, R.paper[2] * factor, 1],
      );
      if (i && j) {
        tri(m, index, index - 1, index - xCount - 1, n);
        tri(m, index - 1, index - xCount - 2, index - xCount - 1, n);
      }
    }
}

function bedroom(s: Wing, a: number, b: number, side: number, name: string, special: boolean) {
  const { layer, grid, world, y, box, wall, finishFloor, door, accent } = s;
  const mid = (a + b) / 2,
    x = mid - side * 0.65;
  const recess = special ? 1 : 0.36;
  const z = (R.halfHall + recess) * side,
    face = R.halfHall * side;
  const left = x - R.doorWidth / 2,
    right = x + R.doorWidth / 2;
  const l = special ? mid - 0.04 : Math.max(a, left - 0.34),
    r = Math.min(b, right + 0.34);
  if (special) {
    // B208 has an open closet inset behind the line of the door.
    wall(a, mid - 0.04, z + 0.63, z + 0.77);
    wall(mid - 0.11, mid + 0.03, z, z + 0.7);
    finishFloor(a, mid - 0.04, z, z + 0.7, true);
  } else wall(a, l, face - 0.07, face + 0.07);
  wall(r, b, face - 0.07, face + 0.07);
  if (!special && l - a > 0.8) wallWash(s, a, l, side);
  if (b - r > 0.8) wallWash(s, r, b, side);
  for (const p of special ? [r] : [l, r]) {
    wall(p - 0.07, p + 0.07, Math.min(z, face), Math.max(z, face), accent);
    box(layer.detail, p - 0.076, p + 0.076, face - side * 0.075, face, 0, R.ceiling, R.trim);
  }
  wall(l, left, z - 0.07, z + 0.07, accent);
  wall(right, r, z - 0.07, z + 0.07, accent);
  box(layer.solid, left, right, z - 0.07, z + 0.07, P.doorHeight, R.ceiling - P.doorHeight, accent);
  door(x, z, true, -side, name, R.doorWidth, special);
  if (special) {
    finishFloor(mid - 0.04, r, z, face);
    finishFloor(a, mid - 0.04, z + 0.7, face);
  } else finishFloor(l, r, Math.min(face, z), Math.max(face, z));
  finishFloor(a, b, Math.min(z, 6 * side), Math.max(z, 6 * side), true);
  box(layer.glow, x - 0.64, x + 0.64, face + side * 0.012, face + side * 0.075, R.ceiling - 0.05, 0.05, lamp);
  box(layer.glow, mid - 0.58, mid + 0.58, side * 3.52, side * 3.75, R.ceiling - 0.085, 0.079, lamp);
  const g = grid + side * 90;
  const [u, w] = toGrid(g, ...world(mid, z));
  furnishBedroom(layer, g, u, w, y, b - a, 6 - Math.abs(z), special, !special && b - a >= 4.15);
  if (special) {
    s.light(mid, -3.1, 2.5, 6, 0.88);
    // Light inner reveal on the room side, teal by the corridor.
    for (const [a, b] of [
      [l, left],
      [right, r],
    ] as const)
      box(layer.detail, a, b, z - 0.09, z - 0.07, 0.12, R.ceiling - 0.12, ivory);
    box(layer.detail, l, r, z - 0.09, z - 0.07, P.doorHeight, R.ceiling - P.doorHeight, ivory);
  }
}

// A run is numbered in drawing order. The return by the arch is a T junction,
// so a player walking the long corridor can turn into the 00 to 07 singles.
function bedrooms(s: Wing, a: number, b: number, side: number, labels: string[]) {
  const pitch = (b - a) / labels.length;
  labels.forEach((label, i) => {
    const start = a + i * pitch;
    if (i) divide(s, start, side);
    bedroom(s, start, start + pitch, side, label, false);
  });
}
function divide(s: Wing, x: number, side: number) {
  s.wall(x - 0.067, x + 0.067, side < 0 ? -6 : R.halfHall, side < 0 ? -R.halfHall : 6);
}
function endWall(s: Wing, a: number, b: number, side: number) {
  s.wall(a, b, side * 6 - 0.07, side * 6 + 0.07);
}
function sideCorridor(s: Wing, mid: number, depth: number, letter: string, first: number) {
  const h = R.halfHall;
  // +u of the branch runs along +w of the main passage.
  const t = wingParts(s.build, s.layer, s.grid + 90, s.w, -s.u - mid, s.level);
  for (const j of [-1, 1]) {
    const x = mid + j * h;
    s.wall(x - 0.07, x + 0.07, h, 6, j > 0 ? s.accent : R.paper);
    endWall(t, 6, 6 + depth, j);
  }
  s.finishFloor(mid - h, mid + h, h, 6);
  s.box(s.layer.glow, mid - 0.083, mid + 0.083, 2.4, 4.3, R.ceiling - 0.04, 0.04, lamp);
  s.fountain(mid - h - 1.38, h - 0.08, -1);
  const count = Math.floor(depth / 3.04);
  s.sign(
    mid,
    1.2,
    2.46,
    0,
    -1,
    0.63,
    0.235,
    letter + s.level + String(first).padStart(2, "0") + "–" + String(first + count * 2 - 1).padStart(2, "0"),
  );
  s.box(s.layer.detail, mid - 0.35, mid + 0.35, 1.21, 1.27, 2.42, 0.43, iron);
  slab(t, 6, 6 + depth);
  for (const side of [-1, 1]) {
    divide(t, 6, side);
    const labels = Array.from(
      { length: count },
      (_, i) => letter + s.level + String(first + 2 * (count - 1 - i) + (side > 0 ? 1 : 0)).padStart(2, "0"),
    );
    bedrooms(t, 6, 6 + depth, side, labels);
  }
  t.wall(6 + depth, 6.14 + depth, -6, 6);
  t.board(5.91 + depth, 0, -1, 0, false, 1.52);
}

function rooms(s: Wing, hall: Hall, a: number, b: number) {
  if (b - a < 0.01) return;
  const {
    box,
    layer: { glow, detail },
    sign,
    level,
  } = s;
  slab(s, a, b);
  const positive = a > 0;
  const prefix = hall.letter + level;
  const code = (n: number) => prefix + String(n).padStart(2, "0");
  const arch = positive && (hall === delbruck || hall === smith);
  const tail = !positive && (hall === elliston || hall === rice);
  const tower = hall === delbruck ? 30.6 : hall === smith ? 36.4 : hall === elliston ? -19.6 : -38.5;
  const branch = tail || (arch && level >= 2);
  const count = Math.max(1, Math.floor((b - a) / 3.12));
  const first =
    hall === elliston ? (positive ? 56 : 76) : hall === rice ? (positive ? 56 : 82) : hall === smith ? (positive ? 36 : 48) : positive ? 24 : 40;
  const labels = (length: number, side: number) =>
    Array.from({ length }, (_, i) => {
      const n = first - 2 * i;
      return code(n - (side > 0 ? 1 : 0));
    });
  // On the second floor the western corner single is the last door on the
  // south side. Its two windows face different walls, beyond the suite.
  if (hall === delbruck && positive && level >= 2) {
    const left = 24.8,
      right = 36.4,
      corner = b - 3.45;
    bedrooms(s, a, left, -1, (level <= 3 ? [24, 22, 20, 18, 16] : [20, 18, 16, 14, 12]).map(code));
    divide(s, left, -1);
    suite(s, left, right, code(level <= 3 ? 14 : 4));
    divide(s, right, -1);
    bedrooms(s, right, corner, -1, level <= 3 ? [code(14) + "E", code(10)] : [code(4) + "E", code(2)]);
    divide(s, corner, -1);
    bedroom(s, corner, b, -1, code(level <= 3 ? 8 : 0), level === 2);
    endWall(s, a, left, -1);
    endWall(s, right, b, -1);
  } else {
    bedrooms(s, a, b, -1, labels(count, -1));
    endWall(s, a, b, -1);
  }
  if (branch) {
    const lo = tower - R.halfHall,
      hi = tower + R.halfHall;
    const west = hall === delbruck;
    const before = west ? [23, 21, 19, 17, 15, 13].map(code) : labels(Math.max(1, Math.floor((lo - a) / 3.1)), 1);
    bedrooms(s, a, lo, 1, before);
    const after = west
      ? level <= 3
        ? [12, 11, 25, 9]
        : [9, 7, 5, 3]
      : hall === smith
        ? [19, 17, 15, 13, 11, 9]
        : hall === rice
          ? [79, 77, 75, 73, 71, 69, 67, 65, 63]
          : [73, 71];
    const endCount = Math.floor((b - hi) / 3.04);
    bedrooms(
      s,
      hi,
      b,
      1,
      Array.from({ length: endCount }, (_, i) => code(after[i] ?? 85 + i * 2)),
    );
    endWall(s, a, tower - 6, 1);
    endWall(s, tower + 6, b, 1);
    if (arch) {
      sideCorridor(s, tower, level === 5 ? 9.4 : 12.65, hall.letter, west && level > 3 ? 26 : 0);
    } else {
      sideCorridor(s, tower, hall === elliston ? (level === 1 ? 25.6 : 18.6) : 11.5, hall.letter, 84);
    }
  } else {
    bedrooms(s, a, b, 1, labels(count, 1));
    endWall(s, a, b, 1);
  }
  for (let j = a + 2; j < b; j += 10.4) {
    box(detail, j - 0.25, j + 0.25, -0.21, 0.21, R.ceiling - 0.027, 0.03, steel);
    for (let k = 0; k < 6; k++) box(detail, j - 0.18, j + 0.18, -0.15 + k * 0.05, -0.13 + k * 0.05, R.ceiling - 0.038, 0.025, iron);
  }
  const near = positive ? a + 0.8 : b - 0.8;
  const toward = positive ? -1 : 1;
  const low = arch && level >= 2 ? 0 : first - count * 2 + 1;
  const high = hall === delbruck && positive && level >= 2 ? (level <= 3 ? 25 : level === 5 ? 31 : 33) : first;
  const range = code(low) + "–" + high;
  box(detail, near - 0.035, near + 0.035, -0.35, 0.35, 2.52, 0.33, iron);
  sign(near + toward * 0.04, 0, 2.555, toward, 0, 0.66, 0.25, range);
  const stop = positive ? b - 1.2 : a + 1.2;
  box(glow, stop - 0.045, stop + 0.045, -0.21, 0.21, 2.44, 0.17, [1, 0.12, 0.09, 1]);
  for (const q of [-1, 1]) sign(stop + q * 0.05, 0, 2.44, q, 0, 0.42, 0.17, "EXIT");
  s.light((a + b) / 2, 0, 2.51, 20, 0.53);
}

// Two orthogonal wings meet in a square return. The corridor turns around
// the service core, with drinking fountains and a directory on the far wall.
function elbow(s: Wing, end: number, other: Hall) {
  const {
    box,
    wall,
    layer: { solid, detail, glow },
    finishFloor,
    sign,
  } = s;
  const c = end + 6,
    h = R.halfHall;
  box(solid, end, c + 6, -6, 6, -P.slab, P.slab, R.carpet);
  box(detail, end, c + 6, -6, 6, R.ceiling, 0.12, ivory);
  finishFloor(end, c + 6, -6, 6);
  wall(end, c + 6, -h - 0.14, -h);
  wall(end, c - h, h, h + 0.14);
  wall(c - h - 0.14, c - h, h, 6);
  wall(c + h, c + h + 0.14, -h, 6);
  s.fountain(c, -h, 1);
  sign(c + h - 0.02, 0.15, 1.53, -1, 0, 0.73, 0.22, other.name + " →");
  box(glow, c - 0.66, c + 0.66, -0.11, 0.11, R.ceiling - 0.04, 0.04, lamp);
  box(glow, c - 0.08, c + 0.08, 2.5, 3.85, R.ceiling - 0.04, 0.04, lamp);
  s.light(c, 1.55, 2.4, 12, 0.54);
}

export function buildResidence(building: string): InteriorBuild {
  const warren = building === R.warren;
  const [first, second] = warren ? ([elliston, delbruck] as const) : ([rice, smith] as const);
  const build: Residence = { building, print: residencePrint(), walk: emptyMesh(), doors: [], elevators: [] };
  const exits: BuildingEntrance[] = [],
    floors: InteriorStorey[] = [];
  for (const level of warren ? [1, 0, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6]) {
    const layer: InteriorStorey = {
      id: String(level),
      renderGroup: level === 1 || level === 2 ? "atrium" : String(level),
      y: (level - 1) * R.rise,
      solid: emptyMesh(),
      detail: emptyMesh(),
      glass: emptyMesh(),
      glow: emptyMesh(),
      lights: [],
      seats: [],
    };
    floors.push(layer);
    const paired = level !== 0 && (warren || level <= 4);
    for (const hall of level === 0 ? [first] : !paired ? [second] : [first, second]) {
      const s = frame(build, layer, hall, level);
      const a = hall.start,
        b = level === 0 ? 10 : hall === smith && level === 6 ? 50 : hall.end;
      core(hall === smith ? wingParts(build, layer, s.grid + 180, -s.u, -s.w, level) : s, hall, exits);
      rooms(s, hall, 10, b);
      rooms(s, hall, a, -10);
      if (hall === first || !paired) s.wall(a - 0.07, a + 0.07, -6, 6);
      if (hall === second || !paired) s.wall(b - 0.07, b + 0.07, -6, 6);
      if (paired) for (const side of [-1, 1]) divide(s, hall === first ? b : a, side);
      if (hall === first && paired) elbow(s, b, second);
    }
  }
  const nearest = (door: BuildingEntrance, options: readonly BuildingEntrance[]) => {
    const distance = (d: BuildingEntrance) => Math.hypot(d.x - door.x, d.z - door.z);
    return [...options].sort((a, b) => distance(a) - distance(b))[0];
  };
  return {
    ...floors[0]!,
    storeys: floors.slice(1),
    walk: build.walk,
    roomDoors: build.doors,
    elevators: build.elevators,
    exits,
    decals: build.print.decals,
    outsideFor: nearest,
    spawn(outside) {
      const e = nearest(outside, exits)!;
      return { x: e.x + e.nx * P.spawnStep, z: e.z + e.nz * P.spawnStep, y: e.y, yaw: Math.atan2(e.nx, e.nz) };
    },
  };
}
