import type { Boulder, FeatureWindow, FittedBeam, FittedSign, GardenPatch, GardenPlant, GroundPaint, Massing, Slab, SlabTone, Tube } from "./buildingSpecs";

// The annex as it stood before it was taken down in 2025: Street View January 2021 (east) and January 2025 (south west),
// city aerials 2022 and 2023, lidar for the eave (3.0) and ridge (4.8). +u faces the car park, +w the path to Kirkland Place.
const W = -335.95, E = -323.45, N = 322.05, S = 329.35, EAVE = 3;
const OVER = 0.3; // hip roof overhang drawn by addHipRoof
const FRAME: SlabTone = "recSand", STUCCO: SlabTone = "annex24Stucco", TILE: SlabTone = "terracotta", GUTTER: SlabTone = "buttrickBronze";

const TRIM = 0.09, HEAD = 2.52; // every window hangs from one line under the eave
const windows: FeatureWindow[] = [], slabs: Slab[] = [];
/** Small metal window in a taupe frame, two panes wide, with a sill. along is its centre on the wall. Its thin glazing bars are slabs: the built-in ones are 10 cm wide. */
const pane = (side: "n" | "e" | "s" | "w", along: number, height = 1.1): void => {
  const ends = side === "e" || side === "w", at = { n: N, e: E, s: S, w: W }[side], flip = side === "n" || side === "w";
  windows.push({ ...(ends ? { u: at, w: along, axis: "u" } : { u: along, w: at, axis: "w" }), flip, y: HEAD - height, height, width: 0.72,
    columns: 1, transomFraction: [], trim: TRIM, depth: 0.04, trimTone: FRAME, glassTone: side === "e" ? "garlandShade" : "commonsPane" }); // blinds down on the car park side
  const strip = (half: number, y0: number, h: number, proud: number): void => {
    const out: [number, number] = flip ? [at - proud, at] : [at, at + proud], run: [number, number] = [along - half, along + half];
    slabs.push({ ...(ends ? { u: out, w: run } : { u: run, w: out }), y0, h, tone: FRAME });
  };
  const foot = HEAD - height, rows = height < 1 ? 2 : 3, clear = height - 2 * TRIM;
  strip(0.0125, foot + TRIM, clear, 0.105);
  for (let i = 1; i < rows; i++) strip(0.36 - TRIM, foot + TRIM + clear * i / rows - 0.0125, 0.025, 0.105);
  strip(0.38, foot - 0.05, 0.05, 0.11);
  if (side !== "e") strip(0.43, HEAD, 0.06, 0.11); // the car park side has no head moulding
};
pane("e", 327.5); pane("e", 326.4); pane("e", 324.5, 0.75);
pane("w", 324.95); pane("w", 326.05);
for (const u of [-334.65, -331.15, -327.45, -324.75]) pane("s", u);
// Estimate: no photo shows the north side. The courtyard path in the aerials runs to the middle of this wall, so the door sits there.
for (const u of [-334.2, -328.4, -325.6]) pane("n", u);

const gutter = (u: [number, number], w: [number, number]): void => { slabs.push({ u, w, y0: EAVE - 0.1, h: 0.1, tone: GUTTER }); };
gutter([W - OVER, E + OVER], [N - OVER - 0.05, N - OVER + 0.05]);
gutter([W - OVER, E + OVER], [S + OVER - 0.05, S + OVER + 0.05]);
gutter([W - OVER - 0.05, W - OVER + 0.05], [N - OVER, S + OVER]);
gutter([E + OVER - 0.05, E + OVER + 0.05], [N - OVER, S + OVER]);

/** Stucco garden wall along w under a tile coping. */
const gardenWall = (u: number, w: [number, number], top: number): void => {
  slabs.push({ u: [u - 0.13, u + 0.13], w, y0: -1, h: top + 1, tone: STUCCO },
    { u: [u - 0.22, u + 0.22], w, y0: top, h: 0.08, tone: TILE }, { u: [u - 0.11, u + 0.11], w, y0: top + 0.08, h: 0.07, tone: TILE });
};
gardenWall(E - 0.13, [313.3, N], 2.1); // to the garden gate of the house next door, which is off the map
slabs.push({ u: [E - 0.26, E], w: [312.3, 313.3], y0: -1, h: 3.45, tone: STUCCO }); // pier at the gate
gardenWall(-337.2, [312, 322.8], 1.85); // courtyard wall on the lawn side

