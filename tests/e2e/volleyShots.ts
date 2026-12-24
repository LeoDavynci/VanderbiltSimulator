// Contact sheets of the volleyball animations: steps the real game a sixtieth at a time and films each kind of touch from the side.
// Run: ./node_modules/.bin/tsx tests/e2e/volleyShots.ts <out dir> [npc|front|me|rings|spawn|trace]... (QUICK=1: only spikes for me)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openGame } from "./openGame";

const [out = "shots", ...want] = process.argv.slice(2);
const scenes = want.length ? want : ["npc", "me"];
mkdirSync(out, { recursive: true });

/** In the page: everything is stepped by hand, so a frame is the same however slow the machine is. */
function install(): void {
  /* eslint-disable */
  const w = window as any, g = w.game, walker = w.walker, L = w.lawnGames, canvas = g.engine.getRenderingCanvas() as HTMLCanvasElement;
  const step = (draw = true, all = true): void => { for (const s of all ? g.systems : [walker, L]) s.update(1 / 60); if (draw) g.scene.render(); };
  const world = (u: number, v: number, h: number): number[] => { const f = L.now.frame, x = f.x + f.cos * u + f.sin * v, z = f.z - f.sin * u + f.cos * v; return [x, w.heightAt(x, z) + h, z]; };
  const look = (u: number, v: number, dist: number, up = 1.5, along = 0): void => walker.setFixedView({ pos: world(u + dist, v + along, up), target: world(u, v, 1.35) });
  const W = 260, H = 300;
  const tile = (): HTMLCanvasElement => { const c = document.createElement("canvas"); c.width = W; c.height = H; const k = canvas.height / H, sw = W * k; c.getContext("2d")!.drawImage(canvas, (canvas.width - sw) / 2, 0, sw, canvas.height, 0, 0, W, H); return c; };
  const sheet = (rows: { name: string; tiles: HTMLCanvasElement[]; notes: string[] }[]): string => {
    const c = document.createElement("canvas"); c.width = W * Math.max(...rows.map((r) => r.tiles.length)); c.height = H * rows.length;
    const x = c.getContext("2d")!; x.font = "14px sans-serif";
    rows.forEach((r, j) => r.tiles.forEach((t, i) => { x.drawImage(t, i * W, j * H); x.fillStyle = "#000a"; x.fillRect(i * W, j * H, W, 20); x.fillStyle = "#fff"; x.fillText(`${i ? "" : `${r.name} `}${r.notes[i]}`, i * W + 4, j * H + 15); }));
    return c.toDataURL("image/jpeg", 0.85);
  };
  // A player who runs to where the ball will be met, jumps for a spike, and clicks a little early, with the real keys.
  const I = L.input, hold = (code: string, on: boolean): void => { on ? I.down.add(code) : I.down.delete(code); };
  let clicked = 0;
  const play = (): void => {
    const sim = L.now.sim, f = L.now.frame, me = sim.players[L.me]; clicked++;
    let tu = me.u, tv = me.v;
    const c = sim.contact(L.me), q = sim.plan;
    if (sim.humanServes) { tu = 0; tv = me.side ? 8.3 : -8.3; const ready = Math.abs(me.v) > 7.8 && sim.t > 1; if (ready && !sim.toss) hold("Mouse0", L.charge < 0.5); if (ready && L.charge < 0 && !sim.toss && sim.held) I.taps.add("Mouse0"); }
    else if (c && q && q.who === L.me) {
      hold("Mouse0", false); tu = q.u; tv = q.v;
      if (c.touch === "spike" && c.left < 0.36 && me.jump < 0.05) I.taps.add("Space");
      if (c.left < (c.touch === "spike" ? 0.12 : 0.28) && clicked > 30) { I.taps.add("Mouse0"); clicked = 0; }
    } else if (sim.phase === "rally") { hold("Mouse0", false); tu = [-2.2, 0, 2.2][me.slot]!; tv = (me.side ? 1 : -1) * 4.5; }
    const du = tu - me.u, dv = tv - me.v, far = Math.hypot(du, dv) > 0.25, yaw = Math.atan2(f.cos * du + f.sin * dv, f.cos * dv - f.sin * du) - walker.yaw;
    hold("ShiftLeft", Math.hypot(du, dv) > 1);
    hold("KeyW", far && Math.cos(yaw) > 0.38); hold("KeyS", far && Math.cos(yaw) < -0.38); hold("KeyD", far && Math.sin(yaw) > 0.38); hold("KeyA", far && Math.sin(yaw) < -0.38);
  };
  w.vs = { play, step, world, look, tile, sheet, L, walker };
}

