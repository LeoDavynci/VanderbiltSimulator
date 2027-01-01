import type { PlanFurniture } from "../interiorFurniture";
import type { InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanGuard, PlanOpening, PlanPathWall, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanStair, PlanTube, PlanWall } from "../interiorPlan";

const plaster = [0.96, 0.92, 0.81, 1] as const;
const ivory = [0.84, 0.76, 0.62, 1] as const;
const oak = [0.71, 0.44, 0.22, 1] as const;
const bronze = [0.17, 0.14, 0.11, 1] as const;
const linen = [0.57, 0.52, 0.45, 1] as const;
const white = [0.94, 0.94, 0.9, 1] as const;
const entrances = [115.2, 228.9, 262.6, 296.3, 330, 363.7, 483.2];
const cx = 303.6, cy = 240.7;
const opening = (kind: PlanOpening["kind"], x: number, width: number): PlanOpening => ({ kind, a: x - width / 2, b: x + width / 2 });
const across = (at: number, from: number, to: number, openings?: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 2, openings });
const along = (at: number, from: number, to: number, openings?: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 2, openings });

// One bay per sixteenth of the oval, clockwise from the front hall.
function oval(bay: number, inset = 0): PlanPoint {
  const t = bay * Math.PI / 8;
  return [cx + (131 - inset) * Math.sin(t), cy - (108 - inset) * Math.cos(t)];
}

function rotundaWalls(upper: boolean): PlanPathWall[] {
  return Array.from({ length: 16 }, (_, i) => {
    const points = Array.from({ length: 13 }, (_, j) => oval(i - 0.5 + j / 12));
    const length = points.slice(1).reduce((sum, [x, y], j) => sum + Math.hypot(x - points[j]![0], y - points[j]![1]), 0);
    const passage = upper ? i === 4 : [0, 5, 11].includes(i);
    const openings = passage ? [opening("door", length / 2, 23)] : upper || [7, 8, 9].includes(i) ? [] : [opening("shut", length / 2, 17)];
    return { points, t: 2, openings };
  });
}

const ionic = Array.from({ length: 16 }, (_, i) => ({ at: oval(i + 0.5, 11), size: 0.76, round: true, color: plaster }));
const columns = [...ionic];
const fixtures: PlanFixture[] = [], beams: PlanBeam[] = [], tubes: PlanTube[] = [], prisms: PlanPrism[] = [];
const furniture: PlanFurniture[] = [];

// Radial muntins above the doors and over the long windows in each parlor.
function fanlight(parts: PlanBeam[], x: number, y: number, h: number, radius: number, behind = -0.55) {
  const edge = (i: number): PlanPoint3 => [x + radius * Math.cos(i * Math.PI / 12), y, h + radius / 10 * Math.sin(i * Math.PI / 12)];
  for (let i = 0; i < 12; i++) {
    parts.push({ from: edge(i), to: edge(i + 1), size: [0.14, 0.13], color: plaster });
    if (i % 2 === 0) parts.push({ from: [x, y, h], to: edge(i), size: [0.08, 0.055], color: plaster });
    const [, , top] = edge(i + 0.5), b = edge(i)[0], c = edge(i + 1)[0];
    parts.push({ from: [b, y + behind, (top + h) / 2], to: [c, y + behind, (top + h) / 2], size: [0.035, top - h], color: bronze });
  }
}

for (const x of entrances) {
  fanlight(beams, x, 58.3, 2.49, 10.25);
  fixtures.push({ rect: [x - 11.8, x + 11.8, 57, 59], y: 2.29, h: 0.2, color: plaster });
}
for (const x of [140, 463]) {
  fixtures.push({ rect: [x - 11, x + 11, 124, 129], y: 0, h: 1.4, color: plaster, surface: "solid" },
    { rect: [x - 7, x + 7, 123.7, 124.1], y: 0, h: 1.04, color: bronze },
    { rect: [x - 13, x + 13, 122, 129], y: 1.4, h: 0.13, color: plaster });
  for (const side of [-1, 1]) {
    const a = x + side * 34;
    fixtures.push({ rect: [a - 12, a + 12, 127.8, 129], y: 0.31, h: 2.17, color: linen });
    fanlight(beams, a, 127, 2.48, 12, 0.55);
    for (const dx of [-7, 0, 7]) beams.push({ from: [a + dx, 127, 0.31], to: [a + dx, 127, 2.5], size: [0.06, 0.06], color: bronze });
    for (const dx of [-14, 14]) {
      const at = a + dx;
      columns.push({ at: [at, 124], size: 0.36, round: true, color: plaster });
      tubes.push({ from: [at, 124, 2.29], to: [at, 124, 2.49], radius: 0.19, endRadius: 0.31, color: plaster });
    }
    furniture.push({ kind: "sofa", at: [a, 106], turn: side * -90, color: linen, trim: oak });
  }
  tubes.push({ from: [x, 94, 2.81], to: [x, 94, 3.06], radius: 0.18, endRadius: 0.72, color: plaster, glow: true },
    { from: [x, 94, 3.06], to: [x, 94, 4], radius: 0.025, color: bronze });
  furniture.push({ kind: "coffeeTable", at: [x, 106], color: oak });
}

