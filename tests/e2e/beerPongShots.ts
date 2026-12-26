// Plays beer pong with the real keys and mouse in headless Chromium and photographs it: the table, a throw, a drink, the win and Cook Out.
// Run: ./node_modules/.bin/tsx tests/e2e/beerPongShots.ts <out dir> [table 0..4]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { PONG_TABLES, pongPlace } from "../../shared/pongTables";
import { COOK_OUT } from "../../shared/cookOutArrival";
import { openGame } from "./openGame";

/** In the page: a player who looks at a cup and lets go near the middle of the green. skill: odds of a good release. */
function robot(skill: number): void {
  const w = window as any, b = w.beerPong, walker = w.walker;
  const mouse = (type: string): void => b.input.setButton("Mouse0", type === "pointerdown"); // a click needs the pointer lock, which this page has not got
  let down = false, good = true;
  w.robot = { on: true };
  w.game.add({ update: () => {
    const g = b.state;
    if (!w.robot.on || !b.playing || b.gather >= 0 || g.phase !== "ready" || g.turn !== 0 || g.t < 0.7) return;
    const c = g.standing(1)[0], m = b.mark, h = g.hand(0);
    walker.yaw += Math.max(-0.02, Math.min(0.02, (c.x - m.x) * 0.25)); // turning the head, as the mouse does
    walker.pitch += Math.max(-0.02, Math.min(0.02, (c.z - m.z) * 0.12));
    const zone = b.zone, mid = (zone.from + zone.to) / 2, k = (b.charge / 1.35) % 2, meter = k > 1 ? 2 - k : k;
    if (!down && Math.hypot(c.x - m.x, c.z - m.z) < 0.02 && h) { good = Math.random() < skill; down = true; mouse("pointerdown"); }
    else if (down && b.charge > 0 && Math.abs(meter - (good ? mid : mid + 0.2)) < 0.02) { down = false; mouse("pointerup"); }
    else if (down && b.charge < 0 && g.t > 6) { down = false; mouse("pointerup"); }
  } });
}

const [out = "shots", at = "3"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { page, errors, close } = await openGame();
const shot = (name: string): Promise<unknown> => page.screenshot({ path: join(out, `${name}.png`) });
const until = (p: Page, what: string, ms = 60_000): Promise<unknown> => p.waitForFunction(what, undefined, { timeout: ms, polling: 30 });
try {
  const t = pongPlace(PONG_TABLES[Number(at)]!);
  await page.evaluate(({ t }) => { const w = window as any; w.time.set(14); w.snapWeather("clear"); w.walker.placeAt(t.x - Math.sin(t.yaw) * 2.6, w.net.floorAt(t.x, t.z) + 0.3, t.z - Math.cos(t.yaw) * 2.6, t.yaw); }, { t });
  await until(page, "window.streamerStats().ready && window.beerPong.state");
  await page.waitForTimeout(1500);
  await shot("1-table");
  await page.keyboard.press("KeyE");
  await until(page, "window.beerPong.playing");
  await page.waitForTimeout(400);
  if (await page.locator(".u-screen.s-sport").count()) { await shot("2-guide"); await page.keyboard.press("Escape"); }
  await until(page, "window.beerPong.gather < 0", 15_000);
  await page.evaluate(`(${robot.toString()})(${process.env.SKILL ?? 0.85})`);
  await until(page, "window.beerPong.charge > 0.5");
  await shot("3-aim");
  await until(page, "window.beerPong.state.phase === 'flight' && window.beerPong.state.t > 0.3");
  await shot("4-throw");
  await until(page, "window.beerPong.state.sunk?.side === 1 && window.beerPong.state.t > 1.3");
  await shot("5-they-drink");
  await until(page, "window.beerPong.state.sunk?.side === 0 && window.beerPong.state.t > 1.4", 120_000);
  await shot("6-we-drink");
  await until(page, "window.beerPong.state.winner !== null", 300_000);
  console.log(await page.evaluate("[window.beerPong.state.winner, window.beerPong.state.made, window.beerPong.state.throws]"));
  await page.waitForTimeout(900);
  await shot("7-over");
  if (await page.evaluate("window.beerPong.state.winner") === 0) {
    await until(page, "window.beerPong.finish && window.beerPong.endT > 3.9");
    await shot("8-finish");
    await until(page, "!document.querySelector('.u-pong-caption').hidden");
    await page.waitForTimeout(2600);
    await shot("9-dark");
    await until(page, "document.querySelector('.u-pong-caption').hidden");
    await page.waitForTimeout(2500);
    await shot("10-cook-out");
    const p = await page.evaluate("({ ...window.walker.pose, indoors: window.walker.indoors, ground: window.heightAt(window.walker.pose.x, window.walker.pose.z) })") as { x: number; y: number; z: number; indoors: boolean };
    console.log("arrived", p, "meters from the front door spot", Math.hypot(p.x - COOK_OUT.outside.x, p.z - COOK_OUT.outside.z).toFixed(2));
  }
  console.log("page errors:", errors);
} finally { await close(); }
