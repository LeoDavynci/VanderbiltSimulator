// A 28 m Christmas tree on Alumni Lawn, after the one at Rockefeller Center: rows of drooping spruce boughs around a dark core, strung
// with colored bulbs and a star on top. The bulbs, the star and the colored light on the grass come on after dark with the lamps (metadata.glow in lighting.ts).
import { Color3, Constants, Material, Mesh, MeshBuilder, StandardMaterial, Vector3, VertexBuffer, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { dropCpuCopy, isLite } from "../core/gpuMemory";
import { mulberry32 } from "../props/ambientMath";
import type { Circle, Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { FairyBulbDistance } from "./alumniFairyLights";
import { lightenFar } from "./phoneLevels";
import { Geo, unit, type RGB, type V } from "./meshGeo";

const C = CONFIG.christmasTree;
type HeightAt = (x: number, z: number) => number;
export interface Bulb { at: V; color: RGB }

/** Pure: how far the cone of the tree reaches at a height above the ground. */
export const treeReach = (y: number): number => C.radius * Math.min(1, Math.max(0, (C.height - y) / (C.height - C.skirt)));

/** Pure: every bough as pointed sprays of needles off a drooping ridge, and the bulbs that hang on them. The trunk's foot is the origin. */
export function christmasBoughs(): { positions: number[]; normals: number[]; colors: number[]; bulbs: Bulb[] } {
  const rnd = mulberry32(C.seed), positions: number[] = [], normals: number[] = [], colors: number[] = [], bulbs: Bulb[] = [];
  const { inner, outer, vary } = C.needles, B = C.bulbs;
  for (let y = C.skirt; y < C.height - C.tier; y += C.tier) {
    const row = Math.max(5, Math.round((2 * Math.PI * treeReach(y)) / C.spacing));
    for (let k = 0; k < row; k++) {
      const a = ((k + rnd()) / row) * 2 * Math.PI, sin = Math.sin(a), cos = Math.cos(a), len = treeReach(y) * (C.reach[0] + rnd() * (C.reach[1] - C.reach[0]));
      const root = len * C.inner, drop = (len - root) * C.droop, foot = y + (rnd() - 0.5) * C.tier, wide = C.spray * (0.35 + (0.65 * len) / C.radius), tone = 1 + (rnd() - 0.5) * vary;
      const at = (s: number, side: number, down: number): V => { // s runs along the bough, which flattens out toward its tip
        const r = root + (len - root) * s;
        return [sin * r + cos * side, foot + drop * Math.max(0, 1 - s) ** 1.5 - down, cos * r - sin * side];
      };
      const shade = (s: number): V => [0, 1, 2].map((i) => (inner[i]! + (outer[i]! - inner[i]!) * Math.min(1, s)) * tone) as unknown as V;
      for (let i = 0; i < C.segments; i++) for (const side of [-1, 1]) {
        const s0 = i / C.segments, s1 = (i + 1) / C.segments, out = side * wide * (1 - 0.75 * s0);
        // Normals lean out from the trunk rather than square to each blade, so the tree shades as one round body.
        const n = unit([sin + cos * side * 0.4, 0.75, cos - sin * side * 0.4]);
        for (const [p, s] of [[at(s0, 0, 0), s0], [at(s1, 0, 0), s1], [at(s1 + 0.12, out, wide * 0.3), s1 + 0.2]] as const) { positions.push(...p); normals.push(...n); colors.push(...shade(s), 1); }
      }
      B.at.forEach((s, i) => { if (rnd() < B.odds[i]!) bulbs.push({ at: at(s, 0, -B.lift), color: B.colors[Math.floor(rnd() * B.colors.length)]! }); });
    }
  }
  return { positions, normals, colors, bulbs };
}

/** Pure: the cone as a stack of cylinders from the ground up, the wide ones low, so a drone can come close to the top. */
export function treeColliders(y0: number): Circle[] {
  return Array.from({ length: C.solidSteps }, (_, i) => {
    const y = (k: number): number => C.skirt + ((C.height - C.skirt) * k) / C.solidSteps;
    return { x: C.x, z: C.z, r: treeReach(y(i)) * C.solid, y0, h: y(i + 1) };
  });
}

function glowing(scene: Scene, name: string, glow: RGB): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.specularColor = Color3.Black();
  mat.metadata = { glow, nightOnly: true };
  return mat;
}

/** Two stars through each other, so one faces every way. */
function star(scene: Scene, mat: StandardMaterial): Mesh {
  const S = C.star, geo = new Geo(), y = C.height + S.radius * 0.6;
  for (const turn of [0, Math.PI / 2]) {
    const at = (u: number, v: number, d: number): V => [u * Math.cos(turn) + d * Math.sin(turn), y + v, d * Math.cos(turn) - u * Math.sin(turn)];
    const rim = Array.from({ length: S.points * 2 }, (_, i) => { const a = (i / S.points) * Math.PI, r = i % 2 ? S.radius * S.waist : S.radius; return at(Math.sin(a) * r, Math.cos(a) * r, 0); });
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]!; geo.tri(q, at(0, 0, S.depth), p, S.color); geo.tri(p, at(0, 0, -S.depth), q, S.color); });
  }
  return geo.toMesh("christmasStar", scene, mat);
}

