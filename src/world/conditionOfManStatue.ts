import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { dropCpuCopy, isLite, uploadOnce } from "../core/gpuMemory";
import type { Colliders } from "../props/colliders";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addGroundPavement } from "./buildingPaving";
import type { Pt } from "./pathsGeometry";
import { addBed, addGroundcover, addPedestal, bronzeMesh } from "./conditionOfManGeometry";

type HeightAt = (x: number, z: number) => number;
const K = CONFIG.conditionOfMan;

function toMesh(name: string, data: MeshData, mat: StandardMaterial, scene: Scene, far: number = K.drawDistance): Mesh {
  const mesh = new Mesh(name, scene), v = new VertexData();
  v.positions = data.positions; v.normals = data.normals; v.uvs = data.uvs; v.indices = data.indices;
  if (data.colors.length) v.colors = data.colors;
  v.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  mesh.addLODLevel(isLite(scene) ? Math.min(far, CONFIG.fog.end / CONFIG.streaming.loadRadiusChunks) : far, null);
  dropCpuCopy(mesh);
  return mesh;
}

/** Plaque lettering, painted once. Only the title and year: the game names no real people. */
function plaqueMaterial(scene: Scene): StandardMaterial {
  const P = K.plaque, [w, h] = P.texture, mat = new StandardMaterial("conditionOfManPlaque", scene);
  const tex = new DynamicTexture("conditionOfManPlaque", { width: w, height: h }, scene, true), ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = P.face; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = P.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `600 ${h * 0.155}px Arial, sans-serif`;
  P.lines.forEach((line, i) => ctx.fillText(line, w / 2, h * (0.38 + 0.26 * i), w * 0.86));
  for (const x of [0.06, 0.94]) { ctx.beginPath(); ctx.arc(w * x, h / 2, h * 0.03, 0, Math.PI * 2); ctx.fill(); }
  uploadOnce(tex);
  mat.diffuseTexture = tex;
  mat.specularColor = new Color3(0.2, 0.18, 0.12);
  return mat;
}

/** Granite block with a gilt-rimmed bronze plate, tilted a little toward the reader. Returns the lettered face separately. */
function plaqueStone(stone: MeshData, x: number, y: number, z: number): MeshData {
  const P = K.plaque, yaw = ((K.grid + P.yaw) * Math.PI) / 180, s = Math.sin(yaw), c = Math.cos(yaw), [w, h, d] = P.stone;
  const at = (a: number, up: number, b: number): V => [x + a * c + b * s, y + up - b * 0.12, z - a * s + b * c];
  const box = (hw: number, hd: number, y0: number, y1: number, rgb: readonly [number, number, number]): void => {
    const ring: Pt[] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], face = (pts: V[], n: V, k: number): void => {
      const ids = pts.map((p) => vert(stone, p, n, [0, 0], [rgb[0] * k, rgb[1] * k, rgb[2] * k, 1]));
      tri(stone, ids[0]!, ids[1]!, ids[2]!, n); tri(stone, ids[0]!, ids[2]!, ids[3]!, n);
    };
    face(ring.map(([a, b]) => at(a, y1, b)), [0, 1, 0], 1);
    ring.forEach(([a, b], i) => {
      const [a2, b2] = ring[(i + 1) % 4]!, l = Math.hypot(a + a2, b + b2), nx = (a + a2) / l, nz = (b + b2) / l;
      face([at(a, y0, b), at(a2, y0, b2), at(a2, y1, b2), at(a, y1, b)], [nx * c + nz * s, 0, -nx * s + nz * c], 0.8);
    });
  };
  box(w / 2, d / 2, -0.1, h, P.granite);
  box(P.plate[0] / 2, P.plate[1] / 2, h - 0.01, h + 0.012, P.rim);
  const text = emptyMesh(), hw = P.plate[0] / 2 - 0.007, hd = P.plate[1] / 2 - 0.007, n: V = [0, 1, 0];
  const ids = ([[-1, 1, 0, 0], [1, 1, 1, 0], [1, -1, 1, 1], [-1, -1, 0, 1]] as const).map(([a, b, u, v]) => vert(text, at(-a * hw, h + 0.014, b * hd), n, [u, v]));
  tri(text, ids[0]!, ids[1]!, ids[2]!, n); tri(text, ids[0]!, ids[2]!, ids[3]!, n);
  return text;
}

/** The bronze "Condition of Man" on its granite disc, the wedge bed under it and the two liriope islands beside the walk junction. */
export function loadConditionOfMan(scene: Scene, heightAt: HeightAt, colliders?: Colliders): Mesh {
  const grid = ([u, w]: readonly [number, number]): Pt => gridPoint(K.grid, u, w), groundAt: HeightAt = (x, z) => terrainSurfaceAt(heightAt, x, z);
  const [x, z] = gridPoint(K.grid, K.u, K.w), ground = groundAt(x, z), top = ground + K.bed.lift + K.drum.height + K.disc.thick, yaw = ((K.grid + K.faces) * Math.PI) / 180;

  const bronzeMat = new StandardMaterial("conditionOfManBronze", scene);
  bronzeMat.specularColor = new Color3(...K.specular);
  bronzeMat.specularPower = K.power;
  const bronze = toMesh("conditionOfMan", bronzeMesh(), bronzeMat, scene);
  bronze.position.set(x, top, z);
  bronze.rotation.y = yaw;
  bronze.freezeWorldMatrix();

  // Pedestal, soil, stones and leaves share one matte mesh in world coordinates.
  const stone = emptyMesh(), plants = emptyMesh(), pedestal = emptyMesh(), s = Math.sin(yaw), c = Math.cos(yaw);
  addPedestal(pedestal);
  const p = pedestal.positions, n = pedestal.normals;
  for (let i = 0; i < p.length; i += 3) {
    stone.positions.push(x + p[i]! * c + p[i + 2]! * s, top + p[i + 1]!, z - p[i]! * s + p[i + 2]! * c);
    stone.normals.push(n[i]! * c + n[i + 2]! * s, n[i + 1]!, -n[i]! * s + n[i + 2]! * c);
  }
  stone.uvs.push(...pedestal.uvs); stone.colors.push(...pedestal.colors); stone.indices.push(...pedestal.indices);
  const ring = K.bed.ring.map(grid), slab = gridPoint(K.grid, K.plaque.u, K.plaque.w);
  addGroundPavement(stone, ring, K.bed.lift, [...K.bed.soil, 1], heightAt);
  addBed(stone, plants, ring, grid(K.bed.tip), slab, [x, z], groundAt);
  const letters = plaqueStone(stone, slab[0], groundAt(...slab) + K.bed.lift, slab[1]);
  K.liriope.rings.forEach((outline, i) => {
    const island = outline.map(grid);
    addGroundPavement(stone, island, K.bed.lift, [...K.liriope.soil, 1], heightAt);
    addGroundcover(plants, island, 300 + i, groundAt);
  });
  const matte = new StandardMaterial("conditionOfManStone", scene), leafy = new StandardMaterial("conditionOfManPlants", scene);
  matte.specularColor = new Color3(0.06, 0.06, 0.06);
  leafy.specularColor = Color3.Black();
  leafy.backFaceCulling = false;
  const plaque = toMesh("conditionOfManPlaque", letters, plaqueMaterial(scene), scene, K.plaque.readDistance);
  for (const m of [toMesh("conditionOfManStone", stone, matte, scene), toMesh("conditionOfManPlants", plants, leafy, scene), plaque]) m.freezeWorldMatrix();
  colliders?.add({ x, z, r: K.collisionR, y0: ground, h: top - ground + K.post.height + 1.1 });
  return bronze;
}
