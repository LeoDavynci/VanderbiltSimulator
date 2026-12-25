// How food and drink from the cafe is held, sipped, sucked through a straw and bitten: timing, the pose on top of the walking or
// sitting one, and how the drink and the food go down. Pure; heldFood.ts moves the model and the hands.
import { CONFIG } from "../core/config";
import { smoothstep01, type AvatarPose } from "./avatarAnim";

const H = CONFIG.avatar.held;
/** A mug is tipped at the lips, a straw drink stays upright, food sits on a plate and goes to the mouth in the other hand. */
export type HeldKind = "mug" | "straw" | "plate";

/** 0 before a, eased to 1 at b, held, eased back to 0 from c to d. */
const plateau = (t: number, [a, b, c, d]: readonly [number, number, number, number]): number => smoothstep01((t - a) / (b - a)) * smoothstep01((d - t) / (d - c));

/** How far the cup, or the food off its plate, is from its place (0) to the mouth (1). t: 0..1 through a sip or bite. */
export const liftAt = (kind: HeldKind, t: number): number => plateau(t, kind === "plate" ? H.bite.lift : H.drink.lift);
/** How much the right hand is at the food rather than wherever the body has it. */
export const handAt = (t: number): number => plateau(t, H.bite.hand);
/** How much of this one sip or bite is gone. */
export const goneAt = (kind: HeldKind, t: number): number => (kind === "plate" ? +(t >= H.bite.at) : Math.min(1, Math.max(0, (t - H.drink.flow[0]) / (H.drink.flow[1] - H.drink.flow[0]))));
/** One gulp or pull on the straw after another, 0..1, while the drink flows. */
export const pullAt = (t: number): number => Math.sin(Math.PI * H.drink.pulls * goneAt("straw", t)) ** 2;

/** Lays the hands' shape, the head and the mouth over the pose. t: 0..1 through a sip or bite, 0 at rest. */
export function heldPose(p: AvatarPose, kind: HeldKind, t: number): AvatarPose {
  const k = liftAt(kind, t), pull = pullAt(t), g = CONFIG.avatar.hands.grip;
  if (kind === "plate") {
    const h = handAt(t), P = H.bite.pinch, open = plateau(t, H.bite.open), chew = t > H.bite.at ? (1 - open) * Math.abs(Math.sin(t * H.bite.chewRate)) * smoothstep01((1 - t) / 0.1) : 0;
    const mix = (from: number, to: number): number => from + (to - from) * h;
    return { ...p, thumbL: H.under.thumb, indexL: H.under.curl, curlL: H.under.curl, thumbR: mix(p.thumbR, P.thumb), indexR: mix(p.indexR, P.curl), curlR: mix(p.curlR, P.curl),
      nod: p.nod * (1 - k) + H.bite.nod * k, look: p.look * (1 - k), neckY: p.neckY * (1 - k), mouthOpen: open + chew * H.bite.chew };
  }
  const M = H[kind], still = { ...p, thumbL: g.thumb, indexL: M.curl, curlL: M.curl, look: p.look * (1 - k), neckY: p.neckY * (1 - k), nod: p.nod * (1 - k) + (M.nod + M.bob * pull) * k };
  return { ...still, mouthOpen: M.mouth * k, mouthWide: M.pucker * k * (1 - M.suck * (1 - pull)), eyeClose: M.eyes * k * pull };
}

/** How wide a cup is inside at each height, from the widest points of the drink filling it. */
export function cupWall(from: ArrayLike<number>, low: number, high: number): (y: number) => number {
  const n = 16, at = (y: number): number => Math.min(n, Math.max(0, ((y - low) / (high - low || 1)) * n)), r = new Array<number>(n + 1).fill(0);
  for (let i = 0; i < from.length; i += 3) { const b = Math.round(at(from[i + 1]!)); r[b] = Math.max(r[b]!, Math.hypot(from[i]!, from[i + 2]!)); }
  for (let i = 1, last = 0; i <= n; i++) if (r[i]) { for (let j = last + 1; j < i; j++) r[j] = r[last]! + (r[i]! - r[last]!) * (j - last) / (i - last); last = i; }
  return (y) => { const b = Math.min(n - 1, Math.floor(at(y))); return r[b]! + (r[b + 1]! - r[b]!) * (at(y) - b); };
}

/** Lowers the drink to `level`: everything above comes down to it and in to the wall of the cup there. from, to: x y z triples. */
export function pourOff(from: ArrayLike<number>, to: Float32Array, level: number, wall: (y: number) => number): void {
  for (let i = 0; i < from.length; i += 3) {
    const y = from[i + 1]!, over = y > level, s = over ? wall(level) / wall(y) : 1;
    to[i] = from[i]! * s; to[i + 1] = over ? level + (y - level) * H.keep : y; to[i + 2] = from[i + 2]! * s;
  }
}

/** How much of piece n is gone after `bites` of `of`: pieces are eaten one after the other, the first ones getting the odd bites. */
export function pieceGone(bites: number, of: number, n: number, pieces: number): number {
  const from = Math.ceil(of * n / pieces), to = Math.ceil(of * (n + 1) / pieces);
  return Math.min(1, Math.max(0, (bites - from) / (to - from)));
}

/** Where the bitten edge is at x, for food reaching from near (at the mouth) to far: a round bite with tooth marks in it. */
export const biteEdge = (x: number, near: number, far: number, gone: number): number =>
  gone <= 0 ? -Infinity : near + (far - near) * gone - H.bite.round * x * x - H.bite.tooth * Math.abs(Math.sin(Math.PI * x / H.bite.toothM));

/** Bites the food off up to its edge: what was in front of it is pressed flat onto it, which leaves the shape closed. Returns which vertices moved. */
export function biteOff(from: ArrayLike<number>, to: Float32Array, near: number, far: number, gone: number): boolean[] {
  const bitten: boolean[] = [];
  for (let i = 0; i < from.length; i += 3) {
    const z = from[i + 2]!, edge = biteEdge(from[i]!, near, far, gone), cut = z < edge;
    to[i] = from[i]!; to[i + 1] = from[i + 1]!; to[i + 2] = cut ? edge + (z - edge) * H.keep : z;
    bitten.push(cut);
  }
  return bitten;
}