/** Colored light on the grass, laid over the ground so it follows the slope. */
function pool(scene: Scene, heightAt: HeightAt, y0: number): Mesh {
  const P = C.pool, positions: number[] = [], colors: number[] = [], indices: number[] = [], hues = C.bulbs.colors;
  const mean = [0, 1, 2].map((c) => hues.reduce((sum, h) => sum + h[c]!, 0) / hues.length);
  for (let i = 0; i <= P.rings; i++) for (let k = 0; k < P.sides; k++) {
    const r = (i / P.rings) * P.radius, a = (k / P.sides) * 2 * Math.PI, x = Math.sin(a) * r, z = Math.cos(a) * r;
    positions.push(x, heightAt(C.x + x, C.z + z) - y0 + P.lift, z);
    const h = (k / P.sides) * hues.length * P.turns + i * P.twist, from = hues[Math.floor(h) % hues.length]!, to = hues[(Math.floor(h) + 1) % hues.length]!, t = h % 1;
    const fade = P.strength * (1 - i / P.rings) ** 1.6, blend = Math.max(P.blend, 1 - (2 * i) / P.rings); // one color at the trunk, where the wedges would meet in a point
    colors.push(...from.map((v, c) => { const hue = v + (to[c]! - v) * t; return (hue + (mean[c]! - hue) * blend) * fade; }), 1);
    if (i === P.rings) continue;
    const n = i * P.sides + k, m = i * P.sides + ((k + 1) % P.sides);
    indices.push(n, m, n + P.sides, m, m + P.sides, n + P.sides);
  }
  const mesh = new Mesh("christmasPool", scene), data = new VertexData(), mat = glowing(scene, "christmasPool", C.glow);
  Object.assign(data, { positions, colors, indices });
  data.applyToMesh(mesh);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.transparencyMode = Material.MATERIAL_ALPHABLEND; // added to the ground, so by day, when it is black, it adds nothing
  mat.alphaMode = Constants.ALPHA_ADD;
  mat.disableDepthWrite = true;
  mat.zOffset = -2;
  mesh.material = mat;
  mesh.applyFog = false;
  return mesh;
}

export function loadChristmasTree(scene: Scene, heightAt: HeightAt, colliders?: Colliders): void {
  const y0 = heightAt(C.x, C.z), { bulbs, ...boughs } = christmasBoughs(), N = C.needles;
  const needles = glowing(scene, "christmasNeedles", C.needleGlow), light = glowing(scene, "christmasBulbs", C.glow);
  needles.backFaceCulling = false;

  const tree = new Mesh("christmasTree", scene), data = new VertexData();
  Object.assign(data, boughs, { indices: Array.from({ length: boughs.positions.length / 3 }, (_, i) => i) });
  data.applyToMesh(tree);
  tree.material = needles;
  lightenFar(tree);
  dropCpuCopy(tree);

  // Solid, so the camera and snowballs stop at it. Its foot goes on down as the trunk.
  const core = MeshBuilder.CreateLathe("christmasTreeCore", { shape: ([[C.trunkR, -0.5], [C.trunkR, C.skirt + 0.6], [C.radius * C.core, C.skirt + 0.6], [0, C.height]] as const).map(([r, y]) => new Vector3(r, y, 0)), tessellation: 20 }, scene);
  const at = core.getVerticesData(VertexBuffer.PositionKind)!, paint: number[] = [];
  for (let i = 0; i < at.length; i += 3) paint.push(...(Math.hypot(at[i]!, at[i + 2]!) < C.trunkR + 0.01 && at[i + 1]! < C.height / 2 ? N.bark : N.core), 1);
  core.setVerticesData(VertexBuffer.ColorKind, paint);
  core.material = needles;
  core.checkCollisions = true;

  const every = isLite(scene) ? 2 : 1, hung = bulbs.filter((_, i) => i % every === 0);
  const matrices = new Float32Array(hung.length * 16), tints = new Float32Array(hung.length * 4);
  hung.forEach(({ at: [x, y, z], color }, i) => { writeMatrix(matrices, i, C.x + x, y0 + y, C.z + z, 0, 1, 1, 1); tints.set([...color, 1], i * 4); });
  new FairyBulbDistance(light);
  const string = (name: string, type: number): Mesh => { // 20 sides a bulb up close, 8 where one is a few pixels
    const mesh = MeshBuilder.CreatePolyhedron(name, { type, size: C.bulbs.size / 2 }, scene);
    mesh.thinInstanceSetBuffer("matrix", matrices, 16, true);
    mesh.thinInstanceSetBuffer("color", tints, 4, true);
    mesh.thinInstanceRefreshBoundingInfo();
    mesh.material = light;
    return mesh;
  };
  const plain = string("christmasBulbsFar", 1), strings = isLite(scene) ? plain : string("christmasBulbs", 3); // on a phone a bulb is always a few pixels
  if (strings !== plain) strings.addLODLevel(C.bulbs.plainM, plain);

  const top = star(scene, glowing(scene, "christmasStar", C.glow)), ground = pool(scene, heightAt, y0);
  for (const mesh of [tree, core, top, ground]) mesh.position.set(C.x, y0, C.z);
  for (const mesh of [tree, core, top, ground, strings, plain]) { mesh.isVisible = true; mesh.isPickable = mesh === core; mesh.freezeWorldMatrix(); }
  for (const c of treeColliders(y0)) colliders?.add(c);
}
