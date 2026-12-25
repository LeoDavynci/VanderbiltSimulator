// Real brick underfoot in the lane at Fifth + Broadway: a running bond at the size of real pavers, printed once and repeated. The concrete strip
// that crosses it is modelled with the rest of the lane (broadwayLandmarks.ts).
import { Color3, DynamicTexture, StandardMaterial, type Scene } from "@babylonjs/core";
import { street } from "../../shared/broadway/frame";
import { ARCADE, ARCADE_STRIP, PASSAGE, PASSAGE_STRIP } from "../../shared/broadway/fifthBack";
import { ARCADE_SLABS, PASSAGE_SLABS } from "./fifthBackMesh";
import { LANE, LANE_SLABS, LANE_STRIP } from "../../shared/broadway/landmarks";
import { CONFIG } from "../core/config";
import { show } from "./broadwaySigns";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { uploadOnce } from "../core/gpuMemory";

const P = CONFIG.broadway.brickLane;
type HeightAt = (x: number, z: number) => number;

/** Pure: pavers along the long side of the lane, half a brick over in every second row, each its own shade of red. */
export function paintBrick(g: CanvasRenderingContext2D, size: number): void {
  const rows = P.rows, cols = P.cols, bw = size / cols, bh = size / rows, rnd = (i: number, j: number): number => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  g.fillStyle = P.joint; g.fillRect(0, 0, size, size);
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
    const wrap = ((c % cols) + cols) % cols, k = 0.82 + 0.34 * rnd(wrap + (r % 2) * 50, r), dark = rnd(r + 9, wrap) > 0.86 ? 0.72 : 1, x = (c + (r % 2) / 2) * bw;
    g.fillStyle = `rgb(${P.color.map((v) => Math.min(255, Math.round(v * k * dark))).join(",")})`; g.fillRect(x + P.gap, r * bh + P.gap, bw - 2 * P.gap, bh - 2 * P.gap);
  }
}

interface Field { u: readonly [number, number]; w: readonly [number, number]; /** Concrete slabs left out: u, then w. */ slabs: readonly (readonly [readonly [number, number], readonly [number, number]])[] }
/** The lane, then the walkways behind it (shared/broadway/fifthBack.ts). */
const FIELDS: readonly Field[] = [
  { u: LANE.u, w: LANE.w, slabs: LANE_SLABS.map((w) => [LANE_STRIP, w] as const) },
  { u: ARCADE.u, w: ARCADE.w, slabs: ARCADE_SLABS.map((w) => [ARCADE_STRIP, w] as const) },
  { u: PASSAGE.u, w: PASSAGE.w, slabs: PASSAGE_SLABS.map((u) => [u, PASSAGE_STRIP] as const) },
];

/** Pure: the brick fields on the ground, leaving out the concrete slabs. */
export function brickField(groundAt: HeightAt, fields: readonly Field[] = FIELDS): MeshData {
  const m = emptyMesh(), up: V = [0, 1, 0], edges = (a: number, b: number, step: number, cuts: readonly number[]): number[] => { const lo = Math.min(a, b), hi = Math.max(a, b), at = [lo, hi, ...cuts.filter((c) => c > lo && c < hi)]; for (let v = lo + step; v < hi; v += step) at.push(v); return [...new Set(at.map((v) => +v.toFixed(3)))].sort((p, q) => p - q); };
  const within = (v: number, [a, b]: readonly [number, number]): boolean => v > Math.min(a, b) && v < Math.max(a, b);
  for (const f of fields) {
    const us = edges(...f.u, 1.6, f.slabs.flatMap((q) => q[0])), ws = edges(...f.w, 1.6, f.slabs.flatMap((q) => q[1])), inSlab = (u: number, w: number): boolean => f.slabs.some((q) => within(u, q[0]) && within(w, q[1]));
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ws.length; j++) {
      const [u0, u1, w0, w1] = [us[i]!, us[i + 1]!, ws[j]!, ws[j + 1]!]; if (u1 - u0 < 0.01 || w1 - w0 < 0.01 || inSlab((u0 + u1) / 2, (w0 + w1) / 2)) continue;
      const ids = ([[u0, w0], [u1, w0], [u1, w1], [u0, w1]] as const).map(([u, w]) => { const [x, z] = street(u, w); return vert(m, [x, groundAt(x, z) + P.lift, z], up, [u / P.repeat, w / P.repeat], [1, 1, 1, 1]); });
      tri(m, ids[0]!, ids[1]!, ids[2]!, up); tri(m, ids[0]!, ids[2]!, ids[3]!, up);
    }
  }
  return m;
}

export function loadBrickLane(scene: Scene, groundAt: HeightAt): void {
  const tex = new DynamicTexture("brickLane", { width: P.px, height: P.px }, scene, true), mat = new StandardMaterial("brickLane", scene);
  paintBrick(tex.getContext() as unknown as CanvasRenderingContext2D, P.px); uploadOnce(tex); tex.wrapU = tex.wrapV = 1; tex.anisotropicFilteringLevel = 8;
  mat.diffuseTexture = tex; mat.specularColor = new Color3(0.05, 0.05, 0.05);
  mat.zOffset = -1; mat.zOffsetUnits = -CONFIG.paths.zOffsetUnits; // as the paths it lies on (paths.ts), or they show through it from afar
  show(scene, "broadway_brick_lane", brickField(groundAt), mat);
}
