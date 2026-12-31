// Benton Chapel, the nave behind the "chapel" doors of the Divinity School. The school's other doors lead nowhere yet.
// Measured off two private reference photos: a panorama from the chancel (2013) and a view from the balcony. Everything is straight.
// Lengths are meters: u runs north to the altar and `a` is the distance east of the middle aisle.
import { BENTON_LEAD } from "../chapelFront";
import type { InteriorPlan, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";

type Span = readonly [number, number];
type Color = readonly [number, number, number, number];

const PX = 100, NORTH = -160.3, MIDDLE = 216;
const SOUTH = -200.35, BACK = -158.9, SCREEN_WALL = -160.2;
const EXIT_AT = -200.48, DOORS_AT = -195, WEST_AT = 207.55 - MIDDLE, EAST_AT = 225.05 - MIDDLE;
const WEST = 207.7 - MIDDLE, EAST = 224.9 - MIDDLE; // inner faces of the aisle walls
const BAYS = 9, BAY = 4.42, HALF = 5.85, EAVE = 15.1, RIDGE = 18.2, TOP = 18.3;
const AISLE = 3.7, SLATS_TOP = 5.2, SOFFIT = 3.06, GALLERY = 3.36, GALLERY_FRONT = -191.8, VESTIBULE = 2.7;
const PLATFORM = 0.45, STAGE = 2.9, STAGE_FRONT = -167.5;

const BRICK: Color = [0.52, 0.43, 0.31, 1], STONE: Color = [0.66, 0.62, 0.54, 1], PLASTER: Color = [0.86, 0.8, 0.6, 1], JOINT: Color = [0.66, 0.6, 0.43, 1];
const OAK: Color = [0.47, 0.27, 0.12, 1], OAK_LIGHT: Color = [0.56, 0.34, 0.16, 1], WALNUT: Color = [0.29, 0.17, 0.09, 1], SHADOW: Color = [0.1, 0.06, 0.035, 1];
const BLACK: Color = [0.05, 0.05, 0.055, 1], IVORY: Color = [0.9, 0.88, 0.8, 1], STEP: Color = [0.15, 0.15, 0.15, 1], GREEN: Color = [0.13, 0.29, 0.2, 1];
const LAMP: Color = [1, 0.95, 0.85, 1], LEAD: Color = [0.07, 0.07, 0.09, 1];
const SLATES: readonly Color[] = [[0.25, 0.31, 0.27, 1], [0.21, 0.27, 0.27, 1], [0.24, 0.27, 0.3, 1], [0.25, 0.19, 0.2, 1], [0.18, 0.18, 0.19, 1], [0.35, 0.35, 0.3, 1]];

/** Stained glass, from the altar to the entry. Each block takes one color, and often a strip of a second. */
const GLASS: Record<"altar" | "nave" | "entry", readonly Color[]> = {
  altar: [[0.98, 0.98, 0.88, 1], [0.96, 0.98, 0.92, 1], [0.95, 0.85, 0.2, 1], [0.86, 0.84, 0.3, 1], [0.62, 0.84, 0.56, 1]],
  nave: [[0.95, 0.9, 0.92, 1], [0.86, 0.14, 0.24, 1], [0.93, 0.45, 0.6, 1], [0.6, 0.5, 0.88, 1], [0.95, 0.62, 0.36, 1]],
  entry: [[0.2, 0.36, 0.86, 1], [0.42, 0.66, 0.95, 1], [0.18, 0.6, 0.4, 1], [0.46, 0.3, 0.78, 1], [0.92, 0.6, 0.3, 1]],
};
const glassAt = (bay: number): readonly Color[] => GLASS[bay >= 7 ? "altar" : bay >= 4 ? "nave" : "entry"];

let seed = 1;
const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)]!;
const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

