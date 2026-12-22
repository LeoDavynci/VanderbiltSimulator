// Lists ground surfaces that can z fight, read from the running game as it streams across the map: public paths, roads,
// markings and building pavements. A hit is two different looking faces in one plane with the same depth offset (paths carry
// a polygon offset, so they always beat the terrain and building pavement). Needs npm run dev.
//   node tools/zfight/ground.mjs [out.json]
// Env: GAME_URL (default http://localhost:5173), CHROME (browser binary).
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : "chromium", headless: true, args: ["--enable-gpu", "--use-angle=vulkan", "--disable-accelerated-video-decode"] });
const hits = new Map();
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.route("**/title/tour.mp4", (r) => r.abort());
  await page.goto(process.env.GAME_URL ?? "http://localhost:5173");
  await page.waitForFunction(() => document.querySelector(".u-btn.primary")?.textContent?.startsWith("PLAY"), null, { timeout: 600_000, polling: 1000 });
  await page.evaluate(() => { window.walker.enabled = false; });
  for (let x = -900; x <= 600; x += 300) for (let z = -1000; z <= 300; z += 260) {
    await page.evaluate(([x, z]) => window.walker.placeAt(x, window.groundAt(x, z) + 0.3, z, 0), [x, z]);
    await page.waitForTimeout(500);
    await page.waitForFunction(() => window.streamerStats()?.ready, null, { timeout: 120_000, polling: 250 });
    const found = await page.evaluate(async () => {
      const { findOverlaps } = await import("/src/world/coplanar.ts");
      const tris = [];
      for (const m of window.walker.camera.getScene().meshes) {
        const path = /^paths_/.test(m.name);
        if (!path && !/^buildings_-?\d+_-?\d+_roof$/.test(m.name)) continue;
        const P = m.getVerticesData("position"), N = m.getVerticesData("normal"), C = m.getVerticesData("color"), I = m.getIndices();
        if (!P || !I) continue;
        for (let f = 0; f < I.length; f += 3) {
          const ids = [I[f], I[f + 1], I[f + 2]];
          const p = ids.map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
          const [a, b, c] = p;
          const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
          const len = Math.hypot(...n);
          if (len < 1e-6 || Math.abs(n[1]) / len < 0.8) continue; // ground only
          if (N[ids[0] * 3 + 1] <= 0) continue; // undersides are culled from above
          const sign = n[1] > 0 ? 1 : -1;
          if (!path && p.some(([x, y, z]) => y - window.groundAt(x, z) > 0.5)) continue; // a roof, not pavement
          const color = C ? [0, 1, 2].map((k) => C[ids[0] * 4 + k].toFixed(2)).join(",") : "";
          // Ground textures map by world position, so faces of one material always sample the same texel where they overlap.
          tris.push({ p, n: n.map((v) => (sign * v) / len), uv: [[0, 0], [0, 0], [0, 0]], look: `${m.material.name} ${color}`, owner: path ? "path" : "building" });
        }
      }
      return findOverlaps(tris, { gap: 0.006, minArea: 0.05, uvTolerance: 0.02 })
        .filter((h) => h.a.owner === h.b.owner)
        .map((h) => ({ at: h.at.map((v) => +v.toFixed(1)), area: h.area, owner: h.a.owner, looks: [h.a.look, h.b.look].sort().join(" / ") }));
    });
    for (const h of found) hits.set(`${h.at}|${h.looks}`, h);
  }
} finally {
  await browser.close();
}
const list = [...hits.values()].sort((a, b) => b.area - a.area);
writeFileSync(process.argv[2] ?? "zfight-ground.json", JSON.stringify(list, null, 1));
const byLooks = new Map();
for (const h of list) {
  const row = byLooks.get(`${h.owner}: ${h.looks}`) ?? { area: 0, count: 0, at: h.at };
  row.area += h.area;
  row.count++;
  byLooks.set(`${h.owner}: ${h.looks}`, row);
}
console.log(`${list.length} overlapping ground face pairs, ${list.reduce((s, h) => s + h.area, 0).toFixed(0)} m2`);
for (const [key, r] of [...byLooks].sort((a, b) => b[1].area - a[1].area).slice(0, 15)) console.log(`${r.area.toFixed(1)} m2 (${r.count}) ${key}  e.g. ${r.at.join(", ")}`);
