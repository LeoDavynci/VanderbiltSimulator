import type { Override, Volume, Massing } from "../buildingSpecs";
import { houseDetails } from "./houseDetails";

// Kensington Promenade faces +w. A full lower level opens onto the north patio.
const { box, wall, beam, slabs, doors, beams, windowCuts } = houseDetails();
const brick = "brick_peabody_plain",
  porch = 3.2,
  court = 0.79;
const front = wall("w", -20.7),
  east = wall("u", -378.6),
  west = wall("u", -393.9, true),
  rear = wall("w", -39.8, true),
  service = wall("w", -44.6, true);
const volumes: Volume[] = [];
function wing(u: [number, number], w: [number, number]) {
  volumes.push({
    u,
    w,
    eave: 9.89,
    roof: "flat",
    roofColor: "garlandSlate",
    facade: brick,
    bands: [],
  });
  const x = (u[0] + u[1]) / 2,
    z = (w[0] + w[1]) / 2,
    a = u[1] - u[0],
    b = w[1] - w[0];
  box(x, z, 9.52, a + 0.14, b + 0.14, 0.35, "white");
  box(x, z, 9.87, a + 0.26, b + 0.26, 0.095, "slate");
}
wing([-393.9, -378.6], [-39.8, -20.7]);
wing([-388.73, -384.3], [-44.6, -39.8]);
wing([-390.9, -388.73], [-44.6, -41.28]);

// Cream rails and pilasters project past the masonry. Each glazed unit sits back in a real wall opening.
type Face = typeof front;
function sash(
  f: Face,
  x: number,
  y: number,
  a: number,
  h: number,
  panes = 3,
  transom = false,
) {
  f.window(x, y, a, h, transom || f === rear ? "bcmGlass" : "towerGlassPale");
  const top = y + h - (transom ? 0.44 : 0.09);
  if (transom) f.panel(x, top, a - 0.11, 0.089, "white", -0.026, 0.08);
  for (let i = 1; i < panes; i++)
    f.panel(
      x + a * (i / panes - 0.5),
      y + 0.06,
      0.065,
      top - y - 0.06,
      "white",
      -0.03,
      0.09,
    );
  // Narrow glazing bars stay inside the jamb. Transoms have a single row of lights.
  if (h < 0.6) return;
  if (a > 1.3)
    for (let i = 0; i < panes; i++)
      f.panel(
        x + a * ((i + 0.5) / panes - 0.5),
        y + 0.11,
        0.024,
        top - y - 0.14,
        "white",
        -0.08,
        0.029,
      );
  for (let i = 1; i < 5; i++)
    f.panel(
      x,
      y + 0.07 + ((top - y - 0.07) * i) / 5,
      a - 0.18,
      i === 3 ? 0.046 : 0.019,
      "white",
      -0.073,
      0.038,
    );
}
function panel(f: Face, x: number, y: number, a: number, h: number) {
  f.panel(x, y, a, h, "limestone", 0.016, 0.056);
  for (const s of [-1, 1]) {
    f.panel(x + (s * (a - 0.115)) / 2, y, 0.115, h, "white", 0.076, 0.126);
    f.panel(
      x,
      y + ((s + 1) * (h - 0.12)) / 2,
      a - 0.23,
      0.12,
      "white",
      0.076,
      0.126,
    );
  }
}
function grid(f: Face, c: number, width: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = c + (i - (n - 1) / 2) * width;
    if (f === front && i === 1) {
      f.door(x, porch, 1.81, true, "bcmGlass");
      for (const s of [-1, 1])
        sash(f, x + s * 1.11, porch + 0.12, 0.37, 2.23, 1);
      sash(f, x, porch + 2.43, 2.51, 0.43, 3);
    } else sash(f, x, porch + 0.16, width - 0.18, 2.66, 3, true);
    panel(f, x, 6.04, width, 1.16);
    sash(f, x, 7.29, width - 0.18, 1.97);
    f.panel(x, 9.26, width, 0.26, "white");
  }
  for (let i = 0; i <= n; i++)
    f.panel(c + (i - n / 2) * width, porch, 0.21, 6.27, "white", 0.073, 0.17);
}
grid(east, -26.4, 2.12, 4);
grid(front, -384.36, 2.68, 3);