// One local tangent per door keeps the cornice, pediment and diamond grille in the same plane.
for (let i = 0; i < 16; i++) {
  if ([7, 8, 9].includes(i)) continue;
  const [x, y] = oval(i, 2.5), t = i * Math.PI / 8;
  const angle = Math.atan2(108 * Math.sin(t), 131 * Math.cos(t));
  const at = (s: number, h: number, depth = 0): PlanPoint3 =>
    [x + s * Math.cos(angle) - depth * Math.sin(angle), y + s * Math.sin(angle) + depth * Math.cos(angle), h];
  const span = [0, 5, 11].includes(i) ? 12 : 9;
  for (const sign of [-1, 1]) {
    const end = sign * span;
    beams.push({ from: at(end, 0), to: at(end, 2.4), size: [0.14, 0.16], color: plaster },
      { from: at(end * 1.2, 2.51), to: at(0, 2.94), size: [0.21, 0.13], color: plaster });
  }
  beams.push({ from: at(-span - 2, 2.4), to: at(span + 2, 2.4), size: [0.21, 0.18], color: plaster },
    { from: at(-10, 3.49), to: at(10, 3.49), size: [0.06, 0.54], color: bronze });
  for (let j = -10; j < 10; j += 4) for (const sign of [-1, 1])
    beams.push({ from: at(j, 3.49 - sign * 0.27, 0.55), to: at(j + 4, 3.49 + sign * 0.27, 0.55), size: [0.04, 0.055], color: plaster });
}

for (const { at: [x, y] } of ionic) {
  for (const [h, r, end, radius] of [[0, 0.55, 0.26, 0.55], [0.26, 0.51, 0.46, 0.39], [7.87, 0.38, 8.18, 0.55], [8.18, 0.59, 8.4, 0.59]] as const)
    tubes.push({ from: [x, y, h], to: [x, y, end], radius: r, endRadius: radius, color: plaster });
  for (const dx of [-4, 4]) tubes.push({ from: [x + dx, y - 4.5, 8.09], to: [x + dx, y + 4.5, 8.09], radius: 0.18, color: ivory });
}

// Bowed stage apron, with a smooth walking surface over the eight side steps.
const lip = Array.from({ length: 17 }, (_, i): PlanPoint => [cx + (i - 8) * 6, 282 + (i - 8) ** 2 / 10]);
prisms.push({ points: [...lip, [cx + 48, 316], [cx - 48, 316]], y: 0, h: 1.3, solid: true, tier: true, color: oak });
for (let i = 1; i < lip.length; i++) {
  const a = lip[i - 1]!, b = lip[i]!;
  for (const h of [0.11, 1.07, 1.25]) beams.push({ from: [...a, h], to: [...b, h], size: [0.17, 0.11], color: plaster });
  for (const h of [0.18, 1]) beams.push({ from: [...a, h], to: [...b, 1.18 - h], size: [0.08, 0.05], color: ivory });
}
fixtures.push({ rect: [cx + 48, cx + 72, 290, 305], y: 0, h: 1.3, uphill: "left", color: oak });
for (let i = 0; i < 8; i++) fixtures.push({ rect: [cx + 48 + i * 3, cx + 51 + i * 3, 290, 305], y: 0, h: (8 - i) * 1.3 / 8, color: oak });
// Plaster proscenium and a row of recessed lamps above the curtain.
for (const side of [-1, 1]) {
  const x = cx + 48 * side;
  fixtures.push({ rect: [x - 2, x + 2, 309, 317], y: 1.3, h: 6.45, color: plaster, surface: "solid" });
  beams.push({ from: [x, 309, 7.38], to: [cx, 309, 7.82], size: [0.58, 0.28], color: plaster });
}
fixtures.push({ rect: [cx - 50, cx + 50, 309, 318], y: 7.64, h: 0.76, color: ivory });
for (let i = -4; i <= 4; i++) {
  const x = cx + i * 9, h = 7.66 - Math.abs(i) * 0.085;
  tubes.push({ from: [x, 308, h - 0.06], to: [x, 308, h], radius: 0.09, color: white, glow: true });
}
for (let i = -19; i <= 19; i++) {
  const x = cx + i * 2.4;
  tubes.push({ from: [x, 315, 1.3], to: [x, 315, 7.7], radius: 0.16, color: i % 2 ? plaster : ivory });
}
fixtures.push({ rect: [cx - 48, cx + 48, 314, 317], y: 1.3, h: 6.4, color: ivory, surface: "solid" });
for (let row = 0; row < 8; row++) for (const side of [-1, 1]) {
  for (let i = 0; i < (row < 2 ? 6 : 9); i++)
    furniture.push({ kind: "chair", at: [cx + side * (13 + i * 6.5), 181 + row * 11], turn: 180, color: linen, trim: bronze });
}

