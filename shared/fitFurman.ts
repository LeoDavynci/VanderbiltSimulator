import type { FeatureWindow, Massing, Slab, SlabTone, Volume } from "./buildingSpecs";

// Furman Hall. Grid 57.7: +u bearing 57.7, +w bearing 147.7. The front (arched entrance between two
// octagonal turrets) faces +w. Plan and roof heights come from the OSM ring and USGS lidar (lidar-massing.json
// reported 17.5 m wings, 8.1 m rear block, 20.7 to 21 m turret tops). ESTIMATED from photos, not measured: floor
// bands at 1.6 (raised basement), 6.05, 10.76 m; entrance arch size; stair rise; eave band height; gable stub
// size and count; rear screen wall (the north terrace wall seen in sv-north-h180 is judged to be this same wall, so it is not duplicated); height and gate position.
const bands = [1.6, 6.05, 10.76];
const wing = (u: [number, number], w: [number, number], eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", roofColor: "gravel", coping: true, facade: "limestone_calhoun", blankFacade: "limestone_calhoun", bands: bands.filter((b) => b < eave), ...extra });

const longFaces = [{ face: 73.5, out: -1 }, { face: 120.6, out: 1 }] as const;
const longSpan: [number, number] = [80.3, 107.9];
const screen = (u: [number, number]): Slab => ({ u, w: [70.6, 71.4], y0: 0, h: 2, tone: "stone", cap: true });
const pier = (u: number): Slab => ({ u: [u - 0.4, u + 0.4], w: [70.3, 71.7], y0: 0, h: 2.5, tone: "stone", cap: true });

// The six groups on each long elevation follow the registered room plans.
// Apply the sculpture court's divided lights and projecting stone sills
// to the returns as well. Grouped panes share one frame and glazing surface.
const windows: FeatureWindow[] = [];
const trim: Slab[] = [];
type Face = { axis: "u" | "w"; at: number; flip: boolean };
const side = (at: number, flip: boolean): Face => ({ axis: "u", at, flip });
const end = (at: number, flip: boolean): Face => ({ axis: "w", at, flip });
function ledge(f: Face, a: number, b: number, y0: number, h: number, depth: number, tone: SlabTone): void {
  const across: [number, number] = [a, b], out: [number, number] = f.flip ? [f.at - depth, f.at] : [f.at, f.at + depth];
  trim.push({ u: f.axis === "u" ? out : across, w: f.axis === "u" ? across : out, y0, h, tone });
}
const rows = [[2.94, 2.29], [6.87, 3.02], [11.36, 3.88]] as const;
function lights(f: Face, c: number, width: number, columns = 3, highOnly = false) {
  const pos = f.axis === "u" ? { u: f.at, w: c } : { u: c, w: f.at };
  for (const [y, height] of rows) {
    if (highOnly && y < 10) continue;
    windows.push({ ...pos, axis: f.axis, flip: f.flip, width, height, y, columns,
      trimTone: "limestone", trim: 0.095, profile: "sash" });
    ledge(f, c - width / 2 - 0.12, c + width / 2 + 0.12, y - 0.18, 0.18, 0.27, "limestone");
  }
}
for (const { face, out } of longFaces) {
  const f = side(face, out < 0);
  const [a, b] = out < 0 ? longSpan : [80.2, 108.3];
  for (const c of [83.35, 87.75, 92.2, 96.65, 101.05, 105.5]) lights(f, c, 2.9);
  // Omit the low arch at the language centre and east walk doors.
  for (const w of out < 0 ? [82.6, 92.2, 96.5, 105.8] : [83.1, 87.7, 92.3, 96.8, 105.7])
    windows.push({ u: face, w, axis: "u", flip: f.flip, y: 0.3, width: 2.7, height: 1.3, arch: 0.5, columns: 3 });
  ledge(f, a, b, 15.36, 0.22, 0.58, "iron");
  for (const w of [85.55, 94.43, 103.28]) ledge(f, w - 0.055, w + 0.055, 0.12, 15.24, 0.19, "garlandBronze");
  // Five stepped parapet stops between the six window groups.
  for (const w of [85.55, 89.98, 94.43, 98.85, 103.28])
    for (const [i, half] of [0.88, 0.58, 0.29].entries())
      trim.push({ u: [face - 0.34, face + 0.34], w: [w - half, w + half], y0: 17.8 + i * 0.52, h: 0.52, tone: "stone" });
}
// Return the metal fascia around each wing. The short bays at the turret
// junctions are pairs, leaving the reveal clear of the chamfered stone.
for (const [f, a, b, centres] of [
  [end(107.9, false), 73.5, 86.5, [76.2, 81.3, 85.1]],
  [end(108.3, false), 107.6, 120.6, [109.1, 112.5, 116.9]],
  [end(80.3, true), 73.5, 86.5, [75.9, 81.1]],
  [end(80.2, true), 107.6, 120.6, [111.7, 116.8]],
] as const) {
  for (const c of centres) {
    const pair = c - a < 2 || b - c < 2;
    lights(f, c, pair ? 1.85 : 2.7, pair ? 2 : 3);
    windows.push({ u: c, w: f.at, axis: "w", flip: f.flip, y: 0.3, width: pair ? 1.78 : 2.44, height: 1.3, arch: 0.43, columns: pair ? 2 : 3 });
  }
  ledge(f, a, b, 15.43, 0.23, 0.36, "iron");
  ledge(f, a, b, 16.26, 1.51, 0.15, "slate");
}
// High gallery windows above the lower auditorium roof.
for (const f of [side(86.5, false), side(107.6, true)])
  for (const c of [87.4, 91.6]) lights(f, c, 2.12, 2, true);
for (const c of [90.3, 96.5, 103.2]) lights(end(93.4, true), c, c === 96.5 ? 5.35 : 2.6, c === 96.5 ? 5 : 3, true);
// Blind service bays behind the screen wall use the same stone courses and
// projected piers as the main building. The teaching wall stays uninterrupted.
const rear = end(73.3, true);
for (const c of [87, 92, 97, 102, 107]) {
  ledge(rear, c - 0.24, c + 0.24, 0.1, 7.96, 0.17, "limestone");
  ledge(rear, c - 0.35, c + 0.35, 7.74, 0.32, 0.29, "stone");
}
for (const [face, c] of [
  [rear, 89.5], [rear, 94.5], [rear, 99.5], [rear, 104.5],
  [side(86.6, true), 76.8], [side(107.6, false), 76.8],
] as const) {
  ledge(face, c - 0.99, c + 0.99, 4.71, 0.92, 0.12, "iron");
  for (let i = 0; i < 5; i++) ledge(face, c - 1, c + 1, 4.8 + 0.17 * i, 0.07, 0.18, "limestone");
}
ledge(rear, 86.6, 107.6, 8.09, 0.32, 0.23, "slate");
// Punched stair lights, cap mouldings and high lancets above the entry.
for (const [c, half] of [[90.2, 1.16], [103.1, 1.4]] as const) {
  lights(end(110.7, false), c, 1.21, 2);
  windows.push({ u: c, w: 110.7, axis: "w", y: 17.26, width: 1.3, height: 2.92, arch: 0.75, profile: "sash" });
  for (const d of [-half, half]) ledge(end(110.7, false), c + d - 0.1, c + d + 0.1, 1.75, 18.98, 0.14, "limestone");
}
for (const u of [94.55, 98.45])
  windows.push({ u, w: 109.2, axis: "w", y: 13.3, width: 2.06, height: 3.7, columns: 2, profile: "sash" });
windows.push({ u: 96.5, w: 109.2, axis: "w", y: 18.18, width: 1.58, height: 1.58, round: true, wheel: true });

export const FURMAN: Massing = {
  grid: 57.7,
  baseH: 1.4, baseTone: "stone", // raised basement course (SW and NE photos)
  volumes: [
    wing([73.5, 86.5], longSpan, 17.8),
    { u: [72.88, 73.68], w: longSpan, y0: 15.54, eave: 15.63, slopeU: 2.28,
      roof: "flat", roofColor: "stadiumCharcoal", solidWall: "stadiumCharcoal", smoothRoof: false },
    { u: [120.42, 121.22], w: [80.2, 108.3], y0: 15.54, eave: 17.91, slopeU: -2.28,
      roof: "flat", roofColor: "stadiumCharcoal", solidWall: "stadiumCharcoal", smoothRoof: false },
    wing([86.5, 107.6], [93.4, 109.2], 18.2),
    wing([107.6, 120.6], [80.2, 108.3], 17.9),
    wing([86.6, 107.6], [73.3, 93.4], 8.5, { roofColor: "membrane", quoins: false }),
    // Two short octagonal turrets with crenellated tops (Furman_Hall.png).
    wing([87.9, 92.5], [106.5, 110.7], 22.2, { chamfer: 1.05, parapet: true, bands: [...bands, 17] }),
    wing([100.5, 105.7], [106.5, 110.7], 22.3, { chamfer: 1.1, parapet: true, bands: [...bands, 17] }),
    // Crenellated gable bay above the entrance between the turrets (postcard), ESTIMATED top 23 m with the stone cap slab.
    wing([92.5, 100.5], [102, 109.2], 21.2, { parapet: true, roofColor: "gravel" }),
  ],
  // The central fanlight is integral to the entry. An overlapping window would be culled.
  doors: [
    { u: 96.5, w: 109.2, y: 1.3, axis: "w", width: 2.1, height: 3.69, arch: 1.04, paint: "black", fanlight: true },
    { u: 73.5, w: 87.01, y: 0, axis: "u", flip: true, width: 1.68, height: 2.25, paint: "black", glazed: true },
    { u: 120.6, w: 101.08, y: 0, axis: "u", width: 1.8, height: 2.25, paint: "black", glazed: true },
  ],
  stairs: [{ u: 96.5, w: 112.4, axis: "w", width: 4, rise: 1.3, tread: 0.8, light: true, rails: true }],
  featureWindows: [
    ...windows,
    // Tall arched window above the entrance (aerial and front photos).
    { u: 96.5, w: 109.2, axis: "w", y: 6.6, width: 2.6, height: 5.2, arch: 1.2, columns: 3, profile: "tracery" },
  ],
  slabs: [
    // Flat entrance landing about 6 m wide with two low planter walls (wiki-2022).
    { u: [93.5, 99.5], w: [109.2, 112.4], y0: 0, h: 1.3, tone: "stone", foundation: true, facadeGrade: true },
    { u: [93.5, 94.3], w: [109.4, 112.4], y0: 1.3, h: 0.8, tone: "stone", cap: true },
    { u: [98.7, 99.5], w: [109.4, 112.4], y0: 1.3, h: 0.8, tone: "stone", cap: true },
    { u: [95.5, 97.5], w: [108.7, 109.4], y0: 21.2, h: 1.8, tone: "stone" }, // gable peak of the central bay
    ...trim,
    // Rear screen wall with a 2.5 m gate gap at u 88 to 90.5 and piers about every 6 m.
    screen([70, 88]), screen([90.5, 100]), ...[70, 76, 82, 88, 90.5, 96, 100].map(pier),
  ],
};
