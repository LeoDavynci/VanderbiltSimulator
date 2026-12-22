// Light Hall: the 1977 red brick block with three glazed research floors of Medical Research Building IV added on top in 2008.
// Plan and roof levels: OSM outline and 0.5 m USGS roof heights. Skins: Google Earth 3D dated 10/12/2025, VUMC Reporter photo 2008.
import type { Massing, Slab } from "./buildingSpecs";
import { box } from "./wallBands";

const U: [number, number] = [-690.5, -623.9], W: [number, number] = [92.8, 130.4];
const SPLIT = 30.2, ROOF = 47.1;
const FLOORS = [2.6, 6.8, 11, 15.2, 19.4, 23.6];
// Starts and ends either side of the glazed link on the north wall.
const ring: [number, number][] = [[U[1], 118.5], [U[1], W[1]], [U[0], W[1]], [U[0], W[0]], [U[1], W[0]], [U[1], 99.5]];
const east: [number, number][] = [[U[1], W[1]], [U[0], W[1]]], west: [number, number][] = [[U[0], W[0]], [-634.5, W[0]]]; // Langford's plaza wing stands against the rest
const row = 4.05;

export const LIGHT_HALL: Massing = {
  grid: 6.7,
  baseH: 0,
  volumes: [
    box(U, W, SPLIT, { facade: "brick_mcn_plain" }),
    box([U[0] - 0.12, U[1] + 0.12], [W[0] - 0.12, W[1] + 0.12], SPLIT + 0.9, { y0: SPLIT, solidWall: "medCream" }),
    box(U, W, ROOF, { y0: SPLIT + 0.9, solidWall: "medTeal" }),
    box([U[0] - 0.1, U[1] + 0.1], [W[0] - 0.1, W[1] + 0.1], 48, { y0: ROOF, solidWall: "medSilver" }),
    // Metal stair shaft on the south end, brick below the added floors.
    box([-695.5, U[0]], [101.4, 121.2], SPLIT, { facade: "brick_mcn_plain" }),
    box([-695.5, U[0]], [101.4, 121.2], 56, { y0: SPLIT, solidWall: "medSilver" }),
    box([-695.5, -691], [113, 119], 60, { y0: 56, solidWall: "medSilver" }),
    // Roof plant rooms.
    box([-689.5, -673.5], [112, 122.5], 52.4, { y0: 48, solidWall: "medSilver" }),
    box([-644, -625], [104, 122.5], 52.4, { y0: 48, solidWall: "medSilver" }),
    // Glazed link to the research tower over Langford Auditorium.
    box([U[1], -617.2], [100, 118], 46, { y0: 4.2, solidWall: "medTeal" }),
  ],
  slabs: [
    { u: [-634, -625], w: [130.4, 133.6], y0: 3.5, h: 0.25, tone: "medTeal" },
    ...[-633.6, -625.4].map((u): Slab => ({ u: [u - 0.15, u + 0.15], w: [133, 133.3], y0: -0.3, h: 3.8, tone: "medSilver" })),
  ],
  walks: [{ points: [[-629.5, 130.6], [-629.6, 142.5]], width: 2.6, tone: "sidewalk" }],
  doors: [{ u: -629.5, w: W[1], y: 0.12, width: 3.4, height: 2.9, axis: "w", glazed: true, storefront: true }],
  wallBands: [
    { path: east, y: FLOORS.slice(1), h: 1.5, glass: "bronze", frame: "iron", pitch: 1.7, bays: { width: 6.9, every: 8.3 } },
    { path: west, y: FLOORS.slice(1), h: 1.5, glass: "bronze", frame: "iron", pitch: 1.7, bays: { width: 6.9, every: 8.3 } },
    // Each added floor reads as a dark window strip over three pale sunshade lines.
    { path: ring, y: Array.from({ length: 4 }, (_, i) => SPLIT + 1.25 + i * row), h: 1.6, glass: "dark", frame: "silver", pitch: 9.5, rails: [2.25, 3.05] },
  ],
};
