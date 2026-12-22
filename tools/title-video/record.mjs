// Renders the title screen video offline at full detail: every chunk loaded, far trees, long shadows, 4K downsampled to 1080p.
// The shots and timing are CONFIG.ui.titleVideo. Needs a running dev server (npm run dev) and ffmpeg.
//   node tools/title-video/record.mjs                 writes public/title/tour.mp4 and tour.jpg
//   node tools/title-video/record.mjs --stills DIR    one frame per shot, to judge the views first
// Env: GAME_URL (default http://localhost:5173), FFMPEG (default ffmpeg), CHROME (browser binary), CRF (default 31).
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";

const URL_ = process.env.GAME_URL ?? "http://localhost:5173";
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const CRF = process.env.CRF ?? "31";
const HOUR = 18.85; // peak golden hour (~10 deg sun elevation)
const WIDTH = 1920, HEIGHT = 1080, WARMUP_SEC = 5;
const stillsDir = process.argv[2] === "--stills" ? resolve(process.argv[3] ?? "stills") : null;

// Appended to the game's config module as it is served, so the world loads at settings far past what a laptop could play.
const MAX_DETAIL = `
Object.assign(CONFIG.streaming, { loadRadiusChunks: 24, unloadRadiusChunks: 25, maxLoadsPerFrame: 64, opBudgetMs: 1000 });
Object.assign(CONFIG.fog, { start: 2200, end: 5200 }); // the whole map is loaded, so the haze only softens the far edge
Object.assign(CONFIG.props, { treeLodFar: [700, 1700, 2300], treeBlobFar: 5000, benchLodFar: [300, 900], nearRadius: 250, refillSec: 0 });
Object.assign(CONFIG.lighting, { shadowMapSize: 8192, shadowHalfExtent: 600 });
Object.assign(CONFIG.quality.tiers.high, { cascades: 1 }); // one huge shadow map: no visible seam between cascades
Object.assign(CONFIG.crowd, { count: 1200, range: 380, recycleRange: 400, spawnMin: 0, spawnAttempts: 40 });
Object.assign(CONFIG.schedule, { spawnEvery: 0, rushEvery: 0 });
Object.assign(CONFIG.traffic, { count: 120, range: 800, recycleRange: 860 });
Object.assign(CONFIG.grass, { radiusCells: 10, max: 160000 });
`;

