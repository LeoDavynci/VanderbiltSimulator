// The file format of the Hyper style's trees, written by tools/build/treeModels.ts and read by src/world/hyperTrees.ts.
// Unit size: the foot of the trunk at the origin, crown top at y 1, crown radius 1.

export interface TreeModel {
  aspect: number; // height over crown radius of the real tree
  trunk: [x: number, y: number, z: number, radius: number][]; // its axis, from the ground up to the fork
  wood: { pos: Float32Array; nor: Float32Array; idx: Uint32Array }[]; // most detailed first
  leaves: { at: [number, number, number]; size: number; open: number }[][]; // bunches of leaves per level: middle, spread, share of the sky it sees
}

const RANGE = 4; // positions run from -RANGE to RANGE

/** Pure: a length, a JSON header, then 16 bit positions, 8 bit normals and indices. */
export function packTree(m: TreeModel): Uint8Array {
  const head = JSON.stringify({ aspect: m.aspect, trunk: m.trunk.map((t) => t.map((v) => +v.toFixed(5))), wood: m.wood.map((w) => [w.pos.length / 3, w.idx.length]), leaves: m.leaves.map((l) => l.length) });
  const text = new TextEncoder().encode(head.padEnd(Math.ceil(head.length / 4) * 4)), parts: Uint8Array[] = [new Uint8Array(new Uint32Array([text.length]).buffer), text];
  const add = (a: Int16Array | Int8Array | Uint16Array): void => { const b = new Uint8Array(Math.ceil(a.byteLength / 4) * 4); b.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); parts.push(b); };
  const short = (v: number): number => Math.max(-32767, Math.min(32767, Math.round(v / RANGE * 32767)));
  for (const w of m.wood) {
    if (w.pos.length / 3 > 65535) throw new Error("too many corners for 16 bit indices");
    add(Int16Array.from(w.pos, short)); add(Int8Array.from(w.nor, (v) => Math.round(v * 127))); add(Uint16Array.from(w.idx));
  }
  for (const l of m.leaves) add(Int16Array.from(l.flatMap(({ at, size, open }) => [...at, size, open]), short));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** Pure: the reverse of packTree. */
export function unpackTree(buffer: ArrayBuffer): TreeModel {
  const n = new Uint32Array(buffer, 0, 1)[0]!, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))) as { aspect: number; trunk: TreeModel["trunk"]; wood: [number, number][]; leaves: number[] };
  let at = 4 + n;
  const take = (bytes: number): number => { const from = at; at += Math.ceil(bytes / 4) * 4; return from; };
  const wood = head.wood.map(([corners, count]) => ({
    pos: Float32Array.from(new Int16Array(buffer, take(corners * 6), corners * 3), (v) => v / 32767 * RANGE),
    nor: Float32Array.from(new Int8Array(buffer, take(corners * 3), corners * 3), (v) => v / 127),
    idx: Uint32Array.from(new Uint16Array(buffer, take(count * 2), count)),
  }));
  const leaves = head.leaves.map((count) => {
    const d = Float32Array.from(new Int16Array(buffer, take(count * 10), count * 5), (v) => v / 32767 * RANGE);
    return Array.from({ length: count }, (_, i) => ({ at: [d[i * 5]!, d[i * 5 + 1]!, d[i * 5 + 2]!] as [number, number, number], size: d[i * 5 + 3]!, open: d[i * 5 + 4]! }));
  });
  return { aspect: head.aspect, trunk: head.trunk, wood, leaves };
}
