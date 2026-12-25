// Runs in the page. Rows of parked vehicles, riders and close ups on the floor of charactersStage.ts, for modelShots.ts.
import { type Mesh, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../../src/core/config";
import { Avatar, vertexColorMaterial } from "../../src/player/avatar";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { defaultLook, randomLook, type Look } from "../../src/player/character";
import { pedalAt } from "../../src/player/rideFit";
import { mulberry32 } from "../../src/props/ambientMath";
import { assembleDrone, buildDroneSources } from "../../src/world/droneMesh";
import { buildFsaeDecals } from "../../src/world/fsaeDecals";
import { buildFsaeMeshes } from "../../src/world/fsaeMesh";
import { buildHeliMeshes, HELI_ROTOR_AT, HELI_TAIL_AT } from "../../src/world/heliMesh";
import { buildCarMesh, buildCrankMeshes, buildRideMeshes, type CarKind } from "../../src/world/vehicleMeshes";
import { isHyper } from "../../src/world/hyperMaterial";
import { shoot, type StageGame, type StageWalker } from "./charactersStage";

const Y = 150, T = CONFIG.traffic;
type P3 = [number, number, number];
type Thing = { x: number; z?: number; yaw: number; look?: Partial<Look>; seed?: number } & ({ car: CarKind; paint: number } | { ride: "bike" | "scooter"; crank?: number } | { fsae: true } | { heli: true } | { drone: true } | { state: Partial<AvatarState>; pose?: object });
const KINDS: CarKind[] = ["sedan", "hatch", "suv", "pickup", "van"];
const cars = (yaw: number): Thing[] => KINDS.map((car, i) => ({ car, paint: [0, 1, 2, 5, 6][i]!, x: (i - 2) * 3.4, yaw }));
const student = (x: number, seed: number, state: Partial<AvatarState> = {}, yaw = 0, look: Partial<Look> = {}): Thing => ({ x, yaw, seed, state, look });
export const ROWS: Record<string, { pos: P3; target: P3; things: Thing[] }> = {
  "cars-front": { pos: [5, 2.4, 13], target: [0, 0.7, 0], things: cars(0.55) },
  "cars-rear": { pos: [5, 2.4, 13], target: [0, 0.7, 0], things: cars(Math.PI - 0.55) },
  "car-close": { pos: [2.6, 1.5, 3.9], target: [0, 0.7, 0.3], things: [{ car: "sedan", paint: 0, x: 0, yaw: 0 }] },
  "car-rear-close": { pos: [2.6, 1.5, 3.9], target: [0, 0.75, 0.3], things: [{ car: "sedan", paint: 1, x: 0, yaw: Math.PI }] },
  "suv-close": { pos: [3.2, 1.7, 4.2], target: [0, 0.8, 0.2], things: [{ car: "suv", paint: 5, x: 0, yaw: 0.1 }] },
  "car-side": { pos: [0, 1.1, 5.6], target: [0, 0.75, 0], things: [{ car: "hatch", paint: 4, x: 0, yaw: Math.PI / 2 }] },
  "van-side": { pos: [0, 1.4, 7], target: [0, 1, 0], things: [{ car: "van", paint: 2, x: 0, yaw: Math.PI / 2 }] },
  "pickup-side": { pos: [-3, 2.4, 6], target: [0, 0.9, 0], things: [{ car: "pickup", paint: 3, x: 0, yaw: Math.PI / 2 }] },
  "rides": { pos: [0, 1.2, 4.4], target: [0, 0.75, 0], things: [{ ride: "bike", x: -1.7, yaw: Math.PI / 2 }, { ride: "bike", x: 0, yaw: 0.6 }, { ride: "scooter", x: 1, yaw: 0.6 }, { ride: "scooter", x: 2.2, yaw: Math.PI / 2 }] },
  "bike-close": { pos: [0.1, 0.75, 1.6], target: [0, 0.5, 0], things: [{ ride: "bike", x: 0, yaw: Math.PI / 2 }] },
  "scooter-close": { pos: [0.7, 1.15, 1.2], target: [0.1, 0.5, 0], things: [{ ride: "scooter", x: 0, yaw: 0.9 }] },
  "riders": { pos: [0, 1.4, 4.6], target: [0, 0.9, 0], things: ([["bike", -2, Math.PI / 2], ["bike", -0.6, 0.4], ["scooter", 0.6, 0.4], ["scooter", 1.9, Math.PI / 2]] as const)
    .flatMap(([ride, x, yaw], i): Thing[] => [{ ride, x, yaw, crank: 0.8 }, student(x, 3 + i * 5, { speed: 4, ride, phase: 0.8 }, yaw)]) },
  "fsae": { pos: [2.4, 1.5, 2.6], target: [0, 0.4, 0], things: [{ fsae: true, x: 0, yaw: 0.2 }, { x: 0, z: 0, yaw: 0.2, seed: 8, state: { seat: "racecar", seatHeight: CONFIG.fsae.rider.hipY, speed: 0 } }] },
  "heli": { pos: [6, 2.6, 7.5], target: [0, 1.4, 0], things: [{ heli: true, x: 0, yaw: 0 }] },
  "drone": { pos: [0.7, 0.7, 1.2], target: [0, 0.2, 0], things: [{ drone: true, x: 0, yaw: 0.4 }] },
  "people-15m": { pos: [0, 1.7, 15], target: [0, 1, 0], things: [...Array(16).keys()].map((i) => student((i - 7.5) * 0.8, 100 + i, { speed: 1.4, phase: i * 0.9 }, i * 0.7)) },
  "crowd": { pos: [0, 1.7, 5], target: [0, 1.1, 0], things: [...Array(24).keys()].map((i): Thing => ({ ...student(((i % 8) - 3.5) * 1.1 + (i >> 3) * 0.3, 300 + i, i % 3 ? { speed: 1.4, phase: i } : { time: i }, i * 1.3), z: -(i >> 3) * 1.6 })) },
  "seated": { pos: [0, 1.3, 3.4], target: [0, 0.8, 0], things: (["chair", "bench", "chair"] as const).map((seat, i) => student((i - 1) * 1.1, 60 + i, { seat, seatHeight: 0.45 }, i * 0.7)) },
  "portrait": { pos: [0, 1.62, 1.05], target: [0, 1.55, 0], things: [student(-0.32, 12, {}, 0.3), student(0, 45, {}, 0), student(0.32, 77, {}, -0.4)] },
  "portrait-side": { pos: [0, 1.62, 1.05], target: [0, 1.55, 0], things: [student(-0.32, 12, {}, 1.4), student(0, 45, {}, 2.6), student(0.32, 77, {}, -1.4)] },
  "duo": { pos: [0.3, 1.5, 2.3], target: [0, 1.0, 0], things: [student(-0.4, 21, {}, 0.35), student(0.45, 40, { time: 2 }, -0.3)] },
};

let live: { dispose(): void }[] = [];
const REST: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };

