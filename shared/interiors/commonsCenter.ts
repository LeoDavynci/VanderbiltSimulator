// Level 1, in meters east and south of (u -640, w 540). Doorways and the drum follow
// the fitted shell. Interior partitions, gallery heights and furniture are tour estimates.
import type { InteriorPlan, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";

type Color = PlanFixture["color"];
const MAIN = 0.79;
const cream: Color = [0.91, 0.86, 0.76, 1], stone: Color = [0.77, 0.7, 0.58, 1], oak: Color = [0.71, 0.43, 0.22, 1];
const walnut: Color = [0.42, 0.24, 0.13, 1], iron: Color = [0.12, 0.13, 0.14, 1], brass: Color = [0.65, 0.51, 0.3, 1];
const linen: Color = [1, 0.93, 0.76, 1], glass: Color = [0.66, 0.8, 0.83, 1];
const hall: PlanRect = [1.15, 16, 2.9, 31.3], servery: PlanRect = [16, 42, 2.9, 12.5];
const atrium: PlanRect = [28.5, 42, 12.5, 25], passage: PlanRect = [28.5, 42, 25, 39];
const lounge: PlanRect = [18.75, 50.5, 39, 51.55];
const raised = [hall, servery, atrium, passage];
const fixtures: PlanFixture[] = [], beams: PlanBeam[] = [], prisms: PlanPrism[] = [], tubes: PlanTube[] = [];
const furniture: PlanFurniture[] = [];
function box(rect: PlanRect, y: number, h: number, color: Color, surface?: PlanFixture["surface"]): void {
  fixtures.push({ rect, y, h, color, surface });
}
function bar(a: PlanPoint, b: PlanPoint, y: number, width: number, h: number, color: Color): void {
  beams.push({ from: [...a, y], to: [...b, y], size: [width, h], color });
}
function pendant(x: number, y: number, low: number, top: number, radius: number): void {
  tubes.push({ from: [x, y, low], to: [x, y, low + 0.62], radius, color: linen, glow: true },
    { from: [x, y, low + 0.62], to: [x, y, top], radius: 0.018, color: iron });
  for (const h of [low, low + 0.6]) tubes.push({ from: [x, y, h], to: [x, y, h + 0.04], radius: radius + 0.02, color: iron });
}

const shut = (a: number): PlanOpening => ({ kind: "shut", a, b: a + 1.8 });
const windowBay = (a: number, b: number): PlanOpening => ({ kind: "window", a, b, head: 7.19 });
const walls: PlanWall[] = [
  { dir: "y", at: 1.15, from: 2.9, to: 31.3, t: 0.32, openings: [
    ...[5.485, 10.115, 14.745, 19.375, 24.005].map(y => windowBay(y - 1.955, y + 1.955)),
    windowBay(26.68, 27.54), { kind: "exit", a: 27.75, b: 29.53, name: "West terrace", out: "left", rise: MAIN, glazed: true }, windowBay(29.74, 30.6),
  ] },
  ...[2.9, 31.3].map((at): PlanWall => ({ dir: "x", at, from: 1.15, to: 16, t: 0.32, openings: [windowBay(4.25, 5.95), windowBay(11.2, 12.9)] })),
  { dir: "y", at: 16, from: 2.9, to: 31.3, t: 0.32, openings: [{ kind: "door", a: 5, b: 10.8, head: 4.7 }] },
  { dir: "x", at: 2.9, from: 16, to: 42, t: 0.25, openings: [shut(21), shut(37)] },
  { dir: "x", at: 12.5, from: 16, to: 42, t: 0.25, openings: [{ kind: "door", a: 31.25, b: 39.25, head: 5.3 }] },
  { dir: "y", at: 28.5, from: 12.5, to: 39, t: 0.25, openings: [shut(27), shut(34)] },
  { dir: "y", at: 42, from: 2.9, to: 39, t: 0.25, openings: [shut(7), shut(29), shut(35)] },
  { dir: "x", at: 39, from: 18.75, to: 50.5, t: 0.25, openings: [
    shut(21), { kind: "door", a: 30, b: 35, head: 4.2 }, { kind: "window", a: 37, b: 40, head: 1.85 }, shut(47),
  ] },
  ...[18.75, 50.5].map((at): PlanWall => ({ dir: "y", at, from: 39, to: 51.55, t: 0.3 })),
  { dir: "x", at: 51.55, from: 18.75, to: 24.3, t: 0.32, openings: [windowBay(20.68, 22.43)] },
  { dir: "x", at: 51.55, from: 45.1, to: 50.5, t: 0.32, openings: [windowBay(46.88, 48.63)] },
];

function glassDoors(a: PlanPoint, b: PlanPoint, base: number): void {
  for (const t of [0, 0.5, 1]) {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    box([x - 0.05, x + 0.05, y - 0.05, y + 0.05], base, 2.6, iron);
  }
  bar(a, b, base + 0.11, 0.11, 0.2, iron);
  bar(a, b, base + 1.02, 0.22, 0.1, brass);
  bar(a, b, base + 2.6, 0.16, 0.14, iron);
}
glassDoors([1.15, 27.75], [1.15, 29.53], MAIN);
for (const y of [5.485, 10.115, 14.745, 19.375, 24.005, 28.64])
  for (const h of [3.91, 4.75, 5.62, 6.45]) bar([1.15, y - 1.96], [1.15, y + 1.96], h, 0.1, 0.07, iron);

// One path keeps the joints between the five glass bays mitred.
const bow: PlanPoint[] = [[24.3, 51.55], [28.46, 50.27], [32.62, 49.63], [36.78, 49.63], [40.94, 50.27], [45.1, 51.55]];
const bays: PlanOpening[] = [];
let along = 0;
for (const [i, a] of bow.slice(0, -1).entries()) {
  const b = bow[i + 1]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]), mid = along + length / 2;
  if (i === 1 || i === 3) {
    const edge = (offset: number): PlanPoint => {
      const t = 0.5 + offset / length;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    glassDoors(edge(-0.95), edge(0.95), 0);
    bays.push({ kind: "fullGlass", a: along + 0.5, b: mid - 0.95 },
      { kind: "exit", name: i === 1 ? "Lobby" : "Lounge", out: "bottom", glazed: true, a: mid - 0.95, b: mid + 0.95 },
      { kind: "fullGlass", a: mid + 0.95, b: along + length - 0.5 });
  } else bays.push({ kind: "fullGlass", a: along + 0.5, b: along + length - 0.5 });
  for (const h of [1, 2.6, 3.2, 4.4, 5.6, 6.8]) bar(a, b, h, 0.11, 0.07, iron);
  along += length;
}
const front: PlanPoint[] = [[18.75, 51.55], ...bow, [50.5, 51.55]];
for (const [i, a] of front.slice(0, -1).entries()) {
  const b = front[i + 1]!;
  prisms.push({ points: [[a[0], 49.4], [b[0], 49.4], b, a], y: -0.15, h: 0.15, color: stone, solid: true, walkable: true });
}
for (const rect of raised) box(rect, 0, MAIN, stone, "platform");
for (let i = 0; i < 5; i++) {
  const end = 40.6 - i * 0.32, top = (i + 1) * MAIN / 5;
  box([30, 35, end - 0.32, end], 0, top, stone, "platform");
  box([30, 35, end - 0.05, end], top, 0.008, iron);
}
for (const x of [30, 35]) {
  box([x - 0.08, x + 0.08, 39, 40.6], 0, MAIN, stone, "solid");
  beams.push({ from: [x, 40.6, 1], to: [x, 39, MAIN + 1], size: [0.065, 0.065], color: iron });
  for (const [y, top] of [[40.6, 1], [39, MAIN + 1]] as const) box([x - 0.03, x + 0.03, y - 0.03, y + 0.03], MAIN, top - MAIN, iron);
}

