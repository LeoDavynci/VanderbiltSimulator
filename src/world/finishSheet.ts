// Pure: the painted patterns of the shared interior finishes, and the one sheet a building's patterns are packed on.
// Every pattern repeats without a seam and is close to white, so the vertex color decides what color it is.
import { CONFIG } from "../core/config";
import type { SurfaceName } from "./surfaces";

const F = CONFIG.planInterior.finish;
type Rgb = readonly [number, number, number];

const hash = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Soft noise, 0 to 1, with n by k lumps to a pattern. */
function noise(x: number, y: number, n: number, k: number, seed: number): number {
  const px = x * n, py = y * k, i = Math.floor(px), j = Math.floor(py), u = px - i, v = py - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const at = (a: number, b: number): number => hash((i + a) % n, (j + b) % k, seed);
  return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
}
const grey = (v: number): Rgb => [v, v, v];
/** 1 within `half` of a multiple of 1, softened over about a pixel. All in shares of one unit. */
const line = (at: number, half: number, soft: number): number => 1 - Math.min(1, Math.max(0, (Math.abs(at - Math.round(at)) - half) / soft));

interface Pattern {
  /** Meters one repeat covers, along and up or across. */
  repeat: readonly [number, number];
  /** Average color, so that a finish seen from afar has the color the plan asks for. */
  mean: Rgb;
  /** What it is made of in the Hyper style. */
  scan: SurfaceName;
  /** x and y from 0 to 1. */
  paint: (x: number, y: number) => Rgb;
}

/** Suspended ceiling: 0.61 m wide tiles, `rows` to a repeat, in a white metal grid. */
const ceiling = (rows: number) => (x: number, y: number): Rgb => {
  const a = x * 4, b = y * rows, px = 4 / F.cell, py = rows / F.cell, bar = 0.012 / F.ceilingTile, barY = bar * rows / 4;
  const grid = Math.max(line(a, bar, px * 0.7), line(b, barY, py * 0.7)), edge = Math.max(line(a, bar + px, px), line(b, barY + py, py));
  const tone = 0.93 + 0.025 * hash(Math.floor(a), Math.floor(b), 5) - (hash(Math.floor(x * F.cell), Math.floor(y * F.cell), 6) > 0.9 ? 0.09 : 0);
  return grey(grid > 0.5 ? 0.97 : tone * (1 - 0.45 * edge));
};
/** Bricks or blocks in running bond, `across` to a row. `joint` in meters. Gives the mortar share and which brick it is. */
function bond(x: number, y: number, across: number, rows: number, size: Rgb): { mortar: number; id: number } {
  const [w, h, joint] = size, row = Math.floor(y * rows), a = x * across + (row % 2) / 2, b = y * rows;
  return { mortar: Math.max(line(a, joint / w / 2, across / F.cell), line(b, joint / h / 2, rows / F.cell)), id: hash(Math.floor(a) % across, row, 21) };
}
const BRICK = [0.2133, 0.0677, 0.01] as const, BLOCK = [0.4064, 0.2032, 0.01] as const, SUBWAY = [0.2, 0.1, 0.005] as const;