/** Poses one row and aims the camera. Returns the frame it was set up on. */
export function place(name: string, game: StageGame, walker: StageWalker): number {
  shoot(isHyper(game.scene) ? "none" : "pair", game, walker); // makes the floor. The other styles keep the pair their first pictures had.
  for (const o of live) o.dispose();
  const { scene } = game, row = ROWS[name]!, mat = vertexColorMaterial(scene, "car");
  live = row.things.map((t) => {
    const x = t.x, z = t.z ?? 0;
    if ("state" in t) {
      const a = new Avatar(scene, { ...(t.seed === undefined ? defaultLook() : randomLook(mulberry32(t.seed))), ...t.look }, true, null);
      const back = t.state.seat === "racecar" ? CONFIG.fsae.rider.back : 0;
      a.place(x - Math.sin(t.yaw) * back, Y, z - Math.cos(t.yaw) * back, t.yaw);
      a.apply({ ...avatarPose({ ...REST, ...t.state }), ...t.pose }, 0);
      a.setRiding(!!t.state.ride);
      a.updateFace(0);
      return a;
    }
    const root = new TransformNode("stageThing", scene), made: Mesh[] = [];
    root.position.set(x, Y, z);
    root.rotation.y = t.yaw;
    const show = (m: Mesh, at: P3, parent = root, turn = 0): TransformNode => {
      const n = new TransformNode("stagePart", scene);
      n.parent = parent; n.position.set(...at); n.rotation.y = turn;
      m.parent = n;
      m.isVisible = true;
      for (const c of m.getChildMeshes()) c.isVisible = true;
      made.push(m);
      return n;
    };
    if ("car" in t) show(buildCarMesh(scene, T.colors[t.paint]!, t.car), [0, 0, 0]);
    else if ("ride" in t) {
      const M = CONFIG.rideModel[t.ride], ride = buildRideMeshes(scene, t.ride, mat);
      show(ride.frame, [0, 0, 0]);
      show(ride.wheel, [0, M.wheelR, M.frontZ]);
      show(ride.wheel.clone("rideWheel2"), [0, M.wheelR, M.rearZ]);
      if (t.ride === "bike") {
        const { crank, pedal } = buildCrankMeshes(scene, mat), turn = t.crank ?? 1, B = CONFIG.rideModel.bike;
        show(crank, [0, B.bbY, B.bbZ]).rotation.x = turn;
        for (const side of [1, -1] as const) { const q = pedalAt(turn, side); show(side > 0 ? pedal : pedal.clone("pedal2"), [q.x, q.y, q.z]); }
      }
    } else if ("fsae" in t) {
      const F = CONFIG.fsae, m = buildFsaeMeshes(scene, mat), d = buildFsaeDecals(scene);
      const body = show(m.body, [0, 0, 0]);
      show(d.body, [0, 0, 0], body);
      for (const side of [-1, 1]) for (const ax of [F.axleF, F.axleR]) {
        const hub = show(m.wheel.clone("fsaeWheel"), [side * F.wheelX, F.wheelR, ax], root, side < 0 ? Math.PI : 0);
        show(d.tire.clone("tireDecal"), [0, 0, 0], hub);
      }
      m.wheel.dispose(); d.tire.dispose();
    } else if ("heli" in t) {
      const H = CONFIG.helicopter, shell = new TransformNode("shell", scene), m = buildHeliMeshes(scene, vertexColorMaterial(scene, "playerHeli"), H.paint, "playerHeli9");
      root.scaling.setAll(H.scale);
      shell.parent = root; shell.position.y = H.skidLift;
      show(m.body, [0, 0, 0], shell); show(m.rotor, [...HELI_ROTOR_AT], shell); show(m.tail, [...HELI_TAIL_AT], shell);
    } else {
      const src = buildDroneSources(scene), rig = assembleDrone(scene, src, "stageDrone");
      rig.root.parent = root;
    }
    return { dispose: () => { root.dispose(false, false); } };
  });
  walker.setFixedView({ pos: [row.pos[0], Y + row.pos[1], row.pos[2]], target: [row.target[0], Y + row.target[1], row.target[2]] });
  return scene.getFrameId();
}
