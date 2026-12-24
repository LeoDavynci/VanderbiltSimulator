// Shoots the same places in one graphics style, to compare styles or to see that a change left a style alone.
// Run: ./node_modules/.bin/tsx tests/e2e/styleShots.ts <storybook|realistic|hyper> [folder, default tests/e2e/out/<style>]
import { mkdirSync } from "node:fs";
import { openGame } from "./openGame";

const style = process.argv[2] ?? "hyper", out = process.argv[3] ?? `tests/e2e/out/${style}`;
type P3 = [number, number, number];
// Heights are above the ground at that spot.
const SHOTS: { name: string; pos: P3; target: P3; hour: number; weather?: string }[] = [
  { name: "day", pos: [40, 1.8, 60], target: [0, 8, 0], hour: 11 },
  { name: "lawn", pos: [-95, 1.8, 0], target: [-95, 1, -11], hour: 10 },
  { name: "facade", pos: [30, 1.7, -60], target: [10, 6, -90], hour: 14 },
  { name: "lowsun", pos: [90, 1.7, 60], target: [40, 6, 45], hour: 18.3 },
  { name: "night", pos: [44, 1.8, 46], target: [0, 6, 10], hour: 22 },
  { name: "rain", pos: [60, 1.7, 48], target: [90, 0, 60], hour: 12, weather: "rain" },
  { name: "snow", pos: [28.1, 1.8, 30.9], target: [14.2, 5, 13.2], hour: 12, weather: "snow" },
  { name: "aerial", pos: [120, 70, 160], target: [-40, 5, -40], hour: 13 },
];
mkdirSync(out, { recursive: true });
const { page, errors, close } = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 1280, height: 720, args: [], query: `q=high&style=${style}` });
try {
  await page.evaluate(() => { document.getElementById("ui")!.style.display = "none"; });
  for (const shot of SHOTS) {
    await page.evaluate((v) => {
      const w = window as unknown as { snapWeather(k: string): void; time: { hour: number }; heightAt(x: number, z: number): number; walker: { rescue(x: number, y: number, z: number): void; setFixedView(v: unknown): void } };
      const up = ([x, y, z]: P3): P3 => [x, y + w.heightAt(x, z), z], target = up(v.target);
      w.snapWeather(v.weather ?? "clear");
      w.time.hour = v.hour;
      w.walker.rescue(...target);
      w.walker.setFixedView({ pos: up(v.pos), target });
    }, shot);
    await page.waitForTimeout(2500); // chunks and light settle
    await page.screenshot({ path: `${out}/${shot.name}.png` });
  }
  console.log(`${SHOTS.length} shots in ${out}`, errors.length ? errors : "no page errors");
} finally {
  await close();
}
if (errors.length) process.exitCode = 1;
