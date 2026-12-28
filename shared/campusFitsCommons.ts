import { HANK_PATIO, HANK_TABLES, LOWER_QUAD } from "./commonsGrounds";
import { brickPatio, cornice, fromDoor, join, pedimentedDoor, type PatioFit } from "./commonsHouseKit";
import type { FeatureWindow, FittedDoor, Massing, Portico, RoofTone, Slab, Volume } from "./buildingSpecs";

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

function houseApproach(
  door: FittedDoor, deckWidth: number, deckDepth: number, sidewalk: number, foot: number,
): Required<Pick<Massing, "doors" | "pavements" | "slabs" | "stairs">> {
  const path = entranceRect(door, deckDepth, sidewalk + 0.4, Math.min(deckWidth, 3.1));
  const deck = entranceRect(door, -0.08, deckDepth, deckWidth);
  const rise = door.y - foot;
  return {
    doors: [door],
    slabs: [{ ...deck, y0: door.y - 0.24, h: 0.24, tone: "stone", foundation: true, facadeGrade: true }],
    pavements: [{ tone: "paving", points: [
      [path.u[0], path.w[0]], [path.u[1], path.w[0]], [path.u[1], path.w[1]], [path.u[0], path.w[1]],
    ] }],
    stairs: rise < 0.25 ? [] : [{
      u: door.axis === "w" ? door.u : door.u + deckDepth * (door.flip ? -1 : 1),
      w: door.axis === "w" ? door.w + deckDepth * (door.flip ? -1 : 1) : door.w,
      axis: door.axis, flip: door.flip, width: Math.min(deckWidth - 0.3, rise > 1.5 ? 5 : 4.6),
      rise, y0: foot, light: true, rails: rise > 0.9, brickCheeks: rise > 1.5, slopedCheeks: rise > 1.5, tread: 0.32, landing: 0.5,
    }],
  };
}

function classicalDoor(u: number, w: number, y: number, axis?: "w", flip?: boolean): FittedDoor {
  return { u, w, y, axis, flip, width: 1.85, height: 2.7, glazed: true, storefront: "double" };
}

function columns(door: FittedDoor, width: number, depth: number, eave: number, ridge: number, count: number, base = door.y): Portico {
  return { u: door.u, w: door.w, axis: door.axis, flip: door.flip, width, depth, base, eave, ridge, columns: count, cornice: true,
    oculus: base === door.y ? "fan" : "round" };
}

function pilasters(door: FittedDoor, centers: number[], y0: number, top: number): Slab[] {
  return centers.map((offset) => {
    const shifted = door.axis === "w" ? { ...door, u: door.u + offset } : { ...door, w: door.w + offset };
    return { ...entranceRect(shifted, -0.08, 0.2, 0.8), y0, h: top - y0, tone: "commonsTrim" };
  });
}

function stoneBase(door: FittedDoor, width: number, low: number, top: number): Slab {
  return { ...entranceRect(door, -0.09, 0.04, width), y0: low, h: top - low, tone: "commonsTrim" };
}

function baseWindows(door: FittedDoor, offsets: number[], y: number, height: number): FeatureWindow[] {
  return offsets.map((offset) => centerSash(door.axis === "w" ? { ...door, u: door.u + offset } : { ...door, w: door.w + offset },
    y, 1.43, height));
}

function centerSash(door: FittedDoor, y: number, width: number, height: number, arch?: number): FeatureWindow {
  return { u: door.u, w: door.w, axis: door.axis, flip: door.flip, y, width, height, arch, columns: 2, profile: "sash", trimTone: "white" };
}

function mechanical(u: Point, w: Point, y0: number, eave: number): Volume {
  return { u, w, y0, eave, roof: "flat", roofColor: "membrane", solidWall: "stone" };
}

