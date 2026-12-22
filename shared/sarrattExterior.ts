import type { FeatureWindow, FittedBeam, FittedDoor, FittedSign, Massing, Pavement, Slab, SlabTone, Volume } from "./buildingSpecs";
import { bar, flight, handrail, masonry, wallLine, type Deck, type Point } from "./fittedSteps";
import { onSurvey } from "./footprintShift";
import { WINDOW_TYPES } from "./windowTypes";

// Sarratt Student Center on the surveyed position: the plan is read from the 2026 county aerial, the heights from photos
// 0638 to 0661 and Street View (docs/fit-reports/rand-hall.md). Heights are above Sarratt's base, 0.81 m.
type Span = [number, number];
const PLAZA = 1.97, MIDDLE = 3.22, TERRACE = 4.46, UPPER = 5.08, DRIVE = 1.8;
const aggregate = "libraryAggregate";
const brick = { roof: "flat", facade: "brick_student_center", bands: [] as number[] } as const;
const block = (u: Span, w: Span, eave: number, rest: Partial<Volume> = {}): Volume => ({ u, w, eave, ...brick, ...rest });
function plan(outline: Point[], eave: number, rest: Partial<Volume> = {}): Volume {
  const us = outline.map(([u]) => u), ws = outline.map(([, w]) => w);
  return { u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], outline, eave, ...brick, ...rest };
}
const skylight = { roof: "hip", glazedHip: true, solidWall: "towerConcrete" } as const;

const volumes: Volume[] = [
  // North block with its stepped ends around the west bay.
  plan([[-177, 84], [-170.9, 84], [-170.9, 86.4], [-165.3, 86.4], [-165.3, 89.5], [-155, 89.5], [-155, 101.8], [-154, 101.8],
    [-154, 109.5], [-175.4, 109.5], [-175.4, 108.2], [-179.8, 108.2], [-179.8, 104.4], [-181.8, 104.4], [-181.8, 98.8],
    [-175.4, 98.8], [-175.4, 87.3], [-177, 87.3]], 14.3),
  block([-175.4, -154], [109.5, 123.1], 15.7),
  { ...block([-172.6, -162.4], [102.6, 110.8], 18.6, { y0: 14.3 }), solidWall: "towerConcrete", roofColor: "slate" },
  // The wall beside the steps is cut at 45 degrees. A recess holds each of the two doors, to the plaza and to the drive.
  // Window checks need convex blocks, so the recesses are gaps between blocks.
  plan([[-178.1, 116.6], [-175.4, 116.6], [-175.4, 126.2], [-184.6, 126.2], [-184.6, 122.9]], 12.8),
  block([-184, -175.4], [126.2, 149.8], 12.8),
  block([-187.1, -181.3], [147.4, 150.6], 12.8),
  block([-178.3, -175.4], [149.8, 152.25], 12.8),
  // Theatre.
  plan([[-194.5, 132.5], [-184, 132.5], [-184, 147.4], [-187.1, 147.4], [-187.1, 150.6], [-187.7, 150.6], [-187.7, 152.2], [-201.8, 152.2],
    [-201.8, 150.8], [-209.3, 150.8], [-209.3, 133.6], [-194.5, 133.6]], 10.6, { roofColor: "membrane" }),
  // Glass lobby on the yard.
  block([-154, -140.5], [107.2, 122.9], 14, { roofColor: "membrane" }),
  { u: [-154, -140.5], w: [107, 114.4], y0: 14, eave: 14.3, ridge: 2, ridgeAlong: "u", ...skylight },
  { u: [-165.5, -157.3], w: [113, 114.2], y0: 15.7, eave: 15.9, ridge: 0.4, ridgeAlong: "u", ...skylight },
  // Deep aggregate roof over the north and yard walls.
  plan([[-170.9, 85.2], [-152, 85.2], [-152, 106.4], [-155, 106.4], [-155, 89.5], [-165.3, 89.5], [-165.3, 86.4], [-170.9, 86.4]], 11.2,
    { y0: 9.9, solidWall: "libraryAggregate", roofColor: "membrane" }),
  // The service side keeps its earlier fit.
  ...onSurvey({ volumes: [
    { u: [-155.2, -150.4], w: [124.2, 146.25], y0: 13.8, eave: 14.84, ridge: 0.85, ridgeAlong: "w", ...skylight },
    block([-152, -136.5], [124.9, 128.8], 14), block([-172, -144.1], [125.1, 136.8], 13.8),
    block([-172, -167.3], [136.8, 154.3], 13), block([-167.3, -162.7], [141.1, 154.3], 13.2),
    block([-162.7, -144.1], [136.8, 146.5], 13.8), block([-162.2, -144.1], [146.5, 161.8], 18.4),
    block([-144.1, -141.45], [128.9, 143], 13.4), block([-144.1, -141.05], [143, 160], 9.8),
  ] as Volume[] }).volumes,
];

