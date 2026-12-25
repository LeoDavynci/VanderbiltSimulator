import { NullEngine, Scene, Vector3, type AbstractMesh, type InstancedMesh, TransformNode, VertexBuffer } from "@babylonjs/core";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { buildHelmet, buildKart, poseKart, type KartRig } from "../../src/world/kartMesh";

const K = CONFIG.kartModel;
// Node has no canvas: a context that takes every call and measures text.
vi.mock("../../src/core/gpuMemory", () => ({ uploadOnce: () => undefined }));
const context = new Proxy({}, { get: (_t, key) => (key === "measureText" ? () => ({ width: 100 }) : () => undefined), set: () => true });

let scene: Scene, rig: KartRig;
const parts = (n: TransformNode): InstancedMesh[] => n.getChildMeshes() as InstancedMesh[];
function bounds(meshes: readonly AbstractMesh[]): { min: Vector3; max: Vector3 } {
  let min = new Vector3(Infinity, Infinity, Infinity), max = min.negate();
  for (const m of meshes) { m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingBox; min = Vector3.Minimize(min, b.minimumWorld); max = Vector3.Maximize(max, b.maximumWorld); }
  return { min, max };
}
const fresh = (): Scene => new Scene(new NullEngine());

beforeAll(() => {
  vi.stubGlobal("OffscreenCanvas", class { width = 1; height = 1; getContext(): unknown { return context; } });
  scene = fresh();
  rig = buildKart(scene, 35);
});

describe("kart mesh", () => {
  it("is the size of the real one, on the ground, with the origin at its center of mass", () => {
    const { min, max } = bounds(parts(rig.root));
    expect(max.x - min.x).toBeGreaterThan(K.width - 0.02); expect(max.x - min.x).toBeLessThan(K.width + 0.03);
    expect(max.z - min.z).toBeGreaterThan(K.length - 0.03); expect(max.z - min.z).toBeLessThan(K.length + 0.03);
    expect(min.y).toBeCloseTo(0, 2);
    expect(max.y).toBeLessThan(1.35);
    expect((K.axleF + K.axleR) / 2).toBeCloseTo(K.comBack, 5);
  });

  it("stands on four wheels, in the promised order", () => {
    expect(rig.wheels.map((w) => [Math.sign(w.position.x), Math.sign(w.position.z)])).toEqual([[-1, 1], [1, 1], [-1, -1], [1, -1]]);
    for (const w of rig.wheels) expect(bounds(parts(w)).min.y).toBeCloseTo(0, 2);
  });

  it("stays in budget and is instances of finite, untouchable meshes", () => {
    const all = parts(rig.root), sources = new Set(all.map((m) => m.sourceMesh));
    expect(all.reduce((n, m) => n + m.getTotalIndices() / 3, 0)).toBeLessThan(9000);
    expect(sources.size).toBeLessThanOrEqual(6); // draw calls
    for (const m of sources) {
      expect(m.isVisible || m.isPickable || m.checkCollisions).toBe(false);
      for (const kind of [VertexBuffer.PositionKind, VertexBuffer.NormalKind]) expect(m.getVerticesData(kind)!.every(Number.isFinite)).toBe(true);
    }
    for (const m of all) expect(m.isPickable || m.checkCollisions).toBe(false);
  });

  it("steers the front wheels and the steering wheel right for a positive steer, and rolls all four", () => {
    poseKart(rig, 1, 0.5);
    expect(rig.wheels.map((w) => w.rotation.y)).toEqual([K.maxSteer, K.maxSteer, 0, 0]);
    expect(rig.wheels.every((w) => w.rotation.x === 0.5)).toBe(true);
    expect(rig.steering.rotation.z).toBeLessThan(0); // clockwise as the driver sees it
    poseKart(rig, 0, 0);
  });

  it("shares everything but the number, and leaves the shared meshes when a kart goes", () => {
    const a = buildKart(scene, 35), b = buildKart(scene, 14), of = (r: KartRig): Set<unknown> => new Set(parts(r.root).map((m) => m.sourceMesh));
    expect(of(a)).toEqual(of(rig));
    expect([...of(b)].filter((m) => !of(rig).has(m))).toHaveLength(1);
    a.dispose(); b.dispose();
    expect(a.root.isDisposed()).toBe(true);
    expect(parts(rig.root).every((m) => !m.sourceMesh.isDisposed() && !!m.sourceMesh.material)).toBe(true);
  });

  it("builds again in a new scene", () => {
    const other = fresh(), again = buildKart(other, 35);
    expect(parts(again.root).every((m) => m.sourceMesh.getScene() === other)).toBe(true);
  });
});

describe("kart helmet", () => {
  it("covers the player's head and shares its meshes per color", () => {
    const h = buildHelmet(scene, [0.8, 0.1, 0.1]), same = buildHelmet(scene, [0.8, 0.1, 0.1]), { min, max } = bounds(parts(h));
    expect(max.x).toBeGreaterThan(0.086); // half the head with its ears, in the head joint's units (bodyShapes.ts)
    expect(max.y).toBeGreaterThan(0.305 - K.helmetUp);
    expect(min.y).toBeLessThan(0.072 - K.helmetUp);
    expect(Math.min(max.z, -min.z)).toBeGreaterThan(0.104);
    expect(max.x).toBeLessThan(0.14);
    expect(parts(same).map((m) => m.sourceMesh)).toEqual(parts(h).map((m) => m.sourceMesh));
    h.dispose();
    expect(parts(same).every((m) => !m.sourceMesh.isDisposed())).toBe(true);
    const materials = parts(same).map((m) => m.sourceMesh.material!), head = new TransformNode("head", scene);
    same.parent = head;
    head.dispose(false, true); // how Avatar.dispose goes
    expect(same.isDisposed()).toBe(true);
    expect(materials.every((m) => scene.materials.includes(m))).toBe(true);
  });
});
