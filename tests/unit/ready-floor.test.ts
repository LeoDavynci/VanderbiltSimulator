import { describe, expect, it } from "vitest";
import { checkInterior } from "../../shared/interiorChecks";
import { layoutInterior, type InteriorPlan, type PlanWall } from "../../shared/interiorPlan";
import { CONFIG } from "../../src/core/config";
import { PLAN_DIMS } from "../../src/world/planInterior";
import { matchElevators } from "../../tools/ready/elevators";
import { readyElevators, readyFlights, readyFloor, readyFurniture, type ReadyPlan } from "../../tools/ready/planFloor";

// A 10 x 6 m flat: a corridor along the bottom, a lounge and a bedroom above it. The drawing leaves a gap at
// the lounge door and draws the wall straight through the bedroom door.
const PLAN: ReadyPlan = {
  metersPerSheetUnit: 2,
  walls: [
    [0, 0, 10, 0, 0.3, 1], [0, 6, 10, 6, 0.3, 1], [0, 0, 0, 6, 0.3, 1], [10, 0, 10, 6, 0.3, 1],
    [0, 2, 2, 2, 0.1, 1], [2.9, 2, 10, 2, 0.1, 1], [5, 2, 5, 6, 0.1, 1], [6, 3, 7, 4, 0.1, 0],
  ],
  doorLines: [["h", 2, 2, 2.9], ["h", 2.02, 7, 7.9], ["h", 4, 20, 21]],
  windows: [{ axis: "x", at: 6, a: 1, b: 3 }, { axis: "d" }],
  rooms: [
    { id: "100", use: "940", inside: [5, 1] }, { id: "101", use: "910", inside: [7.5, 4] },
    { id: "102", use: "650", inside: [2.5, 4] }, { id: "S1", use: "W07", inside: [9, 1] },
  ],
  hallDoors: [{ code: "101", kind: "room", at: [7.45, 2] }, { code: "102", kind: "room", at: [2.45, 2] }],
  communityRooms: [{ code: "102" }],
};

const C = CONFIG.planInterior.check;
const check = (walls: PlanWall[], floor: ReturnType<typeof readyFloor>): string[] => {
  const plan: InteriorPlan = {
    slug: "ready", buildingId: "test/ready", grid: 0, elevation: 1600, storey: 4,
    frame: { px: [0, 340], uw: [0, 0], pxPerM: 20, top: "+u" },
    // The converter cannot know which door leads outside, so the plan file says so.
    floors: [{ id: "1", y: 0, slabs: floor.slabs, rooms: floor.rooms, walls, paths: floor.paths }],
  };
  return checkInterior(layoutInterior(plan, PLAN_DIMS), {
    radius: CONFIG.student.radius, height: CONFIG.student.height, step: C.stepHeight, cell: C.cell,
    maxSlopeDeg: C.maxSlopeDeg, minStorey: C.minStorey, maxDoorGap: C.maxDoorGap, roomLight: C.roomLight,
  });
};
const withExit = (walls: PlanWall[]): PlanWall[] => walls.map((w) => (w.dir === "y" && w.at === 0 ? { ...w, openings: [{ kind: "exit", a: 310, b: 330 }] } : w));
const kinds = (walls: PlanWall[]): string[] => walls.flatMap((w) => (w.openings ?? []).map((o) => o.kind)).sort();

