import { gridPoint, toGrid } from "../../shared/grid";
import { WARREN_ARCH_DOOR } from "../../shared/warrenMooreFit";
import { SMITH_LINK } from "../../shared/warrenCourtFit";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { emptyMesh, vert, tri, type V } from "./buildingGeometry";
import type { InteriorBuild, InteriorStorey } from "./interiorParts";
import type { BuildingEntrance } from "./buildingEntrances";
import { furnishBedroom } from "./warrenBedroom";
import { gridSeat, tableSeat } from "../props/furnitureSeats";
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

// The glass-fronted group study in the level-two tour. The desk and
// whiteboard are inset far enough to leave a clear path in by the hinge.
function groupStudy(s: Wing, name: string) {
  const {
    box,
    layer: { solid, detail, glow },
    wall,
    finishFloor,
    screen,
    door,
  } = s;
  const h = -R.halfHall;
  wall(-10, -9.72, h - 0.07, h + 0.07);
  screen(-9.72, -7.06, h, true, P.doorHeight);
  wall(-6, -5.3, h - 0.07, h + 0.07);
  box(solid, -9.72, -6, h - 0.07, h + 0.07, P.doorHeight, R.ceiling - P.doorHeight, R.paper);
  door(-6.53, h, true, 1, name);
  finishFloor(-10, -5.3, -6, h);
  s.sign(-7.62, h + 0.064, 1.43, 0, 1, 0.265, 0.154, name);
  box(detail, -9.92, -9.81, -5.34, -2.18, 0.95, 1.17, steel);
  box(detail, -9.808, -9.79, -5.28, -2.24, 0.99, 1.09, ivory);
  box(detail, -9.81, -9.69, -5.23, -2.3, 0.95, 0.028, steel);
  for (const x of [-9.1, -7.91, -6.72]) {
    for (const z of [-4.12, -3.48]) {
      box(solid, x - 0.59, x + 0.59, z - 0.315, z + 0.315, 0.72, 0.052, R.maple);
      for (const k of [-1, 1]) box(detail, x + k * 0.47 - 0.03, x + k * 0.47 + 0.03, z - 0.024, z + 0.024, 0, 0.72, iron);
    }
    for (const j of [-1, 1]) {
      const z = -3.8 + j * 0.989;
      box(solid, x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0.395, 0.065, steel);
      box(solid, x - 0.24, x + 0.24, z + j * 0.21, z + j * 0.27, 0.46, 0.415, ivory);
      for (const k of [-1, 1]) box(detail, x + k * 0.18 - 0.025, x + k * 0.18 + 0.025, z - 0.026, z + 0.026, 0, 0.396, iron);
      s.layer.seats!.push(tableSeat(gridSeat(s.grid, s.u + x, s.w + z, s.y, 0, -j, 0.46), 0.53, 0.772));
    }
  }
  for (const x of [-8.7, -6.5]) box(glow, x - 0.08, x + 0.08, -5, -2.58, R.ceiling - 0.06, 0.058, lamp);
  box(detail, -8.33, -7, -5.927, -5.881, 0.85, 1.49, steel);
  for (let i = 0; i < 22; i++) box(detail, -8.37, -6.96, -5.88, -5.795, 0.889 + i * 0.063, 0.041, ivory);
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
  const vestibule = level === 1 && hall !== smith;
  const gallery = vestibule && hall === elliston;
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
  } else if (level === 2 && hall === delbruck) {
    groupStudy(s, "B234");
  } else {
    partition(s, -10, -5.3, -1, -7.6, "Bath");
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
    wall(8.64, 10, h - 0.07, h + 0.07);
    wall(5.3, 5.98, 5.93, 6.07);
    wall(7.22, 10, 5.93, 6.07);
    outside(s, exits, 6.6, 1, hall === elliston ? "Warren court" : hall === rice ? "Rice court" : "Delbruck court");
    // Facing in from the red door, the hall is visible straight through
    // three full-height sidelights. The only opening is on the left.
    s.screen(5.3, 8.64, h, true, R.ceiling);
    box(detail, 5.3, 8.64, h, 6, 0, 0.015, [0.34, 0.335, 0.32, 1]);
    for (let i = 0; i < 6; i++) box(detail, 5.32 + i * 0.61, 5.33 + i * 0.61, h, 6, 0.015, 0.002, iron);
    for (let i = 1; i < 8; i++) box(detail, 5.31, 8.64, h + i * 0.61, h + 0.01 + i * 0.61, 0.015, 0.002, iron);
    box(detail, 5.34, 7.4, 2.12, 4.26, 0.017, 0.016, iron);
    box(detail, 5.91, 7.29, 4.38, 5.98, 0.017, 0.016, iron);
    wall(8.63, 8.78, h, 6);
    board(8.58, 3.55, -1, 0, false, 3.31);
    for (const z of [2.27, 4.83]) {
      s.disk(detail, 6.88, z, R.ceiling - 0.085, 0.288, 0.085, steel);
      s.disk(glow, 6.88, z, R.ceiling - 0.16, 0.251, 0.082, lamp);
    }
    // Folding yellow sign under the end window.
    for (const d of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const z = 1.67 + d * (0.139 - i * 0.021);
        box(detail, 8.04, 8.31, z - 0.019, z + 0.019, 0.096 * i, 0.099, [1, 0.76, 0.03, 1]);
      }
    box(detail, 8.06, 8.29, 1.695, 1.715, 0.546, 0.035, iron);
    s.sign(8.175, 1.804, 0.31, 0, 1, 0.225, 0.094, "CAUTION");
  } else {
    wall(5.3, 10, 5.93, 6.07);
    wall(5.3, 10, h - 0.07, h + 0.07);
    s.fountain(8.86, h - 0.075, -1);
    if (level > 1) board(6.82, h - 0.111, 0, -1, false, 2.39);
  }
  if (level === 0) {
    outside(s, exits, 8.8, -1, "21st Avenue", 1.92);
    wall(5.3, 7.84, -6.07, -5.93);
    wall(9.76, 10, -6.07, -5.93);
    finishFloor(5.3, 10, -6, -h);
    box(glow, 6.7, 8.7, -3.63, -3.5, R.ceiling - 0.06, 0.05, lamp);
  } else {
    wall(5.3, 10, -6.07, -5.93);
    if (vestibule) {
      wall(5.3, 6.32, -h - 0.07, -h + 0.07);
      wall(6.32, 6.45, -h - 0.46, -h, s.accent);
      wall(7.98, 8.12, -h - 0.46, -h, s.accent);
      wall(8.12, 10, -h - 0.07, -h + 0.07);
      wall(6.38, 6.69, -h - 0.53, -h - 0.39, s.accent);
      wall(7.75, 8.07, -h - 0.53, -h - 0.39, s.accent);
      box(solid, 6.69, 7.75, -h - 0.53, -h - 0.39, P.doorHeight, R.ceiling - P.doorHeight, s.accent);
      s.door(7.22, -h - 0.46, true, 1, "Restroom");
      finishFloor(6.38, 8.07, -h - 0.46, -h);
    } else partition(s, 5.3, 10, -1, 8.94, "Restroom");
    s.bath(5.3, 10);
    if (!vestibule) board(6.67, -h + 0.091, 0, 1);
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
    const portal = level === 1 && hall === smith;
    commons(s, vestibule, liftSide === -1, portal);
    if (portal) {
      // The stone entrance at Smith opens into a lobby beside the study bay.
      const side = -1;
      const edge = 6;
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
      outside(s, exits, 0, side, "Moore court", 2.56, depth);
    }
  }
}

