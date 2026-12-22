import { onSurvey } from "./footprintShift";
import { randEast } from "./randEast";
import { randPatio } from "./randPatio";
import { randWing } from "./randWing";
import { randExterior } from "./randExterior";
import { randSouth } from "./randSouth";
import { sarrattExterior } from "./sarrattExterior";
import type { Massing, Slab, Stair, Volume } from "./buildingSpecs";

const flat = (u: Volume["u"], w: Volume["w"], eave: number, y0?: number): Volume =>
  ({ u, w, eave, roof: "flat", ...(y0 === undefined ? {} : { y0 }) });

// Broad panes separated by narrow brick piers behind the Fleming Yard seating deck.
// Owen Graduate School of Management (way/285022929), grid 96.5: +u east toward 21st Ave, +w south. The 96.5 grid runs along the
// OSM street and north edges (the lidar draft's 85.8 grid cuts them on the diagonal). Layout from the user's floor plans 1 to 4
// registered at 13 px/m (data/reference/owen/plans.md), heights from the 2022 USGS DSM above the footprint base (lowest OSM vertex,
// the north drive). Local grade: north drive 0, 21st Ave sidewalk 1 to 2.5, south terrace 3 to 5, court and old hall 5.
const OWEN_COURT: [number, number] = [255.7, 81.8]; // plan court centre, kept for the floor 4 curve (DSM matched)
// Court circle: fitted to the OSM inner ring (0.2 m residual, r 24.6). The plans register its centre about 4 m to the south east, but the
// Earth top view shows glass, roof band and brick wall concentric (glass radius 0.66 of the brick), and the plan stair bay and link sit on it.
const OWEN_RING_C: [number, number] = [252.15, 79.37];
const owenArc = (r0: number, r1: number, a0: number, a1: number, n: number, c = OWEN_COURT): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = (a0 + (a1 - a0) * t) * Math.PI / 180, r = r0 + (r1 - r0) * t;
    return [+(c[0] + r * Math.cos(a)).toFixed(2), +(c[1] + r * Math.sin(a)).toFixed(2)];
  });
const courtArc = (r0: number, r1: number, a0: number, a1: number, n: number) => owenArc(r0, r1, a0, a1, n, OWEN_RING_C);
const at = (r: number, deg: number) => courtArc(r, r, deg, deg, 1)[0]!;
// Outline volumes skip coping: it insets toward the centroid, which breaks on these concave rings.
// Court rings in degrees from +u toward +w (south): the glass runs from the link (-58) clockwise round the south to the west wing tip (169).
const OWEN_GLASS: [number, number][] = [...courtArc(15.5, 15.5, -58, 100, 28), ...courtArc(15.5, 19.7, 100, 169, 13).slice(1)];
const OWEN_BRICK_R = 24.6, OWEN_BRICK_A: [number, number] = [-28, 142.4];
const OWEN_HALL_PLAN: [number, number][] = [[220.5, 99.5], [220.5, 117], [286.5, 117], [286.5, 63], [266, 63], [260, 66.8],
  ...courtArc(OWEN_BRICK_R + 0.4, OWEN_BRICK_R + 0.4, ...OWEN_BRICK_A, 24), [226.5, 99.5]];
const OWEN_HALL_TURN = -36.6; // old hall long axis, from the plan corners (and the OSM ring)
// Old hall frame: a along the long axis (north east), b across it (+b toward the court), metres from the hall centre.
const owenHall = (a: number, b: number): [number, number] => {
  const t = OWEN_HALL_TURN * Math.PI / 180;
  return [+(247.35 + a * Math.cos(t) - b * Math.sin(t)).toFixed(2), +(64.55 + a * Math.sin(t) + b * Math.cos(t)).toFixed(2)];
};
// A box of size da x db centred at (a, b) in the hall frame, as a turned volume or slab range.
const hallBox = (a: number, b: number, da: number, db: number) => {
  const [u, w] = owenHall(a, b);
  return { u: [u - da / 2, u + da / 2] as [number, number], w: [w - db / 2, w + db / 2] as [number, number], turn: OWEN_HALL_TURN };
};
const owenVolume = (outline: [number, number][], eave: number, extra: Partial<Volume> = {}): Volume => ({
  u: [Math.min(...outline.map(p => p[0])), Math.max(...outline.map(p => p[0]))],
  w: [Math.min(...outline.map(p => p[1])), Math.max(...outline.map(p => p[1]))], outline, eave, roof: "flat", ...extra,
});
const OWEN_BULB: [number, number][] = [[265.7, 63], [265.7, 59.8], [279.5, 48.8], [281.2, 47.6], [283.2, 47.4], [285, 48.3],
  [286.1, 50], [286.4, 52], [286.4, 63]];
