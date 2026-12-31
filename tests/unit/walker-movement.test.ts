// The real Walker on a flat NullEngine floor, driven by key events.
import { type Mesh, MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { Colliders } from "../../src/props/colliders";
import { BROADWAY, street, toStreet } from "../../shared/broadway/frame";
import { FAR_BANK, riverSteps } from "../../shared/broadway/playArea";
import { SafeGround } from "../../src/systems/safeGround";
import { Walker } from "../../src/player/walker";

const S = CONFIG.student, DT = 1 / CONFIG.physics.hz;

function world() {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  const engine = new NullEngine(), scene = new Scene(engine);
  const ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400, subdivisions: 16 }, scene);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.computeWorldMatrix(true);
  const input = new Input(new EventTarget() as HTMLCanvasElement);
  const walker = new Walker(scene, input, { x: 0, y: 0.1, z: 0 });
  const key = (type: "keydown" | "keyup", code: string): void => { keyboard.dispatchEvent(Object.assign(new Event(type), { code, preventDefault: () => {} })); };
  const run = (sec: number, each?: () => void): void => { for (let i = 0; i < Math.round(sec / DT); i++) { scene.incrementRenderId(); walker.update(DT); each?.(); } };
  const box = (x: number, y: number, z: number, width: number, height: number, depth: number): void => {
    const b = MeshBuilder.CreateBox("wall", { width, height, depth }, scene);
    b.position.set(x, y, z); b.material = ground.material; b.checkCollisions = true; b.computeWorldMatrix(true);
  };
  run(0.5);
  return { scene, walker, key, run, box, end: () => { scene.dispose(); engine.dispose(); } };
}

afterEach(() => vi.unstubAllGlobals());

/** Peak height of the feet over a second after pressing Space for holdSec. */
function jump(holdSec: number): number {
  const w = world();
  try {
    const floor = w.walker.pose.y;
    let top = 0, t = 0;
    w.key("keydown", "Space");
    w.run(1, () => { t += DT; if (t >= holdSec) w.key("keyup", "Space"); top = Math.max(top, w.walker.pose.y - floor); });
    return top;
  } finally { w.end(); }
}