// Exterior corner stations use the plans and OSM grid. The site elevations are above each baked footprint datum.
// The East and West loggia roofs share a 17.9 m campus elevation at the Wyatt end.
const west = classicalDoor(-816.1, 375.44, 2.95);
const east = classicalDoor(-816.68, 498.72, 2.45);
const north = classicalDoor(-748.12, 385.4, 5.85, undefined, true);
const gillette = classicalDoor(-742.45, 512.8, 5.95, undefined, true);
const memorial = classicalDoor(-784.86, 533.8, 3.15, "w", true);
const hank = classicalDoor(-754.95, 638.35, 3.06, "w", true);
const stambaugh = classicalDoor(-807.7, 585.42, 0.36);
/** Stambaugh's second front, onto the brick patio on the upper quad. */
const STAMBAUGH_GARDEN = classicalDoor(-828.03, 585.42, 3.86, undefined, true);
const murray = classicalDoor(-833.39, 644.35, 0.32, "w", true);
const crawford = classicalDoor(-853.2, 551.84, 3.65, "w");
const sutherland = classicalDoor(-871.12, 592, 0.29);

const westApproach = houseApproach(west, 17.8, 5.05, 8.25, 1.93);
const eastApproach = houseApproach(east, 17.8, 5.05, 8.15, 1.26);
const northApproach = houseApproach(north, 16.9, 4.4, 7.5, 5.28);
const memorialApproach = houseApproach(memorial, 18.55, 4.4, 8.2, 2.36);
const murrayApproach = houseApproach(murray, 8.2, 2.4, 8.2, 0.15);
const crawfordApproach = houseApproach(crawford, 7.5, 2.25, 5.55, 2.93);
const sutherlandApproach = houseApproach(sutherland, 7.4, 2.1, 6, 0.06);
const stambaughApproach = houseApproach(stambaugh, 9, 1.6, 4.4, 0.2);

/** Sill of Gillette's door at its east end, by the drive circle. */
const GILLETTE_EAST = 0.24;
// Gillette's front door is a storey above the garden in front of it. A stair bridge between brick piers climbs from the lawn, crosses the
// lower walk and lands on the porch.
const BRIDGE = { half: 2.05, porch: 3.55, near: 11.6, clear: 10.3, lawn: 4.22 };
function gilletteBridge(): Partial<Massing> {
  const d = gillette, y = d.y, part = (out: Point, side: Point): Pick<Slab, "u" | "w"> => {
    const a = fromDoor(d, out[0], side[0]), b = fromDoor(d, out[1], side[1]);
    return { u: [Math.min(a[0], b[0]), Math.max(a[0], b[0])], w: [Math.min(a[1], b[1]), Math.max(a[1], b[1])] };
  };
  const rise = (y - BRIDGE.lawn) / 2, mid = BRIDGE.lawn + rise;
  const flight = (out: number, y0: number, landing: number): NonNullable<Massing["stairs"]>[number] => ({
    u: fromDoor(d, out, 0)[0], w: d.w, flip: true, width: 3.7, minW: 3.7, y0, rise, risers: 5, tread: 0.36, landing, tone: "commonsWalk", rails: true,
    brickCheeks: true, slopedCheeks: true, cheekWidth: 0.4, cheekHeight: 0.34, cheekTone: "commonsBrick" });
  const pier = (out: number, side: number, size: number, y0: number, top: number): Slab[] => [
    { ...part([out - size / 2, out + size / 2], [side - size / 2, side + size / 2]), y0, h: top - y0, tone: "commonsBrick" },
    { ...part([out - size / 2 - 0.08, out + size / 2 + 0.08], [side - size / 2 - 0.08, side + size / 2 + 0.08]), y0: top, h: 0.17, tone: "commonsTrim" }];
  return {
    doors: [d],
    slabs: [
      { ...part([-0.08, BRIDGE.porch], [-9.55, 9.55]), y0: y - 0.24, h: 0.24, tone: "stone", foundation: true, facadeGrade: true },
      // The span over the lower walk, then the solid abutment.
      { ...part([BRIDGE.porch - 0.05, BRIDGE.clear], [-BRIDGE.half, BRIDGE.half]), y0: y - 0.34, h: 0.34, tone: "commonsWalk", facadeGrade: true },
      { ...part([BRIDGE.clear, BRIDGE.near], [-BRIDGE.half, BRIDGE.half]), y0: y - 0.34, h: 0.34, tone: "commonsWalk", foundation: true, facadeGrade: true },
      ...[-1, 1].flatMap((side): Slab[] => [
        { ...part([BRIDGE.porch, BRIDGE.near], [side * BRIDGE.half - 0.16, side * BRIDGE.half + 0.16]), y0: y - 0.42, h: 0.62, tone: "commonsBrick" },
        { ...part([BRIDGE.porch, BRIDGE.near], [side * BRIDGE.half - 0.2, side * BRIDGE.half + 0.2]), y0: y + 0.2, h: 0.09, tone: "commonsTrim" },
        ...pier(BRIDGE.near, side * (BRIDGE.half + 0.12), 0.72, y - 1.6, y + 1.15), ...pier(BRIDGE.porch + 0.35, side * (BRIDGE.half + 0.12), 0.72, y - 0.4, y + 1.15),
        ...pier(16.75, side * (BRIDGE.half + 0.45), 1.05, BRIDGE.lawn - 1, BRIDGE.lawn + 1.2),
      ]),
    ],
    fences: [-1, 1].map((side) => ({ points: [BRIDGE.porch + 0.8, BRIDGE.near - 0.4].map((out) => fromDoor(d, out, side * BRIDGE.half)), height: 0.78, pitch: 0.14, y: y + 0.29 })),
    stairs: [flight(BRIDGE.near - 0.02, mid, 0.6), flight(BRIDGE.near + 2.02, BRIDGE.lawn, 1.8)],
  };
}

