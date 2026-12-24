// The realistic bodies' two lighter levels for crowds: the same parts as realBody.ts, split into a few shared meshes that every person
// wearing them draws in their own color. Pure data, no engine.
import { BUILDS, HAIR_COLORS, HAIR_STYLES, HATS, type Look, type RGB } from "./character";
import type { Level } from "./bodyLod";
import { bit, pointNormals, points, setOf, slotTint, tuck, wornBy, type PersonMesh } from "./realBody";
import { KIND, SLOTS, UNIT, UV_UNIT, type BodySet, type Piece, type Slot } from "./realBodyData";
import { OWN_COLOR } from "../world/personLook";

/** One shared mesh a person wears: its key, and the color it takes from them. slot: which of their colors that is. */
export interface LodWear { key: string; color: RGB; slot: "skin" | "hair" | "top" | "bottom" | "rest" }

/** Styles that still show under a hat. The others are the clipped hair below its rim. */
const HANGS: ReadonlySet<string> = new Set(["long", "ponytail", "braids", "locs", "bob", "curtains"]);
const TOP_IDS = ["tee", "polo", "longsleeve", "hoodie"], SHOE_IDS = ["sneakers", "highTops", "boots"];
const FAR_SKIPS = /^(brow|lashes|glasses|headphones|cup|hood)/, NEVER = /^(teeth|tongue|lashes|slip)/, FITTED = /^(tee|polo|longsleeve|hoodie|pants|shorts|skirt|backpack|messenger|tote|hood)$/;

/** What someone wears at a level. Key: gender|piece|build|part. */
export function lodWear(l: Look, level: Level): LodWear[] {
  const g = l.female ? "f" : "m", build = BUILDS[l.build]!.id, hat = HATS[l.hat]!.id !== "none", worn = wornBy(l), has = (n: string): boolean => worn.some((w) => w.name === n), out: LodWear[] = [];
  const hair = HAIR_COLORS[l.hair]!;
  for (const w of worn) {
    if (NEVER.test(w.name) || (level === 2 && FAR_SKIPS.test(w.name))) continue;
    if (w.name === "body") {
      const parts = ["core", ...(has("tee") || has("polo") ? ["arms"] : []), ...(has("pants") ? [] : ["legs"])];
      for (const p of parts) out.push({ key: `${g}|body|${build}|${p}`, color: w.main, slot: "skin" });
      if (HAIR_STYLES[l.hairStyle]!.id !== "bald") out.push({ key: `${g}|body|average|scalp`, color: hair, slot: "hair" });
      continue;
    }
    const p = setOf(l).pieces[w.name]!, isHair = p.kind === KIND.hair && !w.name.startsWith("brow");
    if (isHair && hat && !HANGS.has(w.name)) continue;
    const slot = TOP_IDS.includes(w.name) || w.name === "hood" ? "top" : /^(pants|shorts|skirt)$/.test(w.name) ? "bottom" : p.kind === KIND.hair ? "hair" : "rest";
    const main = mainSlot(p), color = main === "main" ? w.main : slotTint(main, l, w.main);
    out.push({ key: `${g}|${w.name}|${FITTED.test(w.name) ? build : "average"}|${isHair && hat ? "hat" : ""}`, color, slot });
  }
  return out;
}
/** The look's own color most of a piece takes. */
function mainSlot(p: Piece): Slot {
  for (const s of ["main", "hair", "eye", "skin"] as const) if (p.a["slot"]!.includes(SLOTS.indexOf(s))) return s;
  return "main";
}

/** Points with a triangle that every one of these hides. */
function touched(set: BodySet, piece: string, by: readonly string[]): Uint8Array {
  const p = set.pieces[piece]!, src = p.a["src"]!, index = p.a["index"]!, masks = by.map((n) => set.pieces[n]!.a[piece === "body" ? "hideBody" : `hide_${piece}`]), out = new Uint8Array(p.points);
  for (let t = 0; t < index.length / 3; t++) if (masks.every((m) => bit(m, t))) for (let k = 0; k < 3; k++) out[src[index[t * 3 + k]!]!] = 1;
  return out;
}