// Soft wall washes below the downlights without another point light per door.
function wallWash(s: Wing, a: number, b: number, side: number) {
  const m = s.layer.detail;
  const [nx, nz] = gridPoint(s.grid, 0, -side),
    n: V = [nx, 0, nz];
  const xCount = 12,
    yCount = 9;

  for (let j = 0; j <= yCount; j++)
    for (let i = 0; i <= xCount; i++) {
      const k = i / xCount,
        h = j / yCount;
      const [x, z] = s.world(a + (b - a) * k, side * (R.halfHall - 0.074));
      const dist = (k - 0.5) * (b - a);
      const beam = Math.exp(-dist * dist * (1.1 + 5.6 * h * h) - (h - 0.63) ** 2 * 8.8);
      const shadow = 0.16 * Math.exp(-17 * Math.min(k, 1 - k)) + 0.16 * Math.exp(-12 * h) + 0.14 * Math.pow(h, 9);
      const factor = 0.855 + beam * 0.59 - shadow;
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

function bedroom(s: Wing, a: number, b: number, side: number, name: string, special: boolean, shared?: "left" | "right") {
  const { layer, grid, world, y, box, wall, finishFloor, door, accent } = s;
  const mid = (a + b) / 2,
    x = mid - side * 0.65;
  const recess = special ? 1 : R.recess;
  const z = (R.halfHall + recess) * side,
    face = R.halfHall * side;
  const left = x - R.doorWidth / 2,
    right = x + R.doorWidth / 2;
  const l = special ? mid - 0.04 : shared === "left" ? a : Math.max(a, left - 0.34),
    r = shared === "right" ? b : Math.min(b, right + 0.34);
  if (special) {
    // B208 has an open closet inset behind the line of the door.
    wall(a, mid - 0.04, z + 0.63, z + 0.77);
    wall(mid - 0.11, mid + 0.03, z, z + 0.7, accent);
    finishFloor(a, mid - 0.04, z, z + 0.7, true);
  } else wall(a, l, face - 0.07, face + 0.07);
  wall(r, b, face - 0.07, face + 0.07);
  if (!special && l - a > 0.8) wallWash(s, a, l, side);
  if (b - r > 0.8) wallWash(s, r, b, side);
  for (const p of special || shared === "left" ? [r] : shared === "right" ? [l] : [l, r]) {
    wall(p - 0.07, p + 0.07, Math.min(z, face), Math.max(z, face), accent);
    box(layer.detail, p - 0.079, p + 0.079, face - side * 0.084, face + side * 0.04, 0, R.ceiling, R.trim);
    box(layer.detail, p - 0.061, p + 0.061, face - side * 0.087, face - side * 0.084, 0, R.ceiling, [0.93, 0.63, 0.35, 1]);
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
    // Some adjacent doors share a painted recess under the strip light.
    // End the common partition at the back wall of that recess.
    const share = s.level > 0 && pitch < 3.9 && labels.length >= 3;
    const joint = share && i % 3 === 1 ? "left" : share && i % 3 === 0 && i + 1 < labels.length ? "right" : undefined;
    if (i) divide(s, start, side, joint === "left" ? R.recess : 0);
    bedroom(s, start, start + pitch, side, label, false, joint);
  });
}
function divide(s: Wing, x: number, side: number, inset = 0) {
  const h = R.halfHall + inset;
  s.wall(x - 0.067, x + 0.067, side < 0 ? -6 : h, side < 0 ? -h : 6);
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

function rooms(s: Wing, hall: Hall, a: number, b: number, exits: BuildingEntrance[]) {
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
  if (hall === delbruck && positive && level === 1) {
    // Leave the arch bay open all the way from the vestibule to the main hall.
    const x = hall.center[0] - WARREN_ARCH_DOOR.u,
      l = x - 1.69,
      r = x + 1.69;
    const depth = hall.center[1] - WARREN_ARCH_DOOR.w,
      half = WARREN_ARCH_DOOR.width / 2;
    bedrooms(s, a, l, 1, [23, 21, 19, 17, 15, 13].map(code));
    bedrooms(s, r, b, 1, [9, 7, 5, 3].map(code));
    endWall(s, a, l, 1);
    endWall(s, r, b, 1);
    for (const edge of [l, r]) s.wall(edge - 0.07, edge + 0.07, R.halfHall, depth);
    s.wall(l, x - half, depth - 0.07, depth + 0.07);
    s.wall(x + half, r, depth - 0.07, depth + 0.07);
    s.box(s.layer.solid, l, r, 6, depth, -P.slab, P.slab, steel);
    s.box(detail, l, r, 6, depth, R.ceiling, 0.13, ivory);
    s.finishFloor(l, r, R.halfHall, depth);
    s.board(l + 0.113, 4.08, 1, 0, false, 2.32);
    s.sign(r - 0.089, depth - 1.32, 1.54, -1, 0, 0.85, 0.22, "Delbruck");
    for (const z of [2.55, 5.28, 7.71]) s.box(glow, x - 0.52, x + 0.52, z - 0.09, z + 0.09, R.ceiling - 0.057, 0.053, lamp);
    s.light(x, 5.25, 2.41, 9, 0.52);
    outside(s, exits, x, 1, "Warren arch", WARREN_ARCH_DOOR.width, depth);
  } else if (branch) {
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
  const build: Residence = { building, print: residencePrint(), clear: emptyMesh(), walk: emptyMesh(), doors: [], elevators: [] };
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
      if (hall === smith && level === 1) {
        // The first bay of the glazed link meets the end of Smith.
        const end = b - 3.5,
          x = SMITH_LINK.u - hall.center[0],
          r = SMITH_LINK.width / 2;
        rooms(s, hall, 10, end, exits);
        for (const side of [-1, 1]) divide(s, end, side);
        slab(s, end, b);
        s.wall(end, b, -R.halfHall - 0.12, -R.halfHall);
        // Continue the lobby through the last bay to the outer threshold.
        s.box(layer.solid, end, b, 6, 7.3, -P.slab, P.slab, steel);
        s.box(layer.detail, end, b, 6, 7.3, R.ceiling, 0.13, ivory);
        s.wall(end - 0.07, end + 0.07, 6, 7.3);
        s.wall(b - 0.07, b + 0.07, 6, 7.3);
        s.wall(end, x - r, 7.23, 7.37);
        s.wall(x + r, b, 7.23, 7.37);
        s.finishFloor(end, b, R.halfHall, 7.3);
        s.board(b - 0.116, 3.7, -1, 0, false, 2.52);
        s.box(layer.glow, x - 0.09, x + 0.09, 2, 5.4, R.ceiling - 0.045, 0.04, lamp);
        outside(s, exits, x, 1, "covered walk", SMITH_LINK.width, 7.3);
      } else rooms(s, hall, 10, b, exits);
      rooms(s, hall, a, -10, exits);
      if (hall === first || !paired) s.wall(a - 0.07, a + 0.07, -6, 6);
      if (hall === second || !paired) s.wall(b - 0.07, b + 0.07, -6, 6);
      if (paired) for (const side of [-1, 1]) divide(s, hall === first ? b : a, side);
      // The camera turns left to B208 just before the blind at the end
      // of the level-two corridor. Keep the sill out of the doorway.
      if (hall === delbruck && level === 2) {
        const panel = (l: number, r: number, y: number, height: number, d: number, color: readonly number[]) =>
          s.box(layer.detail, b - 0.075 - d, b - 0.075, l, r, y, height, color);
        panel(-0.59, 0.59, 0.76, 1.77, 0.024, [0.19, 0.24, 0.33, 1]);
        for (const x of [-0.6, 0.6]) panel(x - 0.05, x + 0.05, 0.74, 1.85, 0.116, ivory);
        panel(-0.69, 0.69, 0.716, 0.075, 0.192, ivory);
        panel(-0.65, 0.65, 2.488, 0.107, 0.128, ivory);
        for (let i = 0; i < 24; i++) panel(-0.555, 0.555, 1.282 + 0.05 * i, 0.037, 0.079, steel);
        panel(-0.556, 0.556, 1.231, 0.045, 0.093, ivory);
        for (const x of [-0.42, 0.42]) panel(x, x + 0.01, 1.254, 1.243, 0.088, ivory);
      }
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
    clear: build.clear,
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
