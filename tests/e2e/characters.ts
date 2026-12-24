// Character reference shots for docs/plans/character-overhaul.md (posed rows from charactersStage.ts), so before and after compare.
// Usage: npx tsx tests/e2e/characters.ts [out dir name] [only shots starting with]. Writes tests/e2e/out/<name>/*.png.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type * as Stage from "./charactersStage";
import { openGame } from "./openGame";

const OUT = resolve("tests/e2e/out", process.argv[2] ?? "characters");
mkdirSync(OUT, { recursive: true });
const MODULE = "/tests/e2e/charactersStage.ts";
interface Page extends Window { game: Stage.StageGame & { scene: { getFrameId(): number } }; walker: Stage.StageWalker; snapWeather?: (k: "clear") => void }

const { page, errors, close } = await openGame();
try {
  const shots = await page.evaluate(async (path) => {
    const stage = (await import(/* @vite-ignore */ path)) as typeof Stage;
    const w = window as unknown as Page;
    w.snapWeather?.("clear");
    const clock = w.game.systems.find((s): s is { hour: number } => Object.hasOwn(s, "hour"));
    if (clock) clock.hour = 12;
    document.getElementById("ui")!.style.display = "none";
    return stage.SHOTS;
  }, MODULE);
  for (const name of shots.filter((n) => n.startsWith(process.argv[3] ?? ""))) {
    const frame = await page.evaluate(async ({ path, name }) => {
      const stage = (await import(/* @vite-ignore */ path)) as typeof Stage;
      const w = window as unknown as Page;
      return stage.shoot(name, w.game, w.walker);
    }, { path: MODULE, name });
    await page.waitForFunction((f) => (window as unknown as Page).game.scene.getFrameId() >= f + 8, frame, { timeout: 60_000 });
    await page.locator("#game").screenshot({ path: `${OUT}/${name}.png` });
    console.log("wrote", `${OUT}/${name}.png`);
  }
  if (errors.length) throw new Error("page errors:\n" + errors.join("\n"));
} finally {
  await close();
}
