import { type Mesh, type Scene, type StandardMaterial, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { MeshData } from "./buildingGeometry";
import { vertexColorMaterial } from "../player/avatar";
import { axles, type BikeModel, isBike, isScooter, pedalAt, type RideModel, type ScooterModel } from "../player/rideFit";
import type { CarLamps } from "./carLightMath";
import { add, deg, Geo, mix, type RGB, shift, type V } from "./meshGeo";

const T = CONFIG.traffic;
const TIRE: RGB = [0.08, 0.08, 0.09], RIM: RGB = [0.75, 0.75, 0.78], METAL: RGB = [0.3, 0.3, 0.33], DARK: RGB = [0.1, 0.1, 0.12];
const LAMP: RGB = [1, 0.96, 0.75], TAIL: RGB = [0.8, 0.08, 0.06];
const WICKER: RGB = [0.72, 0.53, 0.3], WICKER_RIM: RGB = [0.5, 0.34, 0.17], GRIP: RGB = [0.17, 0.17, 0.18], PAINT: RGB = [0.1, 0.5, 0.95];

/** Outer half of a round tire as (radius, x) points; the 6 edges between them are rubber, callers close the loop with the rim. */
const RUBBER_EDGES = 6;
const tireArc = (r: number, tube: number): [number, number][] =>
  Array.from({ length: 7 }, (_, k): [number, number] => { const a = (-90 + k * 30) * deg; return [r - tube + tube * Math.cos(a), tube * Math.sin(a)]; });
const tirePaint = (j: number): RGB => (j < RUBBER_EDGES ? TIRE : RIM);

interface Sources { mat: StandardMaterial; crank: Mesh; pedal: Mesh; models: Map<RideModel, { frame: Mesh; wheel: Mesh }> }
const sources = new WeakMap<Scene, Sources>();

/** One bike, scooter or onewheel. pedals (bikes only): cranks, right pedal, left pedal. */
export interface RideRig { root: TransformNode; wheels: TransformNode[]; pedals: TransformNode[] }

/** A ride to place in the world: local +z is forward, origin at ground level under the rider. Everything is an instance of meshes the whole scene
 * shares (parked, crowd and other players' rides alike), so a model costs two draw calls however many are out. */
export function buildRide(scene: Scene, model: RideModel): RideRig {
  let src = sources.get(scene);
  if (!src) { const mat = vertexColorMaterial(scene, "rides"); sources.set(scene, (src = { mat, ...buildCrankMeshes(scene, mat), models: new Map() })); }
  let meshes = src.models.get(model);
  if (!meshes) src.models.set(model, (meshes = buildRideMeshes(scene, model, src.mat)));
  const root = new TransformNode(model, scene), R = CONFIG.rideModel[model].wheelR;
  meshes.frame.createInstance(model).parent = root;
  const wheels = axles(model).map((z) => {
    const n = new TransformNode("wheel", scene);
    n.parent = root;
    n.position.set(0, R, z);
    meshes.wheel.createInstance("wheel").parent = n;
    return n;
  });
  const pedals = isBike(model) ? [src.crank, src.pedal, src.pedal].map((m) => { const n = m.createInstance(m.name); n.parent = root; return n; }) : [];
  turnPedals(pedals, model, Math.PI / 3);
  return { root, wheels, pedals };
}

/** Turn a bike's cranks to an angle, pedals level. Nothing to do on the others. */
export function turnPedals([crank, right, left]: readonly TransformNode[], model: RideModel, angle: number): void {
  if (!crank || !isBike(model)) return;
  crank.position.set(0, CONFIG.rideModel[model].bbY, CONFIG.rideModel[model].bbZ);
  crank.rotation.x = angle;
  for (const [node, side] of [[right!, 1], [left!, -1]] as const) {
    const q = pedalAt(angle, side, model);
    node.position.set(q.x, q.y, q.z);
  }
}

/** The turning parts of a bike: cranks centered on the bottom bracket (right pedal up), and one pedal centered on its top face. */
export function buildCrankMeshes(scene: Scene, mat: StandardMaterial): { crank: Mesh; pedal: Mesh } {
  const M = CONFIG.rideModel.bike, c = new Geo(), p = new Geo();
  for (const s of [1, -1]) c.rod([s * 0.075, 0, 0], [s * 0.085, s * M.crankR, 0], 0.012, METAL, 4);
  p.box([0, -0.01, 0], 0.09, 0.02, 0.06, DARK);
  return { crank: c.toMesh("bikeCrank", scene, mat), pedal: p.toMesh("bikePedal", scene, mat) };
}

export function buildRideMeshes(scene: Scene, model: RideModel, mat: StandardMaterial): { frame: Mesh; wheel: Mesh } {
  const f = new Geo(), w = new Geo();
  if (isScooter(model)) scooter(f, w, model);
  else if (model === "onewheel") onewheel(f, w);
  else bike(f, w, model);
  return { frame: f.toMesh(model + "Frame", scene, mat), wheel: w.toMesh(model + "Wheel", scene, mat) };
}

/** What sets one bike apart from the next, in meters. tube: tire half width. bar: the right half of the handlebar from its middle (rideModel barY, barZ)
 * as (x, up, ahead), mirrored; grip: the first bar point that is wrapped. pipe: how thick the frame tubes are next to the city bike's. */
interface BikeStyle { col: RGB; tube: number; pipe: number; spokes: number; grip: number; bar: readonly V[]; rim?: RGB; saddle?: RGB; wall?: RGB; fenders?: true }
const STYLES: Record<BikeModel, BikeStyle> = {
  bike: { col: [0.85, 0.3, 0.15], tube: 0.022, pipe: 1, spokes: 10, grip: 1, bar: [[0.08, 0, 0], [0.2, 0.008, -0.02], [0.29, 0, -0.05]], fenders: true }, // swept back city bars
  roadBike: { col: [0.93, 0.93, 0.9], tube: 0.014, pipe: 0.85, spokes: 12, grip: 1, rim: [0.16, 0.16, 0.18],
    bar: [[0.06, 0, 0], [0.19, 0, 0.005], [0.2, 0.01, 0.09], [0.205, -0.05, 0.13], [0.21, -0.115, 0.09], [0.215, -0.13, 0]] }, // drops
  mountainBike: { col: [0.2, 0.75, 0.2], tube: 0.032, pipe: 1.35, spokes: 10, grip: 1, rim: [0.12, 0.12, 0.13], bar: [[0.06, 0, 0], [0.24, 0.015, -0.01], [0.37, 0.022, -0.03]] },
  cruiser: { col: [0.35, 0.75, 0.78], tube: 0.028, pipe: 1.15, spokes: 10, grip: 3, wall: [0.93, 0.9, 0.82], saddle: [0.45, 0.26, 0.13], fenders: true,
    bar: [[0.06, 0, 0], [0.2, 0.07, 0.01], [0.29, 0.075, -0.07], [0.3, 0.055, -0.17], [0.305, 0.04, -0.3]] }, // long bars back to an upright rider
  bmx: { col: [0.55, 0.2, 0.8], tube: 0.027, pipe: 1.2, spokes: 12, grip: 3, rim: [0.95, 0.75, 0.1], bar: [[0.05, 0, 0], [0.17, 0.2, -0.02], [0.24, 0.212, -0.03], [0.36, 0.22, -0.06]] }, // high rise
};

function bike(f: Geo, w: Geo, model: BikeModel): void {
  const M = CONFIG.rideModel[model], S = STYLES[model], R = M.wheelR, col = S.col, k = S.pipe;
  const hubF: V = [0, R, M.frontZ], hubR: V = [0, R, M.rearZ], bb: V = [0, M.bbY, M.bbZ];
  const steer: V = [0, M.barY - 0.1, M.barZ - 0.04], axis = (t: number) => mix(hubF, steer, t);
  const crown = (R + S.tube + 0.012) / Math.hypot(steer[1] - hubF[1], steer[2] - hubF[2]); // the fork closes just over the tire
  const head0 = axis(crown + 0.05), head1 = axis(1), seat: V = [0, M.seatY - 0.03, M.seatZ], st = mix(bb, seat, model === "bmx" ? 0.8 : model === "mountainBike" ? 0.68 : 0.82);
  // Diamond frame, rear triangle on both sides, fork blades converging on the crown.
  f.rod(bb, st, 0.022 * k, col); f.rod(bb, head0, 0.025 * k, col); f.rod(head0, head1, 0.03 * k, col, 8);
  if (model === "cruiser") { // two swooping top tubes, dipping to a low step-through
    const sweep = (a: V, b: V, sag: number): void => { let p = a; for (let i = 1; i <= 5; i++) { const t = i / 5, q = add(mix(a, b, t), [0, -sag * 4 * t * (1 - t), 0]); f.rod(p, q, 0.02, col); p = q; } };
    sweep(st, axis(0.97), 0.1); sweep(mix(bb, st, 0.55), head0, 0.09);
  } else f.rod(st, axis(0.95), 0.02 * k, col);
  for (const s of [-1, 1]) {
    f.rod(shift(bb, s * 0.035), shift(hubR, s * 0.06), 0.012 * k, col);
    f.rod(shift(st, s * 0.015), shift(hubR, s * 0.06), 0.011 * k, col);
    if (model === "mountainBike") { // suspension: slim stanchions into fat dark lowers
      f.rod(shift(hubF, s * 0.055), shift(axis(crown * 0.6), s * 0.05), 0.025, DARK, 6, true);
      f.rod(shift(axis(crown * 0.58), s * 0.05), shift(axis(crown), s * 0.05), 0.016, RIM);
    } else f.rod(shift(hubF, s * 0.05), shift(axis(crown), s * 0.03), 0.014 * k, model === "roadBike" ? col : METAL);
  }
  f.rod(shift(axis(crown), -0.06), shift(axis(crown), 0.06), 0.018 * k, METAL, 6, true); // fork crown
  f.rod(st, seat, 0.013, METAL); // seatpost
  f.rod(head1, [0, M.barY, M.barZ], 0.016 * k, METAL); // stem
  // Handlebar: both halves, wrapped from the grip on.
  const bar = S.bar.map(([x, y, z]): V => [x, M.barY + y, M.barZ + z]), flip = ([x, y, z]: V): V => [-x, y, z];
  f.rod(flip(bar[0]!), bar[0]!, 0.013, METAL, 5);
  for (let i = 0; i < bar.length - 1; i++) for (const side of [(v: V) => v, flip])
    f.rod(side(bar[i]!), side(bar[i + 1]!), i < S.grip ? 0.012 : 0.019, i < S.grip ? METAL : DARK, i < S.grip ? 5 : 6, i >= S.grip);
  if (model === "roadBike") for (const s of [-1, 1]) f.rod([s * 0.2, M.barY + 0.005, M.barZ + 0.07], [s * 0.2, M.barY + 0.055, M.barZ + 0.13], 0.017, DARK, 6, true); // brake hoods
  if (model === "bmx") { // padded crossbar, and pegs on both axles
    f.rod([-0.125, M.barY + 0.13, M.barZ - 0.013], [0.125, M.barY + 0.13, M.barZ - 0.013], 0.024, S.rim!, 6, true);
    for (const h of [hubF, hubR]) f.rod(shift(h, -0.15), shift(h, 0.15), 0.019, RIM, 6, true);
  }
  // Saddle: narrow nose, wide back. The cruiser's is a broad sprung one.
  const wide = model === "cruiser" ? 1.35 : 1;
  const sad: [number, number, number, number][] = [[0.13, 0.022, 0.016, -0.01], [0.07, 0.035, 0.022, 0], [0, 0.06, 0.028, 0.005], [-0.07, 0.085, 0.032, 0.008], [-0.1, 0.075, 0.026, 0.006]];
  f.loft(sad.map(([dz, rx, ry, dy]) => Array.from({ length: 6 }, (_, i): V => [rx * wide * Math.cos((i / 6) * Math.PI * 2), M.seatY + dy + ry * Math.sin((i / 6) * Math.PI * 2), M.seatZ + dz])), S.saddle ?? DARK, { caps: true });
  // Drivetrain on the right (+x): chainring, chain runs, cranks and pedals.
  const ringR = model === "bmx" ? 0.075 : 0.1, ring: [number, number][] = [[ringR, -0.005], [ringR, 0.005], [0.02, 0.005], [0.02, -0.005]];
  f.lathe(shift(bb, 0.06), ring, 10, METAL);
  for (const s of [1, -1]) f.rod([0.06, bb[1] + s * ringR, bb[2]], [0.06, hubR[1] + s * 0.04, hubR[2]], 0.005, DARK, 4);
  if (S.fenders) {
    const wide = S.tube + 0.008;
    f.arc(hubF, R + 0.035, -35, 75, 6, wide, 0.008, col);
    f.arc(hubR, R + 0.035, -115, 25, 7, wide, 0.008, col);
    f.box([0, R + (R + 0.04) * Math.cos(60 * deg), M.rearZ - (R + 0.04) * Math.sin(60 * deg)], 0.05, 0.03, 0.015, TAIL); // reflector
  }
  if (model === "cruiser") basket(f, [0, M.barY - 0.17, M.barZ + 0.2]);
  // Wheel: rubber torus, rim band, hub and laced spokes.
  const inner = R - S.tube * 2 - 0.001;
  w.lathe([0, 0, 0], [...tireArc(R, S.tube), [inner, S.tube * 0.55], [inner, -S.tube * 0.55]], 12, (j) => (j < RUBBER_EDGES ? (S.wall && (j === 0 || j === 5) ? S.wall : TIRE) : S.rim ?? RIM));
  w.rod([-0.04, 0, 0], [0.04, 0, 0], 0.02, RIM, 6, true);
  for (let i = 0; i < S.spokes; i++) {
    const a = (i / S.spokes) * Math.PI * 2, s = i % 2 ? 1 : -1;
    w.rod([s * 0.03, 0.02 * Math.cos(a), 0.02 * Math.sin(a)], [0, inner * Math.cos(a + 0.25), inner * Math.sin(a + 0.25)], 0.004, RIM, 3);
  }
}

/** A wicker basket, open on top, with its floor centered on c. */
function basket(f: Geo, c: V): void {
  const [x, y, z] = c, W = 0.36, D = 0.26, H = 0.2, T2 = 0.012;
  f.box([x, y, z], W, T2, D, WICKER);
  for (const s of [-1, 1]) {
    f.box([x + s * W / 2, y + H / 2, z], T2, H, D, WICKER);
    f.box([x, y + H / 2, z + s * D / 2], W, H, T2, WICKER);
    f.rod([x + s * W / 2, y + H, z - D / 2], [x + s * W / 2, y + H, z + D / 2], 0.014, WICKER_RIM, 5);
    f.rod([x - W / 2, y + H, z + s * D / 2], [x + W / 2, y + H, z + s * D / 2], 0.014, WICKER_RIM, 5);
    f.rod([x - W / 2, y + H * 0.45, z + s * (D / 2 + 0.006)], [x + W / 2, y + H * 0.45, z + s * (D / 2 + 0.006)], 0.007, WICKER_RIM, 4);
  }
}

/** A board on one fat wheel: two rails past the tire, a grip pad for each foot, bumpers turned up at the ends, and a fender. */
function onewheel(f: Geo, w: Geo): void {
  const M = CONFIG.rideModel.onewheel, R = M.wheelR, X = 0.115, top = M.deckY;
  for (const s of [-1, 1]) f.box([s * X, top - 0.04, 0], 0.03, 0.045, 0.62, [0.62, 0.63, 0.66]);
  f.rod([-X, R, 0], [X, R, 0], 0.02, METAL, 6); // axle
  for (const s of [-1, 1]) {
    // Pad section by section, tail to tip: (z, half width, top height).
    const slab = ([z, hw, y]: readonly [number, number, number]): V[] => [[-hw, y, s * z], [hw, y, s * z], [hw, y - 0.05, s * z], [-hw, y - 0.05, s * z]];
    f.loft(([[0.165, 0.125, top], [0.35, 0.125, top], [0.385, 0.12, top + 0.012]] as const).map(slab), (_i, j) => (j === 0 ? GRIP : DARK), { caps: true });
    f.loft(([[0.385, 0.122, top + 0.013], [0.425, 0.1, top + 0.03]] as const).map(slab), PAINT, { caps: true }); // bumper
    f.box([0, top - 0.005, s * 0.42], 0.13, 0.016, 0.02, s > 0 ? LAMP : TAIL); // white light ahead, red behind
  }
  f.arc([0, R, 0], R + 0.018, -58, 58, 8, M.tireHalf + 0.012, 0.008, PAINT);
  // Wheel: a wide, nearly square kart tire around a hub motor.
  const t = M.tireHalf, side: [number, number][] = [[R - 0.075, -t * 0.8], [R - 0.03, -t], [R - 0.006, -t * 0.72], [R, -t * 0.3], [R, t * 0.3], [R - 0.006, t * 0.72], [R - 0.03, t], [R - 0.075, t * 0.8]];
  w.lathe([0, 0, 0], [...side, [0, t * 0.6], [0, -t * 0.6]], 16, (j) => (j < side.length - 1 ? TIRE : RIM));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = (i / 5) * Math.PI * 2; w.rod([s * t * 0.7, 0.045 * Math.cos(a), 0.045 * Math.sin(a)], [s * (t * 0.7 + 0.012), 0.045 * Math.cos(a), 0.045 * Math.sin(a)], 0.009, METAL, 5, true); } // bolts, so it is seen to turn
}

