// Low-poly props for things going on around campus: club tables, a food truck, a clown on a unicycle, a leaf blower and the dogs. Local +z is the way each faces, origin on the ground.
import type { Mesh, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { Geo, type RGB, type V } from "./meshGeo";

const DARK: RGB = [0.1, 0.1, 0.12], WHITE: RGB = [0.92, 0.92, 0.9], RED: RGB = [0.82, 0.12, 0.14], GOLD: RGB = [0.85, 0.68, 0.3], SKIN: RGB = [0.96, 0.9, 0.86], STEEL: RGB = [0.62, 0.64, 0.68], ORANGE: RGB = [0.93, 0.42, 0.1];

/** A round blob of size w x h x d. */
function blob(g: Geo, at: V, w: number, h: number, d: number, rgb: RGB): void {
  const ring = (z: number, r: number): V[] => Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * 2 * Math.PI; return [at[0] + (Math.sin(a) * r * w) / 2, at[1] + (Math.cos(a) * r * h) / 2, at[2] + (z * d) / 2]; });
  g.loft([ring(-1, 0.25), ring(-0.7, 0.75), ring(0, 1), ring(0.7, 0.75), ring(1, 0.25)], rgb, { caps: true });
}

export interface EventMeshes { tables: Mesh[]; truck: Mesh; clown: Mesh; wheel: Mesh; blower: Mesh }

export function buildEventMeshes(scene: Scene): EventMeshes {
  const mat = vertexColorMaterial(scene, "campusEvents");
  const tables = ([[0.85, 0.68, 0.3], [0.2, 0.4, 0.72], [0.6, 0.24, 0.5]] as const).map((cloth, k) => {
    const g = new Geo();
    g.box([0, 0.38, 0], 1.8, 0.74, 0.7, cloth); g.box([0, 0.765, 0], 1.86, 0.03, 0.76, WHITE);
    g.box([-0.55, 0.8, 0.1], 0.3, 0.05, 0.22, WHITE); g.box([0.1, 0.83, 0], 0.22, 0.1, 0.3, DARK); g.box([0.6, 0.86, 0.05], 0.26, 0.16, 0.26, [0.95, 0.75, 0.2]); // flyers, a sign up sheet and a bowl of candy
    for (const s of [-1, 1]) g.rod([s * 0.95, 0, -1.35], [s * 0.95, 2.35, -1.35], 0.025, STEEL, 5);
    g.box([0, 2.05, -1.35], 1.86, 0.5, 0.02, cloth); g.box([0, 2.05, -1.335], 1.3, 0.08, 0.02, WHITE); g.box([0, 1.93, -1.335], 0.8, 0.05, 0.02, WHITE);
    return g.toMesh(`clubTable${k}`, scene, mat);
  });
  const t = new Geo(); // serves out of its long side, toward +z
  t.box([0, 1.65, 0], 5.2, 2.1, 2.1, [0.16, 0.5, 0.52]); t.box([3.1, 1.2, 0], 1.1, 1.3, 2.0, [0.16, 0.5, 0.52]); t.box([3.35, 1.85, 0], 0.55, 0.65, 1.8, DARK);
  t.box([0, 0.5, 0], 6.2, 0.25, 1.9, DARK); t.box([-0.3, 1.8, 1.06], 2.8, 0.95, 0.04, [0.98, 0.86, 0.55]); t.box([-0.3, 1.27, 1.25], 3.0, 0.05, 0.42, STEEL);
  for (let k = 0; k < 7; k++) t.box([-1.62 + k * 0.44, 2.42, 1.5], 0.44, 0.05, 0.95, k % 2 ? WHITE : RED); // striped awning
  t.box([-0.3, 2.95, 0.7], 2.4, 0.5, 0.08, GOLD); t.box([-0.3, 2.95, 0.75], 1.8, 0.14, 0.02, DARK);
  for (const x of [-1.8, 3.0]) for (const s of [-1, 1]) t.lathe([x, 0.42, s * 0.92], [[0.05, -0.12], [0.42, -0.12], [0.42, 0.12], [0.05, 0.12]], 12, DARK);
  const c = new Geo(), seat = 1.15; // on the saddle, knees up, arms out for balance
  c.rod([0, CONFIG.campusEvents.clown.wheelR, 0], [0, seat, -0.02], 0.025, STEEL, 6); c.box([0, seat, 0], 0.16, 0.06, 0.3, DARK);
  blob(c, [0, seat + 0.42, 0], 0.62, 0.85, 0.5, [0.95, 0.8, 0.2]);
  for (const [y, col] of [[0.62, RED], [0.42, [0.2, 0.45, 0.85]], [0.22, RED]] as [number, RGB][]) blob(c, [0, seat + y, 0.24], 0.1, 0.1, 0.08, col);
  for (const s of [-1, 1]) {
    c.rod([s * 0.1, seat + 0.05, 0.05], [s * 0.14, seat - 0.28 + s * 0.12, 0.34], 0.085, [0.2, 0.45, 0.85], 6, true); c.rod([s * 0.14, seat - 0.28 + s * 0.12, 0.34], [s * 0.12, 0.33 + s * 0.13, 0.06], 0.06, [0.2, 0.45, 0.85], 6, true);
    c.box([s * 0.12, 0.29 + s * 0.13, 0.14], 0.14, 0.09, 0.4, RED); // very large shoes
    c.rod([s * 0.24, seat + 0.68, 0], [s * 0.82, seat + 0.86, 0.06], 0.065, [0.95, 0.8, 0.2], 6, true); blob(c, [s * 0.88, seat + 0.88, 0.06], 0.17, 0.17, 0.17, WHITE);
    blob(c, [s * 0.2, seat + 1.12, -0.02], 0.26, 0.26, 0.26, ORANGE);
  }
  c.lathe([0, seat + 0.84, 0], [[0.05, -0.02], [0.2, -0.02], [0.2, 0.02], [0.05, 0.02]], 10, WHITE);
  blob(c, [0, seat + 1.08, 0.02], 0.3, 0.34, 0.32, SKIN); blob(c, [0, seat + 1.07, 0.2], 0.1, 0.1, 0.1, RED); c.rod([0.03, seat + 1.22, 0], [0.09, seat + 1.44, -0.02], 0.08, DARK, 8, true);
  const w = new Geo(), R = CONFIG.campusEvents.clown.wheelR;
  w.lathe([0, 0, 0], [[R - 0.05, -0.02], [R, -0.02], [R, 0.02], [R - 0.05, 0.02]], 16, DARK);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * Math.PI; w.rod([0, 0, 0], [0, Math.cos(a) * (R - 0.04), Math.sin(a) * (R - 0.04)], 0.008, k === 0 ? RED : STEEL, 3); }
  const b = new Geo();
  b.box([0, 0, 0], 0.2, 0.26, 0.3, ORANGE); b.rod([0, -0.02, 0.12], [0, -0.32, 1.0], 0.055, DARK, 7, true);
  return { tables, truck: t.toMesh("foodTruck", scene, mat), clown: c.toMesh("clown", scene, mat), wheel: w.toMesh("unicycleWheel", scene, mat), blower: b.toMesh("leafBlower", scene, mat) };
}

