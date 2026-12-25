// Renders the cafe menu models (src/props/cafeModels.ts) into public/cafe/<item>.png. Run: node tools/cafe/render.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({ server: { port: 0, hmr: false, watch: null }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : "chromium", headless: true, args: ["--enable-gpu", "--use-angle=vulkan"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e));
  await page.goto(`${server.resolvedUrls.local[0]}tools/cafe/render.html`);
  await page.waitForFunction(() => window.render, null, { timeout: 60_000 });
  mkdirSync("public/cafe", { recursive: true });
  const count = await page.evaluate(() => window.count);
  for (let i = 0; i < count; i++) {
    const url = await page.evaluate((n) => window.render(n), i);
    writeFileSync(`public/cafe/${i}.png`, Buffer.from(url.split(",")[1], "base64"));
  }
  console.log(`rendered ${count} pictures`);
} finally {
  await browser.close();
  await server.close();
}
