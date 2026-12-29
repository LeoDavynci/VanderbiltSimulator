// Launches the game in headless Chromium via Vite dev server (where window.game is exposed)
// and writes every unique WebGL2 shader program compiled through gameplay startup to DIR
// (NAME.v, NAME.f, names.txt). Adapted from flyaroundbkk's tools/windows-shaders/collect.mjs (MIT).
//   node tools/windows-shaders/collect.mjs DIR [--port=5198] [--query=""] [--wait-ms=3000] [--window]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: "string", default: "5198" },
    query: { type: "string", default: "" },
    "wait-ms": { type: "string", default: "3000" },
    window: { type: "boolean", default: false },
  },
});

if (!positionals[0]) {
  console.error("Usage: node tools/windows-shaders/collect.mjs DIR [--port=5198] [--query=...] [--wait-ms=3000] [--window]");
  process.exit(2);
}

const outDir = path.resolve(positionals[0]);
const port = Number(opts.port);
const waitMs = Number(opts["wait-ms"]);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid --port: ${opts.port}`);
  process.exit(2);
}
if (!Number.isFinite(waitMs) || waitMs < 0) {
  console.error(`Invalid --wait-ms: ${opts["wait-ms"]}`);
  process.exit(2);
}

function findLinuxChrome() {
  if (process.env.E2E_CHROME) return process.env.E2E_CHROME;
  const dir = path.join(os.homedir(), ".cache", "ms-playwright");
  if (!fs.existsSync(dir)) return undefined;
  const builds = fs
    .readdirSync(dir)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
  return builds
    .map((b) => path.join(dir, b, "chrome-linux64", "chrome"))
    .find((exe) => fs.existsSync(exe));
}

const server = await createServer({ server: { port, strictPort: true, hmr: false }, logLevel: "warn" });
await server.listen();

let browser;
try {
  const exe = os.platform() === "linux" ? findLinuxChrome() : undefined;
  const args = [
    ...(opts.window
      ? ["--use-gl=angle", "--use-angle=gl"]
      : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    "--ignore-gpu-blocklist",
    "--disable-gpu-sandbox",
    "--disable-gpu-watchdog",
    ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []),
  ];
  browser = await chromium.launch({
    ...(exe ? { executablePath: exe } : {}),
    headless: !opts.window,
    args,
  });
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  page.setDefaultTimeout(300_000);

  await page.addInitScript(() => {
    window.__capturedPrograms = [];
    const proto = WebGL2RenderingContext.prototype;
    const shaderInfo = new WeakMap();
    const attached = new WeakMap();
    const wrap = (name, before) => {
      const orig = proto[name];
      proto[name] = function (...a) {
        const ret = orig.apply(this, a);
        before.call(this, ret, ...a);
        return ret;
      };
    };
    wrap("createShader", (shader, type) => {
      if (shader) shaderInfo.set(shader, { type, src: "" });
    });
    wrap("shaderSource", (_ret, shader, src) => {
      const entry = shaderInfo.get(shader);
      if (entry) entry.src = String(src);
      else shaderInfo.set(shader, { type: 0, src: String(src) });
    });
    wrap("attachShader", (_ret, prog, shader) => {
      const info = shaderInfo.get(shader);
      if (!info) return;
      const pair = attached.get(prog) ?? { v: null, f: null };
      if (info.type === 0x8b31) pair.v = shader;
      else if (info.type === 0x8b30) pair.f = shader;
      attached.set(prog, pair);
    });
    wrap("detachShader", (_ret, prog, shader) => {
      const pair = attached.get(prog);
      if (!pair) return;
      if (pair.v === shader) pair.v = null;
      if (pair.f === shader) pair.f = null;
    });
    wrap("linkProgram", (_ret, prog) => {
      const pair = attached.get(prog);
      if (!pair?.v || !pair?.f) return;
      const v = shaderInfo.get(pair.v)?.src;
      const f = shaderInfo.get(pair.f)?.src;
      if (v && f) window.__capturedPrograms.push([v, f]);
    });
  });

  // Block live multiplayer relay so shader collection is deterministic and offline-safe.
  await page.routeWebSocket("**/ws?room=*", (ws) => ws.close());
  await page.route("**/status?room=lobby", (route) =>
    route.fulfill({ status: 429, json: { error: "quota" }, headers: { "access-control-allow-origin": "*" } }),
  );

  const url = new URL(`http://localhost:${port}/`);
  const params = new URLSearchParams(opts.query.replace(/^\?/, ""));
  if (!params.has("govern")) params.set("govern", "0");
  params.set("mp", `ws://localhost:${port}/ws`);
  url.search = params.toString();
  await page.goto(url.toString());

  // Mirror tests/e2e/openGame.ts: wait for campus meshes, click PLAY so game.covered() clears, and render frames.
  await page.waitForFunction(
    () => !!window.game?.scene?.meshes?.some((m) => m.getTotalVertices() > 1000),
    null,
    { timeout: 120_000 },
  );
  await page
    .waitForFunction(
      () => {
        const meshes = window.game?.scene?.meshes ?? [];
        return meshes.some((m) => m.name.startsWith("treeL0")) && meshes.some((m) => m.name.startsWith("paths_"));
      },
      null,
      { timeout: 30_000 },
    )
    .catch(() => console.warn("paths or trees did not finish loading before PLAY; continuing"));

  await page.getByRole("button", { name: "PLAY", exact: true }).click({ timeout: 300_000 });
  await page.locator(".u-screen.s-news, .u-screen.s-none").first().waitFor({ state: "attached" });
  if (await page.locator(".u-screen.s-news").count()) await page.keyboard.press("Escape");
  await page.locator(".u-screen").waitFor({ state: "hidden" });

  await page.waitForFunction(
    () => {
      const s = window.game?.scene;
      return !!s && s.getWaitingItemsCount() === 0 && s.getFrameId() > 2;
    },
    null,
    { timeout: 60_000 },
  ).catch(() => {});
  await page.waitForTimeout(waitMs);

  const captured = await page.evaluate(() => window.__capturedPrograms);
  const unique = new Map();
  for (const [v, f] of captured) {
    // Babylon emits `#define SHADER_NAME fragment:<name>` / `vertex:<name>`.
    const rawLabel =
      f.match(/#define SHADER_NAME (?:fragment:|vertex:)?([^\s]+)/)?.[1] ??
      f.match(/\/\/\s*SHADER[_\s]*NAME[:\s]*(\w+)/i)?.[1] ??
      v.match(/#define SHADER_NAME (?:fragment:|vertex:)?([^\s]+)/)?.[1] ??
      "program";
    const label = rawLabel.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64) || "program";
    const hash = createHash("sha256").update(v).update("\0").update(f).digest("hex").slice(0, 8);
    unique.set(`${label}-${hash}`, [v, f]);
  }

  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, [v, f]] of unique) {
    fs.writeFileSync(path.join(outDir, `${name}.v`), v);
    fs.writeFileSync(path.join(outDir, `${name}.f`), f);
  }
  const names = [...unique.keys()];
  fs.writeFileSync(path.join(outDir, "names.txt"), names.length ? names.join("\n") + "\n" : "");
  console.log(`${names.length} unique WebGL2 shader programs written to ${outDir}`);
  if (!names.length) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  await server.close();
}
