import { describe, expect, it } from "vitest";
import { rowDepth, rowFloor, rowSpans, seatsAlong, sidePoint, type ArenaTier } from "../../shared/arena";
import { MEMORIAL_ARENA } from "../../shared/interiors/memorialArena";
import { outlineWalls } from "../../shared/planOutline";
import { BOARD_SHEET, clockText, RIBBON_SHEET } from "../../src/world/arenaLive";
import { CONFIG } from "../../src/core/config";
import { ART, PRINT_SIZE } from "../../src/world/arenaPrint";

const tier: ArenaTier = {
  name: "t", side: "north", seat: "chair", rows: 10, front: 20, tread: 0.8, z0: 0, rise: 0.3, half: 10, bow: [0, 2], back: 30,
  aisles: [{ at: -9.5, width: 1 }, { at: 0, width: 2 }], cut: { at: 5, width: 2, from: 6, to: 10, z: 1 },
};

describe("arena rows", () => {
  it("leaves the aisles and the tunnel clear of seats", () => {
    expect(rowSpans(tier, 0)).toEqual([[-9, -1], [1, 10]]);
    expect(rowSpans(tier, 6)).toEqual([[-9, -1], [1, 4], [6, 10]]);
  });
  it("curves the back rows in at the ends and keeps the first one straight", () => {
    expect(rowDepth(tier, 0, 10)).toBe(20);
    expect(rowDepth(tier, 10, 10)).toBeCloseTo(26);
    expect(rowDepth(tier, 10, 0)).toBeCloseTo(28);
  });
  it("spaces seats evenly and never tighter than asked", () => {
    const seats = seatsAlong([1, 4], 0.56);
    expect(seats).toHaveLength(5);
    expect(seats[1]! - seats[0]!).toBeCloseTo(0.6);
  });
  it("puts north at -y and west at -x", () => {
    expect(sidePoint("north", 3, 20)).toEqual([3, -20]);
    expect(sidePoint("west", 3, 20)).toEqual([-20, 3]);
  });
});

describe("outline walls", () => {
  it("walls the outside of joined rectangles, not the seam between them", () => {
    const walls = outlineWalls([[0, 10, 0, 10], [10, 20, 0, 5]], 2, [{ dir: "x", at: 0, a: 4, b: 6, kind: "door" }]);
    expect(walls.map((w) => [w.dir, w.at, w.from, w.to]).sort()).toEqual([["x", 0, 0, 20], ["x", 10, 0, 10], ["x", 5, 10, 20], ["y", 0, 0, 10], ["y", 10, 5, 10], ["y", 20, 0, 5]].sort());
    expect(walls.find((w) => w.at === 0 && w.dir === "x")!.openings).toHaveLength(1);
  });
});

it.each([["print", { width: PRINT_SIZE, height: PRINT_SIZE, art: ART }], ["ribbons", RIBBON_SHEET], ["boards", BOARD_SHEET]] as const)("keeps every piece of art on the %s sheet and apart", (_, sheet) => {
  const all = Object.entries(sheet.art);
  expect(all.length).toBeGreaterThan(0);
  for (const [name, [x, y, w, h]] of all) {
    expect(x >= 0 && y >= 0 && x + w <= sheet.width && y + h <= sheet.height, name).toBe(true);
    for (const [other, [a, b, c, d]] of all) if (other !== name) expect(x < a + c && a < x + w && y < b + d && b < y + h, `${name} over ${other}`).toBe(false);
  }
});

it("keeps Memorial's plaster ceiling over the exit signs of the top south doors", () => {
  const top = MEMORIAL_ARENA.tiers.find((t) => t.name === "south third")!, { ceiling, roof } = MEMORIAL_ARENA.hall!;
  expect(ceiling.z).toBeGreaterThan(rowFloor(top, top.rows) + CONFIG.arena.door.height + 0.3);
  expect(ceiling.z).toBeLessThan(roof);
  expect(ceiling.to).toBe(top.back);
});

it("counts down to tip-off and starts over", () => {
  expect(clockText(3600, 0)).toBe("60:00");
  expect(clockText(3600, 61.9)).toBe("58:59");
  expect(clockText(3600, 3599)).toBe("0:01");
  expect(clockText(3600, 3600)).toBe("60:00");
});
