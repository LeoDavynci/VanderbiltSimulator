// Which pieces of a building still stand when some are gone. Weight runs down through what a piece rests on, or sideways through a neighbor it is
// bonded to, and every meter it has to travel sideways is strain. A piece whose strain grows by more than its material takes lets go.
// Pure: no engine imports. Boxes are axis aligned, meters, y up.
export interface Block { x: number; y: number; z: number; hx: number; hy: number; hz: number; /** How much more sideways travel it takes before it lets go. */ slack: number; /** Whether others may rest on it or hold on to it. */ carries: boolean; bonds: boolean }
interface Contact { n: number; a: number; b: number; /** b rests on a; otherwise the two are bonded side by side. */ rests: boolean; x: number; z: number; hx: number; hz: number }
/** feet: what each piece rests on. sides: what it is bonded to. gives: the contacts it can pass weight to. */
export interface SupportGraph { blocks: readonly Block[]; feet: readonly (readonly Contact[])[]; sides: readonly (readonly Contact[])[]; gives: readonly (readonly Contact[])[]; contacts: number; upward: readonly number[]; downward: readonly number[]; grounded: readonly boolean[]; rest: Float32Array }

const GAP = 0.06, FACE = 0.03, TOGETHER = 0.6;

export function supportGraph(blocks: readonly Block[]): SupportGraph {
  const feet: Contact[][] = blocks.map(() => []), sides: Contact[][] = blocks.map(() => []), gives: Contact[][] = blocks.map(() => []), grounded = blocks.map((b) => b.y - b.hy < GAP), order = blocks.map((_, i) => i).sort((i, j) => blocks[i]!.x - blocks[i]!.hx - (blocks[j]!.x - blocks[j]!.hx));
  let contacts = 0;
  for (let p = 0; p < order.length; p++) for (let q = p + 1; q < order.length; q++) {
    const i = order[p]!, j = order[q]!, A = blocks[i]!, B = blocks[j]!;
    if (B.x - B.hx > A.x + A.hx + GAP) break;
    const span = (k: "x" | "y" | "z", h: "hx" | "hy" | "hz"): [number, number] => { const lo = Math.max(A[k] - A[h], B[k] - B[h]), hi = Math.min(A[k] + A[h], B[k] + B[h]); return [(lo + hi) / 2, (hi - lo) / 2]; };
    const [cx, ox] = span("x", "hx"), [, oy] = span("y", "hy"), [cz, oz] = span("z", "hz");
    if (oy * 2 < -GAP || oz * 2 < -GAP || ox * 2 < -GAP) continue;
    let c: Contact | null = null;
    if (Math.abs(oy) * 2 <= GAP && ox > FACE && oz > FACE) { const up = B.y > A.y; if ((up ? A : B).carries) c = { n: contacts++, a: up ? i : j, b: up ? j : i, rests: true, x: cx, z: cz, hx: ox, hz: oz }; }
    else if (A.bonds && B.bonds && oy > FACE && (ox > FACE || oz > FACE)) c = { n: contacts++, a: i, b: j, rests: false, x: cx, z: cz, hx: Math.max(0, ox), hz: Math.max(0, oz) };
    if (c?.rests) { feet[c.b]!.push(c); gives[c.a]!.push(c); }
    else if (c) for (const k of [i, j]) { sides[k]!.push(c); if (blocks[k]!.carries) gives[k]!.push(c); }
  }
  const upward = blocks.map((_, i) => i).sort((i, j) => blocks[i]!.y - blocks[j]!.y), g: SupportGraph = { blocks, feet, sides, gives, contacts, upward, downward: [...upward].reverse(), grounded, rest: new Float32Array(blocks.length) };
  return { ...g, rest: strain(g, () => true) };
}

/** Meters of sideways travel from each piece's middle to the ground through what still stands. Infinity: nothing holds it. */
export function strain(g: SupportGraph, stands: (i: number) => boolean): Float32Array {
  const n = g.blocks.length, out = new Float32Array(n).fill(Infinity), arrive = new Float64Array(g.contacts).fill(Infinity), up = new Uint8Array(n);
  for (let i = 0; i < n; i++) up[i] = stands(i) ? 1 : 0;
  /** Cheapest way from the ground to the point (x, z) of piece i, going in by any contact but `skip`. */
  const reach = (i: number, x: number, z: number, skip: number): number => {
    if (g.grounded[i]) return 0;
    const feet = g.feet[i]!, sides = g.sides[i]!; let low = Infinity, best = Infinity;
    for (let k = 0; k < feet.length; k++) { const c = feet[k]!; if (c.n !== skip && arrive[c.n]! < low) low = arrive[c.n]!; }
    if (low < Infinity) { // between two feet costs nothing, past them does
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < feet.length; k++) { const c = feet[k]!; if (c.n === skip || arrive[c.n]! > low + TOGETHER) continue; if (c.x - c.hx < x0) x0 = c.x - c.hx; if (c.x + c.hx > x1) x1 = c.x + c.hx; if (c.z - c.hz < z0) z0 = c.z - c.hz; if (c.z + c.hz > z1) z1 = c.z + c.hz; }
      best = low + Math.hypot(x < x0 ? x0 - x : x > x1 ? x - x1 : 0, z < z0 ? z0 - z : z > z1 ? z - z1 : 0);
    }
    for (let k = 0; k < sides.length; k++) { const c = sides[k]!; if (c.n === skip || arrive[c.n]! >= best) continue; const v = arrive[c.n]! + Math.hypot(x - c.x, z - c.z); if (v < best) best = v; }
    return best;
  };
  for (let pass = 0, moved = true; moved && pass < 24; pass++) {
    moved = false;
    for (const i of pass % 2 ? g.downward : g.upward) {
      if (!up[i]) continue;
      for (const c of g.gives[i]!) { const v = reach(i, c.x, c.z, c.n); if (v < arrive[c.n]! - 1e-3) { arrive[c.n] = v; moved = true; } }
    }
  }
  for (let i = 0; i < n; i++) if (up[i]) out[i] = reach(i, g.blocks[i]!.x, g.blocks[i]!.z, -1);
  return out;
}

/** The standing pieces that can no longer hold, the least strained first. */
export function failing(g: SupportGraph, stands: (i: number) => boolean, now: Float32Array = strain(g, stands)): number[] {
  return g.blocks.map((_, i) => i).filter((i) => stands(i) && now[i]! > g.rest[i]! + g.blocks[i]!.slack).sort((i, j) => g.blocks[i]!.y - g.blocks[j]!.y);
}
