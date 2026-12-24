// Puts a look together from the realistic body parts: build, heritage and face shape, clothes, hair and accessories, as one set of vertex
// arrays for a skinned mesh. Hyper style only. The parts come from public/assets/people/people.bin (tools/build/people.ts).
import { CONFIG } from "../core/config";
import { BAG_COLORS, BAGS, BOTTOM_COLORS, BOTTOMS, BUILDS, CLOTH_COLORS, EYE_COLORS, GLASSES, HAIR_COLORS, HAIR_STYLES, HATS, SHOE_COLORS, SHOES, SKIN_TONES, TOPS, type Look, type RGB } from "./character";
import { jointIndex, KIND, parsePeople, SLOTS, UNIT, UV_UNIT, type BodySet, type PeopleData, type Piece, type Slot } from "./realBodyData";

let people: PeopleData | null = null;
export const realPeople = (): PeopleData | null => people;
export function setRealPeople(data: PeopleData | null): void { people = data; }
export async function loadRealPeople(url = "/assets/people/people.bin"): Promise<void> {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
  people = parsePeople(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}

/** One thing to draw: a piece, and the color its "main" and "trim" vertices take. */
export interface Worn { name: string; main: RGB; hides?: string }
const FRAME: RGB = [0.07, 0.07, 0.08];
export const setOf = (l: Look): BodySet => people![l.female ? "female" : "male"];

/** What a look wears, by piece name. */
export function wornBy(l: Look): Worn[] {
  const top = TOPS[l.top]!.id, bottom = BOTTOMS[l.bottom]!.id, style = HAIR_STYLES[l.hairStyle]!.id, hat = HATS[l.hat]!.id, bag = BAGS[l.bag]!.id, glasses = GLASSES[l.glasses]!.id;
  const skin = SKIN_TONES[l.skin]!, cloth = CLOTH_COLORS[l.cloth]!, legs = BOTTOM_COLORS[l.bottomColor]!, hair = HAIR_COLORS[l.hair]!, out: Worn[] = [];
  const add = (name: string, main: RGB): void => { out.push({ name, main }); };
  for (const n of ["body", "eyeL", "eyeR", "teethUp", "teethLow", "tongue", `brow${l.brows}`, "lashes"]) add(n, skin);
  add(top, cloth); add(bottom, legs); add(SHOES[l.shoes]!.id, SHOE_COLORS[l.shoeColor]!);
  if (bottom === "skirt") add("slip", legs);
  if (top === "hoodie") add("hood", cloth);
  if (setOf(l).pieces[style]) add(style, hair);
  if (hat !== "none") add(hat, CLOTH_COLORS[l.hatColor]!);
  if (bag !== "none") add(bag, BAG_COLORS[l.bagColor]!);
  if (glasses !== "none") add(`glasses.${glasses}`, FRAME);
  if (l.scarf) add("scarf", CLOTH_COLORS[l.scarfColor]!);
  if (l.headphones) add("headphones", FRAME);
  if (l.cup) add("cup", cloth);
  return out;
}

const FIXED: Partial<Record<Slot, RGB>> = { white: [0.9, 0.89, 0.86], dark: [0.06, 0.06, 0.065], gum: [0.62, 0.3, 0.3], rubber: [0.3, 0.29, 0.28], metal: [0.62, 0.62, 0.64], trim: [0.16, 0.16, 0.18], lens: [0.03, 0.03, 0.035], sock: [0.86, 0.86, 0.85], brass: [0.6, 0.48, 0.25], tan: [0.55, 0.38, 0.24] };
export function slotTint(slot: Slot, l: Look, main: RGB): RGB {
  if (slot === "skin") return SKIN_TONES[l.skin]!;
  if (slot === "hair") return HAIR_COLORS[l.hair]!;
  if (slot === "eye") return EYE_COLORS[l.eyeColor]!;
  return FIXED[slot] ?? main;
}

const bit = (a: ArrayLike<number> | undefined, i: number): boolean => !!a && (a[i >> 3]! >> (i & 7) & 1) === 1;
/** The points of a piece for this build, in meters, without what the head's shape adds. */
function points(p: Piece, build: string): Float32Array {
  const pos = p.a["pos"]!, d = p.a[build], out = new Float32Array(pos.length);
  for (let i = 0; i < out.length; i++) out[i] = (pos[i]! + (d ? d[i]! : 0)) / UNIT;
  return out;
}
/** Area weighted normals on welded points. The same winding as Babylon's own. */
export function pointNormals(pos: Float32Array, index: ArrayLike<number>, src: ArrayLike<number>): Float32Array {
  const n = new Float32Array(pos.length);
  for (let t = 0; t < index.length; t += 3) {
    const a = src[index[t]!]! * 3, b = src[index[t + 1]!]! * 3, c = src[index[t + 2]!]! * 3;
    const ux = pos[a]! - pos[b]!, uy = pos[a + 1]! - pos[b + 1]!, uz = pos[a + 2]! - pos[b + 2]!, vx = pos[c]! - pos[b]!, vy = pos[c + 1]! - pos[b + 1]!, vz = pos[c + 2]! - pos[b + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a]! += x; n[a + 1]! += y; n[a + 2]! += z; n[b]! += x; n[b + 1]! += y; n[b + 2]! += z; n[c]! += x; n[c + 1]! += y; n[c + 2]! += z;
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!) || 1; n[i]! /= l; n[i + 1]! /= l; n[i + 2]! /= l; }
  return n;
}

