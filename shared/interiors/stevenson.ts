// Chemistry lobby and stair hall: SC7 levels 3 and 5 in Ready, finished from the walkthrough video (IMG_5733).
// West is at the top of the sheet and north to the right. Coordinates are centimeters from the south pier and the
// west threshold, so the entrances land on the fitted outside doors. The sheets are stretched by different amounts
// each way, so the glazing lines, the 12.2 m bay and the lift shafts register them.
import type { GuardFinish, InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanGuard, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanStair, PlanWall } from "../interiorPlan";
import { courtBackdrop } from "./stevensonOutside";

type Color = PlanFixture["color"];
type Surface = PlanFixture["surface"];
const plaster: Color = [0.85, 0.82, 0.74, 1], white: Color = [0.87, 0.87, 0.84, 1], tile: Color = [0.86, 0.83, 0.75, 1];
const oak: Color = [0.74, 0.5, 0.26, 1], redwood: Color = [0.5, 0.22, 0.1, 1], brass: Color = [0.72, 0.53, 0.2, 1];
const terrazzo: Color = [0.84, 0.77, 0.63, 1], salmon: Color = [0.72, 0.51, 0.39, 1], rubber: Color = [0.15, 0.165, 0.17, 1];
const dark: Color = [0.07, 0.08, 0.09, 1], silver: Color = [0.76, 0.77, 0.76, 1], stainless: Color = [0.5, 0.48, 0.44, 1];
const navy: Color = [0.06, 0.09, 0.19, 1], stone: Color = [0.62, 0.55, 0.42, 1], cream: Color = [0.93, 0.88, 0.76, 1];
const joint: Color = [0.3, 0.28, 0.24, 1], pale: Color = [1, 0.97, 0.88, 1], glass: Color = [0.7, 0.8, 0.86, 1];

// Heights in meters. The gallery is level 5 and the bay on the upper landing sits on the canopy over the west doors.
const GALLERY = 6.1, CEILING = 4.34, GLAZING = 4.38, RECESS = 2.9, UPPER = 2.9;
const RISERS = [17, 15, 9] as const;
const TURN = GALLERY * RISERS[0] / 41, BAY = GALLERY * (RISERS[0] + RISERS[1]) / 41;
// The stone steps show above a cream stringer, and the landings are as deep as the two together.
const CHEEK = 0.13, SOFFIT = BAY - 0.36;
// Plan lines: hall north wall, gallery edge, lift core.
const NORTH = 1220, EDGE = 417, EAST = 1630;

const box = (rect: PlanRect, y: number, top: number, color: Color, surface: Surface = "detail"): PlanFixture =>
  ({ rect, y, h: top - y, color, surface });
const spread = (a: number, b: number, count: number) => Array.from({ length: count + 1 }, (_, i) => a + i * (b - a) / count);
const row = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 16, openings });
const column = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 16, openings });
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const cased = (a: number, b: number, head: number): PlanOpening => ({ kind: "door", a, b, head });

/** A wall surface: `along` is its direction on the plan, `out` the way it faces. Depths are measured off it. */
interface Face { along: "x" | "y"; at: number; out: 1 | -1 }
function on(f: Face, a: number, b: number, near: number, far: number, y: number, top: number, color: Color, surface?: Surface): PlanFixture {
  const [c, d] = f.out > 0 ? [f.at + near, f.at + far] : [f.at - far, f.at - near];
  return box(f.along === "x" ? [a, b, c, d] : [c, d, a, b], y, top, color, surface);
}

/** Coursed stone with dark joints: a backing slab and one thin plate per stone. */
function ashlar(f: Face, a: number, b: number, y: number, top: number, depth: number): PlanFixture[] {
  const course = 0.31, pieces = [on(f, a, b, 0, depth - 1, y, top, joint, "solid")];
  for (let i = Math.round(y / course), z = y; z < top - 0.02; i++) {
    const next = Math.min(top, (i + 1) * course);
    for (let j = 0, p = a; p < b - 1; j++) {
      const q = Math.min(b, p + (j ? 88 : [88, 44, 66][i % 3]!));
      const t = ((i * 5 + j * 7) % 5) * 0.018;
      pieces.push(on(f, p + 0.7, q - 0.7, depth - 1, depth, z + 0.007, next - 0.007, [0.62 - t, 0.57 - t, 0.48 - t, 1]));
      p = q;
    }
    z = next;
  }
  return pieces;
}

const skirting = (f: Face, a: number, b: number, depth = 3) => on(f, a, b, 0, depth, 0, 0.27, oak);
const NORTH_WALL: Face = { along: "y", at: NORTH - 8, out: -1 }, SOUTH_WALL: Face = { along: "y", at: 8, out: 1 };

// The two cars open on the north aisle. On the entry level each car also has doors on the display case side.
const CARS = [950, 1188] as const;
const liftFace = (north: boolean): Face => ({ along: "y", at: north ? 875 : 490, out: north ? 1 : -1 });
function liftWall(north: boolean, top: number): PlanFixture[] {
  const f = liftFace(north), depth = 30;
  const [a, b] = CARS, half = 76, lintel = 2.42;
  return [
    ...ashlar(f, 793, a - half, 0, lintel, depth), ...ashlar(f, a + half, b - half, 0, lintel, depth), ...ashlar(f, b + half, 1350, 0, lintel, depth),
    ...ashlar(f, 793, 1350, lintel, top, depth),
    ...CARS.flatMap((c) => [
      // Steel jambs over the car frames, and the arrival plate above each opening.
      ...[-1, 1].map((s) => on(f, c + (s < 0 ? -76 : 60.5), c + (s < 0 ? -60.5 : 76), north ? -15 : 2, 9, 0, lintel, stainless)),
      on(f, c - 76, c + 76, 2, 9, 2.36, lintel, stainless),
      on(f, c - 17, c + 17, depth, depth + 1.5, 2.86, 2.99, white), on(f, c - 5, c + 5, depth + 1.5, depth + 2, 2.89, 2.96, dark),
      // The far doors of the same cars stay shut.
      ...(north ? [] : [
        on(f, c - 62, c + 62, 0, 2, 0, 2.36, stainless),
        on(f, c + 66, c + 72, 9, 10, 1.24, 1.36, dark),
      ]),
    ]),
    on(f, 1062, 1078, depth, depth + 2, 0.98, 1.42, stainless),
    ...[1.08, 1.24].map((z) => on(f, 1067, 1073, depth + 2, depth + 3, z, z + 0.06, pale)),
    on(f, 1060, 1080, depth, depth + 2, 1.5, 1.72, navy),
  ];
}

