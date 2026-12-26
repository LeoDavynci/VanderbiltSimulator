import { Color3, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { grandPrixSurface } from "../modes/grandPrixSurface";
import { circuitLap, courseAt } from "../modes/grandPrixDrive";

const G = CONFIG.grandPrix;
type Color = readonly [number, number, number];

type Surface = (x: number, z: number) => number;
type Paved = (x: number, z: number) => boolean;

/** Build the next section before it comes into view. Cache it for retries but only draw the nearby road.
 * Use whole samples so adjoining meshes share exactly the same end vertices, including at the grid. */
export function grandPrixTrack(scene: Scene, ground: Surface, paved: Paved) {
  const surface = grandPrixSurface(ground, paved);
  const mat = new StandardMaterial("grandPrixPaint", scene);
  mat.backFaceCulling = false;
  mat.specularColor = Color3.Black();
  mat.emissiveColor = Color3.White().scale(G.reflectivity);
  mat.zOffset = -1;
  mat.zOffsetUnits = -2 * CONFIG.paths.zOffsetUnits;
  const n = circuitLap.samples.length, count = Math.ceil(circuitLap.length / G.sectionM);
  const parts = new Map<number, Mesh>();
  let last = -1;
  function show(m: number): void {
    const current = Math.floor(m / circuitLap.length * count) % count;
    if (last === current) return;
    last = current;
    for (const [i, mesh] of parts) {
      const ahead = (i - current + count) % count;
      mesh.setEnabled(ahead <= G.ahead || ahead >= count - G.behind);
    }
    for (let j = -G.behind; j <= G.ahead; j++) {
      const i = (current + count + j) % count;
      if (!parts.has(i)) parts.set(i, section(scene, mat, ground, surface, Math.floor(i * n / count), Math.floor((i + 1) * n / count)));
    }
  }
  show(0);
  return { show, surface: surface.height, dispose() { for (const mesh of parts.values()) mesh.dispose(); mat.dispose(); } };
}

function section(scene: Scene, mat: StandardMaterial, ground: Surface, surface: ReturnType<typeof grandPrixSurface>, start: number, end: number): Mesh {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [], normals: number[] = [];
  const { samples, spacing, length } = circuitLap;
  // Blend the inside line across quick changes in curvature, including at section boundaries.
  const radius = Math.round(G.lineSmoothingM / spacing);
  const apex = (i: number) => {
    let sum = 0;
    for (let j = -radius; j <= radius; j++) {
      const { bend } = samples[(i + j + samples.length) % samples.length]!;
      sum += (radius + 1 - Math.abs(j)) * Math.max(-1, Math.min(1, bend / G.cueRad));
    }
    return G.apexM * sum / (radius + 1) ** 2;
  };
  const vertex = (m: number, side: number, color: Color, lift: number) => {
    const { x, z } = courseAt(m, side);
    // Clear street markings on existing pavement without lifting the car off the road.
    const base = surface.height(x, z, m, lift ? CONFIG.paths.heights.curb : 0);
    positions.push(x, base + lift, z);
    normals.push(0, 1, 0);
    colors.push(...color, 1);
  };
  const stripe = (from: number, to: number, a: number, b: number, color: Color, shift = 0, lift: number = G.paintLift) => {
    const i = positions.length / 3;
    vertex(from, a, color, lift); vertex(to, a, color, lift);
    vertex(to + shift, b, color, lift); vertex(from + shift, b, color, lift);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const edge = G.halfM - G.edgeM;
  for (let i = start; i < end; i++) {
    const from = i * spacing, to = (i + 1) * spacing, p = samples[i]!;
    if (surface.raised(i)) { // fill the full lane wherever it leaves the street
      for (let j = 0; j < G.matStrips; j++) stripe(from, to, -edge + 2 * edge * j / G.matStrips,
        -edge + 2 * edge * (j + 1) / G.matStrips, CONFIG.paths.colors.road!, 0, 0);
    }
    for (const sign of [-1, 1]) {
      // Face the exposed sides of raised sections down to the existing terrain.
      const side = sign * G.halfM;
      if (surface.raised(i)) {
        const a = courseAt(from, side), b = courseAt(to, side);
        const y = ground(a.x, a.z), h = ground(b.x, b.z);
        const k = positions.length / 3;
        vertex(from, side, G.black, G.paintLift);
        vertex(to, side, G.black, G.paintLift);
        positions.push(b.x, h, b.z, a.x, y, a.z);
        colors.push(...G.black, 1, ...G.black, 1);
        normals.push(0, 1, 0, 0, 1, 0);
        indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
      const inside = p.bend * sign > G.cueRad;
      stripe(from, to, sign * edge, sign * G.halfM, G.gold);
      if (inside) stripe(from, to, sign * (edge - G.kerbM), sign * edge, Math.floor(from / G.kerbLengthM) % 2 ? G.white : G.black);
    }
    // Follow the inside of each bend. Leave a gap for each white arrow and the starting grid.
    const cycle = i % G.arrowEveryM;
    if (i >= G.gridRows && cycle >= G.arrowDepthM + G.arrowStrokeM) {
      const a = apex(i), b = apex(i + 1), w = G.lineHalfM, k = positions.length / 3;
      vertex(from, a - w, G.lineColor, G.lineLift); vertex(to, b - w, G.lineColor, G.lineLift);
      vertex(to, b + w, G.lineColor, G.lineLift); vertex(from, a + w, G.lineColor, G.lineLift);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    } else if (cycle === 0 && i > 0 && from + G.arrowDepthM + G.arrowStrokeM < length) {
      const base = apex(i), tip = apex(i + Math.round(G.arrowDepthM / spacing));
      for (const sign of [-1, 1]) stripe(from, from + G.arrowStrokeM, base + sign * G.arrowHalfM, tip, G.white, G.arrowDepthM, G.lineLift);
    }
  }
  const size = 2 * edge / G.gridCols;
  if (!start) for (let i = 0; i < G.gridCols; i++) for (let j = 0; j < G.gridRows; j++) {
    stripe(j * size, (j + 1) * size, i * size - edge, (i + 1) * size - edge, (i + j) % 2 ? G.black : G.white);
  }
  const mesh = new Mesh("grandPrixTrack", scene), data = new VertexData();
  Object.assign(data, { positions, colors, normals, indices });
  data.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
}