/** What sets one scooter apart, in meters. tube: tire half width. deck: half width, then where it ends ahead and behind. thick: how far it hangs down. pipe: how thick the tubes are
 * next to the electric one's. bar: half its width. lamps: headlights across the stem. */
interface ScooterStyle { col: RGB; tube: number; deck: V; thick: number; pipe: number; bar: number; lamps: readonly number[] }
const SCOOTER_STYLES: Record<ScooterModel, ScooterStyle> = {
  scooter: { col: [0.1, 0.7, 0.45], tube: 0.022, deck: [0.075, 0.37, -0.37], thick: 0.025, pipe: 1, bar: 0.27, lamps: [0] },
  kickScooter: { col: [0.86, 0.17, 0.24], tube: 0.014, deck: [0.056, 0.29, -0.31], thick: 0.01, pipe: 0.72, bar: 0.22, lamps: [] }, // a bare folding push scooter
  trailScooter: { col: [0.96, 0.47, 0.08], tube: 0.046, deck: [0.11, 0.42, -0.4], thick: 0.08, pipe: 1.45, bar: 0.36, lamps: [-0.055, 0.055] }, // fat tires, a deck full of battery
};

function scooter(f: Geo, w: Geo, model: ScooterModel): void {
  const M = CONFIG.rideModel[model], R = M.wheelR, S = SCOOTER_STYLES[model], { col, tube, pipe: k } = S, [half, ahead, behind] = S.deck;
  const hubF: V = [0, R, M.frontZ], hubR: V = [0, R, M.rearZ], top: V = [0, M.barY, M.barZ], axis = (t: number) => mix(hubF, top, t);
  // Deck: rounded slab with dark grip tape on top.
  const deck = ([z, hw]: readonly [number, number]): V[] => {
    const t = M.deckY + 0.02, b = M.deckY - S.thick, mid = M.deckY;
    return [[-hw, t, z], [hw, t, z], [hw + 0.012, mid, z], [hw, b, z], [-hw, b, z], [-hw - 0.012, mid, z]];
  };
  const deckZ: [number, number][] = [[ahead, half - 0.025], [ahead - 0.06, half], [behind + 0.07, half], [behind, half - 0.02]];
  f.loft(deckZ.map(deck), (_i, j) => (j === 0 ? DARK : col), { caps: true });
  const crown = Math.max(0.17, (R + tube + 0.05) / M.barY); // the fork closes over the tire
  f.rod([0, M.deckY, ahead - 0.07], axis(crown), 0.03 * k, col, 6, true); // neck up to the steering tube
  f.rod(axis(crown - 0.01), axis(0.5), 0.027 * k, col, 8);
  f.rod(axis(0.49), axis(0.54), 0.033 * k, DARK, 8, true); // folding clamp
  f.rod(axis(0.5), top, 0.019 * k, METAL, 8);
  for (const s of [-1, 1]) f.rod(shift(hubF, s * (tube + 0.008)), shift(axis(crown), s * (tube + 0.006)), 0.012 * k, METAL);
  f.rod(shift(axis(crown), -tube - 0.018), shift(axis(crown), tube + 0.018), 0.016 * k, METAL, 6, true);
  for (const s of [-1, 1]) if (hubR[2] < behind - 0.06) f.rod([s * (tube + 0.01), M.deckY, behind + 0.05], shift(hubR, s * (tube + 0.01)), 0.012 * k, model === "trailScooter" ? DARK : METAL); // arms back to the rear axle
  // T bar, grips, a brake lever and a round headlight on the stem.
  f.rod([0.01 - S.bar, M.barY, M.barZ], [S.bar - 0.01, M.barY, M.barZ], 0.013, METAL);
  for (const s of [-1, 1]) f.rod([s * (S.bar - 0.1), M.barY, M.barZ], [s * S.bar, M.barY, M.barZ], 0.02, DARK, 6, true);
  if (S.lamps.length) f.rod([S.bar - 0.14, M.barY, M.barZ + 0.01], [S.bar - 0.05, M.barY - 0.01, M.barZ + 0.06], 0.006, METAL, 4); // the kick scooter's brake is its rear fender
  for (const x of S.lamps) {
    const lamp = add(axis(0.78), [x, 0, 0.02 * k]);
    f.rod(lamp, add(lamp, [0, 0, 0.05]), 0.035 * k, col, 8, true);
    f.rod(add(lamp, [0, 0, 0.05]), add(lamp, [0, 0, 0.056]), 0.028 * k, LAMP, 8, true);
  }
  // Fenders, the rear one doubling as the foot brake, with a tail light.
  if (S.lamps.length) f.arc(hubF, R + 0.025, -20, 75, 5, tube + 0.008, 0.008, col);
  f.arc(hubR, R + 0.025, S.lamps.length ? -100 : -60, 55, 7, tube + 0.023, 0.01, S.lamps.length ? col : METAL);
  if (S.lamps.length) f.box([0, R + 0.025, M.rearZ - R - 0.03], 0.05, 0.025, 0.012, TAIL);
  // Wheel: fat rubber tire around a solid hub disc.
  const rim = R - tube * 2 - 0.006, hub = tube * 0.64;
  w.lathe([0, 0, 0], [...tireArc(R, tube), [rim, hub], [0, hub], [0, -hub], [rim, -hub]], 14, tirePaint);
}
export type CarKind = keyof typeof T.models;
type Keys = readonly (readonly [number, number])[];
const GLASS: RGB = [0.12, 0.17, 0.22], TRIM: RGB = [0.16, 0.16, 0.18], UNDER: RGB = [0.06, 0.06, 0.07], CHROME: RGB = [0.72, 0.72, 0.76], LINER: RGB = [0.13, 0.13, 0.14];