const at = (u: number, a: number): [number, number] => [a * PX, (NORTH - u) * PX];
const at3 = (u: number, a: number, y: number): PlanPoint3 => [...at(u, a), y];
const rect = (u: Span, a: Span): PlanRect => [a[0] * PX, a[1] * PX, (NORTH - u[1]) * PX, (NORTH - u[0]) * PX];
const corners = (u: Span, a: Span): PlanPoint[] => [at(u[1], a[0]), at(u[1], a[1]), at(u[0], a[1]), at(u[0], a[0])];
const around = (middle: number, half: number): Span => [middle - half, middle + half];
/** From one distance off the middle to another, on the west (-1) or east (1) side. */
const beside = (side: number, near: number, far: number): Span => (side < 0 ? [-far, -near] : [near, far]);
/** Underside of the ceiling. */
const ceilingAt = (a: number): number => EAVE + (RIDGE - EAVE) * (1 - Math.abs(a) / HALF);

const fixtures: PlanFixture[] = [], prisms: PlanPrism[] = [], beams: PlanBeam[] = [], tubes: PlanTube[] = [], lights: PlanPoint3[] = [];
/** Lit from outside, so drawn unlit. */
const panes: { rect: PlanRect; y: number; h: number; color: Color }[] = [], leading: PlanBeam[] = [];

const box = (u: Span, a: Span, y: number, top: number, color: Color, more: Partial<PlanFixture> = {}): void => void fixtures.push({ rect: rect(u, a), y, h: top - y, color, ...more });
const block = (u: Span, a: Span, y: number, top: number, color: Color, tier = false): void => void prisms.push({ points: corners(u, a), y, h: top - y, color, solid: true, ...(tier ? { tier } : {}) });
const pane = (u: Span, a: Span, y: number, top: number, color: Color): void => void panes.push({ rect: rect(u, a), y, h: top - y, color });
const tube = (from: PlanPoint3, to: PlanPoint3, radius: number, color: Color, more: Partial<PlanTube> = {}): void => void tubes.push({ from, to, radius, color, ...more });
/** Places to sit side by side, so that a whole bench is not one seat. */
const seats = (u: Span, a: Span, count: number, faces: "top" | "left" | "right", rise = 0): void => {
  const alongU = faces !== "top", [from, to] = alongU ? u : a, each = (to - from) / count;
  for (const i of range(count)) {
    const part: Span = [from + i * each, from + (i + 1) * each];
    box(alongU ? part : u, alongU ? a : part, 0.4, 0.45, OAK, { seat: { faces, rise } });
  }
};

