// Buttrick Hall: the long three storey atrium, its galleries, two bridges and the ways in from every side.
// Traced from the fitted exterior and one 2013 virtual tour panorama. North is up, a pixel is 10 cm, and rows run south from u -230.
// Straight walls, galleries and bridges only: the curves in the panorama come from its projection. The roof is a white vault, not glass.
// The real south corridor ramps up a little beside a railing. It is level here, like the rest of the ground floor.
import type { GuardFinish, InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanGuard, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanStair, PlanTube, PlanWall } from "../interiorPlan";
import type { FinishArea } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import { lit } from "./chaffinParts";

type Color = PlanFixture["color"];
const brick: Color = [0.5, 0.24, 0.16, 1], ashlar: Color = [0.8, 0.74, 0.62, 1], joint: Color = [0.56, 0.5, 0.4, 1], white: Color = [0.93, 0.92, 0.89, 1];
const tan: Color = [0.82, 0.74, 0.58, 1], stone: Color = [0.78, 0.74, 0.65, 1], border: Color = [0.55, 0.46, 0.33, 1], carpet: Color = [0.4, 0.34, 0.27, 1];
const wood: Color = [0.72, 0.46, 0.22, 1], black: Color = [0.05, 0.05, 0.055, 1], olive: Color = [0.42, 0.4, 0.26, 1], steel: Color = [0.62, 0.63, 0.64, 1];
const silver: Color = [0.78, 0.79, 0.81, 1], pane: Color = [0.09, 0.1, 0.12, 1], walnut: Color = [0.36, 0.18, 0.09, 1], bronze: Color = [0.5, 0.38, 0.16, 1];
// Brighter than white, like the shared ceilings: lamps only skim it.
const vaultWhite: Color = [1.18, 1.22, 1.32, 1];
const warm: Color = [1, 0.93, 0.76, 1], sky: Color = lit(0.76, 0.88, 1), glass: Color = [0.7, 0.8, 0.86, 1];

const FLOOR_2 = 3.7, FLOOR_3 = 7.4, STOREY = 4.5;
// Plan lines: nave, back of the west aisle, back of the east passage, ends of the nave, and the far side of the south gallery.
const WEST = 136, EAST = 190, AISLE = 105, BACK = 224, NORTH = 26, SOUTH = 377, FAR = 406;
const PASSAGE = [171, 259] as const, HALL = [198, 228] as const, BRIDGE = [204, 222] as const, ARCH = [262, 305] as const;
const BRICK_EAST = EAST - 0.5, ARCH_FACE = 184;

const PIERS = Array.from({ length: 11 }, (_, i) => 25 + 29.25 * (i + 1));
const EAST_PIERS = PIERS.filter((y) => y > PASSAGE[0] - 5 && y < PASSAGE[1] + 5);
const HALF_PIER = 4.5;
const westPier = (y: number): PlanRect => [128, WEST + 1, y - HALF_PIER, y + HALF_PIER];
const eastPier = (y: number): PlanRect => [EAST - 1.5, 194, y - HALF_PIER, y + HALF_PIER];
/** The stretches between the piers, from one end wall to the other. */
const between = (piers: readonly number[], from: number, to: number): [number, number][] =>
  [from, ...piers.flatMap((y) => [y - HALF_PIER, y + HALF_PIER]), to].reduce<[number, number][]>((all, y, i, line) => (i % 2 ? [...all, [line[i - 1]!, y]] : all), []);
const BAYS = between(PIERS, NORTH, SOUTH);
const LANDING_BAYS = between(EAST_PIERS.slice(1, -1), PASSAGE[0] + HALF_PIER, PASSAGE[1] - HALF_PIER);

const box = (rect: PlanRect, y: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h: top - y, color, surface });
const each = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));

// ---------------------------------------------------------------- brick and stone
/** Brick on one side of a wall or pier. It stays unbroken from storey to storey, where the wall itself stops under the next floor. */
function veneer([x0, x1, y0, y1]: PlanRect, face: "left" | "right" | "top" | "bottom", y: number, top: number): PlanFixture {
  const d = 0.3, rect: PlanRect = { left: [x0 - d, x0, y0, y1], right: [x1, x1 + d, y0, y1], top: [x0, x1, y0 - d, y0], bottom: [x0, x1, y1, y1 + d] }[face] as unknown as PlanRect;
  return { ...box(rect, y, top, brick), brickFace: face };
}
/** Brick on all four sides. Two of them run on past the corners to close them. */
const cladding = ([x0, x1, y0, y1]: PlanRect, height: number): PlanFixture[] => [
  ...(["left", "right"] as const).map((side) => veneer([x0, x1, y0 - 0.4, y1 + 0.4], side, 0, height)), ...(["top", "bottom"] as const).map((side) => veneer([x0, x1, y0, y1], side, 0, height)),
];

