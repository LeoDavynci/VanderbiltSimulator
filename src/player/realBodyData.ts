// The realistic bodies' file format (public/assets/people/people.bin), written by tools/build/people.ts and read by realBody.ts.
// Pure: names, layout and parsing, no engine.

const both = (...names: string[]): string[] => names.flatMap((n) => [`${n}L`, `${n}R`]);
/** Joints of the skinned body, parents first. L is the person's own left, -x in the game. */
export const BODY_JOINTS: readonly string[] = [
  "body", "torso", "chest", "neck", "head", ...both("clavicle", "arm", "elbow", "twist", "wrist"),
  ...[1, 2, 3, 4, 5].flatMap((f) => [1, 2, 3].flatMap((k) => both(`finger${f}${k}`))),
  ...both("leg", "knee", "foot", "toe"), "jaw", "lipUp", ...both("eye", "lid", "lidLow", "brow", "corner"), "cup",
];
export const jointIndex = (name: string): number => {
  const i = BODY_JOINTS.indexOf(name);
  if (i < 0) throw new Error(`no joint ${name}`);
  return i;
};
/** What a vertex is made of. The shader (people part of world/personLook.ts) reads these numbers. */
export const KIND = { jersey: 0, denim: 1, knit: 2, canvas: 3, skin: 4, hair: 5, fur: 6, eye: 7, leather: 8, plastic: 9, lens: 10, wet: 11, fleece: 12 } as const;
/** Which of the look's colors a vertex takes. */
export const SLOTS = ["skin", "hair", "main", "white", "dark", "eye", "gum", "rubber", "metal", "trim", "lens", "sock", "brass", "tan"] as const;
export type Slot = (typeof SLOTS)[number];

const TYPES = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array } as const;
type Kind = keyof typeof TYPES;
export type Arrays = Record<string, Int16Array | Uint16Array | Uint8Array | Int8Array>;
/**
 * One thing worn, or the body. `pos` holds the welded points in tenths of a millimeter; a render vertex is a point (`src`) with its own uv.
 * Pieces on the head have `near`, the body point they move with, instead of joints and shape changes of their own.
 */
export interface Piece { points: number; verts: number; layer: number; kind: number; a: Arrays }
export interface BodySet { joints: Record<string, [number, number, number]>; pieces: Record<string, Piece> }
export type PeopleData = Record<"male" | "female", BodySet>;
export const UNIT = 10000, UV_UNIT = 32767;

interface Head { sets: Record<string, { joints: BodySet["joints"]; pieces: Record<string, Omit<Piece, "a"> & { a: Record<string, [Kind, number, number]> }> }> }
export function packPeople(data: PeopleData): Uint8Array {
  const chunks: Uint8Array[] = [];
  let at = 0;
  const head: Head = { sets: {} };
  for (const [g, set] of Object.entries(data)) {
    const pieces: Head["sets"][string]["pieces"] = {};
    for (const [name, p] of Object.entries(set.pieces)) {
      const a: Record<string, [Kind, number, number]> = {};
      for (const [k, v] of Object.entries(p.a)) {
        const kind = (Object.keys(TYPES) as Kind[]).find((t) => v instanceof TYPES[t])!, pad = (4 - (v.byteLength % 4)) % 4;
        a[k] = [kind, at, v.length];
        chunks.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), new Uint8Array(pad));
        at += v.byteLength + pad;
      }
      pieces[name] = { ...p, a };
    }
    head.sets[g] = { joints: set.joints, pieces };
  }
  const json = new TextEncoder().encode(JSON.stringify(head)), start = 4 + json.length + ((4 - (json.length % 4)) % 4), out = new Uint8Array(start + at);
  new DataView(out.buffer).setUint32(0, json.length, true);
  out.set(json, 4);
  let o = start;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}
export function parsePeople(bytes: ArrayBuffer): PeopleData {
  const n = new DataView(bytes).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, n))) as Head, start = 4 + n + ((4 - (n % 4)) % 4);
  return Object.fromEntries(Object.entries(head.sets).map(([g, set]) => [g, {
    joints: set.joints,
    pieces: Object.fromEntries(Object.entries(set.pieces).map(([name, p]) => [name, { ...p, a: Object.fromEntries(Object.entries(p.a).map(([k, [kind, off, len]]) => [k, new TYPES[kind](bytes, start + off, len)])) }])),
  }])) as PeopleData;
}
