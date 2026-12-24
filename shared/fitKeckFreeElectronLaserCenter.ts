import type { FeatureWindow, Fence, FittedBeam, Massing, Slab, Tube, Volume } from "./buildingSpecs";
import { arc, box, planVolume, type Plan } from "./wallBands";

// Red brick laser hall with two rounded dark glass bays. West front and entrance: Street View January 2025. North side:
// Street View September 2013. Roof and south side: Google Earth October 2025. Plan from the map outline, heights from lidar.
// North walk, lamp and low wall: 2013 photos only, trees hide them in the 2025 view.
const top = 10.8;
const head = 4.85; // underside of the glass that hangs over the entrance recess
const curb = 1.5; // top of the white base under the west glass
const brick = { facade: "brick_divinity_plain", blankFacade: "brick_divinity_plain", roofColor: "stadiumCharcoal" } as const satisfies Partial<Volume>;
const glazed = { solidWall: "libraryDarkGlass", roofColor: "stadiumCharcoal" } as const satisfies Partial<Volume>;

const westBow = arc(-447.9, -30.5, 5.9, 180, 270, 7);
const westReturn: Plan = [[-439.8, -36.4], [-439.8, -33.3]];
// The south-east bay is only seen from above, its depth and white base are estimates.
const soffitBow = arc(-447.9, -30.5, 5.8, 192, 258, 5);
const eastBow = arc(-447.1, -2.76, 9.66, 90, 141.9, 7);

const hall: Plan = [
  [-431.9, -33.3], [-431.9, 3.6], [-435.8, 3.6], [-435.8, 7.5], [-447.1, 7.5], [-447.1, 2.9], [-454.7, 2.9],
  [-454.7, -13.6], [-460.3, -13.6], [-460.3, -26.6], [-456.6, -26.6], [-456.6, -31], [-453.8, -31],
  [-451.1, -32.6], [-448.8, -32.6], [-448.8, -33.3],
];

/** Butt-jointed panes: strong level bars at the given heights, hairline upright joints. Outside is on the left of the path. */
function curtain(path: Plan, y0: number, y1: number, rails: readonly number[]): { panes: Slab[]; bars: FittedBeam[] } {
  const panes: Slab[] = [], bars: FittedBeam[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [u0, w0] = path[i]!, [u1, w1] = path[i + 1]!;
    const run = Math.hypot(u1 - u0, w1 - w0), du = (u1 - u0) / run, dw = (w1 - w0) / run;
    const at = (s: number, out: number): [number, number] => [u0 + du * s + dw * out, w0 + dw * s - du * out];
    const [u, w] = at(run / 2, 0.02);
    panes.push({ u: [u - run / 2, u + run / 2], w: [w - 0.02, w + 0.02], y0, h: y1 - y0, turn: Math.atan2(dw, du) * 180 / Math.PI,
      tone: "keckGlass", only: "-w", mirror: { clear: 0.97, calm: 0.85 } });
    for (const y of [y0 + 0.05, ...rails, y1 - 0.04]) bars.push({ from: [...at(0, 0.05), y], to: [...at(run, 0.05), y], width: 0.09, depth: 0.09, tone: "iron" });
    const lights = Math.max(1, Math.round(run / 1.35));
    for (let k = 0; k < lights; k++) bars.push({ from: [...at(run * k / lights, 0.04), y0], to: [...at(run * k / lights, 0.04), y1], width: 0.045, depth: 0.05, tone: "iron" });
  }
  return { panes, bars };
}
const lowerFront: Plan = [[-448.8, -36.33], [-447.9, -36.4], ...westReturn];
const glass = [
  curtain([...westBow, ...westReturn], head, top + 0.08, [5.9, 6.5, 8.6, 10.1]),
  curtain(lowerFront, curb, head, [2.5, 4.25]),
  curtain(eastBow, 2.3, top + 0.08, [4.25, head, 5.9, 6.5, 8.6, 10.1]),
];
/** Thin pale metal edge along the brick roof lines. */
const edge = (ring: Plan, y: number): FittedBeam[] => ring.map(([u, w], i): FittedBeam => {
  const [v, x] = ring[(i + 1) % ring.length]!;
  return { from: [u, w, y + 0.05], to: [v, x, y + 0.05], width: 0.26, depth: 0.12, tone: "medSilver" };
});
const plant: Plan = [[-431.6, 3.4], [-431.6, 6.9], [-433.2, 8.3], [-436.2, 8.3], [-436.2, 3.4]];