slabs.push({ u: [-337.1, -336.3], w: [324, 324.8], y0: -0.1, h: 0.95, tone: "recUnit" }); // air conditioner
for (const w of [322.4, 329]) slabs.push({ u: [E, E + 0.14], w: [w - 0.09, w + 0.09], y0: 2.45, h: 0.32, tone: GUTTER }, { u: [E + 0.14, E + 0.15], w: [w - 0.06, w + 0.06], y0: 2.49, h: 0.2, tone: "bcmAmber" }); // wall lamps
const SIGNS_N = [319.6, 315.6]; // on the garden wall
for (const w of SIGNS_N) slabs.push({ u: [E, E + 0.08], w: [w - 0.05, w + 0.05], y0: 1.74, h: 0.2, tone: GUTTER }); // small lamps over them

// Reserved parking signs: three on the building, two on the garden wall, two on posts by the curb (Street View 2021).
const sign = (u: number, w: number, y0 = 1.2): FittedSign => ({ u, w, y0, width: 0.3, height: 0.45, axis: "u", text: "RESERVED\nPARKING\nALL TIMES", bg: "#8a1a2b", fg: "#f1e9e4" });
const POSTS = [331.9, 334.6];
for (const w of POSTS) slabs.push({ u: [-323.15, -323.05], w: [w - 0.05, w + 0.05], y0: -0.1, h: 1.7, tone: "mulch" });
const signs = [...[329.1, 325.78, 323.5].map((w) => sign(E + 0.02, w)), ...SIGNS_N.map((w) => sign(E + 0.02, w)), ...POSTS.map((w) => sign(-322.97, w, 1.15))];

// Iron arch over the garden walk, just past the pier: two hoops tied by short rungs. Ground there is 0.45, the 2.5 m height an estimate.
const beams: FittedBeam[] = [], hoop = (r: number): [number, number][] =>
  [[311.65 - r, 0.3], ...Array.from({ length: 9 }, (_, i): [number, number] => [311.65 - r * Math.cos(Math.PI * i / 8), 2.35 + r * Math.sin(Math.PI * i / 8)]), [311.65 + r, 0.3]];
const bar = (a: [number, number], b: [number, number], size: number): void => { beams.push({ from: [E - 0.13, ...a], to: [E - 0.13, ...b], width: size, depth: size, tone: "iron" }); };
const outer = hoop(0.6), inner = hoop(0.46);
for (const line of [outer, inner]) line.slice(1).forEach((p, i) => bar(line[i]!, p, 0.04));
outer.slice(1, -1).forEach((p, i) => bar(p, inner[i + 1]!, 0.025));
for (let y = 0.6; y < 2.3; y += 0.25) for (const s of [-1, 1]) bar([311.65 + s * 0.6, y], [311.65 + s * 0.46, y + 0.2], 0.025);
bar([311.65, 2.95], [311.65, 3.12], 0.05);

