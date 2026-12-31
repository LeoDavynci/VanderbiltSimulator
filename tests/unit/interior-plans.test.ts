// The shared checks, run on every interior in shared/interiors and on the made-up test building.
// INTERIOR=<slug> npx vitest run tests/unit/interior-plans.test.ts checks one building.
import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { gridPoint, toGrid } from "../../shared/grid";
import { checkInterior, type CheckOptions } from "../../shared/interiorChecks";
import { layoutInterior, toPlanPx, toUw, type InteriorPlan, type PlanFrame, type PlanStair, type Uw } from "../../shared/interiorPlan";
import { ebiRoom } from "../../shared/interiors/ebiRooms";
import { EBI_RESIDENCE, EBI_UNITS } from "../../shared/interiors/ebi";
import { EBI_GAME } from "../../shared/interiors/ebiGame";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { CAMPUS_FITS_ACADEMIC } from "../../shared/campusFitsAcademic";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { CONFIG } from "../../src/core/config";
import { planFinishSheet } from "../../src/world/finishPart";
import { planSigns } from "../../src/world/planSigns";
import { buildPlanInterior, PLAN_DIMS, type PlanInteriorBuild } from "../../src/world/planInterior";
import { SIGNED_PLAN, TEST_OUTSIDE, TEST_PLAN, TURNING_STAIR } from "../fixtures/testInterior";
import { addSolid, bodyWalker } from "../support/walk";

const C = CONFIG.planInterior.check;
const S = { ...CONFIG.student, walk: CONFIG.avatar.gait.walkRef };
const OPTIONS: CheckOptions = { radius: S.radius, height: S.height, step: C.stepHeight, cell: C.cell, maxSlopeDeg: C.maxSlopeDeg, minStorey: C.minStorey, maxDoorGap: C.maxDoorGap, slabThickness: CONFIG.planInterior.slab, roomLight: C.roomLight };

/** What an interior costs with every floor and door in view. Meshes nobody sees (collision only) are left out. */
function interiorLoad(built: PlanInteriorBuild): { triangles: number; meshes: number; lamps: number } {
  const layers = [built, ...(built.storeys ?? [])];
  const drawn = [
    ...layers.flatMap((l) => [l.solid, l.detail, l.glow, l.glass]), built.clear, built.tintedWindows, built.exteriorWindows, built.backdrop, built.decals?.mesh, built.signs?.mesh,
    ...(built.screens ?? []).map((s) => s.mesh), ...(built.roomDoors ?? []).flatMap((d) => d.leaves.map((l) => l.data)), ...(built.elevators ?? []).flatMap((e) => e.cabin.leaves.map((l) => l.mesh)),
  ].filter((m) => m !== undefined && m.indices.length > 0);
  // Detail that only its own floor draws counts for the floor that has the most.
  const own = layers.filter((l) => l.ownDetail).map((l) => l.detail.indices.length / 3 + (l.swingDoors ?? []).reduce((n, d) => n + ((d.stall ? built.stallLeaf : built.swingLeaf)?.indices.length ?? 0) / 3, 0));
  const unseen = own.reduce((n, t) => n + t, 0) - Math.max(0, ...own);
  const swung = layers.flatMap((l) => [built.swingLeaf, built.stallLeaf].map((leaf, stall) => (l.swingDoors ?? []).filter((d) => Number(!!d.stall) === stall).length * (leaf?.indices.length ?? 0) / 3)).filter((n) => n > 0); // one mesh a floor for each kind
  return { triangles: drawn.reduce((sum, m) => sum + m!.indices.length / 3, 0) + swung.reduce((sum, n) => sum + n, 0) - unseen, meshes: drawn.length + swung.length, lamps: layers.reduce((sum, l) => sum + l.lights.length, 0) };
}

// Every check of a plan looks at the same build, and none changes it.
const builds = new WeakMap<InteriorPlan, PlanInteriorBuild>();
function buildOnce(plan: InteriorPlan): PlanInteriorBuild {
  if (!builds.has(plan)) builds.set(plan, buildPlanInterior(plan));
  return builds.get(plan)!;
}

function world(plan: InteriorPlan): { walk: (startY: number, route: readonly Uw[]) => { y: number; stuck?: string }; dispose: () => void } {
  const engine = new NullEngine(), scene = new Scene(engine);
  const built = buildOnce(plan);
  for (const data of [built.walk, built.ceilings, built.guardExtensions, built.clear, built.exteriorWindows, built.tintedWindows, ...[built, ...(built.storeys ?? [])].flatMap((s) => [s.solid, s.glass])]) addSolid(scene, data);
  const walk = bodyWalker(scene, (u, w) => gridPoint(plan.grid, u, w));
  return { walk, dispose: () => engine.dispose() };
}

