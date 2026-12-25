// The signs of Lower Broadway: flat boards on the fronts and blades over the sidewalk, all on one texture sheet with a second one for their
// light at night. Descriptions: shared/broadway. Painting: broadwaySignArt.ts.
import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import type { Lot, Sign } from "../../shared/broadway/kit";
import { hungPose, HUNG_SIGNS } from "../../shared/broadway/landmarks";
import { levelOf } from "../../shared/broadway/slope";
import { STRIPS } from "../../shared/strips";
import { BANNER, LANTERNS, PIECES, place, SIGN_AT, STOPS } from "../../shared/broadway/street";
import { LOTS } from "../../shared/broadway/lots";
import { downtown } from "../../shared/broadway/frame";
import type { System } from "../core/game";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import { uploadOnce } from "../core/gpuMemory";
import { buildingBase } from "./buildingBase";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { type Face, wallFrame } from "./broadwayTrim";
import { paintSign } from "./broadwaySignArt";
import { tagSurface } from "./hyperMaterial";
import { Sculpt } from "./sculptKit";

type HeightAt = (x: number, z: number) => number;
const S = CONFIG.broadway.signs;
/** A sign and the upright surface it hangs on: where that starts, which way it looks, and the height of its foot. */
export interface Placed { sign: Sign; at: [number, number]; yaw: number; m: 1 | -1; foot: (groundAt: HeightAt) => number }
type Outline = (id: string) => readonly (readonly [number, number])[] | undefined;
const signOnLot = (footprint: Outline) => (lot: Lot, face: Face, sign: Sign): Placed => {
  const f = wallFrame(lot, face), ring = footprint(lot.id);
  return { sign, at: f.at, yaw: f.yaw, m: f.sign, foot: (g) => (ring ? buildingBase(ring, g).baseY : g(...f.at)) + (levelOf(lot.id)?.floor ?? 0) };
};
const lotSigns = (lots: readonly Lot[], footprint: Outline): Placed[] => { const on = signOnLot(footprint); return lots.flatMap((lot) => [...lot.signs.map((s) => on(lot, "front", s)), ...(lot.flank?.signs ?? []).map((s) => on(lot, lot.flank!.at, s))]); };
export function allSigns(footprint: Outline): Placed[] {
  const standing = (sign: Sign, p: { x: number; z: number; yaw: number }): Placed => ({ sign, at: [p.x, p.z], yaw: p.yaw, m: 1, foot: (g) => g(p.x, p.z) });
  return [
    ...lotSigns(LOTS, footprint),
    ...HUNG_SIGNS.map((h): Placed => { const p = hungPose(h); return { sign: h.sign, at: [p.x, p.z], yaw: p.yaw, m: 1, foot: () => h.y }; }),
    ...PIECES.flatMap((p) => { const spot = SIGN_AT[p.kind]; return p.sign && spot ? [standing({ ...p.sign, y: spot[0], out: spot[1] }, place(p))] : []; }),
    ...LANTERNS.filter((_, i) => i % 2 === 0).map((l) => standing(BANNER, place(l))),
    ...STOPS.map((s) => standing({ x: 0, y: 2.32, w: 2.5, h: 0.46, lines: [s.to === "broadway" ? "BROADWAY SHUTTLE" : "CAMPUS SHUTTLE"], out: 0.78, bg: "#1c1c1e", ink: "#ffd36b", tube: "#d8ab4c", neon: 1 }, s.at)),
  ];
}

export interface Slot { x: number; y: number; w: number; h: number; sheet: number }
/** Pure: signs onto square sheets, tallest first in rows. Pixels per meter drop a little for the very large ones. */
export function packSigns(signs: readonly Sign[], sheet: number = S.atlas): Slot[] {
  const size = signs.map((s) => { const k = Math.min(S.pxPerM, (s.shape === "curtain" ? S.glassPx : S.largest) / Math.max(s.w, s.h)); return [Math.max(24, Math.round(s.w * k)), Math.max(24, Math.round(s.h * k))] as const; });
  const out: Slot[] = [];
  let x = 0, y = 0, tall = 0, page = 0;
  for (const i of size.map((_, k) => k).sort((a, b) => size[b]![1] - size[a]![1])) {
    const [w, h] = size[i]!, p = S.pad;
    if (x + w + p > sheet) { x = 0; y += tall + p; tall = 0; }
    if (y + h + p > sheet) { page++; x = 0; y = 0; tall = 0; }
    out[i] = { x, y, w, h, sheet: page };
    x += w + p; tall = Math.max(tall, h);
  }
  return out;
}

