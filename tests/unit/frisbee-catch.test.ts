import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { Input } from "../../src/core/input";
import type { DiscView } from "../../src/modes/discGolf";
import type { DiscControl } from "../../src/player/discControl";
import { bent, DISC_REST } from "../../src/player/discPose";
import { Walker } from "../../src/player/walker";
import { mulberry32 } from "../../src/props/ambientMath";
import type { FrisbeePal } from "../../src/props/frisbeePal";
import { throwDisc, type Disc } from "../../src/sim/discPhysics";
import { comesDown, courseOf, meeting, nextOne, passing, places, ringOf, tossTo } from "../../src/sim/frisbeeCatch";
import { FrisbeeCatch } from "../../src/systems/frisbeeCatch";

const C = CONFIG.frisbeeCatch, MID = C.lawns[0]!, RING = ringOf(MID), level = (): number => 0, flat = { floor: level };
const apart = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

describe("the circle", () => {
  it("has the ring as the player's place and room between everyone, however many there are", () => {
    expect(apart(RING, MID)).toBeCloseTo(C.radius, 0);
    for (let n = C.people[0]; n <= C.people[1]; n++) {
      const all = [...places(MID, n), RING];
      all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(apart(a, b)).toBeGreaterThan(4)));
    }
  });
});

describe("a throw", () => {
  it("comes down at the hands of whoever it is for", () => {
    for (const far of [4, 6, 9, 13, 18]) for (const turn of [0, 1.3, -2.5]) {
      const from = { x: 3, y: 1.24, z: -2 }, to = { x: 3 + Math.sin(turn) * far, y: 1.15, z: -2 + Math.cos(turn) * far }, { dir, power } = tossTo(from, to);
      const end = courseOf(throwDisc(from, dir, power, 0), flat).find((p) => p.t > 0.2 && p.y < to.y)!;
      expect(apart(end, to), `${far} m`).toBeLessThan(0.4);
    }
  });
  it("is met by someone near its way and not by someone too far off", () => {
    const from = { x: 0, y: 1.2, z: 0 }, { dir, power } = tossTo(from, { x: 0, y: 1.15, z: 10 }), course = courseOf(throwDisc(from, dir, power, 0), flat);
    const near = meeting(course, { x: 1.5, z: 10 }, level)!;
    expect(apart(near.at, { x: 1.5, z: 10 })).toBeLessThan(3);
    expect(near.at.y).toBeGreaterThan(C.reach.low); expect(near.at.y).toBeLessThan(C.reach.jump);
    expect(meeting(course, { x: 30, z: 10 }, level)).toBeNull();
    expect(meeting(course, { x: 0.2, z: 10 }, level)!.cost).toBeLessThan(near.cost);
    expect(apart(comesDown(course, level), { x: 0, z: 10 })).toBeLessThan(1);
  });
  it("is caught standing when they can get there, else dived for, even when it will only just miss", () => {
    const { dir, power } = tossTo({ x: 0, y: 1.2, z: 0 }, { x: 0, y: 1.15, z: 10 }), course = courseOf(throwDisc({ x: 0, y: 1.2, z: 0 }, dir, power, 0), flat);
    const how = Array.from({ length: 30 }, (_, i) => meeting(course, { x: i / 2, z: 10 }, level)).map((m) => (!m ? "no" : m.dive ? "dive" : "stand"));
    expect(how[0]).toBe("stand"); expect(how).toContain("dive"); expect(how.at(-1)).toBe("no");
    expect(how).toEqual([...how].sort((a, b) => ["stand", "dive", "no"].indexOf(a) - ["stand", "dive", "no"].indexOf(b))); // one after the other, the further off they are
  });
  it("passes someone when it is nearest to them, and is past once it is behind", () => {
    const c = passing({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 10 }, { x: 0.5, z: 5 }, 0);
    expect(c.sec).toBeCloseTo(0.5); expect(c.off).toBeCloseTo(0.5); expect(c.at.z).toBeCloseTo(5);
    expect(passing({ x: 0, y: 1, z: 9 }, { x: 0, y: 0, z: 10 }, { x: 0.5, z: 5 }, 0).sec).toBe(0);
  });
  it("is met in front of someone it is coming straight at", () => {
    expect(passing({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 10 }, { x: 0, z: 5 }, 0.5).at.z).toBeCloseTo(4.5);
  });
  it("goes to anyone but the thrower, and to the player before long", () => {
    const rnd = mulberry32(3);
    for (let i = 0; i < 200; i++) { expect(nextOne(1, 4, null, 99, rnd)).not.toBe(1); expect([0, 2, 3]).toContain(nextOne(1, 4, null, 0, rnd)); }
    expect(nextOne(1, 4, -1, C.waitThrows, rnd)).toBe(-1);
    expect(nextOne(-1, 4, -1, C.waitThrows, rnd)).not.toBe(-1);
  });
  it("has them bend for a low one and stand for a high one", () => {
    expect(bent(DISC_REST, 0, 1).low).toBe(1); expect(bent(DISC_REST, 1.2, 1)).toEqual(DISC_REST); expect(bent(DISC_REST, 0, 0)).toEqual(DISC_REST);
  });
});

