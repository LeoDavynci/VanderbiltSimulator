import { CONFIG } from "../core/config";
import { rand01 } from "../props/streetProps";

// A single seamless running-bond tile in metres, shared across all three
// elevations. The same irregular bed joints drive the albedo and normal map.
export function paintCourtBrick(ctx: CanvasRenderingContext2D, normal: boolean): void {
  const { size, width, height, columns, courses, joint, seed } = CONFIG.warrenCourtyard.brick;
  const { base, line } = CONFIG.facade.palette.brick_warren;
  const image = ctx.createImageData(size, size);
  const dx = size / columns,
    dy = size / courses;
  const jointX = (joint * size) / width,
    jointY = (joint * size) / height;
  const noise = (i: number) => rand01(seed, i) - 0.5;
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const p = y * size + x,
        i = p * 4;
      const grit = noise(p),
        yy = y + 0.5 + 0.26 * grit;
      const row = Math.floor(yy / dy);
      const xx = x + 0.5 + (row % 2) * dx * 0.5 + 0.4 * noise(p + 117);
      const col = Math.floor(xx / dx);
      const id = row * columns + (col % columns);
      const u = xx - col * dx,
        v = yy - row * dy;
      const a = Math.min(u, dx - u) - jointX / 2,
        b = Math.min(v, dy - v) - jointY / 2;
      const clay = clamp(Math.min(a, b) + 0.48);
      const slope = (d: number) => clamp(1 - Math.abs(d) * 0.95);
      if (normal) {
        const nx = slope(a) * Math.sign(u - dx / 2) * 0.48 + 0.1 * grit;
        const ny = slope(b) * Math.sign(dy / 2 - v) * 0.54 + 0.12 * noise(p + 553);
        image.data[i] = 127.5 * (1 + nx);
        image.data[i + 1] = 127.5 * (1 + ny);
        image.data[i + 2] = 255 * Math.sqrt(1 - nx * nx - ny * ny);
      } else {
        const fired = noise(id + 4417);
        const tint =
          1 +
          noise(id) * 0.225 +
          0.11 * grit +
          0.038 * noise((y >> 1) * size + (x >> 1)) +
          0.08 * slope(b) * Math.sign(dy / 2 - v) -
          0.035 * slope(a);
        for (let k = 0; k < 3; k++) {
          const value = base[k]! * tint + fired * (k === 0 ? 0.071 : -0.035);
          image.data[i + k] = 255 * mix(line[k]! * (0.92 + grit * 0.16), value, clay);
        }
      }
      image.data[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
}
