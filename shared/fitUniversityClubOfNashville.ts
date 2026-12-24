import type { FeatureWindow, FittedDoor, GardenPlant, GroundPaint, Massing, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";

// The club as it stood before it was taken down in 2025 (Street View January 2021 and January 2025, city aerials 2018, 2022, 2023).
// Heights are lidar: flat roofs 5.8, entrance canopy 5.55, ballroom fascia 6.85 with its apex at 8.4. Openings were measured on the
// Street View photos against the lidar corners; anything marked estimate was not visible in a photo.
const SOUTH = -541.6, NORTH = -489.8, WEST = -77.6, EAST = -33.7, ROOF = 5.8;
const RANGE_N = -499.7, RANGE_E = -37.9, YARD_N = -518.1; // north range, east range and the line where the kitchen wing steps out
const COURT = { s: -522.7, n: -507.9, w: -60.3, e: -46.9 };
const HALL = { s: -541.75, w: -65.3, e: -45.7, wall: 6.12, fascia: 6.85 }; // ballroom under the copper roof
const FLOOR = 1.55; // main floor: north doors and the entrance landing (Street View N, W); the ballroom and south wall sit lower

const BRICK = "brick_uclub_plain"; // blended tan and rose brown brick
const RUST: SlabTone = "recBrown"; // thin strips beside each slit window and the square ornament over it
const FRAME: SlabTone = "buttrickBronze", GLASS: SlabTone = "olinGlass";

const EDGE: SlabTone = "buttrickBronze"; // dark green bronze roof edge

const flat = (u: [number, number], w: [number, number], o: Partial<Volume> = {}): Volume =>
  ({ u, w, eave: ROOF, roof: "flat", roofColor: "uclubGravel", floors: 1, facade: BRICK, blankFacade: BRICK, bands: [], ...o });
const slab = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone, o: Partial<Slab> = {}): Slab => ({ u, w, y0, h, tone, ...o });
const brick = (u: [number, number], w: [number, number], y0: number, h: number): Slab => slab(u, w, y0, h, "brick", { facade: BRICK });

/** A wall seen from outside: axis and flip as on a window, at is its plane. */
interface Wall { axis: "u" | "w"; flip: boolean; at: number }
const S: Wall = { axis: "u", flip: true, at: SOUTH }, N: Wall = { axis: "u", flip: false, at: NORTH };
const W: Wall = { axis: "w", flip: true, at: WEST }, RN: Wall = { ...N, at: RANGE_N }, RE: Wall = { axis: "w", flip: false, at: RANGE_E }, E: Wall = { ...RE, at: EAST };
const CS: Wall = { ...N, at: COURT.s }, CN: Wall = { ...S, at: COURT.n }, CW: Wall = { ...RE, at: COURT.w }, CE: Wall = { ...W, at: COURT.e };

const slabs: Slab[] = [], windows: FeatureWindow[] = [];
/** Box on a wall: a and b along it, out how far it stands proud. */
const onWall = (q: Wall, a: number, b: number, y0: number, h: number, out: number, tone: SlabTone, o: Partial<Slab> = {}): void => {
  const d: [number, number] = q.flip ? [q.at - out, q.at + 0.02] : [q.at - 0.02, q.at + out];
  slabs.push(q.axis === "u" ? slab(d, [a, b], y0, h, tone, o) : slab([a, b], d, y0, h, tone, o));
};
const pane = (q: Wall, along: number, y: number, top: number, width: number, o: Partial<FeatureWindow> = {}): void => {
  windows.push({ ...(q.axis === "u" ? { u: q.at, w: along } : { u: along, w: q.at }), axis: q.axis, flip: q.flip,
    y, height: top - y, width, columns: 1, trim: 0.05, trimTone: FRAME, glassTone: GLASS, ...o });
};
const HEAD = 5.15; // slit head and the dark brick course that runs through at that height
const strips = (q: Wall, along: number, foot: number, width: number): void => {
  for (const side of [-1, 1]) {
    const at = along + side * (width / 2 + 0.06);
    onWall(q, at - 0.05, at + 0.05, foot, 5.72 - foot, 0.07, RUST);
  }
  // Raised square of header bricks with a dark centre.
  onWall(q, along - 0.25, along + 0.25, 5.27, 0.38, 0.05, RUST);
  onWall(q, along - 0.19, along + 0.19, 5.32, 0.28, 0.08, "stripBrick");
  onWall(q, along - 0.08, along + 0.08, 5.4, 0.12, 0.1, RUST);
};
/** Tall dark window from near the ground to the head course, top light and low panel split off by thin bars. */
const slit = (q: Wall, along: number, foot: number, width = 1, columns = 1): void => {
  pane(q, along, foot, HEAD, width, { columns, transomFraction: foot < 1 ? [0.2, 0.9] : 0.89 });
  strips(q, along, foot, width);
};

