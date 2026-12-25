import { HAWKINS_SEATS, HAWKINS_WALL } from "./fitHawkinsField";
import { gridPoint } from "./grid";

// Sports floodlights: where every tower stands, what it carries and the ground it lights. One list, drawn and lit by src/world/floodlights.ts.
// Pole feet were read off the Esri aerial (zoom 19), where a mast and its shadow meet; heights from the length of the shadows and of the lean.
// Lamp counts: 98 LED fixtures at Hawkins Field (Vanderbilt News, April 2016), rows of lamps elsewhere counted on the aerial and on the
// Wikimedia Commons drone photo of FirstBank Stadium.

export type Pt = readonly [number, number];
/** Ground the towers light. outline: world meters. level: brightness, 1 is a lit game. spill: meters over which the light dies outside it. */
export interface FloodField { name: string; outline: readonly Pt[]; level: number; spill: number }
/** One tower. top: height over the ground at its foot, or topY as a world height. rows: lamps in each row, top first. lights: the fields it faces, one head for each. */
export interface FloodTower { x: number; z: number; top?: number; topY?: number; rows: readonly number[]; lights: readonly string[] }

const rect = (grid: number, u: Pt, w: Pt, x = 0, z = 0): Pt[] => ([[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]] as const)
  .map(([a, b]) => { const [dx, dz] = gridPoint(grid, a, b); return [x + dx, z + dz]; });

export const FLOOD_FIELDS: readonly FloodField[] = [
  { name: "stadium", outline: rect(9.2, [-601.1, -491.5], [-491.7, -442.8]), level: 1, spill: 75 }, // reaches up the stands
  { name: "hawkins", outline: [...HAWKINS_WALL, ...[...HAWKINS_SEATS].reverse()], level: 1, spill: 26 },
  { name: "tennis", outline: rect(7.2, [-37.6, 37.6], [-47.2, 47.2], -398.6, -650.5), level: 0.95, spill: 14 },
  { name: "turf", outline: rect(6.1, [-807.3, -701.3], [-576, -521.7]), level: 0.85, spill: 16 },
  { name: "practice", outline: rect(6.1, [-816, -731], [-512.5, -460.6]), level: 0.8, spill: 16 },
  { name: "soccer", outline: rect(6.1, [-844, -739], [-439.1, -371.1]), level: 0.85, spill: 18 },
  { name: "southwest", outline: rect(6.1, [-1102.4, -1052.4], [-562.1, -462.1]), level: 0.7, spill: 14 },
  { name: "southeast", outline: rect(6.1, [-1112.6, -1056.6], [-410.4, -316.4]), level: 0.7, spill: 14 },
  { name: "basketball", outline: [[-578.4, -946.8], [-589.6, -945.5], [-591.4, -960.5], [-580.2, -961.9]], level: 0.75, spill: 11 }, // OSM way/724135900
];

const on = (grid: number, at: readonly Pt[], rest: Omit<FloodTower, "x" | "z">, x = 0, z = 0): FloodTower[] =>
  at.map(([u, w]) => { const [dx, dz] = gridPoint(grid, u, w); return { x: x + dx, z: z + dz, ...rest }; });
const BIG = [4, 4, 4] as const;

export const FLOOD_TOWERS: readonly FloodTower[] = [
  // FirstBank Stadium: six behind the east stand, four on the west side, two of them up through the elevator towers. Feet on grid 9.2.
  ...on(9.2, [[-594, -391.4], [-580, -387.9], [-563, -384.9], [-531, -384.7], [-515, -387.2], [-499, -391.1]], { topY: 32.5, rows: [4, 4, 4, 4, 4], lights: ["stadium"] }),
  ...on(9.2, [[-592, -543.2], [-574, -547.6], [-518, -548.4], [-499, -544]], { topY: 32.6, rows: [4, 4, 4, 4, 4], lights: ["stadium"] }),
  // Hawkins Field: behind the plate, three along Jess Neely Drive, two at the outfield plaza and two in right field. The right field pair
  // stands behind the 2027 building here (the aerial still has them by the old bleachers).
  { x: -484.5, z: -528.5, top: 30, rows: BIG, lights: ["hawkins"] },
  { x: -462.2, z: -605.4, top: 30, rows: [4, 4, 5], lights: ["hawkins"] },
  { x: -418.2, z: -609.5, top: 30, rows: [4, 4, 5], lights: ["hawkins"] },
  { x: -378.1, z: -612.4, top: 30, rows: BIG, lights: ["hawkins"] },
  { x: -345.1, z: -548.8, top: 32, rows: BIG, lights: ["hawkins"] },
  { x: -345.2, z: -508.5, top: 32, rows: BIG, lights: ["hawkins"] },
  { x: -375.5, z: -473.5, top: 32, rows: BIG, lights: ["hawkins"] },
  { x: -410.5, z: -463.5, top: 32, rows: BIG, lights: ["hawkins"] },
  // Tennis: one row of lamps per pole, at both ends of the courts as in the aerial. Spots are estimates, the rebuilt courts have no aerial yet.
  ...on(7.2, [-39, -5, 5, 39].flatMap((a) => (Math.abs(a) > 5 ? [-30.8, 0, 30.8] : [-46.4, -15.4, 15.4, 46.4]).map((b): Pt => [a, b])), { top: 15, rows: [4], lights: ["tennis"] }, -398.6, -650.5),
  // Football practice fields and the soccer field. The line between two fields carries a head for each.
  ...on(6.1, [[-727.2, -585.5], [-782.2, -586]], { top: 28, rows: BIG, lights: ["turf"] }),
  ...on(6.1, [[-727.5, -512.3], [-763, -517.9], [-815.1, -515.5]], { top: 28, rows: BIG, lights: ["turf", "practice"] }),
  ...on(6.1, [[-735.5, -447.3], [-840.5, -443.1]], { top: 28, rows: BIG, lights: ["practice", "soccer"] }),
  ...on(6.1, [[-749.2, -364.6], [-847.4, -369.1]], { top: 28, rows: BIG, lights: ["soccer"] }),
  // Recreation fields south across the street
  ...on(6.1, [[-1103.8, -566], [-1103.8, -458.2], [-1050.9, -566], [-1050.9, -458.2]], { top: 18, rows: [4], lights: ["southwest"] }),
  ...on(6.1, [[-1114.6, -413], [-1114.6, -313.8], [-1054.6, -413], [-1054.6, -313.8]], { top: 18, rows: [4], lights: ["southeast"] }),
  // Half court at the Recreation and Wellness Center: the one pole at its street corner
  { x: -586.9, z: -962.9, top: 10.5, rows: [2], lights: ["basketball"] },
];
