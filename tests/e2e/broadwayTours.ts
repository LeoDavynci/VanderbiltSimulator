// Freeze each pickup at Fifth + Broadway, board through the normal controls, advance and step off.
import { encodePose, relayPose, decodePose, type NetPose } from "../../src/net/protocol";
import type { WebSocketRoute } from "playwright-core";
import { openGame } from "./openGame";
import { tours, tourAt, tourPoint, tourPeriod } from "../../src/props/broadwayTours";
import { CONFIG } from "../../src/core/config";
import type { Walker } from "../../src/player/walker";

interface Page extends Window {
  walker: Walker;
  net: { positions: { id: number; x: number; z: number }[] };
  game: { systems: { fleet?: unknown; clock?: () => number; hour?: number }[] };
  heightAt(x: number, z: number): number;
  snapWeather(name: string): void;
}
let socket: WebSocketRoute, sent: NetPose | null = null;
const { page, errors, close } = await openGame((ws) => {
  socket = ws;
  ws.onMessage((m) => {
    if (typeof m !== "string") { sent = decodePose(new Uint8Array(m).buffer); return; }
    if (m === "ping") return ws.send("pong");
    if (JSON.parse(m).t === "hi") ws.send(JSON.stringify({ t: "hello", id: 1, social: true, ping: true, sports: true }));
  });
});
const latest = (): NetPose | null => sent;
try {
  for (const kind of tours) {
    const t = tourPeriod * 2 - CONFIG.broadway.tours.travel - CONFIG.broadway.tours.dwell + 3 - tours.indexOf(kind) * CONFIG.broadway.tours.stagger;
    const p = tourAt(kind, t), at = tourPoint(p, 4.85, 0), camera = kind === "express" ? tourPoint(p, 4.7, 8.9) : tourPoint(p, 6.1, 6.4);
    await page.evaluate(({ p, t, at, camera, kind }) => {
      const w = window as unknown as Page;
      w.game.systems.find((s) => s.fleet instanceof Map)!.clock = () => t;
      w.game.systems.find((s) => Object.hasOwn(s, "hour"))!.hour = 17;
      w.snapWeather("clear");
      document.getElementById("ui")!.style.display = "none";
      w.walker.placeAt(at[0], w.heightAt(...at), at[1], p.yaw - Math.PI / 2);
      const y = w.heightAt(p.x, p.z);
      const express = kind === "express";
      if (express) w.walker.camera.fov = 0.82;
      w.walker.setFixedView({ pos: [camera[0], y + (express ? 1.62 : 3.1), camera[1]], target: [p.x, y + 1.45, p.z] });
    }, { p, t, at, camera, kind });
    await page.waitForTimeout(3500);
    if (kind === "bus") socket!.send(JSON.stringify({ t: "join", id: 2, name: "Rider", look: null }));
    const id = 4 * tours.indexOf(kind) + 3;
    const friend = { ...latest()!, x: p.x, z: p.z, seatHeight: CONFIG.broadway.tours[kind].seat, tourSeat: id };
    for (let i = 0; i < 6; i++) {
      socket!.send(Buffer.from(relayPose(encodePose(friend), 2)!));
      await page.waitForTimeout(100);
    }
    await page.keyboard.press("e");
    await page.waitForTimeout(700);
    await page.locator("#game").screenshot({ path: "tests/e2e/out/" + kind + "-tour.png" });
    if (!await page.evaluate(() => !!(window as unknown as Page).walker.sitting?.tour)) throw Error("Boarding failed");
    if (latest()?.tourSeat === undefined || latest()?.tourSeat === id) throw Error("Shared or missing seat");
    if (kind === "tavern") {
      // Inspect the full deck behind the seated player at a shallow angle and from above.
      for (const height of [1.9, 3.5]) {
        const eye = tourPoint(p, 3.4, -0.9), aim = tourPoint(p, 0.7, -0.9);
        await page.evaluate(({ eye, aim, height, p }) => {
          const w = window as unknown as Page, y = w.heightAt(p.x, p.z);
          w.walker.setFixedView({ pos: [eye[0], y + height, eye[1]], target: [aim[0], y + 0.78, aim[1]] });
        }, { eye, aim, height, p });
        await page.waitForTimeout(350);
        await page.locator("#game").screenshot({ path: "tests/e2e/out/tavern-deck-" + height + ".png" });
      }
    }
    const before = await page.evaluate(() => (window as unknown as Page).walker.pose);
    await page.evaluate((sec) => { (window as unknown as Page).game.systems.find((s) => s.fleet instanceof Map)!.clock = () => sec; }, t + 17.5);
    await page.waitForTimeout(800);
    const after = await page.evaluate(() => (window as unknown as Page).walker.pose);
    const rider = await page.evaluate(() => (window as unknown as Page).net.positions.find((q) => q.id === 2));
    console.log(kind, before, after, rider, errors.slice(0, 2));
    if (!rider || Math.abs(Math.hypot(rider.x - after.x, rider.z - after.z) - 1) > 0.12) throw Error("Remote seat drifted on turn");
    if (Math.hypot(after.x - before.x, after.z - before.z) < 10) throw Error("Passenger left behind");
    await page.keyboard.press("e");
    await page.waitForTimeout(500);
    if (await page.evaluate(() => !!(window as unknown as Page).walker.sitting)) throw Error("Still on board");
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally { await close(); }
