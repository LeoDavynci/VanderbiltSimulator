import { existsSync, readFileSync } from "node:fs";
import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import { defaultSave } from "../../src/core/save";
import { bearing, dailyCourse, dealKinds, holePoints, KINDS, meet, points, venueAt, type DiscView, type TargetKind } from "../../src/modes/discGolf";
import { addRound, roundCounts, roundPoints, type DiscScore } from "../../src/net/discBoard";
import { parseDiscOut, parseServerMsg } from "../../src/net/protocol";
import { signedDistToFootprint } from "../../src/props/treeClearance";
import type { V3 } from "../../src/modes/snow";
import type { DiscControl } from "../../src/player/discControl";
import { followHand, gripHand, pulled, wound } from "../../src/player/discPose";
import { FixedStep } from "../../src/player/fixedStep";
import { Walker } from "../../src/player/walker";
import { mulberry32 } from "../../src/props/ambientMath";
import { pointInPolygon } from "../../src/props/streetProps";
import { deflect, stepDisc, throwDisc, type Disc } from "../../src/sim/discPhysics";
import { DiscGolf } from "../../src/systems/discGolf";

const K = CONFIG.discGolf, TEE = K.venues[0]!, H = 1 / K.disc.hz, flat = { floor: () => 0 };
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
  const lawn = ways.find((w) => w.kind === "lawn" && w.area && pointInPolygon(TEE.x, TEE.z, w.points));
  const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
  it("are the same all day for everyone, and new the next day", () => {
    expect(dailyCourse(days[0]!)).toEqual(dailyCourse(days[0]!));
    expect(dailyCourse(days[0]!)).not.toEqual(dailyCourse(days[1]!));
    for (const day of days) {
      const c = dailyCourse(day);
      expect(c).toHaveLength(K.round);
      expect(new Set(c.map((s) => s.kind)).size).toBe(KINDS.length);
      c.forEach((s, i) => { const d = Math.hypot(s.x - TEE.x, s.z - TEE.z); expect(d >= K.spawn.nearM && d <= K.spawn.farM && s.kind !== c[i - 1]?.kind).toBe(true); });
    }
  });
  it.skipIf(!lawn)("go up on Alumni Lawn with room around them, clear of its trees", () => {
    const { trees } = JSON.parse(readFileSync("public/world/trees.json", "utf8")) as { trees: ({ x: number; z: number } | number[])[] };
    const at = trees.map((t) => (Array.isArray(t) ? { x: t[0]!, z: t[1]! } : t));
    expect(at.every((t) => Number.isFinite(t.x) && Number.isFinite(t.z))).toBe(true);
    for (const day of days) for (const s of dailyCourse(day)) {
      expect(signedDistToFootprint(s.x, s.z, lawn!.points), `${day} ${s.x} ${s.z}`).toBeLessThan(-4.5);
      expect(Math.min(...at.map((t) => Math.hypot(t.x - s.x, t.z - s.z)))).toBeGreaterThan(4.5);
    }
  });
});

describe("the other courses", () => {
  const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
  it("put up the same kinds at the same distances, on checked ground, so a round is worth the same anywhere", () => {
    expect(K.venues).toHaveLength(6);
    for (const [i, v] of K.venues.entries()) {
      expect(venueAt(v), v.lawn).toBe(i);
      for (const day of days) {
        const first = dailyCourse(day);
        dailyCourse(day, i).forEach((s, n) => {
          const f = first[n]!, d = Math.hypot(s.x - v.x, s.z - v.z);
          expect(s.kind).toBe(f.kind);
          expect(d, `${v.lawn} ${day}`).toBeLessThanOrEqual(K.spawn.farM + 0.5);
          expect(Math.abs(d - Math.hypot(f.x - TEE.x, f.z - TEE.z)), `${v.lawn} ${day}`).toBeLessThan(2.5);
        });
      }
    }
  });
  it("count a round thrown from their ring", () => {
    for (const v of K.venues) expect(roundCounts(Array<number>(K.round).fill(1), 40, v), v.lawn).toBe(true);
  });
});