// Square, coursed porch columns under the stepped flat entablature.
for (const u of [-388.28, -385.67, -383.06, -380.45]) {
  box(u, -18.32, porch, 0.445, 0.445, 5.68, "white");
  for (let i = 0; i < 22; i++)
    box(u, -18.32, porch + 0.06 + 0.254 * i, 0.465, 0.465, 0.238, "white");
  for (const y of [porch, 8.68]) box(u, -18.32, y, 0.59, 0.59, 0.2, "white");
}
box(-384.36, -19.16, 8.88, 8.91, 3.29, 0.79, "white");
box(-384.36, -19.16, 9.06, 9.08, 3.42, 0.134, "limestone");
box(-384.36, -19.16, 9.57, 9.26, 3.65, 0.21, "white");
box(-384.36, -19.16, 9.78, 9.39, 3.74, 0.14, "slate");

// West stairwell glazing spans three levels. The service elevation has windows only at the top.
for (const [x, a, n] of [
  [-38.76, 0.99, 2],
  [-37.22, 1.74, 3],
  [-35.68, 0.99, 2],
] as const) {
  for (const [y, h] of [
    [0.96, 1.42],
    [4.44, 1.36],
    [7.64, 1.73],
  ] as const)
    sash(west, x, y, a, h, n);
  panel(west, x, 2.42, a + 0.14, 1.92);
  panel(west, x, 5.87, a + 0.14, 1.71);
}
for (const x of [-39.35, -38.15, -36.29, -35.09])
  west.panel(x, 0.82, 0.17, 8.7, "white", 0.068, 0.16);
for (const x of [-33.17, -30.38, -26.24, -23.42])
  sash(west, x, 7.63, 1.72, 1.72);
west.panel(-27.4, 7.48, 13.19, 0.092, "garlandBronze");
function utilityDoor(f: Face, x: number, y: number) {
  f.panel(x, y, 1.22, 2.37, "limestone");
  f.panel(x, y, 1.06, 2.28, "white", 0.106, 0.047);
  f.panel(x + 0.37, y + 0.89, 0.063, 0.32, "garlandMetal", 0.169, 0.078);
  f.panel(x, y + 1.86, 0.34, 0.1, "terracotta", 0.15, 0.03);
}
utilityDoor(west, -28.5, 1.43);
doors.push({
  axis: "u",
  flip: true,
  u: -393.9,
  w: -28.5,
  y: 1.43,
  width: 1.06,
  height: 2.28,
  visual: false,
});
utilityDoor(service, -385.68, court);
doors.push({
  axis: "w",
  flip: true,
  u: -385.68,
  w: -44.6,
  y: court,
  width: 1.06,
  height: 2.28,
  visual: false,
});
// IMG_6061 shows the service return and the valance below the canopy.
const returnSill = 0.55,
  returnW = -40.54;
utilityDoor(wall("u", -388.73, true), returnW, returnSill);
doors.push({
  axis: "u",
  flip: true,
  u: -388.73,
  w: returnW,
  y: returnSill,
  width: 1.06,
  height: 2.28,
  visual: false,
});
service.panel(-385.68, 3.13, 1.68, 0.22, "terracotta", 1.19, 0.09);
for (const x of [-386.48, -384.88]) {
  beam([x, -44.63, 3.23], [x, -45.8, 3.23], 0.075, "terracotta");
  beam([x, -44.63, 3.24], [x, -44.63, 3.8], 0.08, "terracotta");
  for (let i = 0; i < 7; i++)
    box(
      x,
      -44.68 - 0.16 * i,
      3.24,
      0.052,
      0.165,
      0.54 - i * 0.068,
      "terracotta",
    );
}
wall("u", -390.9, true).panel(
  -42.94,
  5.24,
  0.26,
  0.19,
  "towerConcrete",
  0.12,
  0.2,
);
rear.panel(-392.74, 5.24, 0.27, 0.17, "towerConcrete", 0.12, 0.21);
for (const x of [-385.68, -388.08, -390.4])
  service.panel(x, 5.24, 0.24, 0.17, "towerConcrete", 0.12, 0.21);