const patio = (fit: Omit<PatioFit, "gap">): Partial<Massing> => brickPatio({ ...fit, gap: 3 });
const surround = (door: FittedDoor): Partial<Massing> => pedimentedDoor(door);

/** Pale entablature over the pilastered centre of a front: deep frieze, cornice and the blocks along the parapet. */
function entablature(door: FittedDoor, width: number, top: number): Slab[] {
  const course = (out: number, side: number, y0: number, h: number): Slab => ({ ...entranceRect(door, -0.08, out, width + side), y0, h, tone: "commonsTrim" });
  const blocks = Array.from({ length: 6 }, (_, i): Slab => {
    const offset = (i / 5 - 0.5) * (width - 1);
    const shifted = door.axis === "w" ? { ...door, u: door.u + offset } : { ...door, w: door.w + offset };
    return { ...entranceRect(shifted, -0.3, 0.12, 1), y0: top - 0.05, h: 0.4, tone: "commonsTrim" };
  });
  return [course(0.26, 0.1, top - 1.35, 0.95), course(0.56, 0.7, top - 0.42, 0.24), ...blocks];
}

/** Arched doors in Hank Ingram's stone storey, one each side of the main entrance. */
const HANK_ARCHES = [-9.3, 9.3].map((side): FittedDoor => ({ u: hank.u + side, w: 639.1, y: hank.y, axis: "w", flip: true, width: 1.7, height: 2.75, arch: 0.6, glazed: true, paint: "black" }));

