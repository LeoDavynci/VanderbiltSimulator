import type { FeatureWindow, Fence, FittedBeam, FittedDoor, GroundPaint, Massing, Override, Pavement, Slab, SlabTone, Spire, Stair, Tube, Volume, WallBand } from "./buildingSpecs";
import { arc, box, clockwise, planVolume, type Plan } from "./wallBands";

// University School of Nashville (way/544413715) and the Tibbot Art Center (way/544413714) on Edgehill Avenue between 21st and 19th.
// One grid for both: u runs north, w east. Both bases are the 21st Avenue side, so Edgehill's front lawn is at 6, the courts at 4 and the
// field at 2.5 to 3.5. Plan from the 2026 aerial, heights from the 2022 lidar, facade rows measured on Street View (January 2025) and
// Google Earth pictures by casting pixels onto the wall planes (data/reference/usn, usn-west, usn-east).

const GRID = 6.4;
type Span = [number, number];
type Face = "N" | "S" | "E" | "W"; // which way the wall looks: N is +u, E is +w
const BRICK: Partial<Volume> = { facade: "brick_mcn_plain", roofColor: "stadiumWhite" };
const WALL: SlabTone = "stadiumBrick"; // takes the same brick texture as the walls
const STONE: SlabTone = "limestone";
const ASPHALT: SlabTone = "stadiumCharcoal";

const slab = (u: Span, w: Span, y0: number, h: number, tone: SlabTone, more: Partial<Slab> = {}): Slab => ({ u, w, y0, h, tone, ...more });
/** A box from its middle and size. */
const unit = (u: number, w: number, y0: number, du: number, dw: number, h: number, tone: SlabTone, turn?: number): Slab =>
  slab([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], y0, h, tone, turn ? { turn } : {});
const brick = (u: Span, w: Span, eave: number, more: Partial<Volume> = {}): Volume => box(u, w, eave, { ...BRICK, ...more });
const steps = (from: number, to: number, count: number): number[] => Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));

/** A course or cornice all round a block, `out` metres proud of it. Four strips, so it never lies over the roof. */
const ring = (u: Span, w: Span, y0: number, h: number, out: number, tone: SlabTone = STONE): Slab[] => [
  ...u.map((a, i) => slab(i ? [a - 0.3, a + out] : [a - out, a + 0.3], [w[0] - out, w[1] + out], y0, h, tone)), ...w.map((b, i) => slab(u, i ? [b - 0.3, b + out] : [b - out, b + 0.3], y0, h, tone)),
];

/** Parapet walls round a flat roof with a coping. sides leaves out the ones that meet a higher wall. */
function rim([u0, u1]: Span, [w0, w1]: Span, y0: number, top: number, sides = "NSEW", cap: SlabTone = STONE, thick = 0.35): Slab[] {
  const c = 0.14;
  return [...sides].flatMap((side): Slab[] => {
    const u: Span = side === "N" ? [u1 - thick, u1] : side === "S" ? [u0, u0 + thick] : [u0, u1];
    const w: Span = side === "E" ? [w1 - thick, w1] : side === "W" ? [w0, w0 + thick] : [w0, w1];
    return [slab(u, w, y0, top - c - y0, WALL), slab([u[0] - 0.08, u[1] + 0.08], [w[0] - 0.08, w[1] + 0.08], top - c, c, cap)];
  });
}

/** Windows of one row on one wall. The bars are real ones in the white of the frame, the panes painted into the glass have dark bars. `at` holds the wall line, centers run along it. */
function row(face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, more: Partial<FeatureWindow> = {}): FeatureWindow[] {
  const alongW = face === "N" || face === "S";
  return centers.map((c) => ({
    ...(alongW ? { u: at, w: c } : { u: c, w: at, axis: "w" as const }), ...(face === "S" || face === "W" ? { flip: true } : {}),
    y, height, width, columns: width > 1.35 ? 3 : 2, transomFraction: [0.27, 0.5, 0.74], profile: "sash", glazing: "pane", trimTone: "white", trim: 0.11, ...more,
  }));
}
/** Stone panels in the brick between two rows of windows. */
const panels = (face: Face, at: number, centers: readonly number[], y: number, width: number, h = 0.32): Slab[] => centers.map((c) => {
  const o: Span = face === "S" || face === "W" ? [at - 0.05, at + 0.02] : [at - 0.02, at + 0.05], along: Span = [c - width / 2, c + width / 2];
  return face === "N" || face === "S" ? slab(o, along, y, h, STONE) : slab(along, o, y, h, STONE);
});

/** Strip along a line of points: roof edges, belt courses, kerbs and paint lines that are not square to the grid. out moves it to the left. */
const line = (points: Plan, y0: number, h: number, thick: number, tone: SlabTone, out = 0, more: Partial<Slab> = {}): Slab[] => points.slice(1).map(([u, w], i) => {
  const [a, b] = points[i]!, du = u - a, dw = w - b, len = Math.hypot(du, dw), mu = (a + u) / 2 + (dw / len) * out, mw = (b + w) / 2 - (du / len) * out;
  return { ...slab([mu - len / 2 - thick / 2, mu + len / 2 + thick / 2], [mw - thick / 2, mw + thick / 2], y0, h, tone), turn: Math.atan2(dw, du) * 180 / Math.PI, ...more };
});
/** The same strip lying on the terrain. */
const kerb = (points: Plan, h: number, thick: number, tone: SlabTone): Slab[] => line(points, 0, h, thick, tone).map(({ y0: _, ...s }) => ({ ...s, onGround: true as const }));

// Roof plant: a grey unit with dark fans on top.
const unitOnRoof = (u: number, w: number, y: number, du: number, dw: number, h: number, fans = 2): Slab[] => {
  const long = du > dw, step = Math.max(du, dw) / (2 * fans);
  return [unit(u, w, y, du, dw, h, "recPole"), ...Array.from({ length: fans }, (_, i): Slab => {
    const o = (i + 0.5) * step - Math.max(du, dw) / 2, r = Math.min(0.9, Math.min(du, dw) * 0.6);
    return unit(u + (long ? o : 0), w + (long ? 0 : o), y + h, r, r, 0.08, "slate");
  })];
};

// ---------------------------------------------------------------- Main block with the portico on Edgehill
const MU: Span = [-392.8, -374.2], MW: Span = [410.7, 466.7], AXIS = 438.8;
const FLOOR = 7.7; // portico floor
const mirror = (ws: readonly number[]): number[] => ws.flatMap((w) => [w, 2 * AXIS - w]);
const FRONT_FOUR = mirror([453.4, 455.7, 458, 460.3]), FRONT_ONE = mirror([451, 463.7]);
const BAYS = [-3, -2, -1, 0, 1, 2, 3].map((i) => AXIS + 2.75 * i);
const REAR = [414, 416.3, 418.6, 420.9, 423.2, 425.5], REAR_EAST = [452.2, 454.5, 456.9, 459.3, 461.6];

const mainVolumes: Volume[] = [brick(MU, MW, 20.3, { roofColor: "wesleyRoof" })];
const mainWindows: FeatureWindow[] = [
  ...row("S", MU[0], FRONT_FOUR, 8.9, 2.4, 1.75), ...row("S", MU[0], [...FRONT_FOUR, ...FRONT_ONE], 12.9, 2.2, 1.7), ...row("S", MU[0], [...FRONT_FOUR, ...FRONT_ONE], 17, 2.2, 1.7),
  ...row("S", MU[0], FRONT_ONE, 8.9, 3.3, 1.8, { arch: 0.85, roundHead: true, trim: 0.18 }),
  ...row("S", MU[0], BAYS.filter((w) => w !== AXIS), 8.9, 2.4, 1.5), ...row("S", MU[0], BAYS, 12.9, 2.2, 1.5), ...row("S", MU[0], BAYS, 17, 2.2, 1.6),
  // Rear: a group of six and a single one, four rows with the basement.
  ...[[16.9, 2.3], [12.8, 2.2], [8.8, 2.3]].flatMap(([y, h]) => [...row("N", MU[1], REAR, y!, h!, 1.55), ...row("N", MU[1], [412.1, 464.4], y!, h!, 1.1)]),
  ...row("N", MU[1], REAR_EAST, 16.9, 2.3, 1.55), ...row("N", MU[1], REAR, 5.4, 1.5, 1.2),
];
const portico: { slabs: Slab[]; tubes: Tube[] } = {
  slabs: [
    slab([-395.6, -392.8], [427.7, 449.9], 4.5, FLOOR - 4.5, STONE, { facadeGrade: true }),
    slab([-395.66, -395.6], [428.2, 434.6], 5.4, 1.7, WALL), slab([-395.66, -395.6], [443, 449.4], 5.4, 1.7, WALL),
    ...[429.7, 432.8, 444.8, 447.9].map((w): Slab => slab([-395.72, -395.6], [w - 0.75, w + 0.75], 6.1, 0.75, "slate")),
    // Entablature: architrave, frieze and a stepped cornice, then the balustrade.
    slab([-395.5, -392.8], [427.9, 449.7], 15.3, 1.1, STONE), slab([-395.75, -392.8], [427.65, 449.95], 16.4, 0.22, "white"), slab([-396, -392.8], [427.4, 450.2], 16.62, 0.3, STONE),
    ...[428, 434.9, 442.7, 449.6].flatMap((w): Slab[] => [slab([-395.7, -395.05], [w - 0.32, w + 0.32], 16.92, 1.15, STONE), unit(-395.37, w, 18.07, 0.5, 0.5, 0.35, STONE, 45), unit(-395.37, w, 18.42, 0.26, 0.26, 0.4, STONE, 20)]),
    slab([-395.6, -395.15], [428, 449.6], 16.92, 0.18, STONE), slab([-395.62, -395.13], [428, 449.6], 17.72, 0.2, STONE),
    ...[428, 449.6].map((w): Slab => slab([-395.4, -392.8], [w - 0.18, w + 0.18], 16.92, 1, STONE)),
    ...[-1.45, 1.45].map((d): Slab => slab([-393.05, -392.8], [AXIS + d - 0.14, AXIS + d + 0.14], 10, 0.32, "festoon")), // lanterns beside the door
  ],
  tubes: Array.from({ length: 8 }, (_, i) => AXIS + 2.75 * (i - 3.5)).flatMap((w): Tube[] => [
    { from: [-395, w, FLOOR], to: [-395, w, FLOOR + 0.3], radius: 0.6, tone: STONE },
    { from: [-395, w, FLOOR + 0.3], to: [-395, w, 14.85], radius: 0.47, endRadius: 0.4, tone: STONE },
    { from: [-395, w, 14.85], to: [-395, w, 15.3], radius: 0.42, endRadius: 0.68, tone: "white" },
  ]),
};
// Ten risers down to the forecourt with an iron rail on each side.
const RISERS = 10, RISE = (FLOOR - 6.12) / RISERS, STEP: Span = [434.9, 442.7];
const frontSteps: Slab[] = Array.from({ length: RISERS - 1 }, (_, i) => slab([-395.6 - 0.34 * (i + 1), -395.6 - 0.34 * i], STEP, 4.5, FLOOR - RISE * (i + 1) - 4.5, i % 2 ? "patio" : STONE));
const frontRails: Fence[] = STEP.map((w) => ({ points: [[-395, w], [-395.7, w], [-398.7, w]], y: [FLOOR, FLOOR, 6.2], height: 0.95, pitch: 1.1 }));