/** Grey steel section between two points, square on. */
const steel = (from: FittedBeam["from"], to: FittedBeam["to"], width = 0.2, depth = width): FittedBeam => ({ from, to, width, depth, tone: "medPlant" });
const unit = (u: number, w: number, du: number, dw: number, h: number, tone: Slab["tone"] = "medSilver"): Slab =>
  ({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], y0: top, h, tone });
const fans = [[-436.4, -29.2, 2.3], [-445.9, -26.8, 1.6], [-456.4, -20.6, 1.7], [-456.2, -16.7, 1.7]] as const;

const louvre = (u: number, w: [number, number], y0: number, h: number): Slab[] => [
  { u: [u - 0.03, u + 0.05], w, y0, h, tone: "iron" },
  ...Array.from({ length: Math.round(h / 0.2) }, (_, i): Slab => ({ u: [u, u + 0.1], w, y0: y0 + 0.05 + i * 0.2, h: 0.07, tone: "recSlot" })),
];

const pane = { u: -460.3, flip: true, width: 2.1, columns: 1, trim: 0.07, trimTone: "iron", glassTone: "libraryDarkGlass" } as const satisfies Partial<FeatureWindow>;

const railing = { height: 1.15, pitch: 0.14 } as const satisfies Partial<Fence>;

