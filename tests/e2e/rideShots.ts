// Rides the parked bikes and a onewheel for real (walk up, E, W and D), and shows what another player sees. Writes tests/e2e/out/ride-play/*.png.
// Usage: npx tsx tests/e2e/rideShots.ts [spots | spots:1,5 | onewheel | snow | bikes | others ...], everything by default.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { WebSocketRoute } from "playwright-core";
import { CONFIG } from "../../src/core/config";
import { decodePose, encodePose, relayPose, type NetPose } from "../../src/net/protocol";
import { BIKES, SCOOTERS } from "../../src/player/rideFit";
import { SPAWN } from "../../shared/world";
import { openGame } from "./openGame";

const OUT = resolve("tests/e2e/out/ride-play");
mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2), part = (name: string): boolean => !wanted.length || wanted.some((w) => w.split(":")[0] === name);
const only = wanted.find((w) => w.startsWith("spots:"))?.slice(6).split(",").map(Number);
type V = { x: number; y: number; z: number };
interface Page extends Window {
  walker: { pose: V & { yaw: number }; netState: { ride: number; model?: number; speed: number }; lean: number; yaw: number; rescue(x: number, y: number, z: number): void; placeAt(x: number, y: number, z: number, yaw: number): void; setFixedView(v: { pos: number[]; target: number[] } | null): void };
  game: { scene: { getFrameId(): number; meshes: { name: string; isEnabled(): boolean; getAbsolutePosition(): V }[] }; systems: object[] };
  snapWeather?: (k: "clear" | "snow") => void;
}

let socket: WebSocketRoute | null = null, sent: NetPose | null = null;
const others: NetPose[] = [];
const { page, errors, close } = await openGame((ws) => {
  socket = ws;
  ws.onMessage((m) => {
    if (typeof m !== "string") { sent = decodePose(new Uint8Array(m).buffer); return; }
    if (m === "ping") return ws.send("pong");
    if ((JSON.parse(m) as { t: string }).t !== "hi") return;
    ws.send(JSON.stringify({ t: "hello", id: 1, social: true, ping: true, sports: true }));
  });
}, { port: Number(process.env.FIT_PORT ?? 5199), width: 1280, height: 720, args: [] });

const frames = async (n: number): Promise<void> => {
  const f = await page.evaluate(() => (window as unknown as Page).game.scene.getFrameId());
  await page.waitForFunction((to) => (window as unknown as Page).game.scene.getFrameId() >= to, f + n, { timeout: 30_000 });
};
/** Look at the player from an angle off their heading, `dist` away. */
const shoot = async (name: string, angle: number, dist = 3.4): Promise<void> => {
  await page.evaluate(({ angle, dist }) => {
    const w = window as unknown as Page, p = w.walker.pose, a = p.yaw + angle;
    w.walker.setFixedView({ pos: [p.x + Math.sin(a) * dist, p.y + 1.5, p.z + Math.cos(a) * dist], target: [p.x, p.y + 0.8, p.z] });
  }, { angle, dist });
  await frames(2);
  await page.locator("#game").screenshot({ path: `${OUT}/${name}.png` });
};
const state = () => page.evaluate(() => { const w = (window as unknown as Page).walker; return { ...w.netState, lean: w.lean, ...w.pose }; });

