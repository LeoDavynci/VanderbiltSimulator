import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allAcademicBuildingIds } from "../../shared/professorDepartments";
import { RATED_PROFILES } from "../../shared/professorProfiles";
import { PROFESSOR_ROSTER } from "../../shared/professorRoster";
import { DEPARTMENT_LINES } from "../../src/npc/dialogue";
import { PROFESSOR_PORTRAITS } from "../../src/npc/professorPortraits";
import {
  chooseLocalNodes, footprintCenter, nearestBuildingSeats, pickActivity,
  pickInitialState, pickSpacedNode, pickSpacedSeat, professorLook,
  selectVisible, shuffleIndices, stepAlongRoute,
} from "../../src/npc/professorMath";
import { lookPieces } from "../../src/player/bodyShapes";
import { normalizeLook } from "../../src/player/character";
import type { Graph } from "../../src/props/sidewalkGraph";

describe("professor departments and roster", () => {
  it("maps every professor building ID to a real building in public/world/buildings.json", () => {
    const raw = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string }[] | { buildings: { id: string }[] };
    const list = Array.isArray(raw) ? raw : raw.buildings;
    const ids = new Set(list.map((b) => b.id));
    for (const id of allAcademicBuildingIds()) {
      expect(ids.has(id), `Missing building ID ${id}`).toBe(true);
    }
    for (const p of PROFESSOR_ROSTER) {
      expect(ids.has(p.buildingId), `Missing home building ${p.buildingId} for ${p.name}`).toBe(true);
      for (const alt of p.altBuildingIds ?? []) {
        expect(ids.has(alt), `Missing alt building ${alt} for ${p.name}`).toBe(true);
      }
    }
  });

  it("keeps each rated profile and assigns it a dialogue pool", () => {
    const profiles = Object.values(RATED_PROFILES).flat();
    expect(PROFESSOR_ROSTER.map(({ id, name }) => [id, name])).toEqual(profiles);
    expect(new Set(PROFESSOR_ROSTER.map((p) => p.id)).size).toBe(PROFESSOR_ROSTER.length);
    for (const p of PROFESSOR_ROSTER) expect(DEPARTMENT_LINES[p.dialogueDepartment]?.length, p.department).toBeGreaterThan(0);
  });
});

describe("professorMath pure helpers", () => {
  it("generates deterministic, faculty-appropriate looks", () => {
    const { id } = PROFESSOR_ROSTER.find((profile) => !PROFESSOR_PORTRAITS[profile.id])!;
    const a = professorLook(id);
    const b = professorLook(id);
    expect(a).toEqual(b);
    expect([1, 2]).toContain(a.top); // polo or long sleeve, never hoodie
    expect(a.hat).toBe(0);
    expect(a.headphones).toBe(0);
  });

  it("applies portrait options through the avatar's normal rendering path", () => {
    const rosterIds = new Set(PROFESSOR_ROSTER.map(({ id }) => id));
    for (const [id, portrait] of Object.entries(PROFESSOR_PORTRAITS)) {
      expect(rosterIds.has(Number(id))).toBe(true);
      const look = normalizeLook(professorLook(Number(id)));
      expect(look).toMatchObject(portrait);
      if (portrait.facialHair) expect(lookPieces(look).some((p) => p.key === `head.${portrait.facialHair}`)).toBe(true);
    }
  });

  it("picks valid activities respecting available seats and alternate buildings", () => {
    const zero = () => 0;
    expect(pickActivity(zero, { sit: 0.3, inside: 0.2, alt: 0.2 }, true, true)).toBe("sit");
    expect(pickActivity(zero, { sit: 0.3, inside: 0.2, alt: 0.2 }, false, true)).toBe("inside");
    expect(pickActivity(() => 0.99, { sit: 0.3, inside: 0.2, alt: 0.2 }, false, false)).toBe("walkHome");
  });

  it("advances along routes and stops cleanly at the destination", () => {
    const route = [[0, 0], [0, 10], [10, 10]] as const;
    const mid = stepAlongRoute(route, 0, 2, 2.5);
    expect(mid.done).toBe(false);
    expect(mid.x).toBeCloseTo(0);
    expect(mid.z).toBeCloseTo(5);
    expect(mid.yaw).toBeCloseTo(0);

    const turn = stepAlongRoute(route, 10, 5, 1);
    expect(turn.done).toBe(false);
    expect(turn.x).toBeCloseTo(5);
    expect(turn.z).toBeCloseTo(10);
    expect(turn.yaw).toBeCloseTo(Math.PI / 2);

    const end = stepAlongRoute(route, 18, 5, 1);
    expect(end.done).toBe(true);
    expect(end.x).toBeCloseTo(10);
    expect(end.z).toBeCloseTo(10);
  });

  it("filters local sidewalk nodes, building seats, and caps visible professors", () => {
    const graph: Graph = {
      xs: [0, 10, 100],
      zs: [0, 0, 100],
      adj: [[], [], []],
      cells: new Map(),
    };
    expect(chooseLocalNodes(graph, 0, 0, 20)).toEqual([0, 1]);
    expect(pickSpacedNode(graph, [0, 1, 2], [{ x: 0, z: 0 }, { x: 10, z: 0 }], 5, () => 0)).toBe(2);
    expect(footprintCenter([[0, 0], [10, 0], [10, 10], [0, 10]])).toEqual({ x: 5, z: 5 });

    const seats = [
      { x: 5, y: 0, z: 5, yaw: 0, height: 0.45, kind: "bench" as const },
      { x: 80, y: 0, z: 80, yaw: 0, height: 0.45, kind: "bench" as const },
    ];
    expect(nearestBuildingSeats(seats, 0, 0, 20)).toHaveLength(1);

    expect(selectVisible([{ idx: 2, dist: 50 }, { idx: 0, dist: 12 }, { idx: 1, dist: 25 }], 2)).toEqual([0, 1]);
  });

  it("shuffles cleanly, randomizes inside/outside spawning, and spaces seats apart", () => {
    let seed = 42;
    const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const perm = shuffleIndices(10, rng);
    expect(perm).toHaveLength(10);
    expect(new Set(perm).size).toBe(10);

    const counts = { inside: 0, sit: 0, walk: 0, idle: 0 };
    for (let i = 0; i < 400; i++) counts[pickInitialState(rng, true)]++;
    expect(counts.inside).toBeGreaterThan(60);
    expect(counts.sit).toBeGreaterThan(60);
    expect(counts.walk).toBeGreaterThan(40);
    expect(counts.idle).toBeGreaterThan(40);

    const seats = [
      { x: 0, y: 0, z: 0, yaw: 0, height: 0.45, kind: "chair" as const },
      { x: 1, y: 0, z: 0, yaw: 0, height: 0.45, kind: "chair" as const },
      { x: 10, y: 0, z: 0, yaw: 0, height: 0.45, kind: "chair" as const },
    ];
    const picked = pickSpacedSeat(
      seats,
      (s) => s.x === 0,
      [{ x: 1, z: 0 }],
      4,
      () => 0,
    );
    expect(picked?.x).toBe(10);
  });
});
