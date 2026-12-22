import type { FeatureWindow, FittedDoor, Massing, Override, Slab, SlabTone } from "../buildingSpecs";
import { veeSign } from "../veeMark";

// 2304B. The upper walk meets the hall one storey above Lambda's court.
const deck = 3.12;
const slabs: Slab[] = [];
const doors: FittedDoor[] = [];
const windows: FeatureWindow[] = [];
function box(u: number, w: number, y0: number, du: number, dw: number, h: number, tone: SlabTone, turn = 0) {
  slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], y0, h, tone, turn });
}
function light(u: number, w: number, y: number, width: number, height: number, flip = false, turn = 0) {
  windows.push({ u, w, y, width, height, flip, turn, columns: 1, trimTone: "white", glassTone: "stadiumGlass" });
}
function entry(u: number, w: number, width: number, turn = 0) {
  doors.push({ u, w, y: deck, width, height: 2.52, turn, glazed: true, storefront: width > 1.1 ? "ivory" : undefined });
}
function corner(offset: number, depth: number) {
  return { u: -243.5 + (offset + depth) * Math.SQRT1_2, w: 61.9 + (offset - depth) * Math.SQRT1_2, turn: -45 };
}
const bay = corner(0, -0.95);
const flat = { roof: "flat", solidWall: "stadiumTan", roofColor: "membrane", plainRoof: true } as const;
const volumes: Massing["volumes"] = [
  { ...flat, u: [-257.7, -241], w: [59.4, 68], eave: 6.82,
    outline: [[-257.7, 59.4], [-246, 59.4], [-241, 64.4], [-241, 68], [-257.7, 68]] },
  { ...flat, u: [bay.u - 1.5, bay.u + 1.5], w: [bay.w - 2.28, bay.w + 2.28], turn: bay.turn, eave: 7.18 },
  { ...flat, u: [-258.3, -240.15], w: [68, 79.6], roof: "gable", ridgeAlong: "u", ridge: 1.45,
    eave: 7.15, gableTone: "stadiumTan", eaveOver: 0 },
  { ...flat, u: [-257.6, -238.6], w: [79.6, 85.2], eave: 6.65 },
];

// Photos 5834–36. Recessed sidelights, projecting entry and cast stone tablet.
const front = corner(0, 0.59);
entry(front.u, front.w, 1.64, front.turn);
for (const side of [-1, 1]) {
  for (const [offset, depth, width] of [[1.15, 0.59, 0.66], [2.88, 0.04, 0.86]] as const) {
    const p = corner(side * offset, depth);
    light(p.u, p.w, deck + 0.04, width, 2.48, false, p.turn);
  }
  const lamp = corner(side * 1.8, 0.63);
  box(lamp.u, lamp.w, 5.19, 0.18, 0.13, 0.28, "iron", lamp.turn);
  const base = corner(side * 1.9, 0.55);
  box(base.u, base.w, 2.35, 0.12, 0.8, 1.48, "limestone", base.turn);
}
const tablet = corner(0, 0.6);
box(tablet.u, tablet.w, 5.94, 0.14, 1.04, 0.98, "stone", tablet.turn);
box(front.u, front.w, 7.12, 0.22, 4.64, 0.09, "limestone", front.turn);
box(-251.85, 59.4, 1, 11.7, 0.16, 2.83, "limestone");
box(-251.85, 59.4, 3.83, 11.7, 0.24, 0.12, "stone");
windows.push({ u: -248, w: 59.36, axis: "w", flip: true, y: 3.95, height: 2.14, width: 0.72, columns: 1, trimTone: "white" });
for (const u of [-246.8, -255.9]) box(u, 59.24, 1.6, 0.14, 0.16, 5.14, "white");

// Segment the bowed seat wall on the outside of the entry landing.
const wallEdge: [number, number][] = [];
for (let i = 0; i <= 12; i++) {
  const angle = (i - 6) * 0.1;
  const p = corner(0.65 + 4.45 * Math.sin(angle), -0.68 + 4.45 * Math.cos(angle));
  wallEdge.push([p.u, p.w]);
}
for (let i = 0; i < 12; i++) {
  const angle = (i - 5.5) * 0.1;
  const p = corner(0.65 + 4.45 * Math.sin(angle), -0.68 + 4.45 * Math.cos(angle));
  box(p.u, p.w, 2.22, 0.34, 0.46, 1.36, "limestone", p.turn + angle * 180 / Math.PI);
  box(p.u, p.w, 3.58, 0.43, 0.47, 0.08, "stone", p.turn + angle * 180 / Math.PI);
}

