// npx tsx tests/e2e/stevensonWalk.ts
// Walks the real player (keyboard, collisions, E prompts, lifts) around and through the Chemistry lobby of Stevenson.
// STAGES=outside,doors,... runs a part of it. WALK_TRACE=1 prints every sample. Screenshots go to tests/e2e/out/stv-walk-*.png.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { STV_SPIRAL } from "../../shared/fitStevenson";
import { gridPoint, toGrid } from "../../shared/grid";
import { toUw, type PlanPoint, type Uw } from "../../shared/interiorPlan";
import { FEATHERINGILL_INTERIOR } from "../../shared/interiors/featheringill";
import { STEVENSON_INTERIOR as plan } from "../../shared/interiors/stevenson";
import { CONFIG } from "../../src/core/config";
import type { Walker } from "../../src/player/walker";
import type { InteriorElevator } from "../../src/world/interiorParts";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import { openGame } from "./openGame";

interface Spot { x: number; y: number; z: number; yaw: number }
interface Hooks {
  walker: Pick<Walker, "placeAt" | "pose" | "setFirstPerson" | "camera"> & { yaw: number; pitch: number };
  buildingAccess: {
    doors: readonly BuildingEntrance[]; currentBuilding: string | null; prompt: string; leave(): void;
    room?: { exits: BuildingEntrance[]; elevators: InteriorElevator[]; doors: { stop: InteriorElevator; open: number }[] };
    lift?: { inside: boolean; ride?: object };
    tintedMaterial: { alpha: number; emissiveColor: { asArray(): number[] } };
  };
  game: { systems: { hour?: number }[] };
  route?: { left: [number, number][]; samples: Spot[]; done: boolean };
}
interface Sample { u: number; w: number; y: number }
interface Walk { path: Sample[]; end: Sample; arrived: boolean }

const OUT = "tests/e2e/out", GRID = plan.grid, ID = plan.buildingId, GALLERY = plan.floors[1]!.y;
const DATUM_DOOR = 1.76; // height of the Chemistry doors over the complex datum
const ONLY = process.env.STAGES?.split(",");
mkdirSync(OUT, { recursive: true });
const at = (x: number, y: number): Uw => toUw(plan.frame, [x, y]);
const say = (text: string): void => console.log(`[${(performance.now() / 1000).toFixed(1)}s] ${text}`);

const { page, close, errors } = await openGame();
const logs: string[] = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(`${m.type()}: ${m.text()}`); });
page.setDefaultTimeout(12_000);
await page.routeWebSocket(/room=(?!lobby)/, (socket) => { socket.onMessage(() => {}); });

const pose = (): Promise<Spot> => page.evaluate(() => (window as unknown as Hooks).walker.pose);
const shot = async (name: string): Promise<void> => { await page.screenshot({ path: `${OUT}/stv-walk-${name}.png` }); };
const building = (): Promise<string | null> => page.evaluate(() => (window as unknown as Hooks).buildingAccess.currentBuilding);
const prompt = (text: string): Promise<unknown> => page.waitForFunction((t) => (window as unknown as Hooks).buildingAccess.prompt === t, text);
const turnOf = (from: Uw, to: Uw): number => {
  const [x, z] = gridPoint(GRID, ...from), [a, b] = gridPoint(GRID, ...to);
  return Math.atan2(a - x, b - z);
};

async function place(p: Uw, y: number, toward: Uw): Promise<void> {
  const [x, z] = gridPoint(GRID, ...p);
  await page.evaluate(({ x, y, z, yaw }) => (window as unknown as Hooks).walker.placeAt(x, y, z, yaw), { x, y, z, yaw: turnOf(p, toward) });
  await page.waitForTimeout(400);
}

/** Look toward a point without moving, let the camera settle, and take a picture. */
async function look(name: string, toward: Uw): Promise<void> {
  const p = await pose(), yaw = turnOf(toGrid(GRID, p.x, p.z), toward);
  await page.evaluate((yaw) => { (window as unknown as Hooks).walker.yaw = yaw; }, yaw);
  await page.waitForTimeout(700);
  await shot(name);
}