const [HAT_ROWS, HAT_COLS] = [20, 32]; // tools/build/wear.ts HAT_GRID
/** Tucks hair under a hat: points farther from the head's middle than the hat move just inside it. */
export function tuck(pos: Float32Array, shell: ArrayLike<number>, c: readonly number[], gap = 0.004): void {
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i]! - c[0]!, y = pos[i + 1]! - c[1]!, z = pos[i + 2]! - c[2]!, r = Math.hypot(x, y, z), up = Math.acos(y / r), az = (Math.atan2(x, z) / (Math.PI * 2) + 1) % 1;
    const row = Math.min(HAT_ROWS - 1, Math.floor((up / (Math.PI * 0.75)) * HAT_ROWS)), limit = shell[row * HAT_COLS + Math.min(HAT_COLS - 1, Math.floor(az * HAT_COLS))]! / UNIT - gap;
    if (limit > 0 && r > limit) { const k = limit / r; pos[i] = c[0]! + x * k; pos[i + 1] = c[1]! + y * k; pos[i + 2] = c[2]! + z * k; }
  }
}

/** Vertex arrays of a whole person, standing at rest in the avatar's root space. wear: u, v, texture layer, kind (see world/personLook.ts). */
export interface PersonMesh { positions: Float32Array; normals: Float32Array; colors: Float32Array; wear: Float32Array; joints: Float32Array; weights: Float32Array; indices: Uint32Array }

const F = CONFIG.hyper.people.fur;
const BEARDS = ["mustache", "goatee", "beard"] as const;

