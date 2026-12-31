// The Hyper foliage shader sizes the leaf cards in world space. A model's
// nominal radius misses wide branches and the larger cards on its far mesh.
import { readFileSync } from "node:fs";
import { unpackTree } from "../../shared/treeModel";
import { CONFIG } from "../../src/core/config";
import { crownReach } from "../../src/props/treeWalls";
import { treeGeometry } from "../../src/world/hyperTrees";
import { cappedTreeHeight, shapeSize, treeShape, treeSpecies } from "../../src/world/trees";
import type { TreeOut } from "./inventory";

const T = CONFIG.trees, H = CONFIG.hyper.trees, S = H.spray;
const tilt = Math.sin(T.wood.tilt), sway = Math.SQRT2 * CONFIG.foliage.windAmp;
const maxHeight = cappedTreeHeight(Infinity);
const standard = T.shapes.map((_, shape) => ({
  width: crownReach(1, shape), tip: tilt * (shapeSize(shape).high + T.clumps.sizeRange[1]) + sway,
}));

// Measure each shipped asset once during the build. Keep both the positions
// used by the shadow pass and the anchors and offsets used by the leaf shader.
const hyper = H.forShape.map((name, shape) => {
  const bytes = readFileSync(`public/assets/trees/${name}.bin`);
  const model = unpackTree(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const { wide, high } = shapeSize(shape);
  return model.wood.map((_, level) => {
    const { pos, at, to } = treeGeometry(model, level, wide, high, H.bark);
    let radius = 0, anchor = 0, top = 0, spread = 0;
    for (let j = 0, k = 0; j < pos.length; j += 3, k += 4) {
      radius = Math.max(radius, Math.hypot(pos[j]!, pos[j + 2]!));
      top = Math.max(top, pos[j + 1]!, at[k + 1]!);
      anchor = Math.max(anchor, Math.hypot(at[k]!, at[k + 2]!));
      spread = Math.max(spread, Math.hypot(to[k]!, to[k + 1]!, to[k + 2]!));
    }
    return { radius, anchor, tip: tilt * top + sway, spread: spread + Math.SQRT2 * S.flutter };
  });
});

function modelReach(shape: number, radius: number, height: number): number {
  const wide = radius * T.sizeMul, size = S.half * Math.pow(wide / S.at, S.power);
  let reach = 0;
  for (const level of hyper[shape]!) {
    const edge = Math.max(level.radius * wide, level.anchor * wide + level.spread * size);
    reach = Math.max(reach, edge + level.tip * height);
  }
  return reach;
}

/** A tree can change shape when its position changes. Known conifers only render in standard. */
export function treeReach(t: TreeOut): number {
  const radius = Math.max(0.5, t.crownRadius), height = Math.min(Math.max(t.height, 1) * T.sizeMul, maxHeight);
  const s = standard[treeShape(t)]!;
  const normal = radius * s.width + height * s.tip;
  return treeSpecies(t) === "conifer" ? normal : Math.max(normal, modelReach(treeShape(t, true), radius, height));
}

export function searchReach(t: TreeOut): number {
  const radius = Math.max(0.5, t.crownRadius);
  return Math.max(...standard.map(s => radius * s.width + maxHeight * s.tip),
    ...hyper.map((_, i) => modelReach(i, radius, maxHeight)));
}