for (const [u, foot] of [[-538.8, 0.7], [-535.7, 0.75], [-532.65, 0.8], [-529.55, 1.3], [-526.5, 1.7], [-523.4, 1.7], [-520.35, 1.7]] as const) slit(W, u, foot);
for (const u of [-507.5, -504.55, -501.5, -498.4, -495.35, -492.3]) slit(W, u, 1.7); // the four northern ones hide behind trees: rhythm of the rest
for (const w of [-75.1, -71.7, -68.3]) slit(S, w, 0.4);
for (const w of [-44.05, -40.6, -37.15]) slit(S, w, 0.75, 0.9);
onWall(S, -68.75, -67.85, 0.4, 0.75, 0.14, "white"); // white panel at the foot of the window beside the ballroom
for (const w of [-58.7, -52.95, -47.05, -41.2]) slit(RN, w, 1.65, 1.95, 2);
for (const w of [-67.6, -70.1]) slit(N, w, 1.65, 1.05);
for (const w of [-72.55, -74.95]) { // white framed dark light over each back door
  pane(N, w, FLOOR + 2.34, HEAD, 1.1, { trimTone: "white", trim: 0.07 });
  strips(N, w, FLOOR, 1.2);
}
for (const u of [-503.1, -506.2, -509.3, -512.4, -515.5]) slit(RE, u, 1.7); // estimate: the aerials show only the marks on the roof edge
for (const u of [-537.4, -534.95, -532.45, -529.95, -527.45]) { // small kitchen windows with stone sills
  pane(E, u, 3.45, 4.36, 0.88, { trim: 0.07, trimTone: "recBrown" });
  onWall(E, u - 0.5, u + 0.5, 3.36, 0.08, 0.09, "patio");
}

// Ballroom front: five full height bays between brick piers; the bars split each into three lights with a tall middle row.
const BAYS = [-63.45, -59.8, -56.15, -52.5, -48.85], HALL_S: Wall = { ...S, at: HALL.s };
const bay = (q: Wall, w: number, foot: number, top: number, transoms: number[], trimTone: SlabTone = FRAME): void =>
  pane(q, w, foot, top, 2.98, { columns: 3, transomFraction: transoms, trim: 0.06, trimTone });
for (const w of BAYS) {
  if (w !== BAYS[2]) { bay(HALL_S, w, 0.1, 5.95, [0.32, 0.8], "uclubFrame"); continue; }
  bay(HALL_S, w, 2.98, 5.95, [0.606], "uclubFrame"); // over the terrace doors
  onWall(HALL_S, w - 1.49, w + 1.49, 2.6, 0.4, 0.15, GLASS); // glass between the door head and that window
}
for (const w of [-65.28, ...BAYS.slice(1).map((b) => b - 1.825), -47.02]) {
  slabs.push(brick([HALL.s - 0.32, HALL.s + 0.05], [w - 0.32, w + 0.32], -0.6, HALL.wall + 0.6));
}
// Court side of the ballroom and the court fronts: estimate, no photo looks in. The north door is on the aerials.
for (const w of BAYS.slice(2, 4)) bay(CS, w, 1.7, 5.4, [0.75]);
bay(CS, -58.6, 1.7, 5.4, [0.75]);
bay(CS, -49, 1.7, 5.4, [0.75]);
for (const u of [-519.6, -515.9, -512.2]) pane(CW, u, 1.7, HEAD, 2.6, { columns: 3, transomFraction: 0.85 });
for (const u of [-519.6, -515.9, -512.2]) slit(CE, u, 1.7);
for (const w of [-59.2, -51.6, -48.6]) slit(CN, w, 1.7);
pane(CN, -55.4, 3.9, HEAD, 2.6, { columns: 3 });

