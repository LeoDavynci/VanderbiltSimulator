// Runs in the game page. Plays one shot of docs/promo-video.md at a time on a frozen clock: keys are sent as real key events,
// and a shot either sets its own camera or leaves the game's. tools/promo/record.mjs drives it.
const load = (p) => import(/* @vite-ignore */ p);
const [{ CONFIG }, { gridPoint }, { WARREN_ARCH }, { ENDS }, { HOOP_SITES }, { ringOf }, { K1_LOBBY, k1World }] = await Promise.all(
  ["/src/core/config.ts", "/shared/grid.ts", "/shared/warrenMooreFit.ts", "/src/modes/kick.ts", "/shared/basketballHoops.ts", "/src/sim/frisbeeCatch.ts", "/shared/k1Track.ts"].map(load));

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
    camera.position.set(...cam[0]);
    camera.setTarget(camera.position.clone().set(...cam[1]));
    camera.fov = ((cam[2] ?? 60) * Math.PI) / 180;
    camera.minZ = 0.3;
  }
};
const yieldTask = () => new Promise((r) => setTimeout(r, 0));
const run = async (sec) => { for (let i = 0; i < Math.round(sec * 30); i++) { step(1 / 30); if (i % 10 === 0) await yieldTask(); } };

const G = (x, z) => window.heightAt(x, z);
const P = (x, z, h) => [x, G(x, z) + h, z];
const ease = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

/** Glide: camera and target each travel between two points over the shot. */
const glide = (p0, p1, t0, t1, fov) => (u) => { cam = [lerp(p0, p1, ease(u)), lerp(t0, t1, ease(u)), fov]; };
/** Circle round (x, z): from angle a0 to a1 (degrees, 0 is north), radius r, height h, looking `look` m up. */
const orbit = (x, z, r, h, a0, a1, look = 8, fov) => (u) => {
  const a = ((a0 + (a1 - a0) * u) * Math.PI) / 180;
  cam = [[x + Math.sin(a) * r, G(x, z) + h, z + Math.cos(a) * r], P(x, z, look), fov];
};
/** A camera beside and behind the player, wherever they go. */
const follow = (back, side, up, fov = 58) => () => {
  const p = walker.pose, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  cam = [[p.x - s * back + c * side, p.y + up, p.z - c * back - s * side], [p.x + s * 2, p.y + 1, p.z + c * 2], fov];
};

const stand = (x, z, yaw = 0) => { walker.enabled = true; walker.placeAt(x, G(x, z) + 0.1, z, yaw); };

