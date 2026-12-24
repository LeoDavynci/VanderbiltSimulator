import { Matrix, NullEngine, Scene, StandardMaterial, Vector3 } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { treeWood } from "../../src/world/treeWood";
import { treeGroups, treeInstances, treeLeafiness, treeLevels, treeTrunks, woodPaths } from "../../src/world/trees";
import { along, barkPoint, barkSide } from "../../src/world/treeWood";

const W = CONFIG.trees.wood, shapes = CONFIG.trees.shapes;

describe("treeWood", () => {
  it("grows a leaning trunk from the root to the fork and moves the crown over its top", () => {
    for (const [si, s] of shapes.entries()) for (const seed of [1, 7, 42]) {
      const wood = treeWood(s.trunkH, s.lobes, seed + si, false), trunk = wood.boughs[0]!;
      expect(trunk.order).toBe(0);
      for (const v of trunk.path[1]!) expect(Math.abs(v)).toBeLessThan(1e-9); // ground level at the root
      expect(wood.top[1]).toBeCloseTo(s.trunkH);
      const lean = Math.hypot(wood.top[0], wood.top[2]);
      expect(lean).toBeGreaterThan(W.lean[0] * 0.5);
      expect(lean).toBeLessThan(W.lean[1] + W.bow * 1.5 + 1e-9);
      wood.lobes.forEach((l, j) => {
        expect(l[0]).toBeCloseTo(s.lobes[j]![0] + wood.top[0]);
        expect(l[2]).toBeCloseTo(s.lobes[j]![2] + wood.top[2]);
      });
    }
  });

  it("forks limbs off the upper trunk, tapers every bough, and gives bare trees more twigs", () => {
    for (const s of shapes) {
      const leafy = treeWood(s.trunkH, s.lobes, 3, false), bare = treeWood(s.trunkH, s.lobes, 3, true);
      for (const b of [...leafy.boughs, ...bare.boughs]) expect(b.d[b.d.length - 1]!).toBeLessThan(b.d[0]!);
      for (const b of leafy.boughs.filter((b) => b.order === 1)) expect(b.path[0]![1]).toBeGreaterThanOrEqual(W.forkLow * s.trunkH - 1e-9);
      expect(bare.boughs.filter((b) => b.order === 3).length).toBeGreaterThan(leafy.boughs.filter((b) => b.order === 3).length);
      expect(bare.boughs.filter((b) => b.order === 3).length).toBeGreaterThan(20);
      expect(bare.boughs.filter((b) => b.order === 1).length).toBeGreaterThanOrEqual(W.bareLimbs);
    }
  });

  it("sinks the trunk foot into the ground and flares it wider than the trunk above", () => {
    for (const s of shapes) {
      const trunk = treeWood(s.trunkH, s.lobes, 5, false).boughs[0]!;
      expect(trunk.path[0]![1]).toBeLessThan(0);
      expect(trunk.d[1]!).toBeGreaterThan(CONFIG.trees.trunk.bottom * 1.5);
    }
  });

  it("keeps every bough seated on its parent at every level of detail, never thicker than the parent there", () => {
    for (const s of shapes) for (const bare of [false, true]) {
      const wood = treeWood(s.trunkH, s.lobes, 9, bare);
      wood.boughs.forEach((b) => {
        if (b.parent === undefined) return;
        const p = wood.boughs[b.parent]!, at = along(p.path, b.at!);
        expect(Math.hypot(at[0] - b.path[0]![0], at[1] - b.path[0]![1], at[2] - b.path[0]![2])).toBeLessThan(1e-9);
        expect(b.d[0]!).toBeLessThanOrEqual(Math.max(...p.d) + 1e-9);
      });
      for (const points of [[8, 5, 3, 2], [5, 3], [3, 2, 2]]) {
        const lod = woodPaths(wood, points), kept = wood.boughs.filter((b) => b.order < points.length);
        kept.forEach((b, i) => {
          if (b.parent === undefined) return;
          const parent = lod[wood.boughs.slice(0, b.parent).filter((x) => x.order < points.length).length]!, at = along(parent.path, b.at!), p0 = lod[i]!.path[0]!;
          expect(Math.hypot(at[0] - p0[0], at[1] - p0[1], at[2] - p0[2])).toBeLessThan(1e-9);
        });
      }
    }
  });

  it("gives different seeds different trunks", () => {
    const s = shapes[0]!, a = treeWood(s.trunkH, s.lobes, 1, false).top, b = treeWood(s.trunkH, s.lobes, 2, false).top;
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(0.01);
  });
});

