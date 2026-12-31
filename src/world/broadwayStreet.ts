// Draws what stands on Lower Broadway's sidewalks: lanterns and bollards as instances, then carts, food trucks, the pedal tavern, benches,
// the shuttle shelters and the river railing baked per chunk. Positions: shared/broadway/street.ts.
import { Color3, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { BOLLARDS, BRIDGE, bridgeDeck, CLOSURE, FAR_BANK, LANTERNS, PARKED, PIECES, place, RIVER_WALL, STOPS, type Piece, type PieceKind, type StreetSpot } from "../../shared/broadway/street";
import { westFit } from "./broadwayWestFit";
import { riverFit } from "./broadwayRiverFit";
import { STRIP, riverSteps } from "../../shared/broadway/playArea";
import { BROADWAY, CROSS, street } from "../../shared/broadway/frame";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet, propFar } from "../props/instanceSet";
import { arenaMesh, fifthMesh, laneLamps } from "./broadwayLandmarks";
import { fifthBackMesh } from "./fifthBackMesh";
import { TUBS } from "../../shared/broadway/fifthBack";
import type { ParkedCar } from "./lotCars";
import { loadBrickLane } from "./broadwayPaving";
import { show } from "./broadwaySigns";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { mixRgb, Sculpt, shade, type Rgb } from "./sculptKit";

type HeightAt = (x: number, z: number) => number;
const B = CONFIG.broadway, tone = (k: string): Rgb => B.tones[k]!;
const INK = tone("ink"), STEEL = tone("steel"), WOOD = tone("wood"), WHITE = tone("trimWhite"), TIRE: Rgb = [0.09, 0.09, 0.095], GLASS: Rgb = [0.2, 0.26, 0.31], RED = tone("awningRed");

/** A wheel standing in the plane across x. */
function wheel(s: Sculpt, x: number, y: number, z: number, r: number, w: number, hub: Rgb = STEEL): void {
  const n = 14, ring = (q: number, dx: number): [number, number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + dx, y + Math.sin(a) * q, z + Math.cos(a) * q]; });
  s.prism(ring(r, -w / 2), ring(r, w / 2), TIRE);
  for (const e of [-1, 1]) s.prism(ring(r * 0.55, (e * w) / 2), ring(r * 0.5, e * (w / 2 + 0.03)), hub);
}
/** The same wheel, rolling along x. */
const wheelX = (s: Sculpt, x: number, y: number, z: number, r: number, w: number): void => wheel(s.part([x, 0, z], Math.PI / 2), 0, y, 0, r, w);

