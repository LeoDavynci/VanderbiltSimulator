// The Hyper style's foliage: sprays of small veined leaves for the crown cards, and leafy shadow casters so the sun dapples the ground.
import { Mesh, RawTexture, StandardMaterial, Texture, VertexBuffer, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { rand01 } from "../props/streetProps";

const L = CONFIG.hyper.leaves, A = CONFIG.trees.clumps.atlas, F = CONFIG.foliage;

/** Pure: the sprays, in the layout of foliageAtlas.ts. R is how light a leaf is, G and B its slope, A the cutout. */
export function leafSprays(size: number = L.tileSize): Uint8Array {
  const stride = size * A.variants, out = new Uint8Array(stride * size * 4);
  for (let i = 0; i < out.length; i += 4) out.set([170, 128, 128, 0], i);
  for (let tile = 0; tile < A.variants; tile++) {
    let n = 0;
    const r = (): number => rand01(L.seed + tile, n++);
    /** One pointed leaf from its stalk at (x, y) along `dir`, with a midrib, side veins and a fold. */
    const leaf = (x: number, y: number, dir: number, len: number, tone: number): void => {
      const c = Math.cos(dir), s = Math.sin(dir), wide = len * (0.24 + 0.08 * r()), tiltU = (r() - 0.5) * 1.1, tiltV = (r() - 0.5) * 1.1, bend = (r() - 0.5) * 0.35;
      const px = (v: number): number => (v + 1) / 2 * size, ax = px(x + c * len / 2), ay = px(y + s * len / 2), reach = len * size * 0.32;
      for (let j = Math.max(0, Math.floor(ay - reach)); j < Math.min(size, ay + reach); j++) for (let i = Math.max(0, Math.floor(ax - reach)); i < Math.min(size, ax + reach); i++) {
        const dx = (i + 0.5) / size * 2 - 1 - x, dy = (j + 0.5) / size * 2 - 1 - y, t = (dx * c + dy * s) / len;
        if (t < 0 || t > 1) continue;
        const across = (-dx * s + dy * c) - bend * len * t * (1 - t), half = wide * Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - 0.25 * t), edge = (half - Math.abs(across)) * size / 2;
        if (edge < 0) continue;
        const u = across / Math.max(half, 1e-4), side = Math.sign(u), p = (j * stride + tile * size + i) * 4;
        const rib = Math.max(0, 1 - Math.abs(across) * size / 2.4), vein = Math.max(0, 1 - Math.abs((((t - Math.abs(u) * 0.12) * 9) % 1) - 0.5) * 7) * 0.5;
        const nu = tiltU + side * 0.35, nv = tiltV + bend * (1 - 2 * t);
        out[p] = Math.min(255, 255 * tone * (1 + 0.22 * rib + 0.1 * vein - 0.1 * Math.abs(u)));
        out[p + 1] = 128 + 110 * Math.max(-1, Math.min(1, -s * nu + c * nv));
        out[p + 2] = 128 + 110 * Math.max(-1, Math.min(1, c * nu + s * nv));
        out[p + 3] = Math.max(out[p + 3]!, Math.min(255, 128 + edge * 127));
      }
    };
    // Back to front: dark leaves deep inside, then twigs that reach outward and carry leaves on alternate sides.
    for (let k = 0; k < L.inner; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.62; leaf(Math.cos(a) * d, Math.sin(a) * d, r() * 6.283, L.length[0] + r() * L.length[1], 0.46 + 0.16 * r()); }
    for (let layer = 0; layer < 2; layer++) for (let w = 0; w < L.twigs; w++) {
      let a = (w + r() * 0.8 + layer * 0.5) / L.twigs * 6.283, x = Math.cos(a) * 0.05, y = Math.sin(a) * 0.05;
      const steps = L.perTwig - layer * 4, curve = (r() - 0.5) * 0.16, tone = 0.6 + layer * 0.17;
      for (let k = 0; k < steps; k++) {
        const len = (L.length[0] + r() * L.length[1]) * (1 - 0.3 * k / steps), step = (layer ? 0.55 : 0.8) / steps;
        x += Math.cos(a) * step; y += Math.sin(a) * step; a += curve;
        if (Math.hypot(x, y) > 0.95 - len) break;
        leaf(x, y, a + (k % 2 ? 1 : -1) * (0.7 + 0.5 * r()), len, tone + 0.2 * r());
        if (k === steps - 1) leaf(x, y, a, len, tone + 0.2);
      }
    }
  }
  for (let tile = 0; tile < A.variants; tile++) for (let j = -3; j < 3; j++) for (let i = -3; i < 3; i++) out[((size / 2 + j) * stride + (tile + 0.5) * size + i) * 4 + 3] = 255;
  return out;
}

