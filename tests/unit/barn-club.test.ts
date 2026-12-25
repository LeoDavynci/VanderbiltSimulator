// The barn at Jason Aldean's: door under the outside one, every room reachable, stairs and chute that arrive, a tractor that keeps its feet off heads.
import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { BALE, BALES, BARN, BARN_DOOR, BARS, CHUTE, DEPTH, DOOR, EAVES, FLOOR, LOFT, PLATES, RIDGE, ROOMS, SILO, STAGE, STAIRS, toWorld, WIDTH } from "../../shared/barnClubPlan";
import { street } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { buildBarnClub, chuteAt, roofAt } from "../../src/world/barnClubInterior";
import { baleMesh, cornMesh, domeMesh, footMesh, pipeLamps, pipeMesh, tractorMesh } from "../../src/world/barnClub/moving";
import { BARN_SHEET } from "../../src/world/barnClub/print";
import { baleAt, beastAt, domeAt, farmColors, farmhands, legAt } from "../../src/world/barnClub/show";
import { partAt } from "../../src/world/luckyClub/show";

const S = CONFIG.student, C = CONFIG.barnClub, song = CONFIG.luckyClub.show.song, built = buildBarnClub(), CELL = 0.1, PAD = 1, lot = LOTS.find((l) => l.id === BARN)!;
const tris = (m?: MeshData): number => (m?.indices.length ?? 0) / 3, beats = Array.from({ length: song * 4 }, (_, i) => i / 4);

function flood(y: number, start: readonly [number, number], radius: number): (x: number, b: number, within: number) => boolean {
  const walls = built.blockers.filter((q) => q.y0 < y + S.height && q.y1 > y + S.stepHeight), plates = PLATES.filter((p) => p.top === y), nx = Math.round((WIDTH + 2 * PAD) / CELL), nb = Math.round((DEPTH + 2 * PAD) / CELL), seen = new Uint8Array(nx * nb), todo: [number, number][] = [[Math.round((start[0] + PAD) / CELL), Math.round((start[1] + PAD) / CELL)]];
  while (todo.length) { const [i, j] = todo.pop()!; if (i < 0 || j < 0 || i >= nx || j >= nb || seen[i * nb + j]) continue; const x = i * CELL - PAD, b = j * CELL - PAD; if (walls.some((q) => x > q.x[0] - radius && x < q.x[1] + radius && b > q.b[0] - radius && b < q.b[1] + radius)) continue; if (y > 0 && !plates.some((p) => x > p.x[0] - 0.06 && x < p.x[1] + 0.06 && b > p.b[0] - 0.06 && b < p.b[1] + 0.06)) continue; seen[i * nb + j] = 1; todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  return (x, b, within) => { const n = Math.ceil(within / CELL), ci = Math.round((x + PAD) / CELL), cj = Math.round((b + PAD) / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * CELL <= within && ci + i >= 0 && ci + i < nx && cj + j >= 0 && cj + j < nb && seen[(ci + i) * nb + cj + j]) return true; return false; };
}

describe("the barn's plan", () => {
  it("has its door under the outside one and fits inside the building", () => {
    const door = lot.doors.find((d) => d.name === BARN_DOOR)!, [ox, oz] = street(...lotPoint(lot, door.x)), [wx, wz] = toWorld(DOOR.x, 0); expect(Math.hypot(ox - wx, oz - wz)).toBeLessThan(0.02); expect([DOOR.width, DOOR.height]).toEqual([door.w, door.h]);
    expect(lot.depth).toBe(DEPTH); expect(lot.u[1] - lot.u[0]).toBeCloseTo(WIDTH, 3); expect(RIDGE).toBeLessThan(Math.max(...lot.blocks!.map((b) => b.top))); const at = built.spawn({ building: BARN, x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 }); expect(Math.hypot(at.x - built.exits[0]!.x, at.z - built.exits[0]!.z)).toBeCloseTo(C.spawnStep, 3);
  });
  it("puts no sign on top of another on the sheet", () => { const all = Object.entries(BARN_SHEET.place); for (const [i, [n, a]] of all.entries()) { expect(a[1] + a[3], n).toBeLessThanOrEqual(BARN_SHEET.size); for (const [m, b] of all.slice(i + 1)) expect(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3], `${n} ${m}`).toBe(false); } });
});