const mainSlabs: Slab[] = [
  ...ring(MU, MW, 6.95, 0.5, 0.1), ...ring(MU, MW, 15.75, 0.75, 0.16), ...ring(MU, MW, 16.5, 0.16, 0.34),
  ...ring(MU, MW, 19.75, 0.45, 0.14), ...ring(MU, MW, 20.2, 0.25, 0.5),
  ...rim(MU, MW, 20.3, 21.55, "NEW"),
  ...rim([MU[0], MU[1]], [MW[0], 428.6], 20.3, 21.55, "S"), ...rim(MU, [449, MW[1]], 20.3, 21.55, "S"),
  // The parapet steps up in the middle, with a long stone panel between two round medallions.
  slab([-392.8, -392.4], [427.5, 450.1], 20.3, 1.75, WALL), slab([-392.92, -392.3], [427.4, 450.2], 22.05, 0.14, STONE),
  slab([-392.8, -392.4], [429.6, 448], 22.1, 0.35, WALL), slab([-392.95, -392.3], [429.5, 448.1], 22.45, 0.15, STONE),
  slab([-392.9, -392.8], [433.8, 443.8], 21, 0.85, STONE),
  ...panels("S", MU[0], FRONT_FOUR, 12.05, 1.5), ...panels("S", MU[0], FRONT_ONE, 12.35, 1.3, 0.25),
  ...mirror([465.9, 462.2]).flatMap((w): Slab[] => [slab([-393, -392.8], [w - 0.35, w + 0.35], 14.9, 0.85, STONE), slab([-392.95, -392.8], [w - 0.3, w + 0.3], 12, 0.3, STONE)]),
  // Roof plant.
  ...unitOnRoof(-384, 445.4, 20.3, 3.4, 6, 2.6, 4), ...unitOnRoof(-377.7, 449.3, 20.3, 3.9, 2.6, 1.8), ...unitOnRoof(-385.5, 452.1, 20.3, 2.6, 5, 1.6, 2),
  ...unitOnRoof(-376.8, 435.5, 20.3, 1.4, 2.6, 1.1, 1), ...unitOnRoof(-376.8, 443, 20.3, 1.4, 2.6, 1.1, 1),
  unit(-384.8, 435.3, 20.3, 3.3, 1.8, 0.35, "sky"), unit(-379.9, 437.1, 20.3, 3, 1, 0.35, "sky"),
];
const medallions: Tube[] = [431.6, 446].flatMap((w): Tube[] => [
  { from: [-392.8, w, 21.4], to: [-392.98, w, 21.4], radius: 0.58, tone: STONE }, { from: [-392.8, w, 21.4], to: [-393.02, w, 21.4], radius: 0.36, tone: "patio" },
]);

// ---------------------------------------------------------------- Rear wing with the round headed hall windows
const RU: Span = [-374.2, -350.1], RW: Span = [428.6, 449], PU: Span = [-370.1, -353.3], PW: Span = [431.2, 446.4];
const HALL = { arch: 1.1, roundHead: true as const, columns: 3, trim: 0.2 };
const wingVolumes: Volume[] = [
  brick(RU, RW, 16, { roofColor: "membrane" }), brick(PU, PW, 19.8, { roofColor: "slate" }),
  brick([-374.2, -370.1], [429.2, 434.2], 20.2), brick([-374.2, -370.1], [440.6, 448.5], 20.2),
];
const wingWindows: FeatureWindow[] = [
  ...row("W", RW[0], [-352.8, -356.6, -360.4, -364.2, -368, -371.8], 9, 4.6, 2.1, HALL), ...row("E", RW[1], [-352.8, -356.4, -360], 9, 4.6, 2.1, HALL),
  ...row("W", RW[0], [-352.6, -356.6, -360.6, -364.8, -368.8], 4.3, 2.3, 1.45),
  ...row("W", PW[0], steps(-355, -368, 8), 16.9, 1.9, 1), ...row("E", PW[1], [-355.2, -356.7, -360, -361.5, -365, -366.5], 16.9, 1.9, 1),
  ...row("N", PU[1], [433.5, 435, 442.6, 444.1], 16.9, 1.9, 1.05),
];
const wingSlabs: Slab[] = [
  ...ring(RU, RW, 7.4, 0.35, 0.1), ...ring(RU, RW, 15.7, 0.45, 0.2), ...ring(RU, RW, 16.95, 0.25, 0.32), ...rim(RU, RW, 16, 17.2, "NEW"), ...ring(PU, PW, 19.65, 0.22, 0.25, "slate"),
  ...unitOnRoof(-358.5, 438.2, 19.8, 2.2, 2.2, 1.3, 1), unit(-366.8, 438.2, 19.8, 0.9, 0.9, 0.8, "recPole"),
  // Blind bays and stone bits on the north wall.
  ...[433.4, 438.8, 444.2].flatMap((w): Slab[] => [slab([-350.12, -350.06], [w - 1.2, w + 1.2], 8.8, 3.9, "commonsBrick"), slab([-350.1, -350], [w - 1.3, w + 1.3], 8.5, 0.25, STONE), slab([-350.1, -350], [w - 0.22, w + 0.22], 12.7, 0.6, STONE)]),
  ...[430.4, 434.6, 438.8, 443, 447.2].map((w): Slab => slab([-350.1, -350.02], [w - 0.75, w + 0.75], 14.2, 0.3, STONE)),
  ...[430.6, 436.1, 441.5, 447].map((w): Slab => slab([-350.1, -350.02], [w - 0.25, w + 0.25], 11.6, 0.5, STONE)),
  ...[430.2, 447.4].map((w): Slab => slab([-350.1, -349.9], [w - 0.4, w + 0.4], 14.9, 0.8, STONE)),
  ...panels("W", RW[0], [-352.8, -356.6, -360.4, -364.2, -368, -371.8], 14.5, 1.2, 0.25), ...panels("E", RW[1], [-352.8, -356.4, -360], 14.5, 1.2, 0.25),
  // Painted wall round the sunken strip behind the wing: simple waves of colour, not the real artwork.
  slab([-347, -346.7], [429.4, 449], 2, 4.5, "medCream"), slab([-350.1, -347], [429.4, 429.7], 2, 4.5, "medCream"), slab([-350.1, -347], [448.7, 449], 2, 4.5, "medCream"),
  slab([-350.1, -347], [429.7, 448.7], 2, 1.9, "garlandInside"), slab([-347.05, -346.62], [429.3, 449.1], 6.5, 0.14, STONE),
  ...steps(430.2, 448.2, 13).flatMap((w, i): Slab[] => [
    unit(-346.68, w, 3.4 + 0.5 * Math.sin(i * 1.4), 0.06, 1.35, 1.5 + 0.5 * Math.cos(i), (["teal", "sky", "slate", "umbrellaGreen"] as const)[i % 4]!),
    unit(-346.64, w + 0.5, 5.2 + 0.3 * Math.sin(i * 2.1), 0.05, 0.8, 0.8, (["white", "stripBlue", "teal"] as const)[i % 3]!),
  ]),
];

// Glass entrance pavilion between the wing and the link: white frames, a stair hall and a skewed canopy.
const LOBBY: Plan = [[-374.2, 449], [-367, 449], [-367, 456.6], [-368, 463.2], [-374.2, 463.4]];
const CANOPY: Plan = [[-364.1, 462.1], [-363.1, 467.4], [-368.6, 468.2], [-367.5, 462.4]];
const pavilionVolumes: Volume[] = [
  planVolume(clockwise(LOBBY), 15.8, { solidWall: "medSilver" }), box([-367.2, -362.4], [449, 457.3], 15.9, { solidWall: "stadiumWhite" }),
  box([-367.9, -362], [457.3, 461.6], 12, { solidWall: "stadiumWhite", roofColor: "stripRoof" }), planVolume(clockwise(CANOPY), 8.3, { y0: 7.95, solidWall: "stadiumWhite" }),
];
const pavilionBands: WallBand[] = [
  { path: [[-362.7, 457.3], [-367, 457.3]], y: [12.4], h: 3.1, glass: "night", calm: 0.8, frame: "silver", pitch: 1.4 },
  { path: [[-362.4, 449.5], [-362.4, 457]], y: [12.6], h: 2.7, glass: "night", calm: 0.8, frame: "silver", pitch: 1, rails: [0.9, 1.8] },
  { path: [[-362.4, 449.5], [-362.4, 457]], y: [8.7], h: 3, glass: "night", calm: 0.8, frame: "silver", pitch: 0.75, rails: [2.2] },
  { path: [[-362.4, 449.5], [-362.4, 457]], y: [4.5], h: 3.3, glass: "night", calm: 0.8, frame: "silver", pitch: 1.5, rails: [2.4] },
  { path: [[-362, 457.8], [-362, 461.2]], y: [4.4, 8.4], h: 3.2, glass: "night", calm: 0.8, frame: "silver", pitch: 1.7 },
  { path: [[-362.3, 461.6], [-363.9, 461.6]], y: [4.4], h: 3.2, glass: "night", calm: 0.8, frame: "silver", pitch: 1.6 },
  { path: [[-362.3, 461.6], [-367.6, 461.6]], y: [8.4], h: 3.2, glass: "night", calm: 0.8, frame: "silver", pitch: 1.7 },
  { path: [[-368.2, 463.2], [-374, 463.4]], y: [5.2, 8.8, 12.4], h: 2.6, glass: "night", calm: 0.8, frame: "silver", pitch: 1.4 },
];
const pavilionSlabs: Slab[] = [
  ...unitOnRoof(-367.4, 451.8, 15.9, 3.3, 1.8, 1.4), ...rim([-367.9, -362], [457.3, 461.6], 12, 12.35, "NES", "white"),
  ...[7.9, 11.9].map((y): Slab => slab([-362.6, -362.25], [449, 457.3], y, 0.6, "stadiumWhite")),
  // Sunshades round the top floor, 0.6 out, and a white band over each lower floor.
  ...[12.75, 13.6, 14.45].flatMap((y): Slab[] => [slab([-366.8, -361.8], [457.3, 457.9], y, 0.16, "stadiumWhite"), slab([-362.4, -361.8], [449.6, 457.9], y, 0.16, "stadiumWhite")]),
  slab([-362.05, -361.8], [457.2, 461.75], 7.7, 0.55, "stadiumWhite"), slab([-367.9, -361.8], [461.55, 461.75], 7.7, 0.55, "stadiumWhite"),
  ...[8, 11.6].map((y): Slab => slab([-374.1, -368], [463.2, 463.55], y, 0.6, "stadiumWhite")),
  unit(-363.9, 466.9, 3.8, 0.2, 0.2, 4.2, "recPole"), unit(-367.8, 467.5, 3.8, 0.2, 0.2, 4.2, "recPole"),
];

