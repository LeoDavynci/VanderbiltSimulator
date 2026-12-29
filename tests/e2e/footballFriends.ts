// Plays football with a friend: two pages on a local relay, with a delay each way if asked for. Prints what goes over the wire.
// First: cd server && npx wrangler dev --port 8797 --var ANY_ROOM:1
// ./node_modules/.bin/tsx tests/e2e/footballFriends.ts play|leave|more [ms each way] [folder for the pictures]. Its parts can run side by side. Every button is pressed with the mouse, so one that is covered fails.
import { mkdirSync } from "node:fs";
import type { Page, WebSocketRoute } from "playwright-core";
import type { FootballGame } from "../../src/systems/footballGame";
import type { GameState } from "../../src/sim/footballTypes";
import { openTeams, toRing } from "./football";
import { openGame } from "./openGame";

interface Dev { football: FootballGame }
type Seat = 0 | 1;
const RELAY = process.env.RELAY ?? "ws://localhost:8797", part = process.argv[2] ?? "play", delay = Number(process.argv[3] ?? 0), dir = process.argv[4] ?? "tests/e2e/out/football-friends", room = `fb${part}${Date.now()}`;
const wrong: string[] = [], check = (ok: boolean, what: string): void => { console.log(ok ? "ok  " : "FAIL", what); if (!ok) wrong.push(what); };
const began = Date.now(), stage = (what: string): void => console.log(`${((Date.now() - began) / 1000).toFixed(1)} s ${what}`);

/** What each page sent: football messages, everything, and the longest football message. */
const wire = [0, 1].map(() => ({ all: 0, bytes: 0, fb: 0, fbBytes: 0, longest: 0 }));
const proxy = (seat: Seat) => (ws: WebSocketRoute): void => {
  const q = new URL(ws.url()).searchParams; q.set("room", room); q.delete("bots");
  const to = new WebSocket(`${RELAY}/ws?${q}`), early: (string | Uint8Array<ArrayBuffer>)[] = [], late = (run: () => void): void => { if (delay) setTimeout(run, delay); else run(); };
  to.binaryType = "arraybuffer";
  to.onopen = () => { for (const m of early) to.send(m); early.length = 0; };
  to.onmessage = (e: MessageEvent<string | ArrayBuffer>) => late(() => { try { ws.send(typeof e.data === "string" ? e.data : Buffer.from(e.data)); } catch { /* the page is gone */ } });
  to.onclose = () => { void ws.close().catch(() => {}); };
  ws.onMessage((m) => {
    const w = wire[seat]!;
    w.all++; w.bytes += m.length;
    if (typeof m === "string" && m.startsWith('{"t":"mevt"')) { w.fb++; w.fbBytes += m.length; w.longest = Math.max(w.longest, JSON.stringify((JSON.parse(m) as { ev: unknown }).ev).length); }
    const data = typeof m === "string" ? m : new Uint8Array(m);
    late(() => { if (to.readyState === WebSocket.OPEN) to.send(data); else if (to.readyState === WebSocket.CONNECTING) early.push(data); });
  });
  ws.onClose(() => late(() => to.close()));
};

interface Now { phase: string; play: string; you: Seat; state: GameState; cards: number; alone: boolean; online: boolean; rtt: number | null; picked: readonly [boolean, boolean]; result: string; held: number; call: string }
const now = (page: Page): Promise<Now | null> => page.evaluate(() => {
  const p = (window as unknown as Dev).football.current, m = p?.match;
  return p && m ? { phase: m.phase, play: m.play?.phase ?? "", you: p.setup.you, state: m.state, cards: m.cards(p.setup.you).length, alone: !!p.setup.link?.alone, online: p.online, rtt: p.setup.link?.rtt ?? null, picked: m.picked, held: m.play?.ball.held ?? -1, call: m.ruling?.call ?? "", result: document.querySelector<HTMLElement>(".u-fb-result:not([hidden])")?.innerText ?? "" } : null;
});
async function until(page: Page, ok: (m: Now) => boolean, what: string, sec = 25): Promise<Now> {
  for (const end = Date.now() + sec * 1000; ;) {
    const m = await now(page);
    if (m && ok(m)) return m;
    if (Date.now() > end) throw new Error(`waited too long for ${what}: ${JSON.stringify(m)}`);
    await page.waitForTimeout(40);
  }
}
const seen = (page: Page, text: string, sec = 10): Promise<boolean> => page.getByText(text).first().waitFor({ state: "visible", timeout: sec * 1000 }).then(() => true, () => false);

