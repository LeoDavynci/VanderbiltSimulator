import type { CrowdLook } from "./broadwayLook";
// The crowd's two distance levels: the same outfit as bodyShapes.lookPieces, built from a few shared shapes (mostly a tapered tube
// and a block, sized per piece) so both levels together cost far fewer draw calls and triangles. Pure data, no Babylon.
import { box, ellipsoid, HEAD, join, loft, pieceGeo, shell, type Bone, type Geo, type Slot } from "./bodyShapes";
import { BAGS, BOTTOMS, BUILDS, GLASSES, HAIR_STYLES, HATS, SHOES, TOPS } from "./character";

export type V3 = readonly [number, number, number];
export type Level = 1 | 2;
/** One shape on a joint: scaled about the joint, then moved by offset. side: worn on that side only. */
export interface LodPiece { bone: Bone; key: string; slot: Slot; scale: V3; offset: V3; side?: 0 | 1 }

const unit = (seg: number): Geo => loft([{ y: -1, rx: 0.78, rz: 0.78 }, { y: 0, rx: 1, rz: 1 }], seg, false, false); // open ends, hidden in the next piece
const rings = (...pick: number[]) => pick.map((i) => HEAD[i]!);
const PACK = [{ y: 0.1, rx: 0.13, rz: 0.06, z: -0.16 }, { y: 0.3, rx: 0.15, rz: 0.075, z: -0.17 }, { y: 0.5, rx: 0.1, rz: 0.05, z: -0.14 }];
const TRUNK = [{ y: -0.01, rx: 0.19, rz: 0.112 }, { y: 0.28, rx: 0.188, rz: 0.108 }, { y: 0.39, rx: 0.194, rz: 0.11 }, { y: 0.47, rx: 0.25, rz: 0.1 }, { y: 0.6, rx: 0.07, rz: 0.055 }];
const TRUNK_F = [{ y: -0.01, rx: 0.188, rz: 0.11 }, { y: 0.2, rx: 0.17, rz: 0.1 }, { y: 0.35, rx: 0.178, rz: 0.114, z: 0.018 }, { y: 0.46, rx: 0.236, rz: 0.097 }, { y: 0.595, rx: 0.065, rz: 0.05 }];

const SHAPES: Record<string, () => Geo> = {
  "lod.tube": () => unit(6),
  "lod.tube4": () => unit(4),
  "lod.block": () => box(1, 1, 1),
  "lod.head": () => loft(rings(0, 2, 4, 6, 7), 8),
  "lod.head2": () => loft(rings(0, 4, 7), 6),
  "lod.torso": () => loft(TRUNK, 8),
  "lod.torsoF": () => loft(TRUNK_F, 8),
  "lod.torso2": () => loft([TRUNK[0]!, TRUNK[3]!, TRUNK[4]!], 6),
  "lod.hair": () => shell(1.1, 0.2, 0.5, 8),
  "lod.hairBig": () => shell(1.35, 0.2, 0.45, 8),
  "lod.hair2": () => shell(1.14, 0.2, 0.45, 6),
  "lod.hairLong": () => join(shell(1.12, 0.16, 0.6, 8), box(0.17, 0.26, 0.05, 0, 0.08, -0.095), box(0.025, 0.2, 0.07, -0.088, 0.11, -0.02), box(0.025, 0.2, 0.07, 0.088, 0.11, -0.02)),
  "lod.hairTail": () => join(shell(1.1, 0.2, 0.5, 8), box(0.045, 0.2, 0.045, 0, 0.09, -0.135)),
  "lod.hairBun": () => join(shell(1.1, 0.2, 0.5, 8), ellipsoid(0, 0.315, -0.07, 0.045, 0.04, 0.043, 6)),
  "lod.backpack": () => loft(PACK, 6),
};

const cache = new Map<string, Geo>();
/** Shape of a level piece: its own, or a full detail piece it reuses as it is. */
export function lodGeo(key: string): Geo {
  const make = SHAPES[key];
  if (!make) return pieceGeo(key);
  let g = cache.get(key);
  if (!g) cache.set(key, g = make());
  return g;
}