// Lower lounge. The chimney straddles the split, with clear glass behind the logs.
box([35.8, 41.2, 38.5, 39.5], 0, 0.98, stone, "solid");
box([35.8, 41.2, 38.5, 39.5], 1.85, 1.85, stone);
for (const x of [35.8, 40]) box([x, x + 1.2, 38.5, 39.5], 0.98, 0.87, stone, "solid");
box([36.65, 40.35, 38.44, 39.56], 0.98, 0.07, iron);
box([36.85, 40.15, 38.42, 39.58], 1.84, 0.09, iron);
box([37.38, 39.62, 39.5, 39.61], 2.12, 1.28, iron);
box([37.45, 39.55, 39.61, 39.62], 2.19, 1.14, [0.14, 0.18, 0.21, 1]);
for (let i = 0; i < 9; i++) {
  const x = 37.28 + i * 0.3;
  tubes.push({ from: [x, 38.81, 1.07], to: [x + 0.1, 39.21, 1.12], radius: 0.08, color: walnut });
}

// The glass overlook and its shallow projecting central bay.
const overlook: PlanPoint[] = [[18.75, 44], [28, 44], [31, 44.8], [38, 44.8], [41, 44], [50.5, 44]];
for (const [i, a] of overlook.slice(0, -1).entries()) {
  const b = overlook[i + 1]!;
  prisms.push({ points: [[a[0], 39], [b[0], 39], b, a], y: 3.7, h: 0.56, color: cream });
  beams.push({ from: [...a, 4.78], to: [...b, 4.78], size: [0.04, 1.04], glass: true, color: glass });
  for (const h of [4.12, 4.28, 5.3]) bar(a, b, h, 0.08, 0.055, iron);
  const count = Math.ceil((b[0] - a[0]) / 1.65);
  for (let j = 0; j < count; j++) {
    const x = a[0] + (b[0] - a[0]) * j / count, y = a[1] + (b[1] - a[1]) * j / count;
    box([x - 0.025, x + 0.025, y - 0.025, y + 0.025], 4.26, 1.04, iron);
  }
}
const blue: Color = [0.26, 0.36, 0.52, 1], plum: Color = [0.52, 0.17, 0.46, 1];
for (const [x, y] of [[25.5, 42], [38.5, 42.2], [45.8, 42], [46.6, 48]] as const) {
  furniture.push({ kind: "sofa", at: [x, y + 1.25], color: blue, size: [2.4, 0.9], count: 3 },
    { kind: "sofa", at: [x + 1.85, y], turn: 270, color: plum },
    { kind: "armchair", at: [x - 1.7, y], turn: 90, color: blue },
    { kind: "coffeeTable", at: [x, y], size: [1.25, 0.62], color: oak });
}
for (const x of [21.5, 25.5, 43]) furniture.push({ kind: "roundTable", at: [x, 47.4], count: 4, color: oak });
for (const x of [26.38, 30.54, 34.7, 38.86, 43.02]) pendant(x, 47, 5.35, 7.1, 0.2);

