import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { makeSideGame, type SideKind } from "../../src/sim/lawnPlay";

const G = CONFIG.lawnGames, DT = 1 / 60;

describe.each<[SideKind, number]>([["football", 2], ["frisbee", 3], ["spikeball", 4]])("%s", (kind, people) => {
  it(`keeps ${people} people and the ball inside the space it was given`, () => {
    const g = makeSideGame(kind, mulberry32(4));
    expect(g.people).toHaveLength(people);
    let still = 0, far = 0;
    for (let t = 0; t < 90; t += DT) {
      const { x, y, z } = g.ball;
      g.step(DT);
      const jump = Math.hypot(g.ball.x - x, g.ball.y - y, g.ball.z - z);
      if (t > 0) expect(jump).toBeLessThan(1); // it never teleports
      still = jump < 1e-6 ? still + DT : 0;
      expect(still).toBeLessThan(4); // the game goes on
      expect(g.ball.y).toBeGreaterThan(0); expect(g.ball.y).toBeLessThan(5);
      for (const p of g.people) {
        far = Math.max(far, Math.hypot(p.x, p.z));
        expect(p.speed).toBeLessThanOrEqual(G.run + 1e-6);
        expect(p.k).toBeGreaterThanOrEqual(0); expect(p.k).toBeLessThanOrEqual(1);
      }
    }
    expect(far).toBeLessThan(G.clear[kind]);
  });
  it("gives everyone a go", () => {
    const g = makeSideGame(kind, mulberry32(8)), moved = new Set<number>();
    for (let t = 0; t < 120; t += DT) { g.step(DT); g.people.forEach((p, i) => { if (p.k > 0.5) moved.add(i); }); }
    expect(moved.size).toBe(people);
  });
});