/** Three courses of pale stone round a foot, with staggered joints. */
function plinth([x0, x1, y0, y1]: PlanRect, out = 1): PlanFixture[] {
  const course = 0.3, count = Math.max(1, Math.round((y1 - y0) / 8)), size = (y1 - y0 + 2 * out) / count;
  return [
    box([x0 - out + 0.15, x1 + out - 0.15, y0 - out + 0.15, y1 + out - 0.15], 0, 3 * course, joint),
    ...each(3, (row) => {
      const cuts = [y0 - out, ...each(count, (i) => y0 - out + (i + (row % 2 ? 0.35 : 0.65)) * size), y1 + out];
      return cuts.slice(1).map((to, i) => {
        const shade = 1 - ((row * 5 + i * 7) % 4) * 0.03;
        return box([x0 - out, x1 + out, cuts[i]! + 0.1, to - 0.1], row * course + 0.008, (row + 1) * course - 0.008, [ashlar[0] * shade, ashlar[1] * shade, ashlar[2] * shade, 1]);
      });
    }).flat(),
  ];
}

const pierWalls: PlanWall[] = [...PIERS.map(westPier), ...EAST_PIERS.map(eastPier)].map(([x0, x1, y0, y1]) => ({ dir: "y", at: (x0 + x1) / 2, from: y0, to: y1, t: x1 - x0 }));
/** The straight brick walls along the east side of the nave, either side of the passage. */
const EAST_WALLS: PlanRect[] = [[BRICK_EAST, 193, NORTH, PASSAGE[0] - 4], [BRICK_EAST, 193, PASSAGE[1] + HALF_PIER, SOUTH]];
/** The bay with the stone fireplace, which stands out into the nave. */
const ARCH_BAY: PlanRect = [ARCH_FACE, EAST, ARCH[0], ARCH[1]];
const masonry = (height: number): PlanFixture[] => [
  ...PIERS.flatMap((y) => cladding(westPier(y), height)), ...EAST_PIERS.flatMap((y) => cladding(eastPier(y), height)),
  ...EAST_WALLS.map((rect) => veneer(rect, "left", 0, height)),
  box(ARCH_BAY, 0, height, brick, "solid"), veneer([ARCH_FACE, EAST, ARCH[0] - 0.4, ARCH[1] + 0.4], "left", 0, height), ...(["top", "bottom"] as const).map((side) => veneer(ARCH_BAY, side, 0, height)),
];

/** A dark sash in the east wall, with a stone sill. */
function sash(y: number, width: number, sill: number, head: number): PlanFixture[] {
  const x = BRICK_EAST - 0.5, a = y - width / 2, b = y + width / 2;
  return [
    box([x - 0.6, x, a, b], sill, head, black), box([x - 0.9, x - 0.5, a + 0.8, b - 0.8], sill + 0.08, head - 0.08, pane),
    box([x - 1.6, x, a - 0.8, b + 0.8], sill - 0.14, sill, ashlar), box([x - 1.1, x - 0.5, a, b], sill + (head - sill) * 0.7, sill + (head - sill) * 0.7 + 0.05, black),
  ];
}
const SASHES = [54, 68, 98, 112, 126, 141, 156, 324, 339, 354, 367];
const windows = (sill: number, head: number): PlanFixture[] => SASHES.filter((y) => !PIERS.some((p) => Math.abs(p - y) < 6)).flatMap((y) => sash(y, 9, sill, head));

/** The opening over the fireplace: a pale reveal onto dark rafters. */
const reveal = (sill: number, head: number): PlanFixture[] => {
  const x = ARCH_FACE - 0.5;
  return [box([x - 0.4, x, 273, 283], sill, head, [0.8, 0.66, 0.36, 1]), box([x - 0.7, x - 0.4, 275, 283], sill, head - 0.25, pane), box([x - 1.4, x, 272, 284], sill - 0.14, sill, ashlar),
    ...each(4, (i) => box([x - 0.9, x - 0.7, 275, 283], sill + 0.2 + i * 0.35, sill + 0.27 + i * 0.35, walnut))];
};
const fireplace: PlanFixture[] = [
  box([ARCH_FACE - 2, ARCH_FACE, 267, 272], 0, 1.75, ashlar), box([ARCH_FACE - 2, ARCH_FACE, 284, 289], 0, 1.75, ashlar), box([ARCH_FACE - 2, ARCH_FACE, 272, 284], 1.4, 1.75, ashlar),
  box([ARCH_FACE - 1.2, ARCH_FACE, 272, 284], 0, 1.4, black), box([ARCH_FACE - 2.6, ARCH_FACE, 266, 290], 1.75, 1.85, ashlar),
];
/** The flat pointed head of the fire opening. */
const fireArch: PlanBeam[] = ([[272, 1.12, 274.5, 1.3], [274.5, 1.3, 278, 1.38], [278, 1.38, 281.5, 1.3], [281.5, 1.3, 284, 1.12]] as const)
  .map(([a, h, b, k]) => ({ from: [ARCH_FACE - 1.7, a, h], to: [ARCH_FACE - 1.7, b, k], size: [0.08, 0.12], color: joint }));