const ONE: V3 = [1, 1, 1], ZERO: V3 = [0, 0, 0];
const HAIR: Readonly<Record<string, string>> = { long: "lod.hairLong", curtains: "lod.hairLong", bob: "lod.hairLong", braids: "lod.hairLong", locs: "lod.hairLong",
  curly: "lod.hairBig", afro: "lod.hairBig", ponytail: "lod.hairTail", bun: "lod.hairBun" };
const TALL: ReadonlySet<string> = new Set(["curly", "bun", "afro", "sidepart"]); // as in lookPieces: tucked under a hat

/** What a crowd student wears at a level, with their phone and umbrella (shown only when held up). Level 2 keeps head, hair, trunk,
 * limbs, feet and the big things. */
export function lodPieces(l: CrowdLook, level: Level): LodPiece[] {
  const near = level === 1, build = BUILDS[l.build]!, top = TOPS[l.top]!, bottom = BOTTOMS[l.bottom]!.id, shoes = SHOES[l.shoes]!;
  const limb = build.limb * (l.female ? 0.93 : 1), [tx, tz] = build.torso, wide: V3 = [tx, 1, tz];
  const out: LodPiece[] = [];
  const add = (bone: Bone, key: string, slot: Slot, scale: V3 = ONE, offset: V3 = ZERO, side?: 0 | 1) => out.push({ bone, key, slot, scale, offset, side });
  const block = (bone: Bone, slot: Slot, size: V3, at: V3, side?: 0 | 1) => add(bone, "lod.block", slot, size, at, side);
  /** A limb segment from y = top down len, radius r at the top. */
  const tube = (bone: Bone, slot: Slot, r: number, top: number, len: number) => add(bone, near ? "lod.tube" : "lod.tube4", slot, [r * limb, len, r * 1.04 * limb], [0, top, 0]);
  const trunk = (bone: Bone, slot: Slot, size: V3, y: number) => add(bone, near ? "lod.tube" : "lod.tube4", slot, [size[0] * tx, size[1], size[2] * tz], [0, y, 0]);

  const hat = HATS[l.hat]!.id, style = HAIR_STYLES[l.hairStyle]!.id;
  const worn = hat !== "none" && TALL.has(style) ? "short" : style;
  add("head", near ? "lod.head" : "lod.head2", "skin");
  if (worn !== "bald") {
    const slot: Slot = worn === "buzz" ? "stubble" : "hair";
    if (near) add("head", HAIR[worn] ?? "lod.hair", slot);
    else {
      add("head", "lod.hair2", slot);
      if (HAIR[worn] === "lod.hairLong") block("head", slot, [0.17, 0.26, 0.05], [0, 0.08, -0.095]);
    }
  }
  if (l.western) {
    add("head", "head.western", "hat");
    if (near) add("head", "head.band", "frame");
  } else if (hat !== "none") add("head", near ? `head.hat.${hat}` : "lod.hair2", "hat", near ? [1.04, 1.04, 1.04] : [1.1, 1.1, 1.1], [0, -0.008, 0]);
  if (l.nightOut && near) {
    add("torso", "torso.bare", "skin", wide);
    add("torso", "torso." + l.nightOut, "top", wide);
  } else add("torso", near ? (l.female ? "lod.torsoF" : "lod.torso") : "lod.torso2", "top", wide);
  trunk("torso", l.nightOut === "mini" ? "top" : "bottom", [0.178 * (l.female ? 1.1 : 1), 0.19, 0.1], 0.04);
  if (!near && l.nightOut === "mini") trunk("torso", "top", [0.22, 0.29, 0.15], 0.06);
  if (bottom === "skirt" && !l.nightOut) {
    if (near) add("torso", "torso.skirt", "bottom", wide);
    else trunk("torso", "bottom", [0.2, 0.4, 0.16], 0.06);
  }
  const bag = BAGS[l.bag]!.id;
  if (bag === "backpack") {
    if (near) {
      add("torso", "lod.backpack", "bag", wide);
      for (const x of [-0.11, 0.11]) block("torso", "bag", [0.04, 0.4, 0.012], [x * tx, 0.34, 0.122 * tz]);
    } else block("torso", "bag", [0.28 * tx, 0.4, 0.13], [0, 0.3, -0.16 * tz]);
  } else if (bag === "messenger") block("torso", "bag", [0.27 * tx, 0.24, 0.1], [-0.12 * tx, 0.04, -0.16 * tz]);
  else if (bag === "tote") {
    block("torso", "bag", [0.08, 0.28, 0.28], [0.316 * tx, 0.06, 0]);
    if (near) block("torso", "bag", [0.02, 0.4, 0.03], [0.3 * tx, 0.4, 0]);
  }

  if (near && l.chapter) add("torso", "torso." + l.chapter, "print", wide);
  if (l.tallBoots) add("shin", "shin.boot", "shoe", [limb, 1, limb]);
  const sleeve = top.longSleeve;
  if (l.sleeveless) tube("upperArm", "skin", 0.055, 0.012, 0.33);
  else if (sleeve || !near) tube("upperArm", sleeve ? "top" : "skin", sleeve ? 0.056 : 0.048, 0.03, 0.35);
  else {
    tube("upperArm", "skin", 0.047, -0.02, 0.31);
    tube("upperArm", "top", 0.06, 0.03, 0.17);
  }
  if (!sleeve && !near && !l.sleeveless) tube("upperArm", "top", 0.06, 0.03, 0.15);
  tube("forearm", sleeve ? "top" : "skin", 0.046, 0.03, 0.28);
  if (near) {
    block("forearm", "skin", [0.03, 0.14, 0.074], [0, -0.33, 0.004]);
    if (l.cup) add("forearm", "forearm.cup", "cup", ONE, ZERO, 0);
    block("forearm", "phone", [0.075, 0.14, 0.012], [0, -0.33, 0.045], 1);
  }
  add("forearm", "forearm.umbrella", "umbrella", ONE, ZERO, 1);

  if (bottom === "pants") tube("thigh", "bottom", 0.09, 0.05, 0.52);
  else {
    tube("thigh", "skin", 0.07, 0, 0.47);
    if (l.nightOut) tube("thigh", l.nightOut === "mini" ? "top" : "bottom", 0.092, 0.04, 0.215);
    else if (bottom === "shorts") tube("thigh", "bottom", 0.092, 0.04, 0.35);
  }
  tube("shin", bottom === "pants" ? "bottom" : "skin", bottom === "pants" ? 0.074 : 0.048, 0.04, 0.4);
  if (near) {
    add("foot", "foot.low", "shoe");
    if (shoes.high) tube("foot", "shoe", 0.048, 0.07, 0.12);
    block("foot", "sole", [0.104, 0.018, 0.23], [0, -0.072, 0.038]);
  } else block("foot", "shoe", [0.1, 0.07, 0.22], [0, -0.045, 0.038]);

  if (!near) return out;
  add("head", "lod.tube", "skin", [0.047, 0.15, 0.047], [0, 0.11, -0.005]); // neck
  for (const x of [-0.032, 0.032]) {
    block("head", "eye", [0.02, 0.017, 0.008], [x, 0.197, 0.094]);
    block("head", "brow", [0.028, 0.006, 0.008], [x, 0.224, 0.096]);
  }
  block("head", "nose", [0.022, 0.042, 0.022], [0, 0.17, 0.104]);
  block("head", "lip", [0.036, 0.01, 0.01], [0, 0.128, 0.096]);
  const glasses = GLASSES[l.glasses]!.id;
  if (glasses !== "none") {
    block("head", "frame", [0.12, 0.007, 0.006], [0, 0.209, 0.106]);
    if (glasses === "shades") for (const x of [-0.032, 0.032]) block("head", "frame", [0.042, 0.024, 0.005], [x, 0.197, 0.106]);
  }
  if (l.headphones) {
    for (const x of [-0.092, 0.092]) {
      block("head", "frame", [0.028, 0.07, 0.052], [x, 0.19, -0.005]);
    }
    block("head", "frame", [0.18, 0.016, 0.022], [0, 0.305, -0.005]);
  }
  if (l.scarf) add("torso", "lod.tube", "scarf", [0.092 * tx, 0.1, 0.085 * tz], [0, 0.635, 0]);
  if (top.id === "hoodie") block("torso", "top", [0.22 * tx, 0.1, 0.09], [0, 0.55, -0.095 * tz]);
  return out;
}