const slabs: Slab[] = [], pavements: Pavement[] = [], beams: FittedBeam[] = [];
const box = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h, tone }); };
const pier = (u: Span, w: Span, y0: number, h: number): void => { slabs.push({ u, w, y0, h, ...masonry }); };
const deck = (points: Point[], y: number, tone: Deck["tone"], finish?: Deck["finish"]): void => {
  pavements.push({ foundation: true, y, tone, points, ...(finish ? { finish } : {}) });
};
// A level brick floor: pavers laid over a solid base.
const brickFloor = (points: Point[], y: number): void => { deck(points, y, "plaza"); pavements.push({ y, tone: "yardBrick", points }); };
const drape = (points: Point[], tone: "yardBrick" | "mulch" | "patio" | "ivy" | "cobble2"): void => { pavements.push({ points, tone }); };
const steps = (edge: (k: number) => Point[], count: number, top: number, riser: number): void => {
  const f = flight(edge, count, top, riser);
  pavements.push(...f.treads); slabs.push(...f.nosings);
};
const wall = (line: Point[], width: number, foot: number, top: number): void => { slabs.push(...wallLine(line, width, foot, top, "alumniBrick", "libraryBrick")); };

// West court (0644 to 0651). Two flights turn 45 degrees against the wall, with a middle landing that opens to the north bay.
// The diagonal wall lies on w + u = -61.75, so a step edge on w - u = s meets it here.
const atWall = (s: number): Point => [(-61.75 - s) / 2, (s - 61.75) / 2];
const upperEdge = (k: number): Point[] => {
  const d = k * 0.321;
  return [[-181.8, 104.25 - d], [-184.6 - d, 104.25 - d], [-184.6 - d, 113.15 + 0.414 * d], atWall(297.75 + 1.414 * d)];
};
const lowerEdge = (k: number): Point[] => {
  const e = k * 0.3;
  return [[-188.875 - e, 110.95], [-188.875 - e, 115.625 + 0.414 * e], atWall(304.5 + 1.414 * e)];
};
deck([[-177.9, 108.2], [-179.8, 108.2], [-179.8, 104.4], [-181.8, 104.4], ...upperEdge(0), [-178.1, 116.6], [-177.9, 116.6]], TERRACE, "patio", "aggregate");
steps((k) => [[-177.9 - k * 0.32, 108.2], [-177.9 - k * 0.32, 116.6]], 3, UPPER, 0.155);
deck([[-175.4, 108.2], [-177.9, 108.2], [-177.9, 116.6], [-175.4, 116.6]], UPPER, "patio");
steps(upperEdge, 7, TERRACE, 0.155);
const foot = upperEdge(7), head = lowerEdge(0);
brickFloor([[-181.8, 98.85], [-185.7, 100], [-190.5, 100], [-190.5, 110.3], [-189.1, 110.3], [-189.1, 110.95], ...head, foot[3]!, foot[2]!, foot[1]!, foot[0]!], MIDDLE);
brickFloor([[-175.4, 87.3], [-179.4, 87.3], [-180.2, 92.5], [-185.7, 100], [-181.8, 98.85], [-175.4, 98.85]], MIDDLE);
steps(lowerEdge, 7, MIDDLE, 0.156);
const low = lowerEdge(7);
brickFloor([...[...low].reverse(), [-191, 108], [-194.2, 108], [-194.2, 121.9], [-195.6, 121.9], [-195.6, 133.6], [-194.5, 133.6],
  [-194.5, 132.5], [-184, 132.5], [-184, 126.2], [-184.6, 126.2]], PLAZA);