// Dark head course and the thin green metal roof edge, wall by wall.
const runs: [Wall, number, number][] = [
  [W, SOUTH, -518.3], [W, -517.3, -513.3], [W, -512.3, NORTH], [S, WEST, -65.65], [S, -46.65, EAST], [N, WEST, -64.2], [RN, -64.2, RANGE_E],
  [{ ...RE, at: -64.2 }, RANGE_N, NORTH], [RE, YARD_N, RANGE_N], [E, SOUTH, YARD_N], [{ ...N, at: YARD_N }, RANGE_E, EAST],
  [CN, COURT.w, COURT.e], [CW, COURT.s, COURT.n], [CE, COURT.s, COURT.n],
];
for (const [q, a, b] of runs) {
  onWall(q, a, b, HEAD, 0.06, 0.025, "recBrown");
  onWall(q, a, b, ROOF - 0.07, 0.13, 0.09, EDGE);
}
slabs.push(slab([YARD_N - 0.12, YARD_N + 0.12], [COURT.e, RANGE_E], ROOF, 0.1, "verdigris")); // roof joint

// Copper fascia round the ballroom, set out over the piers.
const F = { u: [HALL.s - 0.85, COURT.s + 0.2] as [number, number], w: [HALL.w - 0.4, HALL.e + 0.4] as [number, number], h: HALL.fascia - HALL.wall };
slabs.push(slab(F.u, F.w, HALL.wall, F.h, "copperGreen"));
for (let w = F.w[0] + 0.42; w < F.w[1]; w += 0.61) slabs.push(slab([F.u[0] - 0.03, F.u[0] + 0.02], [w - 0.02, w + 0.02], HALL.wall, F.h, "verdigris"));

// West entrance: flat canopy to the drive on four posts, landing with steps down to the curb, dark glazed front between two light slots.
const DOOR = -515.3, CAN = { u: [-518.2, -512.4] as [number, number], w: [-83.4, WEST] as [number, number] };
slabs.push(
  slab([CAN.u[0] - 0.05, CAN.u[1] + 0.05], [CAN.w[0] - 0.05, CAN.w[0] + 0.1], 5.45, 0.15, EDGE),
  ...CAN.u.map((u, i) => slab([u - (i ? 0.1 : 0.05), u + (i ? 0.05 : 0.1)], [CAN.w[0], WEST], 5.45, 0.15, EDGE)),
  slab([CAN.u[0] + 0.3, CAN.u[1] - 0.3], [-81.75, WEST], 0.2, FLOOR - 0.2, "patio"),
  ...CAN.u.flatMap((u, i) => [-83.1, -78].map((w): Slab => { const at = u + (i ? -0.25 : 0.25); return slab([at - 0.09, at + 0.09], [w - 0.09, w + 0.09], 0, 4.62, FRAME); })),
);

// Terrace on Garland Avenue: low brick wall, covered gate over the walk, the steps at its west end.
const GATE: [number, number] = [-67.6, -65.8], TW = -548.75;
slabs.push(
  brick([TW - 0.16, TW + 0.16], [-71.2, GATE[0]], -0.8, 1.42), brick([TW - 0.16, TW + 0.16], [GATE[1], -46.2], -0.8, 1.42),
  brick([TW, SOUTH], [-46.36, -46.04], -0.8, 1.42), brick([-547, SOUTH], [-76.5, -76.2], -0.8, 1.42), brick([-547.15, -546.85], [-76.5, -71], -0.8, 1.42),
  slab([-548.6, -547.1], [-74.2, -71.2], -0.75, 0.62, "patio"), // platform and steps toward the corner, heights estimate
  ...[0, 1, 2].map((i): Slab => slab([-548.6, -547.1], [-74.6 - i * 0.4, -74.2 - i * 0.4], -0.9, 0.65 - i * 0.14, "patio")),
  // Gate: dark red side panels on the wall line under a small hipped copper roof.
  ...GATE.flatMap((w) => [slab([TW - 0.7, TW + 0.7], [w - 0.06, w + 0.06], -0.6, 2.3, "zerfossRust")]),
  slab([TW - 0.95, TW + 0.95], [GATE[0] - 0.25, GATE[1] + 0.25], 1.7, 0.14, "verdigris"),
);