const HALL_FACE: Face = { along: "x", at: 700, out: -1 }, EAST_FACE: Face = { along: "x", at: 1448, out: 1 };
/** Stone core with cream corner piers, oak edges and oak skirting. */
function liftCore(top: number): PlanFixture[] {
  const items = [...ashlar(HALL_FACE, 530, 835, 0, top, 12), ...ashlar(EAST_FACE, 530, 835, 0, top, 12)];
  for (const f of [HALL_FACE, EAST_FACE]) {
    const inner = f.out < 0 ? 793 : 1350, outer = f.out < 0 ? 683 : 1465;
    const [a, b] = [Math.min(inner, outer), Math.max(inner, outer)];
    for (const [l, r, side] of [[443, 530, 443], [835, 921, 921]] as const) {
      items.push(box([l, r, a, b], 0, top, plaster, "solid"));
      // Oak strips where the stone meets the piers. The south west pier is plain.
      const seam = side < 500 ? r : l, edge = side < 500 ? side - 2 : side;
      if (f.out > 0 || side > 500) items.push(box([seam - 4, seam + 4, outer < inner ? outer - 2 : outer, outer < inner ? outer : outer + 2], 0, top, oak));
      if (f.out > 0 || side > 500) items.push(box([edge, edge + 2, inner - 4, inner + 4], 0, top, oak));
      items.push(box([l - (side < 500 ? 3 : 0), r + (side < 500 ? 0 : 3), outer < inner ? outer - 3 : outer, outer < inner ? outer : outer + 3], 0, 0.27, oak));
      items.push(box([side < 500 ? side - 3 : side, side < 500 ? side : side + 3, a, b], 0, 0.27, oak));
    }
  }
  return items;
}

/** A carved leaf in the stone over the bench. */
const leaf: PlanBeam[] = Array.from({ length: 11 }, (_, i): PlanBeam => {
  const t = (i - 5) * 0.27, r = 30 + (i % 3) * 9;
  return { from: [682, 686.5, 1.72], to: [682 + Math.sin(t) * r, 686.5, 1.78 + Math.cos(t) * r / 100 * 1.25], size: [0.03, 0.035], color: [0.42, 0.38, 0.31, 1] };
});

const BAYS = { west: [[50, 420], [468, 801], [849, 1169]], east: [[24, 1196]] } as const;
/** Clear glass in pale metal framing: a low kerb, a rail at the door handles, and heads at the doors and above. */
function glazing(east: boolean): PlanFixture[] {
  const at = east ? EAST : 0, doors = east ? [1015] : [640, 1010];
  const frame = (a: number, b: number, y: number, top: number, d = 5, color = silver) => box([a, b, at - d, at + d], y, top, color);
  const items: PlanFixture[] = [];
  const posts = east ? [176, 353, 602, 764] : [235];
  for (const [a, b] of east ? BAYS.east : BAYS.west) {
    const inside = doors.filter((c) => c > a && c < b);
    const stops = [a, ...inside.flatMap((c) => [c - 90, c + 90]), b];
    for (let i = 0; i < stops.length; i += 2) {
      const [l, r] = [stops[i]!, stops[i + 1]!];
      items.push(box([l, r, at - 1, at + 1], 0.24, GLAZING, glass, "glass"), frame(l, r, 0, 0.24, 9, plaster));
      for (const y of [0.24, 0.9]) items.push(frame(l, r, y, y + 0.06));
    }
    for (const y of [2.26, 3.28]) items.push(frame(a, b, y, y + 0.07));
    items.push(frame(a, b, GLAZING - 0.07, GLAZING, 6), frame(a, a + 5, 0.24, GLAZING), frame(b - 5, b, 0.24, GLAZING));
  }
  for (const c of posts) items.push(frame(c - 3, c + 3, 0, GLAZING, 6));
  const inner = east ? -1 : 1;
  for (const c of doors) {
    items.push(box([c - 90, c + 90, at - 1, at + 1], 2.31, GLAZING, glass, "glass"), frame(c - 2, c + 2, 2.33, GLAZING, 6));
    for (const x of [c - 90, c + 90]) items.push(frame(x - 3, x + 3, 0, east ? GLAZING : 2.33, 6));
    const face: Face = { along: "x", at, out: inner };
    items.push(on(face, c - 86, c + 86, 0, 5, 0, 0.26, silver), on(face, c - 95, c + 95, 5, 17, 2.16, 2.3, silver));
    for (const s of [-1, 1]) {
      const m = c + s * 43;
      items.push(on(face, m - 38, m + 38, 5, 11, 0.94, 1.02, silver), on(face, m - 8, m + 8, 1.2, 1.8, 1.36, 1.55, [0.98, 0.84, 0.1, 1]),
        on(face, m - 8, m + 8, 1.8, 2.1, 1.43, 1.48, dark), on(face, m - 7, m + 7, 1.8, 2.1, 1.3, 1.36, [0.1, 0.36, 0.66, 1]));
    }
    // Door opener buttons on the side lights.
    if (east || c === 1010) for (const s of [-1, 1]) {
      const m = c + s * 122, mark = (a: number, b: number, low: number, high: number) => on(face, m + a, m + b, 1.8, 2, low, high, white);
      items.push(on(face, m - 15, m + 15, 1.2, 1.8, 1, 1.28, [0.11, 0.44, 0.72, 1]), mark(-4, 0, 1.21, 1.25), mark(-4, -1, 1.12, 1.2), mark(-4, 6, 1.11, 1.13), mark(4, 7, 1.05, 1.12),
        mark(-8, -5, 1.06, 1.14), mark(-6, 3, 1.03, 1.055));
    }
  }
  return items;
}

const litterBin = (x: number, y: number): PlanFixture[] => [
  box([x, x + 52, y, y + 52], 0.04, 0.84, redwood, "solid"), box([x - 2, x + 54, y - 2, y + 54], 0.84, 0.89, [0.58, 0.28, 0.13, 1]),
  box([x + 12, x + 40, y + 12, y + 40], 0.89, 0.895, dark),
  ...[x - 1, x + 47].flatMap((a) => [y - 1, y + 47].map((b) => box([a, a + 6, b, b + 6], 0, 0.93, redwood))),
  ...spread(x + 6, x + 46, 6).map((a) => box([a - 0.4, a + 0.4, y - 0.6, y + 52.6], 0.1, 0.84, [0.32, 0.13, 0.06, 1])),
  ...spread(y + 6, y + 46, 6).map((b) => box([x - 0.6, x + 52.6, b - 0.4, b + 0.4], 0.1, 0.84, [0.32, 0.13, 0.06, 1])),
];