describe("walker on foot", () => {
  it("travels at Griddy pace until sprinting", () => {
    const w = world();
    try {
      const start = w.walker.pose.z;
      w.walker.playEmote("griddy");
      w.key("keydown", "KeyW"); w.run(1);
      expect(w.walker.emoteKind).toBe("griddy");
      expect(w.walker.pose.z - start).toBeCloseTo(CONFIG.emotes.griddy.pace, 1);
      w.key("keydown", "ShiftLeft"); w.run(0.2);
      expect(w.walker.emoteKind).toBeUndefined();
    } finally { w.end(); }
  });

  it("pushes away from a club slap, stops, and respects walls", () => {
    const w = world();
    try {
      w.box(0, 1.5, 1, 10, 3, 0.2);
      expect(w.walker.crowdSlap(Math.PI / 2)).toBe(true);
      w.run(0.6);
      expect(w.walker.pose.x).toBeCloseTo(CONFIG.barFight.crowdKnockbackM, 2);
      expect(w.walker.crowdSlap(0)).toBe(true);
      w.run(0.6);
      expect(w.walker.pose.x).toBeCloseTo(CONFIG.barFight.crowdKnockbackM, 2);
      expect(w.walker.pose.z).toBeGreaterThan(0.1);
      expect(w.walker.pose.z).toBeLessThan(0.9);
    } finally { w.end(); }
  });
  it("walks on W and runs only while Shift is held", () => {
    const w = world();
    try {
      w.key("keydown", "KeyW"); w.run(1);
      expect(w.walker.motion.hs).toBeCloseTo(S.walk, 1);
      w.key("keydown", "ShiftLeft"); w.run(1);
      expect(w.walker.motion.hs).toBeCloseTo(S.sprint, 1);
      w.key("keyup", "ShiftLeft"); w.run(1);
      expect(w.walker.motion.hs).toBeCloseTo(S.walk, 1);
    } finally { w.end(); }
  });
  it("jumps low on a tap and high on a held press", () => {
    const tap = jump(0.02), hold = jump(1);
    expect(tap).toBeLessThan(0.8);
    expect(hold).toBeGreaterThan(1.1);
    expect(hold - tap).toBeGreaterThan(0.4);
  });
  it("counts a landing for the dust and dip", () => {
    const w = world();
    try {
      const n = w.walker.landing.n;
      w.key("keydown", "Space"); w.run(1.2);
      expect(w.walker.landing.n).toBe(n + 1);
      expect(w.walker.landing.speed).toBeGreaterThan(4);
    } finally { w.end(); }
  });
  it("slide-hops keeping speed above run pace", () => {
    const w = world();
    try {
      w.key("keydown", "KeyW"); w.key("keydown", "ShiftLeft"); w.run(0.5);
      w.key("keydown", "KeyX"); w.run(0.05);
      expect(w.walker.motion.hs).toBeGreaterThan(S.run + 2);
      w.key("keyup", "KeyX"); w.key("keydown", "Space"); w.run(0.15);
      expect(w.walker.motion.grounded).toBe(false);
      expect(w.walker.motion.hs).toBeGreaterThan(S.run + 1);
    } finally { w.end(); }
  });
  it("vaults a bench in stride without stopping", () => {
    const w = world();
    try {
      const col = new Colliders();
      col.add({ x: 0, z: 4, r: 0.55, y0: 0, h: 0.5 });
      w.walker.colliders = col;
      w.key("keydown", "KeyW"); w.key("keydown", "ShiftLeft"); w.run(1.4); // vaults need a run
      expect(w.walker.pose.z).toBeGreaterThan(4.5);
      expect(w.walker.motion.hs).toBeGreaterThan(S.sprint * 0.8);
    } finally { w.end(); }
  });
  it("only crosses an indoor hurdle with a normal jump", () => {
    const w = world();
    try {
      w.walker.setIndoors(true);
      w.box(0, 0.47, 3, 5, 0.94, 0.3);
      w.key("keydown", "KeyW"); w.key("keydown", "ShiftLeft"); w.run(1);
      expect(w.walker.pose.z).toBeLessThan(3);
      w.key("keydown", "Space"); w.run(1);
      expect(w.walker.pose.z).toBeGreaterThan(3.5);
    } finally { w.end(); }
  });
  it("steps smoothly over a curb under stepHeight without getting stuck", () => {
    const w = world();
    try {
      const scene = w.walker.body.getScene();
      const slab = MeshBuilder.CreateBox("curb", { width: 8, height: 0.25, depth: 8 }, scene);
      slab.position.set(0, 0.125, 7);
      slab.checkCollisions = true;
      slab.computeWorldMatrix(true);
      w.key("keydown", "KeyW"); w.key("keydown", "ShiftLeft"); w.run(1.4);
      expect(w.walker.pose.z).toBeGreaterThan(4);
      expect(w.walker.pose.y).toBeGreaterThan(0.2);
    } finally { w.end(); }
  });
  it("does not jump-hang on an unintended wall grab while rising", () => {
    const w = world();
    try {
      const scene = w.walker.body.getScene();
      const wall = MeshBuilder.CreateBox("wall", { width: 8, height: 2.0, depth: 2 }, scene);
      wall.position.set(0, 1.0, 2.2);
      wall.checkCollisions = true;
      wall.computeWorldMatrix(true);
      w.key("keydown", "KeyW"); w.run(0.25);
      w.key("keyup", "KeyW");
      w.key("keydown", "Space"); w.run(0.35);
      expect(w.walker.pose.y).toBeGreaterThan(0.5);
    } finally { w.end(); }
  });
  it.each(["KeyW", "KeyS", "KeyA", "KeyD"])("gets out of a wall it is sunk into, holding %s", (code) => {
    const w = world();
    try {
      w.box(0, 1.5, 3, 20, 3, 0.1); w.box(0, 1.5, -3, 20, 3, 0.1); w.box(3, 1.5, 0, 0.1, 3, 20); w.box(-3, 1.5, 0, 0.1, 3, 20);
      const at = 2.95 - S.radius * 0.5; // half a body into the corner behind the way it walks
      w.walker.placeAt(code === "KeyD" ? -at : at, 0.02, code === "KeyW" ? -at : at, 0);
      const from = { ...w.walker.pose };
      w.key("keydown", code); w.run(1);
      expect(Math.hypot(w.walker.pose.x - from.x, w.walker.pose.z - from.z)).toBeGreaterThan(1);
      expect(Math.max(Math.abs(w.walker.pose.x), Math.abs(w.walker.pose.z))).toBeLessThan(3);
    } finally { w.end(); }
  });
  it("can drive off after getting into a car right beside a wall", () => {
    const w = world();
    try {
      w.box(0, 1.5, 0.45, 40, 3, 0.1);
      w.walker.placeAt(0, 0.02, 0, Math.PI / 2); // facing along the wall, closer to it than the car is wide
      w.walker.mount(CONFIG.car);
      w.key("keydown", "KeyW"); w.run(2);
      expect(w.walker.pose.x).toBeGreaterThan(3);
      expect(w.walker.pose.z).toBeLessThan(0.4 - CONFIG.car.radius * 0.95);
    } finally { w.end(); }
  });
});