// East service yard, paved up to the road that now crosses its east half: brick screen walls, the railed concrete curb along the kitchen wall, louver, vent, pipes and the condenser.
slabs.push(
  brick([-541.45, -541.15], [EAST, -31.9], 0, 2.24),
  brick([-518.15, -517.85], [EAST, -24.9], 0, 3.1), // height estimate from its shadow, 2018 aerial
  slab([-537.3, -523.6], [-32.05, -31.75], 0.4, 1.0, "patio"),
  slab([-537.2, -523.6], [EAST, -32.05], 0.4, 0.75, "bensonDark"), // the stair well beside the wall is drawn as a dark floor
  slab([-530.4, -527.9], [-31.7, -29.3], 0.6, 1.75, "garlandMetal"),
  slab([-530.2, -528.1], [-31.5, -29.5], 2.35, 0.05, "bensonDark"),
);
onWall(E, -529.7, -526.9, 1.15, 0.7, 0.06, "garlandMetal");
for (let i = 0; i < 5; i++) onWall(E, -529.7, -526.9, 1.2 + i * 0.14, 0.04, 0.1, "bensonDark");
onWall(E, -530.99, -530.89, 1.2, 4.75, 0.12, "garlandMetal");
onWall(E, -529.02, -528.58, 1.25, 0.5, 0.4, "garlandMetal"); // box at the foot of the large pipe
for (const u of [-539, -533.75, -529.2]) onWall(E, u - 0.18, u + 0.18, 3.95, 0.14, 0.16, "bensonDark");
onWall(RN, -44.4, -44.1, 4.5, 0.12, 0.14, "white");
onWall(RN, -50.2, -49.9, 4.5, 0.12, 0.14, "white");
onWall(N, -71.55, -71.2, 4.25, 0.16, 0.16, "white");

