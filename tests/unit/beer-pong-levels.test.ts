// The computer across the table sinks more as the difficulty goes up.
import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../src/props/ambientMath";
import { BeerPong, type PongLevel } from "../../src/sim/beerPong";

/** Share of the computer's throws that go in, with us missing every throw so the game runs long. */
function rate(level: PongLevel): number {
  let made = 0, thrown = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = new BeerPong(0.76, mulberry32(seed));
    g.level = level;
    for (let i = 0; i < 60 * 240 && g.winner === null; i++) {
      if (g.phase === "ready" && g.turn === 0) g.throwAt({ x: 0, z: 0.9 }, 0); // far too short
      g.step(1 / 60);
    }
    made += g.made[1]; thrown += g.throws[1];
  }
  return made / thrown;
}

describe("beer pong difficulty", () => {
  it("sinks more on Medium than Easy, and more on Hard than Medium", () => {
    const easy = rate("easy"), medium = rate("medium"), hard = rate("hard");
    expect(medium).toBeGreaterThan(easy);
    expect(hard).toBeGreaterThan(medium);
  });
});