// ---------------------------------------------------------------- lancet panels
/** Where a row of panels stands: the way it runs on the plan, its line, and which way is out over the nave. */
interface Edge { along: "x" | "y"; at: number; out: 1 | -1 }
const spot = (e: Edge, a: number, off: number): PlanPoint => (e.along === "x" ? [a, e.at + e.out * off] : [e.at + e.out * off, a]);
const strip = (e: Edge, a: number, b: number, near: number, far: number): PlanRect => {
  const [p, q] = [spot(e, a, near), spot(e, b, far)];
  return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])];
};
const LANCET = { low: 0.05, high: 1.12, bar: 0.045 } as const;
/** Half of a pointed head as shares of the half width and the height. The other half mirrors it. */
const HEAD = [[1, 0], [1, 0.42], [0.8, 0.68], [0.45, 0.86], [0, 1]] as const;
/** A pointed arch of black bars in front of a panel or pane. */
function lancet(e: Edge, mid: number, width: number, off: number): PlanBeam[] {
  const at = ([s, t]: readonly [number, number], side: number): PlanPoint3 => [...spot(e, mid + side * s * width / 2, off), LANCET.low + t * (LANCET.high - LANCET.low - 0.04)];
  return [-1, 1].flatMap((side) => HEAD.slice(1).map((p, i): PlanBeam => ({ from: at(HEAD[i]!, side), to: at(p, side), size: [LANCET.bar, LANCET.bar], color: black })));
}
/** Wood panels in a black frame, hung on the front of a gallery, over its white fascia. */
function balcony(e: Edge, mid: number, panels: number): Pick<PlanFloor, "fixtures" | "beams"> & { fixtures: PlanFixture[]; beams: PlanBeam[] } {
  const width = 8, gap = 2.6, pitch = width + gap, half = (panels * pitch - gap) / 2, { low, high } = LANCET;
  const middles = each(panels, (i) => mid - half + width / 2 + i * pitch);
  return {
    fixtures: [
      box(strip(e, mid - half - 1.5, mid + half + 1.5, 1.5, 4.5), -0.62, -0.04, white),
      ...middles.map((m) => box(strip(e, m - width / 2, m + width / 2, 3.4, 3.8), low, high, wood)),
      ...[low - 0.05, high].map((y) => box(strip(e, mid - half, mid + half, 3.2, 4.2), y, y + 0.05, black)),
      ...middles.flatMap((m) => [m - width / 2, m + width / 2]).map((a) => box(strip(e, a - 0.25, a + 0.25, 3.2, 4.2), low, high, black)),
    ],
    beams: middles.flatMap((m) => lancet(e, m, width - 1, 4.1)),
  };
}
const RAIL: GuardFinish = { cap: black, post: black, band: white, grip: 0.06 };
const guardAlong = (e: Edge, a: number, b: number): PlanGuard => ({ ...RAIL, points: [spot(e, a, -0.5), spot(e, b, -0.5)], y: 0 });
const fascia = (e: Edge, a: number, b: number, y = -0.75): PlanFixture => box(strip(e, a, b, -0.4, 1.5), y, -0.02, white);

/** A clear side of a bridge: a pane people cannot pass, black rails, and lancets drawn in bars. */
function glassSide(y: number, out: 1 | -1): Pick<PlanFloor, "fixtures" | "beams" | "prisms"> & { fixtures: PlanFixture[]; beams: PlanBeam[]; prisms: PlanPrism[] } {
  const e: Edge = { along: "x", at: y, out }, a = WEST + 1, b = EAST - 1.5, [x0, x1, y0, y1] = strip(e, a, b, -0.6, -0.3), panels = 6, width = (b - a) / panels;
  return {
    prisms: [{ points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], y: 0.04, h: 1.16, color: glass, glass: true }],
    fixtures: [box(strip(e, a, b, -0.8, -0.1), 1.2, 1.25, black), box(strip(e, a, b, -0.8, -0.1), 0, 0.05, black), box(strip(e, WEST, EAST, -0.1, 1), -0.4, 0.04, white),
      ...each(panels + 1, (i) => box(strip(e, a + i * width - 0.25, a + i * width + 0.25, -0.7, -0.2), 0.05, 1.2, black))],
    beams: each(panels, (i) => lancet(e, a + (i + 0.5) * width, width - 0.6, -0.1)).flat(),
  };
}

const GALLERY: Edge = { along: "y", at: WEST, out: 1 }, LANDING: Edge = { along: "y", at: EAST, out: -1 };
const NORTH_END: Edge = { along: "x", at: 54, out: 1 }, SOUTH_END: Edge = { along: "x", at: SOUTH, out: -1 };
const MID = (WEST + EAST) / 2;

