import { NullEngine, Scene, StandardMaterial, VertexBuffer } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { fairyBulbs } from "../../src/world/alumniFairyLights";
import { writeMatrix } from "../../src/props/instanceLod";
import { ATLAS_TILES, bundleAtlasData, bundleLeaves } from "../../src/world/foliageAtlas";
import { barkClumpScale, cappedTreeHeight, treeInstances, treeLevels, treeLodDistances, treeSpecies, treeVariant } from "../../src/world/trees";

const tree = (height: number, crownRadius: number) => ({ x: 1, z: 2, height, crownRadius });

describe("tree crowns", () => {
  it("follows one side of the bark and scatters bulbs throughout the outer canopy", () => {
    const matrices = new Float32Array(32);
    writeMatrix(matrices, 1, -90, 8, -130, Math.PI / 2, 4, 10, 3);
    const bulbs = fairyBulbs({ matrices, index: 1, lobes: [], boughs: [{ path: [[0, 0, 0], [0, 1, 0]], d: [0.2, 0.2], order: 0 }] });
    expect(bulbs.length).toBeGreaterThan(5);
    for (const p of bulbs) {
      expect(p.y).toBeGreaterThanOrEqual(8 + CONFIG.alumniFairyLights.minHeight);
      expect(p.y).toBeLessThan(8 + 10 * CONFIG.alumniFairyLights.tipFraction);
      expect(Math.hypot((p.x + 90) / 3, (p.z + 130) / 4)).toBeCloseTo(0.1, 5);
      expect(p.x).toBeCloseTo(bulbs[0]!.x, 5);
      expect(p.z).toBeCloseTo(bulbs[0]!.z, 5);
    }
    const crown = { matrices, index: 1, boughs: [], lobes: [[0, 0.8, 0, 1, 0.25]] as const };
    const canopy = fairyBulbs(crown);
    expect(canopy.length).toBeGreaterThan(3 * bulbs.length);
    expect(fairyBulbs(crown)).toEqual(canopy);
    expect(canopy.some((p) => p.y < canopy[0]!.y)).toBe(true);
    expect(canopy.some((p) => p.y > canopy[0]!.y)).toBe(true);
    for (const p of canopy) {
      const r = Math.hypot((p.x + 90) / 3, (p.y - 16) / 2.5, (p.z + 130) / 4);
      expect(r).toBeGreaterThanOrEqual(CONFIG.alumniFairyLights.canopy.reach[0]);
      expect(r).toBeLessThanOrEqual(CONFIG.alumniFairyLights.canopy.reach[1]);
    }
  });

  it("packs dozens of small leaves into each cutout while leaving gaps at the edges", () => {
    const A = CONFIG.trees.clumps.atlas;
    const atlas = bundleAtlasData();
    expect(atlas).toHaveLength(A.tileSize ** 2 * ATLAS_TILES * 4);
    const tileWidth = A.tileSize, stride = tileWidth * ATLAS_TILES;
    const signatures: string[] = [];
    for (let tile = 0; tile < A.variants; tile++) {
      const leaves = bundleLeaves(A.seed + tile);
      expect(leaves).toHaveLength(A.spokes * A.leavesPerSpoke + A.coreLeaves + A.rimLeaves);
      expect(leaves.length).toBeGreaterThan(80);
      for (const outline of leaves) {
        for (const [x, y] of outline) expect(Math.hypot(x, y)).toBeLessThan(Math.cos(Math.PI / Math.min(A.rim, A.midRim)));
      }

      let centerOpaque = 0, centerTotal = 0, outerOpaque = 0, outerTotal = 0;
      let mask = "";
      for (let y = 0; y < tileWidth; y++) {
        for (let x = 0; x < tileWidth; x++) {
          const alpha = atlas[(y * stride + tile * tileWidth + x) * 4 + 3]!;
          const radius = Math.hypot(2 * (x + 0.5) / tileWidth - 1, 2 * (y + 0.5) / tileWidth - 1);
          mask += alpha ? "1" : "0";
          if (radius < 0.24) { centerTotal++; if (alpha) centerOpaque++; }
          if (radius > 0.55 && radius < 0.8) { outerTotal++; if (alpha) outerOpaque++; }
        }
      }
      expect(centerOpaque / centerTotal).toBeGreaterThan(0.85);
      expect(outerOpaque / outerTotal).toBeGreaterThan(0.15);
      expect(outerOpaque / outerTotal).toBeLessThan(0.85);
      signatures.push(mask);
    }
    expect(new Set(signatures).size).toBe(A.variants);
    for (let tile = A.variants; tile < ATLAS_TILES; tile++) for (const [x, y] of bundleLeaves(A.seed + tile, tile).flat()) {
      expect(Math.hypot(x, y), `tile ${tile}`).toBeLessThan(Math.cos(Math.PI / Math.min(A.rim, A.midRim))); // inside the card, so no leaf is cut off
    }
  });

  it("enlarges clumps along bark and leaves those away from it at their original size", () => {
    const tip = { x: 0.6, y: 0.7, z: 0 }, trunk = 0.3;
    const max = 1 + CONFIG.trees.clumps.barkFillBoost;
    expect(barkClumpScale(0, 0.2, 0, trunk, tip)).toBeCloseTo(max);
    expect(barkClumpScale(0.3, 0.5, 0, trunk, tip)).toBeCloseTo(max);
    const nearBranch = barkClumpScale(0.3, 0.5, 0.24, trunk, tip);
    expect(nearBranch).toBeGreaterThan(1);
    expect(nearBranch).toBeLessThan(max);
    expect(barkClumpScale(0.3, 0.5, 0.7, trunk, tip)).toBe(1);
  });

  it("switches to the fuzzy solid crown at 350 meters at every quality tier", () => {
    for (const tier of Object.values(CONFIG.quality.tiers)) {
      const [near, proxy, limit] = treeLodDistances(tier.lodMul);
      expect(near).toBeLessThan(proxy);
      expect(proxy).toBeCloseTo(350 * tier.lodMul);
      expect(limit).toBeGreaterThan(proxy);
    }
  });

  it("keeps detailed trees in budget and uses lighter foliage through the middle distance", () => {
    const baseline = [11608, 11728, 11824, 11788, 11968];
    const engine = new NullEngine();
    try {
      const scene = new Scene(engine);
      const mat = new StandardMaterial("foliage-test", scene);
      CONFIG.trees.shapes.forEach((_, shape) => {
        const [near, mid, far] = treeLevels(scene, mat, undefined, "", shape);
        const nearTriangles = near!.getTotalIndices() / 3;
        expect(nearTriangles).toBeLessThanOrEqual((baseline[shape] ?? 11968) * 1.3);
        const colors = near!.getVerticesData(VertexBuffer.ColorKind)!;
        const firstLeaf = colors.findIndex((a, i) => i % 4 === 3 && a < CONFIG.foliage.staticLeafAlpha) - 3;
        expect(firstLeaf).toBeGreaterThanOrEqual(0);
        const firstClumpEnd = firstLeaf + 4 * (1 + 2 * CONFIG.trees.clumps.atlas.rim);
        for (let i = firstLeaf + 4; i < firstClumpEnd; i += 4) {
          expect(colors.slice(i, i + 3)).toEqual(colors.slice(firstLeaf, firstLeaf + 3));
        }
        const normal = near!.getVerticesData(VertexBuffer.NormalKind)!;
        const firstNormal = firstLeaf / 4 * 3;
        expect(normal.slice(firstNormal, firstNormal + 3)).toEqual(normal.slice(firstNormal + 3, firstNormal + 6));
        const midColors = mid!.getVerticesData(VertexBuffer.ColorKind)!;
        expect(midColors.some((a, i) => i % 4 === 3 && a < CONFIG.foliage.staticLeafAlpha)).toBe(true);
        const rgba = far!.getVerticesData(VertexBuffer.ColorKind)!;
        const positions = far!.getVerticesData(VertexBuffer.PositionKind)!;
        const normals = far!.getVerticesData(VertexBuffer.NormalKind)!;
        let lowest = -1, highest = -1;
        for (let i = 0; i < rgba.length; i += 4) {
          expect(rgba[i + 3]).toBeGreaterThanOrEqual(CONFIG.foliage.staticLeafAlpha);
          if (rgba[i + 3]! >= 0.99) continue;
          expect(rgba[i + 3]).toBeCloseTo(CONFIG.foliage.proxyLeafAlpha, 5);
          expect(rgba.slice(i, i + 3)).toEqual(colors.slice(firstLeaf, firstLeaf + 3));
          const y = i / 4 * 3 + 1;
          if (lowest < 0 || positions[y]! < positions[lowest]!) lowest = y;
          if (highest < 0 || positions[y]! > positions[highest]!) highest = y;
        }
        expect(normals[lowest]).toBeLessThan(0);
        expect(normals[highest]).toBeGreaterThan(0);
        expect(mid!.getTotalIndices() / 3).toBeLessThan(1100);
        expect(far!.getTotalIndices() / 3).toBeLessThan(100);
      });
    } finally {
      engine.dispose();
    }
  });
});