const friends = (page: Page): ReturnType<Page["getByRole"]> => page.getByRole("dialog", { name: "PLAY A FRIEND" });
const grid = (page: Page): ReturnType<Page["getByRole"]> => page.getByRole("dialog", { name: "CHOOSE YOUR OPPONENT" });
async function toFriends(page: Page): Promise<void> {
  await page.bringToFront();
  await toRing(page); await openTeams(page);
  await page.getByRole("button", { name: "Play a Friend" }).click();
  await friends(page).waitFor({ state: "visible" });
  check(!(await grid(page).isVisible()), "the friend screen is the only one open");
}
async function pick(page: Page, team: string): Promise<void> {
  await page.bringToFront();
  await friends(page).getByRole("button", { name: new RegExp(`^${team},`) }).click();
  await page.getByRole("button", { name: "Pick Team" }).click();
}
/** Both to the friend screen: the first in is Vanderbilt. */
async function meet(a: Page, b: Page, team = "Georgia"): Promise<void> {
  await toFriends(a);
  check(await seen(a, "Waiting for your friend..."), "the first one waits");
  await toFriends(b);
  check(await seen(a, "Your friend is picking a team."), "and sees that the friend is picking");
  await shot(a, "lobby-host"); await shot(b, "lobby-guest");
  await pick(b, team);
  for (const p of [a, b]) await until(p, (m) => m.phase === "call", "the first call");
}
async function leaveGame(page: Page): Promise<void> {
  await page.bringToFront();
  await page.locator(".u-fb-callhead").waitFor({ state: "visible" });
  await page.keyboard.press("KeyL");
  const ask = page.getByRole("dialog", { name: "Leave the game?" });
  await ask.waitFor({ state: "visible" });
  await ask.getByRole("button", { name: "Leave", exact: true }).click();
}
/** The end of the match, set on the computer that runs it. */
const finish = (host: Page): Promise<void> => host.evaluate(() => { const p = (window as unknown as Dev).football.current!; (p.match as { state: GameState }).state = { ...p.match.state, quarter: 4, clock: 0.3, running: true, score: [3, 10], timeouts: [0, 0], stage: "scrimmage" }; });
interface Kick { kick: { t: number | null; set: boolean; gone: boolean; needle: number } | null; match: { phase: string }; bodies: { movers: { shown: boolean; leaves: boolean; goal: { e: number; n: number } | null; e: number; n: number }[] } }
/** Waits for a moment of the kick on this screen: lined up with the needle near the middle, or so many seconds from the ball leaving. */
const kickAt = (page: Page, sec: number | null): Promise<unknown> => page.waitForFunction((sec) => { const k = ((window as unknown as Dev).football.current as unknown as Kick).kick; return !!k && (sec === null ? k.set && Math.abs(k.needle) < 0.12 : k.t !== null && k.t >= sec); }, sec, { polling: "raf" });
const outOfPlace = (page: Page): Promise<number> => page.evaluate(() => Math.max(...((window as unknown as Dev).football.current as unknown as Kick).bodies.movers.filter((m) => m.shown && !m.leaves && m.goal).map((m) => Math.hypot(m.goal!.e - m.e, m.goal!.n - m.n))));

