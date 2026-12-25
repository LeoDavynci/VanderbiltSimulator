import type { Mesh, Scene, StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { Geo, type RGB, type V } from "./meshGeo";
import type { PropKind } from "./sitePropsData";

// Sizes and finishes from the university's Campus Landscape Design Standards (June 2025) where it has the item: Bola racks, Chase Park litter bins in
// pairs, Scarborough benches. Units are meters, feet on y 0. +z is the front.
const C = CONFIG.siteProps.colors;

/** A round post or drum standing up. */
function drum(g: Geo, x: number, z: number, y0: number, y1: number, r0: number, r1: number, rgb: RGB, sides: number): void {
  const ring = (y: number, r: number): V[] => Array.from({ length: sides }, (_, k): V => { const a = (k / sides) * 2 * Math.PI; return [x + r * Math.cos(a), y, z + r * Math.sin(a)]; });
  g.loft([ring(y0, r0), ring(y1, r1)], rgb, { caps: true });
}

/** near: the close-up. Otherwise the few faces that still read at a distance. */
type Build = (g: Geo, near: boolean) => void;
const MODELS: Record<PropKind | "bench", Build> = {
  rack: (g, near) => { // one hoop, seen along its row
    const half = 0.355, top = 0.81, n = near ? 6 : 2, at = (i: number): V => { const a = (i / n) * Math.PI; return [0, top - half + half * Math.sin(a), -half * Math.cos(a)]; };
    g.rod([0, 0, -half], at(0), 0.019, C.black, near ? 5 : 3);
    for (let i = 0; i < n; i++) g.rod(at(i), at(i + 1), 0.019, C.black, near ? 5 : 3);
    g.rod(at(n), [0, 0, half], 0.019, C.black, near ? 5 : 3);
  },
  bin: (g, near) => { // trash and recycling side by side on a slab
    g.box([0, 0.02, 0], 1.6, 0.04, 0.8, C.concrete);
    for (const x of [-0.38, 0.38]) {
      if (!near) { drum(g, x, 0, 0.04, 1, 0.27, 0.31, C.black, 7); continue; }
      drum(g, x, 0, 0.1, 0.92, 0.23, 0.26, C.liner, 10);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); g.rod([x + 0.25 * c, 0.06, 0.25 * s], [x + 0.3 * c, 0.9, 0.3 * s], 0.022, C.black, 4); }
      drum(g, x, 0, 0.9, 1, 0.32, 0.28, C.black, 12);
      g.box([x, 0.78, 0.29], 0.3, 0.08, 0.05, x < 0 ? C.liner : C.recycling);
    }
  },
  table: (g, near) => {
    for (const z of near ? [-0.29, -0.1, 0.1, 0.29] : [0]) g.box([0, 0.75, z], 1.83, 0.045, near ? 0.17 : 0.76, C.wood);
    for (const side of [-1, 1]) {
      g.box([0, 0.45, side * 0.68], 1.83, 0.045, 0.26, C.wood);
      if (near) for (const x of [-0.6, 0.6]) g.rod([x, 0, side * 0.62], [x, 0.73, side * 0.2], 0.035, C.wood, 4);
    }
    if (near) for (const x of [-0.6, 0.6]) g.box([x, 0.4, 0], 0.05, 0.08, 1.5, C.wood);
  },
  chair: (g, near) => { // Adirondack, white: each one is tinted
    const white: RGB = [1, 1, 1];
    g.loft([[[-0.27, 0.37, 0.36], [0.27, 0.37, 0.36], [0.27, 0.33, 0.36], [-0.27, 0.33, 0.36]], [[-0.27, 0.24, -0.2], [0.27, 0.24, -0.2], [0.27, 0.2, -0.2], [-0.27, 0.2, -0.2]]], white, { caps: true });
    for (let i = 0, n = near ? 5 : 1; i < n; i++) {
      const w = 0.56 / n, x = (i - (n - 1) / 2) * w, h = 0.86 - Math.abs(i - (n - 1) / 2) * 0.03, e = w * 0.45;
      g.loft([[[x - e, 0.22, -0.2], [x + e, 0.22, -0.2], [x + e, 0.22, -0.23], [x - e, 0.22, -0.23]], [[x - e, h, -0.46], [x + e, h, -0.46], [x + e, h, -0.49], [x - e, h, -0.49]]], white, { caps: true });
    }
    for (const x of [-0.33, 0.33]) {
      g.box([x, 0.54, 0.02], 0.13, 0.03, 0.72, white);
      if (near) { g.box([x, 0.27, 0.32], 0.04, 0.54, 0.1, white); g.rod([x, 0.36, 0.34], [x, 0, -0.42], 0.035, white, 4); }
    }
  },
  hydrant: (g, near) => {
    const n = near ? 10 : 6;
    drum(g, 0, 0, 0, 0.06, 0.17, 0.17, C.hydrant, n);
    drum(g, 0, 0, 0.06, 0.55, 0.11, 0.11, C.hydrant, n);
    drum(g, 0, 0, 0.55, 0.72, 0.14, 0.05, C.hydrant, n);
    if (near) { g.rod([-0.2, 0.42, 0], [0.2, 0.42, 0], 0.055, C.hydrant, 8, true); g.rod([0, 0.4, 0], [0, 0.4, 0.2], 0.07, C.hydrant, 8, true); drum(g, 0, 0, 0.72, 0.78, 0.025, 0.025, C.hydrant, 5); }
  },
  stop: (g, near) => {
    drum(g, 0, 0, 0, 2.7, 0.03, 0.03, C.steel, near ? 6 : 3);
    g.box([0, 2.35, 0.04], 0.46, 0.62, 0.02, C.busStop);
    if (near) { g.box([0, 2.42, 0.053], 0.3, 0.2, 0.006, C.paper); g.box([0, 2.15, 0.053], 0.34, 0.06, 0.006, C.paper); }
  },
  pole: (g, near) => { // looks along the street, so the arm crosses it
    drum(g, 0, 0, 0, 10, 0.17, 0.11, C.pole, near ? 8 : 4);
    g.box([0, 9.3, 0.13], 2.4, 0.11, 0.09, C.pole);
    if (near) for (const x of [-1.05, -0.45, 0.45, 1.05]) drum(g, x, 0.13, 9.35, 9.55, 0.04, 0.05, C.insulator, 6);
  },
  phone: (g, near) => {
    g.box([0, 1.25, 0], 0.3, 2.5, 0.26, C.black);
    drum(g, 0, 0, 2.5, 2.75, 0.1, 0.1, C.blueLight, near ? 10 : 6);
    if (near) { g.box([0, 1.2, 0.135], 0.2, 0.32, 0.01, C.steel); g.box([0, 1.2, 0.143], 0.06, 0.06, 0.012, C.hydrant); }
    g.box([0, 1.9, 0.135], 0.14, 0.8, 0.01, C.blueLight);
  },
  repair: (g, near) => {
    g.box([0, 0.7, 0], 0.16, 1.4, 0.12, C.black);
    g.box([0, 0.02, 0], 0.4, 0.04, 0.4, C.black);
    if (near) for (const y of [1.25, 1.05]) g.rod([-0.3, y, 0.05], [0.3, y, 0.05], 0.018, C.steel, 5);
  },
  flagpole: (g, near) => {
    drum(g, 0, 0, 0, 10.5, 0.07, 0.04, C.paper, near ? 8 : 4);
    for (let i = 0; i < 7; i++) g.box([0.98, 10.1 - i * 0.17, 0], 1.85, 0.17, 0.02, i % 2 ? C.paper : C.hydrant);
    g.box([0.42, 9.845, 0], 0.74, 0.68, 0.03, C.busStop);
  },
  bench: (g, near) => { // Scarborough: 1.83 m, black, slats lengthwise
    if (!near) { g.box([0, 0.45, 0], 1.83, 0.05, 0.46, C.black); g.box([0, 0.7, -0.27], 1.83, 0.34, 0.04, C.black); return; }
    for (let i = 0; i < 8; i++) g.box([0, 0.455, -0.2 + i * 0.06], 1.75, 0.012, 0.042, C.black);
    for (let i = 0; i < 7; i++) g.box([0, 0.52 + i * 0.055, -0.24 - i * 0.014], 1.75, 0.04, 0.012, C.black);
    for (const x of [-0.89, 0.89]) {
      g.rod([x, 0, -0.27], [x, 0.44, -0.2], 0.022, C.black, 6); g.rod([x, 0.44, -0.2], [x, 0.9, -0.34], 0.022, C.black, 6);
      g.rod([x, 0, 0.27], [x, 0.66, 0.24], 0.022, C.black, 6); g.rod([x, 0.66, 0.24], [x, 0.68, -0.28], 0.022, C.black, 6); g.rod([x, 0.44, -0.22], [x, 0.44, 0.24], 0.022, C.black, 6);
    }
  },
};

/** Close and far mesh of a prop, for an InstanceSet. */
export const propLevels = (scene: Scene, kind: PropKind | "bench", mat: StandardMaterial): Mesh[] => [true, false].map((near, i) => {
  const g = new Geo();
  MODELS[kind](g, near);
  return g.toMesh(`site_${kind}_${i}`, scene, mat);
});
