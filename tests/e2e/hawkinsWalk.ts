// npx tsx tests/e2e/hawkinsWalk.ts
// Walks the real player (keyboard, collisions) up the Hawkins Field stairs: the grand stair at Gate 1, the outside stair on the Jess
// Neely side, and an aisle of the grandstand. Logs feet height over the terrain base and fails if a flight cannot be climbed.
import assert from "node:assert/strict";
import type { Walker } from "../../src/player/walker";
import { gridPoint } from "../../shared/grid";
import { openGame } from "./openGame";

type Hooks = { walker: Pick<Walker, "placeAt" | "body"> & { yaw: number }; heightAt(x: number, z: number): number };
type Pt = [number, number];
/** Right field building frame of shared/fitHawkinsField.ts: a north along 25th Avenue, b east of the street face. */
const building = (a: number, b: number): Pt => { const [x, z] = gridPoint(7, a, b); return [-344.6 + x, -594.2 + z]; };
const only = process.argv[2];

const { page, close, errors } = await openGame();
let failed = false;
try {
  async function climb(name: string, from: Pt, to: Pt, height: number, seconds: number): Promise<void> {
    if (only && !name.includes(only)) return;
    await page.evaluate(({ from, yaw }) => {
      const { walker, heightAt } = window as unknown as Hooks;
      walker.placeAt(from[0]!, heightAt(from[0]!, from[1]!) + 0.4, from[1]!, yaw);
    }, { from, yaw: Math.atan2(to[0] - from[0], to[1] - from[1]) });
    await page.waitForTimeout(6000); // chunk collisions stream in slowly on software rendering
    const feet = () => page.evaluate(() => { const { walker } = window as unknown as Hooks; const p = walker.body.position; return [p.x, p.y - walker.body.ellipsoid.y, p.z] as const; });
    const start = await feet();
    let last = start;
    await page.keyboard.down("w");
    try {
      for (let t = 0; t < seconds * 5 && Math.hypot(last[0] - to[0], last[2] - to[1]) > 0.7; t++) {
        await page.evaluate((yaw) => { (window as unknown as Hooks).walker.yaw = yaw; }, Math.atan2(to[0] - last[0], to[1] - last[2]));
        await page.waitForTimeout(200);
        last = await feet();
      }
    } finally { await page.keyboard.up("w"); }
    const rise = last[1] - start[1], short = Math.hypot(last[0] - to[0], last[2] - to[1]);
    console.log(`${name}: rose ${rise.toFixed(2)} m, stopped ${short.toFixed(2)} m from the goal`);
    if (Math.abs(rise - height) > 0.6 || short > 1) { failed = true; console.error(`  expected about ${height} m and to arrive`); }
  }
  await climb("gate stair", building(31.7, 4), building(31.7, -14.4), 6.9, 60);
  await climb("jess neely stair", building(-1.45, -20.5), building(-1.45, -2.4), 8.4, 60);
  await climb("grandstand aisle", [-448.2, -575.2], [-449.2, -586.2], 5.6, 40);
  assert.deepEqual(errors, []);
} finally { await close(); }
process.exit(failed ? 1 : 0);
