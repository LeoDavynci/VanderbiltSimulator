import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allAcademicBuildingIds, DEPARTMENT_HOMES, resolveDepartment } from "../../shared/professorDepartments";
import { PROFESSOR_LOOKS } from "../../shared/professorLooks";
import { PROFESSOR_ROSTER } from "../../shared/professorRoster";
import {
  chooseLocalNodes, footprintCenter, nearestBuildingSeats, pickActivity,
  pickInitialState, pickSpacedNode, pickSpacedSeat, professorLook,
  selectVisible, shuffleIndices, stepAlongRoute,
} from "../../src/npc/professorMath";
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

  it("has unique professor IDs and names with clean formatting across departments", () => {
    expect(PROFESSOR_ROSTER.length).toBeGreaterThanOrEqual(200);
    const ids = new Set<number>();
    const names = new Set<string>();
    const depts = new Set<string>();
    for (const p of PROFESSOR_ROSTER) {
      expect(ids.has(p.id)).toBe(false);
      expect(names.has(p.name.toLowerCase())).toBe(false);
      expect(p.name).not.toMatch(/^(dr\.|prof\.)/i);
      expect(p.name.split(" ").length).toBeGreaterThanOrEqual(2);
      expect(p.numRatings).toBeGreaterThanOrEqual(40);
      ids.add(p.id);
      names.add(p.name.toLowerCase());
      depts.add(p.department);
    }
    expect(depts.size).toBeGreaterThanOrEqual(20);
    expect(DEPARTMENT_HOMES.length).toBeGreaterThanOrEqual(40);
    const mcafee = PROFESSOR_ROSTER.find((p) => p.name === "Sean McAfee");
    expect(mcafee?.department).toBe("Mathematics");
    expect(mcafee?.buildingId).toBe("way/544413713");
  });

  it("applies pilot look overrides only to valid roster IDs", () => {
    const rosterIds = new Set(PROFESSOR_ROSTER.map((p) => p.id));
    for (const idStr of Object.keys(PROFESSOR_LOOKS)) {
      const id = Number(idStr);
      expect(rosterIds.has(id), `Look override ID ${id} missing from roster`).toBe(true);
    }
    const mcafeeLook = professorLook(2838696);
    expect(mcafeeLook.hairStyle).toBe(6); // bald
    expect(mcafeeLook.glasses).toBe(2); // square glasses
    const toddLook = professorLook(512403);
    expect(toddLook.female).toBe(true);
    expect(toddLook.hairStyle).toBe(3); // long
  });

  it("resolves canonical departments and aliases while skipping junk tags", () => {
    expect(resolveDepartment("Computer Science")?.buildingId).toBe("way/178414029");
    expect(resolveDepartment("Electrical Engineering & Computer Science")?.department).toBe("Computer Science");
    expect(resolveDepartment("Spanish")?.department).toBe("Languages");
    expect(resolveDepartment("Select department")).toBeNull();
    expect(resolveDepartment("TA")).toBeNull();
    expect(resolveDepartment("Not Specified")).toBeNull();
  });
});

describe("professorMath pure helpers", () => {
  it("generates deterministic, faculty-appropriate looks", () => {
    const a = professorLook(2021744);
    const b = professorLook(2021744);
    expect(a).toEqual(b);
    expect([1, 2]).toContain(a.top); // polo or long sleeve, never hoodie
    expect(a.hat).toBe(0);
    expect(a.headphones).toBe(0);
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