describe("floor plan data to plan walls", () => {
  it("uses the captured sheet height for floor pixels", () => {
    expect(readyFloor({ ...PLAN, sheetHeight: 11 }).rooms[0]!.at).toEqual([100, 420]);
  });

  it("cuts doors and windows and passes the shared checks", () => {
    const floor = readyFloor(PLAN);
    expect(kinds(floor.walls)).toEqual(["door", "door", "window"]);
    // The two pieces beside the lounge door became one wall, so the door has a header over it.
    expect(floor.walls.filter((w) => w.dir === "x" && w.at === 300)).toHaveLength(1);
    expect(floor.rooms.map((r) => r.name)).toEqual(["100", "101", "102"]);
    expect(floor.skipped).toEqual({ angledWalls: 1, angledWindows: 1, looseDoors: 1, looseWindows: 0, inferredDoors: 0 });
    expect(check(withExit(floor.walls), floor)).toEqual([]);
  });

  it("uses drawn hinges for single and paired leaves, leaving cased gaps open", () => {
    const q = Math.PI / 2;
    const plan: ReadyPlan = {
      ...PLAN,
      doorLines: [["h", 2, 2, 2.9], ["h", 2, 7, 8.8], ["v", 5, 3, 3.9], ["h", 2, 4, 5]],
      doorSwings: [
        { hinge: [2, 2], radius: 0.9, from: 0, to: q },
        { hinge: [7, 2], radius: 0.9, from: 3 * q, to: 4 * q },
        { hinge: [8.8, 2], radius: 0.9, from: 2 * q, to: 3 * q },
        { hinge: [5, 3], radius: 0.9, from: 0, to: q },
      ],
    };
    const gaps = readyFloor(plan).walls.flatMap((wall) => wall.openings ?? []).filter((o) => o.kind === "door");
    expect(gaps.map(({ hinge, into }) => [hinge, into])).toEqual([
      ["b", "right"], ["a", "top"], [undefined, undefined], ["both", "bottom"],
    ]);
  });

  const doorsOf = (plan: ReadyPlan) => readyFloor(plan).walls.flatMap((wall) => wall.openings ?? []).filter((o) => o.kind === "door");
  const q = Math.PI / 2;

  it("gives a swing in a corner to the doorway it hangs in, and a half hidden pair both its leaves", () => {
    const corner: ReadyPlan = { ...PLAN, doorLines: [["h", 2, 5.15, 6.05], ["v", 5, 2.05, 2.95]], doorSwings: [{ hinge: [5, 2.05], radius: 0.9, from: 0, to: q }] };
    expect(doorsOf(corner).map(({ hinge }) => hinge)).toEqual([undefined, "b"]);
    const pair: ReadyPlan = { ...PLAN, doorLines: [["h", 2, 7, 7.9]], doorSwings: [
      { hinge: [7, 2], radius: 0.9, from: 3 * q, to: 4 * q }, { hinge: [8.8, 2], radius: 0.9, from: 2 * q, to: 3 * q },
    ] };
    expect(doorsOf(pair)).toMatchObject([{ a: 140, b: 176, hinge: "both", into: "bottom" }]);
    expect(doorsOf({ ...pair, doorSwings: pair.doorSwings!.slice(0, 1) })).toMatchObject([{ a: 140, b: 158, hinge: "a" }]);
  });

  it("puts the number of the deeper room on the side people come from", () => {
    const rooms: ReadyPlan["rooms"] = [["H", "940"], ["12", "310"], ["12B", "310"], ["7", "310"], ["8", "310"], ["E1", "W02"]].map(([id, use]) => ({ id: id!, use: use! }));
    const signs = (links: [string | null, string | null][]) => {
      const doorLines = links.map((_, i): ["h", number, number, number] => ["h", 2, 0.5 + i * 1.5, 1.3 + i * 1.5]);
      return doorsOf({ ...PLAN, rooms, doorLines, doorLinks: links.map(([a, b], i) => ({ i, a, b, added: false })) }).map((o) => o.sign && [o.sign.text, o.sign.on]);
    };
    expect(signs([["12", "HALL"], ["12B", "12"], ["H", "7"]])).toEqual([["12", "bottom"], ["12B", "bottom"], ["7", "top"]]);
    // Never a corridor or an elevator, and nothing where neither room is deeper.
    expect(signs([["H", "HALL"], ["E1", "HALL"]])).toEqual([undefined, undefined]);
    expect(signs([["HALL", "7"], ["HALL", "8"], ["7", "8"]])).toEqual([["7", "top"], ["8", "top"], undefined]);
    // The converter could not name one side: the room with no other door has the number.
    expect(signs([[null, "7"]])).toEqual([["7", "top"]]);
  });

  it("closes the drawn elevator doorways for the elevator to cut", () => {
    const plan: ReadyPlan = { ...PLAN, elevators: [{ room: "E1", doors: [{ at: [2.45, 2], facing: 180, width: 0.9 }] }],
      paths: [{ points: [[5, 3.5], [7.5, 6]], t: 0.1, openings: [{ kind: "door", a: 0.6, b: 1.5 }] }] };
    expect(kinds(readyFloor(plan).walls)).toEqual(["door", "window"]);
    expect(readyFloor(plan).walls.filter((w) => w.dir === "x" && w.at === 300)).toHaveLength(1); // joined across it
    const slanted = readyFloor({ ...plan, elevators: [{ room: "E2", doors: [{ at: [5.74, 4.24], facing: 315, width: 0.9 }] }] });
    expect(slanted.paths[0]!.openings).toBeUndefined();
  });

  it("gives one entry to an elevator that has another number on each floor, with its floors in line", () => {
    const top = 6 * 20, stop = (room: string, x: number, y: number, facing: number, width = 1.1) => ({ room, doors: [{ at: [x, y] as const, facing, width }] });
    const floor = (id: string, shift: number, elevators: NonNullable<ReadyPlan["elevators"]>) => ({
      id, frame: { px: [shift * 20, top] as const, uw: [0, 0] as const, pxPerM: 20, top: "+u" as const },
      elevators: readyElevators({ ...PLAN, metersPerSheetUnit: 6 / 8.5, elevators }),
    });
    const two = stop("200E2", 8.1, 3, 320);
    const { elevators, left } = matchElevators([
      floor("1", 0, [stop("158B", 2, 2, 270), stop("100E2", 8, 3, 321), stop("100E9", 5, 5, 0)]),
      floor("2", 10, [stop("200E4", 12.2, 2, 270, 1.3), { ...two, doors: [{ at: [18.1, 3], facing: 320, width: 1.1 }, { at: [18.9, 2], facing: 140, width: 1.1 }] }]),
      floor("3", 0, [stop("300E3", 2.1, 2, 270, 1.2), { ...stop("300E2", 8, 3, 321), doors: [{ at: [8, 3], facing: 321, width: 1.1 }, { at: [8.9, 2], facing: 141, width: 1.1 }] }]),
    ]);
    expect(elevators).toEqual([
      { car: "158B", at: [42, 80], faces: "left", width: 1.2, floors: ["1", "2", "3"] },
      { car: "100E2", at: [160.7, 60], faces: "top", turn: -39, width: 1.1, floors: ["1", "2", "3"] },
    ]);
    expect(left).toEqual(["200E2 on floor 2, 300E2 on floor 3: also opens to the bottom", "100E9 on floor 1: no other floor has a doorway there"]);
  });

  it("carries diagonal and curved walls with their doors, and skips the straight stand-in for such a door", () => {
    const paths: ReadyPlan["paths"] = [{ points: [[5, 3.5], [7.5, 6]], t: 0.1, openings: [{ kind: "door", a: 0.6, b: 1.5 }] }];
    const plan: ReadyPlan = { ...PLAN, paths, doorLines: [...PLAN.doorLines, ["h", 2.05, 3.5, 4.3]],
      doorLinks: [0, 1, 2, 3].map((i) => ({ i, added: false, ...(i === 3 ? { slanted: true } : {}) })),
      rooms: [...PLAN.rooms, { id: "101A", use: "910", inside: [5.6, 5.4] }] };
    const floor = readyFloor(plan);
    expect(floor.paths).toEqual([{ points: [[100, 270], [150, 220]], t: 2, openings: [{ kind: "door", a: 12, b: 30 }] }]);
    expect(kinds(floor.walls)).toEqual(["door", "door", "window"]);
    expect(floor.skipped).toMatchObject({ angledWalls: 0, angledWindows: 0 });
    const at = (floors: ReturnType<typeof readyFloor>): string[] => check(withExit(floors.walls), floors);
    expect(at(floor)).toEqual([]);
    const sealed = readyFloor({ ...plan, paths: [{ ...paths[0]!, openings: [] }] });
    expect(at(sealed)).toContainEqual(expect.stringContaining('room "101A" on floor 1 cannot be reached'));
    expect(readyFloor({ ...plan, hallDoors: [{ code: "101A", kind: "room", at: [5.75, 4.25] }] }, true).paths[0]!.openings![0]!.kind).toBe("shut");
  });

  it("opens a wall traced a second time beside a doorway, straight or slanted, and no other", () => {
    const doubled = readyFloor({
      ...PLAN, windows: [],
      walls: [...PLAN.walls, [1, 2.3, 4, 2.3, 0.1, 1], [1, 2.8, 4, 2.8, 0.1, 1], [2.05, 2, 2.05, 4, 0.1, 1]],
      paths: [{ points: [[6, 1.9], [9, 1.6]], t: 0.1, openings: [] }],
    });
    const cuts = (at: number): unknown => doubled.walls.find((w) => w.dir === "x" && w.at === at)?.openings;
    expect(cuts(340 - 46)).toEqual([{ kind: "door", a: 40, b: 58 }]);
    expect(cuts(340 - 56)).toBeUndefined(); // far enough to walk between them
    expect(doubled.walls.find((w) => w.dir === "y" && w.at === 41)?.openings).toBeUndefined(); // runs away from the door
    const [slanted] = doubled.paths[0]!.openings!;
    expect(slanted).toMatchObject({ kind: "door" });
    expect(slanted!.a / 20).toBeCloseTo(1, 1);
    expect((slanted!.b - slanted!.a) / 20).toBeCloseTo(0.9, 1);
  });

  it("puts drawn furniture on plan pixels, chairs at their usual size", () => {
    const furniture: ReadyPlan["furniture"] = [{ kind: "table", at: [2, 5], turn: 180, size: [1.5, 0.7], room: "102" }, { kind: "chair", at: [2, 4.5], turn: 0.2, size: [0.7, 0.6], room: "102" }];
    expect(readyFurniture({ ...PLAN, furniture })).toEqual([{ kind: "table", at: [40, 240], turn: 180, size: [1.5, 0.7] }, { kind: "chair", at: [40, 250], turn: 0 }]);
    const room = { ...PLAN.rooms[2]!, bbox: [0.1, 2.1, 4.9, 5.9] as const };
    const plan: ReadyPlan = { ...PLAN, rooms: [room], boundaries: [[0, 2, 5, 2], [5, 2, 5, 6], [5, 6, 0, 6], [0, 6, 0, 2]] };
    expect(readyFurniture({ ...PLAN, furniture: [{ kind: "stalls", at: [2.5, 4], turn: 0, size: [2.8, 1.5], count: 3, room: "102L" }] })[0]).toMatchObject({ kind: "stalls", size: [2.8, 1.5], count: 3 });
    const table = readyFurniture({ ...PLAN, furniture: [{ kind: "table", at: [2.5, 4], turn: 0, size: [1.5, 0.7], room: "102" }] });
    expect(readyFloor(plan).rooms[0]!.at).toEqual([50, 260]);
    expect(Math.abs(readyFloor(plan, false, undefined, table).rooms[0]!.at[1] - 260)).toBeGreaterThan(14); // stepped clear of the table
  });

  it("turns drawn step lines into flights that reach half a step past them", () => {
    const flights: ReadyPlan["flights"] = [{ room: "S1", start: [[1, 1], [2, 1]], end: [[1, 2], [2, 2]], lines: 5, tread: 0.25 }];
    const [flight] = readyFlights({ ...PLAN, flights });
    const [, bottom] = readyFurniture({ ...PLAN, furniture: [0, 1].map((x) => ({ kind: "chair", at: [x, 0], turn: 0, size: [], room: "" })) }).map((p) => p.at[1]);
    expect(flight).toEqual({ room: "S1", start: [[20, bottom! - 17.5], [40, bottom! - 17.5]], end: [[20, bottom! - 42.5], [40, bottom! - 42.5]], steps: 5 });
  });

  it("requires explicit approval for reachability repairs", () => {
    const plan = { ...PLAN, doorLinks: [{ i: 1, added: true }] };
    expect(readyFloor(plan).skipped.inferredDoors).toBe(1);
    expect(kinds(readyFloor(plan).walls)).toEqual(["door", "window"]);
    expect(kinds(readyFloor(plan, false, new Set([1])).walls)).toEqual(["door", "door", "window"]);
  });

  const concave: ReadyPlan = {
    ...PLAN,
    rooms: [{ id: "102", use: "650", inside: [1.99, 3.35], bbox: [1, 2, 5, 6] }],
    boundaries: [
      [1, 2, 5, 2, 2], [5, 2, 5, 3, 2], [5, 3, 2, 3, 2],
      [2, 3, 2, 6, 2], [2, 6, 1, 6, 2], [1, 6, 1, 2, 2],
    ],
    walls: [...PLAN.walls, [0.5, 3.3, 1.75, 3.3, 0.1]],
  };

  it("moves a blocked point within the actual concave room boundary", () => {
    const old = readyFloor({ ...concave, boundaries: undefined });
    expect(check(withExit(old.walls), old)).toContainEqual(expect.stringContaining("is inside a wall"));
    const floor = readyFloor(concave);
    const [x, y] = floor.rooms[0]!.at;
    expect(x > 20 && x < 100 && y > 220 && y < 300).toBe(true);
    expect(x < 40 || y > 280).toBe(true);
    expect(floor.walls).toEqual(old.walls);
    expect(check(withExit(floor.walls), floor)).toEqual([]);
  });

  it("preserves room diagnostics when the CAD boundary is open or has no clear spot", () => {
    const open = readyFloor({ ...concave, boundaries: concave.boundaries!.slice(0, -1) });
    const narrow = readyFloor({
      ...concave,
      rooms: [{ id: "102", use: "650", inside: [1.99, 3.35], bbox: [1.8, 3.15, 2.02, 3.55] }],
      boundaries: [[1.8, 3.15, 2.02, 3.15, 2], [2.02, 3.15, 2.02, 3.55, 2],
        [2.02, 3.55, 1.8, 3.55, 2], [1.8, 3.55, 1.8, 3.15, 2]],
    });
    for (const floor of [open, narrow]) {
      expect(floor.rooms).toEqual([{ name: "102", at: [39.8, 273] }]);
      expect(check(withExit(floor.walls), floor)).toContainEqual(expect.stringContaining("is inside a wall"));
    }
  });

  it("takes wall ends after snapping into account when placing a point", () => {
    const wall = [1.65, 4.25, 1.65, 5.5, 0.1];
    const plan: ReadyPlan = {
      ...PLAN,
      walls: [...PLAN.walls, wall],
      rooms: [{ id: "102", use: "650", inside: [1.89, 3.75], bbox: [1, 3, 4, 5] }],
      boundaries: [[1, 3, 4, 3, 2], [4, 3, 4, 5, 2], [4, 5, 1, 5, 2], [1, 5, 1, 3, 2]],
    };
    const original = readyFloor(plan);
    expect(original.rooms[0]!.at).toEqual([37.8, 265]);
    const snapped = { ...plan, walls: [...plan.walls, [0.8, 4, 1.39, 4, 0.14]] };
    const blocked = readyFloor({ ...snapped, boundaries: undefined });
    expect(check(withExit(blocked.walls), blocked)).toContainEqual(expect.stringContaining("is inside a wall"));
    const floor = readyFloor(snapped);
    expect(floor.rooms[0]!.at).not.toEqual(original.rooms[0]!.at);
    expect(check(withExit(floor.walls), floor)).toEqual([]);
  });

  it("keeps bedroom doors shut for a hallway only interior", () => {
    const floor = readyFloor(PLAN, true);
    expect(kinds(floor.walls)).toEqual(["door", "shut", "window"]);
    expect(floor.rooms.map((r) => r.name)).toEqual(["100", "102"]);
    expect(check(withExit(floor.walls), floor)).toEqual([]);
    const sealed = { ...floor, rooms: [{ name: "101", at: readyFloor(PLAN).rooms[1]!.at }] };
    expect(check(withExit(floor.walls), sealed)).toContainEqual(expect.stringContaining("cannot be reached"));
  });
});
