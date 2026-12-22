import { toGrid } from "../../shared/grid";
import { gridSeat } from "../props/furnitureSeats";
import { P, R, iron, ivory, lamp, steel, type Wing } from "./residenceParts";
import { furnishBedroom } from "./warrenBedroom";

const walnut = [0.38, 0.23, 0.16, 1];
const denim = [0.22, 0.32, 0.4, 1];

/** Compact shower, basin and WC on the hall side of the suite. */
function suiteBath(s: Wing, a: number) {
  const {
    box,
    disk,
    wall,
    door,
    layer: { solid, detail, glow },
  } = s;
  const edge = a + 3.3,
    at = -2.2;
  wall(a, edge, -3.37, -3.23);
  wall(edge - 0.07, edge + 0.07, -3.3, at - R.doorWidth / 2);
  wall(edge - 0.07, edge + 0.07, at + R.doorWidth / 2, -R.halfHall);
  box(solid, edge - 0.07, edge + 0.07, at - R.doorWidth / 2, at + R.doorWidth / 2, P.doorHeight, R.ceiling - P.doorHeight, R.paper);
  door(edge, at, false, 1, "Bath", R.doorWidth, false, true);

  box(detail, a, edge, -3.3, -R.halfHall, 0, 0.018, steel);
  box(glow, a + 1.1, a + 2.3, -2.28, -2.12, R.ceiling - 0.04, 0.04, lamp);
  // Shower on the short wall. Leave the curtain partially drawn.
  box(detail, a + 0.08, a + 1.07, -3.21, -1.21, 0.018, 0.026, ivory);
  disk(detail, a + 0.54, -2.31, 0.044, 0.072, 0.009, iron);
  box(detail, a + 0.1, a + 0.48, -2.84, -2.8, 2.09, 0.036, steel);
  disk(detail, a + 0.46, -2.82, 2.04, 0.093, 0.05, steel);
  box(detail, a + 1, a + 1.03, -3.24, -1.18, 2.18, 0.035, steel);
  for (let i = 0; i < 13; i++) {
    const z = -3.22 + i * 0.081;
    box(detail, a + 0.95, a + 1.03 + (i % 2) * 0.03, z, z + 0.083, 0.13, 2.06, i % 2 ? ivory : R.paper);
  }
  // Wall-hung vanity, mirror, mixer and soap.
  box(solid, a + 1.85, a + 2.87, -1.71, -1.2, 0.61, 0.26, ivory);
  box(detail, a + 2.04, a + 2.68, -1.65, -1.31, 0.87, 0.01, steel);
  disk(detail, a + 2.36, -1.265, 0.87, 0.029, 0.17, steel);
  box(detail, a + 2.335, a + 2.385, -1.45, -1.24, 1.02, 0.033, steel);
  box(detail, a + 1.89, a + 2.83, -1.24, -1.18, 1.06, 0.97, ivory);
  box(detail, a + 1.92, a + 2.8, -1.25, -1.24, 1.09, 0.91, [0.55, 0.64, 0.72, 1]);
  box(detail, a + 1.64, a + 1.78, -1.3, -1.18, 1.23, 0.24, denim);
  box(solid, a + 1.4, a + 1.86, -3.22, -3.01, 0.18, 0.62, ivory);
  disk(solid, a + 1.63, -2.81, 0.019, 0.228, 0.421, ivory);
  disk(detail, a + 1.63, -2.81, 0.44, 0.142, 0.009, steel);
  box(detail, a + 1.33, a + 2.18, -3.18, -3.13, 0.95, 0.043, steel);
  (s.layer.seats ??= []).push(gridSeat(s.grid, s.u + a + 1.63, s.w - 2.81, s.y, 0, 1, 0.44, "toilet"));
}

