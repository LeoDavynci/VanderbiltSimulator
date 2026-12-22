import type { FeatureWindow, FittedBeam, Pavement, Massing, Ramp, Slab, Volume } from "./buildingSpecs";
import { BRYAN_BUILDING } from "./fitBryanBuilding";

const flat = (u: Volume["u"], w: Volume["w"], eave: number, y0?: number): Volume =>
  ({ u, w, eave, roof: "flat", ...(y0 === undefined ? {} : { y0 }) });

// Stevenson Center (way/544597163 complex, way/544413713 Mathematics), grid 5.5: u runs north, w runs east.
// Heights are the USGS lidar returns. Pier height, bay width and the Mathematics arcade height are photo estimates.
// The bridge's inside parapet corner is the outer end of the first riser.
const STV_OUTER = 2.5;
const STV_ENTRY = 270 - Math.asin(1.1 / STV_OUTER) * 180 / Math.PI;
const STV_JOIN = 169 - Math.sqrt(STV_OUTER ** 2 - 1.1 ** 2);
const STV_BAY = 3; // estimate: about 15 frame bays on the 45.6 m south tower west face (ge-low-from-southwest)
const STV_PIER_BAY = 6; // estimate: one pier every two frame bays (sv-west-glass-link, sv-south-h315)
const STV_PIER = 4; // estimate: one recessed storey under the first concrete band (sv-south-h315)
const STV_TOP = 26.5; // estimate: the top storey of tall dark openings starts one storey under the 30.3 m roof
const STV_MATH_ARCADE = 3.8; // estimate: sv-north-math-entry
const STV_MATH_BAY = 5.2; // estimate: Mathematics column spacing (sv-north-math-entry)
// Chemistry west court, reviews 03 and 07. Estimated bay spacing, leaving the memorial clear.
const chemistryWest: FeatureWindow[] = Array.from({ length: 8 }, (_, floor) =>
  Array.from({ length: 8 }, (_, bay): FeatureWindow => ({
    u: -360.3 + (bay + 0.5) * 26.3 / 8, w: 116.67, axis: "w", flip: true,
    y: floor ? 5.78 + (floor - 1) * 3.48 : 2.28, width: floor ? 1.69 : 2.3,
    height: floor ? 2.35 : 2.12, depth: 0.11, trim: 0.075, trimTone: "white",
    glassTone: "towerGlass", mullions: [0.5], transomFraction: 0.74,
  })).filter((window) => floor || Math.abs(window.u + 354) > 3)
).flat();
// Tower box on piers: six framed storeys of ribbon windows under a top storey of tall dark openings.
const stvTower = (u: Volume["u"], w: Volume["w"]): Volume[] => [
  { ...flat(u, w, STV_TOP, STV_PIER), floors: 6, facade: "brick_stevenson" },
  { ...flat(u, w, 30.3, STV_TOP), floors: 1, facade: "brick_stevenson_top", roofColor: "gravel" },
];
const stvGround = (u: Volume["u"], w: Volume["w"]): Volume => ({ ...flat(u, w, STV_PIER - 0.05), facade: "concrete_stevenson_ground", floors: 1 });
const stvPlant = (u: Volume["u"], w: Volume["w"], top: number, y0: number): Volume => ({ ...flat(u, w, top, y0), solidWall: "towerConcrete" });
// Hoop bike rack across the u axis: two thin posts and a top bar.
const stvRack = (u: number, w: number, grade = 0): Slab[] => [
  { u: [u - 0.4, u - 0.35], w: [w, w + 0.05], y0: 0, h: grade + 0.85, tone: "iron" },
  { u: [u + 0.35, u + 0.4], w: [w, w + 0.05], y0: 0, h: grade + 0.85, tone: "iron" },
  { u: [u - 0.4, u + 0.4], w: [w, w + 0.05], y0: grade + 0.8, h: 0.05, tone: "iron" },
];
// Square concrete piers at every pier bay along the named faces of a box, from below grade (or y0) up h.
function stvPiers([u0, u1]: Slab["u"], [w0, w1]: Slab["w"], faces: ("n" | "s" | "e" | "w")[], o: { h?: number; size?: number; bay?: number; y0?: number } = {}): Slab[] {
  const { h = STV_PIER, size = 0.8, bay = STV_PIER_BAY, y0 } = o;
  const out: Slab[] = [];
  const line = (a: number, b: number, at: (t: number) => [number, number]) => {
    const n = Math.max(1, Math.round(Math.abs(b - a) / bay));
    for (let i = 0; i <= n; i++) {
      const [u, w] = at(a + (b - a) * i / n);
      out.push({ u: [u - size / 2, u + size / 2], w: [w - size / 2, w + size / 2], y0: y0 ?? -1.5, h: y0 === undefined ? h + 1.5 : h, tone: "towerConcrete" });
    }
  };
  const inset = size / 2;
  if (faces.includes("s")) line(w0 + inset, w1 - inset, (w) => [u0 + inset, w]);
  if (faces.includes("n")) line(w0 + inset, w1 - inset, (w) => [u1 - inset, w]);
  if (faces.includes("w")) line(u0 + inset, u1 - inset, (u) => [u, w0 + inset]);
  if (faces.includes("e")) line(u0 + inset, u1 - inset, (u) => [u, w1 - inset]);
  return out;
}
// Open iron fence: vertical bars and a top rail around a pad.
function stvFence([u0, u1]: Slab["u"], [w0, w1]: Slab["w"], h: number, gap = 0.3, bar = 0.05): Slab[] {
  const out: Slab[] = [];
  for (let u = u0; u <= u1 + 1e-6; u += gap) for (const w of [w0, w1]) out.push({ u: [u, u + bar], w: [w, w + bar], y0: 0.35, h, tone: "iron" });
  for (let w = w0 + gap; w < w1; w += gap) for (const u of [u0, u1]) out.push({ u: [u, u + bar], w: [w, w + bar], y0: 0.35, h, tone: "iron" });
  for (const u of [u0, u1]) out.push({ u: [u, u + bar], w: [w0, w1 + bar], y0: 0.35 + h, h: 0.06, tone: "iron" });
  for (const w of [w0, w1]) out.push({ u: [u0, u1 + bar], w: [w, w + bar], y0: 0.35 + h, h: 0.06, tone: "iron" });
  return out;
}

// East-facing arcade observed from the Peabody bridge. The north terrace turns west
// and reaches campus grade at the west end while the avenue remains below.
// MRB III west entry, Vanderbilt Inside Dores map41. The Stevenson plaza
// is at 6.284 m world elevation, MRB's foundation at -5.049 m.
const mrbWest = -377.65;
const mrbPlaza = 11.34;
const mrbLanding = mrbPlaza + 0.96;
const mrbEntry: Slab[] = [
  { u: [-382,-373.3], w: [195.77,196.01], y0: 9.1, h: mrbLanding - 9.1, tone: "towerConcrete" },
  // Recessed glazing behind the aluminium framing and opaque lower panels.
  { u: [-382, -373.3], w: [195.91, 196.02], y0: mrbLanding, h: 3.48, tone: "towerGlass" },
  ...[-4.35, -2.84, -0.86, 0.86, 2.84, 4.35].map((d): Slab => ({
    u: [mrbWest+d-0.045, mrbWest+d+0.045], w: [195.8, 195.94], y0: mrbLanding, h: 3.48, tone: "bensonTrim",
  })),
  ...[[-382,-380.49],[-378.51,-376.79],[-374.81,-373.3]].flatMap(([a,b]): Slab[] => [
    { u: [a!,b!], w: [195.87,195.93], y0: mrbLanding, h: 0.72, tone: "towerConcrete" },
    { u: [a!,b!], w: [195.79,195.94], y0: mrbLanding+0.72, h: 0.07, tone: "bensonTrim" },
  ]),
  { u: [-382,-373.3], w: [195.76,195.94], y0: mrbLanding+2.76, h: 0.72, tone: "bensonTrim" },
  // Flat canopy, pale fascia and four recessed downlights.
  { u: [-381.35,-373.95], w: [192.52,196.04], y0: mrbLanding+3.48, h: 0.32, tone: "bensonTrim" },
  { u: [-381.38,-373.92], w: [192.48,196.04], y0: mrbLanding+3.8, h: 0.06, tone: "white" },
  ...[-379.06,-376.24].flatMap(u => [193.32,195.03].flatMap((w): Slab[] => [
    { u: [u-0.105,u+0.105], w: [w-0.105,w+0.105], y0: mrbLanding+3.456, h: 0.03, tone: "iron" },
    { u: [u-0.075,u+0.075], w: [w-0.075,w+0.075], y0: mrbLanding+3.45, h: 0.01, tone: "festoon" },
  ])),
];
const mrbRails = [-379.45,-375.85].flatMap((u): FittedBeam[] => {
  const rail = (w: number, y: number, end: number, top: number): FittedBeam =>
    ({ from: [u,w,y], to: [u,end,top], width: 0.05, depth: 0.05, tone: "iron" });
  const high = mrbLanding + 0.92, low = high - 0.8;
  return [rail(192.04, low, 193.74, high), rail(193.74, high, 194.1, high),
    rail(192.04, mrbPlaza+0.16, 192.04, low), rail(193.06, mrbPlaza+0.64, 193.06, high-0.32),
    rail(194.1, mrbLanding, 194.1, high)];
});

const mrbGallery: Slab[] = [
  { u: [-400.45, -365.9], w: [288.55, 294.7], y0: 5.72, h: 0.40, tone: "patio", facadeGrade: true },
  { u: [-365.9, -362.15], w: [245.15, 294.7], y0: 5.72, h: 0.40, tone: "patio", facadeGrade: true },
  { u: [-362.15, -359.6], w: [245.15, 251], y0: 5.72, h: 0.40, tone: "patio", facadeGrade: true },
  { u: [-399.2, -365.9], w: [288.40, 288.60], y0: 5.72, h: 5.98, tone: "limestone" },
  { u: [-399.2, -366.5], w: [288.5, 294.7], y0: 11.45, h: 0.25, tone: "limestone" },
  { u: [-365.9, -362.15], w: [294.35, 294.65], y0: 6.12, h: 1.05, tone: "stone" },
  { u: [-362.42, -362.15], w: [251, 294.65], y0: 6.12, h: 1.05, tone: "stone" },
];
for (const station of [-398.7, -392.4, -386.1, -379.8, -373.5, -367.2]) {
  mrbGallery.push(
    { u: [station - 0.48, station + 0.48], w: [293.6, 294.7], y0: 0, h: 11.45, tone: "limestone" },
    { u: [station - 0.13, station + 0.13], w: [293.49, 293.61], y0: 8.6, h: 0.72, tone: "iron" },
    { u: [station - 0.085, station + 0.085], w: [293.47, 293.50], y0: 8.7, h: 0.52, tone: "white" },
  );
}
// Black guard along the open side between the stone columns.
mrbGallery.push({ u: [-400.4, -365.9], w: [293.48, 293.56], y0: 7.15, h: 0.08, tone: "iron" });
for (let u = -400.32; u < -365.9; u += 0.16) {
  mrbGallery.push({ u: [u, u + 0.025], w: [293.49, 293.53], y0: 6.12, h: 1.04, tone: "iron" });
}
for (const start of [-396.5, -390.2, -383.9]) {
  mrbGallery.push({ u: [start, start + 3.7], w: [288.60, 288.65], y0: 7.2, h: 2.8, tone: "slate" });
  for (let j = 0; j < 14; j++) {
    mrbGallery.push({ u: [start, start + 3.7], w: [288.65, 288.72], y0: 7.22 + j * 0.20, h: 0.055, tone: "towerConcrete" });
  }
}

// Plans follow local OSM rings. Roof heights use the 0.5 m USGS building-return grid,
// relative to the runtime terrain base. Rectangles approximate beveled and curved walls.
// Facades and small rooftop details still need closer reference views.
// Black iron fence along w at u: bars and a top rail.
function stvRailing(u: number, [a, b]: [number, number]): Slab[] {
  return [...Array.from({ length: Math.floor((b - a) / 0.3) + 1 }, (_, i): Slab => ({ u: [u - 0.025, u + 0.025], w: [a + i * 0.3, a + i * 0.3 + 0.05], h: 1.1, tone: "iron" })), { u: [u - 0.04, u + 0.04], w: [a, b], y0: 1.1, h: 0.07, tone: "iron" }];
}
// Library glazing on the sunken court, on the line `at` along the u or w grid line, facing `into` the court:
// glass to the court floor, iron mullions, concrete columns and the deck edge beam.
function stvGlass(line: "u" | "w", at: number, [a, b]: [number, number], into: 1 | -1): Slab[] {
  const box = (span: [number, number], from: number, to: number, y0: number, h: number, tone: Slab["tone"]): Slab => {
    const across: [number, number] = [Math.min(at + into * from, at + into * to), Math.max(at + into * from, at + into * to)];
    return line === "u" ? { u: across, w: span, y0, h, tone } : { u: span, w: across, y0, h, tone };
  };
  const posts = (gap: number): number[] => { const n = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
  const post = (p: number, half: number): [number, number] => [Math.max(a, p - half), Math.min(b, p + half)];
  return [
    box([a, b], -0.1, 0.04, -3.5, 4.3, "towerGlass"),
    box([a, b], -0.1, 0.06, 0.8, 0.7, "towerConcrete"),
    ...posts(1.5).map((p) => box(post(p, 0.04), 0.04, 0.09, -3.5, 4.3, "iron")),
    ...posts(4.5).map((p) => box(post(p, 0.2), 0.04, 0.4, -3.5, 4.4, "towerConcrete")),
  ];
}
// Ribbed brown retaining wall (user street views): a solid core from y0 with thin ribs on its +u or +w face.
function stvRibWall(u: [number, number], w: [number, number], face: "u" | "w", y0: number, top: number): Slab[] {
  const [a, b] = face === "u" ? w : u, out: Slab[] = [{ u, w, y0, h: top - y0, tone: "ribConcrete" }];
  for (let t = a + 0.1; t < b - 0.15; t += 0.4) out.push(face === "u"
    ? { u: [u[1], u[1] + 0.09], w: [t, t + 0.16], y0, h: top - y0, tone: "alumniBrick" }
    : { u: [t, t + 0.16], w: [w[1], w[1] + 0.09], y0, h: top - y0, tone: "alumniBrick" });
  return out;
}
// Black fence bars that follow the ground along a polyline. The top rail is the matching groundRails entry.
const stvBars = (line: [number, number][]): Slab[] => line.slice(1).flatMap((to, i): Slab[] => {
  const from = line[i]!, n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.25));
  return Array.from({ length: n }, (_, j): Slab => {
    const u = from[0] + ((to[0] - from[0]) * j) / n, w = from[1] + ((to[1] - from[1]) * j) / n;
    return { u: [u - 0.025, u + 0.025], w: [w - 0.025, w + 0.025], h: 1.05, tone: "iron" };
  });
});
// A walk of the given width from a to b.
const stvWalk = (a: [number, number], b: [number, number], width: number): Pavement => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (-(b[1] - a[1]) / len) * width / 2, dw = ((b[0] - a[0]) / len) * width / 2;
  return { points: [[a[0] + du, a[1] + dw], [b[0] + du, b[1] + dw], [b[0] - du, b[1] - dw], [a[0] - du, a[1] - dw]], tone: "plaza" };
};
// Fenced lawn edges in front of Mathematics (user street views).
const STV_MATH_FENCES: [number, number][][] = [
  [[-303.6, 129.4], [-301.4, 129.1], [-299, 128], [-297.1, 126.5], [-295.9, 124.4], [-296, 121]],
  [[-290.2, 123], [-286, 126.2], [-290.2, 129.8], [-290.2, 123]],
  [[-296.8, 105], [-296.4, 111.5]],
];

// Pale kerb strips around a planting bed, drawn just above the brick so they do not flicker.
function stvKerb(ring: [number, number][]): Pavement[] {
  return ring.map(([u, w], i): Pavement => {
    const [u2, w2] = ring[(i + 1) % ring.length]!, len = Math.hypot(u2 - u, w2 - w), du = (-(w2 - w) / len) * 0.15, dw = ((u2 - u) / len) * 0.15;
    return { points: [[u + du, w + dw], [u2 + du, w2 + dw], [u2 - du, w2 - dw], [u - du, w - dw]], y: 1.56, tone: "patio" };
  });
}

// Chemistry's bowed north face, read from the floor plan: flat at the west, swelling about 3 m toward the NE stair tower.
const STV_BOW: [number, number][] = [[-331.4, 123.2], [-331.1, 126.5], [-330.4, 130], [-329.4, 133.5], [-328.6, 137], [-328.4, 140.5], [-328.7, 143.5], [-329.3, 146]];
// Chemistry fume hood centres along u (user GE east view); the last one stands on the NE stair tower.
const STV_HOODS = [-358.1, -352, -345, -338, -331.3];
const stvBowed = (back: number, out: number): Pick<Volume, "u" | "w" | "outline"> => ({
  u: [back, -328.4 + out], w: [123.2, 146],
  outline: [[back, 123.2], ...STV_BOW.map(([u, w]): [number, number] => [u + out, w]), [back, 146]],
});

// Roof fan: a pale casing with a dark round (two crossed squares) intake and hub.
const stvFan = (u: number, w: number, y: number, r = 1.2): Slab[] => [
  { u: [u - r - 0.25, u + r + 0.25], w: [w - r - 0.25, w + r + 0.25], y0: y, h: 0.8, tone: "limestone" },
  ...[0, 45].map((turn): Slab => ({ u: [u - r * 0.85, u + r * 0.85], w: [w - r * 0.85, w + r * 0.85], y0: y + 0.8, h: 0.12, turn, tone: "slate" })),
  { u: [u - 0.2, u + 0.2], w: [w - 0.2, w + 0.2], y0: y + 0.9, h: 0.15, tone: "iron" },
];

// Parked vehicle on the ground: body plus a dark cabin.
const stvCar = (u: number, w: number, turn: number, tone: Slab["tone"], len = 4.4, wide = 1.9): Slab[] => [
  { u: [u - len / 2, u + len / 2], w: [w - wide / 2, w + wide / 2], h: 0.9, turn, tone },
  { u: [u - len / 4, u + len / 4], w: [w - wide / 2 + 0.1, w + wide / 2 - 0.1], h: 1.45, turn, tone: "towerGlass" },
];

