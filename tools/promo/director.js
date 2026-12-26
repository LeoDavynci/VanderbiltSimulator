// Runs in the game page. Plays one shot of docs/promo-video.md at a time on a frozen clock: keys are sent as real key events,
// and a shot either drives its own cinematic camera or leaves the game's. tools/promo/record.mjs drives it.
const load = (p) => import(/* @vite-ignore */ p);
const [
  { CONFIG },
  { gridPoint },
  { WARREN_ARCH },
  { ENDS },
  { HOOP_SITES },
  { ringOf },
  { K1_LOBBY, k1World },
  { BROADWAY, street },
  { BUILDINGS: LOT_BUILDINGS, fromLot },
  { PONG_TABLES, pongPlace },
  { LECTURES },
  { boardSpot },
  { tourAt },
  { loadSignFonts },
  { BULL: LUCKY_BULL, toWorld: luckyWorld },
  { toWorld: casaWorld },
  { toWorld: honkyWorld },
  { toWorld: hallWorld },
] = await Promise.all([
  "/src/core/config.ts",
  "/shared/grid.ts",
  "/shared/warrenMooreFit.ts",
  "/src/modes/kick.ts",
  "/shared/basketballHoops.ts",
  "/src/sim/frisbeeCatch.ts",
  "/shared/k1Track.ts",
  "/shared/broadway/frame.ts",
  "/shared/broadway/testLot.ts",
  "/shared/pongTables.ts",
  "/shared/lectures.ts",
  "/src/props/lecture.ts",
  "/src/props/broadwayTours.ts",
  "/src/world/broadwaySignArt.ts",
  "/shared/luckyClubPlan.ts",
  "/shared/casaRosaPlan.ts",
  "/shared/honkyTonkPlan.ts",
  "/shared/foodHallPlan.ts",
].map(load));

const game = window.game, walker = window.walker, scene = walker.camera.getScene(), camera = walker.camera;
const sys = (has) => game.systems.find((s) => s && has in s);
const input = game.systems.find((s) => s?.input?.setButton)?.input;
const canvas = game.engine.getRenderingCanvas();
let clock = performance.now();
performance.now = () => clock;
const wall = Date.now() - clock;
Date.now = () => Math.round(wall + clock); // countdowns that read the wall clock keep step with the film

const held = new Set();
const key = (code, down) => { if (down) held.add(code); else held.delete(code); window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, bubbles: true })); };
const tap = (code) => { key(code, true); key(code, false); };
const mouse = (down) => input.setButton("Mouse0", down);

let cam = null; // [pos, target, fov?] set by the shot, else the game's camera
const step = (dt) => {
  clock += dt * 1000;
  for (const s of game.systems) if (!game.paused || s.runWhenPaused) s.update(dt);
  if (cam) {
    if (![...cam[0], ...cam[1]].every(Number.isFinite)) throw new Error("non-finite camera " + JSON.stringify(cam));
    camera.position.set(...cam[0]);
    camera.setTarget(camera.position.clone().set(...cam[1]));
    camera.fov = ((cam[2] ?? 60) * Math.PI) / 180;
    camera.minZ = 0.25;
  }
};
const yieldTask = () => new Promise((r) => setTimeout(r, 0));
const run = async (sec) => { for (let i = 0; i < Math.round(sec * 30); i++) { step(1 / 30); if (i % 10 === 0) await yieldTask(); } };

const G = (x, z) => window.heightAt(x, z);
const P = (x, z, h) => [x, G(x, z) + h, z];
const ease = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; // smooth promo easeInOutCubic
const easeOut = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
const easeOutQuart = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 4);
const lerpNum = (a, b, u) => a + (b - a) * u;
const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
const broadwayYaw = (BROADWAY.grid * Math.PI) / 180; // along +u toward the river

const driftVec = (t, amp) => amp ? [Math.sin(t * 1.9) * amp, Math.cos(t * 2.5) * amp * 0.55, Math.cos(t * 1.4) * amp * 0.6] : [0, 0, 0];

/** Glide: eased camera and target travel between two points, with optional FOV breathe and handheld drift. */
const glide = (p0, p1, t0, t1, fov0 = 60, fov1 = fov0, drift = 0) => (u, _shot, t) => {
  const e = ease(u), d = driftVec(t, drift), p = lerp(p0, p1, e);
  cam = [[p[0] + d[0], p[1] + d[1], p[2] + d[2]], lerp(t0, t1, e), lerpNum(fov0, fov1, e)];
};
/** Sweeping orbit round (x, z): optionally ramps radius, height, and FOV for a true crane arc. */
const orbit = (x, z, r0, h0, a0, a1, look = 8, fov0 = 58, r1 = r0, h1 = h0, fov1 = fov0) => (u) => {
  const e = ease(u), a = ((a0 + (a1 - a0) * e) * Math.PI) / 180;
  const r = lerpNum(r0, r1, e), h = lerpNum(h0, h1, e), fov = lerpNum(fov0, fov1, e);
  cam = [[x + Math.sin(a) * r, G(x, z) + h, z + Math.cos(a) * r], P(x, z, look), fov];
};
/** Dynamic tracking camera beside and behind the player, with gentle breathing sway. */
const follow = (back, side, up, fov = 58, sway = 0.25) => (_u = 0, _shot = null, t = 0) => {
  const p = walker.pose, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  const sw = Math.sin(t * 1.1) * sway;
  cam = [[p.x - s * back + c * (side + sw), p.y + up + Math.cos(t * 1.6) * sway * 0.2, p.z - c * back - s * (side + sw)], [p.x + s * 2.5, p.y + 1.05, p.z + c * 2.5], fov];
};

const stand = (x, z, yaw = 0) => { walker.enabled = true; walker.placeAt(x, G(x, z) + 0.1, z, yaw); };

async function reset() {
  cam = null;
  for (const code of [...held]) key(code, false);
  mouse(false);
  // Dismiss any sport guide or pause screen that a previous shot opened.
  if (game.paused) {
    tap("Escape");
    game.events?.emit?.("pauseChanged", { paused: false });
    game.paused = false;
  }
  if (walker.emoteKind === "aura") walker.stopEmote?.();
  const heli = sys("bring");
  if (heli && heli.seat !== "none") heli.getOut(heli.cur);
  const meteors = sys("readyAt");
  if (meteors) { meteors.restore?.(); meteors.selected = false; }
  window.buildingAccess.leave?.();
  walker.enabled = true;
  for (const s of game.systems) { if (s?.playing === true && typeof s.stop === "function") s.stop(); if (s?.playing === true && typeof s.end === "function") s.end(); }
  sys("courts")?.courts.forEach((c) => c.leave());
  const rides = sys("swap");
  if (walker.swingMode || walker.squirrel || rides?.driving) { tap("Digit1"); await run(3); }
  walker.showAvatar?.();
}

