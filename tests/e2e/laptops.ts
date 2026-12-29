// Sits down at a laptop, logs in, plays every game to its end, logs out, and checks the player has the controls back. Also being moved
// away in the middle of it. Pictures go to tests/e2e/out/laptop-*.png.
// Run: FIT_PORT=5182 ./node_modules/.bin/tsx tests/e2e/laptops.ts
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "playwright-core";
import { CONFIG } from "../../src/core/config";
import { openGame } from "./openGame";

interface Seat { x: number; y: number; z: number; yaw: number; laptop?: unknown }
interface Win {
  walker: { sitting: Seat | null; pose: { x: number; y: number; z: number }; indoors: boolean; camera: { fov: number }; placeAt(x: number, y: number, z: number, yaw: number): void; rescue(x: number, y: number, z: number): void };
  buildingAccess: { preload(id: string): Promise<boolean>; visit(id: string): unknown; leave(): void; furnitureSeats: Seat[] };
  laptops: { zoom: number; drawn: Seat[] | null; seat: Seat | null; screen: { playing: string | null; game: { cheat(): unknown } | null } | null; input: { active: boolean } };
  locks: number;
}
type W = Window & typeof globalThis & Win;

const OUT = resolve("tests/e2e/out");
mkdirSync(OUT, { recursive: true });
const log = (text: string): void => console.log(`${((performance.now()) / 1000).toFixed(0)}s ${text}`);
const { page, errors, close } = await openGame();
log("player loaded");

const shot = async (name: string): Promise<void> => { await page.screenshot({ path: `${OUT}/laptop-${name}.png` }); log(`shot ${name}`); };
const state = (p: Page) => p.evaluate(() => {
  const w = window as unknown as W;
  return { sitting: !!w.walker.sitting, active: w.laptops.input.active, zoom: w.laptops.zoom, playing: w.laptops.screen?.playing ?? null, pose: { ...w.walker.pose }, fov: w.walker.camera.fov, locks: w.locks,
    body: document.body.className, menu: document.querySelector<HTMLElement>(".u-screen")!.hidden, chat: !!document.querySelector(".u-chat.open") };
});
/** Walks up to seat number n with a laptop, in the room or on the patios around, and sits. */
const sit = async (n: number): Promise<void> => {
  await page.evaluate((k) => {
    const w = window as unknown as W, seats = w.laptops.drawn!.filter((s) => s.laptop), s = seats[k % seats.length]!;
    w.walker.placeAt(s.x - Math.sin(s.yaw) * 0.45, s.y, s.z - Math.cos(s.yaw) * 0.45, s.yaw);
  }, n);
  await page.waitForTimeout(500);
  await page.keyboard.press("KeyE");
  await page.waitForFunction(() => !!(window as unknown as W).walker.sitting?.laptop, undefined, { timeout: 5000 });
  await page.waitForTimeout(600);
};
const cheat = <T>(): Promise<T> => page.evaluate(() => (window as unknown as W).laptops.screen!.game!.cheat() as T);
const say = (): Promise<string | null> => page.locator(".lap-end p").textContent();

const play: Record<string, () => Promise<void>> = {
  async word() {
    await page.keyboard.type("babel"); // walk, hotbar, emote and chat keys if any leaked
    await page.keyboard.press("Enter");
    await page.keyboard.type("mewed");
    await page.keyboard.press("Backspace");
    await page.locator(".lap-key", { hasText: /^s$/ }).click();
    await page.keyboard.press("Enter");
    await shot("word-playing");
    await page.keyboard.type(await cheat<string>());
    await page.keyboard.press("Enter");
  },
  async rare() {
    for (let i = 0; i < 7; i++) {
      if (i === 0) { await page.keyboard.type("bme 1 map"); await page.keyboard.press("Enter"); await shot("rare-playing"); }
      await page.locator(".lap-input").fill(await cheat<string>());
      await page.keyboard.press("Enter");
      if (i === 0) await shot("rare-answer");
      await page.keyboard.press("Enter");
    }
  },
  async sweeper() {
    const tile = (i: number) => page.locator(".lap-tile").nth(i);
    await tile(40).click();
    const squirrels = await cheat<number[]>();
    await tile(squirrels[0]!).click({ button: "right" });
    await shot("sweeper-playing");
    for (let i = 0; i < 81; i++) if (!squirrels.includes(i) && !(await tile(i).getAttribute("class"))!.includes("open")) await tile(i).click();
  },
};