export const KECK_FREE_ELECTRON_LASER_CENTER: Massing = {
  grid: 4.3, baseH: 0,
  volumes: [
    planVolume(hall, top, brick),
    // Upper glass sweeps past the recess, the lower glass stops at its brick side wall.
    planVolume([...westBow, ...westReturn, [-448.8, -31.8], [-451, -31.6]], top + 0.08, { ...glazed, roofColor: "ingramMetal", y0: head }),
    // Pale soffit over the entrance recess, set in from the glass edge.
    planVolume([...soffitBow, [-449.1, -32.7], [-451, -32.4]], head + 0.02, { solidWall: "white", roofColor: "stadiumWhite", y0: head - 0.07 }),
    planVolume([[-448.8, -36.33], [-447.9, -36.4], ...westReturn, [-448.8, -33.3]], head, glazed),
    planVolume([[-448.85, -36.48], [-447.9, -36.56], [-439.64, -36.56], [-439.64, -33.3], [-448.85, -33.3]], curb, { solidWall: "white", roofColor: "stadiumWhite" }),
    box([-449.05, -448.7], [-36.08, -32.5], head, { ...brick }),
    planVolume([...eastBow, [-454.7, 2.6], [-447.1, 2.6]], top + 0.08, glazed),
    planVolume([...arc(-447.1, -2.76, 9.8, 90, 141.9, 7), [-454.7, 2.6], [-447.1, 2.6]], 2.3, { solidWall: "white", roofColor: "stadiumWhite" }),
    // Lower louvred plant block with a cut corner in the north-east notch, and the utility box beside it.
    planVolume(plant, 7.2, brick),
    box([-432.2, -430.6], [-1.5, 3.7], 3.2, brick),
    // Landing walls of the north stair (2013 photo, far end hidden by trees, length estimated).
    box([-432, -430.8], [-32.4, -29.6], 1.2, { ...brick }),
    box([-431, -430.8], [-32.4, -29.6], 2.1, brick),
    box([-432, -431], [-32.6, -32.4], 2.1, brick),
    // Canopy deck.
    planVolume([[-448, -36.85], [-454.35, -32.05], [-453.8, -31.05], [-451.1, -32.6], [-449.05, -32.6], [-449.05, -36.3]], 4.55,
      { solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal", y0: 4.42 }),
  ],
  doors: [
    { name: "Keck Free Electron Laser Center", u: -449.95, w: -32.6, axis: "w", flip: true, y: 0.55, width: 2.1, height: 3.2, visual: false },
    { u: -431.9, w: -31, y: 1.2, width: 1.05, height: 2.15, buttrick: "metal" },
  ],
  signs: [{
    axis: "u", turn: 239.3, u: -452.62, w: -32.06, y0: 2.1, width: 1.7, height: 0.75, bg: "transparent", fg: "#4b4d50",
    text: "W.M. KECK FOUNDATION FREE ELECTRON LASER CENTER", subtitle: "410 24TH AVENUE SOUTH",
  }],
  featureWindows: [
    { ...pane, w: -15.9, y: 1.05, height: 2.9 }, { ...pane, w: -15.9, y: 5.05, height: 3.4 },
    { ...pane, w: -24.3, y: 1.05, height: 2.9 }, // half hidden by the magnolia
  ],
  beams: [
    ...glass.flatMap((g) => g.bars), ...edge(hall, top), ...edge(plant, 7.2),
    steel([-448, -36.95, 4.27], [-454.4, -32.1, 4.27], 0.2, 0.34),
    steel([-449.1, -35.3, 4.27], [-453.75, -31.75, 4.27], 0.2, 0.3),
    steel([-452.6, -33.46, 3.1], [-451.35, -34.41, 4.2], 0.11), steel([-452.6, -33.46, 3.1], [-453.85, -32.52, 4.2], 0.11),
  ],
  walks: [
    // North walk from the Featheringill corner patio to its south terrace, bending round the birches.
    { points: [[-428, -40.35], [-428, 7], [-427.2, 11.5], [-424.9, 14.8], [-421, 17.3], [-414.4, 18.4]], width: 2.2, tone: "sidewalk" },
    // East walk past the Wellbeing Center to its drive, the last stretch is under trees and inferred.
    { points: [[-427.6, 9.8], [-431, 10.9], [-440, 10.6], [-449, 9.6], [-457, 10], [-462, 13], [-464.8, 17.5], [-465.4, 21.5]], width: 1.6, tone: "sidewalk" },
    // Curved walk from the south-west block to the 24th Avenue sidewalk.
    { points: [[-460.6, -23], [-462, -24.2], [-463.4, -25.9], [-464.9, -28.6], [-466, -32], [-466.6, -36], [-466.8, -41]], width: 1.8, tone: "sidewalk" },
  ],
  shrubs: [[-457.4, -34.2], [-459.2, -35.8], [-460.6, -33.6], [-461.9, -36.2], [-463.4, -34.4], [-463.9, -37.2], [-458.4, -29.4], [-461.6, -30.4]]
    .map(([u, w], i) => ({ u: u!, w: w!, size: [0.75 + i % 3 * 0.12, 0.55 + i % 2 * 0.15, 0.8] })),
  stairs: [{ u: -431.4, w: -29.6, axis: "w", width: 1.1, minW: 1.1, y0: 0.05, rise: 1.15, brickCheeks: true, slopedCheeks: true, cheekTone: "divinityBrick", cheekWidth: 0.2, landing: 0.1 }],
  fences: [
    { ...railing, points: [[-433.1, -33.5], [-432.5, -41], [-433.6, -45.2]] },
    { ...railing, points: [[-466.2, -27], [-467.2, -30.2], [-467.9, -33.5], [-468.3, -37]] },
  ],
  pavements: [
    // Mulch beds south of the entrance walk and between the north wall and the north walk.
    { points: [[-454.4, -31.2], [-456.7, -31.2], [-456.7, -26.8], [-460.4, -26.8], [-462.6, -26.8], [-464, -29.2], [-465, -32.4], [-465.6, -36.2], [-465.7, -39.6], [-453.7, -39.6], [-454.4, -37]], tone: "mulch" },
    { points: [[-429.2, -40.2], [-429.2, -1.7], [-431.85, -1.7], [-431.85, -33.2], [-432.9, -33.5], [-432.3, -40.2]], tone: "mulch" },
    { points: [[-433.3, -33.3], [-438.4, -33.3], [-439.6, -36.6], [-440.9, -51.5], [-433.8, -56.2], [-432.8, -41]], tone: "paving" },
    { points: [[-448.8, -32.6], [-448.8, -36.5], [-447.6, -37.5], [-448.4, -46.5], [-452, -45.9], [-454.2, -37], [-453.8, -31.05], [-451.1, -32.6]], tone: "paving" },
  ],
  slabs: [
    // Entrance: black frame, solid dark panel on the left, one glass leaf with a transom on the right.
    { u: [-451, -448.9], w: [-32.68, -32.55], y0: 0.55, h: 3.2, tone: "iron" },
    { u: [-449.85, -448.98], w: [-32.71, -32.6], y0: 0.62, h: 3.05, tone: "stadiumCharcoal" },
    { u: [-450.92, -449.95], w: [-32.71, -32.6], y0: 0.65, h: 2.25, tone: "libraryDarkGlass" },
    { u: [-450.92, -449.95], w: [-32.71, -32.6], y0: 3.02, h: 0.65, tone: "libraryDarkGlass" },
    { u: [-450.08, -450.02], w: [-32.77, -32.7], y0: 1.45, h: 0.5, tone: "medSilver" },
    // Lawn posts and small red sign in front of the glass.
    ...[[-446, -40], [-446.9, -40.3]].map(([u, w]): Slab => ({ u: [u! - 0.05, u! + 0.05], w: [w! - 0.05, w! + 0.05], h: 1.2, tone: "iron", onGround: true })),
    { u: [-443.84, -443.76], w: [-41.24, -41.16], h: 1.5, tone: "iron", onGround: true },
    { u: [-444, -443.6], w: [-41.29, -41.24], h: 0.55, tone: "keckSign", onGround: true, rise: 0.95 },
    // Low brick wall behind the plant block.
    { u: [-441, -440.7], w: [7.5, 9.4], h: 1.5, tone: "divinityBrick", onGround: true },
    // Pale membrane behind the glass bow, and the row of roof pads.
    { u: [-448.7, -432.2], w: [-33.1, -30.6], y0: top, h: 0.06, tone: "ingramMetal" },
    ...Array.from({ length: 16 }, (_, i) => unit(-438.6, -21.8 + i * 1.5, 0.6, 0.6, 0.08)),
    ...glass.flatMap((g) => g.panes),
    // White entrance wall with the raised name, on the angled brick behind it.
    { u: [-453.47, -451.57], w: [-32.05, -31.91], y0: 0.2, h: 4.1, turn: -30.6, tone: "white" },
    { u: [-452.75, -452.45], w: [-33.61, -33.31], y0: 0.2, h: 3.95, turn: -37.1, tone: "medPlant" },
    { u: [-453.4, -453.2], w: [-32.25, -32.05], y0: 0.2, h: 3.95, turn: -37.1, tone: "medPlant" },
    // Grey roll-up service door, and pale lintel on the west face.
    { u: [-436.5, -433.8], w: [-33.36, -33.2], y0: 0, h: 3.7, tone: "recPole" },
    ...Array.from({ length: 8 }, (_, i): Slab => ({ u: [-436.45, -433.85], w: [-33.38, -33.3], y0: 0.7 + i * 0.4, h: 0.035, tone: "medPlant" })),
    { u: [-436.6, -433.7], w: [-33.42, -33.2], y0: 3.7, h: 0.3, tone: "stone" },
    ...[-433.1, -432.4].map((u): Slab => ({ u: [u - 0.15, u + 0.15], w: [-33.34, -33.2], y0: 0.75, h: 0.55, tone: "iron" })),
    ...louvre(-431.6, [4.9, 6.4], 1.7, 2.7),
    { u: [-431.95, -431.84], w: [2.3, 3.3], y0: 3.25, h: 1.2, tone: "iron" }, // second opening above the utility box
    // Rooftop plant placed from the straight-down Earth view, heights estimated except the north-west unit (lidar).
    ...fans.flatMap(([u, w, h]) => [unit(u, w, 2.3, 2.6, h),
      ...[-0.6, 0.6].flatMap((a) => [-0.6, 0.6].map((b): Slab => ({ ...unit(u + a, w + b, 0.85, 0.85, 0.04, "iron"), y0: top + h })))]),
    unit(-450.6, -25.3, 2.2, 1.5, 1.3, "medTan"), unit(-450.6, -23.1, 2.2, 1.5, 1.3, "medTan"),
    unit(-449.9, -20.9, 3, 0.9, 0.9), unit(-437, -12, 2.6, 1.6, 0.9), unit(-436.4, -1.7, 1.8, 2.4, 0.9), unit(-441.4, 4.6, 3, 2.6, 0.7),
    unit(-457.4, -25, 2.6, 0.9, 0.8), unit(-454.6, -24.6, 0.9, 1.4, 1),
    unit(-438.6, -26, 0.7, 1, 0.35),
  ],
  tubes: [{ from: [-437.6, -28, top + 0.6], to: [-443, -22.2, top + 0.6], radius: 0.5, tone: "medSilver" },
    ...[-436.95, -433.4].map((u): Tube => ({ from: [u, -33.52, 3.4], to: [u, -33.52, 3.7], radius: 0.15, tone: "white" }))],
};
