// npx tsx tests/e2e/lectureWalk.ts [clip.webm|clip.mp4] [folder for pictures]
// Sit in Featheringill 134: the waiting slide without a file, then, with a clip, the same seat with the lecture on. Keys, menu and leaving included.
// Then next door in 136, where a class is being taught.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { gridPoint } from "../../shared/grid";
import { toUw } from "../../shared/interiorPlan";
import { FEATHERINGILL_INTERIOR as plan } from "../../shared/interiors/featheringill";
import { LECTURES, type LiveLecture, type VideoLecture } from "../../shared/lectures";
import { timetable } from "../../src/props/liveClass";
import { CONFIG } from "../../src/core/config";
import type { Walker } from "../../src/player/walker";
import type { LectureHall } from "../../src/systems/lectureHall";
import type { LiveClass } from "../../src/systems/liveClass";
import { openGame } from "./openGame";

type Hooks = { walker: Walker; lecture: LectureHall; liveClass: LiveClass; net: { join(room: string): void }; buildingAccess: { preload(id: string): Promise<boolean>; visit(id: string): void; leave(): void }; game: { scene: { getEngine(): { setHardwareScalingLevel(n: number): void } } } };
const video = LECTURES.find((q): q is VideoLecture => q.format === "video")!, live = LECTURES.find((q): q is LiveLecture => q.format === "live")!;
const [clip, shots] = process.argv.slice(2), port = Number(process.env.E2E_PORT ?? 5431);
const { page, close, errors } = await openGame(undefined, { port, width: 1600, height: 1000, args: ["--autoplay-policy=no-user-gesture-required"] });
const shoot = async (name: string): Promise<void> => {
  if (!shots) return;
  await page.evaluate(() => { (window as unknown as Hooks).game.scene.getEngine().setHardwareScalingLevel(1); });
  await page.waitForTimeout(1200); await page.screenshot({ path: `${shots}/${name}.png`, timeout: 120_000 }); console.log("picture", name);
};
let asked = 0, serve = false;
const only = process.env.LECTURE_ONLY; // "video" or "live": half of it
try {
  page.setDefaultTimeout(30_000);
  await page.routeWebSocket("**/ws?room=featheringill-hall*", (socket) => socket.onMessage(() => {}));
  await page.route(`**/${video.video}`, (route) => { asked++; return serve ? route.fulfill({ status: 200, contentType: clip!.endsWith(".mp4") ? "video/mp4" : "video/webm", body: readFileSync(clip!) }) : route.fulfill({ status: 404, body: "" }); });
  const enter = (): Promise<void> => page.evaluate(async (id) => { const a = (window as unknown as Hooks).buildingAccess; await a.preload(id); a.visit(id); }, plan.buildingId);
  const state = (): Promise<{ seated: boolean; on: boolean; held: boolean; clip: string }> => page.evaluate(() => ({ ...(window as unknown as Hooks).lecture.state }));
  const until = (clip: string): Promise<unknown> => page.waitForFunction((want) => (window as unknown as Hooks).lecture.state.clip === want, clip);
  const place = async (px: number, py: number, height: number): Promise<void> => {
    const [x, z] = gridPoint(plan.grid, ...toUw(plan.frame, [px, py]));
    await page.evaluate(({ x, y, z, yaw }) => { (window as unknown as Hooks).walker.placeAt(x, y, z, yaw); }, { x, y: plan.elevation + height, z, yaw: (plan.grid * Math.PI) / 180 });
  };
  const HALL = [[531, 655, 4], [540, 667, 5], [522, 643, 3], [548, 680, 6], [512, 655, 4], [560, 667, 5], [500, 667, 5], [575, 680, 6], [490, 655, 4]] as const, ROOM = [[664, 698, 0], [690, 698, 0], [656, 712, 0], [698, 712, 0], [648, 698, 0], [664, 726, 0], [640, 712, 0], [706, 726, 0]] as const;
  const sit = async (spots: readonly (readonly [number, number, number])[] = HALL): Promise<void> => { // whichever free chair is near: students take some
    for (const [px, py, row] of spots) {
      await place(px, py, row * 0.155); await page.waitForTimeout(700); // the prompt of the last spot has to go first
      if (!(await page.waitForFunction(() => document.body.innerText.includes("Sit on chair"), undefined, { timeout: 6000 }).then(() => true, () => false))) continue;
      await page.keyboard.press("e");
      if (await page.waitForFunction(() => !!(window as unknown as Hooks).walker.sitting, undefined, { timeout: 6000 }).then(() => true, () => false)) return;
    }
    throw new Error("no free chair");
  };
  if (only !== "live") {
  await enter();
  await place(470, 700, 1.1); await page.waitForTimeout(1500);
  assert.equal(asked, 0, "nothing is downloaded before somebody sits down"); assert.equal((await state()).clip, "none");
  await shoot("lecture-room");
  await sit(); await until("missing");
  assert.deepEqual(await state(), { seated: true, on: true, held: false, clip: "missing" });
  await page.waitForTimeout(2500);
  await shoot("lecture-waiting");
  await page.keyboard.press("e"); await page.waitForFunction(() => !(window as unknown as Hooks).lecture.state.seated);
  await sit(); await page.waitForTimeout(800);
  assert.equal(asked, 1, "a missing file is asked for once"); console.log("waiting slide: one request, no error");
  await page.evaluate(() => { (window as unknown as Hooks).buildingAccess.leave(); });
  assert.equal(await page.evaluate(() => (window as unknown as Hooks).lecture.screen), null);

  if (clip && existsSync(clip)) {
    serve = true;
    await enter(); await sit(); await until("ready");
    const at = (): Promise<number> => page.evaluate(() => (window as unknown as Hooks).lecture.screen!.at);
    const moves = async (): Promise<boolean> => { const a = await at(); await page.waitForTimeout(900); return (await at()) > a; };
    assert.ok(await moves(), "plays"); await page.waitForTimeout(1500);
    await shoot("lecture-playing");
    await page.keyboard.press("r"); await page.waitForTimeout(400); assert.ok(!(await moves()), "R pauses");
    await page.keyboard.press("r"); await page.waitForTimeout(400); assert.ok(await moves(), "R plays");
    const far = await at(); await page.keyboard.press("b"); await page.waitForTimeout(300); assert.ok((await at()) < far, "B starts over");
    await page.keyboard.press(","); await page.waitForTimeout(300); assert.ok((await page.evaluate(() => (window as unknown as Hooks).lecture.own)) < CONFIG.lecture.volume, "comma is quieter");
    const held = (want: boolean): Promise<unknown> => page.waitForFunction((w) => (window as unknown as Hooks).lecture.state.held === w, want);
    await page.keyboard.press("Escape"); await held(true); await page.waitForTimeout(400); assert.ok(!(await moves()), "the menu pauses it");
    await page.keyboard.press("Escape"); await held(false); await page.waitForTimeout(600); assert.ok(await moves(), "and lets it go on");
    await page.keyboard.press("v"); await page.waitForTimeout(2500); await shoot("lecture-playing-third-person"); await page.keyboard.press("v");
    await page.keyboard.press("e"); await page.waitForFunction(() => !(window as unknown as Hooks).lecture.state.seated); await page.waitForTimeout(400); assert.ok(!(await moves()), "getting up pauses it");
    await page.evaluate(() => { (window as unknown as Hooks).buildingAccess.leave(); });
    assert.equal(await page.evaluate(() => (window as unknown as Hooks).lecture.screen), null, "leaving frees it");
    console.log("clip: plays, pauses, restarts, obeys the menu, freed on leaving");
  }
  }
  if (only !== "video") {
  // Next door: the class at a few moments of its timetable
  const plan136 = timetable(live), hold = (t: number): Promise<void> => page.evaluate((t) => { (window as unknown as Hooks).liveClass.clock = () => t; }, t), of = (kind: string, n: number) => plan136.stretches.filter((s) => s.kind === kind)[n]!;
  await enter(); await hold(of("write", 6).from + of("write", 6).sec * 0.6); await place(676, 738, 0); await page.waitForTimeout(1500);
  assert.ok(await page.evaluate(() => (window as unknown as Hooks).liveClass.now?.reach), "someone is writing on the board");
  await shoot("class-writing");
  await sit(ROOM); await page.waitForFunction(() => !!(window as unknown as Hooks).walker.sitting);
  for (const [name, s] of [["class-talking", of("talk", 6)], ["class-end", of("talk", plan136.stretches.filter((q) => q.kind === "talk").length - 1)]] as const) {
    await hold(s.from + 0.2); await page.waitForTimeout(1200); await hold(s.from + s.sec * 0.5);
    await page.waitForFunction((text) => [...document.querySelectorAll(".u-speaker-bubble")].some((b) => b.textContent === text), s.line!); await shoot(name);
  }
  await page.keyboard.press("e"); await page.waitForFunction(() => !(window as unknown as Hooks).walker.sitting);
  await page.evaluate(() => { (window as unknown as Hooks).buildingAccess.leave(); });
  assert.equal(await page.evaluate(() => (window as unknown as Hooks).liveClass.now), null, "the class is gone when you leave");
  console.log("class: writes, talks, sat in on, gone on leaving");
  }
  assert.deepEqual(errors, []);
} finally {
  await close();
}
