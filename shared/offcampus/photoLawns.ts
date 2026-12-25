import { toGrid } from "../grid";

// Front lawns that are empty in the photos, where the guessed bins, bike racks and walk benches would land: [grid, u from, to, w from, to].
const LAWNS = [[8.3, -108, -34.5, 634, 701.5], [7.1, -414, -402, 558, 645], [7.8, 53, 65.5, 435.5, 500], [6.5, 66, 78, 528, 563]] as const;
export const onPhotoLawn = (x: number, z: number): boolean => LAWNS.some(([grid, u0, u1, w0, w1]) => {
  const [u, w] = toGrid(grid, x, z);
  return u > u0 && u < u1 && w > w0 && w < w1;
});