/** The ready stance, how a point is taken from both sides of the net, and the player walking out of the match. */
function moments(): string {
  const { step, look, tile, sheet, L, walker, world } = (window as any).vs, sim = L.now.sim, rows: { name: string; tiles: HTMLCanvasElement[]; notes: string[] }[] = [];
  const shoot = (name: string, n: number, gap: number, aim: () => void): void => { const row = { name, tiles: [] as HTMLCanvasElement[], notes: [] as string[] }; for (let i = 0; i < n * gap; i++) { aim(); step(false, false); if (i % gap === 0) { (window as any).scene.render(); row.tiles.push(tile()); row.notes.push((i / 60).toFixed(2)); } } rows.push(row); };
  const until = (ok: () => boolean): void => { for (let i = 0; i < 7200 && !ok(); i++) { (window as any).vs.play(); step(false, false); } };
  until(() => sim.phase === "rally" && sim.touchT !== 0 && sim.t > 0.3);
  shoot("ready", 10, 3, () => { const p = sim.players[4]; look(p.u, p.v, 1.5, 1.5, -2.6); });
  for (const side of [0, 1]) { until(() => sim.phase === "dead" && L.pointT < 0.05 && L.wonBy === side); shoot(`won by ${side}`, 10, 10, () => walker.setFixedView({ pos: world(7, 0, 2.6), target: world(0, -4, 0.8) })); }
  until(() => sim.phase === "dead" && L.pointT < 0.05); shoot("me", 10, 10, () => { const p = sim.players[L.me]; look(p.u, p.v, 2, 1.5, 2.4); });
  shoot("next serve", 12, 9, () => { const p = sim.players[sim.server]; look(p.u, p.v, 3.4); });
  L.input.taps.add("KeyL"); const was = L.me, me = sim.players[was]; shoot("left", 10, 12, () => look(me.u, me.v, 3.8, 1.8));
  return sheet(rows);
}

/** Films touches of each kind until there are `each` of all of them: a row from half a second before to after. me: the player's. */
function film({ me, each, front, only }: { me: boolean; each: number; front: boolean; only?: string }): string {
  const { step, look, tile, sheet, L } = (window as any).vs, sim = L.now.sim;
  const rows: { name: string; tiles: HTMLCanvasElement[]; notes: string[] }[] = [], ring: { t: HTMLCanvasElement; at: number; who: number }[] = [], got: Record<string, number> = {};
  const soon = (q: any): boolean => { const left = q.phase === "serve" ? q.toss?.left ?? (L.charge >= 0 || q.t > 0.8 ? 0 : 9) : q.plan ? q.plan.at - q.time : 9; const who = q.phase === "serve" ? q.server : q.plan?.who; return left < 0.75 && (!me || who === L.me); };
  let now = 0, last = sim.rally, open: { row: (typeof rows)[0]; t0: number; who: number } | null = null, held = -1;
  const GAP = 5; // frames between tiles
  for (let n = 0; n < 60 * 150 && Object.values(got).filter((k) => k >= each).length < (only ? 1 : 4); n++) {
    if (me) (window as any).vs.play();
    const next = sim.phase === "serve" ? sim.server : sim.plan?.who ?? -1;
    const who = open ? open.who : next >= 0 ? next : held; held = who;
    if (who >= 0) { const p = who === L.me ? sim.players[who] : sim.players[who]; front ? look(p.u, p.v, 1.2, 1.5, (p.side ? -1 : 1) * 3) : look(p.u, p.v, 3.1); }
    step(false, false); now++;
    const hit = sim.rally !== last && sim.rally > 0; last = sim.rally;
    if (hit && !open) {
      const i = sim.last, kind = sim.players[i].touch;
      if ((!only || kind === only) && (got[kind] ?? 0) < each && (!me || i === L.me)) {
        got[kind] = (got[kind] ?? 0) + 1;
        (window as any).scene.render();
        const pre = ring.filter((r) => r.who === i).slice(-6);
        open = { row: { name: kind, tiles: [...pre.map((r) => r.t), tile()], notes: [...pre.map((r) => `${((r.at - now) / 60).toFixed(2)}`), "HIT"] }, t0: now, who: i };
        rows.push(open.row);
      }
    } else if (open && (now - open.t0) % GAP === 0) {
      (window as any).scene.render(); open.row.tiles.push(tile()); open.row.notes.push(`+${((now - open.t0) / 60).toFixed(2)}`);
      if (now - open.t0 >= GAP * 5) { open = null; ring.length = 0; }
    } else if (!open && now % GAP === 0 && who >= 0 && soon(sim)) { (window as any).scene.render(); ring.push({ t: tile(), at: now, who }); if (ring.length > 8) ring.shift(); }
  }
  const order = ["serve", "bump", "set", "spike"];
  rows.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return sheet(rows);
}