describe("treeSpecies", () => {
  it("picks conifer for tall narrow crowns and broadleaf otherwise", () => {
    expect(treeSpecies(tree(20, 2))).toBe("conifer");
    expect(treeSpecies(tree(12, 5))).toBe("broad");
  });
  it("keeps small saplings broadleaf even when narrow", () => {
    expect(treeSpecies(tree(5, 0.5))).toBe("broad");
  });
});

describe("treeInstances", () => {
  const list = Array.from({ length: 400 }, (_, i) => tree(10 + (i % 5), 3));
  it("writes one matrix and color per tree, deterministically", () => {
    const a = treeInstances(list), b = treeInstances(list);
    expect(a.matrices.length).toBe(list.length * 16);
    expect(a.colors.length).toBe(list.length * 4);
    expect(Array.from(a.colors)).toEqual(Array.from(b.colors));
  });
  it("turns about the configured share of broadleaf trees to autumn colors", () => {
    const trees = Array.from({ length: 2000 }, (_, i) => ({ x: i * 7.3, z: i * 3.1, height: 10, crownRadius: 3 }));
    const autumn = trees.filter((t) => treeVariant(t) !== "green").length;
    const share = autumn / trees.length;
    expect(share).toBeGreaterThan(CONFIG.trees.autumnFrac - 0.1);
    expect(share).toBeLessThan(CONFIG.trees.autumnFrac + 0.1);
    expect(new Set(trees.map(treeVariant)).size).toBe(5);
  });
  it("leaves autumn instance colors neutral so trunks stay brown", () => {
    const { colors } = treeInstances(list, undefined, "broad", "red");
    for (let i = 0; i < list.length; i++) expect(Math.abs(colors[i * 4]! - colors[i * 4 + 2]!)).toBeLessThan(1e-6);
  });
  it("keeps conifer tints near neutral", () => {
    const { colors } = treeInstances(list, undefined, "conifer");
    for (let i = 0; i < colors.length; i++) if (i % 4 < 3) expect(colors[i]!).toBeLessThan(1.5);
  });
});

describe("cappedTreeHeight", () => {
  it("keeps the tallest tree top under maxHeight and leaves short trees alone", () => {
    expect(cappedTreeHeight(80)).toBeLessThan(CONFIG.trees.maxHeight);
    expect(cappedTreeHeight(80) * 1.2).toBeLessThanOrEqual(CONFIG.trees.maxHeight);
    expect(cappedTreeHeight(5)).toBe(5 * CONFIG.trees.sizeMul);
  });
});
