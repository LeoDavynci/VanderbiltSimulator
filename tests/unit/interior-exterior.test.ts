import { describe, expect, it } from "vitest";
import { BISHOP_JOHNSON } from "../../shared/fitBishopJohnson";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { BISHOP_JOHNSON_INTERIOR } from "../../shared/interiors/bishopJohnson";

describe("fitted interior doors", () => {
  it("finds the doors of a campus site and keeps only the named entrance", () => {
    const door = BISHOP_JOHNSON.doors!.find((d) => d.name === "gallery")!;
    const found = fittedInteriorDoors(BISHOP_JOHNSON_INTERIOR)!;
    expect(found).toHaveLength(1);
    expect(found[0]![0]).toBeCloseTo(door.u);
    expect(found[0]![1]).toBeCloseTo(door.w);
    expect(fittedInteriorDoors({ ...BISHOP_JOHNSON_INTERIOR, entranceNames: undefined })).toHaveLength(BISHOP_JOHNSON.doors!.length);
  });
});