// Nave sides: stone piers, and between them pierced brick over a band of wood slats over the opening to the aisle.
const piers = range(BAYS + 1).map((k) => SOUTH + BAY * k);
/** Sill and height of the seven rows of blocks. */
const ROWS = [[5.98, 0.55], [7.06, 1.04], [8.66, 0.52], [9.76, 1.04], [11.35, 0.55], [12.45, 1.04], [14.05, 0.5]] as const;
const COLUMNS = [-1.09, 0, 1.09], BLOCK = 0.26;
/** The tower stands against the north-west bays, so their blocks are only shallow recesses. */
const FIRST_BLIND = 6;
for (const side of [-1, 1]) {
  const brickFace = side < 0 ? "right" : "left";
  /** Between two depths behind the inner brick face. Negative stands out into the nave. */
  const depth = (near: number, far: number): Span => beside(side, HALF + near, HALF + far);
  for (const [k, u] of piers.entries()) {
    block([Math.max(SOUTH, u - 0.28), Math.min(NORTH, u + 0.28)], beside(side, 5.5, 6.15), 0, EAVE + 0.1, STONE);
    if (k > 0 && k < BAYS) beams.push({ from: at3(u, side * HALF, EAVE), to: at3(u, 0, RIDGE), size: [0.05, 0.03], color: JOINT });
  }
  for (const bay of range(BAYS)) {
    const from = piers[bay]! + 0.28, to = piers[bay + 1]! - 0.28, middle = (from + to) / 2;
    const columns = COLUMNS.map((d) => around(middle + d, BLOCK)), blind = side < 0 && bay >= FIRST_BLIND, colors = glassAt(bay);
    const edges = [from, ...columns.flat(), to];
    for (let i = 0; i < edges.length; i += 2) box([edges[i]!, edges[i + 1]!], depth(0, 0.3), SLATS_TOP, EAVE + 0.1, BRICK, { brickFace });
    for (const column of columns) {
      let y = SLATS_TOP;
      for (const [sill, h] of ROWS) {
        box(column, depth(0, 0.3), y, sill, BRICK, { brickFace });
        y = sill + h;
        if (blind) {
          box(column, depth(0.08, 0.3), sill, y, BRICK, { brickFace });
          continue;
        }
        const glass = depth(0.22, 0.25), first = pick(colors), second = random() < 0.65 ? pick(colors) : first, share = 0.3 + 0.4 * random();
        if (second === first) pane(column, glass, sill, y, first);
        else if (random() < 0.5) {
          pane(column, glass, sill, sill + h * share, second);
          pane(column, glass, sill + h * share, y, first);
        } else {
          const cut = column[0] + 2 * BLOCK * share;
          pane([column[0], cut], glass, sill, y, second);
          pane([cut, column[1]], glass, sill, y, first);
        }
      }
      box(column, depth(0, 0.3), y, EAVE + 0.1, BRICK, { brickFace });
    }
    box([from, to], depth(0, 0.05), AISLE, SLATS_TOP, SHADOW);
    for (const i of range(28)) box(around(from + (i + 0.5) * (to - from) / 28, 0.022), depth(-0.06, 0), AISLE, SLATS_TOP, WALNUT);
    box([from, to], depth(-0.09, 0.12), AISLE - 0.09, AISLE, OAK);
    if (bay === BAYS - 1) continue;
    // A pair of white cylinders in each bay but the last.
    const lamp = side * 2.95;
    tube(at3(middle, lamp, 7.5), at3(middle, lamp, 8.7), 0.2, LAMP, { glow: true });
    tube(at3(middle, lamp, 7.38), at3(middle, lamp, 7.5), 0.17, BLACK);
    tube(at3(middle, lamp, 8.7), at3(middle, lamp, 8.76), 0.2, BLACK);
    tube(at3(middle, lamp, 8.76), at3(middle, lamp, ceilingAt(lamp)), 0.015, BLACK);
    lights.push(at3(middle, lamp, 7.3));
  }
  box([DOORS_AT, BACK], beside(side, HALF + 0.05, side < 0 ? -WEST : EAST), AISLE, AISLE + 0.1, PLASTER);
  // Two wide slopes make the ceiling. Their undersides meet the brick at the eave and each other at the ridge.
  beams.push({ from: at3((SOUTH + BACK) / 2, side * 6.3, EAVE - 0.18), to: at3((SOUTH + BACK) / 2, 0, RIDGE + 0.06), size: [BACK - SOUTH + 1, 0.1], color: PLASTER });
  // Wall lamps in the aisles, spotlights on the piers by the chancel and two plain loudspeakers.
  const wall = side < 0 ? WEST : EAST;
  for (const u of piers.slice(2, 8)) {
    box(around(u, 0.06), side < 0 ? [wall, wall + 0.05] : [wall - 0.05, wall], 2, 2.5, BLACK);
    tube(at3(u, wall - side * 0.11, 2.05), at3(u, wall - side * 0.11, 2.45), 0.055, LAMP, { glow: true });
  }
  for (const u of piers.slice(6, 8)) for (const y of [8.2, 8.7]) tube(at3(u + 0.29, side * 5.75, y), at3(u + 0.37, side * 5.75, y), 0.07, LAMP, { glow: true });
  for (const k of [3, 7]) box(around(piers[k]!, 0.14), beside(side, 5.22, 5.49), 3.1, 3.62, BLACK);
}

