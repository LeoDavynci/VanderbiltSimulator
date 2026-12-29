import { Mesh, NullEngine, Scene, Texture } from "@babylonjs/core";
import { expect, it } from "vitest";
import { STADIUM_MASSING } from "../../shared/fitStadium";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import type { Uniform } from "../../src/sim/footballTypes";
import { crowdReaction, fanSheet, fanStrips, FootballCrowd } from "../../src/systems/footballCrowd";
import { emptyMesh, type Pt } from "../../src/world/buildingGeometry";
import { pointInRing } from "../../src/world/buildingParts";
import { FootballSideline } from "../../src/world/footballSideline";
import { addStadiumBowl, stadiumSeats } from "../../src/world/stadiumBowl";

const B = CONFIG.stadium.bowl, F = CONFIG.stadium.field, C = CONFIG.football.crowd, grid = CONFIG.fieldGoal.grid;
const team: Uniform = { jersey: [0.1, 0.1, 0.1], pants: [1, 1, 1], helmet: [1, 0.8, 0.3], trim: [1, 0.8, 0.3], digits: [1, 1, 1] };
const visitor: Uniform = { ...team, jersey: [0.7, 0, 0] };
const meshes = (scene: Scene) => scene.meshes.filter((m): m is Mesh => m instanceof Mesh && m.isEnabled() && m.isVisible);
const triangles = (scene: Scene) => meshes(scene).reduce((n, m) => n + m.getTotalIndices() / 3 * (m.thinInstanceCount || 1), 0);

it("puts every pair of feet on a real seating stripe clear of stairs, portals and the field", () => {
  const m = emptyMesh();
  addStadiumBowl(m, grid, CONFIG.fieldGoal.turfY - F.y0 - F.h, () => -7);
  const d = m.detail!, stripes = new Map<number, Pt[][]>();
  for (let i = 0; i < d.indices.length; i += 3) {
    const v = d.indices[i]!, y = d.positions[v * 3 + 1]!;
    if (d.normals[v * 3 + 1] !== 1 || ![B.eastSeatStripe, B.treadStripe].some((rgb) => rgb.every((c, j) => c === d.colors[v * 4 + j]))) continue;
    const list = stripes.get(y) ?? [];
    list.push(d.indices.slice(i, i + 3).map((a): Pt => [d.positions[a * 3]!, d.positions[a * 3 + 2]!]));
    stripes.set(y, list);
  }
  const seats = stadiumSeats(), [cx, cz] = gridPoint(grid, (F.goalStart + F.goalEnd) / 2, (F.wEast + F.wWest) / 2);
  expect(seats.length).toBeGreaterThan(4000);
  expect(new Set(seats.map((s) => s.stand)).size).toBe(3);
  expect(seats.every(({ x, y, z }) => stripes.get(y)?.some((t) => pointInRing(x, z, t)))).toBe(true);
  expect(seats.every(({ x, z, yaw }) => Math.sin(yaw) * (cx - x) + Math.cos(yaw) * (cz - z) > 0)).toBe(true);
  expect(seats.every(({ x, z, stand, along, tier }, i) => {
    const [u, w] = toGrid(grid, x, z), prev = seats[i - 1];
    if (F.uStart <= u && u <= F.uEnd && F.wWest <= w && w <= F.wEast) return false;
    if (prev && Math.hypot(x - prev.x, z - prev.z) < C.spacing - 1e-6) return false;
    if (stand === "south") return [0.22, 0.45, 0.68, 0.88].every((a) => Math.abs(along - a) > 0.014);
    const portal = tier / B.tiers <= B.portalTier + 0.06 && (tier + 1) / B.tiers >= B.portalTier;
    return [-0.68, -0.34, 0, 0.34, 0.68].every((a) => Math.abs(2 * along - 1 - a) > (portal ? B.portalWidth / 120 : B.aisleWidth / 110));
  })).toBe(true);
});

it("clears the press box and angled suites even at the back of the bowl", () => {
  const base = CONFIG.fieldGoal.turfY - F.y0 - F.h;
  const walls = STADIUM_MASSING.volumes.map(({ outline, u, w, y0, eave }) => ({
    bottom: base + (y0 ?? 0), top: base + eave,
    ring: outline ?? [[u[0], w[0]], [u[0], w[1]], [u[1], w[1]], [u[1], w[0]]] as Pt[],
  }));
  const tall = C.sheet.rowPx / C.sheet.px * C.person + C.slump + C.jump;
  expect(Array.from(fanStrips()).flat().every(({ ends, y }) => ends.every(([x, z]) => {
    const [u, w] = toGrid(grid, x, z);
    return walls.every((wall) => wall.top < y || wall.bottom > y + tall || !pointInRing(u, w, wall.ring));
  }))).toBe(true);
});

