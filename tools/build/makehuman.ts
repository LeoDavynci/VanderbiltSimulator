// Reads the MakeHuman base mesh, shape targets, rig, skin weights and fitted clothes (all CC0) for tools/build/people.ts.
// MakeHuman space: decimeters, +x is the person's left, +y up, +z the way they face.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

export type V3 = [number, number, number];
/** Faces keep one entry per corner: vertex index and texture coordinate index. */
export interface Obj { pos: Float64Array; uv: Float64Array; faces: { v: number[]; t: number[]; group: string }[] }

export function parseObj(text: string): Obj {
  const pos: number[] = [], uv: number[] = [], faces: Obj["faces"] = [];
  let group = "";
  for (const line of text.split("\n")) {
    const p = line.trim().split(/\s+/);
    if (p[0] === "v") pos.push(+p[1]!, +p[2]!, +p[3]!);
    else if (p[0] === "vt") uv.push(+p[1]!, +p[2]!);
    else if (p[0] === "g") group = p[1] ?? "";
    else if (p[0] === "f") {
      const c = p.slice(1).map((s) => s.split("/"));
      faces.push({ v: c.map((s) => +s[0]! - 1), t: c.map((s) => (s[1] ? +s[1] - 1 : -1)), group });
    }
  }
  return { pos: Float64Array.from(pos), uv: Float64Array.from(uv), faces };
}

/** Adds a target file (vertex, dx, dy, dz per line) times weight to pos. */
export function addTarget(pos: Float64Array, text: string, weight: number): void {
  for (const line of text.split("\n")) {
    if (!line || line[0] === "#") continue;
    const p = line.split(/\s+/), i = +p[0]! * 3;
    for (let k = 0; k < 3; k++) pos[i + k]! += +p[k + 1]! * weight;
  }
}
export const gunzipText = (path: string): string => gunzipSync(readFileSync(path)).toString("utf8");

/** How one piece of clothing hangs on the base mesh: every vertex rides on three body vertices plus an offset. */
export interface Fit { scale: [number, number, number][]; v: Int32Array; w: Float64Array; d: Float64Array }
export function parseFit(text: string): Fit {
  const v: number[] = [], w: number[] = [], d: number[] = [], scale: Fit["scale"] = [[0, 0, 1], [0, 0, 1], [0, 0, 1]];
  let on = false;
  for (const line of text.split("\n")) {
    const p = line.trim().split(/\s+/), axis = ["x_scale", "y_scale", "z_scale"].indexOf(p[0]!);
    if (axis >= 0) scale[axis] = [+p[1]!, +p[2]!, +p[3]!];
    if (p[0] === "verts") { on = true; continue; }
    if (!on || !p[0]) continue;
    if (!/^\d/.test(p[0])) { if (v.length) on = false; continue; } // "material ..." may stand between the word and the list
    if (p.length === 1) { v.push(+p[0], +p[0], +p[0]); w.push(1, 0, 0); d.push(0, 0, 0); }
    else { v.push(+p[0], +p[1]!, +p[2]!); w.push(+p[3]!, +p[4]!, +p[5]!); d.push(+(p[6] ?? 0), +(p[7] ?? 0), +(p[8] ?? 0)); }
  }
  return { scale, v: Int32Array.from(v), w: Float64Array.from(w), d: Float64Array.from(d) };
}
export function applyFit(fit: Fit, body: Float64Array): Float64Array {
  const s = fit.scale.map(([a, b, den], k) => (a === b ? 1 : Math.abs(body[a * 3 + k]! - body[b * 3 + k]!) / den)), out = new Float64Array(fit.v.length);
  for (let i = 0; i < fit.v.length; i += 3) for (let k = 0; k < 3; k++)
    out[i + k] = fit.w[i]! * body[fit.v[i]! * 3 + k]! + fit.w[i + 1]! * body[fit.v[i + 1]! * 3 + k]! + fit.w[i + 2]! * body[fit.v[i + 2]! * 3 + k]! + fit.d[i + k]! * s[k]!;
  return out;
}

interface RigEnd { strategy: string; cube_name?: string; vertex_index?: number; vertex_indices?: number[]; default_position: V3 }
export type Rig = Record<string, { head: RigEnd; tail: RigEnd; parent: string }>;
/** Where a rig's joint sits on this body shape. */
export function jointAt(e: RigEnd, body: Float64Array, cubes: Record<string, number[]>): V3 {
  const list = e.strategy === "CUBE" ? cubes[e.cube_name!]! : e.strategy === "VERTEX" ? [e.vertex_index!] : e.vertex_indices ?? [];
  if (!list.length) return [e.default_position[0] * 10, e.default_position[2] * 10, -e.default_position[1] * 10];
  const s: V3 = [0, 0, 0];
  for (const i of list) for (let k = 0; k < 3; k++) s[k]! += body[i * 3 + k]! / list.length;
  return s;
}
