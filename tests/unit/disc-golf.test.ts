import { existsSync, readFileSync } from "node:fs";
import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { defaultSave } from "../../src/core/save";
import { bearing, dealKinds, findSpot, KINDS, meet, points, type DiscView, type Lawn, type TargetKind } from "../../src/modes/discGolf";
import type { V3 } from "../../src/modes/snow";
import { followHand, gripHand, pulled, wound } from "../../src/player/discPose";
import { FixedStep } from "../../src/player/fixedStep";
import { Walker } from "../../src/player/walker";
import { mulberry32 } from "../../src/props/ambientMath";
import { pointInPolygon } from "../../src/props/streetProps";
import { deflect, stepDisc, throwDisc, type Disc } from "../../src/sim/discPhysics";
import { DiscGolf } from "../../src/systems/discGolf";

const K = CONFIG.discGolf, H = 1 / K.disc.hz, flat = { floor: () => 0 };
const apart = (a: V3, b: V3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const north = (power: number, tilt: number): Disc => throwDisc({ x: 0, y: 1.2, z: 0 }, { x: 0, y: Math.sin(K.launch.loft), z: Math.cos(K.launch.loft) }, power, tilt);
/** Until it rests: where it first touched down, and how it got there. */
function flight(d: Disc): { landed: V3; airSec: number; furthestRight: number } {
  let landed: V3 | null = null, airSec = 0, furthestRight = 0;
  for (let t = 0; t < 30 && d.state !== "rest"; t += H) { stepDisc(d, flat, H); if (!d.touched) { airSec += H; furthestRight = Math.max(furthestRight, d.p.x); } else landed ??= { ...d.p }; }
  return { landed: landed!, airSec, furthestRight };
}

describe("disc flight", () => {
  it("goes further with more power, and glides past where a stone would land", () => {
    const far = [0, 0.5, 1].map((p) => flight(north(p, 0)).landed.z);
    expect(far[0]).toBeLessThan(far[1]!);
    expect(far[1]).toBeLessThan(far[2]!);
    const vy = K.launch.maxSpeed * Math.sin(K.launch.loft), stone = K.launch.maxSpeed * (vy + Math.sqrt(vy * vy + 2 * K.disc.gravity * 1.2)) / K.disc.gravity;
    expect(far[2]).toBeGreaterThan(stone * 1.3);
  });
  it("curves right when the right edge is down, left when it is up, and a flat throw turns right at full power and fades left when softer", () => {
    expect(flight(north(0.8, K.launch.maxTilt)).landed.x).toBeGreaterThan(4);
    expect(flight(north(0.8, -K.launch.maxTilt)).landed.x).toBeLessThan(-4);
    expect(flight(north(1, 0)).landed.x).toBeGreaterThan(0);
    expect(flight(north(0.6, 0)).landed.x).toBeLessThan(-0.5);
  });
  it("always comes to rest flat on the ground, whatever the throw", () => {
    for (let p = 0; p <= 1; p += 0.25) for (const tilt of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const d = north(p, tilt);
      flight(d);
      expect(d.state, `${p} ${tilt}`).toBe("rest");
      expect(Math.abs(d.n.y)).toBeGreaterThan(0.99);
      expect(d.p.y).toBeGreaterThan(0);
      expect(d.p.y).toBeLessThan(0.05);
    }
  });
  it("is the same at 30, 60 and 144 frames a second", () => {
    const at = [30, 60, 144].map((fps) => { const d = north(0.9, 0.3), c = new FixedStep(K.disc.hz, K.disc.maxSteps); let steps = 0; while (steps < 480) for (let n = c.advance(1 / fps); n > 0 && steps < 480; n--, steps++) stepDisc(d, flat, c.h); return d; });
    for (const d of at) expect(apart(d.p, at[0]!.p)).toBeLessThan(1e-9);
  });
  it("comes back off a wall slower than it went in", () => {
    const d = north(1, 0), speed = Math.hypot(d.v.x, d.v.y, d.v.z);
    expect(deflect(d, { x: 0, y: 0, z: -1, depth: 0.05 }, K.disc.ground.wall)).toBeGreaterThan(10);
    expect(d.v.z).toBeLessThan(0);
    expect(Math.hypot(d.v.x, d.v.y, d.v.z)).toBeLessThan(speed);
  });
});

describe("the targets", () => {
  const at = { x: 10, y: 2, z: 20, yaw: 0.7 };
  /** A straight pass along the way the target faces, x to its side, at this height. */
  const pass = (kind: TargetKind, x: number, y: number): boolean => {
    const s = Math.sin(at.yaw), c = Math.cos(at.yaw), w = (z: number): V3 => ({ x: at.x + x * c + z * s, y: at.y + y, z: at.z + z * c - x * s });
    for (let z = 2; z > -2; z -= 0.08) if (meet(kind, at, w(z), w(z - 0.08)).hit) return true;
    return false;
  };
  it("count what goes in, through or onto them and nothing else", () => {
    const T = K.targets;
    expect(pass("basket", 0, 1.2)).toBe(true);
    expect(pass("basket", 0, T.basket.topY + 0.3)).toBe(false);
    expect(pass("basket", 0, 0.4)).toBe(false);
    expect(pass("basket", 0.8, 1.2)).toBe(false);
    expect(pass("donut", 0, T.donut.y)).toBe(true);
    expect(pass("donut", T.donut.r, T.donut.y)).toBe(false);
    expect(pass("donut", 0, T.donut.y + T.donut.r + T.donut.tube + 0.2)).toBe(false);
    for (const kind of ["bin", "chair", "catcher"] as const) { expect(pass(kind, 0, 0.8), kind).toBe(true); expect(pass(kind, 1.2, 0.8), kind).toBe(false); }
  });
  it("push a disc out of the donut's dough", () => {
    const D = K.targets.donut, p = { x: D.r - 0.1, y: D.y, z: 0.1 }, { hit, solid } = meet("donut", { x: 0, y: 0, z: 0, yaw: 0 }, { ...p, z: 0.15 }, p);
    expect(hit).toBe(false);
    expect(solid!.x).toBeLessThan(0);
    expect(solid!.z).toBeGreaterThan(0);
  });
  it("come up once each before any comes back, never twice running", () => {
    const rng = mulberry32(3);
    let last: TargetKind | null = null;
    for (let i = 0; i < 50; i++) {
      const deck = dealKinds(rng, last);
      expect([...deck].sort()).toEqual([...KINDS].sort());
      expect(deck[0]).not.toBe(last);
      last = deck.at(-1)!;
    }
  });
  it("are worth the meters flown, split over the throws", () => {
    expect([points(30, 1), points(30, 2), points(3, 9)]).toEqual([30, 15, 1]);
    expect([bearing(0, at, { x: 10, z: 50 }), bearing(0, at, { x: 40, z: 20 }), bearing(0, at, { x: 10, z: -20 })]).toEqual(["", "→", "↓"]);
  });
  const file = "public/world/paths.json", ways = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { kind: string; area?: boolean; points: [number, number][] }[]) : [];
  const lawn = ways.find((w) => w.kind === "lawn" && w.area && pointInPolygon(K.tee.x, K.tee.z, w.points));
  it.skipIf(!lawn)("go up on Alumni Lawn, away from its edge and from anything in the way", () => {
    const rng = mulberry32(1), tree = { x: -100, z: -70 }, L: Lawn = { poly: lawn!.points, clear: (x, z, r) => Math.hypot(x - tree.x, z - tree.z) > r + 1, sight: () => true };
    for (let i = 0; i < 100; i++) {
      const s = findSpot(L, K.tee, KINDS[i % KINDS.length]!, rng)!, d = Math.hypot(s.x - K.tee.x, s.z - K.tee.z);
      expect(pointInPolygon(s.x, s.z, lawn!.points)).toBe(true);
      expect(d).toBeGreaterThanOrEqual(K.spawn.nearM);
      expect(d).toBeLessThanOrEqual(K.spawn.farM);
      expect(Math.hypot(s.x - tree.x, s.z - tree.z)).toBeGreaterThan(K.spawn.clearM + 1);
    }
    expect(findSpot({ ...L, clear: () => false }, K.tee, "bin", rng)).toBeNull();
  });
});