/** Distance from p to the triangle a, b, c, straight above or below it only. */
function triangleGap(p: Vector3, a: Vector3, b: Vector3, c: Vector3): number {
  const n = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize(), q = p.subtract(n.scale(Vector3.Dot(p.subtract(a), n)));
  const inside = [[a, b], [b, c], [c, a]].every(([u, v]) => Vector3.Dot(Vector3.Cross(v!.subtract(u!), q.subtract(u!)), n) >= -1e-4);
  return inside ? Vector3.Distance(p, q) : Infinity;
}

describe("treeTrunks", () => {
  it("puts bark points on the trunk of the very mesh that is drawn, at every height and side", () => {
    const engine = new NullEngine(), scene = new Scene(engine), mat = new StandardMaterial("t", scene);
    const trees = Array.from({ length: 60 }, (_, i) => ({ x: i * 7.3, z: i * 3.1, height: 8 + (i % 7), crownRadius: 3, ...(i % 2 ? { genus: ["Quercus", "Pinus", "Betula"][i % 3]! } : {}) })), ground = (x: number) => x * 0.05;
    const trunks = treeTrunks(trees, ground), p = { x: 0, y: 0, z: 0 }, axis = { x: 0, y: 0, z: 0 };
    let checked = 0, bend = 0;
    for (const { list, variant, shape, tag } of treeGroups(trees).slice(0, 8)) {
      const mesh = treeLevels(scene, mat, variant, tag, shape)[0]!, pos = mesh.getVerticesData("position")!, idx = mesh.getIndices()!;
      const { matrices } = treeInstances(list, ground, "broad", variant), i = list.length - 1, trunk = trunks.get(list[i]!)!, m = Matrix.FromArray(matrices, i * 16);
      const at = (k: number) => Vector3.TransformCoordinates(new Vector3(pos[idx[k]! * 3]!, pos[idx[k]! * 3 + 1]!, pos[idx[k]! * 3 + 2]!), m);
      const faces = Array.from({ length: 7 * 7 * 2 }, (_, f) => [at(f * 3), at(f * 3 + 1), at(f * 3 + 2)] as const); // the trunk is the mesh's first tube: 7 sides, 7 segments
      for (const share of [0.02, 0.15, 0.4, 0.65, 0.9]) for (const around of [0, 0.21, 0.5, 0.83]) {
        barkPoint(trunk, trunk.height * share, around, p, axis);
        const v = new Vector3(p.x, p.y, p.z);
        expect(p.y - matrices[i * 16 + 13]!).toBeCloseTo(trunk.height * share, 3);
        expect(Math.min(...faces.map(([a, b, c]) => triangleGap(v, a, b, c)))).toBeLessThan(0.002);
        bend = Math.max(bend, Math.hypot(axis.x - list[i]!.x, axis.z - list[i]!.z));
        checked++;
      }
      barkPoint(trunk, 0, barkSide(trunk, 0.6, 0.8), p, axis);
      expect(Math.abs(Math.atan2(p.x - axis.x, p.z - axis.z) - Math.atan2(0.6, 0.8))).toBeLessThan(0.25);
    }
    expect(checked).toBeGreaterThan(100);
    expect(bend).toBeGreaterThan(0.3); // these trunks do lean and bow
    engine.dispose();
  });
});

describe("treeLeafiness", () => {
  const trees = Array.from({ length: 4000 }, (_, i) => ({ x: i * 7.3, z: i * 3.1 }));
  const leaves = trees.map((t) => treeLeafiness(t));
  it("is a half normal: most trees full, fewer and fewer thinner, none bare", () => {
    const m = CONFIG.trees.minLeaf, share = (lo: number, hi: number) => leaves.filter((l) => l >= m + (1 - m) * lo && l < m + (1 - m) * hi).length / leaves.length;
    const bands = [share(0.8, 1.01), share(0.6, 0.8), share(0.4, 0.6), share(0.2, 0.4), share(0, 0.2)];
    for (let i = 1; i < bands.length; i++) expect(bands[i]!).toBeLessThan(bands[i - 1]!);
    for (const l of leaves) { expect(l).toBeGreaterThanOrEqual(m); expect(l).toBeLessThanOrEqual(1); }
    expect(m).toBeGreaterThan(0);
  });
  it("keeps evergreens full and passes the share to the shader in instance alpha", () => {
    for (const genus of CONFIG.trees.evergreenGenera) expect(trees.every((t) => treeLeafiness({ ...t, genus }) === 1)).toBe(true);
    const list = trees.slice(0, 50).map((t) => ({ ...t, height: 10, crownRadius: 3 }));
    const { colors } = treeInstances(list);
    list.forEach((t, i) => expect(colors[i * 4 + 3]).toBeCloseTo(treeLeafiness(t)));
  });
});
