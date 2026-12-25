// npx tsx tests/e2e/tourRun.ts day|week
// Takes a whole tour in the real game: follows the guide on the first walk, wanders off once to see it wait, then goes on through every stop
// with the card's own keys. Saves a picture of each kind of card to tests/e2e/out/tour-*.png and fails if the tour cannot be finished.
import assert from "node:assert/strict";
import type { Walker } from "../../src/player/walker";
import type { TourSystem } from "../../src/systems/tour";
import { openGame } from "./openGame";

type Hooks = { walker: Pick<Walker, "body" | "placeAt" | "onFootOnly" | "indoors"> & { yaw: number }; tour: TourSystem; professors: { off: boolean }; game: { scene: { meshes: { name: string }[] } }; net: { online: boolean }; heightAt(x: number, z: number): number };
const id = process.argv[2] === "week" ? "week" : "day";
const { page, close, errors } = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 1280, height: 720, args: [], query: `tour=${id}` });
const card = () => page.evaluate(() => { const c = document.querySelector<HTMLElement>(".u-tourcard"); return { hidden: !c || c.hidden, text: c?.innerText.replace(/\s+/g, " ") ?? "" }; });
const state = () => page.evaluate(() => { const { tour, walker } = window as unknown as Hooks, p = walker.body.position; return { ...tour.progress, beam: tour.beam, target: tour.target, x: p.x, z: p.z }; });
const shot = (name: string) => page.screenshot({ path: `tests/e2e/out/tour-${id}-${name}.png` });
const key = async (k: string) => { await page.keyboard.press(k); await page.waitForTimeout(500); };
try {
  await page.waitForFunction(() => document.querySelector<HTMLElement>(".u-tourcard")?.hidden === false, undefined, { timeout: 60_000 });
  assert.match((await card()).text, /Unofficial student project/);
  await shot("intro");
  const quiet = await page.evaluate(() => { const h = window as unknown as Hooks; return { foot: h.walker.onFootOnly, professors: h.professors.off, online: h.net.online, chat: !!document.querySelector(".u-chat") }; });
  assert.deepEqual(quiet, { foot: true, professors: true, online: false, chat: false });
  await page.evaluate(() => (window as unknown as { game: { events: { emit(n: string, d: unknown): void } } }).game.events.emit("toast", { title: "Volleyball on the lawn", body: "x" }));
  assert.ok(!(await page.evaluate(() => document.getElementById("ui")!.innerText)).includes("Volleyball on the lawn"), "no game news pops up on a tour");
  await key("Enter");
  const seen = new Set<string>();
  let walked = false, wandered = false, named = 0;
  for (let i = 0; i < 140; i++) {
    const s = await state(), text = (await card()).text;
    named += await page.evaluate(() => (window as unknown as Hooks).game.scene.meshes.filter((m) => m.name.includes("prof_")).length);
    if (s.phase === "end") break;
    if (s.phase === "walk") {
      if (!walked && s.stop > 0 && s.target) { // a stretch on foot behind the guide
        const from = [s.x, s.z];
        await page.keyboard.down("w");
        for (let t = 0; t < 120; t++) { // slow on software rendering
          const p = await state();
          if (Math.hypot(p.x - from[0]!, p.z - from[1]!) > 6) break;
          await page.evaluate(() => { const h = window as unknown as Hooks, g = (h.tour as unknown as { at: { x: number; z: number } }).at, p = h.walker.body.position; h.walker.yaw = Math.atan2(g.x - p.x, g.z - p.z); });
          await page.waitForTimeout(300);
        }
        await page.keyboard.up("w");
        const now = await state();
        console.log(`walked ${Math.hypot(now.x - from[0]!, now.z - from[1]!).toFixed(1)} m behind the guide`);
        assert.ok(Math.hypot(now.x - from[0]!, now.z - from[1]!) > 3, "the player follows the guide");
        await shot("walk");
        walked = true;
      } else if (walked && !wandered) { // off across the grass: the guide stays and shines
        await page.evaluate(() => { const h = window as unknown as Hooks, p = h.walker.body.position; h.walker.placeAt(p.x - 40, h.heightAt(p.x - 40, p.z - 30) + 1, p.z - 30, 0); });
        await page.waitForTimeout(1500);
        assert.ok((await state()).beam, "the guide waits with a light");
        assert.match((await card()).text, /right here/);
        await shot("waits");
        wandered = true;
      } else await key("z");
      continue;
    }
    const kind = /Student tip|·.*20\d\d/.test(text) ? "tip" : /Be on my own/.test(text) ? "ask" : /Go in/.test(text) ? "enter" : /seat|Sit/.test(text) ? "sit" : "say";
    if (!seen.has(kind)) { await shot(kind); seen.add(kind); }
    if (kind === "ask") await key("2");
    else if (kind === "enter") { await key("Enter"); await page.waitForFunction(() => (window as unknown as Hooks).walker.indoors, undefined, { timeout: 60_000 }); await page.waitForTimeout(2500); if (!seen.has("inside")) { await shot("inside"); seen.add("inside"); } await key("z"); }
    else if (kind === "sit") await key("z");
    else await key("Enter");
    if (i % 10 === 0) console.log(i, s.phase, s.stop, s.beat, text.slice(0, 90));
  }
  assert.equal((await state()).phase, "end");
  assert.equal(named, 0, "no professor and no name tag anywhere on a tour");
  await shot("end");
  await key("1");
  assert.match((await card()).text, /Play the full game/);
  console.log("finished; cards seen:", [...seen].join(", "));
  assert.deepEqual(errors, []);
} finally { await close(); }