async function reset() {
  cam = null;
  for (const code of [...held]) key(code, false);
  mouse(false);
  const heli = sys("bring");
  if (heli.seat !== "none") heli.getOut(heli.cur);
  const meteors = sys("readyAt");
  if (meteors) { meteors.restore(); meteors.selected = false; }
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
/** The longest straight runs of street and walk, for the rides: [{x, z, yaw, len}]. */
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
const ride = (slot, model, n, side) => ({
  async setup() {
    await onRun("sidewalk", n);
    await run(0.5);
    tap(slot); await run(2.5);
    sys("swap").swap(model);
    await run(0.5);
    key("KeyW", true); await run(1);
  },
  frame: follow(4.2, side, 1.9),
});

// ---- interiors ----
/** Stand in an interior and find the longest clear line from the way in, to glide along. */
async function inside(id, height = 1.6, useSeats = true) {
  const room = window.buildingAccess.visit(id);
  if (!room) throw new Error("no interior " + id);
  walker.hideAvatar?.();
  await run(0.5);
  const s = room.spawn, from = [s.x, s.y + height, s.z];
  const probe = camera.getForwardRay(1).clone();
  const solid = (m) => m.isEnabled() && m.isVisible && /Interior|Hall/i.test(m.name);
  const reach = Array.from({ length: 48 }, (_, k) => {
    const yaw = (k / 48) * Math.PI * 2;
    probe.origin.set(...from); probe.direction.set(Math.sin(yaw), 0, Math.cos(yaw)); probe.length = 25;
    const hit = scene.pickWithRay(probe, solid);
    return hit?.hit ? hit.distance : 25;
  });
  // The open side of a room: the widest view (a fan of rays), not the longest slot between two walls.
  const fan = reach.map((_, k) => [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].reduce((n, d) => n + reach[(k + d + 48) % 48], 0));
  const widest = useSeats ? fan : reach;
  const k = widest.indexOf(Math.max(...widest));
  const seats = useSeats ? window.buildingAccess.room?.seats ?? [] : [];
  if (!seats.length) return { from, len: reach[k], yaw: (k / 48) * Math.PI * 2 };
  // Stand back from the busiest group of seats, as far as the room lets us, and look at it.
  const near = (a) => seats.filter((b) => Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 5);
  const group = seats.map(near).sort((a, b) => b.length - a.length)[0];
  const mid = ["x", "y", "z"].map((c) => group.reduce((n, q) => n + q[c], 0) / group.length);
  let best = { len: 0, yaw: 0 };
  for (let i = 0; i < 48; i++) {
    const yaw = (i / 48) * Math.PI * 2;
    probe.origin.set(mid[0], mid[1] + height - 0.3, mid[2]); probe.direction.set(Math.sin(yaw), 0, Math.cos(yaw)); probe.length = 12;
    const hit = scene.pickWithRay(probe, solid), len = Math.min(9, hit?.hit ? hit.distance - 0.4 : 9);
    if (len > best.len) best = { len, yaw };
  }
  const at = [mid[0] + Math.sin(best.yaw) * best.len, mid[1] + height, mid[2] + Math.cos(best.yaw) * best.len];
  return { from: at, len: best.len * 0.5, yaw: best.yaw + Math.PI };
}
const tour = (id, useSeats) => ({
  interior: true,
  async setup(shot) { shot.line = await inside(id, 1.6, useSeats); },
  frame(u, shot) {
    const { from, len, yaw } = shot.line, go = Math.min(6, len * 0.55) * ease(u), a = yaw - 0.25 + 0.5 * ease(u);
    const pos = [from[0] + Math.sin(yaw) * go, from[1], from[2] + Math.cos(yaw) * go];
    cam = [pos, [pos[0] + Math.sin(a) * 4, pos[1] - 0.7, pos[2] + Math.cos(a) * 4], 68];
  },
});

// ---- games ----
/** Hold the throw or shot button, then let go: `at` seconds into the shot. */
const pull = (t, at, hold) => { if (t >= at && t < at + 1 / 30) mouse(true); if (t >= at + hold && t < at + hold + 1 / 30) mouse(false); };

const lawn = () => ringOf(CONFIG.frisbeeCatch.lawns[0]);
const spike = () => CONFIG.sportSpots.spikeball.spots[0];
const hoop = () => HOOP_SITES.find((h) => h.place === "Recreation and Wellness Center");
const warren = () => { const [a, b] = WARREN_ARCH.u, w = (WARREN_ARCH.w[0] + WARREN_ARCH.w[1]) / 2; return { in: gridPoint(58.7, a - 22, w), a: gridPoint(58.7, a, w), b: gridPoint(58.7, b, w), out: gridPoint(58.7, b + 22, w) }; };

export const SHOTS = [
  // 1. Sunrise
  { id: "fog", sec: 5, hour: 7.3, weather: "fog", frame: glide([-260, 40, -330], [-200, 62, -240], [0, 10, 0], [0, 18, 0]) },
  { id: "kirkland", sec: 6, hour: 7.6, weather: "clear", caption: "Kirkland Hall", frame: orbit(-1, 1, 95, 30, 215, 265, 16) },
  { id: "walk-trees", sec: 5, hour: 7.8, weather: "clear",
    async setup() { const r = (await runs("sidewalk"))[5]; this.r = r; walker.hideAvatar?.(); stand(r.x, r.z, r.yaw); walker.hideAvatar?.(); },
    frame(u) { const r = this.r, at = (d, h) => P(r.x + Math.sin(r.yaw) * d, r.z + Math.cos(r.yaw) * d, h); cam = [at(4 + 18 * u, 2), at(30 + 18 * u, 2.2), 62]; } },
  { id: "title", sec: 6, hour: 8.2, weather: "clear", title: ["ONE DAY ON CAMPUS", "Vanderbilt Simulator"], frame: glide([-250, 110, -300], [-560, 300, -760], [60, 10, 40], [500, 20, 300], 62) },
  // 2. Morning: buildings, outside and in
  { id: "warren-arch", sec: 5, hour: 9.5, weather: "clear", caption: "Warren College",
    frame(u) { const w = warren(), p = lerp(w.in, w.out, u); cam = [P(p[0], p[1], 2.2), P(...lerp(w.a, w.out, Math.min(1, u + 0.4)), 2.4), 68]; } },
  { id: "warren-in", sec: 4, ...tour(CONFIG.residence.warren), hour: 9.6 },
  { id: "moore-in", sec: 4, ...tour(CONFIG.residence.moore, false), hour: 9.8, caption: "Moore College" },
  { id: "alumni-in", sec: 5, ...tour(CONFIG.alumniInterior.buildingId, false), hour: 10, caption: "Alumni Hall" },
  { id: "rothschild", sec: 3.5, hour: 10.2, weather: "clear", caption: "Rothschild College", frame: orbit(-349, -118, 130, 45, 40, 70, 14) },
  { id: "rothschild-in", sec: 3.5, ...tour(CONFIG.rothschildInterior.buildingId), hour: 10.3, caption: "Rothschild College" },
  { id: "fgh-in", sec: 5, ...tour("way/178414029"), hour: 10.5, caption: "Featheringill Hall" },
  { id: "ebi-in", sec: 2, ...tour(CONFIG.ebiInterior.buildingId), hour: 10.7, caption: "E. Bronson Ingram College" },
  { id: "kissam-in", sec: 2, ...tour(CONFIG.kissamInterior.buildingId), hour: 10.8, caption: "Kissam Center" },
  { id: "rand", sec: 4, hour: 11, weather: "clear", caption: "Rand Hall", frame: orbit(-21, -195, 90, 28, 130, 100, 8) },
  // 3. Midday: getting around
  { id: "walk", sec: 3, hour: 12.5, weather: "clear", caption: "Walk. Run. Jump.",
    async setup() { await onRun("sidewalk", 0); key("KeyW", true); key("ShiftLeft", true); await run(0.6); },
    frame: follow(3.6, 1.2, 1.8), keys: { 1.4: ["Space", true], 1.7: ["Space", false] } },
  { id: "bike", sec: 2.2, hour: 12.5, weather: "clear", caption: "Five bikes", ...ride("Digit2", "bike", 1, 1.6) },
  { id: "roadbike", sec: 1.8, hour: 12.5, weather: "clear", ...ride("Digit2", "roadBike", 11, 1.4) },
  { id: "mtb", sec: 1.8, hour: 12.6, weather: "clear", ...ride("Digit2", "mountainBike", 3, 2.4) },
  { id: "cruiser", sec: 1.8, hour: 12.6, weather: "clear", ...ride("Digit2", "cruiser", 4, -2.4) },
  { id: "bmx", sec: 2.4, hour: 12.7, weather: "clear", ...ride("Digit2", "bmx", 5, 2), keys: { 0.4: ["Space", true], 0.9: ["Space", false] } },
  { id: "scooter", sec: 1.8, hour: 12.7, weather: "clear", caption: "Four scooters", ...ride("Digit5", "scooter", 6, 1.6) },
  { id: "kick", sec: 1.8, hour: 12.8, weather: "clear", ...ride("Digit5", "kickScooter", 7, -1.8) },
  { id: "offroad", sec: 1.8, hour: 12.8, weather: "clear", ...ride("Digit5", "trailScooter", 8, 2.4) },
  { id: "onewheel", sec: 2.4, hour: 12.9, weather: "clear", ...ride("Digit5", "onewheel", 9, -2.4) },
  { id: "squirrel", sec: 3, hour: 13, weather: "clear", caption: "Be a squirrel",
    async setup() { await onRun("sidewalk", 10); await run(0.5); tap("Digit3"); await run(3); key("KeyW", true); key("ShiftLeft", true); await run(0.3); },
    frame: follow(1.5, 0.6, 0.55, 65) },
  { id: "car", sec: 4, hour: 13.2, weather: "clear", caption: "Drive",
    async setup() { await onRun("road", 1, 6); await run(1); tap("Digit4"); await run(3.5); key("KeyW", true); await run(1.5); },
    frame: follow(9, 0.6, 4) },
  { id: "heli", sec: 5, hour: 13.5, weather: "clear", caption: "Take the helicopter",
    async setup() { const x = -90, z = -70; stand(x, z, 0.8); await run(0.5); sys("bring").bring(x + 4, z + 4, 0.8); await run(1); tap("KeyE"); await run(2); key("Space", true); await run(1.2); key("KeyW", true); },
    frame: follow(16, 9, 5) },
  { id: "swing", sec: 5, hour: 14, weather: "clear", caption: "Swing across campus",
    async setup(shot) {
      // Try spots and aims beside the tall buildings until a web really catches.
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
      input.dy = 80; key("KeyW", true); mouse(true); // back toward level, so the game camera sees ahead
    },
    frame(u, shot, t) { if (Math.abs(t - 1.5) < 1 / 120) { mouse(false); tap("Space"); } if (Math.abs(t - 2) < 1 / 120) mouse(true); if (Math.abs(t - 3.6) < 1 / 120) { mouse(false); tap("Space"); } if (Math.abs(t - 4) < 1 / 120) mouse(true); } },
  // 4. Afternoon: play
  { id: "frisbee", sec: 6, hour: 16.5, weather: "clear", caption: "Frisbee",
    async setup() { const r = lawn(); stand(r.x, r.z, 0); await run(2); tap("KeyE"); await run(2.5); },
    frame(u, shot, t) { const c = CONFIG.frisbeeCatch.lawns[0]; pull(t, 0.5, 0.8); pull(t, 3.8, 0.7); void c; follow(6, 2.2, 2.8, 62)(); } },
  { id: "spikeball", sec: 4, hour: 16.6, weather: "clear", caption: "Spikeball",
    async setup() { const s = spike(); stand(s.x, s.z - 2.5, 0); await run(2); tap("KeyE"); await run(1.5); },
    frame(u, shot, t) { pull(t, 0.3, 0.4); if (t % 0.6 < 1 / 30) mouse(true); if (t % 0.6 >= 0.2 && t % 0.6 < 0.2 + 1 / 30) mouse(false); orbit(spike().x, spike().z, 7, 2.8, 200, 240, 1)(u); } },
  { id: "volleyball", sec: 4, hour: 16.7, weather: "clear", caption: "Volleyball",
    async setup() { const c = CONFIG.sportSpots.volleyball.courts[0]; stand(c.x, c.z, (c.yaw * Math.PI) / 180); await run(1); tap("KeyE"); await run(2); },
    frame(u, shot, t) { if (t % 0.7 < 1 / 30) mouse(true); if (t % 0.7 >= 0.3 && t % 0.7 < 0.3 + 1 / 30) mouse(false); follow(9, 5, 3.6, 55)(); } },
  { id: "discgolf", sec: 4, hour: 16.8, weather: "clear", caption: "Disc golf",
    async setup() { const v = CONFIG.discGolf.venues[0]; stand(v.x, v.z, 0); await run(1); tap("KeyE"); await run(2.5); const t = sys("showing")?.target; if (t) walker.placeAt(v.x, G(v.x, v.z), v.z, yawTo(v.x, v.z, t.x, t.z)); await run(0.5); },
    frame(u, shot, t) { pull(t, 0.4, 0.9); follow(4.5, 1.4, 2.2)(); } },
  { id: "fieldgoal", sec: 6, hour: 17, weather: "clear", caption: "Kick a field goal",
    async setup() { const { toWorld, goalYaw } = await load("/src/modes/kick.ts"); const at = toWorld(ENDS[0], { x: 0, z: -CONFIG.fieldGoal.haloM }); stand(at.x, at.z, goalYaw(ENDS[0])); await run(1); tap("KeyE"); await run(3); },
    keys: { 0.3: ["KeyE", true], 0.4: ["KeyE", false], 1.6: ["KeyE", true], 1.7: ["KeyE", false] } },
  { id: "basketball", sec: 4, hour: 17.1, weather: "clear", caption: "Shoot hoops",
    async setup() { const h = hoop(); stand(h.x + Math.sin(h.yaw) * 6, h.z + Math.cos(h.yaw) * 6, h.yaw + Math.PI); await run(1); tap("KeyE"); await run(1.5); },
    frame(u, shot, t) { pull(t, 0.5, 0.9); follow(3.6, 1.8, 2, 60)(); } },
  { id: "memorial", sec: 6, hour: 17.2, interior: true, caption: "Memorial Gym",
    async setup(shot) {
      window.buildingAccess.visit("way/544597209"); walker.hideAvatar?.(); await run(1.5);
      const [p, q] = HOOP_SITES.filter((h) => h.place === "Memorial Gymnasium"), y = p.indoor.y;
      shot.court = { mid: [(p.x + q.x) / 2, y, (p.z + q.z) / 2], end: [p.x, y, p.z] };
    },
    frame(u, shot) {
      const { mid, end } = shot.court, dx = end[0] - mid[0], dz = end[2] - mid[2], side = -0.5 + u;
      cam = [[mid[0] + dx * 1.45 - dz * side, mid[1] + 7, mid[2] + dz * 1.45 + dx * side], [mid[0], mid[1] + 1.5, mid[2]], 72];
    } },
  { id: "k1", sec: 3, hour: 17.3, interior: true, caption: "Race at K1 Speed", ...tour(CONFIG.kartRace.buildingId) },
  { id: "k1-race", sec: 7, hour: 17.3, interior: true,
    async setup() {
      window.buildingAccess.visit(CONFIG.kartRace.buildingId);
      await run(1);
      const d = k1World(K1_LOBBY.desk), room = walker.pose;
      walker.placeAt(d.x, room.y, d.z, 0); await run(0.5); tap("KeyE"); await run(0.5); tap("Digit2");
      const kart = sys("desk");
      console.log("director k1", JSON.stringify(kart.state?.next), kart.state?.phase);
      for (let i = 0; i < 90 && kart.state?.phase !== "race"; i++) await run(0.5);
      console.log("director k1 then", kart.state?.phase, !!kart.drive, kart.inHall);
      key("KeyW", true); await run(0.5);
    } },
  // 5. Golden hour: life on campus
  { id: "students", sec: 5, hour: 17.5, weather: "clear", caption: "Meet people",
    async setup(shot) {
      stand(-21, -230, 0); walker.hideAvatar?.(); await run(6);
      const live = game.systems.find((x) => x?.st && x?.furnitureSeats).st.filter((q) => q.live && q.ko < 0);
      const best = live.map((a) => live.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 9)).sort((a, b) => b.length - a.length)[0];
      shot.group = [best.reduce((n, q) => n + q.x, 0) / best.length, best.reduce((n, q) => n + q.z, 0) / best.length];
      walker.placeAt(shot.group[0], G(...shot.group) - 30, shot.group[1], 0); walker.enabled = false; // out of the picture, the crowd stays round it
      const [x, z] = shot.group, ray = camera.getForwardRay(1).clone();
      const clear = (deg) => { const a = (deg * Math.PI) / 180; ray.origin.set(x, G(x, z) + 1.4, z); ray.direction.set(Math.sin(a), 0.1, Math.cos(a)); ray.length = 10; const hit = scene.pickWithRay(ray, (m) => m.isEnabled() && m.isVisible); return hit?.hit ? hit.distance : 10; };
      const sides = Array.from({ length: 24 }, (_, i) => i * 15);
      const open = sides.map((d) => clear(d - 20) + clear(d) + clear(d + 20));
      shot.side = sides[open.indexOf(Math.max(...open))];
    },
    frame(u, shot) { orbit(shot.group[0], shot.group[1], 8, 2.4, shot.side - 15, shot.side + 15, 1.1, 55)(u); } },
  { id: "emotes", sec: 5, hour: 18.8, weather: "clear", caption: "Make yourself at home",
    async setup() { const r = lawn(); stand(r.x + 20, r.z + 8, Math.PI); await run(1); },
    frame(u, shot, t) { if (t === 0) walker.playEmote("dance"); if (Math.abs(t - 2.5) < 1 / 120) walker.playEmote("cheer"); const p = walker.pose; orbit(p.x, p.z, 3.6, 1.7, 150, 215, 1)(u); } },
  // 6. Night and snow
  { id: "lights", sec: 6, hour: 19.6, weather: "clear", frame: glide([-200, 45, -150], [-60, 32, -70], [0, 8, 0], [40, 8, 40], 62) },
  { id: "snow", sec: 6, hour: 20.5, weather: "snow", caption: "Then it snows",
    async setup(shot) { const t = scene.meshes.find((m) => /christmas/i.test(m.name)); t.computeWorldMatrix(true); shot.tree = t.getBoundingInfo().boundingBox.centerWorld; },
    frame(u, shot) { orbit(shot.tree.x, shot.tree.z, 34, 24, 200, 255, 5)(u); } },
  { id: "snowfight", sec: 5, hour: 20.6, weather: "snow", caption: "Snowball fight",
    async setup() { const r = lawn(); stand(r.x, r.z, 0); await run(2); tap("KeyH"); await run(3); },
    frame(u, shot, t) { if (t % 0.8 < 1 / 30) tap("KeyF"); follow(7, 2.4, 3.6)(); } },
  { id: "meteor", sec: 4, hour: 19, weather: "clear", caption: "Or call down a meteor",
    async setup() { const r = lawn(); stand(r.x, r.z, 0); await run(1); tap("Digit8"); await run(0.5); },
    frame(u, shot, t) { const p = walker.pose; if (t === 0) { walker.camera.setTarget(walker.camera.position.clone().set(p.x, p.y, p.z + 45)); sys("readyAt").drop(); } cam = [[p.x - 3, p.y + 3, p.z - 8], [p.x, p.y + 5, p.z + 30], 62]; } },
  { id: "goodnight", sec: 9, hour: 20.8, weather: "clear", title: ["COME PLAY", "One day on campus"], frame: glide([-100, 60, -130], [-650, 380, -850], [0, 10, 0], [500, 20, 300], 62) },
];

