import type { FittedDoor, Massing, Pavement, Ramp, Slab } from "./buildingSpecs";

// Coordinates on the Warren grid. The video ends just beyond the projecting Elliston bay.
// Keep the visible frame, entrance trigger and outside return aligned to this one sill.
export const ELLISTON_ENTRY: FittedDoor = {
  u: 205.05,
  w: -73.05,
  y: 1.87,
  width: 1.14,
  height: 2.43,
  flip: true,
  glazed: true,
  visual: false,
};

// The court doors are next to the projecting lounge bays. At the fourth
// lounge (Smith) the approach is through the existing stone portal.
export const DELBRUCK_ENTRY: FittedDoor = { ...ELLISTON_ENTRY, axis: "w", u: 178.9, w: -43.7, y: 4.16 };
export const RICE_ENTRY: FittedDoor = { ...ELLISTON_ENTRY, flip: false, u: 88.1, w: -83.05, y: 4.82 };
export const EAST_HALL_ENTRY: FittedDoor = { u: 173.1, w: -61.2, y: 1.02, width: 1.65, height: 2.55, glazed: true, storefront: "ivory" };

// The glass link rises with the site toward the Kissam end of the court.
export const COURT_LINK = { u: [168.8, 205.05], w: [-91.54, -87.35], y: [3.68, 1.63], bays: 13, portals: [3, 6], smithBay: 1 } as const;
export const linkGrade = (u: number) => {
  const {
    u: [a, b],
    y: [lo, hi],
  } = COURT_LINK;
  return lo + ((u - a) * (hi - lo)) / (b - a);
};

export function linkCenter(bay: number) {
  const {
    u: [a, b],
    bays,
  } = COURT_LINK;
  return a + ((bay + 0.5) * (b - a)) / bays;
}
// The end of Smith faces the back of the glazed link, at a different
// building datum. Give the doors the gallery floor elevation at their bay.
export const SMITH_LINK: FittedDoor = {
  u: linkCenter(COURT_LINK.smithBay),
  w: -91.9,
  axis: "w",
  y: linkGrade(linkCenter(COURT_LINK.smithBay)) - 1.98,
  width: 2.08,
  height: 2.46,
  glazed: true,
  storefront: "ivory",
};
const terrace = (points: Pavement["points"], y: number): Pavement => ({ points, y, foundation: true, tone: "paving", finish: "runningBond" });

export const COURT_PAVING: Pavement[] = [
  // Accessible from the walk along the glazed link, with a smaller return under the lounge.
  terrace(
    [
      [190.4, -85.95],
      [202.2, -85.95],
      [202.2, -74.45],
      [196.75, -74.45],
      [196.75, -79.95],
      [190.4, -79.95],
    ],
    2.46,
  ),
  terrace(
    [
      [168.9, -79.3],
      [177.5, -79.3],
      [177.5, -59.8],
      [173.1, -59.8],
      [173.1, -69],
      [168.9, -69],
    ],
    4.39,
  ),
  {
    tone: "paving",
    points: [
      [187.1, -87.35],
      [190.4, -87.35],
      [190.4, -85.6],
      [187.3, -85.6],
    ],
  },
  {
    tone: "paving",
    points: [
      [177.41, -85.6],
      [179.6, -85.6],
      [180.4, -83.82],
      [181.6, -80.7],
      [183.92, -78.08],
      [186.87, -76.2],
      [184.9, -75.2],
      [182.55, -76.78],
      [179.8, -79.83],
      [178.55, -83.21],
    ],
  },
  {
    tone: "paving",
    points: [
      [196.8, -71.8],
      [196.8, -72.69],
      [199.55, -72.69],
      [201.9, -74.04],
      [202.45, -74.03],
      [202.45, -71.94],
      [201.45, -71.66],
      [198.5, -70.28],
    ],
  },
];
export const COURT_RAMPS: Ramp[] = [
  { u: [...COURT_LINK.u], w: [...COURT_LINK.w], y: [...COURT_LINK.y], foundation: true, tone: "patio" },
  { u: [202.45, 203.84], w: [-74.03, -71.97], y: [2.11, 1.87], tone: "paving" },
  // Small aprons take up the last change of grade at both entrances to the glass walk.
  ...COURT_LINK.portals.map((bay): Ramp => {
    const {
      u: [a, b],
      w: [, front],
      bays,
    } = COURT_LINK;
    const u = a + ((bay + 0.5) * (b - a)) / bays;
    return { u: [u - 1.35, u + 1.35], w: [front, -85.54], axis: "w", y: [linkGrade(u), linkGrade(u) - 0.12], tone: "paving" };
  }),
  { u: [190.4, 193.08], w: [-87.35, -85.95], axis: "w", y: [2.38, 2.46], tone: "patio" },
  { u: [196.75, 199.65], w: [-74.45, -72.65], axis: "w", y: [2.46, 2.23], tone: "patio" },
  { u: [177.5, 183.6], w: [-76.7, -74.08], y: [4.39, 3.19], tone: "paving", rails: true },
  { u: [177.5, 182.85], w: [-63, -60.6], y: [4.39, 3.61], tone: "paving" },
];