describe("the barn's rooms", () => {
  it("can all be walked to, on both levels", () => { const low = flood(0, [DOOR.x, 1.6], S.radius), high = flood(LOFT, [14.5, 24.6], S.radius); expect(ROOMS.filter((r) => !(r.y > 1 ? high : low)(r.x, r.b, 0.5)).map((r) => r.name)).toEqual([]); for (const q of BARS) { const [x, b] = q.face === "right" ? [q.x + 3.05, q.b] : q.face === "left" ? [q.x - 3.05, q.b] : [q.x, q.b + 3.05]; expect((q.y ? high : low)(x!, b!, 0.5), q.name).toBe(true); } });
  it("have no gap in the outside walls", () => { for (const y of [0, LOFT]) { const got = flood(y, y ? [14.5, 24.6] : [DOOR.x, 1.6], 0.05); for (let x = -0.6; x < WIDTH + 0.6; x += 0.4) for (const b of [-0.6, DEPTH + 0.6]) expect(got(x, b, 0.1)).toBe(false); for (let b = 0; b < DEPTH; b += 0.5) for (const x of [-0.6, WIDTH + 0.6]) expect(got(x, b, 0.1)).toBe(false); } });
  it("stay inside the budget", () => {
    const { body, lamps } = tractorMesh(), bale = baleMesh(), corn = cornMesh(), bales = BALES.length * BALE.cols * BALE.rows, moving = tris(body) + tris(lamps) + 18 * tris(pipeMesh()) + 16 * tris(pipeLamps()) + 16 * tris(footMesh()) + bales * (tris(bale.straw) + tris(bale.lamp)) + 220 * (tris(corn.stalk) + tris(corn.ears)) + 2 * tris(domeMesh(1));
    const still = [built.solid, built.detail, built.glow, built.decals!.mesh].reduce((n, m) => n + tris(m), 0); expect(still + moving).toBeLessThan(260_000); expect(built.lights.length).toBeLessThanOrEqual(10); expect(tris(built.solid)).toBeLessThan(6000); for (const m of [built.solid, built.detail, built.glow, built.walk!, body, lamps, corn.stalk]) expect(m.positions.every(Number.isFinite)).toBe(true);
  });
  it("keep the roof over the loft and the beast", () => { expect(roofAt(0)).toBeCloseTo(EAVES, 1); expect(roofAt(WIDTH / 2)).toBeCloseTo(RIDGE, 1); for (let x = 0; x <= WIDTH; x += 0.5) expect(roofAt(x)).toBeGreaterThan(LOFT + 5); });
});

describe("the barn's ways up and down", () => {
  const scene = new Scene(new NullEngine()); for (const data of [built.walk!, built.solid]) { const mesh = new Mesh("m", scene), v = new VertexData(); v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh); mesh.checkCollisions = true; mesh.computeWorldMatrix(true); }
  const body = new Mesh("body", scene); body.ellipsoid = new Vector3(S.radius, S.height / 2, S.radius);
  function walk(y: number, route: readonly (readonly [number, number])[]): number {
    const [sx, sz] = toWorld(...route[0]!); body.position.set(sx, y + S.height / 2 + 0.05, sz); body.computeWorldMatrix(true); let vy = 0;
    for (const [i, p] of route.entries()) { const [x, z] = toWorld(...p); let left = 900; while (Math.hypot(x - body.position.x, z - body.position.z) > 0.15) { if (!left--) throw new Error(`stuck before point ${i}, feet at ${(body.position.y - S.height / 2).toFixed(2)}`); const d = Math.hypot(x - body.position.x, z - body.position.z), step = Math.min(d, 0.045), before = body.position.y; vy -= S.gravity / 60; body.moveWithCollisions(new Vector3(((x - body.position.x) / d) * step, vy / 60, ((z - body.position.z) / d) * step)); if (body.position.y - before > vy / 60 + 1e-4) vy = 0; body.computeWorldMatrix(true); } }
    for (let i = 0; i < 40; i++) { body.moveWithCollisions(new Vector3(0, -0.03, 0)); body.computeWorldMatrix(true); } return body.position.y - S.height / 2;
  }
  it("climbs to the loft and comes back down", () => { const f = STAIRS[0], x = (f.x[0] + f.x[1]) / 2, route: [number, number][] = [[x, f.foot + 0.8], [x, (f.foot + f.head) / 2], [x, f.head - 0.7]]; expect(walk(0, route)).toBeCloseTo(LOFT, 0); expect(walk(LOFT, [...route].reverse())).toBeCloseTo(0, 0); });
  it("steps up on the stage from both sides", () => { for (const [a, b] of [[STAGE.x[0] - 1.9, STAGE.x[0] + 0.5], [STAGE.x[1] + 1.9, STAGE.x[1] - 0.5]] as const) expect(walk(0, [[a, 37.8], [b, 37.8]])).toBeCloseTo(STAGE.h, 1); });
  it("slides from the loft into the bin without going up again", () => { const path = Array.from({ length: 21 }, (_, i) => chuteAt(i / 20)); expect(path[0]!.y).toBeCloseTo(LOFT, 1); const end = path[20]!; expect(end.y).toBeLessThan(CHUTE.bin.h + 0.1); expect(end.b).toBeGreaterThan(CHUTE.bin.b[0]); expect(end.b).toBeLessThan(CHUTE.bin.b[1]); for (let i = 1; i < path.length; i++) expect(path[i]!.y).toBeLessThanOrEqual(path[i - 1]!.y + 1e-6); expect(built.seats!.filter((s) => s.ride)).toHaveLength(1); });
});