// Upper-side fixed leaves are recessed behind oak panels down to the platform.
for (const wall of walls) for (const door of wall.openings ?? []) {
  if (door.kind !== "shut" || wall.at === 39) continue;
  const panel = (a: number, b: number, depth: number, base: number, h: number, color: Color) => {
    const at = wall.at + (wall.at === 42 ? -depth : depth);
    box(wall.dir === "x" ? [a, b, at - 0.03, at + 0.03] : [at - 0.03, at + 0.03, a, b], base, h, color);
  };
  panel(door.a - 0.07, door.b + 0.07, 0.13, MAIN, 2.35, walnut);
  for (const a of [door.a, door.a + 0.9]) panel(a + 0.02, a + 0.88, 0.18, MAIN, 2.26, oak);
  for (const a of [door.a + 0.75, door.a + 1]) panel(a, a + 0.05, 0.23, MAIN + 0.8, 0.4, brass);
}

// Three levels of the lantern. The grand stair is closed across its foot until level 2 exists.
const circle = (r: number, angle: number): PlanPoint => [35.25 + r * Math.cos(angle), 18.55 + r * Math.sin(angle)];
for (let i = 0; i < 24; i++) {
  const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
  for (const h of [5.3, 9.65, 13.95]) {
    if (h === 5.3 && (i < 3 || i >= 21)) continue;
    const inner = h < 6 ? 4.25 : 5.15;
    prisms.push({ points: [circle(inner, a), circle(5.92, a), circle(5.92, b), circle(inner, b)], y: h - 0.42, h: 0.42, color: cream });
    bar(circle(inner, a), circle(inner, b), h, 0.1, 0.1, brass);
    bar(circle(inner, a), circle(inner, b), h + 1, 0.08, 0.08, iron);
    tubes.push({ from: [...circle(inner, a), h], to: [...circle(inner, a), h + 1], radius: 0.032, color: iron });
  }
  beams.push({ from: [...circle(5.84, a), 15.25], to: [...circle(5.84, b), 15.25], size: [0.08, 2.2], color: linen, glow: true });
  tubes.push({ from: [...circle(5.76, a), 13.9], to: [...circle(5.76, a), 16.8], radius: 0.12, color: stone });
}
for (let i = 0; i < 26; i++) {
  const a = 0.81 - i * 1.62 / 26, b = a - 1.62 / 26, top = MAIN + (5.3 - MAIN) * (i + 1) / 26;
  const points = [circle(4.35, a), circle(5.92, a), circle(5.92, b), circle(4.35, b)];
  prisms.push({ points, y: MAIN, h: top - MAIN, solid: true, color: stone });
  bar(circle(4.35, a), circle(5.92, a), top, 0.05, 0.025, walnut);
  beams.push({ from: [...circle(4.35, a), top + 0.83], to: [...circle(4.35, b), top + 1], size: [0.075, 0.075], color: walnut });
  tubes.push({ from: [...circle(4.35, a), top], to: [...circle(4.35, a), top + 0.84], radius: 0.026, color: iron });
}
const gate = [...Array.from({ length: 7 }, (_, i) => circle(4.31, 0.45 + i * 0.065)),
  ...Array.from({ length: 7 }, (_, i) => circle(5.96, 0.84 - i * 0.065))];