// South gable: brick with rows of small lights in it, and the one tall lancet above the doors. Same window as outside (shared/fitDivinity.ts).
const LANCET = { half: 1.2, sill: 4.95, shoulder: 12.42, apex: 13, columns: 8, rows: [0.96, 1.91, 2.31, 3.24, 4.15, 4.56, 5.5, 6.42] };
const headAt = (a: number): number => LANCET.shoulder + (LANCET.apex - LANCET.shoulder) * (1 - Math.abs(a) / LANCET.half);
for (const a of [[-HALF, -LANCET.half], [LANCET.half, HALF]] as const) box([SOUTH, SOUTH + 0.25], a, GALLERY, TOP, BRICK, { brickFace: "top" });
box([SOUTH, SOUTH + 0.25], around(0, LANCET.half), GALLERY, LANCET.sill, BRICK, { brickFace: "top" });
box([SOUTH, SOUTH + 0.25], around(0, LANCET.half), LANCET.apex, TOP, BRICK, { brickFace: "top" });
box([SOUTH, SOUTH + 0.02], around(0, LANCET.half), LANCET.sill, LANCET.apex, STONE);
for (const row of range(38)) for (const column of range(24)) {
  const y = 4.9 + row * 0.34, a = -5.6 + column * 0.48 + (row % 2) * 0.24;
  if (Math.abs(a) > 1.7 && Math.abs(a) < 5.35 && y < ceilingAt(a) - 0.35) pane([SOUTH + 0.24, SOUTH + 0.28], around(a, 0.05), y, y + 0.07, [0.36, 0.34, 0.62, 1]);
}
{
  const { half, sill, shoulder, columns, rows } = LANCET, width = 2 * half / columns;
  const RED: Color = [0.72, 0.08, 0.12, 1], BLUE: Color = [0.12, 0.2, 0.66, 1], SKY: Color = [0.4, 0.58, 0.9, 1], WHITE: Color = [0.88, 0.9, 0.95, 1], VIOLET: Color = [0.34, 0.16, 0.5, 1], TEAL: Color = [0.14, 0.5, 0.46, 1];
  const splits = [0, ...rows, shoulder - sill].flatMap((y, i, all) => (i ? range(3).map((n) => all[i - 1]! + (y - all[i - 1]!) * (n + 1) / 3) : [y]));
  for (const c of range(columns)) {
    const a: Span = [-half + c * width, -half + (c + 1) * width], middle = (a[0] + a[1]) / 2, light = Math.abs(middle) < 0.4;
    for (const [i, y] of splits.entries()) {
      const top = splits[i + 1] === undefined ? headAt(middle) - sill + 0.04 : splits[i + 1]!, high = y > 4.4;
      pane([SOUTH + 0.02, SOUTH + 0.05], a, sill + y, sill + top, pick(high ? (light ? [WHITE, SKY, RED] : [RED, RED, BLUE, VIOLET]) : light ? [WHITE, SKY, BLUE, TEAL] : [BLUE, BLUE, VIOLET, TEAL, SKY]));
    }
  }
  const line = (points: readonly (readonly [number, number])[], u: number, size: number): void => {
    for (const [i, [a, y]] of points.slice(1).entries()) leading.push({ from: at3(u, points[i]![0], sill + points[i]![1]), to: at3(u, a, sill + y), size: [size, size], color: LEAD });
  };
  for (const lead of BENTON_LEAD) {
    if ("line" in lead) line(lead.line, SOUTH + 0.07, 0.022);
    else {
      const [a, y, across, up] = lead.ring;
      line(range(17).map((i) => [a + across * Math.sin(i / 8 * Math.PI), y + up * Math.cos(i / 8 * Math.PI)] as const), SOUTH + 0.07, 0.022);
    }
  }
  for (const y of rows) line([[-half, y], [half, y]], SOUTH + 0.11, 0.045);
  for (const a of [-0.4, 0.4]) line([[a, 0], [a, headAt(a) - sill]], SOUTH + 0.11, 0.045);
  // Pale stone round it.
  for (const side of [-1, 1]) {
    box([SOUTH, SOUTH + 0.33], beside(side, half, half + 0.26), sill - 0.2, shoulder, STONE);
    beams.push({ from: at3(SOUTH + 0.165, side * (half + 0.2), shoulder + 0.03), to: at3(SOUTH + 0.165, -side * 0.06, LANCET.apex + 0.155), size: [0.33, 0.28], color: STONE });
  }
  box([SOUTH, SOUTH + 0.33], around(0, half), sill - 0.2, sill, STONE);
}