/** A plain second way out: a door with a stone stoop, and a walk to the path outside it. walk is the length of that walk. */
function sideDoor(door: FittedDoor, walk: number, ground: number): Partial<Massing> {
  const path = entranceRect(door, 1.3, walk, 2), stoop = entranceRect(door, -0.08, 1.4, door.width + 1.1), rise = door.y - ground;
  return {
    doors: [door],
    slabs: [{ ...stoop, y0: door.y - 0.2, h: 0.2, tone: "stone", foundation: true, facadeGrade: true },
      { ...entranceRect(door, -0.04, 1.1, door.width + 1), y0: door.y + (door.height + 0.22), h: 0.16, tone: "commonsTrim" }],
    pavements: [{ tone: "commonsWalk", points: [[path.u[0], path.w[0]], [path.u[1], path.w[0]], [path.u[1], path.w[1]], [path.u[0], path.w[1]]] }],
    stairs: rise < 0.3 ? [] : [{ ...fromStoop(door, 1.38), axis: door.axis, flip: door.flip, width: 2.2, minW: 2.2, rise, y0: ground, light: true, tread: 0.32, landing: 0.1, risers: Math.max(2, Math.ceil(rise / 0.17)) }],
  };
}
const fromStoop = (door: FittedDoor, out: number): { u: number; w: number } => { const [u, w] = fromDoor(door, out, 0); return { u, w }; };
const backDoor = (u: number, w: number, y: number, axis?: "w", flip?: boolean): FittedDoor => ({ u, w, y, axis, flip, width: 1.7, height: 2.4, glazed: true, storefront: "double" });
/** One flush metal leaf at the foot of a stair, in place of the glazed pair. */
const stairDoor = (u: number, w: number, y: number, flip?: boolean): FittedDoor => ({ u, w, y, axis: "w", flip, width: 1.1, height: 2.2, buttrick: "metal", paint: "cream" });

// Sutherland's stairs open through its end walls, a storey apart (floor plans): floor 1 at the west end, floor 2, 3.63 m higher, at the east
// end. The west sill clears the baked ground there, so it stands 0.7 m above floor 1.
const SUTHERLAND_WEST = stairDoor(-879.87, 568.43, 1, true);
const SUTHERLAND_EAST = stairDoor(-878.7, 615.95, 3.92);