describe("the backhand", () => {
  for (const first of [false, true]) it(`moves the disc and the hand without a jump, ${first ? "first" : "third"} person`, () => {
    const P = K.pose, dt = 1 / 240, back = wound(1, 0.2, 0.1, first);
    let disc = pulled(0, back, 0.2, 0.1, first), hand = gripHand(disc);
    expect(apart(disc.at, back.at)).toBeLessThan(0.001);
    for (let t = dt; t < P.releaseSec + P.followSec + P.lowerSec; t += dt) {
      const d = pulled(Math.min(t, P.releaseSec), back, 0.2, 0.1, first), h = t < P.releaseSec ? gripHand(d) : followHand(t - P.releaseSec, 0.2, 0.1, first);
      expect(apart(d.at, disc.at), `disc at ${t}`).toBeLessThan(0.09);
      expect(apart(h.wrist, hand.wrist), `hand at ${t}`).toBeLessThan(0.09);
      disc = d; hand = h;
    }
    expect(hand.weight).toBeLessThan(0.01);
  });
});

// The whole activity on a flat NullEngine lawn with the real Walker.
function game() {
  const keyboard = new EventTarget(), stored: string[] = [];
  vi.stubGlobal("window", keyboard);
  vi.stubGlobal("localStorage", { setItem: (_: string, v: string) => stored.push(v) });
  const canvas = new EventTarget() as HTMLCanvasElement;
  vi.stubGlobal("document", Object.assign(new EventTarget(), { pointerLockElement: canvas }));
  const engine = new NullEngine(), scene = new Scene(engine), ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400 }, scene);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.position.set(K.tee.x, 0, K.tee.z);
  ground.computeWorldMatrix(true);
  const input = new Input(canvas), walker = new Walker(scene, input, { x: K.tee.x, y: 0.1, z: K.tee.z }), events = new EventBus(), save = defaultSave();
  const state = { view: null as DiscView | null, prompt: "", allowed: true, told: [] as string[] };
  events.on("discView", ({ view }) => { state.view = view; });
  events.on("activityPrompt", ({ text }) => { state.prompt = text; });
  events.on("discGolf", ({ what }) => { state.told.push(what); });
  const box = ([[-80, -80], [80, -80], [80, 80], [-80, 80]] as const).map(([x, z]) => [x + K.tee.x, z + K.tee.z] as const);
  const golf = new DiscGolf(scene, events, input, walker, { allowed: () => state.allowed, talking: () => false, floorAt: () => 0, lawn: { poly: box, clear: () => true, sight: () => true }, post: () => null }, save, mulberry32(4));
  const send = (type: string, more: object): void => { keyboard.dispatchEvent(Object.assign(new Event(type), { preventDefault: () => {} }, more)); };
  const until = (done: () => boolean, max = 20): number => { let t = 0; for (; t < max && !done(); t += 1 / 60) { scene.incrementRenderId(); walker.update(1 / 60); golf.update(1 / 60); } return t; };
  const tap = (code: string): void => { send("keydown", { code }); send("keyup", { code }); until(() => false, 0.05); };
  until(() => false, 0.5);
  return { golf, walker, state, save, stored, send, tap, until, end: () => { scene.dispose(); engine.dispose(); } };
}
/** Hold the button for this long and let go. */
function toss(g: ReturnType<typeof game>, sec: number): void { g.send("mousedown", { button: 0 }); g.until(() => false, sec); g.send("mouseup", { button: 0 }); g.until(() => false, 0.1); }