/** What both upper floors have round the void. */
function galleries(): { fixtures: PlanFixture[]; beams: PlanBeam[]; prisms: PlanPrism[]; guards: PlanGuard[] } {
  const crossing = ([a, b]: readonly [number, number]) => a < BRIDGE[1] && b > BRIDGE[0];
  // The bridge fills the bay it lands in, but for a hand's width at the south pier. The ends of the west gallery run on into the end galleries.
  const west = BAYS.filter((bay) => !crossing(bay)).map(([a, b], i): [number, number] => [i ? a : NORTH_END.at, b]);
  const east = LANDING_BAYS.filter((bay) => !crossing(bay));
  const stubs = BAYS.filter(crossing).map(([, b]): [number, number] => [BRIDGE[1], b]);
  const parts = [
    ...west.filter(([a, b]) => b - a > 20).map(([a, b]) => balcony(GALLERY, (a + b) / 2, 2)), ...east.map(([a, b]) => balcony(LANDING, (a + b) / 2, 2)),
    balcony(NORTH_END, MID, 3), balcony(SOUTH_END, MID, 3),
  ];
  const sides = [glassSide(BRIDGE[0], -1), glassSide(BRIDGE[1], 1)];
  return {
    fixtures: [
      ...[...west, ...stubs].filter(([a, b]) => b - a > 1).map(([a, b]) => fascia(GALLERY, a, b)), ...[...east, ...stubs].map(([a, b]) => fascia(LANDING, a, b)),
      // Under the ends of the bridge, where the lowered ceilings below would show their edge.
      ...[GALLERY, LANDING].map((e) => box(strip(e, ...BRIDGE, -0.4, 1.5), -0.75, -0.16, white)),
      fascia(NORTH_END, WEST, EAST), fascia(SOUTH_END, WEST, EAST), ...[...parts, ...sides].flatMap((p) => p.fixtures),
    ],
    beams: [...parts, ...sides].flatMap((p) => p.beams),
    prisms: sides.flatMap((p) => p.prisms),
    guards: [
      ...[...west, ...stubs].filter(([a, b]) => b - a > 1).map(([a, b]) => guardAlong(GALLERY, a, b)), ...[...east, ...stubs].map(([a, b]) => guardAlong(LANDING, a, b)),
      guardAlong(NORTH_END, WEST, EAST), guardAlong(SOUTH_END, WEST, EAST),
    ],
  };
}

// ---------------------------------------------------------------- vault and ribs
// Heights above floor 3. The clerestory stands on the brick, and the pointed vault springs from its head.
const SPRING = 6.4, CLERESTORY = 4.4, CROWN = 9.6;
/** One half of the vault: share of the way to the ridge, and of the rise. No piece is steeper than 70 degrees, or its panels would turn off the grid. */
const VAULT = [[0, 0], [0.17, 0.36], [0.36, 0.61], [0.57, 0.79], [0.78, 0.91], [1, 1]] as const;
const vaultAt = ([s, t]: readonly [number, number], wall: number, drop = 0): [number, number] => [wall + (MID - wall) * s, SPRING + (CROWN - SPRING) * t - drop];
const vault: PlanBeam[] = [WEST, EAST].flatMap((wall) => VAULT.slice(1).map((p, i): PlanBeam => {
  const mid = (NORTH + SOUTH) / 2, a = vaultAt(VAULT[i]!, wall), b = vaultAt(p, wall);
  return { from: [a[0], mid, a[1]], to: [b[0], mid, b[1]], size: [(SOUTH - NORTH) / 10, 0.08], color: vaultWhite };
}));
/** Upright walls with glazed strips between the ribs, under the vault. */
const clerestory: PlanFixture[] = ([[WEST, 1], [EAST, -1]] as const).flatMap(([x, out]) => {
  const at = (near: number, far: number, a: number, b: number): PlanRect => [Math.min(x + out * near, x + out * far), Math.max(x + out * near, x + out * far), a, b];
  return [
    box(at(-1.5, 0, NORTH, SOUTH), CLERESTORY, SPRING + 0.1, white),
    ...BAYS.filter(([a, b]) => b - a > 15).flatMap(([a, b]) => [
      box(at(0, 0.3, a + 1, b - 1), 4.8, 6.2, sky, "glow"),
      ...each(5, (i) => a + 1 + i * (b - a - 2) / 4).map((y) => box(at(0, 0.7, y - 0.25, y + 0.25), 4.8, 6.2, black)),
      ...[4.8, 5.25, 5.7, 6.17].map((y) => box(at(0, 0.7, a + 1, b - 1), y, y + 0.05, black)),
    ]),
  ];
});
/** A pointed window in an end panel, over the gallery. */
function endWindow(y: number, out: 1 | -1): { fixtures: PlanFixture[]; beams: PlanBeam[] } {
  const e: Edge = { along: "x", at: y, out }, half = 17, low = 4.7, high = 8.6, at = ([s, t]: readonly [number, number], side: number): PlanPoint3 => [...spot(e, MID + side * s * half, 0.6), low + t * (high - low)];
  const edge = (h: number): number => { const t = (h - low) / (high - low), i = Math.max(1, HEAD.findIndex((p) => p[1] >= t)), [a, b] = [HEAD[i - 1]!, HEAD[i]!]; return half * (a[0] + (b[0] - a[0]) * (t - a[1]) / (b[1] - a[1])); };
  const rows = 14, tall = (high - low) / rows;
  return {
    fixtures: each(rows, (i) => { const r = edge(low + (i + 0.5) * tall); return box(strip(e, MID - r, MID + r, 0, 0.3), low + i * tall, low + (i + 1) * tall, sky, "glow"); }),
    beams: [
      ...[-1, 1].flatMap((side) => HEAD.slice(1).map((p, i): PlanBeam => ({ from: at(HEAD[i]!, side), to: at(p, side), size: [0.12, 0.12], color: black }))),
      ...[-0.5, 0, 0.5].map((s): PlanBeam => ({ from: [...spot(e, MID + s * half, 0.5), low], to: [...spot(e, MID + s * half, 0.5), s ? 7.95 : high], size: [0.06, 0.06], color: black })),
      ...[5.6, 6.4, 7.2].map((h): PlanBeam => ({ from: [...spot(e, MID - edge(h), 0.5), h], to: [...spot(e, MID + edge(h), 0.5), h], size: [0.06, 0.06], color: black })),
    ],
  };
}
const ends = [endWindow(NORTH, 1), endWindow(SOUTH, -1)];

