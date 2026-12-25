// Films the promo video of docs/promo-video.md, one clip per shot, then joins them. The shots are in director.js.
//   node tools/promo/record.mjs --stills DIR [--only a,b]   three frames per shot, to judge the views first
//   node tools/promo/record.mjs DIR [--only a,b]            renders DIR/clips and DIR/promo.mp4 (kept clips are reused unless named)
// Env: FFMPEG (default ffmpeg), CHROME (browser binary).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const args = process.argv.slice(2), stills = args.includes("--stills");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const dir = resolve(args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--only") ?? "promo-out");
const FFMPEG = process.env.FFMPEG ?? "ffmpeg", PORT = 5198;

// Film detail, appended to the game's config as it is served: everything loaded, far trees, sharp shadows.
const DETAIL = `
Object.assign(CONFIG.streaming, { loadRadiusChunks: 24, unloadRadiusChunks: 25, maxLoadsPerFrame: 64, opBudgetMs: 1000 });
CONFIG.quality.tiers.high.renderDistance = 24;
Object.assign(CONFIG.buildingLod, { detailM: 5000, shellM: 6000 });
Object.assign(CONFIG.props, { treeLodFar: [500, 1200, 2000], treeBlobFar: 5000, benchLodFar: [300, 900], nearRadius: 250, refillSec: 0 });
Object.assign(CONFIG.lighting, { shadowMapSize: 8192 });
Object.assign(CONFIG.grass, { radiusCells: 10, max: 160000 });
`;

const run = (a) => { const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", ...a], { stdio: "inherit" }); if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.error?.message ?? r.status}`); };
const server = await createServer({ server: { port: PORT, strictPort: true, hmr: false }, logLevel: "warn" });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : "chromium", headless: true, args: ["--enable-gpu", "--use-angle=vulkan", "--disable-accelerated-video-decode"] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.text().startsWith("director") && console.log(m.text()));
  await page.route("**/src/core/config.ts*", async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: `${await res.text()}\n${DETAIL}` }); });
  await page.route("**/title/tour.mp4", (r) => r.abort());
  // No live lobby: nobody real is ever in the film.
  await page.routeWebSocket("**/ws?room=*", (ws) => ws.close());
  await page.route("**/status?room=lobby", (r) => r.fulfill({ status: 429, json: { error: "quota" }, headers: { "access-control-allow-origin": "*" } }));
  await page.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = async () => {}; localStorage.setItem("vandy-game-save-v1", JSON.stringify({ settings: { quality: "high" } })); });
  await page.goto(`http://localhost:${PORT}/?mp=ws://localhost:${PORT}/ws`);
  await page.getByRole("button", { name: "PLAY", exact: true }).click({ timeout: 480_000 });
  await page.locator(".u-screen.s-news, .u-screen.s-none").first().waitFor({ state: "attached" });
  if (await page.locator(".u-screen.s-news").count()) await page.keyboard.press("Escape");
  await page.locator(".u-screen").waitFor({ state: "hidden" });
  console.log("playing");
  const ids = await page.evaluate(async () => {
    window.game.engine.stopRenderLoop();
    window.game.engine.setHardwareScalingLevel(0.5); // draw at twice the size, then downsample
    window.director = await import("/tools/promo/director.js");
    return window.director.SHOTS.map((s) => ({ id: s.id, sec: s.sec }));
  });
  mkdirSync(join(dir, stills ? "stills" : "clips"), { recursive: true });
  for (const [i, { id, sec }] of ids.entries()) {
    const clip = join(dir, "clips", `${String(i).padStart(2, "0")}-${id}.mp4`);
    if (only ? !only.includes(id) : !stills && existsSync(clip)) continue;
    const t0 = Date.now(), frames = Math.round(sec * 30);
    try {
      await page.evaluate((i) => window.director.setup(i), i);
      const tmp = join(dir, "frames");
      rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp);
      const marks = [2, Math.floor(frames / 2), frames - 3];
      for (let f = 0; f < frames; f++) {
        const url = await page.evaluate((keep) => window.director.frame(keep), !stills || marks.includes(f));
        if (url) writeFileSync(stills ? join(dir, "stills", `${String(i).padStart(2, "0")}-${id}-${marks.indexOf(f)}.jpg`) : join(tmp, `${String(f).padStart(5, "0")}.jpg`), Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
      }
      if (!stills) run(["-framerate", "30", "-i", join(tmp, "%05d.jpg"), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", clip]);
      console.log(`${i} ${id} done in ${Math.round((Date.now() - t0) / 1000)} s`);
    } catch (e) {
      console.error(`${i} ${id} FAILED: ${e.message.split("\n").slice(0, 4).join(" | ")}`);
    }
  }
  if (!stills) {
    const list = ids.map(({ id }, i) => join(dir, "clips", `${String(i).padStart(2, "0")}-${id}.mp4`)).filter(existsSync);
    writeFileSync(join(dir, "list.txt"), list.map((f) => `file '${f}'`).join("\n"));
    const total = ids.filter((_, i) => existsSync(join(dir, "clips", `${String(i).padStart(2, "0")}-${ids[i].id}.mp4`))).reduce((n, s) => n + s.sec, 0);
    run(["-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-vf", `fade=in:0:30,fade=out:st=${total - 1.5}:d=1.5`, "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(dir, "promo.mp4")]);
    rmSync(join(dir, "frames"), { recursive: true, force: true });
    console.log(`${join(dir, "promo.mp4")}: ${list.length} shots, ${total.toFixed(1)} s`);
  }
} finally {
  await browser.close();
  await server.close();
}
