// Plays football at FirstBank Stadium in a real browser: from the ring, through runs, passes, kicks, defense and a skip, to the final screen, again, and out by every door.
// Prints what a frame costs beside the ring and during a snap, and checks that everything is back afterwards.
// ./node_modules/.bin/tsx tests/e2e/football.ts [folder for the pictures]
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { Page } from "playwright-core";
import { FOOTBALL_RING } from "../../src/ui/sportMarks";
import { SPORT_GUIDE_IDS } from "../../src/ui/sportGuides";
import type { FootballGame } from "../../src/systems/footballGame";
import type { GameState } from "../../src/sim/footballTypes";
import type { Game } from "../../src/core/game";
import type { Walker } from "../../src/player/walker";
import { openGame } from "./openGame";

interface Dev { game: Game; walker: Walker; football: FootballGame; time: { set(h: number): void }; snapWeather(k: string): void }
type Card = "run" | "short" | "deep" | "trick" | "fieldGoal" | "punt";

interface Cost { updateMs: number; renderMs: number; drawCalls: number; triangles: number; fps: number }
/** The average frame over two seconds: script time of the systems and of the drawing, and what is drawn. */
export const cost = (page: Page): Promise<Cost> => page.evaluate(async () => {
  const { game } = window as unknown as Dev, { scene, engine } = game, render = scene.render.bind(scene);
  let ms = 0, n = 0, calls = 0, tris = 0;
  scene.render = (...a) => { const t = performance.now(); render(...a); ms += performance.now() - t; n++; calls += (engine as unknown as { _drawCalls: { current: number } })._drawCalls.current; tris += scene.getActiveIndices() / 3; };
  game.profile = {};
  const t0 = performance.now();
  await new Promise((r) => setTimeout(r, 2000));
  const sec = (performance.now() - t0) / 1000, update = Object.values(game.profile).reduce((a, b) => a + b, 0);
  game.profile = null;
  delete (scene as unknown as Record<string, unknown>).render;
  return { updateMs: +(update / n).toFixed(2), renderMs: +(ms / n).toFixed(2), drawCalls: Math.round(calls / n), triangles: Math.round(tris / n), fps: Math.round(n / sec) };
});

/** What has to be the same after a game as before it. */
const world = (page: Page): Promise<Record<string, unknown>> => page.evaluate(() => {
  const { game: { scene, only }, walker } = window as unknown as Dev, light = scene.lights.find((l) => l.name === "sun")!;
  return {
    resting: !!only, controls: walker.enabled, minZ: walker.camera.minZ, blocks: scene.meshes.filter((m) => /^buildings_-[456]_-[345]_shell$/.test(m.name) && m.isVisible).length,
    casters: light.getShadowGenerator()?.getShadowMap()?.renderList?.filter((m) => !m.name.startsWith("buildingShadow_")).length, football: scene.meshes.filter((m) => /^football/i.test(m.name) && m.name !== "football" && !/Tee|Shadow/.test(m.name)).length,
    hotbar: getComputedStyle(document.querySelector(".u-hotbar-bar")!).visibility, body: document.body.className, pads: document.querySelectorAll(".u-fb").length,
  };
});
const match = (page: Page): Promise<{ phase: string; play: string; t: number; held: number; state: GameState; cards: string[]; picked: boolean } | null> => page.evaluate(() => {
  const m = (window as unknown as Dev).football.current?.match;
  return m ? { phase: m.phase, play: m.play?.phase ?? "", t: m.play?.t ?? 0, held: m.play?.ball.held ?? -1, state: m.state, picked: m.picked[0], cards: m.cards(0).map((c) => (c.kind === "offense" ? c.play.group : c.kind)) } : null;
});
type Now = NonNullable<Awaited<ReturnType<typeof match>>>;
async function until(page: Page, ok: (m: Now) => boolean, sec = 30): Promise<Now> {
  const end = Date.now() + sec * 1000;
  for (;;) {
    const m = await match(page);
    if (m && ok(m)) return m;
    if (Date.now() > end) throw new Error(`waited too long: ${JSON.stringify(m)}`);
    await page.waitForTimeout(40);
  }
}
/** Another situation, for what would take a whole game to come round to. Only between plays. */
async function situation(page: Page, s: Partial<GameState>): Promise<void> {
  await until(page, (m) => m.phase === "call" && !m.picked);
  await page.evaluate((s) => {
    const p = (window as unknown as Dev).football.current!;
    p.match.state = { ...p.match.state, ...s };
    (p as unknown as { changeEnds(): void }).changeEnds();
  }, s);
}
async function call(page: Page, kind: Card): Promise<void> {
  const m = await until(page, (q) => q.phase === "call" && q.cards.length > 0 && q.state.offense === 0);
  await page.locator(".u-fb-play-card").first().waitFor({ state: "visible" }); // the quarter's card is gone
  await page.keyboard.press(`Digit${Math.max(0, m.cards.indexOf(kind)) + 1}`);
  await until(page, (q) => q.phase !== "call");
}
async function snap(page: Page): Promise<void> {
  await page.waitForTimeout(1200);
  await page.keyboard.press("Space");
  await until(page, (q) => q.play === "live" || q.phase !== "play", 6);
}
export async function toRing(page: Page): Promise<void> {
  await page.evaluate((r) => { const w = (window as unknown as Dev).walker; w.placeAt(r.x, w.pose.y + 0.1, r.z, 0); }, FOOTBALL_RING);
  await page.waitForTimeout(900);
  await page.waitForFunction(() => (window as unknown as { streamerStats(): { ready: boolean } }).streamerStats().ready, undefined, { timeout: 90_000 }); // slow with three pages at once
}
/** E on the ring, and the guide of a first game out of the way. */
export async function openTeams(page: Page): Promise<void> {
  await page.getByText("Play football").first().waitFor({ state: "visible" });
  await page.keyboard.press("KeyE");
  await page.locator(".u-fb-team").first().waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const guide = page.locator(".u-screen.s-sport");
  if (await guide.isVisible()) { await page.keyboard.press("Escape"); await guide.waitFor({ state: "hidden" }); }
}
export async function start(page: Page, team: string): Promise<void> {
  await openTeams(page);
  await page.getByRole("button", { name: new RegExp(`^${team},`) }).click();
  await page.waitForTimeout(500); // Enter counts only once the screen has been up a moment
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !!(window as unknown as Dev).football.current, undefined, { timeout: 5000 });
}