/** Three silver tubes climb each pier, end in small lamps over the ground floor, and cross under the vault. */
const TUBES = [-1.5, 0, 1.5] as const, TUBE = 0.065, LAMP_AT = 2.9;
const upright = (y: number, low: number, high: number, top?: PlanPoint): PlanTube[] => TUBES.flatMap((off) => [WEST + 2.4, y > ARCH[0] && y < ARCH[1] ? ARCH_FACE - 1.4 : EAST - 2.9].map((x, side): PlanTube => ({
  from: [x, y + off, low], to: [top ? top[side]! : x, y + off, high], radius: TUBE, color: silver,
})));
const ribs = {
  "1": PIERS.flatMap((y) => [...upright(y, LAMP_AT, FLOOR_2), ...upright(y, LAMP_AT, LAMP_AT - 0.02).map((t): PlanTube => ({ ...t, radius: 0.05, color: warm, glow: true }))]),
  "2": PIERS.flatMap((y) => upright(y, 0, FLOOR_3 - FLOOR_2)),
  "3": PIERS.flatMap((y) => [
    ...upright(y, 0, CLERESTORY), ...upright(y, CLERESTORY, SPRING, [WEST + 1.6, EAST - 1.6]),
    ...TUBES.flatMap((off) => [WEST + 1.6, EAST - 1.6].flatMap((wall) => VAULT.slice(1).map((p, i): PlanTube => {
      const a = vaultAt(VAULT[i]!, wall, 0.12), b = vaultAt(p, wall, 0.12);
      return { from: [a[0], y + off, i ? a[1] : SPRING], to: [b[0], y + off, b[1]], radius: TUBE, color: silver };
    }))),
  ]),
};
/** Blank stone name panel over the front of each end gallery on floor 3. */
const inscriptions: PlanFixture[] = [NORTH_END, SOUTH_END].flatMap((e) => [
  box(strip(e, MID - 18, MID + 18, 0, 4), 3.05, 4.25, ashlar), box(strip(e, MID - 16.5, MID + 16.5, 4, 4.3), 3.2, 4.1, stone),
  ...[-10, 0, 10].map((x) => box(strip(e, MID + x - 0.6, MID + x + 0.6, 1.4, 2.6), 3.03, 3.05, warm, "glow")),
]);

// ---------------------------------------------------------------- furniture
/** Two rows of three easy chairs that face each other. */
const loungers = (y: number): PlanFurniture[] => [[-8.6, 180], [8.6, 0]].flatMap(([off, turn]) => [-7.4, 0, 7.4].map((x): PlanFurniture => (
  { kind: "loungeChair", at: [MID + x, y + off!], turn, size: [0.7, 0.72, 0.82], color: x ? black : olive, trim: steel })));
const bench = (y: number): PlanFixture[] => [
  box([AISLE + 0.5, AISLE + 5, y - 8, y + 8], 0, 0.34, black, "solid"),
  ...[-1, 1].map((s): PlanFixture => ({ ...box([AISLE + 0.3, AISLE + 5.2, y + s * 4 - 3.95, y + s * 4 + 3.95], 0.34, 0.46, olive), seat: { faces: "right", rise: 0 } })),
];
/** Wire stand for papers, its back to the east. */
const rack = (x: number, y: number): PlanFixture[] => [
  ...[0, 3.7].flatMap((dx) => [0, 5.7].map((dy) => box([x + dx, x + dx + 0.3, y + dy, y + dy + 0.3], 0, 1.25, black))),
  ...[0.12, 0.45, 0.78, 1.1].flatMap((h, i) => [
    ...each(6, (k) => box([x, x + 4, y + k * 1.14, y + k * 1.14 + 0.2], h, h + 0.02, black)), box([x, x + 0.2, y, y + 6], h + 0.12, h + 0.14, black),
    ...(i < 3 ? [box([x + 0.5, x + 3.5, y + 0.6, y + 5.4], h + 0.02, h + 0.05 + i * 0.03, [0.86, 0.85, 0.8, 1])] : []),
  ]),
];
const circle = (x: number, y: number, r: number): PlanPoint[] => each(16, (i): PlanPoint => [x + r * Math.cos(i * Math.PI / 8), y + r * Math.sin(i * Math.PI / 8)]);
const BIN: PlanPoint = [WEST + 6, 288.25];
const bin: PlanPrism[] = [
  { points: circle(...BIN, 2.4), y: 0, h: 0.84, color: steel, solid: true }, { points: circle(...BIN, 2.6), y: 0.84, h: 0.03, color: silver }, { points: circle(...BIN, 1.5), y: 0.87, h: 0.005, color: black },
];
/** An abstract bronze fan on an old wooden table. */
const TABLE: PlanPoint = [EAST - 8, 254.5];
const sculpture: PlanBeam[] = [
  ...each(9, (i): PlanBeam => { const t = (i - 4) * 0.2, r = 0.62 + (i % 3) * 0.12; return { from: [TABLE[0], TABLE[1], 0.95], to: [TABLE[0], TABLE[1] + Math.sin(t) * r * 5, 0.95 + Math.cos(t) * r], size: [0.05, 0.13], color: i % 2 ? bronze : [0.62, 0.47, 0.2, 1] }; }),
  { from: [TABLE[0], TABLE[1], 0.78], to: [TABLE[0], TABLE[1], 1], size: [0.1, 0.1], color: black },
];