const hall: PlanFloor = {
  id: "2", y: 0,
  slabs: [[80, 522, 56.5, 130], [140, 466, 130, 290], [80, 522, 290, 363]],
  walls: [
    across(56.5, 80, 522, entrances.map(x => ({ ...opening("exit", x, 20.5), name: "Peabody Mall" }))),
    along(80, 56.5, 130), along(522, 56.5, 130),
    ...[201, 406].map(x => along(x, 56.5, 130, [opening("door", 94, 30)])),
    across(130, 80, 522, [opening("door", cx, 25)]),
    along(140, 130, 290), along(466, 130, 290),
    across(290, 80, 140), across(290, 466, 522),
    along(80, 290, 363), along(522, 290, 363),
  ],
  openAbove: [[140, 450, 130, 363]], hideLamps: true,
  lights: [[135, 94], [218, 94], [302, 94], [387, 94], [463, 94], [225, 211, 5], [380, 211, 5], [cx, 246, 6], [cx, 302, 5], [150, 309], [441, 309]],
  paths: rotundaWalls(false), columns, fixtures, beams, tubes, prisms, furniture,
  rooms: [
    { name: "Front hall", at: [296, 96] }, { name: "West parlor", at: [145, 92] }, { name: "East parlor", at: [455, 92] },
    { name: "Rotunda", at: [cx, 218] }, { name: "Stage", at: [cx, 301] },
    { name: "West link", at: [145, 320] }, { name: "East link", at: [447, 310] },
  ],
  finish: { floor: { kind: "wood", color: oak } },
};

// Strips outside each oval leave the stage open to the dome as the gallery returns into the wall.
const loft: PlanPrism[] = [], rail: PlanPoint[] = [];
for (const side of [-1, 1]) {
  const edge = side < 0 ? 140 : 450;
  for (const roof of [false, true]) {
    let last: PlanPoint = [cx, 130];
    for (let j = 0; j <= 65; j++) {
      const bay = j / 8;
      const inset = roof ? 0 : Math.max(0, Math.min(34, (6.5 - bay) * 24));
      const p: PlanPoint = j === 65 ? [cx, 363] : oval(side * bay, inset);
      if (!roof && bay <= 6.5 && (side < 0 || j)) {
        if (side < 0) rail.unshift(p);
        else rail.push(p);
      }
      loft.push({ points: [[edge, last[1]], last, p, [edge, p[1]]], y: roof ? 3.94 : -0.15, h: 0.15,
        color: roof ? white : plaster, solid: true, walkable: !roof });
      last = p;
    }
  }
}

const balcony: PlanFloor = {
  id: "3", y: 4.09, slabs: [[80, 140, 290, 363], [450, 466, 130, 290], [450, 522, 290, 363]],
  walls: [across(130, 140, 466), along(140, 130, 290), along(466, 130, 290),
    across(290, 80, 140), across(290, 466, 522), along(80, 290, 363), along(522, 290, 363)],
  paths: rotundaWalls(true), columns: ionic, prisms: loft,
  guards: [{ points: rail, y: 0, cap: bronze, post: ivory, band: plaster, apron: ivory }],
  furniture: Array.from({ length: 13 }, (_, i) => ({ kind: "chair", at: oval((i - 6) / 3, 17), turn: 180 + (i - 6) * 7.5, color: linen, trim: bronze })),
  rooms: [{ name: "Rotunda gallery", at: oval(0, 25) }],
  lights: [[cx, 158], [206, 241], [406, 241], [cx, cy, 7.7], [142, 318], [448, 310]], hideLamps: true,
};