describe("the day's board", () => {
  const day = "2026-12-23", nine = (n: number): number[] => Array<number>(K.round).fill(n), tee = { x: TEE.x, z: TEE.z };
  it("scores a round from its throws, and takes it only from the ring after a believable time", () => {
    expect(roundPoints(day, nine(1))).toBe(dailyCourse(day).reduce((a, s) => a + holePoints(s, 1), 0));
    expect(roundPoints(day, nine(2))).toBeLessThan(roundPoints(day, nine(1)));
    expect(roundCounts(nine(1), 40, tee)).toBe(true);
    expect(roundCounts(nine(1), 20, tee)).toBe(false);
    expect(roundCounts(nine(5), 40, tee)).toBe(false);
    expect(roundCounts(nine(1), 40, { x: 0, z: 0 })).toBe(false);
    expect(roundCounts(nine(1), 40, null)).toBe(false);
  });
  it("keeps one best round a name, points first and then time", () => {
    let b: DiscScore[] = [];
    for (const [name, pts, sec] of [["Ann", 200, 90], ["Bo", 250, 80], ["Cy", 250, 70], ["Ann", 180, 40], ["Bo", 250, 60]] as const) b = addRound(b, { name, pts, sec });
    expect(b.map((e) => [e.name, e.pts, e.sec])).toEqual([["Bo", 250, 60], ["Cy", 250, 70], ["Ann", 200, 90]]);
  });
  it("drops malformed messages", () => {
    expect(parseDiscOut(JSON.stringify({ t: "disc", throws: nine(1) }))).toEqual({ t: "disc", throws: nine(1) });
    expect(parseDiscOut('{"t":"dask","start":true}')).toEqual({ t: "dask", start: true });
    for (const throws of [nine(0), nine(1.5), nine(100), [1], "x", undefined]) expect(parseDiscOut(JSON.stringify({ t: "disc", throws }))).toBeNull();
    const board = [{ name: "Ann", pts: 5, sec: 60 }];
    expect(parseServerMsg(JSON.stringify({ t: "dboard", board, top: board[0], record: true }))).toEqual({ t: "dboard", board, top: board[0], record: true });
    expect(parseServerMsg(JSON.stringify({ t: "dboard", board: [{ name: "Ann", pts: 5 }] }))).toBeNull();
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
  const engine = new NullEngine(), scene = new Scene(engine), ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400, subdivisions: 16 }, scene);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.position.set(TEE.x, 0, TEE.z);
  ground.computeWorldMatrix(true);
  const input = new Input(canvas), walker = new Walker(scene, input, { x: TEE.x, y: 0.1, z: TEE.z }), events = new EventBus(), save = defaultSave();
  const state = { view: null as DiscView | null, prompt: "", allowed: true, told: [] as string[], posted: [] as number[][] };
  events.on("discView", ({ view }) => { state.view = view; });
  events.on("activityPrompt", ({ text }) => { state.prompt = text; });
  events.on("discGolf", ({ what }) => { state.told.push(what); });
  const golf = new DiscGolf(scene, events, input, walker, { allowed: () => state.allowed, talking: () => false, floorAt: () => 0, me: () => "Me", begin: () => { state.told.push("begin"); }, post: (throws) => { state.posted.push([...throws]); }, record: () => {}, blocked: () => null }, save, mulberry32(4));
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
      expect(g.state.told).toEqual(["begin", "pop"]);
      toss(g, 0.8);
      g.until(() => false, 0.3);
      expect(g.state.told).toContain("throw");
      const inside = (g.golf as unknown as { control: DiscControl }).control.arm;
      expect(g.until(() => inside.state === "hold")).toBeLessThan(15); // it comes back by itself
      toss(g, 0.8); g.until(() => false, 0.3);
      expect(g.state.told.filter((w) => w === "throw")).toHaveLength(2);
    } finally { g.end(); }
  });
  it("shows the line the disc then takes", () => {
    const g = game();
    try {
      g.tap("KeyE"); g.until(() => false, 1);
      const inside = g.golf as unknown as { control: DiscControl; disc: Disc }, control = inside.control as unknown as { path(): { points: V3[] } }, path = control.path.bind(control);
      let end: V3 | undefined;
      control.path = () => { const way = path(); end = way.points.at(-1); return way; };
      g.send("mousedown", { button: 0 }); g.until(() => false, 1.5); g.send("mouseup", { button: 0 }); // full power by now, so the last line is the throw
      g.until(() => inside.control.arm.state === "away" && (inside.disc.touched || inside.disc.state === "rest"));
      expect(end!.z === TEE.z).toBe(false);
      expect(apart(inside.disc.p, end!)).toBeLessThan(1);
    } finally { g.end(); }
  });
  it("posts the throws of a round once the ninth target is hit, keeps the best of the day and ends", () => {
    const g = game();
    try {
      g.tap("KeyE"); g.until(() => false, 1);
      const inside = g.golf as unknown as { throws: number; hitT: number; targets: { kind: TargetKind | null }; hit(kind: TargetKind): void };
      for (let n = 1; n <= K.round; n++) { g.until(() => inside.targets.kind !== null && inside.hitT < 0); inside.throws = n === 3 ? 2 : 1; inside.hit(inside.targets.kind!); g.until(() => inside.hitT < 0 || !g.golf.playing); }
      const throws = [1, 1, 2, 1, 1, 1, 1, 1, 1];
      expect(g.state.posted).toEqual([throws]);
      expect(g.save.discDay!.pts).toBe(roundPoints(g.save.discDay!.day, throws));
      expect(g.golf.playing).toBe(false);
      expect(g.golf.halo).not.toBeNull();
    } finally { g.end(); }
  });
  it("ends on L and when the player is busy, and gives the legs and the mouse back", () => {
    const g = game();
    try {
      for (const leave of [() => g.tap("KeyL"), () => { g.state.allowed = false; }]) {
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
    } finally { g.end(); }
  });
});