// Molecular Biology greenhouse (user GE shots): one glass pitch from the ridge at w 190 down toward the courtyard,
// a glazed wall under each edge and stepped glass gable ends.
const MB_GLASS = { u: [-361, -319] as [number, number], w: [182, 190] as [number, number], y: [30, 33] as [number, number] };
const mbPitch = (w: number) => MB_GLASS.y[0] + (w - MB_GLASS.w[0]) * (MB_GLASS.y[1] - MB_GLASS.y[0]) / (MB_GLASS.w[1] - MB_GLASS.w[0]);
const mbSteps = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const mbGreenhouse: Slab[] = [
  { u: MB_GLASS.u, w: [182, 182.15], y0: 27, h: 3, tone: "towerGlass" },
  { u: MB_GLASS.u, w: [189.85, 190], y0: 27, h: 6, tone: "towerGlass" },
  ...MB_GLASS.u.flatMap((u) => mbSteps(182, 189, 1).map((w): Slab => ({ u: [u - 0.07, u + 0.07], w: [w, w + 1], y0: 27, h: mbPitch(w + 0.5) - 27, tone: "towerGlass" }))),
  ...mbSteps(MB_GLASS.u[0], MB_GLASS.u[1], 1.5).flatMap((u): Slab[] => [181.9, 190].map((w) => ({ u: [u - 0.05, u + 0.05], w: [w, w + 0.1], y0: 27, h: mbPitch(Math.min(w, 190)) - 27, tone: "white" }))),
  ...mbSteps(182, 190, 1.6).map((w): Slab => ({ u: MB_GLASS.u, w: [w - 0.06, w + 0.06], y0: mbPitch(w), h: 0.12, tone: "white" })),
];
const mbRoof: Ramp[] = [
  { ...MB_GLASS, axis: "w", tone: "towerGlassPale", canopyThickness: 0.12 },
  ...mbSteps(MB_GLASS.u[0], MB_GLASS.u[1], 1.5).map((u): Ramp => ({ u: [u - 0.05, u + 0.05], w: MB_GLASS.w, y: [MB_GLASS.y[0] + 0.07, MB_GLASS.y[1] + 0.07], axis: "w", tone: "white", canopyThickness: 0.08 })),
];

// A row of paired windows on a +w face: two dark lights per bay between a limestone lintel and sill.
const nurPairs = (centres: number[], face: number, y: number, h: number, light: number): Slab[] => centres.flatMap((c): Slab[] => [
  ...[c - light - 0.08, c + 0.08].map((u): Slab => ({ u: [u, u + light], w: [face, face + 0.08], y0: y, h, tone: "towerGlass" })),
  { u: [c - light - 0.2, c + light + 0.2], w: [face, face + 0.14], y0: y + h, h: 0.18, tone: "limestone" },
  { u: [c - light - 0.2, c + light + 0.2], w: [face, face + 0.14], y0: y - 0.15, h: 0.15, tone: "limestone" },
]);

// Lawn court behind the nursing school (user street views), drawn from the Frist Hall entry because both sit on the same grade.
// MRB's ground storey is cut back to u -365.25 in its own 6.5 grid. This court is in the 6.2 grid, where that wall
// sits at mrbWall(w), more than a metre further south: piers and glazing stand on it, beams run out to the floors above.
const mrbWall = (w: number) => -365.25 - w * Math.sin(0.3 * Math.PI / 180);
const NUR_PIERS = [224, 230, 236, 242];
const NUR_LIFT = 4.8; // the court sits this far above the Frist base, which is its lowest street side corner
const nurCourtAtGrade: Slab[] = [
  ...NUR_PIERS.map((w): Slab => ({ u: [mrbWall(w) - 0.1, mrbWall(w) + 1.05], w: [w - 0.65, w + 0.65], h: 5.4, tone: "limestone" })),
  ...NUR_PIERS.slice(0, -1).flatMap((w): Slab[] => {
    const wall = mrbWall(w + 3);
    return [
      { u: [wall - 0.05, wall + 0.15], w: [w + 0.65, w + 5.35], h: 0.9, tone: "white" },
      { u: [wall - 0.05, wall + 0.12], w: [w + 0.65, w + 5.35], y0: 0.9, h: 2.7, tone: "towerGlass" },
      ...[2.2, 3.75].map((d): Slab => ({ u: [wall, wall + 0.2], w: [w + d, w + d + 0.12], h: 3.6, tone: "white" })),
    ];
  }),
  ...NUR_PIERS.map((w): Slab => ({ u: [mrbWall(w) + 1.05, mrbWall(w) + 5.25], w: [w - 0.35, w + 0.35], y0: 4.65, h: 0.55, tone: "towerConcrete" })),
  // Stone kerbs round the lawn and the black railing along the covered walk.
  { u: [-357.6, -357.1], w: [222, 241], h: 0.45, tone: "stone" },
  { u: [-357.1, -332], w: [222, 222.4], h: 0.4, tone: "stone" },
  { u: [-357.4, -357.32], w: [222.4, 241], y0: 1.35, h: 0.08, tone: "iron" },
  ...Array.from({ length: 11 }, (_, i): Slab => ({ u: [-357.4, -357.32], w: [222.4 + i * 1.85, 222.48 + i * 1.85], h: 1.4, tone: "iron" })),
  // One solid brick wall at a single height, from the walk across to Godchaux.
  { u: [-362.3, -350.5], w: [243.8, 244.4], y0: -3, h: 5.2, brick: true, tone: "brick" },
  { u: [-362.35, -350.45], w: [243.75, 244.45], y0: 2.2, h: 0.14, tone: "slate" },
  // Black bar railing along the open edge of the walk, from that wall to the bridge parapet, with the bins before it.
  ...Array.from({ length: 22 }, (_, i): Slab => {
    const u = -362.35 - 1.05 * i / 21, w = 244.45 + 6.55 * i / 21;
    return { u: [u - 0.03, u + 0.03], w: [w - 0.03, w + 0.03], y0: -0.1, h: 1.25, tone: "iron" };
  }),
  ...Array.from({ length: 21 }, (_, i): Slab[] => {
    const u = -362.35 - 1.05 * (i + 0.5) / 21, w = 244.45 + 6.55 * (i + 0.5) / 21;
    return [1.1, 0.05].map((y0): Slab => ({ u: [u - 0.045, u + 0.045], w: [w - 0.17, w + 0.17], y0, h: 0.08, tone: "iron" }));
  }).flat(),
  ...[245.4, 246.35].map((w): Slab => ({ u: [-363.4, -362.75], w: [w, w + 0.85], y0: 0, h: 1.15, tone: "door" })),
  // Two benches facing the lawn.
  ...[-348, -336].flatMap((u): Slab[] => [
    { u: [u, u + 2], w: [241.4, 241.9], y0: 0.7, h: 0.1, tone: "stone", sit: { face: "-w" } },
    { u: [u, u + 2], w: [241.9, 242], y0: 0.9, h: 0.5, tone: "stone" },
    { u: [u + 0.15, u + 1.85], w: [241.45, 241.85], h: 0.5, tone: "iron" },
  ]),
  // Twisted steel sculpture on a round plinth in a ring of rocks.
  { u: [-353.4, -351.6], w: [227.1, 228.9], h: 0.5, turn: 45, tone: "limestone" },
  ...Array.from({ length: 8 }, (_, i): Slab => ({ u: [-353.1 + (i % 3) * 0.15, -352 + (i % 3) * 0.15], w: [227.8, 228.2], y0: 0.5 + i * 0.5, h: 0.65, turn: i * 38, tone: i % 2 ? "towerConcrete" : "limestone" })),
  ...Array.from({ length: 14 }, (_, i): Slab => {
    const u = -352.5 + 1.8 * Math.cos(i * 0.45), w = 228 + 1.8 * Math.sin(i * 0.45);
    return { u: [u - 0.25, u + 0.25], w: [w - 0.2, w + 0.2], h: 0.2, turn: i * 29, tone: "cobble" };
  }),
  // Iron fence on the Frist side.
  { u: [-328.2, -328.1], w: [222.4, 231], y0: 1.35, h: 0.08, tone: "iron" },
  ...Array.from({ length: 12 }, (_, i): Slab => ({ u: [-328.2, -328.1], w: [222.4 + i * 0.75, 222.48 + i * 0.75], h: 1.4, tone: "iron" })),
];
const nurCourt = nurCourtAtGrade.map((slab): Slab => slab.y0 === undefined ? slab : { ...slab, y0: slab.y0 + NUR_LIFT });

// Biomolecular NMR building (user floor plans, street views, Google Earth): a glass drum on a concrete plinth under a
// deep precast fascia, with a small brick drum on the roof. Bearings are degrees clockwise from +u. Heights are estimates
// around the 8.4 m lidar roof.
const NMR = { u: -309.8, w: 95.6, r: 11.25, floor: 1.35, head: 5, eave: 6.4 };
const nmrAt = (r: number, bearing: number, u = NMR.u, w = NMR.w): [number, number] =>
  [+(u + r * Math.cos((bearing * Math.PI) / 180)).toFixed(2), +(w + r * Math.sin((bearing * Math.PI) / 180)).toFixed(2)];
const nmrRing = (r: number, u = NMR.u, w = NMR.w): [number, number][] => Array.from({ length: 32 }, (_, i) => nmrAt(r, i * 11.25, u, w));
const nmrArc = (r: number, from: number, to: number, step = 7.5): [number, number][] =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => nmrAt(r, from + i * step));
const nmrShape = (outline: [number, number][], y0: number, eave: number, extra: Partial<Volume>): Volume => ({
  u: [Math.min(...outline.map((p) => p[0])), Math.max(...outline.map((p) => p[0]))],
  w: [Math.min(...outline.map((p) => p[1])), Math.max(...outline.map((p) => p[1]))],
  outline, y0, eave, roof: "flat", ...extra,
});
const nmrDot = (at: [number, number], size: number, y0: number | undefined, h: number, tone: Slab["tone"]): Slab =>
  ({ u: [at[0] - size / 2, at[0] + size / 2], w: [at[1] - size / 2, at[1] + size / 2], ...(y0 === undefined ? {} : { y0 }), h, tone });
// Black garden fence round the north and west sides, open at the north east for the side path.
const NMR_FENCE = [nmrArc(15.5, -75, 25, 10), nmrArc(15.5, 45, 65, 10), nmrArc(15.5, 220, 275, 11)];
const nmrUpper = nmrAt(2.6, 150);

// Round brick plaza between Chemistry and the south slab (user street view): curved brick seat walls with stone caps,
// shade trees on the brick, benches, bins and a lamp. Bearings are degrees clockwise from +u.
const PLAZA = { u: -352, w: 98, r: 12.5 };
const plazaAt = (r: number, b: number): [number, number] => [PLAZA.u + r * Math.cos((b * Math.PI) / 180), PLAZA.w + r * Math.sin((b * Math.PI) / 180)];
// The terrain under the plaza as a plane above the complex base, so the caps can sit on the brick.
const plazaGround = (u: number, w: number) => 1.26 - (u - PLAZA.u) * 0.018 + (w - PLAZA.w) * 0.015;
const plazaWall = (from: number, to: number): Slab[] => Array.from({ length: Math.round((to - from) / 4) }, (_, i): Slab[] => {
  const b = from + 4 * i + 2, [u, w] = plazaAt(10.5, b), half = (10.5 * 4 * Math.PI) / 360 + 0.03;
  return [
    { u: [u - 0.22, u + 0.22], w: [w - half, w + half], h: 0.55, turn: b, brick: true, tone: "brick" },
    { u: [u - 0.3, u + 0.3], w: [w - half - 0.02, w + half + 0.02], y0: plazaGround(u, w) + 0.55, h: 0.15, turn: b, tone: "towerConcrete", sit: { face: "-u", height: 0.7 } },
  ];
}).flat();
const plazaBench = (b: number): Slab[] => {
  const [u, w] = plazaAt(9, b);
  return [
    { u: [u - 0.3, u + 0.3], w: [w - 1, w + 1], h: 0.45, turn: b, tone: "stone", sit: { face: "-u" } },
    { u: [u - 0.2, u + 0.2], w: [w - 0.85, w + 0.85], h: 0.38, turn: b, tone: "iron" },
  ];
};
const plazaBin = ([u, w]: [number, number]): Slab[] => [
  { u: [u - 0.35, u + 0.35], w: [w - 0.35, w + 0.35], h: 1, tone: "slate" },
  { u: [u - 0.3, u + 0.3], w: [w - 0.3, w + 0.3], h: 1.08, tone: "iron" },
];

// Vanderbilt Law School (relation/7779786), December 2026 photo fit (data/reference/law-school, plus data/reference/owen/web/u8-north-walk-to-law.jpg and data/reference/owen/12-sv-northeast.jpg). Grid 58.6: +u east north
// east toward 21st Ave, +w south south east toward Owen. Heights are the class 6 lidar roof grid (data/lidar/out/building-chm.json); the rims of 14 m
// just outside the south and east walls are tree canopy and are ignored. Facade zones, each its own opt-in wall kind:
//   stone_law (lawBay): Owen side (south face from u 175.4) and the 21st Ave east wall, pale stone with two-storey glazed bays, under a brick band
//   stone_law_north (lawGrid): the pale stone north strip under the grey sloped glass roof (Earth 04, 07) and the glazed skylight boxes
//   brick_law (lawTall): west faces, the south west wing and the north wing, red brick with tall triple windows over grey panels (11-sv-south, Earth 03)
//   brick_law_plain: blank brick bands, the tall reading room block, roof boxes; brick_law_tower and stone_law_base: the north tower (13-sv-north)
const LAW_STONE = 8.3; // estimate: top of the stone bays, about three quarters of the Owen side wall (10-sv-owen-side)
const LAW_BAY = 5.3; // the 37.2 m Owen side stone stretch reads as 7 bays (10-sv-owen-side, Earth 02)
const lawVol = (u: Volume["u"], w: Volume["w"], eave: number, look: Partial<Volume>, y0?: number): Volume =>
  ({ ...flat(u, w, eave, y0), roofColor: "gravel", coping: true, bands: [], blankFacade: "brick_law_plain", ...look });
