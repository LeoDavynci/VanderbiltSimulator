import type { FittedDoor, Massing, Slab, Volume } from "./buildingSpecs";

// The OSM record includes the research floors over the auditorium. The 59.3 m
// footprint height is not the roof of either the plaza wing or the plant.
const plant = (u: Volume["u"], w: Volume["w"], y0: number, eave: number): Volume => ({
  u, w, y0, eave, roof: "flat", roofColor: "membrane", solidWall: "towerConcrete",
});

// IMG_5716 at 9-12 seconds looks west at the main lobby. The three steps on
// the right are the north return, facing the passage to Eskind. Recess the
// lobby behind the piers, with the rendered metal doors at the prompt planes.
export const LANGFORD_DOORS: FittedDoor[] = [
  ...[-603.8, -597.7, -591.6].map((u): FittedDoor => ({
    u, w: 125.45, axis: "w", width: 2.36, height: 2.66, y: 0.43, glazed: true, visual: false,
  })),
  { u: -576.4, w: 121.5, width: 2.36, height: 2.66, y: 0.43, glazed: true, visual: false },
];

const garden = (u: Slab["u"], w: Slab["w"], top: number): Slab[] => [
  { u, w, y0: -0.5, h: top + 0.5, facade: "brick_mcn_plain" },
  { u, w, y0: top, h: 0.09, tone: "alumniBrick" },
];

export const LANGFORD: Massing = {
  grid: 6, bayWidth: 3.55, baseH: 0, langford: true,
  volumes: [
    // The 0.5 m CHM puts the low perimeter cap at 16.1, and the reflective
    // lab floors back from it at u=-579.5, w=124.3. The west and rear plant
    // retain their original lidar elevations. See langfordExterior for skins.
    { u: [-617, -576.4], w: [69, 125.45], roof: "flat", eave: 14.85, solidWall: "libraryDarkGlass", roofColor: "membrane" },
    { u: [-617, -575.4], w: [125.45, 126.5], roof: "flat", eave: 16.1, y0: 4.05, solidWall: "mcnCream" },
    { u: [-576.4, -575.4], w: [69, 125.45], roof: "flat", eave: 16.1, y0: 4.05, solidWall: "mcnCream" },
    { u: [-604.5, -579.5], w: [69, 124.3], roof: "flat", y0: 14.85, eave: 54.1, floors: 9,
      roofColor: "membrane", solidWall: "libraryDarkGlass" },
    { u: [-604.5, -579.5], w: [61.6, 69], roof: "flat", eave: 54.1, floors: 13, roofColor: "membrane", solidWall: "libraryDarkGlass" },
    { u: [-617, -604.5], w: [67.9, 124.3], roof: "flat", eave: 65.1, floors: 15, roofColor: "membrane", solidWall: "mcnCream" },
    { u: [-625.2, -617], w: [85.2, 126.5], roof: "flat", eave: 9.5, floors: 2 },
    { u: [-633.1, -617], w: [73.3, 85.2], roof: "flat", eave: 9.5, floors: 2 },
    { u: [-631.6, -626], w: [67.2, 73.3], roof: "flat", eave: 4.9, floors: 1 },
    plant([-625.2, -617], [94, 115], 9.5, 73.6),
    plant([-617, -610], [94, 115], 65.1, 73.6),
    plant([-602, -592], [75, 83], 54.1, 61.8),
    plant([-602, -592], [109, 115], 54.1, 60),
    plant([-602, -592], [83, 109], 54.1, 58.9),
  ],
  doors: LANGFORD_DOORS,
  signs: [
    { axis: "w", u: -588.25, w: 126.57, y0: 3.02, width: 2.7, height: 0.49, text: "Langford Auditorium", bg: "transparent", fg: "#534b45" },
    { u: -604.38, w: 96.5, y0: 59.1, width: 27, height: 4, text: "Vanderbilt", bg: "transparent", fg: "#fffdeb" },
  ],
  stairs: [{ u: -576.4, w: 121.5, width: 5.3, y0: -0.02, rise: 0.45, landing: 1.04, risers: 3,
    tread: 0.35, tone: "libraryAggregate", bare: true, rails: true }],
  // The raised lobby apron meets the side passage and the main walk on two
  // different grades. Keep the downhill route between the brick planters.
  ramps: [
    { u: [-576.4, -572.8], w: [126.5, 131.6], axis: "u", y: [0.43, -0.025], tone: "paving", foundation: true },
    { u: [-581.2, -577.8], w: [131.6, 139], axis: "w", y: [0.43, 0.13], tone: "paving", foundation: true },
  ],
  slabs: [
    ...garden([-577.8, -576.7], [131.6, 137.2], 0.83),
    ...garden([-615.5, -581.2], [131.6, 137.2], 0.91),
    ...garden([-610, -595], [136.7, 137.05], 1.96),
    { u: [-610.02, -594.98], w: [136.66, 137.09], y0: 2.05, h: 0.08, tone: "limestone" },
    // Cover a 3 m terrain depression at the foot of the retaining wall.
    { u: [-598, -590.3], w: [136.8, 143.2], y0: -3.94, h: 4.36, tone: "mulch", facadeGrade: true },
    // Five pairs of fan openings inside the recessed mechanical well.
    ...[85.5, 90.7, 95.9, 101.1, 106.3].flatMap(w => [-599.5, -594.5].flatMap((u): Slab[] => [
      { u: [u - 2, u + 2], w: [w - 2, w + 2], y0: 58.9, h: 0.5, tone: "slate" },
      { u: [u - 1.34, u + 1.34], w: [w - 1.34, w + 1.34], y0: 59.4, h: 0.09, turn: 45, tone: "iron" },
    ])),
  ],
  fences: [{ points: [[-610, 136.88], [-595, 136.88]], y: 2.13, height: 1.07, pitch: 0.15, tone: "ingramMetal" }],
  shrubs: [
    ...Array.from({ length: 7 }, (_, i) => ({ u: -609 + 2.2 * i, w: 138.55, size: [1.4, 2.6, 1.5] as [number, number, number] })),
    ...[-614, -607.5, -601, -594.5, -588].flatMap((start) => [133, 135.4].flatMap((w) =>
      Array.from({ length: 4 }, (_, i) => ({ u: start + 1.62 * i, w, size: [2.55, 1.29 + 0.27 * (i % 2), 2.25] as [number, number, number] })))),
  ],
  pavements: [
    // Stop the draped finish at the foot of the steps so all three treads show.
    { points: [[-576.4, 69], [-576.4, 118.85], [-574.66, 118.85], [-574.66, 124.15],
      [-576.4, 124.15], [-576.4, 126.5], [-572.8, 126.5], [-572.15, 69]], tone: "paving" },
    { points: [[-576.7, 131.6], [-572.8, 131.6], [-572.8, 139], [-576.7, 139]], tone: "paving" },
    { points: [[-617, 125.45], [-576.4, 125.45], [-576.4, 131.6], [-617, 131.6]], y: 0.43, foundation: true, finish: "aggregate", tone: "paving" },
  ],
};