// ---------------------------------------------------------------- East building at 19th, and the link to it
const CU: Span = [-390.8, -377.5], CW: Span = [466.7, 478.4];
const EAST: Plan = [[-412.8, 477], [-412.8, 497.3], [-410.2, 499.8], [-395.7, 499.8], [-395.7, 502.4], [-373.3, 502.4], [-373.3, 494.3], [-371.4, 494.3], [-371.4, 485.7], [-373.3, 485.7], [-373.3, 477.6], [-391, 477.6], [-391, 477]];
const ATTIC: Plan = [[-411.6, 478.3], [-411.6, 496.9], [-409.6, 498.9], [-374, 498.9], [-374, 494.3], [-372, 494.3], [-372, 485.7], [-374, 485.7], [-374, 478.6]];
const LEDGE = 16.6;
const eastVolumes: Volume[] = [
  brick(CU, CW, 19.4), planVolume(clockwise(EAST), LEDGE, { ...BRICK }), planVolume(clockwise(ATTIC), 19.5, { ...BRICK }),
];
const rows: Span[] = [[12.45, 2.45], [8.7, 2.45]]; // sill and height of the two upper rows, the same all round this building
const LOW: Span = [5.4, 1.5];
const chamfer = { turn: -Math.atan2(2.6, 2.5) * 180 / Math.PI } as const;
const S_WEST = [479.3, 481.2, 483.1], S_EAST = [492.3, 495], E_NORTH = [-392.4, -390.2, -385, -382.8, -377.9, -375.7], E_SOUTH = [-407.8, -403.7, -399.5, -397.3];
const eastWindows: FeatureWindow[] = [
  ...rows.flatMap(([y, h]) => [
    ...row("S", -412.8, S_WEST, y, h, 1.2), ...row("S", -412.8, S_EAST, y, h, 1.5), ...row("E", 502.4, E_NORTH, y, h, 1.5), ...row("E", 499.8, E_SOUTH, y, h, 1.5),
    ...row("N", -373.3, [497.3, 495.6, 483.9, 481.9, 479.8], y, h, 1.4), ...row("N", -371.4, [492.4, 490, 487.5], y, h - 0.1, 1.15),
    ...row("W", 477, [-411, -408.7, -403.5, -396.5, -393.4], y, h, 1.4),
    ...row("S", CU[0], [469.2, 471.3, 473.4], y - 0.2, h, 1.5), ...row("N", CU[1], [467.7, 471.1, 473.2, 475.3], y - 0.2, h, 1.5),
    { ...row("S", -411.5, [498.55], y, h, 1.7)[0]!, ...chamfer },
  ]),
  ...row("S", -412.8, S_WEST, ...LOW, 1.15), ...row("S", -412.8, S_EAST, ...LOW, 1.5), ...row("E", 499.8, E_SOUTH, ...LOW, 1.5), { ...row("S", -411.5, [498.55], ...LOW, 1.7)[0]!, ...chamfer },
  ...row("N", CU[1], [471.1, 473.2, 475.3], 5.1, 1.5, 1.4), ...row("S", CU[0], [469.2, 471.3, 473.4], 5.9, 1.2, 1.3),
];
const eastBands: WallBand[] = [
  // Attic ribbons, wide shop like windows under the 19th Avenue front, and the tall stack between the two columns.
  ...([[-409.5, -405.9], [-405, -402.1], [-401.3, -395.5], [-394.7, -388.1], [-387.4, -380.4], [-379.5, -375.7]] as Span[]).map(([a, b]): WallBand => ({ path: [[b, 498.9], [a, 498.9]], y: [17.15], h: 1.4, glass: "blue", frame: "cream", pitch: 1.35 })),
  ...([[479.2, 483.6], [485, 489], [490, 496]] as Span[]).map(([a, b]): WallBand => ({ path: [[-411.6, b], [-411.6, a]], y: [17.15], h: 1.4, glass: "blue", frame: "cream", pitch: 1.35 })),
  ...([[-411, -406.5], [-405, -399.5], [-398, -392.6]] as Span[]).map(([a, b]): WallBand => ({ path: [[a, 478.3], [b, 478.3]], y: [17.15], h: 1.4, glass: "blue", frame: "cream", pitch: 1.35 })),
  { path: [[-374, 479.3], [-374, 484.8]], y: [17.15], h: 1.4, glass: "blue", frame: "cream", pitch: 1.1 },
  ...[-393.3, -389.6, -385.8, -382, -378.2].map((u): WallBand => ({ path: [[u + 1.5, 502.4], [u - 1.5, 502.4]], y: [5.1], h: 2, glass: "dark", calm: 0.7, frame: "cream", pitch: 1, rails: [1.4] })),
  { path: [[-412.8, 490], [-412.8, 487.7]], y: [7.9], h: 7, glass: "dark", calm: 0.7, frame: "cream", pitch: 0.55, rails: [1.2, 2.4, 3.6, 4.8, 6] },
  { path: [[-371.4, 486.6], [-371.4, 493.4]], y: [4.3], h: 2.2, glass: "dark", calm: 0.7, frame: "cream", pitch: 1.1, rails: [1.7] },
];
const EAST_LINE = clockwise(EAST), eastRing: Plan = [...EAST_LINE, EAST_LINE[0]!];
const eastSlabs: Slab[] = [
  ...line(eastRing, 7.35, 0.45, 0.24, STONE), ...line(eastRing, 15.6, 0.55, 0.3, STONE), ...line(eastRing, 16.15, 0.45, 1, "white", 0.1),
  ...line([...clockwise(ATTIC), clockwise(ATTIC)[0]!], 19.45, 0.12, 0.35, "slate"),
  ...ring(CU, CW, 15.2, 0.6, 0.25), ...ring(CU, CW, 7.2, 0.4, 0.08), slab([-391, -390.75], [466.7, 477.6], 16.1, 0.2, "white"),
  ...panels("S", -412.8, S_WEST, 11.55, 1.1), ...panels("S", -412.8, S_EAST, 11.55, 1.4), ...panels("S", -412.8, S_WEST, 15.15, 1.1, 0.25), ...panels("S", -412.8, S_EAST, 15.15, 1.4, 0.25),
  ...panels("E", 502.4, E_NORTH, 11.75, 1.3, 0.25), ...panels("E", 499.8, E_SOUTH, 11.75, 1.3, 0.25),
  // Pilaster heads under the cornice.
  ...[-395, -387.4, -379.9, -374].map((u): Slab => slab([u - 0.35, u + 0.35], [502.3, 502.62], 14.6, 1, STONE)), ...[-409.4, -405.7, -401.5].map((u): Slab => slab([u - 0.35, u + 0.35], [499.7, 500.02], 14.6, 1, STONE)),
  // Edgehill entablature over the two columns.
  slab([-413.75, -412.8], [486.1, 491.9], 14.9, 1.3, STONE), slab([-413.7, -412.8], [486.1, 491.9], 7.3, 0.6, STONE), slab([-413.95, -412.8], [485.9, 492.1], 16.15, 0.45, "white"),
  // North porch and the awning beside it.
  slab([-371.4, -369.5], [485.8, 494.2], 6.6, 0.45, STONE), ...[486.2, 489, 491.2, 493.8].map((w): Slab => slab([-370, -369.6], [w - 0.2, w + 0.2], 3.6, 3, STONE)),
  slab([-373.3, -370.8], [478.6, 485], 6.7, 0.12, "slate"),
  // Roof plant with the long duct.
  ...unitOnRoof(-382.4, 482.7, 19.5, 2.4, 6.6, 1.5, 3), unit(-390.5, 484.2, 19.5, 8.5, 2.2, 1.4, "recPole"), unit(-396.2, 486.3, 19.5, 2.4, 5.6, 1.5, "recPole"), unit(-391.6, 488.6, 19.5, 6.6, 2.2, 1.7, "medCream"),
  unit(-404, 488.3, 19.5, 4.4, 2, 1.4, "recPole"), unit(-408.3, 488, 19.5, 4, 2.2, 1.2, "medCream"), unit(-408.8, 484.8, 19.5, 2, 2.2, 1, "medCream"), unit(-402.3, 481.4, 19.5, 1, 2.8, 0.7, "plantRust"),
  unit(-382.5, 473, 19.4, 0.4, 0.4, 0.7, "recPole"), unit(-386, 469.5, 19.4, 0.4, 0.4, 0.7, "recPole"),
];
const eastTubes: Tube[] = [
  ...[487, 491].flatMap((w): Tube[] => [
    { from: [-413.3, w, 7.9], to: [-413.3, w, 14.5], radius: 0.44, endRadius: 0.38, tone: STONE }, { from: [-413.3, w, 14.5], to: [-413.3, w, 14.9], radius: 0.4, endRadius: 0.6, tone: "white" },
  ]),
  ...[487.5, 490, 492.4].flatMap((w): Tube[] => [{ from: [-372, w, 18], to: [-371.85, w, 18], radius: 0.95, tone: "white" }, { from: [-372, w, 18], to: [-371.8, w, 18], radius: 0.78, tone: "medTeal" }]),
];