// Balcony over the entry. Nobody gets up there: no photo shows where its stairs are.
block([SOUTH, GALLERY_FRONT], around(0, 5.84), SOFFIT, GALLERY, WALNUT);
box([GALLERY_FRONT - 0.05, GALLERY_FRONT + 0.03], around(0, 5.5), SOFFIT, 4.6, SHADOW);
for (const i of range(72)) box([GALLERY_FRONT + 0.03, GALLERY_FRONT + 0.09], around(-5.4 + i * 10.8 / 71, 0.025), 3.2, 4.6, WALNUT);
box([GALLERY_FRONT - 0.1, GALLERY_FRONT + 0.12], around(0, 5.5), 4.6, 4.68, OAK);
box([GALLERY_FRONT + 0.03, GALLERY_FRONT + 0.12], around(0, 5.5), SOFFIT, 3.2, OAK);
for (const i of range(4)) for (const side of [-1, 1]) box(around(-193.2 - i * 1.15, 0.03), beside(side, 0.6, 5.3), GALLERY, 4.4 + i * 0.14, OAK);
for (const a of [-3.6, 0, 3.6]) tube(at3(-193.4, a, SOFFIT - 0.03), at3(-193.4, a, SOFFIT), 0.08, LAMP, { glow: true });

// Paneled wall under it, round the doors to the vestibule.
const PANEL: Span = [-194.875, -194.82];
for (const side of [-1, 1]) {
  box(PANEL, beside(side, 1.2, 5.5), 0, SOFFIT, SHADOW);
  for (const i of range(6)) box([PANEL[1], PANEL[1] + 0.04], around(side * (1.24 + i * 0.844), 0.03), 0, SOFFIT, WALNUT);
  for (const y of [0, 0.75, 1.5, 2.25, 3]) box([PANEL[1], PANEL[1] + 0.03], beside(side, 1.2, 5.5), y, y + 0.05, WALNUT);
}
box(PANEL, around(0, 1.2), 2.42, SOFFIT, WALNUT);

// Pews: solid backs and ends, five places on each. The first row has a panel in front.
const PEW_ROWS = 21, PEW_PITCH = 0.95, FIRST_PEW = -172.2, PEW: Span = [1.03, 5.1];
for (const side of [-1, 1]) {
  const a = beside(side, ...PEW);
  for (const row of range(PEW_ROWS)) {
    const u = FIRST_PEW - row * PEW_PITCH;
    block([u - 0.55, u - 0.5], a, 0, 0.91, OAK);
    box([u - 0.56, u - 0.48], a, 0.91, 0.95, OAK_LIGHT);
    for (const end of a) block([u - 0.57, u], around(end, 0.03), 0, 0.97, OAK_LIGHT);
    seats([u - 0.5, u - 0.08], [a[0] + 0.03, a[1] - 0.03], 5, "top");
  }
  block([FIRST_PEW + 0.4, FIRST_PEW + 0.45], a, 0, 0.91, OAK);
  box([FIRST_PEW + 0.39, FIRST_PEW + 0.47], a, 0.91, 0.95, OAK_LIGHT);
}

// Chancel: three dark risers, then slate back to the screen.
for (const [i, front] of [-168.6, -168.23, -167.86].entries()) block([front, SCREEN_WALL], around(0, STAGE), 0, PLATFORM * (i + 1) / 3, STEP, true);

// Wood lattice from wall to wall in five parts. A red curtain hangs in the middle one.
block([SCREEN_WALL, BACK], around(0, HALF), 0, TOP, SHADOW);
{
  const face: Span = [NORTH, SCREEN_WALL], edges = [-5.5, -3.35, -1.17, 1.17, 3.35, 5.5], CELL = 2.1, CURTAIN = 12.4, SLATS = 12;
  for (const a of edges) box([NORTH - 0.06, SCREEN_WALL], around(a, 0.05), 0, ceilingAt(a), OAK);
  for (const [part, from] of edges.slice(0, -1).entries()) {
    const to = edges[part + 1]!, low = part === 2 ? CURTAIN + 0.1 : 0, each = (to - from) / SLATS;
    const top = Math.max(ceilingAt(from), ceilingAt(to), part === 2 ? RIDGE : 0);
    for (const i of range(SLATS - 1)) box(face, around(from + (i + 1) * each, i % 4 === 3 ? 0.022 : 0.013), low, top, i % 4 === 3 ? OAK : WALNUT);
    for (const row of range(Math.ceil(top / CELL))) {
      const y = row * CELL;
      if (y >= low) box([NORTH - 0.03, SCREEN_WALL], [from, to], y, y + 0.05, OAK);
      for (const i of range(SLATS / 2)) {
        const step = y + CELL * (i % 2 ? 1 : 2) / 3;
        if (step > low && step < top) box([NORTH - 0.015, SCREEN_WALL], [from + 2 * i * each, from + 2 * (i + 1) * each], step, step + 0.035, OAK);
      }
    }
  }
  const PLEATS = 18, pleat = 2.24 / PLEATS;
  for (const i of range(PLEATS)) box([NORTH - (i % 2 ? 0.05 : 0.11), NORTH], [-1.12 + i * pleat, -1.12 + (i + 1) * pleat], PLATFORM, CURTAIN, i % 2 ? [0.5, 0.045, 0.05, 1] : [0.72, 0.09, 0.08, 1]);
  box([NORTH - 0.13, NORTH], around(0, 1.17), CURTAIN, CURTAIN + 0.1, OAK);
}

