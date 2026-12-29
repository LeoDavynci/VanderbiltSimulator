// Screenshots of every football screen at both sizes, plus the mouse and keyboard on the ones that take them. No game world is loaded.
// Run: ./node_modules/.bin/tsx tests/e2e/footballHudShots.ts [out folder] [only: comma separated scenes]
import { existsSync, mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { createServer } from "vite";
import { launchBrowser } from "./browser";
import type * as Stage from "./footballHudStage";

const out = process.argv[2] ?? "tests/e2e/out/football-hud", only = process.argv[3]?.split(",");
const LOGOS = process.env.FOOTBALL_LOGOS ?? "public/football/logos"; // another worktree's, before they are merged
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/src/ui/loading.css"><link rel="stylesheet" href="/src/ui/ui.css">
<style>html,body{margin:0;height:100%;overflow:hidden}body{background:repeating-linear-gradient(#3b7a35 0 9vh,#458a3e 9vh 18vh)}</style></head><body><div id="ui"></div></body></html>`;
mkdirSync(out, { recursive: true });
const server = await createServer({ cacheDir: "tests/e2e/out/.vite-football-hud", server: { port: 5290, hmr: false }, logLevel: "error" });
const browser = await launchBrowser();
const failed: string[] = [];
const check = (what: string, got: unknown, want: unknown): void => { if (JSON.stringify(got) !== JSON.stringify(want)) failed.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); };
try {
  await server.listen();
  const base = `http://localhost:${(server.httpServer!.address() as AddressInfo).port}`;
  await Promise.all(([[1280, 720], [1920, 1080]] as const).map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(15_000);
    page.on("pageerror", (e) => failed.push(e.message));
    await page.addInitScript("window.__name = (f) => f;");
    await page.route("**/football-hud", (r) => r.fulfill({ contentType: "text/html", body: PAGE }));
    await page.route("**/football/logos/*", (r) => { const file = `${LOGOS}/${r.request().url().split("/").at(-1)!}`; return existsSync(file) ? r.fulfill({ path: file }) : r.fulfill({ status: 404 }); });
    await page.goto(`${base}/football-hud`);
    const names = await page.evaluate(async () => {
      const at = "/tests/e2e/footballHudStage.ts", stage = (await import(/* @vite-ignore */ at)) as typeof Stage;
      Object.assign(window, { stage });
      return Object.keys(stage.SCENES);
    });
    const show = (name: string) => page.evaluate((n) => { const { stage } = window as unknown as { stage: typeof Stage }; stage.clear(); if (n) stage.SCENES[n]!(); }, name);
    const heard = () => page.evaluate(() => (window as unknown as { stage: typeof Stage }).stage.heardSince());
    for (const name of names.filter((n) => !only || only.includes(n))) {
      await show(name);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete));
      await page.evaluate(async () => { // the stamps and fades at their end, the confetti in the air
        for (const a of document.getAnimations()) if (((a.effect as KeyframeEffect).target)?.closest(".u-kick-party")) { a.pause(); a.currentTime = 700; } else a.finish();
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
      for (const p of await page.evaluate(() => (window as unknown as { stage: typeof Stage }).stage.problems())) failed.push(`${name} ${width}: ${p}`);
      await page.screenshot({ path: `${out}/${name}-${width}.png` });
    }
    if (width === 1280) {
      const press = async (...keys: string[]) => { for (const k of keys) await page.keyboard.press(k); };
      await heard();
      await show("opponents");
      await press("Enter"); // too soon: mashed
      check("Enter right after it opens", await heard(), []);
      await page.waitForTimeout(600);
      await press("ArrowRight", "ArrowRight", "ArrowDown", "Enter");
      check("arrows and Enter", await heard(), ["opponent mississippi-state normal"]);
      await press("ArrowDown", "ArrowDown", "ArrowRight", "ArrowRight", "Enter", "ArrowUp", "Enter");
      const last = (await heard()).at(-1) ?? "";
      check("difficulty by keys", last, "opponent tennessee hard");
      await page.getByRole("button", { name: /^Texas A&M/ }).click();
      await page.getByRole("button", { name: "Easy" }).click();
      await page.getByRole("button", { name: /Kick Off/ }).click();
      await page.getByRole("button", { name: "Play a Friend" }).click();
      await press("Escape");
      check("mouse, friend and Esc", await heard(), ["opponent texas-am easy", "friend", "back"]);
      await show("call-defense");
      await page.getByRole("button", { name: /Blitz/ }).click();
      await page.getByRole("button", { name: /Skip/ }).click();
      await page.getByRole("button", { name: /Timeout/ }).click();
      await press("Space"); // the snap must not press the last button again
      check("play cards", await heard(), ["card 3", "skip", "timeout"]);
      await show("final");
      await page.waitForTimeout(600);
      await press("Enter", "Escape");
      check("final", await heard(), ["again", "done"]);
      await show("leave");
      await page.waitForTimeout(600);
      await press("Enter", "ArrowLeft", "Enter", "Escape");
      check("leave", await heard(), ["stay", "leave", "stay"]);
      await show("friend-picking");
      await page.waitForTimeout(600);
      await press("End", "ArrowRight", "Enter");
      check("friend picks", await heard(), ["friendTeam arkansas"]);
    }
    await page.close();
  }));
} finally {
  await browser.close();
  await server.close();
}
console.log(failed.length ? failed.join("\n") : `no problems, shots in ${out}`);
if (failed.length) process.exitCode = 1;