const LAW_BRICK: Partial<Volume> = { facade: "brick_law", floors: 1, bayWidth: 3.6 }; // about 1.6 m windows every 3.6 m (11-sv-south, Earth 03; estimate)
const LAW_PLAIN: Partial<Volume> = { facade: "brick_law_plain" };
const LAW_GLASS_ROOF: Partial<Volume> = { roofColor: "slateBlue", smoothRoof: false }; // ribbed grey glazing, drawn with seams
// Owen side and east wall: stone bays to LAW_STONE, then blank brick to the lidar roof.
const lawStone = (u: Volume["u"], w: Volume["w"], eave: number): Volume[] => [
  lawVol(u, w, LAW_STONE, { facade: "stone_law", floors: 1, bayWidth: LAW_BAY }),
  lawVol(u, w, eave, LAW_PLAIN, LAW_STONE),
];
// Brick base course under the stone bays (10-sv-owen-side): 0.2 m proud, 1.5 m above the local grade, in short runs so each follows the ground.
// The wide flights, ivy slope, globe lamps and brick planter terrace on the Owen side are Owen's grounds (shared/campusFitsCore.ts), not repeated here.
const lawBaseCourse = (from: [number, number], to: [number, number], side: "u" | "w"): Slab[] => {
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / LAW_BAY));
  return Array.from({ length: n }, (_, i): Slab => {
    const a = (k: number): [number, number] => [from[0] + (to[0] - from[0]) * k / n, from[1] + (to[1] - from[1]) * k / n];
    const [p, q] = [a(i), a(i + 1)];
    return side === "w"
      ? { u: [Math.min(p[0], q[0]), Math.max(p[0], q[0])], w: [p[1] - 0.05, p[1] + 0.2], h: 1.5, tone: "brick" }
      : { u: [p[0] - 0.05, p[0] + 0.2], w: [Math.min(p[1], q[1]), Math.max(p[1], q[1])], h: 1.5, tone: "brick" };
  });
};
// Raised brick planter box on the south east roof (Earth 09), mulch inside a stone capped brick rim.
const lawPlanter = (u: Slab["u"], w: Slab["w"]): Slab[] => [
  { u, w, y0: 10.7, h: 0.9, tone: "brick" },
  { u: [u[0] + 0.25, u[1] - 0.25], w: [w[0] + 0.25, w[1] - 0.25], y0: 11.6, h: 0.02, tone: "mulch" },
];
// Brick screen walls round the open roof well over the library (Earth 03, 05: rims at 16 m in lidar, 12 to 14 m inside).
const lawScreen = ([u0, u1]: Slab["u"], [w0, w1]: Slab["w"], top: number, base: number): Slab[] => ([
  { u: [u0, u1], w: [w0, w0 + 0.35] }, { u: [u0, u1], w: [w1 - 0.35, w1] }, { u: [u0, u0 + 0.35], w: [w0, w1] }, { u: [u1 - 0.35, u1], w: [w0, w1] },
] as Pick<Slab, "u" | "w">[]).map((s): Slab => ({ ...s, y0: base, h: top - base, tone: "brick" }));
const LAW_SCHOOL: Massing = {
  grid: 58.6,
  baseH: 0, // brick and stone run to grade in the photos
  volumes: [
    // North wing (lidar 14.8 to 15.1) round the tall reading room block (lidar 18.9), blank brick above the wing roof (Earth 03, 09).
    lawVol([144.8, 178.2], [90.2, 109.5], 14.8, { ...LAW_BRICK, floors: 2 }),
    // North east block on the drive: rough stone ground storey, brick with single windows above (13-sv-north; stone height estimate).
    lawVol([178.2, 200], [88.4, 109.5], 14.9, { facade: "brick_law_tower", groundFacade: "stone_law_base", floors: 3, bayWidth: 4, bands: [4.5, 4.72] }),
    lawVol([150.5, 187.4], [109.5, 116.7], 14.8, { ...LAW_BRICK, floors: 2 }),
    lawVol([153.7, 179.5], [93.5, 116.7], 18.9, LAW_PLAIN, 14.8),
    lawVol([154.7, 178.2], [90.2, 93.5], 18.2, LAW_PLAIN, 14.8),
    // Pale stone north strip with tall grid windows under a grey glass roof that falls toward the north face (Earth 04, 07; lidar 18 to 19,
    // the 1.4 m fall is an estimate from the obliques).
    lawVol([154.7, 178.2], [82.9, 90.2], 17.4, { facade: "stone_law_north", floors: 2, bayWidth: 4.7, slopeW: 1.4, ...LAW_GLASS_ROOF }),

    // Library wing (lidar 12.7): brick with tall windows on the west, stone bays on the 21st Ave east wall.
    lawVol([145, 150.5], [116, 116.7], 12.7, LAW_BRICK),
    lawVol([145, 187], [116.7, 143], 12.7, LAW_BRICK),
    ...lawStone([187, 212.55], [116.7, 143], 12.7),
    lawVol([160, 174], [117, 119.5], 16.2, LAW_PLAIN, 12.7),
    // Brick tower over the north entrance (lidar 15.7 over u 192.5..201, w 114.5..126), stone base like the block beside it (estimate).
    lawVol([192.5, 201], [114.3, 126.3], 5, { facade: "stone_law_base", floors: 1, bands: [4.5, 4.72] }), // 0.5 m stone coping band at the base top
    lawVol([192.5, 201], [114.3, 126.3], 15.7, { facade: "brick_law_tower", floors: 3, bayWidth: 4 }, 5),

    // South west wing (lidar 10 to 10.1) round the OSM courtyard. The glazed west entrance and its walk have a pale glass roof (Earth 01, 06).
    lawVol([141.8, 145], [140.35, 147.1], 10, { ...LAW_BRICK, roofColor: "membrane" }),
    lawVol([145, 146.65], [143, 147.1], 10, { ...LAW_BRICK, roofColor: "membrane" }),
    lawVol([146.65, 158.2], [143, 150], 10.1, { ...LAW_BRICK, roofColor: "membrane" }),
    lawVol([146.65, 158.2], [150, 180.35], 10.1, LAW_BRICK),
    lawVol([158.2, 175.4], [168.7, 180.35], 10.1, LAW_BRICK),
    // Dark glass skylight on the courtyard's north side (Earth 05, 06; lidar 13.1), falling 1 m toward the court (estimate), glazed walls.
    lawVol([158.2, 175.4], [143, 147.8], 13.6, { facade: "stone_law_north", floors: 2, bayWidth: 4.7, slopeW: -1, ...LAW_GLASS_ROOF }),
    // Owen side: stone bays from u 175.4 east (law-school/10-sv-owen-side, owen/web/u8-north-walk-to-law, owen/12-sv-northeast), round the corner onto the east wall (Earth 05).
    ...lawStone([175.4, 191.15], [143, 180.35], 10.1),
    ...lawStone([191.15, 212.55], [143, 180.35], 10.7),
    lawVol([176, 185], [143, 148], 10.4, { solidWall: "white", roofColor: "membrane" }, 10.1), // pale glass walk roof (Earth 01, 05)
    lawVol([205.8, 212.55], [143, 146.1], 12.7, LAW_PLAIN, 10.7),
    // Raised skylight box: glazed clerestory under dark sloped glass (Earth 05, 06, 09; lidar 14, the 1 m rise to the east is an estimate).
    lawVol([192.4, 200.2], [151.1, 171], 13.1, { facade: "stone_law_north", floors: 1, bayWidth: 4.7, slopeU: 1, ...LAW_GLASS_ROOF }, 10.7),
    lawVol([202, 212.55], [151.1, 171.3], 14, LAW_PLAIN, 10.7), // brick walled roof box (Earth 09, lidar 14)
  ],
  slabs: [
    ...lawBaseCourse([175.4, 180.35], [212.55, 180.35], "w"), ...lawBaseCourse([212.55, 116.7], [212.55, 180.35], "u"),
    // Low brick retaining wall with a stone cap at the foot of the ivy bank east of Owen's planter terrace (10-sv-owen-side; height estimated).
    ...lawBaseCourse([201.5, 184.2], [212.8, 184.2], "w").map((s): Slab => ({ ...s, h: 0.7, cap: true, capTone: "stone" })),
    ...lawScreen([147.5, 157.5], [118.5, 139], 15.8, 12.7),
    // Plant boxes on the south east roof and grey plant units by the reading room (Earth 07, 09; sizes estimated).
    ...lawPlanter([199.5, 202.5], [174.5, 179.5]), ...lawPlanter([203.5, 207.5], [172.5, 176.5]), ...lawPlanter([208.5, 211.8], [172, 179.5]),
    { u: [181, 185], w: [111, 114], y0: 14.8, h: 1.6, tone: "white" },
    { u: [181.5, 186], w: [101, 105], y0: 14.8, h: 1.2, tone: "white" },
    // North entrance court in the notch: a raised landing under a flat canopy (lidar 4.5 m strip at w 112.5..114), heights estimated.
    { u: [188, 203.5], w: [109.6, 114.3], y0: 0, h: 2.5, tone: "patio", foundation: true, facadeGrade: true },
    { u: [192, 203.5], w: [109.6, 114.3], y0: 5.25, h: 0.3, tone: "stone" },
    // Return the landing to the recessed wall beside the north tower.
    { u: [201, 203.5], w: [114.3, 116.7], y0: 0, h: 2.5, tone: "patio", foundation: true, facadeGrade: true },
    { u: [201, 203.5], w: [114.3, 116.7], y0: 5.25, h: 0.3, tone: "stone" },
    // East front: landing the flight climbs to, the two fluted columns, a wide stone lintel and the cheek blocks round the doors.
    { u: [212.55, 222.5], w: [140.6, 152.6], y0: 0, h: 2.07, tone: "stone", foundation: true },
    { u: [212.55, 214.2], w: [142.4, 144.2], y0: 2.07, h: 8, tone: "stone" },
    { u: [212.55, 214.2], w: [149, 150.8], y0: 2.07, h: 8, tone: "stone" },
    { u: [212.55, 214.2], w: [142.4, 150.8], y0: 10.07, h: 0.5, tone: "stone" },
    // West back: canopy over the entrance, the low stone seal blocks at the forecourt corners and a flagstone apron.
    { u: [137.6, 141.8], w: [139.9, 147.5], y0: 8.1, h: 0.35, tone: "stone" },
    { u: [135.6, 139.4], w: [139.2, 140.4], y0: 4.87, h: 1.1, tone: "stone" },
    { u: [135.6, 139.4], w: [147, 148.2], y0: 4.87, h: 1.1, tone: "stone" },
  ],
  // Front entrance on the 21st Ave (east) face: glazed double doors between two fluted stone columns, reached by a wide railed flight
  // (Earth Street View 2023, 2 and 3 of the user's entrance photos). Floors are metres above the building base (-11.07 m): the west plaza is
  // -6.2 m, the east floor is 2.07 (-9.0 m, the ground at the wall) and its flight foots on the 21st Ave kerb at -12.55 m (u 228.5), so it is long and has a deep landing; heights are estimates.
  // Back entrance on the west face: a glazed vestibule under a flat stone canopy on a flagstone forecourt (Photo Sphere 2013, nothing newer).
  doors: [
    { name: "front", u: 212.55, w: 146.6, y: 2.07, width: 3.4, height: 5.2, axis: "u", glazed: true, storefront: true },
    { name: "back", u: 141.8, w: 143.7, y: 4.87, width: 3.6, height: 3.2, axis: "u", flip: true, glazed: true, storefront: true },
    { u: 202.25, w: 116.7, y: 2.5, width: 1.75, height: 2.42, axis: "w", flip: true, glazed: true },
  ],
  // Ivy bank between the stone bays and the retaining wall, east of Owen's planter (Owen's own ivy slope covers the walk side).
  pavements: [{ points: [[201.5, 180.6], [212.6, 180.6], [212.8, 184.1], [201.5, 184.1]], tone: "ivy" }],
  walks: [{ points: [[202.25, 69.8], [202.25, 103], [202, 106.4]], width: 2.65, tone: "sidewalk" }],
  // North entrance flight along the north east block, rising south from the drive to the landing (13-sv-north). The foot follows the baked
  // terrain; rise, width and position are estimates, the photo is half hidden by a tree.
  stairs: [{ u: 222.5, w: 146.6, width: 8.5, axis: "u", y0: -1.48, rise: 3.55, light: true, brickCheeks: true, slopedCheeks: true, cheekTone: "stone", rails: true },
    { u: 202, w: 109.6, width: 3, axis: "w", flip: true, y0: 1.62, rise: 0.88, risers: 6, light: true, bare: true, rails: true }],
};

// Outline in the winding the renderer uses for plain boxes (counterclockwise with u across and w up).
const ccw = (pts: [number, number][]): [number, number][] =>
  pts.reduce((a, [u, w], i) => { const [u2, w2] = pts[(i + 1) % pts.length]!; return a + u * w2 - u2 * w; }, 0) >= 0 ? pts : [...pts].reverse();
const outlineVolume = (outline: [number, number][], eave: number, y0?: number): Volume => {
  const us = outline.map(([u]) => u), ws = outline.map(([, w]) => w);
  return { ...flat([Math.min(...us), Math.max(...us)], [Math.min(...ws), Math.max(...ws)], eave, y0), outline: ccw(outline) };
};
const circle = (u: number, w: number, r: number, n = 20): [number, number][] =>
  Array.from({ length: n }, (_, i): [number, number] => [u + r * Math.cos((2 * Math.PI * i) / n), w + r * Math.sin((2 * Math.PI * i) / n)]);

// Olin Hall (way/461630341), grid 6.4: u runs north, w runs east. Plan from the OSM footprint. Heights from the USGS class 6 lidar:
// main roof 34 to 35 m on the west half and 32 to 33 m on the east, a sunken plant well at 29 m, a 7 m base strip along the east bays,
// 7 to 9 m over the south base and annex. The lidar grid reads about 1.5 m east of the footprint here, so its edges are moved onto the
// footprint. Round 2 (user-* photos): warm grey precast, five fin bays of four-pane ribbon windows over sloped sill ledges under a blank
// top band, rounded ribs sweeping out to grade, and a panelled pylon tower at the north end with a dark glass slot. Fin spacing, ledge
// levels, band depth, pylon rounding and slot sizes are photo estimates.
const OLIN_W_FACE = -163.5; // west window wall; the ribs sweep out from it to the footprint toe at w -171.4
const OLIN_E_FACE = -143.2; // recessed east bays; pylons and the base strip reach the footprint edge
const OLIN_E_EDGE = -140.5;
const OLIN_TOP = 34.3;
const OLIN_TOP_E = 33.2;
const OLIN_BAND = 29.3; // estimate: blank top band about 1.5 storeys deep (user-postcard-west-fins)
const OLIN_FLOOR = OLIN_BAND / 8; // eight window rows under the band
const OLIN_FINS = [-621.4, -614.4, -607.3, -600.3, -593.2, -586.2]; // six ribs, five bays (lidar rib tops, user-postcard-west-fins)
// Rib profile as [distance out from the window wall, height]: 1 m deep down to 22 m, then a concave sweep to the toe
// (lidar about 14 m at 1.5 m out and 5 m at 4.5 m out; curve shape from user-fins-and-pylons and ge-obl-h135).
const OLIN_SWEEP: [number, number][] = [[7.9, 0.8], [5.5, 3.5], [3.6, 7], [2.3, 11], [1.4, 16], [1, 22]];
const olinReach = (y: number): number => {
  for (let i = 1; i < OLIN_SWEEP.length; i++) {
    const [d0, h0] = OLIN_SWEEP[i - 1]!, [d1, h1] = OLIN_SWEEP[i]!;
    if (y <= h1) return d0 + ((d1 - d0) * Math.max(0, y - h0)) / (h1 - h0);
  }
  return 1;
};
// Precast panels about 2 m by one storey (user-fins-from-above).
const OLIN_CONCRETE: Partial<Volume> = { facade: "concrete_olin", bayWidth: 4, bands: [], roofColor: "membrane" };
const olinFin = (u: number): Volume[] => [
  { ...flat([u - 0.3, u + 0.3], [OLIN_W_FACE - 1, OLIN_W_FACE], OLIN_TOP + 0.4), ...OLIN_CONCRETE, chamfer: 0.2 },
  ...OLIN_SWEEP.slice(0, -1).map(([d0, h0], i): Volume => {
    const [d1, h1] = OLIN_SWEEP[i + 1]!;
    return { ...flat([u - 0.3, u + 0.3], [OLIN_W_FACE - d0, OLIN_W_FACE - d1], h0), slopeW: h1 - h0, ...OLIN_CONCRETE, chamfer: 0.2 };
  }),
];
// Sloped sill ledge under each window row: falls 0.35 m to its lip, with a darker underside (user-fins-and-pylons).
const olinLedge = (u: Slab["u"], y: number): Ramp[] => {
  const w: [number, number] = [OLIN_W_FACE - Math.max(1.1, olinReach(y)), OLIN_W_FACE];
  return [
    { u, w, y: [y - 0.35, y], axis: "w", tone: "olinConcrete", canopyThickness: 0.3 },
    { u, w, y: [y - 0.66, y - 0.31], axis: "w", tone: "olinShade", canopyThickness: 0.04 },
  ];
};
const OLIN_LEDGES = OLIN_FINS.slice(0, -1).flatMap((u0, i) => Array.from({ length: 7 }, (_, k) => olinLedge([u0 + 0.3, OLIN_FINS[i + 1]! - 0.3], OLIN_FLOOR * (k + 1))));
// East pylons [u0, u1, top, outer face]: the two corners stand a little proud of the roof, every pylon cap falls 3 m to its face.
const OLIN_PYLONS: [number, number, number, number][] = [[-622.3, -619.1, 35, -141], [-608.4, -605.1, 34.3, OLIN_E_EDGE], [-602.9, -599.6, 34.3, OLIN_E_EDGE], [-587.4, -584.4, 35, -140.3]];

// Science and Engineering Building with The Wond'ry (way/461630342), grid 8: u runs north, w runs east. Plan from the OSM footprint and
// the floor plan read (plans.md). Heights from the USGS class 6 lidar above the base at the south-west corner: main roof 43.8 m, the north
// band 40.2 m, west fin towers 36 and 40 m with 35 m concrete fins, plant 44 to 48 m, the Wond'ry band 18.6 m, the drum 21 to 22 m, the
// east wing 13.4 m, the west terrace 3 to 5 m and the south dock 5.8 m. Storey splits, window types and the north face curve are photo
// estimates (sv-south-h000, ge-obl-h000, ge-obl-h180, sv-northwest-h130, sv-west-25th-h090, sv-north-garland-h200).
const ESB_PODIUM = 10.5; // estimate: two precast storeys under the brick, grade about 2 m over the base on Highland
const ESB_TOP = 43.8;
const ESB_NORTH_TOP = 40.2;
// Precast podium, brick storeys, then one cream panel storey under the roof.
const esbStack = (u: Volume["u"], w: Volume["w"], top: number, brick: string, outline?: [number, number][]): Volume[] => {
  const shape = (eave: number, y0?: number): Volume => (outline ? outlineVolume(outline, eave, y0) : flat(u, w, eave, y0));
  return [
    { ...shape(ESB_PODIUM), facade: "stone_esb_podium", floors: 2, bands: [] },
    { ...shape(top - 4.2, ESB_PODIUM), facade: brick, floors: Math.round((top - 4.2 - ESB_PODIUM) / 4.7), bands: [] },
    { ...shape(top, top - 4.2), facade: "concrete_esb_top", floors: 1, bands: [], roofColor: "membrane" },
  ];
};
// North face of the main block: bows out toward Garland, furthest north in the middle-east (lidar 40 m edge, ge-top).
const ESB_NORTH: [number, number][] = [[-611, -219.5], [-604.3, -219.5], [-602.9, -212], [-601.8, -204], [-601, -196], [-600.6, -188], [-600.4, -180], [-600.5, -170], [-611, -170]];
// The Wond'ry: the curved glazed band and its west stair block, from the footprint arc, closed against the tower and the drum.
const ESB_WONDRY: [number, number][] = [[-600.8, -174.5], [-585.2, -172], [-584.3, -173.8], [-583.6, -177.4], [-583.1, -181.3], [-582.8, -185.5], [-582.9, -190.5],
  [-583.5, -196.1], [-584.6, -201.2], [-585.2, -203.4], [-587.3, -202.8], [-588.6, -207.8], [-592.9, -206.6], [-597.5, -206.6], [-597.2, -204.2], [-600.3, -203.8], [-601.4, -201.4], [-601, -193]];
const ESB_DRUM = { u: -593.8, w: -168.4, r: 5.5 }; // lidar ring of 22 m around a 21 m centre, about 11 m across (plans.md: about 12 m)
const esbPlant = (u: Volume["u"], w: Volume["w"], top: number, y0: number): Volume => ({ ...flat(u, w, top, y0), solidWall: "white", roofColor: "membrane" });

