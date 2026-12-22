import { expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { PHI_DELTA_THETA } from "../../shared/offcampus/phi-delta-theta";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";

const id = "way/544597220";
const massing = PHI_DELTA_THETA.massing!;
const at = (u: number, w: number) => gridPoint(massing.grid, u, w);
const building = { id, height: 9.7, footprint: [at(-482.5, 20.4), at(-461.7, 20.4), at(-461.7, 32.9)] };
const spec = { id, massing, wall: PHI_DELTA_THETA.wall!, floorHeight: 3.2, roof: "gable", trim: "white_column" };
const surface = buildingWalkSurfaces([building], new Map([[id, spec]]), () => 0);
const height = (u: number, w: number) => surface(...at(u, w));

it("keeps the widened porch level across the side ramp opening", () => {
  for (const u of [-485.85, -485.05, -484.25]) {
    for (let w = 21; w < 32.9; w += 0.2) expect(height(u, w)).toBeCloseTo(0.97);
    expect(height(u, 32.9)).toBeCloseTo(0.97);
  }
});

it("keeps the turn clear and both approaches flush with the court landing", () => {
  for (const u of [-485.85, -485.05, -484.25]) {
    for (const w of [38.16, 38.96, 39.76]) expect(height(u, w)).toBeCloseTo(0.39);
  }
  expect(height(-485.05, 38.06)).toBeCloseTo(0.39);
  expect(height(-484.15, 38.96)).toBeCloseTo(0.39);
  expect(height(-479, 38.96)).toBeCloseTo(1.09);
});