// ---- where things are ----
let straights = null;
async function runs(kind) {
  straights ??= await (await fetch("/world/paths.json")).json();
  const out = [];
  for (const way of straights) {
    if (way.kind !== kind || way.area) continue;
    const pts = way.points ?? way.pts ?? way.path;
    let from = 0;
    for (let i = 2; i <= pts.length; i++) {
      const at = (k) => (Array.isArray(pts[k]) ? pts[k] : [pts[k].x, pts[k].z]);
      const [ax, az] = at(from), [bx, bz] = at(i - 1);
      const bent = i === pts.length || Math.abs(Math.atan2(Math.sin(yawTo(...at(i - 2), ...at(i)) - yawTo(ax, az, bx, bz)), Math.cos(yawTo(...at(i - 2), ...at(i)) - yawTo(ax, az, bx, bz)))) > 0.2;
      if (!bent) continue;
      const len = Math.hypot(bx - ax, bz - az);
      if (len > 40 && Math.abs(ax) < 700 && az > -900 && az < 500) out.push({ x: ax, z: az, yaw: yawTo(ax, az, bx, bz), len });
      from = i - 1;
    }
  }
  return out.sort((a, b) => b.len - a.len);
}
const onRun = async (kind, n, from = 4) => {
  const list = await runs(kind), r = list[n % list.length];
  stand(r.x + Math.sin(r.yaw) * from, r.z + Math.cos(r.yaw) * from, r.yaw);
  return r;
};

/** Ride a bike or scooter type down a walk, seen from behind and beside. */
const ride = (slot, model, n, side, fov = 60) => ({
  async setup() {
    await onRun("sidewalk", n);
    await run(0.5);
    tap(slot); await run(2.5);
    sys("swap").swap(model);
    await run(0.5);
    key("KeyW", true); await run(1);
  },
  frame: follow(4.1, side, 1.85, fov, 0.18),
});

// ---- interiors ----
async function inside(id, height = 1.65, useSeats = true, minReach = 9) {
  await window.buildingAccess.preload(id);
  const room = window.buildingAccess.visit(id);
  if (!room) throw new Error("no interior " + id);
  walker.hideAvatar?.();
  await run(0.8);
  const s = room.spawn, from = [s.x, s.y + height, s.z];
  const probe = camera.getForwardRay(1).clone();
  const solid = (m) => m.isEnabled() && m.isVisible && /Interior|Hall|Club|Rosa|Honky|Food|Bar|Cook/i.test(m.name);
  const reach = Array.from({ length: 48 }, (_, k) => {
    const yaw = (k / 48) * Math.PI * 2;
    probe.origin.set(...from); probe.direction.set(Math.sin(yaw), 0, Math.cos(yaw)); probe.length = 26;
    const hit = scene.pickWithRay(probe, solid);
    return hit?.hit ? hit.distance : 26;
  });
  const fan = reach.map((_, k) => [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].reduce((n, d) => n + reach[(k + d + 48) % 48], 0));
  const widest = useSeats ? fan : reach;
  const k = widest.indexOf(Math.max(...widest));
  const seats = useSeats ? window.buildingAccess.room?.seats ?? [] : [];
  if (!seats.length) return { from, len: reach[k], yaw: (k / 48) * Math.PI * 2 };
  const near = (a) => seats.filter((b) => Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 5);
  const group = seats.map(near).sort((a, b) => b.length - a.length)[0];
  const mid = ["x", "y", "z"].map((c) => group.reduce((n, q) => n + q[c], 0) / group.length);
  let best = { len: 0, yaw: 0 };
  for (let i = 0; i < 48; i++) {
    const yaw = (i / 48) * Math.PI * 2;
    probe.origin.set(mid[0], mid[1] + height - 0.3, mid[2]); probe.direction.set(Math.sin(yaw), 0, Math.cos(yaw)); probe.length = Math.max(12, minReach);
    const hit = scene.pickWithRay(probe, solid), len = Math.min(minReach, hit?.hit ? hit.distance - 0.45 : minReach);
    if (len > best.len) best = { len, yaw };
  }
  const at = [mid[0] + Math.sin(best.yaw) * best.len, mid[1] + height, mid[2] + Math.cos(best.yaw) * best.len];
  return { from: at, len: best.len * 0.55, yaw: best.yaw + Math.PI };
}
const tour = (id, useSeats = true, height = 1.65, fov0 = 66, fov1 = 60) => ({
  interior: true,
  async setup(shot) { shot.line = await inside(id, height, useSeats); },
  frame(u, shot, t) {
    const { from, len, yaw } = shot.line, e = ease(u);
    const go = Math.min(5.5, len * 0.6) * e, a = yaw - 0.28 + 0.56 * e;
    const d = driftVec(t, 0.04);
    const pos = [from[0] + Math.sin(yaw) * go + d[0], from[1] + d[1], from[2] + Math.cos(yaw) * go + d[2]];
    cam = [pos, [pos[0] + Math.sin(a) * 4.5, pos[1] - 0.55, pos[2] + Math.cos(a) * 4.5], lerpNum(fov0, fov1, e)];
  },
});

/** Interior shot that aims smoothly at a known floor point inside a Broadway venue. */
const aimInterior = (id, fromPt, toPt, yOff, lookYOff, fov0 = 66, fov1 = 58, extra = 0) => ({
  interior: true,
  async setup(shot) {
    await window.buildingAccess.preload(id);
    const room = window.buildingAccess.visit(id);
    if (!room) throw new Error("no interior " + id);
    walker.hideAvatar?.();
    await run(extra || 1.2);
    shot.baseY = room.spawn.y;
    const [fx, fz] = fromPt, [tx, tz] = toPt;
    shot.p0 = [fx, shot.baseY + yOff, fz];
    shot.p1 = [lerpNum(fx, tx, 0.35), shot.baseY + yOff - 0.12, lerpNum(fz, tz, 0.35)];
    shot.look = [tx, shot.baseY + lookYOff, tz];
  },
  frame(u, shot, t) {
    const e = ease(u), d = driftVec(t, 0.035), p = lerp(shot.p0, shot.p1, e);
    cam = [[p[0] + d[0], p[1] + d[1], p[2] + d[2]], shot.look, lerpNum(fov0, fov1, e)];
  },
});

// ---- games & helpers ----
const pull = (t, at, hold) => { if (t >= at && t < at + 1 / 30) mouse(true); if (t >= at + hold && t < at + hold + 1 / 30) mouse(false); };
const lawn = () => ringOf(CONFIG.frisbeeCatch.lawns[0]);
const spike = () => CONFIG.sportSpots.spikeball.spots[0];
const hoop = () => HOOP_SITES.find((h) => h.place === "Recreation and Wellness Center");
const warren = () => { const [a, b] = WARREN_ARCH.u, w = (WARREN_ARCH.w[0] + WARREN_ARCH.w[1]) / 2; return { in: gridPoint(58.7, a - 22, w), a: gridPoint(58.7, a, w), b: gridPoint(58.7, b, w), out: gridPoint(58.7, b + 22, w) }; };
const liveLecture = () => LECTURES.find((l) => l.format === "live");

