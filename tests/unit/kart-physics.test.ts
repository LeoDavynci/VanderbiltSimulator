import { MeshBuilder, NullEngine, Scene, StandardMaterial, TransformNode } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { K1_LAP_M, K1_TRACK_WIDTH, k1At, k1Project } from "../../shared/k1Track";
import { CONFIG } from "../../src/core/config";
import { carAt, type CarInput, type CarState, carStep } from "../../src/vehicles/carPhysics";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";

// The meshes paint canvas textures, which the headless engine has none of.
vi.mock("../../src/world/kartMesh", () => ({
  buildKart: (scene: Scene) => ({ root: new TransformNode("kart", scene), wheels: [], steering: new TransformNode("s", scene), dispose() {} }),
  buildHelmet: (scene: Scene) => new TransformNode("helmet", scene),
  poseKart: () => {},
}));

const KP = CONFIG.kartPhysics, DT = 1 / 120, R = CONFIG.kart.radius;
const none: CarInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, grip: 1 };
const step = (s: CarState, input: Partial<CarInput>) => carStep(s, { ...none, ...input }, DT, KP);
const slipOf = (s: CarState): number => Math.abs(Math.atan2(s.vLat, Math.max(Math.abs(s.vLong), 0.1)));

/** A keyboard driver: aims at a point ahead on its racing line, and keeps under the speed the bends ahead allow. */
const LINE = K1_TRACK_WIDTH / 2 - R - 0.45; // how far from the middle it dares to aim
const N = Math.ceil(K1_LAP_M / 1.5), DS = K1_LAP_M / N;
/** A racing line: each point pulled toward the middle of its neighbors, kept inside the track. */
function racingLine() {
  const side = new Array<number>(N).fill(0), at = (i: number) => k1At(((i + N) % N) * DS, side[(i + N) % N]!);
  for (let pass = 0; pass < 600; pass++) for (let i = 0; i < N; i++) {
    const a = at(i - 3), b = at(i + 3), m = at(i), r = k1At(i * DS, side[i]! + 1);
    const want = side[i]! + ((a.x + b.x) / 2 - m.x) * (r.x - m.x) + ((a.z + b.z) / 2 - m.z) * (r.z - m.z);
    side[i] = Math.max(-LINE, Math.min(LINE, want));
  }
  return side.map((_, i) => at(i));
}
const line = racingLine();
const point = (i: number) => line[((i % N) + N) % N]!;
const bend = (i: number): number => { // 1 / radius of the line through three points 3 m apart
  const a = point(i - 2), b = point(i), c = point(i + 2);
  const cross = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  return (2 * Math.abs(cross)) / (Math.hypot(b.x - a.x, b.z - a.z) * Math.hypot(c.x - b.x, c.z - b.z) * Math.hypot(c.x - a.x, c.z - a.z));
};
const CORNER_G = 1.05 * 9.81, BRAKE = 5;
function speedLimit(i: number): number {
  let v = KP.maxSpeed as number;
  for (let k = 0; k < 20; k++) v = Math.min(v, Math.sqrt(CORNER_G / Math.max(bend(i + k), 1e-3) + 2 * BRAKE * Math.max(0, k * DS - 1)));
  return v;
}

function lapTheTrack(laps: number) {
  const start = point(0);
  let s = carAt(start.yaw, 0, KP), x = start.x, z = start.z, near = 0, t = 0, lapStart = 0, worst = 0, done = 0;
  const times: number[] = [];
  for (; done < laps && t < 120; t += DT) {
    const at = k1Project(x, z, near);
    if (near > K1_LAP_M * 0.9 && at.s < K1_LAP_M * 0.1) { times.push(t - lapStart); lapStart = t; done++; }
    near = at.s;
    worst = Math.max(worst, Math.abs(at.side));
    const i = Math.round(at.s / DS), v = Math.hypot(s.vLong, s.vLat);
    const aim = point(i + Math.max(2, Math.round((1.2 + v * 0.15) / DS)));
    let off = Math.atan2(aim.x - x, aim.z - z) - s.heading;
    off = Math.atan2(Math.sin(off), Math.cos(off));
    const steer = off > 0.06 ? 1 : off < -0.06 ? -1 : 0, limit = speedLimit(i);
    const r = step(s, { steer, throttle: v < limit ? 1 : 0, brake: v > limit + 0.8 ? 1 : 0 });
    s = r.s; x += r.vx * DT; z += r.vz * DT;
  }
  return { times, worst };
}