const DRAW: Record<PieceKind, (s: Sculpt, p: Piece) => void> = {
  hotdogCart(s, p) {
    const c = tone(p.tone ?? "awningRed");
    s.box(0, 0.38, 0, 1.8, 0.62, 0.84, STEEL); s.box(0, 1.0, 0, 1.96, 0.06, 0.98, shade(STEEL, 1.3)); s.box(-0.45, 1.06, -0.1, 0.7, 0.12, 0.5, shade(STEEL, 0.8)); s.box(0.5, 1.06, -0.16, 0.5, 0.3, 0.4, STEEL);
    for (const [x, t] of [[0.2, RED], [0.32, tone("yellow")], [0.44, tone("green")]] as const) s.lathe(x, 1.06, 0.32, [[0.045, 0], [0.045, 0.16], [0.012, 0.2], [0, 0.26]], 8, t);
    for (const x of [-0.62, 0.62]) wheelX(s, x, 0.26, 0, 0.26, 0.1);
    s.box(0, 1.0, 0, 0.05, 1.5, 0.05, STEEL);
    const r = 1.25, n = 8, at = (i: number, q: number, y: number): [number, number, number] => { const a = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(a) * q, y, Math.cos(a) * q]; };
    for (let i = 0; i < n; i++) { const t = i % 2 ? tone("yellow") : c; s.face([at(i, r, 2.2), at(i + 1, r, 2.2), [0, 2.62, 0]], [0, 0, 0], t); s.face([at(i, r, 2.19), at(i + 1, r, 2.19), [0, 2.58, 0]], [0, 9, 0], shade(t, 0.65)); s.face([at(i, r, 2.2), at(i + 1, r, 2.2), at(i + 1, r, 2.08), at(i, r, 2.08)], [0, 2.1, 0], t); }
  },
  foodTruck(s, p) { // long axis on x, counter toward +z
    const c = tone(p.tone ?? "white"), dark = shade(c, 0.72);
    s.box(-0.45, 0.45, 0, 4.9, 2.35, 2.2, c); s.box(-0.45, 2.8, 0, 5.0, 0.08, 2.3, WHITE); s.box(-0.45, 0.45, 0, 4.94, 0.3, 2.24, dark);
    s.prism([[2, 0.45, 1.02], [3.15, 0.45, 0.96], [3.15, 0.45, -0.96], [2, 0.45, -1.02]], [[2, 1.25, 1.02], [3.1, 1.2, 0.96], [3.1, 1.2, -0.96], [2, 1.25, -1.02]], c);
    s.prism([[2, 1.25, 0.98], [3.0, 1.2, 0.92], [3.0, 1.2, -0.92], [2, 1.25, -0.98]], [[2, 2.3, 0.95], [2.45, 2.26, 0.9], [2.45, 2.26, -0.9], [2, 2.3, -0.95]], GLASS);
    s.box(2.2, 2.28, 0, 0.62, 0.08, 1.9, c);
    s.box(-0.7, 1.25, 1.06, 2.9, 1.1, 0.12, [0.95, 0.83, 0.55]); s.box(-0.7, 1.16, 1.28, 3.1, 0.07, 0.46, STEEL);
    s.prism([[-2.2, 2.42, 1.1], [0.8, 2.42, 1.1], [0.8, 2.36, 1.1], [-2.2, 2.36, 1.1]].map((v) => [v[0]!, v[1]!, v[2]!] as [number, number, number]), [[-2.2, 2.62, 2.1], [0.8, 2.62, 2.1], [0.8, 2.56, 2.1], [-2.2, 2.56, 2.1]].map((v) => [v[0]!, v[1]!, v[2]!] as [number, number, number]), dark);
    for (const x of [-2.1, 0.7]) s.limb([[x, 1.3, 1.12, 0.02], [x, 2.55, 2.0, 0.02]], 4, STEEL);
    s.box(1.35, 1.0, 1.12, 0.62, 1.0, 0.04, INK); s.box(-1.6, 2.88, 0.2, 0.8, 0.35, 0.8, STEEL); s.lathe(0.6, 2.88, -0.4, [[0.18, 0], [0.18, 0.4], [0.26, 0.42], [0, 0.5]], 10, STEEL);
    for (const x of [-1.9, 2.2]) for (const z of [-0.95, 0.95]) wheelX(s, x, 0.4, z, 0.4, 0.26);
    for (const z of [-0.7, 0.7]) s.box(3.14, 0.75, z, 0.06, 0.18, 0.28, [0.97, 0.95, 0.85]);
    s.box(3.2, 0.42, 0, 0.12, 0.16, 1.9, STEEL);
  },
  canopy(s, p) { // barrel vault over the stalls, ends toward z
    const c = tone(p.tone ?? "green"), W = 3.9, L = 3, n = 10, arc = (i: number): [number, number] => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * W, 2.7 + Math.sin(a) * 1.5]; };
    for (let i = 0; i < n; i++) { const [x0, y0] = arc(i), [x1, y1] = arc(i + 1); s.face([[x0, y0, L], [x1, y1, L], [x1, y1, -L], [x0, y0, -L]], [0, 1, 0], i % 2 ? c : shade(c, 1.12)); s.face([[x0, y0 - 0.04, L], [x1, y1 - 0.04, L], [x1, y1 - 0.04, -L], [x0, y0 - 0.04, -L]], [0, 20, 0], shade(c, 0.6)); }
    for (const x of [-W, W]) for (const z of [-L + 0.1, 0, L - 0.1]) { s.box(x, 0, z, 0.12, 2.75, 0.12, INK); }
    for (const x of [-W, W]) s.box(x, 2.64, 0, 0.14, 0.14, L * 2, INK);
    s.box(0, 3.4, L - 0.02, 6.7, 1.0, 0.06, INK);
  },
  pedalTavern(s, p) { // a bar on wheels, long axis on x
    const c = tone(p.tone ?? "awningRed");
    s.box(0, 0.42, 0, 5.4, 0.18, 1.9, INK); s.box(0, 1.02, 0, 4.4, 0.08, 1.1, WOOD); s.box(0, 0.6, 0, 4.0, 0.42, 0.5, shade(WOOD, 0.8));
    for (const x of [-2.5, 2.5]) for (const z of [-0.92, 0.92]) s.box(x, 0.6, z, 0.09, 2.0, 0.09, WOOD);
    s.box(0, 2.58, 0, 5.7, 0.12, 2.5, c); s.box(0, 2.7, 0, 5.2, 0.1, 2.0, shade(c, 0.85));
    for (let i = 0; i < 5; i++) for (const z of [-1, 1]) { const x = -1.8 + i * 0.9; s.box(x, 0.86, z * 1.02, 0.3, 0.07, 0.3, INK); s.box(x, 0.5, z * 1.02, 0.06, 0.36, 0.06, STEEL); s.box(x, 0.3, z * 0.78, 0.26, 0.05, 0.12, STEEL); }
    for (const x of [-1.75, 1.75]) for (const z of [-0.8, 0.8]) wheelX(s, x, 0.33, z, 0.33, 0.16);
    for (let i = 0; i < 7; i++) s.lathe(-1.7 + i * 0.55, 1.1, i % 2 ? 0.25 : -0.25, [[0.045, 0], [0.05, 0.14], [0, 0.14]], 8, i % 3 ? [0.85, 0.62, 0.18] : WHITE);
    s.box(2.62, 1.05, 0, 0.1, 0.5, 0.1, INK); s.lathe(2.62, 1.5, 0, [[0.2, 0], [0.22, 0.03], [0.2, 0.06]], 14, INK);
  },
  partyWagon(s, p) { // an open flatbed with a rail and a roof of lights
    const c = tone(p.tone ?? "rose");
    s.box(-0.5, 0.5, 0, 6, 0.9, 2.3, c); s.box(-0.5, 1.4, 0, 6.1, 0.08, 2.4, WHITE);
    for (const z of [-1.12, 1.12]) for (const y of [1.85, 2.25]) s.box(-0.5, y, z, 6, 0.06, 0.06, STEEL);
    for (const x of [-3.5, -2, -0.5, 1, 2.5]) for (const z of [-1.12, 1.12]) s.box(x, 1.4, z, 0.07, 1.9, 0.07, STEEL);
    s.box(-0.5, 3.3, 0, 6.2, 0.1, 2.5, INK); for (let i = 0; i < 12; i++) for (const z of [-1.2, 1.2]) s.box(-3.4 + i * 0.53, 3.22, z, 0.1, 0.1, 0.1, i % 2 ? tone("yellow") : tone("teal"));
    s.box(3.35, 0.5, 0, 1.5, 0.9, 2.0, c); s.prism([[2.6, 1.4, 0.98], [3.9, 1.4, 0.92], [3.9, 1.4, -0.92], [2.6, 1.4, -0.98]], [[2.6, 2.35, 0.92], [3.2, 2.35, 0.86], [3.2, 2.35, -0.86], [2.6, 2.35, -0.92]], GLASS);
    for (const x of [-2.4, 3.2]) for (const z of [-0.98, 0.98]) wheelX(s, x, 0.45, z, 0.45, 0.28);
    for (const x of [-2.6, -1, 0.6]) s.box(x, 1.48, 0, 0.9, 0.42, 0.5, WHITE);
  },
  trash(s) { s.lathe(0, 0, 0, [[0.3, 0], [0.33, 0.1], [0.33, 0.85], [0.36, 0.88], [0.3, 1.0], [0.14, 1.12], [0, 1.14]], 12, INK); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s.box(Math.sin(a) * 0.335, 0.12, Math.cos(a) * 0.335, 0.035, 0.7, 0.035, shade(INK, 1.8), a); } },
  newsBoxes(s) { ([[-0.55, "awningRed"], [0, "blue"], [0.55, "yellow"]] as const).forEach(([x, t]) => { s.box(x, 0.38, 0, 0.44, 0.62, 0.4, tone(t)); s.box(x, 0, 0, 0.12, 0.4, 0.12, INK); s.box(x, 0.02, 0, 0.36, 0.05, 0.36, INK); s.box(x, 0.56, 0.2, 0.34, 0.34, 0.03, GLASS); }); },
  busker(s) { // the amp, the stool and the open guitar case that never close
    s.box(-0.62, 0, 0, 0.55, 0.62, 0.34, INK); s.box(-0.62, 0.08, 0.175, 0.47, 0.42, 0.02, [0.45, 0.4, 0.32]); s.box(-0.62, 0.62, 0, 0.3, 0.04, 0.06, STEEL);
    s.lathe(0.1, 0.62, -0.1, [[0.18, 0], [0.18, 0.05], [0, 0.05]], 12, WOOD); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; s.limb([[0.1 + Math.sin(a) * 0.2, 0, -0.1 + Math.cos(a) * 0.2, 0.018], [0.1 + Math.sin(a) * 0.1, 0.62, -0.1 + Math.cos(a) * 0.1, 0.018]], 5, WOOD); }
    s.box(0.15, 0.0, 0.72, 1.25, 0.1, 0.42, INK); s.box(0.15, 0.1, 0.72, 1.12, 0.012, 0.32, RED); for (let i = 0; i < 9; i++) s.box(-0.25 + ((i * 37) % 90) / 110, 0.115, 0.62 + ((i * 53) % 20) / 100, 0.11, 0.006, 0.05, tone("green"), i);
    s.limb([[0.42, 0, 0.25, 0.012], [0.42, 1.42, 0.25, 0.012]], 5, INK); s.limb([[0.42, 1.42, 0.25, 0.012], [0.16, 1.5, 0.12, 0.024]], 6, INK); s.lathe(0.42, 0, 0.25, [[0.15, 0], [0.15, 0.03], [0, 0.03]], 10, INK);
    s.box(0, 0.38, 0.76, 0.94, 0.66, 0.03, WOOD); for (const x of [-0.4, 0.4]) s.box(x, 0, 0.74, 0.04, 0.5, 0.04, WOOD);
  },
  bench(s) { for (let i = 0; i < 4; i++) s.box(0, 0.43, -0.18 + i * 0.12, 1.75, 0.045, 0.09, WOOD); for (let i = 0; i < 3; i++) s.box(0, 0.58 + i * 0.13, -0.27, 1.75, 0.09, 0.045, WOOD); for (const x of [-0.75, 0.75]) { s.box(x, 0, 0, 0.07, 0.43, 0.46, INK); s.box(x, 0.43, -0.3, 0.07, 0.48, 0.05, INK); s.box(x, 0.64, 0, 0.07, 0.04, 0.46, INK); } },
  planter(s) { s.box(0, 0, 0, 6.2, 0.5, 2.2, [0.68, 0.66, 0.62]); s.box(0, 0.5, 0, 5.7, 0.06, 1.7, [0.24, 0.17, 0.12]); for (let i = 0; i < 22; i++) { const x = -2.6 + ((i * 47) % 52) / 10, z = -0.65 + ((i * 29) % 13) / 10; s.lathe(x, 0.54, z, [[0.2, 0], [0.3, 0.2], [0.18, 0.42], [0, 0.5]], 7, mixRgb([0.2, 0.36, 0.16], [0.42, 0.52, 0.24], (i % 5) / 4)); } },
  shelter(s) { // a slab to stand on, back wall, side pane, bench, and a roof that carries the sign
    s.box(0, -0.6, 0.5, 3.8, 0.66, 2.9, [0.66, 0.64, 0.6]);
    for (const x of [-1.5, 1.5]) for (const z of [-0.62, 0.62]) s.box(x, 0, z, 0.08, 2.4, 0.08, INK);
    s.box(0, 2.4, 0, 3.4, 0.12, 1.6, INK); s.box(0, 2.3, 0.74, 2.7, 0.5, 0.06, INK); s.box(0, 0.3, -0.62, 2.9, 1.8, 0.04, mixRgb(GLASS, WHITE, 0.45)); s.box(-1.5, 0.3, 0, 0.04, 1.8, 1.14, mixRgb(GLASS, WHITE, 0.45));
    s.box(0, 0.44, -0.36, 2.2, 0.07, 0.4, WOOD); for (const x of [-0.9, 0.9]) s.box(x, 0, -0.36, 0.07, 0.44, 0.34, INK);
  },
  picnic(s) { s.box(0, 0.72, 0, 1.9, 0.06, 0.78, WOOD); for (const z of [-0.7, 0.7]) s.box(0, 0.43, z, 1.9, 0.05, 0.28, WOOD); for (const x of [-0.7, 0.7]) { s.box(x, 0.36, 0, 0.09, 0.08, 1.5, INK); s.box(x, 0, 0, 0.09, 0.72, 0.12, INK); s.box(x, 0, 0, 0.09, 0.05, 1.3, INK); } s.box(0.1, 0.78, 0.1, 0.28, 0.05, 0.2, RED); s.lathe(-0.4, 0.78, -0.1, [[0.05, 0], [0.06, 0.15], [0, 0.15]], 8, WHITE); },
  barrels(s) { for (const [x, z] of [[-0.4, 0], [0.4, 0.1]] as const) { s.lathe(x, 0, z, [[0.27, 0], [0.34, 0.3], [0.35, 0.45], [0.34, 0.6], [0.27, 0.9], [0, 0.9]], 12, WOOD); for (const y of [0.14, 0.32, 0.56, 0.74]) s.lathe(x, y, z, [[0.33, 0], [0.352, 0.01], [0.352, 0.05], [0.33, 0.06]], 12, INK); } },
  bikeRack(s) { for (let i = 0; i < 4; i++) s.limb([[-1.2 + i * 0.8, 0, -0.35, 0.025], [-1.2 + i * 0.8, 0.8, -0.3, 0.025], [-1.2 + i * 0.8, 0.8, 0.3, 0.025], [-1.2 + i * 0.8, 0, 0.35, 0.025]], 6, STEEL); },
  guitarStatue(s) { // a big painted guitar on a drum, as the city puts on its corners
    s.lathe(0, 0, 0, [[0.62, 0], [0.62, 0.35], [0.55, 0.4], [0, 0.4]], 18, [0.62, 0.6, 0.57]);
    const half: readonly (readonly [number, number])[] = [[0, 0.42], [0.42, 0.45], [0.56, 0.72], [0.5, 1.02], [0.32, 1.22], [0.36, 1.42], [0.4, 1.56], [0.26, 1.74], [0.06, 1.78], [0.055, 2.95], [0.12, 3.0], [0.11, 3.42], [0, 3.46]];
    const strip = (z0: number, z1: number, c: Rgb): void => { for (let i = 0; i + 1 < half.length; i++) { const [x0, y0] = half[i]!, [x1, y1] = half[i + 1]!; s.prism([[-x0, y0, z0], [x0, y0, z0], [x1, y1, z0], [-x1, y1, z0]], [[-x0, y0, z1], [x0, y0, z1], [x1, y1, z1], [-x1, y1, z1]], y0 > 1.7 ? INK : c); } };
    strip(-0.1, 0.1, tone("teal"));
    s.box(0, 0.72, 0.11, 0.34, 0.07, 0.03, INK); s.box(0, 1.28, 0.11, 0.2, 0.2, 0.012, INK, 0); s.box(0, 1.55, 0.11, 0.075, 1.5, 0.03, [0.3, 0.2, 0.14]); for (const x of [-0.022, 0, 0.022]) s.box(x, 0.76, 0.135, 0.006, 2.4, 0.006, WHITE);
    for (const [x, y, c] of [[-0.32, 0.7, "yellow"], [0.36, 0.86, "rose"], [-0.22, 1.05, "trimWhite"], [0.26, 1.5, "yellow"], [-0.26, 1.52, "awningRed"]] as const) s.box(x, y, 0.1, 0.13, 0.13, 0.012, tone(c), 0);
  },
  mailbox(s) { const c: Rgb = [0.1, 0.24, 0.5]; s.box(0, 0.3, 0, 0.56, 0.72, 0.56, c); s.prism([[-0.28, 1.02, 0.28], [0.28, 1.02, 0.28], [0.28, 1.02, -0.28], [-0.28, 1.02, -0.28]], [[-0.28, 1.24, 0.12], [0.28, 1.24, 0.12], [0.28, 1.24, -0.12], [-0.28, 1.24, -0.12]], c); for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) s.box(x, 0, z, 0.07, 0.3, 0.07, c); },
};
/** Rough radius of the ground a piece takes, for people who walk round it. */
const REACH: Record<PieceKind, number> = { hotdogCart: 1.0, foodTruck: 2.4, canopy: 0, pedalTavern: 2.2, partyWagon: 2.6, trash: 0.4, newsBoxes: 0.8, busker: 0.9, bench: 0.8, planter: 2.4, shelter: 0, picnic: 1.1, barrels: 0.8, bikeRack: 1.1, guitarStatue: 0.65, mailbox: 0.4 };