const maple = [0.78, 0.59, 0.36, 1] as const;
const brick = [0.49, 0.23, 0.16, 1] as const;
const steel = { cap: white, post: white, band: white, grip: 0.065 };
const well: PlanRect = [460, 500, 323, 379];
const voidRect: PlanRect = [120, 460, 363, 436];
const landing = Array.from({ length: 17 }, (_, i): PlanPoint => [480 - 20 * Math.cos(i * Math.PI / 16), 359 + 20 * Math.sin(i * Math.PI / 16)]);
const stairs: PlanStair[] = [1, 2, 3].map(n => ({
  from: String(n), to: String(n + 1), shape: "turning", rect: well, openSteel: steel,
  runs: [
    { start: [[460, 323], [479, 323]], end: [[460, 359], [479, 359]], steps: 12,
      landing: { outline: landing, via: [[470, 368], [490, 368]] } },
    { start: [[481, 359], [500, 359]], end: [[481, 323], [500, 323]], steps: 12 },
  ],
}));

const tables: PlanFurniture[] = [];
for (const [x, y] of [[142, 402], [199, 385], [248, 411], [306, 390], [357, 414]] as const) {
  tables.push({ kind: "roundTable", at: [x, y], size: [1.22], color: maple, trim: oak });
  for (let i = 0; i < 4; i++) tables.push({ kind: "diningChair", at: [x + 9 * Math.sin(i * Math.PI / 2), y - 9 * Math.cos(i * Math.PI / 2)],
    turn: 180 + i * 90, color: maple, trim: oak });
}
const base: PlanFloor = {
  id: "1", y: -4.09, slabs: [[450, 522, 290, 363]],
  walls: [across(290, 450, 522), along(450, 290, 363), along(522, 290, 363)],
  furniture: [...tables, { kind: "sofa", at: [458, 405], turn: 270, color: bronze },
    ...[393, 417].map((y): PlanFurniture => ({ kind: "loungeChair", at: [395, y], turn: 90, color: plaster, trim: oak }))],
  fixtures: [
    { rect: [389, 467, 384, 426], y: 0.012, h: 0.012, color: [0.43, 0.06, 0.06, 1] },
    { rect: [391, 465, 386, 424], y: 0.024, h: 0.012, color: [0.034, 0.055, 0.12, 1] },
    { rect: [460, 479, 337, 353], y: 0, h: 0.55, surface: "solid", color: white },
    { rect: [460, 500, 353, 359], y: 0, h: 1.71, surface: "solid", color: white },
  ],
  rooms: [{ name: "Atrium", at: [274, 397] }, { name: "Lounge", at: [424, 402] }],
  finish: { floor: { kind: "wood", color: maple } },
  areas: [{ rect: [80, 460, 363, 372], wall: { kind: "brick", color: brick } }],
};

const top: PlanFloor = {
  id: "4", y: 8.18, slabs: [[450, 522, 290, 363]],
  walls: base.walls, canopy: [[120, 460, 405, 436]],
};