// Transition hints consumed by tools/promo/record.mjs.
const tr = (type, sec = 0.45) => ({ type, sec });

export const SHOTS = [
  // ---- 1. Sunrise: the campus ----
  { id: "fog", sec: 4.5, hour: 7.25, weather: "fog", menuTitle: "Vanderbilt Simulator",
    frame: glide([-260, 38, -330], [-195, 66, -235], [0, 10, 0], [0, 19, 0], 64, 54) },
  { id: "kirkland", sec: 5, hour: 7.6, weather: "clear", caption: "Kirkland Hall", eyebrow: "Vanderbilt University", trans: tr("dissolve", 0.7),
    frame: orbit(-1, 1, 106, 26, 212, 268, 16, 56, 86, 36, 50) },
  { id: "walk-trees", sec: 4, hour: 7.85, weather: "clear", trans: tr("dissolve", 0.6),
    async setup() { const r = (await runs("sidewalk"))[5]; this.r = r; stand(r.x, r.z, r.yaw); walker.hideAvatar?.(); },
    frame(u) { const r = this.r, e = ease(u), at = (d, h) => P(r.x + Math.sin(r.yaw) * d, r.z + Math.cos(r.yaw) * d, h); cam = [at(4 + 20 * e, 1.9), at(32 + 20 * e, 2.3), lerpNum(62, 56, e)]; } },
  { id: "title", sec: 5.5, hour: 8.2, weather: "clear", trans: tr("dissolve", 0.6),
    eyebrow: "An open-world campus comedy", title: ["One Day in Nashville", "Campus to Lower Broadway"],
    frame: glide([-230, 105, -280], [-560, 310, -760], [40, 12, 30], [460, 22, 260], 62, 56) },

  // ---- 2. Morning: buildings, outside and in ----
  { id: "warren-arch", sec: 4.5, hour: 9.5, weather: "clear", caption: "Warren College", trans: tr("black", 0.6),
    frame(u) { const w = warren(), e = ease(u), p = lerp(w.in, w.out, e); cam = [P(p[0], p[1], 2.2), P(...lerp(w.a, w.out, Math.min(1, e + 0.4)), 2.4), lerpNum(68, 60, e)]; } },
  { id: "warren-in", sec: 3, ...tour(CONFIG.residence.warren), hour: 9.6, trans: tr("cut") },
  { id: "moore-in", sec: 3, ...tour(CONFIG.residence.moore, false), hour: 9.8, caption: "Moore College", trans: tr("wipe", 0.3) },
  { id: "alumni-in", sec: 4, ...tour(CONFIG.alumniInterior.buildingId, false), hour: 10, caption: "Alumni Hall", eyebrow: "Cafe Menu & Commodore Cash", trans: tr("wipe", 0.3) },
  { id: "rothschild", sec: 3, hour: 10.2, weather: "clear", caption: "Rothschild College", trans: tr("dissolve", 0.45),
    frame: orbit(-349, -118, 134, 46, 36, 72, 14, 56, 118, 40, 52) },
  { id: "rothschild-in", sec: 3, ...tour(CONFIG.rothschildInterior.buildingId), hour: 10.3, caption: "Rothschild College", trans: tr("cut") },
  { id: "fgh-in", sec: 3.5, ...tour("way/178414029"), hour: 10.5, caption: "Featheringill Hall", trans: tr("wipe", 0.3) },
  { id: "live-class", sec: 4.5, hour: 10.6, interior: true, caption: "Live Lecture", eyebrow: "ENGR 1340 · Featheringill 136", trans: tr("cut"),
    async setup(shot) {
      const lec = liveLecture();
      await window.buildingAccess.preload(lec.plan.buildingId);
      const room = window.buildingAccess.visit(lec.plan.buildingId);
      if (!room) throw new Error("no FGH interior");
      const [mx, , mz] = boardSpot(lec, 0.5, 0);
      const [fx, , fz] = boardSpot(lec, 0.5, 5.4);
      const [sx, , sz] = boardSpot(lec, 0.14, 6.2);
      const by = lec.plan.elevation + lec.board.y + lec.board.h * 0.52;
      // Stand inside room 136 so LiveClass activates Professor Chalkwell and the board.
      walker.placeAt(fx, lec.plan.elevation + 0.1, fz, yawTo(fx, fz, mx, mz));
      walker.hideAvatar?.();
      shot.tStart = clock / 1000;
      await run(0.3);
      const liveSys = sys("professor") ?? game.systems.find((s) => s && typeof s.clock === "function" && "board" in s);
      if (liveSys) {
        const targetT = (liveSys.plan?.sec ?? 180) * 0.68; // pizza curve + t = 31 min on the board!
        liveSys.clock = () => targetT + (clock / 1000 - shot.tStart);
      }
      await run(2.5);
      console.log("director live-class", !!liveSys, !!liveSys?.professor, !!liveSys?.board, liveSys?.inside, Math.round(walker.pose.y));
      shot.p0 = [sx, lec.plan.elevation + 2.05, sz];
      shot.p1 = [fx, lec.plan.elevation + 1.85, fz];
      shot.look = [mx, by, mz];
    },
    frame(u, shot) { const e = ease(u); cam = [lerp(shot.p0, shot.p1, e), shot.look, lerpNum(62, 50, e)]; } },
  { id: "ebi-in", sec: 2.2, ...tour(CONFIG.ebiInterior.buildingId), hour: 10.7, caption: "E. Bronson Ingram College", trans: tr("wipe", 0.28) },
  { id: "kissam-in", sec: 2.2, ...tour(CONFIG.kissamInterior.buildingId), hour: 10.8, caption: "Kissam Center", trans: tr("wipe", 0.28) },
  { id: "rand", sec: 3.2, hour: 11, weather: "clear", caption: "Rand Hall", trans: tr("dissolve", 0.45),
    frame: orbit(-21, -195, 96, 26, 134, 96, 8, 56, 84, 30, 52) },

  // ---- 3. Midday: getting around relay ----
  { id: "walk", sec: 2.5, hour: 12.5, weather: "clear", caption: "Walk. Run. Jump.", trans: tr("black", 0.5),
    async setup() { await onRun("sidewalk", 0); key("KeyW", true); key("ShiftLeft", true); await run(0.6); },
    frame: follow(3.6, 1.2, 1.8, 60), keys: { 1.1: ["Space", true], 1.4: ["Space", false] } },
  { id: "bike", sec: 1.8, hour: 12.5, weather: "clear", caption: "Five bikes", trans: tr("wipe", 0.26), ...ride("Digit2", "bike", 1, 1.6, 62) },
  { id: "roadbike", sec: 1.5, hour: 12.5, weather: "clear", trans: tr("cut"), ...ride("Digit2", "roadBike", 11, 1.4, 62) },
  { id: "mtb", sec: 1.5, hour: 12.6, weather: "clear", trans: tr("cut"), ...ride("Digit2", "mountainBike", 3, 2.4, 62) },
  { id: "cruiser", sec: 1.5, hour: 12.6, weather: "clear", trans: tr("cut"), ...ride("Digit2", "cruiser", 4, -2.4, 62) },
  { id: "bmx", sec: 2.2, hour: 12.7, weather: "clear", trans: tr("cut"), ...ride("Digit2", "bmx", 5, 2, 64), keys: { 0.4: ["Space", true], 0.9: ["Space", false] } },
  { id: "scooter", sec: 1.6, hour: 12.7, weather: "clear", caption: "Four scooters", trans: tr("wipe", 0.26), ...ride("Digit5", "scooter", 6, 1.6, 62) },
  { id: "kick", sec: 1.5, hour: 12.8, weather: "clear", trans: tr("cut"), ...ride("Digit5", "kickScooter", 7, -1.8, 62) },
  { id: "offroad", sec: 1.5, hour: 12.8, weather: "clear", trans: tr("cut"), ...ride("Digit5", "trailScooter", 8, 2.4, 62) },
  { id: "onewheel", sec: 2.2, hour: 12.9, weather: "clear", trans: tr("cut"), ...ride("Digit5", "onewheel", 9, -2.4, 64) },
  { id: "squirrel", sec: 2.8, hour: 13, weather: "clear", caption: "Be a squirrel", trans: tr("cut"),
    async setup() { await onRun("sidewalk", 10); await run(0.5); tap("Digit3"); await run(3); key("KeyW", true); key("ShiftLeft", true); await run(0.3); },
    frame: follow(1.5, 0.6, 0.55, 66, 0.1) },
  { id: "car", sec: 3.5, hour: 13.2, weather: "clear", caption: "Drive", eyebrow: "Open city out to the hills", trans: tr("wipe", 0.28),
    async setup() { await onRun("road", 1, 6); await run(1); tap("Digit4"); await run(3.5); key("KeyW", true); await run(1.5); },
    frame: follow(9, 0.8, 3.8, 62, 0.2) },
  { id: "heli", sec: 4.5, hour: 13.5, weather: "clear", caption: "Take the helicopter", trans: tr("dissolve", 0.45),
    async setup() { const x = -90, z = -70; stand(x, z, 0.8); await run(0.5); sys("bring").bring(x + 4, z + 4, 0.8); await run(1); tap("KeyE"); await run(2); key("Space", true); await run(1.2); key("KeyW", true); },
    frame: follow(16, 9, 5, 60, 0.3) },
  { id: "swing", sec: 4.5, hour: 14, weather: "clear", caption: "Swing across campus", trans: tr("flash", 0.28),
    async setup(shot) {
      const all = await (await fetch("/world/buildings.json")).json();
      const tall = all.filter((b) => Math.hypot(...b.footprint[0]) < 600).sort((a, b) => b.height - a.height).slice(0, 6);
      const rides = () => walker.swingMode;
      stand(0, -60, 0); tap("Digit7"); await run(2.5);
      search: for (const b of tall) for (const [dx, dz] of [[-55, -30], [55, -30], [-30, -55], [30, 55], [-55, 30]]) for (const up of [0.85, 0.65]) {
        const [bx, bz] = b.footprint[0], x = bx + dx, z = bz + dz;
        const [mx, mz] = [0, 1].map((i) => b.footprint.reduce((n, p) => n + p[i], 0) / b.footprint.length);
        shot.away = yawTo(mx, mz, x, z);
        walker.placeAt(x, G(x, z) + b.height * up, z, yawTo(x, z, bx, bz));
        if (!rides()) { tap("Digit7"); await run(2); }
        input.dy = -120; await run(0.1); key("KeyW", true); mouse(true); await run(0.4);
        if (walker.swinging) { console.log("director swing caught", b.name, up); break search; }
        mouse(false); key("KeyW", false); input.dy = 120; await run(0.1);
      }
      input.dy = 80; key("KeyW", true); mouse(true);
    },
    frame(_u, _shot, t) { if (Math.abs(t - 1.4) < 1 / 120) { mouse(false); tap("Space"); } if (Math.abs(t - 1.9) < 1 / 120) mouse(true); if (Math.abs(t - 3.3) < 1 / 120) { mouse(false); tap("Space"); } if (Math.abs(t - 3.7) < 1 / 120) mouse(true); } },

  // ---- 4. Afternoon: play & beer pong ----
  { id: "frisbee", sec: 4.2, hour: 16.5, weather: "clear", caption: "Frisbee", eyebrow: "Multiplayer sports", trans: tr("flash", 0.28),
    async setup() { const r = lawn(); stand(r.x, r.z, 0); await run(2); tap("KeyE"); await run(2.5); },
    frame(_u, _shot, t) { pull(t, 0.4, 0.7); pull(t, 2.8, 0.6); follow(6, 2.2, 2.8, 62)(); } },
  { id: "spikeball", sec: 3.5, hour: 16.6, weather: "clear", caption: "Spikeball", trans: tr("cut"),
    async setup() { const s = spike(); stand(s.x, s.z - 2.5, 0); await run(2); tap("KeyE"); await run(1.5); },
    frame(u, _shot, t) { pull(t, 0.3, 0.4); if (t % 0.6 < 1 / 30) mouse(true); if (t % 0.6 >= 0.2 && t % 0.6 < 0.2 + 1 / 30) mouse(false); orbit(spike().x, spike().z, 7.2, 2.9, 198, 242, 1, 58, 6.4, 2.4, 54)(u); } },
  { id: "volleyball", sec: 3.5, hour: 16.7, weather: "clear", caption: "Volleyball", trans: tr("cut"),
    async setup() { const c = CONFIG.sportSpots.volleyball.courts[0]; stand(c.x, c.z, (c.yaw * Math.PI) / 180); await run(1); tap("KeyE"); await run(2); },
    frame(_u, _shot, t) { if (t % 0.7 < 1 / 30) mouse(true); if (t % 0.7 >= 0.3 && t % 0.7 < 0.3 + 1 / 30) mouse(false); follow(9, 5, 3.6, 56)(); } },
  { id: "discgolf", sec: 3.5, hour: 16.8, weather: "clear", caption: "Disc golf", trans: tr("cut"),
    async setup() { const v = CONFIG.discGolf.venues[0]; stand(v.x, v.z, 0); await run(1); tap("KeyE"); await run(2.5); const t = sys("showing")?.target; if (t) walker.placeAt(v.x, G(v.x, v.z), v.z, yawTo(v.x, v.z, t.x, t.z)); await run(0.5); },
    frame(_u, _shot, t) { pull(t, 0.35, 0.85); follow(4.5, 1.4, 2.2, 60)(); } },
  { id: "fieldgoal", sec: 4.5, hour: 17, weather: "clear", caption: "Kick a field goal", trans: tr("cut"),
    async setup() { const { toWorld, goalYaw } = await load("/src/modes/kick.ts"); const at = toWorld(ENDS[0], { x: 0, z: -CONFIG.fieldGoal.haloM }); stand(at.x, at.z, goalYaw(ENDS[0])); await run(1); tap("KeyE"); await run(2.5); },
    keys: { 0.3: ["KeyE", true], 0.4: ["KeyE", false], 1.5: ["KeyE", true], 1.6: ["KeyE", false] } },
  { id: "basketball", sec: 3.2, hour: 17.1, weather: "clear", caption: "Shoot hoops", trans: tr("cut"),
    async setup() { const h = hoop(); stand(h.x + Math.sin(h.yaw) * 6, h.z + Math.cos(h.yaw) * 6, h.yaw + Math.PI); await run(1); tap("KeyE"); await run(1.5); },
    frame(_u, _shot, t) { pull(t, 0.4, 0.85); follow(3.6, 1.8, 2, 60)(); } },
  { id: "memorial", sec: 4.5, hour: 17.2, interior: true, caption: "Memorial Gym", trans: tr("wipe", 0.3),
    async setup(shot) {
      await window.buildingAccess.preload("way/544597209");
      window.buildingAccess.visit("way/544597209"); walker.hideAvatar?.(); await run(1.5);
      const [p, q] = HOOP_SITES.filter((h) => h.place === "Memorial Gymnasium"), y = p.indoor.y;
      shot.court = { mid: [(p.x + q.x) / 2, y, (p.z + q.z) / 2], end: [p.x, y, p.z] };
    },
    frame(u, shot) {
      const { mid, end } = shot.court, e = ease(u), dx = end[0] - mid[0], dz = end[2] - mid[2], side = -0.55 + 1.1 * e;
      cam = [[mid[0] + dx * 1.45 - dz * side, mid[1] + 6.8, mid[2] + dz * 1.45 + dx * side], [mid[0], mid[1] + 1.5, mid[2]], lerpNum(72, 66, e)];
    } },
  { id: "k1", sec: 2.5, hour: 17.3, interior: true, caption: "Race at K1 Speed", trans: tr("wipe", 0.3), ...tour(CONFIG.kartRace.buildingId) },
  { id: "k1-race", sec: 5, hour: 17.3, interior: true, trans: tr("cut"),
    async setup() {
      await window.buildingAccess.preload(CONFIG.kartRace.buildingId);
      window.buildingAccess.visit(CONFIG.kartRace.buildingId);
      await run(1);
      const d = k1World(K1_LOBBY.desk), room = walker.pose;
      walker.placeAt(d.x, room.y, d.z, 0); await run(0.5); tap("KeyE"); await run(0.5); tap("Digit2");
      const kart = sys("desk");
      for (let i = 0; i < 90 && kart.state?.phase !== "race"; i++) await run(0.5);
      key("KeyW", true); await run(0.5);
    } },
  { id: "beerpong", sec: 4.5, hour: 17.6, weather: "clear", caption: "Beer Pong", eyebrow: "Five Fraternity Houses", trans: tr("flash", 0.28),
    async setup(shot) {
      const t = PONG_TABLES[0], at = pongPlace(t);
      shot.at = at;
      shot.fans = t.fans;
      shot.baseY = G(at.x, at.z) + t.floor;
      shot.topY = G(at.x, at.z) + t.top;
      stand(at.x + Math.sin(at.yaw) * 2.5, at.z + Math.cos(at.yaw) * 2.5, at.yaw + Math.PI);
      await run(2.5);
      tap("KeyE");
      await run(2.2);
      // Keep the camera looking slightly down across the cups, and hide player if they clipped on top of the table.
      if (walker.pose.y > shot.baseY + 0.5) walker.hideAvatar?.();
    },
    frame(u, shot, t) {
      pull(t, 0.5, 0.65);
      const e = ease(u), a = shot.at.yaw + shot.fans * (1.2 - 0.55 * e) + Math.PI * 0.08;
      const r = lerpNum(4.3, 3.3, e);
      cam = [[shot.at.x + Math.sin(a) * r, shot.topY + 1.05 - 0.15 * e, shot.at.z + Math.cos(a) * r], [shot.at.x, shot.topY + 0.18, shot.at.z], lerpNum(56, 48, e)];
    } },
  { id: "cookout", sec: 3.8, hour: 19.2, caption: "Cook Out", eyebrow: "Loser wakes up here for a milkshake", font: "slab", trans: tr("black", 0.55),
    ...tour("road/way/575898140", true, 1.55, 66, 58) },

  // ---- 5. Nightlife: Lower Broadway & chaos ----
  { id: "broadway-dusk", sec: 5.5, hour: 19.35, weather: "clear", caption: "Lower Broadway", eyebrow: "Downtown Nashville", font: "west", trans: tr("flash", 0.3),
    async setup() {
      const [sx, sz] = street(-40, 0);
      stand(sx, sz, broadwayYaw);
      walker.hideAvatar?.();
      await new Promise((r) => setTimeout(r, 900)); // let sign fonts & async Broadway signs paint
      await run(6.0);
      console.log("director broadway-dusk", Math.round(walker.pose.x), Math.round(walker.pose.z), walker.indoors, game.paused, sys("st")?.st?.filter((q) => q.live).length ?? "?", sys("fleet")?.fleet?.size ?? "?");
    },
    frame(u, _shot, t) {
      const e = ease(u), [ax, az] = street(-118, -2.0), [bx, bz] = street(-12, 1.5), [tx, tz] = street(120, 0);
      const d = driftVec(t, 0.08);
      cam = [[lerpNum(ax, bx, e) + d[0], G(lerpNum(ax, bx, e), lerpNum(az, bz, e)) + lerpNum(6.8, 4.0, e) + d[1], lerpNum(az, bz, e) + d[2]], [tx, G(tx, tz) + 6.5, tz], lerpNum(66, 58, e)];
    } },
  { id: "party-bus", sec: 4.0, hour: 19.35, weather: "clear", caption: "Party Express", eyebrow: "Boardable bus & pedal tavern", font: "tall", trans: tr("cut"),
    async setup(shot) {
      const [sx, sz] = street(0, 0);
      stand(sx, sz, broadwayYaw);
      walker.hideAvatar?.();
      console.log("director party-bus wait");
      await new Promise((r) => setTimeout(r, 900));
      console.log("director party-bus run");
      await run(2.5);
      shot.busSys = sys("fleet");
      shot.kind = ["express", "bus", "tavern"].find((k) => shot.busSys?.fleet?.get(k)?.model?.root?.isEnabled()) ?? "express";
      console.log("director party-bus ok", shot.kind, shot.busSys?.fleet?.size ?? "none");
    },
    frame(u, shot) {
      const m = shot.busSys?.fleet?.get(shot.kind)?.model?.root;
      const p = tourAt(shot.kind, Date.now() / 1000);
      const bx = m?.isEnabled() ? m.position.x : p.x, by = m?.isEnabled() ? m.position.y : G(p.x, p.z), bz = m?.isEnabled() ? m.position.z : p.z;
      const yaw = m?.isEnabled() ? m.rotation.y : p.yaw;
      const s = Math.sin(yaw), c = Math.cos(yaw);
      // Place camera toward the open center of Broadway (w = 0) regardless of travel direction.
      const [cx, cz] = street(p.u, 0);
      const sideSign = (cx - bx) * c + (cz - bz) * -s >= 0 ? 1 : -1;
      const side = sideSign * lerpNum(8.2, 6.6, ease(u)), ahead = lerpNum(13.5, 4.5, ease(u));
      cam = [[bx + s * ahead + c * side, by + 3.2, bz + c * ahead - s * side], [bx, by + 2.1, bz], lerpNum(54, 60, ease(u))];
    } },
  { id: "casa-rosa", sec: 3.5, hour: 20.4, caption: "Casa Rosa", eyebrow: "3 floors · 5 bars · Roof deck", font: "script", trans: tr("wipe", 0.3),
    ...tour("way/465276092", true, 1.65, 68, 58) },
  { id: "lucky-club", sec: 4.5, hour: 20.8, caption: "Lucky Bastard Saloon", eyebrow: "Giant boot DJ · Sir Loin bull", font: "slab", trans: tr("flash", 0.28),
    ...aimInterior("way/464661816", luckyWorld(4.3, 21.0), luckyWorld(LUCKY_BULL.x, LUCKY_BULL.b), 2.1, 1.4, 68, 56, 1.8) },
  { id: "honky-tonk", sec: 4.0, hour: 21.0, caption: "Honky Tonk Central", eyebrow: "3 stages · Ride Kevin the bull", font: "tall", trans: tr("cut"),
    ...aimInterior("way/464661797", honkyWorld(11.6, 5.2), honkyWorld(9.4, 21.0), 1.9, 1.7, 68, 58, 1.5) },
  { id: "food-hall", sec: 3.5, hour: 21.1, caption: "Assembly Food Hall", eyebrow: "Fifth + Broadway · 25 stalls", font: "barlow", trans: tr("wipe", 0.3),
    ...tour("way/828131424", true, 1.85, 70, 60) },
  { id: "demolition", sec: 5.0, hour: 17.6, weather: "clear", caption: "Demolition Lot", eyebrow: "Fireballs break every piece", font: "slab", trans: tr("flash", 0.3),
    async setup(shot) {
      const [px, pz] = fromLot(0, -18), [tx, tz] = fromLot(LOT_BUILDINGS[1].x, LOT_BUILDINGS[1].z);
      shot.tx = tx; shot.tz = tz; shot.px = px; shot.pz = pz;
      const yaw = yawTo(px, pz, tx, tz);
      stand(px, pz, yaw);
      await new Promise((r) => setTimeout(r, 400));
      await run(2.5);
      const lot = sys("site");
      if (lot?.root && !lot.root.isEnabled()) lot.root.setEnabled(true);
      const [lx, lz] = fromLot(0, 0);
      console.log("director demolition", lot?.root?.isEnabled?.(), "pose", Math.round(walker.pose.x), Math.round(walker.pose.z), "lot", Math.round(lx), Math.round(lz), "indoors", walker.indoors, "paused", game.paused, "hasSys", game.systems.includes(lot));
      tap("Digit8");
      await run(0.6);
      shot.fired = new Set();
    },
    frame(u, shot, t) {
      const e = ease(u), d = driftVec(t, 0.14);
      const aimAt = [shot.tx, G(shot.tx, shot.tz) + 4.8, shot.tz];
      const [cx, cz] = fromLot(lerpNum(-18, -8, e), lerpNum(-16, -12, e));
      cam = [[cx + d[0], G(cx, cz) + lerpNum(3.8, 6.2, e) + d[1], cz + d[2]], aimAt, lerpNum(62, 68, e)];
      if (t >= 0.35 && !shot.fired.has(1)) { shot.fired.add(1); sys("readyAt")?.drop?.(); }
      if (t >= 1.65 && !shot.fired.has(2)) { shot.fired.add(2); sys("readyAt")?.drop?.(); }
    } },
  { id: "broadway-night", sec: 5.0, hour: 21.6, weather: "clear", caption: "Broadway After Dark", eyebrow: "26 bar lines · 500+ crowd · Headlights", font: "tall", trans: tr("dissolve", 0.55),
    async setup() {
      const [sx, sz] = street(0, 0);
      stand(sx, sz, broadwayYaw);
      walker.hideAvatar?.();
      await new Promise((r) => setTimeout(r, 900));
      await run(8.0);
      console.log("director broadway-night crowd", sys("st")?.st?.filter((q) => q.live).length ?? "?");
    },
    frame(u, _shot, t) {
      const e = ease(u), [ax, az] = street(-64, -1.0), [bx, bz] = street(32, 2.0), [tx, tz] = street(126, 0);
      const d = driftVec(t, 0.08);
      cam = [[lerpNum(ax, bx, e) + d[0], G(lerpNum(ax, bx, e), lerpNum(az, bz, e)) + lerpNum(3.1, 5.4, e) + d[1], lerpNum(az, bz, e) + d[2]], [tx, G(tx, tz) + 4.4, tz], lerpNum(66, 58, e)];
    } },

  // ---- 6. Golden hour, aura & snow finale ----
  { id: "students", sec: 4.0, hour: 17.5, weather: "clear", caption: "Meet people", trans: tr("black", 0.55),
    async setup(shot) {
      stand(-21, -230, 0); walker.hideAvatar?.(); await run(5.5);
      const live = game.systems.find((x) => x?.st && x?.furnitureSeats).st.filter((q) => q.live && q.ko < 0);
      const best = live.map((a) => live.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 9)).sort((a, b) => b.length - a.length)[0];
      shot.group = [best.reduce((n, q) => n + q.x, 0) / best.length, best.reduce((n, q) => n + q.z, 0) / best.length];
      walker.placeAt(shot.group[0], G(...shot.group) - 30, shot.group[1], 0); walker.enabled = false;
      const [x, z] = shot.group, ray = camera.getForwardRay(1).clone();
      const clear = (deg) => { const a = (deg * Math.PI) / 180; ray.origin.set(x, G(x, z) + 1.4, z); ray.direction.set(Math.sin(a), 0.1, Math.cos(a)); ray.length = 10; const hit = scene.pickWithRay(ray, (m) => m.isEnabled() && m.isVisible); return hit?.hit ? hit.distance : 10; };
      const sides = Array.from({ length: 24 }, (_, i) => i * 15);
      const open = sides.map((d) => clear(d - 20) + clear(d) + clear(d + 20));
      shot.side = sides[open.indexOf(Math.max(...open))];
    },
    frame(u, shot) { orbit(shot.group[0], shot.group[1], 8.2, 2.5, shot.side - 18, shot.side + 18, 1.15, 56, 7.2, 2.1, 52)(u); } },
  { id: "aura-farm", sec: 5.0, hour: 18.85, weather: "clear", caption: "Aura farm", eyebrow: "10 emotes · Moonrise & cape", trans: tr("dissolve", 0.5),
    async setup() {
      const r = lawn();
      stand(r.x + 12, r.z + 10, Math.PI * 0.15);
      await run(2.0);
      walker.playEmote("aura");
      await run(2.2);
      console.log("director aura-farm", walker.emoteKind, walker.grounded, Math.round(walker.pose.x), Math.round(walker.pose.z));
    } },
  { id: "meteor", sec: 4.0, hour: 19.0, weather: "clear", caption: "Or call down a meteor", trans: tr("flash", 0.28),
    async setup() { const r = lawn(); stand(r.x, r.z, 0); await run(1); tap("Digit8"); await run(0.5); },
    frame(_u, _shot, t) { const p = walker.pose; if (t === 0) { walker.camera.setTarget(walker.camera.position.clone().set(p.x, p.y, p.z + 45)); sys("readyAt").drop(); } cam = [[p.x - 3, p.y + 3, p.z - 8], [p.x, p.y + 5, p.z + 30], 62]; } },
  { id: "lights", sec: 4.5, hour: 19.7, weather: "clear", trans: tr("dissolve", 0.6),
    async setup() { stand(-156, -18, 0); walker.hideAvatar?.(); },
    frame: glide([-200, 48, -155], [-55, 30, -68], [0, 8, 0], [42, 8, 42], 62, 56) },
  { id: "snow", sec: 4.5, hour: 20.5, weather: "snow", caption: "Then it snows", trans: tr("dissolve", 0.7),
    async setup(shot) { const t = scene.meshes.find((m) => /christmas/i.test(m.name)); t.computeWorldMatrix(true); shot.tree = t.getBoundingInfo().boundingBox.centerWorld; },
    frame(u, shot) { orbit(shot.tree.x, shot.tree.z, 36, 25, 198, 258, 5, 58, 30, 18, 52)(u); } },
  { id: "snowfight", sec: 4.0, hour: 20.6, weather: "snow", caption: "Snowball fight", trans: tr("cut"),
    async setup() { const r = lawn(); stand(r.x, r.z, 0); await run(2); tap("KeyH"); await run(3); },
    frame(_u, _shot, t) { if (t % 0.8 < 1 / 30) tap("KeyF"); follow(7, 2.4, 3.6, 62, 0.25)(); } },
  { id: "goodnight", sec: 7.0, hour: 20.8, weather: "clear", eyebrow: "Vanderbilt Simulator", title: ["COME PLAY", "One day in Nashville"], trans: tr("dissolve", 0.7),
    async setup() { stand(-156, -18, 0); walker.hideAvatar?.(); },
    frame: glide([-100, 58, -130], [-660, 390, -860], [0, 10, 0], [500, 20, 300], 62, 54) },
];