/** Splits a long mesh by the chunk each triangle lies in, so far pieces are skipped and near ones are solid. */
export function byChunk(m: MeshData): Map<string, { data: MeshData; x: number; z: number }> {
  const out = new Map<string, { data: MeshData; x: number; z: number; ids: Map<number, number> }>();
  for (let i = 0; i < m.indices.length; i += 3) {
    const tri = [m.indices[i]!, m.indices[i + 1]!, m.indices[i + 2]!], x = tri.reduce((s, v) => s + m.positions[v * 3]!, 0) / 3, z = tri.reduce((s, v) => s + m.positions[v * 3 + 2]!, 0) / 3, { cx, cz } = chunkOf({ x, z }), key = `${cx},${cz}`;
    if (!out.has(key)) out.set(key, { data: emptyMesh(), x, z, ids: new Map() });
    const { data, ids } = out.get(key)!;
    for (const v of tri) {
      let id = ids.get(v);
      if (id === undefined) { ids.set(v, (id = data.positions.length / 3)); data.positions.push(...m.positions.slice(v * 3, v * 3 + 3)); data.normals.push(...m.normals.slice(v * 3, v * 3 + 3)); data.uvs.push(...m.uvs.slice(v * 2, v * 2 + 2)); data.colors.push(...m.colors.slice(v * 4, v * 4 + 4)); }
      data.indices.push(id);
    }
  }
  return out;
}

