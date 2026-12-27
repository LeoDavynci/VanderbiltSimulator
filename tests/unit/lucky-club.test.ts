// The club at the Lucky Bastard Saloon: doors under the outside ones, every room reachable, stairs that climb, a light show that stays gentle.
import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { street } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { ANNEX, BARS, DEPTH, EXITS, HALL_BACK, PIT, PLATES, ROOF, ROOMS, SALOON, SALOON_WIDTH, STAIRS, toWorld, UP, WIDTH } from "../../shared/luckyClubPlan";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildLuckyClub, LUCKY_DOOR, LUCKY_LOTS } from "../../src/world/luckyClubInterior";
import { ballHat, ballMesh, beamMesh, bullMesh, hoopMesh, ringBody, ringLamps } from "../../src/world/luckyClub/moving";
import { mount, rail, rideOn, verdict, type BullRide } from "../../src/world/luckyClub/bull";
import { LUCKY_SHEET } from "../../src/world/luckyClub/print";
import { beamAt, colorsAt, dancers, energyAt, fogAt, laserAt, partAt, pulse, ringAt } from "../../src/world/luckyClub/show";

const S = CONFIG.student, show = CONFIG.luckyClub.show, built = buildLuckyClub(), CELL = 0.1, PAD = 1;
const tris = (m?: MeshData): number => (m?.indices.length ?? 0) / 3;

/** Every spot a body gets to on a level from a start, over floor plates only. */
function flood(y: number, start: readonly [number, number], radius: number): (x: number, b: number, within: number) => boolean {
  const walls = built.blockers.filter((q) => q.y0 < y + S.height && q.y1 > y + S.stepHeight), plates = PLATES.filter((p) => p.top === y), nx = Math.round((WIDTH + 2 * PAD) / CELL), nb = Math.round((DEPTH + 2 * PAD) / CELL), seen = new Uint8Array(nx * nb), todo: [number, number][] = [[Math.round((start[0] + PAD) / CELL), Math.round((start[1] + PAD) / CELL)]];
  while (todo.length) {
    const [i, j] = todo.pop()!; if (i < 0 || j < 0 || i >= nx || j >= nb || seen[i * nb + j]) continue; const x = i * CELL - PAD, b = j * CELL - PAD;
    if (walls.some((q) => x > q.x[0] - radius && x < q.x[1] + radius && b > q.b[0] - radius && b < q.b[1] + radius)) continue;
    if (y > 0 && !plates.some((p) => x > p.x[0] - 0.06 && x < p.x[1] + 0.06 && b > p.b[0] - 0.06 && b < p.b[1] + 0.06)) continue;
    seen[i * nb + j] = 1; todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (x, b, within) => { const n = Math.ceil(within / CELL), ci = Math.round((x + PAD) / CELL), cj = Math.round((b + PAD) / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * CELL <= within && ci + i >= 0 && ci + i < nx && cj + j >= 0 && cj + j < nb && seen[(ci + i) * nb + cj + j]) return true; return false; };
}

describe("the club plan", () => {
  it("lines up the club back wall with the wider rear of 408 Broadway", () => {
    const saloon = LOTS.find(l => l.id === SALOON)!;
    const annex = LOTS.find(l => l.id === ANNEX)!;
    expect(saloon.depth).toBe(DEPTH);
    expect(saloon.blocks).toContainEqual(expect.objectContaining({ x: [SALOON_WIDTH, 10.6], back: [20.6, 39.3] }));
    expect(annex.depth).toBeLessThanOrEqual(20.6);
  });
  it("has both doors under the outside ones, and leads back out of the one you used", () => {
    for (const e of EXITS) {
      const lot = LOTS.find((l) => l.id === e.lot)!, door = lot.doors.find((d) => d.name === LUCKY_DOOR)!, [ox, oz] = street(...lotPoint(lot, door.x)), [wx, wz] = toWorld(e.x, 0);
      expect(Math.hypot(ox - wx, oz - wz), e.id).toBeLessThan(0.02); expect(e.width).toBe(door.w); expect(e.height).toBe(door.h);
      const outside = { building: e.lot, name: LUCKY_DOOR, x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 }, at = built.spawn(outside), exit = built.exits.find((q) => q.building === e.lot)!; expect(Math.hypot(at.x - exit.x, at.z - exit.z)).toBeCloseTo(CONFIG.luckyClub.spawnStep, 3);
      expect(built.outsideFor!(exit, [SALOON, ANNEX].map((building) => ({ ...outside, building })))!.building).toBe(e.lot);
    }
    expect([...LUCKY_LOTS].sort()).toEqual([SALOON, ANNEX].sort()); expect(LOTS.find((l) => l.id === ANNEX)!.height).toBeGreaterThan(ROOF);
  });
  it("puts no sign on top of another on the sheet", () => { const all = Object.entries(LUCKY_SHEET.place); for (const [i, [n, a]] of all.entries()) { expect(a[1] + a[3], n).toBeLessThanOrEqual(LUCKY_SHEET.size); for (const [m, b] of all.slice(i + 1)) expect(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3], `${n} ${m}`).toBe(false); } });
});

