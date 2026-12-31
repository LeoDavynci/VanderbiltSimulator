import { describe, expect, it } from "vitest";
import { FURNITURE_KINDS, furnitureOnPlan, furnitureParts } from "../../shared/interiorFurniture";

const SEATS: Partial<Record<(typeof FURNITURE_KINDS)[number], number>> = {
  sofa: 3, armchair: 1, loungeChair: 1, chair: 1, diningChair: 1, officeChair: 1, stool: 1, theaterSeat: 1, booth: 4, toilet: 1,
};

const HUNG = ["urinal", "sink", "mirror", "handDryer", "towels"];

describe("shared furniture", () => {
  it.each(FURNITURE_KINDS)("%s stands on the floor, round its own middle, with its seats at sitting height", (kind) => {
    const parts = furnitureParts({ kind });
    expect(Math.min(...parts.map((p) => p.y))).toBeGreaterThanOrEqual(0);
    if (HUNG.includes(kind)) expect(Math.min(...parts.map((p) => p.y))).toBeGreaterThan(0.3);
    else expect(Math.min(...parts.map((p) => p.y))).toBeLessThan(0.15);
    expect(parts.every((p) => p.h > 0 && p.points.length > 2)).toBe(true);
    const xs = parts.flatMap((p) => p.points.map(([x]) => x));
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0, 1);
    const seats = parts.filter((p) => p.seat);
    expect(seats).toHaveLength(SEATS[kind] ?? 0);
    for (const s of seats) if (kind !== "stool") expect(s.y + s.h).toBeCloseTo(0.45, 1);
  });

  it("puts as many basins and stalls in a row as asked, and leaves the way into each stall and shower open", () => {
    const width = (parts: ReturnType<typeof furnitureParts>): number => { const xs = parts.flatMap((p) => p.points.map(([x]) => x)); return Math.max(...xs) - Math.min(...xs); };
    expect(width(furnitureParts({ kind: "stalls", count: 4 }))).toBeCloseTo(4 * 0.92);
    const row = furnitureParts({ kind: "stalls", count: 3, size: [3, 1.6] }).filter((p) => p.solid);
    const wash = furnitureParts({ kind: "showers", count: 3, size: [3] }).filter((p) => p.solid);
    expect(wash).toHaveLength(4);
    for (const x of [-1, 0, 1]) for (const parts of [row, wash]) expect(parts.some((p) => { const xs = p.points.map((q) => q[0]); return Math.min(...xs) < x + 0.28 && Math.max(...xs) > x - 0.28; })).toBe(false);
    expect(furnitureParts({ kind: "sinkCounter", count: 5 }).filter((p) => p.points.length > 4)).toHaveLength(10);
    expect(Math.max(...furnitureParts({ kind: "toilet", size: [0.4, 0.7, 0.8] }).map((p) => p.y + p.h))).toBeCloseTo(0.8);
  });

  it("gives every stall a door that hangs in its front and swings in, whichever way the row faces", () => {
    const [door, ...more] = furnitureOnPlan({ kind: "stalls", at: [0, 0], turn: 90, count: 2, size: [2, 1.5] }, 1).filter((p) => p.door);
    expect(more).toHaveLength(1);
    expect(door!.points.map(([x]) => x)).toEqual([0.725, 0.725, 0.75, 0.75].map((x) => expect.closeTo(x)));
    expect(door!.door!.into.map((v) => Math.round(v) + 0)).toEqual([-1, 0]); // the row faces right
  });

  it("leaves out only the faces buried in the rest of the piece", () => {
    const [chest, front] = furnitureParts({ kind: "drawers", count: 1 });
    expect(chest!.unseen).toBeUndefined(); // the drawer covers part of its front, not all
    const [a, b] = [front!.points[front!.unseen![0]!]!, front!.points[(front!.unseen![0]! + 1) % 4]!];
    expect(front!.unseen).toHaveLength(1);
    expect([a[1], b[1]]).toEqual([0.25, 0.25]); // the back of the drawer, on the chest
  });

  it("takes sizes, colors and counts from the plan and turns clockwise from the top", () => {
    const [seat] = furnitureOnPlan({ kind: "sofa", at: [100, 200], turn: 90, size: [2.4], count: 4, color: [1, 0, 0, 1] }, 20).filter((p) => p.seat);
    expect(seat!.color).toEqual([1, 0, 0, 1]);
    expect(seat!.seat!.facing.map((v) => Math.round(v) + 0)).toEqual([1, 0]);
    const all = furnitureOnPlan({ kind: "sofa", at: [100, 200], turn: 90, size: [2.4] }, 20).flatMap((p) => p.points);
    expect([Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))].map(Math.round)).toEqual([176, 224]);
    expect(furnitureParts({ kind: "table", count: 5 }).filter((p) => p.seat)).toHaveLength(5);
  });
});