const teak: Color = [0.55, 0.33, 0.18, 1];
/** Slatted bench against the stone, facing the stair. */
const bench: PlanFixture[] = [
  { ...box([590, 775, 626, 674], 0.36, 0.41, teak, "platform"), seat: { faces: "top", rise: 0 } },
  ...spread(630, 670, 5).map((b) => box([586, 779, b - 3, b + 3], 0.41, 0.435, teak)),
  ...[584, 681, 775].flatMap((a) => [box([a, a + 6, 672, 678], 0, 0.92, teak, "solid"), box([a, a + 6, 622, 628], 0, 0.62, teak)]),
  ...[584, 775].map((a) => box([a - 1, a + 7, 620, 676], 0.6, 0.645, teak)),
  box([584, 781, 672, 678], 0.86, 0.93, teak), box([584, 781, 672, 678], 0.48, 0.53, teak),
  ...spread(598, 766, 14).map((a) => box([a - 2.4, a + 2.4, 673, 676], 0.53, 0.86, teak)),
];
const vinyl: Color = [0.58, 0.53, 0.43, 1];
const ottoman: PlanFixture[] = [
  { ...box([95, 305, 32, 92], 0.14, 0.46, vinyl, "platform"), seat: { faces: "bottom", rise: 0 } },
  ...[165, 235].map((a) => box([a - 0.6, a + 0.6, 31.5, 92.5], 0.15, 0.462, [0.42, 0.38, 0.3, 1])),
  ...[100, 296].flatMap((a) => [38, 82].map((b) => box([a, a + 4, b, b + 4], 0, 0.14, silver))),
  box([22, 62, 24, 74], 0, 1.12, [0.07, 0.1, 0.09, 1], "solid"), box([62, 63, 28, 70], 0.3, 0.62, silver),
];

const brownDoor = (f: Face, a: number, b: number, papers = false): PlanFixture[] => [
  on(f, a - 7, a, 0, 5, 0, 2.18, silver), on(f, b, b + 7, 0, 5, 0, 2.18, silver), on(f, a - 7, b + 7, 0, 5, 2.11, 2.18, silver),
  on(f, a, b, 0, 1.4, 0, 2.11, [0.45, 0.25, 0.11, 1]), on(f, a + 14, b - 14, 1.4, 2, 1.0, 1.92, dark),
  on(f, a + 5, a + 8, 2, 6, 0.95, 1.2, silver),
  ...(papers ? [on(f, a + 24, a + 47, 2, 2.4, 1.35, 1.5, white)] : []),
];

/** The oak pair with lights looking down the next hall. */
const corridorDoors: PlanFixture[] = (() => {
  const f: Face = { along: "y", at: -137, out: 1 };
  return [
    on(f, 497, 680, 0, 3, 0, 2.24, silver), ...[[504, 587], [590, 673]].flatMap(([a = 0, b = 0]) => [
      on(f, a, b, 3, 5, 0, 2.16, oak), on(f, a + 15, b - 15, 5, 5.5, 0.96, 1.98, [0.9, 0.95, 1, 1], "glow"),
      on(f, a + 15, b - 15, 5.5, 5.8, 0.96, 1.22, [0.72, 0.64, 0.5, 1]),
    ]),
    ...[582, 592].map((a) => on(f, a, a + 3, 5, 9, 0.86, 1.2, silver)),
    ...[[497, 1], [680, -1]].map(([at = 0, out = 0]) => on({ along: "x", at: at + out * 8, out: out as 1 | -1 }, -129, 8, 0, 3, 0, 0.27, oak)),
  ];
})();

// Glazed oak case recessed between the piers: pairs of doors with brass bars, instruments on glass shelves.
function displayCase(): PlanFixture[] {
  const [a, b] = [796, 1347], front = 22, back = -88, top = 2.42;
  const items = [
    box([back, front, a, b], 0, 0.3, oak, "solid"), box([back, front + 2, a, b], 2.24, top, oak, "solid"), box([back, front + 7, a - 2, b + 2], top, 2.49, oak),
    box([back - 3, back, a, b], 0.3, 2.24, [0.66, 0.74, 0.66, 1]), box([back + 12, front - 14, a + 6, b - 6], 2.2, 2.24, pale, "glow"),
    box([front - 5, front - 3, a, b], 0.3, 2.24, glass, "glass"),
    ...[a, b - 4].map((c) => box([back, front, c, c + 4], 0.3, 2.24, oak, "solid")),
  ];
  const cells = spread(a, b, 5);
  for (const c of cells) items.push(box([front - 8, front + 1, Math.max(a, c - 6), Math.min(b, c + 6)], 0.3, 2.24, oak));
  for (let i = 0; i < 5; i++) {
    const [l, r] = [cells[i]! + 6, cells[i + 1]! - 6], middle = (l + r) / 2;
    items.push(box([front - 6, front, middle - 3, middle + 3], 0.3, 2.24, oak));
    for (const [p, q] of [[l, middle - 3], [middle + 3, r]] as const) {
      items.push(box([front - 4, front - 1, (p + q) / 2 - 0.7, (p + q) / 2 + 0.7], 0.3, 2.24, brass));
      for (const z of [0.94, 1.56]) items.push(box([front - 4, front - 1, p, q], z, z + 0.018, brass));
    }
    items.push(box([front + 1, front + 4, middle - 4, middle - 1], 1.24, 1.3, dark));
  }
  for (const [s, z] of [0.3, 0.92, 1.52].entries()) {
    if (s) items.push(box([back + 8, front - 12, a + 5, b - 5], z - 0.012, z, [0.55, 0.68, 0.63, 1]));
    for (let j = 0; j < 14; j++) {
      const c = a + 26 + j * 38.5, k = (s * 5 + j * 3) % 7, x = -30 - (j % 3) * 13;
      const upright = (dx: number, dy: number, y: number, h: number, color: Color) => box([x - dx, x + dx, c - dy, c + dy], z + y, z + y + h, color);
      if (k === 0) items.push(upright(13, 15, 0, 0.05, redwood), upright(2, 2, 0.05, 0.4, brass), upright(9, 9, 0.24, 0.07, brass));
      else if (k === 1) items.push(upright(9, 9, 0, 0.16, brass), upright(6, 6, 0.16, 0.12, dark), upright(8, 8, 0.28, 0.03, brass));
      else if (k === 2) items.push(upright(12, 16, 0, 0.22, [0.42, 0.24, 0.12, 1]), upright(10, 13, 0.22, 0.02, dark));
      else if (k === 3) items.push(upright(7, 7, 0, 0.13, white), upright(3, 3, 0.13, 0.13, white));
      else if (k === 4) items.push(upright(10, 14, 0, 0.03, dark), upright(1.5, 1.5, 0.03, 0.44, dark), upright(3, 11, 0.4, 0.04, brass));
      else if (k === 5) items.push(upright(7, 7, 0, 0.2, [0.72, 0.8, 0.77, 1]), upright(2.5, 2.5, 0.2, 0.16, [0.72, 0.8, 0.77, 1]));
      else items.push(...[-9, 0, 9].map((d) => box([x - 3, x + 3, c + d - 3, c + d + 3], z, z + 0.17, [0.5, 0.31, 0.13, 1])));
    }
  }
  return items;
}

