import { Mesh, NullEngine, Scene, Vector3, VertexData } from "@babylonjs/core";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { describe, expect, it } from "vitest";
import { K1_HALL, K1_LAP_M, K1_LOBBY, K1_TRACK_WIDTH, k1At, k1Grid, k1Local, k1Project, k1World } from "../../shared/k1Track";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { addBarrierColliders, clearOfTrack, k1RedAt } from "../../src/world/k1Barriers";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { buildK1Hall, K1_COLUMNS, K1_LAMPS, K1_PIT_BAYS, K1_PROPS } from "../../src/world/k1Hall";
import { PRINT_AT, SHEET_FLOOR_H } from "../../src/world/k1Lobby";

const EDGE = K1_TRACK_WIDTH / 2, built = buildK1Hall({ live: () => {}, top: () => {} }), S = CONFIG.student, KART = CONFIG.kart;
const parts = [built.solid, built.detail, built.walk!, built.guardExtensions!, built.trackGuard!, built.decals!.mesh, ...built.screens!.map((s) => s.mesh)];
const tris = (m: MeshData): number => m.indices.length / 3;

const scene = new Scene(new NullEngine());
for (const data of [built.solid, built.walk!, built.guardExtensions!, built.trackGuard!]) {
  const mesh = new Mesh("hall", scene), v = new VertexData();
  v.positions = data.positions; v.indices = data.indices; v.applyToMesh(mesh);
  mesh.checkCollisions = true; mesh.computeWorldMatrix(true);
}
/** An ellipsoid with its feet at height y over a local spot. */
function body(x: number, z: number, r: number, half: number, y = 0.02): Mesh {
  const m = new Mesh("body", scene), p = k1World({ x, z });
  m.ellipsoid = new Vector3(r, half, r); m.position.set(p.x, y + half, p.z); m.computeWorldMatrix(true);
  return m;
}

