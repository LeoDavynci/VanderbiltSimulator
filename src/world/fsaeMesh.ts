import type { Mesh, Scene, StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { CarLamps } from "./carLightMath";
import { Geo, type RGB, type V } from "./meshGeo";

// The Vanderbilt Motorsports style Formula SAE car from the team photos: a short, tall, blunt black nose and flat black side panels around an
// open cockpit, an aluminum firewall behind the seat, the engine, frame tubes and exhaust can left open at the back, and polished rims on
// slicks. No wings. Lettering and stickers are a separate textured mesh (src/world/fsaeDecals.ts) laid on the faces described here.
// Local +z is forward, origin on the ground under the middle of the wheelbase, meters.

const F = CONFIG.fsae;
const BODY: RGB = F.body, CARBON: RGB = [0.1, 0.1, 0.11], COCKPIT: RGB = [0.05, 0.05, 0.06], ALU: RGB = [0.7, 0.71, 0.72];
const SILVER: RGB = [0.82, 0.83, 0.85], STEEL: RGB = [0.45, 0.46, 0.48], ENGINE: RGB = [0.3, 0.31, 0.33], HOSE: RGB = [0.15, 0.3, 0.75];
const TIRE: RGB = [0.07, 0.07, 0.08], SEAT: RGB = [0.55, 0.56, 0.58], RED: RGB = [0.7, 0.12, 0.1];

/** Nose and tub, front to back: z, half width, floor and top. The sides are flat between yb + 0.03 and the shoulder 0.05 under the top. */
export const FSAE_TUB: readonly (readonly [number, number, number, number])[] = [
  [1.52, 0.1, 0.12, 0.2], [1.4, 0.18, 0.08, 0.38], [1.1, 0.21, 0.07, 0.47], [0.7, 0.23, 0.06, 0.55],
  [0.38, 0.26, 0.05, 0.58], [-0.36, 0.27, 0.05, 0.53], [-0.42, 0.24, 0.06, 0.45],
];
/** Side panels (the black pods under the cockpit): z range, outer x, floor and top. */
export const FSAE_POD = { z: [0.22, -0.58] as const, x: 0.43, yb: 0.07, yt: 0.43 };

/** Race cars have no lamps of their own: small ones on either side of the nose, and two on the back of the frame. */
export const FSAE_LAMPS: CarLamps = { head: { x: 0.13, y: 0.25, z: 1.53, w: 0.08, h: 0.06 }, tail: { x: 0.2, y: 0.44, z: -1.1, w: 0.08, h: 0.06 } };

/** Half width of the tub side at z, for laying decals on it. */
export function tubSide(z: number): { hw: number; yb: number; yt: number } {
  const T = FSAE_TUB;
  for (let i = 1; i < T.length; i++) {
    const [z0, w0, b0, t0] = T[i - 1]!, [z1, w1, b1, t1] = T[i]!;
    if (z <= z0 && z >= z1) { const k = (z0 - z) / (z0 - z1); return { hw: w0 + (w1 - w0) * k, yb: b0 + (b1 - b0) * k, yt: t0 + (t1 - t0) * k }; }
  }
  const e = z > T[0]![0] ? T[0]! : T[T.length - 1]!;
  return { hw: e[1], yb: e[2], yt: e[3] };
}

/** Flat sided section: point 0 at the bottom left; strip 2 is the right side, strip 4 the top, strip 6 the left side. */
function section(z: number, hw: number, yb: number, yt: number): V[] {
  const c = Math.min(0.05, hw * 0.35);
  return [[-hw + c, yb, z], [hw - c, yb, z], [hw, yb + 0.03, z], [hw, yt - c, z], [hw - c, yt, z], [-hw + c, yt, z], [-hw, yt - c, z], [-hw, yb + 0.03, z]];
}

function buildBody(g: Geo): void {
  const { axleF, axleR, wheelX } = F, zs = FSAE_TUB.map(([z]) => z);
  g.loft(FSAE_TUB.map(([z, hw, yb, yt]) => section(z, hw, yb, yt)), (i, j) => {
    if (i < 0) return BODY;
    const z = (zs[i]! + zs[i + 1]!) / 2;
    if (j === 4 && z < 0.38 && z > -0.36) return COCKPIT; // the open cockpit
    return j === 0 ? CARBON : BODY;
  }, { caps: true });
  // Cockpit rim and the seat, steering column and wheel.
  for (const s of [-1, 1]) g.rod([s * 0.24, 0.58, 0.37], [s * 0.25, 0.53, -0.35], 0.016, CARBON, 5, true);
  g.rod([-0.24, 0.58, 0.38], [0.24, 0.58, 0.38], 0.016, CARBON, 5, true);
  g.box([0, 0.13, -0.18], 0.38, 0.06, 0.34, SEAT); // seat pan
  g.box([0, 0.36, -0.37], 0.4, 0.46, 0.05, SEAT); // seat back, reclined by its foot
  g.rod([0, 0.36, 0.55], [0, 0.44, 0.3], 0.014, STEEL);
  g.box([0, 0.45, 0.29], 0.26, 0.12, 0.03, CARBON);
  for (const s of [-1, 1]) g.box([s * 0.11, 0.45, 0.27], 0.04, 0.08, 0.02, RED); // grips
  // Side panels, flat sided, tucked into the tub.
  const P = FSAE_POD;
  for (const s of [-1, 1]) {
    const pod = (z: number, xo: number, yt: number): V[] => [[s * 0.2, P.yb, z], [s * xo, P.yb, z], [s * xo, yt, z], [s * 0.2, yt + 0.02, z]];
    g.loft([pod(P.z[0], P.x - 0.06, P.yt - 0.05), pod(P.z[0] - 0.08, P.x, P.yt), pod(P.z[1] + 0.06, P.x, P.yt), pod(P.z[1], P.x - 0.05, P.yt - 0.04)], (i) => (i < 0 ? COCKPIT : BODY), { caps: true });
  }
  // Aluminum firewall behind the seat, and the main roll hoop with its braces.
  g.box([0, 0.42, -0.43], 0.5, 0.72, 0.012, ALU);
  const hoop: V[] = [[-0.27, 0.08, -0.46], [-0.25, 0.9, -0.47], [-0.17, 1.1, -0.48], [0.17, 1.1, -0.48], [0.25, 0.9, -0.47], [0.27, 0.08, -0.46]];
  for (let i = 0; i < hoop.length - 1; i++) g.rod(hoop[i]!, hoop[i + 1]!, 0.017, CARBON, 6);
  for (const s of [-1, 1]) g.rod([s * 0.17, 1.08, -0.5], [s * 0.18, 0.5, -1.0], 0.012, CARBON, 5);
  // Rear frame: open tube cage from the firewall to the back of the car.
  const rear = -1.08;
  for (const s of [-1, 1]) {
    g.rod([s * 0.27, 0.1, -0.46], [s * 0.2, 0.1, rear], 0.013, STEEL, 5);
    g.rod([s * 0.27, 0.5, -0.46], [s * 0.2, 0.48, rear], 0.013, STEEL, 5);
    g.rod([s * 0.2, 0.1, rear], [s * 0.2, 0.48, rear], 0.013, STEEL, 5);
    g.rod([s * 0.25, 0.1, -0.7], [s * 0.24, 0.49, -0.7], 0.011, STEEL, 5);
    g.rod([s * 0.27, 0.1, -0.46], [s * 0.24, 0.49, -0.7], 0.01, STEEL, 4); // diagonals
    g.rod([s * 0.24, 0.1, -0.7], [s * 0.2, 0.48, rear], 0.01, STEEL, 4);
  }
  for (const y of [0.1, 0.48]) g.rod([-0.2, y, rear], [0.2, y, rear], 0.012, STEEL, 5);
  // Single cylinder engine, intake runner and hoses, a chain to the rear axle.
  g.box([0, 0.27, -0.72], 0.3, 0.3, 0.36, ENGINE);
  g.box([0, 0.45, -0.68], 0.16, 0.1, 0.2, [0.2, 0.2, 0.22]); // head
  g.rod([0, 0.5, -0.62], [0.02, 0.62, -0.5], 0.03, STEEL, 6);
  g.rod([0.02, 0.62, -0.5], [0.02, 0.66, -0.56], 0.045, CARBON, 8, true); // airbox
  g.rod([0.16, 0.2, -0.6], [0.25, 0.32, -0.48], 0.014, HOSE, 5);
  g.rod([-0.16, 0.22, -0.62], [-0.22, 0.12, -0.5], 0.014, HOSE, 5);
  g.box([0.09, F.wheelR, axleR], 0.02, 0.12, 0.12, STEEL); // sprocket
  // Exhaust: header from the head to a black can pointing back on the left.
  g.rod([-0.08, 0.42, -0.66], [-0.26, 0.36, -0.85], 0.022, STEEL, 6);
  g.rod([-0.26, 0.36, -0.85], [-0.3, 0.36, -1.0], 0.022, STEEL, 6);
  g.rod([-0.3, 0.36, -0.98], [-0.32, 0.37, -1.42], 0.065, CARBON, 10, true);
  g.rod([-0.32, 0.37, -1.42], [-0.32, 0.37, -1.47], 0.03, SILVER, 8, true);
  // Floor under the tub.
  g.box([0, 0.03, -0.1], 0.5, 0.02, 1.3, CARBON);
  // Wishbones: upper and lower A arms from the frame to each upright, a pushrod and a tie rod.
  for (const s of [-1, 1]) for (const [z, inner] of [[axleF, 0.16], [axleR, 0.2]] as const) {
    const out = s * (wheelX - 0.11);
    for (const [y0, y1] of [[0.1, 0.13], [0.33, 0.36]] as const) {
      g.rod([s * inner, y0, z + 0.15], [out, y1, z], 0.01, CARBON, 5);
      g.rod([s * inner, y0, z - 0.15], [out, y1, z], 0.01, CARBON, 5);
    }
    g.rod([out * 0.95, 0.14, z], [s * (inner + 0.03), 0.45, z - 0.05], 0.009, STEEL, 5);
    g.box([out + s * 0.02, 0.24, z], 0.05, 0.28, 0.07, STEEL); // upright
    g.rod([s * inner * 0.8, 0.2, z + 0.12], [out, 0.2, z + 0.1], 0.008, STEEL, 4);
  }
}

/** Slick tire on a polished six spoke rim, hub facing +x. */
function buildWheel(g: Geo): void {
  const R = F.wheelR, rim = R * 0.66;
  g.lathe([0, 0, 0], [[rim, -0.1], [R * 0.93, -0.105], [R, -0.08], [R, 0.08], [R * 0.93, 0.105], [rim, 0.1]], 16, TIRE);
  g.lathe([0, 0, 0], [[rim, -0.095], [rim, 0.095], [rim - 0.015, 0.095], [rim - 0.015, -0.095]], 16, SILVER); // barrel and lip
  g.rod([0.02, 0, 0], [0.07, 0, 0], 0.045, SILVER, 10, true); // hub
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    g.rod([0.06, 0.04 * c, 0.04 * s], [0.085, (rim - 0.01) * c, (rim - 0.01) * s], 0.013, SILVER, 4);
  }
  g.rod([0.07, 0, 0], [0.1, 0, 0], 0.022, CARBON, 6, true); // center lock nut
}

export function buildFsaeMeshes(scene: Scene, mat: StandardMaterial): { body: Mesh; wheel: Mesh } {
  const b = new Geo(), w = new Geo();
  buildBody(b); buildWheel(w);
  return { body: b.toMesh("fsaeBody", scene, mat), wheel: w.toMesh("fsaeWheel", scene, mat) };
}