const dispenser = (x: number, y: number): PlanFixture[] => [
  box([x - 17, x + 17, y - 15, y + 15], 0, 0.02, silver), box([x - 5, x + 5, y - 3, y + 3], 0.02, 1.36, [0.55, 0.59, 0.63, 1], "solid"),
  box([x - 6, x + 6, y - 9, y + 9], 0.98, 1.2, dark), box([x - 5.6, x + 5.6, y - 8, y + 8], 1.2, 1.3, white), box([x - 8, x + 8, y - 12, y + 6], 0.76, 0.79, silver),
];

// Chemistry office recess: maps, the oak pair with a side light, and the notice board on the skewed wall.
const OFFICE = { left: 852, right: 1235, far: 1148, end: 1652 };
const skew = (x: number) => OFFICE.right + (x - NORTH) * (OFFICE.far - OFFICE.right) / (OFFICE.end - NORTH);
/** A plate on the skewed wall. */
const pinned = (a: number, b: number, near: number, far: number, y: number, top: number, color: Color, solid = false): PlanPrism =>
  ({ points: [[a, skew(a) - near], [b, skew(b) - near], [b, skew(b) - far], [a, skew(a) - far]], y, h: top - y, color, solid });
const notices: PlanPrism[] = [
  pinned(1212, OFFICE.end, -16, 0, 0, 3.5, plaster, true), pinned(1212, 1500, 0, 3, 0, 0.27, oak), pinned(1606, 1644, 0, 3, 0, 0.27, oak),
  pinned(1262, 1448, 0, 5, 0.86, 2.62, oak), pinned(1268, 1442, 5, 5.6, 0.92, 2.56, [0.76, 0.54, 0.3, 1]), pinned(1353, 1357, 5.6, 6.4, 0.92, 2.56, oak),
  ...Array.from({ length: 13 }, (_, i): PlanPrism[] => {
    const a = [1271, 1296, 1323, 1360, 1387, 1414][i % 6]!, z = 2.07 - Math.floor(i / 6) * 0.45 - (i * 7 % 4) * 0.03;
    const shade: Color = [[0.93, 0.92, 0.88, 1], [0.12, 0.27, 0.55, 1], [0.94, 0.8, 0.42, 1], [0.93, 0.93, 0.95, 1], [0.16, 0.17, 0.19, 1]][i * 3 % 5]! as unknown as Color;
    const ink: Color = i * 3 % 5 === 1 || i * 3 % 5 === 4 ? white : [0.35, 0.38, 0.45, 1];
    return [pinned(a, a + 23, 5.6, 6 + (i % 2) * 0.2, z, z + 0.36, shade), ...[0.07, 0.12, 0.17, 0.27].map((d) => pinned(a + 3, a + (d > 0.2 ? 20 : 17), 6, 6.5, z + d, z + d + 0.018, ink))];
  }).flat(),
  // Office door and the dark panel beside it, near the end of the wall.
  pinned(1520, 1600, 0, 3, 0, 2.2, silver), pinned(1527, 1593, 3, 4, 0, 2.13, [0.12, 0.13, 0.14, 1]), pinned(1462, 1500, 0, 3, 0.8, 1.75, [0.13, 0.13, 0.14, 1]),
];
const office: PlanFixture[] = (() => {
  const end: Face = { along: "y", at: OFFICE.end - 8, out: -1 }, maps: Face = { along: "x", at: OFFICE.left + 8, out: 1 };
  return [
    on(end, 866, 1140, 0, 4, 0, 2.24, silver),
    ...[[872, 960], [962, 1050]].flatMap(([a = 0, b = 0]) => [
      on(end, a, b, 4, 7, 0, 2.17, oak), on(end, a + 15, b - 15, 7, 7.6, 1.0, 2.0, [0.13, 0.18, 0.2, 1]), on(end, a + 15, b - 15, 7, 7.6, 0.28, 0.86, [0.13, 0.18, 0.2, 1]),
    ]),
    ...[952, 967].map((a) => on(end, a, a + 3, 7, 11, 0.86, 1.2, silver)),
    ...[[0.1, 0.92], [1.02, 2.17]].map(([y = 0, top = 0]) => on(end, 1060, 1132, 4, 4.8, y, top, [0.12, 0.14, 0.15, 1])),
    on(end, 1072, 1122, 4.8, 5.2, 1.3, 2.0, [0.8, 0.84, 0.78, 1]), ...[1.72, 1.82].map((z) => on(end, 1080, 1114, 5.2, 5.5, z, z + 0.035, [0.72, 0.2, 0.18, 1])),
    // Tiny tree lights behind the left door, as on the day of the video.
    ...Array.from({ length: 34 }, (_, i) => {
      const h = i / 34, wide = (1 - h) * 21, a = 916 + Math.sin(i * 2.4) * wide;
      return on(end, a - 0.7, a + 0.7, 7.6, 8, 1.03 + h * 0.9, 1.044 + h * 0.9, [1, 0.82, 0.42, 1], "glow");
    }),
    on(end, 905, 1030, 0, 1.5, 2.52, 2.585, joint),
    on(maps, NORTH - 11, OFFICE.end - 8, 0, 3, 0, 0.27, oak), on(maps, 1255, 1395, 0, 6, 2.02, 2.8, dark), on(maps, 1261, 1389, 6, 6.4, 2.06, 2.76, [0.025, 0.028, 0.032, 1]),
    ...[[1.02, 1.62], [1.7, 2.3]].flatMap(([y = 0, top = 0], i) => [
      on(maps, 1528, 1632, 0, 3, y, top, dark), on(maps, 1534, 1626, 3, 3.4, y + 0.05, top - 0.05, [0.5, 0.7, 0.68, 1]),
      ...(i ? [[1540, 1566, 0.26, 0.44], [1552, 1562, 0.1, 0.26], [1578, 1616, 0.24, 0.46], [1580, 1592, 0.09, 0.26], [1610, 1620, 0.1, 0.18]]
        : [[1545, 1614, 0.18, 0.44], [1556, 1604, 0.12, 0.18], [1586, 1592, 0.08, 0.12]]).map(([a = 0, b = 0, c = 0, d = 0]) =>
        on(maps, a, b, 3.4, 3.7, y + c, y + d, [0.84, 0.67, 0.56, 1])),
    ]),
    on(maps, 1500, 1509, 0, 4, 1.05, 1.24, dark), on(maps, 1502, 1507, 4, 4.4, 1.14, 1.19, [0.2, 0.95, 0.45, 1], "glow"),
  ];
})();