/** Two opposing loveseats with a low table, a media shelf and a wall-mounted TV. */
function sittingRoom(s: Wing, x: number) {
  const {
    box,
    disk,
    accent,
    layer: { solid, detail, glow },
  } = s;
  box(detail, x - 1.57, x + 1.57, -3.43, -1.46, 0.009, 0.006, denim);
  for (const sign of [-1, 1]) {
    const a = x + sign * 1.94;
    box(detail, a - 0.34, a + 0.34, -3.23, -1.6, 0, 0.086, iron);
    box(solid, a - 0.41, a + 0.41, -3.3, -1.53, 0.086, 0.205, denim);
    box(solid, a + sign * 0.25, a + sign * 0.41, -3.3, -1.53, 0.29, 0.55, denim);
    for (const side of [-1, 1]) {
      const z = -2.415 + side * 0.38;
      box(detail, a - sign * 0.41, a + sign * 0.25, z - 0.373, z + 0.373, 0.29, 0.15, [0.31, 0.43, 0.5, 1]);
      box(detail, a + sign * 0.17, a + sign * 0.39, z - 0.373, z + 0.373, 0.44, 0.45, [0.26, 0.37, 0.44, 1]);
      box(detail, a - 0.41, a + 0.41, z + side * 0.38, z + side * 0.5, 0.29, 0.33, denim);
      (s.layer.seats ??= []).push({ ...gridSeat(s.grid, s.u + a - sign * 0.1, s.w + z, s.y, -sign, 0, 0.44), playerOnly: true });
    }
    box(detail, x + sign * 1.32, x + sign * 1.37, -3.43, -1.46, 0.015, 0.003, accent);
    for (const z of [-2.61, -2.17]) box(detail, x + sign * 0.43, x + sign * 0.48, z, z + 0.05, 0.016, 0.39, walnut);
  }
  box(solid, x - 0.53, x + 0.53, -2.68, -2.05, 0.4, 0.051, R.trim);
  box(detail, x + 0.1, x + 0.4, -2.49, -2.28, 0.451, 0.032, ivory);
  box(detail, x + 0.09, x + 0.41, -2.49, -2.28, 0.483, 0.008, accent);
  disk(detail, x - 0.25, -2.32, 0.451, 0.056, 0.11, ivory);
  disk(detail, x - 0.25, -2.32, 0.561, 0.047, 0.004, walnut);
  box(detail, x - 0.87, x + 0.87, -1.29, -1.18, 1.04, 0.99, iron);
  box(detail, x - 0.84, x + 0.84, -1.31, -1.29, 1.08, 0.92, [0.08, 0.12, 0.16, 1]);
  box(detail, x - 1.04, x + 1.04, -1.48, -1.19, 0.74, 0.065, walnut);
  box(detail, x - 0.45, x + 0.45, -1.43, -1.26, 0.805, 0.076, iron);
  for (const u of [x - 3.9, x]) box(glow, u - 0.59, u + 0.59, -2.78, -2.56, R.ceiling - 0.05, 0.05, lamp);
}

/** B214 layout. The sitting room's rear aisle serves all three singles. */
export function suite(s: Wing, a: number, b: number, name: string): void {
  const { box, layer, wall, door, finishFloor, grid, world, y } = s;
  const inner = -4.72,
    outside = -9;
  box(layer.solid, a, b, outside, -6, -P.slab, P.slab, R.carpet);
  box(layer.detail, a, b, outside, -6, R.ceiling, 0.13, ivory);
  for (const x of [a, b]) wall(x - 0.07, x + 0.07, outside, -6);
  wall(a, b, outside - 0.07, outside + 0.07);
  finishFloor(a, b, outside, inner, true);
  finishFloor(a, b, inner, -3.3);
  finishFloor(a + 3.3, b, -3.3, -R.halfHall);
  function entry(left: number, right: number, x: number, z: number, label: string) {
    const l = x - R.doorWidth / 2,
      r = x + R.doorWidth / 2;
    wall(left, l, z - 0.07, z + 0.07);
    wall(r, right, z - 0.07, z + 0.07);
    box(layer.solid, l, r, z - 0.07, z + 0.07, P.doorHeight, R.ceiling - P.doorHeight, R.paper);
    door(x, z, true, 1, label);
  }
  entry(a, b, a + 5.05, -R.halfHall, name);
  suiteBath(s, a);
  sittingRoom(s, b - 2.62);
  const width = (b - a) / 3;
  for (const [i, suffix] of ["B", "C", "D"].entries()) {
    const left = a + i * width,
      mid = left + width / 2;
    if (i) wall(left - 0.07, left + 0.07, outside, inner);
    entry(left, left + width, mid + 0.65, inner, name + suffix);
    box(layer.glow, mid - 0.61, mid + 0.61, -6.98, -6.76, R.ceiling - 0.06, 0.06, lamp);
    const g = grid - 90;
    const [u, w] = toGrid(g, ...world(mid, inner));
    furnishBedroom(layer, g, u, w, y, width, inner - outside, false, false);
  }
}
