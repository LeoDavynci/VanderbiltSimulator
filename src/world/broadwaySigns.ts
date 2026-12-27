// The signs of Lower Broadway: flat boards on the fronts and blades over the sidewalk, all on one texture sheet with a second one for their
// light at night. Descriptions: shared/broadway. Painting: broadwaySignArt.ts.
import { Color3, DynamicTexture, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import type { Lot, Sign } from "../../shared/broadway/kit";
import { hungPose, HUNG_SIGNS } from "../../shared/broadway/landmarks";
import { levelOf } from "../../shared/broadway/slope";
import { nearStrip, STRIPS } from "../../shared/strips";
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
import { loadSignFonts, paintSign } from "./broadwaySignArt";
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
export const lotSigns = (lots: readonly Lot[], footprint: Outline): Placed[] => { const on = signOnLot(footprint); return lots.flatMap((lot) => [...lot.signs.map((s) => on(lot, "front", s)), ...(lot.flank?.signs ?? []).map((s) => on(lot, lot.flank!.at, s))]); };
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
/** Pure: signs onto square sheets, tallest first, each in the first row that still has room for it. Pixels per meter drop a little for the very large ones. */
export function packSigns(signs: readonly Sign[], sheet: number = S.atlas): Slot[] {
  const size = signs.map((s) => { const k = Math.min(s.px ?? S.pxPerM, (s.shape === "curtain" ? S.glassPx : S.largest) / Math.max(s.w, s.h)); return [Math.max(24, Math.round(s.w * k)), Math.max(24, Math.round(s.h * k))] as const; });
  const out: Slot[] = [];
  const rows: { sheet: number; y: number; x: number; h: number }[] = [];
  let y = 0, page = 0;
  for (const i of size.map((_, k) => k).sort((a, b) => size[b]![1] - size[a]![1])) {
    const [w, h] = size[i]!, p = S.pad;
    let row = rows.find((r) => h <= r.h && r.x + w + p <= sheet);
    if (!row) { if (y + h + p > sheet) { page++; y = 0; } row = { sheet: page, y, x: 0, h }; rows.push(row); y += h + p; }
    out[i] = { x: row.x, y: row.y, w, h, sheet: row.sheet };
    row.x += w + p;
  }
  return out;
}

/** Pure: the part of sheet k that holds signs. The texture is cut to it, since most strips fill a few percent of a full sheet. Even, so the half sized night sheet lines up. */
export function sheetSize(slots: readonly Slot[], k: number): readonly [w: number, h: number] {
  const on = slots.filter((s) => s.sheet === k), even = (n: number) => Math.ceil(n / 2) * 2;
  return [even(Math.max(...on.map((s) => s.x + s.w))), even(Math.max(...on.map((s) => s.y + s.h)))];
}

/** The face or faces of a sign as quads, and the box of a blade. */
export function signGeometry(p: Placed, floor: number, slot: Slot, faces: MeshData, bodies: MeshData, [sheetW, sheetH]: readonly [number, number], arms = true): void {
  const { sign, at: [x, z], yaw, m } = p, s = new Sculpt(bodies, [x, floor, z], yaw), y = sign.y;
  const inset = 0.5, u0 = (slot.x + inset) / sheetW, u1 = (slot.x + slot.w - inset) / sheetW, v1 = 1 - (slot.y + inset) / sheetH, v0 = 1 - (slot.y + slot.h - inset) / sheetH;
  const quad = (corners: readonly V[], normal: V): void => { // corners: lower left, lower right, upper right, upper left as read
    const ids = corners.map((c, i) => vert(faces, s.point(c), normal, [i === 0 || i === 3 ? u0 : u1, i < 2 ? v0 : v1]));
    tri(faces, ids[0]!, ids[1]!, ids[2]!, normal); tri(faces, ids[0]!, ids[2]!, ids[3]!, normal);
  };
  const dir = (lx: number, lz: number): V => { const a = s.point([0, 0, 0]), b = s.point([lx, 0, lz]); return [b[0] - a[0], 0, b[2] - a[2]]; };
  const cx = m * sign.x, w = sign.w / 2;
  if (sign.blade === undefined) { const out = (sign.out ?? 0.14) + S.proud, c = ((sign.cant ?? 0) * Math.PI) / 180, ex = w * Math.cos(c), ez = w * Math.sin(c); quad([[cx + ex, y, out + ez], [cx - ex, y, out - ez], [cx - ex, y + sign.h, out - ez], [cx + ex, y + sign.h, out + ez]], dir(-Math.sin(c), Math.cos(c))); return; } // the reader's left is the wall's +x
  const near = sign.blade, far = near + sign.w, t = S.thick / 2, square = !sign.shape || ["board", "marquee", "bigG"].includes(sign.shape);
  if (sign.body) { const [a, b, lo, hi] = sign.body; if (sign.only !== -1) s.box(cx, y + sign.h * lo, near + (sign.w * (a + b)) / 2, S.thick - 0.02, sign.h * (hi - lo), sign.w * (b - a), CONFIG.broadway.tones.ink!); }
  else if (square) s.box(cx, y + 0.01, (near + far) / 2, S.thick - 0.02, sign.h - 0.02, sign.w - 0.02, CONFIG.broadway.tones.ink!);
  else s.box(cx, y + sign.h * 0.4, (near + far) / 2, 0.05, sign.h * 0.3, sign.w * 0.3, CONFIG.broadway.tones.ink!);
  const [lo, hi] = sign.body ? [sign.body[2], sign.body[3]] : [0, 1];
  if (arms) for (const up of [lo + 0.16 * (hi - lo), lo + 0.84 * (hi - lo)]) s.box(cx, y + sign.h * up, far / 2 - sign.w * 0.2, 0.07, 0.07, near + sign.w * 0.6, CONFIG.broadway.tones.ink!); // arms back to the wall
  const e = (square || sign.body ? t : 0.02) + S.proud;
  // a turning sign is seen edge on too, so its picture is repeated through its thickness: cut-outs that read as one solid shape
  if (sign.spin) for (let k = 1; k < S.spinLayers; k++) { const q = -e + (2 * e * k) / S.spinLayers; quad([[cx + q, y, near], [cx + q, y, far], [cx + q, y + sign.h, far], [cx + q, y + sign.h, near]], dir(1, 0)); quad([[cx + q, y, far], [cx + q, y, near], [cx + q, y + sign.h, near], [cx + q, y + sign.h, far]], dir(-1, 0)); }
  if (sign.only !== -1) quad([[cx + e, y, near], [cx + e, y, far], [cx + e, y + sign.h, far], [cx + e, y + sign.h, near]], dir(1, 0));
  if (sign.only !== 1) quad([[cx - e, y, far], [cx - e, y, near], [cx - e, y + sign.h, near], [cx - e, y + sign.h, far]], dir(-1, 0));
}

/** The campus stop's sign at once, and the hundred and more downtown the first time the player gets there: their textures are not small. */
export function loadBroadwaySigns(scene: Scene, groundAt: HeightAt, footprint: Outline, player: () => { x: number; z: number }): System {
  const all = allSigns(footprint);
  const turning: Turning[] = [];
  let ready = false, stop = true, waiting = true;
  void loadSignFonts().finally(() => { ready = true; }); // signs are painted once, so the lettering has to be there first
  const strips = new Set(STRIPS);
  return { runWhilePreparing: true, update: (dt) => {
    for (const q of turning) if (Math.hypot(q.x - player().x, q.z - player().z) < CONFIG.broadway.drawDistance) for (const mesh of q.meshes) mesh.rotation.y += (dt * Math.PI * 2) / q.seconds;
    if (!ready) return;
    if (stop) { stop = false; buildSigns(scene, groundAt, all.filter((p) => !downtown(p.at[0])), S.stopAtlas, "Stop", turning); }
    for (const q of strips) if (nearStrip(q, player(), S.stripReach)) { strips.delete(q); buildSigns(scene, groundAt, lotSigns(q.lots, footprint), q.atlas ?? S.atlas, q.id, turning); break; }
    if (waiting && downtown(player().x)) { waiting = false; buildSigns(scene, groundAt, all.filter((p) => downtown(p.at[0])), S.atlas, "", turning); } } };
}

/** A sign that turns on its middle, with its own meshes. */
interface Turning { x: number; z: number; seconds: number; meshes: Mesh[] }

function buildSigns(scene: Scene, groundAt: HeightAt, placed: readonly Placed[], atlas: number, tag: string, turning: Turning[]): void {
  const iron = new StandardMaterial(`broadwayBlades${tag}`, scene);
  iron.specularColor = new Color3(0.1, 0.1, 0.1);
  const designs = [...new Set(placed.map((p) => p.sign))], packed = packSigns(designs, atlas), slots = placed.map((p) => packed[designs.indexOf(p.sign)]!), painted = new Set<Slot>(), sheets = Math.max(...slots.map((s) => s.sheet)) + 1, bodies = emptyMesh();
  for (let k = 0; k < sheets; k++) {
    const size = sheetSize(packed, k), [width, height] = size;
    const day = new DynamicTexture(`broadwaySigns${tag}${k}`, { width, height }, scene, true), night = new DynamicTexture(`broadwayNeon${tag}${k}`, { width: width / 2, height: height / 2 }, scene, true);
    const a = day.getContext() as unknown as CanvasRenderingContext2D, b = night.getContext() as unknown as CanvasRenderingContext2D, faces = emptyMesh(), spinners: { p: Placed; slot: Slot }[] = [];
    b.fillStyle = "#000"; b.fillRect(0, 0, width, height); b.scale(0.5, 0.5);
    placed.forEach((p, i) => {
      const slot = slots[i]!;
      if (slot.sheet !== k) return;
      if (!painted.has(slot)) for (const [g, dark] of [[a, false], [b, true]] as const) { g.save(); g.beginPath(); g.rect(slot.x, slot.y, slot.w, slot.h); g.clip(); g.translate(slot.x, slot.y); paintSign(g, p.sign, slot.w, slot.h, dark); g.restore(); }
      painted.add(slot);
      if (p.sign.spin) spinners.push({ p, slot }); else signGeometry(p, p.foot(groundAt), slot, faces, bodies, size);
    });
    uploadOnce(day); uploadOnce(night);
    day.hasAlpha = true;
    const mat = new StandardMaterial(`broadwaySigns${tag}${k}`, scene);
    mat.diffuseTexture = day; mat.emissiveTexture = night; mat.specularColor = new Color3(0.08, 0.08, 0.08); mat.metadata = { glow: [1, 1, 1], glowTextureLevel: S.glow };
    show(scene, `broadway_signs_${tag}${k}`, faces, mat);
    for (const { p, slot } of spinners) turning.push(spinner(scene, p, p.foot(groundAt), slot, size, mat, iron, bodies));
  }
  show(scene, `broadway_blades${tag}`, bodies, iron);
}

/** The turning part of a sign round its own middle, and the bracket that holds it top and bottom, which stays put with the other blades. */
function spinner(scene: Scene, p: Placed, floor: number, slot: Slot, size: readonly [number, number], mat: StandardMaterial, iron: StandardMaterial, bodies: MeshData): Turning {
  const { sign } = p, s = new Sculpt(bodies, [p.at[0], floor, p.at[1]], p.yaw), mid = sign.blade! + sign.w / 2, cx = p.m * sign.x, ink = CONFIG.broadway.tones.ink!;
  for (const y of [sign.y - 0.12, sign.y + sign.h + 0.04]) s.box(cx, y, mid / 2, 0.08, 0.08, mid, ink);
  s.box(cx, sign.y - 0.12, mid, 0.09, sign.h + 0.24, 0.09, ink);
  const face = emptyMesh(), body = emptyMesh(), [x, , z] = s.point([cx, 0, mid]);
  signGeometry({ ...p, at: [0, 0], yaw: p.yaw, m: 1, sign: { ...sign, x: 0, y: 0, blade: -sign.w / 2 } }, 0, slot, face, body, size, false);
  const meshes = [show(scene, `broadway_turning_${sign.lines[0]}`, face, mat), show(scene, `broadway_turning_body_${sign.lines[0]}`, body, iron)].filter((q): q is Mesh => q !== null);
  for (const mesh of meshes) { mesh.unfreezeWorldMatrix(); mesh.position.set(x, floor + sign.y, z); }
  return { x, z, seconds: sign.spin!, meshes };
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
