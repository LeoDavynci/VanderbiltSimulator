import { expect, it, vi } from "vitest";
import { type ChunkLayer, ChunkManager } from "../../src/world/chunkManager";

it("builds whichever chunk is ready first while loading, then settles once", async () => {
  const done = new Map<string, () => void>(), built: string[] = [], settle = vi.fn();
  const layer: ChunkLayer = {
    name: "fixture", settle, unload: () => {},
    prepare: (cx, cz) => new Promise<void>((resolve) => { done.set(`${cx},${cz}`, resolve); }),
    load: (cx, cz) => { built.push(`${cx},${cz}`); },
  };
  let loading = true;
  const manager = new ChunkManager(() => ({ x: 1, z: 1 }), new Set(["0,0", "1,0", "0,1"]), [layer], () => loading);
  manager.update();
  expect([...done.keys()].sort()).toEqual(["0,0", "0,1", "1,0"]); // all handed out at once
  expect(built).toEqual([]);

  done.get("0,1")!();
  await new Promise((resolve) => setTimeout(resolve));
  manager.update();
  expect(built).toEqual(["0,1"]);
  expect(manager.areaReady).toBe(false);
  expect(manager.areaPart).toBeCloseTo(1 / 3);

  for (const finish of done.values()) finish();
  await new Promise((resolve) => setTimeout(resolve));
  manager.update();
  expect([...built].sort()).toEqual(["0,0", "0,1", "1,0"]);
  expect(manager.areaReady).toBe(true);
  expect(settle).not.toHaveBeenCalled();

  loading = false;
  manager.update();
  manager.update();
  expect(settle).toHaveBeenCalledOnce();
});
