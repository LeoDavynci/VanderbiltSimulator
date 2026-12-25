// Shoots people and vehicles in one graphics style: posed rows on a floor (the same picture every run), then live places on campus.
// Run: ./node_modules/.bin/tsx tests/e2e/modelShots.ts <storybook|realistic|hyper> [folder] [only: comma separated names]
import { mkdirSync } from "node:fs";
import type * as People from "./charactersStage";
import type * as Things from "./modelStage";
import { openGame } from "./openGame";

const style = process.argv[2] ?? "hyper", out = process.argv[3] ?? `tests/e2e/out/models-${style}`, only = process.argv[4]?.split(",");
const PEOPLE = ["female-standing", "female-walking", "gait-side", "run-side", "looks", "specials", "hands", "joints", "bends", "faces", "faces-shapes", "mouths", "levels", "levels-near", "clap", "faces-tongue", "wardrobe-male-front-1", "wardrobe-male-rear-1", "wardrobe-female-front-2", "wardrobe-female-front-3", "wardrobe-male-front-3", "wardrobe-female-rear-3", "fit-female-run"];
type P3 = [number, number, number];
/** at: the spot the people gather round. car: stand by the nearest car on the road instead. */
const LIVE: { name: string; hour: number; weather?: string; car?: boolean; at: P3 }[] = [
  { name: "live-day", hour: 11, at: [40, 0, 60] }, { name: "live-lowsun", hour: 18.3, at: [40, 0, 60] }, { name: "live-night", hour: 22, at: [40, 0, 60] }, { name: "live-rain", hour: 12, weather: "rain", at: [40, 0, 60] },
  { name: "street-day", hour: 11, car: true, at: [150, 0, -60] }, { name: "street-lowsun", hour: 18.3, car: true, at: [150, 0, -60] }, { name: "street-night", hour: 22, car: true, at: [150, 0, -60] }, { name: "street-rain", hour: 12, weather: "rain", car: true, at: [150, 0, -60] },
];
interface Win { crowd?: { st: { live: boolean; x: number; z: number }[] }; game: People.StageGame & { scene: { getFrameId(): number; transformNodes: { name: string; isEnabled(): boolean; getChildMeshes(): { name: string }[]; position: { x: number; y: number; z: number }; rotation: { y: number } }[] } }; walker: People.StageWalker; snapWeather(k: string): void; time: { hour: number }; heightAt(x: number, z: number): number }
mkdirSync(out, { recursive: true });
const { page, errors, close } = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 1280, height: 720, args: [], query: style === "storybook" ? "q=high&style=storybook" : `q=high&style=${style}` });
const want = (name: string) => !only || only.some((o) => name === o || (o.endsWith("*") && name.startsWith(o.slice(0, -1))));
try {
  await page.evaluate(() => { document.getElementById("ui")!.style.display = "none"; });
  const sky = (hour: number, weather = "clear") => page.evaluate((v) => { const w = window as unknown as Win; w.snapWeather(v.weather); w.time.hour = v.hour; }, { hour, weather });
  const rows = await page.evaluate(async () => { const m = "/tests/e2e/modelStage.ts"; return Object.keys(((await import(/* @vite-ignore */ m)) as typeof Things).ROWS); });
  const stage: { name: string; hour: number; weather?: string }[] = [...PEOPLE.map((name) => ({ name, hour: 12 })), ...rows.map((name) => ({ name, hour: 12 })),
    ...["duo", "car-close", "riders"].flatMap((name) => [{ name, hour: 18.2 }, { name, hour: 22 }])];
  for (const { name, hour } of stage) {
    const file = hour === 12 ? name : `${name}-${hour}`;
    if (!want(file)) continue;
    await sky(hour);
    const frame = await page.evaluate(async (v) => {
      const w = window as unknown as Win, a = "/tests/e2e/charactersStage.ts", b = "/tests/e2e/modelStage.ts";
      const people = (await import(/* @vite-ignore */ a)) as typeof People, things = (await import(/* @vite-ignore */ b)) as typeof Things;
      return v in things.ROWS ? things.place(v, w.game, w.walker) : people.shoot(v, w.game, w.walker);
    }, name);
    await page.waitForFunction((f) => (window as unknown as Win).game.scene.getFrameId() >= f + 10, frame, { timeout: 60_000 });
    await page.screenshot({ path: `${out}/${file}.png` });
  }
  console.log("stage done");
  for (const shot of LIVE.filter((s) => want(s.name))) {
    await sky(shot.hour, shot.weather);
    await page.evaluate(({ at }) => { const w = window as unknown as Win; w.walker.rescue(at[0], w.heightAt(at[0], at[2]), at[2]); }, shot);
    await page.waitForTimeout(shot.name.endsWith("day") ? 6000 : 2500);
    await page.evaluate(({ at, car }) => {
      const w = window as unknown as Win, near = (p: { x: number; z: number }) => Math.hypot(p.x - at[0], p.z - at[2]);
      const people = w.crowd?.st.filter((s) => s.live).map((s) => ({ x: s.x, y: w.heightAt(s.x, s.z), z: s.z })) ?? [];
      const packed = (p: { x: number; z: number }) => people.filter((q) => Math.hypot(p.x - q.x, p.z - q.z) < 6).length, group = car ? undefined : people.filter((q) => near(q) < 60).sort((a, b) => packed(b) - packed(a))[0];
      const c = car ? w.game.scene.transformNodes.filter((n) => n.name === "trafficCar" && n.isEnabled() && !n.getChildMeshes().some((m) => /fsae/.test(m.name))).sort((a, b) => near(a.position) - near(b.position))[0] : undefined;
      const p = c?.position ?? group ?? { x: at[0], y: w.heightAt(at[0], at[2]), z: at[2] }, yaw = (c?.rotation.y ?? 0) + 0.5, d = car ? 7 : 6;
      w.walker.setFixedView({ pos: [p.x + Math.sin(yaw) * d, p.y + 1.7, p.z + Math.cos(yaw) * d], target: [p.x, p.y + 0.9, p.z] });
    }, shot);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${shot.name}.png` });
  }
  console.log(`shots in ${out}`, errors.length ? errors : "no page errors");
} finally {
  await close();
}
if (errors.length) process.exitCode = 1;