// Brick grid in the aggregate terrace (0650).
for (const s of [293.6, 296.2]) slabs.push(bar([-184.5, s - 184.5], atWall(s), 0.3, TERRACE, 0.014, "alumniBrick"));
for (const u of [-181.2, -183.4]) box([u, u + 0.3], [104.4, u === -181.2 ? 115.9 : 113.6], TERRACE, 0.014, "alumniBrick");
for (const w of [106.5, 109.8, 113.1]) box([-184.5, -179], [w, w + 0.3], TERRACE, 0.015, "alumniBrick");
// Broad steps down toward the drive, with a brick landing between them.
const across = (u: number): Point[] => [[u, 122.2], [u, 131.65]];
steps((k) => across(-195.6 - k * 0.4), 2, PLAZA, 0.15);
brickFloor([[-196.4, 122.5], [-200, 122.5], [-200, 133.6], [-196.4, 133.6]], 1.52);
steps((k) => across(-200 - k * 0.4), 2, 1.52, 0.15);
brickFloor([[-200.8, 122.5], [-203, 122.5], [-203, 133.6], [-200, 133.6], [-200, 131.6], [-200.8, 131.6]], 1.07);
drape([[-202.8, 122.5], [-207, 121.5], [-211.5, 122.5], [-211.5, 133], [-202.8, 133.6]], "yardBrick");
// Planter walls around the middle landing, the bank toward Cole Hall and the theatre (0644, 0645, 0648).
wall([[-185.75, 99.6], [-190.9, 99.6], [-190.9, 110.6], [-188.95, 110.6]], 0.6, 1, 3.72);
wall([[-194.2, 109.5], [-194.2, 121.95], [-196.6, 121.95]], 0.6, 0.6, 2.6);
wall([[-196.6, 122.15], [-201, 122.15]], 0.5, 0.2, 2.1);
wall([[-194.7, 131.85], [-201.4, 131.85], [-201.4, 133.4]], 0.45, 0.4, 3.2);
wall([[-194.8, 131.85], [-194.8, 133.4]], 0.45, 0.4, 3.2);
box([-201.2, -195], [132.05, 133.6], 0.5, 2.55, "mulch");
drape([[-191.2, 94], [-194.4, 94], [-194.4, 109], [-191.2, 109]], "yardBrick");
drape([[-194.5, 96], [-198, 96], [-198, 109], [-201, 110], [-205, 116], [-204, 121.7], [-196.6, 121.7], [-194.6, 121.4]], "mulch");
drape([[-179.6, 84.5], [-186.5, 84.5], [-191, 92], [-191.2, 99.6], [-186, 99.8], [-180, 92.3], [-179.3, 87]], "mulch");
// Round bowl with three pots of flowers on the corner of the middle landing.
for (const turn of [0, 45]) slabs.push({ u: [-188.35, -187.05], w: [115.45, 116.75], turn, y0: 1, h: 2.45, tone: "alumniBrick" });
for (const [u, w, tone] of [[-188.25, 115.75, "iron"], [-187.15, 115.8, "iron"], [-187.75, 116.65, "slate"]] as const) {
  for (const turn of [0, 45]) {
    slabs.push({ u: [u - 0.29, u + 0.29], w: [w - 0.29, w + 0.29], turn, y0: 3.45, h: 0.45, tone });
    slabs.push({ u: [u - 0.37, u + 0.37], w: [w - 0.37, w + 0.37], turn, y0: 3.75, h: 0.28, tone });
    slabs.push({ u: [u - 0.28, u + 0.28], w: [w - 0.28, w + 0.28], turn, y0: 4.03, h: 0.07, tone: turn ? "ivy" : "pergolaYellow" });
  }
}
// Handrails on the flights and the two dark rails fixed to the diagonal wall.
const railAt = (edge: (k: number) => Point[], i: number, top: number, n: number): void => {
  beams.push(...handrail([edge(0)[i]!, edge(n)[i]!], [top, top - n * 0.155]));
};
railAt(upperEdge, 1, TERRACE, 7); railAt(upperEdge, 2, TERRACE, 7); railAt(lowerEdge, 1, MIDDLE, 7);
const midway = (edge: (k: number) => Point[]) => (k: number): Point[] => {
  const e = edge(k), a = e[e.length - 2]!, b = e[e.length - 1]!;
  return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]];
};
railAt(midway(upperEdge), 0, TERRACE, 7); railAt(midway(lowerEdge), 0, MIDDLE, 7);
for (const w of [125.2, 128.8]) for (const [u, y] of [[-195.6, PLAZA], [-200, 1.52]] as const) beams.push(...handrail([[u, w], [u - 0.9, w]], [y, y - 0.3]));

