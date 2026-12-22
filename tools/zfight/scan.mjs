// Finds z fighting around every finished building. It renders six views per building twice, with the camera near plane at
// 0.1 and 0.14 m and the clock frozen, and counts the pixels that differ: stable surfaces do not change, fighting ones flip.
// Writes the view and a red diff mask for any view over 40 px, plus results.json. Views with tens of thousands of pixels are
// usually a camera inside a wall, not a fight. Needs npm run dev.   node tools/zfight/scan.mjs OUT_DIR [count] [skip]
// Env: GAME_URL (default http://localhost:5173), CHROME (browser binary, as in tools/title-video/record.mjs).
import { chromium } from "playwright-core";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
const R = ".", OUT = process.argv[2], LIMIT = +(process.argv[3] ?? 5), SKIP = +(process.argv[4] ?? 0);
mkdirSync(OUT, { recursive: true });
const ids = new Set();
for (const f of readdirSync(`${R}/docs/building-status`).filter((f) => f.endsWith(".json"))) for (const p of JSON.parse(readFileSync(`${R}/docs/building-status/${f}`)).places ?? []) for (const b of p.buildings ?? []) ids.add(b);
const all = JSON.parse(readFileSync(`${R}/public/world/buildings.json`));
const list = all.filter((b) => ids.has(b.id)).slice(SKIP, SKIP + LIMIT);
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : "chromium", headless: true, args: ["--enable-gpu", "--use-angle=vulkan", "--disable-accelerated-video-decode"] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
page.on("pageerror", (e) => console.error("page error:", e.message));
await page.route("**/title/tour.mp4", (r) => r.abort());
await page.addInitScript(() => localStorage.setItem("vandy-game-save-v1", JSON.stringify({ settings: { quality: "high" } })));
await page.goto((process.env.GAME_URL ?? "http://localhost:5173"));
await page.waitForFunction(() => document.querySelector(".u-btn.primary")?.textContent?.startsWith("PLAY"), null, { timeout: 600_000, polling: 1000 });
await page.evaluate(() => { window.time.frozen = true; window.time.set(12); window.setWeather("clear"); window.snapWeather("clear"); window.walker.enabled = false; });
const results = [];
for (const b of list) {
  const cx = b.footprint.reduce((s, p) => s + p[0], 0) / b.footprint.length, cz = b.footprint.reduce((s, p) => s + p[1], 0) / b.footprint.length;
  const rad = Math.max(...b.footprint.map((p) => Math.hypot(p[0] - cx, p[1] - cz)));
  await page.evaluate(([x, z]) => window.walker.placeAt(x, window.groundAt(x, z) + 0.3, z, 0), [cx + 200, cz]); // far first so the area settles after
  await page.evaluate(([x, z]) => window.walker.placeAt(x, window.groundAt(x, z) + 0.3, z, 0), [cx, cz]);
  await page.waitForFunction(() => window.streamerStats()?.ready, null, { timeout: 120_000, polling: 500 });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(async ([cx, cz, rad]) => {
    const cam = window.walker.camera, scene = cam.getScene(), eng = window.game.engine, cv = eng.getRenderingCanvas();
    const w = cv.width, h = cv.height, mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const a = mk(), bb = mk(), d = mk();
    const views = []; const _pn = performance.now.bind(performance), t0 = _pn(); performance.now = () => t0;
    for (let i = 0; i < 6; i++) {
      const ang = (i % 4) * Math.PI / 2 + 0.4, dist = rad * 1.5 + 25 + (i >= 4 ? 40 : 0), up = i >= 4 ? 45 : 5;
      views.push([cx + Math.sin(ang) * dist, cz + Math.cos(ang) * dist, up]);
    }
    const out = [];
    for (const [i, [x, z, up]] of views.entries()) {
      const near = [0.1, 0.14];
      const draw = (c, nz) => { cam.minZ = nz; cam.position.set(x, window.groundAt(x, z) + up, z); cam.setTarget(cam.position.clone().set(cx, window.groundAt(cx, cz) + 6, cz)); scene.render(); c.getContext("2d").drawImage(cv, 0, 0); };
      draw(a, near[0]); draw(bb, near[1]);
      const ca = a.getContext("2d"), cb = bb.getContext("2d"), cd = d.getContext("2d");
      const A = ca.getImageData(0, 0, w, h).data, B = cb.getImageData(0, 0, w, h).data, D = cd.createImageData(w, h);
      let n = 0;
      for (let p = 0; p < A.length; p += 4) { const df = Math.abs(A[p] - B[p]) + Math.abs(A[p + 1] - B[p + 1]) + Math.abs(A[p + 2] - B[p + 2]); if (df > 30) { n++; D.data[p] = 255; D.data[p + 3] = 255; } else { D.data[p] = A[p] >> 2; D.data[p + 1] = A[p + 1] >> 2; D.data[p + 2] = A[p + 2] >> 2; D.data[p + 3] = 255; } }
      out.push({ i, n, img: n > 40 ? a.toDataURL("image/jpeg", 0.8) : null, diff: n > 40 ? (cd.putImageData(D, 0, 0), d.toDataURL("image/jpeg", 0.8)) : null });
    }
    performance.now = _pn; return out;
  }, [cx, cz, rad]);
  for (const v of r) { console.log(b.name ?? b.id, "view", v.i, "diffpx", v.n); if (v.img) { const nm = (b.name ?? b.id).replace(/[^a-z0-9]+/gi, "_"); writeFileSync(`${OUT}/${nm}_v${v.i}.jpg`, Buffer.from(v.img.split(",")[1], "base64")); writeFileSync(`${OUT}/${nm}_v${v.i}_diff.jpg`, Buffer.from(v.diff.split(",")[1], "base64")); } }
  results.push({ id: b.id, name: b.name, views: r.map((v) => v.n) });
}
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
await browser.close();
