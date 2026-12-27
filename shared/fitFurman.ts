import type { FeatureWindow, Massing, Slab, Volume } from "./buildingSpecs";

// Furman Hall. Grid 57.7: +u bearing 57.7, +w bearing 147.7. The front (arched entrance between two
// octagonal turrets) faces +w. Plan and roof heights come from the OSM ring and USGS lidar (lidar-massing.json
// reported 17.5 m wings, 8.1 m rear block, 20.7 to 21 m turret tops). ESTIMATED from photos, not measured: floor
// bands at 1.6 (raised basement), 5.8, 9.9, 13.9 m; entrance arch size; stair rise; eave band height; gable stub
// size and count; rear screen wall (the north terrace wall seen in sv-north-h180 is judged to be this same wall, so it is not duplicated); height and gate position.
const bands = [1.6, 5.8, 9.9, 13.9];
const wing = (u: [number, number], w: [number, number], eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", roofColor: "gravel", coping: true, quoins: true, bands: bands.filter((b) => b < eave), ...extra });

const WING_EAVE = 17.8;
const EAVE_BAND = 1.2;
const STUB_H = 1.6;
const longFaces = [{ face: 73.5, out: -1 }, { face: 120.6, out: 1 }] as const;
const longSpan: [number, number] = [80.3, 107.9];
const bayCenters = [0, 1, 2, 3, 4].map((k) => 83.2 + k * 5.5);

// Dark metal eave band on the long wings plus Flemish gable stubs (5 per long eave) rising above the plain parapet.
const eaveSlabs: Slab[] = longFaces.filter(f => f.out > 0).flatMap(({ face, out }) => {
  const u: [number, number] = out < 0 ? [face - 0.2, face + 0.5] : [face - 0.5, face + 0.2];
  // Stepped Flemish stub: three steps, each 0.6 m taller and narrower.
  const stubs = bayCenters.flatMap((c) => [0.9, 0.6, 0.3].map((half, i): Slab =>
    ({ u, w: [c - half, c + half], y0: WING_EAVE + i * (STUB_H / 3), h: STUB_H / 3, tone: "stone" })));
  return [{ u, w: longSpan, y0: WING_EAVE - EAVE_BAND, h: EAVE_BAND, tone: "slate" } satisfies Slab, ...stubs];
});

// Arched triple-light basement row on both long faces, one group per bay (SW and NE photos).
const basement: FeatureWindow[] = longFaces.flatMap(({ face, out }) =>
  bayCenters.map((c): FeatureWindow => ({
    u: face, w: c, axis: "u", flip: out < 0, y: 0.3, width: 3.2, height: 1.3, arch: 0.5, columns: 3, })));

const screen = (u: [number, number]): Slab => ({ u, w: [70.6, 71.4], y0: 0, h: 2, tone: "stone", cap: true });
const pier = (u: number): Slab => ({ u: [u - 0.4, u + 0.4], w: [70.3, 71.7], y0: 0, h: 2.5, tone: "stone", cap: true });

// IMG_5558, the sculpture-facing wing. The three storeys above the basement
// have separate dark sashes, broad stone piers and a deep seamed metal brow.
const west: Slab[] = [
  { u: [73.36, 73.54], w: longSpan, y0: 1.56, h: 13.94, facade: "limestone_calhoun" },
  { u: [72.91, 73.55], w: longSpan, y0: 15.36, h: 0.23, tone: "iron" },
];
for (const y of [1.62, 6.05, 10.76])
  west.push({ u: [73.23, 73.38], w: longSpan, y0: y, h: 0.15, tone: "limestone" });
for (const c of bayCenters) {
  for (const [y, h] of [[2.35, 2.88], [6.87, 3.02], [10.95, 4.38]] as const) {
    west.push({ u: [73.16, 73.4], w: [c - 1.66, c + 1.66], y0: y - 0.13, h: 0.13, tone: "limestone" });
    for (const offset of [-1.05, 0, 1.05]) {
      const w = c + offset;
      west.push(
        { u: [73.28, 73.37], w: [w - 0.45, w + 0.45], y0: y, h, tone: "iron" },
        { u: [73.25, 73.29], w: [w - 0.38, w + 0.38], y0: y + 0.09, h: h - 0.18, tone: "garlandPane" },
        { u: [73.22, 73.26], w: [w - 0.39, w + 0.39], y0: y + h * 0.47, h: 0.065, tone: "iron" },
      );
    }
    for (const offset of [-0.525, 0.525])
      west.push({ u: [73.13, 73.37], w: [c + offset - 0.085, c + offset + 0.085], y0: y, h, tone: "limestone" });
  }
}
for (const w of [85.95, 96.95, 102.45])
  west.push({ u: [73.13, 73.36], w: [w - 0.056, w + 0.056], y0: 0, h: 15.4, tone: "garlandBronze" });

export const FURMAN: Massing = {
  grid: 57.7,
  baseH: 1.4, baseTone: "stone", // raised basement course (SW and NE photos)
  volumes: [
    wing([73.5, 86.5], longSpan, WING_EAVE, { quoins: false, bands: [1.6, 6.05, 10.76] }),
    { u: [72.88, 73.68], w: longSpan, y0: 15.54, eave: 15.63, slopeU: 2.28,
      roof: "flat", roofColor: "stadiumCharcoal", solidWall: "stadiumCharcoal", smoothRoof: false },
    wing([86.5, 107.6], [93.4, 109.2], 18.2),
    wing([107.6, 120.6], [80.2, 108.3], 17.9),
    wing([86.6, 107.6], [73.3, 93.4], 8.5, { roofColor: "membrane", quoins: false }),
    // Two short octagonal turrets with crenellated tops (Furman_Hall.png).
    wing([87.9, 92.5], [106.5, 110.7], 22.2, { chamfer: 1.05, parapet: true, bands: [1.6, 5.8, 9.9, 13.9, 17] }),
    wing([100.5, 105.7], [106.5, 110.7], 22.3, { chamfer: 1.1, parapet: true, bands: [1.6, 5.8, 9.9, 13.9, 17] }),
    // Crenellated gable bay above the entrance between the turrets (postcard), ESTIMATED top 23 m with the stone cap slab.
    wing([92.5, 100.5], [102, 109.2], 21.2, { parapet: true, roofColor: "gravel" }),
  ],
  // Round-headed recess 3.3 x 4.6 m, 0.5 m deep, with a glazed door, between the turrets (wiki-2022).
  doors: [
    { u: 96.5, w: 109.2, y: 1.3, axis: "w", width: 2.1, height: 2.65, paint: "black", glazed: true },
    { u: 73.5, w: 87.01, y: 0, axis: "u", flip: true, width: 1.68, height: 2.25, paint: "black", glazed: true },
    { u: 120.6, w: 101.08, y: 0, axis: "u", width: 1.8, height: 2.25, paint: "black", glazed: true },
  ],
  stairs: [{ u: 96.5, w: 112.4, axis: "w", width: 4, rise: 1.3, tread: 0.8, light: true, rails: true }],
  featureWindows: [
    { u: 96.5, w: 109.2, axis: "w", y: 1.4, width: 3.3, height: 4.6, arch: 1.6, depth: 0.5, columns: 1, profile: "sash", clearGlass: true },
    // Tall arched window above the entrance (aerial and front photos).
    { u: 96.5, w: 109.2, axis: "w", y: 6.6, width: 2.6, height: 5.2, arch: 1.2, columns: 3, profile: "tracery" },
    ...basement,
  ],
  slabs: [
    // Flat entrance landing about 6 m wide with two low planter walls (wiki-2022).
    { u: [93.5, 99.5], w: [109.2, 112.4], y0: 0, h: 1.3, tone: "stone", foundation: true, facadeGrade: true },
    { u: [93.5, 94.3], w: [109.4, 112.4], y0: 1.3, h: 0.8, tone: "stone", cap: true },
    { u: [98.7, 99.5], w: [109.4, 112.4], y0: 1.3, h: 0.8, tone: "stone", cap: true },
    { u: [95.5, 97.5], w: [108.7, 109.4], y0: 21.2, h: 1.8, tone: "stone" }, // gable peak of the central bay
    ...eaveSlabs, ...west,
    // Rear screen wall with a 2.5 m gate gap at u 88 to 90.5 and piers about every 6 m.
    screen([70, 88]), screen([90.5, 100]), ...[70, 76, 82, 88, 90.5, 96, 100].map(pier),
  ],
};
