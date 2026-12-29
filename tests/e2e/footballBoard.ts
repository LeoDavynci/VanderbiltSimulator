// Pictures of the football game on the stadium's two video boards: the score from the cameras of the game, and each card. Under a minute.
// ./node_modules/.bin/tsx tests/e2e/footballBoard.ts [noon | night] [folder for the pictures]
import { mkdirSync, writeFileSync } from "node:fs";
import type { DynamicTexture } from "@babylonjs/core";
import type { FootballGame } from "../../src/systems/footballGame";
import type { GameState, Ruling } from "../../src/sim/footballTypes";
import { CONFIG } from "../../src/core/config";
import type { Game } from "../../src/core/game";
import { toRing } from "./football";
import { openGame } from "./openGame";

interface Dev { game: Game; football: FootballGame; time: { set(h: number): void }; snapWeather(k: string): void }

const when = process.argv[2] ?? "noon", dir = process.argv[3] ?? "tests/e2e/out/football-board";
mkdirSync(dir, { recursive: true });
const { page, errors, close } = await openGame(undefined, { capture: `football-board-${when}` });
const shot = (name: string): Promise<unknown> => page.screenshot({ path: `${dir}/${when}-${name}.jpg`, type: "jpeg", quality: 88 });
/** Straight to the next call in another situation. call: what the play before it was, for its card. */
const put = (s: Partial<GameState>, call?: Ruling["call"]): Promise<void> => page.evaluate(({ s, call }) => {
  const p = (window as unknown as Dev).football.current!, m = p.match;
  m.state = { ...m.state, stage: "scrimmage", overtime: null, hashX: 0, running: false, quarter: 1, clock: 74, score: [14, 10], offense: 0, on: 35, down: 2, toGo: 7, ...s };
  (m as unknown as { startCall(): void }).startCall();
  (p as unknown as { changeEnds(): void }).changeEnds();
  if (call) m.ruling = { state: m.state, call, gained: 0, quarterEnded: false, points: call === "touchdown" || call === "fieldGoal" ? { side: m.state.offense, n: 6 } : null };
}, { s, call });
try {
  page.setDefaultTimeout(15_000);
  await page.evaluate((h) => { const w = window as unknown as Dev; w.time.set(h); w.snapWeather("clear"); }, when === "night" ? 22 : 12);
  await toRing(page);
  await shot("before");
  await page.keyboard.press("KeyE");
  await page.locator(".u-screen.s-sport").waitFor({ state: "visible" }); // the guide of a first game lies over the teams
  await page.keyboard.press("Escape");
  await page.locator(".u-screen").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: /^Georgia,/ }).click();
  await page.waitForTimeout(500); // Enter counts only once the screen has been up a moment
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !!(window as unknown as Dev).football.current);
  await page.waitForTimeout(1500);

  // In quarter 1 the home side goes for the north board, in quarter 2 for the south east one. Defense looks the same way as the offense would.
  for (const [name, s, card] of [
    ["north-offense", { quarter: 1 }, "Digit1"], ["south-east-offense", { quarter: 2 }, "Digit1"],
    ["north-defense", { quarter: 1, offense: 1 }, "Digit1"], ["south-east-defense", { quarter: 2, offense: 1 }, "Digit1"],
    ["north-kick", { quarter: 1, on: 80, down: 4 }, "fieldGoal"], ["south-east-kick", { quarter: 2, on: 80, down: 4 }, "fieldGoal"],
  ] as const) {
    await put(s);
    await page.waitForTimeout(500);
    const at = card === "fieldGoal" ? await page.evaluate(() => (window as unknown as Dev).football.current!.match.cards(0).findIndex((c) => c.kind === "fieldGoal")) + 1 : 1;
    await page.keyboard.press(`Digit${at}`);
    await page.waitForTimeout(1100);
    await shot(name);
  }
  const ot = { quarter: 5, clock: 0, on: CONFIG.football.rules.overtimeOn, down: 1, toGo: 10, overtime: { first: 0, possession: 0 } } as const;
  // From the line up of a play, where the board stands clear of the score at the top of the screen. With Vanderbilt on offense a sack or a turnover is Georgia's.
  for (const [name, s, call] of [
    ["card-touchdown", { quarter: 1 }, "touchdown"], ["card-field-goal", { quarter: 2 }, "fieldGoal"], ["card-interception", { quarter: 1 }, "interception"], ["card-fumble", { quarter: 2 }, "fumble"], ["card-sack", { quarter: 1 }, "sack"],
    ["card-hush", { quarter: 2, down: 3 }, undefined], ["card-noise", { quarter: 1, offense: 1, down: 3 }, undefined],
    ["card-halftime", { quarter: 3, clock: CONFIG.football.rules.quarterSec }, undefined], ["card-overtime", ot, undefined], ["card-final", { quarter: 4, clock: 0, stage: "over" }, undefined],
  ] as const) {
    await put({}); await page.waitForTimeout(100); // so the next card is a new one
    await put(s, call); await page.waitForTimeout(300);
    await page.keyboard.press("Digit1"); await page.waitForTimeout(1000);
    await shot(name);
    // The sheet both boards are cut from, as it is painted: north above, south east below.
    const png = await page.evaluate(() => {
      const mesh = (window as unknown as Dev).game.scene.meshes.find((m) => m.name === "footballBoard")!;
      return ((mesh.material!.getActiveTextures()[0] as DynamicTexture).getContext() as unknown as CanvasRenderingContext2D).canvas.toDataURL("image/png");
    });
    writeFileSync(`${dir}/sheet-${name}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
  }
  const board = await page.evaluate(() => {
    const mesh = (window as unknown as Dev).game.scene.meshes.find((m) => m.name === "footballBoard")!;
    return { parts: mesh.subMeshes.length, size: mesh.material!.getActiveTextures()[0]!.getSize() };
  });
  console.log("draw calls and texture", JSON.stringify(board));
  for (const e of errors) console.log("page error", e);
  if (errors.length) process.exitCode = 1;
} catch (e) { await shot("stuck"); throw e; } finally { await close(); }