/** A body as side profiles, front (+z) to back, sampled along z: y of the floor line, belt line, shoulder and roof, and the half widths there. */
interface Body {
  base: Keys; belt: Keys; shoulder: Keys; roof: Keys; hw: Keys; hws: Keys; hwr: Keys;
  /** Strip j (3 and 5 side windows, 4 the top) at z is glass. */
  glass: (j: number, z: number) => boolean;
  /** Strip j at z is bed liner (pickups). */
  liner?: (j: number, z: number) => boolean;
  lampY: number; tailY: number; mirror: V;
}
const inZ = (z: number, a: number, b: number) => z > a && z < b;

// Side profiles per kind. The sedan is the original traffic car; the others share its wheel layout scheme from CONFIG.traffic.models.
const BODIES: Record<CarKind, Body> = {
  sedan: {
    base: [[2.15, 0.4], [2.0, 0.27], [-2.0, 0.27], [-2.15, 0.42]],
    belt: [[2.15, 0.6], [2.05, 0.78], [-2.05, 0.82], [-2.15, 0.68]],
    shoulder: [[2.15, 0.74], [2.05, 0.84], [0.75, 0.98], [-1.6, 1.0], [-2.05, 1.0], [-2.15, 0.92]],
    roof: [[2.15, 0.74], [2.05, 0.84], [0.75, 0.98], [-0.05, 1.46], [-1.0, 1.44], [-1.6, 1.0], [-2.05, 1.0], [-2.15, 0.92]],
    hw: [[2.15, 0.84], [2.0, 0.925], [-2.0, 0.925], [-2.15, 0.86]],
    hws: [[2.15, 0.74], [2.0, 0.86], [-2.0, 0.86], [-2.15, 0.78]],
    hwr: [[2.15, 0.74], [2.0, 0.86], [0.75, 0.86], [-0.05, 0.68], [-1.0, 0.68], [-1.6, 0.86], [-2.0, 0.86], [-2.15, 0.78]],
    glass: (j, z) => j === 4 ? inZ(z, -0.05, 0.75) || inZ(z, -1.6, -1.0) : inZ(z, -1.0, 0.75) && !inZ(z, -0.55, -0.42),
    lampY: 0.67, tailY: 0.84, mirror: [0.9, 1.01, 0.6],
  },
  // Short two-box hatchback with a near upright tailgate.
  hatch: {
    base: [[1.95, 0.4], [1.8, 0.27], [-1.75, 0.27], [-1.85, 0.42]],
    belt: [[1.95, 0.6], [1.85, 0.78], [-1.8, 0.84], [-1.85, 0.72]],
    shoulder: [[1.95, 0.74], [1.85, 0.86], [0.85, 0.98], [-1.55, 1.02], [-1.85, 0.98]],
    roof: [[1.95, 0.74], [1.85, 0.86], [0.85, 0.98], [0.05, 1.5], [-1.5, 1.48], [-1.85, 1.0]],
    hw: [[1.95, 0.8], [1.8, 0.875], [-1.75, 0.875], [-1.85, 0.83]],
    hws: [[1.95, 0.72], [1.8, 0.82], [-1.75, 0.82], [-1.85, 0.77]],
    hwr: [[1.95, 0.72], [1.8, 0.82], [0.85, 0.82], [0.05, 0.66], [-1.5, 0.66], [-1.85, 0.77]],
    glass: (j, z) => j === 4 ? inZ(z, 0.05, 0.85) || z < -1.5 : inZ(z, -1.35, 0.85) && !inZ(z, -0.42, -0.3),
    lampY: 0.7, tailY: 0.95, mirror: [0.85, 1.02, 0.7],
  },
  // Tall wagon-backed SUV with roof rails.
  suv: {
    base: [[2.3, 0.5], [2.15, 0.36], [-2.15, 0.36], [-2.3, 0.5]],
    belt: [[2.3, 0.72], [2.2, 0.95], [-2.25, 0.98], [-2.3, 0.85]],
    shoulder: [[2.3, 0.9], [2.2, 1.06], [1.15, 1.15], [-2.2, 1.2], [-2.3, 1.14]],
    roof: [[2.3, 0.9], [2.2, 1.06], [1.15, 1.15], [0.4, 1.78], [-2.05, 1.78], [-2.3, 1.2]],
    hw: [[2.3, 0.9], [2.15, 0.97], [-2.15, 0.97], [-2.3, 0.93]],
    hws: [[2.3, 0.84], [2.15, 0.93], [-2.15, 0.93], [-2.3, 0.88]],
    hwr: [[2.3, 0.84], [2.15, 0.93], [1.15, 0.93], [0.4, 0.8], [-2.05, 0.8], [-2.3, 0.88]],
    glass: (j, z) => j === 4 ? inZ(z, 0.4, 1.15) || z < -2.05 : inZ(z, -1.95, 1.15) && !inZ(z, -0.4, -0.28) && !inZ(z, -1.45, -1.3),
    lampY: 0.9, tailY: 1.12, mirror: [0.98, 1.22, 0.95],
  },
  // Crew cab pickup: the cab drops to the bed rail behind -0.75, the bed is open on top.
  pickup: {
    base: [[2.6, 0.5], [2.45, 0.38], [-2.6, 0.38], [-2.7, 0.5]],
    belt: [[2.6, 0.75], [2.5, 0.95], [-2.65, 0.95], [-2.7, 0.85]],
    shoulder: [[2.6, 0.95], [2.5, 1.08], [1.15, 1.15], [-0.7, 1.18], [-0.78, 0.98], [-2.7, 0.98]],
    roof: [[2.6, 0.95], [2.5, 1.08], [1.15, 1.15], [0.4, 1.85], [-0.68, 1.85], [-0.78, 0.98], [-2.7, 0.98]],
    hw: [[2.6, 0.92], [2.45, 0.98], [-2.6, 0.98], [-2.7, 0.96]],
    hws: [[2.6, 0.88], [2.45, 0.95], [-0.7, 0.95], [-0.78, 0.95], [-2.7, 0.95]],
    hwr: [[2.6, 0.84], [2.45, 0.9], [1.15, 0.9], [0.4, 0.8], [-0.68, 0.8], [-0.78, 0.95], [-2.7, 0.95]],
    glass: (j, z) => j === 4 ? inZ(z, 0.4, 1.15) || inZ(z, -0.78, -0.68) : inZ(z, -0.62, 1.15) && !inZ(z, 0.18, 0.3),
    liner: (j, z) => j === 4 && z < -0.78,
    lampY: 0.95, tailY: 0.9, mirror: [1.02, 1.28, 1.0],
  },
  // Boxy delivery van: windows only around the cab, a tall cargo box behind.
  van: {
    base: [[2.5, 0.48], [2.35, 0.34], [-2.4, 0.34], [-2.5, 0.45]],
    belt: [[2.5, 0.72], [2.4, 0.95], [-2.45, 0.98], [-2.5, 0.85]],
    shoulder: [[2.5, 0.92], [2.4, 1.05], [1.85, 1.12], [-2.45, 1.15], [-2.5, 1.12]],
    roof: [[2.5, 0.92], [2.4, 1.05], [1.85, 1.12], [1.2, 2.1], [-2.45, 2.12], [-2.5, 2.0]],
    hw: [[2.5, 0.92], [2.35, 0.98], [-2.4, 0.98], [-2.5, 0.95]],
    hws: [[2.5, 0.88], [2.35, 0.96], [-2.4, 0.96], [-2.5, 0.92]],
    hwr: [[2.5, 0.8], [1.85, 0.9], [1.2, 0.86], [-2.45, 0.88], [-2.5, 0.84]],
    glass: (j, z) => j === 4 ? inZ(z, 1.2, 1.85) : inZ(z, 0.6, 1.85),
    lampY: 0.88, tailY: 1.3, mirror: [1.02, 1.12, 1.75],
  },
  // Campus shuttle: a tall square minibus with a row of windows down each side.
  shuttle: {
    base: [[3.45, 0.5], [3.3, 0.36], [-3.3, 0.36], [-3.45, 0.5]],
    belt: [[3.45, 0.8], [3.38, 1.05], [-3.4, 1.05], [-3.45, 0.95]],
    shoulder: [[3.45, 1.0], [3.38, 1.25], [-3.4, 1.25], [-3.45, 1.2]],
    roof: [[3.45, 1.0], [3.38, 1.25], [3.05, 2.55], [2.8, 2.7], [-3.35, 2.7], [-3.45, 2.6]],
    hw: [[3.45, 1.0], [3.3, 1.08], [-3.3, 1.08], [-3.45, 1.04]],
    hws: [[3.45, 0.98], [3.3, 1.07], [-3.3, 1.07], [-3.45, 1.02]],
    hwr: [[3.45, 0.96], [3.05, 1.0], [2.8, 1.0], [-3.35, 1.0], [-3.45, 0.96]],
    glass: (j, z) => j === 4 ? inZ(z, 3.05, 3.38) : inZ(z, -3.1, 3.05) && ((z + 3.1) % 1.02) > 0.13,
    lampY: 0.85, tailY: 1.0, mirror: [1.14, 1.75, 3.0],
  },
};

