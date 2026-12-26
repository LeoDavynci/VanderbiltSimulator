import { describe, expect, it } from "vitest";
import { FURNITURE_KINDS, furnitureOnPlan, furnitureParts } from "../../shared/interiorFurniture";

const SEATS: Partial<Record<(typeof FURNITURE_KINDS)[number], number>> = {
  sofa: 3, armchair: 1, loungeChair: 1, chair: 1, diningChair: 1, officeChair: 1, stool: 1, booth: 4,
};

describe("shared furniture", () => {
  it.each(FURNITURE_KINDS)("%s stands on the floor, round its own middle, with its seats at sitting height", (kind) => {
    const parts = furnitureParts({ kind });
    expect(Math.min(...parts.map((p) => p.y))).toBeGreaterThanOrEqual(0);
    expect(Math.min(...parts.map((p) => p.y))).toBeLessThan(0.15);
    expect(parts.every((p) => p.h > 0 && p.points.length > 2)).toBe(true);
    const xs = parts.flatMap((p) => p.points.map(([x]) => x));
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0, 1);
    const seats = parts.filter((p) => p.seat);
    expect(seats).toHaveLength(SEATS[kind] ?? 0);
    for (const s of seats) if (kind !== "stool") expect(s.y + s.h).toBeCloseTo(0.45, 1);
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