// Floor 4 only: straight street wing, then the concave glass wall sweeping south west toward the library (plan, nudged to the DSM edge).
const OWEN_TOP: [number, number][] = [[283.5, 66], [303.4, 66], [303.4, 117.4], [268.5, 117.4], ...owenArc(33.8, 29, 68.7, 16.4, 6)];
// Horizontal sunshade louvres around the south east glass box, y 11 to 18.2 over a full glass storey (Earth east, Street View 2025), standing about 1.2 m off the glass.
const owenLouvres: Slab[] = Array.from({ length: 13 }, (_, i) => 11 + i * 0.6).flatMap((y): Slab[] => [
  { u: [306.8, 307.6], w: [94, 119.6], y0: y, h: 0.1, tone: "white" },
  { u: [290.7, 307.6], w: [118.8, 119.6], y0: y, h: 0.1, tone: "white" },
]);
const owenPosts: Slab[] = [
  ...[94, 100.5, 107, 113.5, 119.4].map((w): Slab => ({ u: [307.35, 307.6], w: [w, w + 0.2], y0: 11, h: 7.4, tone: "white" })),
  ...[290.7, 296.4, 302, 307.4].map((u): Slab => ({ u: [u, u + 0.2], w: [119.35, 119.6], y0: 11, h: 7.4, tone: "white" })),
];
// Slatted sunshade canopy along the south edge of floor 4 (a dense grey grid, about 1 m slats over a 5.5 m depth, u2 and Street View 2025)
// and the thin projecting roof along the street.
const owenCanopy: Slab[] = [
  { u: [303.2, 306.6], w: [65, 119.8], y0: 24.2, h: 0.35, tone: "white" }, // ends 1 m past the top storey (12)
  ...[[117.2, 117.5], [119.1, 119.25], [120.8, 120.95], [122.4, 122.7]].map(([w0, w1]): Slab => ({ u: [268, 306.6], w: [w0!, w1!], y0: 24.2, h: 0.35, tone: "towerConcrete" })),
  ...Array.from({ length: 39 }, (_, i): Slab => ({ u: [268 + i, 268.22 + i], w: [117.5, 122.4], y0: 24.25, h: 0.25, tone: "towerConcrete" })),
];

// Court landscaping (u3, u5, u6): a tan aggregate path along the glass, a grass ring with small multi stem trees and black bollards, a
// round paved patio of tables off the stair bay, and two spoke paths across the grass. Court grade about 5 m above the north drive.
const OWEN_PATIO = at(5.5, 53.4); // pushed 5.5 m off the circle centre, away from the link and stair bay (u6: a grass strip between them)
const patioAt = (r: number, deg: number) => owenArc(r, r, deg, deg, 1, OWEN_PATIO)[0]!;
// The court is mostly tan aggregate (u5) with curved planting beds round the trees. Pavements have no holes, so each bed is bridged
// into the one outline from the outer arc: out along a radius, round the bed against the outline's direction, and back.
const OWEN_BEDS: readonly (readonly [number, number, number, number])[] = [[9.2, 12, -44, 10], [10.6, 12.4, 32, 54], [9.4, 12.2, 72, 96], [9.2, 12, 128, 170]];
const OWEN_COURT_PAVING: [number, number][] = [
  ...courtArc(15.2, 15.2, -55, OWEN_BEDS[0]![2], 6),
  ...OWEN_BEDS.flatMap(([r0, r1, a0, a1], i) => [
    ...courtArc(r1, r1, a0, a0, 1).slice(1), ...courtArc(r0, r0, a0, a1, 8), ...courtArc(r1, r1, a1, a0, 8), at(15.2, a0),
    ...courtArc(15.2, 15.2, a0, OWEN_BEDS[i + 1]?.[2] ?? 172, 8).slice(1)]),
  at(9, 215), at(7, 250), at(9, 285),
];
const owenBollards: Slab[] = [-40, -12, 12, 28, 62, 92, 112, 128, 158].map((deg): Slab => {
  const [u, w] = at(12.25, deg);
  return { u: [u - 0.08, u + 0.08], w: [w - 0.08, w + 0.08], h: 0.95, tone: "iron" };
});

const OWEN_TURRET = at(23.3, 15);
const owenTurretPosts: Slab[] = [[3, 1.25], [3, -1.25], [-3, 1.25], [-3, -1.25], [1.25, 3], [-1.25, 3], [1.25, -3], [-1.25, -3]].map(([x, y]): Slab => {
  const t = 15 * Math.PI / 180, u = OWEN_TURRET[0] + x! * Math.cos(t) - y! * Math.sin(t), w = OWEN_TURRET[1] + x! * Math.sin(t) + y! * Math.cos(t);
  return { u: [u - 0.17, u + 0.17], w: [w - 0.17, w + 0.17], turn: 15, y0: 13.2, h: 8.1, tone: "white" };
});
// X braces behind the glazed ground storey between the glass bay and the louvre box (u7): slab boxes cannot tilt, so each diagonal is a
// staircase of short white blocks just inside the glass.
const owenBraces: Slab[] = [280.7, 285.7].flatMap((u0) => Array.from({ length: 14 }, (_, i) => i).flatMap((i): Slab[] => [
  { u: [u0 + i * 5 / 14, u0 + (i + 1) * 5 / 14], w: [117.2, 117.35], y0: 4 + i * 5.3 / 14, h: 5.3 / 14 + 0.05, tone: "white" },
  { u: [u0 + 5 - (i + 1) * 5 / 14, u0 + 5 - i * 5 / 14], w: [117.2, 117.35], y0: 4 + i * 5.3 / 14, h: 5.3 / 14 + 0.05, tone: "white" },
]));
// Old hall entry (u1): five 0.17 m steps up to the porch arch, then a curved walk round the south west end of the hall whose edge steps
// down in short kerbs. Hall frame angles: -90 points north west out of the porch, 180 south west along the hall.
const hallArc = (r0: number, r1: number, a0: number, a1: number, n: number, c: [number, number] = [-5, -1]): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, r = r0 + (r1 - r0) * i / n;
    return owenHall(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a));
  });
const owenPorchSteps: Slab[] = Array.from({ length: 5 }, (_, i): Slab => {
  const depth = 0.35 * (5 - i); // each tread runs back to the porch face so the flight is solid
  return { ...hallBox(-4, -7.9 - depth / 2, 3, depth), y0: 4.8 + 0.17 * i, h: 0.17, tone: "stone", foundation: true };
});
const owenWalkKerbs: Slab[] = [-120, -150, -180, -210].map((deg): Slab => {
  const [u, w] = hallArc(10.3, 10.3, deg, deg, 1)[0]!;
  return { u: [u - 1.6, u + 1.6], w: [w - 0.18, w + 0.18], turn: deg + OWEN_HALL_TURN, h: 0.17, tone: "stone" };
});
const owenSteps = (u: [number, number], w: [number, number], h: number, n: number, extra: Partial<Slab>): Slab[] =>
  Array.from({ length: n }, (_, i): Slab => ({ u: [u[0] + (u[1] - u[0]) * i / n, u[0] + (u[1] - u[0]) * (i + 1) / n], w, h, ...extra }));

