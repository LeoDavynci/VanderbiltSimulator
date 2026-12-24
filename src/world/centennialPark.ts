// Builds the Centennial Park landmarks: monuments, special benches, planter curbs, garden edging, lettered plates and the lake jets.
// Positions: shared/centennialPark.ts. Shapes: centennialMonuments.ts. Beds are planted by props/parkPlanting.ts.
import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { GARDEN_BEDS, MONUMENTS, promenadePlanters, type P2 } from "../../shared/centennialPark";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { dropCpuCopy, isLite, uploadOnce } from "../core/gpuMemory";
import type { Colliders } from "../props/colliders";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { emptyMesh, tri, vert, type MeshData } from "./buildingGeometry";
import { addGroundPavement } from "./buildingPaving";
import { FOOTPRINT, monumentParts, type Plate } from "./centennialMonuments";
import { Sculpt } from "./sculptKit";
import { tagSurface } from "./hyperMaterial";

type HeightAt = (x: number, z: number) => number;
const K = CONFIG.centennialPark, C = K.colors;

function toMesh(name: string, data: MeshData, mat: StandardMaterial, scene: Scene, far: number, solidAt?: { x: number; z: number }): Mesh | null {
  if (!data.indices.length) return null;
  const mesh = new Mesh(name, scene), v = new VertexData();
  v.positions = new Float32Array(data.positions); v.normals = new Float32Array(data.normals); v.uvs = new Float32Array(data.uvs); v.indices = new Uint32Array(data.indices);
  if (data.colors.length) v.colors = new Float32Array(data.colors);
  v.applyToMesh(mesh);
  tagSurface(mesh, data.colors, "park");
  mesh.material = mat;
  mesh.receiveShadows = true;
  mesh.isPickable = !!solidAt;
  if (solidAt) mesh.metadata = { collidableChunk: chunkOf(solidAt) }; // collisions switch on near the player, like building chunks
  else dropCpuCopy(mesh);
  mesh.addLODLevel(isLite(scene) ? Math.min(far, CONFIG.fog.end / CONFIG.streaming.loadRadiusChunks) : far, null);
  mesh.freezeWorldMatrix();
  return mesh;
}

/** All plaques share one texture and one mesh. */
function plateMesh(scene: Scene, plates: readonly Plate[]): void {
  const { size, cell: [cw, ch] } = K.plate, across = size / cw, mat = new StandardMaterial("parkPlates", scene);
  const height = Math.ceil(plates.length / across) * ch, texture = new DynamicTexture("parkPlates", { width: size, height }, scene, true), ctx = texture.getContext() as CanvasRenderingContext2D;
  const style = { bronze: ["#33473d", "#d9d2ae"], dark: ["#20262b", "#f1ecdc"], stone: ["#dfc79c", "#5b4630"], blue: ["#1f5fa8", "#ffffff"] } as const;
  const data = emptyMesh();
  plates.forEach(({ lines, style: kind, corners, normal, aspect }, i) => {
    const x = (i % across) * cw, y = Math.floor(i / across) * ch, [face, ink] = style[kind];
    ctx.fillStyle = face; ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.globalAlpha = kind === "stone" ? 0 : 0.7; ctx.strokeRect(x + 12, y + 12, cw - 24, ch - 24); ctx.globalAlpha = 1;
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    // Letters are squeezed by however much the plate differs from the 2:1 cell, so they come out upright on the stone.
    const squeeze = cw / ch / aspect, room = (cw * 0.86) / squeeze, row = (ch * 0.78) / lines.length;
    ctx.font = "600 100px Georgia, serif";
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width)), font = Math.min(row * 0.74, (100 * room) / widest);
    ctx.font = `600 ${font}px Georgia, serif`;
    ctx.save(); ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(squeeze, 1);
    lines.forEach((line, k) => ctx.fillText(line, 0, (k - (lines.length - 1) / 2) * row));
    ctx.restore();
    const u0 = x / size, u1 = (x + cw) / size, v0 = 1 - y / height, v1 = 1 - (y + ch) / height;
    const ids = corners.map((p, k) => vert(data, [p[0], p[1], p[2]], normal, [k === 0 || k === 3 ? u0 : u1, k < 2 ? v0 : v1]));
    tri(data, ids[0]!, ids[1]!, ids[2]!, normal); tri(data, ids[0]!, ids[2]!, ids[3]!, normal);
  });
  uploadOnce(texture);
  mat.diffuseTexture = texture;
  mat.specularColor = new Color3(0.12, 0.12, 0.1);
  toMesh("park_plates", data, mat, scene, 1e5);
}