/** One lantern: fluted black post, a crossarm along the street, two glass lanterns. `lit` holds what glows. */
export function lantern(iron: MeshData, lit: MeshData, coarse: boolean): void {
  const s = new Sculpt(iron, [0, 0, 0]), g = new Sculpt(lit, [0, 0, 0]), n = coarse ? 5 : 10;
  s.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.12], [0.14, 0.2], [0.13, 0.62], [0.09, 0.72], [0.065, 0.9], [0.05, 3.9], [0.075, 3.95], [0.05, 4.02], [0.02, 4.55], [0, 4.6]], n, INK);
  s.box(0, 3.86, 0, 1.3, 0.055, 0.055, INK);
  for (const x of [-0.6, 0.6]) {
    if (!coarse) { s.limb([[x * 0.25, 3.45, 0, 0.018], [x * 0.7, 3.62, 0, 0.018], [x * 0.9, 3.86, 0, 0.018]], 5, INK); for (let i = 0; i < 4; i++) { const a = i * (Math.PI / 2) + Math.PI / 4; s.limb([[x + Math.sin(a) * 0.12, 3.94, Math.cos(a) * 0.12, 0.012], [x + Math.sin(a) * 0.19, 4.34, Math.cos(a) * 0.19, 0.012]], 4, INK); } }
    s.lathe(x, 3.9, 0, [[0.05, 0], [0.13, 0.04], [0, 0.05]], n, INK); s.lathe(x, 4.34, 0, [[0.23, 0], [0.2, 0.05], [0.06, 0.2], [0.03, 0.28], [0, 0.3]], n, INK);
    g.lathe(x, 3.95, 0, [[0.11, 0], [0.175, 0.39], [0, 0.39]], coarse ? 4 : 8, [1, 0.93, 0.76]);
  }
}
export function bollard(m: MeshData, coarse: boolean): void { new Sculpt(m, [0, 0, 0]).lathe(0, 0, 0, coarse ? [[0.085, 0], [0.085, 1.0], [0, 1.02]] : [[0.11, 0], [0.11, 0.03], [0.085, 0.04], [0.085, 0.98], [0.07, 1.02], [0, 1.03]], coarse ? 6 : 12, tone("roofTin")); }