// North walk to the Law School (u8), in the old hall frame (a north east along the hall, b toward the court), metres above the base.
// Aggregate paving off the turnaround, then paired 3 m flights (a centre rail) on the OSM step lines: two flights at b -15.5, a landing
// round the big sycamore (survey Platanus at a 26.4, b -14.7), and one long flight at b -9.5 up to the hall grade. The landings and flights
// sit on terrain cuts in CONFIG.terrain.cuts (grid 59.9 is this frame shifted by 160.09, 199.3), so the terrain never pokes through.
const hallRing = (pts: [number, number][]): [number, number][] => pts.map(([a, b]) => owenHall(a, b));
const hallRect = (a0: number, a1: number, b0: number, b1: number) => hallRing([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);
const owenWalkFlights: Stair[] = ([[34.6, -15.5, 1, 0.64], [28, -15.5, 1.64, 0.8], [17.1, -9.5, 2.44, 2.16]] as const).flatMap(([a, b, y0, rise]) =>
  [b - 1.5, b + 1.5].map((bb): Stair => { const [u, w] = owenHall(a, bb); return { u, w, width: 3, turn: OWEN_HALL_TURN, y0, rise, light: true, bare: true, rails: true }; }));
// Raised brick planter terrace along the Law School wall, stepping up with the landings, stone cap and an iron railing on posts.
const owenLawPlanter: Slab[] = ([[37.5, 46, 1.9], [31.2, 37.5, 2.7], [23, 31.2, 3.5]] as const).flatMap(([a0, a1, top]): Slab[] => {
  const len = a1 - a0, am = (a0 + a1) / 2, gaps = Math.round(len / 2);
  return [
    { ...hallBox(am, -19.75, len, 0.5), y0: 0, h: top, tone: "brick", foundation: true },
    { ...hallBox(am, -21.45, len, 2.9), y0: 0, h: top - 0.1, tone: "mulch", foundation: true },
    { ...hallBox(am, -19.75, len, 0.7), y0: top, h: 0.12, tone: "stone" },
    { ...hallBox(am, -19.75, len, 0.05), y0: top + 1.05, h: 0.05, tone: "iron" },
    ...Array.from({ length: gaps + 1 }, (_, i): Slab => ({ ...hallBox(a0 + 0.1 + i * (len - 0.2) / gaps, -19.75, 0.06, 0.06), y0: top + 0.12, h: 0.95, tone: "iron" })),
  ];
});
// Turnaround: asphalt inside the OSM loop with a small round mulch island and a stone kerb (Earth top view, u8).
const OWEN_ISLAND: [number, number] = [287, 29.5];
const owenIslandKerb: Slab[] = Array.from({ length: 12 }, (_, i): Slab => {
  const [u, w] = owenArc(1.8, 1.8, i * 30, i * 30, 1, OWEN_ISLAND)[0]!;
  return { u: [u - 0.48, u + 0.48], w: [w - 0.1, w + 0.1], turn: i * 30 + 90, h: 0.18, tone: "stone" };
});

const OWEN: Massing = {
  grid: 96.5,
  baseH: 0, // brick and stone run to grade in the photos
  closedEaves: true, // soffits under the old hall gables, else sky shows between wall top and roof
  volumes: [
    // Management Hall: orange-red brick horseshoe with low slot windows, lidar roof 19.1 to 19.3.
    // Stacked so each band gets its own tile (Earth 2025, Street View 2021): larger dark windows low, a row of narrow slits, a top ribbon.
    owenVolume(OWEN_HALL_PLAN, 9, { facade: "brick_owen", blankFacade: "brick_owen_plain", floors: 1, bayWidth: 4, bands: [] }),
    owenVolume(OWEN_HALL_PLAN, 15.8, { y0: 9, facade: "brick_owen_slit", blankFacade: "brick_owen_plain", floors: 1, bayWidth: 2, bands: [] }),
    owenVolume(OWEN_HALL_PLAN, 19.3, { y0: 15.8, facade: "brick_owen_top", blankFacade: "brick_owen_plain", floors: 1, roofColor: "slate", bands: [] }),
    // Court (user photos u1, u3, u5, u6; Earth top view): two storeys of curtain glass with white mullions on the court circle (court grade 5),
    // continuing as a widening glazed curve to the west wing tip, under a stepped pale roof band that rises to the set-back brick wall (DSM 13 to 15).
    owenVolume([...OWEN_GLASS, [220.5, 91.8], [220.5, 99.5], [226.5, 99.5], ...courtArc(OWEN_BRICK_R, OWEN_BRICK_R, OWEN_BRICK_A[1], OWEN_BRICK_A[0], 26)],
      13.2, { facade: "glass_owen_white", floors: 3, bayWidth: 1.6, roofColor: "membrane", bands: [] }),
    ...([[16.8, 13.7, "membrane"], [18.4, 14.2, "membrane"], [20, 14.7, "slate"]] as const).map(([r, eave, roofColor]) =>
      owenVolume([...courtArc(r, r, -35, 138, 24), ...courtArc(OWEN_BRICK_R, OWEN_BRICK_R, 138, OWEN_BRICK_A[0], 24)], eave, { y0: 13.2, solidWall: "white", roofColor, bands: [] })),
    // Set-back orange brick court wall over the band: one row of square windows (brick_owen tile), its own ring so the outer walls keep theirs.
    owenVolume([...courtArc(OWEN_BRICK_R, OWEN_BRICK_R, ...OWEN_BRICK_A, 24), ...courtArc(OWEN_BRICK_R + 0.45, OWEN_BRICK_R + 0.45, OWEN_BRICK_A[1], OWEN_BRICK_A[0], 24)],
      19.3, { y0: 13, facade: "brick_owen", blankFacade: "brick_owen_plain", floors: 1, bayWidth: 3.1, roofColor: "terracotta", bands: [] }), // orange coping (u1, u3)
    // White gridded octagon turret on the east side of the arc, rising above the brick wall, a solid white top storey and a small white
    // roof box (u1, u3, u6). Its white corner posts are slabs.
    { u: [OWEN_TURRET[0] - 3, OWEN_TURRET[0] + 3], w: [OWEN_TURRET[1] - 3, OWEN_TURRET[1] + 3], turn: 15, chamfer: 1.75, y0: 13.2, eave: 21.3,
      roof: "flat", facade: "glass_owen_white", floors: 2, bayWidth: 1.05, roofColor: "membrane" },
    { u: [OWEN_TURRET[0] - 3, OWEN_TURRET[0] + 3], w: [OWEN_TURRET[1] - 3, OWEN_TURRET[1] + 3], turn: 15, chamfer: 1.75, y0: 21.3, eave: 22.8,
      roof: "flat", solidWall: "white", roofColor: "membrane", coping: true },
    { u: [at(23.3, 15)[0] - 1, at(23.3, 15)[0] + 1], w: [at(23.3, 15)[1] - 1, at(23.3, 15)[1] + 1], turn: 15, y0: 22.8, eave: 24, roof: "flat", solidWall: "white", roofColor: "membrane" },
    // Rounded north end (u1): brick base with a dark ribbon band under a white panel top storey with square windows, brown roof (lidar 19.2).
    owenVolume(OWEN_BULB, 10.4, { facade: "brick_owen_plain", floors: 2, bands: [] }),
    owenVolume(OWEN_BULB, 14.6, { y0: 10.4, facade: "brick_owen_ribbon", blankFacade: "brick_owen_plain", floors: 1, bands: [] }),
    owenVolume(OWEN_BULB, 19.2, { y0: 14.6, facade: "greek_vandy_paint", floors: 1, bayWidth: 3.6, roofColor: "gravel", bands: [] }),
    // Victorian hall, rotated 36.6 degrees off the grid: brick with round-arched windows, steep grey gables and gabled dormers.
    // DSM: eaves about 16.6, ridge 21.5 to 22. Belt course from the photos.
    { u: [237.45, 257.25], w: [59.15, 69.95], turn: OWEN_HALL_TURN, eave: 16.6, roof: "gable", ridge: 5.2, ridgeAlong: "u",
      roofColor: "slate", facade: "brick_owen_hall", blankFacade: "brick_owen_plain", floors: 3, bands: [11], quoins: true }, // belt course on the floor line, clear of the arched window heads so it runs unbroken; stone quoins (u1, u6)
    // Two large dormers on the north west slope (u1) and a brick chimney, all in the hall's turned frame: north east a wide slate hung gabled dormer
    // with a long window row, south west a brick wall dormer with a stepped gable front (steps are slabs below).
    { ...hallBox(4, -3.55, 4.6, 4.3), y0: 16.5, eave: 16.6, roof: "gable", ridge: 4.2, ridgeAlong: "w", roofColor: "slate", solidWall: "brick", gableTone: "slate" }, // start at the eave so the belt course runs unbroken
    { ...hallBox(-4, -3.55, 3.2, 4.3), y0: 16.5, eave: 16.6, roof: "gable", ridge: 4.6, ridgeAlong: "w", roofColor: "slate", solidWall: "brick" },
    { u: [251.33, 252.23], w: [58.17, 59.37], turn: OWEN_HALL_TURN, eave: 23.6, roof: "flat", solidWall: "brick", y0: 18 },
    // Arched brick entry porch on the hall's north west face, a little south west of centre, with a steep gable (u1).
    { ...hallBox(-4, -6.6, 3.8, 2.6), eave: 9.4, roof: "gable", ridge: 1.8, ridgeAlong: "w", roofColor: "slate", solidWall: "brick" },
    // Glazed link along the hall's court side (plan link, Earth top view) out to the white octagonal stair bay, which stands about 6 m off the hall
    // (plan 815..878, 385..442): white gridded glass over a solid white base (u5, u6).
    { ...hallBox(-0.45, 7.45, 18.9, 3.9), eave: 13.4, roof: "flat", facade: "glass_owen_white", floors: 5, bayWidth: 1, roofColor: "membrane", coping: true },
    { ...hallBox(-4.5, 11.8, 4.8, 4.8), chamfer: 1.4, eave: 7.6, roof: "flat", solidWall: "white", roofColor: "membrane" },
    { ...hallBox(-4.5, 11.8, 4.8, 4.8), chamfer: 1.4, y0: 7.6, eave: 14.4, roof: "flat", facade: "glass_owen_white", floors: 2, bayWidth: 0.95, roofColor: "membrane", coping: true },
    // Gridded glass link from the hall's north east end to the north wing (u1), up to the top of the brick base.
    { ...flat([252, 266], [56, 66], 14.6), facade: "glass_owen_white", floors: 5, bayWidth: 1.1, roofColor: "membrane", coping: true },
    // Arched red brick entry porch (109) on the link's north side.
    { ...flat([259.2, 263.4], [53.7, 56.2], 9.6), facade: "brick_owen_hall", blankFacade: "brick_owen_plain", floors: 1, roofColor: "slate", coping: true, bands: [] },
    // 21st Ave wing: buff stone piers with glazed ground storey and tall glazed bays over floors 2 and 3 (lidar roof 24.4).
    { ...flat([286.5, 304.4], [60.2, 117], 6.5), facade: "stone_owen", blankFacade: "stone_owen_plain", floors: 1, bayWidth: 5.6 },
    { ...flat([286.5, 304.4], [60.2, 117], 20, 6.5), facade: "stone_owen", blankFacade: "stone_owen_plain", floors: 1, bayWidth: 5.6, roofColor: "membrane" },
    // North step (offices 117F to 117L): glass curtain wall over the service level with the garage doors.
    { ...flat([291.9, 304.4], [54.8, 60.2], 4.6), facade: "stone_owen", blankFacade: "stone_owen_plain", floors: 1, bayWidth: 5.6 },
    { ...flat([291.9, 304.4], [54.8, 60.2], 20, 4.6), facade: "glass_owen", blankFacade: "glass_owen_plain", floors: 4, roofColor: "membrane" },
    // South east glass box (126), wider than the wing above, wrapped by louvres on floors 2 and 3.
    { ...flat([290.7, 306.3], [94, 118.2], 20), facade: "glass_owen", blankFacade: "glass_owen_plain", groundFacade: "stone_owen", floors: 4, roofColor: "membrane" },
    // Floor 4: recessed glass storey with the curved glass wall facing the court, then the rooftop plant box (lidar 27.9).
    // Setback tiers over the north end of the street wing roof (Earth looking south west): 20, 21.3, 22.8, then 24.4.
    { ...flat([284.5, 302.4], [62.4, 64.2], 21.3, 20), facade: "glass_owen", blankFacade: "glass_owen_plain", floors: 1, roofColor: "membrane" },
    { ...flat([284.5, 302.4], [64.2, 66], 22.8, 20), facade: "glass_owen", blankFacade: "glass_owen_plain", floors: 1, roofColor: "membrane" },
    owenVolume(OWEN_TOP, 24.4, { y0: 20, facade: "glass_owen", blankFacade: "glass_owen_plain", floors: 1, roofColor: "membrane" }),
    { ...flat([284, 296], [68, 82], 27.9, 24.4), solidWall: "white", roofColor: "membrane" },
    // Plant box on the library roof (lidar 22.1, white box in the Earth obliques).
    { ...flat([229, 240], [103.5, 109.1], 22.1, 19.3), solidWall: "white", roofColor: "membrane" },
    // South entrance glass bay between the brick library and the glass box, rising to just under the top canopy (Street View 2025, Earth south), with its vestibule (129).
    { ...flat([267.3, 280.7], [117, 122.2], 20), facade: "glass_owen_white", floors: 4, bayWidth: 1.35, roofColor: "membrane", coping: true }, // fine white grid (u2)
    { ...flat([271.9, 276.1], [122.2, 123.9], 8.6), facade: "glass_owen_white", floors: 1, bayWidth: 1.4, roofColor: "membrane" },
    // Between the glass bay and the louvre box (u2, Street View 2025): glazed ground storey, then buff stone with two tall glazed strips over
    // floors 2 and 3, set 0.15 m proud of the library brick it covers.
    { ...flat([280.7, 290.7], [112, 117.15], 9.3, 4), facade: "glass_owen", blankFacade: "glass_owen", floors: 1, roofColor: "membrane" },
    { ...flat([280.7, 290.7], [112, 117.15], 19.4, 9.3), facade: "stone_owen", blankFacade: "stone_owen_plain", floors: 1, bayWidth: 5, roofColor: "membrane" },
    // Floor 4 south face over the strip and the louvre box: stone piers with windows (u2), a skin just proud of the glass storey. The strip stops
    // under a stone band and the skin starts just over the box roof, so neither volume's window trim reaches into the other and blanks it.
    { ...flat([280.7, 303], [117.25, 117.6], 24.4, 20.2), facade: "stone_owen", blankFacade: "stone_owen_plain", floors: 1, bayWidth: 2.8, roofColor: "membrane" },
  ],
  slabs: [
    ...owenLouvres, ...owenPosts, ...owenCanopy, ...owenTurretPosts, ...owenBraces, ...owenPorchSteps, ...owenWalkKerbs,
    ...owenLawPlanter, ...owenIslandKerb,
    { ...hallBox(26.4, -14.7, 2.2, 2.2), y0: 2.44, h: 0.15, tone: "mulch" }, // sycamore bed on the middle landing
    { u: [280.7, 290.7], w: [116.9, 117.4], y0: 19.4, h: 0.85, tone: "stone" },
    // Stone frame on the ground storey band of the street wing (the thin ledge under the tall bays).
    { u: [304.4, 304.9], w: [60.2, 94], y0: 6.3, h: 0.45, tone: "white" }, // white in u4
    // Garage doors at the north end, on the service drive.
    // One wide dark vehicle opening and a narrow white service door (Street View 2023).
    { u: [296.1, 303.1], w: [54.6, 54.8], y0: 0, h: 3.6, tone: "iron" },
    { u: [292.6, 295.1], w: [54.6, 54.8], y0: 0, h: 2.6, tone: "white" },
    // Solid 4 x 7 m white plant screen on the north end roof (Earth top-down, u1).
    { u: [276, 280], w: [51, 58], y0: 19.2, h: 1.5, tone: "white" },
    // Stepped brick gable front of the south west dormer (u1), and the brick pier in the link's glass wall by the court door (u6).
    ...([[3.4, 16.6, 1.6], [2.3, 18.2, 1.4], [1.2, 19.6, 1.9]] as const).map(([da, y0, h]): Slab => ({ ...hallBox(-4, -5.58, da, 0.36), y0, h, tone: "brick" })),
    { ...hallBox(-9.95, 8.1, 0.32, 0.9), y0: 0, h: 13.4, tone: "brick" },
    // Flat white canopy over the south entrance doors (u2).
    { u: [270.4, 277.6], w: [122.2, 126.2], y0: 8.6, h: 0.35, tone: "white" },
    ...owenBollards,
    // Old hall door on its south west face, turned with the hall.
    { u: [239.29, 239.43], w: [69.68, 71.28], turn: OWEN_HALL_TURN, y0: 4.9, h: 2.6, tone: "door" },
    // Terrace low walls with stone caps toward 21st Ave and the south lawn.
    // Three stepped planter walls down to the south lawn (Street View 2025), 0.9, 0.75 and 0.6 m.
    { u: [288, 301.4], w: [125.6, 126.1], y0: 4, h: 0.45, tone: "stone" }, // low, and short of the stair head, so no pier stands over the planter walls
    // Ground slabs are level at their centre's grade, so the long walls are cut into short runs that step down the slope toward the sidewalk
    // (u7) instead of standing as tall loose ends.
    ...owenSteps([287, 305], [127.4, 127.9], 0.75, 5, { tone: "stone", cap: true }),
    ...owenSteps([286, 306.6], [129.2, 129.7], 0.6, 5, { tone: "stone", cap: true }),
    ...owenSteps([287, 304.5], [126.1, 127.4], 0.45, 5, { tone: "mulch" }),
    ...owenSteps([286, 306.1], [127.9, 129.2], 0.3, 5, { tone: "mulch" }),
    // The planter walls turn north at the south east corner and step down beside the steps toward the sidewalk.
    { u: [304.5, 305], w: [124.6, 127.4], h: 0.75, tone: "stone", cap: true },
    { u: [306.1, 306.6], w: [124.6, 129.2], h: 0.6, tone: "stone", cap: true },
  ],
  pavements: [
    // Entrance forecourt on grade, then the raised terrace with tables east of it (deck 4.0, about 1.8 m over the sidewalk).
    { points: [[267.3, 123.9], [280.7, 123.9], [280.7, 118.2], [288, 118.2], [288, 125.6], [267.3, 125.6]], tone: "patio" },
    { points: [[288, 118.2], [306.3, 118.2], [306.3, 119.8], [302.8, 119.8], [302.8, 125.6], [288, 125.6]], y: 4, tone: "patio", foundation: true },
    // South forecourt (u2, u7): a wide pale plaza in front of the doors, the walk west toward the library, two broad curved walks out
    // toward 21st Ave either side of an oval mulch bed with one large tree, and low groundcover beds.
    { points: [[256, 124.2], [267.3, 123.9], [267.3, 125.6], [286, 125.6], [286, 130], [290, 134], [290, 136], [262, 136], [256, 131]], tone: "patio" },
    { points: [[204.8, 125.6], [230.4, 126.6], [256, 124.2], [256, 128.2], [230.4, 130.2], [204.8, 128.6]], tone: "patio" },
    { points: [[263.5, 136], [270, 136], [272.5, 139], [277.3, 142], [277.3, 148], [273.6, 148], [272.8, 144.5], [266.5, 141]], tone: "patio" },
    { points: [[284, 136], [290, 136], [296, 139], [302, 141], [307.3, 141], [307.3, 145], [301, 145.2], [294.5, 143], [288.5, 140.5]], tone: "patio" },
    { points: owenArc(1, 1, 0, 345, 23, [283, 144]).map(([u, w]): [number, number] => [283 + (u - 283) * 5.6, 144 + (w - 144) * 9.5]), tone: "mulch" },
    { points: [[290.5, 130.5], [305, 130.5], [305, 138.5], [302, 140.3], [296, 138.3], [291, 134.8]], tone: "groundcover" },
    { points: [[256, 137], [262.5, 137], [266, 141.8], [271.8, 146], [272.3, 152], [260, 150], [255, 143]], tone: "groundcover" },
    // Solid asphalt service apron in front of the garage and the rounded north end (Street View 2023).
    { points: [[286.5, 58.5], [291.9, 58.5], [291.9, 54.7], [306.5, 54.7], [306.5, 43], [279, 43], [282, 47.2], [285, 48.3], [286.1, 50], [286.4, 52]], tone: "deck" },
    // Court: tan aggregate up to the glass round the curved beds, the tables standing on it.
    { points: OWEN_COURT_PAVING, tone: "paving" },
    // North walk (u8): aggregate paving off the turnaround, light landings between the flights, ivy slope up to the north end.
    { points: hallRing([[37.5, -23], [50, -23.6], [50, -12.5], [44.8, -11], [44, -6.5], [40, -8], [37.5, -12.5]]), tone: "paving" },
    { points: hallRect(31.2, 34.6, -18.5, -12.5), y: 1.64, tone: "patio" },
    { points: hallRect(23, 28, -18.5, -6.5), y: 2.44, tone: "patio" },
    { points: hallRect(6, 17.1, -12.5, -6.5), y: 4.6, tone: "patio" },
    { points: hallRing([[37.5, -12.5], [40, -8], [44, -6.5], [44.5, -1], [42, 5], [35, 7.5], [20, 4], [9.9, -4], [9.9, -6], [30, -6], [30, -12.5]]), tone: "ivy" },
    { points: [[294.2, 23], [285.5, 23.4], [281.5, 24.6], [279.1, 27.9], [279.2, 32], [281.7, 35.1], [285.6, 36.1], [295.1, 35.5]], tone: "deck" },
    { points: owenArc(1.7, 1.7, 0, 345, 23, OWEN_ISLAND), tone: "mulch" },
    // Old hall: a 3 m curved walk from the porch steps round the south west end of the hall.
    { points: [...hallArc(8.8, 8.8, -80, -225, 24), ...hallArc(11.8, 11.8, -225, -80, 24)], tone: "paving" },
  ],
  stairs: [
    ...owenWalkFlights,
    // Terrace steps down to the 21st Ave sidewalk, and the porch steps on the north side.
    { u: 302.8, w: 122.7, width: 3.6, y0: 2.2, rise: 1.8, light: true, bare: true, rails: true },
    { u: 261.3, w: 53.7, width: 2.2, axis: "w", flip: true, y0: 4.6, rise: 0.7, brickCheeks: true },
  ],
  doors: [
    { name: "owen-south", u: 274, w: 123.9, y: 5.1, width: 2.6, height: 3, axis: "w", storefront: true },
    // Plan door at the west end stair. The two court doors are left out: fitted doors only face along the grid and stood edge-on on the curve.
    { name: "owen-west", u: 223.2, w: 117, y: 4.3, width: 1.6, height: 2.6, axis: "w", glazed: true },
    { name: "owen-porch", u: 261.3, w: 53.7, y: 5.3, width: 1.6, height: 2.8, axis: "w", flip: true, arch: 0.8 },
  ],
  // Old hall (u1): the porch's round arched opening, the long window row of the north east dormer and the pair in the stepped dormer.
  // Link (u6): glass double door beside the brick pier. All turned with the hall; "w" faces point north west, flipped "u" faces south west.
  featureWindows: [
    { u: owenHall(-4, -7.95)[0], w: owenHall(-4, -7.95)[1], turn: OWEN_HALL_TURN, axis: "w", flip: true, y: 5.65, width: 1.9, height: 3, arch: 0.95, depth: 0.35 },
    { u: owenHall(4, -5.72)[0], w: owenHall(4, -5.72)[1], turn: OWEN_HALL_TURN, axis: "w", flip: true, y: 17, width: 3.8, height: 1.1, columns: 5 },
    { u: owenHall(-4, -5.78)[0], w: owenHall(-4, -5.78)[1], turn: OWEN_HALL_TURN, axis: "w", flip: true, y: 17.1, width: 1.8, height: 1.3, columns: 2 },
    { u: owenHall(-9.92, 6.7)[0], w: owenHall(-9.92, 6.7)[1], turn: OWEN_HALL_TURN, flip: true, y: 5, width: 1.9, height: 2.7, columns: 2, clearGlass: true, depth: 0.1 },
    // Court glass double door in the curtain wall, facing the patio (u6).
    { u: at(15.45, 25)[0], w: at(15.45, 25)[1], turn: 205, y: 5, width: 2.2, height: 2.7, columns: 2, clearGlass: true, depth: 0.1 },
  ],
  // Round white tables on the patio, green ones along the glass (u3, u5, u6).
  patioTables: [
    { u: OWEN_PATIO[0], w: OWEN_PATIO[1], y: 5, tone: "white" },
    ...[0, 72, 144, 216, 288].map((deg) => ({ u: patioAt(3.3, deg)[0], w: patioAt(3.3, deg)[1], y: 5, tone: "white" as const })),
    ...[-28, 40, 78, 142].map((deg) => ({ u: at(13.9, deg)[0], w: at(13.9, deg)[1], y: 5, tone: "umbrellaGreen" as const })),
  ],
};

const plainBrick: Partial<Volume> = { facade: "brick_student_center", bands: [] };
// Rand itself, against its OSM outline. The yard and walkways are fitted to the ground instead (shared/randPatio.ts).
const randBuilding = onSurvey({
  volumes: [
    { ...flat([-135.9, -111.7], [116.7, 128.8], 12.2), roofColor: "slate", facade: "brick_student_center", bands: [] },
    { ...flat([-111.7, -102.5], [116.7, 128.8], 12.2), facade: "brick_student_center", bands: [], roofColor: "membrane" },
    { ...flat([-102.5, -101], [116.7, 119.25], 12.2), facade: "brick_student_center", bands: [], roofColor: "membrane" },
    { ...flat([-137.1, -113.1], [randWing.front, 116.7], 8.2), facade: "brick_student_center", bands: [], roofColor: "slate" },
    { ...flat([-141.1, -135.9], [128.8, 134.2], 13.7), ...plainBrick, roofColor: "slate" },
    { ...flat([-141.1, -135.9], [134.2, 140], 11.2), ...plainBrick, roofColor: "slate" },
    { ...flat([-135.9, -118.7], [128.8, 133], 12.9), ...plainBrick, roofColor: "slate" },
    { u: [-135.9, -111.7], w: [122.6, 139.4], eave: 9.9, roof: "gable", ridge: 4.5, ridgeAlong: "u", roofColor: "membrane", smoothRoof: true, y0: 9.4 },
    { ...flat([-135.9, -118.7], [133, 139.4], 9.9), ...plainBrick },
    { ...flat([-140.3, -118.7], [139.4, 146], 8), ...plainBrick, roofColor: "slate" },
    { ...flat([-139.7, -135.9], [146, 154], 8.3), ...plainBrick },
    { ...flat([-139.2, -135.9], [154, 162], 8.3), ...plainBrick },
    { ...flat([-138.7, -135.9], [162, 168], 8.3), ...plainBrick },
    { ...flat([-135.9, -124], [146, 168], 12.5), ...plainBrick },
    { ...flat([-124, -118.7], [146, 154], 8.3), ...plainBrick },
    { ...flat([-124, -118.7], [154, 168], 12.5), ...plainBrick },
    { ...flat([-138.7, -118.7], [168, 169.7], 12.6), ...plainBrick },
    { ...flat([-135.9, -118.7], [169.7, 181.9], 12.6), ...plainBrick },
    { ...flat([-118.7, -105.6], [149, 181.9], 12.5), ...plainBrick },
    { ...flat([-117.7, -114.2], [128.6, 133.1], 17.1, 12.1), solidWall: "towerConcrete", roofColor: "slate" },
    { u: [-124.8, -122.4], w: [179.2, 181.4], y0: 12.5, eave: 12.75, roof: "hip", ridge: 0.65, ridgeAlong: "u", solidWall: "towerConcrete", glazedHip: true },
    { u: [-120.2, -117.8], w: [179.2, 181.4], y0: 12.5, eave: 12.75, roof: "hip", ridge: 0.65, ridgeAlong: "u", solidWall: "towerConcrete", glazedHip: true },
  ],
  slabs: [
    ...randWing.slabs,
    ...randExterior.slabs,
  ],
  pavements: [
    // June 2019 Street View shows a flush service drive with a lighter pad against the walls.
    { points: [[-162.4, 164.55], [-162.4, 161.5], [-144.35, 161.5], [-144.35, 156.8],
      [-139, 156.8], [-138.65, 168],
      [-135.75, 169.5], [-135.65, 180.65], [-141.4, 182.1], [-141.2, 196.45], [-147.2, 196.75],
      [-155.4, 192.15], [-146.3, 192.7], [-143.1, 191.1], [-142.9, 181.2], [-138.6, 180.4],
      [-138.5, 173], [-140.85, 171.75], [-140.9, 164.55]], tone: "patio" },
    { points: [[-177, 169.6], [-162.4, 169.6], [-162.4, 164.55], [-140.9, 164.55], [-140.85, 171.75],
      [-138.5, 173], [-138.6, 180.4], [-142.9, 181.2], [-143.1, 191.1], [-146.3, 192.7],
      [-155.4, 192.15], [-167.5, 185.75], [-176.3, 183]], tone: "cobble2" },
  ],
  signs: [
    { u: -106.4, w: 116.36, flip: true, axis: "w", y0: 7.55, text: "SARRATT RAND", width: 3.24, height: 0.43, bg: "#874f40", fg: "#201c19" },
  ],
  featureWindows: [
    ...randWing.windows,
    ...randExterior.featureWindows,
  ],
  doors: [
    ...randWing.doors,
  ],
} satisfies Partial<Massing>);

// Diagonal walk visible from Alumni Lawn to the yard through the winter canopy. It was traced from the aerial, so it stays put.
// Plan bounds come from local OSM rings in the shared grid. Roof heights come from the 0.5 m USGS
// building-return grids, adjusted to the runtime terrain base. The DSM and DTM help identify open areas.
export const CAMPUS_FITS_CORE: Readonly<Partial<Record<string, Massing>>> = {
  "way/1465205768": { // Rand Hall
    ...randBuilding,
    grid: 58.8,
    baseH: 0,
    modeledWindows: true, windowsLit: true,
    volumes: [...randBuilding.volumes, ...randEast.volumes, ...randSouth.volumes],
    slabs: [
      ...randPatio.slabs,
      ...randBuilding.slabs,
      ...randEast.slabs,
      ...randSouth.slabs,
      // Level ground beside the east glazing, under the aggregate.
      { u: [-106, -101.95], w: [114.7, 131.75], y0: 2.75, h: 1.45, tone: "cobble2", facadeGrade: true },
    ],
    ramps: [...randPatio.ramps, ...randEast.ramps],
    pavements: [
      ...randPatio.courts,
      ...randEast.courts,
      ...randSouth.pavements,
      ...randBuilding.pavements,
      { points: [[-99.2, 117.4], [-98.4, 115.8], [-95.8, 115.8], [-94.2, 117], [-93.3, 119.2], [-92.9, 126],
        [-90.6, 128.05], [-87.8, 127.85], [-86.35, 129.05], [-85.85, 131.9], [-87.55, 132.65], [-88.2, 131.1],
        [-89.91, 131.1], [-90.15, 132.15], [-92.45, 132.4], [-92.7, 137.2],
        [-96.4, 137], [-100.4, 136.5], [-100.4, 132.2], [-98.5, 132.2], [-98.5, 129.8], [-99.2, 129.8]], tone: "cobble2" },
    ],
    stairs: [
      ...randPatio.stairs,
      { u: -90.35, w: 129.6, width: 2.7, y0: 2.5, rise: 0.54, tone: "patio", cheekHeight: 0.24, cheekWidth: 0.17, tread: 0.31 },
    ],
    featureWindows: [...randBuilding.featureWindows, ...randEast.windows, ...randSouth.windows],
    doors: [...randBuilding.doors, ...randEast.doors, ...randSouth.doors],
    signs: [...randBuilding.signs, ...randEast.signs, ...randSouth.signs],
    fences: [...randEast.fences, ...randSouth.fences],
    patioTables: randPatio.tables,
    beams: [...randPatio.beams, ...randSouth.beams],
    shrubs: [...randPatio.shrubs, ...randSouth.shrubs],
    boulders: randSouth.boulders,
  },

  "way/1465205624": { grid: 58.8, baseH: 0, modeledWindows: true, windowsLit: true, ...sarrattExterior }, // Sarratt Student Center

  // "way/544413710" (Jean & Alexander Heard Library) is fitted in shared/fitCentralLibrary.ts.

  "way/261715434": { // Furman Hall
    grid: 57.7,
    volumes: [
      // The oblique shows a level U-shaped roof around a lower back section.
      flat([73.5, 86.5], [80.3, 107.9], 17.8),
      flat([86.5, 107.6], [93.4, 109.2], 18.2),
      flat([107.6, 120.6], [80.2, 108.3], 17.9),
      flat([86.6, 107.6], [73.3, 93.4], 8.5),
      // The two short octagonal turrets project past the front roof.
      { ...flat([87.9, 92.5], [106.5, 110.7], 20.9), chamfer: 1.05, parapet: true },
      { ...flat([100.5, 105.7], [106.5, 110.7], 21), chamfer: 1.1, parapet: true },
    ],
  },

  "way/285022929": OWEN,
};