/** A dog in three moving parts: the body, one leg (origin at the hip) and the tail (origin at its root). White, so each dog's color can be laid over it. */
export function buildDogMeshes(scene: Scene): { body: Mesh; leg: Mesh; tail: Mesh; leash: Mesh } {
  const mat = vertexColorMaterial(scene, "dogs"), coat: RGB = [1, 1, 1], under: RGB = [0.9, 0.88, 0.84], b = new Geo();
  blob(b, [0, 0.4, 0], 0.27, 0.3, 0.68, coat); blob(b, [0, 0.45, 0.22], 0.27, 0.32, 0.3, under); b.rod([0, 0.48, 0.24], [0, 0.63, 0.38], 0.075, coat, 6);
  blob(b, [0, 0.68, 0.42], 0.21, 0.21, 0.24, coat); blob(b, [0, 0.64, 0.56], 0.1, 0.1, 0.18, under); blob(b, [0, 0.67, 0.65], 0.045, 0.04, 0.04, DARK);
  b.lathe([0, 0.54, 0.29], [[0.07, -0.075], [0.09, -0.075], [0.09, 0.075], [0.07, 0.075]], 8, [0.75, 0.12, 0.14]);
  for (const s of [-1, 1]) { b.box([s * 0.1, 0.69, 0.38], 0.03, 0.14, 0.09, [0.72, 0.7, 0.68]); blob(b, [s * 0.05, 0.71, 0.53], 0.03, 0.035, 0.03, DARK); }
  const l = new Geo(); l.rod([0, 0.03, 0], [0, -0.28, 0], 0.038, coat, 5, true); l.box([0, -0.29, 0.02], 0.07, 0.04, 0.1, under);
  const t = new Geo(); t.rod([0, 0, 0], [0, 0.2, -0.16], 0.026, coat, 5, true);
  const r = new Geo(); r.box([0, 0, 0.5], 0.015, 0.015, 1, [0.15, 0.3, 0.6]); // stretched to the leash's length
  return { body: b.toMesh("dogBody", scene, mat), leg: l.toMesh("dogLeg", scene, mat), tail: t.toMesh("dogTail", scene, mat), leash: r.toMesh("dogLeash", scene, mat) };
}