/** Hold W (and any extra keys) and steer along the route every frame, from wherever the player stands. */
async function follow(name: string, route: readonly Uw[], base: number, seconds: number, keys: string[] = []): Promise<Walk> {
  const points = route.map((p) => gridPoint(GRID, ...p));
  await page.evaluate((points) => {
    const g = window as unknown as Hooks, state = { left: points, samples: [] as Spot[], done: false };
    g.route = state;
    const tick = (): void => {
      if (g.route !== state || state.done) return;
      const p = g.walker.pose;
      state.samples.push(p);
      const far = (q: [number, number]): number => Math.hypot(q[0] - p.x, q[1] - p.z);
      while (state.left.length && far(state.left[0]!) < 0.25) state.left.shift();
      if (!state.left.length) { state.done = true; return; }
      g.walker.yaw = Math.atan2(state.left[0]![0] - p.x, state.left[0]![1] - p.z);
      requestAnimationFrame(tick);
    };
    tick();
  }, points);
  for (const k of ["w", ...keys]) await page.keyboard.down(k);
  const arrived = await page.waitForFunction(() => (window as unknown as Hooks).route?.done, undefined, { timeout: seconds * 1000 }).then(() => true, () => false);
  for (const k of ["w", ...keys]) await page.keyboard.up(k);
  const samples = await page.evaluate(() => { const g = window as unknown as Hooks, r = g.route!; r.done = true; return r.samples; });
  samples.push(await pose());
  const path = samples.map((s): Sample => { const [u, w] = toGrid(GRID, s.x, s.z); return { u, w, y: s.y - base }; });
  const end = path.at(-1)!, ys = path.map((s) => s.y), jumps = ys.slice(1).map((y, i) => y - ys[i]!);
  say(`${name}: ${arrived ? "arrived" : "stopped"} at u ${end.u.toFixed(2)} w ${end.w.toFixed(2)} y ${end.y.toFixed(2)}, y ${Math.min(...ys).toFixed(2)} to ${Math.max(...ys).toFixed(2)}, `
    + `step up ${Math.max(0, ...jumps).toFixed(2)} down ${Math.min(0, ...jumps).toFixed(2)}, ${path.length} frames`);
  if (process.env.WALK_TRACE) console.log(path.filter((_, i) => i % 15 === 0).map((p) => `${p.u.toFixed(2)},${p.w.toFixed(2)},${p.y.toFixed(2)}`).join(" "));
  return { path, end, arrived };
}

const span = (path: readonly Sample[], of: "u" | "w" | "y"): [number, number] => [Math.min(...path.map((p) => p[of])), Math.max(...path.map((p) => p[of]))];
const near = (p: Uw, u: number, w: number): number => Math.hypot(p[0] - u, p[1] - w);
const inside = plan.elevation;

/** Press E at the prompt and wait until the player has gone through and stands still. */
async function useDoor(text: string, to: string | null): Promise<{ u: number; w: number; y: number; yaw: number }> {
  await prompt(text);
  await page.keyboard.press("e");
  await page.waitForFunction((to) => (window as unknown as Hooks).buildingAccess.currentBuilding === to, to);
  await page.waitForTimeout(1200);
  const p = await pose(), [u, w] = toGrid(GRID, p.x, p.z);
  return { u, w, y: p.y, yaw: p.yaw };
}
/** How far the player looks away from a grid direction, in degrees. */
const offBy = (yaw: number, to: Uw): number => {
  const d = yaw - turnOf([0, 0], to);
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180 / Math.PI;
};
const DOORS = { rock: { outside: [-366.1, 137] as Uw, exit: "Exit: Rock garden doors" }, plaza: { outside: [-362.4, 137] as Uw, exit: "Exit: West plaza doors" }, east: { outside: [-362.35, 153.3] as Uw, exit: "Exit: East courtyard doors" } };