// ---------------------------------------------------------------- West side: roof garden link, hall, gym and the square block
const TU: Span = [-388.9, -375.8], TW: Span = [401.4, 410.7];
const KU: Span = [-410.4, -397.1], KW: Span = [388.4, 403.5]; // corner block on Edgehill
const GU: Span = [-410.4, -396.3], GW: Span = [357.9, 388.4]; // gym
const PITCH = 3.64, PIERS = Array.from({ length: 9 }, (_, i) => 358.5 + PITCH * i);
const XU: Span = [-410.2, -396.8], XW: Span = [352.2, 357.9]; // west end of the gym
const SQUARE: Plan = [[-388.7, 369.3], [-360.2, 369.3], [-360.2, 388.4], [-364.3, 388.4], [-364.3, 400.6], [-388.7, 400.6]];
const westVolumes: Volume[] = [
  brick(TU, TW, 17, { roofColor: "wesleyRoof" }), brick([-398, -379.9], [394.2, 401.6], 16.6), brick(KU, KW, 16.6),
  brick(GU, GW, 19), brick(XU, XW, 16.6), planVolume(clockwise(SQUARE), 15.9, { ...BRICK }), brick([-389.8, -388.7], [375.4, 393.8], 15.9),
];
const westWindows: FeatureWindow[] = [
  ...rows.flatMap(([y, h]) => [
    ...row("N", TU[1], [409.3, 405.9, 403.7], y + 0.4, h - 0.1, 1.5), ...row("S", TU[0], [403.4, 405.4, 407.4, 409.3], y + 0.3, h - 0.2, 1.4),
    ...row("S", KU[0], [395.6, 397.7, 399.7], y + 0.2, h, 1.45), ...row("E", KW[1], [-399.2, -406.3], y + 0.2, h, 1.4), ...row("E", 401.6, [-390.6, -392.8], y + 0.2, h, 1.4),
  ]),
  ...row("N", TU[1], [409.3], 6.1, 1.5, 1.4),
  ...row("S", GU[0], PIERS.slice(1).map((w) => w - PITCH / 2), 4.75, 2.1, 1.3),
  // West end: three over two between the stone pilasters.
  ...row("W", XW[0], [-401.9, -403.6, -405.3], 12.3, 2.2, 1.3), ...row("W", XW[0], [-401.9, -405.4], 8.1, 2.4, 1.3), ...row("N", XU[1], [354.8], 12.2, 2.4, 1.4),
  // Square block. The south court side has an arched window in the middle.
  ...row("N", -360.2, [382.4, 380.4, 378.4, 376.6, 373.6, 371.4], 13.2, 1.9, 1.35),
  ...row("W", 369.3, [-364.5, -368.7, -372.2, -375.6, -377.9, -380.6, -382.6, -384.9, -386.9], 12.4, 2.6, 1.35), ...row("W", 369.3, [-364.5, -368.7, -372.2, -375.6, -378.6, -381.6, -384.6], 6.6, 2.6, 1.4),
  ...row("S", -388.7, [370.9, 372.8, 374.6], 11.8, 2.7, 1.35), ...row("S", -389.8, [377.5, 379.6, 381.6, 391.8], 11.8, 2.7, 1.35),
  ...row("S", -389.8, [386.9], 11, 4, 4.2, { arch: 2, roundHead: true, columns: 3, trim: 0.3 }),
  ...row("S", -389.8, [377.5, 380, 382.5, 387, 390], 6, 2.6, 1.4), ...row("W", 394.2, [-392, -395], 12.4, 2.6, 1.3), ...row("W", 394.2, [-392, -395], 7.8, 2.6, 1.3),
];
const westBands: WallBand[] = [
  { path: [[GU[0], PIERS[8]!], [GU[0], PIERS[0]!]], y: [8.25], h: 8.2, glass: "dark", calm: 0.75, frame: "iron", pitch: 0.87, bays: { width: 2.5, every: PITCH }, rails: [0.8, 3.2, 5.6, 7.5] },
  { path: [[GU[1], PIERS[0]!], [GU[1], PIERS[8]!]], y: [5.6], h: 10.2, glass: "dark", calm: 0.6, frame: "iron", pitch: 1.25, bays: { width: 2.5, every: PITCH }, rails: [2.5, 5, 7.5] },
  { path: [[-399.2, 403.5], [-402, 403.5]], y: [6.4], h: 8, glass: "dark", calm: 0.6, frame: "cream", pitch: 0.95, rails: [1.6, 3.2, 4.8, 6.4] }, // stair window beside the side door
];
const westSlabs: Slab[] = [
  // Roof garden: parapet, planters and lounge chairs.
  ...ring(TU, TW, 7.2, 0.4, 0.08), ...ring(TU, TW, 15.9, 0.6, 0.18), ...rim(TU, TW, 17, 18.2, "NS"),
  ...[-378.4, -386.8].flatMap((u) => [402.6, 404.8, 408.4].flatMap((w): Slab[] => [unit(u, w, 17, 2.3, 1.1, 0.6, "deck"), unit(u, w, 17.6, 2, 0.85, 0.35, "recTurf")])),
  ...([[-381.6, 404.3, "stuccoSalmon", 30], [-383.2, 405, "terracotta", -20], [-381.9, 407.2, "stripBlue", 5], [-384.4, 407, "stripBlue", 15]] as const).map(([u, w, tone, turn]) => unit(u, w, 17, 0.7, 1.7, 0.4, tone, turn)),
  // Hall and corner block.
  ...ring(KU, KW, 15.9, 0.65, 0.2), ...ring(KU, KW, 7.6, 0.4, 0.08), ...rim(KU, KW, 16.6, 17.25, "SEN"), slab([-401.2, -397.6], [390, 391.6], 16.6, 1.3, "recPole"), slab([-410.4, -397.1], [393.7, 394], 16.6, 0.7, "white"),
  ...ring([-398, -388.9], [394.2, 401.6], 15.9, 0.6, 0.15),
  ...[13.5, 9.6].flatMap((y): Slab[] => [slab([-410.45, -410.4], [390, 392.2], y, 0.22, STONE), slab([-410.45, -410.4], [390, 392.2], y - 2.1, 0.22, STONE)]), // blind panels
  // Gym: stone piers with blank sills between them and the deep black cornice.
  ...PIERS.flatMap((w): Slab[] => [slab([-410.85, -410.4], [w - 0.58, w + 0.58], 3, 13.7, STONE), slab([-396.3, -395.95], [w - 0.5, w + 0.5], 3, 13.2, STONE)]),
  slab([-410.55, -410.4], [357.9, 388.2], 7.8, 0.35, STONE), slab([-410.8, -396], [357.92, 388.38], 16.5, 0.6, STONE), slab([-411.1, -396.1], [357.9, 388.4], 17, 0.25, "recIron"), slab([-412.7, -396.1], [357.4, 388.9], 17.2, 0.55, ASPHALT),
  slab([-396.3, -395.85], [357.9, 388.4], 18.1, 0.3, STONE),
  ...rim(GU, GW, 19, 20.35, "NSEW", STONE), ...unitOnRoof(-399.8, 363.3, 19, 2, 2.4, 1.6, 1), ...unitOnRoof(-399.8, 385.1, 19, 2.6, 1.8, 1.4, 1),
  slab([-403.95, -403.45], [356, 397], 16.65, 0.02, "slate"), ...steps(359.2, 387.4, 20).map((w): Slab => unit(-403.7, w, 19, 0.55, 0.75, 0.04, "slate")), // walkway pads
  ...steps(-381, -397, 13).map((u): Slab => unit(u, u > -388 ? 400.8 : 398.6, 16.6, 0.75, 0.55, 0.04, "slate")),
  // West end block.
  ...ring(XU, XW, 7.7, 0.35, 0.1), ...ring(XU, XW, 15.95, 0.6, 0.35), ...rim(XU, XW, 16.6, 18.5, "NSW"),
  ...[-399.7, -407.6].map((u): Slab => slab([u - 0.55, u + 0.55], [351.85, 352.2], 8, 8, STONE)), slab([-407, -400.4], [352.1, 352.2], 11.4, 0.35, STONE), slab([-406.5, -400.8], [351.95, 352.2], 17.1, 0.8, STONE),
  slab([-408.9, -399], [349.7, 352.2], 6.9, 0.4, STONE), ...[-408.4, -403.9, -399.5].map((u): Slab => slab([u - 0.3, u + 0.3], [349.9, 350.4], 3.8, 3.1, STONE)), // porch on the terrace
  ...[[353, 0.6], [357.2, 0.6]].map(([w, s]): Slab => slab([-410.55, -410.2], [w! - s!, w! + s!], 14.9, 1.1, STONE)), slab([-410.5, -410.2], [352.2, 353.4], 7.9, 1.3, STONE),
  ...[13.4, 9.7].flatMap((y): Slab[] => [slab([-410.27, -410.2], [354.1, 355.7], y + 1.8, 0.24, STONE), slab([-410.27, -410.2], [354.1, 355.7], y - 0.75, 0.2, STONE), slab([-410.23, -410.2], [354.3, 355.5], y - 0.5, 2.1, "commonsBrick")]),
  unit(-411, 355.5, 2.9, 1.5, 2.2, 1, "patio"),
  // Square block: stone band under a tall parapet, roof lights and plant.
  ...line([...clockwise(SQUARE), clockwise(SQUARE)[0]!], 15.7, 0.6, 0.3, STONE), ...line([...clockwise(SQUARE), clockwise(SQUARE)[0]!], 7.4, 0.35, 0.16, STONE),
  ...line([...clockwise(SQUARE), clockwise(SQUARE)[0]!], 15.9, 2.15, 0.35, WALL, -0.18), ...line([...clockwise(SQUARE), clockwise(SQUARE)[0]!], 18.05, 0.15, 0.5, STONE, -0.16),
  slab([-389.85, -388.7], [375.4, 393.8], 15.6, 0.6, STONE), unit(-374.4, 381.1, 15.9, 5.6, 5.6, 0.45, "recPole"),
  ...unitOnRoof(-375.2, 387.7, 15.9, 3, 2.6, 1.8, 1), ...unitOnRoof(-375, 394.2, 15.9, 2.6, 5, 2.4, 3), unit(-374.4, 390.6, 15.9, 1.6, 2, 0.5, "slate"),
];
const westSpires = [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ u: -374.4 + 1.35 * a, w: 381.1 + 1.35 * b, y: 16.35, half: 1.3, h: 0.85, tone: "slate" as const })));