export function composePerson(l: Look): PersonMesh {
  const set = setOf(l), build = BUILDS[l.build]!.id, body = set.pieces["body"]!, worn = wornBy(l), hat = HATS[l.hat]!.id;
  const skin = SKIN_TONES[l.skin]!, dark = Math.min(0.99, Math.max(0, (0.62 - (0.3 * skin[0] + 0.59 * skin[1] + 0.11 * skin[2])) / 0.36));
  const base = Float32Array.from(body.a["pos"]!, (v) => v / UNIT), full = points(body, build);
  const head = body.a["head"]!, heritage = body.a["heritage"]!, faces = body.a["faces"]!, h0 = l.heritage * head.length * 3, f0 = (l.faceShape - 1) * head.length * 3;
  for (let i = 0; i < head.length; i++) for (let k = 0; k < 3; k++) full[head[i]! * 3 + k]! += (heritage[h0 + i * 3 + k]! + (l.faceShape ? faces[f0 + i * 3 + k]! : 0)) / UNIT;

  const P: number[] = [], N: number[] = [], C: number[] = [], W: number[] = [], J: number[] = [], G: number[] = [], I: number[] = [];
  const hidden = (piece: string, t: number): boolean => worn.some((w) => { const a = set.pieces[w.name]!.a; return bit(a[piece === "body" ? "hideBody" : `hide_${piece}`], t); });
  const shell = hat !== "none" ? set.pieces[hat]!.a["shell"] : undefined, middle = [0, set.joints["eyeL"]![1] + 0.03, 0];
  if (shell) { const top = set.pieces[hat]!.a["pos"]!; let lo = Infinity, hi = -Infinity; for (let i = 2; i < body.a["pos"]!.length; i += 3) if (base[i - 1]! > middle[1]!) { lo = Math.min(lo, base[i]!); hi = Math.max(hi, base[i]!); } middle[2] = (lo + hi) / 2; void top; }

  for (const w of worn) {
    const p = set.pieces[w.name]!, { src, uv, index, slot, near } = p.a as Record<string, Int16Array>;
    const pos = w.name === "body" ? full : points(p, build);
    if (near) for (let i = 0; i < near.length; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k]! += full[near[i]! * 3 + k]! - base[near[i]! * 3 + k]!;
    if (shell && p.kind === KIND.hair && !/^(brow|lashes)/.test(w.name)) tuck(pos, shell, middle);
    const nrm = pointNormals(pos, index!, src!), joints = p.a["joints"] ?? body.a["joints"]!, weights = p.a["weights"] ?? body.a["weights"]!, own = !!p.a["joints"];
    const map = new Int32Array(p.verts).fill(-1), layer = w.name === "body" ? p.layer : p.layer, name = w.name;
    for (let t = 0; t < index!.length / 3; t++) {
      if (hidden(name, t)) continue;
      for (let k = 0; k < 3; k++) {
        const v = index![t * 3 + k]!;
        if (map[v]! < 0) {
          map[v] = P.length / 3;
          const s = src![v]! * 3, sl = SLOTS[slot![v]!]!, c = slotTint(sl, l, w.main), at = own ? src![v]! : near![src![v]!]!;
          P.push(pos[s]!, pos[s + 1]!, pos[s + 2]!); N.push(nrm[s]!, nrm[s + 1]!, nrm[s + 2]!); C.push(c[0], c[1], c[2], 1);
          const kind = sl === "metal" || sl === "lens" ? (sl === "lens" ? KIND.lens : KIND.plastic) : sl === "dark" && p.kind === KIND.hair ? KIND.hair : sl === "sock" ? KIND.knit : p.kind;
          W.push(uv![v * 2]! * 4 / UV_UNIT, uv![v * 2 + 1]! * 4 / UV_UNIT, layer, kind + (kind === KIND.skin ? dark : sl === "metal" ? 0.5 : name === "locs" ? 0.5 : 0));
          for (let q = 0; q < 4; q++) { J.push(joints[at * 4 + q]!); G.push(weights[at * 4 + q]! / 255); }
        }
        I.push(map[v]!);
      }
    }
  }

  // Clipped hair, the cover under longer styles and beards: thin shells over the skin, thinned out strand by strand in the shader.
  const style = HAIR_STYLES[l.hairStyle]!.id, scalp = body.a["scalp"]!, beard = body.a["beard"]!, eyeY = set.joints["eyeL"]![1], hair = HAIR_COLORS[l.hair]!, { src, uv, index } = body.a as Record<string, Int16Array>;
  const bodyN = pointNormals(full, index!, src!), density = new Float32Array(body.points);
  const fur = (layers: number, length: (y: number) => number, dens: (i: number) => number, tint: RGB): void => {
    density.fill(0);
    for (let i = 0; i < head.length; i++) density[head[i]!] = dens(i) / 255;
    for (let s = 1; s <= layers; s++) {
      const map = new Map<number, number>(), t = s / layers;
      for (let q = 0; q < index!.length; q += 3) {
        const tri = [index![q]!, index![q + 1]!, index![q + 2]!];
        if (tri.every((v) => density[src![v]!]! < 0.02)) continue;
        for (const v of tri) {
          let i = map.get(v);
          if (i === undefined) {
            map.set(v, (i = P.length / 3));
            const a = src![v]! * 3, y = full[a + 1]!, off = length(y) * t + 0.0004, q4 = src![v]! * 4;
            const pt = [0, 1, 2].map((k) => full[a + k]! + bodyN[a + k]! * off - (k === 1 ? 0.3 * off * t : 0));
            P.push(...pt); N.push(bodyN[a]!, bodyN[a + 1]!, bodyN[a + 2]!); C.push(...tint, 1);
            W.push(uv![v * 2]! * 4 / UV_UNIT, uv![v * 2 + 1]! * 4 / UV_UNIT, density[src![v]!]!, KIND.fur + t * 0.9);
            for (let k = 0; k < 4; k++) { J.push(body.a["joints"]![q4 + k]!); G.push(body.a["weights"]![q4 + k]! / 255); }
          }
          I.push(i);
        }
      }
    }
  };
  const under = hat !== "none" ? 0.004 : Infinity;
  if (style === "buzz") fur(F.buzz.layers, () => Math.min(under, F.buzz.length), (i) => scalp[i]!, hair);
  else if (style === "fade") fur(F.fade.layers, (y) => { const t = Math.min(1, Math.max(0, (y - eyeY - 0.015) / 0.055)); return Math.min(under, F.fade.side + (F.fade.top - F.fade.side) * t * t * (3 - 2 * t)); }, (i) => scalp[i]!, hair);
  else if (style !== "bald") fur(F.cover.layers, () => F.cover.length, (i) => scalp[i]!, hair);
  if (l.facialHair) { const b = BEARDS.indexOf(l.facialHair); fur(F.beard.layers, () => F.beard.length, (i) => beard[i * 3 + b]!, hair); }
  return { positions: Float32Array.from(P), normals: Float32Array.from(N), colors: Float32Array.from(C), wear: Float32Array.from(W), joints: Float32Array.from(J), weights: Float32Array.from(G), indices: Uint32Array.from(I) };
}
export const CUP_JOINT = jointIndex("cup");
