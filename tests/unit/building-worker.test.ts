import { expect, it, vi } from "vitest";
import { entranceObstacles, generateBuildingChunk, type BuildingJson, type SpecJson } from "../../src/world/buildingChunkGeometry";
import { VERTS } from "../../src/world/terrainMath";

it("returns the same packed chunk as local generation and transfers its buffers", async () => {
  const building: BuildingJson = {
    id: "fixture", footprint: [[12, 12], [24, 12], [24, 22], [12, 22]], height: 9,
  };
  const buildings = [building];
  const specs = new Map<string, SpecJson>();
  const heightAt = () => 3;
  const generation = generateBuildingChunk(buildings, specs, heightAt, entranceObstacles(buildings, specs, heightAt));
  let expected = generation.next();
  while (!expected.done) expected = generation.next();
  const scope = { onmessage: (_event: { data: unknown }) => {}, postMessage: vi.fn() };
  vi.stubGlobal("self", scope);
  const fetched = vi.fn();
  vi.stubGlobal("fetch", fetched);
  try {
    await import("../../src/world/buildingWorker");
    await scope.onmessage({ data: { version: "fixture", grids: new Map([["0,0", new Float32Array(VERTS * VERTS).fill(3)]]),
      stored: true, buildings: new Blob([JSON.stringify(buildings)]), specs: new Blob(["[]"]) } });
    await scope.onmessage({ data: { id: 1, key: "0,0" } });
    expect(scope.postMessage.mock.calls).toEqual([
      [{ id: 1, chunk: expected.value }, { transfer: expect.arrayContaining([expect.any(ArrayBuffer)]) }],
      [{ saved: 1, storeStuck: false }, { transfer: [] }],
    ]);
    expect(fetched).not.toHaveBeenCalled(); // a stalled download here froze the loading bar on phones
    const [{ chunk }, { transfer }] = scope.postMessage.mock.calls[0]!;
    expect(chunk.walls[0].mesh.positions.length).toBeGreaterThan(0);
    expect(transfer).toContain(chunk.walls[0].mesh.positions.buffer);
    expect(transfer).toContain(chunk.casters.indices.buffer);
    expect(chunk.casters.colors).toHaveLength(chunk.casters.positions.length / 3 * 4);
    expect(transfer).toContain(chunk.casters.colors.buffer);
  } finally {
    vi.unstubAllGlobals();
  }
});
