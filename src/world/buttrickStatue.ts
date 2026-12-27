import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { dropCpuCopy, uploadOnce } from "../core/gpuMemory";
import { lightenFar } from "./phoneLevels";
import { rng } from "./boulderGeometry";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import type { MeshData } from "./buildingGeometry";
import { pedestalMesh, statueMesh } from "./buttrickStatueGeometry";

const S = CONFIG.buttrickStatue;

/** Speckled granite, plain on the right half and with the gilt name on the left. */
function graniteMaterial(scene: Scene): StandardMaterial {
  const G = S.granite, L = S.letters, P = S.pedestal, [w, h] = G.texture, half = w / 2, rand = rng(G.seed);
  const mat = new StandardMaterial("buttrickGranite", scene), tex = new DynamicTexture("buttrickGranite", { width: w, height: h }, scene, true), ctx = tex.getContext() as CanvasRenderingContext2D;
  const across = half / P.top, down = h / P.height; // pixels per meter
  ctx.fillStyle = G.base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < G.flecks; i++) {
    const r = 0.002 + 0.0045 * rand() ** 2;
    ctx.fillStyle = G.colors[Math.floor(rand() * G.colors.length)]!;
    ctx.globalAlpha = 0.45 + 0.5 * rand();
    ctx.beginPath(); ctx.ellipse(rand() * w, rand() * h, r * across, r * down * (0.6 + 0.8 * rand()), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.font = "bold 100px Georgia, 'Times New Roman', serif";
  const cap = 69, widest = Math.max(...L.lines.map((line) => ctx.measureText(line).width)); // Georgia's capitals are about 0.69 em
  L.lines.forEach((line, i) => {
    ctx.save();
    ctx.translate(half / 2, (L.first + i * L.step + L.cap / 2) * down);
    ctx.scale((L.width * across) / widest, (L.cap * down) / cap);
    ctx.fillStyle = L.shade; ctx.fillText(line, -4, -4);
    ctx.fillStyle = L.ink; ctx.fillText(line, 0, 0);
    ctx.restore();
  });
  uploadOnce(tex);
  mat.diffuseTexture = tex;
  mat.specularColor = new Color3(0.12, 0.12, 0.12);
  return mat;
}

function toMesh(name: string, data: MeshData, mat: StandardMaterial, scene: Scene): Mesh {
  const mesh = new Mesh(name, scene), v = new VertexData();
  v.positions = data.positions; v.normals = data.normals; v.uvs = data.uvs; v.indices = data.indices; v.colors = data.colors;
  v.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.receiveShadows = true;
  mesh.addLODLevel(S.drawDistance, null);
  lightenFar(mesh);
  dropCpuCopy(mesh);
  return mesh;
}

/** The robed bronze on its granite pedestal east of Buttrick Hall. shared/fitButtrick.ts puts a hidden solid core inside the pedestal. */
export function loadButtrickStatue(scene: Scene, heightAt: (x: number, z: number) => number): Mesh {
  const [x, z] = gridPoint(S.grid, S.u, S.w), [fx, fz] = gridPoint(S.grid, 0, 1), top = terrainSurfaceAt(heightAt, x, z) + S.pedestal.height;
  const bronzeMat = new StandardMaterial("buttrickBronze", scene);
  bronzeMat.specularColor = new Color3(...S.specular);
  bronzeMat.specularPower = S.power;
  const bronze = toMesh("buttrickStatue", statueMesh(), bronzeMat, scene), block = toMesh("buttrickStatuePedestal", pedestalMesh(), graniteMaterial(scene), scene);
  bronze.position.set(x, top + S.plinth.height, z);
  block.position.set(x, top, z);
  for (const m of [bronze, block]) { m.rotation.y = Math.atan2(fx, fz); m.freezeWorldMatrix(); }
  return bronze;
}