const at = (k: Keys, z: number): number => {
  if (z >= k[0]![0]) return k[0]![1];
  for (let i = 1; i < k.length; i++) if (z >= k[i]![0]) { const [z0, v0] = k[i - 1]!, [z1, v1] = k[i]!; return v1 + ((v0 - v1) * (z - z1)) / (z0 - z1); }
  return k[k.length - 1]![1];
};

const bumperWidth = (B: Body): number => 2 * (at(B.hw, B.base[0]![0] - 0.15) - 0.04);

/** Where each body's lamps are: the painted ones here, and the glow of systems/carLights.ts on them. */
export const CAR_LAMPS = Object.fromEntries((Object.keys(BODIES) as CarKind[]).map((kind) => {
  const B = BODIES[kind], fw = bumperWidth(B), tall = kind === "van" || kind === "suv";
  return [kind, {
    head: { x: fw * 0.33, y: B.lampY, z: B.base[0]![0] + 0.01, w: fw * 0.2, h: 0.09 },
    tail: { x: fw * 0.36, y: B.tailY, z: B.base[B.base.length - 1]![0] - 0.06, w: tall ? 0.12 : fw * 0.2, h: tall ? 0.4 : 0.1 },
  }];
})) as Record<CarKind, CarLamps>;

/** Tire as a closed (radius, x) loop scaled from the original 0.34 m car tire. */
const carTire = (r: number): [number, number][] => ([[0.2, -0.12], [0.29, -0.125], [0.34, -0.08], [0.34, 0.08], [0.29, 0.125], [0.2, 0.12]] as const).map(([a, x]): [number, number] => [(a * r) / 0.34, x * Math.min(1.15, r / 0.34)]);