const HOUSES: Readonly<Record<string, Massing>> = {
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
    ...join(westApproach, surround(west), sideDoor(backDoor(-829.72, 380.4, 1.56, undefined, true), 8.4, 1.41), patio({ door: west, start: 5.04, width: 11.4, straight: 4.6, depth: 8.2 })),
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
    ...join(northApproach, surround(north), patio({ door: north, start: 4.39, width: 13, straight: 4.3, depth: 7 })),
    porticos: [columns(north, 16.25, 3.85, 17.95, 1.65, 6)],
  },
  "way/370613542": {
    grid: 6.1, baseH: 1.0, bayWidth: 3.02,
    volumes: [
      flatOutline([[-816.68, 470.34], [-829.74, 470.34], [-829.74, 475.05], [-833.95, 475.05], [-833.95, 482.61],
        [-830.26, 482.61], [-830.26, 516.07], [-832.85, 516.07], [-832.85, 523.26], [-828.95, 523.26],
        [-828.95, 526.81], [-817.24, 526.81], [-817.24, 523.44], [-813.34, 523.44], [-813.34, 515.87],
        [-816.68, 515.87], [-816.68, 482.77], [-813.42, 482.77], [-813.42, 474.62], [-816.68, 474.62]],
        12.4, [2.4, 11.8], "gravel"),
      { u: [-830.0, -816.87], w: [482.74, 515.92], y0: 12.4, eave: 12.47, roof: "flat", solidWall: "brick", roofColor: "slate" },
      mechanical([-827.1, -822.2], [511, 517], 12.4, 13.1),
    ],
    ...join(eastApproach, surround(east), sideDoor(backDoor(-830.26, 497.6, 1.98, undefined, true), 3.8, 1.84), patio({ door: east, start: 5.04, width: 11.2, straight: 4.7, depth: 8.3 })),
    porticos: [columns(east, 17.45, 4.65, 12.55, 1.85, 6)],
    loggias: [{ points: [[-822.95, 470.55], [-822.95, 467.6], [-823.75, 464.85], [-825.3, 462.5],
      [-827.6, 460.7], [-830.5, 459.35], [-833.75, 458.75], [-837.35, 458.65], [-841.28, 458.65]], width: 3.5, roofY: 6.38, rails: true }],
  },
  // Gillette's two projecting end wings frame the central raised porch.
  "way/422234455": {
    grid: 7.2, baseH: 2.6, bayWidth: 3.18,
    volumes: [
      flatOutline([[-727.51, 488.25], [-729.31, 488.25], [-729.31, 483.58], [-743.18, 483.58], [-743.18, 488.13],
        [-745.76, 488.13], [-745.76, 498.29], [-742.45, 498.29], [-742.45, 527.38], [-745.09, 527.38],
        [-745.09, 537.71], [-742.11, 537.71], [-742.11, 541.49], [-729.16, 541.49], [-729.16, 539.55],
        [-726.14, 539.55], [-726.14, 527.75], [-729.39, 527.75], [-729.39, 498.16], [-727.51, 498.16]],
        18.4, [4.8, 17.7], "gravel"),
      mechanical([-740.1, -735.8], [529.2, 535.7], 18.4, 20.5),
      mechanical([-738.5, -735.4], [493.6, 498.1], 18.4, 19.65),
    ],
    ...join(gilletteBridge(), surround(gillette), sideDoor(backDoor(-735.6, 541.49, GILLETTE_EAST, "w"), 4.6, GILLETTE_EAST - 0.17)),
    porticos: [columns(gillette, 18.8, 3.4, 17.6, 1.65, 6)],
  },
  "way/422239142": {
    grid: 6.0, baseH: 1.0, bayWidth: 2.98,
    volumes: [
      { u: [-803.54, -765.95], w: [533.8, 549], eave: 14.15, roof: "flat", roofColor: "gravel", bands: [2.8, 13.6] },
      mechanical([-785.1, -776.6], [542.6, 546.2], 14.15, 15.25),
    ],
    ...join(memorialApproach, surround(memorial), sideDoor(backDoor(-784.86, 549, 1.05, "w"), 7.6, 0.88), patio({ door: memorial, start: 4.39, width: 18.4, straight: 5, depth: 9 })),
    porticos: [columns(memorial, 18.15, 3.65, 13.8, 1.8, 6)],
  },
  // Hank Ingram's setback upper storey runs between the two pedimented end bays.
  "way/544597172": {
    grid: 7.3, baseH: 2.5, bayWidth: 2.92,
    volumes: hankStoreys([[-789.48, 639.04], [-789.48, 653.66], [-785.39, 653.66], [-785.39, 657.79],
        [-771.39, 657.79], [-771.39, 653.92], [-737.79, 653.92], [-737.79, 657.71], [-726.04, 657.71],
        [-726.04, 653.68], [-721.45, 653.68], [-721.45, 639.27], [-725.3, 639.27], [-725.3, 634.36],
        [-739.79, 634.36], [-739.79, 639.1], [-748.8, 639.1], [-748.8, 638.35], [-761.1, 638.35],
        [-761.1, 639.1], [-771.43, 639.1], [-771.43, 633.99], [-785.12, 633.99], [-785.12, 639.04]], [
      { u: [-784.5, -726.5], w: [640.48, 652.86], y0: 19.8, eave: 23.8, roof: "flat", roofColor: "membrane", bands: [23.45] },
      { u: [-784.95, -771.58], w: [634.0, 640.0], y0: 19.8, eave: 20.75, roof: "gable", ridge: 1.65, roofColor: "slate", solidWall: "brick" },
      { u: [-739.60, -725.49], w: [634.4, 640.0], y0: 19.8, eave: 20.75, roof: "gable", ridge: 1.65, roofColor: "slate", solidWall: "brick" },
      mechanical([-760.7, -751.0], [645.0, 648.6], 23.8, 24.65),
    ]),
    ...join({ doors: [hank, ...HANK_ARCHES], slabs: [{ ...entranceRect(hank, -0.08, 0.5, 3), y0: HANK_PATIO - 0.2, h: 0.32, tone: "commonsTrim", facadeGrade: true }] }, surround(hank), sideDoor(backDoor(-754.95, 653.92, 3.6, "w"), 2.2, 3.45), LOWER_QUAD, {
      slabs: [
        ...pilasters({ ...hank, u: -778.27, w: 633.99 }, [-6.35, -2.2, 2.2, 6.35], 6.95, 19.0),
        ...pilasters({ ...hank, u: -732.55, w: 634.36 }, [-6.68, -2.25, 2.25, 6.68], 6.95, 19.0),
      ],
    }),
    // Three-part windows stacked over the door.
    featureWindows: [...baseWindows(hank, [-4.35, 4.35], 3.5, 2.1), ...[7.75, 10.96, 14.17, 17.0].map((y): FeatureWindow => ({ ...centerSash(hank, y, 4.3, y > 16 ? 1.7 : 1.95), trimTone: "white" }))],
    umbrellas: HANK_TABLES.map(([u, w]) => ({ u, w })), umbrellaY: HANK_PATIO, umbrellaTone: "commonsRed",
    patioTables: HANK_TABLES.map(([u, w]) => ({ u, w, y: HANK_PATIO, tone: "iron" as const })),
  },
  "way/544597173": {
    grid: 6.2, baseH: 2.7, bayWidth: 3.12,
    volumes: [
      flatOutline([[-813.58, 574.38], [-813.58, 569.54], [-810.39, 569.54], [-810.39, 561.94],
        [-830.91, 561.94], [-830.91, 569.34], [-828.03, 569.34], [-828.03, 602.32], [-831.14, 602.32],
        [-831.14, 609.82], [-809.59, 609.82], [-809.59, 601.19], [-812.18, 601.19],
        [-812.18, 596.45], [-813.58, 596.45]], 17.65, [4.1, 17.02]),
      // The stone ground storey stands forward and carries the columns.
      { u: [-813.7, -807.7], w: [574.5, 596.34], eave: 5.54, roof: "flat", solidWall: "stone", roofColor: "membrane", bands: [] },
      mechanical([-825.7, -821.0], [588, 595], 17.65, 18.68),
    ],
    ...join(stambaughApproach, surround(stambaugh), { doors: [STAMBAUGH_GARDEN], slabs: [{ ...entranceRect(STAMBAUGH_GARDEN, 0.6, 1.05, 3), y0: STAMBAUGH_GARDEN.y - 0.45, h: 0.3, tone: "commonsTrim", facadeGrade: true }, { ...entranceRect(STAMBAUGH_GARDEN, -0.08, 0.6, 3), y0: STAMBAUGH_GARDEN.y - 0.3, h: 0.3, tone: "commonsTrim", facadeGrade: true }] }, surround(STAMBAUGH_GARDEN), patio({ door: STAMBAUGH_GARDEN, start: 0.12, width: 9.4, straight: 7.5, depth: 10.6 })),
    featureWindows: [...baseWindows(stambaugh, [-8.4, -5.1, 5.1, 8.4], 1.3, 2.1)],
    porticos: [{ ...columns({ ...stambaugh, u: -813.58 }, 22.1, 5.85, 18.5, 2.55, 6, 6.1), roofColor: "slateBlue" }],
  },
  "way/544597174": {
    grid: 7.9, baseH: 1.1, bayWidth: 3.0,
    volumes: [
      flatOutline([[-856.02, 645.22], [-846.3, 645.22], [-846.3, 644.35], [-820.48, 644.35], [-820.48, 645.22],
        [-810.78, 645.22], [-810.78, 661.08], [-820.0, 661.08], [-820.0, 662.25], [-847.0, 662.25],
        [-847.0, 661.08], [-856.02, 661.08]], 17.45, [3.4, 16.85]),
      mechanical([-854.6, -848.7], [650.5, 656.3], 17.45, 19.4),
    ],
    ...join(murrayApproach, surround(murray), sideDoor(backDoor(-833.39, 662.25, 0.45, "w"), 8.2, 0.28), patio({ door: murray, start: 2.39, width: 11, straight: 7.1, depth: 10 }), { slabs: [
      stoneBase(murray, 26, 0.11, 3.87), ...pilasters(murray, [-12.55, -10.04, -4.30, 4.30, 10.04, 12.55], 3.8, 16.3), ...entablature(murray, 26, 17.45)] }),
    featureWindows: [...baseWindows(murray, [-5.89, -3.02, 3.02, 5.89], 0.8, 2.04), centerSash(murray, 4.2, 3.25, 12.03)],
  },
  "way/544597175": {
    grid: 6.1, baseH: 2.9, bayWidth: 3.03,
    volumes: [
      flatOutline([[-876.1, 536.0], [-865.5, 536.0], [-865.5, 534.55], [-841.0, 534.55], [-841.0, 535.97],
        [-830.27, 535.97], [-830.27, 550.13], [-840.95, 550.13], [-840.95, 551.84], [-865.35, 551.84],
        [-865.35, 550.15], [-876.1, 550.15]], 20.5, [5.8, 19.85], "slate"),
      mechanical([-875.9, -870.85], [541.15, 546.35], 20.5, 23.15),
    ],
    ...join(crawfordApproach, surround(crawford), sideDoor(backDoor(-853.2, 534.55, 1.55, "w", true), 4.4, 1.38), patio({ door: crawford, start: 2.24, width: 11, straight: 4.6, depth: 7.8 }), { slabs: [
      stoneBase(crawford, 24.4, 2.7, 7.35), ...pilasters(crawford, [-11.85, -7.6, -3.00, 3.10, 7.7, 11.85], 7.25, 19.4), ...entablature(crawford, 24.4, 20.5)] }),
    featureWindows: [
      ...baseWindows(crawford, [-9.1, -6.13, 6.13, 9.1], 4.23, 1.98),
      ...[7.8, 11.16, 14.53, 17.9].map((y) => centerSash(crawford, y, 2.12, 1.92)),
    ],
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
    ...join(sutherlandApproach, surround(sutherland), sideDoor(SUTHERLAND_WEST, 2.2, 0.85), sideDoor(SUTHERLAND_EAST, 3.2, 3.7), patio({ door: sutherland, start: 2.09, width: 9.6, straight: 2.8, depth: 6.9 }), { slabs: [
      stoneBase(sutherland, 16.3, 0.06, 3.69), ...pilasters(sutherland, [-7.8, -4.92, -1.64, 1.64, 4.92, 7.8], 3.65, 16.4), { ...entranceRect(sutherland, -0.08, 0.27, 16.4), y0: 16.3, h: 1, tone: "commonsTrim" }] }),
    featureWindows: [...baseWindows(sutherland, [-6.1, -3.27, 3.27, 6.1], 0.75, 2.08), centerSash(sutherland, 3.96, 2.3, 2.27), centerSash(sutherland, 7.52, 2.3, 2.15),
      centerSash(sutherland, 10.98, 2.3, 2.15), centerSash(sutherland, 14.4, 2.3, 2.15)],
  },
};

/** Hank Ingram's two pale stone storeys under four of brick, then the parts on its roof. */
function hankStoreys(outline: Point[], upper: Volume[]): Volume[] {
  const brick = flatOutline(outline, 19.8, [19.1]);
  return [{ ...brick, y0: 6.95, floors: 4 }, { ...brick, eave: 6.95, floors: 2, facade: "stone_commons", bands: [6.6] }, ...upper];
}

/** Every house carries the same pale cornice under its brick parapet, thicker porch columns, and pale trim. */
function dressed(house: Massing): Massing {
  const main = house.volumes[0]!;
  return { ...house, slabs: [...(house.slabs ?? []), ...cornice(main)], porticos: house.porticos?.map((p) => ({ columnScale: 1.25, roofColor: "verdigris" as const, ...p })) };
}

export const CAMPUS_FITS_COMMONS: Readonly<Partial<Record<string, Massing>>> =
  Object.fromEntries(Object.entries(HOUSES).map(([id, house]) => [id, dressed(house)]));