// Grounds, read off the 2022 aerial (about 0.5 m) and kept off the road to the east and the club's lane on Kirkland Place.
type Ring = [number, number][];
const paint = (points: Ring, tone: SlabTone, layer: number, paved = false): GroundPaint => ({ points, tone, layer, ...(paved ? { paved } : {}) });
const box = (u0: number, u1: number, w0: number, w1: number): Ring => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]];
/** White line 0.1 m wide. */
const line = ([u0, w0]: [number, number], [u1, w1]: [number, number]): GroundPaint => {
  const k = 0.05 / Math.hypot(u1 - u0, w1 - w0), du = (w0 - w1) * k, dw = (u1 - u0) * k;
  return paint([[u0 + du, w0 + dw], [u1 + du, w1 + dw], [u1 - du, w1 - dw], [u0 - du, w0 - dw]], "recWhite", 2);
};
const LOT = { w: -322.5, e: -307.5, s: 336.4 }; // the east edge lies outside the aerial: estimate, clear of the road
const HATCH: Ring = [[LOT.w + 0.1, LOT.s - 0.05], [-318.1, 333.4], [-318, LOT.s - 0.05]];
const ground: GroundPaint[] = [
  paint([[LOT.w, 312.3], [-316.1, 310.2], [-312.4, 312.1], [-312.6, 317.5], [-308.6, 321], [LOT.e, 320.7], [LOT.e, LOT.s], [LOT.w, LOT.s]], "recSlot", 0, true),
  ...[333, 329.7, 326.5, 323.4, 320.3, 317.3, 314.2].map((w) => line([LOT.w + 0.1, w], [-317.8, w - 2.8])),
  ...[322.1, 324.8, 327.5, 330.3, 333.1].map((w) => line([-313.1, w], [LOT.e - 0.2, w])),
  ...HATCH.map((p, i) => line(p, HATCH[(i + 1) % 3]!)),
  ...[-321.4, -320.5, -319.6, -318.8].map((u) => line([u, LOT.s - 0.05], [u, LOT.s - 0.05 - (u - LOT.w - 0.1) * 0.69])),
  // Tan path from a wide mouth on Kirkland Place to the road past the car park.
  paint([[-355.5, 328.2], [-355.5, 325.2], [-353.4, 326.1], [-348.6, 328.1], [-343.1, 330.7], [-337.7, 332.5], [-332.3, 334.4], [-326.9, 335.4], [-324.2, 335.5], [-322.7, 336.6], [-315.5, 340.6], [-308.2, 345.3],
    [-309.1, 346.5], [-316.2, 341.7], [-323.1, 337.8], [-327.2, 336.8], [-332.8, 335.3], [-337, 333.8], [-341.8, 332.3], [-345, 332.3], [-346.6, 335.1]], "recRunway", 0, true),
  paint([[-355.5, 328.03], [-341, 339.42], [-341, 339.62], [-355.5, 328.25]], "patio", 1), // curb where it meets the lane
  // Courtyard: terrace between two pale bands, the path to the door and the one along the hedge, mulch between them.
  paint(box(-337, -323.8, 315.5, 321.9), "mulch", 0),
  paint(box(-336.2, -326.6, 311.7, 315.5), "kimptonGreige", 1, true),
  paint(box(-336.2, -326.6, 311.7, 312.1), "patio", 2), paint(box(-336.2, -326.6, 315.1, 315.5), "patio", 2),
  paint(box(-332.3, -331, 315.5, 322), "patio", 1, true),
  paint([[-323.9, 310.9], [-326, 313.3], [-326.7, 315.3], [-326.3, 321.2], [-325.2, 321.2], [-325.5, 315.2], [-325, 313.6], [-323.2, 311.8]], "patio", 2, true),
  // Beds along the car park walls and on the lawn side.
  paint(box(E, LOT.w - 0.15, 312.3, 329.4), "mulch", 0),
  paint([[-337.3, 319.5], [-339.5, 319], [-340.8, 322.5], [-339.8, 326.7], [-336.6, 329.8], [W, S], [W, 322.8], [-337.3, 322.8]], "mulch", 0),
];
/** Curb in short lengths, so that it follows the slope. */
const curb = (from: number, to: number, at: (a: number, b: number) => Pick<Slab, "u" | "w">): void => {
  const n = Math.round((to - from) / 2.5), step = (to - from) / n;
  for (let i = 0; i < n; i++) slabs.push({ ...at(from + i * step, from + (i + 1) * step), onGround: true, h: 0.15, tone: "patio" });
};
curb(312.3, LOT.s, (a, b) => ({ u: [LOT.w - 0.15, LOT.w], w: [a, b] }));
curb(LOT.w - 0.15, LOT.e, (a, b) => ({ u: [a, b], w: [LOT.s, LOT.s + 0.15] }));

