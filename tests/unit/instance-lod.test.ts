import { describe, expect, it } from "vitest";
import { allocBuckets, bucketInstances, indexInstances, screenCone, writeMatrix, type ViewCone } from "../../src/props/instanceLod";

const cam = { x: 0, y: 0, z: 0 }, fwd = { x: 0, y: 0, z: 1 };
const FAR = [100, 300, 700], NEAR = 70, COS = 0.5;

function run(pts: [number, number, number][]) {
  const m = new Float32Array(pts.length * 16), c = new Float32Array(pts.length * 4);
  pts.forEach(([x, y, z], i) => { writeMatrix(m, i, x, y, z, 0, 1, 1, 1); c[i * 4] = i + 1; });
  const out = allocBuckets(pts.length, FAR.length);
  bucketInstances(m, c, cam, fwd, FAR, NEAR, COS, out);
  return out;
}

describe("bucketInstances", () => {
  it("picks the level by distance", () => {
    expect(run([[0, 0, 50], [0, 0, 200], [0, 0, 500]]).counts).toEqual([1, 1, 1]);
    expect(run([[0, 0, 100], [0, 0, 100.1]]).counts).toEqual([1, 1, 0]);
  });
  it("culls beyond the last far distance", () => {
    expect(run([[0, 0, 701]]).counts).toEqual([0, 0, 0]);
  });
  it("culls behind the camera beyond near radius, keeps inside it", () => {
    expect(run([[0, 0, -150]]).counts).toEqual([0, 0, 0]);
    expect(run([[0, 0, -60]]).counts).toEqual([1, 0, 0]);
    expect(run([[200, 0, 10]]).counts).toEqual([0, 0, 0]); // far to the side, outside cone
  });
  it("copies matrix and color to the packed slot", () => {
    const out = run([[0, 0, -150], [3, 4, 5]]);
    expect(Array.from(out.matrices[0]!.subarray(12, 15))).toEqual([3, 4, 5]);
    expect(out.colors[0]![0]).toBe(2);
  });
  it("never overflows when everything is visible", () => {
    const pts = Array.from({ length: 500 }, (_, i): [number, number, number] => [0, 0, 1 + (i % 600)]);
    const out = run(pts);
    expect(out.counts.reduce((a, b) => a + b, 0)).toBe(500);
    expect(Math.max(...out.counts)).toBeLessThanOrEqual(500);
  });
});

it("keeps the same instances with the spatial index, including across cell boundaries", () => {
  const eye = { x: -127, y: 24, z: 129 };
  const points = [[-128, 24, 128], [-130, 40, 127], [15, 30, 240], [12, 14, 520], [900, 24, 130]];
  const matrices = new Float32Array(points.length * 16), colors = new Float32Array(points.length * 4);
  points.forEach(([x, y, z], i) => {
    writeMatrix(matrices, i, x!, y!, z!, 0, 1, 1, 1);
    colors[i * 4] = i + 1;
  });
  const nearby = indexInstances(matrices);
  matrices[16 + 13] = Infinity; // A meteor hides an instance without changing its cell.
  const reference = allocBuckets(points.length, FAR.length), indexed = allocBuckets(points.length, FAR.length);
  bucketInstances(matrices, colors, eye, fwd, FAR, NEAR, COS, reference);
  bucketInstances(matrices, colors, eye, fwd, FAR, NEAR, COS, indexed, nearby(eye, FAR[2]!));
  const visible = (buckets: typeof indexed) => buckets.colors.map((packed, level) =>
    Array.from({ length: buckets.counts[level]! }, (_, i) => packed[i * 4]!).sort());
  expect(visible(indexed)).toEqual(visible(reference));
  expect([...nearby(eye, FAR[2]!)].flat()).not.toContain(4);
});

describe("the view cone", () => {
  const FOV = 1.1, ASPECT = 1.6, half = screenCone(FOV, ASPECT, 0)!;
  const tree: ViewCone = { cos: Math.cos(half), sin: Math.sin(half), pad: 0, center: { x: 0, y: 0.5, z: 0 }, half: { x: 1, y: 0.5, z: 1 } }; // unit height, unit radius
  const kept = (at: [number, number, number], [wide, tall]: [number, number] = [5, 20]): boolean => {
    const m = new Float32Array(16), out = allocBuckets(1, 1);
    writeMatrix(m, 0, ...at, 0.7, wide, tall, wide);
    return bucketInstances(m, new Float32Array(4), cam, fwd, [700], NEAR, COS, out, undefined, tree)[0] === 1;
  };
  it("drops what is behind or beside the camera, however close, and keeps what reaches onto the screen", () => {
    expect(kept([0, 0, 40])).toBe(true);
    expect(kept([0, 0, -40])).toBe(false);
    expect(kept([60, 0, 10])).toBe(false);
    expect(kept([0, 0, 2])).toBe(true); // standing under it
    expect(kept([0, -60, 25], [5, 20])).toBe(false);
    expect(kept([0, -60, 25], [5, 70])).toBe(true); // its foot is below the screen and its crown is not
  });
  it("never drops a tree with any part on the screen", () => {
    const ty = Math.tan(FOV / 2), tx = ty * ASPECT, rnd = (i: number): number => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
    let seen = 0;
    for (let i = 0; i < 4000; i++) {
      const at: [number, number, number] = [(rnd(i) - 0.5) * 120, (rnd(i + 0.3) - 0.5) * 60, (rnd(i + 0.6) - 0.3) * 80], size: [number, number] = [2 + rnd(i + 0.1) * 5, 4 + rnd(i + 0.2) * 20];
      const visible = Array.from({ length: 60 }, (_, k) => { const a = k * 2.4, y = at[1] + size[1] * ((k % 11) / 10); return [at[0] + Math.sin(a) * size[0], y, at[2] + Math.cos(a) * size[0]] as const; }).some(([x, y, z]) => z > 0 && Math.abs(x) < z * tx && Math.abs(y) < z * ty);
      if (visible) { seen++; expect(kept(at, size), String(at)).toBe(true); }
    }
    expect(seen).toBeGreaterThan(300);
  });
  it("gives up on a view as wide as a half circle", () => expect(screenCone(3, 2, 0.2)).toBeNull());
});