/** Wall fittings of the west hall and the north aisle. */
const fittings: PlanFixture[] = [
  // Convector set into the wall beside the west doors.
  on(NORTH_WALL, 66, 262, 0, 15, 0.1, 0.72, [0.82, 0.78, 0.68, 1], "solid"), on(NORTH_WALL, 66, 262, 0, 13, 0, 0.1, dark),
  ...spread(74, 254, 30).map((b) => on(NORTH_WALL, b - 1.4, b + 1.4, 3, 13, 0.72, 0.725, joint)),
  ...dispenser(1178, 350), ...dispenser(932, 672), ...dispenser(38, 742),
  // Framed notices and small devices.
  ...[[506, 556], [572, 604]].flatMap(([a = 0, b = 0]) => [on(NORTH_WALL, a, b, 0, 3, 1.1, 1.74, silver), on(NORTH_WALL, a + 4, b - 4, 3, 3.4, 1.15, 1.69, white)]),
  on(NORTH_WALL, 626, 646, 0, 9, 1.2, 1.5, white), on(NORTH_WALL, 818, 832, 0, 1.5, 1.28, 1.44, navy),
  on({ ...SOUTH_WALL }, 706, 724, 0, 1.5, 1.45, 1.64, navy), on(SOUTH_WALL, 712, 720, 0, 3, 1.95, 2.05, white),
  on(SOUTH_WALL, 447, 465, 0, 1.5, 1.45, 1.64, navy), on(SOUTH_WALL, 452, 460, 0, 3, 1.72, 1.79, white), on(SOUTH_WALL, 444, 456, 0, 1.2, 0.76, 0.87, silver),
  // By the east doors.
  on(NORTH_WALL, 1500, 1514, 0, 5, 1.92, 2.06, white), on(NORTH_WALL, 1498, 1510, 0, 5, 1.3, 1.42, [0.72, 0.09, 0.08, 1]), on(NORTH_WALL, 1504, 1516, 0, 1.5, 0.82, 0.94, stainless),
  // Exit sign hanging in front of the glazing.
  box([826, 858, 18, 22], 4.0, 4.2, [0.95, 0.94, 0.9, 1]), box([829, 855, 22, 22.5], 4.03, 4.16, [1, 0.12, 0.16, 1], "glow"),
  // Notice stand on the side of the case.
  ...brownDoor(SOUTH_WALL, 310, 402, true), ...corridorDoors,
];

// Rocks under the first flight, inside a stone kerb, with the concrete fin that carries the landing.
const BED = { x: [182, 566], y: [226, 402] } as const;
const rocks: PlanPrism[] = Array.from({ length: 84 }, (_, i): PlanPrism[] => {
  const x = BED.x[0] + 26 + (i % 14) * 25.5 + (i * 0.618 % 1) * 12, y = BED.y[0] + 24 + Math.floor(i / 14) * 24.5 + (i * 0.414 % 1) * 13;
  const r = 13 + (i * 0.733 % 1) * 9, turn = i * 1.7, squash = 0.68 + (i * 0.271 % 1) * 0.3, z = 0.12 + (i % 4) * 0.045, h = r / 100 * 0.85;
  const tone = [[0.55, 0.5, 0.39], [0.62, 0.56, 0.43], [0.47, 0.45, 0.39], [0.66, 0.59, 0.42], [0.56, 0.48, 0.36]][i % 5]!;
  const ring = (k: number): PlanPoint[] => Array.from({ length: 7 }, (_, j): PlanPoint => {
    const t = j * Math.PI * 2 / 7;
    return [x + k * r * (Math.cos(t) * Math.cos(turn) - Math.sin(t) * squash * Math.sin(turn)), y + k * r * (Math.cos(t) * Math.sin(turn) + Math.sin(t) * squash * Math.cos(turn))];
  });
  const shade = (k: number): Color => [tone[0]! * k, tone[1]! * k, tone[2]! * k, 1];
  return [
    { points: ring(0.86), y: z, h: h * 0.35, color: shade(0.86) }, { points: ring(1), y: z + h * 0.35, h: h * 0.4, color: shade(0.95) },
    { points: ring(0.8), y: z + h * 0.75, h: h * 0.24, color: shade(1.03) }, { points: ring(0.48), y: z + h * 0.99, h: h * 0.12, color: shade(1.08) },
  ];
}).flat();
const garden: PlanFixture[] = (() => {
  const [a, b] = BED.x, [c, d] = BED.y, kerb: Color = [0.68, 0.61, 0.47, 1], side: Color = [0.5, 0.45, 0.35, 1];
  return [
    ...([[a, b, d, d + 32], [a - 30, a, c, d + 32], [a, b, c - 14, c]] as const).flatMap((r) => [
      box([r[0] + 2, r[1] - 2, r[2] + 2, r[3] - 2], 0, 0.3, side, "solid"), box(r, 0.3, 0.38, kerb, "solid"),
    ]),
    ...[270, 370, 470].map((x) => box([x - 0.4, x + 0.4, d, d + 32.3], 0.3, 0.383, side)),
    box([a, b, c, d], 0, 0.12, [0.27, 0.24, 0.2, 1], "solid"),
    box([140, 176, 262, 372], 0, TURN - 0.355, stone, "solid"),
    box([92, 130, 388, 440], 0, 0.72, [0.05, 0.1, 0.24, 1], "solid"), box([90, 132, 386, 442], 0.72, 0.8, [0.09, 0.14, 0.29, 1]),
    box([102, 120, 440, 441], 0.42, 0.6, white),
  ];
})();