// Roof: drains and vents where the aerials show them, sizes estimate.
for (const [u, w] of [[-495.7, -71.1], [-509.3, -71.1], [-520.9, -71.4], [-534.8, -71.4], [-503.2, -53.4], [-508.8, -42.4], [-521.6, -40.6], [-534.7, -40.7]] as const) {
  slabs.push(slab([u - 0.4, u + 0.4], [w - 0.4, w + 0.4], ROOF, 0.05, "bensonDark"));
}
slabs.push(slab([-533.7, -532.1], [-38.2, -36.6], ROOF, 0.85, "garlandMetal"));
/** Large grey pipe: up the wall, a bend at its top, then north over the window into the wall. Its end lies outside the photo: estimate. */
const PIPE: Tube["from"][] = [[-528.8, EAST + 0.22, 1.7], [-528.8, EAST + 0.22, 4.55], [-528.7, EAST + 0.22, 4.82], [-528.43, EAST + 0.22, 4.92], [-526.6, EAST + 0.22, 4.92], [-526.45, EAST - 0.05, 4.92]];
const pipe = PIPE.slice(1).map((to, i): Tube => ({ from: PIPE[i]!, to, radius: 0.12, tone: "garlandMetal" }));
/** Dark caps over the four hips of the copper roof, eave corner to apex. */
const HIP = { u: (F.u[0] + F.u[1]) / 2, w: (F.w[0] + F.w[1]) / 2, y: HALL.fascia + 1.55 };
const hips = F.u.flatMap((u, i) => F.w.map((w, j): Tube => ({ from: [u + (i ? 0.3 : -0.3), w + (j ? 0.3 : -0.3), HALL.fascia + 0.03], to: [HIP.u, HIP.w, HIP.y + 0.03], radius: 0.07, tone: "uclubHip" })));
/** Lamps on the island beside the west drive (Street View W, 2023 aerial): post, neck and wide cap, 5 m estimate. The third number is the ground there. */
const lamps = ([[-491.7, -94.2, 0.6], [-512.6, -94.3, -0.1], [-534.5, -94.5, -0.75]] as const).flatMap(([u, w, g]): Tube[] => [
  { from: [u, w, g - 0.4], to: [u, w, g + 4.4], radius: 0.1, tone: "mulch" },
  { from: [u, w, g + 4.4], to: [u, w, g + 4.85], radius: 0.13, endRadius: 0.2, tone: "divinitySlat" },
  { from: [u, w, g + 4.85], to: [u, w, g + 5], radius: 0.5, endRadius: 0.3, tone: "divinitySlat" },
]);
const vent = (u: number, w: number, y: number, h: number): Tube => ({ from: [u, w, y], to: [u, w, y + h], radius: 0.42, tone: "white" });
/** Columnar evergreens between the west windows (2022 aerial, Street View W), about 3 m. */
const evergreens = [[-537, -79.6], [-533.9, -80.2], [-530.9, -80.2], [-528, -80.1], [-524.8, -79.1], [-508.9, -78.9], [-502.8, -78.9], [-499.7, -79], [-496.9, -78.9], [-493.7, -78.9]]
  .map(([u, w], i): Tube => ({ from: [u!, w!, 0.2], to: [u!, w!, 3.5 + (i % 3) * 0.35], radius: 0.68, endRadius: 0.1, tone: "ivy" }));

const doors: FittedDoor[] = [
  { name: "University Club", u: DOOR, w: WEST, axis: "w", flip: true, y: FLOOR, width: 1.9, height: 2.85, glazed: true, storefront: "uclub" },
  { name: "terrace", u: HALL.s, w: BAYS[2]!, flip: true, y: 0.1, width: 1.0, height: 2.45, glazed: true, storefront: "uclub" }, // estimate: the aerials show a threshold at the middle bay
  ...[-72.55, -74.95].map((w): FittedDoor => ({ name: "north", u: NORTH, w, y: FLOOR, width: 1.0, height: 2.2, paint: "cream", glazed: true })),
  { name: "annex", u: -496.1, w: -62, y: FLOOR, width: 0.95, height: 2.15, paint: "cream" },
  { name: "court", u: COURT.n, w: -55.4, flip: true, y: 1.65, width: 1.9, height: 2.15, glazed: true },
  { name: "kitchen", u: -521, w: EAST, axis: "w", y: 1.65, width: 1.0, height: 2.1, buttrick: "metal" }, // estimate
];

