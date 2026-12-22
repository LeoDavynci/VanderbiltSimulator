import type { Stair, FittedBeam, FeatureWindow, FittedDoor, Massing, Pavement, PavementTone, Portico, RoofTone, Slab, Volume } from "./buildingSpecs";

type Point = [number, number];

function flatOutline(outline: Point[], eave: number, bands: number[], roofColor: RoofTone = "membrane"): Volume {
  const us = outline.map(([u]) => u), ws = outline.map(([, w]) => w);
  return { u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], outline, eave, bands, roof: "flat", roofColor };
}

function entranceRect(door: FittedDoor, start: number, end: number, width: number): Pick<Slab, "u" | "w"> {
  const center = door.axis === "w" ? door.w : door.u;
  const across = door.axis === "w" ? door.u : door.w;
  const sign = door.flip ? -1 : 1;
  const depth: Point = door.flip ? [center - end, center - start] : [center + start * sign, center + end * sign];
  const span: Point = [across - width / 2, across + width / 2];
  return door.axis === "w" ? { u: span, w: depth } : { u: depth, w: span };
}

function station(door: FittedDoor, depth: number, side = 0): Point {
  const d = door.flip ? -depth : depth;
  return door.axis === "w" ? [door.u + side, door.w + d] : [door.u + d, door.w + side];
}

function deck(door: FittedDoor, start: number, end: number, width: number, top: number): Slab {
  return { ...entranceRect(door, start, end, width), y0: top - 0.2, h: 0.2, foundation: true, facadeGrade: true, tone: "stone" };
}

function entryWalk(door: FittedDoor, start: number, end: number, width: number, offset = 0): Pavement {
  const r = width / 2;
  return { tone: "paving", points: [station(door, start, -r), station(door, start, r),
    station(door, end, offset + r), station(door, end, offset - r)] };
}

// The open stair spans the colonnade. Each tread is a walkable, grounded slab.
// Rails follow the same stations, keeping the space between them on the door axis.
function openPorch(door: FittedDoor, width: number, depth: number, n: number, foot: number, railGap: number) {
  const tread = 0.34, rise = (door.y - foot) / n;
  const slabs = [deck(door, -0.08, depth, width, door.y)];
  const beams: FittedBeam[] = [];
  for (let i = 0; i < n; i++) slabs.push(deck(door, depth + i * tread, depth + (i + 1) * tread, width, door.y - rise * i));
  for (const side of [-railGap / 2, railGap / 2]) {
    const ends = [0, n - 1].map((i): [number, number, number] => {
      const [u, w] = station(door, depth + (i + 0.5) * tread, side);
      const top = door.y - i * rise;
      const to: [number, number, number] = [u, w, top + 0.92];
      beams.push({ from: [u, w, top], to, width: 0.06, depth: 0.06, tone: "iron" });
      return to;
    });
    beams.push({ from: ends[0]!, to: ends[1]!, width: 0.065, depth: 0.065, tone: "iron" });
  }
  return { slabs, beams, doors: [door], edge: depth + n * tread };
}

function lintel(door: FittedDoor): Slab[] {
  return [...entrySurround(door),
    { ...entranceRect(door, -0.05, 0.34, door.width + 1.32), y0: door.y + door.height + 0.38, h: 0.15, tone: "white" }];
}

function entryPediment(door: FittedDoor): FittedBeam[] {
  const peak = door.y + door.height + 1.2;
  return [-1, 1].map(side => ({ from: [...station(door, 0.23, side * 1.52), peak - 0.61],
    to: [...station(door, 0.23), peak], width: 0.16, depth: 0.24, tone: "limestone" }));
}

function terraceEdges(door: FittedDoor, distance: number, length: number, gap: number): Slab[] {
  return [-1, 1].map(side => {
    const [u, w] = station(door, 0, side * (length + gap) / 2);
    return { ...entranceRect({ ...door, u, w }, distance, distance + 0.34, length),
      h: 0.36, brick: true, cap: true, capTone: "stone", tone: "brick" };
  });
}

function classicalDoor(u: number, w: number, y: number, axis?: "w", flip?: boolean): FittedDoor {
  return { u, w, y, axis, flip, width: 1.65, height: 2.55, glazed: true, storefront: "double" };
}

function columns(door: FittedDoor, width: number, depth: number, eave: number, ridge: number, count: number, base = door.y): Portico {
  return { u: door.u, w: door.w, axis: door.axis, flip: door.flip, width, depth, base, eave, ridge, columns: count, cornice: true,
    oculus: base === door.y ? "fan" : "round" };
}

function pilasters(door: FittedDoor, centers: number[], y0: number, top: number): Slab[] {
  return centers.map((offset) => {
    const shifted = door.axis === "w" ? { ...door, u: door.u + offset } : { ...door, w: door.w + offset };
    return { ...entranceRect(shifted, -0.08, 0.2, 0.55), y0, h: top - y0, tone: "stone" };
  });
}

