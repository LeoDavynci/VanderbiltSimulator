// Starts Vite, opens the game in headless Chrome, and saves a PNG per preset view into tests/e2e/out.
// Runs on the GPU (see browser.ts), but headless frame rates still say nothing about the laptop: these check layout and appearance.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { openGame, PORT } from "./openGame";
import { readFileSync } from "node:fs";
import { VIEWS as PRESET_VIEWS, type View } from "./views";

const OUT = resolve("tests/e2e/out");
// --views=file.json renders the views in that file (an array of View) instead of the presets, for camera searches.
const viewsArg = process.argv.find((a) => a.startsWith("--views="))?.slice(8);
const VIEWS: View[] = viewsArg ? (JSON.parse(readFileSync(resolve(viewsArg), "utf8")) as View[]) : PRESET_VIEWS;
mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const WIDE = Number(process.env.FIT_WIDE ?? 2560); // a computer without a graphics card draws 1600 in under half the time, still more than a contact sheet shows
// Clean shots are twice the size: the game's pixel look halves the detail, and at 1280 wide a window bar is under one pixel.
const { page, errors, close } = await openGame(undefined, args.includes("--clean") ? { port: PORT, width: WIDE, height: (WIDE * 9) / 16, args: [] } : undefined);
let failed = false, shot = 0;
try {
  const only = args.find((a) => !a.startsWith("--")); // optional name prefix, e.g. fit-kirkland
  const clean = args.includes("--clean"); // hide trees, props, people, weather and the HUD so only buildings, ground and sky show
  const suffix = clean ? "-clean" : "";
  const hideArg = args.find((a) => a.startsWith("--hide="))?.slice(7); // regex of mesh names to disable, to find which layer a flicker belongs to
  if (hideArg) await page.evaluate((re) => {
    const g = (window as unknown as { game: { scene: { meshes: { name: string; setEnabled(b: boolean): void }[] } } }).game;
    for (const m of g.scene.meshes) if (new RegExp(re).test(m.name)) m.setEnabled(false);
  }, hideArg);
  if (args.includes("--no-hud")) await page.evaluate(() => { // keep trees and props, hide the interface, fix the weather (before and after sheets)
    const ui = document.getElementById("ui");
    if (ui) ui.style.display = "none";
    (window as unknown as { snapWeather?: (k: "clear") => void }).snapWeather?.("clear");
  });
  if (clean) {
    // Full detail at any distance, or small parts a player sees up close would look missing from the corner cameras.
    await page.evaluate("import('/src/core/config.ts').then(({ CONFIG }) => { CONFIG.buildingLod.detailM = CONFIG.buildingLod.shellM = 1e4; })");
    await page.evaluate(() => {
      (window as unknown as { game: { scene: { fogEnabled: boolean } } }).game.scene.fogEnabled = false;
      const hide = /^(treeL|coniferL|benchL|lamp|crowd|ambient|rain|player|avatar|scooter|bike|wheel)/;
      const g = (window as unknown as { game: { scene: { meshes: { name: string; setEnabled(b: boolean): void }[] } } }).game;
      for (const m of g.scene.meshes) if (hide.test(m.name)) m.setEnabled(false);
      const ui = document.getElementById("ui");
      if (ui) ui.style.display = "none";
      // Weather is random per run; clean shots snap to clear skies (no blend, dry ground) so colours compare across rounds and
      // single-view runs match full ones (dev-only hook from main.ts).
      (window as unknown as { snapWeather?: (k: "clear") => void }).snapWeather?.("clear");
    });
  }
  // --showcase: clear sky, no distance fog and no HUD, but trees, people and props stay (before and after sheets, high aerials).
  if (args.includes("--showcase")) await page.evaluate(() => {
    const w = window as unknown as { snapWeather?: (k: "clear") => void; game: { scene: { fogEnabled: boolean } } };
    w.snapWeather?.("clear");
    w.game.scene.fogEnabled = false;
    const ui = document.getElementById("ui");
    if (ui) ui.style.display = "none";
  });
  for (const v of VIEWS.filter((x) => !only || x.name.startsWith(only))) {
    const frame = await page.evaluate(
      (view) => {
        const w = window as unknown as { game: { scene: { getFrameId(): number; activeCamera: unknown }; systems: { hour?: number }[] }; walker: { setFixedView(v: unknown): void; rescue(x: number, y: number, z: number): void }; heightAt?: (x: number, z: number) => number };
        const base = view.level === "camera" ? view.pos : view.target;
        const up = (p: number[]): number[] => { const at = view.level ? base : p; return [p[0]!, p[1]! + (w.heightAt?.(at[0]!, at[2]!) ?? 0), p[2]!]; };
        const clock = w.game.systems.find((system) => Object.hasOwn(system, "hour"));
        if (clock && view.hour !== undefined) clock.hour = view.hour;
        const t = up(view.target);
        w.walker.rescue(t[0]!, t[1]!, t[2]!); // chunks stream around the player, so stand at the target
        w.walker.setFixedView({ pos: up(view.pos), target: t });
        // A view may state the horizontal field of view of the photo it matches; the rest keep the lens they started with.
        const cam = w.game.scene.activeCamera as unknown as { fov: number; defaultFov?: number; minZ: number } | null;
        const engine = w.game.scene as unknown as { getEngine(): { getAspectRatio(c: unknown): number } };
        if (cam) {
          cam.defaultFov ??= cam.fov;
          cam.minZ = view.pos[1]! > 15 ? 1 : 0.1; // the same near planes as the game in the air and on foot, or layers close together flicker from up high
          cam.fov = view.hfov ? 2 * Math.atan(Math.tan((view.hfov * Math.PI) / 360) / engine.getEngine().getAspectRatio(cam)) : cam.defaultFov;
        }
        return w.game.scene.getFrameId();
      },
      { pos: v.pos, target: v.target, hour: v.hour, hfov: v.hfov, level: v.level },
    );
    // Time alone does not guarantee a rendered frame after a long jump on software WebGL.
    await page.waitForFunction(({ x, z, frame }) => {
      const w = window as unknown as { game: { scene: {
        activeCamera: { position: { x: number; z: number } } | null;
        getFrameId(): number;
      } } };
      const scene = w.game.scene, camera = scene.activeCamera;
      return camera && Math.hypot(camera.position.x - x, camera.position.z - z) < 0.01 && scene.getFrameId() >= frame + 8;
    }, { x: v.pos[0], z: v.pos[2], frame }, { timeout: 60000 });
    // Ground and buildings stream in over several frames: a clean shot waits until no mesh has been added for half a second.
    if (clean) for (let i = 0, before = -1, now = 0; i < 20 && before !== now; i++) {
      before = now;
      await page.waitForTimeout(500);
      now = await page.evaluate(() => (window as unknown as { game: { scene: { meshes: unknown[] } } }).game.scene.meshes.length);
    }
    // SETTLE_MS (optional): extra time for terrain and pavement chunks to stream in on slow software rendering.
    if (process.env.SETTLE_MS) await page.waitForTimeout(Number(process.env.SETTLE_MS));
    if (!shot++) await page.waitForTimeout(Number(process.env.FIRST_MS ?? 9000)); // the first picture comes while the streets round it are still loading
    if (v.eye !== undefined) {
      // Stand v.eye meters above the top surface under the camera (a patio or deck, not just the terrain) and look level.
      const frame2 = await page.evaluate(({ x, z, tx, tz, eye }) => {
        type V3 = { x: number; y: number; z: number; clone(): V3; copyFromFloats(x: number, y: number, z: number): V3 };
        const g = (window as unknown as { game: { scene: { activeCamera: { position: V3; setTarget(t: V3): void }; getEngine(): { getRenderWidth(): number; getRenderHeight(): number }; pick(x: number, y: number, f?: (m: { isEnabled(): boolean; isVisible: boolean }) => boolean): { hit: boolean; pickedPoint: V3 | null }; getFrameId(): number } }; walker: { setFixedView(v: unknown): void } });
        const sc = g.game.scene, cam = sc.activeCamera;
        cam.position.copyFromFloats(x, 80, z);
        cam.setTarget(cam.position.clone().copyFromFloats(x, 0, z + 0.001));
        const hit = sc.pick(sc.getEngine().getRenderWidth() / 2, sc.getEngine().getRenderHeight() / 2, (m) => m.isEnabled() && m.isVisible);
        const y = (hit.hit && hit.pickedPoint ? hit.pickedPoint.y : 0) + eye;
        g.walker.setFixedView({ pos: [x, y, z], target: [tx, y, tz] });
        return sc.getFrameId();
      }, { x: v.pos[0], z: v.pos[2], tx: v.target[0], tz: v.target[2], eye: v.eye });
      await page.waitForFunction(({ frame }) => (window as unknown as { game: { scene: { getFrameId(): number } } }).game.scene.getFrameId() >= frame + 8, { frame: frame2 }, { timeout: 60000 });
    }
    const file = `${OUT}/${v.name}${suffix}.png`;
    await page.locator("#game").screenshot({ path: file });
    console.log("wrote", file);
  }
  if (errors.length) { console.error("page errors:\n" + errors.join("\n")); failed = true; }
} finally {
  await Promise.race([close(), new Promise((done) => setTimeout(done, 8000))]); // software rendered browsers now and then never finish closing
}
process.exit(failed ? 1 : 0);