export function leafTexture(scene: Scene): RawTexture {
  const made = scene.getTextureByName("foliageBundles"); // trees and shrubs share it
  if (made) return made as RawTexture;
  const t = RawTexture.CreateRGBATexture(leafSprays(), L.tileSize * A.variants, L.tileSize, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  t.anisotropicFilteringLevel = CONFIG.realism.textures.anisotropy;
  return t;
}

let shadowMat: StandardMaterial | null = null;
/** A caster made of the near crown's own leaf cards. The shadow pass knows nothing of the shader that turns the cards to the camera, so each becomes two crossed sprays. */
export function leafCaster(near: Mesh, name: string, leaves: RawTexture, scene: Scene): Mesh {
  const pos = near.getVerticesData(VertexBuffer.PositionKind)!, uv = near.getVerticesData(VertexBuffer.UVKind)!, col = near.getVerticesData(VertexBuffer.ColorKind)!, idx = near.getIndices()!;
  const P: number[] = [], U: number[] = [], I: number[] = [], done = new Set<string>(), wood = new Map<number, number>();
  for (let t = 0; t < idx.length; t += 3) {
    const v = idx[t]!, radius = col[v * 4 + 3]!;
    if (radius < F.staticLeafAlpha) {
      const bx = ((uv[v * 2]! % 1) - A.uvTilePadding) / (1 - 2 * A.uvTilePadding) * 2 - 1, by = uv[v * 2 + 1]! * 2 - 1;
      const c = [pos[v * 3]! - bx * radius, pos[v * 3 + 1]! - by * radius, pos[v * 3 + 2]!] as const, key = c.map((n) => n.toFixed(3)).join();
      if (done.has(key)) continue;
      done.add(key);
      const tile = Math.floor(uv[v * 2]!), turn = rand01(L.seed, done.size) * Math.PI;
      for (const [ux, uz, vx, vy, vz] of [[Math.cos(turn), Math.sin(turn), 0, 1, 0], [Math.cos(turn), Math.sin(turn), -Math.sin(turn), 0.25, Math.cos(turn)]] as const) {
        const b = P.length / 3;
        for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
          P.push(c[0] + (ux * a + vx * e) * radius, c[1] + vy * e * radius * L.cardAspect, c[2] + (uz * a + vz * e) * radius);
          U.push((tile + (a + 1) / 2) / A.variants, (e + 1) / 2);
        }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    } else for (let k = 0; k < 3; k++) { // wood points at the middle of a spray, which is kept solid for it
      const w = idx[t + k]!;
      if (!wood.has(w)) { wood.set(w, P.length / 3); P.push(pos[w * 3]!, pos[w * 3 + 1]!, pos[w * 3 + 2]!); U.push(0.5 / A.variants, 0.5); }
      I.push(wood.get(w)!);
    }
  }
  const mesh = new Mesh(name, scene), vd = new VertexData();
  vd.positions = P; vd.uvs = U; vd.indices = I; vd.normals = new Array<number>(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0));
  vd.applyToMesh(mesh);
  if (!shadowMat) {
    shadowMat = new StandardMaterial("leafShadow", scene);
    leaves.hasAlpha = true;
    shadowMat.diffuseTexture = leaves;
    shadowMat.backFaceCulling = false;
    shadowMat.transparencyMode = StandardMaterial.MATERIAL_ALPHATEST;
    scene.onDisposeObservable.addOnce(() => { shadowMat = null; });
  }
  mesh.material = shadowMat;
  return mesh;
}
