import { CONFIG } from "../core/config";
import { pointInPolygon, rand01, type Pt } from "../props/streetProps";

const BASE = CONFIG.trees.clumps.atlas, STYLES = Object.keys(BASE.styles);
/** Tiles in the atlas: the plain ones, then a few of each leaf style. */
export const ATLAS_TILES = BASE.variants + STYLES.length * BASE.styleTiles;

/** Pure: the atlas tile for a clump of this leaf style, pick from 0 to 1. */
export function leafTile(style: string | undefined, pick: number): number {
  return style ? BASE.variants + STYLES.indexOf(style) * BASE.styleTiles + Math.floor(pick * BASE.styleTiles) : Math.floor(pick * BASE.variants);
}

function leafStyle(tile: number) {
  const style = BASE.styles[STYLES[Math.floor((tile - BASE.variants) / BASE.styleTiles)] ?? ""];
  if (!style) return { ...BASE, outline: BASE.outline as readonly (readonly number[])[] };
  return { ...BASE, ...style, outline: [...style.half, ...style.half.filter(([x]) => x > 0).map(([x, y]) => [-x, y] as const).reverse()] };
}

/** Build a dense core and irregular sprays of smaller leaves around it. */
export function bundleLeaves(seed: number, tile = 0): Pt[][] {
  const A = leafStyle(tile);
  const leaves: Pt[][] = [];
  const random = (key: number) => rand01(seed, key);
  const between = ([low, high]: readonly [number, number], key: number) => low + (high - low) * random(key);
  const spin = random(0) * 2 * Math.PI;
  const stretch = between(A.widthScale, 1);

  const addLeaf = (x: number, y: number, key: number) => {
    const inward = Math.atan2(-y, -x) - Math.PI / 2 + (random(key) - 0.5) * A.leafTwist;
    const cos = Math.cos(inward), sin = Math.sin(inward);
    const length = between(A.leafLength, key + 1);
    const width = length * between(A.leafWidthRatio, key + 2);
    leaves.push(A.outline.map(([u = 0, v = 0]): Pt => [
      stretch * (x + cos * u * width - sin * v * length),
      y + sin * u * width + cos * v * length,
    ]));
  };

  for (let spoke = 0; spoke < A.spokes; spoke++) {
    const key = 1 + spoke * (A.leavesPerSpoke + 1) * 16;
    const angle = spin + spoke * 2 * Math.PI / A.spokes + (random(key + 4) - 0.5) * A.spokeJitter;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const reach = between(A.spokeReach, key + 5);
    for (let i = 0; i < A.leavesPerSpoke; i++) {
      const leafKey = key + (i + 1) * 16;
      const progress = (i + random(leafKey + 4)) / A.leavesPerSpoke;
      const along = A.spokeStart + (reach - A.spokeStart) * progress;
      const side = (i % 2 === 0 ? -1 : 1) * A.sideSpread * (1 - progress / 2) * random(leafKey + 5);
      addLeaf(dx * along - dy * side, dy * along + dx * side, leafKey);
    }
  }
  const firstCoreKey = 1 + A.spokes * (A.leavesPerSpoke + 1) * 16;
  for (let i = 0; i < A.coreLeaves; i++) {
    const key = firstCoreKey + i * 16;
    const angle = spin + random(key + 4) * 2 * Math.PI;
    const reach = Math.sqrt(random(key + 5)) * A.coreReach;
    addLeaf(Math.cos(angle) * reach, Math.sin(angle) * reach, key);
  }
  for (let i = 0; i < A.rimLeaves; i++) {
    const key = firstCoreKey + (A.coreLeaves + i) * 16;
    const angle = spin + (i + random(key + 4)) * 2 * Math.PI / A.rimLeaves;
    const reach = between(A.rimReach, key + 5);
    addLeaf(Math.cos(angle) * reach, Math.sin(angle) * reach, key);
  }
  return leaves;
}

/** R carries subtle overlap shading and A carries the cutout. */
export function bundleAtlasData(): Uint8Array {
  const A = BASE, size = A.tileSize, stride = size * ATLAS_TILES;
  const atlas = new Uint8Array(stride * size * 4).fill(255);
  const minShade = Math.round(255 * A.minOverlapShade);
  const pixel = (v: number) => (v + 1) / 2 * size;
  for (let i = 3; i < atlas.length; i += 4) atlas[i] = 0;
  for (let tile = 0; tile < ATLAS_TILES; tile++) {
    for (const outline of bundleLeaves(A.seed + tile, tile)) {
      const xs = outline.map(([x]) => x), ys = outline.map(([, y]) => y);
      const x0 = Math.max(0, Math.floor(pixel(Math.min(...xs)))), x1 = Math.min(size, Math.ceil(pixel(Math.max(...xs))));
      const y0 = Math.max(0, Math.floor(pixel(Math.min(...ys)))), y1 = Math.min(size, Math.ceil(pixel(Math.max(...ys))));
      for (let j = y0; j < y1; j++) {
        const y = (j + 0.5) / size * 2 - 1;
        for (let i = x0; i < x1; i++) {
          const x = (i + 0.5) / size * 2 - 1;
          if (!pointInPolygon(x, y, outline)) continue;
          const p = (j * stride + tile * size + i) * 4;
          if (atlas[p + 3]) atlas[p] = Math.max(minShade, Math.round(atlas[p]! * A.overlapShade));
          atlas[p + 3] = 255;
        }
      }
    }
  }
  return atlas;
}
