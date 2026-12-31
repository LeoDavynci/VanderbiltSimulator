import type { FeatureWindow, Massing, Slab } from "./buildingSpecs";
import { box, rim } from "./plantKit";
import { site } from "./siteFit";

// The Bishop Joseph Johnson Black Cultural Center. The original three wings retain their LiDAR eaves.
// October 2025 Earth views and Vanderbilt's BCC-134 porch photo are in data/reference/bishop-johnson.
const bishop = site(83.6, -60, 272);
const cream = "wesleyCream";
const porch = 2.25, front = -58.5, gallery = -57;
// The gallery door stands at court grade. Its glass starts 0.45 m above that floor and stops at the 2.7 m ceiling inside.
const galleryFloor = 1.77, court = 283, sill = galleryFloor + 0.45, ceiling = galleryFloor + 2.7;
const columns = [249.7, 250.3, 253.6, 254.55, 258.95, 259.9];
const posts: Slab[] = columns.flatMap(w => [
  box([-55.98, -55.62], [w - 0.18, w + 0.18], porch, 2.53, cream),
  box([-55.98, -55.62], [w - 0.18, w + 0.18], 5.37, 5.66, cream),
]);

const sash = (u: number, w: number, y: number, height: number): FeatureWindow =>
  ({ u, w, y, height, width: 1.04, columns: 1, trim: 0.085, trimTone: cream, glassTone: "blairGlass", transomFraction: 0.49 });