// Altar: a wide top on two legs with a pierced front. Nothing stands within 0.9 m of it.
{
  const u: Span = [-163.95, -162.6], y = PLATFORM;
  block(u, around(0, 1.65), y + 0.9, y + 1, OAK_LIGHT);
  for (const side of [-1, 1]) block([u[0] + 0.12, u[1] - 0.12], beside(side, 1.2, 1.34), y, y + 0.9, OAK);
  const front: Span = [u[0] + 0.2, u[0] + 0.24];
  for (const i of range(15)) box(front, around(-1.12 + i * 0.16, 0.018), y + 0.06, y + 0.9, WALNUT);
  for (const i of range(6)) box([front[0] - 0.02, front[1]], around(0, 1.2), y + 0.06 + i * 0.16, y + 0.095 + i * 0.16, WALNUT);
  for (const i of range(7)) for (const row of range(3)) box([front[0] - 0.03, front[0]], around(-0.96 + i * 0.32, 0.05), y + 0.13 + row * 0.32, y + 0.23 + row * 0.32, OAK);
  box([u[0] + 0.12, u[0] + 0.3], around(0, 1.2), y, y + 0.06, OAK);
  block([-160.85, -160.45], around(0, 0.32), y, y + 0.95, OAK); // stand in front of the curtain
}

// Pulpit on the west: a tapered tub on a short foot, with three steps up from behind. Lectern on the east.
{
  const u = -167, a = -2.2, y = PLATFORM;
  tube(at3(u, a, y), at3(u, a, y + 0.3), 0.15, WALNUT);
  tube(at3(u, a, y + 0.3), at3(u, a, y + 1.55), 0.38, OAK, { endRadius: 0.6 });
  tube(at3(u, a, y + 1.55), at3(u, a, y + 1.62), 0.63, OAK_LIGHT);
  block(around(u, 0.25), around(a, 0.25), y + 0.31, y + 1.5, OAK); // stops people, hidden in the tub
  box([u - 0.4, u - 0.05], around(a, 0.24), y + 1.62, y + 1.7, WALNUT);
  for (const i of range(3)) block([-166.42 + i * 0.28, -166.14 + i * 0.28], [a - 0.5, a + 0.32], y, y + 0.6 - i * 0.2, OAK_LIGHT, true);
  block([-167.35, -166.95], [1.95, 2.5], y, y + 1.05, OAK);
  box([-167.4, -166.88], [1.9, 2.55], y + 1.05, y + 1.1, OAK_LIGHT);
  box([-167.38, -166.92], [1.94, 2.51], y + 1.1, y + 1.24, OAK_LIGHT, { uphill: "bottom" });
}

