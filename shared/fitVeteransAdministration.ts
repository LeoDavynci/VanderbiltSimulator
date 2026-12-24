// VA annex south of McTyeire Hall: one brick storey under a low seamed metal roof between two level brick end walls that stand above the
// eaves. NW side: Street View January 2023. SW end: January 2021. NE end: January 2025. Roof, walks, equipment pens: Google Earth 3D,
// October 2025. Openings are measured from those photos to about half a metre. u runs northeast, w southeast.
import type { FeatureWindow, Fence, FittedDoor, GroundPaint, Massing, Slab, Tube, Volume } from "./buildingSpecs";

const [SW, NE, NW, SE] = [-518, -478, 318, 343];
const EAVE = 4.1, TOP = 5.6; // lidar eave; the end walls with their coping stand 1.4 times as high in two photos
const WALL = 0.4;
const brick = { facade: "brick_stevenson_plain", floors: 1, bands: [] } satisfies Partial<Volume>;
const END_WALLS: [number, number][] = [[SW, SW + WALL], [NE - WALL, NE]];
const PIPES = [-517.6, -509.8, -503.4, -497.6, -491.4, -484.5, -478.4];
const WINDOWS = [-514.1, -511.1, -507.8, -504.4, -499.1, -495.8, -492.6, -489.1, -486, -482.7, -479.8];
const FRONT_DOOR = -502;
const RECESS = { half: 0.9, depth: 1, head: 2.9 }; // the front door sits back in a brick opening
// The southeast side is only visible in part (one window by the east corner), so it mirrors the front rhythm. Estimate.
const BACK_WINDOWS = WINDOWS.filter((u) => Math.abs(u - FRONT_DOOR) > 2.5);

const pane = { trim: 0.06, columns: 1, trimTone: "bakerDark", glassTone: "zerfossBronze" } satisfies Partial<FeatureWindow>;
const small = { ...pane, glassTone: "zerfossGlass", y: 1.35, width: 1.2, height: 0.95, axis: "w" } satisfies Partial<FeatureWindow>;

// Flush gray steel doors: the door part has no gray leaf, so the leaf and frame are slabs and the door stays invisible.
const steel = (at: Pick<FittedDoor, "u" | "w" | "axis" | "flip">): { door: FittedDoor; slabs: Slab[] } => {
  const face = (half: number, out: number, h: number, tone: Slab["tone"]): Slab => at.axis === "w"
    ? { u: [at.u - half, at.u + half], w: [at.w - out, at.w + out], y0: 0, h, tone }
    : { u: [at.u - out, at.u + out], w: [at.w - half, at.w + half], y0: 0, h, tone };
  return { door: { ...at, y: 0.05, width: 1.1, height: 2.15, visual: false }, slabs: [face(0.56, 0.04, 2.22, "bakerDark"), face(0.49, 0.06, 2.15, "zerfossUnit")] };
};
const STEEL = [
  steel({ u: -516.7, w: NW, axis: "w", flip: true }),
  ...[320.8, 323.2, 336.7].map((w) => steel({ u: SW, w, flip: true })),
  steel({ u: NE, w: 337.8 }),
];

// Brick pens around the outdoor units, seen from above only: heights are estimates.
const pen = (u: [number, number], w: [number, number], open: -1 | 1): Slab[] => {
  const outer = open > 0 ? u[1] : u[0];
  return [
    { u: [outer - 0.12, outer + 0.12], w, h: 1.6, onGround: true, tone: "divinityBrick" },
    ...w.map((side): Slab => ({ u, w: [side - 0.12, side + 0.12], h: 1.6, onGround: true, tone: "divinityBrick" })),
  ];
};

// Concrete curb of the car park, open where the three walks come down to it.
const CURBS: [number, number][][] = [
  [[-484.5, 303], [-501, 303]],
  [[-503.4, 303], [-519, 303], [-520.5, 303.2]],
  [[-522.5, 303.5], [-525, 304], [-530, 305.3], [-531.6, 305.9]],
  [[-533.8, 306.7], [-538.8, 308.4]],
];
const curb = CURBS.flatMap((line) => line.slice(1).flatMap(([u1, w1], i): Slab[] => {
  const [u0, w0] = line[i]!, du = u1 - u0, dw = w1 - w0, length = Math.hypot(du, dw), n = Math.ceil(length / 2); // short pieces follow the ground
  return Array.from({ length: n }, (_, k): Slab => {
    const u = u0 + du * (k + 0.5) / n, w = w0 + dw * (k + 0.5) / n;
    return { u: [u - length / n / 2, u + length / n / 2], w: [w - 0.1, w + 0.1], h: 0.15, onGround: true, turn: Math.atan2(dw, du) * 180 / Math.PI, tone: "patio" };
  });
}));