function apron(door: FittedDoor, offset: number, width: number, depth: number, tone: PavementTone): Pavement {
  const sign = door.flip ? -1 : 1;
  const points = Array.from({ length: 15 }, (_, i): Point => {
    const theta = Math.PI * i / 14;
    const outward = sign * (offset + depth * Math.sin(theta)), side = width / 2 * Math.cos(theta);
    return door.axis === "w" ? [door.u + side, door.w + outward] : [door.u + outward, door.w + side];
  });
  return { points, tone };
}

function entrySurround(door: FittedDoor): Slab[] {
  const sides = [-1, 1].map((side): Slab => {
    const offset = side * (door.width / 2 + 0.27);
    const shifted = door.axis === "w" ? { ...door, u: door.u + offset } : { ...door, w: door.w + offset };
    return { ...entranceRect(shifted, -0.035, 0.21, 0.25), y0: door.y, h: door.height + 0.3, tone: "stone" };
  });
  return [...sides, { ...entranceRect(door, -0.04, 0.28, door.width + 0.96),
    y0: door.y + door.height + 0.16, h: 0.23, tone: "stone" }];
}

function stoneBase(door: FittedDoor, width: number, low: number, top: number): Slab {
  return { ...entranceRect(door, -0.09, 0.04, width), y0: low, h: top - low, tone: "stone" };
}

function baseWindows(door: FittedDoor, offsets: number[], y: number, height: number): FeatureWindow[] {
  return offsets.map((offset) => centerSash(door.axis === "w" ? { ...door, u: door.u + offset } : { ...door, w: door.w + offset },
    y, 1.43, height));
}

function centerSash(door: FittedDoor, y: number, width: number, height: number, arch?: number): FeatureWindow {
  return { u: door.u, w: door.w, axis: door.axis, flip: door.flip, y, width, height, arch, columns: 2, profile: "sash" };
}

function mechanical(u: Point, w: Point, y0: number, eave: number): Volume {
  return { u, w, y0, eave, roof: "flat", roofColor: "membrane", solidWall: "stone" };
}

// Exterior corner stations use the plans and OSM grid. The site elevations are above each baked footprint datum.
// The East and West loggia roofs share a 17.9 m campus elevation at the Wyatt end.
const west = classicalDoor(-816.1, 375.44, 2.95);
const east: FittedDoor = { ...classicalDoor(-816.68, 498.72, 2.45), storefront: "double", height: 2.48, width: 1.6 };
// East Hall inscription in 02. The lower end facing the circular walk is an estimated location.
const eastEnd: FittedDoor = { ...classicalDoor(-823.55, 526.81, 0.59, "w"), storefront: "ivory", height: 2.55, width: 1.36 };
const north = classicalDoor(-748.12, 385.4, 5.85, undefined, true);
const gillette = classicalDoor(-742.45, 512.8, 5.05, undefined, true);
const memorial = classicalDoor(-784.86, 533.8, 3.15, "w", true);
const hank = classicalDoor(-754.95, 638.35, 3.06, "w", true);
// Quad switchbacks. Coordinates are the top edge of each flight. Keep the rails
// out of the level turns so the full two metres are available at each change of direction.
const quadFlight = (u: number, w: number, y0: number, rise: number, risers: number,
  run: number, direction: "east" | "west" | "north"): Stair => ({
  u, w, axis: direction === "north" ? "u" : "w", flip: direction === "west",
  width: 2, minW: 2, y0, rise, risers, landing: 0.34, tread: (run - 0.34) / (risers - 1),
  bare: true, rails: true, light: true,
});
const quadTurn = (u: [number, number], w: [number, number], y: number): Slab =>
  ({ u, w, y0: y - 2.6, h: 2.6, tone: "stone", facadeGrade: true });

function quadGuard(y: number, points: Point[]): FittedBeam[] {
  const result: FittedBeam[] = [];
  const section = { width: 0.055, depth: 0.055, tone: "iron" } as const;
  const top = y + 0.9225;
  points.forEach(([u, w], i) => {
    if (!i) return;
    const [a, b] = points[i - 1]!;
    result.push({ ...section, from: [a, b, top], to: [u, w, top] });
    const n = Math.ceil(Math.hypot(u - a, w - b) / 1.3);
    for (let j = 1; j <= n; j++) {
      const x = a + (u - a) * j / n, z = b + (w - b) * j / n;
      result.push({ ...section, from: [x, z, y], to: [x, z, top] });
    }
  });
  return result;
}

const stambaugh = classicalDoor(-813.58, 585.42, 1.44);
const murray = classicalDoor(-833.39, 644.35, 0.32, "w", true);
const crawford = classicalDoor(-853.2, 551.84, 3.06, "w");
const sutherland = classicalDoor(-871.12, 592, 0.29);

