// Other players' basketball, field goals and disc golf: what is told, what is refused, and that it plays back the same on another screen.
import { MeshBuilder, NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { HOOP_SITES } from "../../shared/basketballHoops";
import { newBudget, spend, SPORT_BURST, SPORT_RATE } from "../../server/src/limits";
import { CONFIG } from "../../src/core/config";
import { parseServerMsg, parseSportOut } from "../../src/net/protocol";
import type { SportEvent } from "../../src/net/sports";
import { FixedStep } from "../../src/player/fixedStep";
import { KickFlight } from "../../src/props/kickFlight";
import { flyBall, newBall, type Hoop } from "../../src/sim/ballPhysics";
import { stepDisc, throwDisc } from "../../src/sim/discPhysics";
import { backspin, throwAt } from "../../src/sim/shotMeter";
import { nearness } from "../../src/systems/sportAudio";

const p = { x: 10.123456789, y: 2, z: -5 }, v = { x: 1, y: 8.1, z: 6.3 };
const GOOD: SportEvent[] = [
  { g: "off" },
  { g: "ball", a: "take", how: "new" }, { g: "ball", a: "take", how: "scoop", fire: true }, { g: "ball", a: "hold" }, { g: "ball", a: "shoot", hoop: -1 },
  { g: "ball", a: "fly", hoop: 3, p, v }, { g: "ball", a: "fly", hoop: -1, p, v, drop: true },
  { g: "ball", a: "fly", hoop: HOOP_SITES.length - 1, p: { ...p, y: HOOP_SITES.at(-1)!.indoor!.y + 2 }, v }, // at an indoor hoop, up where the interiors are
  { g: "kick", a: "walk" }, { g: "kick", a: "tee", end: 1, x: 2, z: -30 }, { g: "kick", a: "fly", end: -1, x: 2, z: -30, needle: 0.12345678901, seed: 4294967295, upright: true },
  { g: "disc", hole: 1, a: "take", pop: true }, { g: "disc", hole: 9, a: "take" }, { g: "disc", hole: 2, a: "hold" }, { g: "disc", hole: 2, a: "wind" },
  { g: "disc", hole: 2, a: "fly", p, dir: { x: 0, y: 0, z: 1 }, power: 0.7, tilt: -0.5, age: 12 }, { g: "disc", hole: 2, a: "hit", p, v },
];
const parse = (e: object): SportEvent | undefined => parseSportOut(JSON.stringify({ t: "sport", ...e }))?.event;

describe("what is told", () => {
  it("passes every event exactly, to the last digit, both ways", () => {
    for (const e of GOOD) {
      expect(parse(e)).toEqual(e);
      expect(parseServerMsg(JSON.stringify({ t: "sport", id: 7, ago: 1500, ...e }))).toEqual({ t: "sport", id: 7, ago: 1500, ...e });
    }
  });
  it("drops anything extra and never trusts an id or a time that makes no sense", () => {
    expect(parse({ g: "ball", a: "hold", id: 3, junk: "x".repeat(50), p })).toEqual({ g: "ball", a: "hold" });
    expect(parseSportOut(JSON.stringify({ t: "sport", g: "off", ago: -5 }))?.ago).toBe(0);
    expect(parseSportOut(JSON.stringify({ t: "sport", g: "off", ago: 1e12 }))?.ago).toBe(120_000);
    expect(parseServerMsg(JSON.stringify({ t: "sport", g: "off" }))).toBeNull();
  });
  it("refuses fields that are missing, not finite or out of bounds", () => {
    const fly = { g: "ball", a: "fly", hoop: 0, p, v }, kick = { g: "kick", a: "fly", end: 1, x: 0, z: -30, needle: 0, seed: 1 }, disc = { g: "disc", hole: 1, a: "fly", p, dir: { x: 0, y: 0, z: 1 }, power: 1, tilt: 0, age: 0 };
    for (const e of [fly, kick, disc]) expect(parse(e)).toBeDefined();
    const bad: object[] = [
      {}, { g: "golf" }, { g: "ball" }, { g: "ball", a: "take" }, { g: "ball", a: "take", how: "steal" }, { g: "ball", a: "shoot" }, { g: "ball", a: "shoot", hoop: 1.5 }, { g: "ball", a: "shoot", hoop: 999 },
      { ...fly, p: null }, { ...fly, p: { x: 1, y: 2 } }, { ...fly, p: { ...p, x: 1e6 } }, { ...fly, p: { ...p, y: "2" } }, { ...fly, v: { x: 900, y: 0, z: 0 } }, { ...fly, v: { x: null, y: 0, z: 0 } },
      { ...kick, end: 3 }, { ...kick, z: -2 }, { ...kick, z: -900 }, { ...kick, x: 80 }, { ...kick, needle: 1.01 }, { ...kick, seed: -1 }, { ...kick, seed: 1.5 }, { ...kick, needle: null },
      { ...disc, hole: 0 }, { ...disc, hole: 10 }, { ...disc, dir: { x: 0, y: 0, z: 5 } }, { ...disc, power: 1.1 }, { ...disc, tilt: -2 }, { ...disc, age: -1 }, { ...disc, a: "hit" }, { ...disc, a: "spin" },
    ];
    for (const e of bad) expect(parse(e), JSON.stringify(e)).toBeUndefined();
    expect(parseSportOut('{"t":"sport","g":"ball","a":"fly","hoop":0,"p":{"x":1e999,"y":0,"z":0},"v":{"x":0,"y":0,"z":0}}')).toBeNull(); // Infinity
    for (const text of ["", "null", "[]", "7", '{"t":"sport"}', '{"t":"snow","g":"off"}']) expect(parseSportOut(text)).toBeNull();
  });
  it("lets honest play through and stops a flood", () => {
    const b = newBudget(0, SPORT_BURST);
    let told = 0;
    for (let ms = 0; ms < 10_000; ms += 10) if (spend(b, ms, 0, SPORT_RATE, SPORT_BURST)) told++;
    expect(told).toBeLessThanOrEqual(SPORT_BURST + SPORT_RATE * 10);
    const c = newBudget(0, SPORT_BURST);
    for (let ms = 0; ms < 60_000; ms += 500) expect(spend(c, ms, 0, SPORT_RATE, SPORT_BURST)).toBe(true); // a shot is three in two seconds
  });
});

/** The same time cut into the frames of another screen. */
const frames = (fps: number, sec: number): number[] => Array.from({ length: Math.round(fps * sec) }, () => 1 / fps);

describe("playback", () => {
  it("gives a basketball the same bounces off the ring, the board and the floor at any frame rate", () => {
    const hoop: Hoop = { x: 0, y: 3.048, z: 0, yaw: 0 }, from = { x: 0.7, y: 1.94, z: 5.2 }, B = CONFIG.basketball.ball;
    for (const off of [{ long: 0, side: 0 }, { long: 0.26, side: 0.05 }, { long: -0.3, side: -0.1 }]) {
      const told = parse({ g: "ball", a: "fly", hoop: 0, p: from, v: throwAt(from, hoop, off) }) as Extract<SportEvent, { a: "fly"; g: "ball" }>;
      const play = (fps: number, start: typeof from, speed: typeof from): string => {
        const ball = newBall(start, speed, backspin(speed)), clock = new FixedStep(B.hz, B.maxSteps), log: string[] = [];
        for (const dt of frames(fps, 3)) flyBall(ball, clock.advance(dt), clock.h, { floor: () => 0, hoops: [hoop] }, () => false, { touch: (what, s) => log.push(`${what} ${s}`), made: () => log.push("made") });
        return JSON.stringify([log, ball.p]);
      };
      const mine = play(60, from, throwAt(from, hoop, off));
      expect(mine).toContain("floor");
      expect(play(60, told.p, told.v)).toBe(mine);
      expect(play(30, told.p, told.v)).toBe(mine);
      expect(play(120, told.p, told.v)).toBe(mine);
    }
  });
  it("gives a disc the same flight", () => {
    const D = CONFIG.discGolf.disc, throwIt = (e: { p: typeof p; dir: typeof p; power: number; tilt: number }, fps: number): string => {
      const d = throwDisc(e.p, e.dir, e.power, e.tilt * CONFIG.discGolf.launch.maxTilt), clock = new FixedStep(D.hz, D.maxSteps);
      for (const dt of frames(fps, 6)) for (let n = clock.advance(dt); n > 0; n--) stepDisc(d, { floor: (x) => x * 0.01 }, clock.h);
      return JSON.stringify(d);
    };
    const n = Math.hypot(0.3, 0.1, 1), e = { p: { x: 0, y: 1.2, z: 0 }, dir: { x: 0.3 / n, y: 0.1 / n, z: 1 / n }, power: 0.83, tilt: 0.41 };
    const told = parse({ g: "disc", hole: 1, a: "fly", age: 3, ...e }) as typeof e;
    expect(throwIt(told, 30)).toBe(throwIt(e, 60));
  });
  it("gives a football the same flight, odd bounces included, from the seed", () => {
    const engine = new NullEngine(), scene = new Scene(engine), body = MeshBuilder.CreateBox("me", {}, scene);
    const fly = (needle: number, seed: number, fps: number): string => {
      const b = new KickFlight(scene, { end: 1, x: 3, z: -40, needle }, seed, 0, () => 0, body), log: unknown[] = [];
      for (const dt of frames(fps, 12)) { const r = b.f.result, h = b.f.hits; b.advance(dt); if (b.f.result !== r || b.f.hits !== h) log.push([b.f.result, b.f.doink, b.f.hits]); }
      return JSON.stringify([log, b.f.result, b.f.p]);
    };
    const short = 0.32; // off the upright, back onto the turf
    for (const needle of [0, short, 0.9]) expect(fly(needle, 99, 30)).toBe(fly(needle, 99, 60));
    expect(JSON.parse(fly(0, 1, 60))[1]).toBe("good");
    expect(fly(0, 1, 60)).toBe(fly(0, 1, 120));
    scene.dispose(); engine.dispose();
  });
  it("is quieter with distance and silent far off", () => {
    expect(nearness(0)).toBe(1);
    expect(nearness(20)).toBeLessThan(nearness(10));
    expect(nearness(CONFIG.remoteSports.soundM)).toBe(0);
    expect(nearness(1e4)).toBe(0);
  });
});