/** Everything baked: the pieces, the shelters and the river railing, grouped by chunk. */
export function streetMeshes(groundAt: HeightAt): Map<string, { data: MeshData; x: number; z: number }> {
  const groups = new Map<string, { data: MeshData; x: number; z: number }>();
  const group = (x: number, z: number): MeshData => { const { cx, cz } = chunkOf({ x, z }), key = `${cx},${cz}`; if (!groups.has(key)) groups.set(key, { data: emptyMesh(), x, z }); return groups.get(key)!.data; };
  // Portable pedestrian barriers mark the game boundary at each sidewalk. Leave the traffic lanes open.
  function barrier(u: number, w: number, turn: number): void {
    const { x, z, yaw } = place({ u, w, turn });
    const s = new Sculpt(group(x, z), [x, groundAt(x, z), z], yaw);
    for (const side of [-1, 1]) {
      s.box(side, -0.12, 0, 0.06, 1.22, 0.06, STEEL);
      s.box(side, -0.04, 0, 0.12, 0.1, 0.54, INK);
    }
    for (const h of [0.22, 1.04]) s.box(0, h, 0, 2.12, 0.06, 0.06, STEEL);
    for (let i = -5; i <= 5; i++) s.box(i / 6, 0.27, 0, 0.025, 0.78, 0.025, STEEL);
    s.box(0, 0.7, 0, 1.88, 0.24, 0.08, WHITE);
    for (let i = -2; i <= 2; i++) s.box(i * 0.38, 0.7, 0, 0.19, 0.24, 0.09, [1, 0.23, 0.035]);
  }
  // Seventh and First bend away from the grid. Use the actual crossing centers at the limits.
  for (const side of [-1, 1]) {
    for (const w of [STRIP.north, STRIP.south]) {
      const north = w === STRIP.north;
      for (const c of CROSS) {
        if (north && (c.u === -277 || c.u === 288)) continue;
        const center = c.u === -383 ? (north ? -378 : -389) : c.u === 288 ? 286 : c.u;
        for (const offset of [1.1, 3.2]) barrier(center + side * (c.half + offset), w, 90);
      }
    }
    for (const offset of [12.7, 14.8]) barrier(STRIP.west, side * offset, 0);
  }
  for (const p of PIECES) { const at = place(p); DRAW[p.kind](new Sculpt(group(at.x, at.z), [at.x, groundAt(at.x, at.z), at.z], at.yaw), p); }
  for (const c of CLOSURE) { const at = place(c); new Sculpt(group(at.x, at.z), [at.x, groundAt(at.x, at.z), at.z]).lathe(0, 0, 0, [[0.17, 0], [0.17, 0.07], [0, 0.075]], 14, tone("roofTin")); }
  for (const { at } of STOPS) DRAW.shelter(new Sculpt(group(at.x, at.z), [at.x, groundAt(at.x, at.z), at.z], at.yaw), PIECES[0]!);
  for (let i = 0; i + 1 < RIVER_WALL.length; i++) {
    const a = RIVER_WALL[i]!, b = RIVER_WALL[i + 1]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 2.2));
    for (let k = 0; k < n; k++) {
      const p = (t: number): [number, number] => street(a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n), [x0, z0] = p(k), [x1, z1] = p(k + 1), y0 = groundAt(x0, z0), y1 = groundAt(x1, z1);
      const midW = a[1] + (b[1] - a[1]) * (k + .5) / n;
      if (Math.abs(midW - riverSteps.center) < riverSteps.width) continue;
      if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
      const s = new Sculpt(group(x0, z0), [x0, 0, z0]), dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = (-dz / l) * 0.03, nz = (dx / l) * 0.03;
      s.box(0, y0 - 0.4, 0, 0.09, 1.55, 0.09, INK);
      const bar = (lo: number, hi: number, t: number): void => s.prism([[nx * t, y0 + lo, nz * t], [dx + nx * t, y1 + lo, dz + nz * t], [dx - nx * t, y1 + lo, dz - nz * t], [-nx * t, y0 + lo, -nz * t]], [[nx * t, y0 + hi, nz * t], [dx + nx * t, y1 + hi, dz + nz * t], [dx - nx * t, y1 + hi, dz - nz * t], [-nx * t, y0 + hi, -nz * t]], INK);
      bar(1.08, 1.16, 1.4); bar(0.1, 0.15, 1);
      for (let q = 1; q < 12; q++) s.box((dx * q) / 12, y0 + ((y1 - y0) * q) / 12 + 0.12, (dz * q) / 12, 0.024, 0.98, 0.024, INK);
    }
  }
  return groups;
}