// 5837–38. Five tall openings under the shallow gable, four inset squares.
for (const w of [69.6, 73.8, 78]) light(-240.11, w, deck + 0.08, 0.82, 2.44);
for (const w of [71.7, 75.9]) entry(-240.1, w, 1.04);
for (const w of [70.65, 72.75, 74.85, 76.95]) box(-240.12, w, 5.99, 0.08, 0.38, 0.38, "stadiumWhite");
for (const w of [68.52, 79.12]) box(-240.05, w, 5.53, 0.22, 0.32, 0.17, "iron");
box(-240.12, 73.8, 6.64, 0.1, 11.6, 0.075, "blairBuff");
entry(-238.55, 82.4, 1.12);
for (const side of [-1, 1]) {
  light(-238.55, 82.4 + side * 0.96, deck + 0.04, 0.8, 2.48);
  box(-238.52, 82.4 + side * 1.66, 5.25, 0.18, 0.15, 0.3, "iron");
}
for (const [u, w, length] of [[-236.7, 73.8, 11.6], [-235.6, 81.4, 3.6]] as const) {
  box(u, w, 1.36, 0.26, length, 1.76, "limestone");
  box(u, w, 3.12, 0.33, length, 0.08, "stone");
}

// 5833. Pale block basement and two rows of narrow lights facing the court.
for (const [u, a, b] of [[-257.7, 59.4, 68], [-258.3, 68, 79.6], [-257.6, 79.6, 85.2]] as const) {
  box(u, (a + b) / 2, -0.94, 0.18, b - a, 4.06, "stadiumWhite");
  box(u, (a + b) / 2, 3.12, 0.23, b - a, 0.11, "stone");
}
for (const w of [61.3, 62.65, 64, 65.65, 69.4, 72.3, 75.2, 78.1]) {
  const hall = w > 68;
  const u = hall ? -258.42 : -257.82;
  light(u, w, hall || w === 65.65 ? 3.35 : 4.05, hall ? 0.82 : 0.48, hall || w === 65.65 ? 2.41 : 1.65, true);
  if (w !== 65.65) light(u, w, hall ? 0.16 : 0.48, hall ? 0.8 : 0.46, hall ? 2.45 : 1.87, true);
}
doors.push({ u: -257.83, w: 65.65, y: 0, width: 1, height: 2.15, flip: true, paint: "cream", visual: false });
for (const w of [60.4, 65.65]) for (const y of [2.52, 5.98]) {
  box(-257.83, w, y, 0.09, 0.54, 0.36, "slate");
  for (let i = 0; i < 4; i++) box(-257.89, w, y + i * 0.09, 0.06, 0.56, 0.036, "stone");
}

box(-257.86, 65.65, 0, 0.1, 1, 2.15, "stadiumWhite");
box(-257.93, 65.65, 0.91, 0.07, 0.14, 0.06, "iron");
box(-258.39, 65.65, -0.74, 1.38, 1.9, 0.74, "patio");

