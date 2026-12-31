// Starts Vite and a headless game, clicked through to PLAY, for the screenshot scripts.
import { rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { Browser, Page, WebSocketRoute } from "playwright-core";
import { createServer } from "vite";
import { checkRenderer, launchBrowser } from "./browser";

/** FIT_PORT pins the port. Without it each run takes the first free one from 5199, so runs can go side by side. */
const PINNED = process.env.FIT_PORT ? Number(process.env.FIT_PORT) : undefined;

interface Options {
  port?: number; width?: number; height?: number; args?: string[]; query?: string;
  /** Name of the batch. Gives it its own Vite cache: a server that starts can delete the cache another one is serving from. */
  capture?: string;
  /** The lobby lets us in, for a relay that answers. Without it the game plays alone. */
  online?: boolean;
}

/** another: a second player, on the same server and in the same browser but with a save of their own. */
export interface OpenGame { page: Page; errors: string[]; close: () => Promise<void>; another: (relay: (socket: WebSocketRoute) => void) => Promise<Page> }

export async function openGame(relay?: (socket: WebSocketRoute) => void, options: Options = {}): Promise<OpenGame> {
  const { port: pinned = PINNED, width = 1280, height = 720, args = [], query = "", capture, online = false } = options;
  const cacheDir = capture && `node_modules/.vite-captures/${capture}`;
  const server = await createServer({ ...(cacheDir && { cacheDir }), server: { port: pinned ?? 5199, strictPort: pinned !== undefined, hmr: false }, logLevel: "warn" });
  let browser: Browser | undefined;
  const close = async (): Promise<void> => {
    await browser?.close();
    await server.close();
    if (cacheDir) rmSync(cacheDir, { recursive: true, force: true }); // 22 MB each, and filling it again takes under a second
  };
  try {
    await server.listen();
    const { port } = server.httpServer!.address() as AddressInfo;
    const chrome = browser = await launchBrowser(args), errors: string[] = [];
    const enter = async (relay?: (socket: WebSocketRoute) => void): Promise<Page> => {
      const page = await chrome.newPage({ viewport: { width, height } });
      await checkRenderer(page);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript("window.__name = (f) => f;"); // tsx wraps named functions, the page has no such helper
      await page.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = async () => {}; });
      // Exercise the quota fallback to capture a deterministic local world without contacting the live lobby.
      if (relay) await page.routeWebSocket("**/ws?room=*", relay);
      else await page.routeWebSocket("**/ws?room=lobby*", (ws) => ws.close());
      await page.route("**/status?room=lobby", (route) => route.fulfill({
        ...(online ? { status: 200, json: { online: 1, max: 50 } } : { status: 429, json: { error: "quota" } }), headers: { "access-control-allow-origin": "*" },
      }));
      await page.goto(`http://localhost:${port}/?${query}&mp=ws://localhost:${port}/ws`);
      // The page exposes game and walker in dev builds. Wait until buildings.json has produced the big merged mesh.
      await page.waitForFunction(() => {
        const g = (window as unknown as { game?: { scene: { meshes: { getTotalVertices(): number }[] } } }).game;
        return !!g?.scene?.meshes.some((m) => m.getTotalVertices() > 1000);
      }, undefined, { timeout: 60_000 });

      // Terrain, paths and trees load after buildings, so wait for their meshes (they may legitimately be absent).
      await page.waitForFunction(() => {
        const g = (window as unknown as { game: { scene: { meshes: { name: string }[] } } }).game;
        return g.scene.meshes.some((m) => m.name.startsWith("treeL")) && g.scene.meshes.some((m) => m.name.startsWith("paths_"));
      }, undefined, { timeout: 30_000 }).catch(() => console.warn("paths or trees did not load, shooting anyway"));
      await page.getByRole("button", { name: /^PLAY( · \d+ ONLINE)?$/ }).click({ timeout: 480_000 });
      await page.locator(".u-screen.s-news, .u-screen.s-none").first().waitFor({ state: "attached" });
      if (await page.locator(".u-screen.s-news").count()) await page.keyboard.press("Escape"); // the NEW THIS WEEK popup, once per save
      await page.locator(".u-screen").waitFor({ state: "hidden" });
      return page;
    };
    return { page: await enter(relay), errors, close, another: enter };
  } catch (e) {
    await close();
    throw e;
  }
}