describe("Tractula", () => {
  it("keeps every foot over people's heads and inside the barn", () => {
    for (const calm of [false, true]) for (const b of beats) { const p = beastAt(b, calm), tip = Math.abs(p.pitch) + Math.abs(p.roll); for (let i = 0; i < 8; i++) { const { foot, knee } = legAt(i, b, calm), out = Math.hypot(foot[0], foot[2]) * C.show.beast.scale; expect(p.y + foot[1] * C.show.beast.scale - out * tip - 0.35, `beat ${b} leg ${i}`).toBeGreaterThan(2.3); expect(p.y + knee[1] * C.show.beast.scale + 1).toBeLessThan(RIDGE - 1); expect(Math.abs(foot[0]) * C.show.beast.scale + 0.5).toBeLessThan(WIDTH / 2 - 0.4); } }
  });
  it("moves less for players who asked for that, and never jumps", () => { const run = (calm: boolean): number => beats.slice(1).reduce((n, b, i) => n + Math.abs(legAt(3, b, calm).foot[1] - legAt(3, beats[i]!, calm).foot[1]), 0); expect(run(true)).toBeLessThan(run(false) * 0.5); for (const b of beats) { expect(Math.abs(beastAt(b + 0.25).y - beastAt(b).y)).toBeLessThan(0.25); const [p] = farmColors(b), [q] = farmColors(b + 0.25); expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])).toBeLessThan(0.3); } });
  it("opens the silo when it is loud and shuts it when it is quiet", () => { for (const b of beats) { const { part, t } = partAt(b), k = domeAt(b); expect(k).toBeGreaterThanOrEqual(0); expect(k).toBeLessThanOrEqual(1); if (part === "break") expect(k).toBe(0); if (part === "drop" && t > 0.2) expect(k).toBe(1); } });
  it("lights the bales from the bottom and lets the sun up in the break", () => { for (const b of beats) for (const r of [0, 5, 11]) { const { level } = baleAt(0, 1, r, 12, b); expect(level).toBeGreaterThan(0); expect(level).toBeLessThanOrEqual(1); } expect(baleAt(0, 1, 0, 12, 100).level).toBeGreaterThan(0.5); });
  it("stands the crowd on the field with a furrow to walk down", () => { const half = [(FLOOR.x[1] - FLOOR.x[0]) / 2, (FLOOR.b[1] - FLOOR.b[0]) / 2] as const, all = farmhands(C.show.crowd.count, half); expect(all).toHaveLength(C.show.crowd.count); for (const d of all) { expect(Math.abs(d.x)).toBeGreaterThan(0.5); expect(Math.abs(d.x)).toBeLessThan(half[0]); expect(Math.abs(d.b)).toBeLessThan(half[1]); } expect(SILO.b + SILO.r).toBeLessThan(STAGE.b[1]); });
});
