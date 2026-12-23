import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32, newSquirrel, type Squirrel } from "../../src/props/ambientMath";
import { startFeed, stepFeed, type Feed, type FeedCtx } from "../../src/props/squirrelFeed";

const A = CONFIG.ambient, F = A.feed;
const far = (s: { x: number; z: number }): number => Math.hypot(s.x, s.z); // the player stands at the origin

/** Feed a squirrel 5 m north until it is over. until: stop holding the pose from then on. */
function run(seed: number, want: (f: Feed) => boolean, change: (f: Feed, ctx: FeedCtx) => void = () => {}) {
  for (let k = seed; ; k++) {
    const rng = mulberry32(k), ctx: FeedCtx = { px: 0, pz: 0, rng, attending: true, clear: () => true };
    let s: Squirrel = { ...newSquirrel(rng), state: "idle", z: 5 }, feed: Feed | null = startFeed(s, ctx);
    if (!want(feed)) continue;
    const log: { feed: Feed; s: Squirrel }[] = [];
    let jump = 0;
    for (let i = 0; feed && i < 60 * 60; i++) {
      change(feed, ctx);
      const next: ReturnType<typeof stepFeed> = stepFeed(feed, s, 1 / 60, ctx);
      jump = Math.max(jump, Math.hypot(next.squirrel.x - s.x, next.squirrel.z - s.z));
      ({ feed, squirrel: s } = next);
      if (feed) log.push({ feed, s });
    }
    return { log, end: s, over: feed === null, jump, ate: log.filter((l) => l.feed.phase === "eat") };
  }
}

describe("feeding a squirrel", () => {
  it("picks each of the three ways now and then", () => {
    const seen = new Set<string>();
    for (let k = 0; k < 60; k++) { const f = startFeed({ ...newSquirrel(() => 0.5), z: 5 }, { px: 0, pz: 0, rng: mulberry32(k), clear: () => true }); seen.add(`${f.kind}${f.carry}`); }
    expect([...seen].sort()).toEqual(["handfalse", "handtrue", "tossfalse"]);
  });

  it("runs to a tossed acorn and eats it there, out of the player's reach", () => {
    const r = run(1, (f) => f.kind === "toss");
    expect(r.over).toBe(true);
    const { feed, s } = r.ate[0]!;
    expect(Math.hypot(s.x - feed.spot.x, s.z - feed.spot.z)).toBeCloseTo(F.noseM, 2);
    expect(far(feed.spot)).toBeGreaterThan(A.boltDist);
    expect(r.jump).toBeLessThan(F.dashSpeed / 50);
  });

  it("comes up to the open hand and eats in front of the player", () => {
    const r = run(1, (f) => f.kind === "hand" && !f.carry);
    expect(r.over).toBe(true);
    expect(far(r.ate[0]!.s)).toBeLessThan(1);
    expect(r.ate.every((l) => far(l.s) < 1)).toBe(true);
    expect(far(r.end)).toBeGreaterThan(A.boltDist); // then trots off
  });

  it("carries the food off and eats it further away", () => {
    const r = run(1, (f) => f.carry);
    expect(r.over).toBe(true);
    expect(r.log.some((l) => l.feed.phase === "leave" && l.feed.nut === "mouth" && far(l.s) < 1.5)).toBe(true);
    expect(far(r.ate[0]!.s)).toBeGreaterThan(A.boltDist);
  });

  it("gives up when the player gets up before it has the food, and keeps food it already has", () => {
    const early = run(1, (f) => f.kind === "hand", (f, c) => { if (f.phase === "fetch") c.attending = false; });
    expect(early.over).toBe(true);
    expect(early.ate).toHaveLength(0);
    const late = run(1, (f) => f.kind === "hand" && !f.carry, (f, c) => { if (f.phase === "eat" && f.t > 1) c.attending = false; });
    expect(far(late.ate.at(-1)!.s)).toBeGreaterThan(A.boltDist);
    expect(late.ate.at(-1)!.feed.t).toBeGreaterThan(F.eatSec - 0.1);
  });

  it("holds the kneel long enough for the slowest squirrel", () => {
    const r = run(1, (f) => f.kind === "hand" && !f.carry), kneel = r.log.filter((l) => l.feed.phase !== "leave").length / 60;
    expect(kneel + 1.5).toBeLessThan(CONFIG.emotes.duration.feedHand - F.standSec); // from maxM, a meter farther
  });
});
