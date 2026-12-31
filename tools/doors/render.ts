// Takes a picture of every room as seen through its outside door, for the doorways the street sees (src/systems/doorPictures.ts), into public/doors.
// Run again after an interior with a way in is added or changed: ./node_modules/.bin/tsx tools/doors/render.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openGame } from "../../tests/e2e/openGame";
import { CONFIG } from "../../src/core/config";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";

const { px, rooms: { cols } } = CONFIG.crowd.social.door.pictures, MASKS = CONFIG.render;
const rings = new Map((JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: [number, number][] }[]).map((b) => [b.id, b.footprint]));

interface Dev {
  game: { scene: object }; walker: { placeAt(x: number, y: number, z: number, yaw: number): void }; heightAt(x: number, z: number): number; strollers: { survey: () => void };
  buildingAccess: { preload(id: string): Promise<boolean>; doors: BuildingEntrance[]; doorsTo(id: string): BuildingEntrance[]; visit(id: string): object | null; leave(): void; outsideOf(way: BuildingEntrance): BuildingEntrance | undefined; layout: { meshes: object[]; exits: BuildingEntrance[] } };
  shots: string[];
}

const { page, errors, close } = await openGame(undefined, { port: 5248, width: 320, height: 240, args: [], query: "quality=low" });
const doors: Record<string, [number, number, number][]> = {};
try {
  const ids = await page.evaluate(async () => {
    const w = window as unknown as Dev, m = (await import("/src/systems/buildingAccess.ts" as string)) as { interiorBuildingIds: Set<string> };
    w.strollers.survey = () => {}; w.shots = [];
    return [...m.interiorBuildingIds];
  });
  let place = 1; // the first stays white
  const seen = new Map<string, number>();
  for (const id of ids) {
    const ring = rings.get(id);
    if (!ring?.length) { console.log(id, "is not on the map"); continue; }
    const mid = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k as 0 | 1], 0) / ring.length) as [number, number];
    const found = await page.evaluate(async ([id, [x, z], first, shared, already]) => {
      const w = window as unknown as Dev, A = w.buildingAccess, wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
      const { pictureThrough } = (await import("/src/systems/doorPictures.ts" as string)) as typeof import("../../src/systems/doorPictures"), { exitDoor } = (await import("/src/systems/roomDoor.ts" as string)) as typeof import("../../src/systems/roomDoor");
      w.walker.placeAt(x, w.heightAt(x, z) + 1, z, 0);
      for (let t = 0; t < 80 && !A.doorsTo(id).length; t++) await wait(100);
      await wait(200);
      await A.preload(id);
      if (!A.visit(id)) return [];
      const made: { building: string; x: number; z: number; place: number; fresh: boolean }[] = [], known = new Map<string, number>(already);
      let next = first;
      for (const exit of A.layout.exits) {
        const out = A.outsideOf(exit);
        if (!out || made.some((q) => q.x === out.x && q.z === out.z)) continue;
        const key = `${out.building}:${out.x.toFixed(2)},${out.z.toFixed(2)}`, old = known.get(key);
        if (old !== undefined) { made.push({ building: out.building, x: out.x, z: out.z, place: old, fresh: false }); continue; }
        const way = exitDoor(exit, A.layout.meshes as never) ?? exit;
        w.walker.placeAt(way.x + way.nx, way.y, way.z + way.nz, 0); // lights up its floor
        await wait(150);
        const shot = await pictureThrough(w.game.scene as never, way, (m) => m.isVisible && (m.layerMask & shared) === 0);
        w.shots.push(btoa(shot.reduce((s, v) => s + String.fromCharCode(v), "")));
        known.set(key, next);
        made.push({ building: out.building, x: out.x, z: out.z, place: next++, fresh: true });
      }
      A.leave();
      return made;
    }, [id, mid, place, MASKS.outdoorLayerMask, [...seen.entries()]] as const);
    for (const f of found) {
      if (f.fresh) { seen.set(`${f.building}:${f.x.toFixed(2)},${f.z.toFixed(2)}`, f.place); place++; }
      if (!doors[f.building]?.some(([x, z]) => x === f.x && z === f.z)) (doors[f.building] ??= []).push([f.x, f.z, f.place]);
    }
    console.log(id, found.length);
  }
  const rows = Math.ceil(place / cols);
  const url = await page.evaluate(([px, cols, rows]) => {
    const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!;
    canvas.width = cols * px; canvas.height = rows * px;
    g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
    (window as unknown as Dev).shots.forEach((shot, i) => {
      const n = i + 1, from = Uint8Array.from(atob(shot), (c) => c.charCodeAt(0)), image = g.createImageData(px, px);
      for (let y = 0; y < px; y++) image.data.set(from.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4); // rows run bottom up
      g.putImageData(image, (n % cols) * px, (rows - 1 - Math.floor(n / cols)) * px);
    });
    return canvas.toDataURL("image/webp", 0.8);
  }, [px, cols, rows] as const);
  mkdirSync("public/doors", { recursive: true });
  const file = Buffer.from(url.split(",")[1]!, "base64");
  writeFileSync("public/doors/rooms.webp", file);
  writeFileSync("public/doors/rooms.json", JSON.stringify({ rows, doors: Object.fromEntries(Object.entries(doors).map(([id, list]) => [id, list.map(([x, z, n]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100, n])])) }));
  console.log(`${place - 1} pictures, ${cols * px} by ${rows * px}, ${Math.round(file.length / 1024)} KB`, errors.slice(0, 3));
} finally {
  await close();
}