export async function play(page: Page, shot: (name: string) => Promise<unknown>): Promise<string[]> {
  const wrong: string[] = [], check = (ok: boolean, what: string): void => { console.log(ok ? "ok  " : "FAIL", what); if (!ok) wrong.push(what); };
  await page.evaluate(() => { const w = window as unknown as Dev; w.time.set(14); w.snapWeather("clear"); });
  await toRing(page);
  await page.waitForTimeout(1500);
  await shot("ring");
  const before = await cost(page), was = await world(page);
  console.log("beside the ring", JSON.stringify(before));

  await start(page, "Georgia");
  await page.waitForTimeout(900);
  await shot("kickoff");
  await situation(page, { offense: 0, on: 40, hashX: 0, down: 1, toGo: 10 });
  await call(page, "short");
  await page.waitForTimeout(700);
  await shot("snap");
  const during = await cost(page);
  console.log("lined up", JSON.stringify(during));
  check(during.drawCalls < before.drawCalls / 2 && during.updateMs + during.renderMs < before.updateMs + before.renderMs, "a frame of the game costs less than one of campus");
  await snap(page);
  await page.waitForTimeout(1300);
  await page.keyboard.down("Digit3"); await page.waitForTimeout(350); await shot("throw"); await page.keyboard.up("Digit3");
  await until(page, (m) => m.held !== 0 || m.phase !== "play", 5);
  await page.waitForTimeout(700); await shot("pass");
  await until(page, (m) => m.phase === "result"); await page.waitForTimeout(500); await shot("whistle");

  await situation(page, { offense: 0, on: 50, down: 1, toGo: 10, stage: "scrimmage" });
  await call(page, "run"); await snap(page);
  await page.keyboard.down("KeyW"); await page.keyboard.down("ShiftLeft");
  await page.waitForTimeout(1500); await shot("run");
  await until(page, (m) => m.phase === "result"); await page.keyboard.up("KeyW"); await page.keyboard.up("ShiftLeft");

  await situation(page, { offense: 0, on: 82, down: 4, toGo: 6, hashX: -3, stage: "scrimmage" });
  await call(page, "fieldGoal"); await page.waitForTimeout(700); await shot("needle");
  await page.keyboard.press("KeyE"); await page.waitForTimeout(1500); await shot("kick");
  await until(page, (m) => m.phase === "result");

  await situation(page, { offense: 1, on: 40, down: 3, toGo: 4, hashX: 2, stage: "scrimmage" });
  await until(page, (m) => m.cards.length > 0); await page.locator(".u-fb-play-card").first().waitFor({ state: "visible" }); await page.keyboard.press("Digit3");
  await until(page, (m) => m.play === "live"); await page.waitForTimeout(900); await shot("defense");
  await until(page, (m) => m.phase === "call");
  if ((await match(page))!.state.offense === 1) {
    await page.getByRole("button", { name: "Skip to our ball" }).first().click();
    const m = await until(page, (q) => q.state.offense === 0 || q.phase === "over");
    await page.waitForTimeout(300); await shot("skip");
    check(m.state.offense === 0 && /plays?, -?\d+ yards/.test(await page.locator(".u-fb-result").innerText()), "the skip says what happened");
  }

  // Menus and the leave question stop the clock.
  await until(page, (m) => m.phase === "call");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  check(await page.locator(".u-screen.s-settings").isVisible(), "Esc opens the menu");
  const paused = (await page.evaluate(() => (window as unknown as Dev).football.current!.match.playClock));
  await page.waitForTimeout(500);
  check(paused === (await page.evaluate(() => (window as unknown as Dev).football.current!.match.playClock)), "the game waits behind the menu");
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await page.keyboard.press("KeyL"); await page.waitForTimeout(200);
  check(await page.getByText("Leave the game?").isVisible(), "L asks first"); await page.keyboard.press("Escape");

  await situation(page, { quarter: 4, clock: 0.4, running: true, score: [21, 17], timeouts: [0, 0], offense: 0, stage: "scrimmage" });
  await until(page, (m) => m.phase === "over"); await page.waitForTimeout(2300); await shot("final");
  check(await page.getByRole("button", { name: /Play Again/ }).isVisible(), "the final screen");
  const saved = (): Promise<unknown> => page.evaluate(() => (JSON.parse(localStorage.getItem("vandy-game-save-v1")!) as { football?: unknown }).football);
  check(JSON.stringify(await saved()) === '{"georgia":{"wins":1,"losses":0}}', "the win is saved once");
  await page.getByRole("button", { name: /Play Again/ }).click();
  await until(page, (m) => m.phase === "call" && m.state.quarter === 1 && m.state.score[0] === 0); await page.waitForTimeout(600); await shot("again");

  await page.keyboard.press("KeyL"); await page.getByRole("button", { name: "Leave" }).last().click();
  await page.waitForFunction(() => !(window as unknown as Dev).football.playing); await page.waitForTimeout(1500); await shot("left");
  const now = await world(page);
  check(JSON.stringify(now) === JSON.stringify(was), `everything is back: ${JSON.stringify(now)}${JSON.stringify(now) === JSON.stringify(was) ? "" : ` was ${JSON.stringify(was)}`}`);
  check(JSON.stringify(await saved()) === '{"georgia":{"wins":1,"losses":0}}', "leaving early is not a loss");
  const after = await cost(page);
  console.log("back beside the ring", JSON.stringify(after));
  const at = await page.evaluate(() => (window as unknown as Dev).walker.pose);
  await page.keyboard.down("KeyW"); await page.waitForTimeout(600); await page.keyboard.up("KeyW");
  const to = await page.evaluate(() => (window as unknown as Dev).walker.pose);
  check(Math.hypot(at.x - to.x, at.z - to.z) > 0.5 && Math.hypot(at.x - FOOTBALL_RING.x, at.z - FOOTBALL_RING.z) < 8, "on foot beside the ring");

  // Out by the title screen, and by another game starting.
  for (const door of ["title", "game"] as const) {
    await toRing(page); await start(page, "Auburn"); await page.waitForTimeout(800);
    await page.evaluate((door) => { const { events } = (window as unknown as Dev).game; if (door === "title") events.emit("screenChanged", { screen: "title" }); else events.emit("modeStarted", { kind: "solo" }); }, door);
    await page.waitForTimeout(400);
    const out = await page.evaluate(() => { const w = window as unknown as Dev, on = w.walker.enabled; w.walker.enabled = true; w.game.events.emit("screenChanged", { screen: "none" }); return { playing: w.football.playing, only: !!w.game.only, on, screens: document.querySelectorAll(".u-fb").length }; });
    check(!out.playing && !out.only && out.on === (door === "game") && out.screens === 0, `out by the ${door}`);
  }
  return wrong;
}

if (import.meta.url === pathToFileURL(process.argv[1]!).href) {
  const dir = process.argv[2] ?? "tests/e2e/out/football";
  mkdirSync(dir, { recursive: true });
  const { page, errors, close } = await openGame(undefined, { capture: "football" });
  try {
    page.setDefaultTimeout(20_000);
    await page.evaluate((ids) => { const key = "vandy-game-save-v1", s = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, unknown>; localStorage.setItem(key, JSON.stringify({ ...s, sportGuidesSeen: ids })); }, [...SPORT_GUIDE_IDS]);
    const wrong = await play(page, (name) => page.screenshot({ path: `${dir}/${name}.jpg`, type: "jpeg", quality: 85 }));
    for (const e of errors) console.log("page error", e);
    if (wrong.length || errors.length) process.exitCode = 1;
  } finally { await close(); }
}
