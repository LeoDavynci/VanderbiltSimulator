import { Mesh, NullEngine, Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gridPoint, toGrid } from "../../shared/grid";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { WARREN, MOORE } from "../../shared/warrenMooreFit";
import { Input } from "../../src/core/input";
import { Walker } from "../../src/player/walker";
import { taken } from "../../src/props/roomPeopleMath";
import { planBuildingEntrances, walkingDoor } from "../../src/world/buildingEntrances";
import { R } from "../../src/world/residenceParts";
import { buildResidence } from "../../src/world/warrenInterior";

type P = [number, number];
afterEach(() => vi.unstubAllGlobals());
describe("Warren and Moore", () => {
  for (const [id, massing, levels] of [
    [R.warren, WARREN, "012345"],
    [R.moore, MOORE, "123456"],
  ] as const) {
    it("connects every outside door and lift at " + id, () => {
      const b = buildResidence(id);
      const entrances = planBuildingEntrances({ id, massing }, 0, [], () => 0);
      expect(b.exits).toHaveLength(entrances.length);
      for (const e of entrances) {
        const target = walkingDoor(b.exits, b.spawn(e));
        expect(target).toBeDefined();
        expect(b.outsideFor!(target!, entrances)).toBe(e);
      }
      expect([...new Set(b.elevators!.map((e) => e.floor))].sort().join("")).toBe(levels);
      for (const e of b.elevators!) expect(walkingDoor(b.elevators!, e.arrive)).toBe(e);
      const layers = [b, ...b.storeys!];
      expect(layers).toHaveLength(6);
      expect(b.roomDoors!.filter((d) => d.name === "Kitchen")).toHaveLength(2);
      expect(b.roomDoors!.filter((d) => d.name === "B208")).toHaveLength(id === R.warren ? 1 : 0);
      expect(b.clear!.indices.length).toBeGreaterThan(0);
      expect(b.roomDoors!.filter((d) => d.name === "lounge doors" && d.leaves.length === 2)).toHaveLength(2);
      if (id === R.warren) {
        const close = b.roomDoors!.find((d) => d.name === "B208")!.leaves[0]!.data;
        const plate = close.uvs.flatMap((v, i) => (i % 2 && v >= 0.5 ? [(i - 1) / 2] : []));
        expect(plate).toHaveLength(4);
        expect(plate.every((i) => close.positions[i * 3 + 2]! < 0)).toBe(true);
        expect(b.roomDoors!.find((d) => d.name === "B234")?.y).toBeCloseTo(R.elevation + R.rise);
      }
      const rooms = b.roomDoors!.map((d) => d.name).filter((n) => /^[AB]\d/.test(n));
      expect(rooms.every((n) => /^[AB]\d{3}[A-E]?$/.test(n))).toBe(true);
      expect(new Set(rooms).size).toBe(rooms.length);
      expect(layers.filter((l) => l.renderGroup === "atrium")).toHaveLength(2);
      for (const l of layers) {
        expect(l.lights.length).toBeLessThanOrEqual(10);
        expect(l.lights.length).toBeGreaterThan(0);
        for (const m of [l.solid, l.glow, l.detail]) {
          expect(m.positions.every(Number.isFinite)).toBe(true);
          expect(m.positions.length * 4).toEqual(m.colors.length * 3);
          expect(m.indices.every((i) => i >= 0 && i * 3 < m.positions.length)).toBe(true);
        }
        for (const chair of l.seats!.filter((s) => s.playerOnly)) expect(taken(chair)).toBe(false);
      }
    });
  }
  it("climbs the main stair from level 1 to level 2 with the real walker", () => {
    vi.stubGlobal("window", new EventTarget());
    const engine = new NullEngine();
    const scene = new Scene(engine);
    try {
      const built = buildResidence(R.warren);
      const mat = new StandardMaterial("m", scene);
      for (const m of [built.solid, built.storeys!.find((f) => f.id === "2")!.solid, built.walk!]) {
        const mesh = new Mesh("solid", scene);
        const v = new VertexData();
        v.positions = m.positions;
        v.indices = m.indices;
        v.normals = m.normals;
        v.applyToMesh(mesh);
        mesh.material = mat;
        mesh.checkCollisions = true;
        mesh.computeWorldMatrix(true);
      }
      const keys = new EventTarget();
      vi.stubGlobal("window", keys);
      const walker = new Walker(scene, new Input(new EventTarget() as HTMLCanvasElement), { x: 0, y: 0, z: 0 });
      walker.setIndoors(true);
      const g = KISSAM_GRID + 90;
      const [u0, w0] = toGrid(g, ...gridPoint(KISSAM_GRID, 211, -79.65));
      const go = (to: P, maxSec: number) => {
        const p = walker.pose;
        const [tx, tz] = gridPoint(g, u0 + to[0], w0 + to[1]);
        walker.placeAt(p.x, p.y, p.z, Math.atan2(tx - p.x, tz - p.z));
        keys.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyW" }));
        for (let i = 0; i < maxSec * 60; i++) {
          scene.incrementRenderId();
          walker.update(1 / 60);
          const q = walker.pose;
          if (Math.hypot(q.x - tx, q.z - tz) < 0.15) break;
        }
        keys.dispatchEvent(Object.assign(new Event("keyup"), { code: "KeyW" }));
        for (let i = 0; i < 20; i++) {
          scene.incrementRenderId();
          walker.update(1 / 60);
        }
        const [u, w] = toGrid(g, walker.pose.x, walker.pose.z);
        return { u: u - u0, w: w - w0, y: walker.pose.y };
      };
      const [sx, sz] = gridPoint(g, u0 - 3, w0 + 0.6);
      walker.placeAt(sx, 0.05, sz, 0);
      const landing = go([-3, 6.97], 6);
      expect(landing.y, JSON.stringify(landing)).toBeCloseTo(R.rise / 2, 1);
      go([-4.55, 6.97], 2);
      const top = go([-4.55, 0.52], 6);
      expect(top.y, JSON.stringify(top)).toBeCloseTo(R.rise, 1);
      go([-4.55, 6.97], 6);
      go([-3, 6.97], 2);
      const bottom = go([-3, 0.6], 6);
      expect(bottom.y, JSON.stringify(bottom)).toBeCloseTo(0, 1);
    } finally {
      scene.dispose();
      engine.dispose();
    }
  }, 30000);
});