// Asphalt between the mapped car park lanes and the curb, a hatched no parking strip and a yellow ramp at the foot of each walk.
const HATCH = { u: [-520, -497.5], w: [299.9, 302.8], lean: 3.8, pitch: 1.7, line: 0.14 } as const;
const paint = (points: [number, number][], layer = 1): GroundPaint => ({ points, tone: "pergolaYellow", layer });
const box = (u0: number, u1: number, w0: number, w1: number): [number, number][] => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]];
const groundPaint: GroundPaint[] = [
  { points: [[-484.5, 303], [-519, 303], [-525, 304], [-530, 305.3], [-538.8, 308.4], [-545, 298], [-539, 295.8], [-517.6, 297.1], [-488.5, 297.1]], tone: "bakerDark", layer: 0, paved: true },
  paint(box(HATCH.u[0], HATCH.u[1], HATCH.w[0] - HATCH.line, HATCH.w[0])),
  ...Array.from({ length: Math.floor((HATCH.u[1] - HATCH.u[0] - HATCH.lean) / HATCH.pitch) + 1 }, (_, i) => {
    const u = HATCH.u[0] + i * HATCH.pitch, end = u + HATCH.lean;
    return paint([[u, HATCH.w[1]], [u + HATCH.line, HATCH.w[1]], [end + HATCH.line, HATCH.w[0]], [end, HATCH.w[0]]]);
  }),
  paint(box(-503.1, -501.3, 302.9, 304.2)),
  paint(box(-522.2, -520.7, 303.3, 304.5)),
  paint([[-533.4, 306.7], [-532, 305.9], [-531.4, 307], [-532.8, 307.8]]),
];

const bollard = (u: number, w: number): Slab => ({ u: [u - 0.1, u + 0.1], w: [w - 0.1, w + 0.1], h: 1.5, onGround: true, tone: "pergolaYellow" });
const roofAt = (w: number): number => 5.1 - Math.abs(w - 330.5) / 12.8;

const slabs: Slab[] = [
  // Dark metal copings on the end walls, gutters under the eaves and a downpipe at every bay.
  ...END_WALLS.map(([a, b]): Slab => ({ u: [a - 0.05, b + 0.05], w: [NW - 0.05, SE + 0.05], y0: TOP, h: 0.12, tone: "bakerDark" })),
  ...[[NW - 0.36, NW - 0.2], [SE + 0.2, SE + 0.36]].map(([a, b]): Slab => ({ u: [SW + WALL, NE - WALL], w: [a!, b!], y0: EAVE - 0.18, h: 0.18, tone: "bakerDark" })),
  ...PIPES.flatMap((u) => [NW - 0.06, SE + 0.06].map((w): Slab => ({ u: [u - 0.06, u + 0.06], w: [w - 0.06, w + 0.06], y0: 0, h: EAVE - 0.1, tone: "bakerDark" }))),
  ...STEEL.flatMap((s) => s.slabs),
  ...pen([NE, NE + 3.7], [328.4, 335], 1),
  ...pen([SW - 3.8, SW], [326.9, 333.2], -1),
  ...[NE + 1.9, SW - 1.9].flatMap((u, i) => [0, 1, 2].map((k): Slab => {
    const w = (i ? 328.2 : 329.9) + k * 1.85;
    return { u: [u - 0.7, u + 0.7], w: [w - 0.7, w + 0.7], h: 1.2, onGround: true, tone: "zerfossUnit" };
  })),
  // Lawn: gray pay station on its concrete foot, blue information sign and the green transformer by the drive.
  { u: [-509.8, -508.4], w: [308.8, 309.8], h: 0.35, onGround: true, tone: "patio" },
  { u: [-509.4, -508.8], w: [309, 309.6], h: 1.7, onGround: true, tone: "olinShade" },
  { u: [-529.4, -529.2], w: [314.7, 316.1], h: 1.5, onGround: true, tone: "signBlue" },
  { u: [-534.4, -532.4], w: [315.8, 317.6], h: 1.9, onGround: true, tone: "umbrellaGreen" },
  bollard(-535.2, 315.3), bollard(-531.8, 315.2), bollard(-534, 318.2), bollard(-531.8, 318.2),
  // The back of the front recess is in deep shade: dark panels beside and over the door.
  { u: [-501.62, -501.1], w: [NW + RECESS.depth - 0.02, NW + RECESS.depth], y0: 0, h: RECESS.head, tone: "zerfossBronze" },
  { u: [-502.9, -501.62], w: [NW + RECESS.depth - 0.02, NW + RECESS.depth], y0: 2.3, h: RECESS.head - 2.3, tone: "zerfossBronze" },
  // Fire hydrant: barrel and side caps.
  { u: [-516.13, -515.87], w: [311.57, 311.83], h: 0.9, onGround: true, tone: "cupRed" },
  { u: [-516.24, -515.76], w: [311.63, 311.77], h: 0.14, rise: 0.5, onGround: true, tone: "cupRed" },
  // Cabinet and meter on the southwest wall, lights over the doors.
  { u: [SW - 0.3, SW], w: [319.2, 320], y0: 0.35, h: 0.85, tone: "zerfossUnit" },
  { u: [SW - 0.15, SW], w: [319.5, 319.8], y0: 1.3, h: 0.5, tone: "zerfossUnit" },
  ...[322, 337.5].map((w): Slab => ({ u: [SW - 0.25, SW], w: [w - 0.18, w + 0.18], y0: 2.65, h: 0.14, tone: "white" })),
  ...curb,
];

