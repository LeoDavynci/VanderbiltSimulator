// Starts Vite and a headless game, clicked through to PLAY, for the screenshot scripts.
import type { AddressInfo } from "node:net";
import type { Page, WebSocketRoute } from "playwright-core";
import { createServer } from "vite";
import { checkRenderer, launchBrowser } from "./browser";

/** FIT_PORT pins the port. Without it each run takes the first free one from 5199, so runs can go side by side. */
const PINNED = process.env.FIT_PORT ? Number(process.env.FIT_PORT) : undefined;

export interface OpenGame { page: Page; errors: string[]; close: () => Promise<void> }

export async function openGame(relay?: (socket: WebSocketRoute) => void, options: { port?: number; width: number; height: number; args: string[]; query?: string } = { width: 1280, height: 720, args: [] }): Promise<OpenGame> {
  const { width, height, args, query = "" } = options, pinned = options.port ?? PINNED;
  const server = await createServer({ server: { port: pinned ?? 5199, strictPort: pinned !== undefined, hmr: false }, logLevel: "warn" });
  await server.listen();
  const { port } = server.httpServer!.address() as AddressInfo;
  const browser = await launchBrowser(args);
  const close = async (): Promise<void> => {
    await browser.close();
    await server.close();
  };
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    await checkRenderer(page);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript("window.__name = (f) => f;"); // tsx wraps named functions, the page has no such helper
    await page.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = async () => {}; });
    // Exercise the quota fallback to capture a deterministic local world without contacting the live lobby.
    if (relay) await page.routeWebSocket("**/ws?room=*", relay);
    else await page.routeWebSocket("**/ws?room=lobby*", (ws) => ws.close());
    await page.route("**/status?room=lobby", (route) => route.fulfill({
      status: 429, json: { error: "quota" }, headers: { "access-control-allow-origin": "*" },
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
      return g.scene.meshes.some((m) => m.name.startsWith("treeL0")) && g.scene.meshes.some((m) => m.name.startsWith("paths_"));
    }, undefined, { timeout: 30_000 }).catch(() => console.warn("paths or trees did not load, shooting anyway"));
    await page.getByRole("button", { name: "PLAY", exact: true }).click({ timeout: 480_000 });
    await page.locator(".u-screen.s-news, .u-screen.s-none").first().waitFor({ state: "attached" });
    if (await page.locator(".u-screen.s-news").count()) await page.keyboard.press("Escape"); // the NEW THIS WEEK popup, once per save
    await page.locator(".u-screen").waitFor({ state: "hidden" });
    return { page, errors, close };
  } catch (e) {
    await close();
    throw e;
  }
}
