// Films the promo video of docs/promo-video.md, one clip per shot, then joins them with transitions. The shots are in director.js.
//   node tools/promo/record.mjs --stills DIR [--only a,b]   three frames per shot, to judge the views first
//   node tools/promo/record.mjs DIR [--only a,b]            renders DIR/clips and DIR/promo.mp4 (kept clips are reused unless named)
//   node tools/promo/record.mjs --stitch DIR                re-stitches existing DIR/clips into DIR/promo.mp4 with transitions
// Env: FFMPEG (default ffmpeg), CHROME (browser binary).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const args = process.argv.slice(2), stills = args.includes("--stills"), stitchOnly = args.includes("--stitch");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
const dir = resolve(args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--only") ?? "promo-out");
const FFMPEG = process.env.FFMPEG ?? "ffmpeg", PORT = 5198, FPS = 30;

// Film detail, appended to the game's config as it is served: everything loaded, far trees, sharp shadows, all lights on at night.
const DETAIL = `
Object.assign(CONFIG.streaming, { loadRadiusChunks: 24, unloadRadiusChunks: 25, maxLoadsPerFrame: 64, opBudgetMs: 1000 });
CONFIG.quality.tiers.high.renderDistance = 24;
Object.assign(CONFIG.buildingLod, { detailM: 5000, shellM: 6000 });
Object.assign(CONFIG.props, { treeLodFar: [500, 1200, 2000], treeBlobFar: 5000, benchLodFar: [300, 900], nearRadius: 250, refillSec: 0 });
Object.assign(CONFIG.lighting, { shadowMapSize: 8192 });
Object.assign(CONFIG.grass, { radiusCells: 10, max: 160000 });
Object.assign(CONFIG.facade, { litFraction: 1, windowGlow: 0.62 });
Object.assign(CONFIG.windowModels, { litFraction: 1, litLarge: 1, glow: 1.35 });
CONFIG.night.windows.fittedGlow = 0.62;
Object.assign(CONFIG.night, { poolAlpha: 0.92, poolRadius: 14 });
CONFIG.lamps.glow = [1.75, 1.32, 0.76];
CONFIG.floodlights.intensity = 1.3;
`;

const run = (a) => {
  const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.error?.message ?? r.status}`);
};

/** Encodes a transition clip between tail of prevClip and head of nextClip using ffmpeg 4.x compatible filters. */
function makeTransition(prevClip, prevSec, nextClip, trans, outFile) {
  const d = Math.max(0.16, Math.min(trans.sec ?? 0.45, prevSec * 0.45));
  const half = d / 2;
  const trimPrev = Math.max(0, prevSec - d).toFixed(4);
  if (trans.type === "dissolve") {
    run([
      "-ss", trimPrev, "-t", d.toFixed(4), "-i", prevClip,
      "-t", d.toFixed(4), "-i", nextClip,
      "-filter_complex",
      `[0:v]setpts=PTS-STARTPTS,format=yuv420p[a];[1:v]setpts=PTS-STARTPTS,format=yuva420p,fade=t=in:st=0:d=${d.toFixed(4)}:alpha=1[b];[a][b]overlay=0:0:shortest=1,format=yuv420p[v]`,
      "-map", "[v]", "-an", "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", outFile,
    ]);
    return { prevTrim: d, nextSkip: d, outSec: d };
  }
  if (trans.type === "wipe") {
    run([
      "-ss", trimPrev, "-t", d.toFixed(4), "-i", prevClip,
      "-t", d.toFixed(4), "-i", nextClip,
      "-filter_complex",
      `[0:v]setpts=PTS-STARTPTS,format=yuv420p[a];[1:v]setpts=PTS-STARTPTS,format=yuv420p[b];[a][b]overlay=x='W*pow(1-min(1,t/${d.toFixed(4)}),3)':y=0:shortest=1,format=yuv420p[v]`,
      "-map", "[v]", "-an", "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", outFile,
    ]);
    return { prevTrim: d, nextSkip: d, outSec: d };
  }
  if (trans.type === "flash") {
    const aLen = (d * 0.45).toFixed(4), bLen = (d * 0.55).toFixed(4);
    const aStart = Math.max(0, prevSec - d * 0.45).toFixed(4);
    run([
      "-ss", aStart, "-t", aLen, "-i", prevClip,
      "-t", bLen, "-i", nextClip,
      "-f", "lavfi", "-t", d.toFixed(4), "-i", "color=c=#fff2cf:s=1920x1080:r=30",
      "-filter_complex",
      `[0:v]setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,format=yuv420p[base];[2:v]format=yuva420p,fade=t=in:st=0:d=${aLen}:alpha=1,fade=t=out:st=${aLen}:d=${bLen}:alpha=1[fl];[base][fl]overlay=0:0:shortest=1,format=yuv420p[v]`,
      "-map", "[v]", "-an", "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", outFile,
    ]);
    return { prevTrim: d * 0.45, nextSkip: d * 0.55, outSec: d };
  }
  if (trans.type === "black") {
    const aStart = Math.max(0, prevSec - half).toFixed(4);
    run([
      "-ss", aStart, "-t", half.toFixed(4), "-i", prevClip,
      "-t", half.toFixed(4), "-i", nextClip,
      "-filter_complex",
      `[0:v]setpts=PTS-STARTPTS,fade=t=out:st=0:d=${half.toFixed(4)}[a];[1:v]setpts=PTS-STARTPTS,fade=t=in:st=0:d=${half.toFixed(4)}[b];[a][b]concat=n=2:v=1:a=0,format=yuv420p[v]`,
      "-map", "[v]", "-an", "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", outFile,
    ]);
    return { prevTrim: half, nextSkip: half, outSec: d };
  }
  return null;
}

function stitch(ids) {
  const present = ids.map((s, i) => ({ ...s, i, clip: join(dir, "clips", `${String(i).padStart(2, "0")}-${s.id}.mp4`) })).filter((s) => existsSync(s.clip));
  if (!present.length) throw new Error("No clips found to stitch");
  const segDir = join(dir, "segs");
  rmSync(segDir, { recursive: true, force: true });
  mkdirSync(segDir, { recursive: true });

  // Compute how much is trimmed from each clip's head and tail by neighboring transitions.
  const trims = present.map(() => ({ skip: 0, trim: 0 }));
  const bridges = [];
  for (let k = 1; k < present.length; k++) {
    const prev = present[k - 1], cur = present[k];
    const t = cur.trans;
    if (!t || t.type === "cut") { bridges.push(null); continue; }
    const out = join(segDir, `tr-${String(k).padStart(2, "0")}.mp4`);
    const info = makeTransition(prev.clip, prev.sec, cur.clip, t, out);
    if (!info) { bridges.push(null); continue; }
    trims[k - 1].trim = info.prevTrim;
    trims[k].skip = info.nextSkip;
    bridges.push({ file: out, sec: info.outSec });
  }

  const parts = [];
  let total = 0;
  for (let k = 0; k < present.length; k++) {
    const s = present[k], { skip, trim } = trims[k];
    const bodySec = Math.max(0.2, s.sec - skip - trim);
    const body = join(segDir, `body-${String(k).padStart(2, "0")}.mp4`);
    run([
      "-ss", skip.toFixed(4), "-t", bodySec.toFixed(4), "-i", s.clip,
      "-vf", "setpts=PTS-STARTPTS,format=yuv420p",
      "-an", "-r", String(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", body,
    ]);
    parts.push(body);
    total += bodySec;
    if (bridges[k]) {
      parts.push(bridges[k].file);
      total += bridges[k].sec;
    }
  }

  writeFileSync(join(dir, "list.txt"), parts.map((f) => `file '${f}'`).join("\n"));
  const outMp4 = join(dir, "promo.mp4");
  run([
    "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"),
    "-vf", `fade=in:st=0:d=0.9,fade=out:st=${Math.max(0, total - 1.4).toFixed(3)}:d=1.4`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outMp4,
  ]);
  rmSync(segDir, { recursive: true, force: true });
  rmSync(join(dir, "frames"), { recursive: true, force: true });
  console.log(`${outMp4}: ${present.length} shots, ${total.toFixed(1)} s, ${(statSync(outMp4).size / 1e6).toFixed(1)} MB`);
}

let server, browser;
try {
  server = await createServer({ server: { port: PORT, strictPort: true, hmr: false }, logLevel: "warn" });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : "chromium", headless: true, args: ["--enable-gpu", "--use-angle=vulkan", "--disable-accelerated-video-decode"] });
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
    return window.director.SHOTS.map((s) => ({ id: s.id, sec: s.sec, trans: s.trans ?? null }));
  });
  if (stitchOnly) {
    await browser.close(); browser = null;
    await server.close(); server = null;
    stitch(ids);
  } else {
    mkdirSync(join(dir, stills ? "stills" : "clips"), { recursive: true });
    for (const [i, { id, sec }] of ids.entries()) {
      const clip = join(dir, "clips", `${String(i).padStart(2, "0")}-${id}.mp4`);
      if (only ? !only.includes(id) : !stills && existsSync(clip)) continue;
      const t0 = Date.now(), frames = Math.round(sec * FPS);
      try {
        await page.evaluate((i) => window.director.setup(i), i);
        const tmp = join(dir, "frames");
        rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp);
        const marks = [Math.min(18, Math.floor(frames * 0.2)), Math.floor(frames / 2), Math.max(0, frames - 5)];
        for (let f = 0; f < frames; f++) {
          const url = await page.evaluate((keep) => window.director.frame(keep), !stills || marks.includes(f));
          if (url) writeFileSync(stills ? join(dir, "stills", `${String(i).padStart(2, "0")}-${id}-${marks.indexOf(f)}.jpg`) : join(tmp, `${String(f).padStart(5, "0")}.jpg`), Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
        }
        if (!stills) run(["-framerate", String(FPS), "-i", join(tmp, "%05d.jpg"), "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", clip]);
        console.log(`${i} ${id} done in ${Math.round((Date.now() - t0) / 1000)} s`);
      } catch (e) {
        console.error(`${i} ${id} FAILED: ${e.message.split("\n").slice(0, 4).join(" | ")}`);
      }
    }
    await browser.close(); browser = null;
    await server.close(); server = null;
    if (!stills) stitch(ids);
  }
} finally {
  await browser?.close();
  await server?.close();
}
