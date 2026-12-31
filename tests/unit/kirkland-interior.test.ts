import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { kirklandU, kirklandW } from "../../shared/kirklandPlan";
import { CONFIG } from "../../src/core/config";
import { buildKirklandInterior } from "../../src/world/kirklandInterior";
import { addSolid, bodyWalker, type Spot } from "../support/walk";

const K = CONFIG.kirklandInterior;

describe("Kirkland interior", () => {
  const built = buildKirklandInterior(), floors = [built, ...built.storeys!];
  const scene = new Scene(new NullEngine());
  for (const data of [built.walk, ...floors.map((f) => f.solid)]) addSolid(scene, data);
  const walk = bodyWalker(scene, (u, w) => gridPoint(K.grid, u, w));

  it("has four floors, two elevator cars on each, and exits", () => {
    expect(built.storeys).toHaveLength(3);
    expect(built.elevators).toHaveLength(8);
    expect(built.exits.some((e) => e.name === "Exit: Front doors")).toBe(true);
    expect(built.exits.length).toBeGreaterThanOrEqual(4);
  });

  it("stays light: triangles and lamps", () => {
    const triangles = floors.flatMap((f) => [f.solid, f.detail, f.glow, f.glass]).reduce((sum, m) => sum + m.indices.length / 3, 0);
    expect(triangles).toBeLessThan(40_000);
    for (const f of floors) expect(f.lights.length).toBeLessThanOrEqual(8);
  });

  for (const s of K.stairs) for (let i = 0; i < 3; i++) {
    it(`climbs the stair at w ${s.inner} from floor ${i + 1} and back down`, () => {
      const mid = (s.outer + s.inner) / 2, first = (s.outer + mid) / 2, last = (mid + s.inner) / 2, landing = (s.turn + s.end) / 2;
      const route: Spot[] = [[s.entry - 0.5, first], [s.entry, first], [landing, first], [landing, last], [s.entry, last], [s.entry - 0.5, last]];
      const up = walk(i * K.storey, route), down = walk((i + 1) * K.storey, [...route].reverse());
      expect(up.stuck).toBeUndefined();
      expect(up.y).toBeCloseTo((i + 1) * K.storey, 1);
      expect(down.stuck).toBeUndefined();
      expect(down.y).toBeCloseTo(i * K.storey, 1);
    });
  }

  // Level 1 trace pixels.
  const routes: Record<string, Spot[]> = {
    "south stair hall to north stair hall, past the seats": [[250, 765], [304, 765], [318, 740], [485, 740], [499, 765], [550, 765]],
    "the same on the front side": [[250, 765], [304, 765], [318, 792], [485, 792], [499, 765], [550, 765]],
    "elevators to the front vestibule": [[405, 697], [401.5, 720], [401.5, 811], [401.5, 850]],
    "lobby to 204": [[401.5, 765], [401.5, 792], [328, 792], [328, 830]],
    "lobby to 215": [[401.5, 765], [401.5, 738], [479, 738], [479, 708]],
  };
  for (const [name, route] of Object.entries(routes)) {
    it(`walks level 2: ${name}`, () => {
      const spots = route.map(([x, y]): Spot => [kirklandU(y), kirklandW(x)]);
      for (const way of [spots, [...spots].reverse()]) {
        const end = walk(K.storey, way);
        expect(end.stuck).toBeUndefined();
        expect(end.y).toBeCloseTo(K.storey, 1);
      }
    });
  }
});