const westApproach = openPorch(west, 17.8, 5.05, 6, 2, 4.54);
// Photo 01 shows continuous open risers across the colonnade. Model the full
// tread surfaces individually because the generic porch stair caps out at 6 m.
const eastSteps = Array.from({ length: 6 }, (_, i): Slab => ({
  ...entranceRect(east, 5.05 + i * 0.34, 5.05 + (i + 1) * 0.34, 17.8),
  y0: east.y - (i + 1) * 0.16, h: 0.16, foundation: true, facadeGrade: true, tone: "stone",
}));
const northApproach = openPorch(north, 16.9, 4.4, 3, 5.39, 3.96);
// Estimated end assignments from the stepped west walk and the east drive.
// Photo 06 is unconfirmed. The main flight and both end doors use 05, 21, 22.
const roundEntry = classicalDoor(-736.25, 483.58, 3.43, "w", true);
const driveEntry = classicalDoor(-735.6, 541.49, 0.84, "w");
const balcony: Point[] = Array.from({ length: 17 }, (_, i) =>
  station(roundEntry, 2.18 * Math.sin(i * Math.PI / 16), 2.46 * Math.cos(i * Math.PI / 16)));
const memorialApproach = openPorch(memorial, 18.55, 4.4, 4, 2.55, 4.1);
const hankEnd = classicalDoor(-721.45, 646.2, 1.08);
const stambaughApproach = openPorch(stambaugh, 6.3, 2.2, 7, 0.36, 4.4);
const upperQuad = classicalDoor(-828.03, 585.42, 3.94, undefined, true);