// Covered walk round the north and east sides of the square block: seamed shed roofs on brick posts.
const walkPosts: [number, number][] = [...steps(371, 403.2, 7).map((w): [number, number] => [-355.8, w]), ...steps(-360.5, -375, 4).map((u): [number, number] => [u, 403.4])];
const walkSlabs: Slab[] = [
  ...walkPosts.flatMap(([u, w]): Slab[] => [unit(u, w, 2.8, 0.6, 0.6, 5.3, WALL), unit(u, w, 8.1, 0.7, 0.7, 0.2, STONE)]),
  slab([-356, -355.6], [369.8, 403.9], 8.3, 0.35, "medCream"), slab([-356, -355.75], [369.8, 403.9], 8.65, 2.5, "medSilver"), slab([-376, -355.5], [403.35, 403.7], 8.3, 0.35, "medCream"), slab([-376, -355.5], [403.35, 403.55], 8.65, 2.5, "medSilver"),
  ...steps(371.5, 402.5, 12).map((w): Slab => slab([-355.72, -355.62], [w - 0.06, w + 0.06], 8.65, 2.5, "white")), ...steps(-357, -375, 7).map((u): Slab => slab([u - 0.06, u + 0.06], [403.58, 403.68], 8.65, 2.5, "white")),
];
const walkRamps: Massing["ramps"] = [
  { u: [-360.2, -355.2], w: [369.6, 404], y: [12.9, 11.2], tone: "recPole", canopyThickness: 0.16 },
  { u: [-376, -355.2], w: [400.6, 404], y: [12.9, 11.2], axis: "w", tone: "recPole", canopyThickness: 0.16 },
  ...steps(371, 402.8, 23).map((w) => ({ u: [-360.2, -355.18] as Span, w: [w - 0.04, w + 0.04] as Span, y: [12.96, 11.26] as Span, tone: "patio" as const, canopyThickness: 0.08 })),
];

// ---------------------------------------------------------------- Field house with its three towers
const FN: Span = [-324.5, -305.4], FNW: Span = [361.9, 376.3], FS: Span = [-349.9, -323.6], FSW: Span = [361.9, 379.3];
const NT: [Span, Span] = [[-319.2, -311.9], [357.9, 362.4]], ET: [Span, Span] = [[-323.7, -316.7], [376, 382.4]], ST: [Span, Span] = [[-355.2, -349.9], [366.7, 372.8]];
const PORTALS = [-346.4, -339.7, -333, -326.7];
const fieldVolumes: Volume[] = [
  brick(FN, FNW, 12.9), brick(FS, FSW, 12.9), brick([-324.8, -319.2], [358.8, 361.9], 12.9), brick(...NT, 16.9), brick(...ET, 13.6, { roofColor: "stripRoof" }), brick(...ST, 16.8, { roofColor: "stripRoof" }),
  brick([-355.2, -349.9], [361.5, 366.7], 12.8), brick([-361.4, -355], [365.2, 369.3], 12.8),
];
const GROUP = { columns: 6, trim: 0.14 };
const fieldWindows: FeatureWindow[] = [
  ...row("E", FSW[1], PORTALS.slice(2), 9.4, 1.9, 3.6, GROUP), ...row("E", FSW[1], [PORTALS[0]!, PORTALS[1]!, PORTALS[3]!], 4.9, 2.4, 3.5, { ...GROUP, transomFraction: 0.72, depth: 0.3 }),
  ...row("E", FNW[1], [-308.7], 9.3, 2.1, 2.9, GROUP), ...row("E", FNW[1], [-308.7], 5.4, 2.5, 2.9, GROUP), ...row("E", FNW[1], [-313.6], 10.4, 1, 2.6, { columns: 3, glazing: "pane" }), ...row("E", FNW[1], [-313.6], 6.8, 1, 2.6, { columns: 3, glazing: "pane" }),
  ...row("N", FN[1], [373, 365.2], 9.3, 2.1, 2.9, GROUP), ...row("N", FN[1], [373, 365.2], 5.4, 2.5, 2.9, GROUP),
  ...[9.4, 5.4, 1.5].flatMap((y) => [...row("W", FNW[0], [-308.6], y, 1.8, 3.2, { columns: 3, glazing: "sash" }), ...row("W", 358.8, [-322], y, 1.8, 3.2, { columns: 3, glazing: "sash" })]),
  ...row("E", ET[1][1], [-320.2], 13.9, 2, 2, { round: true, trimTone: STONE, columns: 3 }),
  ...row("W", NT[1][0], [-315.5], 13.7, 1.4, 1.4, { glazing: "pane", columns: 2 }),
];
const fieldBands: WallBand[] = [
  { path: [[-318.5, ET[1][1]], [-321.9, ET[1][1]]], y: [4.2], h: 6.8, glass: "dark", calm: 0.6, frame: "cream", pitch: 1.1, rails: [0.9, 2.9, 3.4, 5.4] },
  { path: [[-317.3, NT[1][0]], [-313.8, NT[1][0]]], y: [4.6], h: 6.4, glass: "dark", calm: 0.6, frame: "cream", pitch: 1.1, rails: [1.4, 3, 3.5, 5] },
];
const fieldSlabs: Slab[] = [
  ...rim(FN, FNW, 12.9, 13.3, "NW"), slab([-316.7, -305.4], [376, 376.35], 12.9, 0.4, STONE), slab([-349.9, -323.7], [379, 379.38], 12.9, 0.4, STONE), slab([-349.98, -349.6], [372.8, 379.38], 12.9, 0.4, STONE), slab([-323.9, -323.5], [361.9, 376], 12.9, 0.05, "recPole"),
  ...rim(...NT, 16.9, 17.25), ...rim(...ET, 13.6, 17.25), ...rim(...ST, 16.8, 17.25),
  ...[NT, ET].flatMap(([u, w]): Slab[] => [...ring(u, w, 12.1, 0.3, 0.16), ...ring(u, w, 12.4, 0.35, 0.3)]),
  ...PORTALS.flatMap((u): Slab[] => [ // stone portals: two jambs and a head
    ...[-2.35, 2.35].map((d): Slab => slab([u + d - 0.55, u + d + 0.55], [379.3, 379.6], 3.2, 5.6, STONE)), slab([u - 2.9, u + 2.9], [379.3, 379.6], 7.45, 1.4, STONE), slab([u - 3, u + 3], [379.3, 379.75], 8.85, 0.22, STONE),
  ]),
  ...[PORTALS[0]!, PORTALS[1]!, PORTALS[3]!].map((u): Slab => slab([u - 1.8, u + 1.8], [379.3, 379.55], 3.2, 1.6, STONE)),
  ...PORTALS.slice(0, 2).map((u): Slab => slab([u - 2, u + 2], [379.3, 379.36], 11.2, 0.25, STONE)),
  // Stone round the tall tower windows.
  ...[-317.5, -322.9].map((u): Slab => slab([u - 0.75, u + 0.75], [382.4, 382.62], 9.4, 2.7, STONE)), slab([-321.9, -318.5], [382.4, 382.62], 11.05, 1.05, STONE), slab([-321.9, -318.5], [382.42, 382.58], 7.1, 0.6, STONE),
  ...[-312.9, -318.2].map((u): Slab => slab([u - 0.7, u + 0.7], [357.7, 357.9], 9.4, 2.7, STONE)), slab([-317.4, -313.7], [357.7, 357.9], 11.05, 1.05, STONE), slab([-317.4, -313.7], [357.72, 357.9], 7.6, 0.5, STONE), slab([-319.3, -311.8], [357.75, 357.9], 4, 0.3, STONE),
  slab([-355.3, -355.15], [367.6, 371.9], 14.6, 0.3, STONE), slab([-355, -350.1], [372.75, 372.9], 13.6, 0.3, STONE),
  ...ring(FN, FNW, 4, 0.25, 0.06, STONE), ...unitOnRoof(-320.3, 378.4, 13.6, 1.6, 2, 1, 2), ...unitOnRoof(-345.8, 369.6, 12.9, 1.4, 2.6, 1, 2),
  ...[[-340, 364], [-346.3, 364.3]].map(([u, w]): Slab => unit(u!, w!, 12.9, 1.9, 1.9, 0.35, "patio")), ...steps(-329, -341, 3).map((u): Slab => slab([u - 1.9, u + 1.9], [361.9, 362.5], 12.9, 0.5, "patio")),
  ...[-329.9, -336.3].map((u): Slab => unit(u, 379.45, 6.6, 0.3, 0.3, 0.5, "white")), ...[-317.2, -323.2].map((u): Slab => unit(u, 382.55, 6.4, 0.3, 0.3, 0.5, "white")),
];