function annex(floor: PlanFloor): PlanFloor {
  const ground = floor === base, roof = floor === top;
  const trim = [...(floor.fixtures ?? [])], bars = [...(floor.beams ?? [])], pipes = [...(floor.tubes ?? [])];
  const guards: PlanGuard[] = [];
  if (!roof) guards.push({ ...steel, points: landing, y: 4.09 / 2 });
  if (!ground) {
    guards.push({ ...steel, points: [[120, 363], [120, 436], [460, 436], [460, 379], [500, 379], [500, 323]], y: 0 },
      { ...steel, points: [[460, 323], [460, 363]], y: 0 });
    if (roof) guards.push({ ...steel, points: [[460, 323], [481, 323]], y: 0 });
  }
  for (const { points, y } of guards) {
    for (let i = 1; i < points.length; i++) for (const h of [0.27, 0.44, 0.61, 0.78])
      bars.push({ from: [...points[i - 1]!, y + h], to: [...points[i]!, y + h], size: [0.028, 0.028], color: white });
  }
  if (roof) {
    for (let x = 120; x < 460; x += 20) {
      bars.push({ from: [x + 10, 363, 4.15], to: [x + 10, 405, 4.15], size: [2, 0.06], color: white, glass: true },
        { from: [x, 363, 4.1], to: [x, 405, 4.1], size: [0.11, 0.23], color: white });
    }
    for (const y of [363, 384, 405]) bars.push({ from: [120, y, 4.12], to: [460, y, 4.12], size: [0.11, 0.18], color: white });
  }

  const supports = [150, 218, 286, 354, 422].map(x => {
    pipes.push({ from: [x, 436, 3.35], to: [x, 436, 3.78], radius: 0.35, endRadius: 0.64, color: white });
    trim.push({ rect: [x - 8, x + 8, 429, 443], y: 3.77, h: 0.22, color: white });
    return { at: [x, 436] as PlanPoint, size: 0.68, round: true, color: white };
  });
  trim.push({ rect: [80, 522, 474, 475], y: 0, h: 3, color: [0.23, 0.25, 0.26, 1] });
  const doors = [182, 282, 382];
  if (ground) {
    for (const x of doors) {
      trim.push({ rect: [x - 12, x + 12, 364, 365], y: 2.3, h: 0.7, color: ivory },
        { rect: [x - 2, x + 2, 365, 367], y: 2.62, h: 0.29, color: white, surface: "glow" });
      for (const dx of [-7, -2.5, 2.5, 7]) for (const y of [0.42, 0.94, 1.46, 1.98])
        trim.push({ rect: [x + dx - 1.8, x + dx + 1.8, 363.5, 364], y: y - 0.2, h: 0.4, color: x === 282 ? bronze : ivory });
    }
    for (const x of [230, 330, 421]) trim.push({ rect: [x - 9, x + 9, 364, 365], y: 0.89, h: 1.15, color: bronze });
  } else {
    trim.push({ rect: [120, 460, 363, 364.5], y: 0, h: roof ? 4.15 : 4.09, color: brick, brickFace: "bottom" });
    if (floor === hall) {
      trim.push({ rect: [120, 460, 364, 367], y: 0.12, h: 0.23, color: ivory });
      for (const x of [147, 211, 275, 339, 403]) {
        trim.push({ rect: [x - 12, x + 12, 364.8, 365.6], y: 0.71, h: 4.69, color: bronze },
          { rect: [x - 16, x + 16, 364, 369], y: 0.43, h: 0.28, color: plaster });
        fanlight(bars, x, 366.3, 5.4, 12);
        for (const dx of [-12, -6, 0, 6, 12]) bars.push({ from: [x + dx, 366, 0.7], to: [x + dx, 366, 5.4], size: [0.13, dx % 12 ? 0.07 : 0.2], color: plaster });
        for (let i = 0; i <= 6; i++) {
          const h = 0.71 + i * 4.69 / 6;
          bars.push({ from: [x - 12, 366, h], to: [x + 12, 366, h], size: [0.15, 0.08], color: plaster });
        }
        for (const dx of [-16, 16]) bars.push({ from: [x + dx, 366, 6.56], to: [x, 366, 7.26], size: [0.37, 0.21], color: plaster });
      }
    }
  }
  const back = ground ? doors.map(x => opening("shut", x, 21)) : roof ? [] : [opening("door", 100, 22)];
  return {
    ...floor, fixtures: trim, beams: bars, tubes: pipes, guards: [...(floor.guards ?? []), ...guards], hideLamps: true,
    columns: [...(floor.columns ?? []), ...supports],
    slabs: [...floor.slabs, ...(ground ? [[80, 522, 363, 472] as const] :
      [[80, 120, 363, 436], [460, 522, 363, 436], [80, 522, 436, 472]] as const)],
    openAbove: [...(floor.openAbove ?? []), ...(roof ? [] : [voidRect])],
    walls: [...floor.walls, across(363, 80, 460, back),
      along(80, 363, 472, [opening("shut", 411, 19)]), along(522, 363, 472, [opening("shut", 411, 19)]),
      across(472, 80, 522, [115, 207, 299, 391, 483].flatMap(x => [opening("shut", x, 13), opening("window", x - 19, 21), opening("window", x + 19, 21)]))],
    rooms: [...(floor.rooms ?? []), { name: "East stair", at: [483, 305] },
      ...(ground ? [] : [{ name: "Atrium gallery", at: [293, 452] as PlanPoint }, { name: "West gallery", at: [98, 399] as PlanPoint }])],
    lights: [...(floor.lights ?? []), [98, 406], [164, 446], [252, 446], [340, 446], [425, 446], [492, 405], [483, 305],
      ...[175, 275, 375].map((x): PlanPoint => [x, 386])],
  };
}

export const WYATT_INTERIOR: InteriorPlan = {
  slug: "wyatt", buildingId: "way/234871501", grid: 6.4, elevation: 3500, storey: 4.3,
  frame: { px: [0, 0], uw: [-838, 412], pxPerM: 10, top: "+u" },
  dimensions: { snapPx: 0.5 },
  dome: { centre: [-862.07, 442.36], radiusU: 10.8, radiusW: 13.1, spring: 8.4, trough: 13, crown: 13.6 },
  finish: { floor: oak, wall: ivory, door: plaster, ceiling: white, stair: linen, rail: white },
  floors: [base, hall, balcony, top].map(annex), stairs,
};