const PATTERNS = {
  ceiling: { repeat: [4 * F.ceilingTile, 4 * F.ceilingTile], mean: [0.927, 0.927, 0.927], scan: "plaster", paint: ceiling(4) },
  ceilingLong: { repeat: [4 * F.ceilingTile, 4 * F.ceilingTile], mean: [0.927, 0.927, 0.927], scan: "plaster", paint: ceiling(2) },
  carpet: { repeat: [1.8, 1.8], mean: [0.828, 0.828, 0.828], scan: "carpet", paint: (x, y) => grey(0.66 + 0.22 * hash(Math.floor(x * 224), Math.floor(y * 224), 1) + 0.12 * noise(x, y, 9, 9, 2)) },
  // Squares laid a quarter turn from each other, each woven in rows of light and dark dashes.
  carpetTile: { repeat: [4 * 0.61, 4 * 0.61], mean: [0.706, 0.706, 0.706], scan: "carpet", paint: (x, y) => {
    const i = Math.floor(x * 4), j = Math.floor(y * 4), turned = (i + j) % 2 === 1, a = (turned ? y : x) * 4 % 1, b = (turned ? x : y) * 4 % 1;
    const row = Math.floor(b * 14), dash = Math.floor(a * 5 + hash(row, i + 4 * j, 3)), tone = hash(dash + 7 * row, i + 4 * j, 4);
    return grey(0.52 + 0.34 * tone * tone + 0.14 * hash(Math.floor(x * 224), Math.floor(y * 224), 1));
  } },
  // Charcoal with gold threads running both ways, thick in some patches and thin in others.
  carpetFleck: { repeat: [6 * 0.61, 6 * 0.61], mean: [0.619, 0.546, 0.422], scan: "carpet", paint: (x, y) => {
    const patch = noise(x, y, 6, 6, 51), threads = (along: number, across: number, seed: number): boolean => {
      const row = Math.floor(across * 200);
      return hash(Math.floor(along * 12 + hash(row, 0, seed)) % 12, row, seed + 1) < 1.1 * patch * patch;
    };
    const tone = 0.88 + 0.12 * hash(Math.floor(x * 224), Math.floor(y * 224), 1);
    return threads(x, y, 52) || threads(y, x, 54) ? [tone, tone * 0.84, tone * 0.5] : [tone * 0.4, tone * 0.385, tone * 0.41];
  } },
  // One repeat is four by four tiles of 1 m, scaled down to the size asked for.
  tile: { repeat: [4, 4], mean: [0.872, 0.872, 0.872], scan: "concrete", paint: (x, y) => {
    const a = x * 4, b = y * 4, joint = Math.max(line(a, 0.004, 0.008), line(b, 0.004, 0.008)), tone = 0.84 + 0.08 * hash(Math.floor(a), Math.floor(b), 7) + 0.14 * (noise(x, y, 26, 30, 8) - 0.5) * noise(x, y, 7, 7, 9);
    return grey(tone * (1 - 0.5 * joint));
  } },
  wood: { repeat: [2.4, 0.96], mean: [0.846, 0.83, 0.815], scan: "plaster", paint: (x, y) => {
    const row = Math.floor(y * 8), a = x * 2 + hash(row, 0, 11), b = y * 8, board = hash(Math.floor(a) % 2, row, 12);
    const seam = Math.max(line(b, 0.008, 8 / F.cell), line(a, 0.001, 2 / F.cell)), grain = noise(x, y, 5, 110, 13) * 0.6 + noise(x, y, 14, 224, 14) * 0.4;
    const tone = (0.78 + 0.13 * board + 0.12 * (grain - 0.5)) * (1 - 0.4 * seam) + 0.02;
    return [tone * 0.98, tone * (0.95 + 0.02 * board), tone * (0.92 + 0.04 * board)];
  } },
  // Blocks four times as long as wide, laid in zigzags that run along x.
  herringbone: { repeat: [1.36, 1.36], mean: [0.788, 0.788, 0.788], scan: "plaster", paint: (x, y) => {
    const n = 4, p = x * 2 * Math.SQRT2 * n, q = y * 2 * Math.SQRT2 * n, a = (p + q) / Math.SQRT2, b = (p - q) / Math.SQRT2, i = Math.floor(a), j = Math.floor(b), mod = (v: number, by: number): number => ((v % by) + by) % by;
    const k = mod(i - j, 2 * n), flat = k < n, back = flat ? k : 2 * n - 1 - k, at = flat ? [i - back, j] as const : [i, j - back] as const, long = (back + (flat ? a - i : b - j)) / n, wide = flat ? b - j : a - i;
    const id = hash(mod(at[0] + at[1], 4 * n), mod(at[0] - at[1], 4 * n) + (flat ? 0 : 4 * n), 31), seam = Math.max(line(wide, 0.012, 0.03), line(long, 0.003, 0.0075));
    return grey((0.74 + 0.16 * id + 0.05 * (hash(Math.floor(wide * 12), Math.floor(id * 997), 32) - 0.5)) * (1 - 0.35 * seam));
  } },
  // Printed paper: pale willow leaves crossing on a darker ground, with small red fruit.
  foliage: { repeat: [1.6, 1.6], mean: [0.617, 0.653, 0.536], scan: "plaster", paint: (x, y) => {
    let tone: Rgb = [0.4, 0.46, 0.4];
    for (const [n, seed] of [[18, 41], [22, 42], [26, 43]] as const) {
      const i = Math.floor(x * n), j = Math.floor(y * n), turn = hash(i, j, seed) * Math.PI, u = x * n - i - 0.5, v = y * n - j - 0.5, along = u * Math.cos(turn) + v * Math.sin(turn), across = v * Math.cos(turn) - u * Math.sin(turn);
      if ((along / 0.48) ** 2 + (across / 0.17) ** 2 < 1) { const t = 0.72 + 0.26 * hash(i, j, seed + 5); tone = Math.abs(across) < 0.025 ? [0.5, 0.56, 0.44] : [t * 0.94, t, t * 0.8]; }
    }
    const i = Math.floor(x * 13), j = Math.floor(y * 13);
    return hash(i, j, 47) > 0.55 && Math.hypot(x * 13 - i - 0.5, y * 13 - j - 0.5) < 0.17 ? [0.92, 0.45, 0.4] : tone;
  } },
  concrete: { repeat: [4, 4], mean: [0.879, 0.879, 0.879], scan: "concrete", paint: (x, y) => grey(0.8 + 0.09 * noise(x, y, 5, 5, 15) + 0.06 * noise(x, y, 17, 17, 16) + 0.03 * noise(x, y, 61, 61, 17)) },
  // Chips of stone in several tones, one to a cell of a jittered grid.
  terrazzo: { repeat: [1.2, 1.2], mean: [0.909, 0.9, 0.89], scan: "concrete", paint: (x, y) => {
    const n = 72, j = Math.floor(y * n), a = x * n + 7 * hash(j, 0, 24), i = Math.floor(a) % n, u = a % 1, v = y * n - j, r = 0.1 + 0.42 * hash(i, j, 18) ** 2, cx = 0.5 + 0.7 * (hash(i, j, 19) - 0.5), cy = 0.5 + 0.7 * (hash(i, j, 20) - 0.5);
    if (Math.abs(u - cx) + Math.abs(v - cy) * 1.2 > r) return [0.93, 0.92, 0.91];
    const tone = 0.5 + 0.5 * hash(i, j, 22);
    return [tone, tone * 0.99, tone * 0.98];
  } },
  // Fired clay in its own colors, so that the mortar can be paler than the bricks.
  brick: { repeat: [4 * BRICK[0], 12 * BRICK[1]], mean: [0.529, 0.354, 0.286], scan: "plaster", paint: (x, y) => {
    const { mortar, id } = bond(x, y, 4, 12, BRICK), k = 0.82 + 0.3 * id + 0.12 * (hash(Math.floor(x * 224), Math.floor(y * 224), 1) - 0.5);
    return [0.49 * k * (1 - mortar) + 0.72 * mortar, 0.27 * k * (1 - mortar) + 0.68 * mortar, 0.2 * k * (1 - mortar) + 0.61 * mortar];
  } },
  // Painted all over, so the joints are only shadows.
  block: { repeat: [2 * BLOCK[0], 4 * BLOCK[1]], mean: [0.918, 0.918, 0.918], scan: "plaster", paint: (x, y) => {
    const { mortar, id } = bond(x, y, 2, 4, BLOCK);
    return grey((0.93 + 0.02 * id - (hash(Math.floor(x * 150), Math.floor(y * 150), 23) > 0.86 ? 0.06 : 0)) * (1 - 0.18 * mortar));
  } },
  // Fish scales of fired clay, 0.2 m wide with pale joints, and a dark one here and there.
  scallop: { repeat: [1.6, 1.6], mean: [0.546, 0.319, 0.232], scan: "tile", paint: (x, y) => {
    const n = 8, a = x * n, b = y * n * 2;
    for (let row = Math.floor(b) - 1; ; row++) {
      const shift = (((row % 2) + 2) % 2) / 2, column = Math.round(a - shift), gap = 0.5 - Math.hypot(a - shift - column, (b - row) / 2);
      if (gap < 0) continue;
      const id = hash((column + n) % n, (row + 2 * n) % (2 * n), 51), k = id > 0.98 ? 0.42 : 0.86 + 0.24 * id, joint = 1 - Math.min(1, gap / 0.035);
      return [0.56 * k * (1 - joint) + 0.66 * joint, 0.32 * k * (1 - joint) + 0.5 * joint, 0.23 * k * (1 - joint) + 0.4 * joint];
    }
  } },
  // Glazed white tile in running bond with thin dark joints.
  subway: { repeat: [4 * SUBWAY[0], 8 * SUBWAY[1]], mean: [0.907, 0.907, 0.907], scan: "tile", paint: (x, y) => {
    const { mortar, id } = bond(x, y, 4, 8, SUBWAY);
    return grey((0.93 + 0.05 * id) * (1 - 0.5 * mortar));
  } },
  // Flat color. Bare paint, and trim, which may be wood.
  paint: { repeat: [1, 1], mean: [1, 1, 1], scan: "plaster", paint: () => [1, 1, 1] },
  trim: { repeat: [1, 1], mean: [1, 1, 1], scan: "plaster", paint: () => [1, 1, 1] },
} satisfies Record<string, Pattern>;