// ---------------------------------------------------------------- Site
const goal = (u: number, w: number, width: number, back: number): FittedBeam[] => { // back: which way the net leans, in metres of u
  const g = 3, c = 2.2, a = w - width / 2, b = w + width / 2;
  const bar = (p: [number, number, number], q: [number, number, number]): FittedBeam => ({ from: p, to: q, width: 0.12, depth: 0.12, tone: "white" });
  return [bar([u, a, g], [u, a, g + c]), bar([u, b, g], [u, b, g + c]), bar([u, a, g + c], [u, b, g + c]), bar([u, a, g + c], [u + back, a, g]), bar([u, b, g + c], [u + back, b, g]), bar([u + back, a, g], [u + back, b, g])];
};
const paint = (points: Plan, tone: SlabTone, layer: number): GroundPaint => ({ points: clockwise(points), tone, layer, ...(layer === 0 ? { paved: true as const } : {}) });
const rect = ([u0, u1]: Span, [w0, w1]: Span): Plan => [[u0, w0], [u0, w1], [u1, w1], [u1, w0]];
const stalls = (us: readonly number[], w: Span, tone: SlabTone = "recLine"): GroundPaint[] => us.map((u) => paint(rect([u - 0.06, u + 0.06], w), tone, 1));
const pyramidTent = (u: number, w: number, half: number, eave: number, rise: number, foot: number, tone: "white" | "medSilver"): { spire: Spire; edge: Volume; slabs: Slab[] } => ({
  edge: box([u - half, u + half], [w - half, w + half], eave, { y0: eave - 0.25, solidWall: tone, roofColor: tone === "white" ? "stadiumWhite" : "membrane" }), // a volume, so the roof is still there from far off
  spire: { u, w, y: eave, half, h: rise, tone },
  slabs: [-1, 1].flatMap((a) => [-1, 1].map((b): Slab => unit(u + a * (half - 0.2), w + b * (half - 0.2), foot - 1, 0.14, 0.14, eave - foot + 0.8, tone))),
});
const tents = [pyramidTent(-364.6, 409.2, 4.6, 6.1, 1.7, 3.8, "white"), pyramidTent(-362.6, 421.1, 3.05, 5.6, 1.3, 3.6, "medSilver"), pyramidTent(-401.2, 341.9, 4.6, 6, 1.6, 3.6, "white")];
/** Seams up the four hips of each roof. */
const tentRibs: FittedBeam[] = tents.flatMap(({ spire: { u, w, y, half, h } }) => [-1, 1].flatMap((a) => [-1, 1].map((b): FittedBeam => ({ from: [u + a * half, w + b * half, y], to: [u, w, y + h], width: 0.1, depth: 0.06, tone: "recPole" }))));
const DRIVE_EDGE: Plan = [[-344.8, 471.4], [-356.5, 471.8], [-361, 473.2], [-364.6, 476], [-366.4, 480], [-366.8, 498]];
const LOT_WEST = 456.2, LOT_MID = 473.4, LOT_EAST = 505.3;
const lot: GroundPaint[] = [
  paint([[-329.8, LOT_WEST], [-289.8, LOT_WEST], [-289.8, LOT_MID], [-270.5, LOT_MID], [-270.5, LOT_EAST], [-354, LOT_EAST], [-366, LOT_EAST - 5], [-366.6, 480], [-364.7, 476.2], [-361.1, 473.4], [-356.5, 472], [-344.6, 471.6], [-343.6, 456], [-333, 451.6], [-329.9, 451.8]], ASPHALT, 0),
  // Basketball court and the tarmac beside the field.
  paint([[-334.8, 427.6], [-334.8, 446.8], [-332.4, 450.6], [-333, 451.6], [-343.6, 456], [-346.6, 450.4], [-346.6, 429.3], [-353.7, 428.4], [-353.7, 416.8], [-341.4, 427.4]], ASPHALT, 0),
  ...stalls(steps(-292.4, -325.2, 13), [456.4, 461.2]), ...stalls(steps(-292.4, -314.4, 9), [467.6, 472.6]), ...stalls(steps(-296, -347.4, 20), [482, 492.4]), ...stalls(steps(-302.6, -350.5, 18), [499.6, 504.6]),
  paint(rect([-347.4, -296], [487.1, 487.25]), "recLine", 1), ...[482, 473.4].map((w) => paint(rect([-347.4, -289.5], [w - 0.1, w + 0.1]), "recYellow", 1)),
  ...[[-321, -327.1], [-336.4, -340.3]].map(([a, b]) => paint(rect([b!, a!], [473.6, 476.1]), "pergolaYellow", 1)),
  ...[458, 461, 465.4, 468].map((w) => paint(rect([-334.4, -330], [w - 0.06, w + 0.06]), "recLine", 1)), ...[453, 456, 459, 462.8, 465.8].map((w) => paint(rect([-346, -341.4], [w - 0.06, w + 0.06]), "recLine", 1)),
  ...arc(-336.6, 443.2, 4, 100, 260, 8).slice(1).map((p, i, all) => paint([i ? all[i - 1]! : [-336.9, 439.3], p, [p[0] + 0.12, p[1]], [(i ? all[i - 1]![0] : -336.9) + 0.12, i ? all[i - 1]![1] : 439.3]], "recLine", 1)),
];
// The practice field runs from the court to the fence and the north trees. The map has two bare pitches in it, which are grass here.
const FIELD: Plan = [[-324, 383.6], [-347, 383.6], [-352.6, 405], [-352.6, 415.6], [-341, 427], [-334.4, 427.2], [-334.4, 447], [-332, 451], [-329.6, 453.6], [-289, 453.8], [-285.2, 441.2], [-281, 439.2], [-257.6, 440], [-257.6, 386], [-249, 386], [-249, 329], [-255.2, 329], [-255.2, 359], [-304.6, 359], [-304.6, 377], [-312, 384]];
/** Parked cars in the school lot: body, cabin and a dark line of tires. */
const parked: Slab[] = ([[-298.8, 459, "white"], [-301.5, 459, "slate"], [-306.9, 459, "white"], [-312.4, 459, "cupRed"], [-317.8, 459, "medSilver"], [-320.5, 459, "slate"], [-311, 470, "white"], [-303, 470, "recPole"], [-306, 484.6, "medSilver"], [-314.1, 484.6, "slate"], [-327.6, 489.8, "white"], [-333, 489.8, "stripBlue"], [-338.4, 484.6, "white"], [-343.8, 489.8, "slate"], [-318, 502.2, "white"], [-329.5, 502.2, "recPole"]] as const).flatMap(([u, w, tone]): Slab[] => [
  { u: [u - 0.8, u + 0.8], w: [w - 1.7, w + 1.7], onGround: true, h: 0.4, tone: "iron" }, { u: [u - 0.92, u + 0.92], w: [w - 2.2, w + 2.2], onGround: true, h: 0.62, rise: 0.32, tone },
  { u: [u - 0.8, u + 0.8], w: [w - 1.1, w + 1.4], onGround: true, h: 0.5, rise: 0.94, tone: "towerGlass" }, { u: [u - 0.74, u + 0.74], w: [w - 0.8, w + 1.1], onGround: true, h: 0.05, rise: 1.44, tone },
]);
const northCourt: GroundPaint[] = [
  paint([[-324.6, 328.3], [-324.6, 358], [-255.4, 358], [-255.4, 328.8]], ASPHALT, 0), paint([[-324.4, 328.4], [-324.4, 357.6], [-305.6, 357.6], [-305.6, 328.4]], "patio", 1),
  ...stalls(steps(-259, -302, 17), [329.4, 333.6], "recYellow"), ...stalls(steps(-263.5, -304, 16), [339.2, 344.6], "recYellow"), ...stalls(steps(-264, -302, 15), [353, 357.8], "recYellow"), paint(rect([-304.4, -263.5], [341.85, 342]), "recYellow", 2),
];
const PLAY: Plan = [[-257.4, 441], [-257.4, 470], [-262, 474.3], [-289, 474], [-288, 455.6], [-285, 441.6], [-281, 440.4]];
const TOWERS: [number, number, number][] = [[-275.2, 444.7, 6.2], [-282.8, 444.7, 5.6], [-283.1, 453, 5.2]];
const playground: { paint: GroundPaint[]; slabs: Slab[]; tubes: Tube[]; beams: FittedBeam[] } = {
  paint: [paint(PLAY, "recTurf", 0), paint([[-257.8, 440.3], [-281, 439.5], [-286.2, 441.4], [-288.6, 455], [-287, 456], [-284.8, 442.6], [-280.8, 441], [-257.8, 441.8]], "terracotta", 1),
    paint([[-287.8, 455], [-282, 457.6], [-272, 460.4], [-265, 463.2], [-265.6, 464.2], [-272.4, 461.6], [-282.4, 458.8], [-288, 456.4]], "terracotta", 1)],
  slabs: [
    ...TOWERS.flatMap(([u, w, top]): Slab[] => [unit(u, w, top - 2.4, 2.6, 2.6, 0.2, "courtBlue", 45), unit(u, w, top - 4.2, 2.4, 2.4, 0.2, "courtBlue", 45), unit(u, w, top - 2.2, 2.5, 0.12, 1, "stripBlue", 45), unit(u, w, top - 2.2, 0.12, 2.5, 1, "stripBlue", 45)]),
    slab([-281.6, -276.4], [444.1, 445.3], 3.2, 0.12, "slate"), slab([-283.6, -282.5], [446, 451.7], 2.9, 0.12, "slate"),
    unit(-272.2, 448.3, 1.4, 1.6, 1.6, 1.8, "stripBlue", 30),
  ],
  tubes: [
    ...TOWERS.flatMap(([u, w, top]): Tube[] => [[-1.2, -1.2], [-1.2, 1.2], [1.2, -1.2], [1.2, 1.2]].map(([a, b]): Tube => ({ from: [u + a!, w + b!, 1], to: [u + a! * 0.8, w + b! * 0.8, top], radius: 0.1, tone: "courtBlue" }))),
    ...TOWERS.map(([u, w, top]): Tube => ({ from: [u, w, top], to: [u, w, top + 0.9], radius: 1.5, endRadius: 0.15, tone: "sky" })),
    // Slides: straight tubes and two bent ones.
    { from: [-276, 445.8, 3.8], to: [-277.4, 448.6, 1.9], radius: 0.42, tone: "sky" }, { from: [-283.4, 443.6, 3.2], to: [-285.2, 443.4, 2.6], radius: 0.45, tone: "sky" }, { from: [-285.2, 443.4, 2.6], to: [-286, 446.4, 1.8], radius: 0.45, tone: "sky" },
    { from: [-282, 454, 3], to: [-283.6, 455.2, 2.5], radius: 0.45, tone: "sky" }, { from: [-283.6, 455.2, 2.5], to: [-286, 454.2, 1.8], radius: 0.45, tone: "sky" },
  ],
  beams: [
    // Swing frame on the east side.
    { from: [-272, 467.4, 4.2], to: [-287, 469.6, 4.2], width: 0.12, depth: 0.12, tone: "sky" },
    ...[[-272, 467.4], [-279.5, 468.5], [-287, 469.6]].flatMap(([u, w]): FittedBeam[] => [-1, 1].map((s): FittedBeam => ({ from: [u!, w!, 4.2], to: [u!, w! + 1.2 * s, 1.6], width: 0.1, depth: 0.1, tone: "sky" }))),
    ...[-274, -276.5, -281.5, -284.5].flatMap((u): FittedBeam[] => [-0.25, 0.25].map((d): FittedBeam => ({ from: [u + d, 467.4 + (-272 - u) * 0.147, 4.2], to: [u + d, 467.4 + (-272 - u) * 0.147, 2.3], width: 0.04, depth: 0.04, tone: "iron" }))),
  ],
};
const hoop = (w: number): Slab[] => [unit(-334, w, 2.4, 0.16, 0.16, 4, "iron"), unit(-334.6, w, 6, 1.2, 0.1, 0.1, "iron"), unit(-335.2, w, 5.8, 0.08, 1.7, 1.1, "white"), unit(-335.5, w, 5.95, 0.5, 0.5, 0.06, "terracotta")];