describe("K1 Speed hall", () => {
  it("stays inside its budget, with few triangles to collide with", () => {
    expect(parts.reduce((n, m) => n + tris(m), 0)).toBeLessThan(220_000);
    expect(tris(built.solid) + tris(built.walk!) + tris(built.guardExtensions!) + tris(built.trackGuard!)).toBeLessThan(3000);
    for (const m of parts) { expect(m.positions.every(Number.isFinite)).toBe(true); expect(m.uvs.length / 2).toBe(m.positions.length / 3); expect(m.colors.length / 4).toBe(m.positions.length / 3); }
  });

  it("puts nothing in the way of a kart", () => {
    for (const [x, z] of K1_COLUMNS) expect(clearOfTrack(x, z)).toBeGreaterThan(0.3 + CONFIG.k1Hall.columns.size * 0.71);
    for (const p of K1_PROPS) expect(clearOfTrack(p.x, p.z)).toBeGreaterThan(0.3 + p.r);
    for (const b of K1_PIT_BAYS) { const p = k1Local(b); expect(clearOfTrack(p.x, p.z)).toBeGreaterThan(1.2); for (const [x, z] of K1_COLUMNS) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(1); }
    // Everything drawn or solid between the floor and well over a helmet, except the barriers themselves, stands clear.
    const seen = new Map<string, number>();
    const clear = (x: number, z: number): number => { const key = `${x.toFixed(2)},${z.toFixed(2)}`, p = k1Local({ x, z }); let d = seen.get(key); if (d === undefined) seen.set(key, d = clearOfTrack(p.x, p.z)); return d; };
    const near = (m: MeshData, gap: number, low = 0.05): number => { let n = 0; for (let i = 0; i < m.positions.length; i += 3) if (m.positions[i + 1]! > low && m.positions[i + 1]! < 2.5 && clear(m.positions[i]!, m.positions[i + 2]!) < gap) n++; return n; };
    expect(near(built.solid, 0.3)).toBe(0);
    expect(near(built.walk!, 0.3)).toBe(0);
    expect(near(built.detail, -0.02)).toBe(0); // the rail's face is the edge of the track
    expect(near(built.detail, 0.3, 0.6)).toBe(0); // above the rail nothing leans in
  });

  it("walls the track in with two closed loops exactly on its edge", () => {
    const m = emptyMesh(); addBarrierColliders(m);
    const loops: { x: number; z: number }[][] = [[], []], n = m.positions.length / 12;
    for (let v = 0; v < m.positions.length / 3; v += 2) loops[v / 2 < n ? 0 : 1]!.push({ x: m.positions[v * 3]!, z: m.positions[v * 3 + 2]! });
    loops.forEach((loop, k) => loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]!, s = (i * K1_LAP_M) / loop.length, on = k1At(s, k ? EDGE : -EDGE);
      expect(Math.hypot(p.x - on.x, p.z - on.z)).toBeLessThan(1e-6);
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1.4);
    }));
    // Every edge between two pieces is shared: two triangles a piece, none left open.
    const uses = new Map<string, number>();
    for (let i = 0; i < m.indices.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const e = [m.indices[i + a]!, m.indices[i + b]!].sort((x, y) => x - y).join(); uses.set(e, (uses.get(e) ?? 0) + 1); }
    expect([...uses].filter(([e, c]) => { const [a, b] = e.split(",").map(Number) as [number, number]; return a % 2 !== b % 2 && c !== 2; })).toEqual([]);
    expect(Math.min(...m.positions.filter((_, i) => i % 3 === 1))).toBeLessThan(0);
    expect(Math.max(...m.positions.filter((_, i) => i % 3 === 1))).toBeGreaterThan(1.2);
    expect([0, 1].map((k) => k1RedAt(k ? 1 : -1, 5))).toEqual([false, true]);
  });

  it("lets a kart slide all the way round against either barrier without catching or getting out", () => {
    for (const side of [-1, 1]) {
      const start = k1At(0, side * (EDGE - KART.radius - 0.1)), kart = body(start.x, start.z, KART.radius, KART.colliderY, KART.clearance), step = 18 / 120;
      const pace: number[] = [];
      let s = 0, gone = 0;
      for (let i = 0; i < 2600; i++) {
        const yaw = k1At(s).yaw + side * 0.35, before = s; // leaning on the wall, 20 degrees into it
        kart.moveWithCollisions(new Vector3(Math.sin(yaw) * step, 0, Math.cos(yaw) * step)); kart.computeWorldMatrix(true);
        const p = k1Project(k1Local(kart.position).x, k1Local(kart.position).z, s);
        s = p.s; const d = ((s - before + 1.5 * K1_LAP_M) % K1_LAP_M) - K1_LAP_M / 2; gone += d; pace.push(d);
        expect(Math.abs(p.side)).toBeLessThan(EDGE - KART.radius + 0.06);
      }
      expect(gone).toBeGreaterThan(K1_LAP_M); expect(Math.min(...pace)).toBeGreaterThan(-1e-6);
      for (let i = 0; i + 12 < pace.length; i += 12) expect(pace.slice(i, i + 12).reduce((a, b) => a + b, 0)).toBeGreaterThan(12 * step * 0.4);
      expect(kart.position.y).toBeCloseTo(KART.clearance + KART.colliderY, 2);
    }
  });

  it("keeps people in the lobby, with room to stand where they arrive, check in and leave", () => {
    const { x: [x0, x1], z: [z0, z1], spawn, desk, door } = K1_LOBBY;
    for (const at of [spawn, desk, { x: door.x, z: door.z + 0.6 }]) {
      const b = body(at.x, at.z, S.radius, S.height / 2);
      for (let i = 0; i < 8; i++) { b.moveWithCollisions(new Vector3(Math.sin(i) * 0.02, -0.02, Math.cos(i) * 0.02)); b.computeWorldMatrix(true); }
      const p = k1Local(b.position); expect(Math.hypot(p.x - at.x, p.z - at.z)).toBeLessThan(0.15); expect(b.position.y - S.height / 2).toBeCloseTo(0, 1);
    }
    // The gate opens onto the track side: closed blocks lobby exit, open lets a spectator walk through.
    expect(built.roomDoors).toHaveLength(1);
    const gateDoor = built.roomDoors![0]!, gateLeaf = gateDoor.leaves[0]!;
    const gateMesh = new Mesh("gate", scene), gv = new VertexData();
    gv.positions = gateLeaf.data.positions; gv.indices = gateLeaf.data.indices; gv.applyToMesh(gateMesh);
    gateMesh.position.set(gateDoor.x - gateLeaf.side * gateDoor.tx * gateDoor.width / 2, 0, gateDoor.z - gateLeaf.side * gateDoor.tz * gateDoor.width / 2);
    gateMesh.checkCollisions = true; gateMesh.computeWorldMatrix(true);
    for (const from of [spawn, { x: 20, z: -20 }]) for (const y of [0.02]) for (let k = 0; k < 12; k++) {
      const b = body(from.x, from.z, S.radius, S.height / 2, y), a = (k * Math.PI) / 6;
      for (let i = 0; i < 160; i++) { b.moveWithCollisions(new Vector3(Math.sin(a) * 0.25, -0.2, Math.cos(a) * 0.25)); b.computeWorldMatrix(true); }
      const p = k1Local(b.position); expect(p.x).toBeGreaterThan(x0); expect(p.x).toBeLessThan(x1 + 1); expect(p.z).toBeGreaterThan(z0 - 1); expect(p.z).toBeLessThan(z1);
    }
    const shutWalker = body(35, z1 - 1.5, S.radius, S.height / 2, 0.02);
    for (let i = 0; i < 20; i++) { shutWalker.moveWithCollisions(new Vector3(0, 0, 0.25)); shutWalker.computeWorldMatrix(true); }
    expect(k1Local(shutWalker.position).z).toBeLessThan(z1);
    gateMesh.rotation.y = Math.PI / 2; gateMesh.computeWorldMatrix(true); // open north
    const walker = body(35, z1 - 1.5, S.radius, S.height / 2, 0.02);
    for (let i = 0; i < 20; i++) { walker.moveWithCollisions(new Vector3(0, 0, 0.25)); walker.computeWorldMatrix(true); }
    expect(k1Local(walker.position).z).toBeGreaterThan(z1 + 1);
    gateMesh.dispose();
    expect(built.exits).toHaveLength(1);
    expect(built.exits[0]).toMatchObject({ name: "Ride back to campus", nx: 0, nz: 1, y: K1_HALL.y, ...k1World(door) });
    expect(built.spawn(built.exits[0]!)).toEqual({ ...k1World(spawn), y: K1_HALL.y, yaw: -Math.PI / 4 });
  });

  it("hangs five lamps where the whole grid can see them, left to right", () => {
    expect(K1_LAMPS).toHaveLength(5);
    const across = K1_LAMPS.map((l) => k1Project(k1Local(l).x, k1Local(l).z).side);
    expect([...across].sort((a, b) => a - b)).toEqual(across);
    for (let slot = 0; slot < 12; slot++) for (const l of K1_LAMPS) {
      const eye = k1Grid(slot), at = k1Local(l), d = Math.hypot(at.x - eye.x, at.z - eye.z), up = Math.atan2(l.y - K1_HALL.y - KART.eye, d);
      expect(up).toBeLessThan(0.35);
    }
    expect(K1_LAMPS[0]!.y - K1_HALL.y).toBeGreaterThan(2.5);
  });

  it("fits every sign on the printed sheet beside the floor", () => {
    const { size, pxPerM } = CONFIG.k1Hall.sheet, all = Object.values(PRINT_AT), floorW = 2 * K1_HALL.halfX * pxPerM;
    all.forEach((a, i) => {
      expect(a.x + a.w).toBeLessThanOrEqual(size); expect(a.y + a.h).toBeLessThanOrEqual(size);
      expect(a.x >= floorW || a.y >= SHEET_FLOOR_H).toBe(true); expect(a.x >= 32).toBe(true);
      for (const b of all.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    });
  });
});
