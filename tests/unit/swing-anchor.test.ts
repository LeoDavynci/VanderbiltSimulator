import { MeshBuilder, NullEngine, Scene } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { defaultFun } from "../../src/core/save";
import { diveVy, releaseVelocity, swingStep, type V3 } from "../../src/player/funMoves";
import { type AnchorCand, fanRay, fanSize, pickAnchor, scoreAnchor, sideOf, swingHeading } from "../../src/player/swingAnchor";
import { Walker } from "../../src/player/walker";

const SW = CONFIG.funMode.swing;
const north = { x: 0, z: 1 };
const cand = (x: number, y: number, z: number, at = 0): AnchorCand => ({ x, y, z, nx: 0, nz: -1, at });
const P: V3 = { x: 0, y: 0.875, z: 0 }; // body center standing on y = 0

afterEach(() => vi.unstubAllGlobals());

describe("anchor fan", () => {
  it("casts unit rays upward, on both sides of the heading", () => {
    let left = 0, right = 0;
    for (let i = 0; i < fanSize(); i++) {
      const r = fanRay(i, north);
      expect(Math.hypot(r.x, r.y, r.z)).toBeCloseTo(1, 9);
      expect(r.y).toBeGreaterThan(0.5);
      expect(r.z).toBeGreaterThan(0); // never behind
      if (sideOf(r.x, r.z, north) > 0) right++; else left++;
    }
    expect(left).toBe(right);
  });

  it("heads where the keys point, else where we move, else where we look", () => {
    expect(swingHeading({ x: 1, z: 0 }, { x: 0, y: 0, z: 20 }, 0)).toEqual({ x: 1, z: 0 });
    const v = swingHeading({ x: 0, z: 0 }, { x: 0, y: -3, z: 20 }, Math.PI / 2);
    expect(v.z).toBeCloseTo(1, 9);
    const cam = swingHeading({ x: 0, z: 0 }, { x: 0, y: 0, z: 1 }, Math.PI / 2);
    expect(cam.x).toBeCloseTo(1, 9);
  });
});

describe("anchor score", () => {
  it("rejects anchors behind, too low or out of range", () => {
    expect(scoreAnchor(cand(3, 15, -10), P, 0, north, 10, 0)).toBeNull();
    expect(scoreAnchor(cand(3, 3, 10), P, 0, north, 10, 0)).toBeNull();
    expect(scoreAnchor(cand(3, 15, SW.range + 5), P, 0, north, 10, 0)).toBeNull();
  });

  it("prefers a high anchor ahead and a little to the side", () => {
    const good = scoreAnchor(cand(5, 15, 12), P, 0, north, 10, 0)!;
    expect(good).toBeGreaterThan(scoreAnchor(cand(25, 15, 12), P, 0, north, 10, 0)!); // far off to the side
    expect(good).toBeGreaterThan(scoreAnchor(cand(5, 6, 12), P, 0, north, 10, 0)!); // low
    expect(good).toBeGreaterThan(scoreAnchor(cand(5, 15, 1), P, 0, north, 10, 0)!); // right overhead
  });

  it("looks farther ahead the faster we go", () => {
    const near = cand(5, 15, 9), far = cand(5, 15, 20);
    expect(scoreAnchor(near, P, 0, north, 5, 0)!).toBeGreaterThan(scoreAnchor(far, P, 0, north, 5, 0)!);
    expect(scoreAnchor(far, P, 0, north, 35, 0)!).toBeGreaterThan(scoreAnchor(near, P, 0, north, 35, 0)!);
  });

  it("alternates sides from the last swing", () => {
    const l = cand(-5, 15, 12), r = cand(5, 15, 12);
    expect(pickAnchor([l, r], 0, P, 0, north, 10, 1)).toBe(l);
    expect(pickAnchor([l, r], 0, P, 0, north, 10, -1)).toBe(r);
  });

  it("forgets stale hits", () => {
    expect(pickAnchor([cand(5, 15, 12, 0)], SW.auto.keepSec + 0.1, P, 0, north, 10, 0)).toBeNull();
  });
});