for (const plan of [TEST_PLAN, ...INTERIOR_PLANS, EBI_GAME].filter((p) => !process.env.INTERIOR || p.slug === process.env.INTERIOR)) {
  describe(`${plan.slug} interior`, () => {
    const layout = layoutInterior(plan, PLAN_DIMS);

    it("has no plan mistakes, and every room and floor can be reached", () => {
      const outside = plan === TEST_PLAN ? TEST_OUTSIDE : fittedInteriorDoors(plan);
      expect(checkInterior(layout, { ...OPTIONS, outside })).toEqual([]);
    });

    it("stays within the detail limits", () => {
      const load = interiorLoad(buildOnce(plan)), limits = CONFIG.planInterior.limits;
      const numbers = Object.entries(limits).map(([what, limit]) => `${what} ${load[what as keyof typeof limits]} of ${limit}`).join(", ");
      expect(Object.entries(limits).filter(([what, limit]) => load[what as keyof typeof limits] > limit), `${plan.slug}: ${numbers}`).toEqual([]);
    });

    it("hangs no room number on the door next to its own", () => {
      const on = layout.floors.flatMap((f) => f.signs.filter(({ at: [u, w], y }) => f.pieces.some((p) => p.kind === "door" && p.y < y && p.y + p.h > y
        && u > p.u[0] - 0.1 && u < p.u[1] + 0.1 && w > p.w[0] - 0.1 && w < p.w[1] + 0.1)).map((s) => `${f.id}: ${s.text}`));
      expect(on).toEqual([]);
    });

    for (const [i, s] of layout.stairs.entries()) {
      it(`walks up and down stair ${i + 1} from ${layout.floors[s.from]!.id} to ${layout.floors[s.to]!.id}`, () => {
        const scene = world(plan);
        const lo = layout.floors[s.from]!.y, hi = layout.floors[s.to]!.y;
        const name = `stair ${layout.floors[s.from]!.id} to ${layout.floors[s.to]!.id}`;
        const up = scene.walk(lo, s.path);
        expect(up.stuck, `${name} up, feet at ${up.y.toFixed(2)}`).toBeUndefined();
        expect(Math.abs(up.y - hi), `${name} up, feet at ${up.y.toFixed(2)}`).toBeLessThan(0.2);
        const down = scene.walk(hi, [...s.path].reverse());
        expect(down.stuck, `${name} down, feet at ${down.y.toFixed(2)}`).toBeUndefined();
        expect(Math.abs(down.y - lo), `${name} down, feet at ${down.y.toFixed(2)}`).toBeLessThan(0.2);
        scene.dispose();
      });
    }

    if (plan.slug === "wyatt") {
      it("walks from the mall through the center aisle, up the stage steps and back", () => {
        const scene = world(plan);
        const path = [[296.3, 73], [303.6, 99], [303.6, 272], [389, 272], [389, 298], [303.6, 298]] as const;
        const route = path.map(point => toUw(plan.frame, point));
        try {
          const up = scene.walk(0, route);
          expect(up.stuck).toBeUndefined();
          expect(up.y).toBeCloseTo(1.3, 1);
          const down = scene.walk(up.y, route.reverse());
          expect(down.stuck).toBeUndefined();
          expect(down.y).toBeCloseTo(0, 1);
        } finally {
          scene.dispose();
        }
      });
    }

    if (["garland-hall", "calhoun-hall", "furman-hall"].includes(plan.slug)) {
      it("keeps perpendicular walls out of the clear width of doors and glazing", () => {
        const overlaps: string[] = [];
        for (const f of plan.floors) for (const wall of f.walls) for (const opening of wall.openings ?? []) {
          if (!["window", "fullGlass", "exteriorWindow", "door"].includes(opening.kind)) continue;
          for (const cross of f.walls) {
            if (wall.dir === cross.dir || cross.from > wall.at || cross.to < wall.at) continue;
            if (cross.at + cross.t / 2 <= opening.a || cross.at - cross.t / 2 >= opening.b) continue;
            overlaps.push(`${f.id} ${opening.name ?? opening.kind} on ${wall.dir} at ${wall.at} meets ${cross.at}`);
          }
        }
        expect(overlaps).toEqual([]);
      });

      it("prints floor rugs flat, shares the wall art sheet and includes the specified masonry", () => {
        const sheet = planFinishSheet(plan)!;
        expect(sheet.patterns).toEqual(expect.arrayContaining(["carpetTile", "ceilingLong", "wood", "tile"]));
        if (plan.slug !== "calhoun-hall") expect(sheet.patterns).toContain("brick");
        const prints = plan.floors.flatMap(f => (f.signs ?? []).map(sign => ({ floor: f, sign })));
        expect(prints.map(p => p.sign.style)).toEqual(expect.arrayContaining(["art", "directory", "notice", "rug"]));
        const { mesh } = planSigns(plan)!;
        expect(mesh.indices).toHaveLength(prints.length * 6);
        expect(mesh.uvs.every(n => n >= 0 && n <= 1)).toBe(true);
        prints.forEach(({ floor, sign }, i) => {
          if (sign.style !== "rug") return;
          const v = i * 12;
          for (let k = v; k < v + 12; k += 3) {
            expect(mesh.normals.slice(k, k + 3)).toEqual([0, 1, 0]);
            expect(mesh.positions[k + 1]).toBeCloseTo(floor.y + sign.y);
          }
          const length = (k: number) => Math.hypot(mesh.positions[v]! - mesh.positions[v + k]!, mesh.positions[v + 2]! - mesh.positions[v + k + 2]!);
          expect(length(3)).toBeCloseTo(sign.width);
          expect(length(9)).toBeCloseTo(sign.height);
        });
      });

      if (plan.slug === "garland-hall") {
        for (const [name, rise, path] of [
          ["north ramp", 0.9, [[757,180], [583,180]]],
          ["study landing", 0.9, [[739,545], [540,545]]],
          ["rear passage", 1.05, [[907,744], [1072,744]]],
          ["service ramp", 1.54, [[1726,660], [1726,267], [1727,138]]],
          ["service court", 1.54, [[1656,136], [1660,267], [1727,267], [1727,138]]],
        ] as const) {
          it(`walks the basement steps at the ${name} in both directions`, () => {
            const scene = world(plan), basement = layout.floors[0]!;
            const route = path.map(p => toUw(basement.frame, p));
            try {
              const up = scene.walk(basement.y, route);
              expect(up.stuck).toBeUndefined();
              expect(Math.abs(up.y - basement.y - rise)).toBeLessThan(0.08);
              const down = scene.walk(up.y, route.reverse());
              expect(down.stuck).toBeUndefined();
              expect(Math.abs(down.y - basement.y)).toBeLessThan(0.08);
            } finally {
              scene.dispose();
            }
          });
        }
        it("keeps slats and hanging lights out of the straight stair above the lower lobby", () => {
          const stair = plan.stairs!.find(s => s.from === "B" && s.shape === "straight")!;
          const [l, r, t, b] = stair.rect;
          const lobby = plan.floors.find(f => f.id === stair.from)!;
          expect(lobby.fixtures!.filter(({ y, rect: [x0, x1, z0, z1] }) =>
            y > 3 && x1 > l && x0 < r && z1 > t && z0 < b)).toEqual([]);
          expect(lobby.tubes!.filter(({ from: [x, z, y] }) =>
            y > 3 && x > l && x < r && z > t && z < b)).toEqual([]);
        });
      }

      if (plan.slug === "furman-hall") {
        for (const [entrance, aisle] of [[875, 750], [875, 990], [1125, 990], [1125, 1233]] as const) {
          it(`walks from the cross hall through 114 at ${entrance} to the stage via aisle ${aisle} and back`, () => {
            const scene = world(plan);
            const path = [[entrance, 1152], [entrance, 903], [aisle, 903], [aisle, 595], [995, 595]] as const;
            const route = path.map(point => toUw(plan.frame, point));
            try {
              const down = scene.walk(0, route);
              expect(down.stuck).toBeUndefined();
              expect(down.y).toBeCloseTo(-2.05, 1);
              const up = scene.walk(down.y, route.reverse());
              expect(up.stuck).toBeUndefined();
              expect(up.y).toBeCloseTo(0, 1);
            } finally {
              scene.dispose();
            }
          });
        }
        for (const side of ["west", "east"]) {
          it(`walks through the ${side} stage opening in 114 and back`, () => {
            const scene = world(plan);
            const route = [[832,584], [805,551], [776,532]].map(([u,v]) =>
              toUw(plan.frame, [side === "west" ? u! : 1987 - u!, v!]));
            try {
              const enter = scene.walk(-2.05, route);
              expect(enter.stuck).toBeUndefined();
              expect(enter.y).toBeCloseTo(-2.05, 1);
              const out = scene.walk(enter.y, route.reverse());
              expect(out.stuck).toBeUndefined();
              expect(out.y).toBeCloseTo(-2.05, 1);
            } finally {
              scene.dispose();
            }
          });
        }
      }

      it("pairs each entrance with a distinct return door and serves all five storeys", () => {
        const outside = fittedInteriorDoors(plan)!;
        expect(layout.floors.map(f => f.id)).toEqual(["B", "1", "2", "3", "4"]);
        expect(layout.exits).toHaveLength(outside.length);
        const matches = layout.exits.map(({ at: [u, w] }) => {
          const distances = outside.map(([a, b]) => Math.hypot(u - a, w - b));
          const nearest = Math.min(...distances);
          expect(nearest).toBeLessThan(plan.slug === "garland-hall" ? 3.5 : 1.6);
          return distances.indexOf(nearest);
        });
        expect(new Set(matches).size).toBe(outside.length);
        for (const f of plan.floors.slice(0, 4)) {
          expect(f.fixtures?.some(p => p.seat)).toBe(true);
          expect(f.signs?.some(p => p.style === "number")).toBe(true);
        }
      });
    }

    if (plan.slug === "commonsCenter") {
      it("centres all three thresholds on the fitted exterior doors", () => {
        const outside = fittedInteriorDoors(plan)!;
        expect(layout.exits).toHaveLength(3);
        for (const [u, w] of outside)
          expect(Math.min(...layout.exits.map(({ at }) => Math.hypot(at[0] - u, at[1] - w)))).toBeLessThan(0.01);
      });

      it("walks from both south doors up through the rotunda and servery to the west terrace and back", () => {
        const built = buildOnce(plan), scene = world(plan);
        const at = (x: number, y: number) => toUw(plan.frame, [x, y]);
        const entrance = (name: string, rise: number): Uw => {
          const door = built.exits.find(e => e.name === `Exit: ${name}`)!;
          expect(door.y - plan.elevation).toBeCloseTo(rise);
          const spawn = built.spawn(door);
          return toGrid(plan.grid, spawn.x, spawn.z);
        };
        try {
          const path = [
            entrance("Lobby", 0), at(30.5, 46), at(38.9, 46), entrance("Lounge", 0), at(38.9, 46),
            at(32.5, 46), at(32.5, 37), at(35.25, 18.55), at(35.25, 10.6), at(19, 10.6),
            at(18, 8), at(8.5, 8), at(8.5, 28.64), entrance("West terrace", 0.79),
          ];
          const up = scene.walk(0, path);
          expect(up.stuck).toBeUndefined();
          expect(up.y).toBeCloseTo(0.79, 1);
          const down = scene.walk(up.y, path.reverse());
          expect(down.stuck).toBeUndefined();
          expect(down.y).toBeCloseTo(0, 1);
          expect(scene.walk(0.79, [at(38.7, 24), at(38.7, 22)]).stuck).toBeDefined();
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "ebiResidence") {
      it("walks from the second-floor lift through the lounge and west passage to the suite bedrooms and back", () => {
        const scene = world(plan);
        const path = ([
          [-26.6, -3.6], [-25.65, -6], [-25.65, -11.15], [-23.5, -11.15],
          [-25.65, -11.15], [-25.65, -5.8], [-41.05, -5.8], [-41.05, -9],
          [-41.05, -7.8], [-33.7, -7.8],
        ] as const).map(point => toUw(plan.frame, point));
        try {
          for (const way of [path, [...path].reverse()]) {
            const result = scene.walk(layout.floors[1]!.y, way);
            expect(result.stuck).toBeUndefined();
            expect(result.y).toBeCloseTo(layout.floors[1]!.y, 1);
          }
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "grins") {
      it("lines up both exits with the fitted doors", () => {
        const outside = fittedInteriorDoors(plan)!;
        expect(outside).toHaveLength(2);
        expect(layout.exits).toHaveLength(2);
        expect(checkInterior(layout, { ...OPTIONS, outside, maxDoorGap: 0.1 })).toEqual([]);
      });

      it("walks from the glass entry through the cafe to the side door, and round the desk into the lounge, and back", () => {
        const scene = world(plan);
        const routes = [[[1880, 700], [1800, 1200], [1800, 1740], [2220, 1740]], [[1880, 700], [1600, 870], [1250, 870], [1230, 1100], [1360, 1250]], [[1880, 700], [1600, 870], [1100, 870], [860, 1050], [430, 1100]]] as const;
        try {
          for (const route of routes) {
            const path = route.map(([x, y]) => toUw(plan.frame, [x, y]));
            for (const way of [path, [...path].reverse()]) {
              const end = scene.walk(0, way);
              expect(end.stuck).toBeUndefined();
              expect(end.y).toBeCloseTo(0, 1);
            }
          }
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "stevenson") {
      const at = (x: number, y: number) => toUw(plan.frame, [x, y]);

      it("lines up both west doors and the east door with the fitted entrances", () => {
        const outside = fittedInteriorDoors(plan)!;
        expect(outside).toHaveLength(3);
        expect(layout.exits).toHaveLength(3);
        expect(checkInterior(layout, { ...OPTIONS, outside, maxDoorGap: 0.1 })).toEqual([]);
        const others = CAMPUS_FITS_ACADEMIC[plan.buildingId]!.doors!.filter((d) => d.name !== "Chemistry Building");
        expect(others.length).toBeGreaterThan(0);
      });

      it("walks through the lobby between the west and east doors along either side of the lifts", () => {
        const scene = world(plan);
        const routes = [[[1010, 60], [1010, 1000], [1015, 1570]], [[640, 60], [760, 90], [760, 460], [250, 560], [250, 1540], [1015, 1570]]] as const;
        try {
          for (const route of routes) {
            const path = route.map(([x, y]) => at(x, y));
            for (const way of [path, [...path].reverse()]) {
              const end = scene.walk(0, way);
              expect(end.stuck).toBeUndefined();
              expect(end.y).toBeCloseTo(0, 1);
            }
          }
        } finally {
          scene.dispose();
        }
      });

      it("climbs the open stair to the lifts on level 5 and comes back down, with the bay on the way", () => {
        const scene = world(plan), stair = layout.stairs[0]!, gallery = layout.floors[1]!.y;
        try {
          const path = [at(1010, 60), at(760, 311), ...stair.path, at(1020, 560), at(1090, 700), at(1090, 1080)];
          const up = scene.walk(0, path);
          expect(up.stuck, `feet at ${up.y.toFixed(2)}`).toBeUndefined();
          expect(up.y).toBeCloseTo(gallery, 1);
          const down = scene.walk(gallery, [...path].reverse());
          expect(down.stuck, `feet at ${down.y.toFixed(2)}`).toBeUndefined();
          expect(down.y).toBeCloseTo(0, 1);
          const bay = stair.runs![1]!.y1;
          const nook = scene.walk(bay, [at(800, 60), at(800, -120), at(1130, -120), at(560, -80)]);
          expect(nook.stuck).toBeUndefined();
          expect(nook.y).toBeCloseTo(bay, 1);
        } finally {
          scene.dispose();
        }
      });

      it("keeps people behind the balustrades and the glass", () => {
        const scene = world(plan), gallery = layout.floors[1]!.y;
        try {
          for (const [height, from, to] of [[gallery, [500, 520], [500, 300]], [gallery, [1150, 380], [1150, 200]], [0, [900, 1540], [500, 1800]], [0, [780, 80], [780, -150]]] as const) {
            expect(scene.walk(height, [at(from[0], from[1]), at(to[0], to[1])]).stuck, `${from} to ${to}`).toBeDefined();
          }
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "featheringill-hall") {
      it("keeps the 134 aisle and wall trim out of room 138 doorways", () => {
        const floor = plan.floors.find(f => f.id === "1")!;
        const ramps = floor.fixtures!.filter(f => f.uphill);
        expect(ramps.some(({ rect: [a, c, b, d] }) => a < 731 && c > 610 && b < 648 && d > 548)).toBe(false);
        const wall = floor.walls.find(w => w.openings?.some(o => o.name === "138"))!;
        const face = wall.at - wall.t / 2;
        const doors = wall.openings!.filter(o => o.name === "138");
        expect(doors).toHaveLength(2);
        for (const door of doors) {
          expect(floor.fixtures!.filter(({ rect: [left, right, start, end], y, h }) =>
            left < face && right > face - 1 && start < door.b && end > door.a && y < 2 && y + h > 0.1
          )).toEqual([]);
        }
      });

      it("pairs all nine entrances with distinct exterior doors within 1.25 m", () => {
        const outside = fittedInteriorDoors(plan)!;
        expect(outside).toHaveLength(9);
        expect(layout.exits).toHaveLength(outside.length);
        expect(checkInterior(layout, { ...OPTIONS, outside, maxDoorGap: 1.25 })).toEqual([]);
      });

      it("separates the exterior glazing from interior windows regardless of pane height", () => {
        const built = buildOnce(plan);
        expect(built.exteriorWindows?.positions.length).toBeGreaterThan(0);
        expect(built.tintedWindows?.positions.length).toBeGreaterThan(0);
        const paneAt = (id: string, x: number, y: number, height = 1.5) => {
          const floor = layout.floors.find((f) => f.id === id)!;
          const [u, w] = toUw(floor.frame, [x, y]);
          return floor.pieces.find((p) => p.u[0] <= u && p.u[1] >= u && p.w[0] <= w && p.w[1] >= w
            && p.y <= height && p.y + p.h >= height)?.kind;
        };
        expect(paneAt("1", 480, 918)).toBe("exteriorWindow");
        expect(paneAt("1", 958, 485)).toBe("exteriorWindow");
        expect(paneAt("1", 480, 837)).toBe("glass");
        for (const [x, y] of [[428, 735], [380, 850], [393, 735], [357, 850]] as const) {
          expect(paneAt("2", x, y, 0.1)).toBe("glass");
          expect(paneAt("2", x, y, 4)).toBe("glass");
        }
        expect(paneAt("3", 428, 772, 0.1)).toBe("sill");
        for (const id of ["2", "3"]) {
          expect(paneAt(id, 428, id === "3" ? 772 : 735)).toBe("glass");
          expect(paneAt(id, 808, 282)).toBe("exteriorWindow");
        }
      });

      it("walks from the tower doors through the atrium entrance to the café and north doors", () => {
        const scene = world(plan);
        try {
          const route = [
            [835, 871], [782, 866], [782, 832], [814, 832], [814, 866], [835, 871],
            [805, 832], [754, 832], [754, 789], [749, 730], [749, 617],
            [749, 602], [769, 602], [779, 602], [772, 587],
          ] as const;
          const end = scene.walk(0, route.map(([x, y]) => toUw(plan.frame, [x, y])));
          expect(end.stuck).toBeUndefined();
          expect(end.y).toBeCloseTo(0, 1);
        } finally {
          scene.dispose();
        }
      });

      it("walks both atrium approaches and the open fishbowl entrance", () => {
        const scene = world(plan);
        try {
          for (const lane of [816, 828]) {
            const route = [[753, lane], [661, lane], [646, 808], [533, 808], [533, 867]] as const;
            const path = route.map(([x, y]) => toUw(plan.frame, [x, y]));
            expect(scene.walk(0, path).stuck, String(lane)).toBeUndefined();
            expect(scene.walk(0, path.reverse()).stuck, String(lane)).toBeUndefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("fits the player through the teaching rooms and leaves each door approach clear", () => {
        const built = buildOnce(plan);
        const doors = built.roomDoors!.filter((d) => ["134", "136", "138", "110", "132", "129", "172", "131"].includes(d.name));
        const scene = world(plan);
        try {
          // Ready shows paired side entrances to 132 and 136 around the recessed auditorium.
          const locations = doors.map((d) => {
            const [x, y] = toPlanPx(plan.frame, toGrid(plan.grid, d.x, d.z));
            return [d.name, Math.round(x * 2) / 2, Math.round(y), d.leaves.length];
          });
          expect(locations.sort()).toEqual([
            ["132", 333, 740, 1], ["132", 442, 739, 1], ["136", 620, 739, 1], ["136", 732, 741, 1],
            ["134", 484.5, 727, 2], ["134", 578.5, 727, 2],
            ["138", 732, 625, 1], ["138", 732, 643, 1], ["110", 427, 837, 1], ["110", 327, 847, 1],
            ["129", 371, 632, 1], ["129", 444, 625, 1],
            ["131", 288, 776, 1],
            ["172", 867, 74, 2], ["172", 867, 160, 2], ["172", 873, 184, 1],
          ].sort());
          for (const door of doors) {
            expect(door.height).toBeGreaterThan(S.height);
            expect(door.width / door.leaves.length).toBeGreaterThan(2 * S.radius);
            const approach = (offset: number) => toGrid(plan.grid, door.x - door.tz * offset, door.z + door.tx * offset);
            const through = scene.walk(0, [approach(-1.1), approach(1.1)]);
            expect(through.stuck, JSON.stringify([door.name, ...toPlanPx(plan.frame, approach(0))])).toBeUndefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("walks from E3 through the Motorsports door and along the bench aisle", () => {
        const scene = world(plan);
        try {
          const route = [324, 302, 288, 274, 240, 204].map(x => toUw(plan.frame, [x, 776]));
          expect(scene.walk(0, route).stuck).toBeUndefined();
          expect(scene.walk(0, route.reverse()).stuck).toBeUndefined();
        } finally {
          scene.dispose();
        }
      });

      it("ends both the west stair and E3 at floor 3", () => {
        expect(plan.floors.map(f => f.id)).toEqual(["B", "1", "2", "3"]);
        const stops = buildOnce(plan).elevators!.filter(e => e.car === "E3");
        expect(stops.map(e => e.floor)).toEqual(["1", "2", "3"]);
        expect(stops[0]!.nx).toBeCloseTo(-stops[1]!.nx);
        expect(stops[0]!.nz).toBeCloseTo(-stops[1]!.nz);
        expect(plan.stairs!.some(s => s.to === "4")).toBe(false);
      });

      it("keeps the bridge room separate from the bowed walkway", () => {
        const scene = world(plan);
        try {
          for (const y of [4.25, 8.5]) {
            const path = (a: number, b: number) => [a, b].map(x => toUw(plan.frame, [x, 805]));
            expect(scene.walk(y, path(385, 403)).stuck).toBeUndefined();
            expect(scene.walk(y, path(448, 435)).stuck).toBeDefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("fits a pair of divided leaves in the atrium entry beside 110", () => {
        const entry = buildOnce(plan).roomDoors!.find(d => d.name === "Atrium")!;
        expect(entry.leaves).toHaveLength(2);
        for (const { data } of entry.leaves) {
          const heights = new Set(data.positions.filter((_, i) => i % 3 === 1).map(h => h.toFixed(2)));
          expect(heights.has((CONFIG.planInterior.handle - CONFIG.planInterior.casing).toFixed(2))).toBe(true);
          expect(heights.has((CONFIG.planInterior.handle + CONFIG.planInterior.casing).toFixed(2))).toBe(true);
        }
      });

      it("keeps the curved balcony walkable up to the rail on both gallery levels", () => {
        const scene = world(plan);
        try {
          for (const y of [4.25, 8.5]) {
            const route = [447, 462, 481].map((x) => toUw(plan.frame, [x, 802]));
            const end = scene.walk(y, route);
            expect(end.stuck).toBeUndefined();
            expect(end.y).toBeCloseTo(y, 1);
          }
        } finally {
          scene.dispose();
        }
      });

      it("provides seats in the atrium, tiered lecture hall and both galleries", () => {
        const built = buildOnce(plan);
        const hall = built.seats!.filter((seat) => {
          const [a,b] = toPlanPx(plan.frame, toGrid(plan.grid,seat.x,seat.z));
          return a > 444 && a < 619 && b > 547 && b < 751;
        });
        expect(hall).toHaveLength(120);
        expect(new Set(hall.map((s) => s.y)).size).toBe(8);
        expect(built.seats?.some((seat) => seat.y > 1)).toBe(true);
        expect(built.seats?.some((seat) => seat.y === 0)).toBe(true);
        for (const id of ["2", "3"]) {
          const gallery = built.storeys?.find((f) => f.id === id);
          expect(gallery?.seats?.some((seat) => seat.y === gallery.y)).toBe(true);
        }
      });

      it("walks the lecture hall aisle from the rear doors to the screen", () => {
        const scene = world(plan);
        const at = (row: number) => toUw(plan.frame, [456, row]);
        try {
          const rear = scene.walk(0, [toUw(plan.frame, [484, 765]), toUw(plan.frame, [484, 699]), at(699)]);
          expect(rear.stuck).toBeUndefined();
          expect(rear.y).toBeCloseTo(1.085, 1);
          const front = scene.walk(rear.y, [at(699), at(685), toUw(plan.frame,[469,630]), toUw(plan.frame,[486,580])]);
          expect(front.stuck).toBeUndefined();
          expect(front.y).toBeCloseTo(0, 1);
        } finally {
          scene.dispose();
        }
      });
    }

    if (plan.slug === "memorialGym") {
      // Court meters (x east, y south) to grid; heights are over the court floor, 3 m below the ground floor.
      const [cu, cw] = plan.arena!.centre, court = plan.arena!.floor;
      const at = (path: readonly (readonly [number, number])[]): Uw[] => path.map(([x, y]) => [cu + x, cw + y]);
      const routes: [string, number, [number, number][], number][] = [
        ["north concourse, down the aisle and up onto the court", 3, [[-11.6, -36.5], [-11.6, -33], [-11.6, -13], [0, 0]], 0],
        ["court up the student side to its concourse", 0, [[0, 0], [8.8, 11], [8.8, 13.3], [11.6, 13.4], [11.6, 34], [11.6, 37]], 3],
        ["east tunnel to the end stand and the court", 3, [[47, 0], [34, 0], [31.95, 0], [31.95, 5.2], [21, 5.2], [15.5, 5.2]], 0],
        ["west tunnel up the benches", 3, [[-47, 0], [-34, 0], [-31.95, 0], [-31.95, -5.2], [-52.9, -5.2]], 11.43],
        ["second tier down to its rail", 8.6, [[4.1, -38.2], [4.1, -36], [4.1, -27]], 5.45],
        ["third tier down to its rail", 14.94, [[-4.1, 38.2], [-4.1, 36], [-4.1, 27]], 9.7],
        ["press level out to the gallery and along it", 14.94, [[21.9, -38.2], [21.9, -22.5], [19.5, -23.6], [10, -26.9], [0, -28.2], [-10, -26.9], [-19.5, -23.6], [-21.9, -22.5]], 14.94],
        ["behind the east balcony, through its tunnel and down the middle aisle", 14.94, [[54.5, -20], [54.5, 0], [45, 0], [37, 0]], 10.6],
        ["lobby to the student stand", 3, [[0, 47], [0, 37], [4.1, 36.5], [4.1, 33]], 2.8],
        ["upper lobby to the second tier", 8.6, [[0, 41.5], [0, 38.2], [4.1, 38.2], [4.1, 36]], 8.4],
      ];
      for (const [name, from, path, to] of routes) {
        it(`walks ${name}, both ways`, () => {
          const scene = world(plan);
          try {
            for (const [a, b, route] of [[from, to, path], [to, from, [...path].reverse()]] as const) {
              const end = scene.walk(a + court + 0.15, at(route));
              expect(end.stuck, `feet at ${(end.y - court).toFixed(2)}`).toBeUndefined();
              expect(Math.abs(end.y - court - b), `feet at ${(end.y - court).toFixed(2)}`).toBeLessThan(0.3);
            }
          } finally {
            scene.dispose();
          }
        });
      }

      it("stops at the balcony rail, the tunnel walls and the gallery rail", () => {
        const scene = world(plan);
        try {
          for (const [from, path] of [[5.45, [[0, -27.2], [0, -24]]], [14.94, [[0, -28.2], [0, -24]]], [14.94, [[48, 0], [48, 4]]], [3, [[-7, 36.5], [-7, 32]]]] as const) {
            const end = scene.walk(from + court + 0.15, at(path));
            expect(end.stuck, `${String(path)}, feet at ${(end.y - court).toFixed(2)}`).toBeDefined();
          }
        } finally {
          scene.dispose();
        }
      });

      it("draws no stair rail inside the wall of the next flight up", () => {
        for (const f of layout.floors) {
          const walls = f.pieces.filter((p) => p.kind === "wall");
          for (const r of f.pieces.filter((p) => p.kind === "rail")) for (const w of walls) {
            const u = Math.min(r.u[1], w.u[1]) - Math.max(r.u[0], w.u[0]), v = Math.min(r.w[1], w.w[1]) - Math.max(r.w[0], w.w[0]);
            expect(Math.max(u, v) > 0.5 && Math.min(u, v) > 0.07, `floor ${f.id}`).toBe(false);
          }
        }
      });

      it("seats the rows of the seating chart, and keeps every outline opening", () => {
        const rows = Object.fromEntries(plan.arena!.tiers.map((t) => [t.name, t.rows]));
        expect(rows).toMatchObject({ "north lower": 23, "south lower": 23, "north second": 14, "south second": 14, "north third": 12, "east chairs": 11, "west benches": 26, "west balcony": 22 });
        for (const f of plan.floors) expect(f.walls.flatMap((w) => w.openings ?? []).filter((o) => o.kind === "open").length, f.id).toBe({ 1: 4, 2: 0, 3: 2, 4: 6 }[f.id]);
        expect(layout.exits).toHaveLength(4);
      });
    }

    it("stands the player on the floor inside every exit and elevator", () => {
      const built = buildOnce(plan), scene = world(plan);
      for (const door of [...built.exits, ...(built.elevators ?? []).map((e) => ({ ...e, ...e.arrive, nx: 0, nz: 0, name: e.name }))]) {
        const at = toGrid(plan.grid, door.x + door.nx, door.z + door.nz);
        const feet = scene.walk(door.y - plan.elevation, [at]);
        expect(Math.abs(feet.y - (door.y - plan.elevation)), `${door.name}, feet at ${feet.y.toFixed(2)}`).toBeLessThan(0.2);
      }
      for (const door of built.exits) { // nobody appears behind the next wall
        const at = built.spawn(door), inside = toGrid(plan.grid, door.x + door.nx * S.radius, door.z + door.nz * S.radius);
        expect(scene.walk(door.y - plan.elevation, [inside, toGrid(plan.grid, at.x, at.z)]).stuck, door.name).toBeUndefined();
      }
      scene.dispose();
    });
  });
}

describe("plan frames and checks", () => {
  it("places signs at their own floor heights and clips trim at the lift", () => {
    const built = buildPlanInterior(SIGNED_PLAN);
    const sheet = built.decals!;
    expect(sheet.mesh.indices).toHaveLength(3 * 6);
    expect(sheet.mesh.uvs.every(v => v >= 0 && v <= 1)).toBe(true);
    SIGNED_PLAN.floors.forEach((f, i) => {
      expect(sheet.mesh.positions[i * 12 + 1]).toBeCloseTo(f.y + 2.34);
    });
    // The test lift is at u=12. The base moulding stops either side of its doorway.
    const mesh = built.detail;
    const ends = mesh.positions.filter((_, i) => i % 3 === 2 && mesh.colors[Math.floor(i / 3) * 4] === 0.1);
    expect(ends.length).toBeGreaterThan(0);
    expect(ends.every(z => Math.abs(z - 12) >= PLAN_DIMS.elevatorWidth / 2 - 0.001)).toBe(true);
  });

  it("maps pixels to the grid and back for every heading", () => {
    for (const top of ["+u", "+w", "-u", "-w"] as const) {
      const frame: PlanFrame = { px: [30, 40], uw: [5, -2], pxPerM: 8, top };
      const [x, y] = toPlanPx(frame, toUw(frame, [110, 8]));
      expect(x).toBeCloseTo(110);
      expect(y).toBeCloseTo(8);
    }
    // Top facing south: a pixel to the right is then to the west.
    expect(toUw({ px: [0, 0], uw: [0, 0], pxPerM: 10, top: "-u" }, [10, 0])[1]).toBeCloseTo(-1);
  });

  const problems = (change: (plan: InteriorPlan) => InteriorPlan): string[] => checkInterior(layoutInterior(change(TEST_PLAN), PLAN_DIMS), OPTIONS);

  it("gives a room its own lamp where the placed ones leave it dark, and reports one left unlit", () => {
    const far = { ...TEST_PLAN, lightRange: 5, floors: TEST_PLAN.floors.map((f) => (f.y ? f : { ...f, lights: [[40, 40, 2.5]] as const })) };
    const layout = layoutInterior(far, PLAN_DIMS), ground = layout.floors.find((f) => f.y === 0)!;
    expect(ground.lights).toMatchObject([{ at: ground.rooms[0]!.at, height: 2.5 }, ...ground.rooms.slice(1).map((r) => ({ at: r.at }))]);
    expect(checkInterior(layout, OPTIONS)).toEqual([]);
    ground.lights.length = 1;
    expect(checkInterior(layout, OPTIONS)).toEqual(["lift lobby", "study", "hall"].map((name) => `room "${name}" on floor 1 is unlit, put a lamp within 5 m`));
  });

  it("dims lamps that crowd together on a floor with many, and no others", () => {
    const lit = (count: number, gap: number): number[] => {
      const lights = Array.from({ length: count }, (_, i) => [20 + i * gap, 80] as const);
      return buildPlanInterior({ ...TEST_PLAN, arena: undefined, floors: TEST_PLAN.floors.map((f) => (f.y ? f : { ...f, lights, rooms: [] })) }).lights.map((l) => l.intensity / CONFIG.planInterior.lightIntensity);
    };
    const { surfaceLamps, evenLight } = CONFIG.planInterior;
    expect(lit(surfaceLamps, 1).every((share) => share === 1)).toBe(true);
    const crowded = lit(surfaceLamps + 1, 1);
    expect(Math.max(...crowded)).toBeLessThan(evenLight / surfaceLamps * 1.2);
    expect(lit(surfaceLamps + 1, 1000).every((share) => share === 1)).toBe(true);
  });

  it("preserves an opening at a wall end without repairing an authored overhang", () => {
    const layout = (from: number, crossing: number) => layoutInterior({
      ...TEST_PLAN,
      stairs: [], elevators: [],
      floors: [{
        ...TEST_PLAN.floors.find((floor) => floor.y === 0)!,
        walls: [
          { dir: "x", at: 30, from, to: 100, t: 2, openings: [{ kind: "door", a: 20, b: 35 }] },
          { dir: "y", at: crossing, from: 25, to: 40, t: 2 },
        ],
      }],
    }, PLAN_DIMS);
    expect(layout(20, 25).problems).toEqual([]);
    expect(layout(25, 20).problems).toContainEqual(expect.stringContaining("off the end of its wall"));
  });

  it("stops people at diagonal and curved walls and lets them through their doors", () => {
    const layout = layoutInterior(TEST_PLAN, PLAN_DIMS), floor = layout.floors[2]!;
    const office = floor.hinged.find((d) => d.name === "corner office")!;
    expect(Math.hypot(...office.along)).toBeCloseTo(1);
    expect(office.along[0] / office.along[1]).toBeCloseTo(56 / 80); // up 56 pixels over 80 across
    const at = (x: number, y: number) => toUw(TEST_PLAN.frame, [x, y]);
    const door = office.centre, side = (by: number): Uw => [door[0] + office.along[1] * by, door[1] - office.along[0] * by];
    const scene = world(TEST_PLAN);
    for (const route of [[side(1.5), side(-1.5)], [side(-1.5), side(1.5)], [at(45, 105), at(27, 128), at(14, 146)]]) {
      const end = scene.walk(floor.y, route);
      expect(end.stuck).toBeUndefined();
      expect(end.y).toBeCloseTo(floor.y, 1);
    }
    for (const route of [[at(120, 140), at(150, 158)], [at(8, 98), at(8, 130)], [at(60, 150), at(30, 150)]]) expect(scene.walk(floor.y, route).stuck).toBeDefined();
    scene.dispose();
  });

  it("walks both ways through automatic single and double leaves, named doors and cased gaps", () => {
    const source = TEST_PLAN.floors.find((f) => f.y === 0)!;
    const plan: InteriorPlan = { ...TEST_PLAN, elevation: 0, stairs: [], elevators: [], floors: [{
      id: "1", y: 0, slabs: source.slabs,
      walls: [{ dir: "x", at: 55, from: 0, to: 200, t: 2, openings: [
        { kind: "door", a: 20, b: 30, hinge: "b", into: "top" },
        { kind: "door", a: 45, b: 65, hinge: "both", into: "bottom" },
        { kind: "door", a: 80, b: 90, name: "office" },
        { kind: "door", a: 105, b: 115 },
        { kind: "open", a: 135, b: 145 },
        { kind: "shut", a: 165, b: 175 },
      ] }],
    }] };
    const [floor] = layoutInterior(plan, PLAN_DIMS).floors;
    expect(floor!.swings.map(({ hang }) => hang)).toEqual([1, 0]);
    expect(buildPlanInterior(plan).swingDoors).toHaveLength(2);
    const scene = world(plan);
    try {
      for (const x of [25, 55, 85, 110, 140, 170]) {
        const route = [toUw(plan.frame, [x, 40]), toUw(plan.frame, [x, 70])];
        expect(Boolean(scene.walk(0, route).stuck), `x=${x} forward`).toBe(x === 170);
        expect(Boolean(scene.walk(0, [...route].reverse()).stuck), `x=${x} backward`).toBe(x === 170);
      }
    } finally {
      scene.dispose();
    }
  });

  it("hangs a leaf in a slanted wall that people walk through both ways", () => {
    const source = TEST_PLAN.floors.find((f) => f.y === 0)!;
    const plan: InteriorPlan = { ...TEST_PLAN, elevation: 0, stairs: [], elevators: [], floors: [{
      id: "1", y: 0, slabs: source.slabs, walls: [],
      paths: [{ points: [[60, 30], [120, 80]], t: 2, openings: [{ kind: "door", a: 30, b: 40, hinge: "a", into: "right", sign: { text: "12B", on: "left" } }] }],
    }] };
    const [floor] = layoutInterior(plan, PLAN_DIMS).floors, [leaf] = floor!.swings, [sign] = floor!.signs;
    expect(leaf!.along[0] * leaf!.into[0] + leaf!.along[1] * leaf!.into[1]).toBeCloseTo(0);
    expect(sign!.facing[0] * leaf!.into[0] + sign!.facing[1] * leaf!.into[1]).toBeCloseTo(-1); // drawn on the other side of the wall
    const scene = world(plan);
    const route = [1.2, -1.2].map((m): [number, number] => [leaf!.centre[0] + leaf!.into[0] * m, leaf!.centre[1] + leaf!.into[1] * m]);
    for (const way of [route, [...route].reverse()]) expect(scene.walk(0, way).stuck).toBeFalsy();
    scene.dispose();
  });

  it("hangs a room number beside the latch, over the door where there is no wall beside it, and on shut doors", () => {
    const source = TEST_PLAN.floors.find((f) => f.y === 0)!;
    const sign = { text: "101", on: "bottom" as const };
    const plan = (from: number, to: number, opening: object): InteriorPlan => ({ ...TEST_PLAN, elevation: 0, stairs: [], elevators: [], floors: [{
      id: "1", y: 0, slabs: source.slabs, walls: [{ dir: "x", at: 55, from, to, t: 2, openings: [{ kind: "door", a: 80, b: 90, sign, ...opening }] }],
    }] });
    const hung = (p: InteriorPlan): { x: number; below: boolean; y: number }[] => layoutInterior(p, PLAN_DIMS).floors[0]!.signs.map(({ at, y }) => {
      const [x, down] = toPlanPx(p.frame, at);
      return { x, below: down > 55, y };
    });
    const eye = PLAN_DIMS.sign.y;
    expect(hung(plan(0, 200, { hinge: "a", into: "top" }))).toEqual([{ x: expect.closeTo(90 + (PLAN_DIMS.casing + PLAN_DIMS.sign.gap + PLAN_DIMS.sign.width / 2) * TEST_PLAN.frame.pxPerM), below: true, y: eye }]);
    for (const opening of [{ hinge: "b", into: "top" }, { kind: "shut", hinge: "b" }]) expect(hung(plan(0, 200, opening))[0]).toMatchObject({ below: true, y: eye });
    expect(hung(plan(0, 200, { hinge: "b", into: "top" }))[0]!.x).toBeLessThan(80);
    expect(hung(plan(80, 200, { hinge: "b", into: "top" }))[0]!.x).toBeGreaterThan(90); // no wall on the latch side
    const [over] = hung(plan(80, 90, {}));
    expect(over!.x).toBeCloseTo(85);
    expect(over!.y).toBeGreaterThan(PLAN_DIMS.doorHeight);
    const { signs, swingLeaf } = buildPlanInterior(plan(0, 200, { hinge: "a", into: "top" }));
    expect(signs!.mesh.positions!.length).toBeGreaterThan(0);
    expect(swingLeaf).toBeDefined();
    expect(buildPlanInterior(plan(0, 200, { sign: undefined })).signs).toBeUndefined();
  });

  it("joins a slanted wall to the walls its ends nearly touch, in both directions", () => {
    const first = TEST_PLAN.floors.find((f) => f.y === 0)!;
    const floor = (points: [number, number][], walls = first.walls) =>
      layoutInterior({ ...TEST_PLAN, floors: TEST_PLAN.floors.map((f) => (f === first ? { ...f, walls, paths: [{ points, t: 2 }] } : f)) }, PLAN_DIMS).floors[1]!;
    const joined = floor([[4, 120], [40, 156]]).slanted;
    expect(joined).toHaveLength(3); // the wall and a post at each end
    expect(joined[0]!.run.map((p) => toPlanPx(TEST_PLAN.frame, p).map(Math.round))).toEqual([[0, 120], [40, 160]]);
    const stub = floor([[20, 100], [60, 140]], [...first.walls, { dir: "x", at: 120, from: 0, to: 37, t: 2 }]);
    const piece = stub.pieces.find((p) => Math.abs(p.u[0] - 3.9) < 0.01 && p.w[0] < 0.2)!;
    expect(piece.w[1]).toBeCloseTo(4);
  });

  it("puts exits and lifts in slanted walls", () => {
    const turned = (turn: number): InteriorPlan => ({
      ...TEST_PLAN, elevators: [{ car: "T1", at: [100, 125], faces: "bottom", turn, floors: ["1", "2"] }],
      floors: TEST_PLAN.floors.map((f) => (f.id === "B" ? f : { ...f, paths: [{ points: [[90, 115], [110, 135]], t: 2 }] })),
    });
    const layout = layoutInterior(turned(45), PLAN_DIMS);
    expect(layout.problems).toEqual([]);
    expect(layout.elevators[0]!.out[0]).toBeCloseTo(-Math.SQRT1_2); // down and to the left on the plan
    expect(layout.elevators[0]!.out[1]).toBeCloseTo(-Math.SQRT1_2);
    expect(checkInterior(layout, OPTIONS).filter((p) => p.includes("T1"))).toEqual([]);
    expect(buildPlanInterior(turned(45)).elevators![0]!.nx).toBeCloseTo(-Math.SQRT1_2);
    expect(layoutInterior(turned(0), PLAN_DIMS).problems).toContain("floor 1: elevator T1 has no wall at its doors");
    const cut = problems((plan) => ({ ...plan, floors: plan.floors.map((f) => (f.y ? f : { ...f, paths: [{ points: [[170, 160], [200, 140]], t: 3, openings: [{ kind: "exit", name: "Corner door", out: "bottom", a: 10, b: 24 }] }] })) }));
    expect(cut).toEqual([]);
  });

  it("sets each elevator stop on its own floor's wall, and leaves them alone when the walls line up", () => {
    const [low, high] = [0, 1].map((i) => ({ id: `${i + 1}`, y: i * 4, slabs: TEST_PLAN.floors.find((f) => f.y === 0)!.slabs }));
    const plan = (shift: number): InteriorPlan => ({ ...TEST_PLAN, elevation: 0, stairs: [], elevators: [{ car: "K", at: [100, 55], faces: "bottom", floors: ["1", "2"] }],
      floors: [{ ...low!, walls: [{ dir: "x", at: 55, from: 0, to: 200, t: 1 }] }, { ...high!, walls: [{ dir: "x", at: 55 + shift, from: 0, to: 200, t: 1 }] }] });
    const stops = (shift: number) => buildPlanInterior(plan(shift)).elevators!;
    expect(stops(0)[0]!.cabin).toMatchObject({ x: expect.closeTo(gridPoint(TEST_PLAN.grid, ...toUw(TEST_PLAN.frame, [100, 55]))[0]) });
    for (const px of [-4, 0, 4]) {
      const [first, second] = stops(px), moved = (second!.x - first!.x) * first!.nx + (second!.z - first!.z) * first!.nz;
      expect(moved).toBeCloseTo(px / TEST_PLAN.frame.pxPerM);
      expect(second!.cabin.x - first!.cabin.x).toBeCloseTo(second!.x - first!.x);
    }
  });

  it("stands furniture at any angle, with seats that face the right way and solid pieces in the way", () => {
    const at = (x: number, y: number) => toUw(TEST_PLAN.frame, [x, y]);
    const [, ground] = layoutInterior(TEST_PLAN, PLAN_DIMS).floors;
    expect(ground!.seats).toHaveLength(6);
    for (const { at: [u, w], facing, table } of ground!.seats.slice(0, 3)) {
      const [tu, tw] = at(30, 60), away = Math.hypot(tu - u, tw - w);
      expect((tu - u) / away * facing[0] + (tw - w) / away * facing[1]).toBeCloseTo(1); // chairs look at their table
      expect(table).toBeDefined();
    }
    for (const seat of ground!.seats.slice(3)) expect(seat.facing.map((v) => Math.round(v * 100))).toEqual([-71, 71]); // down and right
    const [sofa] = buildPlanInterior(TEST_PLAN).seats!.filter((s) => !s.laptop).slice(-1);
    const [x, z] = gridPoint(TEST_PLAN.grid, -Math.SQRT1_2, Math.SQRT1_2);
    expect([Math.sin(sofa!.yaw), Math.cos(sofa!.yaw)]).toEqual([expect.closeTo(x), expect.closeTo(z)]);
    const scene = world(TEST_PLAN);
    expect(scene.walk(0, [at(112, 45), at(80, 8)]).stuck).toBeDefined();
    scene.dispose();
    const boxed = problems((plan) => ({ ...plan, floors: plan.floors.map((f) => (f.y ? f : { ...f, furniture: [{ kind: "bookcase", at: [36, 90], size: [2] }] })) }));
    expect(boxed).toContainEqual(expect.stringContaining('room "parlor"'));
  });

  it("builds tall headers and dividers that stop short of the ceiling", () => {
    const [basement] = layoutInterior(TEST_PLAN, PLAN_DIMS).floors;
    expect(basement!.pieces.some((p) => p.y === 3)).toBe(true);
    expect(basement!.pieces.some((p) => p.y === 0 && p.h === 2.2)).toBe(true);
  });

  it("leaves the atrium open up to the canopy and keeps solid furniture in the walk checks", () => {
    const built = buildPlanInterior(TEST_PLAN);
    expect(built.isolateLights).toBe(true);
    const scene = world(TEST_PLAN);
    try {
      // Drop from just above gallery height, over the middle of the hole.
      const at = toUw(TEST_PLAN.frame, [60, 36]);
      expect(scene.walk(4.25, [at]).y).toBeLessThan(4);
      expect(scene.walk(8.45, [at]).y).toBeCloseTo(8.4, 1);
      expect(scene.walk(0.75, [at]).y).toBeCloseTo(0.7, 1);
    } finally {
      scene.dispose();
    }
    expect(problems((p) => ({ ...p, floors: p.floors.map((f) => f.id === "1"
      ? { ...f, rooms: [{ name: "table", at: [60, 36] }] } : f) }))).toContainEqual(expect.stringContaining("inside a wall"));
  });

  it("lays out a turning stair with skewed flights that can be walked both ways", () => {
    const plan: InteriorPlan = { ...TEST_PLAN, stairs: [TEST_PLAN.stairs![0]!, TURNING_STAIR] };
    const layout = layoutInterior(plan, PLAN_DIMS), [low, high] = [layout.floors[1]!, layout.floors[2]!];
    const stair = layout.stairs[1]!;
    expect(layout.problems).toEqual([]);
    // Each flight rises by its share of the steps, and the last one ends on the upper floor.
    expect(stair.runs!.map((r) => Number((r.y1 - low.y).toFixed(3)))).toEqual([2.1, 4.2]);
    const scene = world(plan);
    try {
      const up = scene.walk(low.y, stair.path);
      expect(up.stuck, `feet at ${up.y.toFixed(2)}`).toBeUndefined();
      expect(Math.abs(up.y - high.y)).toBeLessThan(0.2);
      const down = scene.walk(high.y, [...stair.path].reverse());
      expect(down.stuck, `feet at ${down.y.toFixed(2)}`).toBeUndefined();
      expect(Math.abs(down.y - low.y)).toBeLessThan(0.2);
    } finally {
      scene.dispose();
    }
  });

  it("makes steps a real depth and leaves the rest of the well as floor", () => {
    const layout = layoutInterior(TEST_PLAN, PLAN_DIMS), [cellar, main] = layout.stairs;
    // 4.2 m in one flight of 24 steps does not fit in 6 m at full depth, so it takes all of it.
    expect(cellar!.flights[0]).toMatchObject({ steps: 24 });
    expect(cellar!.well.w[1] - cellar!.well.w[0]).toBeCloseTo(6);
    const [first, second] = main!.flights;
    expect(first!.steps).toBe(12);
    expect(Math.abs(first!.a1 - first!.a0)).toBeCloseTo(12 * PLAN_DIMS.tread);
    expect(main!.well.u[1] - main!.well.u[0]).toBeCloseTo(12 * PLAN_DIMS.tread + PLAN_DIMS.landing);
    expect([first!.open, second!.open].flat().filter(Boolean)).toHaveLength(2); // nothing beside the flights but the wall between them
    const railed = layoutInterior({ ...TEST_PLAN, stairs: [TEST_PLAN.stairs![0]!, { ...TEST_PLAN.stairs![1]!, core: "rail", tread: 0.25 } as PlanStair] }, PLAN_DIMS).stairs[1]!;
    expect(railed.flights.flatMap((f) => f.open)).toEqual([true, true, true, true]);
    expect(Math.abs(railed.flights[0]!.a1 - railed.flights[0]!.a0)).toBeCloseTo(3);
  });

  it("starts the upper of two stacked stairs no later than the opening under it", () => {
    const floors = TEST_PLAN.floors.map((f) => (f.id === "1" ? { ...f, y: 0 } : f));
    const tower: InteriorPlan = { ...TEST_PLAN, floors: [...floors, { ...floors[2]!, id: "3", y: 7.4 }], stairs: [...TEST_PLAN.stairs!, { from: "2", to: "3", rect: [150, 190, 10, 70], up: "top", shape: "switchback" }] };
    const [, lower, upper] = layoutInterior(tower, PLAN_DIMS).stairs;
    expect(upper!.flights[0]!.steps).toBeLessThan(lower!.flights[0]!.steps);
    expect(upper!.flights[0]!.a0).toBeCloseTo(lower!.flights[0]!.a0);
  });

  it("gives a plain turning stair railings on open sides only, and keeps people from walking under it", () => {
    const { openSteel: _steel, runner: _runner, ...plain } = TURNING_STAIR;
    const plan: InteriorPlan = { ...TEST_PLAN, stairs: [TEST_PLAN.stairs![0]!, plain], floors: TEST_PLAN.floors.map((f) => (f.id !== "1" ? f : { ...f, walls: [...f.walls, { dir: "y", at: 151, from: 12, to: 72, t: 1 }] })) };
    const layout = layoutInterior(plan, PLAN_DIMS), stair = layout.stairs[1]!, low = layout.floors[1]!;
    expect(stair.runs!.map((r) => r.open)).toEqual([[false, true], [true, true]]);
    const { edges } = stair.runs![0]!;
    expect(edges.length).toBeGreaterThanOrEqual(3);
    for (const e of edges) for (const [a, b] of stair.runs!.flatMap((r) => [r.start, r.end])) {
      const middle = [(e.from[0] + e.to[0]) / 2, (e.from[1] + e.to[1]) / 2];
      expect(Math.hypot(middle[0]! - (a[0] + b[0]) / 2, middle[1]! - (a[1] + b[1]) / 2)).toBeGreaterThan(0.3); // never across a flight
    }
    const scene = world(plan);
    try {
      expect(scene.walk(low.y, stair.path).stuck).toBeUndefined();
      const [start, end] = [stair.runs![0]!.start, stair.runs![0]!.end], half = (t: number): Uw => [(start[1][0] * (1 - t) + end[1][0] * t), (start[1][1] * (1 - t) + end[1][1] * t)];
      const beside = half(0.4), into: Uw = [(start[0][0] * 0.6 + end[0][0] * 0.4), (start[0][1] * 0.6 + end[0][1] * 0.4)];
      expect(scene.walk(low.y, [[beside[0] * 2 - into[0], beside[1] * 2 - into[1]], into]).stuck).toBeDefined();
    } finally {
      scene.dispose();
    }
  });

  it("reports steps that cannot be right and a flight too narrow to use", () => {
    const [first, second] = TURNING_STAIR.runs;
    const flat = problems((p) => ({ ...p, stairs: [p.stairs![0]!, { ...TURNING_STAIR, runs: [{ ...first!, steps: 4 }, { ...second!, steps: 4 }] }] }));
    expect(flat).toContainEqual(expect.stringContaining("count them on the drawing again"));
    expect(problems((p) => ({ ...p, stairs: [p.stairs![0]!, { ...p.stairs![1]!, rect: [150, 160, 10, 70] } as PlanStair] }))).toContainEqual(expect.stringContaining("m wide"));
  });

  it("rejects turning flights with no steps, no length or no landing between them, and ones that are too steep", () => {
    const [first, second] = TURNING_STAIR.runs;
    const withRuns = (...runs: (typeof TURNING_STAIR)["runs"]) => problems((p) => ({ ...p, stairs: [p.stairs![0]!, { ...TURNING_STAIR, runs }] }));
    const invalid = expect.stringContaining("invalid flights or missing landing");
    expect(withRuns()).toContainEqual(invalid);
    expect(withRuns({ ...first!, steps: 0 }, second!)).toContainEqual(invalid);
    expect(withRuns({ ...first!, steps: 2.5 }, second!)).toContainEqual(invalid);
    expect(withRuns({ ...first!, landing: undefined }, second!)).toContainEqual(invalid);
    expect(withRuns(first!, { ...second!, end: second!.start })).toContainEqual(invalid);
    expect(withRuns(second!)).toContainEqual(expect.stringContaining("turning flight is too steep"));
  });

  it("leaves a glazed exit clear above the door leaf and draws the backdrop as its own mesh", () => {
    const glazed: InteriorPlan = {
      ...TEST_PLAN,
      floors: TEST_PLAN.floors.map((f) => (f.id !== "1" ? f : { ...f, walls: f.walls.map((w) => ({ ...w, openings: w.openings?.map((o) => (o.kind === "exit" ? { ...o, glazed: true } : o)) })) })),
      backdrop: { sun: [0, 0, 1], shade: 0.5, boxes: [{ rect: [0, 200, 180, 200], y: 0, h: 1, color: [0.8, 0.6, 0.4, 1] }] },
    };
    const layout = layoutInterior(glazed, PLAN_DIMS), ground = layout.floors[1]!;
    expect(ground.pieces.filter((p) => p.fullHeightGlass)).toHaveLength(2);
    expect(ground.pieces.some((p) => p.kind === "door")).toBe(false);
    const { backdrop } = buildPlanInterior(glazed);
    const lit = backdrop!.colors.filter((_, i) => i % 4 === 0);
    expect(Math.max(...lit)).toBeCloseTo(0.8);
    expect(Math.min(...lit)).toBeCloseTo(0.4);
    expect(buildPlanInterior(TEST_PLAN).backdrop).toBeUndefined();
  });

  it("reports an upper polygon slab blocking a stair despite its rectangular well", () => {
    const layout = layoutInterior(TEST_PLAN, PLAN_DIMS);
    const stair = layout.stairs[0]!, upper = layout.floors[stair.to]!;
    const { u: [u0, u1], w: [w0, w1] } = stair.well;
    upper.slabPolygons.push([[u0, w0], [u1, w0], [u1, w1], [u0, w1]]);
    expect(checkInterior(layout, OPTIONS)).toContainEqual(expect.stringContaining("insufficient headroom"));
  });

  it("reports two exits that select the same nearest exterior door", () => {
    const layout = layoutInterior(TEST_PLAN, PLAN_DIMS);
    const e = layout.exits[0]!;
    layout.exits = [e, { ...e, name: "second", at: [e.at[0] + 0.25, e.at[1]] }];
    const outside: Uw[] = [e.at, [e.at[0] - 0.5, e.at[1]]];
    expect(checkInterior(layout, { ...OPTIONS, maxDoorGap: 0.5, outside })
      .filter((p) => p.includes("outside door"))).toEqual([
      `exits "${e.name}" and "second" come out of the same outside door`,
    ]);
  });

  it("reports a room with no way in", () => {
    const sealed = (plan: InteriorPlan): InteriorPlan => ({
      ...plan,
      floors: plan.floors.map((f) => (f.id !== "2" ? f : { ...f, walls: f.walls.map((w) => (w.at === 90 && w.dir === "x" ? { ...w, openings: w.openings!.slice(1) } : w)) })),
    });
    expect(problems(sealed)).toContainEqual(expect.stringContaining("room \"bedroom\" on floor 2 cannot be reached"));
  });

  it("links separate landings of one elevator and rejects duplicate stops", () => {
    const split = (upper: string[]) => problems(plan => ({
      ...plan, stairs: [],
      elevators: [ ["B", "1"], upper ].map(floors => ({ ...plan.elevators![0]!, floors })),
    }));
    expect(split(["2"])).toEqual([]);
    expect(split(["1", "2"])).toContain("elevator T1: duplicate floor stops");
  });

  it("reports a floor left without stairs or elevator, and a stair that is too steep", () => {
    expect(problems((p) => ({ ...p, stairs: p.stairs!.slice(0, 1), elevators: [] }))).toContain("floor 2 cannot be reached");
    expect(problems((p) => ({ ...p, stairs: [{ ...p.stairs![0]!, rect: [160, 190, 104, 126] }] }))).toContainEqual(expect.stringContaining("too steep"));
  });
});

if (!process.env.INTERIOR || process.env.INTERIOR === EBI_RESIDENCE.slug) {
  it("walks from the hall through the door of every kind of EBI room, up the stair of suite 3000 and back", () => {
    const plan = EBI_RESIDENCE, scene = world(plan), layout = layoutInterior(plan, PLAN_DIMS);
    const INTO = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] } as const;
    try {
      for (const code of ["2019", "2012", "2012A", "2028", "2018A", "2018B", "2018C", "2018D", "2018E", "2017", "2013", "2103", "2022", "2022A", "2022B", "2022D", "2022E", "1042EA", "3000", "3000G", "3000E"]) {
        const [floor, wall, door] = plan.floors.flatMap((f) => f.walls.flatMap((w) => (w.openings ?? []).filter((o) => o.sign?.text === code).map((o) => [f, w, o] as const)))[0]!;
        expect([door.kind, door.hinge !== undefined], code).toEqual(["door", true]);
        const [dx, dy] = INTO[door.into!], middle = (door.a + door.b) / 2, [x, y] = wall.dir === "x" ? [middle, wall.at] : [wall.at, middle];
        const path = [-0.6, 0.75].map((d) => toUw(plan.frame, [x + dx * d, y + dy * d]));
        for (const way of [path, [...path].reverse()]) expect(scene.walk(floor.y, way).stuck, code).toBeUndefined();
      }
      const stair = layout.stairs.at(-1)!, low = layout.floors[stair.from]!.y, high = layout.floors[stair.to]!.y;
      expect([low, high]).toEqual([8, 12]);
      for (const [from, to, path] of [[low, high, stair.path], [high, low, [...stair.path].reverse()]] as const) expect(scene.walk(from, path).y).toBeCloseTo(to, 1);
    } finally {
      scene.dispose();
    }
  });

  it("gives every EBI room floor of its own", () => {
    const apart = (a: readonly number[], b: readonly number[]): boolean => Math.min(a[1]!, b[1]!) - Math.max(a[0]!, b[0]!) < 0.07 || Math.min(a[3]!, b[3]!) - Math.max(a[2]!, b[2]!) < 0.07;
    for (const f of EBI_RESIDENCE.floors) {
      const units = EBI_UNITS.filter((u) => u.floor === f.id), theirs = new Set(units.flatMap((u) => u.slabs)), halls = f.slabs.filter((s) => !theirs.has(s));
      units.forEach((u, i) => {
        for (const s of u.slabs) for (const [name, other] of [...units.slice(i + 1).flatMap((v) => v.slabs.map((r) => [v.code, r] as const)), ...halls.map((r) => ["a hall", r] as const)]) expect(apart(s, other), `${u.code} and ${name}`).toBe(true);
      });
    }
  });

  it.each(["1000S1", "1007", "1008", "1009", "1121", "1015E", "1114", "1120", "1124"])("connects EBI %s to its way in", code => {
    const plan = ebiRoom(code);
    expect(checkInterior(layoutInterior(plan, PLAN_DIMS), OPTIONS)).toEqual([]);
    expect(buildPlanInterior(plan).exits).toHaveLength(1);
  });
}