// Load the game's own bundled fonts (Barlow for UI/campus, plus the Lower Broadway sign fonts).
await Promise.allSettled([
  loadSignFonts(),
  ...["400 22px Barlow", "600 44px Barlow", "700 26px Barlow", "900 54px Barlow", "900 116px Barlow"].map((f) => document.fonts.load(f)),
]);

const out = document.createElement("canvas");
out.width = 1920; out.height = 1080;
const ctx = out.getContext("2d");
const GOLD = "#f0c45c";

const FONTS = {
  barlow: { family: "900 54px Barlow", upper: true, track: 2, eyeOff: 56 },
  west: { family: '56px "Sign west", Barlow', upper: false, track: 1, eyeOff: 60 },
  slab: { family: '54px "Sign slab", Barlow', upper: true, track: 1.5, eyeOff: 58 },
  script: { family: '70px "Sign script", Barlow', upper: false, track: 0, eyeOff: 66 },
  tall: { family: '68px "Sign tall", Barlow', upper: true, track: 3, eyeOff: 72 },
};

function drawVignette() {
  const g = ctx.createRadialGradient(960, 540, 540, 960, 540, 1180);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.32)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1920, 1080);
}

function drawSpaced(text, x, y, track, align = "left") {
  if (!track) { ctx.textAlign = align; ctx.fillText(text, x, y); return; }
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + track * Math.max(0, text.length - 1);
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  ctx.textAlign = "left";
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cx, y);
    cx += widths[i] + track;
  }
}