// The whole game on a flat NullEngine lawn with the real Walker.
function game(seed: number) {
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  const canvas = new EventTarget() as HTMLCanvasElement;
  vi.stubGlobal("document", Object.assign(new EventTarget(), { pointerLockElement: canvas }));
  const engine = new NullEngine(), scene = new Scene(engine), ground = MeshBuilder.CreateGround("ground", { width: 400, height: 400, subdivisions: 16 }, scene);
  ground.material = new StandardMaterial("surface", scene);
  ground.checkCollisions = true;
  ground.position.set(RING.x, 0, RING.z);
  ground.computeWorldMatrix(true);
  const input = new Input(canvas), walker = new Walker(scene, input, { x: RING.x, y: 0.1, z: RING.z }), events = new EventBus();
  const state = { view: null as DiscView | null, prompt: "", allowed: true, told: [] as string[] };
  events.on("discView", ({ view }) => { state.view = view; });
  events.on("activityPrompt", ({ text }) => { state.prompt = text; });
  events.on("discGolf", ({ what }) => { state.told.push(what); });
  const frisbee = new FrisbeeCatch(MID, scene, events, input, walker, { allowed: () => state.allowed, talking: () => false, floorAt: level, blocked: () => null }, mulberry32(seed));
  const inside = frisbee as unknown as { holder: number | null; disc: Disc; pals: FrisbeePal[]; control: DiscControl; to: number; dropAt: { x: number; z: number } | null };
  const send = (type: string, more: object): void => { keyboard.dispatchEvent(Object.assign(new Event(type), { preventDefault: () => {} }, more)); };
  const until = (done: () => boolean, max = 20): number => { let t = 0; for (; t < max && !done(); t += 1 / 60) { scene.incrementRenderId(); walker.update(1 / 60); frisbee.update(1 / 60); } return t; };
  const tap = (code: string): void => { send("keydown", { code }); send("keyup", { code }); until(() => false, 0.05); };
  until(() => false, 0.5);
  return { frisbee, inside, walker, state, events, send, tap, until, end: () => { frisbee.dispose(); scene.dispose(); engine.dispose(); } };
}
afterEach(() => vi.unstubAllGlobals());