for (const [i, a] of gate.slice(0, -1).entries()) bar(a, gate[i + 1]!, MAIN + 1.17, 0.09, 0.06, walnut);
for (const x of [30.3, 40.2]) for (const y of [26, 32.6, 37.5]) pendant(x, y, 3.55, 4.5, 0.16);

// Wide arch below the servery ceiling and a hanging oval above the food line.
for (let i = 0; i < 16; i++) {
  const edge = (n: number) => [31.25 + n / 2, 12.5, 4.15 + 1.02 * Math.sin(n * Math.PI / 16)] as const;
  const base = edge(i + 0.5)[2];
  box([edge(i)[0], edge(i + 1)[0], 12.36, 12.64], base, 5.31 - base, cream);
  beams.push({ from: edge(i), to: edge(i + 1), size: [0.52, 0.24], color: stone });
}
const oval = (x: number, y: number, rx: number, ry: number, i: number): PlanPoint =>
  [x + rx * Math.cos(i * Math.PI / 12), y + ry * Math.sin(i * Math.PI / 12)];
for (const [x, y, rx, ry] of [[28, 7.1, 4.5, 1.8], [19, 4.35, 2.4, 0.95], [39.5, 9.9, 1.6, 1.1]] as const) {
  for (const [pad, base, h, color] of [[0, MAIN, 0.9, iron], [0.06, MAIN + 0.9, 0.09, oak], [0.14, MAIN + 0.99, 0.06, iron]] as const) {
    const points = Array.from({ length: 24 }, (_, i) => oval(x, y, rx + pad, ry + pad, i));
    prisms.push({ points, y: base, h, color, solid: !pad });
  }
  for (let i = 0; i < 24; i++) {
    const at = (n: number) => oval(x, y, rx - 0.3, ry - 0.3, n);
    beams.push({ from: [...at(i), 2.11], to: [...at(i + 1), 2.11], size: [0.02, 0.56], color: glass, glass: true });
    bar(at(i), at(i + 1), 2.4, 0.045, 0.04, iron);
    if (x === 28) {
      const point = (n: number, pad = 0) => oval(x, y, rx + pad, ry + pad, n);
      prisms.push({ points: [point(i, -0.37), point(i, 0.37), point(i + 1, 0.37), point(i + 1, -0.37)],
        y: 3.78, h: 0.44, color: [0.67, 0.73, 0.13, 1] });
      if (i % 4 === 0) tubes.push({ from: [...point(i), 4.2], to: [...point(i), 5.35], radius: 0.024, color: iron });
    }
  }
}
for (let x = 25; x <= 31; x++) {
  pendant(x, 7.1, 2.92, 5.35, 0.14);
  for (const y of [6.5, 7.7]) {
    box([x - 0.43, x + 0.43, y - 0.36, y + 0.36], 1.84, 0.06, glass);
    box([x - 0.38, x + 0.38, y - 0.31, y + 0.31], 1.9, 0.025, (x + y) % 3 < 1 ? oak : [0.31, 0.48, 0.17, 1]);
  }
}