it("cuts every row into short strips that face the field and leave the aisles open", () => {
  const strips = Array.from(fanStrips()).flat(), [cx, cz] = gridPoint(grid, (F.goalStart + F.goalEnd) / 2, (F.wEast + F.wWest) / 2);
  for (const { a, ends: [p, q], back, people } of strips) {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    expect(long).toBeLessThan((C.stripSeats + 1.5) * C.spacing);
    expect(long / people).toBeGreaterThan(C.person * 0.8); expect(long / people).toBeLessThan(C.person * 1.25);
    expect(back[0] * (cx - a.x) + back[1] * (cz - a.z)).toBeLessThan(0);
    expect(Math.hypot((p[0] + q[0]) / 2 - a.x, (p[1] + q[1]) / 2 - a.z)).toBeLessThan(C.rowGap + C.stripSeats * C.spacing / 2);
  }
  expect(strips.reduce((n, s) => n + s.people, 0)).toBeGreaterThan(15000); // a full house
  expect(strips.every(({ a }) => !a.visitor || (a.stand === "east" && a.along < 0.16))).toBe(true);
});

it("paints the visitors in their own colors and leaves the air over every head clear", () => {
  const paint = fanSheet(team, visitor);
  let next = paint.next();
  while (!next.done) next = paint.next();
  const { people, px, rowPx, clearPx, home } = C.sheet, line = people * px * 4;
  let red = 0;
  for (let i = 0; i < next.value.length; i += 4) {
    const y = Math.floor(i / line), [r, g, b, a] = next.value.subarray(i, i + 4);
    if (y % rowPx >= rowPx - clearPx) expect(a).toBe(0);
    if (r! > 60 && !g && !b) { red++; if (y < home * rowPx) throw new Error("a visitor among the home fans"); }
  }
  expect(red).toBeGreaterThan(10000);
});

it("builds a full house bit by bit in one draw call and clears it on exit", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const crowd = new FootballCrowd(scene);
    crowd.update(1);
    expect(scene.meshes).toHaveLength(0);
    crowd.show(team, visitor);
    crowd.update(1 / 60);
    expect(scene.meshes).toHaveLength(0);
    crowd.hide();
    crowd.show(team, visitor);
    for (let i = 0; i < 80; i++) crowd.update(1 / 60);
    expect(meshes(scene).map((m) => m.name)).toEqual(["footballFans"]);
    expect(triangles(scene)).toBeLessThan(8000);
    expect(scene.textures[0]!.wrapU).toBe(Texture.WRAP_ADDRESSMODE);
    crowd.dispose();
    expect(scene.meshes).toHaveLength(0);
    expect(scene.materials).toHaveLength(0);
    expect(scene.textures).toHaveLength(0);
  } finally { engine.dispose(); }
});

it("responds to the right team and settles after each reaction", () => {
  expect(crowdReaction("cheer", 0, 1)).toBe(1);
  expect(crowdReaction("cheer", 1, 1)).toBe(-1);
  expect(crowdReaction("groan", 0, 1)).toBe(-1);
  expect(crowdReaction("third", 1, 1)).toBeGreaterThan(0);
  for (const mood of ["third", "cheer", "groan", "wave"] as const) expect(Math.abs(crowdReaction(mood, 1, C.cheerSec + C.thirdSec))).toBe(0);
});

it("keeps both benches and the chains on the apron and cleans up Mr. C too", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const line = new FootballSideline(scene);
    line.update(1);
    expect(scene.meshes).toHaveLength(0);
    line.show(team, visitor);
    line.setMarkers(60, 51);
    for (let i = 0; i < 12; i++) line.update(1 / 60);
    for (const [name, distance] of [["footballFirst", 51], ["footballScrimmage", 60]] as const) {
      const { x, z } = scene.getMeshByName(name)!.position;
      const [u, w] = toGrid(grid, x, z);
      expect(u).toBeCloseTo(F.goalStart + distance);
      expect(w).toBeGreaterThan(F.wEast);
    }
    for (const mesh of meshes(scene)) for (const matrix of mesh.thinInstanceGetWorldMatrices()) {
      const { x, z } = matrix.getTranslation(), [, w] = toGrid(grid, x, z);
      expect(w > F.wEast || w < F.wWest).toBe(true);
    }
    expect(triangles(scene)).toBeLessThan(60000);
    line.react("cheer", 0);
    line.update(1);
    line.update(C.cheerSec);
    expect(scene.getMeshByName("footballBenchPlayer")!.position.y).toBe(0);
    line.dispose();
    expect(scene.meshes).toHaveLength(0);
    expect(scene.transformNodes).toHaveLength(0);
    expect(scene.skeletons).toHaveLength(0);
    expect(scene.materials.filter((m) => ["avatar", "crowd"].includes(m.name))).toHaveLength(0);
  } finally { engine.dispose(); }
});
