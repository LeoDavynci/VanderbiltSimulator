// Screenshots the inside of a building, floor by floor, and packs them into contact sheets (tests/e2e/out/sheet-int-*).
// Run: npx tsx tests/e2e/interiorShots.ts <slug | plan file.ts>     for a plan interior
//      npx tsx tests/e2e/interiorShots.ts <buildingId> [name]       for a hand written one
// Each floor gets a cutaway from straight above, then eye level views: rooms, elevators and stairs for plans, doors otherwise.
// --empty leaves out the people, who otherwise sit on and stand in front of what a photo shows.
// Plans can also list photos in data/reference/<slug>/interior/photos.json, each shot from the same spot and shown beside it.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { gridPoint } from "../../shared/grid";
import { layoutInterior, toUw, type InteriorPlan, type PlanPoint, type Uw } from "../../shared/interiorPlan";
import { CONFIG } from "../../src/core/config";
import { PLAN_DIMS } from "../../src/world/planInterior";
import { findPlan } from "./findPlan";
import { beginBatch, checkNames, comparison, finishBatch } from "./renderBatch";
import { openGame } from "./openGame";

const EYE = CONFIG.student.eyeHeight;
const OUT = resolve("tests/e2e/out");
mkdirSync(OUT, { recursive: true });

type Point = [number, number, number];
/** A camera and where the player stands (which picks the lit floor). `cut` hides everything above that height. */
interface Shot { name: string; stand: Point; pos: Point; target: Point; cut?: number; ref?: string; fov?: number }
/** Where a photo was taken and what it looks at, in that floor's plan pixels. `rise` offsets the floor and `tilt` raises the aim, in meters. `fov` is the lens, in vertical degrees. */
interface Photo { file: string; floor: string; at: PlanPoint; look: PlanPoint; rise?: number; tilt?: number; fov?: number }

const arg = process.argv[2];
if (!arg) throw new Error("usage: interiorShots.ts <slug | plan file.ts | buildingId> [name]");
const found = arg.includes("/") && !arg.endsWith(".ts") ? undefined : await findPlan(arg);
const plan: InteriorPlan | undefined = found?.plan;
const buildingId = plan?.buildingId ?? arg;
const args = process.argv.slice(3);
const slug = plan?.slug ?? args.find(a => !a.startsWith("--")) ?? arg.replaceAll("/", "-");
if (!/^[\w.-]+$/.test(slug)) throw new Error("Invalid interior slug");
const stage = args.includes("--before") ? "before" : args.includes("--after") ? "after" : undefined;
const selection = args.find(a => a.startsWith("--shots="))?.slice(8).split(",");
const baseline = `${OUT}/int-${slug}-baseline.json`;
const view = (s: Shot): string => `int-${slug}-${s.name}`;
beginBatch(`int-${slug}`);

