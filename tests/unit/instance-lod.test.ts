import { describe, expect, it } from "vitest";
import { allocBuckets, bucketInstances, indexInstances, writeMatrix } from "../../src/props/instanceLod";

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
