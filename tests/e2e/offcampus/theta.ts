import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

function shot(id: number, u: number, w: number, tu: number, tw: number, aim: number, grid = 58.8): View {
  const [x, z] = gridPoint(grid, u, w);
  const [tx, tz] = gridPoint(grid, tu, tw);
  return { name: "fit-row-" + id, pos: [x, 1.65, z], target: [tx, aim, tz] };
}

export const ROW_VIEWS = [
  shot(5847, -237, 55.8, -245, 36, 1.65),
  shot(5848, -239, 54.5, -260, 43, 1.65),
  shot(5849, -264, 57, -264, 50, 3.1),
  shot(5850, -272, 57, -271, 50, 3.1),
  shot(5851, -285, 56, -273, 50, 2.5),
  shot(5852, -290, 54, -280, 44, 3.1),
  shot(5853, -298, 45, -280, 40, 3.4),
  shot(5854, -293, 34, -280, 39, 3.3),
  shot(5855, -290, 24, -280, 35, 3.2),
  shot(5831, -261, 61, -268, 73, 2.7, 59.1),
  shot(5829, -264, 71, -264, 85, 2.3, 59.1),
];