/** A framed print of colored blocks on the west (1) or east (-1) wall. */
const INKS: Color[] = [[0.62, 0.5, 0.26, 1], [0.3, 0.36, 0.34, 1], [0.58, 0.28, 0.18, 1], [0.72, 0.66, 0.5, 1], [0.24, 0.26, 0.36, 1]];
const print = (x: number, y: number, out: 1 | -1): PlanFixture[] => {
  const e: Edge = { along: "y", at: x, out };
  return [box(strip(e, y - 5, y + 5, 0, 0.5), 1.05, 2.05, black), box(strip(e, y - 4.5, y + 4.5, 0.4, 0.6), 1.1, 2, [0.84, 0.78, 0.6, 1]),
    ...each(12, (i) => { const a = y - 3.6 + (i % 4) * 1.9, h = 1.2 + Math.floor(i / 4) * 0.26; return box(strip(e, a, a + 0.7 + (i * 5 % 4) * 0.25, 0.5, 0.75), h, h + 0.1 + (i * 3 % 4) * 0.03, INKS[(i * 7 + Math.round(y)) % INKS.length]!); })];
};
/** Slatted wood in the ceiling of the west aisle, and a lamp strip washing the wall behind. */
const coffer = ([a, b]: readonly [number, number]): PlanFixture[] => [
  ...each(6, (i) => box([112 + i * 2.2, 113.2 + i * 2.2, a + 2, b - 2], 2.94, 2.99, walnut)), box([AISLE + 0.2, AISLE + 1, a + 4, b - 4], 2.72, 2.78, warm, "glow"),
];

// ---------------------------------------------------------------- walls
/** Dark glazed double doors with a light over them, drawn on the inside of an exit. Daylight shows in the panes. */
const glazedDoors = (e: Edge, mid: number, width: number): PlanFixture[] => {
  const a = mid - width / 2, b = mid + width / 2, daylight: Color = [0.62, 0.74, 0.82, 1];
  return [
    box(strip(e, a - 1, b + 1, 0, 0.4), 0, 2.95, black),
    ...[a, mid].map((from) => box(strip(e, from + 1.1, from + width / 2 - 1.1, 0.4, 0.6), 0.3, 2.1, daylight, "exteriorWindow")),
    box(strip(e, a + 0.6, b - 0.6, 0.4, 0.6), 2.4, 2.85, daylight, "exteriorWindow"),
    ...[-1, 1].map((s) => box(strip(e, mid + s * 1.4 - 0.2, mid + s * 1.4 + 0.2, 0.6, 1.2), 0.9, 1.3, silver)),
  ];
};
const shut = (y: number, sign?: string): PlanOpening => ({ kind: "shut", a: y - 5, b: y + 5, ...(sign ? { sign: { text: sign, on: "right" } } : {}) });
const wall = (dir: "x" | "y", at: number, from: number, to: number, openings: PlanOpening[] = [], t = 3): PlanWall => ({ dir, at, from, to, t, openings });
/** The two long walls, the north end, and the rooms east of the nave. They stand on every floor. */
const shell = (north: PlanOpening[], west: PlanOpening[], east: PlanOpening[], south: number): PlanWall[] => [
  wall("x", 24.5, 103.5, 191.5, north), wall("y", 103.5, 24.5, south, west),
  wall("y", 191.5, 24.5, 169.5), wall("y", 191.5, PASSAGE[1] + HALF_PIER, south), wall("x", 169.5, 191.5, 225), wall("y", 225, 169.5, 260, east, 2),
  wall("x", 260, 221.5, 225, [], 2), wall("y", 221.5, 260, 310, [], 2), wall("x", 310, 191.5, 221.5, [], 2), ...pierWalls,
];
const daylight = (y: number): PlanOpening => ({ kind: "exteriorWindow", a: y - 9, b: y + 9 });

const brickEnds: FinishArea[] = [[AISLE, EAST, NORTH, NORTH + 2]].map(([a, b, c, d]) => ({ rect: [a!, b!, c!, d!] as const, wall: { kind: "brick", color: brick } }));
const cans = (height: number, rect: PlanRect): FinishArea => ({ rect, ceiling: { kind: "tile", height, lights: { kind: "can", every: [2.4, 2.9] } } });