// Grounds, traced on the 2023 city aerial and kept clear of every road and walk in paths.json.
type Ring = [number, number][];
const paint = (points: Ring, tone: SlabTone, layer: number, paved = false): GroundPaint => ({ points, tone, layer, ...(paved ? { paved } : {}) });
const bed = (points: Ring): GroundPaint => paint(points, "mulch", 4); // layer 4 lies over the pavements
const rect = (a: number, b: number, c: number, d: number): Ring => [[a, c], [b, c], [b, d], [a, d]];
const DRIVE_E: Ring = [[-486, -85], [-492, -84.5], [-506.4, -83.6], [-512, -83.5], [-524.5, -83.5], [-529.6, -83.7], [-536.3, -84.3], [-543.2, -85.5], [-546, -87.3]];
const DRIVE_W: Ring = [[-542.7, -91.2], [-529.3, -88.9], [-520, -88.6], [-510, -88.3], [-502.6, -88.7], [-487.7, -90.3]];
/** Pale curb line, 0.2 m wide, along an edge that runs mostly north and south. Flat, so cars and players do not catch on it. */
const curb = (line: Ring): GroundPaint => paint([...line.map(([u, w]): [number, number] => [u, w - 0.1]), ...[...line].reverse().map(([u, w]): [number, number] => [u, w + 0.1])], "patio", 1);
const asphalt = [
  // North lane from the end of the lot road to the club's back walks, and the drive past the canopy.
  paint([[-478.6, -107.7], [-478, -85.8], [-477.9, -57], [-484.4, -57], [-484.4, -64.8], [-484.1, -82.5], ...DRIVE_E, [-547.2, -91], [-547.7, -96], [-544.5, -96.5], ...DRIVE_W, [-483.6, -92.5], [-483, -97], [-483.4, -100.3], [-484.4, -107.7]], "recSlot", 0, true),
  // Lot west of the island, up to the east edge of its road.
  paint([[-484.4, -107.7], [-483.4, -100.3], [-487.4, -100.2], [-539.8, -100.2], [-542.9, -100.6], [-544.5, -97.5], [-544.5, -96.5], [-547.7, -96], [-547.1, -106.3], [-547.1, -114.3], [-548.3, -122.2], [-487, -121.3], [-487, -109.5]], "recSlot", 0, true),
];
const garden = [
  paint([[-484.4, -62.3], [-484.4, -57.6], [-487.2, -54.9], [-487.9, -50.2], [-486.2, -49.2], [-487.3, -45.3], [-490.4, -38.3], [-491.3, -37.5], [-493.7, -38.7], [-495.5, -39.9], [-497.5, -40.5], [-496.8, -43.1], [-494.5, -48.4], [-492.7, -52.2], [-490.1, -52], [-490.3, -57], [-491.5, -59.8], [-489.8, -62]], "kimptonGreige", 0, true),
  paint([[-493.7, -38.7], [-503.4, -23.9], [-506, -23.9], [-495.5, -39.9]], "kimptonGreige", 0, true), // path to the road
];
// Six raised planter boxes in two rows, 0.5 m tall (estimate), set askew to the building.
for (const [u, w] of [[-488.2, -47.7], [-489.9, -43.8], [-491.5, -40.4], [-491.9, -49.5], [-493.7, -45.7], [-495.2, -41.9]] as const) {
  slabs.push({ u: [u - 0.6, u + 0.6], w: [w - 1.3, w + 1.3], turn: 22, onGround: true, h: 0.5, tone: "deck" },
    { u: [u - 0.48, u + 0.48], w: [w - 1.18, w + 1.18], turn: 22, onGround: true, h: 0.52, tone: "mulch" });
}
const plant = (kind: GardenPlant["kind"], u: number, w: number, h: number, r: number): GardenPlant => ({ kind, u, w, h, r, seed: Math.round(-u * 10 - w) });
const plants = [
  plant("evergreen", -509.9, -49.3, 2.6, 2), plant("evergreen", -520.2, -49.3, 2.6, 2), // court, north and south ends of its bed
  ...[-512.8, -515, -517.2].map((u) => plant("brownMound", u, -48.4, 1.2, 1.1)),
  ...[-64.3, -62.1, -59.8, -57.6, -55.4, -53.1, -50.9, -48.6].map((w, i) => plant("brownMound", -547.3 + (i % 2) * 0.25, w, 1.1, 1.05)), // terrace hedge
];