describe("pendulum", () => {
  /** Let go from level with the anchor and swing freely; return the speed at each pass under the anchor. */
  const bottoms = (n: number, steer: { x: number; z: number } = { x: 0, z: 0 }): number[] => {
    const a = { x: 0, y: 20, z: 0 }, len = 15, dt = 1 / 120, out: number[] = [];
    let p: V3 = { x: 0, y: 20, z: -15 }, v: V3 = { x: 0, y: 0, z: 0 }, l = len, prevZ = p.z;
    for (let i = 0; i < 120 * 60 && out.length < n; i++) {
      ({ p, v, len: l } = swingStep(p, v, a, l, len, steer, dt));
      if (Math.sign(p.z) !== Math.sign(prevZ)) out.push(Math.hypot(v.x, v.y, v.z));
      prevZ = p.z;
    }
    return out;
  };

  it("pumps speed in swing after swing", () => {
    const b = bottoms(4);
    expect(b.length).toBe(4);
    expect(b[0]!).toBeGreaterThan(Math.sqrt(2 * SW.gravity * 15) * 0.95); // at least a plain pendulum
    expect(b[3]!).toBeGreaterThan(b[0]!);
  });

  it("tops out softly under the hard cap", () => {
    const b = bottoms(30, { x: 0, z: 1 });
    const top = Math.max(...b);
    expect(top).toBeLessThan(SW.maxSpeed);
    expect(top).toBeGreaterThan(SW.dragStart);
  });

  it("steers along the arc, never along the rope", () => {
    const a = { x: 0, y: 20, z: 0 }, p = { x: 0, y: 10, z: -10 }; // rope at 45 degrees
    const still = swingStep(p, { x: 0, y: 0, z: 0 }, a, 100, 100, { x: 0, z: 0 }, 0.01);
    const pushed = swingStep(p, { x: 0, y: 0, z: 0 }, a, 100, 100, { x: 0, z: 1 }, 0.01);
    const dv = { x: pushed.v.x - still.v.x, y: pushed.v.y - still.v.y, z: pushed.v.z - still.v.z };
    const u = { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 };
    expect(dv.x * u.x + dv.y * u.y + dv.z * u.z).toBeCloseTo(0, 6);
    expect(dv.y).toBeLessThan(0); // pushing forward on the back of the arc swings down into it
  });
});

describe("release and dive", () => {
  it("keeps the momentum the same whether letting go on the rise or the fall", () => {
    const up = releaseVelocity({ x: 0, y: 8, z: 20 }, false), down = releaseVelocity({ x: 0, y: -8, z: 20 }, false);
    expect(up.z).toBeCloseTo(20 * SW.releaseBoost, 9);
    expect(down.z).toBeCloseTo(20 * SW.releaseBoost, 9);
    expect(up.y).toBeCloseTo(8 * SW.releaseBoost, 9);
  });

  it("jumps off the web up and forward", () => {
    const j = releaseVelocity({ x: 0, y: -10, z: 20 }, true);
    expect(j.y).toBeCloseTo(SW.jumpUp, 9);
    expect(j.z).toBeGreaterThan(20);
  });

  it("dives faster than a fall, up to a limit", () => {
    expect(diveVy(0, 0.1)).toBeLessThan(-CONFIG.student.gravity * 0.1);
    let vy = 0;
    for (let i = 0; i < 1000; i++) vy = diveVy(vy, 1 / 120);
    expect(vy).toBe(-SW.dive.maxFall);
  });
});

describe("walker swing key", () => {
  it("swings off a tall building beside the street without aiming", () => {
    const keyboard = new EventTarget();
    vi.stubGlobal("window", keyboard);
    const engine = new NullEngine();
    const scene = new Scene(engine);
    try {
      const ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400, subdivisions: 16 }, scene);
      const tower = MeshBuilder.CreateBox("tower", { width: 10, height: 30, depth: 120 }, scene); // a long building east of the street
      tower.position.set(12, 15, 50);
      for (const m of [ground, tower]) { m.checkCollisions = true; m.computeWorldMatrix(true); }
      const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0.05, z: 0 });
      walker.setFun(defaultFun()); walker.swingMode = true;
      const key = (code: string, down: boolean) => keyboard.dispatchEvent(Object.assign(new Event(down ? "keydown" : "keyup"), { code }));
      const frame = () => { scene.incrementRenderId(); walker.update(1 / 60); };
      for (let i = 0; i < 30; i++) frame();
      key("KeyW", true);
      key("KeyR", true);
      let swung = false;
      for (let i = 0; i < 90; i++) { frame(); if (walker.funState === "swing") swung = true; }
      expect(swung).toBe(true);
      key("KeyR", false);
      for (let i = 0; i < 30; i++) frame();
      expect(walker.pose.z).toBeGreaterThan(10); // carried down the street
    } finally {
      scene.dispose();
      engine.dispose();
    }
  });
});