describe("go-kart round K1 Speed", () => {
  it("laps in about the real time on keyboard inputs, without touching a barrier", () => {
    const { times, worst } = lapTheTrack(3);
    expect(times).toHaveLength(3);
    for (const lap of times.slice(1)) { expect(lap).toBeGreaterThan(24); expect(lap).toBeLessThan(30); }
    expect(worst).toBeLessThan(K1_TRACK_WIDTH / 2 - R);
  });

  it("does 0 to 10 m/s in a couple of seconds and tops out near 18", () => {
    let s = carAt(0, 0, KP), t = 0, to10 = 0;
    for (; t < 15; t += DT) { s = step(s, { throttle: 1 }).s; if (!to10 && s.vLong >= 10) to10 = t; }
    expect(to10).toBeGreaterThan(1.8);
    expect(to10).toBeLessThan(3.2);
    expect(s.vLong).toBeGreaterThan(16.5);
    expect(s.vLong).toBeLessThanOrEqual(KP.maxSpeed);
    expect(s.gear).toBe(1); // one ratio: it never shifts
  });

  it("stops hard on the rear brakes, straight", () => {
    let s = carAt(0, 15, KP), z = 0;
    while (s.vLong > 0.01) { const r = step(s, { brake: 1 }); s = r.s; z += r.vz * DT; }
    expect(z).toBeLessThan(24);
    expect(Math.abs(s.heading)).toBeLessThan(1e-6);
  });

  it("washes wide at full lock at speed instead of spinning", () => {
    for (const input of [{ steer: 1, throttle: 1 }, { steer: 1, brake: 1 }, { steer: 1 }]) {
      let s = carAt(0, 16, KP), maxSlip = 0;
      for (let t = 0; t < 2 && s.gear !== 0; t += DT) { s = step(s, input).s; if (s.vLong > 2) maxSlip = Math.max(maxSlip, slipOf(s)); } // held on, the brake key ends in reverse
      expect(maxSlip).toBeLessThan(0.3);
    }
    const r = step(carAt(0, 16, KP), { steer: 1 });
    let s = r.s;
    for (let t = 0; t < 1; t += DT) s = step(s, { steer: 1, throttle: 1 }).s;
    expect(Math.hypot(s.vLong, s.vLat) / Math.abs(s.yawRate)).toBeGreaterThan(12); // a far wider circle than full lock parked (2 m)
  });

  it("slides on the handbrake and comes back", () => {
    let s = carAt(0, 12, KP), maxSlip = 0;
    for (let t = 0; t < 0.7; t += DT) { s = step(s, { steer: 1, handbrake: true }).s; maxSlip = Math.max(maxSlip, slipOf(s)); }
    expect(maxSlip).toBeGreaterThan(0.25);
    for (let t = 0; t < 2; t += DT) s = step(s, { throttle: 1 }).s;
    expect(slipOf(s)).toBeLessThan(0.05);
    expect(s.vLong).toBeGreaterThan(5);
  });
});

describe("the walker in a kart", () => {
  const WALL_X = 4, Y = 900;
  /** A floor high up, as in the hall, with a low barrier to the east. Heading north from the origin. */
  function world() {
    const keyboard = new EventTarget();
    vi.stubGlobal("window", keyboard);
    const engine = new NullEngine(), scene = new Scene(engine), material = new StandardMaterial("m", scene);
    const solid = (width: number, height: number, depth: number, x: number, y: number, z: number): void => {
      const m = MeshBuilder.CreateBox("solid", { width, height, depth }, scene);
      m.position.set(x, y, z); m.material = material; m.checkCollisions = true; m.computeWorldMatrix(true);
    };
    solid(200, 1, 200, 0, Y - 0.5, 0);
    solid(1, 0.5, 200, WALL_X + 0.5, Y + 0.25, 0);
    const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: Y, z: 0 });
    walker.rideHeightAt = walker.terrainAt = () => 0; // the campus far below
    const key = (type: "keydown" | "keyup", code: string): void => { keyboard.dispatchEvent(Object.assign(new Event(type), { code, preventDefault: () => {} })); };
    const run = (sec: number): void => { for (let i = 0; i < Math.round(sec / DT); i++) { scene.incrementRenderId(); walker.update(DT); } };
    const enter = (yaw: number): void => { walker.placeAt(0, Y, 0, yaw); walker.mountKart(3); };
    return { walker, key, run, enter, end: () => { scene.dispose(); engine.dispose(); } };
  }
  afterEach(() => vi.unstubAllGlobals());

  it("drives on the flat floor whatever the ground below says, and reports its plate", () => {
    const w = world();
    w.enter(0);
    w.key("keydown", "KeyW"); w.run(2);
    expect(w.walker.pose.y).toBeCloseTo(Y, 6);
    expect(w.walker.pose.z).toBeGreaterThan(6);
    expect(w.walker.netState).toMatchObject({ kart: 3, ride: 3 });
    w.walker.dismount();
    expect(w.walker.kart).toBeNull();
    expect(w.walker.bodyShape).toMatchObject({ r: CONFIG.student.radius, h: CONFIG.student.height / 2 });
    w.end();
  });

  it("stays put with no power, even on the brake key", () => {
    const w = world();
    w.enter(0);
    w.walker.kartPower = 0;
    w.key("keydown", "KeyW"); w.key("keydown", "KeyS"); w.run(2);
    expect(Math.hypot(w.walker.pose.x, w.walker.pose.z)).toBeLessThan(1e-6);
    w.end();
  });

  it("glances off a barrier and keeps going along it", () => {
    const w = world();
    w.enter(0.4);
    w.key("keydown", "KeyW"); w.run(3);
    expect(w.walker.pose.x).toBeLessThanOrEqual(WALL_X - R + 0.05);
    expect(w.walker.pose.z).toBeGreaterThan(15); // about 21 on an open floor
    expect(w.walker.motion.hs).toBeGreaterThan(9);
    w.end();
  });

  it("backs out after driving square into a barrier", () => {
    const w = world();
    w.enter(Math.PI / 2);
    w.key("keydown", "KeyW"); w.run(2);
    expect(w.walker.pose.x).toBeLessThanOrEqual(WALL_X - R + 0.05);
    expect(w.walker.pose.x).toBeGreaterThan(WALL_X - R - 1);
    w.key("keyup", "KeyW"); w.key("keydown", "KeyS"); w.run(2);
    expect(w.walker.pose.x).toBeLessThan(1);
    w.end();
  });

  it("does not drive through another kart", () => {
    const w = world();
    w.enter(0);
    w.walker.kartOthers = () => [{ x: 0, z: 8, yaw: 0, speed: 0 }];
    w.key("keydown", "KeyW"); w.run(3);
    expect(w.walker.pose.z).toBeLessThan(8 - 1.5);
    w.end();
  });
});