export function lodMesh(key: string, level: Level): PersonMesh {
  const [g, name, build, part] = key.split("|") as [string, string, string, string], look = { female: g === "f" } as Look, set = setOf(look), p = set.pieces[name]!, body = set.pieces["body"]!;
  const src = p.a["src"]!, uv = p.a["uv"]!, slot = p.a["slot"]!, near = p.a["near"], full = p.a["index"]!, pos = points(p, build), all = p.a[`lod${level}`]!;
  if (part === "hat") { const top = body.a["pos"]!; let lo = Infinity, hi = -Infinity; const y = set.joints["eyeL"]![1] + 0.03; for (let i = 0; i < top.length; i += 3) if (top[i + 1]! / UNIT > y) { lo = Math.min(lo, top[i + 2]!); hi = Math.max(hi, top[i + 2]!); } tuck(pos, set.pieces["beanie"]!.a["shell"]!, [0, y, (lo + hi) / 2 / UNIT]); }
  const nrm = pointNormals(pos, full, src);
  // Which triangles this part keeps. Clothes were laid over the full mesh, so a light triangle goes when each of its points had a hidden one.
  let keep: (a: number, b: number, c: number) => boolean = () => true;
  if (name === "body") {
    const tops = touched(set, "body", TOP_IDS), sleeves = touched(set, "body", ["longsleeve", "hoodie"]), legs = touched(set, "body", ["pants"]), shoes = touched(set, "body", SHOE_IDS), short = touched(set, "body", ["pants", "shorts"]);
    const scalp = new Uint8Array(p.points); body.a["head"]!.forEach((q, i) => { scalp[q] = body.a["scalp"]![i]! > 110 ? 1 : 0; });
    const every = (m: Uint8Array, q: readonly number[]): boolean => q.every((v) => m[v]);
    keep = (...q) => (part === "scalp" ? every(scalp, q) : every(shoes, q) || every(tops, q) || every(short, q) ? false : every(sleeves, q) ? part === "arms" : every(legs, q) ? part === "legs" : part === "core");
  } else if (name === "pants" || name === "shorts") { const m = touched(set, name, TOP_IDS); keep = (...q) => !q.every((v) => m[v]); }
  const P: number[] = [], N: number[] = [], C: number[] = [], W: number[] = [], J: number[] = [], G: number[] = [], I: number[] = [], map = new Map<number, number>(), mine = mainSlot(p), joints = p.a["joints"] ?? body.a["joints"]!, weights = p.a["weights"] ?? body.a["weights"]!, fur = part === "scalp";
  for (let t = 0; t < all.length; t += 3) {
    const v3 = [all[t]!, all[t + 1]!, all[t + 2]!];
    if (!keep(src[v3[0]!]!, src[v3[1]!]!, src[v3[2]!]!)) continue;
    for (const v of v3) {
      let i = map.get(v);
      if (i === undefined) {
        map.set(v, (i = P.length / 3));
        const q = src[v]!, sl = SLOTS[slot[v]!]!, own = sl !== mine, c = own ? slotTint(sl, look, [1, 1, 1]) : [1, 1, 1], at = p.a["joints"] ? q : near![q]!, off = fur ? 0.004 : 0;
        for (let k = 0; k < 3; k++) { P.push(pos[q * 3 + k]! + nrm[q * 3 + k]! * off); N.push(nrm[q * 3 + k]!); C.push(c[k]!); }
        C.push(1);
        const kind = fur ? KIND.fur + 0.25 : (sl === "lens" ? KIND.lens : sl === "metal" ? KIND.plastic : sl === "sock" ? KIND.knit : p.kind) + (sl === "metal" || name === "locs" ? 0.5 : 0);
        W.push(uv[v * 2]! * 4 / UV_UNIT, uv[v * 2 + 1]! * 4 / UV_UNIT, fur ? 1 : p.layer, kind + (own ? OWN_COLOR : 0));
        for (let k = 0; k < 4; k++) { J.push(joints[at * 4 + k]!); G.push(weights[at * 4 + k]! / 255); }
      }
      I.push(i);
    }
  }
  return { positions: Float32Array.from(P), normals: Float32Array.from(N), colors: Float32Array.from(C), wear: Float32Array.from(W), joints: Float32Array.from(J), weights: Float32Array.from(G), indices: Uint32Array.from(I) };
}