let cityNightTex = null;
function ensureCityNightLights(on) {
  const cityMat = scene.getMaterialByName("city");
  if (!cityMat) return;
  if (!on) {
    if (cityMat.emissiveTexture) cityMat.emissiveTexture = null;
    if (cityMat.emissiveColor) cityMat.emissiveColor.set(0, 0, 0);
    return;
  }
  if (!cityNightTex && cityMat.diffuseTexture) {
    const src = cityMat.diffuseTexture;
    const { bays, px } = CONFIG.skyline.windows, n = bays * px;
    const data = new Uint8Array(n * n * 4);
    let seed = 1337;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tints = [
      [255, 217, 150],
      [255, 232, 190],
      [255, 244, 220],
      [255, 200, 112],
      [217, 233, 255],
    ];
    // Decide each window bay once so ~82% of skyline and city windows glow warmly while walls/hills stay dark.
    const pane = [];
    for (let by = 0; by < bays; by++) for (let bx = 0; bx < bays; bx++) {
      if (rand() > 0.82) { pane.push(null); continue; }
      const b = 0.55 + rand() * 0.4, c = tints[Math.floor(rand() * tints.length)];
      pane.push([Math.round(c[0] * b), Math.round(c[1] * b), Math.round(c[2] * b), 255]);
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x % px) / px, v = (y % px) / px;
      const glass = u > 0.27 && u < 0.73 && v > 0.25 && v < 0.78;
      if (!glass) continue;
      const by = Math.floor(y / px), bx = Math.floor(x / px), col = pane[by * bays + bx];
      if (!col) continue;
      data.set(col, (y * n + x) * 4);
    }
    const t = src.constructor.CreateRGBATexture(data, n, n, scene, true, false, src.samplingMode);
    t.wrapU = src.wrapU;
    t.wrapV = src.wrapV;
    t.anisotropicFilteringLevel = 4;
    cityNightTex = t;
  }
  if (cityNightTex) {
    // Keep emissiveColor at black so only window panes glow, never flat walls or hills (see lighting.ts).
    cityMat.emissiveColor.set(0, 0, 0);
    cityMat.emissiveTexture = cityNightTex;
    cityMat.emissiveTexture.level = 0.68;
  }
}