/** Suspended tiles with recessed cans. The hall west of the gallery edge is open to the upper ceiling. */
function tiles([a, b, c, d]: PlanRect, y: number, cans: readonly PlanPoint[]): PlanFixture[] {
  const line: Color = [0.72, 0.7, 0.65, 1];
  return [
    box([a, b, c, d], y, y + 0.08, tile),
    ...spread(a, b, Math.round((b - a) / 61)).slice(1, -1).map((p) => box([p - 0.7, p + 0.7, c, d], y - 0.004, y, line)),
    ...spread(c, d, Math.round((d - c) / 122)).slice(1, -1).map((p) => box([a, b, p - 0.7, p + 0.7], y - 0.004, y, line)),
    ...cans.flatMap(([x, z]) => [box([x - 9, x + 9, z - 9, z + 9], y - 0.012, y - 0.004, white), box([x - 6.5, x + 6.5, z - 6.5, z + 6.5], y - 0.016, y - 0.012, pale, "glow")]),
  ];
}
const cans = [180, 330].flatMap((x) => [500, 640, 800, 960, 1120, 1280, 1420, 1560].map((y): PlanPoint => [x, y]));
const ceilings: PlanFixture[] = [
  ...tiles([8, NORTH - 8, EDGE, EAST], CEILING, [...cans, ...[560, 800, 1040, 1280, 1520].map((y): PlanPoint => [1110, y]), [560, 560], [720, 560]]),
  ...tiles([NORTH + 8, OFFICE.end - 8, OFFICE.left + 8, OFFICE.right], 3.48, [[1330, 990], [1540, 990]]),
];

// Gallery edge over the hall. Its north end is a deep beam with a braced opening over the runner. The end of the
// beam and its underside are placed by sighting the same corner in the frames at 17 and 21 seconds.
const EDGE_BEAM = { x: 790, aisle: 925, y: [372, 424], low: 2.35 } as const;
const [WEST_SIDE, EAST_SIDE] = EDGE_BEAM.y;
const edgeBeam: PlanFixture[] = [
  box([8, EDGE_BEAM.x, 401, EDGE], CEILING - 0.12, GALLERY + 0.03, white, "solid"),
  ...[110, 290, 470].map((x) => box([x, x + 95, 399.5, 401], 5.05, 5.32, [0.56, 0.57, 0.57, 1])),
  box([EDGE_BEAM.x, EDGE_BEAM.aisle, WEST_SIDE, EAST_SIDE], EDGE_BEAM.low, GALLERY - 0.02, white, "solid"),
  box([EDGE_BEAM.aisle, NORTH - 8, WEST_SIDE, EAST_SIDE], EDGE_BEAM.low, EDGE_BEAM.low + 0.46, white, "solid"),
  box([EDGE_BEAM.aisle, NORTH - 8, WEST_SIDE, EAST_SIDE], 4.5, GALLERY - 0.17, white, "solid"),
  // The braced bay stands on a pier at the north wall.
  box([1194, NORTH - 8, WEST_SIDE, EAST_SIDE], 0, 4.5, white, "solid"), box([1191, NORTH - 8, WEST_SIDE - 3, EAST_SIDE + 3], 0, 0.27, oak),
];
const brace: PlanBeam[] = [{
  from: [955, (WEST_SIDE + EAST_SIDE) / 2, 2.68], to: [1172, (WEST_SIDE + EAST_SIDE) / 2, 4.66], size: [(EAST_SIDE - WEST_SIDE) / 100 - 0.01, 0.38], color: white,
}];

// Stair tread edges read off SC7-F5: straight up to the south landing, back along the glass, then east to the gallery.
const FLIGHTS = {
  first: { start: [[685, 247], [685, 375]], end: [[168, 247], [168, 375]] },
  second: { start: [[136, 98], [169, 222]], end: [[551, 25], [583, 150]] },
  third: { start: [[888, 125], [1040, 105]], end: [[924, 337], [1081, 316]] },
} as const;
const turnLanding: PlanPoint[] = [[10, 124], [136, 98], [169, 222], [169, 375], [10, 375]];
const bayLanding: PlanPoint[] = [[551, 25], [1022, 2], [1040, 105], [888, 125], [583, 150]];
const steel: GuardFinish = { cap: oak, post: navy, band: cream, grip: 0.065 };
const stair: PlanStair = {
  from: "3", to: "5", shape: "turning", rect: [10, 700, 98, 400], openSteel: steel, runner: { color: [0.24, 0.26, 0.26, 1], riser: [0.09, 0.1, 0.1, 1], inset: 0.09, thickness: 0.008 }, cheek: CHEEK,
  runs: [
    { ...FLIGHTS.first, steps: RISERS[0], landing: { outline: turnLanding, via: [[88, 300], [92, 190]] } },
    { ...FLIGHTS.second, steps: RISERS[1], landing: { outline: bayLanding, via: [[640, 80], [948, 62]] } },
    { ...FLIGHTS.third, steps: RISERS[2] },
  ],
};
const guard = (y: number, ...points: PlanPoint[]): PlanGuard => ({ ...steel, points, y, ...(y ? { drop: CHEEK } : {}) });

