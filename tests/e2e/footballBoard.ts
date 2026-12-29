// Pictures of the football game on the stadium's video boards, from every camera of the game, at noon and at night, and of each card.
// ./node_modules/.bin/tsx tests/e2e/footballBoard.ts [folder for the pictures]
import { mkdirSync } from "node:fs";
import type { FootballGame } from "../../src/systems/footballGame";
import type { GameState, Ruling } from "../../src/sim/footballTypes";
import type { Game } from "../../src/core/game";
import { start, toRing } from "./football";
import { openGame } from "./openGame";

interface Dev { game: Game; football: FootballGame; time: { set(h: number): void }; snapWeather(k: string): void }

const dir = process.argv[2] ?? "tests/e2e/out/football-board";
mkdirSync(dir, { recursive: true });
const { page, errors, close } = await openGame(undefined, { capture: "football-board" });
const shot = (name: string): Promise<unknown> => page.screenshot({ path: `${dir}/${name}.jpg`, type: "jpeg", quality: 88 });
/** Between plays: another situation, with what the last play was if that is to be seen. */
const put = async (s: Partial<GameState>, call?: Ruling["call"]): Promise<void> => {
  await page.waitForFunction(() => ["call", "over"].includes((window as unknown as Dev).football.current!.match.phase), undefined, { timeout: 25_000 });
  await page.evaluate(({ s, call }) => {
    const p = (window as unknown as Dev).football.current!, m = p.match;
    m.state = { ...m.state, stage: "scrimmage", overtime: null, hashX: 0, running: false, ...s };
    m.playClock = 25;
    (p as unknown as { changeEnds(): void }).changeEnds();
    (p as unknown as { board: { show: { left: number } } }).board.show.left = 0;
    if (call) { m.ruling = { state: m.state, call, gained: 0, quarterEnded: false, points: call === "touchdown" || call === "fieldGoal" ? { side: m.state.offense, n: 6 } : null }; }
  }, { s, call });
};
try {
  page.setDefaultTimeout(20_000);
  await page.evaluate(() => { const w = window as unknown as Dev; w.time.set(12); w.snapWeather("clear"); });
  await toRing(page);
  await shot("before");
  await page.evaluate(() => (window as unknown as Dev).game.events.emit("sportGuide", { id: "football" })); // its first time popup, read and gone
  await page.locator(".u-screen.s-sport").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.locator(".u-screen").waitFor({ state: "hidden" });
  await start(page, "Georgia");
  await page.waitForTimeout(2500);
  for (const [when, hour] of [["noon", 12], ["night", 22]] as const) {
    await page.evaluate((h) => (window as unknown as Dev).time.set(h), hour);
    for (const quarter of [1, 2]) for (const offense of [0, 1] as const) { // both ways, with and without the ball
      await put({ quarter, clock: 74, score: [14, 10], offense, on: 35, down: 2, toGo: 7 });
      await page.waitForTimeout(1600);
      await shot(`${when}-q${quarter}-${offense ? "defense" : "offense"}-call`);
      await page.keyboard.press("Digit1");
      await page.waitForTimeout(1300);
      await shot(`${when}-q${quarter}-${offense ? "defense" : "offense"}-set`);
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      await page.keyboard.press("KeyX");
    }
    for (const quarter of [1, 2]) {
      await put({ quarter, clock: 74, score: [14, 10], offense: 0, on: 80, down: 4, toGo: 7 });
      await page.waitForTimeout(700);
      const i = await page.evaluate(() => (window as unknown as Dev).football.current!.match.cards(0).findIndex((c) => c.kind === "fieldGoal"));
      await page.keyboard.press(`Digit${i + 1}`);
      await page.waitForTimeout(1300);
      await shot(`${when}-q${quarter}-kick`);
      await page.keyboard.press("KeyE");
    }
  }
  const drawn = await page.evaluate(async () => {
    const { game: { scene, engine } } = window as unknown as Dev, mesh = scene.meshes.find((m) => m.name === "footballBoard")!, size = mesh.material!.getActiveTextures()[0]!.getSize();
    const calls = async (): Promise<number> => { await new Promise((r) => setTimeout(r, 300)); return (engine as unknown as { _drawCalls: { current: number } })._drawCalls.current; };
    const on = await calls(); mesh.isVisible = false; const off = await calls(); mesh.isVisible = true;
    return { on, off, size, parts: mesh.subMeshes.length };
  });
  console.log("board", JSON.stringify(drawn));
  for (const e of errors) console.log("page error", e);
  if (errors.length) process.exitCode = 1;
} finally { await close(); }