/** Pure: the river, one surface from bank to bank in slightly different blues. The banks rise out of it. */
export function riverMesh(): MeshData {
  const m = emptyMesh(), [x, z] = street(0, 0), s = new Sculpt(m, [x, 0, z], (BROADWAY.grid * Math.PI) / 180), F = FAR_BANK, c = F.cell, [w0, w1] = F.w; // z runs along u, x along w
  for (let u = F.shore; u < F.u[0] + 6; u += c) for (let w = w0; w < w1; w += c) {
    const swell = 1 + 0.07 * Math.sin(u * 0.13 + w * 0.05) + 0.06 * Math.sin(w * 0.11 - u * 0.07) + 0.04 * Math.sin((u + w) * 0.9);
    s.face([[w, F.water, u], [w + c, F.water, u], [w + c, F.water, u + c], [w, F.water, u + c]], [w, -99, u], shade(B.bedColor as Rgb, swell));
  }
  return m;
}
/** Pure: the opposite bank, as scenery. */
export function farBank(): MeshData {
  const m = emptyMesh(), [x, z] = street(0, 0), s = new Sculpt(m, [x, 0, z], (BROADWAY.grid * Math.PI) / 180), F = FAR_BANK, [w0, w1] = F.w, [low, high] = F.y; // z runs along u, x along w
  const lawn: Rgb = [0.3, 0.42, 0.2], n = 12, up: [number, number, number] = [0, -99, 400];
  for (let i = 0; i < n; i++) { const a = w0 + ((w1 - w0) * i) / n, b = w0 + ((w1 - w0) * (i + 1)) / n; s.face([[a, low, F.u[0]], [b, low, F.u[0]], [b, high, F.u[0] + 26], [a, high, F.u[0] + 26]], up, i % 2 ? lawn : shade(lawn, 1.06)); s.face([[a, high, F.u[0] + 26], [b, high, F.u[0] + 26], [b, high, F.u[1]], [a, high, F.u[1]]], up, lawn); }
  for (let i = 0; i < F.trees; i++) {
    const r = (k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, a = w0 + (w1 - w0) * r(1), u = F.u[0] + 16 + 34 * r(2), h = 8 + 7 * r(3), c = mixRgb([0.13, 0.25, 0.1], [0.32, 0.4, 0.15], r(4)), y = high - 1.5;
    s.box(a, y, u, 0.5, h * 0.4, 0.5, [0.25, 0.19, 0.14]); s.lathe(a, y + h * 0.25, u, [[h * 0.16, 0], [h * 0.34, h * 0.2], [h * 0.3, h * 0.5], [0, h * 0.78]], 7, c);
  }
  const D = F.stadium, ring = (k: number, y: number): [number, number, number][] => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return [D.w + Math.cos(a) * D.rz * k, high + y, D.u + Math.sin(a) * D.rx * k]; });
  s.prism(ring(0.9, 0), ring(1, D.h * 0.72), [0.7, 0.71, 0.73], "none"); s.prism(ring(1.04, D.h * 0.72), ring(1.04, D.h * 0.8), WHITE); s.prism(ring(1, D.h * 0.8), ring(0.7, D.h), [0.8, 0.82, 0.85], "top");
  return m;
}

