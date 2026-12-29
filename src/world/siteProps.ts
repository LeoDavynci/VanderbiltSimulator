import { Color3, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { dropCpuCopy } from "../core/gpuMemory";
import type { System } from "../core/game";
import { worldJson } from "../core/worldJson";
import { writeMatrix } from "../props/instanceLod";
import type { Colliders } from "../props/colliders";
import { benchSeats, type FurnitureSeat } from "../props/furnitureSeats";
import { InstanceSet, propFar } from "../props/instanceSet";
import { emptyMesh } from "./buildingGeometry";
import { addBox } from "./buildingParts";
import { addPicketFence } from "./buildingParts2";
import { propLevels } from "./sitePropModels";
import { NO_PROPS, type PropKind, type SiteFence, type SiteProp, type SiteProps } from "./sitePropsData";

const S = CONFIG.siteProps;
type HeightAt = (x: number, z: number) => number;

/** Pure: one entry per hoop, in a row along the rack's own x. */
export const rackHoops = ({ x, z, yaw, n = 1 }: SiteProp): { x: number; z: number; yaw: number }[] => Array.from({ length: n }, (_, i) => {
  const d = (i - (n - 1) / 2) * S.hoopGap;
  return { x: x + Math.cos(yaw) * d, z: z - Math.sin(yaw) * d, yaw };
});

/** Pure: a point every `step` m along a line, both ends included. */
export function along(points: SiteFence["points"], step: number): { x: number; z: number; yaw: number }[] {
  return points.slice(1).flatMap(([bx, bz], i) => {
    const [ax, az] = points[i]!, dx = bx - ax, dz = bz - az, n = Math.max(1, Math.round(Math.hypot(dx, dz) / step));
    return Array.from({ length: n + (i === points.length - 2 ? 1 : 0) }, (_, k) => ({ x: ax + dx * k / n, z: az + dz * k / n, yaw: Math.atan2(dx, dz) }));
  });
}

function fenceMesh(scene: Scene, { kind, points }: SiteFence, i: number, heightAt: HeightAt, mat: StandardMaterial, colliders?: Colliders): void {
  const F = S.fence[kind as Exclude<SiteFence["kind"], "hedge">], m = emptyMesh(), color = [...F.color, 1];
  if (kind === "stone") for (const { x, z, yaw } of along(points, S.wallStep)) {
    const y = heightAt(x, z);
    addBox(m, x, y - S.wallFoot, z, S.wallThick, F.height + S.wallFoot, S.wallStep * 1.02, yaw, color);
    addBox(m, x, y + F.height, z, S.wallThick + 0.08, 0.07, S.wallStep * 1.02, yaw, S.wallCap);
  } else addPicketFence(m, along(points, S.fenceStep).map(({ x, z }) => [x, z]), ([x, z]) => heightAt(x, z), F.height, F.pitch, color);
  const mesh = new Mesh(`site_fence_${i}`, scene), data = new VertexData();
  data.positions = m.positions; data.normals = m.normals; data.colors = m.colors; data.indices = m.indices;
  data.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  mesh.addLODLevel(S.fenceFar, null);
  dropCpuCopy(mesh);
  for (const { x, z } of along(points, S.fenceBlock.every)) colliders?.add({ x, z, r: S.fenceBlock.r, y0: heightAt(x, z), h: F.height });
}

/** Street furniture and free-standing fences at their mapped places. */
export async function loadSiteProps(scene: Scene, heightAt: HeightAt = () => 0, colliders?: Colliders): Promise<System & { sets: InstanceSet[]; seats: FurnitureSeat[]; stops: SiteProp[] }> {
  const { props, fences } = await worldJson<SiteProps>("props.json").catch(() => NO_PROPS);
  const mat = new StandardMaterial("siteProps", scene);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false;
  const sets: InstanceSet[] = [], seats: FurnitureSeat[] = [];
  for (const kind of Object.keys(S.kinds) as (keyof typeof S.kinds)[]) {
    const { r, h, far } = S.kinds[kind], mine = props.filter((p) => p.kind === kind as PropKind);
    const list = kind === "rack" ? mine.flatMap(rackHoops) : mine;
    if (!list.length) continue;
    const m = new Float32Array(list.length * 16), c = new Float32Array(list.length * 4).fill(1);
    list.forEach((p, i) => {
      const y = heightAt(p.x, p.z);
      writeMatrix(m, i, p.x, y, p.z, p.yaw, 1, 1, 1);
      if (kind === "chair") c.set(S.chairTints[(p as SiteProp).n ?? 0]!, i * 4);
      if (kind === "pole" && S.steelPoles.at.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1)) c.set(S.steelPoles.tint, i * 4);
      colliders?.add({ x: p.x, z: p.z, r, y0: y, h });
    });
    if (kind === "chair") seats.push(...list.map(({ x, z, yaw }) => ({ x, y: heightAt(x, z), z, yaw, height: CONFIG.furniture.lawnChairHeight, kind: "chair" as const })));
    if (kind === "table") for (const { x, z, yaw } of list) for (const side of [-1, 1]) { // both benches face the table
      const bx = x + Math.sin(yaw) * side * S.tableBench, bz = z + Math.cos(yaw) * side * S.tableBench;
      seats.push(...benchSeats({ x: bx, y: heightAt(bx, bz), z: bz, yaw: side < 0 ? yaw : yaw + Math.PI }, S.tableSeat));
    }
    sets.push(new InstanceSet(scene, propLevels(scene, kind, mat), m, c, { farDist: propFar(scene, far), nearRadius: CONFIG.props.nearRadius, cosHalf: CONFIG.props.cosHalf, refillSec: CONFIG.props.refillSec }));
  }
  fences.forEach((f, i) => { if (f.kind !== "hedge") fenceMesh(scene, f, i, heightAt, mat, colliders); }); // hedges are bushes: streetProps.ts
  return { sets, seats, stops: props.filter(p => p.kind === "stop"), update: (dt) => sets.forEach((s) => s.update(dt)), dispose: () => { sets.forEach((s) => s.dispose()); mat.dispose(); } };
}