const DOORS = [40, 99, 157, 216, 333];
const ground: PlanFloor = {
  id: "1", y: 0,
  // Floors run to the middle of the walls, so no gap shows under a shut door.
  slabs: [[103.5, EAST, 24.5, 378.5], [EAST, 225, 169.5, 259], [191.5, 221.5, 259, 310], [225, 294.5, 197, 229], [134.5, 163.5, 378.5, 541.5], [163.5, 194.5, 538.5, 541.5], [138.5, 194.5, 541.5, 712.5]],
  openAbove: [[WEST, EAST, 54, BRIDGE[0]], [WEST, EAST, BRIDGE[1], SOUTH]],
  walls: [
    ...shell([{ kind: "exit", a: 141, b: 159, name: "North doors" }], [...DOORS.map((y) => shut(y)), shut(274, "WC")], [{ kind: "door", a: HALL[0], b: HALL[1], head: 3 }], 378.5),
    wall("x", 378.5, 103.5, 134.5), wall("x", 378.5, 163.5, 191.5),
    // East entrance hall
    wall("x", 197, 225, 294.5, [], 2), wall("x", 229, 225, 294.5, [], 2), wall("y", 294.5, 197, 229, [{ kind: "exit", a: 204, b: 222, name: "East doors" }]),
    // South corridor and the lobby on the courtyard
    wall("y", 134.5, 378.5, 541.5, [shut(420), shut(480)]), wall("y", 163.5, 378.5, 538.5, [shut(450)]), wall("x", 541.5, 134.5, 138.5), wall("x", 538.5, 163.5, 194.5),
    wall("y", 138.5, 541.5, 712.5, [shut(580), shut(660)]), wall("x", 712.5, 138.5, 194.5, [{ kind: "exit", a: 143, b: 159, name: "South doors" }]),
    wall("y", 194.5, 538.5, 712.5, [{ kind: "exit", a: 588, b: 606, name: "Courtyard doors, north" }, { kind: "exit", a: 625, b: 643, name: "Courtyard doors, south" }, daylight(565), daylight(678)]),
  ],
  rooms: [
    { name: "Atrium, north end", at: [146, 45] }, { name: "Atrium", at: [MID, 213] }, { name: "Atrium, south end", at: [144, 330] }, { name: "West aisle", at: [118, 200] },
    { name: "East passage", at: [208, 190] }, { name: "East entrance hall", at: [262, 213] }, { name: "South corridor", at: [149, 470] }, { name: "Courtyard lobby", at: [165, 615] },
  ],
  finish: { floor: { kind: "tile", size: 0.6, color: stone }, wall: { kind: "paint", color: tan }, base: { color: border, height: 0.14 } },
  areas: [
    { rect: [WEST - 9, WEST + 4, NORTH, SOUTH], floor: { kind: "tile", size: 0.45, color: border } }, { rect: [EAST - 6, EAST, NORTH, SOUTH], floor: { kind: "tile", size: 0.45, color: border } },
    ...brickEnds, { rect: [WEST, EAST, SOUTH - 2, SOUTH], wall: { kind: "brick", color: brick }, bands: [{ color: ashlar, to: 0.9 }] },
    { rect: [AISLE, WEST - 1, 54, SOUTH], ceiling: { kind: "plain", height: 3 } }, cans(3, [EAST, BACK, ...PASSAGE]), cans(3, [BACK, 293, ...HALL]),
    { ...cans(2.9, [134.5, 163.5, 378.5, 541.5]), wall: { kind: "brick", color: brick }, bands: [{ color: ashlar, to: 0.9 }] },
    { ...cans(3.2, [138.5, 194.5, 538.5, 712.5]), wall: { kind: "brick", color: brick }, bands: [{ color: ashlar, to: 0.9 }] },
  ],
  fixtures: [
    ...masonry(FLOOR_2), ...PIERS.flatMap((y) => plinth(westPier(y))), ...EAST_PIERS.flatMap((y) => plinth(eastPier(y))),
    ...EAST_WALLS.flatMap(([x0, , y0, y1]) => plinth([x0, x0 + 1, y0, y1])), ...plinth([ARCH_FACE, EAST, ARCH[0], 266]), ...plinth([ARCH_FACE, EAST, 290, ARCH[1]]),
    ...windows(1.15, 3.05), ...fireplace, ...BAYS.slice(1).flatMap(coffer),
    ...[62, 128, 245, 303].flatMap(bench), ...[62, 128, 186, 245, 303].flatMap((y) => print(AISLE, y, 1)), ...rack(EAST - 6.6, 148), ...rack(EAST - 6.6, 157),
    ...print(WEST, 450, 1), ...print(140, 620, 1),
    ...glazedDoors({ along: "x", at: NORTH, out: 1 }, 150, 18), ...glazedDoors({ along: "y", at: 293, out: -1 }, 213, 18), ...glazedDoors({ along: "x", at: 711, out: -1 }, 151, 16),
    ...[597, 634].flatMap((y) => glazedDoors({ along: "y", at: 193, out: -1 }, y, 18)),
    box([TABLE[0] - 4, TABLE[0] + 4, TABLE[1] - 6.5, TABLE[1] + 6.5], 0, 0.04, [0.45, 0.44, 0.43, 1]),
  ],
  furniture: [...loungers(74), ...loungers(338), { kind: "table", at: TABLE, turn: 90, size: [1.3, 0.55, 0.78], color: walnut, trim: walnut }, { kind: "loungeChair", at: [175, 552], turn: 180, color: olive }, { kind: "loungeChair", at: [184, 552], turn: 180, color: black }],
  prisms: bin, beams: [...fireArch, ...sculpture], tubes: ribs["1"],
  hideLamps: true,
  lights: [
    ...[40, 98, 157, 213, 272, 330, 368].map((y): PlanPoint3 => [MID, y, 3.5]), ...[70, 140, 210, 280, 350].map((y): PlanPoint3 => [117, y, 2.9]),
    [207, 190], [207, 240], [260, 213], [149, 410], [149, 470], [149, 525], [166, 580], [166, 660],
  ],
};