/** The face or faces of a sign as quads, and the box of a blade. */
export function signGeometry(p: Placed, floor: number, slot: Slot, faces: MeshData, bodies: MeshData, sheet: number = S.atlas): void {
  const { sign, at: [x, z], yaw, m } = p, s = new Sculpt(bodies, [x, floor, z], yaw), y = sign.y;
  const inset = 0.5, u0 = (slot.x + inset) / sheet, u1 = (slot.x + slot.w - inset) / sheet, v1 = 1 - (slot.y + inset) / sheet, v0 = 1 - (slot.y + slot.h - inset) / sheet;
  const quad = (corners: readonly V[], normal: V): void => { // corners: lower left, lower right, upper right, upper left as read
    const ids = corners.map((c, i) => vert(faces, s.point(c), normal, [i === 0 || i === 3 ? u0 : u1, i < 2 ? v0 : v1]));
    tri(faces, ids[0]!, ids[1]!, ids[2]!, normal); tri(faces, ids[0]!, ids[2]!, ids[3]!, normal);
  };
  const dir = (lx: number, lz: number): V => { const a = s.point([0, 0, 0]), b = s.point([lx, 0, lz]); return [b[0] - a[0], 0, b[2] - a[2]]; };
  const cx = m * sign.x, w = sign.w / 2;
  if (sign.blade === undefined) { const out = (sign.out ?? 0.14) + S.proud; quad([[cx + w, y, out], [cx - w, y, out], [cx - w, y + sign.h, out], [cx + w, y + sign.h, out]], dir(0, 1)); return; } // the reader's left is the wall's +x
  const near = sign.blade, far = near + sign.w, t = S.thick / 2, square = !sign.shape || ["board", "marquee", "bigG"].includes(sign.shape);
  if (square) s.box(cx, y + 0.01, (near + far) / 2, S.thick - 0.02, sign.h - 0.02, sign.w - 0.02, CONFIG.broadway.tones.ink!);
  else s.box(cx, y + sign.h * 0.4, (near + far) / 2, 0.05, sign.h * 0.3, sign.w * 0.3, CONFIG.broadway.tones.ink!);
  for (const up of [0.16, 0.84]) s.box(cx, y + sign.h * up, far / 2 - sign.w * 0.2, 0.07, 0.07, near + sign.w * 0.6, CONFIG.broadway.tones.ink!); // arms back to the wall
  const e = (square ? t : 0.02) + S.proud;
  quad([[cx + e, y, near], [cx + e, y, far], [cx + e, y + sign.h, far], [cx + e, y + sign.h, near]], dir(1, 0));
  quad([[cx - e, y, far], [cx - e, y, near], [cx - e, y + sign.h, near], [cx - e, y + sign.h, far]], dir(-1, 0));
}

/** The campus stop's sign at once, and the hundred and more downtown the first time the player gets there: their textures are not small. */
export function loadBroadwaySigns(scene: Scene, groundAt: HeightAt, footprint: Outline, player: () => { x: number; z: number }): System {
  const all = allSigns(footprint);
  buildSigns(scene, groundAt, all.filter((p) => !downtown(p.at[0])), S.stopAtlas, "Stop");
  let waiting = true;
  const strips = new Set(STRIPS);
  return { runWhilePreparing: true, update: () => {
    for (const q of strips) if (Math.hypot(q.frame.x - player().x, q.frame.z - player().z) < S.stripReach) { strips.delete(q); buildSigns(scene, groundAt, lotSigns(q.lots, footprint), q.atlas ?? S.atlas, q.id); break; }
    if (waiting && downtown(player().x)) { waiting = false; buildSigns(scene, groundAt, all.filter((p) => downtown(p.at[0])), S.atlas, ""); } } };
}

function buildSigns(scene: Scene, groundAt: HeightAt, placed: readonly Placed[], atlas: number, tag: string): void {
  const designs = [...new Set(placed.map((p) => p.sign))], packed = packSigns(designs, atlas), slots = placed.map((p) => packed[designs.indexOf(p.sign)]!), painted = new Set<Slot>(), sheets = Math.max(...slots.map((s) => s.sheet)) + 1, bodies = emptyMesh();
  for (let k = 0; k < sheets; k++) {
    const day = new DynamicTexture(`broadwaySigns${tag}${k}`, { width: atlas, height: atlas }, scene, true), night = new DynamicTexture(`broadwayNeon${tag}${k}`, { width: atlas / 2, height: atlas / 2 }, scene, true);
    const a = day.getContext() as unknown as CanvasRenderingContext2D, b = night.getContext() as unknown as CanvasRenderingContext2D, faces = emptyMesh();
    b.fillStyle = "#000"; b.fillRect(0, 0, atlas, atlas); b.scale(0.5, 0.5);
    placed.forEach((p, i) => {
      const slot = slots[i]!;
      if (slot.sheet !== k) return;
      if (!painted.has(slot)) for (const [g, dark] of [[a, false], [b, true]] as const) { g.save(); g.beginPath(); g.rect(slot.x, slot.y, slot.w, slot.h); g.clip(); g.translate(slot.x, slot.y); paintSign(g, p.sign, slot.w, slot.h, dark); g.restore(); }
      painted.add(slot);
      signGeometry(p, p.foot(groundAt), slot, faces, bodies, atlas);
    });
    uploadOnce(day); uploadOnce(night);
    day.hasAlpha = true;
    const mat = new StandardMaterial(`broadwaySigns${tag}${k}`, scene);
    mat.diffuseTexture = day; mat.emissiveTexture = night; mat.specularColor = new Color3(0.08, 0.08, 0.08); mat.metadata = { glow: [1, 1, 1], glowTextureLevel: S.glow };
    show(scene, `broadway_signs_${tag}${k}`, faces, mat);
  }
  const iron = new StandardMaterial(`broadwayBlades${tag}`, scene);
  iron.specularColor = new Color3(0.1, 0.1, 0.1);
  show(scene, `broadway_blades${tag}`, bodies, iron);
}

export function show(scene: Scene, name: string, data: MeshData, mat: StandardMaterial, solidAt?: { x: number; z: number }): Mesh | null {
  if (!data.indices.length) return null;
  const mesh = new Mesh(name, scene), v = new VertexData();
  v.positions = new Float32Array(data.positions); v.normals = new Float32Array(data.normals); v.uvs = new Float32Array(data.uvs); v.indices = new Uint32Array(data.indices);
  if (data.colors.length) v.colors = new Float32Array(data.colors);
  v.applyToMesh(mesh);
  mesh.material = mat; mesh.isPickable = !!solidAt; mesh.receiveShadows = true;
  if (solidAt) mesh.metadata = { collidableChunk: chunkOf(solidAt) }; // solid near the player, like the building chunks
  tagSurface(mesh, data.colors, "park");
  if (solidAt) mesh.addLODLevel(CONFIG.broadway.drawDistance, null);
  mesh.freezeWorldMatrix();
  return mesh;
}
