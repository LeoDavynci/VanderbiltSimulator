// Run with npx tsx tests/e2e/powerPlantWalk.ts after npm run build:specs.
import assert from "node:assert/strict";
import { gridPoint, toGrid } from "../../shared/grid";
import { PLANT_GRID, plantGates } from "../../shared/plantKit";
import { CONFIG } from "../../src/core/config";
import type { Walker } from "../../src/player/walker";
import { openGame } from "./openGame";

type Hooks = { buildingAccess: { prompt: string }; walker: Pick<Walker, "placeAt" | "pose"> & { yaw: number }; heightAt(x: number, z: number): number };
type Point = [number, number];
const { page, close, errors } = await openGame();

async function start(route: Point[]) {
  const points = route.map(([u, w]) => gridPoint(PLANT_GRID, u, w));
  const [x, z] = points[0]!, [nx, nz] = points[1]!;
  await page.evaluate(({ x, z, yaw }) => {
    const { walker, heightAt } = window as unknown as Hooks;
    walker.placeAt(x, heightAt(x, z) + 0.05, z, yaw);
  }, { x, z, yaw: Math.atan2(nx - x, nz - z) });
  await page.waitForTimeout(1500);
  return points;
}

async function walk(name: string, route: Point[]): Promise<void> {
  const points = await start(route);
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

async function position() {
  const { x, z } = await page.evaluate(() => (window as unknown as Hooks).walker.pose);
  return toGrid(PLANT_GRID, x, z);
}

async function blocked(name: string, from: Point, to: Point) {
  await start([from, to]);
  await page.keyboard.down("w");
  try {
    await page.waitForTimeout(2500);
    const [u, w] = await position();
    const distance = Math.hypot(u - from[0], w - from[1]);
    assert.ok(distance > 0.3 && distance < 2, name + " stopped at " + [u, w]);
    console.log("Blocked", name);
  } finally { await page.keyboard.up("w"); }
}

async function cross(name: string, u: number, w: number, direction: number) {
  await blocked(name, [u - direction * 1.5, w], [u + direction * 2, w]);
  await page.waitForFunction(() => (window as unknown as Hooks).buildingAccess.prompt === "Open gate", undefined, { timeout: 2500 });
  await page.keyboard.press("e");
  await page.waitForTimeout(CONFIG.plantGate.seconds * 1200);
  await page.keyboard.down("w");
  try {
    const [x, z] = gridPoint(PLANT_GRID, u + direction * 4, w);
    await page.waitForFunction(({ x, z }) => {
      const p = (window as unknown as Hooks).walker.pose;
      return Math.hypot(x - p.x, z - p.z) < 0.6;
    }, { x, z }, { timeout: 6500 });
    console.log("Opened and crossed", name);
  } finally { await page.keyboard.up("w"); }
  await page.waitForTimeout(CONFIG.plantGate.seconds * 1200);
}

try {
  for (const [name, { u, start, end }] of Object.entries(plantGates)) {
    const direction = name === "east" ? -1 : 1;
    await cross(name, u, (start + end) / 2, direction);
    await cross(name + " exit", u, (start + end) / 2, -direction);
  }
  await blocked("trailer gap", [-260.4, 163.3], [-260.4, 167]);
  await blocked("north return", [-269, 163.3], [-269, 167]);
  await blocked("south lane", [-200, 231.5], [-200, 228]);
  await blocked("board fence return", [-194.8, 169], [-191, 169]);
  await walk("east lane through the pipe bridge", [[-200, 228], [-228, 228], [-236, 205], [-240, 185]]);
  await walk("alley around the board fence", [[-229, 163], [-180, 163], [-177.2, 163], [-177, 183.5], [-172, 184.8]]);
  assert.deepEqual(errors, []);
} finally { await close(); }
