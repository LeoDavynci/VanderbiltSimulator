import { MeshBuilder, NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { stripKinds } from "../../src/props/campusPlaces";
import { Colliders } from "../../src/props/colliders";
import { mulberry32 } from "../../src/props/ambientMath";
import { buildRoadNet } from "../../src/props/roadMath";
import { RoomGrid, type RoomShape } from "../../src/props/roomGrid";
import { Crowd } from "../../src/systems/crowd";
import { RoomStrollers } from "../../src/systems/roomStrollers";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addBox } from "../../src/world/buildingParts";
import { addSitedEntranceDoor } from "../../src/world/buildingParts3";
import { exitAsDrawn, isGlass, noteDrawn, streetDoor } from "../../src/world/doorLeaves";
import { placeAt } from "../../src/systems/doorPictures";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";

/** An upright or level quad as a mesh would have it. */
const quad = (...c: [number, number, number][]): RoomShape => ({ positions: c.flat(), indices: [0, 1, 2, 0, 2, 3], y: 0 });
const wall = (x0: number, z0: number, x1: number, z1: number, h = 3): RoomShape => quad([x0, 0, z0], [x1, 0, z1], [x1, h, z1], [x0, h, z0]);
const floor = quad([0, 0, 0], [12, 0, 0], [12, 0, 8], [0, 0, 8]);

describe("people going in and out of buildings", () => {
  it("walks someone through the door and only then lets them go", () => {
    const engine = new NullEngine(), scene = new Scene(engine);
    try {
      const door: BuildingEntrance = { building: "b", name: "Rand Hall", x: 40, y: 0, z: -3, nx: 0, nz: 1, width: 2, height: 2.5 }, walks = buildRoadNet([{ points: [[-60, 0], [60, 0]], width: 3 }]);
      const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), new Colliders(), () => true, (_x, z) => z < -3, undefined, walks, undefined, () => 12, () => [door], undefined, undefined, undefined, 40);
      crowd.scale = 0;
      const spots = [{ x: 42, z: -1.7, yaw: -Math.PI / 2, role: "queue" as const }];
      crowd.update(0.05); // finds the doors
      crowd.stage("line", spots, 12);
      const who = crowd.castOf("line")[0]!;
      crowd.admit("line", spots, { x: 40, z: -2.2 });
      let last = crowd.poseAt(who)!, opened = false;
      for (let t = 0; t < 12; t += 0.05) { crowd.update(0.05); opened ||= crowd.doorways.size > 0; const at = crowd.poseAt(who); if (!at) break; last = at; }
      expect(crowd.poseAt(who)).toBeNull();
      expect(opened).toBe(true);
      expect(last.z).toBeLessThan(-3); // behind the wall
      expect(Math.abs(last.x - 40)).toBeLessThan(door.width / 2);
    } finally { engine.dispose(); }
  }, 30_000);

  it("opens each type of door as it was drawn", () => {
    const door = (d: Partial<BuildingEntrance>): BuildingEntrance => ({ building: "b", x: 5, y: 1, z: 2, nx: 0, nz: 1, width: 2, height: 3, ...d }), high = (d: Partial<BuildingEntrance>): number[] => streetDoor(door(d)).leaves.map((l) => Math.max(...l.positions.filter((_, i) => i % 3 === 1)));
    const every: Partial<BuildingEntrance>[] = [{}, { family: "F1" }, { family: "F3" }, { painted: true }, { arch: 0.9 }, { arch: 0.9, pointed: true, iron: true }, { arch: 0.9, fanlight: true }, { arch: 0.9, glazed: true },
      ...(["ivory", "silver", "double", "slim", true] as const).map((storefront) => ({ storefront })), ...(["entrance", "court", "side", "service", "metal", "pair"] as const).map((buttrick) => ({ buttrick, arch: buttrick === "entrance" || buttrick === "court" ? 0.9 : undefined }))];
    for (const d of every) {
      const { leaves, front } = streetDoor(door(d)), name = JSON.stringify(d);
      expect(front, name).toBeLessThan(0.3);
      for (const l of leaves) for (let i = 0; i < l.positions.length; i += 3) { // each hangs from its hinge, no thicker than a door with a pull on it
        expect(l.positions[i]! * -l.hinge, name).toBeGreaterThan(-1e-6);
        expect(Math.abs(l.positions[i + 2]!), name).toBeLessThan(0.15);
      }
    }
    expect(streetDoor(door({ painted: true })).leaves).toHaveLength(1);
    expect(high({ storefront: true })).toEqual([2.4, 2.4].map((h) => expect.closeTo(h, 1))); // the transom stays
    expect(high({ arch: 0.9 })).toEqual([3, 3].map((h) => expect.closeTo(h, 1))); // an arched leaf goes to the crown
    expect(high({ arch: 0.9, fanlight: true })[0]).toBeLessThan(2.1);
  });

  it("finds the door behind the spot that lets you out, and none in a gap", () => {
    const exit: BuildingEntrance = { building: "b", x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 2, height: 2.6 }, walls = emptyMesh();
    expect(exitAsDrawn(exit, [{ ...walls, y: 0 }])).toBeNull();
    addBox(walls, 0, 0, -1.2, 4, 3, 0.1, 0, [1, 1, 1, 1]);
    expect(exitAsDrawn(exit, [{ ...walls, y: 0 }])!.z).toBeCloseTo(-1.15);
  });

  it("takes along what was fitted over a door, but not the wall or the doorstep", () => {
    const d: BuildingEntrance = { building: "b", x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 2, height: 3, family: "F1" }, walls = emptyMesh();
    addSitedEntranceDoor(walls, d, "F1");
    const red = [1, 0, 0, 1], blue = [0, 0, 1, 1], green = [0, 1, 0, 1];
    addBox(walls, 0.5, 1.5, 0.12, 0.3, 0.4, 0.04, 0, red); // a window
    addBox(walls, 0, 2.6, 0.2, 6, 0.6, 0.2, 0, blue); // a wall over the top
    addBox(walls, 0, 0, 0.2, 1.9, 0.1, 0.3, 0, green); // a step
    noteDrawn([d], [{ ...walls, y: 0 }], [0]);
    const has = (c: readonly number[]): boolean => streetDoor(d).leaves.some((l) => l.colors.some((_, i) => i % 4 === 0 && l.colors[i] === c[0] && l.colors[i + 1] === c[1] && l.colors[i + 2] === c[2]));
    expect([red, blue, green].map(has)).toEqual([true, false, false]);
  });

  it("tells blue glass apart from wood, brick and metal, and leaves see-through panes", () => {
    expect(isGlass([0.18, 0.28, 0.36])).toBe(true);
    expect(isGlass([0.35, 0.2, 0.12])).toBe(false);
    expect(isGlass([0.15, 0.15, 0.16])).toBe(false);
    const glazed = streetDoor({ building: "b", x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1.8, height: 2.7, storefront: "slim", glazed: true });
    expect(glazed.leaves.length).toBe(2);
    for (const leaf of glazed.leaves) {
      expect(leaf.panes.positions.length).toBeGreaterThan(0);
      for (let i = 3; i < leaf.panes.colors.length; i += 4) expect(leaf.panes.colors[i]!).toBeLessThan(0.5);
    }
    const [u0, v0, u1, v1] = placeAt(1, 4, 3);
    expect(u0).toBeGreaterThan(0.25);
    expect(u1).toBeLessThan(0.5);
    expect(v0).toBeGreaterThan(0);
    expect(v1).toBeLessThan(1 / 3);
  });

  it("sends nobody to the places on Broadway that are shut", () => {
    expect(stripKinds("Tootsies Orchid Lounge").length).toBeGreaterThan(0);
    for (const name of [undefined, "Merchants (closed for now)", "Broadway police post"]) expect(stripKinds(name)).toEqual([]);
  });
});