try {
  await page.evaluate(() => {
    const w = window as unknown as Page;
    w.snapWeather?.("clear");
    const clock = w.game.systems.find((s): s is { hour: number } => Object.hasOwn(s, "hour"));
    if (clock) clock.hour = 12;
    document.getElementById("ui")!.style.display = "none";
  });
  const goTo = async (x: number, z: number, yaw: number): Promise<void> => {
    await page.evaluate(({ x, z, yaw }) => { const w = (window as unknown as Page).walker; w.setFixedView(null); w.rescue(x, 0, z); w.placeAt(x, w.pose.y, z, yaw); w.yaw = yaw; }, { x, z, yaw });
    await page.waitForTimeout(1500); // the ground there streams in
  };
  const missing: string[] = [];
  if (part("spots")) for (const [i, o] of CONFIG.rides.onewheels.entries()) {
    if (only && !only.includes(i + 1)) continue;
    await goTo(o.x + Math.cos(o.yaw) * 0.9, o.z - Math.sin(o.yaw) * 0.9, o.yaw);
    const there = await page.evaluate(({ x, z }) => (window as unknown as Page).game.scene.meshes.some((m) => m.name === "onewheel" && m.isEnabled() && Math.hypot(m.getAbsolutePosition().x - x, m.getAbsolutePosition().z - z) < 0.1), o);
    if (!there) missing.push(`${o.x}, ${o.z}`);
    await page.evaluate(({ x, z, yaw }) => { const w = window as unknown as Page, y = w.walker.pose.y; w.walker.setFixedView({ pos: [x + Math.cos(yaw) * 5 - Math.sin(yaw) * 3, y + 2.6, z - Math.sin(yaw) * 5 - Math.cos(yaw) * 3], target: [x, y + 0.3, z] }); }, o);
    await frames(3);
    await page.locator("#game").screenshot({ path: `${OUT}/spot-${String(i + 1).padStart(2, "0")}.png` });
  }
  if (part("spots")) console.log("onewheels missing:", missing.length ? missing : "none");

  if (part("onewheel")) {
    // One of them, ridden.
    const o = CONFIG.rides.onewheels[1]!;
    await goTo(o.x + 0.6, o.z, o.yaw);
    await page.keyboard.press("KeyE");
    await frames(5);
    await shoot("onewheel-still-side", -Math.PI / 2);
    await page.evaluate(() => (window as unknown as Page).walker.setFixedView(null)); // the keys only steer from the player's own view
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(900);
    console.log("rolling:", await state());
    await page.keyboard.down("KeyD");
    await page.waitForTimeout(500);
    await shoot("onewheel-carve-front", 0.35);
    console.log("carving:", await state());
    await page.keyboard.up("KeyD"); await page.keyboard.up("KeyW");
    await page.waitForTimeout(300);
    console.log("sent to the relay:", sent);
    await page.keyboard.press("KeyE");
    await frames(5);
    console.log("after E, ride:", (await state()).ride);
  }
  if (part("snow")) { // one track behind the one wheel
    await page.evaluate(() => (window as unknown as Page).snapWeather?.("snow"));
    const o = CONFIG.rides.onewheels[1]!;
    await goTo(o.x + 0.6, o.z, o.yaw);
    await page.keyboard.press("KeyE");
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(1500);
    await shoot("onewheel-snow", Math.PI - 0.5);
    await page.keyboard.up("KeyW");
    await page.keyboard.press("KeyE");
    await page.evaluate(() => (window as unknown as Page).snapWeather?.("clear"));
  }
  if (part("bikes")) {
    // Every parked bike and scooter by the spawn point: mount and roll.
    for (const r of CONFIG.rides.racks) {
      await goTo(SPAWN.x + r.dx, SPAWN.z + r.dz, 0);
      await page.keyboard.press("KeyE");
      await page.keyboard.down("KeyW");
      await page.waitForTimeout(700);
      await shoot(`ride-${r.kind}`, -Math.PI / 2);
      await page.keyboard.up("KeyW");
      const s = await state();
      console.log(r.kind, "moved", Math.hypot(s.x - SPAWN.x - r.dx, s.z - SPAWN.z - r.dz).toFixed(2), "ride", s.ride, "model", (s.ride === 1 ? SCOOTERS : BIKES)[s.model ?? 0]);
      await page.keyboard.press("KeyE");
      await frames(3);
    }
  }
  if (part("others")) {
    // Other players on each ride, through the wire format.
    await goTo(-103, -80, 0);
    const me = await state();
    const base = { y: me.y, yaw: 0.9, speed: 4, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, down: false, punch: false };
    others.push(...[4, 2, 2, 2, 2, 2, 1, 1, 1].map((ride, i): NetPose => ({ ...base, x: me.x - 7.6 + i * 1.9, z: me.z + 7, ride: ride as NetPose["ride"], ...(i ? { model: i < 6 ? i - 1 : i - 6 } : {}) })));
    others.forEach((_, i) => socket!.send(JSON.stringify({ t: "join", id: i + 2, name: `Rider${i}`, look: null })));
    for (let k = 0; k < 8; k++) { others.forEach((p, i) => socket!.send(Buffer.from(relayPose(encodePose(p), i + 2)!))); await page.waitForTimeout(100); }
    await page.evaluate(({ x, y, z }) => (window as unknown as Page).walker.setFixedView({ pos: [x, y + 2, z - 2], target: [x, y + 0.7, z + 7] }), me);
    for (let k = 0; k < 5; k++) { others.forEach((p, i) => socket!.send(Buffer.from(relayPose(encodePose(p), i + 2)!))); await page.waitForTimeout(100); }
    await page.locator("#game").screenshot({ path: `${OUT}/others.png` });
  }
  if (errors.length) throw new Error("page errors:\n" + errors.join("\n"));
} finally {
  await close();
}
