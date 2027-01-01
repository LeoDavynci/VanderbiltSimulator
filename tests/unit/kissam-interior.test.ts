import { NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { gridPoint, toGrid } from "../../shared/grid";
import { KISSAM_INTERIOR_PLAN as PLAN, type KissamRect } from "../../shared/kissamInteriorPlan";
import { CONFIG } from "../../src/core/config";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";
import { walkingDoor, type BuildingEntrance } from "../../src/world/buildingEntrances";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildKissamInterior, classroomBounds, kissamLayout, openAbove, overlaps, subtractRect, tierHeight } from "../../src/world/kissamInterior";
import { addSolid } from "../support/walk";

type P = readonly [number, number];
const K = CONFIG.kissamInterior;
const R = CONFIG.student.radius;
const zone = (id: string) => PLAN.zones.find((z) => z.id === id)!;
const portal = (id: string) => PLAN.portals.find((p) => p.id === id)!;
const mid = (s: readonly [number, number]) => (s[0] + s[1]) / 2;
const center = (r: KissamRect): P => [mid(r.u), mid(r.w)];
const tris = (m: MeshData) => m.indices.length / 3;

/** Flood fill a 0.2 m grid of one level from `start`, over floor tiles clear of every blocker grown by the player radius. */
function reachable(level: 0 | 1, blockers: readonly KissamRect[], start: P) {
  const step = 0.2, u0 = 115, w0 = -96, nu = 330, nw = 260;
  const open = new Uint8Array(nu * nw);
  for (const t of PLAN.levels[level].floors) {
    for (let i = Math.ceil((t.u[0] - u0) / step); i <= Math.floor((t.u[1] - u0) / step); i++) {
      for (let j = Math.ceil((t.w[0] - w0) / step); j <= Math.floor((t.w[1] - w0) / step); j++) if (i >= 0 && i < nu && j >= 0 && j < nw) open[i * nw + j] = 1;
    }
  }
  for (const b of blockers) {
    for (let i = Math.ceil((b.u[0] - R - u0) / step); i <= Math.floor((b.u[1] + R - u0) / step); i++) {
      for (let j = Math.ceil((b.w[0] - R - w0) / step); j <= Math.floor((b.w[1] + R - w0) / step); j++) if (i >= 0 && i < nu && j >= 0 && j < nw) open[i * nw + j] = 0;
    }
  }
  const cell = ([u, w]: P) => [Math.round((u - u0) / step), Math.round((w - w0) / step)] as const;
  /** The open cell nearest a point, within 1 m. */
  const snap = (p: P): number | undefined => {
    const [ci, cj] = cell(p);
    let best: number | undefined, bestD = Infinity;
    for (let di = -5; di <= 5; di++) for (let dj = -5; dj <= 5; dj++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || i >= nu || j < 0 || j >= nw || !open[i * nw + j]) continue;
      if (di * di + dj * dj < bestD) { bestD = di * di + dj * dj; best = i * nw + j; }
    }
    return best;
  };
  const seen = new Uint8Array(nu * nw);
  const first = snap(start);
  if (first === undefined) throw new Error(`start ${start.join(",")} is not walkable`);
  const queue = [first];
  seen[first] = 1;
  while (queue.length) {
    const c = queue.pop()!;
    const i = Math.floor(c / nw), j = c % nw;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || ni >= nu || nj < 0 || nj >= nw) continue;
      const n = ni * nw + nj;
      if (open[n] && !seen[n]) { seen[n] = 1; queue.push(n); }
    }
  }
  return (p: P) => {
    const c = snap(p);
    return c !== undefined && seen[c] === 1;
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("Kissam Center interior", () => {
  it("has both levels, the public rooms and stays under the interior triangle budget", () => {
    expect(PLAN.zones.filter((z) => z.level === 0)).toHaveLength(10);
    expect(PLAN.zones.filter((z) => z.level === 1)).toHaveLength(8);
    for (const L of PLAN.levels) {
      expect(L.walls.length).toBeGreaterThan(200);
      expect(L.floors.length).toBeGreaterThan(100);
      expect(L.closedDoors.length).toBeGreaterThanOrEqual(8);
    }
    expect(PLAN.levels[1].y).toBe(4.5);
    expect(PLAN.portals).toHaveLength(5);
    // C210 is the 1,469.68 SF meeting room on the level 2 plan; its fitted inner faces should be close.
    const c210 = PLAN.features.c210Room;
    const area = (c210.u[1] - c210.u[0]) * (c210.w[1] - c210.w[0]);
    expect(area / (1469.68 * 0.0929)).toBeGreaterThan(0.85);
    expect(area / (1469.68 * 0.0929)).toBeLessThan(1.15);

    const built = buildKissamInterior();
    const layers = [built, ...(built.storeys ?? [])];
    expect(layers).toHaveLength(2);
    const total = layers.reduce((n, l) => n + tris(l.solid) + tris(l.detail) + tris(l.glass) + tris(l.glow), 0);
    expect(total).toBeGreaterThan(40000);
    expect(total).toBeLessThan(150000);
    for (const l of layers) {
      expect(l.lights.length).toBeGreaterThan(0);
      expect(l.lights.length).toBeLessThanOrEqual(10);
    }
  });

  it("fits inside the exterior shell from the building spec", () => {
    const massing = LANDMARKS["Kissam Center"]!.massing!;
    const u = massing.volumes.flatMap((v) => v.u), w = massing.volumes.flatMap((v) => v.w);
    for (const z of PLAN.zones) {
      expect(z.u[0], z.id).toBeGreaterThan(Math.min(...u) - 0.5);
      expect(z.u[1], z.id).toBeLessThan(Math.max(...u) + 0.5);
      expect(z.w[0], z.id).toBeGreaterThan(Math.min(...w) - 0.5);
      expect(z.w[1], z.id).toBeLessThan(Math.max(...w) + 0.5);
    }
    // The Great Hall rooms sit under the two gable volumes.
    const gables = massing.volumes.filter((v) => v.roof === "gable" && v.ridgeAlong === "u" && v.eave > 13);
    expect(gables).toHaveLength(2);
    for (const [hall, vol] of [[PLAN.features.hallA, gables[0]!], [PLAN.features.hallB, gables[1]!]] as const) {
      expect(hall.u[0]).toBeGreaterThan(vol.u[0] - 0.5);
      expect(hall.u[1]).toBeLessThan(vol.u[1] + 0.5);
      expect(hall.w[0]).toBeGreaterThan(vol.w[0] - 0.5);
      expect(hall.w[1]).toBeLessThan(vol.w[1] + 0.5);
    }
  });

  it("puts dining tables in the west hall and lobby, lounge furniture in the east hall, and furnishes the upper lounges", () => {
    const { taken } = kissamLayout();
    const inZone = (id: string, list: readonly KissamRect[]) => list.filter((r) => {
      const z = zone(id), [u, w] = center(r);
      return u > z.u[0] && u < z.u[1] && w > z.w[0] && w < z.w[1];
    }).length;
    expect(inZone("hallWestVoid", taken[0])).toBeGreaterThanOrEqual(4);
    expect(inZone("hallEastVoid", taken[0])).toBe(7); // a group with no room is left out, so count them all
    expect(inZone("hallEast", taken[0])).toBe(1);
    expect(inZone("lobby", taken[0])).toBeGreaterThanOrEqual(13);
    expect(taken[0].length).toBeGreaterThanOrEqual(20);
    expect(inZone("c210", taken[1])).toBeGreaterThanOrEqual(12);
    expect(inZone("c211", taken[1]) + inZone("c217", taken[1])).toBeGreaterThanOrEqual(4);
  });

  it("keeps the market fixtures off the walls and the furniture", () => {
    const { taken } = kissamLayout(), M = K.market, ck = M.checkout;
    const fixtures: KissamRect[] = [{ u: ck.u, w: [ck.front - ck.bow, ck.back] }, M.pillar, ...Object.values(M.island).map(([a, b, c, d]): KissamRect => ({ u: [a, b], w: [c, d] })),
      ...M.gondolas.w.map((w): KissamRect => ({ u: [M.gondolas.u[0] - M.gondolas.half, M.gondolas.u[1] + M.gondolas.half], w: [w - M.gondolas.half, w + M.gondolas.half] }))];
    for (const f of fixtures) for (const r of [...PLAN.levels[0].walls, ...taken[0]]) expect(overlaps(f, r), JSON.stringify([f, r])).toBe(false);
  });

  it("can walk from the porch door to every public room on level 1", () => {
    const { blockers } = kissamLayout();
    const canReach = reachable(0, blockers[0], [portal("westPorch").spawnU, portal("westPorch").spawnW]);
    const sv = PLAN.servery, f = PLAN.features;
    const a = (sv.from + sv.to) / 2, r = sv.radius - K.counterDepth / 2 - 1.0;
    const targets: Record<string, P> = {
      ...Object.fromEntries(PLAN.portals.map((p) => [`${p.id} door`, [p.spawnU, p.spawnW] as P])),
      "buffet line": [sv.center[0] + Math.cos(a) * r, sv.center[1] + Math.sin(a) * r],
      "market aisle": [f.market.u[0] + 5, f.market.w[0] + (f.market.w[1] - f.market.w[0]) * 0.465],
      "west Great Hall": center(zone("hallWestVoid")),
      "east Great Hall": center(zone("hallEastVoid")),
      "stair foot": [f.stairLower.u[0] - 0.8, mid(f.stairLower.w)],
      "west corridor": center(zone("corridor")),
    };
    for (const [name, p] of Object.entries(targets)) expect(canReach(p), name).toBe(true);
  });

  it("can walk from the top of the stair to every public room on level 2", () => {
    const { blockers } = kissamLayout();
    const up = PLAN.features.stairUpper, hole = zone("hole");
    const canReach = reachable(1, blockers[1], [mid(up.u), hole.w[0] - 0.8]);
    const doorA = PLAN.levels[1].openDoors.find((d) => d.u[0] > 155 && d.w[1] < -76)!;
    const targets: Record<string, P> = {
      "C210 middle aisle": center(PLAN.features.c210Room),
      "C216 back row from C216A": [doorA.u[1] + 0.8, mid(doorA.w)],
      "C216 front": [PLAN.features.c216Room.u[1] - 0.8, PLAN.classroom.front[1]],
      "C211 lounge": [zone("c211").u[0] + 4.5, zone("c211").w[0] + 4.7],
      "C217 lounge": [zone("c217").u[0] + 1.0, mid(zone("c217").w)],
      "upper lobby by the south windows": [zone("lobby2").u[0] + 1.0, zone("lobby2").w[1] - 1.0],
    };
    for (const [name, p] of Object.entries(targets)) expect(canReach(p), name).toBe(true);
  });

  it("climbs the main stair from level 1 to level 2 with the real walker", () => {
    vi.stubGlobal("window", new EventTarget());
    const engine = new NullEngine();
    const scene = new Scene(engine);
    try {
      const built = buildKissamInterior();
      const mat = new StandardMaterial("m", scene);
      for (const m of [built.solid, built.storeys![0]!.solid]) addSolid(scene, m)!.material = mat;
      const keys = new EventTarget();
      vi.stubGlobal("window", keys);
      const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0, z: 0 });
      walker.setIndoors(true);
      const f = PLAN.features, g = PLAN.grid;
      const go = (to: P, maxSec: number) => {
        const p = walker.pose;
        const [tx, tz] = gridPoint(g, to[0], to[1]);
        walker.placeAt(p.x, p.y, p.z, Math.atan2(tx - p.x, tz - p.z));
        keys.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyW" }));
        for (let i = 0; i < maxSec * 60; i++) {
          scene.incrementRenderId();
          walker.update(1 / 60);
          const q = walker.pose;
          if (Math.hypot(q.x - tx, q.z - tz) < 0.15) break;
        }
        keys.dispatchEvent(Object.assign(new Event("keyup"), { code: "KeyW" }));
        for (let i = 0; i < 20; i++) { scene.incrementRenderId(); walker.update(1 / 60); }
        const [u, w] = toGrid(g, walker.pose.x, walker.pose.z);
        return { u, w, y: walker.pose.y };
      };
      const [sx, sz] = gridPoint(g, f.stairLower.u[0] - 1.2, mid(f.stairLower.w));
      walker.placeAt(sx, 0.05, sz, 0);
      for (let i = 0; i < 30; i++) { scene.incrementRenderId(); walker.update(1 / 60); }
      expect(walker.pose.y).toBeCloseTo(0, 1);
      const landing = go([mid(f.stairLanding.u), mid(f.stairLanding.w)], 8);
      expect(landing.y, `landing at ${landing.u.toFixed(2)}, ${landing.w.toFixed(2)}`).toBeCloseTo(13 * K.stairRiser, 1);
      const top = go([mid(f.stairUpper.u), zone("hole").w[0] - 1.2], 8);
      expect(top.y, `top at ${top.u.toFixed(2)}, ${top.w.toFixed(2)}`).toBeCloseTo(PLAN.levels[1].y, 1);
      // And back down to level 1.
      go([mid(f.stairUpper.u), mid(f.stairLanding.w)], 8);
      const down = go([f.stairLower.u[0] - 1.2, mid(f.stairLower.w)], 8);
      expect(down.y).toBeCloseTo(0, 1);
    } finally {
      scene.dispose();
      engine.dispose();
    }
  }, 20_000); // hundreds of walker frames against one large collision mesh, slow on a busy machine

  it("drops the player inside the door nearest the one used outside and lets them leave", () => {
    const massing = LANDMARKS["Kissam Center"]!.massing!;
    const built = buildKissamInterior();
    const outside = massing.doors ?? [];
    const expected = ["westPorch", "eastHall", "eastHall", "southLawn"];
    expect(outside).toHaveLength(expected.length);
    outside.forEach((d, i) => {
      const [x, z] = gridPoint(PLAN.grid, d.u, d.w);
      const door: BuildingEntrance = { building: K.buildingId, x, z, y: 2.2, nx: 0, nz: 1, width: 1.5, height: 2.7 };
      const arrival = built.spawn(door);
      const want = portal(expected[i]!);
      const [sx, sz] = gridPoint(PLAN.grid, want.spawnU, want.spawnW);
      expect(Math.hypot(arrival.x - sx, arrival.z - sz), `door ${i}`).toBeLessThan(1e-6);
      expect(arrival.y).toBe(K.elevation);
    });
    for (const [i, p] of PLAN.portals.entries()) {
      const s = p.flip ? -1 : 1;
      const [iu, iw] = p.axis === "u" ? [p.at[0] + s * 0.6, p.at[1]] : [p.at[0], p.at[1] + s * 0.6];
      const [x, z] = gridPoint(PLAN.grid, iu, iw);
      expect(walkingDoor(built.exits, { x, y: K.elevation, z }), p.id).toBe(built.exits[i]);
    }
  });

  it("steps the classroom down toward the screen and keeps its doors at floor level", () => {
    const cr = PLAN.classroom;
    const heights = [12, ...[...cr.rows].reverse(), 1].map((r) => tierHeight(PLAN, r));
    for (let i = 1; i < heights.length; i++) expect(heights[i]!).toBeLessThan(heights[i - 1]!);
    expect(heights[heights.length - 1]).toBeGreaterThanOrEqual(-K.pitDepth);
    const room = classroomBounds();
    const inside = (p: P) => room.every(([a, b, c]) => a * p[0] + b * p[1] <= c + 1e-9);
    expect(inside(center(PLAN.features.c216Room))).toBe(true);
    for (const d of PLAN.levels[1].openDoors.filter((q) => q.u[0] > 155 && q.u[1] < 157)) {
      const p: P = [d.u[1] + 0.3, mid(d.w)];
      expect(tierHeight(PLAN, Math.hypot(p[0] - cr.front[0], p[1] - cr.front[1]))).toBe(0);
    }
  });

  it("cuts the voids out of the level 1 ceilings", () => {
    const holes = openAbove(PLAN);
    expect(holes.length).toBe(5);
    expect(subtractRect({ u: [0, 4], w: [0, 4] }, [{ u: [1, 2], w: [-1, 5] }])).toEqual([{ u: [0, 1], w: [0, 4] }, { u: [2, 4], w: [0, 4] }]);
    expect(subtractRect({ u: [0, 4], w: [0, 4] }, [{ u: [5, 6], w: [0, 1] }])).toEqual([{ u: [0, 4], w: [0, 4] }]);
  });
});