export const UNIVERSITY_CLUB_OF_NASHVILLE: Massing = {
  grid: 7.2, baseH: 0, closedEaves: true,
  volumes: [
    // West wing, with the two open light slots either side of the entrance hall.
    flat([SOUTH, NORTH], [WEST, COURT.w], { outline: [
      [SOUTH, WEST], [-518.2, WEST], [-518.2, -72.6], [-517.4, -72.6], [-517.4, WEST], [-513.2, WEST], [-513.2, -72.6], [-512.4, -72.6], [-512.4, WEST],
      [NORTH, WEST], [NORTH, -64.2], [RANGE_N, -64.2], [RANGE_N, COURT.w], [COURT.s, COURT.w], [COURT.s, HALL.w], [SOUTH, HALL.w]] }),
    flat([COURT.n, RANGE_N], [COURT.w, RANGE_E]),
    flat([YARD_N, COURT.n], [COURT.e, RANGE_E]),
    flat([SOUTH, YARD_N], [COURT.e, EAST]),
    flat(CAN.u, CAN.w, { y0: 4.62, eave: 5.55 }), // entrance canopy
    flat([RANGE_N, -496.1], [-64.2, -60.8], { eave: 4.7 }), // low link in the north corner
    flat([HALL.s, COURT.s], [HALL.w, HALL.e], { eave: HALL.wall }),
    { u: [HALL.s - 0.85, COURT.s + 0.2], w: [F.w[0], F.w[1]], y0: HALL.fascia - 0.02, eave: HALL.fascia, roof: "hip", ridge: 1.55, solidWall: "teal", roofColor: "verdigris", seamedHip: true, uclubSoftSeams: true },
  ],
  featureWindows: windows, doors, slabs,
  spires: [{ u: TW, w: (GATE[0] + GATE[1]) / 2, y: 1.84, half: 0.95, h: 0.4 }],
  tubes: [vent(-506.4, -69.2, ROOF, 0.45), vent(-530.8, -44, ROOF, 0.45), { from: [-532.7, EAST, 1.95], to: [-532.7, EAST + 0.22, 1.95], radius: 0.24, tone: "garlandMetal", mouth: "bensonDark" }, ...evergreens, ...pipe, ...hips, ...lamps],
  stairs: [{ u: DOOR, w: -81.75, axis: "w", flip: true, width: 4.4, minW: 4.4, y0: 0.75, rise: FLOOR - 0.75, risers: 5, tread: 0.32, landing: 0.05, bare: true, tone: "patio", rails: true }],
  fences: [
    { points: [[-537.3, -31.9], [-523.6, -31.9]], height: 0.95, pitch: 1.6, y: 1.4 },
    ...[CAN.u[0] + 0.35, CAN.u[1] - 0.35].map((u) => ({ points: [[u, -81.7], [u, -77.7]] as [number, number][], height: 0.95, pitch: 0.7, y: FLOOR })),
  ],
  pavements: [
    { points: [[COURT.s, COURT.w], [COURT.n, COURT.w], [COURT.n, COURT.e], [COURT.s, COURT.e]], tone: "patio" },
    { points: [[-548.6, -71], [-547.1, -71], [-546.9, -69.2], [-541.8, -69.2], [-541.8, -46.3], [-548.6, -46.3]], tone: "patio" }, // terrace
    { points: [[-541.2, EAST], [-518.2, EAST], [-518.2, -24.6], [-541.2, -30], [-550, -32.1], [-541.2, -32.1]], tone: "patio" }, // service yard and what the road leaves of its drive to Garland Avenue
    { points: [[-513.8, -100], [-515.2, -100], [-516, -88.6], [-514.4, -88.6]], tone: "redBrick" }, // brick walk over the island, across from the entrance
  ],
  walks: [
    { points: [[-549.6, -66.7], [-554, -66.7]], width: 1.4 },
    { points: [[-489.8, -72.55], [-484.3, -72.45]], width: 1.7 }, { points: [[-489.8, -74.95], [-484.3, -74.75]], width: 1.7 },
  ],
  plants,
  groundPaint: [
    ...asphalt, ...garden, curb(DRIVE_E), curb(DRIVE_W),
    // Planting beds along the west walls, the ballroom, the terrace and the court.
    ...[rect(-541, -518.6, -80.9, WEST), rect(-512, -490, -80.2, WEST), rect(-543, -541.8, -65.6, -57.9), rect(-543, -541.8, -54.4, -46.4),
      rect(-548.5, -546, -65.5, -46.5), rect(-546.7, -541.8, -76.1, -69.3),
      [[-508, -53.8], [-509.6, -53.7], [-510.3, -50.6], [-516, -49.9], [-519.8, -50.6], [-521.2, -53.5], [-522.6, -53.5], [-522.6, COURT.e], [-508, COURT.e]] satisfies Ring,
      rect(-509.4, -508, -60.2, -57.5)].map(bed),
  ],
};