let datum = 0;
const failures: string[] = [];
const run = async (name: string, stage: () => Promise<void>): Promise<void> => {
  if (ONLY && !ONLY.includes(name)) return;
  say(`stage ${name}`);
  try {
    await stage();
  } catch (e) {
    // Later stages place the player themselves, so one failure does not hide the rest.
    failures.push(`${name}: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`);
    say(`FAILED ${failures.at(-1)}`);
    await shot(`failed-${name}`);
    if (await building()) await leave();
  }
};
const leave = (): Promise<void> => page.evaluate(() => (window as unknown as Hooks).buildingAccess.leave());
const enterWest = async (): Promise<void> => {
  if (await building() === ID) return;
  await place([-362.4, 135.9], datum + DATUM_DOOR, [-362.4, 137]);
  await useDoor("Enter Chemistry Building", ID);
};

try {
  say("player loaded");
  // Stand in the court until the chunk with the fitted doors is in.
  await place([-362, 128], 12, [-362, 137]);
  await page.waitForFunction((id) => (window as unknown as Hooks).buildingAccess.doors.filter((d) => d.building === id && d.name === "Chemistry Building").length === 3, ID, { timeout: 30_000 });
  datum = await page.evaluate((id) => (window as unknown as Hooks).buildingAccess.doors.find((d) => d.building === id && d.name === "Chemistry Building")!.y, ID) - DATUM_DOOR;
  await page.evaluate(() => { // noon, for the pictures
    const clock = (window as unknown as Hooks).game.systems.find((s) => Object.hasOwn(s, "hour"));
    if (clock) clock.hour = 12;
  });
  await page.waitForTimeout(2500);
  say(`complex datum ${datum.toFixed(3)}`);

  await run("spiral", async () => {
    const { u, w, from, sweep, top, foot, inner, outer } = STV_SPIRAL;
    const radius = (inner + outer) / 2, n = Math.ceil(Math.abs(sweep) / 12);
    const arc = Array.from({ length: n + 1 }, (_, i): Uw => {
      const a = (from + sweep * i / n) * Math.PI / 180;
      return [u + radius * Math.cos(a), w + radius * Math.sin(a)];
    });
    const route: Uw[] = [[u, 161], [-351.25, 166], ...arc, [-351.1, 171.15], [-351.1, 173], [-351.1, 184]];
    await place(route[0]!, datum + top + 0.1, route[1]!);
    const down = await follow("library bridge to the underpass", route.slice(1), datum, 75);
    assert.ok(down.arrived && Math.abs(down.end.y - foot) < 0.3, "walks out beneath Molecular Biology");
    assert.ok(down.path.slice(1).every((p, i) => down.path[i]!.y - p.y < CONFIG.student.stepHeight), "no drops between treads");
    await look("spiral", [u, w]);
    const up = await follow("underpass to the library bridge", route.slice(0, -1).reverse(), datum, 75);
    assert.ok(up.arrived && Math.abs(up.end.y - top) < 0.1, "reaches the bridge from the lower lawn");
  });

  await run("outside", async () => {
    await place([-349, 112.4], datum + 2, [-356, 114.5]);
    await shot("plaza");
    const walk = await follow("plaza to the west doors", [[-356, 114.5], [-362.5, 117.5], [-363.5, 124], [-363.5, 131], [-362.4, 135.9]], datum, 40);
    assert.ok(walk.arrived, "the walk from the plaza to the west doors is open");
    const court = walk.path.filter((p) => p.w > 118.6);
    assert.ok(span(court, "y")[1] < 1.95 && span(court, "y")[0] > 1.2, "stays on the paving in the pocket court");
    await shot("west-doors");
    // Along the lip of the rock bed, then across the court from its open side.
    await place([-364.5, 119], datum + 1.7, [-364.8, 126]);
    const lip = await follow("beside the rock bed", [[-365.1, 124], [-365.1, 128], [-366.1, 132], [-366.1, 135.9]], datum, 20);
    assert.ok(lip.arrived && span(lip.path, "y")[1] < 1.95, "the bed does not spill onto the walk");
    await look("rock-bed", [-370, 125]);
    await place([-363.5, 124], datum + 1.7, [-370, 126]);
    const bed = await follow("into the rock bed", [[-371.5, 126]], datum, 8);
    say(`  the bed takes the player to u ${bed.end.u.toFixed(2)}, y ${bed.end.y.toFixed(2)}`);
    await shot("rock-bed-in");
    for (const u of [-349.3, -351.7]) {
      await place([u, 115], datum + 1.8, [u, 120]);
      assert.ok((await follow(`Lecture Hall door ${u}`, [[u, 119.75]], datum, 10)).arrived, "the Lecture Hall doors can be reached");
      await prompt("Interior coming soon");
      await page.keyboard.press("e");
      await page.waitForTimeout(900);
      assert.equal(await building(), null, "the Lecture Hall does not lead into Chemistry");
    }
    await shot("lecture-hall");
  });

  await run("doors", async () => {
    for (const door of [DOORS.rock, DOORS.plaza]) {
      await place([door.outside[0], 134.5], datum + 1.8, door.outside);
      assert.ok((await follow(`to the west door at ${door.outside[0]}`, [[door.outside[0], 136]], datum, 8)).arrived);
      const p = await useDoor("Enter Chemistry Building", ID);
      say(`  inside at u ${p.u.toFixed(2)} w ${p.w.toFixed(2)} y ${(p.y - inside).toFixed(2)}, facing ${offBy(p.yaw, [0, 1]).toFixed(0)} degrees off east`);
      assert.ok(Math.abs(p.u - door.outside[0]) < 0.3 && p.w > 137.3 && p.w < 139 && Math.abs(p.y - inside) < 0.1, "stands just inside the same door");
      assert.ok(offBy(p.yaw, [0, 1]) < 5, "faces into the lobby");
      await shot(`in-${door === DOORS.rock ? "rock" : "plaza"}`);
      const out = await useDoor(door.exit, null);
      assert.ok(near(door.outside, out.u, out.w) < 1.6 && offBy(out.yaw, [0, -1]) < 5, "leaves by the same door, facing out");
    }
  });

  await run("through", async () => {
    await enterWest();
    const hall = await follow("runner to the east doors", [at(1010, 400), at(1010, 1000), at(1015, 1560)], inside, 20);
    assert.ok(hall.arrived && span(hall.path, "y")[1] < 0.15, "the runner is clear and level");
    await shot("in-east-doors");
    const out = await useDoor(DOORS.east.exit, null);
    say(`  out at u ${out.u.toFixed(2)} w ${out.w.toFixed(2)} y ${(out.y - datum).toFixed(2)}`);
    assert.ok(near(DOORS.east.outside, out.u, out.w) < 1.6 && out.w > 153.3, "comes out at the east door");
    assert.ok(offBy(out.yaw, [0, 1]) < 5, "faces the court");
    await shot("east-out");
    await place([-362.35, 156.5], datum + 1.7, DOORS.east.outside);
    assert.ok((await follow("back to the east door", [[-362.35, 154.3]], datum, 8)).arrived);
    const back = await useDoor("Enter Chemistry Building", ID);
    assert.ok(back.w > 151 && back.w < 153.2 && Math.abs(back.u + 362.35) < 0.3 && offBy(back.yaw, [0, -1]) < 5, "enters by the east door, facing west");
    await shot("in-from-east");
    const west = await follow("runner back, round the lifts to the rock garden doors", [at(1010, 1000), at(1010, 560), at(780, 470), at(700, 260), at(640, 70)], inside, 24);
    assert.ok(west.arrived);
    const rock = await useDoor(DOORS.rock.exit, null);
    assert.ok(near(DOORS.rock.outside, rock.u, rock.w) < 1.6, "leaves by the west door it stood at");
  });

  const UP: Uw[] = [at(760, 311), at(600, 311), at(240, 311), at(88, 300), at(92, 190), at(200, 146), at(540, 92), at(640, 80), at(948, 66), at(975, 150), at(1000, 310), at(1020, 480)];
  await run("stair", async () => {
    await enterWest();
    await place(at(860, 311), inside + 0.05, at(700, 311));
    await shot("stair-foot");
    const first = await follow("stair to the first landing", UP.slice(0, 5), inside, 20);
    assert.ok(first.arrived && Math.abs(first.end.y - 2.53) < 0.08, "reaches the first landing");
    await look("stair-landing", at(600, 80));
    const second = await follow("stair to the bay", UP.slice(5, 8), inside, 20);
    assert.ok(second.arrived && Math.abs(second.end.y - 4.76) < 0.08, "reaches the bay landing");
    await look("stair-bay", at(800, -200));
    const nook = await follow("round the bay", [at(700, -90), at(1000, -120), at(1130, -120), at(948, 66)], inside, 20);
    assert.ok(nook.arrived && span(nook.path, "y")[0] > 4.6, "the bay floor holds");
    const third = await follow("stair to level 5", UP.slice(9), inside, 14);
    assert.ok(third.arrived && Math.abs(third.end.y - GALLERY) < 0.08, "reaches the gallery");
    const gallery = await follow("along the gallery and to the upper lift lobby", [at(300, 560), at(60, 560), at(300, 470), at(860, 470), at(1090, 620), at(1090, 1300), at(1090, 620), at(1020, 480)], inside, 50);
    assert.ok(gallery.arrived && span(gallery.path, "y")[0] > GALLERY - 0.1, "the gallery floor holds");
    await look("gallery", at(400, 0));
    const down = await follow("the whole stair down", [...UP].reverse(), inside, 40);
    assert.ok(down.arrived && Math.abs(down.end.y) < 0.08, "comes back down to the lobby");
    assert.ok(down.path.slice(1).every((p, i) => p.y > down.path[i]!.y - 0.25), "never falls on the way down");
    const sprint = await follow("the whole stair up at a sprint", UP, inside, 25, ["Shift"]);
    assert.ok(sprint.arrived && Math.abs(sprint.end.y - GALLERY) < 0.08, "sprints up the stair");
    const dash = await follow("the whole stair down at a sprint", [...UP].reverse(), inside, 25, ["Shift"]);
    assert.ok(dash.arrived && Math.abs(dash.end.y) < 0.08, "sprints down the stair");
  });

  await run("camera", async () => {
    await enterWest();
    // Face away from the gallery edge, 60 cm inside it. The camera should
    // clear the rail until looking up brings the back ray below the handrail.
    await place(at(500, 469), inside + GALLERY, at(500, 600));
    const distance = async (degrees: number): Promise<number> => {
      await page.evaluate((pitch) => {
        const { walker } = window as unknown as Hooks;
        walker.setFirstPerson(false, true);
        walker.pitch = pitch;
      }, degrees * Math.PI / 180);
      await page.waitForTimeout(700);
      const d = await page.evaluate(() => {
        const { walker } = window as unknown as Hooks;
        const { x, z, yaw } = walker.pose, camera = walker.camera.position;
        return ((x - camera.x) * Math.sin(yaw) + (z - camera.z) * Math.cos(yaw)) / Math.cos(walker.pitch);
      });
      say(`gallery camera at ${degrees} degrees: ${d.toFixed(2)} m`);
      return d;
    };
    for (const pitch of [0, -10]) {
      assert.ok(Math.abs(await distance(pitch) - CONFIG.camera.distance.indoor) < 0.1, "camera clears the space above the handrail");
    }
    await shot("gallery-camera");
    assert.ok(await distance(55) < 1, "the handrail still stops the camera");
  });

  await run("rails", async () => {
    await enterWest();
    const mid = (a: number, from: number, to: number, y0: number, y1: number): number => y0 + (a - from) / (to - from) * (y1 - y0);
    const pushes: [string, PlanPoint, number, PlanPoint][] = [
      ["first flight, hall side", [420, 311], mid(420, 685, 168, 0, 2.53), [420, 520]],
      ["first flight, glass side", [420, 311], mid(420, 685, 168, 0, 2.53), [420, 60]],
      ["first landing to the glass", [88, 250], 2.53, [88, -100]], ["first landing to the south wall", [88, 250], 2.53, [-100, 250]], ["first landing to the hall", [88, 300], 2.53, [88, 520]],
      ["second flight, hall side", [360, 118], mid(360, 152, 567, 2.53, 4.76), [390, 330]], ["second flight, glass side", [360, 118], mid(360, 152, 567, 2.53, 4.76), [335, -60]],
      ["bay landing to the hall", [740, 80], 4.76, [750, 300]], ["bay landing past the third flight", [1010, 60], 4.76, [1190, 160]], ["bay landing, south end", [480, -60], 4.76, [300, -60]],
      ["bay glass", [800, -100], 4.76, [800, -400]],
      ["third flight, south side", [985, 220], mid(220, 115, 326, 4.76, GALLERY), [780, 260]], ["third flight, north side", [985, 220], mid(220, 115, 326, 4.76, GALLERY), [1190, 200]],
      ["gallery rail", [500, 500], GALLERY, [500, 200]], ["gallery rail by the stair head", [1000, 380], GALLERY, [820, 370]], ["gallery rail north of the stair", [1150, 420], GALLERY, [1150, 180]],
      ["corridor sill", [1330, 200], GALLERY, [1100, 200]], ["foot of the stair from the hall", [600, 470], 0, [600, 250]],
    ];
    for (const keys of [[], ["Shift"]]) for (const [name, from, y, to] of pushes) {
      await place(at(...from), inside + y + 0.12, at(...to));
      const r = await follow(`push: ${name}${keys.length ? " (sprint)" : ""}`, [at(...to)], inside, 2.5, keys);
      if (r.arrived || span(r.path, "y")[0] < y - 1) failures.push(`${name} let the player through, to height ${r.end.y.toFixed(2)}`);
      if (!keys.length && ["second flight, hall side", "gallery rail", "bay glass"].includes(name)) await shot(`push-${name.replace(/\W+/g, "-")}`);
    }
    // Under the upper flights, beside the glass.
    await place(at(700, 200), inside + 0.05, at(420, 160));
    const under = await follow("under the second flight", [at(420, 150), at(345, 150), at(420, 60), at(700, 90), at(985, 220), at(1010, 420)], inside, 20);
    assert.ok(under.arrived && span(under.path, "y")[1] < 0.15, "there is room to walk under the stair");
    await place(at(480, 150), inside + 0.05, at(300, 330));
    await look("under-stair", at(300, 330));
  });

  await run("lifts", async () => {
    await enterWest();
    const cars = plan.elevators!.map((e) => e.car);
    for (const car of cars) for (const [from, to] of [["3", "5"], ["5", "3"]] as const) {
      const lift = await page.evaluate(({ car, from }) => {
        const e = (window as unknown as Hooks).buildingAccess.room!.elevators.find((e) => e.car === car && e.floor === from)!;
        return { x: e.x, y: e.y, z: e.z, nx: e.nx, nz: e.nz, cabin: { x: e.cabin.x, z: e.cabin.z } };
      }, { car, from });
      const uw = (step: number): Uw => toGrid(GRID, lift.x + lift.nx * step, lift.z + lift.nz * step);
      const depth = CONFIG.elevator.depth / 2, cabin = toGrid(GRID, lift.cabin.x - lift.nx * depth, lift.cabin.z - lift.nz * depth);
      await place(uw(2), lift.y + 0.05, uw(0));
      assert.ok((await follow(`lift ${car} on ${from}: to the doors`, [uw(1)], inside, 5)).arrived);
      await prompt("Call elevator");
      await page.keyboard.press("e");
      await page.waitForFunction(({ car, from }) => (window as unknown as Hooks).buildingAccess.room!.doors.find((d) => d.stop.car === car && d.stop.floor === from)!.open === 1, { car, from });
      if (car === cars[0]) await shot(`lift-open-${from}`);
      assert.ok((await follow(`lift ${car} on ${from}: step in`, [cabin], inside, 6)).arrived, "the open lift can be entered");
      await page.waitForFunction(() => (window as unknown as Hooks).buildingAccess.lift?.inside === true);
      await page.keyboard.press(to);
      await page.waitForFunction(({ car, to }) => {
        const a = (window as unknown as Hooks).buildingAccess;
        return !a.lift?.ride && a.room!.doors.find((d) => d.stop.car === car && d.stop.floor === to)!.open === 1;
      }, { car, to });
      if (car === cars[1]) await shot(`lift-car-${to}`);
      const height = plan.floors.find((f) => f.id === to)!.y;
      const out = await follow(`lift ${car}: step out on ${to}`, [uw(1.8)], inside, 6);
      assert.ok(out.arrived && Math.abs(out.end.y - height) < 0.08, `arrives on level ${to}`);
      if (car === cars[0]) await shot(`lift-out-${to}`);
    }
  });

  await run("court", async () => {
    if (await building()) await leave();
    await place([-362.35, 154.4], datum + 1.8, [-362.3, 160]);
    await shot("court");
    const walk = await follow("east door to the MRB steps", [[-362.2, 158.5], [-363, 163], [-364.8, 168.5], [-368.5, 173.5], [-374, 178.6], [-381, 182.5]], datum, 45);
    assert.ok(walk.arrived && span(walk.path, "y")[0] > 1.2 && span(walk.path, "y")[1] < 1.85, "the terrace is clear and level");
    await look("mrb-steps", [-381.2, 189]);
    const up = await follow("up the MRB steps", [[-381.2, 184.4], [-381.2, 188.7]], datum, 12);
    assert.ok(up.arrived && Math.abs(up.end.y - 3.35) < 0.15, "gets to the top of the MRB steps");
    await look("mrb-top", [-362, 156]);
    assert.ok((await follow("back to Chemistry", [[-381.2, 183], [-374, 178.6], [-368.5, 173.5], [-364.8, 168.5], [-363, 163], [-362.35, 154.6]], datum, 45)).arrived);
    await look("east-face", [-364, 153]);
  });

  await run("others", async () => {
    if (await building()) await leave();
    await place([-325.6, 148.4], datum + 1.8, [-328.4, 148.4]);
    assert.ok((await follow("north stair door", [[-327.3, 148.4]], datum, 6)).arrived);
    await prompt("Interior coming soon");
    await page.keyboard.press("e");
    await page.waitForTimeout(900);
    assert.equal(await building(), null, "the north stair stays shut");
    await shot("north-stair");

    const tint = (): Promise<{ alpha: number; color: number[] }> => page.evaluate(() => {
      const m = (window as unknown as Hooks).buildingAccess.tintedMaterial;
      return { alpha: m.alpha, color: m.emissiveColor.asArray() };
    });
    await enterWest();
    const own = await tint();
    assert.equal(own.alpha, plan.glass!.alpha);
    await place(at(1010, 90), inside + 0.05, at(1010, 0));
    await useDoor(DOORS.plaza.exit, null);

    /** Stream another building, walk up to one of its doors and go in. */
    const visit = async (id: string, x: number, z: number, name?: string): Promise<BuildingEntrance> => {
      await page.evaluate(({ x, z }) => (window as unknown as Hooks).walker.placeAt(x, 12, z, 0), { x, z });
      await page.waitForFunction(({ id, name }) => (window as unknown as Hooks).buildingAccess.doors.some((d) => d.building === id && (!name || d.name === name)), { id, name }, { timeout: 30_000 });
      const door = await page.evaluate(({ id, name, step }) => {
        const { walker, buildingAccess } = window as unknown as Hooks;
        const d = buildingAccess.doors.find((d) => d.building === id && (!name || d.name === name))!;
        walker.placeAt(d.x + step * d.nx, d.y, d.z + step * d.nz, Math.atan2(-d.nx, -d.nz));
        return d;
      }, { id, name, step: CONFIG.entrances.interaction.arriveStep });
      await prompt(`Enter ${door.name ?? "building"}`);
      await page.keyboard.press("e");
      await page.waitForFunction((id) => (window as unknown as Hooks).buildingAccess.currentBuilding === id, id);
      await page.waitForTimeout(1200);
      return door;
    };
    const f = FEATHERINGILL_INTERIOR, [fx, fz] = gridPoint(f.grid, ...toUw(f.frame, [f.frame.px[0], f.frame.px[1]]));
    await visit(f.buildingId, fx, fz);
    const blue = await tint();
    say(`glass: Stevenson ${JSON.stringify(own)}, Featheringill after it ${JSON.stringify(blue)}`);
    assert.deepEqual(blue, { alpha: CONFIG.planInterior.windowAlpha, color: [...CONFIG.planInterior.windowTint] });
    await shot("featheringill");
  });

  if (logs.length) say(`console: ${[...new Set(logs)].slice(0, 12).join(" | ")}`);
  assert.deepEqual([...failures, ...errors], []);
  say("Stevenson walk checks passed");
} finally {
  await close();
}
