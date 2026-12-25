// Ground around the south side: the paved drive circle island, the low wall at its corner, the sign stand, planting by the
// Round Wing and the entrances (Street View 2021 and 2025) and the brick court to the south (Google Earth top view).
// Positions and sizes are estimates. Trees and lamp posts come from the campus systems.
import { veeSign } from "./veeMark";
import type { Part } from "./medicalCenterNorthKit";
import type { Slab } from "./buildingSpecs";

// Drive circle: the road loop in paths.json, island radius inside its 6 m width.
const CU = -522.1, CW = 123.4, ISLAND = 5.2, SIDES = 20;
const ring = (r: number, deg: number): [number, number] =>
  [CU + r * Math.cos(deg * Math.PI / 180), CW + r * Math.sin(deg * Math.PI / 180)];
const curb: Slab[] = Array.from({ length: SIDES }, (_, i) => {
  const deg = (i + 0.5) * 360 / SIDES, [u, w] = ring(ISLAND - 0.1, deg);
  const half = ISLAND * Math.sin(Math.PI / SIDES);
  return { u: [u - 0.12, u + 0.12], w: [w - half, w + half], h: 0.15, turn: deg, onGround: true, tone: "stone" };
});

/** A shrub row from (u0, w0) to (u1, w1), one bush about every metre. */
const row = (u0: number, w0: number, u1: number, w1: number, size: [number, number, number]) => {
  const n = Math.max(1, Math.round(Math.hypot(u1 - u0, w1 - w0) / 1.1));
  return Array.from({ length: n + 1 }, (_, i) => ({ u: u0 + (u1 - u0) * i / n, w: w0 + (w1 - w0) * i / n, size }));
};
const HEDGE: [number, number, number] = [1.3, 1, 1.2], SHRUB: [number, number, number] = [1.2, 1.2, 1.2], LOW: [number, number, number] = [1, 0.7, 1];

export const SITE: Part = {
  volumes: [],
  slabs: [
    ...curb,
    // Low brick wall with a stone cap along the south west wing from the drive circle corner.
    { u: [-513, -503], w: [140.1, 140.6], h: 1, onGround: true, tone: "brick" },
    { u: [-513.1, -502.9], w: [140.02, 140.68], h: 0.12, rise: 1, onGround: true, tone: "stone" },
    // Sign stand on the walk by the entrance.
    { u: [-509.4, -509.25], w: [131.2, 132.2], h: 1.5, onGround: true, tone: "signBlue" },
  ],
  // Freestanding street marker. Base and lamp are built with the plaza.
  signs: [
    { axis: "w", u: -559.95, w: 198.68, y0: 9.08, width: 1.91, height: .69, text: "Medical Center\nNorth",
      fontScale: .83, bg: "#eee3d6", fg: "#2c2020" },
    veeSign({ axis: "w", u: -559.95, w: 198.69, y0: 9.81, height: .26 }),
    { axis: "w", u: -559.95, w: 198.69, y0: 8.83, width: 1.92, height: .25,
      text: "1161 21st Avenue\nMedical Center Dr Entrance", bg: "#eee3d6", fg: "#2c2020" },
  ],
  pavements: [
    { points: Array.from({ length: SIDES }, (_, i) => ring(ISLAND, i * 360 / SIDES)), tone: "cobble2" },
    { points: [[-541.25, 136.65], [-515, 136.65], [-515, 142.4], [-541.25, 142.4]], tone: "paving" },
    // South court: the walk down the west side, the cross walk and the diagonal brick plaza.
    { points: [[-571, 133], [-537, 133], [-537, 136.65], [-541.25, 136.65], [-541.25, 142.4], [-571, 144]], tone: "terraceBrick" },
    { points: [[-569.5, 143.9], [-562.5, 143.5], [-562.5, 197], [-567, 199]], tone: "terraceBrick" },
    { points: [[-567, 197], [-541.5, 203], [-541.5, 210], [-548, 224], [-556, 224], [-565, 212]], tone: "redBrick" },
  ],
  shrubs: [
    // Round Wing west side: the clipped hedge along the low wall, the tall conical evergreen and shrubs by the door.
    ...row(-512.5, 76, -503.5, 76, HEDGE),
    { u: -501.3, w: 76.4, size: [2.2, 4.8, 2.2] },
    ...[[-499.3, 77], [-497.6, 76.6], [-495.9, 77], [-486.8, 77.4], [-485.1, 78]].map(([u, w]) => ({ u: u!, w: w!, size: SHRUB })),
    // Beds at the foot of the entrances round the drive circle.
    ...row(-514, 141.4, -503.5, 141.4, LOW), ...row(-505, 115, -505, 122.5, LOW), ...row(-505, 131.5, -505, 139, LOW),
    // Leave gaps at both diagonal paths and around the bronze.
    ...row(-558, 141.6, -547.1, 141.6, [1.35, 1.47, 1.42]),
    ...row(-560.6, 150.5, -560.6, 174.7, LOW),
    ...row(-560.6, 185, -560.6, 194, LOW),
    ...row(-571.7, 154.3, -571.7, 190.5, [1.33, 1.22, 1.3]),
    // South court beds.
    ...row(-548.8, 144, -548.8, 157, SHRUB),
  ],
};
