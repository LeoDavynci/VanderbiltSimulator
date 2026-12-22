import type { Override } from "./buildingSpecs";
import { exterior, site } from "./siteFit";

// The columns, entablature, pediments and roof are drawn by src/world/centennialBuildings.ts. This file keeps what a visitor walks on or through.

// Grid 56.3: +u runs ENE (56.3 deg, long axis toward oval lawn), +w runs SSE (short axis toward Great Lawn).
const p = site(56.3, -700.01, -666.68);

export const PARTHENON_FIT: Override = exterior("parthenon", "F1", "limestone", 1, {
  grid: 56.3,
  volumes: [
    p.flat(-24, 24, -10.5, 10.5, 13.04, { y0: 2.64, solidWall: "parthenonDeep", roofColor: "parthenonStone" }),
  ],
  centennial: { kind: "parthenon", u: -700.01, w: -666.68 },
  doors: [
    { u: -676.0, w: -666.68, axis: "u", flip: false, width: 3.6, height: 6.0, y: 2.64, glazed: false },
    // Ground-level museum entrance under the terrace, between the two stairs
    { u: p.point([48.9, 0])[0], w: -666.68, axis: "u", flip: false, width: 2.6, height: 2.4, y: -1.5, glazed: true, storefront: true, name: "Parthenon museum" },
  ],
  pavements: [
    // Terrain-draped east plaza forecourt and west approach apron
    { points: [p.point([49.6, -15]), p.point([61.8, -13]), p.point([61.8, 13]), p.point([49.6, 15])], tone: "patio" },
    { points: [p.point([-48.0, -12.0]), p.point([-40.5, -14.0]), p.point([-40.5, 14.0]), p.point([-48.0, 12.0])], tone: "patio" },
  ],
  slabs: [
    // Three-stepped stylobate, clear of the top of the knoll (1.6 m over the base) so every step shows
    { ...p.bounds(-40.5, 41.0, -17.2, 17.2), y0: -0.8, h: 2.48, tone: "parthenonStone" },
    { ...p.bounds(-38.0, 38.5, -16.5, 16.5), y0: 1.6, h: 0.56, tone: "parthenonStone" },
    { ...p.bounds(-35.8, 36.2, -15.8, 15.8), y0: 2.1, h: 0.54, tone: "parthenonStone" },
    // Half steps to the doors at both ends
    ...([[38.5, 39], [36.2, 36.7], [-38.5, -38], [-36.3, -35.8]] as const).map(([a, b], i) => ({ ...p.bounds(a, b, -6, 6), y0: 1.6, h: i % 2 ? 0.8 : 0.32, tone: "parthenonStone" as const })),
    // Cheek walls beside the twin east stairways, stepping down with the bank to the plaza
    ...([[-15, -13.5], [-4.2, -3.2], [3.2, 4.2], [13.5, 15]] as const).flatMap(([a, b]) => [
      { ...p.bounds(41, 45.4, a, b), y0: -1.6, h: 3.6, tone: "parthenonStone" as const },
      { ...p.bounds(45.4, 50.4, a, b), y0: -2.6, h: 2.9, tone: "parthenonStone" as const },
    ]),
    // The terrace runs out over the museum entrance as a lookout
    { ...p.bounds(40.9, 48.9, -3.3, 3.3), y0: -2.4, h: 4.08, tone: "parthenonStone" },
    { ...p.bounds(48.8, 50.9, -3.2, 3.2), y0: -2.4, h: 0.9, tone: "parthenonStone" }, // level doorstep over the uneven bank
    // East plaza perimeter stone benches
    { ...p.bounds(52.0, 56.0, -12.6, -11.8), onGround: true, h: 0.5, tone: "parthenonStone" },
    { ...p.bounds(58.0, 62.0, -12.2, -11.4), onGround: true, h: 0.5, tone: "parthenonStone" },
    { ...p.bounds(52.0, 56.0, 11.8, 12.6), onGround: true, h: 0.5, tone: "parthenonStone" },
    { ...p.bounds(58.0, 62.0, 11.4, 12.2), onGround: true, h: 0.5, tone: "parthenonStone" },
  ],
  fences: [{ points: [p.point([41.4, -3.1]), p.point([48.7, -3.1]), p.point([48.7, 3.1]), p.point([41.4, 3.1])], y: 1.68, height: 1.05, pitch: 0.14, tone: "iron" }],
  stairs: [
    // Twin flanking east stairways around the ground-level museum entrance
    { u: p.point([41.0, -8.85])[0], w: p.point([41.0, -8.85])[1], width: 9.3, y0: -1.6, rise: 3.28, risers: 21, tread: 0.45, axis: "u", flip: false, tone: "parthenonStone", rails: true },
    { u: p.point([41.0, 8.85])[0], w: p.point([41.0, 8.85])[1], width: 9.3, y0: -1.6, rise: 3.28, risers: 21, tread: 0.45, axis: "u", flip: false, tone: "parthenonStone", rails: true },
  ],
  walks: [
    { points: [p.point([-48.0, 0]), p.point([-58.0, 0])], width: 4.5, tone: "sidewalk" },
    { points: [p.point([-42.0, -19.0]), p.point([42.0, -19.0])], width: 3.0, tone: "sidewalk" },
    { points: [p.point([-42.0, 19.0]), p.point([42.0, 19.0])], width: 3.0, tone: "sidewalk" },
  ],
});