function words(shot, t) {
  drawVignette();
  if (!shot.menuTitle && !shot.title && !shot.caption) return;
  const inA = easeOutQuart(Math.min(1, t / 0.55));
  const outA = easeOut(Math.min(1, Math.max(0, (shot.sec - t) / 0.5)));
  const alpha = inA * outA;
  if (alpha <= 0.005) return;

  ctx.save();
  if (shot.menuTitle) {
    // Exact main menu title styling (src/ui/loading.css + src/ui/ui.css): centered Barlow 900 uppercase, #f6efe7, 0.06em tracking.
    const sc = ctx.createRadialGradient(960, 540, 80, 960, 540, 760);
    sc.addColorStop(0, `rgba(0,0,0,${0.32 * alpha})`);
    sc.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sc;
    ctx.fillRect(0, 0, 1920, 1080);

    ctx.globalAlpha = alpha;
    ctx.font = "900 98px Barlow";
    ctx.fillStyle = "#f6efe7";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 24;
    drawSpaced(shot.menuTitle.toUpperCase(), 960, 540 + (1 - inA) * 14, 5.8, "center");
  } else if (shot.title) {
    // Soft upper/center scrim so white Barlow pops cleanly against bright sky or city lights.
    const sc = ctx.createLinearGradient(0, 80, 0, 520);
    sc.addColorStop(0, `rgba(0,0,0,${0.42 * alpha})`);
    sc.addColorStop(0.55, `rgba(0,0,0,${0.32 * alpha})`);
    sc.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sc;
    ctx.fillRect(0, 0, 1920, 540);

    const rise = (1 - inA) * 26;
    ctx.globalAlpha = alpha;
    if (shot.eyebrow) {
      ctx.font = "700 24px Barlow";
      ctx.fillStyle = GOLD;
      ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 12;
      drawSpaced(shot.eyebrow.toUpperCase(), 960, 198 + rise * 0.7, 6, "center");
    }
    ctx.font = "900 108px Barlow";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.75)"; ctx.shadowBlur = 24;
    drawSpaced(shot.title[0].toUpperCase(), 960, 302 + rise, 4, "center");

    // Expanding Vanderbilt gold rule.
    const rw = 220 * inA;
    ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD;
    ctx.fillRect(960 - rw / 2, 328 + rise * 0.6, rw, 4);

    ctx.font = "600 42px Barlow";
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.shadowColor = "rgba(0,0,0,0.78)"; ctx.shadowBlur = 14;
    drawSpaced(shot.title[1], 960, 386 + rise * 0.5, 1.5, "center");
  } else if (shot.caption) {
    const f = FONTS[shot.font ?? "barlow"];
    const slide = (1 - inA) * -32;

    // Gentle bottom-left gradient scrim for reliable legibility over snow, pavement, or neon.
    const sc = ctx.createLinearGradient(0, 820, 0, 1080);
    sc.addColorStop(0, "rgba(0,0,0,0)");
    sc.addColorStop(1, `rgba(0,0,0,${0.48 * alpha})`);
    ctx.fillStyle = sc;
    ctx.fillRect(0, 820, 1920, 260);

    ctx.globalAlpha = alpha;
    const x = 86 + slide, base = 1004;
    const barH = (shot.eyebrow ? f.eyeOff + 30 : 56) * inA;
    ctx.fillStyle = GOLD;
    ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 10;
    ctx.fillRect(x - 20, base - barH + 8, 5, barH);

    if (shot.eyebrow) {
      ctx.font = "700 20px Barlow";
      ctx.fillStyle = GOLD;
      ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 10;
      drawSpaced(shot.eyebrow.toUpperCase(), x, base - f.eyeOff, 3.2, "left");
    }
    ctx.font = f.family;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = 18;
    const label = f.upper ? shot.caption.toUpperCase() : shot.caption;
    drawSpaced(label, x, base, f.track, "left");
  }
  ctx.restore();
}