describe("the club's rooms", () => {
  it("can all be walked to, on both levels", () => {
    const low = flood(0, [EXITS[0].x, 1.4], S.radius), high = flood(UP, [18.8, 4.9], S.radius);
    expect(ROOMS.filter((r) => !(r.y > 1 ? high : low)(r.x, r.b, 0.45)).map((r) => r.name)).toEqual([]);
    for (const q of BARS) expect((q.y ? high : low)(q.x + 3.05, q.b, 0.5), q.name).toBe(true);
  });
  it("have no gap in the outside walls", () => { for (const y of [0, UP]) { const got = flood(y, y ? [18.8, 4.9] : [EXITS[0].x, 1.4], 0.05); for (let x = -0.6; x < WIDTH + 0.6; x += 0.4) expect(got(x, -0.6, 0.1)).toBe(false); for (let b = 0; b < DEPTH; b += 0.5) { expect(got(-0.6, b, 0.1)).toBe(false); expect(got((b < HALL_BACK ? WIDTH : SALOON_WIDTH) + 0.7, b, 0.1), `${y} ${b}`).toBe(false); } } });
  it("stay inside the budget", () => {
    const meshes = [built.solid, built.detail, built.glow, built.clear, built.decals!.mesh, ...built.screens!.map((s) => s.mesh)], moving = [...show.rings.flatMap((r) => [ringBody(r), ringLamps(r)]), ballMesh(), ballHat(), bullMesh(), beamMesh(), hoopMesh(2.8, 2.95)];
    expect(built.lights.length).toBeLessThanOrEqual(10); expect([...meshes, ...moving].reduce((n, m) => n + tris(m), 0)).toBeLessThan(260_000); expect(tris(built.solid)).toBeLessThan(6000); for (const m of [...meshes, ...moving, built.walk!]) expect(m!.positions.every(Number.isFinite)).toBe(true);
  });
});

