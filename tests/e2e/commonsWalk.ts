// npx tsx tests/e2e/commonsWalk.ts [name filter]
// Walks the real player (keyboard, collisions, terrain) to every Ingram Commons door, along the walk in front of every house, and over the routes: the main stair and the switchback ramp to Hank
// Ingram, the curved stairs, Memorial's stair, the statue terrace, Gillette's bridge and the Commons Center terrace. Heights are above the origin ground.
import assert from "node:assert/strict";
import type { Massing } from "../../shared/buildingSpecs";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { COMMONS_CENTER } from "../../shared/commonsCenterFit";
import { fromDoor } from "../../shared/commonsHouseKit";
import { RAMP } from "../../shared/commonsGrounds";
import { gridPoint } from "../../shared/grid";
import type { Walker } from "../../src/player/walker";
import { openGame } from "./openGame";

type Hooks = { walker: Pick<Walker, "placeAt" | "body"> & { yaw: number }; heightAt(x: number, z: number): number };
type Xz = [number, number];
const UPPER = 10.35;
const ROUTES: { name: string; points: Xz[]; end?: number; door?: true }[] = [
  { name: "drive to Hank Ingram by the main stair", points: [[530.7, -803], [530.2, -812], [529.3, -819.6], [531.4, -821.4], [532, -825]], end: 10.53 },
  { name: "drive to Hank Ingram by the ramp", points: [[521.5, -804.5], ...RAMP.map(([x, z]): Xz => [x, z]), [528.6, -820.4]], end: UPPER },
  { name: "ramp back down", points: [[528.6, -820.4], ...[...RAMP].reverse().map(([x, z]): Xz => [x, z]), [521.5, -804.5]] },
  { name: "west curved stair to the statue", points: [[481.5, -801.5], [483.9, -807.6], [488.4, -812.6], [493.5, -816.6], [499.6, -817.6], [499, -816.2]], end: UPPER },
  { name: "east curved stair", points: [[521.5, -803.8], [517, -808.6], [516.4, -810.8], [512.3, -815.2], [506, -818.4]], end: UPPER },
  { name: "Memorial's stair", points: [[476.8, -799], [475.95, -806.8], [475.2, -813.2], [476.5, -815.2]] },
  { name: "Gillette's bridge to the door", points: [[412.8, -830], [414.6, -816.5], [415.2, -806], [415.5, -802.3]], end: 13.1 },
  { name: "under Gillette's bridge", points: [[424, -811], [415.3, -810], [407, -809.1]] },
  { name: "lawn walk onto the Commons Center terrace", points: [[483.5, -761], [490.5, -752.8], [494.4, -750.7], [500, -746.5], [504, -742]], end: 7.95 },
  { name: "lower walk up the terrace's west steps", points: [[482.5, -741.5], [486.6, -741.2], [492.2, -741.2]], end: 7.95 },
];

// How far out from each front door the walk along the house runs, and from where one can walk straight at the door.
const NAMES: Record<string, { name: string; walk?: number; from: number }> = {
  "way/307017788": { name: "West", walk: 8.3, from: 15 }, "way/307017789": { name: "North", walk: 7.3, from: 14 }, "way/370613542": { name: "East", walk: 8.2, from: 15 },
  "way/422234455": { name: "Gillette", from: 20 }, "way/422239142": { name: "Memorial", walk: 8.1, from: 16 }, "way/544597172": { name: "Hank Ingram", walk: 9.4, from: 7 },
  "way/544597173": { name: "Stambaugh", from: 8 }, "way/544597174": { name: "Murray", walk: 8.1, from: 14 }, "way/544597175": { name: "Crawford", walk: 5.5, from: 12 },
  "way/544597176": { name: "Sutherland", walk: 3.5, from: 11 }, "way/370608816": { name: "Commons Center", from: 10 },
};
for (const [id, m] of [...Object.entries(CAMPUS_FITS_COMMONS), ...Object.entries(COMMONS_CENTER)] as [string, Massing][]) {
  const { name, walk, from } = NAMES[id]!;
  m.doors!.forEach((d, i) => {
    const s = d.flip ? -1 : 1, [x, z] = gridPoint(m.grid, d.u, d.w), g = m.grid + (d.turn ?? 0), [dx, dz] = d.axis === "w" ? gridPoint(g, 0, s) : gridPoint(g, s, 0);
    const start = i === 0 ? from : name === "Commons Center" ? 8 : name === "Stambaugh" ? 13 : 6;
    ROUTES.push({ name: `${name} door ${i + 1}`, points: [start, start / 2, 1].map((out): Xz => [x + dx * out, z + dz * out]), door: true });
  });
  if (walk) ROUTES.push({ name: `${name} front walk`, points: [-13, -5, 5, 13].map((side) => gridPoint(m.grid, ...fromDoor(m.doors![0]!, walk, side)) as Xz) });
}