const { page, errors, close } = await openGame(undefined, { capture: `int-${slug}` });
let shots: Shot[] = [];
let failed = false;
try {
  await page.evaluate((empty) => {
    const ui = document.getElementById("ui");
    if (ui) ui.style.display = "none";
    (window as unknown as { snapWeather?: (k: "clear") => void }).snapWeather?.("clear");
    // Eye level cameras sit inside the player's body, so keep it hidden.
    const { avatar } = (window as unknown as { walker: { avatar: { setVisible(v: boolean): void } } }).walker;
    avatar.setVisible(false);
    avatar.setVisible = () => {};
    if (!empty) return;
    const { strollers, roomPeople, professors } = window as unknown as Record<string, { update(dt: number): void } | undefined>;
    for (const people of [strollers, roomPeople, professors]) if (people) people.update = () => {};
  }, args.includes("--empty"));
  // A plan that is not registered yet (or the test one) is loaded in the page through Vite.
  const url = found?.file ? `/${relative(process.cwd(), found.file)}` : undefined;
  const room = await page.evaluate(async ({ id, url }) => {
    const access = (window as unknown as { buildingAccess: { preload(id: string): Promise<boolean>; visit(id: string, plan?: unknown): unknown } }).buildingAccess;
    let plan: unknown;
    if (url) plan = Object.values((await import(url)) as Record<string, unknown>).find((v) => typeof v === "object" && v !== null && "floors" in v);
    else await access.preload(id);
    const inside = access.visit(id, plan) as { exits: { x: number; y: number; z: number; nx: number; nz: number; name?: string }[]; elevators: { floor: string; car: string; arrive: { x: number; y: number; z: number; yaw: number } }[]; floors: number[] } | null;
    if (!inside) return null;
    const scene = (window as unknown as { game: { scene: { meshes: { name: string; isVisible: boolean; computeWorldMatrix(force: boolean): void; getBoundingInfo(): { boundingBox: { minimumWorld: { x: number; y: number; z: number }; maximumWorld: { x: number; y: number; z: number } } } }[] } } }).game.scene;
    const lows: number[] = [], highs: number[] = [];
    const min = { x: Infinity, z: Infinity }, max = { x: -Infinity, z: -Infinity };
    for (const m of scene.meshes) {
      if (!/Interior\w*Solid$/.test(m.name)) continue;
      m.computeWorldMatrix(true);
      const { minimumWorld: a, maximumWorld: b } = m.getBoundingInfo().boundingBox;
      min.x = Math.min(min.x, a.x); min.z = Math.min(min.z, a.z);
      max.x = Math.max(max.x, b.x); max.z = Math.max(max.z, b.z);
      lows.push(a.y); highs.push(b.y);
    }
    const { fov } = (window as unknown as { game: { scene: { activeCamera: { fov: number } } } }).game.scene.activeCamera;
    return { exits: inside.exits, elevators: inside.elevators, floors: inside.floors, min, max, fov };
  }, { id: buildingId, url });
  if (!room) throw new Error(`no interior for ${buildingId}`);

  const centre: [number, number] = [(room.min.x + room.max.x) / 2, (room.min.z + room.max.z) / 2];
  const extent: [number, number] = [room.max.x - room.min.x, room.max.z - room.min.z];
  const cutaway = (name: string, stand: Point, ref?: string): Shot => {
    const height = Math.max(extent[1], extent[0] / (16 / 9)) / 2 / Math.tan(room.fov / 2) * 1.05 + 2.5;
    return { name, stand, ref, pos: [centre[0], stand[1] + height, centre[1] - 0.5], target: [centre[0], stand[1], centre[1]], cut: stand[1] + 2.5 };
  };
  const look = (name: string, stand: Point, x: number, z: number, rise = 0): Shot =>
    ({ name, stand, pos: [stand[0], stand[1] + EYE, stand[2]], target: [x, stand[1] + EYE - 0.4 + rise, z] });

  if (plan) {
    const layout = layoutInterior(plan, PLAN_DIMS);
    const at = ([u, w]: Uw, y: number): Point => {
      const [x, z] = gridPoint(plan.grid, u, w);
      return [x, plan.elevation + y, z];
    };
    const folder = resolve(`data/reference/${plan.slug}/interior`);
    const photos = existsSync(`${folder}/photos.json`) ? (JSON.parse(readFileSync(`${folder}/photos.json`, "utf8")) as Photo[]) : [];
    for (const [i, p] of photos.entries()) {
      const floor = layout.floors.find((f) => f.id === p.floor);
      if (!floor) throw new Error(`photos.json: ${p.file} is on floor ${p.floor}, which the plan does not have`);
      const here = at(toUw(floor.frame, p.at), floor.y + (p.rise ?? 0));
      shots.push({ ...look(`photo${i + 1}`, here, ...pick(at(toUw(floor.frame, p.look), 0)), p.tilt), fov: p.fov, ref: resolve(folder, p.file) });
    }
    for (const [n, floor] of layout.floors.entries()) {
      const stand = floor.rooms[0]?.at ?? [floor.slabs[0]!.u[0] + 1, floor.slabs[0]!.w[0] + 1];
      const ref = resolve(`data/reference/${plan.slug}/interior/floor${floor.id}.png`);
      shots.push(cutaway(`${floor.id}-top`, at(stand, floor.y), existsSync(ref) ? ref : undefined));
      floor.rooms.forEach((r, i) => {
        const here = at(r.at, floor.y);
        // Look at the nearest doorway, then turn around.
        const far = (p: Uw): number => Math.hypot(p[0] - r.at[0], p[1] - r.at[1]);
        const door = [...floor.doors].sort((a, b) => far(a) - far(b))[0];
        const [x, z] = door && far(door) > 0.5 ? pick(at(door, 0)) : [centre[0], centre[1] + 5];
        shots.push(look(`${floor.id}-room${i + 1}-a`, here, x, z), look(`${floor.id}-room${i + 1}-b`, here, here[0] * 2 - x, here[2] * 2 - z));
      });
      for (const [i, e] of layout.elevators.entries())
        if (e.floors.includes(n)) shots.push(look(`${floor.id}-lift${i + 1}`, at([e.at[0] + e.out[0] * 1.8, e.at[1] + e.out[1] * 1.8], floor.y), ...pick(at(e.at, 0))));
      for (const [i, s] of layout.stairs.entries()) {
        const rise = layout.floors[s.to]!.y - layout.floors[s.from]!.y;
        if (s.from === n) shots.push(look(`${floor.id}-stair${i + 1}-up`, at(s.path[0]!, floor.y), ...pick(at(s.path[2]!, 0)), rise / 4));
        if (s.to === n) shots.push(look(`${floor.id}-stair${i + 1}-down`, at(s.path[s.path.length - 1]!, floor.y), ...pick(at(s.path[s.path.length - 3]!, 0)), -rise / 3));
      }
    }
  } else {
    const floors = [...room.floors].sort((a, b) => a - b);
    for (const [i, y] of floors.entries()) {
      const here = [
        ...room.exits.map((e) => ({ x: e.x + e.nx * 1.5, y: e.y, z: e.z + e.nz * 1.5, nx: e.nx, nz: e.nz })),
        ...room.elevators.map((e) => ({ ...e.arrive, nx: Math.sin(e.arrive.yaw), nz: Math.cos(e.arrive.yaw) })),
      ].filter((p) => p.y >= y - 0.5 && p.y < (floors[i + 1] ?? Infinity) - 0.5);
      const stand: Point = here[0] ? [here[0].x, here[0].y, here[0].z] : [centre[0], y, centre[1]];
      shots.push(cutaway(`f${i + 1}-top`, stand));
      here.slice(0, 4).forEach((p, n) => shots.push(look(`f${i + 1}-door${n + 1}`, [p.x, p.y, p.z], p.x + p.nx * 5, p.z + p.nz * 5)));
    }
  }

  // Replay saved cameras even when a room or its nearest door has moved.
  if (stage === "after") shots = JSON.parse(readFileSync(baseline, "utf8")) as Shot[];
  if (selection) {
    for (const prefix of selection) if (!prefix || !shots.some(s => s.name.startsWith(prefix)))
      throw new Error("Unknown interior shot prefix: " + prefix);
    shots = shots.filter(s => selection.some(prefix => s.name.startsWith(prefix)));
  }
  checkNames(shots.map(view));
  await page.evaluate(() => {
    // The game sets its lens and near plane every frame, so a shot's own have to go on last.
    const w = window as unknown as { shotFov?: number; shotNear?: number; game: { scene: { activeCamera: { fov: number; minZ: number }; onBeforeRenderObservable: { add(f: () => void): void } } } };
    w.game.scene.onBeforeRenderObservable.add(() => {
      if (w.shotFov) w.game.scene.activeCamera.fov = w.shotFov;
      if (w.shotNear) w.game.scene.activeCamera.minZ = w.shotNear;
    });
  });
  for (const shot of shots) {
    const frame = await page.evaluate((s) => {
      const w = window as unknown as {
        shotFov?: number; shotNear?: number;
        game: { scene: { getFrameId(): number } };
        walker: { placeAt(x: number, y: number, z: number, yaw: number): void; setFixedView(v: unknown): void };
      };
      w.walker.placeAt(s.stand[0], s.stand[1], s.stand[2], 0);
      w.walker.setFixedView({ pos: s.pos, target: s.target });
      // Looking straight down, the near plane slices off ceilings and upper floors.
      w.shotNear = s.cut === undefined ? 0.1 : s.pos[1] - s.cut;
      w.shotFov = s.fov && (s.fov * Math.PI) / 180;
      return w.game.scene.getFrameId();
    }, shot);
    await page.waitForFunction((f) => (window as unknown as { game: { scene: { getFrameId(): number } } }).game.scene.getFrameId() >= f + 10, frame, { timeout: 60_000 });
    await page.locator("#game").screenshot({ path: `${OUT}/int-${slug}-${shot.name}-clean.png` });
  }
  console.log(`wrote ${shots.length} shots to ${OUT}/int-${slug}-*`);
  if (errors.length) { console.error("page errors:\n" + errors.join("\n")); failed = true; }
} finally {
  await close();
}

if (failed) process.exit(1);
finishBatch(`int-${slug}`, shots.map(view));
const group = `int-${slug}`;
const sheets = stage ? group + "-" + stage : group;
const pairs = `${OUT}/${sheets}-pairs.json`;
const matched = comparison(group, shots.map(view), stage);
if (stage === "before") writeFileSync(baseline, JSON.stringify(shots));
// Shots with a photo or real plan sit beside it; everything else goes two shots to a row.
const plain = shots.filter((s) => !s.ref);
writeFileSync(pairs, JSON.stringify(stage === "after" ? matched : [
  ...shots.filter((s) => s.ref).map((s) => ({ ref: s.ref, view: view(s), note: s.name })),
  ...plain.filter((_, i) => i % 2 === 0).map((s, i) => ({ view2: view(s), view: plain[i * 2 + 1] && view(plain[i * 2 + 1]!) })),
]));
execFileSync("npx", ["tsx", "tests/e2e/sheet.ts", sheets, pairs, ...(stage === "after" ? ["--diff"] : [])], { stdio: "inherit" });

/** The ground position of a point, for aiming a camera. */
function pick(p: Point): [number, number] {
  return [p[0], p[2]];
}
