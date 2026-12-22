import type { FeatureWindow, FittedDoor, Massing, Slab, Volume } from "./buildingSpecs";

function bays(first: number, pitch: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => first + i * pitch);
}

function mallWindows(
  stations: readonly number[], wall: number, y: number, width: number, height: number, flip = false, arch?: number,
): FeatureWindow[] {
  return stations.map((u) => ({ u, w: wall, y, width, height, axis: "w", flip, arch, profile: "sash", columns: 1 }));
}

function mallPortico(
  u: number, w: number, base: number, width: number, depth: number, eave: number, columns: number, ridge: number,
  tread: number, foot: number, join: number, flip = false,
): Required<Pick<Massing, "doors" | "porticos" | "pavements" | "slabs" | "stairs">> {
  const door: FittedDoor = { u, w, y: base, axis: "w", flip, width: 1.88, height: 2.85, glazed: true };
  const edge = w + (flip ? -depth : depth);
  const span: [number, number] = [u - width / 2, u + width / 2];
  return {
    doors: [door],
    porticos: [{ u, w, base, axis: "w", flip, width, depth, eave, ridge, columns, cornice: true, roofColor: "slate" }],
    slabs: [{ u: span, w: flip ? [edge, w + 0.03] : [w - 0.03, edge], y0: base - 0.25, h: 0.25,
      tone: "stone", foundation: true, facadeGrade: true }],
    stairs: [{ u, w: edge, axis: "w", flip, width: Math.min(width - 0.35, 5.9), y0: foot, rise: base - foot,
      tread, light: true, cheekHeight: 0.22, cheekWidth: 0.25, rails: base - foot > 0.95 }],
    pavements: [{
      tone: "patio",
      points: [[u - 2.95, edge], [u + 2.95, edge], [u + 2.95, join], [u - 2.95, join]],
    }],
  };
}

const PAYNE_FACE = 453.96;
const PAYNE_CENTER = -607.56;
const PAYNE_BAYS = bays(-611.19, 1.82, 5);
const PAYNE_DOOR: FittedDoor = { u: PAYNE_CENTER, w: PAYNE_FACE, y: 2.57,
  axis: "w", flip: true, width: 1.62, height: 2.65, glazed: true };
const LINK_WEST = 520.52;
const LINK_U: [number, number] = [-559.19, -543.37];
const LINK_EAST = 536.98;
const LINK_DOOR: FittedDoor = { u: -546.12, w: LINK_WEST, y: 0.02, axis: "w", flip: true,
  width: 1.86, height: 2.62, glazed: true };

const HOBBS_OUTLINE: [number, number][] = [
  [-697.49, 506.45], [-697.49, 507.41], [-704.52, 507.41], [-704.52, 506.51], [-711.87, 506.56],
  [-711.87, 510.13], [-712.9, 510.13], [-712.9, 518.39], [-711.8, 518.39], [-711.8, 524.55],
  [-713.0, 524.55], [-713.0, 533.27], [-711.75, 533.27], [-711.75, 539.57], [-712.85, 539.57],
  [-712.85, 547.99], [-711.98, 547.99], [-711.98, 551.85], [-704.13, 551.85], [-704.13, 550.99],
  [-697.39, 550.99], [-697.39, 551.85], [-690.06, 551.85], [-690.06, 547.97], [-688.68, 547.97],
  [-688.68, 539.4], [-690.27, 539.4], [-690.27, 532.91], [-688.49, 532.91], [-688.49, 524.45],
  [-689.96, 524.45], [-689.96, 518.49], [-688.79, 518.49], [-688.79, 509.76], [-690.3, 509.76],
  [-690.3, 506.5],
];
const HOBBS_LAWN_BAYS: [number, number, number][] = [
  [-688.79, 514.125, 7.77], [-689.96, 521.47, 5.13], [-688.49, 528.68, 7.54],
  [-690.27, 536.15, 5.63], [-688.68, 543.69, 7.7],
];
const HOBBS_ENTRY = -689.96;
const HOBBS_DOOR: FittedDoor = { u: HOBBS_ENTRY, w: 521.47, y: 0.42, width: 1.65, height: 2.7, glazed: true };
const LIBRARY = mallPortico(-603.1, 386.37, 4.53, 14.1, 2.45, 13.9, 6, 2.4, 0.26, 3.06, 393.2);
const JESUP = mallPortico(-710.93, 462.55, 2.25, 14.2, 2.88, 11.39, 6, 0, 0.3, 1.76, 452.6, true);
const COHEN = mallPortico(-703.1, 391.33, 3.91, 13.25, 3.42, 12.59, 4, 0, 0.27, 2.99, 403.5);
const DEAN = mallPortico(-704.3, 619.27, 0.52, 5.85, 2.9, 4.58, 4, 0, 0.29, -0.65, 611.4, true);
const ADMINISTRATION = mallPortico(-651.43, 395.49, 4.26, 24.1, 3.33, 12.26, 8, 0, 0.26, 2.62, 404.1);