// 5840–42. Open service screen, bins and the two rainwater leaders.
box(-248.1, 85.2, -0.1, 19, 0.15, 3.2, "limestone");
const service = 0.89;
doors.push({ u: -241.06, w: 85.32, axis: "w", width: 1, height: 2.12, y: service, visual: false });
box(-241.06, 85.32, service, 1.08, 0.14, 2.12, "stone");
box(-241.06, 85.41, service, 0.94, 0.07, 2.06, "stadiumWhite");
box(-240.73, 85.47, service + 0.94, 0.14, 0.07, 0.055, "iron");
box(-241.06, 85.37, service + 2.13, 1.24, 0.27, 0.09, "stone");
for (const u of [-250.7, -239.4]) {
  box(u, 85.35, 0.6, 0.14, 0.15, 5.94, "white");
  box(u, 85.35, 6.23, 0.32, 0.29, 0.34, "stone");
}
for (const u of [-242.52, -239.43]) {
  box(u, 88.25, 0, 1.32, 0.24, service + 1.45, "limestone");
  box(u, 88.25, service + 1.45, 1.39, 0.32, 0.1, "stone");
  box(u + (u < -241 ? -0.55 : 0.55), 86.83, 0, 0.18, 2.86, service + 1.45, "limestone");
  box(u + (u < -241 ? -0.55 : 0.55), 86.83, service + 1.45, 0.25, 2.86, 0.1, "stone");
}
// Bins stand along one return, leaving the door and opening in line.
for (const w of [86.18, 87.39]) {
  box(-242.26, w, service + 0.1, 0.75, 0.98, 0.92, "stadiumCharcoal");
  box(-242.26, w, service + 1.02, 0.81, 1.04, 0.09, "iron");
  for (const dw of [-0.36, 0.36]) box(-242.26, w+dw, service, 0.66, 0.12, 0.13, "iron");
}
export const COMMUNITY_EVENT_SPACE = {
  family: "F7", recipe: "greek-east", levels: 2, floorHeight: 3.2, wall: "brick_peabody",
  trim: "white_column", roof: "gable", parapet: false, parts: [], confidence: "medium", needsPhoto: false,
  massing: {
    grid: 59, baseH: 0, volumes, slabs, featureWindows: windows, doors,
    signs: [
      { ...veeSign({ ...corner(0, 0.69), height: 0.61, y0: 6.13 }), turn: -45, fg: "#d3c6ae", border: "#897860" },
      { ...corner(-1.89, 0.65), text: "2304B", width: 0.72, height: 0.23, y0: 4.29, fg: "#292828", bg: "transparent" },
    ],
    pavements: [
      { points: [[-246,59.4],[-244,57.48],...wallEdge,[-237.6,62.96],[-237.6,68],[-241,68],[-241,64.4]], y: deck, foundation: true, tone: "patio" },
      { points: [[-240.15,68],[-236.7,68],[-236.7,79.6],[-235.6,79.6],[-235.6,83.2],[-238.6,83.2],[-238.6,79.6],[-240.15,79.6]], y: deck, foundation: true, tone: "patio" },
      { points: [[-243.18,85.2],[-238.77,85.2],[-238.77,88.35],[-243.18,88.35]], y: service, foundation: true, tone: "patio" },
    ],
    ramps: [
      { u: [-237.6, -234.65], w: [62.96, 64.46], y: [deck, 2.7], foundation: true, tone: "patio" },
    ],
    // Join Beta's gate walk, the service door and the stair foot in the
    // shared layout so the brick promenade clips the eastern end.
    walks: [
      { points: [[-240.98,88.3],[-240.98,91.76],[-240.75,92.6],[-234.64,92.6]], width: 1.7, tone: "sidewalk" },
      { points: [[-237.1,87.57],[-237.1,92.6]], width: 2.32, tone: "sidewalk" },
    ],
    groundPaint: [
      { points: [[-237.55,64.5],[-234.85,64.5],[-234.85,67.96],[-237.55,67.96]], tone: "mulch", layer: 1 },
    ],
    stairs: [
      { u: -237.1, w: 83.2, axis: "w", width: 2.32, minW: 2.32, y0: 1.69, rise: 1.43, risers: 9, tread: 0.3, rails: true, brickCheeks: true, cheekHeight: 0.29, cheekWidth: 0.27, slopedCheeks: true, cheekTone: "limestone" },
      { u: -245, w: 59.37, axis: "w", flip: true, width: 1.9, minW: 1.9, y0: 2.16, rise: 0.96, risers: 5, tread: 0.31, rails: true, brickCheeks: true, cheekHeight: 0.29, cheekWidth: 0.27, slopedCheeks: true, cheekTone: "limestone" },
    ],
    fences: [
      { points: [[-237.6,68],[-236.7,68],[-236.7,79.6],[-235.6,79.6],[-235.6,83.2]], y: 3.2, height: 0.86, pitch: 0.14 },
      { points: [[-258.3,68],[-259,68],[-259,79.6],[-258.3,79.6]], y: 0, height: 1.14, pitch: 0.13 },
    ],
    shrubs: [
      { u: -238.5, w: 58.3, size: [1.45,0.66,1.16] }, { u: -239.7, w: 57.2, size: [1.35,0.7,1.12] },
      { u: -239.04, w: 89.15, size: [1.18,1.28,1.1] }, { u: -242.85, w: 88.95, size: [1.5,0.48,0.68] },
    ],
  },
} satisfies Override;