/** Soil and a low stone curb in every promenade planter, and the rubble edging round the garden beds, grouped by chunk so far ones are skipped. */
function edging(groundAt: HeightAt, heightAt: HeightAt): Map<string, { data: MeshData; x: number; z: number }> {
  const groups = new Map<string, { data: MeshData; x: number; z: number }>();
  const group = (x: number, z: number): MeshData => {
    const { cx, cz } = chunkOf({ x, z }), key = `${cx},${cz}`;
    if (!groups.has(key)) groups.set(key, { data: emptyMesh(), x, z });
    return groups.get(key)!.data;
  };
  const block = (m: MeshData, a: P2, b: P2, width: number, height: number, tint: number): void => {
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1];
    const low = Math.min(groundAt(a[0], a[1]), groundAt(b[0], b[1])), high = Math.max(groundAt(a[0], a[1]), groundAt(b[0], b[1]));
    const e = C.edging;
    new Sculpt(m, [x, low, z], Math.atan2(-dz, dx)).box(0, -0.2, 0, Math.hypot(dx, dz), 0.2 + high - low + height, width, [e[0] * tint, e[1] * tint, e[2] * tint]);
  };
  for (const { x, z, ring } of promenadePlanters()) {
    const m = group(x, z);
    addGroundPavement(m, ring, K.bedLift, [...C.soil, 1], heightAt);
    ring.forEach((a, i) => block(m, a, ring[(i + 1) % ring.length]!, K.curb.width, K.curb.height, 1));
  }
  GARDEN_BEDS.forEach(({ ring, stone }) => {
    if (!stone) return;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.62));
      for (let k = 0; k < n; k++) {
        const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        block(group(a[0], a[1]), at((k + 0.05) / n), at((k + 0.95) / n), 0.26 + 0.08 * ((k * 3) % 2), 0.13 + 0.05 * ((k * 5) % 3), 0.86 + 0.09 * ((k * 7) % 3));
      }
    });
  });
  return groups;
}

/** A fountain plume: falling skirts of spray round a rising core. */
function jetMesh(scene: Scene, mat: StandardMaterial, index: number, x: number, y: number, z: number): Mesh {
  const data = emptyMesh(), s = new Sculpt(data, [0, 0, 0]), { height, spread } = K.jet;
  s.lathe(0, 0, 0, [[0.16, 0], [0.13, height * 0.6], [0.2, height * 0.92], [0.05, height]], 9, C.water);
  for (const [r, top] of [[spread, 0.86], [spread * 0.62, 0.95]] as const)
    s.lathe(0, 0, 0, Array.from({ length: 9 }, (_, i): [number, number] => { const t = i / 8; return [0.12 + r * (1 - t) ** 0.55, height * top * (1 - (1 - t) ** 2.2)]; }), 14, C.water, 0.8);
  s.lathe(0, 0.02, 0, [[spread * 1.9, 0], [spread * 0.8, 0.03]], 18, C.water);
  const mesh = toMesh(`park_jet_${index}`, data, mat, scene, K.jet.drawDistance)!;
  mesh.unfreezeWorldMatrix();
  mesh.position.set(x, y, z);
  mesh.receiveShadows = false;
  return mesh;
}

export function loadCentennialPark(scene: Scene, heightAt: HeightAt, colliders?: Colliders): System & { seats: FurnitureSeat[] } {
  const groundAt: HeightAt = (x, z) => terrainSurfaceAt(heightAt, x, z), seats: FurnitureSeat[] = [], plates: Plate[] = [], jets: Mesh[] = [];
  const mat = new StandardMaterial("parkMonuments", scene);
  mat.specularColor = new Color3(...K.specular);
  mat.specularPower = K.power;
  const water = new StandardMaterial("parkJet", scene);
  water.alpha = K.jet.alpha;
  water.backFaceCulling = false;
  water.emissiveColor = new Color3(0.25, 0.28, 0.3);
  water.specularColor = Color3.Black();
  MONUMENTS.forEach((item, i) => {
    if (item.kind === "lakeJet") { jets.push(jetMesh(scene, water, i, item.x, groundAt(item.x, item.z), item.z)); return; }
    const parts = monumentParts(item, groundAt);
    toMesh(`park_${item.kind}_${i}`, parts.solid, mat, scene, K.drawDistance, item);
    toMesh(`park_${item.kind}_${i}_fine`, parts.fine, mat, scene, item.kind === "robertson" || item.kind === "treeArt" ? K.drawDistance : K.fineDistance);
    plates.push(...parts.plates);
    seats.push(...parts.seats);
    const round = FOOTPRINT[item.kind];
    if (round) colliders?.add({ x: item.x, z: item.z, r: round[0], y0: groundAt(item.x, item.z), h: round[1] });
  });
  plateMesh(scene, plates);
  for (const [key, { data, x, z }] of edging(groundAt, heightAt)) toMesh(`park_edging_${key}`, data, mat, scene, K.fineDistance, { x, z });
  let clock = 0;
  return {
    seats,
    update(dt) {
      clock += dt;
      jets.forEach((jet, i) => { jet.scaling.y = 1 + K.jet.pulse * Math.sin(clock * K.jet.rate + i * 2.1); });
    },
  };
}
