// npm run perf:stream. Flies the player across the whole baked slice and reports hitches and memory growth.
// Uses the real GPU (see browser.ts) and keeps timers unthrottled, so run it on the laptop, not in CI.
import { openGame } from "./openGame";

const SPEED = Number(process.env.SPEED ?? 30); // m/s, a sprint is 8.25 so 30 stresses streaming harder than any real walk
if (!Number.isFinite(SPEED) || SPEED <= 0) throw new Error("SPEED must be positive and finite");
const { page, errors, close } = await openGame(undefined, {
  port: 5196, width: 1440, height: 900,
  args: ["--disable-renderer-backgrounding", "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows", "--enable-precise-memory-info", "--js-flags=--expose-gc"],
});

const result = await page.evaluate(async (speed) => {
  const w = window as unknown as Record<string, any>;
  const game = w.game, walker = w.walker, heightAt = w.heightAt as (x: number, z: number) => number;
  const { chunks, chunkSize } = await (await fetch("/world/terrain.json")).json() as { chunkSize: number; chunks: { cx: number; cz: number }[] };
  // The northwest extension makes two corners of the bounding rectangle unplayable.
  const rows = [...new Set(chunks.map(c => c.cz))].sort((a, b) => a - b);
  const center = (i: number) => (i + 0.5) * chunkSize;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 3; i++) {
    const cz = rows[Math.round(i * (rows.length - 1) / 3)]!;
    const xs = chunks.filter(c => c.cz === cz).map(c => c.cx);
    const left = center(Math.min(...xs)), right = center(Math.max(...xs)), z = center(cz);
    if (i) {
      const [lastX, lastZ] = pts[pts.length - 1]!;
      const turn = Math.max(left, Math.min(right, lastX));
      pts.push([turn, lastZ], [turn, z]);
    }
    pts.push([i % 2 ? right : left, z], [i % 2 ? left : right, z]);
  }
  const gc = (): number => { w.gc?.(); return (performance as any).memory.usedJSHeapSize / 1048576; };
  const stat = () => ({ meshes: game.scene.meshes.length, geoms: game.scene.geometries.length, verts: game.scene.getTotalVertices(), chunks: w.streamerStats().loaded });
  walker.body.position.set(pts[0]![0], heightAt(pts[0]![0], pts[0]![1]) + 1, pts[0]![1]);
  await new Promise((r) => setTimeout(r, 2500));
  const deadline = performance.now() + 60_000;
  while (!w.streamerStats().ready) {
    if (performance.now() > deadline) throw new Error("Starting chunks did not finish loading");
    await new Promise(requestAnimationFrame);
  }
  w.streamerStats(true);
  const heap0 = gc(), stat0 = stat();
  const frames: number[] = []; let last = performance.now();
  const obs = game.scene.onAfterRenderObservable.add(() => { const n = performance.now(); frames.push(n - last); last = n; });
  const samples: { t: number; heap: number; chunks: number; meshes: number }[] = [];
  const t0 = performance.now();
  let leg = 1, travelled = 0, nextSample = 0;
  while (leg < pts.length) {
    await new Promise(requestAnimationFrame);
    const now = performance.now();
    const distance = speed * (now - t0) / 1000;
    // Sample the route independently of physics and carry any excess distance through turns.
    while (leg < pts.length) {
      const [x, z] = pts[leg - 1]!, [tx, tz] = pts[leg]!;
      const length = Math.hypot(tx - x, tz - z);
      if (travelled + length <= distance) { travelled += length; leg++; continue; }
      const t = (distance - travelled) / length;
      const nx = x + (tx - x) * t, nz = z + (tz - z) * t;
      walker.body.position.set(nx, heightAt(nx, nz) + 1, nz);
      break;
    }
    if (now >= nextSample) { nextSample = now + 5000; samples.push({ t: Math.round((now - t0) / 1000), heap: Math.round((performance as any).memory.usedJSHeapSize / 1048576), chunks: w.streamerStats().loaded, meshes: game.scene.meshes.length }); }
  }
  const [endX, endZ] = pts[pts.length - 1]!;
  walker.body.position.set(endX, heightAt(endX, endZ) + 1, endZ);
  const seconds = (performance.now() - t0) / 1000;
  game.scene.onAfterRenderObservable.remove(obs);
  await new Promise((r) => setTimeout(r, 1500));
  const heap1 = gc(), stat1 = stat();
  const f = frames.slice(5).sort((a, b) => a - b), n = f.length;
  return {
    meters: travelled, seconds: +seconds.toFixed(2), frames: n, p50: +f[n >> 1]!.toFixed(1), p99: +f[Math.floor(n * 0.99)]!.toFixed(1), max: +f[n - 1]!.toFixed(1),
    over33: f.filter((v) => v > 33.4).length, over50: f.filter((v) => v > 50).length, over100: f.filter((v) => v > 100).length,
    heapStartMB: +heap0.toFixed(1), heapEndMB: +heap1.toFixed(1), stat0, stat1, maxOpMs: +w.streamerStats().maxOpMs.toFixed(1),
    maxFrameMs: +w.streamerStats().maxFrameMs.toFixed(2), layerMs: w.streamerStats().layerMs, samples,
  };
}, SPEED).finally(close);
console.log(JSON.stringify(result, null, 1));
if (errors.length) console.error("page errors:", errors);
const bad = result.over50 > 0 || result.heapEndMB - result.heapStartMB > 20 || result.stat1.meshes > result.stat0.meshes + 40;
console.log(bad ? "RESULT: needs attention" : "RESULT: no frame over 50 ms, memory and mesh counts flat");
process.exitCode = errors.length || bad ? 1 : 0; // set, do not exit: process.exit can cut off buffered stdout
