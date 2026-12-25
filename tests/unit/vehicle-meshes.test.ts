import { MeshBuilder, NullEngine, Scene, StandardMaterial, VertexBuffer, Mesh } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { BIKES, SCOOTERS } from "../../src/player/rideFit";
import { buildCarBodyMesh, buildCarMesh, buildCarWheelMesh, buildRide, buildRideMeshes } from "../../src/world/vehicleMeshes";

const scene = new Scene(new NullEngine());
const mat = new StandardMaterial("m", scene);
const tris = (m: Mesh) => m.getTotalIndices() / 3;
const bounds = (m: Mesh) => { const b = m.getBoundingInfo().boundingBox; return { min: b.minimum, max: b.maximum }; };

// Share of triangles whose stored normal agrees with (a - b) x (c - b) and points away from ref.
function outward(m: Mesh, ref: [number, number, number], minY = -Infinity): { agree: number; out: number } {
  const p = m.getVerticesData(VertexBuffer.PositionKind)!, n = m.getVerticesData(VertexBuffer.NormalKind)!, idx = m.getIndices()!;
  let agree = 0, out = 0, count = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!].map((i) => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!] as const);
    if (Math.min(a![1], b![1], c![1]) < minY) continue;
    count++;
    const u = [a![0] - b![0], a![1] - b![1], a![2] - b![2]], v = [c![0] - b![0], c![1] - b![1], c![2] - b![2]];
    const f = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const k = idx[t]! * 3, nn = [n[k]!, n[k + 1]!, n[k + 2]!];
    if (f[0]! * nn[0]! + f[1]! * nn[1]! + f[2]! * nn[2]! > 0) agree++;
    const cx = (a![0] + b![0] + c![0]) / 3 - ref[0], cy = (a![1] + b![1] + c![1]) / 3 - ref[1], cz = (a![2] + b![2] + c![2]) / 3 - ref[2];
    if (cx * nn[0]! + cy * nn[1]! + cz * nn[2]! > 0) out++;
  }
  return { agree: agree / count, out: out / count };
}

describe("vehicle meshes", () => {
  it("uses Babylon's winding: a built-in box faces out the same way", () => {
    expect(outward(MeshBuilder.CreateBox("b", { size: 1 }, scene), [0, 0, 0])).toEqual({ agree: 1, out: 1 });
  });

  it("car is one invisible colored mesh of sedan size with outward faces, under budget", () => {
    const car = buildCarMesh(scene, [0.8, 0.1, 0.1]);
    expect(car.isVisible).toBe(false);
    expect(car.isVerticesDataPresent(VertexBuffer.ColorKind)).toBe(true);
    const { min, max } = bounds(car);
    expect(min.y).toBeCloseTo(0, 2);
    expect(max.y).toBeGreaterThan(1.4); expect(max.y).toBeLessThan(1.55);
    expect(max.z - min.z).toBeGreaterThan(4.2); expect(max.z - min.z).toBeLessThan(4.4);
    expect(max.x).toBeLessThan(0.98); expect(min.x).toBeCloseTo(-max.x, 5);
    expect(outward(car, [0, 0.75, 0]).agree).toBe(1);
    expect(outward(car, [0, 0.75, 0], 0.8).out).toBeGreaterThan(0.85); // body above the wheels; only mirror inner and under faces point in
    expect(tris(car)).toBeLessThan(2500);
    const body = buildCarBodyMesh(scene, [0.8, 0.1, 0.1], mat), wheel = buildCarWheelMesh(scene, mat);
    expect(body.isVisible).toBe(false);
    expect(wheel.isVisible).toBe(false);
    expect(tris(body) + 4 * tris(wheel)).toBe(tris(car));
  });

  for (const kind of [...BIKES, ...SCOOTERS]) {
    it(`${kind} frame and wheel are invisible sources with round wheels, under budget`, () => {
      const { frame, wheel } = buildRideMeshes(scene, kind, mat);
      const M = CONFIG.rideModel[kind];
      expect(frame.isVisible || wheel.isVisible).toBe(false);
      const wb = bounds(wheel);
      expect(wb.max.y).toBeCloseTo(M.wheelR, 3); expect(wb.max.z).toBeCloseTo(M.wheelR, 2); expect(wb.max.x).toBeLessThan(0.06);
      const fb = bounds(frame);
      expect(fb.min.y).toBeGreaterThanOrEqual(0); expect(fb.max.y).toBeGreaterThan(M.barY - 0.05);
      expect(tris(frame) + 2 * tris(wheel)).toBeLessThan(1400);
    });
  }

  it("onewheel is a board on one fat wheel that stands proud of the deck", () => {
    const { frame, wheel } = buildRideMeshes(scene, "onewheel", mat), M = CONFIG.rideModel.onewheel, wb = bounds(wheel), fb = bounds(frame);
    expect(wb.max.y).toBeCloseTo(M.wheelR, 3); expect(wb.max.x).toBeGreaterThan(0.07);
    expect(M.wheelR * 2).toBeGreaterThan(M.deckY); expect(fb.min.y).toBeGreaterThan(0.05);
    expect(fb.max.z - fb.min.z).toBeGreaterThan(0.7); expect(fb.max.z - fb.min.z).toBeLessThan(0.95);
    expect(tris(frame) + tris(wheel)).toBeLessThan(1200);
  });

  it("every ride of a model shares its meshes, and the wheels stand where the frame's axles are", () => {
    const s = new Scene(new NullEngine()), bikes = [buildRide(s, "bmx"), buildRide(s, "bmx")], one = buildRide(s, "onewheel");
    expect(s.meshes.filter((m) => m instanceof Mesh && !m.isAnInstance).length).toBe(6); // crank, pedal, then a frame and a wheel for each of two models
    expect(bikes[0]!.wheels.map((w) => w.position.z)).toEqual([CONFIG.rideModel.bmx.frontZ, CONFIG.rideModel.bmx.rearZ]);
    expect(bikes[0]!.pedals.length).toBe(3); expect(one.pedals.length).toBe(0); expect(one.wheels.length).toBe(1);
  });
});
