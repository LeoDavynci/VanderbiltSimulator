import type { GardenItem } from "../gardenKit";
import type { GardenPart } from "./site";

// Garland rock garden: benches, handrails, signs, lights, tables and grates. Rails stand on the outer edge of the paving, clear of
// the walk. Lamp posts are in CONFIG.lamps.lantern. The construction banner, posters and work gear in the video are left out.

const RAILS: GardenItem[] = [
  // Curved terrace: starts at its gate, outside the seat wall, then along the pine straw bed at the entry.
  { kind: "rail", curb: true, points: [[-196.45, 162.55], [-196.65, 162.2], [-198, 162.1], [-199.5, 162.27], [-201, 162.27], [-202.5, 162.13], [-204, 162.1], [-205.5, 162.17], [-207, 162.3]] },
  // South half of the big planter, on its walk side.
  { kind: "rail", curb: true, points: [[-199.63, 158.9], [-198.65, 159.25], [-197.65, 159.69], [-196.64, 160.08], [-195.43, 160.43], [-194.23, 160.74]] },
  // Nook, against the second planter's south wall.
  { kind: "rail", curb: true, spacing: 1, points: [[-184.95, 159.2], [-184.95, 158.2], [-184.95, 157.2]] },
  // Both sides of the flight from the pavilion terrace (4.32 over the building base) down to the walk (3.38).
  ...[-200.5, -202.14].map((u): GardenItem => ({ kind: "rail", flight: true, points: [[u, 154.9, 4.32], [u, 156.25, 4.32], [u, 158.4, 3.38]] })),
  // The southern sidewalk's double run: its lawn side, and the lower bed side turning up along the bed's wall to the stair.
  { kind: "rail", points: [[-211.65, 144.5], [-211.65, 149], [-211.65, 153.5], [-211.65, 157.8]] },
  { kind: "rail", points: [[-208.52, 144.5], [-208.52, 149], [-208.52, 153.5], [-208.52, 158.2], [-208.35, 158.75], [-207.8, 158.93], [-206, 158.93], [-204, 158.93], [-202.65, 158.87]] },
  // Fenced bed between the plaza and the walk.
  { kind: "rail", curb: true, points: [[-145.35, 157.52], [-144.05, 156.68], [-142.55, 155.79], [-141.04, 155.04], [-139.55, 154.23], [-138.05, 153.3], [-136.55, 152.43], [-135.05, 151.63]] },
  // North half of the triangle bed, to its tip.
  { kind: "rail", curb: true, spacing: 0.95, points: [[-143.36, 160.04], [-142.56, 159.66], [-141.75, 159.24], [-140.95, 158.76], [-140.04, 158.15], [-139.14, 157.47], [-138.64, 157.09]] },
  // North edge of the plaza, beside the trash can.
  { kind: "rail", spacing: 1.1, points: [[-137.4, 144.2], [-137.35, 145.4], [-137.3, 146.5]] },
  // Divinity School steps, from 0.16 to 0.82 over the building base.
  ...[-151.58, -150.22].map((u): GardenItem => ({ kind: "rail", flight: true, spacing: 1.6, points: [[u, 162.6, 0.16], [u, 164.1, 0.82]] })),
];

// One small plaque by most rocks (or between a pair), turned toward someone walking north: [u, w, facing]. Rocks are in rocks.ts.
const LABELS: GardenItem[] = ([
  [-193.1, 163.6, 240], [-190.05, 164.25, 235], [-181.75, 164.8, 250], [-177.98, 164.62, 250], [-171, 163.05, 245], [-167.75, 162.05, 250],
  [-158.75, 162, 255], [-156.95, 162.25, 265], [-154.45, 162.42, 265], [-174.15, 159.95, 110], [-171.85, 159.1, 125], [-167.25, 158.3, 120],
  [-149.6, 158.65, 120], [-146.9, 161.42, 240], [-144.75, 160.8, 215],
] as const).map(([u, w, facing], seed) => ({ kind: "label", u, w, facing, seed }));

const BENCHES: GardenItem[] = ([
  // Facing pairs: north of the second planter, and in the bay by the Divinity areaway.
  [-179.14, 160.7, 0], [-177.05, 160.4, 180], [-164, 162.2, 0], [-161.95, 162.2, 180],
] as const).map(([u, w, facing], seed) => ({ kind: "bench", u, w, facing, length: 1.6, seed }));

/** A table with chairs at these grid angles round it, pulled out a little unevenly. */
const setting = (u: number, w: number, angles: readonly number[], table: "cafe" | "dark", chair: "cafe" | "silver"): GardenItem[] => [
  { kind: "table", u, w, tone: table },
  ...angles.map((a, i): GardenItem => {
    const r = 0.68 + (i % 2) * 0.1;
    return { kind: "chair", tone: chair, u: u + Math.cos((a * Math.PI) / 180) * r, w: w + Math.sin((a * Math.PI) / 180) * r, facing: a + 180 + (i % 3) * 9 - 6 };
  }),
];

export const GARDEN_FURNITURE: GardenPart = {
  gardenKit: [
    ...RAILS, ...LABELS, ...BENCHES,
    { kind: "lectern", u: -194.75, w: 163.75, facing: 262 },
    { kind: "bollard", u: -161.35, w: 163.4, facing: 200, height: 1.05 },
    { kind: "bollard", u: -176.8, w: 159.15, facing: 160, height: 1.05 },
    { kind: "bollard", u: -145.35, w: 152.9, facing: 180, height: 0.55 },
    { kind: "bollard", u: -143.5, w: 141.75, facing: 90, height: 1.15 },
    { kind: "grate", u: -161, w: 162.5, facing: 0, size: [1.2, 0.95], rust: true },
    { kind: "grate", u: -156.1, w: 164.85, facing: 0, size: [0.4, 0.26] },
    // Five tables show in the video and the top-down; chairs as they stood in f40/113 and 116.
    ...setting(-143.5, 144.7, [200, 330], "cafe", "cafe"),
    ...setting(-144.75, 146.9, [150, 285], "cafe", "cafe"),
    ...setting(-143.2, 148.7, [60, 185], "cafe", "cafe"),
    ...setting(-139.9, 146.6, [20, 120, 270], "cafe", "cafe"),
    ...setting(-142.1, 150.3, [70, 200, 300], "cafe", "cafe"),
    // Pavilion terrace: silver armchairs and round rod chairs round dark tables.
    ...setting(-201.6, 146.3, [100, 215], "dark", "silver"),
    { kind: "tub", u: -201.2, w: 145.35, facing: 100 },
    ...setting(-201.9, 149.9, [95, 180], "dark", "silver"),
    { kind: "tub", u: -201.1, w: 149.2, facing: 150 },
    { kind: "bin", u: -144.6, w: 141.8 },
    { kind: "bin", u: -137.95, w: 145.9 },
    { kind: "wallLight", u: -187, w: 157, facing: 90, y: 2.4, tone: "white" },
    { kind: "wallLight", u: -143.9, w: 141, facing: 90, y: 1.7, tone: "dark" },
  ],
};