export type PatternName = keyof typeof PATTERNS;
export const FINISH_PATTERNS: Readonly<Record<PatternName, Pattern>> = PATTERNS;

/** The patterns one building uses. Cells are counted along rows from the bottom left. The first is white: every surface without a pattern has UV (0, 0). */
export interface FinishSheet { patterns: readonly PatternName[]; side: number }
export const finishSheet = (patterns: Iterable<PatternName>): FinishSheet => {
  const used = [...new Set(patterns)];
  return { patterns: used, side: Math.ceil(Math.sqrt(used.length + 1)) };
};
const CELL = F.cell + 2 * F.gutter;
export const sheetSize = (sheet: FinishSheet): number => sheet.side * CELL;

/** Where on the sheet a spot of a pattern is, x and y from 0 to 1. */
export function finishUv(sheet: FinishSheet, name: PatternName, x: number, y: number): [number, number] {
  const n = sheet.patterns.indexOf(name) + 1, size = sheetSize(sheet);
  return [((n % sheet.side) * CELL + F.gutter + x * F.cell) / size, (Math.floor(n / sheet.side) * CELL + F.gutter + y * F.cell) / size];
}
/** The pattern a spot of the sheet belongs to. */
export const patternAt = (sheet: FinishSheet, u: number, v: number): PatternName | undefined =>
  sheet.patterns[Math.floor(v * sheet.side) * sheet.side + Math.floor(u * sheet.side) - 1];

/** Paints the sheet. Each cell runs on past its edges, so that shrunken copies of the sheet do not pick up its neighbors. */
export function paintFinishes(ctx: CanvasRenderingContext2D, sheet: FinishSheet): void {
  const size = sheetSize(sheet);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  sheet.patterns.forEach((name, i) => {
    const image = ctx.createImageData(CELL, CELL), { paint } = FINISH_PATTERNS[name], wrap = (p: number): number => ((p - F.gutter + 0.5 + F.cell) % F.cell) / F.cell;
    for (let row = 0; row < CELL; row++) for (let column = 0; column < CELL; column++) {
      const rgb = paint(wrap(column), wrap(CELL - 1 - row)), at = (row * CELL + column) * 4;
      for (let c = 0; c < 3; c++) image.data[at + c] = 255 * rgb[c]!;
      image.data[at + 3] = 255;
    }
    const n = i + 1;
    ctx.putImageData(image, (n % sheet.side) * CELL, size - CELL * (Math.floor(n / sheet.side) + 1));
  });
}