// Upper lobby doors behind the aggregate balcony, then the tall divided glass under the lower one.
box([-177.7, -175.35], [108.2, 116.6], 7.55, 1.95, aggregate);
box([-176.2, -175.35], [108.2, 116.6], 10.6, 1.3, aggregate);
for (const w of [109.4, 111.4, 113.4, 115.4]) box([-177, -176.74], [w, w + 0.26], 7.5, 0.05, "white");
box([-185.8, -183.95], [124.9, 132.45], 7.6, 1.9, aggregate);
for (const w of [126.5, 128.6, 130.7]) box([-185.2, -184.94], [w, w + 0.26], 7.55, 0.05, "white");
pier([-184.6, -183.95], [130.4, 132.5], 1.6, 6);
box([-184.1, -183.95], [126.38, 130.12], 4.42, 0.46, "garlandBronze"); // head of the doors, under the tall glass

// North bay with its long balcony and roof hood (0652, 0653).
box([-178.6, -175.35], [87.3, 98.8], 6.65, 1.65, aggregate);
box([-177.9, -175.35], [87.3, 98.8], 10.5, 1.9, aggregate);

// North overhang and yard wall (0654 to 0658). Brick piers stand in front of the tall bronze glass.
for (const u of [[-161.75, -161.15], [-159, -157.75], [-156.9, -155.7]] as Span[]) pier(u, [88.5, 89.55], 2.6, 7.3);
pier([-155.05, -154.2], [89.5, 90.7], 2.6, 7.3);
pier([-155.05, -154.2], [98.3, 99.2], 2.6, 7.3);
box([-165, -161.75], [87.2, 89.55], 6.1, 1.7, aggregate);
for (const u of [-169, -165, -161, -157, -153.6]) box([u, u + 0.3], [86.3, 86.6], 9.85, 0.05, "white");
for (const w of [91, 95, 99, 103]) box([-153.6, -153.3], [w, w + 0.3], 9.85, 0.05, "white");
for (const [w, y] of [[100.6, 6.9], [102.1, 7.2], [100.9, 5.6], [102.4, 5.8]] as const) box([-155, -154.72], [w, w + 0.62], y, 0.75, "garlandBronze");

// Lobby front on the yard: full-height glass between brick piers, grey metal above, open trellis at the eave.
for (const u of [-140.9, -145.1, -149.3, -153.6]) pier([u - 0.38, u + 0.38], [106.75, 107.25], 2.8, 7.4);
for (const u of [-140.9, -145.1, -149.3, -153.6]) box([u - 0.25, u + 0.25], [106.85, 107.25], 10.2, 2.6, "garlandMetal");
box([-154, -140.4], [106.8, 107.25], 12.8, 1.2, "garlandMetal");
box([-154, -140.4], [106.95, 107.25], 10, 0.35, "garlandMetal");
for (let i = 0; i < 5; i++) box([-154, -140.2], [105.5 + i * 0.27, 105.58 + i * 0.27], 13.7, 0.12, "garlandMetal");
for (const u of [-153.9, -150.5, -147.1, -143.7, -140.4]) box([u, u + 0.1], [105.4, 106.9], 13.58, 0.14, "garlandMetal");
// Canopy with the building name over the doors to the dining terrace (0661).
box([-140.5, -137.3], [106.9, 113.55], 8.1, 0.5, "garlandMetal");
box([-140.5, -140.2], [107.2, 113.6], 12.8, 1.2, "garlandMetal");
pier([-140.55, -140.1], [106.9, 107.5], 4, 6.2);