// Planted islands where the lidar has trees in the school lot, and the beds in the plaza and the court.
const ISLANDS: [Span, Span][] = [[[-331.8, -328.8], [466.5, 473]], [[-349, -345.4], [456.4, 460]], [[-348, -345.2], [468.4, 471.4]], [[-359.5, -355.5], [485.4, 489.5]], [[-291.6, -288.7], [482.5, 493]]];
const BEDS: [Span, Span][] = [[[-351.3, -348.8], [449.4, 454.4]], [[-373.2, -370], [422.4, 427.2]]];
const PLAZA: Plan = [[-374.1, 463.6], [-367.9, 463.4], [-367.9, 461.8], [-362, 461.8], [-362, 449.2], [-351, 449.2], [-346.8, 449.6], [-345.6, 455.4], [-344.8, 471.4], [-356.5, 471.8], [-361, 473.2], [-364.6, 476], [-366.4, 480], [-366.8, 498], [-371.2, 498], [-371.2, 494.4], [-369.4, 494.4], [-369.4, 485.6], [-373.2, 485.6], [-373.2, 478.6], [-377.4, 478.4], [-377.4, 467]];
const TERRACE_Y = 3.95;
const PATIO: Plan = arc(-336.1, 367.7, 15.8, 48, 132, 8); // curved patio at the field house doors
const siteSlabs: Slab[] = [
  ...tents.flatMap((t) => t.slabs), ...hoop(434.5), ...hoop(443.2), ...playground.slabs,
  // Corner terrace on 21st: a brick wall with a stone cap round the tent.
  slab([-407.9, -393], [336.2, 336.6], -0.6, 4.6, WALL), slab([-407.95, -393], [336.1, 336.7], 4, 0.14, STONE), slab([-407.9, -407.5], [336.2, 352.1], -0.6, 4.6, WALL), slab([-408, -407.4], [336.1, 352.1], 4, 0.14, STONE),
  // Low walls in front of the parking level, bus shelter and bin on 21st.
  slab([-384.6, -330], [333, 333.25], -0.8, 1.35, "patio"), slab([-393, -384.6], [333.6, 333.9], -0.4, 1.7, WALL), slab([-393, -384.6], [333.5, 334], 1.3, 0.12, STONE),
  ...[-387, -391].flatMap((u): Slab[] => [unit(u, 329.7, 0.4, 0.1, 0.1, 2.5, "recPole"), unit(u, 331.3, 0.4, 0.1, 0.1, 2.5, "recPole")]), slab([-391.3, -386.7], [329.4, 331.6], 2.9, 0.12, "recPole"), slab([-391, -387], [329.9, 331.1], 3.02, 0.2, "sky"),
  slab([-391, -387], [331.28, 331.34], 0.9, 1.9, "towerGlass"), slab([-390, -388], [330.7, 331.1], 1.1, 0.08, "recPole"), unit(-392.6, 330.8, 0.4, 0.7, 0.7, 1.1, "slate"),
  // Corner planter and steps at Edgehill and 21st.
  ...kerb(arc(-407.6, 336.4, 5.6, 175, 275, 8), 0.75, 0.35, WALL), ...kerb(arc(-407.6, 336.4, 5.6, 175, 275, 8), 0.85, 0.2, STONE),
  // Rear plaza: a walled stair down along the wing, planters and the kerb of the drop off.
  slab([-354.6, -354.3], [450.9, 459.4], 3, 1.95, STONE), slab([-351.8, -351.5], [450.9, 459.4], 3, 1.95, STONE), slab([-354.6, -351.5], [450.6, 450.9], 3, 1.95, STONE),
  ...steps(451.2, 459, 21).map((w, i): Slab => slab([-354.3, -351.8], [w - 0.19, w + 0.19], 3.2, 0.72 + i * 0.012, i % 2 ? "patio" : "slate")),
  ...line([[-356.6, 467.2], [-356.4, 469.6], [-362.2, 471.9], [-362.3, 469.2], [-356.6, 467.2]], 3, 1.55, 0.35, STONE), ...[[-355.6, 455.6, 0.9, 6.4], [-373, 465.4, 3, 4.2], [-372.6, 472.4, 2.6, 4.6]].map(([u, w, a, b]): Slab => unit(u!, w!, 3.4, a!, b!, 1.25, "mulch")),
  ...[[-371.4, 465.4, 0.25, 4.6], [-371.2, 472.4, 0.25, 5]].map(([u, w, a, b]): Slab => unit(u!, w!, 3.4, a!, b!, 1.35, STONE)), ...kerb(DRIVE_EDGE, 0.14, 0.2, STONE),
  // Field patio kerb, areaway walls and the utility box by the field house.
  ...kerb(PATIO, 0.35, 0.3, STONE),
  slab([-317, -316.75], [382.4, 385], 2, 1.6, STONE), slab([-313.6, -313.35], [376.4, 383], 2, 1.5, STONE), slab([-316.8, -313.4], [382.8, 383.05], 2, 1.5, STONE), unit(-308.2, 377.5, 2, 3, 1.6, 1.8, "umbrellaGreen"),
  ...[350.4, 352.7, 355].map((w): Slab => ({ u: [-258.2, -256.6], w: [w, w + 1.9], onGround: true, h: 1.4, tone: "slate" })), // dumpsters at the north end of the lot
  // Retaining wall between the north court and the field.
  slab([-305, -255.4], [358.2, 358.7], -1, 3.3, "limestone"),
  // Front lawn: two benches, two bins and the flagpole.
  ...[[-403.6, 412.9, 25], [-402.6, 455, 8], [-401.2, 462, 8]].flatMap(([u, w, turn]): Slab[] => [unit(u!, w!, 6.6, 0.5, 1.8, 0.07, "deck", turn), unit(u! + 0.28, w!, 6.72, 0.06, 1.8, 0.4, "deck", turn), unit(u!, w!, 5.9, 0.35, 0.1, 0.7, "iron", turn)]), ...[433.9, 443.7].map((w): Slab => unit(-398.6, w, 5.9, 0.55, 0.55, 1.1, "iron")),
  // Rounded rock beds beside the court path.
  ...[[403.8, 409], [411.2, 415.8]].flatMap(([a, b]): Slab[] => [{ u: [-355.2, -353.6], w: [a!, b!], onGround: true, h: 0.12, tone: "cobble" }]),
];
const siteTubes: Tube[] = [
  ...playground.tubes, { from: [-404.6, 465.6, 5.4], to: [-404.6, 465.6, 14], radius: 0.07, endRadius: 0.04, tone: "recPole" },
  ...[[-339, 466.2], [-356, 473.4]].map(([u, w]): Tube => ({ from: [u!, w!, 3], to: [u!, w!, 8.6], radius: 0.07, tone: "iron" })), // lot lights
];
const flag: Slab[] = [slab([-404.62, -404.58], [465.7, 467.5], 12.7, 1.1, "cupRed"), slab([-404.63, -404.57], [465.7, 466.45], 13.2, 0.6, "courtBlue")];
const siteFences: Fence[] = [
  ...frontRails,
  { points: [[-393.2, 336.4], [-407.7, 336.4], [-407.7, 351.9]], y: 4.14, height: 1.15, pitch: 0.3 }, // iron rail on the terrace wall
  { points: [[-288.4, 474.2], [-288.4, 454], [-329, 453.9]], height: 1.7, pitch: 0.6 }, // between the lot and the field
  { points: [[-351.65, 450.9], [-351.65, 459.4]], y: 4.95, height: 0.95, pitch: 0.4 }, { points: [[-354.45, 450.9], [-354.45, 459.4]], y: 4.95, height: 0.95, pitch: 0.4 },
];
const siteStairs: Stair[] = [
  { u: -395.8, w: 406.9, axis: "w", flip: true, turn: 32, width: 2.7, y0: 4.45, rise: 1.65, landing: 0.4, risers: 10, light: true, rails: true, bare: true }, // down to the west court
  { u: -351.4, w: 465.4, width: 6, y0: 3.45, rise: 0.6, landing: 0.3, risers: 4, light: true, rails: true, bare: true },
  { u: -408.6, w: 334.2, turn: 45, flip: true, width: 2.8, y0: 1.5, rise: 0.75, landing: 0.4, risers: 5, light: true, bare: true },
];
const sitePavements: Pavement[] = [
  ...[...ISLANDS, ...BEDS].map(([u, w]): Pavement => ({ points: clockwise(rect(u, w)), tone: "mulch" })),
  { points: clockwise(PLAZA), tone: "patio" }, { points: clockwise([[-375.6, 404.2], [-374, 411], [-374, 428.4], [-353.8, 428.4], [-353.8, 403.9], [-356, 404.2]]), tone: "patio" },
  { points: clockwise(rect([-403.5, -398.7], [433.4, 444.7])), tone: "patio" }, { points: clockwise([[-389, 401.8], [-389, 404.4], [-395, 404.4], [-398.4, 403.7], [-397.4, 401.8]]), tone: "patio" },
  { points: clockwise(PATIO), tone: "patio" },
  { points: clockwise(rect([-407.5, -393], [336.6, 352.1])), tone: "patio", y: TERRACE_Y, foundation: true },
];
// Clipped hedges along Edgehill, round shrubs at the front, beds at the terrace and the row beside 19th Avenue.
const shrubs: NonNullable<Massing["shrubs"]> = [
  ...[[410.4, 436], [441.8, 465.8]].flatMap(([a, b]) => steps(a!, b!, 27).flatMap((w) => [-413.9, -415].map((u) => ({ u, w, size: [1.55, 1.25, 1.5] as [number, number, number] })))),
  ...[414.6, 417.4, 420.2, 423.4, 429.2, 431.4, 443.9, 445.3, 446.7, 448.1, 449.6].map((w) => ({ u: -397.3, w, size: [1.2, 1, 1.2] as [number, number, number] })), ...steps(452.5, 463, 6).map((w) => ({ u: -395.5, w, size: [2, 1.2, 1.7] as [number, number, number] })),
  ...steps(-298, -340, 9).map((u) => ({ u, w: 506.6, size: [2, 1.7, 2] as [number, number, number] })), ...[[-409.6, 333.6], [-412, 337.6]].map(([u, w]) => ({ u: u!, w: w!, size: [2, 1.9, 2] as [number, number, number] })),
];
const doors: FittedDoor[] = [
  { name: "main", u: MU[0], w: AXIS, flip: true, y: FLOOR, width: 1.75, height: 3.6, arch: 0.85, paint: "black" },
  { name: "rear", u: -365.7, w: 461.6, axis: "w", y: 4.2, width: 2.2, height: 2.8, glazed: true, storefront: true },
  { name: "gym", u: XU[0], w: 355.4, flip: true, y: 3.95, width: 1.1, height: 2.3 },
  { name: "field", u: PORTALS[2]!, w: 379.3, axis: "w", y: 4.2, width: 2.6, height: 2.7, glazed: true, storefront: "ivory" },
];