// Dining hall. Ribbed barrel vault with a row of roof lights at the crown.
for (const y of [3.25, 7.88, 12.51, 17.14, 21.77, 26.4, 30.95]) {
  const rib = (i: number) => [1.15 + 14.85 * i / 16, y, 7.23 + 1.38 * Math.sin(Math.PI * i / 16)] as const;
  for (let i = 0; i < 16; i++) beams.push({ from: rib(i), to: rib(i + 1), size: [0.25, 0.32], color: stone });
}
for (const y of [5.5, 10.1, 14.75, 19.38, 24, 28.6]) {
  box([7.3, 9.85, y - 1.38, y + 1.38], 8.72, 0.04, linen, "glow");
  for (const x of [4.8, 11.7]) pendant(x, y, 5.4, 8.8, 0.27);
}
for (const [y, sign] of [[3.1, 1], [31.1, -1]] as const) {
  const end = (a: number, b: number): [number, number] => sign > 0 ? [y + a, y + b] : [y - b, y - a];
  box([6.65, 10.5, ...end(-0.1, 0.32)], MAIN, 7.85, stone, "solid");
  box([7.45, 9.7, ...end(0.32, 0.36)], MAIN, 1.48, iron);
  box([6.47, 10.68, ...end(0.3, 0.62)], MAIN, 0.14, cream);
  box([6.47, 10.68, ...end(0.3, 0.56)], 3.12, 0.14, cream);
  for (let i = 0; i < 8; i++) box([6.65, 10.5, ...end(0.32, 0.34)], 3.55 + 0.47 * i, 0.025, cream);
  for (const x of [7.8, 8.25, 8.7, 9.15]) box([x, x + 0.35, ...end(0.36, 0.43)], 1, 0.15, walnut);
}
for (const y of [11.7, 15.2, 19, 22.5]) {
  box([14.56, 15.14, y - 0.29, y + 0.29], MAIN, 3.91, stone, "solid");
  box([14.51, 15.19, y - 0.34, y + 0.34], MAIN, 0.42, cream);
}
// Drinks counter beneath the central projection.
box([15.24, 15.9, 15.54, 18.66], MAIN, 0.97, walnut, "solid");
box([15.16, 15.92, 15.48, 18.72], MAIN + 0.97, 0.09, iron);
for (const y of [16.2, 17.1, 18]) {
  box([15.55, 15.8, y - 0.32, y + 0.32], 1.86, 0.89, glass);
  box([15.51, 15.78, y - 0.3, y + 0.3], 2.17, 0.46, iron);
}
const balcony: PlanPoint[] = [[15.3, 3], [15.3, 10], [14.3, 17.1], [15.3, 24.2], [15.3, 31.2]];
for (const [i, a] of balcony.slice(0, -1).entries()) {
  const b = balcony[i + 1]!;
  prisms.push({ points: [a, [16, a[1]], [16, b[1]], b], y: 4.69, h: 0.6, color: cream });
  bar(a, b, 4.98, 0.05, 0.065, iron);
  bar(a, b, 5.31, 0.1, 0.08, iron);
  bar(a, b, 6.33, 0.095, 0.09, walnut);
  for (let j = 0; j < 36; j++) {
    const x = a[0] + (b[0] - a[0]) * j / 36, y = a[1] + (b[1] - a[1]) * j / 36;
    box([x - 0.017, x + 0.017, y - 0.017, y + 0.017], 5.29, 1.04, iron);
  }
}

