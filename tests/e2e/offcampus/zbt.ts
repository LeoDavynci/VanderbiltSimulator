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
  const [x, z] = gridPoint(59, u, w),
    [tx, tz] = gridPoint(59, a, b);
  return {
    name: "fit-zbt-" + id,
    pos: [x, eye, z],
    target: [tx, h, tz],
    hour: 12,
    hfov,
  };
}
const rearLights = photo(9, -457.2, 55.7, -447.4, 49.4, 2.85, 76, 3.35);
export const ZBT_VIEWS = [
  { ...rearLights, hour: 18 + 19 / 60 },
  { ...rearLights, name: "fit-zbt-10", hour: 21 },
  photo(6088, -418, 57, -427, 40, 2, 75),
  photo(6089, -432, 56, -422, 41, 2, 75),
  photo(6092, -445.5, 64, -445.5, 49, 2.18, 82),
  photo(6098, -471, 66, -462, 47, 2.4, 73),
  photo(6101, -488, 64, -472, 52, 2.15, 75),
  photo(6107, -489, 10, -470, 17, 2.72, 75),
  photo(6110, -464.5, 2.5, -454, 19, 2.55, 75),
  photo(6111, -460.8, 2.2, -454.4, 21, 2.79, 73),
  photo(6112, -455.8, 2.6, -445, 17, 3.12, 78),
  photo(6117, -433, 4, -436.8, 22, 2.96, 72),
  photo(6118, -427.5, 4.2, -435, 22, 2.66, 72),
  photo(1, -444, 32, -443.9, 31.83, 1, 65, 83),
  photo(2, -390, 48, -444, 32, 1, 67, 43),
  photo(7, -447.77, 6, -447.77, 17, 3.25, 84, 2.8),
  photo(8, -431, 35, -444, 35, 1.7, 84, 7),
];