export const VETERANS_ADMINISTRATION: Massing = {
  grid: 37.1,
  baseH: 0,
  volumes: [
    { u: [SW + WALL, NE - WALL], w: [NW, SE], y0: RECESS.head, plainRoof: true, vaAnnexRibs: true, eave: EAVE, roof: "gable", ridge: 1, ridgeAlong: "u", ridgeFlat: 0.4, ridgeColor: "slateBlue", roofColor: "slateBlue", gableTone: "divinityBrick", ...brick },
    // The walls below the door head are three boxes, so the middle one can stand back from the front.
    ...([[SW + WALL, FRONT_DOOR - RECESS.half, 0], [FRONT_DOOR - RECESS.half, FRONT_DOOR + RECESS.half, RECESS.depth], [FRONT_DOOR + RECESS.half, NE - WALL, 0]] as const)
      .map(([a, b, back]): Volume => ({ u: [a, b], w: [NW + back, SE], eave: RECESS.head, roof: "flat", parapet: false, ...brick })),
    ...END_WALLS.map((u): Volume => ({ u, w: [NW, SE], eave: TOP, roof: "flat", parapet: false, ...brick })),
  ],
  featureWindows: [
    ...WINDOWS.map((u): FeatureWindow => ({ ...small, u, w: NW, flip: true })),
    ...BACK_WINDOWS.map((u): FeatureWindow => ({ ...small, u, w: SE })),
    ...[327.9, 333.3].map((w): FeatureWindow => ({ ...pane, u: SW, w, flip: true, y: 2.1, width: 2.4, height: 0.65 })),
    ...[[325, 1.3], [328.4, 2.1], [334, 2.1]].map(([w, width]): FeatureWindow => ({ ...pane, u: NE, w: w!, y: 2.3, width: width!, height: 0.65 })),
  ],
  doors: [
    { u: FRONT_DOOR - 0.25, w: NW + RECESS.depth, y: 0.05, axis: "w", flip: true, width: 1.1, height: 2.15, buttrick: "metal", paint: "black" },
    { u: FRONT_DOOR, w: SE, y: 0.05, axis: "w", width: 1.75, height: 2.65, buttrick: "side" }, // estimate: a walk ends here, the door itself is in shadow
    ...STEEL.map((s) => s.door),
  ],
  slabs,
  tubes: [
    ...[[-490.8, 328], [-490.9, 331.6], [-508.6, 329.7], [-512.5, 328.3]].map(([u, w]): Tube => ({ from: [u!, w!, 4.7], to: [u!, w!, 5.45], radius: 0.18, tone: "bakerMetal" })),
    // Small vent pipes, placed from the top view.
    ...[[-516.8, 320], [-503.3, 324.1], [-515.5, 327.8], [-516, 338.8], [-517, 341.8], [-504.5, 332.4], [-486.4, 332.1], [-493.5, 338.3]]
      .map(([u, w]): Tube => ({ from: [u!, w!, roofAt(w!) - 0.1], to: [u!, w!, roofAt(w!) + 0.3], radius: 0.06, tone: "bakerMetal" })),
  ],
  groundPaint,
  plants: [ // red-brown bushes by the drive, Street View 2021
    { kind: "burgundyMound", u: -537.9, w: 318.6, h: 1, r: 1, seed: 43 },
    { kind: "burgundyMound", u: -529.7, w: 322.4, h: 0.9, r: 1, seed: 43 }, // clear of the two mapped walks on either side
  ],
  walks: [
    { points: [[-502.2, 302.9], [FRONT_DOOR, NW + RECESS.depth]], width: 1.8, tone: "sidewalk" },
    { points: [[-521.5, 303.2], [-520.6, 315.4]], width: 1.6, tone: "sidewalk" },
    { points: [[-532.7, 306.3], [-526.4, 317.6]], width: 1.6, tone: "sidewalk" },
    { points: [[-519.6, 316.5], [-519.6, 324.6]], width: 3.2, tone: "sidewalk" },
    { points: [[-519.4, 336.4], [-520, 347]], width: 1.7, tone: "sidewalk" },
    { points: [[-505, 349], [FRONT_DOOR, 343.2]], width: 1.7, tone: "sidewalk" },
  ],
  fences: [
    // Galvanized pipe rails on both sides of the sloped walk.
    ...[-522.4, -520.6].map((u): Fence => ({ points: [[u, 303.6], [u + 0.9, 314.4]], height: 1, pitch: 1.8, tone: "bakerMetal" })),
    { points: [[-498.9, 275], [-483, 300.5], [-473.6, 315.4], [-462, 333.6]], height: 1.5, pitch: 0.15, tone: "white" }, // along Garland Avenue and the car park
  ],
};