/** Another situation, set on the computer that runs the match. */
async function situation(host: Page, s: Partial<GameState>): Promise<void> {
  await until(host, (m) => m.phase === "call" && !m.picked[0] && !m.picked[1], "a call");
  await host.evaluate((s) => { const p = (window as unknown as Dev).football.current!; p.match.state = { ...p.match.state, ...s }; (p as unknown as { changeEnds(): void }).changeEnds(); }, s);
  await host.waitForTimeout(300 + 2 * delay);
}
const cardOf = (page: Page, kind: string): Promise<number> => page.evaluate((kind) => { const p = (window as unknown as Dev).football.current!; return Math.max(0, p.match.cards(p.setup.you).findIndex((c) => (c.kind === "offense" ? c.play.group : c.kind) === kind)); }, kind);
/** Both pick a card, and the offense snaps. */
async function run(attack: Page, defend: Page, kind: string): Promise<void> {
  for (const [p, k] of [[attack, kind], [defend, "defense"]] as const) {
    await p.bringToFront();
    if (k === "defense" && (kind === "fieldGoal" || kind === "punt")) continue;
    await p.locator(".u-fb-play-card").first().waitFor({ state: "visible" });
    await p.keyboard.press(`Digit${(await cardOf(p, k)) + 1}`);
  }
  if (kind === "fieldGoal" || kind === "punt") return;
  await until(attack, (m) => m.phase === "play", "the lineup");
  await attack.bringToFront();
  await attack.waitForTimeout(1300);
  await attack.keyboard.press("Space");
  await until(attack, (m) => m.play === "live" || m.phase !== "play", "the snap", 8);
}
/** Runs a defender at the ball with the real keys, and hits. */
async function chase(page: Page, sec = 9): Promise<void> {
  const down = new Set<string>(), hold = async (key: string, on: boolean): Promise<void> => { if (on === down.has(key)) return; if (on) { down.add(key); await page.keyboard.down(key); } else { down.delete(key); await page.keyboard.up(key); } };
  for (const end = Date.now() + sec * 1000; Date.now() < end;) {
    const v = await page.evaluate(() => { const { match: m, setup } = (window as unknown as Dev).football.current!, p = m.play; if (!p || m.phase !== "play") return null; const me = p.players[p.controlled[setup.you]]!; return { x: p.ball.x - me.x, z: p.ball.z - me.z }; }); // on defense the camera looks against the play: W is toward its line
    if (!v) break;
    const d = Math.hypot(v.x, v.z);
    await hold("KeyW", v.z < -0.4); await hold("KeyS", v.z > 0.4); await hold("KeyA", v.x > 0.4); await hold("KeyD", v.x < -0.4); await hold("ShiftLeft", d > 3);
    if (d < 1.7) await page.keyboard.press("KeyE");
    await page.waitForTimeout(40);
  }
  for (const k of [...down]) await hold(k, false);
}

/** Starts noting where everyone is drawn, and stops: how the picture moves from frame to frame. */
const watch = (page: Page): Promise<void> => page.evaluate(() => {
  const w = window as unknown as Dev & { seen?: { t: number; at: number[]; live: boolean }[]; seeing?: boolean };
  w.seen = []; w.seeing = true;
  const note = (): void => {
    const p = w.football.current;
    if (p) w.seen!.push({ t: performance.now(), live: p.match.play?.phase === "live", at: (p as unknown as { bodies: { all: { e: number; n: number }[] } }).bodies.all.flatMap((b) => [b.e, b.n]) });
    if (w.seeing) requestAnimationFrame(note);
  };
  requestAnimationFrame(note);
});
const watched = (page: Page): Promise<{ frames: number; fastest: number; rough: number; still: number }> => page.evaluate(() => {
  const w = window as unknown as Dev & { seen: { t: number; at: number[]; live: boolean }[]; seeing: boolean };
  w.seeing = false;
  let fastest = 0, rough = 0, still = 0, moving = 0;
  const list = w.seen.filter((s) => s.live);
  for (let i = 2; i < list.length; i++) for (let k = 0; k < list[i]!.at.length; k += 2) {
    const [a, b, c] = [list[i - 2]!, list[i - 1]!, list[i]!], v = (p: typeof a, q: typeof a): number => Math.hypot(q.at[k]! - p.at[k]!, q.at[k + 1]! - p.at[k + 1]!) / Math.max(1, q.t - p.t) * 1000, u = v(a, b), z = v(b, c);
    fastest = Math.max(fastest, z);
    if (u > 3) { moving++; if (Math.abs(z - u) > 5) rough++; if (z < 0.3) still++; }
  }
  return { frames: list.length, fastest: +fastest.toFixed(1), rough: +(rough / Math.max(1, moving)).toFixed(4), still: +(still / Math.max(1, moving)).toFixed(4) };
});

