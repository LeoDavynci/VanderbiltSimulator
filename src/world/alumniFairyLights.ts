import { MaterialPluginBase, Matrix, MeshBuilder, Scene, StandardMaterial, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import { writeMatrix } from "../props/instanceLod";
import { rand01 } from "../props/streetProps";
import type { Lobe, P3 } from "./treeWood";

const F = CONFIG.alumniFairyLights;
/** Far bulbs are drawn bigger, so they do not shrink away to nothing. */
export class FairyBulbDistance extends MaterialPluginBase {
  constructor(material: StandardMaterial) {
    super(material, "FairyBulbDistance", 200, {});
    this._enable(true);
  }

  getCustomCode(shaderType: string) {
    const D = F.distanceSize;
    return shaderType === "vertex" ? { CUSTOM_VERTEX_UPDATE_WORLDPOS: `
      vec4 bulbCenter = finalWorld[3];
      float bulbDepth = (viewProjection * bulbCenter).w;
      float bulbSize = mix(1.0, ${D.maxScale.toFixed(2)}, smoothstep(${D.near.toFixed(2)}, ${D.far.toFixed(2)}, bulbDepth));
      worldPos.xyz = bulbCenter.xyz + (worldPos.xyz - bulbCenter.xyz) * bulbSize;
    ` } : null;
  }
}

type LightTree = {
  matrices: Float32Array;
  index: number;
  boughs: readonly { path: P3[]; d: number[]; order: number }[];
  lobes: readonly Lobe[];
};

export function fairyBulbs({ matrices, index, boughs, lobes }: LightTree): Vector3[] {
  const world = Matrix.FromArray(matrices, index * 16);
  const baseY = matrices[index * 16 + 13]!;
  const seed = Math.imul(Math.round(matrices[index * 16 + 12]! * 100), 31) + Math.round(matrices[index * 16 + 14]! * 100);
  let sample = 0;
  const random = () => rand01(seed, sample++);
  const bulbs: Vector3[] = [];
  for (const { path, d, order } of boughs) {
    const spacing = order === 0 ? F.trunkSpacing : F.spacing;
    const direction = new Vector3(...path.at(-1)!).subtract(new Vector3(...path[0]!)).normalize();
    const normal = Vector3.Cross(direction, Math.abs(direction.y) > Math.abs(direction.x) ? Vector3.Right() : Vector3.Up()).normalize();
    const angle = 2 * Math.PI * random();
    const strandSide = normal.scale(Math.cos(angle)).addInPlace(Vector3.Cross(direction, normal).scale(Math.sin(angle)));
    let distance = 0, nextBulb = spacing * random();
    for (let i = 1; i < path.length; i++) {
      const a = new Vector3(...path[i - 1]!), b = new Vector3(...path[i]!);
      const axis = b.subtract(a);
      const length = Vector3.TransformNormal(axis, world).length();
      const tangent = axis.normalize();
      // Project the same side onto each segment so the strand tracks bends without wrapping.
      const side = strandSide.subtract(tangent.scale(Vector3.Dot(strandSide, tangent))).normalize();
      for (; nextBulb < distance + length; nextBulb += spacing * (1 + (2 * random() - 1) * F.spacingJitter)) {
        const t = (nextBulb - distance) / length;
        if ((i - 1 + t) / (path.length - 1) > F.tipFraction) break;
        const radius = (d[i - 1]! + (d[i]! - d[i - 1]!) * t) / 2;
        const point = Vector3.Lerp(a, b, t).addInPlace(side.scale(radius));
        const p = Vector3.TransformCoordinates(point, world);
        if (p.y >= baseY + F.minHeight) bulbs.push(p);
      }
      distance += length;
    }
  }
  const C = F.canopy;
  const horizontalScale = Vector3.TransformNormal(Vector3.Right(), world).length();
  const verticalScale = Vector3.TransformNormal(Vector3.Up(), world).length();
  for (const [x, y, z, radius, height] of lobes) {
    const width = radius * horizontalScale;
    const count = Math.ceil(C.density * width * Math.hypot(width, height * verticalScale));
    for (let i = 0; i < count; i++) {
      const angle = random() * 2 * Math.PI;
      const vertical = C.height[0] + random() * (C.height[1] - C.height[0]);
      const reach = C.reach[0] + random() * (C.reach[1] - C.reach[0]);
      const r = radius * reach * Math.sqrt(1 - vertical ** 2);
      const p = new Vector3();
      Vector3.TransformCoordinatesFromFloatsToRef(x + r * Math.cos(angle), y + height * reach * vertical, z + r * Math.sin(angle), world, p);
      if (p.y >= baseY + F.minHeight) bulbs.push(p);
    }
  }
  return bulbs;
}

export function createAlumniFairyLights(scene: Scene, trees: readonly LightTree[]) {
  const lite = isLite(scene), every = lite ? CONFIG.lite.fairyEvery : 1;
  const strands = trees.map((tree) => {
    const yIndex = tree.index * 16 + 13;
    const y = tree.matrices[yIndex]!;
    return { tree, yIndex, y, shownY: y, bulbs: fairyBulbs(tree).filter((_, k) => k % every === 0) };
  });
  const count = strands.reduce((n, tree) => n + tree.bulbs.length, 0);
  if (!count) return null;

  const mat = new StandardMaterial("alumniFairyGlow", scene);
  new FairyBulbDistance(mat);
  mat.disableLighting = true;
  mat.metadata = { glow: F.glow, nightOnly: true };
  const mesh = MeshBuilder.CreatePolyhedron("alumniFairyBulbs", { type: lite ? 0 : 1, size: F.diameter / 2 * (lite ? CONFIG.lite.fairySize : 1) }, scene);
  mesh.material = mat;
  mesh.isPickable = false;
  const buffer = new Float32Array(count * 16);
  let i = 0;
  for (const { bulbs } of strands) {
    for (const p of bulbs) writeMatrix(buffer, i++, p.x, p.y, p.z, 0, 1, 1, 1);
  }
  mesh.thinInstanceSetBuffer("matrix", buffer, 16, false);
  mesh.thinInstanceRefreshBoundingInfo(); // so the tens of thousands of bulbs are skipped when the lawn is out of view
  mesh.freezeWorldMatrix();
  mesh.setEnabled(false);
  const { centerWorld, radiusWorld } = mesh.getBoundingInfo().boundingSphere;

  return {
    update() {
      const eye = scene.activeCamera?.globalPosition, fog = scene.fogMode === Scene.FOGMODE_LINEAR ? scene.fogEnd : Infinity;
      const on = mat.emissiveColor.r > 0 && !!eye && Vector3.Distance(eye, centerWorld) - radiusWorld < fog;
      mesh.setEnabled(on);
      if (!on) return;
      // The meteor mode moves the tree instance matrices as the trunks disappear and grow back.
      let offset = 13, changed = false;
      for (const strand of strands) {
        const treeY = strand.tree.matrices[strand.yIndex]!;
        const shownY = Number.isFinite(treeY) ? treeY : -CONFIG.trees.maxHeight * 2;
        if (shownY !== strand.shownY) {
          strand.bulbs.forEach((p, j) => { buffer[offset + j * 16] = p.y + shownY - strand.y; });
          strand.shownY = shownY;
          changed = true;
        }
        offset += strand.bulbs.length * 16;
      }
      if (changed) mesh.thinInstanceBufferUpdated("matrix");
    },
    dispose() { mesh.dispose(); mat.dispose(); },
  };
}