describe("punch tracking", () => {
  it("faces a crossing target at contact and hits once per click", () => {
    const w = world();
    try {
      let crossing = false;
      w.walker.punchTarget = (x, y, z) => crossing ? { x: x + 0.8, y, z } : { x, y, z: z + 0.8 };
      const hit = vi.fn();
      w.walker.onPunch = hit;
      w.key("keydown", "Mouse0");
      w.run(0.17);
      expect(hit).not.toHaveBeenCalled();
      crossing = true;
      w.run(0.5);
      expect(hit).toHaveBeenCalledTimes(1);
      expect(hit.mock.calls[0]![2]).toBeCloseTo(Math.PI / 2);
    } finally { w.end(); }
  });

  it("stands on the drawn pavement, also after walking on, after more streams in and after it is gone", () => {
    const w = world();
    try {
      const { avatar } = w.walker as unknown as { avatar: { root: Mesh } }, shown = (): number => { w.run(0.05); return avatar.root.position.y; };
      const pave = (x: number, y: number): Mesh => { const m = MeshBuilder.CreateGround("paths_0_0_t", { width: 30, height: 30, subdivisions: 10 }, w.scene); m.position.set(x, y, 0); m.computeWorldMatrix(true); return m; };
      w.walker.paved = () => 0.02; // the nominal height, where nothing is drawn yet
      expect(shown()).toBeCloseTo(0.02, 2);
      pave(0, 0.1); pave(0, 3); // and a bridge overhead
      expect(shown()).toBeCloseTo(0.1, 2);
      pave(30, 0.2);
      expect(shown()).toBeCloseTo(0.1, 2);
      w.walker.placeAt(30, 0.05, 0, 0); w.run(0.5);
      expect(shown()).toBeCloseTo(0.2, 2);
      const raised = pave(30, 0.3);
      expect(shown()).toBeCloseTo(0.3, 2);
      raised.dispose();
      expect(shown()).toBeCloseTo(0.2, 2);
    } finally { w.end(); }
  });
});

it("walks down Riverfront Park, swims into the Cumberland, and climbs back onto the promenade", () => {
  const w = world();
  try {
    const [x, z] = street(308, riverSteps.center);
    const along = () => toStreet(w.walker.pose.x, w.walker.pose.z)[0];
    w.walker.placeAt(x, riverSteps.top, z, BROADWAY.grid * Math.PI / 180);
    w.key("keydown", "KeyW");
    w.key("keydown", "ShiftLeft");
    w.run(11);
    expect(along()).toBeGreaterThan(350);
    expect(w.walker.pose.y).toBeCloseTo(FAR_BANK.water - .06, 1);
    expect(w.walker.swimming).toBe(true);
    w.key("keyup", "KeyW");
    w.key("keydown", "KeyS");
    for (let i = 0; i < 180 && along() > 330; i++) w.run(.1);
    expect(along()).toBeLessThanOrEqual(330);
    expect(w.walker.swimming).toBe(false);
    expect(w.walker.pose.y).toBeGreaterThan(-45);
  } finally { w.end(); }
});

it("keeps swimmers afloat beyond the terrain tiles and stops them short of the stadium bank", () => {
  const w = world();
  try {
    const safety = new SafeGround(w.walker, new Set(["0,0"]), () => 0);
    safety.update();
    const [x, z] = street(FAR_BANK.u[0] - 4, 0);
    w.walker.placeAt(x, FAR_BANK.water, z, BROADWAY.grid * Math.PI / 180);
    w.key("keydown", "KeyW");
    w.run(4, () => safety.update());
    const p = w.walker.pose;
    expect(toStreet(p.x, p.z)[0]).toBeCloseTo(FAR_BANK.u[0] - 2);
    expect(w.walker.swimming).toBe(true);
    expect(p.y).toBeCloseTo(FAR_BANK.water - .06);
  } finally { w.end(); }
});
