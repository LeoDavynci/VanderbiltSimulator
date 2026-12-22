import { uploadOnce } from "../core/gpuMemory";
import { DynamicTexture, Mesh, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { FSAE_POD, FSAE_TUB, tubSide } from "./fsaeMesh";

// Lettering and stickers for the FSAE car, after the team photos: the school name in white serif capitals along both sides of the nose
// with the car's nickname under it, the number roundel on both side panels and the nose, a row of plain sponsor style stickers, and white
// lettering on the tire sidewalls. Drawn once into one canvas atlas, laid on thin quads just off the body: one draw call for the car's
// decals and one for the four tires'. The sticker art is made up shapes: no real brand marks.

const F = CONFIG.fsae;
const W = 1024, H = 512;
type Rect = readonly [number, number, number, number]; // x, y, width, height in atlas pixels
const NAME: Rect = [0, 0, 1024, 120], NICK: Rect = [0, 128, 512, 48], ROUNDEL: Rect = [512, 128, 128, 128], TIRE: Rect = [0, 192, 512, 56];
const STICKERS: readonly Rect[] = [[640, 128, 128, 64], [768, 128, 128, 64], [896, 128, 128, 64], [640, 192, 128, 64], [768, 192, 128, 64], [896, 192, 128, 64]];

function paintAtlas(scene: Scene): DynamicTexture {
  const tex = new DynamicTexture("fsaeDecalAtlas", { width: W, height: H }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.clearRect(0, 0, W, H);
  const text = (r: Rect, s: string, font: string, color: string, spacing = 0): void => {
    c.save();
    c.font = font; c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle";
    if ("letterSpacing" in c) (c as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
    const m = c.measureText(s), k = Math.min(1, (r[2] * 0.96) / m.width);
    c.translate(r[0] + r[2] / 2, r[1] + r[3] / 2); c.scale(k, 1);
    c.fillText(s, 0, 0);
    c.restore();
  };
  text(NAME, F.decals.name, "bold 104px Georgia, 'Times New Roman', 'DejaVu Serif', serif", "#f4f4f0", 6);
  text(NICK, F.decals.nickname, "bold 40px Arial, 'DejaVu Sans', sans-serif", "#f4f4f0", 3);
  // Number roundel: white disc, black numerals.
  const [rx, ry, rw] = ROUNDEL;
  c.fillStyle = "#f4f4f0"; c.beginPath(); c.arc(rx + rw / 2, ry + rw / 2, rw / 2 - 2, 0, Math.PI * 2); c.fill();
  text([rx, ry + 6, rw, rw], F.decals.number, "bold 76px Arial, 'DejaVu Sans', sans-serif", "#111");
  text(TIRE, F.decals.tire, "bold 44px Arial, 'DejaVu Sans', sans-serif", "#e8e8e4", 10);
  // Sponsor style stickers: plain shapes in the colors of the photos, nothing readable.
  const art: ((x: number, y: number, w: number, h: number) => void)[] = [
    (x, y, w, h) => { c.fillStyle = "#f2f2ee"; c.fillRect(x, y, w, h); c.fillStyle = "#b8202a"; c.fillRect(x + 8, y + h * 0.35, w - 16, h * 0.3); },
    (x, y, w, h) => { c.fillStyle = "#1c1c1c"; c.fillRect(x, y, w, h); c.strokeStyle = "#d9a441"; c.lineWidth = 6; c.strokeRect(x + 6, y + 6, w - 12, h - 12); c.fillStyle = "#d9a441"; c.beginPath(); c.arc(x + w / 2, y + h / 2, h * 0.22, 0, Math.PI * 2); c.fill(); },
    (x, y, w, h) => { c.fillStyle = "#f2f2ee"; c.fillRect(x, y, w, h); c.fillStyle = "#1f4fa8"; c.beginPath(); c.moveTo(x + 10, y + h - 10); c.lineTo(x + w / 2, y + 10); c.lineTo(x + w - 10, y + h - 10); c.fill(); },
    (x, y, w, h) => { c.fillStyle = "#e3b23c"; c.fillRect(x, y, w, h); c.fillStyle = "#222"; for (let i = 0; i < 3; i++) c.fillRect(x + 12, y + 12 + i * 15, w - 24, 7); },
    (x, y, w, h) => { c.fillStyle = "#202a5c"; c.fillRect(x, y, w, h); c.fillStyle = "#f2f2ee"; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * 0.36, h * 0.28, 0, 0, Math.PI * 2); c.fill(); },
    (x, y, w, h) => { c.fillStyle = "#f2f2ee"; c.fillRect(x, y, w, h); c.fillStyle = "#2a2a2a"; c.beginPath(); c.moveTo(x + 14, y + h - 12); c.quadraticCurveTo(x + w / 2, y - 6, x + w - 14, y + h - 12); c.lineWidth = 9; c.strokeStyle = "#2a2a2a"; c.stroke(); },
  ];
  STICKERS.forEach((r, i) => art[i]!(r[0] + 4, r[1] + 4, r[2] - 8, r[3] - 8));
  uploadOnce(tex);
  tex.hasAlpha = true;
  return tex;
}

/** Quad builder: corners in order bottom-left, bottom-right, top-right, top-left as seen from where it is read, with an atlas rect. */
class Quads {
  pos: number[] = []; uv: number[] = []; idx: number[] = [];
  add(bl: readonly number[], br: readonly number[], tr: readonly number[], tl: readonly number[], r: Rect): void {
    const n = this.pos.length / 3, u0 = r[0] / W, u1 = (r[0] + r[2]) / W, v0 = 1 - (r[1] + r[3]) / H, v1 = 1 - r[1] / H;
    this.pos.push(...bl, ...br, ...tr, ...tl);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  toMesh(name: string, scene: Scene, mat: StandardMaterial): Mesh {
    const m = new Mesh(name, scene), d = new VertexData(), normals: number[] = [];
    d.positions = this.pos; d.indices = this.idx; d.uvs = this.uv;
    VertexData.ComputeNormals(this.pos, this.idx, normals);
    d.normals = normals;
    d.applyToMesh(m);
    m.material = mat; m.isPickable = false; m.isVisible = false; // only instances draw
    return m;
  }
}

const OFF = 0.004; // decals float this far off the paint

/** A strip along a tub side (s = 1 right, -1 left) from z0 to z1 (front to back), between heights given as shares of the flat side. */
function sideStrip(q: Quads, s: 1 | -1, zFront: number, zBack: number, lo: number, hi: number, r: Rect): void {
  const at = (z: number, t: number): number[] => { const d = tubSide(z), y0 = d.yb + 0.03, y1 = d.yt - Math.min(0.05, d.hw * 0.35); return [s * (d.hw + OFF), y0 + (y1 - y0) * t, z]; };
  // The side bends at each tub section, so split the strip there to keep it on the paint.
  const cuts = [zFront, ...FSAE_TUB.map(([z]) => z).filter((z) => z < zFront && z > zBack), zBack];
  for (let i = 1; i < cuts.length; i++) {
    const z0 = cuts[i - 1]!, z1 = cuts[i]!, k0 = (zFront - z0) / (zFront - zBack), k1 = (zFront - z1) / (zFront - zBack);
    // Read from outside: on the right side the text runs back to front, on the left front to back.
    const [u0, u1] = s > 0 ? [1 - k1, 1 - k0] : [k0, k1], [a, b] = s > 0 ? [z1, z0] : [z0, z1];
    const part: Rect = [r[0] + r[2] * u0, r[1], r[2] * (u1 - u0), r[3]];
    q.add(at(a, lo), at(b, lo), at(b, hi), at(a, hi), part);
  }
}

/** A flat rect on a side panel's outer face, centered at (z, y), w along z and h tall. */
function podPatch(q: Quads, s: 1 | -1, z: number, y: number, w: number, h: number, r: Rect): void {
  const x = s * (FSAE_POD.x + OFF), a = z - (s * w) / 2, b = z + (s * w) / 2;
  q.add([x, y - h / 2, a], [x, y - h / 2, b], [x, y + h / 2, b], [x, y + h / 2, a], r);
}

function bodyQuads(): Quads {
  const q = new Quads();
  for (const s of [1, -1] as const) {
    sideStrip(q, s, 1.38, 0.42, 0.66, 0.97, NAME); // high on the nose, over the front wheel
    sideStrip(q, s, 1.36, 1.04, 0.44, 0.6, NICK);
    sideStrip(q, s, 1.37, 1.19, 0.08, 0.36, STICKERS[2]!);
    podPatch(q, s, -0.2, 0.25, 0.27, 0.27, ROUNDEL);
    podPatch(q, s, 0.06, 0.33, 0.13, 0.065, STICKERS[0]!);
    podPatch(q, s, 0.06, 0.25, 0.13, 0.065, STICKERS[1]!);
    podPatch(q, s, 0.06, 0.17, 0.13, 0.065, STICKERS[3]!);
    podPatch(q, s, -0.44, 0.33, 0.12, 0.06, STICKERS[4]!);
  }
  // Roundel on the nose top near the tip, read from in front; two stickers on the nose top ahead of the cockpit.
  const top = (z: number): number => tubSide(z).yt + OFF, d = 0.11;
  q.add([d, top(1.33), 1.33], [-d, top(1.33), 1.33], [-d, top(1.1), 1.1], [d, top(1.1), 1.1], ROUNDEL); // up the page is back along the car
  for (const [x, r] of [[-0.07, STICKERS[5]!], [0.07, STICKERS[4]!]] as const) // read from the seat
    q.add([x - 0.05, top(0.62), 0.62], [x + 0.05, top(0.62), 0.62], [x + 0.05, top(0.78), 0.78], [x - 0.05, top(0.78), 0.78], r);
  return q;
}

/** Tire lettering on the outer sidewall, twice round, for a wheel whose hub faces +x. */
function tireQuads(): Quads {
  const q = new Quads(), R = F.wheelR, x = 0.107, r0 = R * 0.75, r1 = R * 0.95, half = 0.1;
  q.add([x, r0, -half], [x, r0, half], [x, r1, half], [x, r1, -half], TIRE); // across the top, read upright from outside
  q.add([x, -r0, half], [x, -r0, -half], [x, -r1, -half], [x, -r1, half], TIRE); // across the bottom, upside down like the real thing
  return q;
}

export function buildFsaeDecals(scene: Scene): { body: Mesh; tire: Mesh } {
  const mat = new StandardMaterial("fsaeDecals", scene);
  mat.diffuseTexture = paintAtlas(scene);
  mat.useAlphaFromDiffuseTexture = true;
  mat.specularColor.set(0, 0, 0);
  mat.backFaceCulling = false;
  mat.zOffset = -2;
  return { body: bodyQuads().toMesh("fsaeDecalBody", scene, mat), tire: tireQuads().toMesh("fsaeDecalTire", scene, mat) };
}