export const CAMPUS_FITS_COMMONS: Readonly<Partial<Record<string, Massing>>> = {
  // West House, mirrored in broad layout by East House.
  "way/307017788": {
    grid: 6.1, baseH: 1.2, bayWidth: 3.05,
    volumes: [
      flatOutline([[-816.1, 347.05], [-829.2, 347.05], [-829.2, 351.75], [-833.4, 351.75], [-833.4, 359.3],
        [-829.72, 359.3], [-829.72, 392.78], [-832.29, 392.78], [-832.29, 399.96], [-828.4, 399.96],
        [-828.4, 403.5], [-816.68, 403.5], [-816.68, 400.14], [-812.78, 400.14], [-812.78, 392.57],
        [-816.29, 392.57], [-816.29, 384.17], [-816.1, 384.17], [-816.1, 359.46], [-812.86, 359.46],
        [-812.86, 351.32], [-816.1, 351.32]], 13.45, [2.8, 12.8], "membrane"),
      mechanical([-826.4, -820.7], [372.5, 382.2], 13.45, 14.6),
    ],
    doors: westApproach.doors, beams: westApproach.beams,
    slabs: [...westApproach.slabs, ...lintel(west), ...terraceEdges(west, 10.42, 5.5, 4.2)],
    featureWindows: [
      ...baseWindows(west, [-6.5, -3.25, 3.25, 6.5], 3.14, 2.43),
      ...baseWindows(west, [-6.5, -3.25, 0, 3.25, 6.5], 6.74, 2.28),
      ...baseWindows(west, [-6.5, -3.25, 0, 3.25, 6.5], 10.12, 2.13),
    ],
    patioTables: [371.5, 379.5].map(w => ({ u: -807.2, w, y: 2, tone: "iron", cafe: true })),
    pavements: [apron(west, westApproach.edge - 0.04, 17.75, 4.05, "terraceBrick")],
    porticos: [columns(west, 17.5, 4.7, 13.55, 1.85, 6)],
    loggias: [{ points: [[-822.75, 403.4], [-822.75, 406.2], [-823.6, 409], [-825.1, 411.35],
      [-827.6, 413.5], [-830.55, 415.0], [-834, 415.7], [-837.5, 415.7], [-841.35, 415.7]], width: 3.5, roofY: 7.06, rails: true }],
  },
  // North House, with a taller central upper storey above its south entrance.
  "way/307017789": {
    grid: 6.9, baseH: 2.35, bayWidth: 3.12,
    volumes: [
      flatOutline([[-730.25, 373.39], [-730.25, 361.1], [-734.2, 361.1], [-734.2, 356.98], [-747.49, 356.98],
        [-747.49, 361.23], [-750.74, 361.23], [-750.74, 369.89], [-748.12, 369.89], [-748.12, 402.31],
        [-750.68, 402.31], [-750.68, 409.37], [-746.84, 409.37], [-746.84, 412.39], [-734.37, 412.39],
        [-734.37, 409.79], [-730.57, 409.79], [-730.57, 397.5], [-733.3, 397.5], [-733.3, 373.39]],
        16.65, [3.45, 15.95], "gravel"),
      { u: [-746.0, -735.7], w: [375.3, 395.9], y0: 16.65, eave: 18.1, roof: "hip", ridge: 1.5, ridgeAlong: "w", roofColor: "gravel" },
    ],
    doors: northApproach.doors, beams: northApproach.beams,
    slabs: [...northApproach.slabs, ...lintel(north)],
    pavements: [entryWalk(north, northApproach.edge - 0.05, 7.6, 16.9)],
    featureWindows: [
      ...baseWindows(north, [-6, -3, 3, 6], 6.2, 2.12),
      ...baseWindows(north, [-6, -3, 0, 3, 6], 9.74, 2.27),
      ...baseWindows(north, [-6, -3, 0, 3, 6], 13.22, 2.08),
    ],
    porticos: [columns(north, 16.25, 3.85, 17.95, 1.65, 6)],
  },
  "way/370613542": {
    grid: 6.1, baseH: 1.0, bayWidth: 3.02,
    volumes: [
      flatOutline([[-816.68, 470.34], [-829.74, 470.34], [-829.74, 475.05], [-833.95, 475.05], [-833.95, 482.61],
        [-830.26, 482.61], [-830.26, 516.07], [-832.85, 516.07], [-832.85, 523.26], [-828.95, 523.26],
        [-828.95, 526.81], [-817.24, 526.81], [-817.24, 523.44], [-813.34, 523.44], [-813.34, 515.87],
        [-816.68, 515.87], [-816.68, 482.77], [-813.42, 482.77], [-813.42, 474.62], [-816.68, 474.62]],
        12.4, [11.8], "gravel"),
      { u: [-830.0, -816.87], w: [482.74, 515.92], y0: 12.4, eave: 12.47, roof: "flat", solidWall: "brick", roofColor: "slate" },
      mechanical([-827.1, -822.2], [511, 517], 12.4, 13.1),
    ],
    doors: [east, eastEnd],
    slabs: [
      { ...entranceRect(east, -0.08, 5.05, 17.8), y0: 2.21, h: 0.24, tone: "stone", foundation: true, facadeGrade: true },
      ...eastSteps, ...entrySurround(east), ...entrySurround({ ...eastEnd, width: 2.32 }),
      { ...entranceRect(east, -0.05, 0.36, 2.9), y0: 5.39, h: 0.17, tone: "white" },
      { ...entranceRect(eastEnd, 0, 1.8, 3.15), y0: 0.39, h: 0.2, tone: "stone", foundation: true, facadeGrade: true },
      { ...entranceRect(eastEnd, -0.05, 1.72, 12.34), y0: 3.64, h: 0.32, tone: "stone" },
      ...[-1, 1].map((side): Slab => ({
        ...entranceRect({ ...eastEnd, u: eastEnd.u + side * 5.38 }, -0.04, 1.43, 1.45),
        y0: 3.95, h: 7.94, tone: "stone",
      })),
      ...[-1, 1].map((side): Slab => ({
        ...entranceRect({ ...east, w: east.w + side * 5.24 }, 9.87, 10.23, 6.3),
        h: 0.34, cap: true, brick: true, tone: "brick", capTone: "stone",
      })),
    ],
    porticos: [
      { ...columns(east, 17.45, 4.65, 12.55, 1.85, 6), columnScale: 1.16 },
      { u: eastEnd.u, w: eastEnd.w, axis: "w", width: 12.34, depth: 1.65, base: 3.96,
        eave: 12.43, ridge: 1.96, columns: 4, cornice: true, gableTone: "white", columnScale: 1.12 },
    ],
    featureWindows: [
      ...baseWindows(east, [-6.46, -3.23, 3.23, 6.46], 2.77, 2.17),
      ...baseWindows(east, [-6.46, -3.23, 3.23, 6.46], 6.36, 1.93),
      { ...centerSash(east, 5.81, 1.28, 1.98), trim: 0.19, trimTone: "white" }, centerSash(east, 9.39, 1.13, 1.49),
      ...baseWindows(eastEnd, [-4.74, -2.87, 2.87, 4.74], 1.11, 1.98),
      ...[4.39, 8.35].flatMap(y => baseWindows(eastEnd, [-3.45, 0, 3.45], y, 2.14)),
    ],
    signs: [{ u: eastEnd.u, w: 527.12, axis: "w", y0: 3.24, width: 2.04, height: 0.38,
      text: "EAST HALL", bg: "#dfd5bb", fg: "#342c23" }],
    fences: [
      { points: [[-828.33, 528.24], [-818.77, 528.24]], y: 3.96, height: 0.94, pitch: 0.14 },
      ...[-1, 1].map(side => ({ points: [528.52, 530.3, 532.52].map((w): Point => [eastEnd.u + side * 1.48, w]),
        height: 0.91, pitch: 0.14 })),
      { points: [[-821.04, 535.95], [-819.63, 535.24], [-817.8, 534.9], [-816.02, 534.94]], height: 0.93, pitch: 0.15 },
    ],
    pavements: [
      apron(east, 6.98, 17.8, 3.4, "terraceBrick"),
      { points: [[-825.07, 528.46], [-822.03, 528.46], [-822.03, 537.91], [-825.07, 540.95]], tone: "terraceBrick" },
    ],
    shrubs: [-1, 1].flatMap(side => Array.from({ length: 9 }, (_, i) => ({
      u: -805.92, w: east.w + side * (2.6 + i * 0.68), size: [0.79, 0.43, 0.85] as [number, number, number],
    }))),
    loggias: [{ points: [[-822.95, 470.55], [-822.95, 467.6], [-823.75, 464.85], [-825.3, 462.5],
      [-827.6, 460.7], [-830.5, 459.35], [-833.75, 458.75], [-837.35, 458.65], [-841.28, 458.65]], width: 3.5, roofY: 6.38, rails: true }],
  },
  // Gillette's two projecting end wings frame the central raised porch.
  "way/422234455": {
    grid: 7.2, baseH: 0.78, bayWidth: 3.18,
    volumes: [
      flatOutline([[-727.51, 488.25], [-729.31, 488.25], [-729.31, 483.58], [-743.18, 483.58], [-743.18, 488.13],
        [-745.76, 488.13], [-745.76, 498.29], [-742.45, 498.29], [-742.45, 527.38], [-745.09, 527.38],
        [-745.09, 537.71], [-742.11, 537.71], [-742.11, 541.49], [-729.16, 541.49], [-729.16, 539.55],
        [-726.14, 539.55], [-726.14, 527.75], [-729.39, 527.75], [-729.39, 498.16], [-727.51, 498.16]],
        18.4, [17.7], "gravel"),
      { ...flatOutline(balcony, 7.08, []), y0: 6.73, solidWall: "stone" },
      mechanical([-740.1, -735.8], [529.2, 535.7], 18.4, 20.5),
      mechanical([-738.5, -735.4], [493.6, 498.1], 18.4, 19.65),
    ],
    doors: [gillette, roundEntry, driveEntry],
    stairs: [
      // Two flights with an open intermediate landing and continuous brick edges.
      ...[0, 1].map(i => ({ u: -746 - i * 2.27, w: gillette.w, flip: true, width: 4.55, y0: 4.11 - 0.94 * i,
        rise: 0.94, risers: 6, landing: 0.77, tread: 0.3, light: true, rails: true, brickCheeks: true, slopedCheeks: true,
        cheekWidth: 0.34, cheekHeight: 0.33 })),
      { u: driveEntry.u, w: 543.11, axis: "w", width: 2.95, y0: 0.04, rise: 0.8, risers: 5, tread: 0.32,
        landing: 0.36, light: true, rails: true, brickCheeks: true, slopedCheeks: true },
    ],
    slabs: [
      deck(gillette, -0.08, 3.55, 19.1, gillette.y), ...lintel(gillette),
      deck(roundEntry, -0.08, 2.34, 5.12, roundEntry.y), ...lintel(roundEntry),
      deck(driveEntry, -0.08, 1.62, 4.14, driveEntry.y), ...lintel(driveEntry),
      { ...entranceRect(driveEntry, -0.04, 1.93, 4.32), y0: 4.12, h: 0.32, tone: "limestone" },
      ...[-1, 1].map((side): Slab => ({ u: [-750.81, -750.22], w: [gillette.w + side * 2.45 - 0.3, gillette.w + side * 2.45 + 0.3],
        y0: 3.13, h: 1.04, tone: "brick", cap: true, capTone: "stone", foundation: true })),
    ],
    pavements: [entryWalk(gillette, 7.96, 9.2, 4.55), entryWalk(driveEntry, 3.12, 8.76, 2.85)],
    porticos: [{ ...columns(gillette, 18.8, 3.4, 17.6, 1.65, 6), oculus: undefined, columnScale: 1.2 },
      { ...columns(roundEntry, 4.62, 2.09, 6.89, 0, 2), columnScale: 0.63, oculus: undefined }],
    fences: [{ points: balcony, y: 7.08, pitch: 0.14, height: 1.04 },
      { points: [[-737.47, 541.49], [-737.47, 543.26], [-733.73, 543.26], [-733.73, 541.49]], y: 4.44, pitch: 0.14, height: 1 }],
    signs: [{ u: driveEntry.u, w: 541.83, axis: "w", y0: 3.56, width: 1.6, height: 0.3,
      text: "GILLETTE", bg: "#553325", fg: "#f3e3c6" }],
    featureWindows: [
      ...[9.1, 12.47, 15.42].flatMap(y => baseWindows(gillette, [-6.96, -3.48, 0, 3.48, 6.96], y, 1.53)),
      ...[7.28, 10.65, 14.02].map(y => centerSash(roundEntry, y, 1.38, 2.22)),
      ...baseWindows(roundEntry, [-3.83, 3.83], 4.04, 2.04),
      ...[4.64, 7.86, 11.08, 14.3].flatMap(y => baseWindows(driveEntry, [-3.2, 0, 3.2], y, 1.94)),
      ...baseWindows(driveEntry, [-3.2, 3.2], 1.24, 2.06),
    ],
  },
  "way/422239142": {
    grid: 6.0, baseH: 1.0, bayWidth: 2.98,
    volumes: [
      { u: [-803.54, -765.95], w: [533.8, 549], eave: 14.15, roof: "flat", roofColor: "gravel", bands: [2.8, 13.6] },
      mechanical([-785.1, -776.6], [542.6, 546.2], 14.15, 15.25),
    ],
    doors: memorialApproach.doors,
    beams: memorialApproach.beams,
    slabs: [...memorialApproach.slabs, ...lintel(memorial), ...terraceEdges(memorial, 9.6, 4.8, 4.6)],
    featureWindows: [
      ...baseWindows(memorial, [-6.72, -3.36, 3.36, 6.72], 3.38, 2.35),
      ...baseWindows(memorial, [-6.72, -3.36, 0, 3.36, 6.72], 6.65, 2.32),
      ...baseWindows(memorial, [-6.72, -3.36, 0, 3.36, 6.72], 10.25, 1.93),
    ],
    patioTables: [-4.2, 4.2].map(side => ({ u: memorial.u + side, w: 526.94, y: 2.55, tone: "iron", cafe: true })),
    pavements: [apron(memorial, memorialApproach.edge - 0.05, 19.8, 4.9, "terraceBrick")],
    porticos: [columns(memorial, 18.15, 3.65, 13.8, 1.8, 6)],
  },
  // Hank Ingram's setback upper storey runs between the two pedimented end bays.
  "way/544597172": {
    grid: 7.3, baseH: 1.22, baseTone: "stone", bayWidth: 2.92,
    volumes: [
      flatOutline([[-789.48, 639.04], [-789.48, 653.66], [-785.39, 653.66], [-785.39, 657.79],
        [-771.39, 657.79], [-771.39, 653.92], [-737.79, 653.92], [-737.79, 657.71], [-726.04, 657.71],
        [-726.04, 653.68], [-721.45, 653.68], [-721.45, 639.27], [-725.3, 639.27], [-725.3, 634.36],
        [-739.79, 634.36], [-739.79, 639.1], [-748.8, 639.1], [-748.8, 638.35], [-761.1, 638.35],
        [-761.1, 639.1], [-771.43, 639.1], [-771.43, 633.99], [-785.12, 633.99], [-785.12, 639.04]],
        19.8, [4.0, 19.1]),
      { u: [-784.5, -726.5], w: [640.48, 652.86], y0: 19.8, eave: 23.8, roof: "flat", roofColor: "membrane", bands: [23.45] },
      { u: [-784.95, -771.58], w: [634.0, 640.0], y0: 19.8, eave: 20.75, roof: "gable", ridge: 1.65, roofColor: "slate", solidWall: "brick" },
      { u: [-739.60, -725.49], w: [634.4, 640.0], y0: 19.8, eave: 20.75, roof: "gable", ridge: 1.65, roofColor: "slate", solidWall: "brick" },
      mechanical([-760.7, -751.0], [645.0, 648.6], 23.8, 24.65),
    ],
    doors: [hank, hankEnd],
    beams: [...entryPediment(hank), ...entryPediment(hankEnd)],
    pavements: [apron(hank, 3.47, 11.4, 5.05, "terraceBrick"), entryWalk(hankEnd, 1.76, 8.28, 2.6),
      // Carry the axial walk through the cross path to the existing lawn bend.
      entryWalk(hank, 8.18, 12.75, 2.45), { tone: "paving", points: [
        [-756.18, 626], [-754.54, 624.25], [-751.85, 623.42], [-748.85, 624.44],
        [-748.85, 626.48], [-751.85, 625.66], [-754, 626.46], [-756.18, 626.46],
      ] }],
    featureWindows: [
      { ...centerSash(hankEnd, 14.85, 1.42, 1.42), round: true, profile: undefined },
      ...[1.37, 5.05, 8.6, 12.15, 15.71].flatMap(y => baseWindows(hankEnd, [-4.31, 4.31], y, 2.12)),
      ...baseWindows(hank, [-4.35, 4.35], 3.2, 2.4), centerSash(hank, 6.8, 3.6, 2.86), centerSash(hank, 10.56, 3.55, 2.48), centerSash(hank, 14.17, 3.55, 2.46)],
    slabs: [
      deck(hank, -0.08, 3.5, 9, hank.y), stoneBase(hank, 12.0, 2.8, 5.9), ...lintel(hank),
      deck(hankEnd, -0.05, 1.8, 3.96, hankEnd.y), ...lintel(hankEnd), ...pilasters(hankEnd, [-2.27, 2.27], 1, 19.34),
      ...terraceEdges(hank, 6.94, 3.42, 4.35),
      ...pilasters(hank, [-5.84, -3.075, 3.075, 5.84], 5.0, 18.9),
      ...pilasters({ ...hank, u: -778.27, w: 633.99 }, [-6.35, -1.34, 1.34, 6.35], 4.0, 19.55),
      ...pilasters({ ...hank, u: -732.55, w: 634.36 }, [-6.68, -1.43, 1.43, 6.68], 4.0, 19.55),
    ],
  },
  "way/544597173": {
    grid: 6.2, baseH: 0.86, bayWidth: 3.12,
    volumes: [
      flatOutline([[-813.58, 574.38], [-813.58, 569.54], [-810.39, 569.54], [-810.39, 561.94],
        [-830.91, 561.94], [-830.91, 569.34], [-828.03, 569.34], [-828.03, 602.32], [-831.14, 602.32],
        [-831.14, 609.82], [-809.59, 609.82], [-809.59, 601.19], [-812.18, 601.19],
        [-812.18, 596.45], [-813.58, 596.45]], 17.65, [4.1, 17.02]),
      { u: [-829.15, -828], w: [574.36, 596.48], y0: 17.45, eave: 17.72, roof: "gable",
        ridge: 2.23, ridgeAlong: "u", solidWall: "brick", roofColor: "slate" },
      mechanical([-825.7, -821.0], [588, 595], 17.65, 18.68),
    ],
    doors: [stambaugh, upperQuad],
    stairs: [
      // East, with the branch to the walk by Hank Ingram.
      quadFlight(-808.9, 619, 0.58, 0.9, 6, 5.3, "west"),
      { ...quadFlight(-808.9, 623.35, 1.48, 0.32, 2, 2.35, "west"), landing: 1.25, tread: 1.1 },
      quadFlight(-811.5, 614.45, 1.48, 1.42, 9, 4.55, "east"),
      quadFlight(-815.1, 613.45, 2.9, 0.6, 4, 2.6, "north"),
      // West, beside Crawford.
      quadFlight(-831.42, 555.2, 1.07, 1.2, 8, 3.99, "east"),
      quadFlight(-834.3, 558.42, 2.27, 1.4, 9, 3.22, "west"),
    ],
    beams: [
      ...stambaughApproach.beams, ...entryPediment(stambaugh),
      ...quadGuard(1.48, [[-807.9, 618.83], [-807.9, 621]]),
      ...quadGuard(1.48, [[-812.5, 619], [-812.5, 621], [-809.9, 621]]),
      ...quadGuard(2.9, [[-810.5, 614.62], [-810.5, 612.45], [-812.5, 612.45]]),
      ...quadGuard(2.27, [[-830.42, 555.37], [-830.42, 553.2], [-835.3, 553.2], [-835.3, 555.37]]),
      ...quadGuard(3.67, [[-833.3, 558.25], [-833.3, 560.42]]),
    ],
    pavements: [entryWalk(stambaugh, 4.52, 6.25, 5.98), apron(upperQuad, 1.68, 12.1, 5.5, "terraceBrick")],
    porticos: [columns(stambaugh, 22.1, 5.85, 18.5, 2.55, 6, 6.1)],
    fences: [{ points: [[-807.94, 574.63], [-807.94, 596.2]], height: 0.86, y: 6.1, pitch: 0.15 }],
    featureWindows: [
      ...baseWindows(stambaugh, [-8.2, -4.15, 4.15, 8.2], 1.86, 2.37),
      ...[6.76, 10.62, 14.45].map(y => centerSash(stambaugh, y, 2.8, 2.2)),
      ...[7.65, 11.08, 14.56].flatMap(y => baseWindows(upperQuad, [-8.3, -5.5, 0, 5.5, 8.3], y, 1.85)),
      { ...centerSash(upperQuad, 18.06, 0.92, 0.92), round: true, profile: undefined, u: -829.17 },
    ],
    slabs: [
      quadTurn([-809.9, -807.9], [612.4, 613.7], 0.58),
      quadTurn([-832.42, -830.42], [559.19, 560.22], 1.07),
      quadTurn([-812.5, -807.9], [619, 621], 1.48),
      quadTurn([-812.5, -810.5], [612.45, 614.45], 2.9),
      quadTurn([-835.3, -830.42], [553.2, 555.2], 2.27),
      quadTurn([-835.3, -833.3], [558.42, 560.42], 3.67),
      ...stambaughApproach.slabs, ...lintel(stambaugh), stoneBase(stambaugh, 21.96, 0.05, 5.56),
      deck(upperQuad, -0.05, 1.7, 6.8, upperQuad.y), ...lintel(upperQuad),
      ...pilasters(upperQuad, [-10.6, -3.14, 3.14, 10.6], 3.78, 17.48),
      { ...entranceRect(upperQuad, -0.02, 0.48, 22.18), y0: 17.3, h: 0.4, tone: "stone" },
      { u: [-813.64, -807.62], w: [574.52, 596.32], y0: 5.54, h: 0.56, tone: "stone" },
      { u: [-807.75, -807.43], w: [574.44, 596.4], y0: 6.03, h: 0.14, tone: "white" },
      { u: [-807.71, -807.47], w: [574.46, 596.38], y0: 5.52, h: 0.12, tone: "white" },
    ],
  },
  "way/544597174": {
    grid: 7.9, baseH: 1.1, bayWidth: 3.0,
    volumes: [
      flatOutline([[-856.02, 645.22], [-846.3, 645.22], [-846.3, 644.35], [-820.48, 644.35], [-820.48, 645.22],
        [-810.78, 645.22], [-810.78, 661.08], [-820.0, 661.08], [-820.0, 662.25], [-847.0, 662.25],
        [-847.0, 661.08], [-856.02, 661.08]], 17.45, [3.4, 16.85]),
      mechanical([-854.6, -848.7], [650.5, 656.3], 17.45, 19.4),
    ],
    doors: [murray],
    beams: entryPediment(murray),
    pavements: [apron(murray, 2.39, 12.2, 6.8, "terraceBrick")],
    featureWindows: [...baseWindows(murray, [-5.89, -3.02, 3.02, 5.89], 0.8, 2.04), ...[4.2, 7.35, 10.5, 13.65].map(y => centerSash(murray, y, 3.04, 2.62))],
    slabs: [deck(murray, -0.08, 2.4, 8.2, murray.y), stoneBase(murray, 15.85, 0.11, 3.87), ...lintel(murray),
      ...terraceEdges(murray, 6.38, 3.05, 4.1),
      { ...entranceRect(murray, -0.04, 0.46, 25.96), y0: 16.98, h: 0.52, tone: "stone" },
      ...pilasters(murray, [-12.55, -10.04, -4.30, 4.30, 10.04, 12.55], 4.2, 17.4)],
  },
  "way/544597175": {
    grid: 6.1, baseH: 4.0, baseTone: "stone", bayWidth: 3.03,
    volumes: [
      flatOutline([[-876.1, 536.0], [-865.5, 536.0], [-865.5, 534.55], [-841.0, 534.55], [-841.0, 535.97],
        [-830.27, 535.97], [-830.27, 550.13], [-840.95, 550.13], [-840.95, 551.84], [-865.35, 551.84],
        [-865.35, 550.15], [-876.1, 550.15]], 20.5, [5.8, 19.85], "slate"),
      mechanical([-875.9, -870.85], [541.15, 546.35], 20.5, 23.15),
    ],
    doors: [crawford],
    beams: entryPediment(crawford),
    pavements: [apron(crawford, 2.24, 12.55, 4.15, "terraceBrick")],
    featureWindows: [
      ...baseWindows(crawford, [-9.1, -6.13, 6.13, 9.1], 4.23, 1.98),
      ...[7.8, 11.16, 14.53, 17.9].map((y) => centerSash(crawford, y, 2.12, 1.92)),
    ],
    slabs: [deck(crawford, -0.08, 2.25, 7.5, crawford.y), stoneBase(crawford, 23.7, 2.64, 7.15), ...lintel(crawford),
      ...terraceEdges(crawford, 4.12, 3.21, 3.82),
      { ...entranceRect(crawford, -0.04, 0.43, 24.5), y0: 20.14, h: 0.46, tone: "stone" },
      ...pilasters(crawford, [-11.85, -6.2, -2.31, 2.31, 6.2, 11.85], 7.15, 20.45)],
  },
  "way/544597176": {
    grid: 6.6, baseH: 1.1, bayWidth: 3.05,
    volumes: [
      flatOutline([[-890.51, 568.43], [-890.51, 576.19], [-887.5, 576.19], [-887.5, 608.13], [-890.46, 608.13],
        [-890.46, 615.95], [-869.35, 615.95], [-869.35, 607.51], [-872.36, 607.51], [-872.36, 600.2],
        [-871.12, 600.2], [-871.12, 583.8], [-872.36, 583.8], [-872.36, 576.21], [-869.77, 576.21],
        [-869.77, 568.43]], 17.3, [3.8, 16.69]),
      { u: [-877.0, -871.12], w: [583.8, 600.2], y0: 17.3, eave: 17.48, roof: "gable", ridge: 1.92, ridgeAlong: "u", roofColor: "slate", solidWall: "stone" },
      mechanical([-883.0, -878.0], [609.1, 614.85], 17.3, 19.7),
    ],
    doors: [sutherland],
    beams: entryPediment(sutherland),
    pavements: [apron(sutherland, 2.09, 10.8, 3.58, "terraceBrick")],
    featureWindows: [...baseWindows(sutherland, [-6.1, -3.27, 3.27, 6.1], 0.75, 2.08), centerSash(sutherland, 3.96, 2.3, 2.27), centerSash(sutherland, 7.52, 2.3, 2.15),
      centerSash(sutherland, 10.98, 2.3, 2.15), centerSash(sutherland, 14.4, 2.3, 2.15)],
    slabs: [deck(sutherland, -0.08, 2.1, 7.4, sutherland.y), stoneBase(sutherland, 16.1, 0.06, 3.69), ...lintel(sutherland),
      ...terraceEdges(sutherland, 4.56, 2.14, 3.64),
      { ...entranceRect(sutherland, -0.05, 0.48, 16.55), y0: 16.94, h: 0.49, tone: "stone" },
      ...pilasters(sutherland, [-7.8, -4.92, -1.64, 1.64, 4.92, 7.8], 4.2, 17.25)],
  },
};