export const BISHOP_JOHNSON: Massing = {
  grid: bishop.grid, baseH: 0,
  volumes: [
    { ...bishop.roof(-15, 1.5, -23, -9, 6.7, 2.7), bands: [], mansard: { run: 3, deck: "slateBlue", trim: cream } },
    { ...bishop.roof(-3.6, 1.9, -18, -12, 6.7, 2.65, "gable"), y0: 6.24, ridgeAlong: "u", rakeTone: cream, gableTrim: 0.2, gableTone: "divinityBrick" },
    bishop.flat(1.5, 4.7, -22.85, -11.8, 6.25, { y0: 5.65, slopeU: -0.44, roofColor: "bronze", solidWall: "white", smoothRoof: false }),
    bishop.flat(-5, 3, -9, 11, 6.1, { bands: [], roofColor: "stadiumCharcoal" }),
    // The 17.6 m LiDAR return on this corner continues outside the wall into a tree crown in ge-top.
    bishop.flat(-5, 15, 11, 23, 6.7, { bands: [], roofColor: "stadiumCharcoal" }),
    // Glazed lantern over the gallery door.
    bishop.flat(12, 15, 11, 14, 8.75, { y0: 6.7, solidWall: "blairGlass", roofColor: "membrane" }),
  ],
  doors: [
    { u: front, w: 252.4, y: porch, height: 3, width: 1.23, glazed: true, paint: "cream" },
    { name: "gallery", u: -46.5, w: court, axis: "w", flip: true, y: galleryFloor, height: 2.55, width: 1.2, glazed: true },
  ],
  featureWindows: [
    ...[256.08, 257.56].map(w => sash(front, w, 2.49, 3.06)),
    // Narrow panes repeat behind cream mullions along both legs of the gallery.
    { ...sash(gallery, 273, 1.94, 3.59), width: 19.4, columns: 21, transomFraction: 0.82, glassTone: "garlandGlass" },
    { ...sash(-52.5, court, sill, ceiling - sill), axis: "w", flip: true, width: 8.6, columns: 10, transomFraction: [], glassTone: "garlandGlass" },
    { ...sash(-46.5, court, 6.8, 1.35), axis: "w", flip: true, width: 2.9, columns: 3, transomFraction: [], glassTone: "garlandGlass" },
    { ...sash(-45, 284.5, 6.8, 1.35), width: 2.9, columns: 3, transomFraction: [], glassTone: "garlandGlass" },
    { ...sash(-48, 284.5, 6.8, 1.35), flip: true, width: 2.9, columns: 3, transomFraction: [], glassTone: "garlandGlass" },
    // Window spacings on the tree-covered returns are estimates.
    ...[-71.8, -68.6, -65.4, -62.2].map(u => ({ ...sash(u, 249, 2.38, 3.05), axis: "w" as const, flip: true, arch: 0.49 })),
    ...[252, 255.7, 259.4].map(w => ({ ...sash(-75, w, 2.1, 2.72), flip: true })),
    ...[265, 268, 271, 274, 277, 280].map(w => ({ ...sash(-65, w, 2.2, 2.6), flip: true })),
    ...[285.4, 288.95, 292.5].map(w => ({ ...sash(-45, w, 2.33, 3.25), width: 2.5, columns: 2 })),
    ...[-62, -58.5, -55, -51.5, -48].map(u => ({ ...sash(u, 295, 2.33, 3.25), axis: "w" as const, width: 2.5, columns: 2 })),
  ],
  hoods: [
    { u: -58, w: 257, y: 7.13, width: 1.22, height: 0.76, frame: 0.1, panel: "blairGlass", frameTone: cream, ring: true },
    { u: front, w: 261.6, y: 2.51, width: 1.02, height: 3.04, frame: 0.1, panel: "blairGlass", frameTone: cream },
  ],
  tubes: columns.map(w => ({ from: [-55.8, w, 2.53], to: [-55.8, w, 5.37], radius: 0.147, endRadius: 0.117, tone: cream })),
  slabs: [
    box([front, -55.5], [249.3, 260.2], 0, porch, "patio"),
    ...posts,
    box([front, -55.22], [249.09, 260.26], 5.54, 5.72, cream),
    box([-55.45, -55.14], [249.04, 260.31], 5.72, 5.79, cream),
    box([-58.05, -57.81], [256.33, 257.67], 7.05, 7.16, cream),
    box([front, -58.32], [261.17, 262.03], 4.21, 4.26, cream),
    ...[3.1, 3.85].map(y => box([front, -58.42], [254.22, 255.38], y, y + 0.37, "buttrickBronze")),
    ...rim([-75.2, -58.3], [248.8, 263.2], 6.51, cream, 0.19, 0.26),
    box([-62.9, -62.3], [261.5, 262.25], 6.7, 10.45, "divinityBrick"),
    box([-62.98, -62.22], [261.42, 262.33], 10.45, 10.63, "calhounRust"),
    ...rim([-65, gallery], [263, 283], 6.1, cream, 0.19, 0.23),
    ...rim([-65, -45], [283, 295], 6.7, "rowConcrete", 0.26, 0.2),
    box([gallery, -56.74], [263, 283], 5.58, 6.1, cream),
    box([gallery, -56.75], [263, court], 1.68, 1.93, cream),
    // Pale stone base and cream head of the south leg, up to the brick pier around the door.
    box([gallery, -48.1], [court - 0.2, court], 1.3, sill - 0.1, "limestone"),
    box([gallery, -48.1], [court - 0.28, court], sill - 0.1, sill, cream),
    box([gallery, -48.1], [court - 0.35, court], ceiling, ceiling + 0.5, cream),
    // Broad flat roof of the lantern over a dark band.
    ...rim([-48.05, -44.95], [court - 0.05, 286.05], 8.2, "scarrittSlate", 0.55, 0.12),
    box([-48.9, -44.2], [court - 1, 286.6], 8.75, 9.0, cream),
  ],
  fences: [
    { points: [[-55.8, 253.6], [-55.8, 259.9]], height: 0.94, pitch: 0.16, tone: cream, y: porch },
    { points: [[-58.5, 249.54], [-55.8, 249.54], [-55.8, 251.3]], height: 0.94, pitch: 0.16, tone: cream, y: porch },
  ],
  // The stair and ramp meet different grades on the two sides of the porch.
  stairs: [{ u: -56.99, w: 260.2, axis: "w", width: 1.91, minW: 1.91, y0: 1.48, rise: porch - 1.48, landing: 0.43, rails: true, bare: true, tone: "rowConcrete" }],
  ramps: [{ u: [-55.5, -48], w: [251.38, 253.42], y: [porch, 1.76], rails: true, tone: "patio", foundation: true }],
  walks: [
    { points: [[-33.2, 259.5], [-39, 252.4], [-48, 252.4]], width: 2.04, tone: "sidewalk" },
    { points: [[-35, 278.1], [-47, 276.6], [-46.5, court]], width: 2.3, tone: "sidewalk" },
  ],
  pavements: [{ points: [[-58.5, 262.1], [-54, 262.1], [-48, 266], [-48, 277], [-52, 281], [gallery, 281], [gallery, 263], [-58.5, 263]], tone: "terraceBrick" }],
  shrubs: [-54.6, -53.2, -51.8, -50.4].map(u => ({ u, w: 254.1, size: [1.25, 0.69, 1.24] })),
};