function buildCarGeo(g: Geo, kind: CarKind, color: RGB, withWheels: boolean): void {
  const M = T.models[kind], B = BODIES[kind], R = M.wheelR;
  const front = B.base[0]![0], back = B.base[B.base.length - 1]![0];
  const arch = R + 0.1, archTop = 2 * R + 0.08, axles = [M.axleF, M.axleR];
  const zs = new Set<number>([...B.roof, ...B.shoulder, ...B.hw, ...B.hwr, ...B.base, ...B.belt].map(([z]) => z));
  for (const c of axles) for (let k = 0; k <= 6; k++) zs.add(+(c + arch * Math.cos((k * Math.PI) / 6)).toFixed(4));
  for (let z = back; z < front; z += 0.12) zs.add(+z.toFixed(4)); // dense enough that window edges land close to their z
  const zl = [...zs].sort((a, b) => b - a);
  const bottom = (z: number) => {
    let y = at(B.base, z);
    for (const c of axles) { const d = Math.abs(z - c) / arch; if (d < 1) y = Math.max(y, at(B.base, z) + (archTop - at(B.base, z)) * Math.sqrt(1 - d * d)); }
    return y;
  };
  const rings = zl.map((z): V[] => {
    const yb = bottom(z), hw = at(B.hw, z), hb = hw - 0.07, belt = at(B.belt, z), ys = at(B.shoulder, z), yr = at(B.roof, z), hs = at(B.hws, z), hr = at(B.hwr, z);
    return [[-hb, yb, z], [hb, yb, z], [hw, belt, z], [hs, ys, z], [hr, yr, z], [-hr, yr, z], [-hs, ys, z], [-hw, belt, z]];
  });
  // Strips: 0 underside, 1 and 7 lower sides, 2 and 6 shoulders, 3 and 5 side windows, 4 hood, roof and trunk.
  g.loft(rings, (i, j) => {
    if (i < 0) return color;
    const z = (zl[i]! + zl[i + 1]!) / 2;
    if (j === 0) return UNDER;
    if (B.liner?.(j, z)) return LINER;
    if ((j === 3 || j === 5 || j === 4) && B.glass(j, z)) return GLASS;
    return color;
  }, { caps: true });
  // Bumpers, grille, lights, a blank plate and mirrors.
  const { head, tail } = CAR_LAMPS[kind], fw = bumperWidth(B), fy = at(B.base, front) - 0.02, by = at(B.base, back);
  g.box([0, fy, front - 0.05], fw, 0.16, 0.16, TRIM);
  g.box([0, by, back + 0.05], fw, 0.18, 0.16, kind === "pickup" ? CHROME : TRIM);
  g.box([0, (fy + B.lampY) / 2 + 0.03, front - 0.02], fw * 0.45, B.lampY - fy - 0.02, 0.06, UNDER);
  g.box([0, by + 0.22, back - 0.04], 0.34, 0.12, 0.04, CHROME);
  for (const s of [-1, 1]) {
    g.box([s * head.x, head.y, head.z - 0.03], head.w, head.h, 0.06, LAMP);
    g.box([s * tail.x, tail.y, tail.z + 0.03], tail.w, tail.h, 0.06, TAIL);
    g.box([s * (B.mirror[0] - 0.05), B.mirror[1] - 0.01, B.mirror[2] + 0.02], 0.06, 0.04, 0.06, TRIM);
    g.box([s * B.mirror[0], B.mirror[1], B.mirror[2]], 0.08, 0.1, 0.16, color);
  }
  if (kind === "suv") for (const s of [-1, 1]) {
    g.rod([s * 0.66, 1.84, 0.25], [s * 0.66, 1.84, -1.95], 0.025, TRIM, 5, true); // roof rails
    for (const z of [0.25, -1.95]) g.box([s * 0.66, 1.81, z], 0.05, 0.06, 0.1, TRIM);
  }
  if (kind === "pickup") { // bed walls and tailgate on the rail, a rear bumper step
    for (const s of [-1, 1]) g.box([s * 0.92, 1.13, -1.74], 0.08, 0.3, 1.92, color);
    g.box([0, 1.13, -2.66], 1.92, 0.3, 0.08, color);
    g.box([0, 1.13, -0.79], 1.76, 0.3, 0.06, color);
  }
  if (kind === "van") { // a contrast stripe along the cargo box and a roof marker strip
    for (const s of [-1, 1]) g.box([s * 0.985, 1.45, -0.6], 0.02, 0.14, 3.4, DARK);
  }
  if (kind === "shuttle") { // gold and black stripes, a dark door on the curb side and a destination sign
    for (const s of [-1, 1]) { g.box([s * 1.085, 0.98, 0], 0.02, 0.12, 6.4, [0.8, 0.62, 0.25]); g.box([s * 1.085, 0.86, 0], 0.02, 0.06, 6.4, DARK); }
    g.box([1.07, 1.45, 2.2], 0.05, 1.95, 0.95, GLASS);
    g.box([0, 2.55, 3.1], 1.3, 0.24, 0.1, DARK); g.box([0, 2.55, 3.155], 1.1, 0.13, 0.02, [0.95, 0.7, 0.2]);
  }
  if (!withWheels) return;
  for (const s of [-1, 1]) for (const z of axles) {
    g.lathe([s * M.wheelX, R, z], carTire(R), 14, TIRE);
    g.rod([s * (M.wheelX + 0.07), R, z], [s * (M.wheelX + 0.13), R, z], R * 0.56, CHROME, 10, true);
  }
}