// The game's own font, as its menus use it: heavy capitals for titles. Canvas text does not fetch a web font by itself.
await Promise.all(["600 44px Barlow", "900 52px Barlow"].map((f) => document.fonts.load(f)));
const out = document.createElement("canvas");
out.width = 1920; out.height = 1080;
const ctx = out.getContext("2d");

function words(shot, t) {
  const fade = Math.max(0, Math.min(1, t * 3, (shot.sec - t) * 3));
  ctx.globalAlpha = fade;
  ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.75)"; ctx.shadowBlur = 14;
  if (shot.title) {
    ctx.textAlign = "center";
    ctx.font = "900 118px Barlow"; ctx.fillText(shot.title[0].toUpperCase(), 960, 250);
    ctx.font = "600 44px Barlow"; ctx.fillText(shot.title[1], 960, 328);
  } else if (shot.caption) {
    ctx.textAlign = "left";
    ctx.font = "900 52px Barlow"; ctx.fillText(shot.caption.toUpperCase(), 64, 1016);
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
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
  frameNo = 0;
  shot.frame?.(0, shot, 0);
  await run(shot.interior ? 0.5 : 2);
}

/** One video frame: two half steps drawn and averaged, which is the motion blur. Returns a JPEG when keep. */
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
  return out.toDataURL("image/jpeg", 0.93);
}