// Planting beds on the yard brick. The long planter follows the lobby front (0657, 0658).
wall([[-151.1, 106.9], [-151.1, 104.9], [-141.4, 104.9]], 0.36, 2.6, 4.75);
box([-150.9, -141.3], [105.1, 106.75], 2.6, 2.05, "mulch");
const bed: Point[] = [[-148.8, 77.2], [-146.3, 81], [-149, 84.8], [-155.2, 84]];
drape([[-149, 76.8], ...bed.slice(1, 3), [-155.45, 84.2], [-155.45, 77]], "mulch");
drape([[-137.8, 93.5], [-135, 93.5], [-135, 99.7], [-136.5, 98]], "mulch");
for (const [i, b] of bed.slice(1).entries()) {
  const a = bed[i]!, top = 3.65;
  slabs.push(...wallLine([a, b], 0.36, 2.2, top, "alumniBrick", "libraryBrick"));
}
for (const turn of [0, 45]) { // round tree bed
  slabs.push({ u: [-147.9, -146.1], w: [100.1, 101.9], turn, h: 0.07, tone: "mulch", onGround: true });
}
const yard: Point[] = [[-142, 76.6], [-143, 80], [-140.5, 88], [-139, 90], [-136.5, 98], [-135, 99.6], [-135.2, 100.4],
  [-135.2, 104], [-141.3, 104.75], [-151.3, 104.75], [-151.3, 107.2], [-154, 107.2], [-154, 101.8], [-155, 101.8], [-155, 89.5], [-165.3, 89.5],
  [-165.3, 86.4], [-170.9, 86.4], [-170.9, 80.5], [-166, 77], [-155.4, 77], [-155.4, 84.15], [-149, 84.95], [-146.1, 81], [-148.8, 76.8], [-149, 75.6]];
drape(yard, "yardBrick");

// Drive side (0639, 0640): aggregate lintel flush with the wall above a recessed door, concrete out to the drive.
box([-181.3, -178.3], [149.8, 152.2], 4.35, 0.95, aggregate);
box([-181.3, -178.3], [149.8, 150.05], 10.9, 1.1, aggregate);
deck([[-181.3, 149.8], [-178.3, 149.8], [-178.3, 152.6], [-181.3, 152.6]], DRIVE, "patio", "jointed");
drape([[-181.3, 152.5], [-178.3, 152.5], [-178.3, 152.3], [-173, 152.3], [-173, 155.1], [-179.8, 155.1], [-179.8, 157.5], [-181.3, 157.5]], "patio");
// Parking apron against the service wall.
drape([[-179.7, 155.15], [-173, 155.15], [-173, 152.3], [-165.6, 152.3], [-165.6, 159.8], [-162.4, 161.5], [-162.4, 169.6], [-177, 169.6], [-179.7, 165]], "cobble2");
drape([[-181.35, 150.7], [-181.35, 155.3], [-201.8, 155.3], [-201.8, 152.2], [-187.7, 152.2], [-187.1, 150.7]], "mulch");
drape([[-201.85, 150.8], [-201.85, 157], [-209, 157], [-209, 150.8]], "patio");
box([-178, -177.5], [152.35, 152.9], 1.6, 1, "slate");
box([-177.4, -176.9], [152.35, 152.9], 1.6, 1, "slate");
box([-174.65, -171.75], [152.25, 152.4], 4.2, 0.79, "iron");
// Service door of the theatre with its lintel and low screen wall (0642), and the recessed one on the court (0644).
box([-208.1, -204.6], [150.8, 150.98], 0.14, 3.48, "door");
box([-208.3, -204.4], [150.8, 151.45], 3.62, 0.23, aggregate);
wall([[-204.2, 153.4], [-201.9, 153.4]], 0.35, -0.6, 1.9);
box([-205.4, -202.6], [133.45, 133.62], 1.07, 2.5, "door");
box([-205.7, -202.3], [133.4, 133.62], 3.57, 0.4, aggregate);