/** Local +z is forward, origin on the road under the middle of the car. */
export function buildCarMesh(scene: Scene, color: RGB, kind: CarKind = "sedan"): Mesh {
  const g = new Geo();
  buildCarGeo(g, kind, color, true);
  return g.toMesh("carMesh", scene, vertexColorMaterial(scene, "car"));
}

/** One standing car written into plain mesh data, for rooms that are built as one mesh. Yaw 0 faces north, like everything else. */
export function addCar(m: MeshData, kind: CarKind, color: RGB, x: number, y: number, z: number, yaw: number): void {
  const g = carGeos.get(kind + color.join()) ?? new Geo(), s = Math.sin(yaw), c = Math.cos(yaw), turn = ([a, b, d]: V): V => [a * c + d * s, b, d * c - a * s];
  if (!g.triangles) { buildCarGeo(g, kind, color, true); carGeos.set(kind + color.join(), g); }
  g.into(m, (p) => { const q = turn(p); return [q[0] + x, q[1] + y, q[2] + z]; }, turn);
}
const carGeos = new Map<string, Geo>();

/** A stand-in for cars seen from afar: about 60 triangles, the paint left white so instances can tint it. */
export function buildFarCarMesh(scene: Scene): Mesh {
  const g = new Geo(), white: RGB = [1, 1, 1];
  g.box([0, 0.66, 0], 1.78, 0.62, 4.4, white);
  g.box([0, 1.16, -0.25], 1.5, 0.42, 2.3, GLASS);
  g.box([0, 1.4, -0.25], 1.42, 0.08, 2.1, white);
  for (const z of [1.35, -1.35]) g.box([0, 0.33, z], 1.8, 0.6, 0.62, TIRE);
  return g.toMesh("carFar", scene, vertexColorMaterial(scene, "car"));
}

/** Car chassis without wheels so wheels can steer and spin independently while the body pitches and rolls. */
export function buildCarBodyMesh(scene: Scene, color: RGB, mat: StandardMaterial, kind: CarKind = "sedan"): Mesh {
  const g = new Geo();
  buildCarGeo(g, kind, color, false);
  return g.toMesh(kind + "Body", scene, mat);
}

/** Single car wheel of radius r centered on its axle with the hubcap facing +x (left wheels turn PI around y). */
export function buildCarWheelMesh(scene: Scene, mat: StandardMaterial, r = 0.34): Mesh {
  const g = new Geo();
  g.lathe([0, 0, 0], carTire(r), 14, TIRE);
  g.rod([0.07, 0, 0], [0.13, 0, 0], r * 0.56, CHROME, 10, true);
  return g.toMesh("carWheel", scene, mat);
}