describe("frisbee catch", () => {
  it("is a different number of people each time, who throw to each other by themselves", () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 6; seed++) { const g = game(seed); try { seen.add(g.inside.pals.length); expect(g.inside.pals.length).toBeGreaterThanOrEqual(C.people[0]); expect(g.inside.pals.length).toBeLessThanOrEqual(C.people[1]); } finally { g.end(); } }
    expect(seen.size).toBeGreaterThan(1);
    const g = game(2), had = new Set<number>();
    try {
      g.until(() => { if (g.inside.holder !== null) had.add(g.inside.holder); return had.size === g.inside.pals.length; }, 60);
      expect(had.size).toBe(g.inside.pals.length);
      expect(g.state.view).toBeNull();
      expect(g.state.told).toEqual([]);
    } finally { g.end(); }
  });
  it("throws to a player who joins, who catches it, throws it to someone, and leaves on L", () => {
    const g = game(5), me = -1;
    try {
      expect(g.state.prompt).toBe("Play frisbee");
      g.tap("KeyE");
      expect(g.frisbee.playing).toBe(true);
      expect(g.state.view).not.toBeNull();
      expect(g.until(() => { const at = g.inside.dropAt; if (at) g.walker.placeAt(at.x, 0.1, at.z, 0); return g.inside.holder === me; }, 40)).toBeLessThan(39); // stand where the ring is
      const friend = g.inside.pals[0]!, p = g.walker.pose;
      g.walker.placeAt(p.x, 0.1, p.z, friend.toward(p) + Math.PI);
      g.until(() => false, 1);
      g.send("mousedown", { button: 0 }); g.until(() => false, 0.5);
      expect(g.state.view!.power).toBeGreaterThan(0.3); expect(g.state.view!.title).toContain("To ");
      g.send("mouseup", { button: 0 });
      expect(g.until(() => g.inside.holder === null, 1)).toBeLessThan(1);
      expect(g.until(() => g.inside.holder !== null, 15)).toBeLessThan(15); // somebody ends up with it
      expect(g.inside.holder).not.toBe(me);
      g.tap("KeyL");
      expect(g.frisbee.playing).toBe(false);
      expect(g.state.view).toBeNull(); expect(g.walker.ballAct).toBeNull(); expect(g.walker.drive).toBeNull(); expect(g.walker.mouseSwingBlocked).toBe(false);
    } finally { g.end(); }
  });
  it("has a friend run and dive for one off to the side, catch it, and get up with it", () => {
    const g = game(5), F = g.inside as unknown as { letFly(who: number, p: object, dir: object, arm: object): void; meet: { dive: boolean; cost: number; at: { x: number; z: number } } | null; chaser: number; rnd: () => number };
    try {
      F.rnd = () => 0.5; // no fumbles
      const arm = g.inside.control.arm, from = { x: MID.x, y: 1.2, z: MID.z };
      const plan = (): object | null => { // found on flat ground first: the game's own look at the walls is slow in here
        for (let a = 0; a < 6.28; a += 0.1) for (const power of [0.12, 0.17, 0.22]) {
          const dir = { x: Math.sin(a) * 0.97, y: 0.24, z: Math.cos(a) * 0.97 }, course = courseOf(throwDisc(from, dir, power, 0), flat);
          const best = g.inside.pals.map((q) => ({ q, m: meeting(course, q, level) })).filter((o) => o.m).sort((o, r) => o.m!.cost - r.m!.cost)[0];
          if (best?.m?.dive && best.m.cost < 50 && best.q.off(best.m.at) > 3) { arm.power = power; return dir; }
        }
        return null;
      };
      const dir = plan();
      expect(dir).not.toBeNull();
      F.letFly(-1, from, dir!, arm);
      expect(F.meet?.dive).toBe(true);
      const p = g.inside.pals[F.chaser]!, was = { x: p.x, z: p.z }, up = p.avatar.root.position.y;
      expect(g.until(() => p.down, 4)).toBeLessThan(4);
      expect(apart(p, was)).toBeGreaterThan(1); // ran first
      expect(g.until(() => g.inside.holder !== null, 1)).toBeLessThan(1);
      expect(g.inside.pals[g.inside.holder!]).toBe(p); expect(p.down).toBe(true); // in the air
      expect(g.until(() => !p.down, 3)).toBeLessThan(3);
      g.until(() => false, 0.5);
      expect(p.avatar.root.position.y).toBeCloseTo(up, 1); expect(g.inside.control.arm.prone).toBeNull(); expect(p.arm.prone).toBeNull();
      expect(g.until(() => g.inside.holder === null, 10)).toBeLessThan(10); // and throws it on
    } finally { g.end(); }
  });
  it("gives a miss back on E", () => {
    const g = game(5);
    try {
      g.tap("KeyE");
      g.until(() => !!g.inside.dropAt, 30); g.walker.placeAt(RING.x + 14, 0.1, RING.z, 0); // out of its way
      expect(g.until(() => g.inside.disc.touched, 6)).toBeLessThan(6);
      g.tap("KeyE");
      expect(g.inside.holder).toBe(-1);
      expect(g.until(() => g.inside.control.arm.state === "hold", 2)).toBeLessThan(2);
    } finally { g.end(); }
  });
  it("walks up to one on the grass, stands still and picks it up from there", () => {
    const g = game(5);
    try {
      g.tap("KeyE");
      g.until(() => !!g.inside.dropAt, 30); g.walker.placeAt(RING.x + 14, 0.1, RING.z, 0);
      g.until(() => g.inside.disc.state === "rest", 8);
      const p = { ...g.inside.disc.p };
      g.walker.placeAt(p.x + 0.9, 0.1, p.z, -Math.PI / 2);
      expect(g.until(() => g.inside.holder === -1, 3)).toBeLessThan(2); // it used to walk round and round the disc
      expect(Math.hypot(g.inside.control.vel.x, g.inside.control.vel.z)).toBeLessThan(0.4);
      expect(Math.hypot(g.inside.control.arm.held.at.x - p.x, g.inside.control.arm.held.at.y - p.y, g.inside.control.arm.held.at.z - p.z)).toBeLessThan(0.2); // the hand was at it
    } finally { g.end(); }
  });
  it("hands the disc on when the player leaves with it or another game starts", () => {
    for (const leave of [(g: ReturnType<typeof game>) => g.events.emit("modeStarted", { kind: "race" }), (g: ReturnType<typeof game>) => { g.state.allowed = false; }]) {
      const g = game(7);
      try {
        g.tap("KeyE");
        const o = g.inside as unknown as { has(who: number): void };
        g.inside.control.arm.take(g.inside.control.arm.held, true); o.has(-1);
        g.until(() => false, 1); leave(g); g.until(() => false, 0.1);
        expect(g.frisbee.playing).toBe(false);
        expect(g.inside.holder).toBeGreaterThanOrEqual(0);
      } finally { g.end(); }
    }
  });
});