export const UNIVERSITY_SCHOOL: Massing = {
  grid: GRID, baseH: 0, modeledWindows: true,
  volumes: [...mainVolumes, ...wingVolumes, ...pavilionVolumes, ...eastVolumes, ...westVolumes, ...fieldVolumes, ...tents.map((t) => t.edge)],
  featureWindows: [...mainWindows, ...wingWindows, ...eastWindows, ...westWindows, ...fieldWindows],
  wallBands: [...pavilionBands, ...eastBands, ...westBands, ...fieldBands],
  slabs: [...portico.slabs, ...frontSteps, ...mainSlabs, ...wingSlabs, ...pavilionSlabs, ...eastSlabs, ...westSlabs, ...walkSlabs, ...fieldSlabs, ...siteSlabs, ...parked, ...flag],
  tubes: [...portico.tubes, ...medallions, ...eastTubes, ...siteTubes],
  ramps: walkRamps, spires: [...westSpires, ...tents.map((t) => t.spire)], doors, stairs: siteStairs, pavements: sitePavements,
  fences: [...siteFences, { points: [[-395.35, 428.4], [-395.35, 449.2]], y: 17.05, height: 0.7, pitch: 0.28, tone: STONE }],
  groundPaint: [...ISLANDS.flatMap(([u, w]) => [paint(rect([u[0] - 0.2, u[1] + 0.2], [w[0] - 0.2, w[1] + 0.2]), "patio", 2), paint(rect(u, w), "mulch", 3)]), { points: clockwise(FIELD), tone: "hawkTurf", layer: 0, lawn: true }, ...lot, ...northCourt, ...playground.paint],
  beams: [...tentRibs, ...playground.beams, ...goal(-316, 411, 8, 3.8), ...goal(-330.6, 435.2, 7.6, 3.8), ...goal(-295, 438, 8, 2.6), ...goal(-277.6, 414.6, 6.6, 1.8)],
  shrubs,
  signs: [
    { u: -395.56, w: AXIS, y0: 15.55, width: 9, height: 0.62, flip: true, text: "UNIVERSITY SCHOOL", bg: "#d9d1bf", fg: "#5d564a", fontScale: 1 },
    { u: -413.82, w: 489, y0: 15.15, width: 4.6, height: 0.7, flip: true, text: "GORDON WING", bg: "#d9d1bf", fg: "#5d564a", fontScale: 1 },
  ],
};

// ================================================================ Tibbot Art Center
const DECK = 3.4, TOP = 15.2;
/** Outside line from the north west corner down 21st, round the bend to the south front. */
const WEST_WALL: Plan = [[-325, 334], [-350, 334.1], [-371.4, 334.5], [-379.1, 334.8], [-384.3, 335.3], [-389.4, 336.15], [-392.6, 337.1]];
const TIBBOT_PLAN: Plan = clockwise([...WEST_WALL, [-392.6, 349], [-380.6, 349], [-380.6, 358.4], [-362, 358.4], [-362, 364.3], [-354.2, 364.3], [-354.2, 361.8], [-324.8, 361.8]]);
const ringOf = (plan: Plan): Plan => [...plan, plan[0]!];
const westAt = (u: number): { w: number; turn: number } => {
  const i = Math.max(1, WEST_WALL.findIndex(([v]) => v <= u)), [a, b] = WEST_WALL[i - 1]!, [c, d] = WEST_WALL[i]!;
  return { w: b + (d - b) * (u - a) / (c - a), turn: Math.atan2(d - b, c - a) * 180 / Math.PI + 180 };
};
const PANE = { columns: 1, transomFraction: [],  trimTone: "garlandBronze" as const, trim: 0.09, depth: 0.22 };
const westWindow = (u: number, y: number): FeatureWindow => { const { w, turn } = westAt(u); return { ...row("W", w, [u], y, 2.35, 2.2, PANE)[0]!, turn }; };
const tibbotWindows: FeatureWindow[] = [
  ...[-391, -388, -383.7, -378, -374.2].map((u) => westWindow(u, 9.05)), ...[-391, -388, -383.7, -378, -370.4, -359.7, -356.4].map((u) => westWindow(u, 4.6)),
  ...row("S", -392.6, [340, 343.6], 9.05, 2.35, 2.3, PANE), ...row("S", -392.6, [340, 343.6], 4.6, 2.35, 2.3, PANE),
  ...row("N", -324.9, [355.8, 340.6, 337.6], 7.15, 2.1, 1.7, { ...PANE, trimTone: "patio" }),
];
const BAND = 0.1;
const tibbotSlabs: Slab[] = [
  // Tan stone courses in the brick, and the dark metal roof edge.
  ...line(ringOf(TIBBOT_PLAN), DECK, 1.95, BAND, "catWingRoof"), ...line(ringOf(TIBBOT_PLAN), 6.98, 0.24, BAND, "catWingRoof"), ...line(ringOf(TIBBOT_PLAN), 8.6, 0.34, BAND, "catWingRoof"), ...line(ringOf(TIBBOT_PLAN), 11.42, 0.5, BAND, "catWingRoof"),
  ...line(ringOf(TIBBOT_PLAN), 14.55, TOP - 14.55, 0.3, "slate"), ...line(ringOf(TIBBOT_PLAN), DECK - 0.12, 0.14, 0.5, "slate"),
  // White sills under the west and south windows.
  ...tibbotWindows.filter((w) => w.y !== 7.15).map((w): Slab => {
    const west = w.axis === "w";
    return { ...unit(west ? w.u : w.u - 0.14, west ? w.w - 0.14 : w.w, w.y + 0.02, west ? 2.2 : 0.16, west ? 0.16 : 2.3, 0.16, "white"), turn: west ? (w.turn ?? 180) - 180 : 0 };
  }),
  // Open parking level: white columns, a dark back wall and the cars.
  ...[-386.5, -379.8, -373, -366.3, -359.5, -352.7, -346, -339.2, -332.4].map((u): Slab => unit(u, westAt(u).w + 0.5, -0.8, 0.42, 0.42, DECK + 0.8, "white")),
  ...[334.6, 340.8, 348.6, 355.6].map((w): Slab => unit(-325.5, w, -0.8, 0.42, 0.42, DECK + 0.8, "white")), unit(-392.2, 337.6, -0.6, 0.6, 0.6, DECK + 0.6, "towerConcrete"),
  ...([[-330.5, "white"], [-335.4, "slate"], [-342.6, "recPole"], [-349, "white"], [-355.8, "medSilver"], [-362.6, "stripBlue"], [-369.4, "white"], [-376, "recPole"], [-382.8, "slate"]] as const).flatMap(([u, tone]): Slab[] => [
    unit(u, 337.6, 0.45, 1.85, 4.3, 0.75, tone), unit(u, 337.9, 1.2, 1.65, 2.3, 0.55, "towerGlass"), unit(u - 0.6, 335.7, 0.1, 0.25, 0.65, 0.6, "iron"), unit(u + 0.6, 335.7, 0.1, 0.25, 0.65, 0.6, "iron"),
  ]),
  // Roof: sixteen domes, the big air handler, smaller units, hatches and the raised light over the white notch.
  ...[-329, -336.7, -344.3, -352].flatMap((u) => [339.6, 345.3, 350.8, 356.3].map((w): Slab => unit(u, w, 14.6, 1.3, 1.3, 0.35, "slate"))),
  ...unitOnRoof(-359, 353.3, 14.6, 3.2, 9, 2.9, 4), ...unitOnRoof(-334.4, 347, 14.6, 3.4, 2.4, 2, 2), ...unitOnRoof(-346.8, 347.5, 14.6, 3.3, 2.2, 2, 2), ...unitOnRoof(-371.4, 341.7, 14.6, 2, 2.6, 1.3, 2),
  unit(-353.5, 342.5, 14.6, 2, 1.9, 0.7, "patio"), unit(-353.5, 353.5, 14.6, 2, 1.9, 0.7, "patio"), unit(-358.5, 361.8, 14.6, 1, 1, 0.5, "patio"), unit(-370.6, 337.7, 14.6, 5, 1, 0.9, "recPole"), unit(-368.6, 336.4, 14.6, 1, 2, 0.6, "recPole"),
  unit(-364.6, 341.3, 14.6, 0.9, 0.9, 1, "recPole"), unit(-365.5, 344.4, 14.6, 1, 1, 0.8, "patio"), unit(-371.4, 347.8, 14.6, 0.9, 1.8, 0.9, "recPole"), unit(-375.5, 345.6, 14.6, 0.6, 0.8, 0.5, "patio"),
  ...line([[-356.5, 334.6], [-356.5, 361.6]], 14.6, 0.08, 0.35, "slate"), ...rim([-392.4, -380.6], [349, 358.3], 13, 13.35, "SE"),
  slab([-333.6, -324.9], [330.7, 334], 8.6, 0.2, STONE),
];
const TIBBOT: Massing = {
  grid: GRID, baseH: 0, modeledWindows: true,
  volumes: [
    planVolume(TIBBOT_PLAN, 14.6, { y0: DECK, ...BRICK, roofColor: "recBrown" }),
    brick([-392.4, -380.6], [349, 358.3], 13), box([-388.6, -383.3], [350.4, 355.6], 14.4, { y0: 13, solidWall: "stadiumWhite", roofColor: "stadiumWhite" }),
    box([-392.2, -331.5], [341.2, 361.6], DECK + 0.05, { solidWall: "garlandInside" }), brick([-392.5, -324.9], [357.6, 361.7], DECK + 0.05),
    brick([-333.5, -325], [330.8, 333.9], 8.6), // exit stair at the north west corner
  ],
  featureWindows: tibbotWindows,
  slabs: tibbotSlabs,
  tubes: [{ from: [-341, 341.1, 2.6], to: [-385, 341.1, 2.6], radius: 0.12, tone: "white" }],
  groundPaint: [paint([[-324.9, 334.2], [-324.9, 357.4], [-331.4, 357.4], [-331.4, 341.1], [-392.2, 341.1], [-392.2, 337.4], [-384, 335.4], [-371, 334.6]], ASPHALT, 0)],
  doors: [
    { u: -378, w: 341.2, axis: "w", flip: true, y: 1.1, width: 1.4, height: 2.2, glazed: true },
    { u: -331.5, w: 345.4, y: 0.4, width: 1.1, height: 2.3 },
  ],
};

const base = { family: "F2", wall: "brick_mcn_plain", confidence: "medium", needsPhoto: false, parts: [] } as const;
export const UNIVERSITY_SCHOOL_SITES: Record<string, Override> = {
  "way/544413715": { ...base, parts: [], recipe: "university-school", levels: 4, massing: UNIVERSITY_SCHOOL },
  "way/544413714": { ...base, parts: [], recipe: "tibbot-art-center", levels: 3, massing: TIBBOT },
};
