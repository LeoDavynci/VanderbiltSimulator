const frac = (x: number) => x - Math.floor(x);
const hash2 = (x: number, y: number, seed: number) => frac(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453);
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Pure: tileable value noise in 0..1, lattice of `cells` wrapped at the edges. u, v in 0..1. */
export function tileNoise(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const h = (i: number, j: number) => hash2(((i % cells) + cells) % cells, ((j % cells) + cells) % cells, seed);
  const a = h(x0, y0) + (h(x0 + 1, y0) - h(x0, y0)) * fx, b = h(x0, y0 + 1) + (h(x0 + 1, y0 + 1) - h(x0, y0 + 1)) * fx;
  return a + (b - a) * fy;
}
