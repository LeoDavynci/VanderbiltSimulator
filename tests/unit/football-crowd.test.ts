import { Mesh, NullEngine, Scene } from "@babylonjs/core";
import { expect, it } from "vitest";
import { STADIUM_MASSING } from "../../shared/fitStadium";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import type { Uniform } from "../../src/sim/footballTypes";
import { crowdReaction, FootballCrowd, footballSeats } from "../../src/systems/footballCrowd";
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
  expect(seats.length).toBeGreaterThan(C.count);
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
  expect(stadiumSeats().every(({ x, y, z }) => {
    const [u, w] = toGrid(grid, x, z);
    const top = y + (1 + C.size) * (C.height * (1 + C.slump) + C.jump);
    return walls.every((wall) => wall.top < y || wall.bottom > top || !pointInRing(u, w, wall.ring));
  })).toBe(true);
});

it("favors low, central seats and keeps one visitors' corner as quality rises", () => {
  const fill = footballSeats(1);
  let next = fill.next();
  while (!next.done) next = fill.next();
  const seats = next.value, first = seats.slice(0, 500), last = seats.slice(-500);
  expect(first.reduce((n, s) => n + s.tier, 0)).toBeLessThan(last.reduce((n, s) => n + s.tier, 0));
  const spread = (list: typeof seats) => list.reduce((n, s) => n + Math.abs(s.along - 0.5), 0);
  expect(spread(first)).toBeLessThan(spread(last));
  expect(seats.filter((s) => s.visitor).length).toBeGreaterThan(100);
  expect(seats.every((s) => !s.visitor || (s.stand === "east" && s.along < 0.16))).toBe(true);
});

it.each(Object.entries(CONFIG.quality.tiers))("builds %s in batches within the whole-bowl budget and clears it on exit", (_, { crowdMul }) => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const crowd = new FootballCrowd(scene, crowdMul);
    crowd.update(1);
    expect(scene.meshes).toHaveLength(0);
    expect(scene.materials).toHaveLength(0);
    crowd.show(team, visitor);
    crowd.update(1 / 60);
    expect(scene.meshes).toHaveLength(0);
    crowd.hide();
    crowd.show(team, visitor);
    for (let i = 0; i < 60; i++) crowd.update(1 / 60);
    expect(meshes(scene).map((m) => m.name).sort()).toEqual(["footballFans"]);
    expect(meshes(scene).reduce((n, m) => n + m.thinInstanceCount, 0)).toBe(Math.round(C.count * crowdMul));
    expect(triangles(scene)).toBeLessThan(60000 * crowdMul);
    crowd.dispose();
    expect(scene.meshes).toHaveLength(0);
    expect(scene.materials).toHaveLength(0);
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