for (const side of [-1, 1]) {
  // Black handrails with a wood cap at both ends of the steps.
  const a = side * 1.72, rail = 0.9;
  for (const [u, y] of [[-168.7, 0], [-167.75, PLATFORM], [-167.45, PLATFORM]] as const) tube(at3(u, a, y), at3(u, a, y + rail), 0.02, BLACK);
  tube(at3(-168.75, a, rail - 0.02), at3(-167.75, a, PLATFORM + rail), 0.028, OAK_LIGHT);
  tube(at3(-167.75, a, PLATFORM + rail), at3(-167.4, a, PLATFORM + rail), 0.028, OAK_LIGHT);

  // Choir stalls beside the chancel: a panel along the platform and two benches that face each other across it.
  const stalls: Span = [-166.9, -161.1], faces = side < 0 ? "right" : "left";
  block(stalls, beside(side, 2.95, 3.03), 0, 1.15, OAK);
  box(stalls, beside(side, 2.92, 3.08), 1.15, 1.2, OAK_LIGHT);
  seats(stalls, beside(side, 3.85, 4.27), 7, faces);
  block(stalls, beside(side, 4.27, 4.33), 0, 0.95, OAK);
  seats(stalls, beside(side, 5.12, 5.5), 7, faces);

  // Open wood lattice between the piers behind them.
  for (const bay of [7, 8]) {
    const from = piers[bay]! + 0.28, to = piers[bay + 1]! - 0.28, each = (to - from) / 9;
    block([from, to], beside(side, 5.55, 5.63), 0, 1.15, OAK);
    for (const i of range(10)) box(around(from + i * each, 0.025), beside(side, 5.55, 5.65), 1.15, AISLE - 0.09, OAK);
    for (const i of range(9)) for (const y of i % 2 ? [1.6, 2.6] : [2.1, 3.1]) box([from + i * each, from + (i + 1) * each], beside(side, 5.57, 5.63), y, y + 0.05, OAK);
  }
}

// Upright piano at the south end of the east stalls.
{
  const a: Span = [4.02, 5.4];
  block([-168.95, -168.6], a, 0, 1.12, BLACK);
  box([-169.22, -168.95], a, 0.6, 0.7, BLACK);
  box([-169.2, -168.98], [a[0] + 0.06, a[1] - 0.06], 0.7, 0.715, IVORY);
  for (const end of [a[0] + 0.05, a[1] - 0.05]) box([-169.2, -169.12], around(end, 0.04), 0, 0.6, BLACK);
  box([-169.85, -169.5], around(4.71, 0.36), 0.4, 0.48, BLACK, { seat: { faces: "top", rise: 0 } });
  for (const leg of [4.4, 5.02]) box([-169.8, -169.55], around(leg, 0.025), 0, 0.4, BLACK);
}

/** Random slates over tan mortar. Lanes keep their own courses, so no joint runs across the whole room. */
function slates([from, to]: Span, [west, east]: Span, y: number): void {
  const count = Math.round((east - west) / 1.9), lane = (east - west) / count, gap = 0.01;
  for (const n of range(count)) for (let u = from; u < to - 0.05;) {
    const end = Math.min(to, u + pick([0.3, 0.45, 0.6]));
    const left = west + n * lane, right = left + lane;
    for (let a = left; a < right - 0.05;) {
      const next = right - a < 0.75 ? right : a + pick([0.35, 0.5, 0.65]);
      prisms.push({ points: corners([u + gap, end - gap], [a + gap, next - gap]), y: y + 0.015, h: 0, color: pick(SLATES) });
      a = next;
    }
    u = end;
  }
}
slates([SOUTH, BACK - 0.12], [WEST, EAST], 0);
slates([STAGE_FRONT, NORTH], around(0, STAGE), PLATFORM);

lights.push(at3(-165, 0, 7), at3(-198, 0, 2.8), at3(-180, -7, 2.8), at3(-180, 7.4, 2.8), at3(-190, -7, 2.8), at3(-190, 7.4, 2.8));

// Tall aisle windows, one to a bay. The north-west ones are blind like the wall above them.
const AISLE_WINDOW = { half: 0.4, sill: 0.7, head: 3.1 };
const aisleWindows = (side: number): PlanOpening[] => range(BAYS).filter((bay) => bay > 1 && (side > 0 || bay < FIRST_BLIND)).map((bay) => {
  const { half, sill, head } = AISLE_WINDOW, u = piers[bay]! + BAY / 2, wall = side < 0 ? WEST_AT : EAST_AT, glass = beside(side, Math.abs(wall) + 0.05, Math.abs(wall) + 0.09);
  const plain: Color = [0.93, 0.96, 0.98, 1];
  for (const row of range(4)) for (const column of [-1, 1]) {
    const y = sill + row * (head - sill) / 4;
    pane(column < 0 ? [u - half, u] : [u, u + half], glass, y, y + (head - sill) / 4, random() < 0.45 ? plain : pick(glassAt(bay)));
  }
  return { kind: "window", a: at(u + half, 0)[1], b: at(u - half, 0)[1], head };
});