for (const [w, y, a] of [
  [-38.19, 0.77, 0.91],
  [-37.11, 0.82, 0.96],
  [-31.48, 1.25, 1.43],
  [-22.74, 1.8, 1.31],
] as const) {
  box(-394.54, w, y, 1.07, a, 1.06, "towerConcrete");
  for (let i = 0; i < 8; i++)
    box(
      -395.09,
      w,
      y + 0.12 + i * 0.108,
      0.042,
      a - 0.16,
      0.057,
      "garlandMetal",
    );
  box(-394.54, w, y + 1.06, 0.77, a * 0.77, 0.044, "garlandMetal");
}
for (const w of [-34.4, -33.96, -33.52]) {
  west.panel(w, 1.76, 0.36, 0.52, "towerConcrete", 0.12, 0.24);
  west.panel(w, 1.2, 0.044, 0.62, "garlandMetal", 0.085, 0.055);
}
// Recessed rear entry and stepped letters above the landing.
rear.door(-382.4, court, 1.84, true, "bcmGlass");
rear.panel(-382.4, court + 2.47, 3.16, 0.19, "towerGlassPale");
rear.panel(-382.4, 4.16, 3.64, 1.54, "white", -0.21, 0.035);
for (const x of [-383.02, -381.78]) rear.panel(x, 4.14, 0.17, 1.61, "white");
for (const x of [-383.7, -381.1]) sash(rear, x, court, 0.63, 2.39, 1);
rear.panel(-382.4, 3.24, 3.85, 0.25, "white", 0.31, 0.75);
rear.panel(-382.4, 3.49, 4.01, 0.096, "slate", 0.32, 0.82);
for (const x of [-383.62, -382.4, -381.18]) {
  panel(rear, x, 3.62, 1.22, 0.53);
  sash(rear, x, 4.21, 1.08, 1.44, 2);
}
panel(rear, -382.4, 5.73, 3.68, 3.8);
for (const x of [-383.41, -381.39])
  rear.panel(x, 5.74, 0.15, 3.73, "white", 0.13, 0.14);
rear.panel(-382.4, 8.71, 3.64, 0.12, "white", 0.132, 0.15);
for (const w of [-37.9, -34.1, -22.8])
  box(-388.27, w, 9.98, 1.03, 1.12, 0.36, "towerConcrete");

// Raised lawn terrace, brick retaining walls, and terrace benches.
const pavements: NonNullable<Massing["pavements"]> = [];
function pad(a: number, b: number, c: number, d: number, y: number) {
  pavements.push({
    points: [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ],
    y,
    foundation: true,
    tone: "paving",
    finish: y === court ? "runningBond" : "jointed",
  });
}
pad(-388.93, -379.9, -20.7, -12.71, porch);
pad(-392.15, -388.93, -18.03, -12.95, porch);
pad(-379.9, -374.53, -18.03, -12.95, porch);
pad(-395.45, -393.9, -29.29, -27.71, 1.43);
pad(-396.77, -378.17, -48.74, -44.6, court);
pad(-396.77, -390.9, -44.6, -39.8, court);
// Two steps descend to the service door without a raised patio slab covering them.
pad(-389.98, -388.73, -41.28, -39.8, returnSill);
pad(-390.9, -390.56, -41.28, -39.8, court);
for (const w of [-41.22, -39.88]) {
  box(-391.32, w, court, 0.054, 0.054, 0.93, "iron");
  box(-389.44, w, returnSill, 0.054, 0.054, 0.93, "iron");
  beam([-391.32, w, court + 0.91], [-390.56, w, court + 0.91], 0.055);
  beam([-390.56, w, court + 0.91], [-389.44, w, returnSill + 0.91], 0.055);
}
pad(-384.3, -378.17, -44.6, -39.8, court);
function retaining(
  u: number,
  w: number,
  a: number,
  b: number,
  bottom: number,
  top: number,
) {
  box(u, w, bottom, a, b, top - bottom, "brick").facade = brick;
  box(u, w, top, a + 0.072, b + 0.072, 0.094, "limestone");
}
for (const [a, b] of [
  [-392.2, -385.34],
  [-383.38, -374.48],
] as const) {
  retaining((a + b) / 2, -12.8, b - a, 0.33, 1.72, 3.64);
}
// IMG_6069: the white lattice is the back of each bench, inside the wall.
for (const u of [-387.32, -381.42]) {
  const w = -13.53;
  const back = w + 0.26;
  box(u, w, porch + 0.4, 2.16, 0.54, 0.075).sit = { face: "-w", height: 0.475 };
  for (const side of [-1, 1]) {
    const x = u + side * 1.06;
    box(x, w - 0.22, porch, 0.08, 0.08, 0.67);
    box(x, back, porch, 0.08, 0.08, 1.03);
    box(x, w, porch + 0.67, 0.103, 0.61, 0.055);
  }
  box(u, back, porch + 0.98, 2.23, 0.1, 0.08);
  box(u, back, porch + 0.49, 2.1, 0.07, 0.055);
  for (let i = 0; i < 3; i++) {
    const x = u - 1.02 + i * 0.68;
    for (const side of [-1, 1])
      beam(
        [x, back, porch + 0.75 + side * 0.23],
        [x + 0.68, back, porch + 0.75 - side * 0.23],
        0.048,
        "white",
      );
  }
}
retaining(-392.06, -15.42, 0.29, 5.22, 1.8, 3.61);
retaining(-374.62, -14.2, 0.29, 2.78, 1.8, 3.61);
retaining(-374.62, -17.68, 0.29, 0.58, 1.8, 3.61);
for (const u of [-390.53, -377.14])
  retaining(u, -17.92, u < -380 ? 3.36 : 5.59, 0.29, 1.8, 3.57);
