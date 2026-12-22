import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

function photo(
  id: number,
  u: number,
  w: number,
  a: number,
  b: number,
  h: number,
  hfov: number,
  eye = 1.68,
): View {
  const [x, z] = gridPoint(59.5, u, w),
    [tx, tz] = gridPoint(59.5, a, b);
  return {
    name: "fit-mcs-" + id,
    pos: [x, eye, z],
    target: [tx, h, tz],
    hour: 12,
    hfov,
  };
}
export const MCS_VIEWS = [
  photo(11, -405.72, 60.45, -405.28, 49, 1.26, 87, 5.2),
  photo(12, -405.5, 57.7, -400.8, 49.7, 1.12, 86, 2.14),
  photo(6067, -400, -7, -411, 25, 2.28, 69),
  photo(6086, -398, 60, -399, 40, 2.35, 69),
  photo(6116, -434, 7, -420, 23, 2.25, 74),
  photo(6119, -418, 9, -401, 21, 2.48, 74),
  photo(6066, -391, -12, -390, 22, 3.8, 73),
  photo(6073, -384, 8, -407, 24, 2.26, 75),
  photo(6085, -393, 63, -412, 44, 1.92, 74),
  photo(6087, -406, 60, -395, 44, 3.35, 77),
  photo(1, -415.5, 34, -415.4, 33.83, 1, 64, 99),
  photo(2, -354, 50, -414, 37, 1, 64, 44),
  photo(9, -398.35, 39.7, -396, 33, 1.1, 93, 3.3),
  photo(10, -415, 37, -414.9, 36.83, 1, 64, 44),
  photo(7, -411, 14, -413, 23, 1.75, 82, 2.2),
  photo(8, -409, 52, -408, 38, 2.32, 80, 2.8),
];