const wall = (dir: "x" | "y", line: number, from: number, to: number, openings: PlanOpening[] = [], height?: number): PlanWall => ({ dir, at: line, from, to, t: 25, openings, ...(height ? { height } : {}) });
const [westPx, eastPx, exitPx, doorsPx, backPx] = [WEST_AT * PX, EAST_AT * PX, at(EXIT_AT, 0)[1], at(DOORS_AT, 0)[1], at(BACK, 0)[1]];
const NAVE_PX = 5.6 * PX;

export const BENTON_CHAPEL_INTERIOR: InteriorPlan = {
  slug: "bentonChapel",
  buildingId: "relation/7779785",
  landmark: "Divinity School",
  entranceNames: ["chapel"],
  grid: 5.4, elevation: 3100, storey: 18.6, lightRange: 16,
  frame: { px: [0, 0], uw: [NORTH, MIDDLE], pxPerM: PX, top: "+u" },
  dimensions: { windowSill: AISLE_WINDOW.sill }, windowRows: 4,
  finish: { floor: [0.42, 0.37, 0.27, 1], ceiling: PLASTER, wall: BRICK, door: [0.22, 0.13, 0.07, 1], rail: WALNUT },
  floors: [{
    id: "1", y: 0, hideLamps: true,
    slabs: [rect([-200.6, BACK], [207.4 - MIDDLE, 225.2 - MIDDLE])],
    walls: [
      wall("x", exitPx, westPx, eastPx, [{ kind: "exit", name: "Front doors", a: -118, b: 118 }]),
      wall("x", backPx, westPx, eastPx),
      wall("y", westPx, backPx, exitPx, aisleWindows(-1)),
      wall("y", eastPx, backPx, exitPx, aisleWindows(1)),
      // The entry end: the vestibule in the middle, and a shut door to the rooms at the end of each aisle.
      wall("x", doorsPx, -NAVE_PX, NAVE_PX, [{ kind: "door", a: -107, b: 107, hinge: "both", into: "bottom" }], SOFFIT + 0.05),
      wall("x", doorsPx, westPx, -NAVE_PX, [{ kind: "shut", a: -770, b: -670 }], AISLE + 0.05),
      wall("x", doorsPx, NAVE_PX, eastPx, [{ kind: "shut", a: 670, b: 770 }], AISLE + 0.05),
      wall("y", -VESTIBULE * PX, doorsPx, exitPx, [], SOFFIT + 0.05),
      wall("y", VESTIBULE * PX, doorsPx, exitPx, [], SOFFIT + 0.05),
    ],
    fixtures, prisms, beams, tubes, lights,
    signs: [{ at: at(PANEL[1] + 0.03, 0), faces: "top", y: 2.6, width: 0.44, height: 0.2, text: "EXIT", style: "exit" }],
    finish: { wall: { kind: "brick", color: BRICK } },
    areas: [{ rect: rect([SOUTH - 0.05, DOORS_AT], around(0, VESTIBULE)), wall: { kind: "paint", color: GREEN } }],
    rooms: [
      { name: "nave", at: at(-180, 0) }, { name: "vestibule", at: at(-197.8, 0) }, { name: "chancel", at: at(-166.4, 0) }, { name: "behind the altar", at: at(-161.6, 0) },
      { name: "east aisle", at: at(-180, 7.4) }, { name: "west aisle", at: at(-180, -7) }, { name: "east choir stalls", at: at(-164, 4.9) }, { name: "west choir stalls", at: at(-164, -4.9) },
    ],
  }],
  backdrop: { boxes: panes, beams: leading, sun: [0, 0, 1], shade: 1 },
};