// The bowed bay stands on the canopy outside the west doors, level with the upper landing.
const BOW: PlanPoint[] = [[423, -100], [512, -150], [631, -187], [751, -224], [916, -238], [1081, -251], [1092, -216], [1204, -214]];
const between = (a: PlanPoint, b: PlanPoint, t: number, half: number, y: number, h: number, color: Color, more: Partial<PlanPrism> = {}): PlanPrism => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], length = Math.hypot(dx, dy), [nx, ny] = [-dy / length * half, dx / length * half];
  const from = t < 0 ? 0 : t - 4 / length, to = t < 0 ? 1 : t + 4 / length;
  const at = (k: number, s: number): PlanPoint => [a[0] + dx * k + nx * s, a[1] + dy * k + ny * s];
  return { points: [at(from, 1), at(to, 1), at(to, -1), at(from, -1)], y, h, color, ...more };
};
const bay: PlanPrism[] = [
  { points: [[388, 12], [388, -96], ...BOW.slice(0, 6), [1092, 12]], y: SOFFIT, h: 0.21, color: white, solid: true },
  { points: [[388, 12], [388, -96], ...BOW.slice(0, 6), [1092, 12]], y: BAY - 0.15, h: 0.15, color: [0.5, 0.48, 0.44, 1], solid: true },
  { points: [[1092, 12], [1092, -216], [1212, -214], [1212, 12]], y: SOFFIT, h: 0.21, color: white, solid: true },
  { points: [[1092, 12], [1092, -216], [1212, -214], [1212, 12]], y: BAY - 0.15, h: 0.15, color: [0.5, 0.48, 0.44, 1], solid: true },
  ...BOW.slice(1).flatMap((b, i): PlanPrism[] => {
    const a = BOW[i]!, top = GALLERY + UPPER, wide = Math.hypot(b[0] - a[0], b[1] - a[1]) > 100;
    if (i > 4) return [between(a, b, -1, 7, BAY, top - BAY, white, { solid: true })];
    return [
      between(a, b, -1, 8, BAY, 0.5, white, { solid: true }), between(a, b, -1, 1, BAY + 0.5, top - BAY - 0.65, glass, { glass: true }),
      between(a, b, -1, 4, BAY + 0.5, 0.06, silver), between(a, b, -1, 4, top - 0.21, 0.06, silver), between(a, b, -1, 8, top - 0.15, 0.15, white),
      ...(wide ? [between(a, b, 0.04, 5, BAY + 0.5, top - BAY - 0.65, silver)] : []), between(a, b, i % 2 ? 0.97 : 0.5, i % 2 ? 7 : 3, BAY + 0.5, top - BAY - 0.65, silver),
    ];
  }),
  { points: [[380, 14], [380, -100], [396, -100], [396, 14]], y: SOFFIT, h: GALLERY + UPPER - SOFFIT, color: white, solid: true },
];

const lower: PlanFloor = {
  id: "3", y: 0,
  slabs: [[0, NORTH, 0, EAST], [-145, 0, 497, 680], [-100, 0, 793, 1350], [NORTH, OFFICE.end, OFFICE.left, OFFICE.right]],
  openAbove: [[0, NORTH, 0, EDGE]],
  walls: [
    ...[["Rock garden doors", 640, 0], ["West plaza doors", 1010, 0], ["East courtyard doors", 1015, EAST]].map(([name, c, at]): PlanWall => {
      const middle = Number(c);
      return { dir: "x", at: Number(at), from: middle - 90, to: middle + 90, t: 4, height: 2.3, openings: [{ kind: "exit", name: String(name), a: middle - 90, b: middle + 90, glazed: true }] };
    }),
    column(0, 0, EAST, cased(497, 680, RECESS), cased(793, 1350, RECESS)),
    column(-145, 497, 680), row(497, -145, 0), row(680, -145, 0), column(-100, 793, 1350), row(793, -100, 0), row(1350, -100, 0),
    column(NORTH, 0, EAST, cased(OFFICE.left, OFFICE.right, 3.46)), row(OFFICE.left, NORTH, OFFICE.end), column(OFFICE.end, OFFICE.left, OFFICE.right),
    column(498, 708, 1440), column(867, 708, 1440), row(708, 498, 867), row(1440, 498, 867),
  ],
  rooms: [{ name: "Stair hall", at: [860, 300] }, { name: "Display case", at: [260, 1080] }, { name: "Chemistry office entrance", at: [1400, 1000] },
    { name: "Bay seats", at: [350, 60] }, { name: "East glazing", at: [420, 1560] }],
  // Eight lights: the shared material takes ten and the sky uses two. Two low ones reach the undersides of the stair.
  hideLamps: true,
  lights: [[330, 440, 1.7], [820, 210, 1.2], [250, 610, 3.2], [1060, 700, 3.2], [240, 1130, 3], [1060, 1200, 3], [600, 1540, 3], [1420, 1000, 2.4]],
  prisms: [...notices, ...rocks, ...bay,
    // Wedge under the head of the stair. It belongs to this floor so the hall lights reach its underside.
    { points: [[925, 339], [1081, 318], [1210, 300], [1210, WEST_SIDE], [925, WEST_SIDE]], y: GALLERY - 0.72, h: 0.56, color: white, solid: true }],
  beams: [...leaf, ...brace],
  guards: [
    guard(TURN, [140, 97], [14, 122], [14, 372], [166, 372]),
    guard(BAY, [583, 150], [888, 125]), guard(BAY, [551, 25], [545, 10], [398, 10]), guard(BAY, [1040, 105], [1024, 8], [1208, 8]),
  ],
  fixtures: [
    ...liftWall(true, CEILING), ...liftWall(false, CEILING), ...liftCore(CEILING), ...glazing(false), ...glazing(true),
    ...displayCase(), ...office, ...fittings, ...bench, ...ottoman, ...garden, ...edgeBeam, ...ceilings,
    ...litterBin(462, 624), ...litterBin(800, 624), ...litterBin(1146, 1560),
    // Pale floor, salmon border, the long ribbed runner in overlapping lengths and a mat at each door.
    box([905, 1122, 18, 1612], 0, 0.003, salmon),
    box([945, 1075, 20, 1610], 0.003, 0.011, rubber), box([926, 1100, 14, 118], 0.011, 0.017, [0.17, 0.17, 0.17, 1]),
    box([926, 1104, 1500, 1616], 0.011, 0.017, [0.17, 0.17, 0.17, 1]), box([550, 730, 14, 120], 0, 0.008, rubber),
    ...spread(950, 1070, 20).map((x) => box([x - 0.7, x + 0.7, 118, 1500], 0.011, 0.0125, [0.17, 0.18, 0.19, 1])),
    ...[470, 830, 1190].map((y) => box([945, 1075, y, y + 1.5], 0.011, 0.014, [0.42, 0.44, 0.44, 1])),
    // Structural piers of the west wall and the wall over its glazing.
    ...[[8, 50], [420, 468], [801, 849], [1169, 1212]].map(([a = 0, b = 0]) => box([a, b, -14, 16], 0, a === 420 ? GALLERY + UPPER : SOFFIT, white, "solid")),
    box([8, NORTH - 8, -14, 12], GLAZING - 0.01, SOFFIT, white, "solid"), box([8, 380, -8, 8], GLAZING, GALLERY, plaster, "solid"), box([NORTH - 8, NORTH + 8, -214, 0], SOFFIT, GALLERY, plaster, "solid"),
    ...[[8, 24], [1196, 1212]].map(([a = 0, b = 0]) => box([a, b, EAST - 10, EAST + 10], 0, CEILING, plaster, "solid")),
    // Pilasters along the north aisle.
    ...[[683, 793], [1350, 1465]].flatMap(([a = 0, b = 0]) => [on(NORTH_WALL, a, b, 0, 16, 0, CEILING, plaster, "solid"), on(NORTH_WALL, a - 3, b + 3, 0, 19, 0, 0.27, oak)]),
    skirting(NORTH_WALL, 16, 66), skirting(NORTH_WALL, 262, 372), skirting(NORTH_WALL, 424, 683), skirting(NORTH_WALL, 793, 863), skirting(NORTH_WALL, 1232, 1350), skirting(NORTH_WALL, 1465, 1620),
    skirting(SOUTH_WALL, 409, 508), skirting(SOUTH_WALL, 669, 794), skirting(SOUTH_WALL, 1349, 1620),
  ],
};

