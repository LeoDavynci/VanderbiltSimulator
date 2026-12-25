import { DynamicTexture, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { uploadOnce } from "../core/gpuMemory";
import type { V } from "./meshGeo";

// The K1 Speed kart's livery after the photos: white and silver panels with two red stripes on the nose, a red slash on the pods, scuffed
// bumpers. All of it is drawn once into one atlas and laid just off the plastic described in kartMesh.ts, so every kart shares one draw call.
// The race number is its own mesh, one per number. Lettering is plain text in a heavy font: no logo art.

const K = CONFIG.kartModel;
const W = 2048, H = 1024;
type Rect = readonly [number, number, number, number]; // x, y, width, height in atlas pixels
/** A piece of the kart's skin as someone reading it sees it: u 0 to 1 left to right, v 0 to 1 top to bottom. */
export type Skin = (u: number, v: number) => V;
/** The skins the livery is laid on. Pairs are right side (+x) first. rear runs from the top of the engine cover down its back. */
export interface KartSkins { nose: Skin; pod: readonly Skin[]; podRear: readonly Skin[]; shell: readonly Skin[]; badge: Skin; front: Skin; back: Skin; side: readonly Skin[]; rear: Skin; headrest: Skin; floor: readonly Skin[] }

const NOSE: Rect = [0, 0, 512, 1024], POD: readonly Rect[] = [[512, 0, 768, 448], [1280, 0, 768, 448]], FRONT: Rect = [512, 448, 1536, 128], SIDE: Rect = [512, 576, 1536, 128];
const SHELL: readonly Rect[] = [[512, 704, 512, 192], [1024, 704, 512, 192]], BADGE: Rect = [1536, 704, 192, 192], REAR: Rect = [1728, 704, 320, 320];
const HEAD: Rect = [512, 896, 512, 128], CHEVRON: readonly Rect[] = [[1024, 896, 128, 128], [1152, 896, 128, 128]], FLOOR: readonly Rect[] = [[1280, 896, 128, 128], [1408, 896, 128, 128]];
const PLASTIC = "#18181a", WHITE = "#f1f1ef", SILVER = "#a9abb2", RED = "#d81f2a", INK = "#141416";
const FONT = "'Arial Black', Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";

type Ctx = CanvasRenderingContext2D;
type Points = readonly (readonly [number, number])[];

/** Runs draw in a rect's own space, 0 to 1 both ways, clipped to it. */
function within(c: Ctx, r: Rect, draw: () => void): void {
  c.save();
  c.beginPath(); c.rect(...r); c.clip();
  c.translate(r[0], r[1]); c.scale(r[2], r[3]);
  draw();
  c.restore();
}
function shape(c: Ctx, color: string, pts: Points): void {
  c.fillStyle = color; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill();
}
const flip = (pts: Points): Points => pts.map(([x, y]) => [1 - x, y] as const);

/** The mark in red and the word in ink, slanted, w by h around (x, y) in canvas pixels and turned by turn radians. */
function lettering(c: Ctx, x: number, y: number, w: number, h: number, turn: number, word = INK, plate?: string): void {
  const { mark, word: rest } = K.decals;
  c.save();
  c.translate(x, y); c.rotate(turn);
  if (plate) { c.fillStyle = plate; c.fillRect(-w * 0.56, -h * 0.75, w * 1.12, h * 1.5); }
  c.font = `italic 900 100px ${FONT}`; c.textBaseline = "middle"; c.textAlign = "left"; c.lineJoin = "round";
  const a = c.measureText(mark).width, gap = 10, all = a + gap + c.measureText(rest).width;
  c.scale(w / all, h / 74); // capitals are about 74 of the 100 pixels tall
  for (const [s, at, color] of [[mark, -all / 2, RED], [rest, -all / 2 + a + gap, word]] as const) {
    c.fillStyle = c.strokeStyle = color; c.lineWidth = 7;
    c.fillText(s, at, 4); c.strokeText(s, at, 4);
  }
  c.restore();
}

function noseArt(c: Ctx): void {
  const [, , w, h] = NOSE;
  within(c, NOSE, () => {
    c.fillStyle = SILVER; c.fillRect(0, 0, 1, 1);
    shape(c, WHITE, [[0, 0], [1, 0], [1, 0.285], [0.72, 0.3], [0.5, 0.303], [0.28, 0.3], [0, 0.285]]); // the number panel
    const stripe: Points = [[0.2, 0.315], [0.4, 0.33], [0.41, 1], [0.21, 1], [0.27, 0.36]];
    const panel: Points = [[0.03, 0.35], [0.21, 0.362], [0.225, 0.42], [0.165, 1], [0.03, 1]];
    for (const m of [(p: Points) => p, flip]) { shape(c, RED, m(stripe)); shape(c, WHITE, m(panel)); }
    shape(c, INK, [[0.27, 0], [0.73, 0], [0.66, 0.045], [0.34, 0.045]]);
    c.fillStyle = PLASTIC;
    c.fillRect(0, 0, 0.012, 1); c.fillRect(0.988, 0, 0.012, 1);
  });
  lettering(c, w * 0.5, h * 0.021, 130, 24, 0, WHITE);
  lettering(c, w * 0.11, h * 0.56, 210, 40, Math.PI / 2);
  lettering(c, w * 0.89, h * 0.56, 210, 40, -Math.PI / 2);
}

/** A pod's top. Drawn for the left side, read from outside: x runs front to back and y from the seat outward. The right side is mirrored, its lettering not. */
function podArt(c: Ctx, r: Rect, mirrored: boolean): void {
  const m = mirrored ? flip : (p: Points): Points => p;
  within(c, r, () => {
    c.fillStyle = PLASTIC; c.fillRect(0, 0, 1, 1);
    shape(c, SILVER, m([[0.02, 0.05], [0.9, 0.05], [0.95, 0.12], [0.95, 0.34], [0.6, 0.38], [0.02, 0.62]]));
    shape(c, INK, m([[0.55, 0.05], [0.72, 0.05], [0.3, 0.3], [0.02, 0.5], [0.02, 0.36]]));
    shape(c, RED, m([[0.05, 0.63], [0.45, 0.4], [0.95, 0.24], [0.95, 0.36], [0.5, 0.46]]));
    shape(c, INK, m([[0.05, 0.63], [0.5, 0.46], [0.95, 0.36], [0.95, 0.46], [0.55, 0.52]]));
    shape(c, WHITE, m([[0.02, 0.66], [0.3, 0.6], [0.6, 0.535], [0.88, 0.49], [0.95, 0.6], [0.95, 0.88], [0.9, 0.96], [0.02, 0.96]]));
  });
  lettering(c, r[0] + r[2] * 0.5, r[1] + r[3] * 0.765, r[2] * 0.52, r[3] * 0.2, 0);
}

function shellArt(c: Ctx, r: Rect, mirrored: boolean): void { // x runs from the kart's middle outward
  const m = mirrored ? flip : (p: Points): Points => p;
  within(c, r, () => {
    c.fillStyle = PLASTIC; c.fillRect(0, 0, 1, 1);
    shape(c, WHITE, m([[0.03, 0.03], [0.2, 0.03], [0.32, 0.8], [0.03, 0.8]]));
    shape(c, WHITE, m([[0.27, 0.03], [0.62, 0.03], [0.7, 0.8], [0.38, 0.8]]));
    shape(c, WHITE, m([[0.67, 0.03], [0.98, 0.03], [0.98, 0.8], [0.75, 0.8]]));
    shape(c, INK, m([[0.1, 0.66], [0.9, 0.6], [0.96, 0.8], [0.1, 0.8]])); // the glossy black below, seen through the bumper's windows
    shape(c, RED, m([[0.2, 0.03], [0.225, 0.03], [0.7, 0.42], [0.98, 0.52], [0.98, 0.58], [0.68, 0.5]]));
  });
}

function badgeArt(c: Ctx): void {
  const [x, y, w, h] = BADGE;
  within(c, BADGE, () => {
    c.fillStyle = WHITE; c.fillRect(0, 0, 1, 1);
    c.fillStyle = RED; c.fillRect(0.26, 0, 0.18, 0.72); c.fillRect(0.56, 0, 0.18, 0.72);
    c.fillStyle = INK; c.fillRect(0.44, 0, 0.12, 0.72);
    shape(c, RED, [[0, 0.78], [1, 0.78], [1, 0.84], [0, 0.84]]);
  });
  lettering(c, x + w / 2, y + h * 0.33, w * 0.62, h * 0.17, 0, INK, WHITE);
}

/** Black plastic that has met a lot of barriers: pale streaks along it, bolts in pairs. The same every time. */
function scuffArt(c: Ctx, r: Rect, bolts: readonly number[], seams: readonly number[], corners: boolean): void {
  let seed = r[1];
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const [x, y, w, h] = r;
  c.save(); c.beginPath(); c.rect(...r); c.clip();
  c.fillStyle = PLASTIC; c.fillRect(...r);
  for (let i = 0; i < 70; i++) { // each knock is a bunch of fine streaks along the bumper
    const at = rnd(), edge = Math.abs(at - 0.5) * 2, high = rnd() * h, reach = 30 + rnd() * 110;
    if (rnd() > (corners ? 0.25 + 0.75 * edge : 1 - edge)) continue;
    for (let k = 0; k < 16; k++) {
      const len = reach * (0.2 + rnd() * 0.8), grey = Math.round(100 + rnd() * 100);
      c.fillStyle = `rgba(${grey},${grey},${grey + 6},${(0.05 + rnd() * 0.22).toFixed(2)})`;
      c.beginPath(); c.ellipse(x + at * w + (rnd() - 0.5) * reach, y + high + (rnd() - 0.5) * 34, len / 2, 0.6 + rnd() * 1.6, 0, 0, Math.PI * 2); c.fill();
    }
  }
  c.fillStyle = "#050506";
  for (const s of seams) c.fillRect(x + s * w - 1, y, 3, h);
  for (const b of bolts) for (const v of [0.28, 0.72]) {
    c.fillStyle = "#2c2c2f"; c.beginPath(); c.arc(x + b * w, y + v * h, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#6a6a6e"; c.beginPath(); c.arc(x + b * w, y + v * h, 4, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function rearArt(c: Ctx): void {
  const [x, y, w] = REAR;
  within(c, REAR, () => {
    c.fillStyle = PLASTIC; c.fillRect(0, 0, 1, 1);
    shape(c, WHITE, [[0.22, 0.02], [0.78, 0.02], [0.86, 0.2], [0.14, 0.2]]);
    c.fillStyle = RED; c.fillRect(0.4, 0.02, 0.07, 0.18); c.fillRect(0.53, 0.02, 0.07, 0.18);
    c.fillStyle = "#050506";
    for (let i = 0; i < 3; i++) { c.fillRect(0.03, 0.3 + i * 0.05, 0.2, 0.022); c.fillRect(0.77, 0.3 + i * 0.05, 0.2, 0.022); } // louvers
    shape(c, SILVER, [[0.05, 0.46], [0.95, 0.46], [0.83, 0.56], [0.7, 0.98], [0.3, 0.98], [0.17, 0.56]]);
    shape(c, WHITE, [[0.2, 0.48], [0.8, 0.48], [0.77, 0.56], [0.67, 0.89], [0.33, 0.89], [0.23, 0.56]]);
    c.fillStyle = RED; c.fillRect(0.395, 0.92, 0.07, 0.06); c.fillRect(0.535, 0.92, 0.07, 0.06);
  });
  lettering(c, x + w / 2, y + 112, w * 0.46, 26, 0, WHITE);
}

function paintAtlas(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("kartDecalAtlas", { width: W, height: H }, scene, true), c = tex.getContext() as Ctx;
  c.fillStyle = PLASTIC; c.fillRect(0, 0, W, H);
  noseArt(c);
  podArt(c, POD[0]!, true); podArt(c, POD[1]!, false);
  scuffArt(c, FRONT, [0.09, 0.15, 0.4, 0.6, 0.85, 0.91], [0.12, 0.88], true);
  scuffArt(c, SIDE, [0.08, 0.3, 0.55, 0.8], [], false); // the corners of the front take most of the hits
  shellArt(c, SHELL[0]!, true); shellArt(c, SHELL[1]!, false);
  badgeArt(c); rearArt(c);
  lettering(c, HEAD[0] + HEAD[2] / 2, HEAD[1] + HEAD[3] / 2, 330, 70, 0, WHITE);
  CHEVRON.forEach((r, i) => within(c, r, () => {
    const m = i ? (p: Points): Points => p : flip;
    shape(c, WHITE, m([[0.12, 0.05], [0.42, 0.05], [0.62, 0.8], [0.32, 0.8]]));
    shape(c, SILVER, m([[0.55, 0.05], [0.7, 0.05], [0.9, 0.8], [0.75, 0.8]]));
  }));
  FLOOR.forEach((r, i) => {
    within(c, r, () => { for (let k = -1; k < 5; k++) shape(c, i ? RED : "#138a3c", [[k * 0.25, 0.8], [k * 0.25 + 0.12, 0.8], [k * 0.25 + 0.32, 0.2], [k * 0.25 + 0.2, 0.2]]); });
    c.font = `900 40px ${FONT}`; c.fillStyle = WHITE; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(i ? "STOP" : "GO", r[0] + 64, r[1] + 66, 104);
  });
  tex.anisotropicFilteringLevel = 8;
  uploadOnce(tex);
  return tex;
}

/** Lays rects of a texture over skins, as one mesh. */
class Patches {
  private pos: number[] = []; private uv: number[] = []; private idx: number[] = [];
  constructor(private readonly w: number, private readonly h: number) {}
  add(skin: Skin, nu: number, nv: number, r: Rect): void {
    const n = this.pos.length / 3, inset = 1.5; // pixels, so the neighbor in the atlas does not bleed in
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      this.pos.push(...skin(u, v));
      this.uv.push((r[0] + inset + u * (r[2] - 2 * inset)) / this.w, 1 - (r[1] + inset + v * (r[3] - 2 * inset)) / this.h);
      if (i < nu && j < nv) { const a = n + j * (nu + 1) + i, b = a + nu + 1; this.idx.push(b, b + 1, a + 1, b, a + 1, a); }
    }
  }
  toMesh(name: string, scene: Scene, mat: StandardMaterial): Mesh {
    const m = new Mesh(name, scene), d = new VertexData(), normals: number[] = [];
    d.positions = this.pos; d.indices = this.idx; d.uvs = this.uv;
    VertexData.ComputeNormals(this.pos, this.idx, normals);
    d.normals = normals;
    d.applyToMesh(m);
    m.material = mat; m.isPickable = false; m.checkCollisions = false; m.isVisible = false; // only instances draw
    return m;
  }
}

function decalMaterial(scene: Scene, name: string, tex: DynamicTexture): StandardMaterial {
  const mat = new StandardMaterial(name, scene);
  mat.diffuseTexture = tex;
  mat.specularColor.set(K.gloss / 2, K.gloss / 2, K.gloss / 2); // or the white panels burn out
  mat.specularPower = K.glossPower;
  mat.zOffset = -2;
  return mat;
}

export function buildKartDecals(scene: Scene, skins: KartSkins): Mesh {
  const p = new Patches(W, H);
  p.add(skins.nose, 6, 14, NOSE);
  skins.pod.forEach((s, i) => p.add(s, 8, 4, POD[i]!));
  skins.podRear.forEach((s, i) => p.add(s, 1, 1, CHEVRON[i]!));
  skins.shell.forEach((s, i) => p.add(s, 5, 5, SHELL[i]!));
  p.add(skins.badge, 1, 2, BADGE);
  p.add(skins.front, 14, 1, FRONT);
  p.add(skins.back, 7, 1, FRONT);
  skins.side.forEach((s) => p.add(s, 8, 1, SIDE));
  p.add(skins.rear, 4, 8, REAR);
  p.add(skins.headrest, 1, 1, HEAD);
  skins.floor.forEach((s, i) => p.add(s, 1, 1, FLOOR[i]!));
  return p.toMesh("kartDecals", scene, decalMaterial(scene, "kartDecals", paintAtlas(scene)));
}

/** The race number on the nose and, smaller, on the back. One mesh and texture per number, shared by every kart that wears it. */
export function buildKartNumber(scene: Scene, number: number, at: readonly Skin[]): Mesh {
  const w = 256, h = 128, tex = new DynamicTexture(`kartNumber${number}`, { width: w, height: h }, scene, true), c = tex.getContext() as Ctx;
  c.clearRect(0, 0, w, h);
  c.font = `italic 900 100px ${FONT}`; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  c.fillStyle = c.strokeStyle = INK; c.lineWidth = 9;
  const s = String(number), wide = c.measureText(s).width, k = Math.min(1.75, (w * 0.9) / (wide + 9)); // stretched wide like the real numerals
  c.translate(w / 2, 104); c.scale(k, 1.12);
  c.fillText(s, -wide / 2 - 2, 0); c.strokeText(s, -wide / 2 - 2, 0);
  tex.anisotropicFilteringLevel = 8;
  uploadOnce(tex);
  tex.hasAlpha = true;
  const mat = decalMaterial(scene, `kartNumber${number}`, tex), p = new Patches(w, h);
  mat.useAlphaFromDiffuseTexture = true;
  mat.zOffset = -4;
  for (const skin of at) p.add(skin, 4, 3, [0, 0, w, h]);
  return p.toMesh(`kartNumber${number}`, scene, mat);
}
