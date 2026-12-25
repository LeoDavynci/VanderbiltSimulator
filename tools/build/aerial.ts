import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

/** The squares of the 2026 aerial that tools/fetch/aerial.ts saves: size in meters and pixels. North is up. */
export const AERIAL = { dir: "data/aerial", size: 128, px: 640 } as const;

const tiles = new Map<string, Buffer | null>();
/** Color of the aerial at a world point, 0 to 255, or null where no square was saved. Needs ffmpeg to read the pictures: pass its path in FFMPEG if it is not installed. */
export function aerialColor(x: number, z: number): [number, number, number] | null {
  const { dir, size, px } = AERIAL, i = Math.floor(x / size), j = Math.floor(z / size), key = `${i}_${j}`;
  let data = tiles.get(key);
  if (data === undefined) {
    const file = `${dir}/${key}.jpg`;
    data = existsSync(file) ? execFileSync(process.env.FFMPEG ?? "ffmpeg", ["-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: px * px * 3 + 1 }) : null;
    tiles.set(key, data);
  }
  if (!data) return null;
  const col = Math.min(px - 1, Math.floor((x / size - i) * px)), row = Math.min(px - 1, Math.floor((1 - (z / size - j)) * px)), at = (row * px + col) * 3;
  return [data[at]!, data[at + 1]!, data[at + 2]!];
}