// Name filters split by commas, or "2/4" for the second of four shares, so several runs can split the routes.
const only = process.argv[2], share = /^(\d+)\/(\d+)$/.exec(only ?? "");
const chosen = ROUTES.filter((r, i) => !only || (share ? i % Number(share[2]) === Number(share[1]) - 1 : only.split(",").some((n) => r.name.includes(n))));
const { page, close, errors } = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 960, height: 540, args: [] });
const failures: string[] = [];
try {
  if (process.env.E2E_RENDER === "software") await page.evaluate(() => { // draw nothing: only movement and collisions matter here
    const { scene } = (window as unknown as { game: { scene: { activeCamera: { layerMask: number } | null } } }).game;
    if (scene.activeCamera) scene.activeCamera.layerMask = 0;
  });
  for (const { name, points, end, door } of chosen) {
    const [a, b] = [points[0]!, points[1]!];
    await page.evaluate(({ a, yaw }) => {
      const { walker, heightAt } = window as unknown as Hooks;
      walker.placeAt(a[0]!, heightAt(a[0]!, a[1]!) + 0.05, a[1]!, yaw);
    }, { a, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) });
    await page.waitForTimeout(2500);
    let leg = 1, arrived = false, jump = 0, where = "", last: number | undefined, at = { x: 0, y: 0, z: 0 };
    await page.keyboard.down("w");
    let still = 0, from = { x: Infinity, z: Infinity };
    while (!arrived && still < 60) { // about four seconds without half a metre of progress is a wall
      at = await page.evaluate(() => {
        const { walker } = window as unknown as Hooks, p = walker.body.position;
        return { x: p.x, z: p.z, y: p.y - walker.body.ellipsoid.y };
      });
      if (Math.hypot(at.x - from.x, at.z - from.z) > 0.5) { still = 0; from = { x: at.x, z: at.z }; } else still++;
      if (last !== undefined) { const d = Math.abs(at.y - last); if (d > jump) { jump = d; where = `${at.x.toFixed(1)}, ${at.z.toFixed(1)}`; } }
      last = at.y;
      while (leg < points.length - 1 && Math.hypot(points[leg]![0] - at.x, points[leg]![1] - at.z) < 0.6) leg++;
      const target = points[leg]!;
      arrived = leg === points.length - 1 && Math.hypot(target[0] - at.x, target[1] - at.z) < 0.6;
      await page.evaluate((yaw) => { (window as unknown as Hooks).walker.yaw = yaw; }, Math.atan2(target[0] - at.x, target[1] - at.z));
      await page.waitForTimeout(60);
    }
    await page.keyboard.up("w");
    if (door) await page.waitForTimeout(300);
    const prompt = door ? await page.evaluate(() => (window as unknown as { buildingAccess: { prompt: string } }).buildingAccess.prompt) : "";
    const ok = arrived && (!door || prompt !== "") && (end === undefined || Math.abs(at.y - end) < 0.12);
    console.log(`${ok ? "ok  " : "FAIL"} ${name}: leg ${leg}/${points.length - 1}, at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}, feet ${at.y.toFixed(2)}${end === undefined ? "" : ` (want ${end})`}, largest step ${jump.toFixed(2)} at ${where}${door ? `, prompt "${prompt}"` : ""}`);
    if (!ok) failures.push(name);
  }
  assert.deepEqual(failures, []);
  assert.deepEqual(errors, []);
} finally {
  await close();
}