for (const u of [-388.91, -379.91])
  retaining(u, -19.28, 0.29, 2.85, 1.83, 3.61);
for (const u of [-385.48, -383.24])
  retaining(u, -14.67, 0.28, 3.64, 2.76, 3.61);
// IMG_6051 and IMG_6069: the lawn letters lean back toward the wall.
// Rotate every stroke in the same plane so the bowls stay joined to the stems.
const lean = (33 * Math.PI) / 180;
// Keep the back of the letters against the limestone cap as the feet move out.
const signBase = 2.78;
const signFootW = -12.599 + (3.734 - signBase) * Math.tan(lean) + 0.09;
function signPoint(u: number, h: number): [number, number, number] {
  return [u, signFootW - Math.sin(lean) * h, signBase + Math.cos(lean) * h];
}
function stroke(x: number, y: number, a: number, b: number) {
  beam(signPoint(x, y), signPoint(a, b), 0.115, "white", 0.155);
}
stroke(-389.32, 1.54, -388.03, 1.54);
for (const x of [-389.17, -388.18, -387.85, -386.14]) stroke(x, 0, x, 1.53);
for (const y of [0.39, 1.14]) {
  stroke(-387.85, y - 0.375, -387.43, y - 0.375);
  stroke(-387.85, y + 0.375, -387.43, y + 0.375);
}
function arc(x: number, y: number, r: number, start: number, end: number) {
  const pt = (a: number) => [x + r * Math.cos(a), y + r * Math.sin(a)] as const;
  // Overlap adjacent chords so their outer edges meet at the bend.
  const steps = Math.ceil(((end - start) * 16) / Math.PI);
  const step = (end - start) / steps;
  const overlap = 0.012 / r;
  for (let i = 0; i < steps; i++) {
    const angle = start + i * step;
    stroke(...pt(angle - overlap), ...pt(angle + step + overlap));
  }
}
for (const y of [0.39, 1.14]) arc(-387.43, y, 0.375, -Math.PI / 2, Math.PI / 2);
arc(-386.14, 0.775, 0.612, 0, Math.PI * 2);
const shrubs: NonNullable<Massing["shrubs"]> = [];
for (let i = 0; i < 9; i++)
  shrubs.push({ u: -377.61, w: -21.5 - i * 1.2, size: [1.45, 0.93, 1.48] });
for (const u of [
  -392.4, -391.34, -390.28, -379.62, -378.32, -377.02, -375.72, -374.4,
])
  shrubs.push({ u, w: -12.02, size: [1.44, 0.7, 1.21] });
for (const u of [-383, -381.2, -379.4])
  shrubs.push({ u, w: -49.26, size: [1.31, 0.93, 1.25] });
// Garden gate and the bicycle hoops beside the east walk.
for (const w of [-47.18, -45.42])
  box(-396.75, w, court, 0.16, 0.16, 2.33, "white");
box(-396.75, -46.3, 3.11, 0.23, 2.42, 0.19, "white");
for (let i = 0; i < 8; i++) {
  const w = -33.1 + i * 1.22,
    // Follow the graded promenade. Keep both legs embedded on the cross slope.
    y = 2.56 + i * 0.05;
  for (const side of [-1, 1])
    box(-371.6 + side * 0.36, w, y - 0.85, 0.052, 0.052, 0.85, "towerConcrete");
  for (let j = 0; j < 8; j++) {
    const pt = (a: number): [number, number, number] => [
      -371.6 + 0.36 * Math.cos(a),
      w,
      y + 0.36 * Math.sin(a),
    ];
    beam(
      pt((j * Math.PI) / 8),
      pt(((j + 1) * Math.PI) / 8),
      0.052,
      "towerConcrete",
    );
  }
}
// Patio gate hinged at the north post and swung inward to leave the passage open.
box(-396.75, -46.3, 3.29, 0.41, 2.58, 0.105, "white");
for (const w of [-47.18, -45.42])
  box(-396.75, w, 3.15, 0.63, 0.16, 0.19, "white");
