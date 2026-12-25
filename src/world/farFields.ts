// Painted grounds in the distant level of detail. Past CONFIG.buildingLod.shellM a chunk shows only its building shells, so turf, clay and
// courts would turn into lawn. The large base layers (Massing.groundPaint, layer 0) and brick plazas are drawn there too, lifted a little more because the
// distant terrain is coarser. Pure geometry, tested in tests/unit/far-fields.test.ts.
import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { signedArea, type MeshData } from "./buildingGeometry";
import { addGroundPavement } from "./buildingPaving";
import { isLaid, laidStyle, onGround } from "./fittedPaving";

type Plain = { positions: Float32Array; normals: Float32Array; colors: Float32Array; indices: Uint32Array };

export function addFarFields(mesh: MeshData, mass: Massing, groundAt: HeightAt): void {
  const { minArea, lift } = CONFIG.massing.farFields;
  const add = (points: readonly [number, number][], rgba: readonly number[], least = 0): void => {
    const ring = points.map(([u, w]) => gridPoint(mass.grid, u, w));
    if (Math.abs(signedArea(ring)) >= least) addGroundPavement(mesh, ring, lift, rgba, groundAt);
  };
  for (const paint of mass.groundPaint ?? []) if (paint.layer === 0) add(paint.points, CONFIG.massing.tones[paint.tone], minArea);
  for (const p of mass.pavements ?? []) if (onGround(p) && isLaid(p)) add(p.points, laidStyle(p).color); // the ground layer leaves these spots empty
}

/** Two plain meshes as one. */
export function joinPlain(a: Plain, b: Plain): Plain {
  const join = (x: Float32Array, y: Float32Array): Float32Array => { const out = new Float32Array(x.length + y.length); out.set(x); out.set(y, x.length); return out; };
  const indices = new Uint32Array(a.indices.length + b.indices.length), from = a.positions.length / 3;
  indices.set(a.indices);
  b.indices.forEach((v, i) => { indices[a.indices.length + i] = v + from; });
  return { positions: join(a.positions, b.positions), normals: join(a.normals, b.normals), colors: join(a.colors, b.colors), indices };
}