const upperSlabs: PlanRect[] = [[103.5, WEST, 24.5, 407.5], [WEST, EAST, 24.5, 54], [WEST, 191.5, SOUTH, 407.5], [WEST, EAST, ...BRIDGE], [EAST, 225, 169.5, 260], [EAST, 222, 260, 310]];
const around = galleries();
/** Floors 2 and 3 differ only in what hangs over the nave. */
const upper = (id: "2" | "3", y: number, height: number, ceiling: number): PlanFloor => ({
  id, y, slabs: upperSlabs,
  walls: [...shell([daylight(150), daylight(176)], [...DOORS, 274, 392].map((d) => shut(d)), [shut(213)], 407.5), wall("x", 407.5, 103.5, 191.5, [{ kind: "shut", a: 120, b: 130 }, daylight(MID)])],
  rooms: [
    { name: `North gallery ${id}`, at: [MID, 40] }, { name: `West gallery ${id}`, at: [118, 150] }, { name: `Bridge ${id}`, at: [MID, 213] },
    { name: `South gallery ${id}`, at: [MID, 392] }, { name: `East landing ${id}`, at: [208, 190] },
  ],
  finish: { floor: { kind: "carpet", color: carpet }, wall: { kind: "paint", color: tan }, base: { color: border, height: 0.12 } },
  areas: [
    ...brickEnds, { rect: [WEST, EAST, ...BRIDGE], floor: { kind: "tile", size: 0.6, color: stone } },
    cans(ceiling, [AISLE, WEST - 1, NORTH, FAR]), cans(ceiling, [WEST, EAST, SOUTH + 1, FAR]), cans(ceiling, [EAST, BACK, PASSAGE[0], 259]), ...(id === "2" ? [cans(ceiling, [WEST, EAST, NORTH, 53])] : []),
  ],
  fixtures: [
    ...masonry(height), ...windows(0.9, 2.6), ...reveal(0.95, 2.45), ...around.fixtures, ...[62, 128, 186, 245, 303].flatMap((d) => print(AISLE, d, 1)), ...bench(303),
  ],
  prisms: around.prisms, guards: around.guards, beams: around.beams, tubes: ribs[id],
  hideLamps: true,
  lights: [
    ...[60, 130, 200, 270, 340, 395].map((d): PlanPoint3 => [118, d, ceiling]), ...[40, 392].map((d): PlanPoint3 => [MID, d, ceiling]), [207, 200, ceiling], [207, 285, ceiling],
    ...[90, 150, 213, 275, 335].map((d): PlanPoint3 => [MID, d, id === "2" ? 3.4 : 5.2]),
  ],
});
const second = upper("2", FLOOR_2, FLOOR_3 - FLOOR_2, 2.95), third = upper("3", FLOOR_3, STOREY, 3.6);

const stair = (from: string, to: string): PlanStair => ({ from, to, rect: [194, 220, 259, 309], up: "bottom", shape: "switchback", firstLane: "right", core: "rail" });

export const BUTTRICK_INTERIOR: InteriorPlan = {
  slug: "buttrick",
  buildingId: "way/180245096",
  landmark: "Buttrick Hall",
  // The tower door and the north west service door stay unnamed, so they stay shut.
  entranceNames: ["Buttrick Hall east entrance", "Buttrick Hall north entrance", "Buttrick Hall courtyard north", "Buttrick Hall courtyard south", "Buttrick Hall south entrance"],
  grid: 5.7,
  elevation: 3800,
  storey: STOREY,
  frame: { px: [0, 0], uw: [-230, 30], pxPerM: 10, top: "+u" },
  dimensions: { snapPx: 0.5 },
  finish: { wall: tan, door: [0.5, 0.25, 0.11, 1], stair: [0.5, 0.47, 0.42, 1], rail: black, ceiling: white },
  lightColor: [1, 0.95, 0.86],
  floors: [
    { ...ground },
    { ...second, openAbove: ground.openAbove },
    {
      ...third, openAbove: [[WEST, EAST, NORTH, SOUTH]],
      fixtures: [
        ...third.fixtures!, ...clerestory, ...inscriptions, ...ends.flatMap((e) => e.fixtures),
        // White header over the open side of the gallery, and the panels that close the ends of the vault.
        box([WEST - 2, WEST + 1.2, NORTH, SOUTH], 3.55, CLERESTORY + 0.1, white), box([EAST - 1.7, EAST + 1, PASSAGE[0], PASSAGE[1]], 3.55, CLERESTORY + 0.1, white),
        box([WEST - 2, EAST + 2, NORTH - 1.5, NORTH], CLERESTORY - 0.1, CROWN + 0.2, white), box([WEST - 2, EAST + 2, SOUTH, SOUTH + 1.5], 3.55, CROWN + 0.2, white),
      ],
      beams: [...third.beams!, ...vault, ...ends.flatMap((e) => e.beams)],
    },
  ],
  stairs: [stair("1", "2"), stair("2", "3")],
};