for (const y of [court + 0.12, court + 1.04])
  box(-395.95, -47.1, y, 1.57, 0.052, 0.046, "iron");
for (let i = 0; i <= 10; i++)
  box(-396.7 + 0.15 * i, -47.1, court + 0.1, 0.028, 0.031, 0.97, "iron");
for (const u of [-396.69, -395.21])
  beam([u, -47.1, court + 0.17], [-395.95, -47.1, court + 1.04], 0.036);
for (const [u, w] of [
  [-391.47, -43.85],
  [-379.02, -47.3],
] as const) {
  box(u, w, court, 0.54, 0.56, 0.94, "recSlot");
  box(u, w, court + 0.93, 0.62, 0.64, 0.086, "garlandBronze");
  for (const side of [-1, 1])
    box(u + side * 0.25, w + 0.24, court, 0.1, 0.16, 0.17, "iron");
}
// Pairs of slatted chairs face the lawn from the flanking terraces.
for (const u of [-391.39, -390.07, -378.4, -377.08]) {
  box(u, -15.05, porch + 0.43, 0.69, 0.68, 0.09, "garlandBronze");
  for (const side of [-1, 1]) {
    for (const w of [-15.31, -14.8])
      box(u + side * 0.29, w, porch, 0.061, 0.064, 0.48, "garlandBronze");
    box(
      u + side * 0.31,
      -15.05,
      porch + 0.69,
      0.073,
      0.7,
      0.064,
      "garlandBronze",
    );
    box(
      u + side * 0.31,
      -14.8,
      porch + 0.49,
      0.054,
      0.054,
      0.22,
      "garlandBronze",
    );
  }
  for (let i = -2; i <= 2; i++)
    beam(
      [u + i * 0.13, -15.32, porch + 0.47],
      [u + i * 0.13, -15.47, porch + 1.14],
      0.073,
      "garlandBronze",
    );
  box(u, -15.47, porch + 1.12, 0.7, 0.09, 0.08, "garlandBronze");
}
// A pair of terminal posts frames the opening between the beds.
for (const u of [-387.42, -385.86]) {
  box(u, -48.72, court, 0.084, 0.084, 1.13, "iron");
  box(u, -48.72, court + 1.13, 0.112, 0.112, 0.041, "garlandBronze");
}
// North planting beds and utility pad follow the steep change of grade to the promenade.
for (const [a, b, c, d] of [
  [-396.9, -388, -51, -48.8],
  [-385, -377.1, -52.5, -48.8],
  [-378.11, -373.8, -48.8, -40.5],
  [-398.28, -396.85, -45.3, -39.84],
] as const) {
  pavements.push({
    points: [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ],
    tone: "mulch",
  });
}
for (const u of [-396.24, -394.76, -393.12, -391.55, -390.16, -388.84])
  shrubs.push({ u, w: -49.55, size: [1.42, 0.82, 1.48] });
for (const w of [-48.1, -46.52, -44.97, -43.41, -41.92])
  shrubs.push({ u: -376.42, w, size: [1.63, 0.98, 1.35] });
for (const w of [-44.2, -43.1, -42, -40.9])
  shrubs.push({ u: -397.51, w, size: [1.26, 0.51, 1.28] });
for (const u of [-396.82, -395.46, -394.02])
  shrubs.push({ u, w: -39.4, size: [1.27, 0.56, 0.96] });
