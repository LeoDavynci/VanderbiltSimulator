// Who ends up at Cook Out: the beer pong system through whole endings, with the drawing stubbed out.
import { FreeCamera, NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { expect, it, vi } from "vitest";
import { PONG_TABLES, pongPlace } from "../../shared/pongTables";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import { Avatar } from "../../src/player/avatar";
import { defaultLook } from "../../src/player/character";
import type { Walker } from "../../src/player/walker";
import { mulberry32 } from "../../src/props/ambientMath";
import { distPower } from "../../src/sim/beerPong";
import { BeerPong } from "../../src/systems/beerPong";
import type { Tipsy } from "../../src/systems/tipsy";

vi.mock("../../src/ui/touch", () => ({ isTouchDevice: () => false }));
vi.mock("../../src/world/beerPongProps", () => ({ BeerPongProps: class { shadow = { setEnabled() {} }; fire = { burn() {} }; setCups() {} setBall() {} setMark() {} hide() {} dispose() {} } }));
vi.mock("../../src/systems/peopleRenderer", () => ({ levelAt: () => 0, PeopleRenderer: class { level() { return 0; } write() {} hide() {} flush() {} dispose() {} } }));

const P = CONFIG.beerPong;

/** A game in which `last` has one cup left, and plays it: we never miss, or never hit. */
function table(last: "us" | "them") {
  const scene = new Scene(new NullEngine()), t = PONG_TABLES[0]!, at = pongPlace(t), log: string[] = [], taps = new Set<string>();
  scene.activeCamera = new FreeCamera("eye", new Vector3(at.x, 3, at.z - 3), scene);
  const pose = { x: at.x - Math.sin(at.yaw) * P.standM, y: t.floor, z: at.z - Math.cos(at.yaw) * P.standM, yaw: at.yaw }, events = new EventBus();
  const walker = { pose, indoors: false, enabled: true, riding: false, seated: false, flying: false, squirrel: null, down: false, lookIdleSec: 0, motion: { hs: 0 }, avatarView: new Avatar(scene, defaultLook(), "player") };
  const input = { pressed: (k: string) => taps.delete(k), held: () => false, clearTaps: () => taps.clear() };
  events.on("pongCard", ({ card }) => { if (card) log.push(card.won ? "won" : "lost"); });
  events.on("pong", ({ what }) => { if (what === "gulp" && log.at(-1) !== "drink") log.push("drink"); });
  const pong = new BeerPong(scene, events, input as unknown as Input, walker as unknown as Walker,
    { baseOf: () => 0, allowed: () => true, tipsy: { level: 0, set() {}, soberIn() {} } as unknown as Tipsy, cookOut: () => { log.push("cook out"); } }, mulberry32(3));
  const run = (sec: number, until = (): boolean => false): void => {
    for (let i = 0; i < sec * 60 && !until(); i++) {
      const g = pong.state;
      if (pong.playing && g?.phase === "ready" && g.turn === 0 && g.t > 0.2) {
        const c = g.standing(1)[0]!, h = g.hand(0);
        if (last === "them") g.throwAt(c, distPower(Math.hypot(c.x - h.x, c.z - h.z))); else g.throwAt({ x: 0, z: 0.9 }, 1);
      }
      pong.update(1 / 60);
    }
  };
  run(0.1);
  taps.add(P.joinKey);
  run(0.1);
  expect(pong.playing).toBe(false); // the difficulty comes first
  events.emit("pongLevel", { level: "easy" });
  run(0.1);
  expect(pong.playing).toBe(true);
  pong.state!.cups[last === "us" ? 0 : 1].slice(1).forEach((c) => { c.up = false; });
  return { pong, log, taps, run };
}

it("sends the loser off, after the last cup is drunk and the game says so", () => {
  const { pong, log, taps, run } = table("us");
  run(120, () => pong.state!.winner !== null);
  expect(pong.state!.winner).toBe(1);
  taps.add(P.leaveKey); // no walking out on it now
  run(P.sec.over + 3);
  expect(log).toEqual(["drink", "lost", "cook out"]);
});

it("keeps the winner at the table, free to play again or leave", () => {
  const { pong, log, taps, run } = table("them");
  run(120, () => pong.state!.winner !== null);
  expect(pong.state!.winner).toBe(0);
  run(20);
  expect(log.filter((l) => l !== "drink")).toEqual(["won"]);
  expect(pong.playing).toBe(true);
  taps.add(P.joinKey);
  run(0.1);
  expect([pong.playing, pong.state!.winner, pong.state!.standing(0).length, pong.state!.standing(1).length]).toEqual([true, null, 10, 10]);
  taps.add(P.leaveKey);
  run(20);
  expect(pong.playing).toBe(false);
  expect(log).not.toContain("cook out");
});

it("does not take quitting for losing", () => {
  const { pong, log, taps, run } = table("us");
  taps.add(P.leaveKey);
  run(20);
  expect(pong.playing).toBe(false);
  expect(log).toEqual([]);
});