const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : "chromium", headless: true, args: ["--enable-gpu", "--use-angle=vulkan"] });
const work = stillsDir ?? mkdtempSync(join(tmpdir(), "title-video-"));
try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.route("**/src/core/config.ts*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `${await response.text()}\n${MAX_DETAIL}` });
  });
  await page.route("**/title/tour.mp4", (route) => route.abort()); // not needed to record, and video decoding can drop the WebGL context
  await page.addInitScript(() => localStorage.setItem("vandy-game-save-v1", JSON.stringify({ settings: { quality: "high" } })));
  await page.goto(URL_);
  await page.waitForFunction(() => document.querySelector(".u-btn.primary")?.textContent?.startsWith("PLAY"), null, { timeout: 900_000, polling: 1000 });
  console.log("world loaded");

  const { shots, fps, shotSec, fadeSec } = await page.evaluate(async (hour) => {
    const game = window.game;
    game.engine.stopRenderLoop();
    game.engine.setHardwareScalingLevel(0.5); // draw at twice the size, then downsample
    let clock = performance.now();
    performance.now = () => clock; // animations advance one video frame at a time, however long a frame takes to draw
    const load = (path) => import(/* @vite-ignore */ path);
    const [{ CONFIG }, { orbitPose }, { updateChunkDetails }, { chunkOf }] = await Promise.all(["/src/core/config.ts", "/src/ui/mapMath.ts", "/src/world/chunkManager.ts", "/shared/coords.ts"].map(load));
    const V = CONFIG.ui.titleVideo, walker = window.walker, camera = walker.camera, scene = camera.getScene();
    window.time.frozen = true;
    window.time.set(hour);
    window.setWeather("clear");
    window.snapWeather("clear");
    const out = document.createElement("canvas");
    out.width = 1920; out.height = 1080;
    const ctx = out.getContext("2d");
    window.titleShot = (index) => {
      const s = V.shots[index];
      walker.enabled = false;
      walker.placeAt(s.x, window.groundAt(s.x, s.z) + 0.3, s.z, 0); // shadows, crowd and cars gather around the body
      walker.hideAvatar();
    };
    window.titleFrame = (index, t, keep) => {
      const s = V.shots[index], dt = 1 / V.fps, ground = window.groundAt(s.x, s.z);
      clock += dt * 1000;
      for (const system of game.systems) system.update(dt);
      const pose = orbitPose(t + index * 7.3, s, s.r, s.h, (V.shotSec * 360) / V.sweepDeg);
      const [x, up, z] = pose.pos;
      camera.fov = (V.fovDeg * Math.PI) / 180;
      camera.minZ = V.nearM; // after the systems, which set their own
      camera.position.set(x, Math.max(ground + up, window.groundAt(x, z) + V.minClearanceM), z);
      camera.setTarget(camera.position.clone().set(s.x, ground + V.lookHeightM, s.z));
      const c = chunkOf({ x: s.x, z: s.z });
      updateChunkDetails(scene, c.cx, c.cz, 99); // trim and window detail everywhere, not just around the player
      if (!keep) return null;
      scene.render();
      ctx.drawImage(game.engine.getRenderingCanvas(), 0, 0, out.width, out.height); // same task as the render, while the buffer is readable
      return out.toDataURL("image/jpeg", 0.95);
    };
    return { shots: V.shots.length, fps: V.fps, shotSec: V.shotSec, fadeSec: V.fadeSec };
  }, HOUR);

  const save = (file, dataUrl) => writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64"));
  const frames = Math.round((shotSec + fadeSec) * fps);
  for (let i = 0; i < shots; i++) {
    await page.evaluate((i) => window.titleShot(i), i);
    for (let f = -WARMUP_SEC * fps; f < 0; f++) await page.evaluate(([i]) => window.titleFrame(i, 0, false), [i]); // let people and cars settle
    const liveNpcs = await page.evaluate(() => window.game.systems.find((s) => s.stats && "reacting" in s.stats)?.stats?.live ?? "?");
    if (stillsDir) {
      mkdirSync(stillsDir, { recursive: true });
      save(join(stillsDir, `shot${i}.jpg`), await page.evaluate(([i, t]) => window.titleFrame(i, t, true), [i, shotSec / 2]));
    } else {
      mkdirSync(join(work, `shot${i}`), { recursive: true });
      for (let f = 0; f < frames; f++) save(join(work, `shot${i}`, `${String(f).padStart(5, "0")}.jpg`), await page.evaluate(([i, t]) => window.titleFrame(i, t, true), [i, f / fps]));
    }
    console.log(`shot ${i + 1}/${shots} done (live NPCs: ${liveNpcs})`);
  }
  await browser.close();

  if (!stillsDir) {
    // Cross fade shot to shot, then into the first again, and cut the first fade off the front so the loop has no seam.
    const inputs = [...Array(shots).keys(), 0].flatMap((i) => ["-framerate", String(fps), "-i", join(work, `shot${i}`, "%05d.jpg")]);
    let last = "0:v";
    const chain = [];
    for (let k = 1; k <= shots; k++) {
      chain.push(`[${last}][${k}:v]xfade=transition=fade:duration=${fadeSec}:offset=${k * shotSec}[x${k}]`);
      last = `x${k}`;
    }
    chain.push(`[${last}]trim=start=${fadeSec}:duration=${shots * shotSec},setpts=PTS-STARTPTS,fps=${fps},format=yuv420p[v]`);
    mkdirSync("public/title", { recursive: true });
    const run = (args) => { const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", ...args], { stdio: "inherit" }); if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.error?.message ?? r.status}`); };
    run([...inputs, "-filter_complex", chain.join(";"), "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", CRF, "-movflags", "+faststart", "public/title/tour.mp4"]);
    run(["-i", "public/title/tour.mp4", "-frames:v", "1", "-q:v", "5", "public/title/tour.jpg"]);
    console.log(`public/title/tour.mp4 ${(statSync("public/title/tour.mp4").size / 1e6).toFixed(1)} MB`);
  }
} finally {
  await browser.close();
  if (!stillsDir) rmSync(work, { recursive: true, force: true });
}