const game = await openGame();
try {
  const { page } = game;
  const save = (name: string, url: string): void => { writeFileSync(join(out, `${name}.jpg`), Buffer.from(url.slice(url.indexOf(",") + 1), "base64")); console.log("wrote", name); };
  await page.evaluate("window.setWeather('clear'); window.time.set(13);");
  await page.waitForFunction("!!window.lawnGames && window.walker.enabled", undefined, { timeout: 90_000 });
  await page.evaluate(() => { const w = window as any; w.walker.placeAt(-84, w.heightAt(-84, -100), -100, 0); w.lawnGames.rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(); });
  await page.waitForTimeout(6000);
  await page.evaluate(install);
  await page.evaluate(() => { const w = window as any; w.game.engine.stopRenderLoop(); if (!w.lawnGames.now) w.lawnGames.toggle(); for (let i = 0; i < 60; i++) w.vs.step(false); });
  console.log("match on", await page.evaluate("JSON.stringify(window.lawnGames.stats)"));
  for (const s of scenes) {
    if (s === "me") {
      await page.evaluate(() => { // through the ring, as a player would
        const w = window as any, L = w.lawnGames;
        L.drop(); w.walker.placeAt(-84, w.heightAt(-84, -117), -117, 0); w.vs.step(false); w.vs.step(false);
        const f = [-92, -120]; w.walker.setFixedView({ pos: [-74, w.heightAt(-74, -110) + 4, -110], target: [f[0], w.heightAt(f[0], f[1]) + 1, f[1]] });
      });
      const shot = async (name: string, n: number): Promise<void> => { save(name, await page.evaluate((k) => { const w = window as any; for (let i = 0; i < k; i++) w.vs.step(i === k - 1); return w.game.engine.getRenderingCanvas().toDataURL("image/jpeg", 0.85); }, n)); };
      await shot("ring", 30);
      console.log("prompt", await page.evaluate("window.lawnGames.prompt"));
      await page.evaluate("window.lawnGames.input.taps.add('KeyE')");
      await shot("ringjoined", 60);
      await page.evaluate("window.walker.setFixedView(null)");
      await shot("ringplayer", 20);
      await page.screenshot({ path: join(out, "hud.png") });
      console.log("joined", await page.evaluate("JSON.stringify([window.lawnGames.state, window.lawnGames.stats])"));
      save("spike", await page.evaluate(film, { me: true, each: 3, front: false, only: "spike" }));
      if (!process.env.QUICK) save("me", await page.evaluate(film, { me: true, each: 2, front: false }));
      save("moments", await page.evaluate(moments));
      console.log("score", await page.evaluate("JSON.stringify(window.lawnGames.stats)"));
    }
    if (s === "trace") {
      console.log(await page.evaluate(() => {
        const w = window as any, L = w.lawnGames, log: string[] = [];
        L.drop(); w.walker.placeAt(-84, w.heightAt(-84, -117), -117, 0); w.vs.step(false); w.vs.step(false); L.input.taps.add("KeyE"); w.vs.step(false);
        const sim = L.now.sim; let plan: any = null, top = 0, line = "";
        for (let n = 0; n < 60 * 150; n++) {
          w.vs.play(); w.vs.step(false, false);
          const me = sim.players[L.me];
          if (sim.plan !== plan) { if (line) log.push(`${line} top ${top.toFixed(2)} -> ${sim.last === L.me ? me.touch : sim.phase}`); plan = sim.plan; top = 0; line = plan?.who === L.me ? `touch ${plan.touch} ${plan.kind} in ${(plan.at - sim.time).toFixed(2)} off ${Math.hypot(plan.u - me.u, plan.v - me.v).toFixed(1)}` : ""; }
          top = Math.max(top, me.jump);
        }
        return log.join("\n");
      }));
    }
    if (s === "rings") for (const m of await page.evaluate(async () => (await import("/src/props/lawnVenues.ts" as string)).VOLLEY_RINGS.map((r: any) => ({ x: r.x, z: r.z, name: r.venue.name })))) {
      await page.evaluate(({ x, z }) => { const w = window as any; w.lawnGames.drop(); w.walker.setFixedView(null); w.walker.placeAt(x, w.heightAt(x, z), z, 0); w.game.start(); }, m); // the real loop, so the area loads
      await page.waitForTimeout(5000);
      const got = await page.evaluate(() => {
        const w = window as any, L = w.lawnGames, before = L.prompt; w.game.engine.stopRenderLoop(); L.input.taps.add("KeyE"); for (let i = 0; i < 50; i++) w.vs.step(false);
        const p = w.walker.pose, f = L.now?.frame, hs = f ? [-6, 0, 6].flatMap((u) => [-10, 0, 10].map((v) => w.heightAt(f.x + f.cos * u + f.sin * v, f.z - f.sin * u + f.cos * v))) : [];
        if (f) { const at = (u: number, v: number, h: number): number[] => { const x = f.x + f.cos * u + f.sin * v, z = f.z - f.sin * u + f.cos * v; return [x, w.heightAt(x, z) + h, z]; }; w.walker.setFixedView({ pos: at(9, -13, 9), target: at(0, 0, 0) }); }
        w.vs.step(true); return { before, state: L.state, venue: L.now?.venue.name, fall: (Math.max(...hs) - Math.min(...hs)).toFixed(2), y: p.y.toFixed(1), url: w.game.engine.getRenderingCanvas().toDataURL("image/jpeg", 0.8) };
      });
      const { url, ...rest } = got; console.log(m.name, JSON.stringify(rest)); save(`ring ${m.name}`, url);
    }
    if (s === "spawn") { // matches that turn up by themselves, and joining one
      console.log(await page.evaluate(() => {
        const w = window as any, L = w.lawnGames, lawns: string[] = [];
        for (let i = 0; i < 8; i++) { L.drop(); w.walker.placeAt(-84, w.heightAt(-84, -30), -30, 0); L.wait = 0; w.vs.step(false, false); lawns.push(L.now?.venue.name ?? "none"); }
        const f = L.now.frame, x = f.x + f.sin * 4, z = f.z + f.cos * 4;
        w.walker.placeAt(x, w.heightAt(x, z), z, 0);
        for (let i = 0; i < 40; i++) w.vs.step(false, false);
        const prompt = L.prompt; L.input.taps.add("KeyE"); w.vs.step(false, false);
        const joined = L.state; L.input.taps.add("KeyL"); w.vs.step(false, false);
        return JSON.stringify({ lawns, prompt, joined, afterLeaving: L.state });
      }));
    }
    if (s === "npc" || s === "front") save(s, await page.evaluate(film, { me: false, each: 2, front: s === "front" }));
  }
  if (game.errors.length) console.log("errors", game.errors);
} finally { await game.close(); }