// Shared tables with simplified slat backs and usable seats at the upper datum.
for (const x of [3.55, 6.8, 10.2, 13.35]) for (const y of [5.65, 12.4, 20.55, 25.45]) {
  if (x === 13.35 && y === 5.65) continue;
  box([x - 0.52, x + 0.52, y - 1.75, y + 1.75], MAIN + 0.69, 0.065, oak, "solid");
  for (const d of [-1, 1]) {
    box([x - 0.06, x + 0.06, y + d - 0.08, y + d + 0.08], MAIN, 0.7, walnut);
    box([x - 0.43, x + 0.43, y + d - 0.08, y + d + 0.08], MAIN, 0.05, walnut);
    for (const row of [-1.3, -0.43, 0.43, 1.3]) {
      const cx = x + d * 0.75, cy = y + row, back = cx + d * 0.19;
      fixtures.push({ rect: [cx - 0.21, cx + 0.21, cy - 0.22, cy + 0.22], y: MAIN + 0.4, h: 0.06, color: oak,
        seat: { faces: d === 1 ? "left" : "right", rise: MAIN, table: { ahead: 0.46, top: 0.755 } } });
      for (const z of [cy - 0.18, cy + 0.18]) for (const dx of [-0.19, 0.19])
        box([cx + dx - 0.02, cx + dx + 0.02, z - 0.02, z + 0.02], MAIN, dx * d > 0 ? 0.9 : 0.4, walnut);
      for (const z of [cy - 0.09, cy, cy + 0.09]) box([back - 0.015, back + 0.015, z - 0.015, z + 0.015], MAIN + 0.46, 0.39, oak);
      box([back - 0.032, back + 0.032, cy - 0.22, cy + 0.22], MAIN + 0.84, 0.07, oak);
    }
  }
}