function roofPlant(u: [number, number], w: [number, number], y0: number, eave: number): Volume {
  return { u, w, y0, eave, roof: "flat", roofColor: "membrane", solidWall: "stone" };
}

export const CAMPUS_FITS_SOUTH: Readonly<Partial<Record<string, Massing>>> = {
  // Peabody Library: the mall portico is open under the pediment.
  "way/544597178": {
    grid: 4.8, baseH: 2.2, bayWidth: 3.62,
    volumes: [
      { u: [-621.8, -583.9], w: [365.7, 386.37], eave: 13.3, roof: "flat", roofColor: "slate", bands: [3.6, 8.8, 12.94] },
      roofPlant([-610.6, -596.1], [374.3, 383.5], 13.3, 14.25),
    ],
    ...LIBRARY,
    featureWindows: [
      ...mallWindows([-618.18, -614.65, -611.11, -607.59, -598.61, -594.96, -591.42, -587.9],
        386.37, 4.68, 1.9, 3.71, false, 0.96),
      ...mallWindows(bays(-618.18, 3.48, 10), 386.37, 9.21, 1.55, 2.83),
    ],
  },
  // Peabody Administration, known as 230 Appleton Place in campus materials.
  "way/544597177": {
    grid: 5.8, baseH: 2.65, bayWidth: 3.47,
    volumes: [
      { u: [-672.4, -629.98], w: [380.38, 395.49], eave: 12.9, roof: "flat", roofColor: "membrane", bands: [3.93, 8.1, 12.49] },
      roofPlant([-660.9, -642.2], [393.4, 395.46], 12.9, 13.2),
    ],
    ...ADMINISTRATION,
    featureWindows: [
      ...mallWindows(bays(-670.12, 3.4, 12), 395.49, 8.56, 1.52, 2.49),
      ...mallWindows([-661.19, -657.94, -654.68, -648.17, -644.91, -641.66], 395.49, 4.45, 1.63, 2.79),
    ],
  },
  // Cohen's low, flat entablature and four columns sit in front of tall gallery windows.
  "way/486160405": {
    grid: 5.7, baseH: 2.2, baseTone: "stone",
    volumes: [
      { u: [-718.49, -688.05], w: [363.39, 391.33], eave: 12.8, roof: "hip", ridge: 2.1, roofColor: "slate",
        outline: [[-718.49, 363.39], [-688.12, 363.39], [-687.9, 371.27], [-687.9, 391.33], [-718.49, 391.33]],
        bands: [3.72, 12.35] },
    ],
    ...COHEN,
    featureWindows: mallWindows([-714.62, -711.13, -695.11, -691.6], 391.33, 4.1, 2.2, 5.9),
  },
  // Jesup's classical two-storey front and recessed rear connection to Hobbs.
  "way/544597181": {
    grid: 4.9, baseH: 1.2, bayWidth: 3.4,
    volumes: [
      { u: [-726.6, -695.15], w: [462.55, 479.48], eave: 12.28, roof: "hip", ridge: 3.62, ridgeAlong: "u",
        roofColor: "slate", bands: [11.25, 11.67, 12.05] },
      { u: [-721.59, -700.26], w: [459.59, 462.55], y0: 11.37, eave: 12.3, roof: "flat", roofColor: "slate", bands: [11.65, 12.05] },
      { u: [-717.67, -704.1], w: [479.47, 484.8], eave: 10.1, roof: "flat", roofColor: "slate" },
      { u: [-715.93, -706.65], w: [484.8, 492.6], eave: 15.15, roof: "flat", roofColor: "slate" },
      roofPlant([-714.8, -708.03], [488.05, 492.0], 15.15, 16.3),
    ],
    ...JESUP,
    featureWindows: [
      ...mallWindows([-724.16, -716.7, -712.86, -709.02, -705.18, -697.35], 462.55, 7.06, 1.47, 2.72, true),
      ...mallWindows([-724.16, -715.2, -706.66, -697.35], 462.55, 2.3, 1.73, 3.51, true, 0.82),
    ],
    slabs: [
      ...JESUP.slabs,
      ...[-720.46, -701.39].map((u): Slab => ({
        u: [u - 1.13, u + 1.13], w: [459.57, 462.54], y0: 1.9, h: 9.47, tone: "brick",
      })),
    ],
  },
  // Hobbs has blind upper panels, a recessed glazed base and a predominantly flat roof.
  "way/544597182": {
    grid: 6.1, baseH: 0,
    volumes: [
      { u: [-713, -688.49], w: [506.45, 551.85], outline: HOBBS_OUTLINE, eave: 16.45, roof: "flat", roofColor: "gravel", bands: [3.38, 16.18] },
      roofPlant([-700.05, -694.12], [525.4, 534.15], 16.45, 19.4),
      roofPlant([-707.36, -703.77], [535.8, 541.35], 16.45, 17.42),
    ],
    doors: [HOBBS_DOOR],
    featureWindows: HOBBS_LAWN_BAYS.flatMap(([u, w, width], i): FeatureWindow[] => {
      const pane = { u, w, y: 0.8, width, height: 2.55, columns: 3, depth: 0.07, profile: "sash" as const };
      return i === 1 ? [-1.74, 1.74].map((offset) => ({ ...pane, w: w + offset, width: 1.37, columns: 1 })) : [pane];
    }),
    slabs: [{
      u: [HOBBS_ENTRY - 0.025, HOBBS_ENTRY + 1.7], w: [519.9, 523.04],
      y0: HOBBS_DOOR.y - 0.2, h: 0.2, tone: "patio", facadeGrade: true, foundation: true,
    }],
    pavements: [{ tone: "patio", points: [[-688.28, 519.91], [-675.2, 519.91], [-675.2, 523.03], [-688.28, 523.03]] }],
  },
  // Hill Center adjoins Commons Center. Its broad roof and low service-height wing read as a single block from 18th Avenue.
  "way/370608815": {
    grid: 7.7, bayWidth: 5.45, baseH: 1.65,
    volumes: [
      { u: [-656.92, -613.23], w: [638.16, 675.8], eave: 11.27, roof: "flat", roofColor: "slate",
        plainBase: 2.5, bands: [3.45, 10.91] },
      roofPlant([-621.1, -613.4], [653, 664.15], 11.27, 12.4),
    ],
  },
  // The Dean's Residence faces the quad with a two-storey hip and a small porch balcony.
  "way/544597170": {
    grid: 6.1, baseH: 0.65, bayWidth: 3.8,
    volumes: [
      { u: [-711.04, -697.25], w: [619.27, 635.68], eave: 8.66, roof: "hip", ridge: 2.54,
        ridgeAlong: "w", roofColor: "slate", bands: [8.34] },
      { u: [-716.55, -702.0], w: [635.68, 647.09], eave: 5.3, roof: "hip", ridge: 1.4, roofColor: "slate" },
      { u: [-702.0, -694.97], w: [624.27, 636.16], eave: 7.25, roof: "hip", ridge: 1.65, roofColor: "slate" },
      roofPlant([-707.1, -701.52], [626.47, 629.14], 10.68, 12.1),
      { u: [-710.45, -709.33], w: [626.4, 627.84], y0: 7.68, eave: 11.42, roof: "flat", roofColor: "membrane", solidWall: "brick" },
    ],
    ...DEAN,
    doors: DEAN.doors.map(door => ({ ...door, glazed: false, height: 3.24 })),
    porticos: DEAN.porticos.map(portico => ({ ...portico, columnScale: 0.61 })),
    stairs: DEAN.stairs.map(stair => ({ ...stair, landing: 0.6, width: 3.85, brickCheeks: true,
      slopedCheeks: true, cheekTone: "stone", cheekHeight: 0.16, rails: false })),
    fences: [-707.24, -701.38].map(u => ({ points: [[u, 616.45], [u, 619.26]], height: 0.76, pitch: 0.29, y: 4.76, tone: "white" })),
    featureWindows: [
      ...mallWindows([-708.54, -700.06], 619.1, 1.28, 2.42, 2.88, true),
      ...mallWindows([-708.54, -700.06], 619.1, 5.26, 2.42, 2.78, true),
      { u: -704.3, w: 619.27, y: 5.62, width: 1.52, height: 1.64, axis: "w", flip: true, round: true },
    ],
    slabs: [
      ...DEAN.slabs,
      ...[-708.54, -700.06].map((u): Slab => ({
        u: [u - 1.46, u + 1.46], w: [619.12, 619.29], y0: 0.5, h: 7.78, tone: "stone",
      })),
      { u: [-707.39, -701.23], w: [616.3, 619.25], y0: 4.57, h: 0.19, tone: "stone" },
      { u: [-707.39, -701.23], w: [616.39, 616.56], y0: 5.38, h: 0.14, tone: "stone" },
      ...bays(-707.18, 0.337, 18).map((u): Slab => ({
        u: [u - 0.045, u + 0.045], w: [616.42, 616.53], y0: 4.76, h: 0.63, tone: "stone",
      })),
    ],
  },

  // Payne's mall entrance sits between planar pilasters below a continuous limestone band.
  "way/370608831": {
    grid: 4.5, baseH: 0.8, bayWidth: 2.9,
    volumes: [
      { u: [-627.79, -588.26], w: [457.1, 475.74], eave: 13.1, roof: "flat", roofColor: "membrane",
        outline: [[-627.79, 457.1], [-612.27, 457.1], [-612.27, PAYNE_FACE], [-602.85, PAYNE_FACE],
          [-602.85, 457.81], [-588.26, 457.81], [-588.27, 475.75], [-627.79, 475.73]], bands: [1.1, 12.42, 12.9] },
      roofPlant([-612.21, -607.1], [466.25, 470.05], 13.1, 14.4),
    ],
    doors: [PAYNE_DOOR],
    featureWindows: [
      ...mallWindows(PAYNE_BAYS.filter((_, i) => i !== 2), PAYNE_FACE, 2.95, 1.09, 2.36, true),
      ...mallWindows(PAYNE_BAYS, PAYNE_FACE, 6.36, 1.16, 2.37, true),
      ...mallWindows(PAYNE_BAYS, PAYNE_FACE, 10.03, 1.03, 2.03, true),
    ],
    slabs: [
      { u: [PAYNE_CENTER - 1.1, PAYNE_CENTER + 1.1], w: [452.61, PAYNE_FACE + 0.02], y0: 2.37, h: 0.2,
        tone: "stone", facadeGrade: true, foundation: true },
      { u: [-612.32, -602.8], w: [453.67, PAYNE_FACE - 0.005], y0: 8.99, h: 0.81, tone: "stone" },
      ...bays(-612.1, 1.82, 6).map((u): Slab => ({
        u: [u - 0.22, u + 0.22], w: [453.75, PAYNE_FACE - 0.004], y0: 2.57, h: 6.42, tone: "stone",
      })),
    ],
    ramps: [{ u: [PAYNE_CENTER - 1.08, PAYNE_CENTER + 1.08], w: [450.0, 452.63], y: [2.21, 2.57],
      axis: "w", tone: "patio", foundation: true, rails: true }],
  },
  // Mayborn and its contemporary glazed link to 6 Magnolia Circle.
  "way/370608830": {
    grid: 5.5, baseH: 0.65, bayWidth: 3.42,
    volumes: [
      { u: [-599.22, -558.98], w: [496.43, 537.68], eave: 12.13, roof: "flat", roofColor: "membrane",
        outline: [[-599.13, 496.43], [-599.22, 506.12], [-596.6, 506.15], [-596.83, 529.88],
          [-591.66, 535.49], [-567.25, 535.18], [-567.22, 537.68], [-558.98, 537.57],
          [-559.21, 520.33], [-567.29, 520.43], [-581.97, 505.84], [-581.89, 496.62]],
        bands: [1.43, 11.06, 11.86] },
      { u: LINK_U, w: [LINK_WEST, LINK_EAST], y0: -0.12, eave: 13.05, solidWall: "stone", roof: "flat", roofColor: "slate" },
    ],
    doors: [LINK_DOOR],
    featureWindows: [
      ...bays(-557.77, 2.5, 6).flatMap((u) => [LINK_WEST, LINK_EAST].map((w): FeatureWindow => ({
        u, w, axis: "w", flip: w === LINK_WEST, y: 0.17, width: 2.3, height: 12.48,
        columns: 2, profile: "oriel", depth: 0.045,
      })).filter(({ u, w }) => w !== LINK_WEST || Math.abs(u - LINK_DOOR.u) > 2.2)),
      { u: LINK_DOOR.u, w: LINK_WEST, y: 3.12, width: 2.89, height: 9.52, axis: "w", flip: true, columns: 2, profile: "oriel" },
    ],
    slabs: [{
      u: [-547.44, -544.8], w: [519.1, LINK_WEST + 0.03], y0: -0.18, h: 0.2, tone: "patio", facadeGrade: true, foundation: true,
    }],
    pavements: [{ tone: "patio", points: [[-547.44, 519.25], [-544.8, 519.25], [-544.83, 494.78], [-547.46, 497.06]] }],
  },

};
