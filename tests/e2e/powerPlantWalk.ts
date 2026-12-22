// Run with npx tsx tests/e2e/powerPlantWalk.ts after npm run build:specs.
import assert from "node:assert/strict";
import { gridPoint, toGrid } from "../../shared/grid";
import { PLANT_GRID } from "../../shared/plantKit";
import { CONFIG } from "../../src/core/config";
import type { Walker } from "../../src/player/walker";
import { openGame } from "./openGame";

type Hooks = { walker: Pick<Walker, "placeAt" | "pose"> & { yaw: number }; heightAt(x: number, z: number): number };
type Point = [number, number];
const { page, close, errors } = await openGame();

async function walk(name: string, route: Point[]): Promise<void> {
  const points = route.map(([u, w]) => gridPoint(PLANT_GRID, u, w));
  const [x, z] = points[0]!, [nx, nz] = points[1]!;
  await page.evaluate(({ x, z, yaw }) => {
    const { walker, heightAt } = window as unknown as Hooks;
    walker.placeAt(x, heightAt(x, z) + 0.05, z, yaw);
  }, { x, z, yaw: Math.atan2(nx - x, nz - z) });
  await page.waitForTimeout(1500);
  await page.keyboard.down("w");
  try {
    for (const [i, [tx, tz]] of points.slice(1).entries()) {
      const [px, pz] = points[i]!;
      const seconds = Math.hypot(tx - px, tz - pz) / CONFIG.student.walk;
      try {
        await page.waitForFunction(({ tx, tz }) => {
          const { walker } = window as unknown as Hooks;
          const { x, z } = walker.pose;
          walker.yaw = Math.atan2(tx - x, tz - z);
          return Math.hypot(tx - x, tz - z) < 0.4;
        }, { tx, tz }, { timeout: (seconds * 2 + 5) * 1000 });
      } catch (cause) {
        const pos = await page.evaluate(() => (window as unknown as Hooks).walker.pose);
        throw new Error(`${name} stopped at ${toGrid(PLANT_GRID, pos.x, pos.z)} heading to ${route[i + 1]}`, { cause });
      }
    }
    console.log("Reached", name);
  } finally { await page.keyboard.up("w"); }
}

try {
  await walk("east lane through the pipe bridge", [[-200, 228], [-228, 228], [-236, 205], [-240, 185]]);
  await walk("alley around the board fence", [[-229, 163], [-180, 163], [-177.2, 163], [-177, 183.5], [-172, 184.8]]);
  await walk("24th Avenue drive", [[-279, 170], [-270, 170]]);
  await walk("pedestrian gate", [[-279, 175.5], [-270, 175.5]]);
  await walk("trailer gap", [[-260.4, 162], [-260.4, 174]]);
  assert.deepEqual(errors, []);
} finally { await close(); }