function seatWall(u: Slab["u"], w: Slab["w"], y: number, face: "+w" | "-w" | "-u" | "+u"): Slab[] {
  return [
    { u, w, tone: "brick", foundation: true, y0: y, h: 0.3 },
    { u: [u[0] - 0.04, u[1] + 0.04], w: [w[0] - 0.04, w[1] + 0.04], tone: "limestone", y0: y + 0.3, h: 0.15, sit: { face } },
  ];
}
export const COURT_WALLS: Slab[] = [
  ...seatWall([190.4, 190.8], [-85.95, -80.35], 2.46, "+u"),
  ...seatWall([190.4, 197.15], [-80.35, -79.95], 2.46, "-w"),
  ...seatWall([196.75, 197.15], [-79.95, -74.45], 2.46, "+u"),
  ...seatWall([193.28, 202.2], [-85.95, -85.55], 2.46, "+w"),
  ...seatWall([199.85, 202.2], [-74.85, -74.45], 2.46, "-w"),
  ...seatWall([177.1, 177.5], [-79.3, -76.85], 4.39, "-u"),
  ...seatWall([177.1, 177.5], [-73.95, -63.12], 4.39, "-u"),
  ...seatWall([168.9, 177.1], [-79.3, -78.9], 4.39, "+w"),
  ...seatWall([173.1, 177.5], [-60.2, -59.8], 4.39, "-w"),
];
export const COURT_TABLES: NonNullable<Massing["patioTables"]> = [
  [192.75, -83.1],
  [196.45, -83.1],
  [200.05, -83.1],
  [199.75, -78.1],
  [171.42, -76.75],
  [171.42, -72.45],
  [175.15, -71.2],
  [175.15, -67.55],
  [175.15, -63.98],
].map(([u, w]) => ({ u: u!, w: w!, y: u! > 185 ? 2.46 : 4.39, tone: "deck", cafe: true }));

// Lush edges and low drifts of flowers. Set the tallest shrubs behind the trees
// so the arch, the paths and both window walls stay visible from the lawn.
export const COURT_BEDS = [
  // centre u, w, radii u, w, bush count, height, in flower
  [195.35, -76.8, 0.93, 1.76, 8, 0.51, true],
  [193.3, -78.6, 1.63, 0.58, 7, 0.44, false],
  [189.7, -81.95, 0.48, 2.5, 6, 0.45, false],
  [199.6, -68.55, 2.66, 0.88, 10, 0.65, true],
  [202.52, -65.17, 1.35, 2.45, 11, 1.1, false],
  [200.1, -61.54, 1.57, 1.12, 9, 0.57, true],
  [197.74, -48.4, 4.92, 2.63, 18, 1.21, false],
  [202.44, -54.95, 0.94, 3.28, 10, 0.87, true],
  [194.5, -58.5, 2.73, 1.55, 13, 0.66, true],
  [191.2, -56.34, 1.2, 1.59, 7, 0.49, false],
  [181.0, -53.4, 1.48, 0.58, 6, 0.43, true],
  [174.23, -46.19, 2.55, 0.89, 13, 0.77, false],
  [168.7, -53.74, 1.79, 0.65, 6, 0.64, true],
  [174.88, -57.14, 2.08, 1.53, 10, 0.61, false],
  [179.34, -66.27, 1.11, 2.42, 12, 0.57, true],
  [180.15, -70.63, 1.58, 1.72, 11, 0.48, false],
  [172.32, -80.92, 3.36, 1.12, 12, 0.68, true],
  [170.42, -84, 0.82, 2.03, 7, 0.95, false],
] as const;