// 0634 to 0642. The raised mechanical room has louver panels on the two visible faces.
const service = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): void => box([u[0] - 3.4, u[1] - 3.4], [w[0] - 2, w[1] - 2], y0, h, tone);
service([-162.65, -143.65], [146.3, 162.25], 13.58, 0.43, aggregate);
service([-162.27, -144.03], [146.44, 161.87], 14.01, 4.49, "stadiumTan");
for (const u of [-159.8, -150.22]) {
  service([u, u + 3.66], [161.87, 161.96], 14.74, 2.87, "iron");
  for (let i = 0; i < 9; i++) service([u, u + 3.66], [161.96, 162.01], 14.89 + i * 0.3, 0.065, "slate");
}
service([-162.36, -162.27], [152.34, 157.08], 14.74, 2.87, "iron");
service([-162.55, -144.1], [161.8, 162.17], 9.5, 0.46, aggregate);
service([-162.55, -162.2], [154.3, 161.8], 9.5, 0.46, aggregate);
// Posts between the upper windows, and the metal panels over them (0634, 0636).
for (const u of [-161.88, -159.3, -153.15, -147, -144.42]) service([u - 0.32, u + 0.32], [161.8, 162.16], 9.96, 3.62, "towerConcrete");
service([-162.2, -144.1], [161.8, 161.95], 12.7, 0.88, "towerConcrete");
service([-162.35, -162.2], [154.3, 161.8], 12.7, 0.88, "towerConcrete");