pad(-375.82, -371.75, -54.65, -52.8, 1.6);
box(-373.25, -53.76, 1.6, 1.99, 1.18, 1.53, "recTeal");
box(-373.25, -53.76, 3.13, 2.05, 1.24, 0.071, "garlandBronze");
box(-373.25, -54.36, 1.61, 0.028, 0.027, 1.51, "garlandBronze");
box(-373.11, -54.39, 2.21, 0.065, 0.06, 0.25, "garlandBronze");
box(-375.16, -53.63, 1.6, 0.81, 0.76, 0.89, "towerConcrete");
box(-375.16, -53.63, 2.49, 0.9, 0.83, 0.058, "garlandMetal");
// Blue call station and hydrant on the inside of the path bend (IMG_6057).
box(-380.23, -55.29, 1.03, 0.62, 0.62, 0.25, "limestone");
box(-380.23, -55.29, 1.28, 0.34, 0.34, 2.78, "signBlue");
box(-380.23, -55.47, 2.28, 0.25, 0.048, 0.42, "recWhite");
box(-380.23, -55.5, 2.35, 0.08, 0.03, 0.08, "cupRed");
box(-380.23, -55.29, 4.06, 0.23, 0.23, 0.19, "stripBlue");
box(-382.74, -55.81, 0.96, 0.21, 0.21, 0.83, "terracotta");
box(-382.74, -55.81, 1.79, 0.26, 0.26, 0.085, "terracotta");
box(-382.74, -55.81, 1.64, 0.49, 0.18, 0.17, "terracotta");
export const PI_BETA_PHI: Override = {
  family: "F7",
  recipe: "greek-mid",
  levels: 2,
  floorHeight: 3.35,
  wall: brick,
  trim: "white_column",
  roof: "flat",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 59.3,
    baseH: 0,
    volumes,
    slabs,
    beams,
    windowCuts,
    doors,
    pavements,
    shrubs,
    signs: [
      {
        text: "EMERGENCY",
        axis: "w",
        flip: true,
        u: -380.23,
        w: -55.478,
        y0: 2.76,
        width: 0.21,
        height: 1.21,
        layout: "stacked",
        bg: "transparent",
        fg: "#ffffff",
      },
      ...[..."ΠΒΦ"].map((text, i) => ({
        text,
        axis: "w" as const,
        flip: true,
        u: -382.05 - i * 0.35,
        w: -39.98,
        y0: 7.97 - i * 0.735,
        width: 0.68,
        height: 0.79,
        bg: "transparent",
        fg: "#25232b",
      })),
      {
        text: "ΠΒΦ",
        axis: "w",
        u: -381.95,
        w: -12.59,
        y0: 2.98,
        width: 1.92,
        height: 0.65,
        bg: "transparent",
        fg: "#25232b",
      },
    ],
    walks: [
      { points: [[-397.2, -46.3], [-403.7, -46.3]], width: 1.56, tone: "sidewalk" },
      {
        points: [
          [-384.36, -12.68],
          [-384.36, -4.34],
        ],
        width: 1.96,
        tone: "sidewalk",
      },
    ],
    ramps: [
      {
        axis: "u",
        u: [-398.42, -395.45],
        w: [-29.29, -27.71],
        y: [1.22, 1.43],
        tone: "paving",
        foundation: true,
      },
      {
        u: [-385.34, -383.38],
        w: [-12.74, -4.12],
        axis: "w",
        y: [porch, 2.54],
        tone: "paving",
        foundation: true,
      },
      {
        u: [-386.52, -384.84],
        w: [-45.82, -44.58],
        axis: "w",
        y: [3.32, 3.82],
        tone: "terracotta",
        canopyThickness: 0.091,
      },
    ],
    fences: [
      {
        points: [
          [-396.75, -47.18],
          [-396.75, -48.72],
          [-387.42, -48.72],
        ],
        height: 1.06,
        pitch: 0.16,
        y: court,
      },
      {
        points: [
          [-385.86, -48.72],
          [-378.19, -48.72],
          [-378.19, -39.85],
          [-378.6, -39.85],
        ],
        height: 1.06,
        pitch: 0.16,
        y: court,
      },
      {
        points: [
          [-396.75, -45.42],
          [-396.75, -39.85],
          [-393.9, -39.85],
        ],
        height: 1.06,
        pitch: 0.16,
        y: court,
      },
    ],
    patioTables: [-394.35, -390.42, -381.12].map((u, i) => ({
      u,
      w: i === 0 ? -43.61 : -46.63,
      y: court,
      tone: "deck",
      cafe: true,
    })),
    stairs: [
      {
        axis: "u",
        u: -390.56,
        w: returnW,
        width: 1.29,
        minW: 1.29,
        rise: court - returnSill,
        y0: returnSill,
        risers: 2,
        landing: 0.19,
        tread: 0.39,
        bare: true,
        light: true,
      },
      {
        axis: "u",
        u: -374.53,
        w: -16.49,
        width: 1.8,
        minW: 1.8,
        rise: 0.64,
        y0: 2.56,
        risers: 4,
        landing: 0.18,
        tread: 0.32,
        light: true,
        bare: true,
      },
      {
        axis: "u",
        flip: true,
        u: -396.77,
        w: -46.3,
        width: 1.56,
        minW: 1.56,
        rise: 0.24,
        y0: 0.55,
        risers: 2,
        landing: 0.15,
        tread: 0.33,
        light: true,
        bare: true,
      },
    ],
  },
};