export const CAMPUS_FITS_ACADEMIC: Readonly<Partial<Record<string, Massing>>> = {
  "relation/7779786": LAW_SCHOOL,

  "way/544597163": { // Stevenson Center Complex
    grid: 5.5, bayWidth: STV_BAY, baseH: 0, // concrete piers and panels run to grade, no grey plinth band
    boulders: [
      { u: -395.9, w: 67.05, size: [1.08, 1.08, 1.12], turn: 20, kind: "limestone", seed: 41 },
      { u: -395.2, w: 65.25, size: [0.84, 0.63, 0.91], turn: 50, kind: "limestone", seed: 42 },
      { u: -391.1, w: 65.95, size: [1, 0.94, 0.93], turn: 35, kind: "limestone", seed: 43 },
      { u: -392.1, w: 67.55, size: [0.63, 0.48, 0.7], turn: 75, kind: "limestone", seed: 44 },
      { u: -396.9, w: 69.3, size: [0.62, 0.51, 0.64], turn: 30, kind: "limestone", seed: 45 },
    ],
    volumes: [
      // South tower on a recessed ground storey (photos sv-south-h315, ge-low-from-southwest). Lidar 30.3 m.
      ...stvTower([-440.7, -395.1], [86.2, 106.4]),
      ...stvTower([-427.6, -396.1], [106.4, 108.1]),
      stvGround([-439.2, -396.6], [87.7, 104.9]),
      stvGround([-427.6, -396.6], [104.9, 108.1]),
      // The south face is nearly blank brick (sv-south-h315): a thin solid skin over the frame tile, bands and slits are slabs.
      { ...flat([-441, -440.7], [86.2, 106.4], 30.3, STV_PIER), solidWall: "brick" },
      // Glass stair link between the two south towers, recessed 7.5 m from the west faces (sv-west-glass-link).
      { ...flat([-395.1, -391], [93.7, 101.1], 30.3), solidWall: "garlandGlass" },
      { ...flat([-396.1, -392.2], [101.1, 108.1], 6), facade: "concrete" },
      // East-west slab, same frame and piers as the south tower.
      ...stvTower([-391, -372.5], [78.9, 141.9]),
      ...stvTower([-392.2, -391], [101.1, 141.9]),
      stvGround([-389.5, -374], [80.4, 141.9]),
      // Rooftop plant, penthouses and the low service connectors (lidar returns, ge-oblique-from-south).
      stvPlant([-433.3, -425.7], [100.5, 106.4], 32.5, 30.3),
      stvPlant([-410.7, -399.3], [100.6, 108.1], 32, 30.3),
      stvPlant([-390.7, -383.8], [118.3, 124], 32, 30.3),
      stvPlant([-382, -375.4], [122.8, 128.7], 36.5, 30.3),
      stvPlant([-387.7, -374.2], [133.1, 138.9], 31.5, 30.3),
      // Plant cluster at the west end of the slab, four units, estimate: ge-top.
      ...[-389, -386, -383, -380].map((u, i) => stvPlant([u, u + 2.4], [81 + (i % 2) * 0.8, 86.2 - (i % 2) * 0.8], 32.3 - (i % 2) * 0.5, 30.3)),
      { ...flat([-427.6, -406.9], [108.1, 117.9], 6.6), facade: "concrete" },
      { ...flat([-423.2, -415], [110.5, 117.9], 8.6, 6.6), facade: "concrete" },
      { ...flat([-406.9, -392.2], [108.1, 117.9], 6), facade: "concrete" },
      // The diagonal stretch of this low connector is approximated in three steps. Dark roofs on the east connector (ge-top).
      { ...flat([-404.9, -392.2], [117.9, 120.6], 6), facade: "concrete", roofColor: "slate" },
      { ...flat([-402.3, -392.2], [120.6, 123.2], 6), facade: "concrete", roofColor: "slate" },
      { ...flat([-399.8, -392.2], [123.2, 125.7], 6), facade: "concrete", roofColor: "slate" },
      { ...flat([-399.3, -392.2], [125.7, 154.6], 6.6), facade: "concrete", roofColor: "slate" },
      { ...flat([-392.2, -391], [141.9, 148], 7), facade: "concrete", roofColor: "slate" },
      // Tan concrete stair tower at the east end of the slab (ge-oblique-from-south, ge-low-from-southeast). Lidar 33.
      { ...flat([-391, -372.5], [141.9, 148], 32.6), facade: "stone_stevenson_stair", bayWidth: 6, floors: 8 },
      // East brick block with white-framed punched windows along the whole east side. Lidar 28.
      ...([[-392.2, -389, "stone_stevenson_stair"], [-389, -372, "brick_stevenson_chem"], [-372, -362, "concrete_stevenson_chem"], [-362, -334, "brick_stevenson_chem"]] as const)
        .map(([a, b, facade]): Volume => ({ ...flat([a, b], [148, 154.6], 28), facade, groundFacade: "concrete", floors: 6, bayWidth: 3.6 })),
      // Set back plant room. Its north face sits 5 cm behind w=148 so it does not share a plane
      // with the stair tower and east block walls beside it (z-fight on the shared face).
      { ...flat([-386, -366.7], [143, 147.95], 32.5, 28), solidWall: "white", roofColor: "slate" },
      { ...flat([-372.5, -360.3], [137, 148], 30), facade: "brick_stevenson_chem", floors: 8 },
      { ...flat([-366.7, -360.3], [143.9, 148], 35.2, 30), facade: "stone_stevenson_stair", bayWidth: 6, floors: 1 },
      // Chemistry block: brick body, pale gridded north face, white fume hood crown and hoods (ge-low-from-northeast, ge-oblique-from-north).
      { ...flat([-360.3, -334], [116.8, 148], 30), bands: [], facade: "brick_stevenson_chem", floors: 8 },
      { ...stvBowed(-334, 0), eave: 30, roof: "flat", facade: "concrete_stevenson_chem", floors: 8 },
      { ...stvBowed(-334, 0.6), y0: 29.7, eave: 30.5, roof: "flat", solidWall: "white", roofColor: "membrane" }, // curved ledge under the crown
      { ...flat([-334, -328.4], [146, 154.6], 38), facade: "stone_stevenson_stair", bayWidth: 6, floors: 9 }, // NE stair tower, height estimate: context clue
      { ...flat([-360.3, -334], [117.5, 148], 38, 30), solidWall: "white", roofColor: "membrane" }, // lidar plateau 38
      { ...stvBowed(-334, -1), y0: 30.5, eave: 38, roof: "flat", solidWall: "white", roofColor: "membrane" },
      // Fume hoods: each shaft stands on the east block roof and widens into a head over the crown. The last head sits on the stair tower.
      ...STV_HOODS.slice(0, 4).flatMap((c): Volume[] => [
        { ...flat([c - 1.9, c + 1.9], [148, 150.8], 38, 28), solidWall: "white", roofColor: "membrane" },
        { ...flat([c - 2.15, c + 2.15], [143, 150.8], 43, 38), solidWall: "white", roofColor: "membrane" },
      ]),
      { ...flat([-333.45, -329.15], [146, 152], 43, 38), solidWall: "white", roofColor: "membrane" },
      // Canted white units on the west side of the crown, estimate: ge-oblique-from-west.
      ...[-358, -349.5, -341].map((a): Volume =>
        ({ u: [a, a + 6.5], w: [118.5, 124.5], y0: 38, eave: 39.3, roof: "hip", ridge: 1.5, ridgeAlong: "u", solidWall: "white", roofColor: "membrane" })),
    ],
    // Review 03: the bust sits against the west wall near the round plaza.
    featureWindows: chemistryWest,
    stevensonBust: { u: -354, w: 116.26, y: 1.66 },
    signs: [
      { u: -354, w: 115.94, axis: "w", flip: true, y0: 2.18, width: 0.82, height: 0.4,
        text: "ELDON", subtitle: "STEVENSON JR.", bg: "transparent", fg: "#ffdc90" },
    ],
    // Observatory dome on the south tower roof (ge-top, ge-oblique-from-west). Lidar bump to about 33 m.
    dome: { u: -428, w: 96.5, base: 30.3, radius: 3, drum: 0.8, rise: 2.4 },
    doors: [
      // SC5 lobby and rear doors between piers. Rear positions are estimates for the pre-demolition layout.
      { u: -374, w: 101.07, y: 1.65, width: 3.4, height: 2.19, glazed: true, storefront: "double" },
      { u: -389.5, w: 86.3, flip: true, y: 1.5, width: 1.8, height: 2.24, glazed: true },
      { u: -389.5, w: 90.96, flip: true, y: 1.49, width: 1.35, height: 2.24, glazed: true },
      { u: -375, w: 154.6, axis: "w", y: 1.51, width: 2.5, height: 2.45, glazed: true, storefront: true },
      // Glass entry at the foot of the stair link under a maroon canopy (sv-west-glass-link).
      { u: -393.05, w: 93.7, y: 1.37, width: 2, height: 2.55, axis: "w", flip: true, glazed: true, storefront: true },
      { u: -302.68, w: 176.4, y: -1.58, width: 1.4, height: 2.4, arch: 0.7, glazed: true }, // arched door in the retaining wall
    ],
    slabs: [
      { u: [-360.3, -334], w: [116.73, 116.81], y0: 5.2, h: 24.8, facade: "brick_law_plain" },
      { u: [-360.3, -334], w: [116.71, 116.81], y0: 1, h: 4.2, tone: "stone", ashlar: true },
      ...chemistryWest.map(({ u, width, y }): Slab => ({
        u: [u - width / 2 - 0.1, u + width / 2 + 0.1], w: [116.5, 116.75], y0: y - 0.09, h: 0.105, tone: "white",
      })),
      // Deep concrete eyebrow and glazed sidelights across the lobby bay.
      { u: [-374, -371.4], w: [98.38, 103.76], y0: 3.95, h: 0.25, tone: "towerConcrete" },
      { u: [-374, -373.96], w: [98.38, 103.76], y0: 1.58, h: 2.34, tone: "garlandPane" },
      { u: [-354.42, -353.58], w: [115.96, 116.56], y0: 1.60, h: 1.14, tone: "stadiumCharcoal" },
      ...stvPiers([-440.7, -395.1], [86.2, 106.4], ["s", "w", "n"]),
      ...stvPiers([-440.7, -427.6], [86.2, 106.4], ["e"]),
      ...stvPiers([-391, -372.5], [78.9, 141.9], ["w", "n"]),
      ...stvPiers([-391, -391], [78.9, 93.7], ["s"]),
      ...stvPiers([-392.2, -392.2], [101.1, 141.9], ["s"]),
      // South face of the south tower: paired concrete bands per floor, one slit window per floor, two louvre panels at the top.
      ...Array.from({ length: 7 }, (_, i): Slab[] => {
        const y = STV_PIER + i * (30.3 - STV_PIER) / 7;
        return [
          { u: [-441.2, -441], w: [86.2, 106.4], y0: y, h: 0.3, tone: "towerConcrete" },
          { u: [-441.2, -441], w: [86.2, 106.4], y0: y + 0.45, h: 0.2, tone: "towerConcrete" },
          ...(i < 6 ? [{ u: [-441.1, -441] as [number, number], w: (i % 2 ? [98.55, 100.05] : [92.55, 94.05]) as [number, number], y0: y + 1.6, h: 0.4, tone: "iron" as const }] : []),
        ];
      }).flat(),
      { u: [-441.1, -441], w: [88, 95.5], y0: 27.3, h: 2.5, tone: "slate" },
      { u: [-441.1, -441], w: [97, 104.6], y0: 27.3, h: 2.5, tone: "slate" },
      // SC7's limestone lower storey and sill courses wrap the plaza facade.
      ...[[-389, -372], [-362, -334]].flatMap(([a, b]): Slab[] => [
        { u: [a!, b!], w: [154.6, 154.74], y0: 4.5, h: 0.28, tone: "limestone" },
        ...[9.22, 13.89, 18.56, 23.23].map((y0): Slab => ({ u: [a!, b!], w: [154.59, 154.7], y0, h: 0.12, tone: "stone" })),
      ]),
      { u: [-378, -372.1], w: [154.58, 156.1], y0: 4.2, h: 0.26, tone: "towerConcrete" },
      // Panel joints up each hood, then a narrower neck with two red capped flues (user GE shots of Chemistry).
      ...STV_HOODS.flatMap((c, i): Slab[] => [
        ...(i < 4 ? [31, 34, 37, 40.5] : [40.5]).map((y): Slab => ({ u: [c - 2.2, c + 2.2], w: i < 4 ? [150.75, 150.9] : [151.95, 152.1], y0: y, h: 0.15, tone: "limestone" })),
        { u: [c - 1.4, c + 1.4], w: [144, 149.5], y0: 43, h: 2.8, tone: "white" },
        ...[145, 147.4].map((w): Slab => ({ u: [c - 0.5, c + 0.5], w: [w, w + 1], y0: 45.8, h: 0.4, tone: "terracotta" })),
      ]),
      // Louvred cornice along the west face of the crown.
      ...Array.from({ length: 24 }, (_, i): Slab => ({ u: [-359.8 + i * 1.1, -359.2 + i * 1.1], w: [115.8, 117.5], y0: 30.2, h: 0.35, tone: "limestone" })),
      // East-west slab roof (user GE roof shot). East end: a bank of fans on a steel deck.
      { u: [-389.5, -374], w: [129.5, 141], y0: 31.5, h: 0.3, tone: "slate" },
      ...[132, 135.5, 139].flatMap((w) => [-385.5, -378].flatMap((u) => stvFan(u, w, 31.8))),
      // Exhaust stacks with caps, a thin mast and the bent white duct.
      ...[[-386, 122.5], [-384.3, 124], [-386, 125.5]].flatMap(([u, w]): Slab[] => [
        { u: [u!, u! + 0.9], w: [w!, w! + 0.9], y0: 30.3, h: 5.5, tone: "slate" },
        { u: [u! - 0.15, u! + 1.05], w: [w! - 0.15, w! + 1.05], y0: 35.8, h: 0.3, tone: "iron" },
      ]),
      { u: [-380, -379.8], w: [124, 124.2], y0: 30.3, h: 7, tone: "iron" },
      { u: [-383, -381.8], w: [108, 118], y0: 30.8, h: 0.9, tone: "white" },
      { u: [-383, -378], w: [116.8, 118], y0: 30.8, h: 0.9, tone: "white" },
      ...[108.5, 113, 117].map((w): Slab => ({ u: [-382.6, -382.2], w: [w, w + 0.4], y0: 30.3, h: 0.5, tone: "iron" })),
      // Flat roof hatches.
      ...[[-378, 97], [-376.5, 101], [-381, 103], [-377, 107], [-379, 110], [-375.5, 112], [-386, 104], [-376, 121]].map(([u, w]): Slab => ({ u: [u!, u! + 1], w: [w!, w! + 1], y0: 30.3, h: 0.25, tone: "white" })),
      // West end: a screened plant pit with two large fans on a raised box.
      ...([[[-390.6, -373], [79.2, 79.5]], [[-390.6, -373], [92, 92.3]], [[-390.6, -390.3], [79.2, 92.3]], [[-373.3, -373], [79.2, 92.3]]] as [Slab["u"], Slab["w"]][])
        .map(([u, w]): Slab => ({ u, w, y0: 30.3, h: 1.6, tone: "limestone" })),
      { u: [-385, -377], w: [81, 87], y0: 30.3, h: 2.2, tone: "slate" },
      ...[-383, -379].flatMap((u) => stvFan(u, 84, 32.5, 1.5)),
      { u: [-389, -387], w: [83, 90], y0: 30.3, h: 0.8, tone: "white" },
      // South tower roof: ducts beside the dome, two rows of small vents and a curbed penthouse at the north end.
      { u: [-427, -425.8], w: [99.5, 104], y0: 30.3, h: 1.2, tone: "limestone" },
      { u: [-425.8, -420], w: [102.8, 104], y0: 30.6, h: 0.9, tone: "limestone" },
      ...[0, 45].map((turn): Slab => ({ u: [-425.5, -423.5], w: [99.5, 101.5], y0: 30.3, h: 1.4, turn, tone: "slate" })),
      ...[-419, -416, -413, -410].flatMap((u) => [92, 96].map((w): Slab => ({ u: [u, u + 0.9], w: [w, w + 0.9], y0: 30.3, h: 0.6, tone: u % 2 ? "slate" : "limestone" }))),
      { u: [-402, -397], w: [89, 96], y0: 30.3, h: 1.8, tone: "limestone" },
      { u: [-401.6, -397.4], w: [89.4, 95.6], y0: 32.1, h: 0.15, tone: "terracotta" },
      { u: [-395.6, -390.4], w: [91.8, 93.7], y0: 4.2, h: 0.4, tone: "terracotta" }, // maroon entry canopy
      { u: [-395.1, -391], w: [93.62, 93.7], y0: STV_PIER, h: 30.3 - STV_PIER, tone: "sky" }, // lighter blue glass over the link face
      // White upstand over the east block roof, and the parapet lip on its street edge.
      { u: [-372.5, -334], w: [148, 148.15], y0: 28, h: 2.05, tone: "white" },
      { u: [-392.2, -334], w: [154.4, 154.75], y0: 28, h: 0.5, tone: "limestone" },
      // Curtain wall mullions on the link west face, about 1.2 m across and 1.9 m up (sv-west-glass-link).
      ...[-395.1, -393.9, -392.7, -391.5].map((u): Slab => ({ u: [u, u + 0.12], w: [93.55, 93.7], y0: STV_PIER, h: 30.3 - STV_PIER, tone: "iron" })),
      ...Array.from({ length: 14 }, (_, i): Slab => ({ u: [-395.1, -391], w: [93.55, 93.7], y0: STV_PIER + i * 1.9, h: 0.12, tone: "iron" })),
      // Steel flue up the south tower east face and the fenced gas tank south of the connector (sv-south-h000, sv-south-h315).
      { u: [-428.6, -427.6], w: [106.4, 107.4], y0: -1, h: 34, tone: "slate" },
      { u: [-436.8, -430.8], w: [108.6, 113.6], h: 0.35, tone: "patio" },
      { u: [-434.6, -432.8], w: [110.2, 112], y0: 0.3, h: 5.2, tone: "white" },
      ...stvFence([-436.6, -431], [108.8, 113.4], 2.4),
      // West entry: bike racks beside the walk and a boulder cluster at its west end (sv-west-glass-link).
      // Leave the crossing sidewalk at w=73.35 open. The bed climbs 23 cm along this row.
      ...[70, 71.5, 75, 76.25, 77.5].flatMap((w) => stvRack(-390.2, w, 1.39 + (w - 70) * 0.03)),
      // Service yard behind the building (user GE shots): box truck, pickup, car and a rust dumpster.
      { u: [-413.5, -407.5], w: [123.6, 126], h: 3, turn: -35, tone: "white" },
      { u: [-407.6, -405.8], w: [123, 125.2], h: 2.3, turn: -35, tone: "limestone" },
      ...stvCar(-418, 124, 80, "white"),
      ...stvCar(-422, 124.2, 88, "iron"),
      { u: [-429, -426], w: [122.5, 126], h: 1.3, turn: 25, tone: "terracotta" },
      { u: [-428.6, -426.4], w: [122.9, 125.6], h: 1.35, turn: 25, tone: "iron" },
      // Brick kerbed bed with a large tree, and a second kerb round the southern tree (planted from CONFIG.trees.planted).
      ...([[[-405, -396], [127, 127.4]], [[-405, -404.6], [127.4, 138]], [[-405, -396], [137.6, 138]]] as [Slab["u"], Slab["w"]][])
        .map(([u, w]): Slab => ({ u, w, h: 0.7, brick: true })),
      { u: [-404.6, -399.6], w: [127.4, 137.6], h: 0.2, tone: "mulch" },
      ...([[[-438, -428], [112, 112.4]], [[-428.4, -428], [112.4, 120]], [[-438, -428], [119.6, 120]]] as [Slab["u"], Slab["w"]][])
        .map(([u, w]): Slab => ({ u, w, h: 0.35, brick: true })),
      // Planter with shrubs and its brick retaining wall at the east end.
      { u: [-402, -401.6], w: [142, 149], h: 1.2, brick: true },
      { u: [-401.6, -399.4], w: [142, 149], h: 0.9, tone: "mulch" },
      ...[142.6, 144.8, 147].map((w): Slab => ({ u: [-401.2, -399.8], w: [w, w + 1.5], h: 1.5, turn: 20, tone: "umbrellaGreen" })),
      // Brick parapet round the black connector roof, and condensers on it.
      { u: [-399.6, -399.3], w: [125.7, 154.6], y0: 6.6, h: 0.7, brick: true },
      ...[115, 116.3, 117.6].map((w): Slab => ({ u: [-396, -394.8], w: [w, w + 1], y0: 6, h: 0.8, tone: "white" })),
      // Dock block roof: the looping white duct and the ribbed intake box.
      { u: [-424, -412], w: [109.5, 110.4], y0: 6.9, h: 0.7, tone: "white" },
      { u: [-412.9, -412], w: [110.4, 115], y0: 6.9, h: 0.7, tone: "white" },
      { u: [-412, -409], w: [114.1, 115], y0: 6.9, h: 0.7, tone: "white" },
      { u: [-422, -416], w: [111.8, 115], y0: 8.6, h: 1.3, tone: "limestone" },
      ...[-421, -419.5, -418, -416.5].map((u): Slab => ({ u: [u, u + 0.25], w: [111.7, 115.1], y0: 9.9, h: 0.12, tone: "slate" })),
      // Loading doors on the dock face toward the yard.
      ...[-422, -414].map((u): Slab => ({ u: [u, u + 3.2], w: [117.9, 118.05], h: 3.2, tone: "door" })),
      // Sunken library courtyard (user-courtyard-ge, user-courtyard-photo, user-underpass-sv-a..c). The floor is leveled by
      // CONFIG.terrain.cuts to the underpass grade; plaza level is the building base plus 1.5.
      // The plaza is the library roof and opens only over the court outline in the user's drawing: a wide south part
      // (u -362 to -344.3, w 159.5 to 181) and a narrower north part (w 161 to 178.7). Library glass runs under the edge.
      ...stvGlass("w", 159.5, [-362, -344.3], 1),
      ...stvGlass("u", -344.3, [159.5, 161], 1),
      ...stvGlass("w", 161, [-344.3, -338], 1),
      ...stvGlass("u", -338, [161, 178.7], -1),
      ...stvGlass("u", -362, [159.5, 181], 1),
      // Solid fill behind the glass, the deck over it, and the covered notches at the north end.
      { u: [-362, -338], w: [157.5, 159.4], y0: -3.5, h: 5, tone: "towerConcrete" },
      { u: [-362.6, -362.1], w: [159.4, 181], y0: -3.5, h: 5, tone: "towerConcrete" },
      { u: [-337.9, -337.4], w: [159.4, 181], y0: -3.5, h: 5, tone: "towerConcrete" },
      { u: [-344.2, -338], w: [159.4, 160.9], y0: -3.5, h: 5, tone: "towerConcrete" },
      { u: [-344.3, -338], w: [178.7, 181], y0: 1.15, h: 0.35, tone: "towerConcrete" }, // deck only, open underneath toward the underpass
      // Bridge from the gallery to the spiral stair head.
      { u: [-352.1, -349.5], w: [159.4, STV_JOIN], y0: 1.1, h: 0.4, tone: "towerConcrete" },
      { u: [-350.8, -349.5], w: [STV_JOIN, 169], y0: 1.1, h: 0.4, tone: "towerConcrete" },
      // Parapets around the opening and both sides of the stair bridge.
      ...([
        [[-362, -352.1], [159.2, 159.5]], [[-349.5, -344.3], [159.2, 159.5]], [[-344.6, -344.3], [159.5, 161]],
        [[-344.3, -338], [160.7, 161]], [[-338, -337.7], [161, 178.7]], [[-344.3, -338], [178.7, 179]],
        [[-344.6, -344.3], [178.7, 181]], [[-362.3, -362], [159.5, 181]],
        [[-352.1, -351.9], [159.5, STV_JOIN]], [[-349.7, -349.5], [159.5, 169]],
        [[-350.8, -349.7], [168.8, 169]],
      ] as [Slab["u"], Slab["w"]][]).map(([u, w]): Slab => ({ u, w, y0: 1.5, h: 1, tone: "limestone" })),
      // Seen from the underpass (user drawing): a path to the spiral foot between two kerbed beds, two benches along the larger one.
      ...([
        [[-349.5, -338.5], [180.6, 181]], [[-349.5, -349.1], [171.8, 180.6]],
        [[-353.4, -353], [172, 181]], [[-357, -353.4], [180.6, 181]],
      ] as [Slab["u"], Slab["w"]][]).map(([u, w]): Slab => ({ u, w, y0: -3.1, h: 0.4, tone: "patio" })),
      { u: [-349.1, -338.5], w: [171.8, 180.6], y0: -3.1, h: 0.14, tone: "mulch" },
      { u: [-357, -353.4], w: [172, 180.6], y0: -3.1, h: 0.14, tone: "mulch" },
      ...[-348.8, -344.8].flatMap((u): Slab[] => [
        { u: [u, u + 3], w: [181.4, 182], y0: -2.65, h: 0.15, tone: "limestone", sit: { face: "-w", height: 0.55 } }, // seat, 0.45 above the court floor
        { u: [u + 0.35, u + 0.65], w: [181.5, 181.9], y0: -3.1, h: 0.45, tone: "stone" },
        { u: [u + 2.35, u + 2.65], w: [181.5, 181.9], y0: -3.1, h: 0.45, tone: "stone" },
      ]),
      // Slatted benches with backs around the tree bed.
      ...[[-363.8, 162, 1], [-363.8, 168, 1], [-366.5, 172.8, 0], [-369.5, 166.3, 1]].flatMap(([u, w, alongW]): Slab[] => alongW
        ? [{ u: [u! - 0.3, u! + 0.2], w: [w! - 1, w! + 1], y0: 1.7, h: 0.12, tone: "stone", sit: { face: "-u", height: 0.55 } }, { u: [u! + 0.2, u! + 0.3], w: [w! - 1, w! + 1], y0: 1.9, h: 0.5, tone: "stone" }, { u: [u! - 0.2, u! + 0.2], w: [w! - 0.9, w! + 0.9], y0: 1.2, h: 0.5, tone: "iron" }]
        : [{ u: [u! - 1, u! + 1], w: [w! - 0.3, w! + 0.2], y0: 1.7, h: 0.12, tone: "stone", sit: { face: "-w", height: 0.55 } }, { u: [u! - 1, u! + 1], w: [w! + 0.2, w! + 0.3], y0: 1.9, h: 0.5, tone: "stone" }, { u: [u! - 0.9, u! + 0.9], w: [w! - 0.2, w! + 0.2], y0: 1.2, h: 0.5, tone: "iron" }]),
      // Lamp posts (estimates from user-courtyard-photo).
      ...[[-368, 158.5], [-335, 157], [-364.5, 176]].flatMap(([u, w]): Slab[] => [
        { u: [u! - 0.08, u! + 0.08], w: [w! - 0.08, w! + 0.08], y0: 1.3, h: 3.6, tone: "iron" },
        { u: [u! - 0.2, u! + 0.2], w: [w! - 0.2, w! + 0.2], y0: 4.9, h: 0.4, tone: "white" },
      ]),
      // Round plaza: a long wall round the west and south, a short one at the north, open between them.
      ...plazaWall(170, 310),
      ...plazaWall(334, 390),
      ...[100, 130, 60].flatMap(plazaBench),
      ...plazaBin(plazaAt(10.7, 318)),
      ...plazaBin(plazaAt(10.5, 112)),
      { u: [plazaAt(11.6, 308)[0] - 0.09, plazaAt(11.6, 308)[0] + 0.09], w: [plazaAt(11.6, 308)[1] - 0.09, plazaAt(11.6, 308)[1] + 0.09], h: 4.6, tone: "iron" },
      { u: [plazaAt(11.6, 308)[0] - 0.35, plazaAt(11.6, 308)[0] + 0.35], w: [plazaAt(11.6, 308)[1] - 0.35, plazaAt(11.6, 308)[1] + 0.35], y0: 5.7, h: 0.3, tone: "iron" },
      // Two retaining walls (user street views): the low front one hides the stair, the taller one behind it carries
      // the arched door and runs back to the Mathematics entry.
      ...stvRibWall([-299.9, -299.4], [177.6, 197.9], "u", -4.3, 1.95),
      ...stvRibWall([-312.9, -299.9], [197.4, 197.9], "w", -4.3, 1.95),
      ...stvRibWall([-303.3, -302.8], [140, 183.9], "u", -4.3, 2.4),
      { u: [-304.2, -303.3], w: [140, 140.5], y0: -1, h: 3.4, tone: "ribConcrete" },
      // Concrete planters with spiky plants along the top.
      ...[187.5, 192].flatMap((w): Slab[] => [
        { u: [-301.4, -300.2], w: [w, w + 1.8], y0: 1.5, h: 0.6, tone: "towerConcrete" },
        ...[0, 35, 70].map((turn): Slab => ({ u: [-301.2, -300.4], w: [w + 0.5, w + 1.3], y0: 2.1, h: 0.35 + turn / 200, turn, tone: "umbrellaGreen" })),
      ]),
    ],
    stairs: [
      { u: -388, w: 157, flip: true, width: 3.6, rise: 1.5, rails: true, light: true }, // patio down to the service yard
      // Up behind the front wall to a landing, then a quarter turn up to the courtyard.
      { u: -301.35, w: 186.5, axis: "w", flip: true, width: 2.6, y0: -1.6, rise: 1.5, bare: true, light: true },
      { u: -307.35, w: 185.2, width: 2.6, y0: -0.1, rise: 1.6, rails: true, light: true },
    ],
    spirals: [{ u: -350.8, w: 169, inner: 0.7, outer: STV_OUTER, top: 1.5, from: STV_ENTRY, sweep: -270 - STV_ENTRY, ascension: true }], // OSM 764482809 and 764482810, ends east into the sunken lawn
    walks: [{ points: [[-393.05, 64], [-393.05, 93.7]], width: 2.2 }, { points: [[-324, 113], [-324, 154.6]], width: 2 }], // second walk keeps the rest of OSM 722827997
    groundRails: [[[-391.6, 69], [-391.6, 86]]], // black bike rail along the walk
    pavements: [
      { points: [[-378, 154.6], [-372.1, 154.6], [-372.1, 155], [-378, 155]], y: 1.5, tone: "redBrick" },
      // Brick plaza with its walks east to the Chemistry walk and north to the NMR garden.
      { points: Array.from({ length: 40 }, (_, i) => plazaAt(PLAZA.r, i * 9)), tone: "redBrick" },
      { points: [[-356.25, 109], [-350, 109], [-351.75, 113.35], [-356.25, 113.35]], tone: "redBrick" },
      { points: [[-356.25, 113.35], [-351.75, 113.35], [-351.75, 116.8], [-356.25, 116.8]], y: 1.66, tone: "patio", foundation: true },
      { points: [[-342, 102], [-327, 108], [-327, 113.5], [-343, 108]], tone: "redBrick" },
      { points: [[-374, 98.4], [-362, 98.4], [-362, 103.7], [-374, 103.7]], tone: "redBrick" },
      { points: [[-393.5, 85.2], [-389.5, 85.2], [-389.5, 92.3], [-393.5, 92.3]], tone: "patio" },
      // Gravel beds either side of the west walk, between and beyond the towers (sv-west-glass-link).
      { points: [[-397, 68], [-393.95, 68], [-393.95, 93.7], [-395.1, 93.7], [-395.1, 86.2], [-397, 86.2]], tone: "cobble2" },
      { points: [[-392.15, 68], [-389.2, 68], [-389.2, 78.9], [-391, 78.9], [-391, 93.7], [-392.15, 93.7]], tone: "cobble2" },
      // Concrete apron to the piers on the south and east of the south tower (sv-south-h315).
      { points: [[-443.7, 83.2], [-440.7, 83.2], [-440.7, 106.4], [-443.7, 106.4]], tone: "patio" },
      { points: [[-443.7, 106.4], [-427.6, 106.4], [-427.6, 108.6], [-443.7, 108.6]], tone: "patio" },
      // Service yard and parking inside the L, estimate: ge-oblique-from-south and ge-top.
      { points: [[-438, 118], [-407, 118], [-407, 143], [-438, 143]], tone: "patio" },
      // Red brick patio above the courtyard, running south to the Medical Research Building (user-patio-ground, user-patio-top2).
      // The two open beds and their cut corners follow the user's drawing (user-square-drawing).
      // Flat brick over the library roof: gallery, north terrace out to the Mathematics wall, and the two covered notches.
      { points: [[-362, 154.6], [-338, 154.6], [-338, 159.5], [-362, 159.5]], y: 1.5, tone: "redBrick" },
      { points: [[-344.3, 159.5], [-338, 159.5], [-338, 161], [-344.3, 161]], y: 1.5, tone: "redBrick" },
      { points: [[-344.3, 178.7], [-338, 178.7], [-338, 181], [-344.3, 181]], y: 1.5, tone: "redBrick" },
      { points: [[-338, 154.6], [-319.5, 154.6], [-319.5, 170.6], [-305, 170.6], [-305, 180.6], [-338, 180.6]], y: 1.5, tone: "redBrick" },
      { points: [[-388, 155], [-362, 155], [-362, 159], [-388, 159]], y: 1.5, tone: "redBrick" },
      { points: [[-388, 159], [-382, 159], [-382, 173], [-388, 173]], y: 1.5, tone: "redBrick" },
      { points: [[-371, 159], [-362, 159], [-362, 173], [-374, 173]], y: 1.5, tone: "redBrick" },
      { points: [[-388, 173], [-362, 173], [-362, 174], [-388, 174]], y: 1.5, tone: "redBrick" },
      { points: [[-388, 174], [-368.5, 174], [-374, 181], [-372, 183], [-372, 189], [-388, 189]], y: 1.5, tone: "redBrick" },
      { points: [[-372, 183], [-363, 180.4], [-363, 174], [-362, 174], [-362, 189], [-372, 189]], y: 1.5, tone: "redBrick" },
      ...stvKerb([[-374, 173], [-382, 173], [-382, 159], [-371, 159]]),
      // Solid soil in the bed beside the court, the ground under its court side is cut away.
      { points: [[-363, 174], [-368.5, 174], [-374, 181], [-372, 183], [-363, 180.4]], y: 1.45, tone: "lawn", foundation: true },
      ...stvKerb([[-363, 174], [-368.5, 174], [-374, 181], [-372, 183], [-363, 180.4]]),
      // Solid fill behind the retaining walls, left open over the stair.
      { points: [[-312.9, 180.6], [-307.4, 180.6], [-307.4, 197.6], [-312.9, 197.6]], y: 1.5, tone: "lawn", foundation: true },
      { points: [[-307.4, 186.5], [-299.6, 186.5], [-299.6, 197.6], [-307.4, 197.6]], y: 1.5, tone: "lawn", foundation: true },
      { points: [[-307.4, 180.6], [-303.1, 180.6], [-303.1, 183.9], [-307.4, 183.9]], y: 1.5, tone: "lawn", foundation: true },
      { points: [[-305, 170.6], [-303.1, 170.6], [-303.1, 180.6], [-305, 180.6]], y: 1.49, tone: "patio", foundation: true },
      { points: [[-305, 170.6], [-303.1, 170.6], [-303.1, 180.6], [-305, 180.6]], y: 1.5, tone: "redBrick" },
      { points: [[-302.8, 174.8], [-292, 174.8], [-292, 177.5], [-302.8, 177.5]], tone: "patio" }, // walk in to the stair and door
      { points: [[-302.8, 177.5], [-299.9, 177.5], [-299.9, 182], [-302.8, 182]], tone: "patio" }, // floor behind the front wall to the first step
    ],
  },

  "way/544597263": { // Molecular Biology: the wing over the underpass into the library courtyard (user-underpass-sv-a..c)
    grid: 5.5, bayWidth: STV_BAY, baseH: 0,
    // Level 2 breezeway (13). The art panel in 04 is attributed to both
    // the library and lecture hall, so use it only here, between the doors.
    doors: [
      ...[188.12, 192.88].map(w => ({ u: -356.85, w, y: 0.09, width: 1.85, height: 2.64, glazed: true, storefront: "double" as const })),
      { u: -341.15, w: 195.05, flip: true, y: 0.13, width: 2.35, height: 2.58, glazed: true, storefront: "double" },
    ],
    beams: [0, 1, 2].flatMap((i): FittedBeam[] => {
      const w = 189.59 + 0.72 * i, y = 0.62 + 0.43 * i;
      return [
        { from: [-356.65, w, y], to: [-356.65, w, y + 0.86], tone: "limestone", width: 0.04, depth: 0.04 },
        { from: [-356.65, w, y + 0.85], to: [-356.65, w + 0.54, y + 0.59], tone: "limestone", width: 0.05, depth: 0.05 },
        { from: [-356.65, w, y], to: [-356.65, w + 0.54, y + 0.59], tone: "copperGreen", width: 0.12, depth: 0.12 },
      ];
    }),
    volumes: [
      // Rough concrete ground walls either side of the 16 m underpass, u -357 to -341.
      { ...flat([-370.7, -357], [180.7, 197.3], 4), facade: "concrete", floors: 1 },
      { ...flat([-341, -312.9], [180.7, 197.3], 4), facade: "concrete", floors: 1 },
      // Framed brick floors bridging over it, lidar eave 27 m.
      { ...flat([-370.7, -312.9], [180.6, 197.4], 23.5, 4), facade: "brick_stevenson", floors: 6 },
      { ...flat([-370.7, -312.9], [180.6, 197.4], 27, 23.5), facade: "brick_stevenson_top", floors: 1, roofColor: "slate" },
      // Four big rounded vent units against the glazed ridge wall, on the street side flat roof.
      ...[-358, -345, -330, -323].map((u): Volume => ({ ...flat([u - 2, u + 2], [190, 193], 33.6, 27), chamfer: 1, solidWall: "white", roofColor: "membrane" })),
      // North end house with a tan shed roof beside the greenhouse.
      { ...flat([-318, -312.9], [186, 197.4], 30.4, 27), solidWall: "white", roofColor: "membrane" },
    ],
    ramps: mbRoof,
    slabs: [
      ...mbGreenhouse,
      // Dark louvre deck at the south end.
      ...Array.from({ length: 6 }, (_, i): Slab => ({ u: [-369.8 + i * 1.4, -369.2 + i * 1.4], w: [182, 194], y0: 29, h: 0.3, tone: "slate" })),
      ...[182, 193.6].flatMap((w) => [-369.8, -362.6].map((u): Slab => ({ u: [u, u + 0.4], w: [w, w + 0.4], y0: 27, h: 2, tone: "slate" }))),
      // Small white hatches along the courtyard edge, and condensers on the flat roof.
      ...[-357, -350, -343, -336, -329, -322].map((u): Slab => ({ u: [u, u + 2], w: [180.9, 181.8], y0: 27, h: 0.35, tone: "white" })),
      ...[-352, -350.5, -337].map((u): Slab => ({ u: [u, u + 1], w: [194, 195], y0: 27, h: 0.8, tone: "limestone" })),
      // North end: two windows on the house, its tan roof, and the railed ledge.
      ...[190, 192].map((w): Slab => ({ u: [-312.9, -312.82], w: [w, w + 0.8], y0: 28, h: 1.5, tone: "towerGlass" })),
      { u: [-318.2, -312.7], w: [193, 197.6], y0: 30.4, h: 0.25, tone: "stone" },
      { u: [-312.9, -312.8], w: [180.8, 197.4], y0: 28, h: 0.1, tone: "white" },
      ...mbSteps(180.8, 197.2, 1.2).map((w): Slab => ({ u: [-312.9, -312.8], w: [w, w + 0.1], y0: 27, h: 1.1, tone: "white" })),
      // White top storey on the street face with a few small windows.
      { u: [-370.7, -312.9], w: [197.4, 197.55], y0: 23.5, h: 3.7, tone: "white" },
      ...mbSteps(-368, -316, 4).map((u): Slab => ({ u: [u, u + 1.4], w: [197.55, 197.62], y0: 24.6, h: 1.4, tone: "towerGlass" })),
      // Deep concrete girder along both long faces.
      ...[180.35, 197.4].map((w): Slab => ({ u: [-370.7, -312.9], w: [w, w + 0.25], y0: 3.5, h: 2.2, tone: "towerConcrete" })),
      // Pale ceiling and the concrete beams running through the underpass.
      { u: [-357, -341], w: [180.7, 197.3], y0: 3.85, h: 0.15, tone: "limestone" },
      ...[-354.2, -351.4, -348.6, -345.8, -343].map((u): Slab => ({ u: [u - 0.2, u + 0.2], w: [180.7, 197.3], y0: 3.35, h: 0.5, tone: "towerConcrete" })),
      // Rough concrete walls lining the underpass.
      { u: [-357.05, -356.95], w: [180.7, 197.3], h: 3.9, tone: "stone" },
      { u: [-341.05, -340.95], w: [180.7, 197.3], h: 3.9, tone: "stone" },
      ...[180.55, 197.35].flatMap((w): Slab[] => [{ u: [-370.7, -357], w: [w, w + 0.1], h: 3.9, tone: "stone" }, { u: [-341, -312.9], w: [w, w + 0.1], h: 3.9, tone: "stone" }]),
      // The ribbed wall returns stop short of both lobby openings.
      { u: [-341.14, -341.04], w: [193.35, 196.9], y0: 0, h: 3.3, tone: "garlandPane" },
      // Library entrance glazing on the south wall.
      { u: [-356.95, -356.86], w: [187, 194], y0: 0, h: 3.29, tone: "towerGlass" },
      { u: [-356.85, -356.72], w: [189, 192], y0: 0.18, h: 3.03, tone: "limestone" },
      { u: [-356.73, -356.68], w: [189.09, 191.91], y0: 0.27, h: 2.85, tone: "garlandPane" },
      // Ribbed brown concrete on the underpass walls and the wing walls either side (user's street views).
      ...[-357, -341.15].flatMap((u) => Array.from({ length: 28 }, (_, i): Slab => ({ u: [u, u + 0.15], w: [180.7 + i * 0.6, 181 + i * 0.6], h: 3.5, tone: "ribConcrete" })).filter(s => u === -357 ? s.w[1] <= 187 || s.w[0] >= 194 : s.w[1] <= 193.75 || s.w[0] >= 196.35)),
      ...[[-363, -357], [-341, -334]].flatMap(([a, b]): Slab[] => [
        { u: [a!, b!], w: [197.4, 197.8], h: 4, tone: "ribConcrete" },
        ...Array.from({ length: Math.floor((b! - a!) / 0.6) }, (_, i): Slab => ({ u: [a! + i * 0.6, a! + i * 0.6 + 0.3], w: [197.8, 197.95], h: 4, tone: "ribConcrete" })),
      ]),
      { u: [-356.3, -355.7], w: [185, 185.6], h: 1.2, tone: "door" }, // bin
      // Verdigris spiked sculpture on a concrete plinth, in the rock bed: two uprights, a head and rows of spikes.
      { u: [-349.8, -348.2], w: [199.4, 201], h: 1.3, tone: "towerConcrete" },
      ...[-349.6, -348.8].map((u): Slab => ({ u: [u, u + 0.4], w: [200, 200.4], y0: 1.3, h: 3.2, tone: "copperGreen" })),
      { u: [-350, -347.9], w: [199.9, 200.5], y0: 4.5, h: 0.45, tone: "copperGreen" },
      ...Array.from({ length: 11 }, (_, i): Slab => ({ u: [-350.1, -347.9], w: [200.15, 200.25], y0: 1.55 + i * 0.27, h: 0.07, tone: "copperGreen" })),
      // River rocks over the bed.
      ...Array.from({ length: 150 }, (_, i): Slab => {
        const u = -351.8 + ((i * 0.618) % 1) * 5.6, w = 190 + ((i * 0.4142) % 1) * 13, r = 0.12 + (i % 5) * 0.035;
        return { u: [u - r, u + r], w: [w - r * 0.8, w + r * 0.8], h: 0.08 + (i % 3) * 0.05, turn: (i * 47) % 90, tone: i % 3 ? "cobble" : "cobble2" };
      }),
      // Iron fences either side of the south walk, bike racks and parked scooters behind them.
      ...stvRailing(-352.4, [203, 206.5]),
      ...stvRailing(-357.2, [199, 206.5]),
      ...[200, 201.5, 203, 204.5].flatMap((w) => stvRack(-359, w)),
      ...[203.4, 204.6, 205.8].flatMap((w): Slab[] => [
        { u: [-353, -352.7], w: [w, w + 0.7], y0: 0.12, h: 0.1, tone: "iron" },
        { u: [-352.9, -352.8], w: [w + 0.6, w + 0.68], y0: 0.2, h: 0.95, tone: "iron" },
        { u: [-353.1, -352.6], w: [w + 0.6, w + 0.68], y0: 1.15, h: 0.07, tone: "iron" },
      ]),
      // Raised planter with a grey stone kerb south of the entrance, planted from CONFIG.trees.planted.
      ...([[[-370, -362], [198, 198.4]], [[-370, -362], [205.6, 206]], [[-370, -369.6], [198.4, 205.6]], [[-362.4, -362], [198.4, 205.6]]] as [Slab["u"], Slab["w"]][])
        .map(([u, w]): Slab => ({ u, w, h: 0.6, tone: "slate" })),
      { u: [-369.6, -362.4], w: [198.4, 205.6], h: 0.45, tone: "mulch" },
    ],
    pavements: [
      // Two walks pass either side of the rock bed and sculpture, mulch beds with trees out front.
      { points: [[-353, 181], [-338.5, 181], [-338.5, 188], [-353, 188]], tone: "patio" },
      // Turn around the outer cheek to meet the whole bottom riser, tangent to the flight.
      { points: [[-353, 171.5], [-350.8, 171.5], [-350.8, 169.7], [-348.85, 169.7],
        [-348.85, 171.8], [-349.5, 171.8], [-349.5, 181], [-353, 181]], tone: "patio" },
      { points: [[-357, 180.7], [-352.4, 180.7], [-352.4, 206.5], [-357, 206.5]], tone: "patio" },
      { points: [[-346, 180.7], [-341, 180.7], [-341, 206.5], [-346, 206.5]], tone: "patio" },
      { points: [[-352.4, 188], [-346, 188], [-346, 204], [-352.4, 204]], tone: "cobble2" },
      { points: [[-352.4, 204], [-346, 204], [-346, 206.5], [-352.4, 206.5]], tone: "mulch" },
      { points: [[-341, 198], [-334, 198], [-334, 206.5], [-341, 206.5]], tone: "mulch" },
      { points: [[-359.5, 206.5], [-337, 206.5], [-337, 215.2], [-359.5, 215.2]], tone: "patio" }, // one wide walk joining the court walk
    ],
  },

  // School of Nursing, street front facing east (+w): old brick Godchaux Hall to the south, a blue glass link with a
  // stone arch porch, and the newer brick block with a glass top floor and a stone bay to the north (user photos, floor plan).
  "way/544413711": {
    grid: 6.2, bayWidth: 3.3, baseH: 0.8,
    volumes: [
      { ...flat([-362.1, -319], [248, 261.8], 19.4), facade: "brick_peabody", floors: 6, roofColor: "membrane" },
      { ...flat([-351, -319], [243, 248], 17.8), facade: "brick_peabody", floors: 5, roofColor: "membrane" },
      { ...flat([-352, -345], [258, 262.4], 21), facade: "brick_peabody", floors: 6 }, // stepped bay over the old entrance
      // Godchaux roof: grey slate patch at the north end, plant rooms toward the south.
      { ...flat([-326, -319.5], [248, 256], 20, 19.4), solidWall: "towerConcrete", roofColor: "slate" },
      { ...flat([-348, -336], [247, 253], 21.4, 19.4), solidWall: "white", roofColor: "gravel" },
      { ...flat([-360, -354], [250, 258], 21, 19.4), solidWall: "towerConcrete", roofColor: "gravel" },
      // Glass link.
      { ...flat([-319, -310.6], [243, 260.4], 21), solidWall: "garlandGlass", roofColor: "slate" },
      // Ridge skylight on the link roof.
      { u: [-317.5, -312], w: [247, 258], y0: 21, eave: 21.3, roof: "gable", ridge: 1.4, ridgeAlong: "w", glazedHip: true, solidWall: "white" },
      // Stone porch: flat topped surround proud of the glass.
      { ...flat([-318.2, -311.4], [260.4, 263.4], 7.2), solidWall: "stone", roofColor: "gravel" },
      // New block: brick, then a set back glass floor under a grey cap, and the white penthouse.
      { ...flat([-310.6, -291.2], [243, 262], 19.5), facade: "brick_buttrick", floors: 5, bayWidth: 2.9, roofColor: "membrane" },
      { ...flat([-310.6, -292], [245, 260.6], 23.8, 19.5), solidWall: "garlandGlass" },
      { ...flat([-310.9, -291.6], [244.6, 261.2], 24.6, 23.8), solidWall: "towerConcrete", roofColor: "membrane" },
      // Front brick skin, so the paired windows below replace the wall tile.
      { ...flat([-310.6, -297.6], [262, 262.08], 19.5), solidWall: "brick" },
      // Penthouse with its lower wings (user GE roof shot).
      { ...flat([-308.5, -295], [246, 257], 28.6, 24.6), solidWall: "white", roofColor: "membrane" },
      { ...flat([-304, -297], [243.2, 246], 26.8, 24.6), solidWall: "white", roofColor: "membrane" },
      { ...flat([-310.4, -308.5], [247, 256], 26.2, 24.6), solidWall: "white", roofColor: "membrane" },
      { u: [-297.6, -291.2], w: [259, 262.7], eave: 17.6, roof: "gable", ridge: 0.9, ridgeAlong: "w", solidWall: "stone", roofColor: "gravel" },
      { u: [-325.4, -321.2], w: [261.8, 263.3], eave: 4.8, roof: "flat", chamfer: 1, solidWall: "stone", roofColor: "gravel" }, // Godchaux oriel
    ],
    doors: [
      { u: -314.8, w: 263.4, y: 0, width: 3, height: 5, axis: "w", arch: 1.7, pointed: true, hood: true },
      { u: -348.5, w: 262.4, y: 0, width: 2.4, height: 3.8, axis: "w", arch: 1.2, pointed: true, hood: true },
    ],
    slabs: [
      // Link glazing: bright sunshade fins and thin mullions.
      ...Array.from({ length: 12 }, (_, i): Slab => ({ u: [-318.8, -310.8], w: [260.4, 261.1], y0: 7.9 + i * 1.1, h: 0.14, tone: "sky" })),
      ...[-317, -314.8, -312.6].map((u): Slab => ({ u: [u, u + 0.1], w: [260.4, 260.55], y0: 7.2, h: 13.8, tone: "iron" })),
      // Porch: framed panel over the arch (no lettering), cap moulding, double doors with glass and the glazed transom.
      { u: [-316.8, -312.8], w: [263.4, 263.5], y0: 5.7, h: 0.95, tone: "limestone" },
      { u: [-318.4, -311.2], w: [263.3, 263.65], y0: 7.2, h: 0.25, tone: "limestone" },
      ...[-315.9, -314.55].flatMap((u): Slab[] => [{ u: [u, u + 0.85], w: [263.5, 263.56], y0: 1.1, h: 1.9, tone: "towerGlass" }]),
      { u: [-315.7, -313.9], w: [263.5, 263.56], y0: 3.5, h: 0.9, tone: "towerGlass" },
      { u: [-314.84, -314.76], w: [263.5, 263.6], h: 4.5, tone: "limestone" },
      { u: [-316.2, -313.4], w: [263.5, 263.6], y0: 3.25, h: 0.14, tone: "limestone" },
      // New block front: pairs on the ground floor, two storey groups with grey spandrels, then a row of six.
      ...nurPairs([-309.1, -306.6, -304.1, -301.6, -299.1], 262.08, 1.3, 2.5, 0.8),
      ...nurPairs([-309.1, -306.6, -304.1, -301.6, -299.1], 262.08, 5.4, 3.4, 0.8),
      ...nurPairs([-309.1, -306.6, -304.1, -301.6, -299.1], 262.08, 11.2, 3.4, 0.8),
      ...[-309.1, -306.6, -304.1, -301.6, -299.1].map((c): Slab => ({ u: [c - 0.88, c + 0.88], w: [262.08, 262.2], y0: 8.95, h: 2.1, tone: "slate" })),
      ...nurPairs([-309.4, -307.3, -305.2, -303.1, -301, -298.9], 262.08, 16.2, 2.3, 0.65),
      ...[4.4, 15.4, 19.2].map((y): Slab => ({ u: [-310.6, -297.6], w: [262, 262.3], y0: y, h: 0.3, tone: "limestone" })),
      // Glass floor mullions.
      ...Array.from({ length: 10 }, (_, i): Slab => ({ u: [-310.2 + i * 2, -310.1 + i * 2], w: [260.6, 260.7], y0: 19.5, h: 4.3, tone: "white" })),
      // Stone bay windows.
      ...nurPairs([-294.4], 262.7, 1.3, 2.5, 1.3),
      ...nurPairs([-294.4], 262.7, 6.8, 2.8, 1.3),
      ...nurPairs([-294.4], 262.7, 12.6, 2.6, 1),
      // Raised brick planter with a stone cap before the new block.
      { u: [-309.5, -302], w: [263.8, 265.4], h: 0.9, brick: true, cap: true },
      // Limestone courses and the white oriel on Godchaux, and its parapet cap.
      ...[3.6, 16.2, 19.4].map((y): Slab => ({ u: [-362.1, -319], w: [261.8, 261.98], y0: y, h: 0.3, tone: "limestone" })),
      ...[-324.6, -323.1].map((u): Slab => ({ u: [u, u + 1.1], w: [263.3, 263.4], y0: 1.4, h: 2.4, tone: "towerGlass" })),
      // Back face on the court: the top storey ribbon, a stone course and two stone framed stair windows.
      ...Array.from({ length: 11 }, (_, i): Slab => ({ u: [-346 + i * 2.1, -344.4 + i * 2.1], w: [242.88, 243], y0: 16.7, h: 1.7, tone: "towerGlass" })),
      { u: [-351, -319], w: [242.82, 243], y0: 16.2, h: 0.25, tone: "limestone" },
      ...[-346, -325].flatMap((u): Slab[] => [
        { u: [u, u + 1.8], w: [242.86, 243], y0: 6.2, h: 7.6, tone: "limestone" },
        ...[6.8, 10.4].map((y): Slab => ({ u: [u + 0.35, u + 1.45], w: [242.8, 242.9], y0: y, h: 2.8, tone: "towerGlass" })),
      ]),
      // Long ducts and condensers on the Godchaux roof, and the parapet cap.
      { u: [-356, -330], w: [255, 256.1], y0: 19.9, h: 0.8, tone: "white" },
      { u: [-331.1, -330], w: [250, 256.1], y0: 19.9, h: 0.8, tone: "white" },
      { u: [-346, -333], w: [258, 258.8], y0: 19.9, h: 0.6, tone: "limestone" },
      ...[-354, -351, -342, -338, -333].map((u): Slab => ({ u: [u, u + 1.4], w: [249, 250.4], y0: 19.4, h: 1, tone: "slate" })),
      { u: [-362.1, -319], w: [261.5, 262], y0: 19.7, h: 0.3, tone: "limestone" },
      // New block roof vents.
      ...[-306, -302, -298].map((u): Slab => ({ u: [u, u + 1.2], w: [250, 251.2], y0: 28.6, h: 0.5, tone: "slate" })),
      // Forecourt: two parked cars, lamp posts and clipped hedges against the front.
      ...stvCar(-326, 290, 55, "slate"),
      ...stvCar(-303, 292, 120, "white"),
      ...[[-334, 279], [-293, 281]].flatMap(([u, w]): Slab[] => [
        { u: [u! - 0.08, u! + 0.08], w: [w! - 0.08, w! + 0.08], h: 3.8, tone: "iron" },
        { u: [u! - 0.25, u! + 0.25], w: [w! - 0.25, w! + 0.25], y0: 3.8, h: 0.5, tone: "white" },
      ]),
      ...([[-344, -327]] as [number, number][]).map((u): Slab => ({ u, w: [263.6, 265], h: 0.7, tone: "umbrellaGreen" })),
    ],
    pavements: [
      // Round forecourt and the walk up to the porch.
      { points: Array.from({ length: 32 }, (_, i): [number, number] => [-314.5 + 17 * Math.cos(i * Math.PI / 16), 283 + 15 * Math.sin(i * Math.PI / 16)]), tone: "patio" },
      { points: [[-318.5, 263.4], [-311, 263.4], [-311, 270], [-318.5, 270]], tone: "patio" },
      { points: [[-317, 297], [-311.5, 297], [-311.5, 312], [-317, 312]], tone: "patio" }, // drive from the street
    ],
  },

  "way/544413712": { // Frist Hall, the low wing behind the nursing front (user GE roof shot)
    grid: 6.2, bayWidth: 3.2,
    volumes: [
      { ...flat([-323, -291], [223, 243], 13), facade: "brick_peabody", floors: 3, roofColor: "membrane" },
      // South face to the court: the louvred brick tower, then the glass stair beside Godchaux.
      { ...flat([-327, -323], [223, 231], 18), solidWall: "brick", roofColor: "membrane" },
      { ...flat([-325, -323], [237.5, 243], 17), solidWall: "garlandGlass" },
      { ...flat([-323, -317], [236, 243], 20, 13), solidWall: "towerConcrete", roofColor: "gravel" },
      // Gabled dormer fronts along the west face.
      ...[-322, -309, -296].map((u): Volume => ({ u: [u - 3.5, u + 3.5], w: [223, 227], eave: 13.4, roof: "gable", ridge: 1.8, ridgeAlong: "w", facade: "brick_peabody", floors: 3, roofColor: "membrane" })),
      // Brick screened upper deck with the long mechanical penthouse.
      { ...flat([-321, -296], [229, 243], 16.5, 13), solidWall: "brick", roofColor: "membrane" },
      { ...flat([-317, -299], [236, 241], 19.4, 16.5), solidWall: "white", roofColor: "gravel" },
    ],
    slabs: [
      ...nurCourt,
      { u: [-327.1, -327], w: [225, 229], y0: 14.5, h: 2.2, tone: "slate" }, // louvre
      ...[8.2, 13, 17.6].map((y): Slab => ({ u: [-327.12, -327], w: [223, 231], y0: y, h: 0.25, tone: "limestone" })),
      ...[238.8, 240.2, 241.6].map((w): Slab => ({ u: [-325.1, -325], w: [w, w + 0.08], h: 17, tone: "white" })),
      ...[8, 11, 14].map((y): Slab => ({ u: [-325.1, -325], w: [237.5, 243], y0: y, h: 0.12, tone: "white" })),
      { u: [-320, -316], w: [230.5, 233], y0: 16.5, h: 1.6, tone: "white" },
      ...[-313, -310.5, -308].map((u): Slab => ({ u: [u, u + 1.8], w: [231, 233.4], y0: 16.5, h: 0.9, tone: "slate" })),
      { u: [-304, -298], w: [231.5, 232.5], y0: 16.8, h: 0.7, tone: "limestone" },
    ],
    pavements: [
      { points: [[-327, 216.4], [-288, 216.4], [-288, 220], [-327, 220]], tone: "paving" }, // rest of the walk that ran through the court
      { points: [[-366.8, 213], [-355, 213], [-355, 218.4], [-327, 218.4], [-327, 222], [-366.8, 222]], tone: "patio" },
      { points: [[-366.8, 222], [-357.6, 222], [-357.6, 239], [-366.8, 239]], tone: "patio" },
      { points: [[-366.8, 239], [-355, 239], [-355, 244.2], [-366.8, 244.2]], tone: "patio" },
      // Level landing to the railing, solid down to the lower ground.
      { points: [[-366.8, 244.2], [-362.3, 244.2], [-363.4, 251], [-366.8, 251]], y: 4.8, tone: "patio", foundation: true },
    ],
  },

  "way/180245281": { // Biomolecular NMR Facility
    grid: 5.5, baseH: 0,
    volumes: [
      nmrShape(nmrRing(10.7), 0, NMR.floor, { solidWall: "towerConcrete" }),
      nmrShape(nmrRing(10.35), NMR.floor, NMR.head, { solidWall: "garlandGlass" }),
      // Brick wall from beside the entry round the south side (the service rooms on the plan).
      nmrShape([...nmrArc(10.5, 105, 210), ...nmrArc(10.3, 105, 210).reverse()], NMR.floor, NMR.head - 0.7, { solidWall: "brick" }),
      nmrShape(nmrRing(10.46), NMR.head - 0.75, NMR.head - 0.65, { solidWall: "white" }), // transom rail
      nmrShape(nmrRing(NMR.r), NMR.head, NMR.eave, { solidWall: "stone", roofColor: "slate" }),
      nmrShape(nmrRing(3.3, ...nmrUpper), NMR.eave, 8.5, { solidWall: "brick", roofColor: "gravel" }),
      nmrShape(nmrRing(3.5, ...nmrUpper), 8.5, 8.75, { solidWall: "white", roofColor: "gravel" }),
    ],
    doors: [{ u: NMR.u, w: NMR.w + 10.5, y: NMR.floor, width: 1.7, height: 2.9, axis: "w", glazed: true, storefront: true }],
    stairs: [{ u: NMR.u, w: NMR.w + 10.45, axis: "w", width: 2.8, y0: 0.2, rise: NMR.floor - 0.2, rails: true }],
    slabs: [
      // Mullions round the glass, and the notches in the fascia.
      ...Array.from({ length: 36 }, (_, i) => i * 10).filter((b) => (b < 105 || b > 210) && Math.abs(b - 90) > 8)
        .map((b) => nmrDot(nmrAt(10.42, b), 0.12, NMR.floor, NMR.head - NMR.floor, "white")),
      ...Array.from({ length: 24 }, (_, i) => nmrDot(nmrAt(NMR.r, i * 15 + 7.5), 0.22, NMR.head, 1, "limestone")),
      ...Array.from({ length: 48 }, (_, i) => nmrDot(nmrAt(NMR.r - 0.35, i * 7.5), 0.16, NMR.eave, 0.1, "white")),
      // Plant on the small drum and the roof hatch.
      nmrDot(nmrAt(1.1, 330, ...nmrUpper), 1.4, 8.75, 0.6, "terracotta"),
      nmrDot(nmrAt(1.2, 130, ...nmrUpper), 0.9, 8.75, 0.35, "white"),
      nmrDot(nmrAt(4, 20), 1.6, NMR.eave, 0.45, "white"),
      // Curved railed deck running south from the entry landing, round the brick wall.
      ...nmrArc(11.2, 100, 140, 4).map((at) => nmrDot(at, 1.4, NMR.floor - 0.25, 0.25, "patio")),
      ...nmrArc(11.9, 100, 140, 1.25).map((at) => nmrDot(at, 0.06, NMR.floor, 1, "iron")),
      ...nmrArc(11.9, 100, 140, 1.25).map((at) => nmrDot(at, 0.14, NMR.floor + 1, 0.07, "iron")),
      // Lower railing round the foot of the glass on the north side.
      ...nmrArc(12.2, -40, 75, 1.25).map((at) => nmrDot(at, 0.06, 0, 1.2, "iron")),
      ...nmrArc(12.2, -40, 75, 0.625).map((at) => nmrDot(at, 0.14, 1.2, 0.07, "iron")),
      ...NMR_FENCE.flatMap(stvBars),
    ],
    groundRails: NMR_FENCE,
    pavements: [{ points: [[NMR.u - 1.6, NMR.w + 13.6], [NMR.u + 1.6, NMR.w + 13.6], [NMR.u + 1.6, 112.8], [NMR.u - 1.6, 112.8]], tone: "plaza" }], // foot of the steps to the walk
  },

  "way/544413713": { // Stevenson Center for Mathematics
    grid: 5.5, bayWidth: STV_MATH_BAY, baseH: 0, // grid 5.5 keeps one frame with the complex (OSM ring sits within 0.3 m)
    volumes: [
      // Three storeys, flat roof, lidar 11 m (sv-north-math-entry): brick ground behind a north arcade, a brick middle floor with a
      // low window band, and a top floor recessed 1.2 m behind concrete columns under a concrete fascia.
      { ...flat([-319.5, -307.3], [119.4, 170.5], STV_MATH_ARCADE - 0.05), facade: "brick_stevenson_chem", floors: 1 },
      { ...flat([-320, -303.8], [118.9, 171], 7.4, STV_MATH_ARCADE), facade: "brick_stevenson_math", floors: 1 },
      { ...flat([-320, -305], [118.9, 171], 10.4, 7.4), facade: "brick_stevenson_top", floors: 1 },
      { ...flat([-320, -303.8], [118.9, 171], 11, 10.4), solidWall: "towerConcrete", roofColor: "gravel" },
      stvPlant([-317, -311], [120, 124.5], 13, 11),
      stvPlant([-317, -311], [133, 137], 13, 11),
    ],
    // North arcade with the recessed red leaf visible in reference 05.
    // Two glass entry doors west of where the retaining wall meets the face (user drawing).
    doors: [
      { u: -307.3, w: 126.92, y: 0.02, width: 1.22, height: 2.48, painted: true },
      { u: -307.3, w: 132.1, y: 0.36, width: 3.2, height: 2.9, glazed: true, storefront: true },
      { u: -307.3, w: 137.3, y: 0.36, width: 3.2, height: 2.9, glazed: true, storefront: true },
    ],
    slabs: [
      ...stvPiers([-304.4, -304.4], [118.9, 171], ["n"], { h: STV_MATH_ARCADE, size: 0.6, bay: STV_MATH_BAY }),
      ...stvPiers([-304.4, -304.4], [118.9, 171], ["n"], { y0: 7.4, h: 3, size: 0.6, bay: STV_MATH_BAY }), // loggia columns over the piers
      // The columns carry up across the brick floors, with a haunch under each concrete band.
      ...Array.from({ length: 11 }, (_, n): Slab[] => {
        const w = 119.2 + n * 5.15;
        return [
          { u: [-303.85, -303.65], w: [w - 0.2, w + 0.2], y0: STV_MATH_ARCADE, h: 3.6, tone: "towerConcrete" },
          // Flare the column heads out to the edge beam, keeping the walk clear below.
          ...[STV_MATH_ARCADE, 10.4].flatMap(top => [0.43, 0.56, 0.69].map((half, step): Slab => ({
            u: [-304.7 - half, -304.7 + half], w: [w - half, w + half],
            y0: top - (3 - step) * 0.18, h: 0.18, tone: "towerConcrete",
          }))),
        ];
      }).flat(),
      { u: [-304, -303.7], w: [118.9, 171], y0: 3.1, h: 0.7, tone: "towerConcrete" }, // plain pale band over the arcade, no lettering
      // Bike racks in a row down the east edge of the entry walk.
      ...[-301.6, -300.2, -298.8, -297.4].flatMap((u): Slab[] => [
        { u: [u, u + 0.05], w: [150.6, 150.65], h: 0.85, tone: "iron" },
        { u: [u, u + 0.05], w: [151.35, 151.4], h: 0.85, tone: "iron" },
        { u: [u, u + 0.05], w: [150.6, 151.4], h: 0.9, tone: "iron" },
      ]).filter((s) => s.h < 0.9),
      // Fenced garden west of the entry (shrubs in CONFIG.trees.planted).
      ...STV_MATH_FENCES.flatMap(stvBars),
      // River rocks in the triangle at the fork west of the entry.
      ...Array.from({ length: 70 }, (_, n): Slab => {
        const u = -296.4 + ((n * 0.618) % 1) * 2.8, w = 113.6 + ((n * 0.4142) % 1) * 3.4, r = 0.14 + (n % 4) * 0.05;
        return { u: [u - r, u + r], w: [w - r * 0.8, w + r * 0.8], h: 0.24 + (n % 3) * 0.07, turn: (n * 47) % 90, tone: n % 3 ? "cobble" : "stone" };
      }),
    ],
    groundRails: STV_MATH_FENCES,
    // Wide brown aggregate walks: the entry apron, the front walk and the fork west of it.
    pavements: [
      { points: [[-307.3, 129.6], [-307.3, 140], [-302.8, 140], [-302.8, 151.5], [-298, 151.5], [-293.5, 157], [-293.5, 121.5], [-296.2, 124.2], [-297.4, 126.8], [-299.2, 128.4], [-303.6, 129.8]], tone: "plaza" },
      { points: [[-307.3, 124.3], [-307.3, 129.6], [-303.6, 129.8], [-303.6, 124.3]], tone: "plaza" },
      // Short pieces so the paving hugs the slope.
      ...Array.from({ length: 12 }, (_, n) => stvWalk([-292.4, 119 + n * 4], [-292.4, 123 + n * 4], 5.6)),
      { points: [[-297.4, 110], [-287.5, 108], [-289.6, 119.2], [-295.2, 121]], tone: "plaza" },
      stvWalk([-292.2, 119.5], [-282.7, 126.2], 3.2),
      stvWalk([-292.2, 133.2], [-282.7, 126.2], 3.2),
      stvWalk([-290.9, 112.8], [-308, 113.2], 3.2),
    ],
  },

  "way/261715431": BRYAN_BUILDING,

  "way/461630342": { // Science and Engineering Building and The Wond'ry
    grid: 8,
    baseH: 0,
    bayWidth: 3,
    volumes: [
      // South and middle block: precast podium, red brick with white-framed windows, cream top storey (sv-south-h000, ge-obl-h000).
      ...esbStack([-636.1, -625.5], [-226.3, -214.1], ESB_TOP, "brick_esb"),
      ...esbStack([-625.5, -611], [-221, -214.1], ESB_TOP, "brick_esb"),
      ...esbStack([-637.1, -611], [-214.1, -195.8], ESB_TOP, "brick_esb"),
      ...esbStack([-635, -611], [-195.8, -162.5], ESB_TOP, "brick_esb"),
      // North band one storey lower, bowed toward Garland, tall narrow windows (ge-wondry-pavilion-low-h240, lidar 40 m).
      ...esbStack([-611, -600.4], [-219.5, -170], ESB_NORTH_TOP, "brick_esb_north", ESB_NORTH),
      // North-east corner: curved curtain wall from the podium to the roof (ge-wondry-pavilion-low-h180).
      { ...outlineVolume([[-611, -170], [-600.5, -170], [-601.2, -165], [-602.6, -162.5], [-611, -162.5]], ESB_NORTH_TOP, ESB_PODIUM), facade: "glass_esb", floors: 7, bands: [], roofColor: "membrane" },
      { ...flat([-611, -602.6], [-170, -162.5], ESB_PODIUM), facade: "stone_esb_podium", floors: 2, bands: [] },
      // West face on 25th Ave: a glass fin tower to 36 m, then the north-west glass block on concrete pilotis to 40 m with its corner
      // rounded (sv-west-25th-h090, sv-northwest-h130, ge-obl-h090).
      { ...flat([-625.5, -613.5], [-226.8, -221], 36), facade: "glass_esb", floors: 8, bands: [], roofColor: "membrane" },
      { ...outlineVolume([[-613.5, -226.5], [-605.6, -226.5], [-604.3, -224], [-604.3, -219.5], [-613.5, -219.5]], 40.4, 8), facade: "glass_esb", floors: 7, bands: [], roofColor: "membrane" },
      { ...flat([-613.5, -604.8], [-223.5, -219.5], 8), facade: "stone_esb_podium", floors: 2, bands: [] }, // recessed ground storey behind the pilotis
      // East wing toward Olin, pale precast, with the arched entry on its north end (sv-north-garland-h200, lidar 13.4 m).
      { ...flat([-626.7, -592.2], [-162.5, -154], 13.4), facade: "stone_esb_podium", floors: 3, bands: [], roofColor: "membrane" },
      // Concrete block joining the drum to the tower (lidar 22 m).
      { ...flat([-601, -596.5], [-174.5, -162.5], 21.8), solidWall: "towerConcrete", roofColor: "membrane" },
      // The Wond'ry: concrete plinth, two glazed storeys on a pale mullion grid, a concrete fascia and a dark roof (ge-wondry-pavilion-low-h180).
      { ...outlineVolume(ESB_WONDRY, 6.6), facade: "stone_esb_podium", floors: 1, bands: [] },
      { ...outlineVolume(ESB_WONDRY, 15.8, 6.6), facade: "glass_esb_pavilion", floors: 2, bands: [] },
      { ...outlineVolume(ESB_WONDRY, 18.6, 15.8), solidWall: "towerConcrete", roofColor: "slate" },
      // Round stair drum at the east end of the band: glazed shaft, concrete top band, shallow cap (dome below).
      { ...outlineVolume(circle(ESB_DRUM.u, ESB_DRUM.w, ESB_DRUM.r), 16.8), facade: "glass_esb", floors: 3, bands: [] },
      { ...outlineVolume(circle(ESB_DRUM.u, ESB_DRUM.w, ESB_DRUM.r), 20.6, 16.8), solidWall: "towerConcrete", roofColor: "membrane" },
      // West terrace behind the 25th Ave retaining wall (lidar 4 to 5 m north, 2 to 3 m south).
      { ...flat([-627, -604.5], [-234.5, -226.3], 4.2), solidWall: "stone", roofColor: "membrane" },
      { ...flat([-640, -627], [-233, -226.3], 2.8), solidWall: "stone", roofColor: "membrane" },
      // South loading dock with two roller doors (sv-south-h000, lidar 5.8 m).
      { ...flat([-641.1, -636.1], [-214, -195.6], 5.8), facade: "stone_esb_podium", floors: 1, bands: [], roofColor: "membrane" },
      // Rooftop plant (lidar 44 to 48 m; ge-top, ge-roof-close-h090).
      esbPlant([-633.6, -626.8], [-211.4, -184], 46.8, ESB_TOP),
      esbPlant([-623.2, -616], [-219.3, -215.5], 46.7, ESB_TOP),
      esbPlant([-622.3, -616.6], [-193.7, -177.7], 46, ESB_TOP),
      esbPlant([-629.5, -624.5], [-182.5, -177.5], 48, ESB_TOP),
      esbPlant([-610.6, -603.5], [-223, -211], 46, ESB_NORTH_TOP),
      esbPlant([-610.6, -604], [-208, -197], 46, ESB_NORTH_TOP),
      esbPlant([-610.6, -605], [-196, -178], 44.2, ESB_NORTH_TOP),
    ],
    dome: { u: ESB_DRUM.u, w: ESB_DRUM.w, base: 20.6, radius: 5.3, drum: 0.4, rise: 0.8 },
    slabs: [
      // Concrete fins on the west towers: full height on the 36 m tower, from the pilotis up on the north-west block (lidar 35 m fins).
      ...[-625.8, -619.5, -613.4].map((u): Slab => ({ u: [u - 0.35, u + 0.35], w: [-228.4, -226.8], y0: 4.2, h: 32.3, tone: "towerConcrete" })),
      ...[-609.3, -605.2].map((u): Slab => ({ u: [u - 0.35, u + 0.35], w: [-228.8, -226.5], y0: 8, h: 27, tone: "towerConcrete" })),
      ...[-612.8, -609.3, -605.2].map((u): Slab => ({ u: [u - 0.45, u + 0.45], w: [-226.4, -225.5], y0: 0, h: 8, tone: "towerConcrete", foundation: true })), // pilotis
      // Roller doors in the dock face.
      ...[[-211, -206.5], [-205.5, -201]].map((w): Slab => ({ u: [-641.25, -641.1], w: w as [number, number], y0: 2, h: 4.2, tone: "cobble2" })),
      // Wond'ry roof: four skylight frames along the curve.
      ...([[-588.5, -199.5, 18], [-587.4, -193.5, 8], [-587, -187.5, 0], [-587.4, -181.5, -8]] as const).map(([u, w, turn]): Slab => ({ u: [u - 2, u + 2], w: [w - 2.4, w + 2.4], y0: 18.6, h: 0.5, turn, tone: "towerGlass" })),
      // Roof: cooling fans on the north-west plant, silver duct runs and exhaust stacks (ge-top, ge-roof-close-h090).
      ...[-609, -606].flatMap((u) => [-206.3, -203, -199.7].map((w): Slab => ({ u: [u - 1.2, u + 1.2], w: [w - 1.2, w + 1.2], y0: 46, h: 0.5, tone: "iron" }))),
      { u: [-619.2, -618], w: [-213, -180], y0: ESB_TOP, h: 1.4, tone: "towerGlassPale" },
      { u: [-627.5, -619.2], w: [-190.8, -189.6], y0: ESB_TOP, h: 1.4, tone: "towerGlassPale" },
      { u: [-614.5, -613.3], w: [-210, -176], y0: ESB_TOP, h: 1.2, tone: "towerGlassPale" },
      ...([[-614, -200], [-614, -195.5], [-620.5, -205.5], [-628, -175]] as const).map(([u, w]): Slab => ({ u: [u - 0.5, u + 0.5], w: [w - 0.5, w + 0.5], y0: ESB_TOP, h: 3.6, tone: "white" })),
    ],
    hoods: [
      // Big concrete arch over the glazed east entry (sv-north-garland-h200; size estimated).
      { u: -592.2, w: -158.3, y: 3.4, width: 6.6, height: 7.4, rise: 3.3, frame: 0.6, panel: "towerGlass", frameTone: "towerConcrete" },
    ],
    doors: [
      { name: "wondry", u: -582.8, w: -186, y: 2.65, width: 3.2, height: 3, glazed: true, storefront: true },
      { name: "east-arch", u: -592.2, w: -158.3, y: 3.4, width: 3.4, height: 3.3, arch: 1, glazed: true },
      { name: "south", u: -636.1, w: -218.5, flip: true, y: 0.7, width: 1.2, height: 2.4 },
    ],
    // Ramp up the face of the 25th Ave retaining wall and a short flight onto the terrace near the north corner (sv-west-25th-h090).
    ramps: [{ u: [-640, -615], w: [-236.3, -234.6], y: [0.3, 4.2], axis: "u", rails: true, tone: "paving" }],
    stairs: [{ u: -606, w: -234.5, axis: "w", flip: true, width: 3, y0: 1.1, rise: 3.1, light: true, rails: true }],
    pavements: [
      { points: [[-626.5, -234.2], [-604.8, -234.2], [-604.8, -226.6], [-626.5, -226.6]], y: 4.22, tone: "mulch" }, // planted terrace top
      { points: [[-585.5, -208], [-578.5, -208], [-577.5, -186], [-578.5, -168], [-587.5, -160], [-590.6, -171.5]], tone: "paving" }, // apron off Garland
    ],
  },

  "way/461630341": { // Olin Hall
    grid: 6.4,
    baseH: 0,
    bayWidth: 3,
    volumes: [
      // West window wall: four-pane ribbon windows with dark frames between the ribs, under a blank top band.
      { ...flat([-621.8, -584.4], [OLIN_W_FACE, OLIN_W_FACE + 0.8], OLIN_BAND), facade: "concrete_olin_ribbon", floors: 8, bayWidth: 2.6, bands: [] },
      { ...flat([-621.8, -584.4], [OLIN_W_FACE - 0.6, OLIN_W_FACE + 0.8], OLIN_TOP, OLIN_BAND), ...OLIN_CONCRETE },
      // Core, split round the sunken plant well (lidar 29 m, about 9 by 10 m); the west half stands about a metre higher.
      { ...flat([-621.8, -609], [OLIN_W_FACE + 0.8, -154], OLIN_TOP), ...OLIN_CONCRETE },
      { ...flat([-621.8, -609], [-154, OLIN_E_FACE], OLIN_TOP_E), ...OLIN_CONCRETE },
      { ...flat([-609, -600], [OLIN_W_FACE + 0.8, -153.5], OLIN_TOP), ...OLIN_CONCRETE },
      { ...flat([-609, -600], [-153.5, OLIN_E_FACE], 28.8), ...OLIN_CONCRETE },
      { ...flat([-600, -584.4], [OLIN_W_FACE + 0.8, -154], OLIN_TOP), ...OLIN_CONCRETE },
      { ...flat([-600, -584.4], [-154, OLIN_E_FACE], OLIN_TOP_E), ...OLIN_CONCRETE },
      // North pylon tower: a big rounded panelled block, a dark glass slot, then a narrower block set back (user-fins-and-pylons).
      { ...flat([-584.4, -578.6], [-161.5, -152.6], 34.6), ...OLIN_CONCRETE, chamfer: 0.9 },
      { ...flat([-584.4, -579.8], [-152.6, -151.3], 33.6), ...OLIN_CONCRETE },
      { ...flat([-584.4, -579.3], [-151.3, -147.5], 33.6), ...OLIN_CONCRETE, chamfer: 0.7 },
      // South stair block.
      { ...flat([-627.3, -621.8], [-161.2, -147.8], 34.2), ...OLIN_CONCRETE, chamfer: 0.7 },
      // East pylons with rounded corners.
      ...OLIN_PYLONS.map(([u0, u1, top, edge]): Volume => ({ ...flat([u0, u1], [OLIN_E_FACE, edge], top), slopeW: -3, ...OLIN_CONCRETE, chamfer: 0.5 })),
      // Base strip between the pylons (lidar 7 m).
      { ...flat([-619.1, -608.4], [OLIN_E_FACE, OLIN_E_EDGE], 6.8), ...OLIN_CONCRETE },
      { ...flat([-599.6, -587.4], [OLIN_E_FACE, OLIN_E_EDGE], 6.8), ...OLIN_CONCRETE },
      // Low south base with the doors, and the south-east annex (lidar 7 to 9 m; sv-south-h000), blank concrete.
      { ...flat([-626.7, -621.8], [-147.8, -141], 8.2), ...OLIN_CONCRETE },
      { ...flat([-627.2, -622.5], [-141, -132.5], 8.6), ...OLIN_CONCRETE },
      // Rounded ribs sweeping out to grade.
      ...OLIN_FINS.flatMap(olinFin),
    ],
    ramps: OLIN_LEDGES.flat(),
    slabs: [
      // Dark glass slots: north tower, staggered groups on the south block, narrow pale strips beside the east pylons and down the
      // middle pair (user-fins-and-pylons, ge-low-nw, sv-east-h270).
      { u: [-579.95, -579.75], w: [-152.6, -151.3], y0: 5, h: 27, tone: "olinGlass" },
      ...([[-156.6, 13], [-155.8, 19], [-156.6, 25]] as const).map(([w, y0]): Slab => ({ u: [-627.45, -627.3], w: [w, w + 1.4], y0, h: 5.4, tone: "olinGlass" })),
      ...[[-619.1, -618.6], [-608.9, -608.4], [-599.6, -599.1], [-587.9, -587.4]].map((u): Slab => ({ u: u as [number, number], w: [OLIN_E_FACE, OLIN_E_FACE + 0.12], y0: 7.2, h: 24.5, tone: "towerGlass" })),
      { u: [-604.6, -603.4], w: [OLIN_E_FACE, OLIN_E_FACE + 0.12], y0: 7.2, h: 20.5, tone: "towerGlass" },
      // Roof well plant: a casing with three fans, and small boxes round the well edge (ge-top, esb ge-obl-h270).
      { u: [-607.8, -601.2], w: [-152.5, -145], y0: 28.8, h: 2.4, tone: "olinConcrete" },
      ...[-606.3, -604.5, -602.7].map((u): Slab => ({ u: [u - 0.6, u + 0.6], w: [-149.6, -148.4], y0: 31.2, h: 0.3, tone: "iron" })),
      { u: [-612.5, -610], w: [-152, -149], y0: OLIN_TOP_E, h: 1.5, tone: "olinConcrete" },
      { u: [-598.5, -596], w: [-150, -147], y0: OLIN_TOP_E, h: 1.5, tone: "olinConcrete" },
      { u: [-605.5, -602.5], w: [-157.5, -155], y0: OLIN_TOP, h: 1.5, tone: "olinConcrete" },
      // Low planter wall along the east base, about 40 m (ge-obl-h270, ge-obl-h315, sv-east-h270).
      { u: [-622, -582], w: [OLIN_E_EDGE, OLIN_E_EDGE + 1.2], h: 1, tone: "olinConcrete", cap: true },
    ],
    doors: [
      { name: "south", u: -627.3, w: -155.9, flip: true, y: 1.6, width: 1.8, height: 2.6, glazed: true, storefront: true },
      { name: "south-base", u: -626.7, w: -144.5, flip: true, y: 0.8, width: 3.2, height: 2.9, glazed: true, storefront: true },
    ],
  },

  "way/544597154": { // Biological Sciences Building / Medical Research Building III
    grid: 6.5,
    bayWidth: 3,
    stairs: [{ u: mrbWest, w: 196, axis: "w", flip: true, width: 6, y0: mrbPlaza,
      rise: mrbLanding - mrbPlaza, risers: 6, tread: 0.34, landing: 2.26, light: true,
      brickCheeks: true, cheekTone: "towerConcrete", cheekWidth: 0.32, cheekHeight: 0.94, slopedCheeks: true }],
    beams: mrbRails,
    doors: [-379.5,-375.8].map(u => ({ u, w: 195.83, axis: "w", flip: true, y: mrbLanding,
      width: 1.8, height: 2.68, glazed: true, storefront: "double" })),
    signs: [{ u: mrbWest, w: 195.78, axis: "w", flip: true, y0: mrbLanding+1.34, width: 1.54, height: 0.59,
      text: "Biological Sciences", subtitle: "Medical Research Building III", bg: "#33434b", fg: "#f5f0de" }],
    // Roof from Google Earth 3D (ge2-mrb-roof, ge2-from-west-roofs): ribbed white plant rooms, a row of four cooling fans and a skylight strip.
    slabs: [
      ...mrbEntry,
      ...mrbGallery,
      ...[249, 256, 263, 270, 277].flatMap((w): Slab[] => [
        { u: [-365.35, -365.1], w: [w, w + 3.4], y0: 7.6, h: 2.8, tone: "copperGreen", facadeGrade: true },
        ...[0.8, 1.7, 2.6].map((d): Slab => ({ u: [-365.12, -365.05], w: [w + d, w + d + 0.1], y0: 7.6, h: 2.8, tone: "iron", facadeGrade: true })),
        { u: [-365.35, -364.95], w: [w - 1.3, w - 0.4], y0: 6.12, h: 5.4, tone: "limestone", facadeGrade: true },
        { u: [-364.95, -364.7], w: [w - 1, w - 0.7], y0: 8.5, h: 1, tone: "iron", facadeGrade: true },
      ]),
      ...([[[-398, -390.4], [208.4, 232], 49.4], [[-371.5, -363.7], [219.2, 238.7], 45.9], [[-398, -390.5], [258.6, 279], 49.3], [[-375, -368.1], [258.6, 279], 45.4]] as [Slab["u"], Slab["w"], number][])
        .flatMap(([u, w, y0]) => Array.from({ length: Math.floor((w[1] - w[0]) / 2) }, (_, i): Slab[] =>
          [u[0] - 0.2, u[1]].map((edge): Slab => ({ u: [edge, edge + 0.2], w: [w[0] + 1 + i * 2, w[0] + 1.35 + i * 2], y0, h: 57.6 - y0, tone: "towerConcrete" }))).flat()),
      ...[-394, -387.5, -381, -374.5].flatMap((u): Slab[] => [
        { u: [u, u + 5], w: [248, 254], y0: 49.3, h: 2, tone: "towerConcrete" },
        { u: [u + 0.9, u + 4.1], w: [249.4, 252.6], y0: 51.3, h: 0.25, tone: "iron", turn: 45 },
        { u: [u + 0.9, u + 4.1], w: [249.4, 252.6], y0: 51.3, h: 0.3, tone: "iron" },
      ]),
    ],
    volumes: [
      { ...flat([-399.1, -384.2], [195, 196], 41.3), facade: "brick_stevenson_chem" },
      // West end: brick on the south half, glazed floors on the north, under a sloped white metal cap.
      { ...flat([-399.25, -386], [196, 208], 42), facade: "brick_stevenson_chem" },
      { ...flat([-386, -370.8], [196, 208], 42), facade: "concrete_stevenson_chem" },
      { u: [-399.25, -370.8], w: [196, 208], y0: 42, eave: 44, roof: "hip", ridge: 5.4, ridgeAlong: "u", solidWall: "white", roofColor: "membrane" },
      flat([-399.25, -370.8], [208, 245.1], 49.4),
      flat([-370.8, -367.4], [197.3, 210.3], 42.3),
      flat([-367.4, -362.7], [207.4, 210.3], 42.3),
      // The ground storey is cut back flush with the alley wall; the floors above it roof the covered walk to the nursing lawn.
      flat([-370.8, -365.25], [210.3, 245.1], 11.7),
      flat([-370.8, -360], [210.3, 245.1], 45.9, 11.7),
      flat([-399.4, -371.6], [245.1, 257], 51.5),
      flat([-399.4, -371.6], [257, 283.8], 49.3),
      flat([-371.6, -365.25], [245.1, 283.8], 45.4),
      flat([-365.25, -362.6], [245.1, 267.5], 18.7, 11.7),
      flat([-399.35, -365.9], [283.8, 286.9], 46),
      flat([-399.2, -366.5], [286.9, 288.5], 40.8),
      flat([-399.2, -366.5], [288.5, 289.7], 40.8, 11.7),
      flat([-399.1, -371.6], [289.7, 291.5], 30.5, 11.7),
      flat([-371.6, -366.5], [289.7, 291.5], 38, 11.7),
      flat([-399.1, -371.6], [291.5, 294.7], 30.5, 11.7),

      // Broad returns rise above the main roof at both sides of the plant areas.
      { ...flat([-398, -390.4], [208.4, 232], 57.6, 49.4), solidWall: "white" },
      { ...flat([-371.5, -363.7], [219.2, 238.7], 57.1, 45.9), solidWall: "white" },
      { ...flat([-398, -390.5], [258.6, 279], 57.6, 49.3), solidWall: "white" },
      { ...flat([-375, -368.1], [258.6, 279], 57.6, 45.4), solidWall: "white" },
      // Sloped white cap on the avenue end, and the glass skylight strip.
      { u: [-399.2, -366.5], w: [283.8, 288.5], y0: 46, eave: 46.4, roof: "hip", ridge: 3.5, ridgeAlong: "u", solidWall: "white", roofColor: "membrane" },
      { u: [-385, -381], w: [215, 238], y0: 49.4, eave: 49.6, roof: "hip", ridge: 1.4, ridgeAlong: "w", glazedHip: true, solidWall: "white" },
    ].map((v): Volume => ({ facade: "concrete_mrb", roofColor: "slate", ...v } as Volume)),
  },
};