/** The pedestrian bridge: ramp, deck, rails and trusses, solid under foot as far as the barrier. */
export function bridgeMesh(groundAt: HeightAt): MeshData {
  const m = emptyMesh(), [x, z] = street(0, 0), s = new Sculpt(m, [x, 0, z], (BROADWAY.grid * Math.PI) / 180), G = BRIDGE, [w0, w1] = G.w, deckTone: Rgb = [0.62, 0.59, 0.54], paint: Rgb = [0.55, 0.6, 0.63]; // z runs along u, x along w
  const y = (u: number): number => bridgeDeck(u) ?? G.deck.at(-1)![1], end = G.deck.at(-1)![0], from = G.deck[0]![0], down = (u: number, w: number): number => groundAt(...street(u, w)) - 0.6;
  const strip = (a: number, b: number, l: number, r: number, lo0: number, lo1: number, hi0: number, hi1: number, c: Rgb): void => s.prism([[l, lo0, a], [r, lo0, a], [r, lo1, b], [l, lo1, b]], [[l, hi0, a], [r, hi0, a], [r, hi1, b], [l, hi1, b]], c);
  for (let u = from; u < end - 0.1; u += 5) {
    const b = Math.min(end, u + 5), ya = y(u), yb = y(b), ramp = u < G.solid;
    strip(u, b, w0, w1, ramp ? Math.min(down(u, w0), ya - 0.5) : ya - 0.6, ramp ? Math.min(down(b, w0), yb - 0.5) : yb - 0.6, ya, yb, deckTone);
    if (u >= from + 5) for (const w of [w0 + 0.1, w1 - 0.1]) { // solid kerb, two rails and posts
      strip(u, b, w - 0.12, w + 0.12, ya, yb, ya + 0.3, yb + 0.3, deckTone);
      for (const h of [0.7, 1.12]) strip(u, b, w - 0.04, w + 0.04, ya + h, yb + h, ya + h + 0.07, yb + h + 0.07, INK);
      for (let k = 0; k < 10; k++) s.box(w, ya + ((yb - ya) * k) / 10, u + (k * (b - u)) / 10, 0.03, 1.12, 0.03, INK);
    }
  }
  const n = Math.round((G.trussTo - G.trussFrom) / G.panel);
  for (const w of [w0 - 0.25, w1 + 0.25]) for (let i = 0; i < n; i++) {
    const a = G.trussFrom + i * G.panel, b = a + G.panel, ya = y(a), yb = y(b), H = G.trussHeight, ta = i === 0 ? 0.4 : H, tb = i === n - 1 ? 0.4 : H, rod = (u: number, h: number, v: number, k: number, r: number): void => s.limb([[w, h, u, r], [w, k, v, r]], 4, paint);
    rod(a, ya - 0.5, b, yb - 0.5, 0.2); rod(a, ya + ta, b, yb + tb, 0.2);
    if (i) { rod(a, ya - 0.5, a, ya + H, 0.13); if (i % 2) rod(a, ya + H, b, yb - 0.4, 0.09); else rod(a, ya - 0.4, b, yb + tb, 0.09); }
  }
  for (const u of G.piers) for (const w of [w0 + 1.6, w1 - 1.6]) { const g = down(u, w); s.box(w, g, u, 1.5, y(u) - 0.6 - g, 1.7, [0.66, 0.64, 0.6]); }
  // The barrier, and the rest of the bridge going on without you.
  const yb = y(G.barrier); s.box((w0 + w1) / 2, yb + 0.9, G.barrier, w1 - w0 - 0.4, 0.24, 0.12, tone("orangePaint")); s.box((w0 + w1) / 2, yb + 0.35, G.barrier, w1 - w0 - 0.4, 0.24, 0.12, WHITE);
  for (let i = 0; i < 6; i++) s.box(w0 + 0.8 + i * 1.84, yb, G.barrier, 0.1, 1.3, 0.1, INK);
  for (let i = 0; i + 1 < G.beyond.length; i++) {
    const [ua, wa, ha] = G.beyond[i]!, [ub, wb, hb] = G.beyond[i + 1]!, half = (w1 - w0) / 2;
    s.prism([[wa - half, ha - 1.4, ua], [wa + half, ha - 1.4, ua], [wb + half, hb - 1.4, ub], [wb - half, hb - 1.4, ub]], [[wa - half, ha, ua], [wa + half, ha, ua], [wb + half, hb, ub], [wb - half, hb, ub]], deckTone);
    if (i === 0) for (const e of [-half, half]) for (let k = 0; k < 16; k++) {
      const at = (t: number, up: number): [number, number, number, number] => [wa + (wb - wa) * t + e, ha + up, ua + (ub - ua) * t, 0.16], a = k / 16, b = (k + 1) / 16;
      s.limb([at(a, 6.6), at(b, 6.6)], 3, paint); s.limb([at(a, 0), at(a, 6.6)], 3, paint); s.limb([k % 2 ? at(a, 6.6) : at(a, 0), k % 2 ? at(b, 0) : at(b, 6.6)], 3, paint);
    }
    s.box((wa + wb) / 2, -50, (ua + ub) / 2, 3, (ha + hb) / 2 + 48.6, 3, [0.66, 0.64, 0.6]);
  }
  return m;
}

