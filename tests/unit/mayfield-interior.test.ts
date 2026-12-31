import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { MAYFIELD_BLOCKS, MAYFIELD_LODGES } from "../../shared/mayfieldFit";
import { BEDROOMS, LODGE, ROOMS, STAIR, VOID, lodgeToGrid } from "../../shared/mayfieldInteriorPlan";
import { CONFIG } from "../../src/core/config";
import { buildMayfieldInterior, buildMayfieldLodge, type Blocker } from "../../src/world/mayfieldInterior";
import { addSolid, bodyWalker } from "../support/walk";

const M = CONFIG.mayfieldInterior;
const S = { ...CONFIG.student, walk: CONFIG.avatar.gait.walkRef }; // walk the routes at a typical pace

describe("Mayfield lodge list", () => {
  it("has 20 lodges in 5 blocks, numbered 1 to 20", () => {
    expect(MAYFIELD_LODGES.map((l) => l.lodge)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(new Set(MAYFIELD_LODGES.map((l) => l.block)).size).toBe(5);
    expect(Object.keys(MAYFIELD_BLOCKS).sort()).toEqual([...M.blocks].sort());
  });

  it("is mirrored for exactly the M lodges", () => {
    for (const l of MAYFIELD_LODGES) expect(["T", "M"]).toContain(l.hand);
    // Block C is traced from its plan: lodge 8 is the mirrored 108, 9 and 10 match 109.
    const hand = (n: number) => MAYFIELD_LODGES.find((l) => l.lodge === n)!.hand;
    expect([hand(8), hand(9), hand(10)]).toEqual(["M", "T", "T"]);
  });
});

// ---- reachability: flood fill of the player's disc over each floor ----------------------------------------------------------
const CELL = 0.1;
const doorSeed = (at: { x: number; z: number }): [number, number] => [at.z, at.x]; // grid 0: u is z, w is x
const stairTopSeed = (mirrored: boolean): [number, number] => {
  const { u, w } = lodgeToGrid(STAIR.top - 0.4, (STAIR.across[0] + STAIR.across[1]) / 2, mirrored);
  return [u, w];
};

function reachable(blockers: readonly Blocker[], seed: readonly [number, number], floor: 1 | 2, mirrored: boolean): { near: (u: number, w: number, within: number) => boolean } {
  const base = floor === 1 ? 0 : LODGE.storey;
  const solid = blockers.filter((b) => b.y0 < base + S.height && b.y1 > base + S.stepHeight);
  const holes = VOID.map((v) => {
    const p = lodgeToGrid(v.a[0]!, v.b[0]!, mirrored), q = lodgeToGrid(v.a[1]!, v.b[1]!, mirrored);
    return { u: [Math.min(p.u, q.u), Math.max(p.u, q.u)] as const, w: [Math.min(p.w, q.w), Math.max(p.w, q.w)] as const };
  });
  const U0 = -6, W0 = -8, NU = 120, NW = 160;
  const free = (u: number, w: number): boolean => !solid.some((b) => u > b.u[0] - S.radius && u < b.u[1] + S.radius && w > b.w[0] - S.radius && w < b.w[1] + S.radius)
    && !(floor === 2 && holes.some((h) => u > h.u[0] && u < h.u[1] && w > h.w[0] && w < h.w[1]));
  const seen = new Set<number>();
  const key = (i: number, j: number): number => i * NW + j;
  const queue: [number, number][] = [[Math.round((seed[0] - U0) / CELL), Math.round((seed[1] - W0) / CELL)]];
  while (queue.length) {
    const [i, j] = queue.pop()!;
    if (i < 0 || j < 0 || i >= NU || j >= NW || seen.has(key(i, j)) || !free(U0 + i * CELL, W0 + j * CELL)) continue;
    seen.add(key(i, j));
    queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return {
    near: (u, w, within) => {
      const n = Math.ceil(within / CELL);
      for (let di = -n; di <= n; di++) for (let dj = -n; dj <= n; dj++) {
        if (Math.hypot(di, dj) * CELL > within) continue;
        if (seen.has(key(Math.round((u - U0) / CELL) + di, Math.round((w - W0) / CELL) + dj))) return true;
      }
      return false;
    },
  };
}

describe("Mayfield lodge interior", () => {
  for (const info of MAYFIELD_LODGES) {
    describe(info.name, () => {
      const lodge = buildMayfieldLodge(info);
      const mirrored = info.hand === "M";

      it("has one exit that maps back to its own outside door", () => {
        const exit = lodge.build.exits[0]!;
        expect(lodge.build.exits).toHaveLength(1);
        expect(exit.name).toBe(`Exit ${info.name}`);
        const outside = MAYFIELD_LODGES.map((l) => ({ building: l.block, name: l.name, x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 }));
        expect(lodge.build.outsideFor!(exit, outside)?.name).toBe(info.name);
      });

      it("spawns the player inside, facing into the lodge, clear of every blocker", () => {
        const exit = lodge.build.exits[0]!;
        const at = lodge.build.spawn(exit);
        const standing = lodge.blockers.filter((b) => b.y0 < 1.5 && b.y1 > 0.3);
        for (const b of standing) {
          const [x, z] = [at.x, at.z];
          const inside = x > b.w[0] - S.radius && x < b.w[1] + S.radius && z > b.u[0] - S.radius && z < b.u[1] + S.radius;
          expect(inside, `spawn ${x.toFixed(2)}, ${z.toFixed(2)} in blocker`).toBe(false);
        }
        expect(Math.sin(at.yaw)).toBeCloseTo(exit.nx, 5);
      });

      for (const floor of [1, 2] as const) {
        it(`lets the player walk from ${floor === 1 ? "the front door" : "the stair top"} to every level ${floor} room`, () => {
          const reach = reachable(lodge.blockers, floor === 1 ? doorSeed(lodge.build.spawn(lodge.build.exits[0]!)) : stairTopSeed(mirrored), floor, mirrored);
          const cut = ROOMS.filter((r) => r.floor === floor).filter((r) => {
            const { u, w } = lodgeToGrid(r.a, r.b, mirrored);
            return !reach.near(u, w, r.kind === "closet" ? 1.3 : 1.0);
          }).map((r) => `${r.id} ${r.name}`);
          expect(cut, "rooms the player cannot reach").toEqual([]);
        });
      }
    });
  }

  it("routes each lodge door to its own interior", () => {
    const door = { building: "way/544413655", name: "Mayfield lodge 10", x: 0, y: 0, z: 0, nx: 1, nz: 0, width: 1, height: 2 };
    expect(buildMayfieldInterior(door).exits[0]!.name).toBe("Exit Mayfield lodge 10");
  });

  it("keeps ceilings under the slab above and above the tallest furniture", () => {
    expect(LODGE.ceiling1).toBeLessThan(LODGE.storey - LODGE.slab + 1e-6);
    expect(LODGE.ceiling2).toBeGreaterThan(LODGE.storey + 2.4);
    expect(BEDROOMS).toHaveLength(10);
  });
});

// ---- stair walk, with the player's physics -----------------------------------------------------------------------------------------
const scene = new Scene(new NullEngine());
const walk = bodyWalker(scene, (u, w) => gridPoint(M.grid, u, w));

describe("Mayfield stair", () => {
  for (const lodgeNo of [9, 8]) {
    const info = MAYFIELD_LODGES.find((l) => l.lodge === lodgeNo)!;
    it(`${info.name} (${info.hand}) climbs to level 2 and back down`, () => {
      const lodge = buildMayfieldLodge(info);
      const mirrored = info.hand === "M";
      const solids = [lodge.build.solid, lodge.build.walk, ...lodge.build.storeys!.map((s) => s.solid)].map((data) => addSolid(scene, data));
      const mid = (STAIR.across[0] + STAIR.across[1]) / 2;
      const p = (a: number): [number, number] => {
        const { u, w } = lodgeToGrid(a, mid, mirrored);
        return [u, w];
      };
      const route = [p(STAIR.foot + 0.5), p(STAIR.foot), p(STAIR.top), p(STAIR.top - 0.5)];
      const up = walk(0, route);
      expect(up.stuck, `up, feet at ${up.y.toFixed(2)}`).toBeUndefined();
      expect(up.y).toBeCloseTo(LODGE.storey, 0);
      const down = walk(LODGE.storey, [...route].reverse());
      expect(down.stuck, `down, feet at ${down.y.toFixed(2)}`).toBeUndefined();
      expect(down.y).toBeCloseTo(0, 0);
      for (const m of solids) m?.dispose();
    });
  }

  for (const lodgeNo of [9, 8]) {
    const info = MAYFIELD_LODGES.find((l) => l.lodge === lodgeNo)!;
    it(`${info.name} (${info.hand}) lets you walk under the stair from the front door side to the hall side`, () => {
      const lodge = buildMayfieldLodge(info);
      const mirrored = info.hand === "M";
      const solids = [lodge.build.solid, lodge.build.walk, ...lodge.build.storeys!.map((s) => s.solid)].map((data) => addSolid(scene, data));
      const p = (a: number, b: number): [number, number] => {
        const { u, w } = lodgeToGrid(a, b, mirrored);
        return [u, w];
      };
      const [lo, hi] = STAIR.across;
      const through = walk(0, [p(1.85, hi + 0.6), p(1.85, (lo + hi) / 2), p(1.85, lo - 0.6)]);
      expect(through.stuck, `under the stair, feet at ${through.y.toFixed(2)}`).toBeUndefined();
      expect(through.y).toBeCloseTo(0, 0);
      const back = walk(0, [p(1.85, lo - 0.6), p(1.85, (lo + hi) / 2), p(1.85, hi + 0.6)]);
      expect(back.stuck, "back under the stair").toBeUndefined();
      for (const m of solids) m?.dispose();
    });
  }
});