const boulders = [[-352.1, 326], [-349, 327.2], [-346.6, 328.3], [-344.5, 329.2]].map(([u, w], i): Boulder => ({ u: u!, w: w!, size: [0.6, 0.4, 1], turn: 23, kind: "limestone", seed: 2401 + i }));
const plants: (GardenPlant | GardenPatch)[] = [
  { kind: "groundcover", points: box(E + 0.12, LOT.w - 0.2, 312.5, 327), seed: 2410, h: 0.25 }, // ivy, bare toward the south corner
  { kind: "groundcover", points: box(W - 0.4, W - 0.05, 325, 329), seed: 2411, h: 0.3 },
  ...[314.3, 316.4, 318.5, 320.6].map((w, i): GardenPlant => ({ kind: "juniper", u: -324.65, w, h: 3 + (i % 2) * 0.3, r: 1, seed: 2420 + i })), // tall hedge behind the garden wall
];

// Rounded tiles over the hips and the ridge. The ridge ends come from the 45 degree hips.
const RUN = (S - N) / 2 + OVER, MID = (N + S) / 2, TOP = EAVE + 1.8, RIDGE: [number, number] = [W - OVER + RUN, E + OVER - RUN];
const cap = (from: Tube["from"], to: Tube["to"]): Tube => ({ from, to, radius: 0.1, tone: TILE });
const caps = [cap([RIDGE[0], MID, TOP], [RIDGE[1], MID, TOP]),
  ...[N - OVER, S + OVER].flatMap((w) => [cap([W - OVER, w, EAVE], [RIDGE[0], MID, TOP]), cap([E + OVER, w, EAVE], [RIDGE[1], MID, TOP])])];

export const B_24TH_ANNEX: Massing = {
  grid: 58.9,
  volumes: [{ u: [W, E], w: [N, S], eave: EAVE, roof: "hip", ridge: 1.8, ridgeAlong: "u", solidWall: "annex24Stucco", roofColor: "terracotta", seamedHip: true, annex24Tiles: true }],
  featureWindows: windows,
  doors: [{ u: -331.7, w: N, y: 0.22, axis: "w", flip: true, width: 1.1, height: 2.2, buttrick: "metal" }], // estimate, see the north windows
  slabs, signs, beams, boulders, plants,
  groundPaint: ground,
  gardenKit: [{ kind: "bin", u: -344, w: 333.2 }],
  fences: [{ points: [[-337.07, 322.4], [W, 322.4]], height: 1.8, pitch: 0.13, y: 0 }], // iron side gate, height estimate
  tubes: [
    ...caps,
    { from: [W, 327, 1.6], to: [W - 0.16, 327, 1.6], radius: 0.125, tone: "recUnit" }, // electric meter, conduit to the air conditioner
    { from: [W - 0.05, 327, 1.5], to: [W - 0.05, 327, 0.6], radius: 0.03, tone: "recUnit" },
    { from: [W - 0.05, 327, 0.6], to: [W - 0.05, 324.8, 0.6], radius: 0.03, tone: "recUnit" },
    { from: [E, 328.7, 2.62], to: [E + 0.12, 328.7, 2.62], radius: 0.09, tone: "white" }, // camera dome
    { from: [W + 0.1, S + 0.08, -0.2], to: [W + 0.1, S + 0.08, EAVE - 0.35], radius: 0.05, tone: GUTTER },
    { from: [W + 0.1, S + 0.08, EAVE - 0.35], to: [W + 0.1, S + OVER, EAVE - 0.05], radius: 0.05, tone: GUTTER },
    { from: [-328.1, S + 0.06, 0], to: [-328.1, S + 0.06, EAVE - 0.3], radius: 0.04, tone: STUCCO },
    { from: [-334.6, 327.2, 3.5], to: [-334.6, 327.2, 4.45], radius: 0.07, tone: "recUnit" }, // roof vents
    { from: [-335.7, 326.4, 3.1], to: [-335.7, 326.4, 3.6], radius: 0.04, tone: "recUnit" },
  ],
};
