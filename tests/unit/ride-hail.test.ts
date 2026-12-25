import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { carSpeed, pathAt } from "../../src/systems/rideHail";

const R = CONFIG.rideHail;
const elbow = [[0, 0], [10, 0], [10, 10]] as const;

describe("ride hail car", () => {
  it("follows the path, facing the way it goes and turning smoothly", () => {
    expect(pathAt(elbow, 4)).toMatchObject({ x: 4, z: 0 });
    expect(pathAt(elbow, 4).yaw).toBeCloseTo(Math.PI / 2);
    expect(pathAt(elbow, 15)).toMatchObject({ x: 10, z: 5 });
    expect(pathAt(elbow, 15).yaw).toBeCloseTo(0);
    expect(pathAt(elbow, 10).yaw).toBeCloseTo(Math.PI / 4);
    expect(pathAt(elbow, 99)).toMatchObject({ x: 10, z: 10 });
  });

  it("pulls up beside the ring in six to eight seconds", () => {
    let stop = 0;
    for (let i = 1; i <= R.stopAt; i++) stop += Math.hypot(R.path[i]![0] - R.path[i - 1]![0], R.path[i]![1] - R.path[i - 1]![1]);
    let s = 0, t = 0;
    while (s < stop && t < 30) { s += carSpeed(s, stop) / 60; t += 1 / 60; }
    expect(t).toBeGreaterThan(6);
    expect(t).toBeLessThan(8);
    const at = pathAt(R.path, stop), gap = Math.hypot(at.x - R.spot.x, at.z - R.spot.z);
    expect(gap).toBeGreaterThan(R.inM + 1);
    expect(gap).toBeLessThan(R.cancelM / 4);
  });
});
