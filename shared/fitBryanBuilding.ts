import type { FeatureWindow, Massing, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { PLANT_GRID, box, plainWindow, rim, skin, unit } from "./plantKit";

// Bryan Building (way/261715431): a low brick block behind Featheringill, its flat roof patched together from grey and pinkish white
// membrane. Photos: data/reference/bryan-building (Google Earth October 2025, Street View September 2013). About 5.5 m by lidar.

const BRICK = "brick_law_plain";
type Span = [number, number];
interface Zone { u: Span; w: Span; eave: number; color: Volume["roofColor"] }

const zones: Zone[] = [
  { u: [-253.2, -236], w: [231.6, 239.2], eave: 5, color: "calhounSlate" },
  { u: [-236, -223.3], w: [231.6, 244], eave: 5.5, color: "plantPink" },
  { u: [-253.2, -240.7], w: [239.2, 267.3], eave: 5.2, color: "calhounSlate" },
  { u: [-240.7, -236], w: [239.2, 244], eave: 5.5, color: "plantPink" },
  { u: [-240.7, -223.3], w: [244, 259.5], eave: 5.3, color: "calhounSlate" },
  { u: [-240.7, -223.3], w: [259.5, 267.3], eave: 5.3, color: "plantPink" },
  { u: [-223.3, -208.1], w: [238.7, 267.3], eave: 5.6, color: "plantPink" },
  { u: [-208.1, -192.8], w: [238.7, 250.8], eave: 5.1, color: "calhounSlate" }, // north east annex
];

const SOUTH = 267.3, EAST = -208.1, SILL = 2.85;
// The 2013 garden view shows low planting either side of the door. Keep the landing clear.
const beds: [number, number][][] = [
  [[-240, 267.6], [-225.9, 267.6], [-225.9, 268.5], [-231, 269], [-237, 269.8], [-240, 269.6]],
  [[-223.9, 267.6], [-208.3, 267.6], [-208.3, 268.5], [-215, 268.3], [-223.9, 268.7]],
];
const sash = (at: Pick<FeatureWindow, "u" | "w" | "axis" | "flip">, y = SILL): FeatureWindow => plainWindow(at, y, 1.25, 2);
const southWindows = [-250.6, -247, -243.4, -238.8, -235, -231.3, -226.9, -222.1, -220.1, -217.2, -215.2, -211.4]; // the seven east ones are measured, the rest estimated
const eastWindows = [253, 255, 259, 261, 265.2], annexSouth = [-204.8, -201, -196.6], annexEast = [241.8, 245, 248.2];
const windows: FeatureWindow[] = [
  ...southWindows.map((u) => sash({ u, w: SOUTH, axis: "w" })), ...eastWindows.map((w) => sash({ u: EAST, w })),
  ...annexSouth.map((u) => sash({ u, w: 250.8, axis: "w" })), ...annexEast.map((w) => sash({ u: -192.8, w })),
  ...[-219.6, -212.6].map((u) => sash({ u, w: 238.7, axis: "w", flip: true })),
];
const sill: SlabTone = "rowConcrete";
const sills: Slab[] = [
  ...southWindows.map((u) => box([u - 0.7, u + 0.7], [SOUTH, SOUTH + 0.14], SILL - 0.14, SILL, sill)),
  ...eastWindows.map((w) => box([EAST, EAST + 0.14], [w - 0.7, w + 0.7], SILL - 0.14, SILL, sill)),
  ...annexSouth.map((u) => box([u - 0.7, u + 0.7], [250.8, 250.94], SILL - 0.14, SILL, sill)),
];

export const BRYAN_BUILDING: Massing = {
  grid: PLANT_GRID,
  baseH: 0,
  volumes: zones.map(({ u, w, eave, color }): Volume => ({ u, w, eave, roof: "flat", facade: BRICK, bands: [], roofColor: color })),
  doors: [{ name: "Bryan Building", u: -224.9, w: SOUTH, axis: "w", width: 1.15, height: 2.5, y: 1.25, buttrick: "metal", paint: "black" }],
  featureWindows: windows,
  pavements: [
    ...beds.map((points) => ({ points, tone: "groundcover" as const })),
    // Curved brick walk in the 2025 overhead. Ends under the canopy are estimates.
    { tone: "redBrick", points: [[-225.6, 268.5], [-224.2, 268.5], [-224.2, 270.5], [-222.5, 272], [-216.6, 272], [-214.2, 272.7], [-211.7, 274.2], [-199.8, 274.2], [-199.8, 275.6], [-212.1, 275.6], [-214.8, 274], [-216.8, 273.4], [-223, 273.4], [-225.6, 271.1]] },
  ],
  plants: beds.map((points, i) => ({ kind: "liriope", points, seed: 741 + i })),
  // Small round roof vents.
  tubes: ([[-230.8, 234.7, 5.5], [-244.4, 238.1, 5], [-225, 252.4, 5.3], [-242.7, 254.6, 5.2], [-246.4, 259.6, 5.2]] as const).map(([u, w, y]): Tube => ({ from: [u, w, y], to: [u, w, y + 0.7], radius: 0.28, endRadius: 0.36, tone: "recUnit", mouth: "recSlot" })),
  slabs: [
    ...sills,
    // Brick piers and dark downpipes between the window pairs, and the dark metal roof edge over them.
    ...[-223.4, -218.65, -213.3, -208.5].map((u) => skin([u - 0.35, u + 0.35], [SOUTH, SOUTH + 0.16], -0.5, 5.3, BRICK)),
    ...[-223, -218.3].map((u) => box([u, u + 0.12], [SOUTH + 0.16, SOUTH + 0.28], 0.8, 5.3, "recIron")),
    ...[251.8, 257, 263.2, 266.9].map((w) => skin([EAST, EAST + 0.16], [w - 0.35, w + 0.35], -0.5, 5.3, BRICK)),
    box([-253.2, EAST + 0.1], [SOUTH, SOUTH + 0.2], 5.35, 5.58, "blairDark"), box([EAST, EAST + 0.2], [250.8, SOUTH + 0.2], 5.35, 5.58, "blairDark"),
    ...zones.filter((_, i) => i !== 3).flatMap(({ u, w, eave }) => rim(u, w, eave, "recUnit", 0.22, 0.22)),
    // The last bay stands a little taller.
    skin([-213.3, EAST + 0.2], [SOUTH, SOUTH + 0.21], 5.3, 6.1, BRICK), box([-213.4, EAST + 0.3], [SOUTH - 0.05, SOUTH + 0.26], 6.1, 6.25, "blairDark"),
    // South entrance with a concrete threshold, glazed upper panel, transom and wall light.
    box([-225.7, -224.1], [SOUTH, 268.5], 0.9, 1.25, "rowConcrete"),
    box([-225.31, -224.49], [SOUTH + 0.1, SOUTH + 0.12], 2.39, 3.58, "blairGlass"),
    box([-225.54, -224.26], [SOUTH, SOUTH + 0.06], 3.78, 4.55, "recIron"),
    box([-225.45, -224.35], [SOUTH + 0.06, SOUTH + 0.08], 3.86, 4.47, "blairGlass"),
    box([-225.02, -224.78], [SOUTH, SOUTH + 0.19], 4.76, 4.92, "stadiumWhite"),
    // Shutter and door on the yard side, and a pale panel above them (Google Earth from the north west, size estimated).
    box([-233.8, -225], [231.55, 231.6], 3.3, 4.9, "recUnit"),
    skin([-233.4, -230.2], [231.54, 231.6], 0, 3.1, "shutter_plant"), box([-228.4, -227.3], [231.54, 231.6], 0, 2.4, "blairDark"),
    // Roof plant and one hatch.
    box([-242.9, -240.7], [234.6, 237], 5, 5.25, "ribConcrete"),
    ...unit(-249.4, 235.8, 5, 1.4, 3, 0.9), ...unit(-225.9, 238.9, 5.5, 1.4, 3, 0.9), ...unit(-238.3, 245.9, 5.3, 3, 1.4, 0.9), ...unit(-225.6, 248.4, 5.3, 2.4, 2.4, 1.3),
    ...unit(-237.1, 253.4, 5.3, 2.4, 2), ...unit(-248.4, 253.9, 5.2, 3.2, 2.6, 1.3), ...unit(-244.8, 263.7, 5.2, 1.5, 2.2), ...unit(-231.5, 264.6, 5.3, 1.6, 2.4),
    ...unit(-212.5, 257.8, 5.6, 1.3, 2.6), ...unit(-198.2, 243, 5.1, 2.2, 2),
  ],
};
