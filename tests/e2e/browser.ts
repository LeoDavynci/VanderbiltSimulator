// Launches Chromium for the WebGL e2e scripts on the real GPU: Vulkan on Linux (the dev server's Radeon), Metal on a Mac.
// E2E_RENDER=software falls back to SwiftShader on purpose (no GPU, much slower, heavy on the CPU). E2E_CHROME points at a browser.
import { existsSync, readdirSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join } from "node:path";
import { type Browser, chromium, type Page } from "playwright-core";

export const software = process.env.E2E_RENDER === "software";

/** The newest full Chromium build Playwright has installed. The verified Linux GPU setup uses it, not the headless shell. */
function linuxChrome(): string | undefined {
  if (process.env.E2E_CHROME) return process.env.E2E_CHROME;
  const dir = join(homedir(), ".cache", "ms-playwright");
  if (!existsSync(dir)) return undefined;
  const builds = readdirSync(dir).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
  return builds.map((b) => join(dir, b, "chrome-linux64", "chrome")).find((exe) => existsSync(exe));
}

/** Headless Chromium with hardware WebGL (or SwiftShader when E2E_RENDER=software), plus any extra flags. */
export async function launchBrowser(extraArgs: string[] = []): Promise<Browser> {
  if (software) return chromium.launch({ ...(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {}), headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...extraArgs] });
  if (platform() === "darwin") return chromium.launch({ headless: true, args: ["--enable-gpu", "--use-angle=metal", "--ignore-gpu-blocklist", ...extraArgs] });
  const exe = linuxChrome();
  return chromium.launch({ ...(exe ? { executablePath: exe } : { channel: "chromium" }), headless: true, args: ["--enable-gpu", "--use-angle=vulkan", "--disable-accelerated-video-decode", ...extraArgs] });
}

/** The WebGL renderer string. Throws if a GPU run fell back to software, since speed and some effects would be wrong. */
export async function checkRenderer(page: Page): Promise<string> {
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl && ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "no WebGL2";
  });
  if (!software && /swiftshader|llvmpipe|no WebGL2/i.test(renderer))
    throw new Error(`Expected a hardware WebGL renderer, got "${renderer}". Set E2E_RENDER=software to run on the CPU on purpose.`);
  console.log(`WebGL renderer: ${renderer}`);
  return renderer;
}