describe("the club's stairs", () => {
  const scene = new Scene(new NullEngine()); for (const data of [built.walk!, built.solid]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
  const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  function walk(y: number, route: readonly (readonly [number, number])[]): number {
    const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
    for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 900; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const d = Math.hypot(x - body.position.x, z - body.position.z), step = Math.min(d, 0.045), before = body.position.y; vy -= S.gravity / 60; body.moveWithCollisions(new Vector3(((x - body.position.x) / d) * step, vy / 60, ((z - body.position.z) / d) * step)); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
    for (let i = 0; i < 40; i++) { body.moveWithCollisions(new Vector3(0, -0.03, 0)); body.computeWorldMatrix(true); } return body.position.y - S.height / 2;
  }
  for (const f of STAIRS) it(`climb the ${f.id} stair and come back down`, () => { const x = (f.x[0] + f.x[1]) / 2, d = Math.sign(f.head - f.foot), route: [number, number][] = [[x, f.foot - d * 0.8], [x, (f.foot + f.head) / 2], [x, f.head + d * 0.7]]; expect(walk(0, route)).toBeCloseTo(UP, 0); expect(walk(UP, [...route].reverse())).toBeCloseTo(0, 0); });
  it("goes down into the pit, across it and out again, and up on the stage", () => { expect(walk(0, [[PIT.x - 6, PIT.b], [PIT.x, PIT.b]])).toBeCloseTo(-PIT.depth, 1); expect(walk(-PIT.depth, [[PIT.x, PIT.b], [PIT.x - 5.9, PIT.b - 1]])).toBeCloseTo(0, 1); expect(walk(0, [[7.2, 17.95], [9.7, 17.95]])).toBeCloseTo(0.85, 1); });
});

describe("the light show", () => {
  const beats = Array.from({ length: show.song * 8 }, (_, i) => i / 8);
  it("has a whole song, and never flashes hard or fast", () => {
    expect(show.parts.reduce((n, [, l]) => n + l, 0)).toBe(show.song); expect(new Set(beats.map((b) => partAt(b).part))).toEqual(new Set(["groove", "break", "build", "drop"])); expect(show.bpm / 60).toBeLessThan(3); // changes a second
    for (const b of beats) { expect(Math.abs(energyAt(b + 0.125) - energyAt(b))).toBeLessThan(0.12); const p = colorsAt(b)[0], q = colorsAt(b + 0.125)[0]; expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])).toBeLessThan(0.2); }
    expect(show.lightSwell).toBeLessThan(0.3); expect(pulse(7.3, true)).toBe(pulse(7.9, true));
  });
  it("keeps the rings over people's heads and under the truss", () => { for (const calm of [false, true]) for (const b of beats) for (let i = 0; i < show.rings.length; i++) { const r = ringAt(i, show.rings.length, b, calm), dip = show.rings[i]! * (Math.abs(r.tiltX) + Math.abs(r.tiltZ)); expect(r.y - dip).toBeGreaterThan(2.6); expect(r.y + dip).toBeLessThan(ROOF); } });
  it("moves less for players who asked for that", () => { const swing = (calm: boolean): number => beats.slice(1).reduce((n, b, i) => n + Math.abs(ringAt(1, 4, b, calm).y - ringAt(1, 4, beats[i]!, calm).y) + Math.abs(beamAt(3, 14, b, calm).turn - beamAt(3, 14, beats[i]!, calm).turn), 0); expect(swing(true)).toBeLessThan(swing(false) * 0.6); });
  it("fogs only at the drop, and rests the lasers in the break", () => { for (const b of beats) { const { part } = partAt(b); if (part !== "drop") expect(fogAt(b)).toBe(0); if (part === "break") expect(laserAt(3, 16, b + 2).level).toBeLessThan(0.45); } expect(Math.max(...beats.map(fogAt))).toBeGreaterThan(0.9); });
  it("stands the crowd in the pit with room to get through", () => { const all = dancers(show.crowd.count); expect(all).toHaveLength(show.crowd.count); for (const d of all) { expect(Math.hypot(d.x, d.b)).toBeLessThan(PIT.r - 0.3); expect(Math.abs(d.x)).toBeGreaterThan(0.5); } });
});

describe("Sir Loin", () => {
  const run = (steer: (r: BullRide) => number, seed: number): BullRide => { let r = mount(); while (!r.off && r.seconds < show.ride.win) r = rideOn(r, 1 / 60, steer(r), seed); return r; };
  const seeds = Array.from({ length: 24 }, (_, i) => (i * 1.37) % 6.28);
  it("throws anyone who just sits there, but not at once", () => { for (const s of seeds) { const r = run(() => 0, s); expect(r.off).toBe(true); expect(r.seconds).toBeGreaterThan(0.5); expect(r.seconds).toBeLessThan(7); } });
  it("can be ridden for eight seconds by someone who leans the other way in time", () => { const human = (r: BullRide): number => { const at = r.lean + r.speed * 0.25; return at > 0.1 ? -1 : at < -0.1 ? 1 : 0; }; expect(seeds.filter((s) => !run(human, s).off).length).toBeGreaterThan(seeds.length * 0.6); });
  it("shows the balance as a mark on a rail and always has the last word", () => { expect(rail(0)).toBe("······●······"); expect(rail(-1).indexOf("●")).toBe(0); expect(rail(1).indexOf("●")).toBe(12); for (const [a, b] of [[1, 0], [3, 0], [6, 5], [8, 6]] as const) expect(verdict(a, b).body.length).toBeGreaterThan(10); });
  it("has one seat, for the player only", () => { const seat = built.seats!.filter((s) => s.ride); expect(seat).toHaveLength(1); expect(seat[0]!.playerOnly).toBe(true); });
});