try {
  await page.evaluate(() => { const w = window as unknown as W; w.locks = 0; HTMLCanvasElement.prototype.requestPointerLock = async () => { w.locks++; }; });
  await page.evaluate(async (id) => { const a = (window as unknown as W).buildingAccess; await a.preload(id); a.visit(id); }, CONFIG.kissamInterior.buildingId);
  await page.waitForTimeout(1500);
  await sit(0);
  assert.equal(await page.locator(".u-tag-prompt", { hasText: "Log in to the laptop" }).evaluate((e) => e.classList.contains("out")), false);
  await shot("prompt");
  const before = await state(page);

  await page.keyboard.press(CONFIG.laptop.key);
  await page.waitForTimeout(550);
  await shot("zooming");
  await page.waitForSelector(".lap.on", { timeout: 15000 });
  await page.waitForTimeout(400);
  await shot("login");
  await page.locator(".lap-login .lap-btn").click();
  const played = new Set<string>();
  while (played.size < 3) {
    await page.waitForFunction(() => !!(window as unknown as W).laptops.screen?.game, undefined, { timeout: 5000 });
    const id = (await state(page)).playing!;
    await page.waitForTimeout(150);
    await play[id]!();
    log(`${id}: ${await say()}`);
    await page.waitForTimeout(900);
    await shot(`${id}-done`);
    played.add(id);
    const now = await state(page);
    assert.deepEqual([now.sitting, now.active, now.menu, now.chat], [true, false, true, false], "keys stayed on the laptop");
    if (played.size < 3) do {
      const other = page.locator(".lap-btn", { hasText: "Different game" });
      await other.click();
    } while (played.has((await state(page)).playing!));
  }
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !(window as unknown as W).laptops.seat, undefined, { timeout: 5000 });
  await page.waitForTimeout(400);
  const after = await state(page);
  assert.deepEqual([after.sitting, after.active, after.zoom, after.menu, after.body.includes("is-laptop")], [true, true, 0, true, false]);
  assert.equal(after.locks, before.locks + 1, "the mouse is taken back once");
  assert.ok(Math.abs(after.fov - before.fov) < 0.01, "the view is the player's own again");
  await shot("seated-again");
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(500);
  assert.equal((await state(page)).sitting, false);
  await page.keyboard.down("KeyS"); await page.waitForTimeout(700); await page.keyboard.up("KeyS");
  const walked = await state(page);
  assert.ok(Math.hypot(walked.pose.x - after.pose.x, walked.pose.z - after.pose.z) > 0.3, "walks again");
  log("logged out, stood up, walked");

  // Moved away in the middle of it, with the login up.
  await sit(1);
  await page.locator(".u-tag-btn", { hasText: "Log in to the laptop" }).evaluate((b: HTMLElement) => b.click()); // as a tap does
  await page.waitForSelector(".lap.on", { timeout: 5000 });
  await page.evaluate(() => { const w = window as unknown as W, p = w.walker.pose; w.walker.rescue(p.x, p.y + 0.2, p.z); });
  await page.waitForTimeout(300);
  const moved = await state(page);
  assert.deepEqual([moved.sitting, moved.active, moved.zoom, await page.locator(".lap").count(), moved.body.includes("is-laptop")], [false, true, 0, 0, false]);
  log("dragged off: closed cleanly");

  for (const [name, id, n] of [["alumni", CONFIG.alumniInterior.buildingId, 0], ["warren", CONFIG.residence.warren, 0], ["featheringill", "way/178414029", 0]] as const) {
    if (!(await page.evaluate(async (b) => { const a = (window as unknown as W).buildingAccess; await a.preload(b); return !!a.visit(b); }, id))) { log(`no interior ${id}`); continue; }
    await page.waitForTimeout(1500);
    await sit(n).catch(() => log(`${name}: could not sit`));
    await shot(name);
  }
  await page.evaluate(() => (window as unknown as W).buildingAccess.leave());
  await page.waitForFunction(() => { const w = window as unknown as W; return !w.walker.indoors && !!w.laptops.drawn?.some((s) => s.laptop); }, undefined, { timeout: 20000 });
  await page.waitForTimeout(500);
  await sit(0).catch(() => log("patio: could not sit"));
  await page.waitForTimeout(2500);
  await shot("patio");
  assert.deepEqual(errors, []);
  log("all good");
} finally {
  await close();
}