describe("walking about indoors", () => {
  // Two rooms with a 0.9 m doorway at z 4, and a table in the second.
  const rooms = [floor, wall(6, 0, 6, 3.55), wall(6, 4.45, 6, 8), quad([8, 0.75, 3], [10, 0.75, 3], [10, 0.75, 5], [8, 0.75, 5])];

  it("finds the way through a doorway and round a table", () => {
    const g = new RoomGrid(rooms, 0, { x: 3, z: 4 }), cells = g.spread({ x: 1, z: 1 });
    expect(g.open(6, 1)).toBe(false);
    expect(g.open(9, 4)).toBe(false);
    const cell = cells.find((c) => { const q = g.at(c); return Math.hypot(q.x - 11, q.z - 4) < 0.2; })!, way = [g.at(cells[0]!), ...g.to(cell)];
    expect(way.at(-1)!.x).toBeCloseTo(11, 0);
    for (let k = 1; k < way.length; k++) expect(g.clear(way[k - 1]!, way[k]!)).toBe(true);
    expect(way.length).toBeLessThan(10); // straight lines, not a staircase of squares
  });

  it("keeps to its own floor, and off what it is told to", () => {
    const upstairs = quad([0, 3.5, 0], [12, 3.5, 0], [12, 3.5, 8], [0, 3.5, 8]), g = new RoomGrid([...rooms, upstairs], 0, { x: 3, z: 4 }, (x) => x < 2);
    expect(g.floorY).toBe(0);
    expect(g.open(1, 1)).toBe(false);
    expect(g.open(3, 1)).toBe(true);
    expect(new RoomGrid([...rooms, upstairs], 3.5, { x: 3, z: 4 }).open(9, 4)).toBe(true); // the table is downstairs
  });

  it("fills a room with people who move about, stay on the floor and use the door", () => {
    const engine = new NullEngine(), scene = new Scene(engine);
    try {
      const ground = MeshBuilder.CreateGround("Solid", { width: 14, height: 14 }, scene), box = MeshBuilder.CreateBox("Solid", { width: 3, height: 2, depth: 3 }, scene);
      box.bakeTransformIntoVertices(box.computeWorldMatrix(true)); box.position.y = 1;
      const exit: BuildingEntrance = { building: "b", x: 0, y: 0, z: -7, nx: 0, nz: 1, width: 1.6, height: 2.4 }, room = { meshes: [ground, box], hinged: [], exits: [exit] };
      let inside: typeof room | null = room;
      const s = new RoomStrollers(scene, { room: () => inside, player: () => ({ x: 5, y: 0, z: 5 }), off: () => () => false, busy: () => 0, swing: () => {}, door: (e) => e });
      s.update(0.05);
      const before = s.where, n = before.length;
      expect(n).toBeGreaterThan(5);
      let walked = 0, used = false;
      const rng = mulberry32(1);
      for (let t = 0; t < 60; t += 0.05) {
        s.update(0.04 + rng() * 0.02);
        used ||= s.doorways.size > 0;
        const now = s.where;
        walked = Math.max(walked, now.filter((q) => q.walking).length);
        for (const q of now) expect(Math.abs(q.x) > 1.5 || Math.abs(q.z) > 1.5).toBe(true); // never through the box
      }
      expect(walked).toBeGreaterThan(2);
      expect(used).toBe(true);
      expect(s.count).toBeGreaterThan(n / 2);
      inside = null;
      s.update(0.05);
      expect(s.count).toBe(0);
    } finally { engine.dispose(); }
  }, 30_000);
});