// Level 5 as far as the landing beside the stair and the lift lobby. Every way on is a shut door.
const upper: PlanFloor = {
  id: "5", y: GALLERY,
  slabs: [[0, NORTH, EDGE, 700], [875, 1283, 700, 1465], [NORTH, 1440, 0, 700]],
  canopy: [[0, NORTH, 0, EDGE], [388, NORTH, -252, 0]],
  walls: [
    column(0, 0, 700, shut(470, 650)), row(700, 0, 875, shut(150, 246)), column(1283, 700, 1465, shut(940, 1036), shut(1210, 1306)), row(1465, 875, 1283, shut(990, 1170)),
    row(700, 1283, 1440), column(1440, 0, 700, shut(180, 270), shut(470, 650)), row(0, NORTH, 1440),
    // The north wall overlooks the stair from the parallel corridor.
    { ...column(NORTH, 12, 398), height: 1.05 }, column(NORTH, -214, 12), column(867, 700, 1465),
    // West wall over the seats, with four high panes.
    row(0, 0, 388, { kind: "open", a: 40, b: 372 }),
  ],
  prisms: [{ points: [[924, 337], [1081, 316], [1212, 298], [1212, EDGE], [924, EDGE]], y: -0.15, h: 0.15, color: [0.5, 0.48, 0.44, 1], solid: true, walkable: true }],
  guards: [
    guard(0, [14, 409], [918, 409]), guard(0, [921, 409], [921, 337]), guard(0, [1081, 316], [1208, 299]),
  ],
  rooms: [{ name: "Gallery", at: [500, 560] }, { name: "Upper lift lobby", at: [1090, 1080] }, { name: "Corridor overlook", at: [1330, 300] }],
  hideLamps: true,
  lights: [[240, 200, 1.9], [700, 60, 1.9], [1060, 180, 1.9], [360, 560, 2.2], [980, 580, 2.2], [1090, 900, 2.2], [1090, 1270, 2.2], [1330, 260, 2.2]],
  fixtures: [
    ...liftWall(true, UPPER), box([443, 921, 683, 700], 0, UPPER, plaster, "solid"), box([875, 921, 700, 793], 0, UPPER, plaster, "solid"), box([875, 921, 1350, 1457], 0, UPPER, plaster, "solid"),
    // Oak lines at the gallery level and on the overlook sill.
    box([8, 11, 14, 401], -0.12, -0.06, oak), box([NORTH - 12, NORTH + 12, 12, 398], 1.05, 1.11, oak),
    // Inferred clear guard above the sill keeps a sprint from carrying the player into the stairwell.
    box([NORTH - 1, NORTH + 1, 12, 398], 1.11, UPPER, glass, "glass"),
    // Upper window: sill, head, a middle post and a transom with two panes each side.
    box([40, 372, -8, 8], 0, 0.62, plaster, "solid"), box([40, 372, -8, 8], 2.62, UPPER, plaster), box([48, 364, -1, 1], 0.62, 2.62, glass, "glass"),
    ...[40, 196, 364].map((x) => box([x, x + (x === 196 ? 20 : 8), -7, 9], 0.62, 2.62, white)), box([40, 372, -6, 8], 1.82, 1.94, white),
    ...[0.62, 1.94].flatMap((y) => [[48, 196], [216, 364]].flatMap(([a = 0, b = 0]) => [box([a, b, -3, 3], y, y + 0.05, silver), box([a, b, -3, 3], y === 0.62 ? 1.77 : 2.57, y === 0.62 ? 1.82 : 2.62, silver)])),
    // Downlights.
    ...[[120, 80], [120, 220], [120, 340], [420, 220], [560, -60], [760, 180], [900, -80], [1000, 160], [1130, 60], [300, 500], [700, 500], [1100, 500], [1090, 800], [1090, 1080], [1090, 1330], [1330, 160], [1330, 420]].flatMap(([x = 0, y = 0]) => [
      box([x - 12, x + 12, y - 12, y + 12], UPPER - 0.012, UPPER - 0.002, white), box([x - 8.5, x + 8.5, y - 8.5, y + 8.5], UPPER - 0.017, UPPER - 0.012, pale, "glow"),
    ]),
    ...([[SOUTH_WALL, EDGE, 470], [SOUTH_WALL, 650, 692]] as const).map(([f, a, b]) => skirting(f, a, b)),
  ],
};

export const STEVENSON_INTERIOR: InteriorPlan = {
  slug: "stevenson",
  buildingId: "way/544597163",
  landmark: "Stevenson Center Complex",
  // The lecture hall, the north stair and the slab across the court have no interior yet.
  entranceNames: ["Chemistry Building"],
  grid: 5.5,
  elevation: 1800,
  storey: UPPER + 0.15,
  frame: { px: [0, 0], uw: [-372.5, 137], pxPerM: 100, top: "-w" },
  finish: { floor: terrazzo, ceiling: white, wall: plaster, door: [0.7, 0.43, 0.19, 1], stair: stone, rail: silver },
  lightColor: [1, 0.96, 0.88],
  glass: { tint: [0.8, 0.9, 0.86], alpha: 0.05 },
  floors: [lower, upper],
  stairs: [stair],
  elevators: [{ car: "S1", at: [867, CARS[0]], faces: "right", width: 1.24, floors: ["3", "5"] }, { car: "S2", at: [867, CARS[1]], faces: "right", width: 1.24, floors: ["3", "5"] }],
  backdrop: courtBackdrop,
};