let shot = null, frameNo = 0;
export async function setup(index) {
  shot = { ...SHOTS[index] };
  await reset();
  window.time.frozen = true;
  window.time.set(shot.hour);
  window.setWeather(shot.weather ?? "clear");
  window.snapWeather(shot.weather ?? "clear");
  CONFIG.lighting.shadowHalfExtent = 180;
  await shot.setup?.(shot);
  const nightCity = !shot.interior && (shot.hour >= 18.8 || shot.hour < 5.5 || shot.id === "aura-farm");
  ensureCityNightLights(nightCity);
  if (nightCity) {
    // Bump fitted/modeled window emissive levels gently across campus for a warm, busy night skyline without blowout.
    for (const mat of scene.materials) {
      if (mat.name === "city" || mat.emissiveTexture == null) continue;
      if (mat.metadata?.glowTextureLevel != null && mat.metadata.glowTextureLevel < 0.56) {
        mat.metadata.glowTextureLevel = 0.56;
      }
      if (/window|detail|facade/i.test(mat.name) && mat.emissiveTexture) {
        mat.emissiveTexture.level = Math.max(mat.emissiveTexture.level ?? 0, 0.56);
      }
    }
  }
  frameNo = 0;
  shot.frame?.(0, shot, 0);
  await run(shot.interior ? 0.5 : 1.5);
}

/** One video frame: two half steps drawn and averaged for smooth film motion blur. Returns a JPEG when keep. */
export async function frame(keep) {
  const t = frameNo / 30, last = Math.max(1, Math.round(shot.sec * 30) - 1);
  for (let half = 0; half < 2; half++) {
    const at = t + half / 60;
    for (const [when, [code, down]] of Object.entries(shot.keys ?? {})) if (at >= +when && at < +when + 1 / 60) key(code, down);
    shot.frame?.(Math.min(1, frameNo / last), shot, at);
    step(1 / 60);
    if (!keep) continue;
    scene.render();
    ctx.globalAlpha = half ? 0.5 : 1;
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    ctx.globalAlpha = 1;
  }
  frameNo++;
  if (frameNo % 15 === 0) await yieldTask();
  if (!keep) return null;
  words(shot, t);
  return out.toDataURL("image/jpeg", 0.94);
}
