import { describe, expect, it } from "vitest";
import { K1_GRID_SLOTS, K1_HALL, K1_LAP_M, K1_LOBBY, K1_TRACK_WIDTH, k1At, k1Grid, k1Project } from "../../shared/k1Track";

const steps = Array.from({ length: 600 }, (_, i) => (i * K1_LAP_M) / 600);
describe("K1 track", () => {
  it("is a lap of about 297 m that turns left once overall", () => {
    expect(K1_LAP_M).toBeGreaterThan(290);
    expect(K1_LAP_M).toBeLessThan(305);
    const turn = steps.reduce((t, s, i) => { const d = k1At(steps[(i + 1) % 600]!).yaw - k1At(s).yaw; return t + Math.atan2(Math.sin(d), Math.cos(d)); }, 0);
    expect(turn).toBeCloseTo(-2 * Math.PI, 3);
  });
  it("finds a point again from its place on the track", () => {
    for (const s of steps) for (const side of [-2, 0, 2]) {
      const p = k1At(s, side), q = k1Project(p.x, p.z, s);
      expect(Math.abs(Math.atan2(Math.sin(((q.s - s) / K1_LAP_M) * 2 * Math.PI), Math.cos(((q.s - s) / K1_LAP_M) * 2 * Math.PI)))).toBeLessThan(0.02);
      expect(q.side).toBeCloseTo(side, 0);
    }
  });
  it("never runs into itself, the walls or the lobby", () => {
    for (const a of steps) {
      const p = k1At(a), half = K1_TRACK_WIDTH / 2;
      expect(Math.abs(p.x) + half).toBeLessThan(K1_HALL.halfX - 1);
      expect(Math.abs(p.z) + half).toBeLessThan(K1_HALL.halfZ - 1);
      expect(p.x + half > K1_LOBBY.x[0] && p.z - half < K1_LOBBY.z[1]).toBe(false);
      for (const b of steps) {
        const gap = Math.abs(a - b), q = k1At(b);
        if (Math.min(gap, K1_LAP_M - gap) > 15) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(K1_TRACK_WIDTH + 0.3);
      }
    }
  });
  it("lines twelve karts up behind the line with room between them", () => {
    const karts = Array.from({ length: K1_GRID_SLOTS }, (_, i) => k1Grid(i));
    karts.forEach((p, i) => {
      const q = k1Project(p.x, p.z);
      expect(q.s).toBeGreaterThan(K1_LAP_M - 25);
      expect(Math.abs(q.side)).toBeLessThan(2);
      karts.slice(i + 1).forEach((o) => expect(Math.hypot(p.x - o.x, p.z - o.z)).toBeGreaterThan(2.2));
    });
  });
});
