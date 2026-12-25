import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { newBall, stepBall } from "../../src/sim/ballPhysics";
import { greenZone, judge, shotPoints, throwAt, type Release } from "../../src/sim/shotMeter";
import type { V3 } from "../../src/modes/snow";

const B = CONFIG.basketball, M = B.meter, S = B.shot, RIM = { x: 0, y: B.hoop.height, z: 0, yaw: 0 };
const still = { dist: 5, speed: 0, air: false, fire: false };
const width = (over: Partial<typeof still>): number => { const z = greenZone({ ...still, ...over }); return z.to - z.from; };

/** Throws a ball at the ring the way the game does and says whether it went in. */
function goesIn(from: V3, r: Pick<Release, "long" | "side">): boolean {
  const v = throwAt(from, RIM, r), l = Math.hypot(v.x, v.z) || 1, b = newBall(from, v, { x: (-v.z / l) * S.spin, y: 0, z: (v.x / l) * S.spin }), under = Math.hypot(from.x, from.z) < S.underM;
  let made = false;
  for (let i = 0; i < 8 * B.ball.hz && b.p.y > 0.3; i++) stepBall(b, { floor: () => 0, hoops: under && b.v.y > 0 ? [] : [RIM] }, 1 / B.ball.hz, { made: () => { made = true; } });
  return made;
}
const spot = (d: number, deg: number, y: number): V3 => ({ x: Math.sin((deg * Math.PI) / 180) * d, y, z: Math.cos((deg * Math.PI) / 180) * d });

describe("shot meter", () => {
  it("is wide up close, narrower far away, on the run and in the air, wider on fire, and never off the meter", () => {
    expect(width({ dist: 1 })).toBeGreaterThan(width({}));
    for (const d of [9, 15, 25, 40, 70, S.aimM]) expect(width({ dist: d }), `${d} m`).toBeLessThan(width({ dist: d - 4 }));
    expect(width({ speed: 5 })).toBeLessThan(width({}));
    expect(width({ air: true })).toBeLessThan(width({}));
    expect(width({ fire: true })).toBeGreaterThan(width({}));
    const widest = greenZone({ dist: 0, speed: 0, air: false, fire: true });
    expect(widest.from).toBeGreaterThan(0);
    expect(widest.to).toBeLessThan(1);
  });

  it("a release in the green goes in from everywhere a hoop can be shot at, standing or jumping", () => {
    const z = greenZone(still), perfect = judge(z.from, z, () => 1);
    expect(perfect.verdict).toBe("Perfect");
    for (const y of [1.75, 2.05, 2.4, 3.1]) for (const d of [0.05, 0.2, 0.4, 0.6, 0.8, 0.9, 1.2, 1.6, 3, 6.75, 10, 13, 20, 30, 45, 70, S.aimM]) for (const a of [-85, -40, 0, 40, 85])
      expect(goesIn(spot(d, a, y), perfect), `${d} m, ${a} degrees, hand at ${y}`).toBe(true);
  });

  it("just off the green sometimes drops, and is short when early and long when late otherwise", () => {
    const z = greenZone(still), eps = M.closeBy / 2;
    const lucky = judge(z.to + eps, z, () => 0);
    expect(lucky.verdict).toBe("Slightly late");
    for (const d of [2, 4, 6.75]) expect(goesIn(spot(d, 20, 2.05), lucky)).toBe(true);
    const early = judge(z.from - eps, z, () => 0.5), late = judge(z.to + eps, z, () => 0.5);
    expect(early.long).toBeLessThan(0);
    expect(late.long).toBeGreaterThan(0);
    for (const d of [2, 4, 6.75, 10]) expect(goesIn(spot(d, 20, 2.05), early)).toBe(false);
  });

  it("letting go at once misses by a lot, but not wildly", () => {
    const r = judge(0, greenZone(still), () => 0.5);
    expect(r.verdict).toBe("Early");
    expect(r.long).toBeLessThan(-0.8);
    expect(r.long).toBeGreaterThanOrEqual(-M.maxM);
  });

  it("is worth two or three, times one more for every five meters", () => {
    expect([1, 5, B.threeM, 10, 20, 39, 99].map(shotPoints)).toEqual([2, 4, 6, 9, 15, 24, 60]);
  });
});