afterEach(() => vi.unstubAllGlobals());

describe("disc golf activity", () => {
  it("starts on E in the halo, throws on release, and gives the disc back", () => {
    const g = game();
    try {
      expect(g.golf.halo).not.toBeNull();
      expect(g.state.prompt).toBe("Play disc golf");
      g.tap("KeyE"); g.until(() => false, 1);
      expect(g.golf.halo).toBeNull();
      expect(g.golf.target).not.toBeNull();
      toss(g, 0.05); // a tap is not a throw
      expect(g.state.told).toEqual(["pop"]);
      toss(g, 0.8);
      g.until(() => false, 0.3);
      expect(g.state.told).toContain("throw");
      const inside = g.golf as unknown as { state: string };
      expect(g.until(() => inside.state === "hold")).toBeLessThan(15); // it comes back by itself
      toss(g, 0.8); g.until(() => false, 0.3);
      expect(g.state.told.filter((w) => w === "throw")).toHaveLength(2);
    } finally { g.end(); }
  });
  it("shows the line the disc then takes", () => {
    const g = game();
    try {
      g.tap("KeyE"); g.until(() => false, 1);
      const inside = g.golf as unknown as { path(): { points: V3[] }; disc: Disc; state: string }, path = inside.path.bind(inside);
      let end: V3 | undefined;
      inside.path = () => { const way = path(); end = way.points.at(-1); return way; };
      g.send("mousedown", { button: 0 }); g.until(() => false, 1.5); g.send("mouseup", { button: 0 }); // full power by now, so the last line is the throw
      g.until(() => inside.state === "away" && (inside.disc.touched || inside.disc.state === "rest"));
      expect(end!.z === K.tee.z).toBe(false);
      expect(apart(inside.disc.p, end!)).toBeLessThan(1);
    } finally { g.end(); }
  });
  it("ends on L, Esc and when the player is busy, and gives the legs and the mouse back", () => {
    const g = game();
    try {
      for (const leave of [() => g.tap("KeyL"), () => { expect(g.golf.escape()).toBe(true); }, () => { g.state.allowed = false; }]) {
        g.state.allowed = true; g.until(() => false, 0.1); g.tap("KeyE"); g.until(() => false, 1);
        g.send("mousedown", { button: 0 }); g.until(() => false, 0.4);
        expect(g.state.view).not.toBeNull();
        expect(g.walker.drive).not.toBeNull();
        leave(); g.until(() => false, 0.1); g.send("mouseup", { button: 0 });
        expect(g.state.view).toBeNull();
        expect(g.walker.drive).toBeNull();
        expect(g.walker.ballAct).toBeNull();
        expect(g.walker.mouseSwingBlocked).toBe(false);
      }
      expect(g.golf.escape()).toBe(false);
    } finally { g.end(); }
  });
});