/** The cars at the curb, which stand in one set with those of the other streets (stripYards.ts). */
export const broadwayCars = (): ParkedCar[] => PARKED.map((c) => ({ ...place(c), kind: c.kind, paint: c.paint }));

export function loadBroadwayStreet(scene: Scene, groundAt: HeightAt, colliders?: Colliders): System {
  const mat = new StandardMaterial("broadwayStreet", scene), lit = new StandardMaterial("broadwayLantern", scene);
  mat.specularColor = new Color3(0.14, 0.14, 0.14); lit.specularColor = Color3.Black(); lit.emissiveColor = Color3.Black(); lit.metadata = { glow: [...CONFIG.lamps.glow] };
  for (const [key, { data, x, z }] of streetMeshes(groundAt)) show(scene, `broadway_street_${key}`, data, mat, { x, z });
  const glow = emptyMesh(), flat = emptyMesh(), paving = mat.clone("broadwayPaving");
  paving.zOffset = -1; paving.zOffsetUnits = -CONFIG.paths.zOffsetUnits;
  for (const [name, data] of [["west", westFit(groundAt)], ["riverfront", riverFit(groundAt)], ["arena", arenaMesh(groundAt, glow)], ["fifth", fifthMesh(groundAt, flat)], ["fifth_back", fifthBackMesh(groundAt, glow, flat)]] as const) for (const [key, part] of byChunk(data)) show(scene, `broadway_${name}_${key}`, part.data, mat, { x: part.x, z: part.z });
  show(scene, "broadway_lane_slabs", flat, paving);
  laneLamps(groundAt, glow);
  show(scene, "broadway_landmark_lamps", glow, lit);
  loadBrickLane(scene, groundAt);
  const water = new StandardMaterial("broadwayRiver", scene);
  water.specularColor = new Color3(0.4, 0.42, 0.45); water.specularPower = 48;
  show(scene, "broadway_river", riverMesh(), water);
  show(scene, "broadway_east_bank", farBank(), mat);
  for (const [key, { data, x, z }] of byChunk(bridgeMesh(groundAt))) show(scene, `broadway_bridge_${key}`, data, mat, { x, z });
  for (const p of PIECES) { const r = REACH[p.kind], at = place(p); if (r) colliders?.add({ x: at.x, z: at.z, r, y0: groundAt(at.x, at.z), h: 1.1 }); }
  for (const t of TUBS) for (const e of [-1, 0, 1]) { const d = Math.max(t.a, t.b) - 0.5, [x, z] = street(t.u + (t.a > t.b ? e * d : 0), t.w + (t.b > t.a ? e * d : 0)); colliders?.add({ x, z, r: 0.6, y0: groundAt(x, z), h: 1.1 }); }
  const P = CONFIG.props, opts = (far: readonly number[]) => ({ farDist: propFar(scene, far), nearRadius: P.nearRadius, cosHalf: P.cosHalf, refillSec: P.refillSec });
  const mesh = (name: string, data: MeshData, m: StandardMaterial): Mesh => {
    const out = new Mesh(name, scene), v = new VertexData();
    v.positions = data.positions; v.normals = data.normals; v.indices = data.indices; v.colors = data.colors; v.applyToMesh(out); out.material = m; return out;
  };
  const set = (spots: readonly StreetSpot[], r: number, h: number, levels: Mesh[], far: readonly number[], solid = true): InstanceSet => {
    const m = new Float32Array(spots.length * 16);
    spots.forEach((p, i) => { const at = place(p), y = groundAt(at.x, at.z); writeMatrix(m, i, at.x, y, at.z, at.yaw, 1, 1, 1); if (solid) colliders?.add({ x: at.x, z: at.z, r, y0: y, h }); });
    return new InstanceSet(scene, levels, m, new Float32Array(spots.length * 4).fill(1), opts(far));
  };
  const near = [emptyMesh(), emptyMesh()], far = [emptyMesh(), emptyMesh()], posts = [emptyMesh(), emptyMesh()];
  lantern(near[0]!, near[1]!, false); lantern(far[0]!, far[1]!, true); bollard(posts[0]!, false); bollard(posts[1]!, true);
  const S = B.street, sets = [
    set(LANTERNS, 0.2, 4.6, [mesh("broadwayPost0", near[0]!, mat), mesh("broadwayPost1", far[0]!, mat)], S.lampFar),
    set(LANTERNS, 0, 0, [mesh("broadwayLight0", near[1]!, lit), mesh("broadwayLight1", far[1]!, lit)], S.lampFar, false),
    set(BOLLARDS, 0.12, 1.0, [mesh("broadwayBollard0", posts[0]!, mat), mesh("broadwayBollard1", posts[1]!, mat)], S.bollardFar),
  ];
  return { update: (dt) => sets.forEach((s) => s.update(dt)), dispose: () => sets.forEach((s) => s.dispose()) };
}