export const COMMONS_CENTER_INTERIOR: InteriorPlan = {
  slug: "commonsCenter", buildingId: "way/370608816", grid: 5.3, elevation: 3200, inProgress: true,
  storey: 16.9, frame: { px: [0, 0], uw: [-640, 540], pxPerM: 1, top: "+u" },
  dimensions: { snapPx: 0.02, windowSill: 0.92 }, windowRows: 1, windowPanelsByWidth: true,
  finish: { wall: cream, door: walnut, rail: iron, ceiling: cream }, glass: { tint: [0.64, 0.77, 0.79], alpha: 0.32 },
  backdrop: {
    sun: [-1, 1, 2], shade: 0.82,
    boxes: [
      { rect: [-28, 65, -26, 78], y: -0.32, h: 0.26, color: [0.43, 0.56, 0.25, 1] },
      { rect: [16, 52, 49.5, 57], y: -0.1, h: 0.08, color: stone },
      { rect: [-5, 16, 1, 33], y: 0.51, h: 0.26, color: stone },
      ...([[-28, -27, -26, 78], [-28, 65, -26, -25], [-28, 65, 77, 78], [64, 65, -26, 78]] as const).map(rect => ({ rect, y: -0.5, h: 40, color: [1.15, 1.4, 1.65, 1] as const })),
      { rect: [-28, 65, -26, 78], y: 39, h: 1, color: [1.15, 1.4, 1.65, 1] },
    ],
    prisms: ([-3, 4, 12, 19, 27, 35, 43, 51].flatMap(x => [[x, 63], [-10, x]] as const))
      .flatMap(([x, y]) => [0.18, 3.3, 2.7].map((r, i) => ({
        points: Array.from({ length: 12 }, (_, n) => oval(x, y, r, r, 2 * n)),
        y: [0, 2.2, 4.9][i]!, h: 3, color: i === 0 ? walnut : [0.26, 0.47 + i * 0.06, 0.2, 1] as const,
      }))),
  },
  floors: [{
    id: "1", y: 0, slabs: [...raised, [18.75, 50.5, 39, 49.4]], walls,
    paths: [{ points: bow, t: 0.32, height: 7.1, openings: bays }, { points: gate, t: 0.07, height: MAIN + 1.17, style: "glass" }],
    fixtures, beams, prisms, tubes, furniture,
    columns: [
      ...[21, 28, 35.8, 42, 48.5].map(x => ({ at: [x, 43.55] as const, size: 0.64, color: cream, round: true, base: stone })),
      ...[31.05, 39.45].map(x => ({ at: [x, 12.5] as const, size: 0.68, round: true, color: cream })),
    ],
    rooms: [
      { name: "Lobby", at: [30.5, 46] }, { name: "Lounge", at: [38.9, 46] },
      { name: "Gallery", at: [32.5, 33] }, { name: "Rotunda", at: [35.25, 18.55] },
      { name: "Servery", at: [30, 10.6] }, { name: "Dining hall", at: [8.5, 17] },
    ],
    finish: { floor: { kind: "tile", rise: MAIN, size: 0.6, color: [0.49, 0.43, 0.36, 1] } },
    areas: [
      { rect: lounge, floor: { kind: "carpetTile", color: [0.32, 0.37, 0.44, 1] }, ceiling: { kind: "plain", height: 7.1 } },
      { rect: hall, floor: { kind: "carpetTile", rise: MAIN, color: [0.34, 0.34, 0.35, 1] }, ceiling: { kind: "plain", height: 8.8 },
        bands: [{ color: oak, from: MAIN, to: 2.4 }, { color: walnut, from: 2.4, to: 2.48 }] },
      { rect: servery, ceiling: { kind: "tile", height: 5.35, lights: { kind: "can", every: [3, 3] } } },
      { rect: passage, bands: [{ color: stone, from: MAIN, to: 1.74 }, { color: walnut, from: 1.74, to: 1.82 }], ceiling: { kind: "tile", height: 4.5, lights: { kind: "can", every: [3, 3] } } },
    ],
    hideLamps: true,
    lights: [
      ...[22, 28, 34, 40, 46].flatMap(x => [[x, 42, 3.8], [x, 48, 5.2]] as const),
      ...[5, 12].flatMap(x => [6, 11, 17, 23, 28].map(y => [x, y, 5.8] as const)),
      ...[19, 25, 31, 37, 40].map(x => [x, 8, 4.85] as const),
      ...[32, 38].flatMap(x => [16, 21, 27, 33, 38].map(y => [x, y, 4.5] as const)),
      [35.25, 18.55, 10], [35.25, 18.55, 15],
    ],
  }],
};