const { bronzeGlass: bronze, lobbyGlass: silver } = WINDOW_TYPES;
const toYard = { axis: "w", flip: true } as const;
const office = { ...bronze, y: 6.01, width: 1.95, height: 1.95, transomFraction: 0.72 } as const; // 0634, 0636
const studio = { ...bronze, y: 10.09, width: 5.4, height: 2.6, columns: 5, transomFraction: [0.2, 0.76] } as const;
const windows: FeatureWindow[] = [
  ...onSurvey({ featureWindows: [
    ...[-160, -157.2, -153.95, -151.4].map((u): FeatureWindow => ({ ...office, axis: "w", u, w: 161.8 })),
    ...[-156.2, -150.1].map((u): FeatureWindow => ({ ...studio, axis: "w", u, w: 161.8 })),
    ...[-160.6, -145.7].map((u): FeatureWindow => ({ ...studio, axis: "w", u, w: 161.8, width: 1.9, columns: 2 })),
    { ...bronze, axis: "w", u: -146.1, w: 161.8, y: 1.9, width: 1.4, height: 7.4, columns: 1, transomFraction: [0.25, 0.5, 0.75] }, // stair
    ...[158.4, 155.9].map((w): FeatureWindow => ({ ...office, u: -162.2, flip: true, w })),
    { ...studio, u: -162.2, flip: true, w: 158.4 },
  ] }).featureWindows,
  // Lower and upper court entrances. The lower glass stands on the doors, in wide and narrow lights (0646).
  { ...bronze, u: -184, flip: true, w: 128.25, y: 4.84, width: 3.75, height: 2.72, mullions: [0.25, 0.37, 0.6, 0.7, 0.9] },
  { ...bronze, u: -175.4, flip: true, w: 112.4, y: 9.45, width: 7.9, height: 1.15, columns: 8 },
  // North bay.
  { ...bronze, u: -175.4, flip: true, w: 93.05, y: 8.35, width: 11.2, height: 2.1, columns: 12 },
  { ...bronze, u: -175.4, flip: true, w: 91, y: MIDDLE + 0.1, width: 5, height: 2.7, columns: 5, transomFraction: 0.4 },
  // North and yard walls under the overhang: a wide and a narrow light (0656), then the long wall (0657).
  { ...bronze, ...toYard, u: -160.08, w: 89.5, y: 3.9, width: 2.14, height: 5.9, columns: 4, transomFraction: 0.33 },
  { ...bronze, ...toYard, u: -157.32, w: 89.5, y: 3.9, width: 0.84, height: 5.9, columns: 1, transomFraction: 0.33 },
  { ...bronze, u: -155, w: 94.5, y: 4.1, width: 7.5, height: 5.7, columns: 8, transomFraction: 0.3 },
  // Lobby glass (0658): a tall grid below the metal band and a lower one above it, then more of it over the canopy.
  ...[-143, -147.2, -151.4].map((u): FeatureWindow => ({ ...silver, ...toYard, u, w: 107.2, y: 10.35, height: 2.45, transomFraction: 0.5 })),
  ...[-143, -147.2].map((u): FeatureWindow => ({ ...silver, ...toYard, u, w: 107.2, y: 5 })),
  { ...silver, ...toYard, u: -151.4, w: 107.2, y: 6.5, height: 3.5, transomFraction: [0.29, 0.57, 0.8] },
  { ...silver, ...toYard, u: -150.6, w: 107.2, y: 5, width: 1.7, height: 1.2, columns: 2, transomFraction: undefined },
  { ...silver, u: -140.5, w: 110.5, y: 8.75, width: 5.9, height: 4, columns: 5, transomFraction: [0.33, 0.67] },
  // Strip high in the drive-side recess.
  { ...bronze, axis: "w", u: -179.8, w: 149.8, y: 9.3, width: 2.5, height: 1.5, columns: 4 },
];
const doors: FittedDoor[] = [
  { name: "Sarratt Plaza", u: -184, w: 128.2, y: PLAZA, width: 4, height: 2.45, flip: true, glazed: true, storefront: true },
  { name: "Sarratt Upper Lobby", u: -175.4, flip: true, w: 112.4, y: UPPER, width: 7.6, height: 2.45, glazed: true, storefront: "ivory" },
  { u: -175.4, flip: true, w: 97.2, y: MIDDLE, width: 1.9, height: 2.6, glazed: true },
  { name: "Sarratt Cinema", u: -179.8, w: 149.8, axis: "w", y: DRIVE, width: 2.7, height: 2.5, glazed: true, storefront: true },
  { u: -152.5, w: 107.2, ...toYard, y: 3.45, width: 1.2, height: 2.6, glazed: true },
  { u: -163.4, w: 89.5, ...toYard, y: 3.3, width: 1.7, height: 2.6, glazed: true },
];
const signs: FittedSign[] = [
  { u: -184.68, w: 124.5, flip: true, y0: 4.45, width: 2.7, height: 0.62, text: "SARRATT | RAND", subtitle: "STUDENT CENTER", bg: "#9a5743", fg: "#f2e4c7" },
  { u: -137.27, w: 110.2, y0: 8.14, width: 5.2, height: 0.42, text: "SARRATT STUDENT CENTER", bg: "#c3c6c8", fg: "#3b3f43" },
];
const shrubs: NonNullable<Massing["shrubs"]> = [
  ...[-150, -148.3, -146.8, -145, -143.4, -142].map((u, i) => ({ u, w: 105.9, size: [1.5, 1.95 + (i % 3) * 0.12, 1.4] as [number, number, number] })),
  ...[[-183, 88], [-184.5, 91], [-181.6, 86], [-186.5, 94.5], [-188.5, 97], [-197, 104], [-198.5, 116], [-196.5, 119]].map(([u, w], i) =>
    ({ u: u!, w: w!, size: [1.8, 0.95 + (i % 3) * 0.15, 1.6] as [number, number, number] })),
  { u: -183, w: 152.1, size: [1.3, 1, 1.2] },
  { u: -198, w: 132.8, size: [3.6, 2.9, 1.2] },
];

export const sarrattExterior = { volumes, slabs, pavements, beams, featureWindows: windows, doors, signs, shrubs } satisfies Partial<Massing>;