mkdirSync(dir, { recursive: true });
const shot = (page: Page, name: string): Promise<unknown> => page.screenshot({ path: `${dir}/${name}.jpg`, type: "jpeg", quality: 85 });
const { page: a, errors, close, another } = await openGame(proxy(0), { capture: `football-friends-${part}`, online: true });
try {
  stage("host is in");
  const b = await another(proxy(1));
  stage("guest is in");
  for (const p of [a, b]) {
    p.setDefaultTimeout(15_000);
  }
  await meet(a, b);
  stage("playing");
  const [ha, hb] = [await until(a, () => true, "a"), await until(b, () => true, "b")];
  check(ha.you === 0 && hb.you === 1 && ha.online && hb.online, "Vanderbilt and Georgia, one on each side");

  if (part === "play") {
    // Vanderbilt's ball: the guest defends.
    await situation(a, { offense: 0, on: 40, hashX: 0, down: 1, toGo: 10 });
    check(JSON.stringify((await now(b))!.state) === JSON.stringify((await now(a))!.state), "both see the same score, clock and spot");
    await shot(b, "guest-call");
    for (const w of wire) Object.assign(w, { all: 0, bytes: 0, fb: 0, fbBytes: 0, longest: 0 });
    const from = Date.now();
    await run(a, b, "run"); await watch(b);
    await a.keyboard.down("KeyW");
    await Promise.all([chase(b), b.waitForTimeout(900).then(() => Promise.all([shot(a, "run-host"), shot(b, "run-guest")]))]);
    await Promise.all([a, b].map((p) => until(p, (m) => m.phase === "result", "the whistle"))); await a.keyboard.up("KeyW");
    console.log("the guest's picture of a run", JSON.stringify(await watched(b)));
    await shot(b, "whistle-guest");
    const [ra, rb] = [(await now(a))!, (await now(b))!];
    check(ra.call === rb.call && ra.result === rb.result, `the same words for it: "${rb.result}"`);

    // Georgia's ball: the guest throws.
    await situation(a, { offense: 1, on: 30, down: 1, toGo: 10, hashX: 3 });
    await run(b, a, "short"); await watch(b);
    await b.waitForTimeout(1100); await shot(b, "pocket-guest");
    await b.keyboard.down("Digit2"); await b.waitForTimeout(250); await b.keyboard.up("Digit2");
    await until(b, (m) => m.held !== 0 || m.phase !== "play", "the throw", 6).catch(() => check(false, "the guest's throw leaves his hand"));
    check((await b.evaluate(() => { const p = (window as unknown as Dev).football.current as unknown as { match: FootballGame["current"] extends infer P ? P extends { match: infer M } ? M : never : never; hint(): string | null }, q = p.match.play; return !q || q.phase !== "live" || q.ball.held >= 0 || !q.ball.land ? "over" : p.hint(); })) !== "air", "the guest reads the catch hint for a pass of their own");
    await b.waitForTimeout(500); await shot(b, "pass-guest"); await shot(a, "pass-host");
    await chase(a, 5);
    await until(b, (m) => m.phase === "result", "the whistle");
    console.log("the guest's picture of a pass", JSON.stringify(await watched(b)));
    const sec = (Date.now() - from) / 1000;
    wire.forEach((w, i) => console.log(i ? "guest sends" : "host sends", `${(w.fb / sec).toFixed(1)} football messages a second of ${Math.round(w.fbBytes / Math.max(1, w.fb))} bytes, the longest event ${w.longest}, all messages ${(w.all / sec).toFixed(1)} a second and ${Math.round(w.bytes / sec)} bytes`));
    console.log("round trip", Math.round((await now(a))!.rtt ?? -1), Math.round((await now(b))!.rtt ?? -1), "ms");
    stage("both have had the ball");

    // A kick by each.
    for (const [seat, k, other] of [[1, b, a], [0, a, b]] as const) {
      await situation(a, { offense: seat, on: 80, down: 4, toGo: 6, hashX: -2, stage: "scrimmage" });
      await run(k, other, "fieldGoal");
      await k.bringToFront();
      await kickAt(k, null); await k.keyboard.press("KeyE");
      await Promise.all([k, other].map((p) => kickAt(p, -0.8)));
      const off = [await outOfPlace(k), await outOfPlace(other)];
      await shot(k, `kick-${seat}-runup`);
      check(Math.max(...off) < 0.6, `everyone is in place for the run up, on both screens: ${off.map((v) => v.toFixed(2)).join(" and ")} m off`);
      const flying = kickAt(other, 0.5).then(() => now(other));
      check((await flying)?.phase === "kick", "the other one sees the ball fly before the result"); await shot(other, `kick-${seat}-other`); await shot(k, `kick-${seat}`);
      const [m, same] = await Promise.all([other, k].map((p) => until(p, (q) => q.phase === "result", "the kick's end"))) as [Now, Now];
      check(m.call === same.call, `a kick by side ${seat}: ${m.result}`);
    }

    // Halftime, and a menu that stops nothing.
    await situation(a, { quarter: 2, clock: 0.6, running: true, offense: 0, timeouts: [0, 0], stage: "scrimmage" });
    for (const p of [a, b]) check((await until(p, (m) => m.state.quarter === 3, "halftime")).phase === "call" && await seen(p, "Halftime", 3), "halftime on both screens");
    await a.waitForTimeout(400); await shot(a, "halftime-host"); await shot(b, "halftime-guest");
    await a.bringToFront();
    await a.keyboard.press("Escape"); await a.waitForTimeout(300);
    const clock = (await now(b))!, t0 = await b.evaluate(() => (window as unknown as Dev).football.current!.match.playClock);
    await b.waitForTimeout(1200);
    check(clock.online && t0 - (await b.evaluate(() => (window as unknown as Dev).football.current!.match.playClock)) > 0.5, "the host's menu stops nothing");
    await a.keyboard.press("Escape");
    stage("halftime done");
  } else if (part === "more") {
    // Someone else, while two are playing: told so, and one step back to the teams.
    const c = await another(proxy(1));
    await toFriends(c);
    check(await seen(c, "Two friends are already playing. Try again after their game."), "a third player reads that it is full"); await shot(c, "full");
    await c.keyboard.press("Enter"); await c.waitForTimeout(700); // Back has the keyboard
    check(await grid(c).isVisible() && !(await friends(c).isVisible()) && !(await now(c)), "Enter on Back shows the teams again and starts no game");
    await c.keyboard.press("Escape"); await c.waitForFunction(() => !(window as unknown as Dev).football.playing);
    await c.context().close();
    // To the end, again with another team, and Done.
    await finish(a);
    for (const p of [a, b]) { await until(p, (m) => m.phase === "over", "the end"); await p.bringToFront(); await p.getByRole("button", { name: /Play Again/ }).click(); await friends(p).waitFor({ state: "visible" }); check(!(await grid(p).isVisible()), "Play Again opens the friend screen alone"); }
    await pick(b, "LSU");
    for (const p of [a, b]) check((await until(p, (m) => m.phase === "call" && m.state.quarter === 1, "the second game")).state.score.join() === "0,0", "a new game from the start");
    await finish(a);
    for (const p of [a, b]) { await until(p, (m) => m.phase === "over", "the end"); await p.bringToFront(); await p.getByRole("button", { name: /Done/ }).click(); await p.waitForFunction(() => !(window as unknown as Dev).football.playing); }
    // The host's tab goes to sleep: the guest is told, then plays on.
    await a.waitForTimeout(600); await meet(a, b, "Tennessee");
    await a.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
    check(await seen(b, "Waiting for your friend...", 8), "the guest reads that the host is quiet");
    check(await seen(b, "Host left. Taking over vs the AI.", 26) && !!(await now(b))?.alone, "and plays on after 20 seconds");
  } else {
    // The friend leaves: the host plays on.
    await leaveGame(b);
    check(await seen(a, "Your friend left. Playing on vs the AI."), "the host reads that the friend left"); await shot(a, "left-host");
    const on = await until(a, (m) => m.phase === "play" || m.picked[0] || m.picked[1] || m.state.offense === 0, "the AI", 12);
    check(on.alone && !on.online, "and plays on against the AI");
    await leaveGame(a);
    for (const p of [a, b]) await p.waitForFunction(() => !(window as unknown as Dev).football.playing);
    await a.waitForTimeout(600);

    // Again, and this time the host's page is loaded again in the middle of a play.
    await meet(a, b);
    await situation(a, { offense: 1, on: 30, down: 1, toGo: 10 });
    await run(b, a, "run");
    await a.reload({ waitUntil: "commit" });
    check(await seen(b, "Host left. Taking over vs the AI.", 8), "the guest reads that the host left"); await shot(b, "left-guest");
    await b.bringToFront(); await b.keyboard.down("KeyW");
    const end = await until(b, (m) => m.phase === "result", "the play to go on");
    await b.keyboard.up("KeyW");
    check(end.alone && end.you === 1, "and the play goes on against the AI");
    await finish(b);
    await until(b, (m) => m.phase === "over", "the end"); await b.waitForTimeout(2300); await shot(b, "final-guest");
    check(await b.evaluate(() => JSON.stringify((JSON.parse(localStorage.getItem("vandy-game-save-v1") ?? "{}") as { football?: unknown }).football ?? {})) === "{}", "a game with a friend is on nobody's cards");
  }
  stage("done");
} catch (e) {
  console.log("FAIL", e instanceof Error ? e.message : e); wrong.push("stopped early");
  await shot(a, "stopped-host").catch(() => {});
  for (const p of a.context().browser()?.contexts().flatMap((c) => c.pages()) ?? []) if (p !== a) await shot(p, "stopped-guest").catch(() => {});
} finally {
  for (const e of errors) console.log("page error", e);
  if (wrong.length || errors.length) process.exitCode = 1;
  await Promise.race([close(), new Promise((r) => setTimeout(r, 8000))]);
  process.exit(process.exitCode ?? 0);
}
