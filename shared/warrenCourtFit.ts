import { toGrid } from "./grid";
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
  // Delbruck's smaller patio is tucked to the left of the lounge as seen from the lawn.
  terrace(
    [
      [185.85, -54.6],
      [195.35, -54.6],
      [195.35, -46.52],
      [185.85, -46.52],
    ],
    3.54,
  ),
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
  { u: [202.45, 203.84], w: [-74.03, -71.97], y: [2.11, 1.87], tone: "rowConcrete" },
  { u: [181.4, 185.85], w: [-51.6, -49.28], y: [3.8, 3.54], tone: "rowConcrete" },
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
  { u: [177.5, 183.6], w: [-76.7, -74.08], y: [4.39, 3.19], tone: "rowConcrete" },
  { u: [177.5, 182.85], w: [-63, -60.6], y: [4.39, 3.61], tone: "rowConcrete" },
];

function seatWall(u: Slab["u"], w: Slab["w"], y: number, face: "+w" | "-w" | "-u" | "+u"): Slab[] {
  return [
    // A slight reveal keeps the brick skirt clear of the patio foundation.
    { u: [u[0] - 0.016, u[1] + 0.016], w: [w[0] - 0.016, w[1] + 0.016], tone: "brick", foundation: true, y0: y, h: 0.3 },
    { u: [u[0] - 0.04, u[1] + 0.04], w: [w[0] - 0.04, w[1] + 0.04], tone: "limestone", y0: y + 0.3, h: 0.15, sit: { face } },
  ];
}
export const COURT_WALLS: Slab[] = [
  ...seatWall([185.85, 195.35], [-54.6, -54.2], 3.54, "+w"),
  ...seatWall([194.95, 195.35], [-54.2, -46.52], 3.54, "-u"),
  ...seatWall([185.85, 186.25], [-54.2, -51.82], 3.54, "+u"),
  ...seatWall([185.85, 186.25], [-49.06, -46.52], 3.54, "+u"),
  ...seatWall([190.8, 194.95], [-46.92, -46.52], 3.54, "-w"),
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
  // Two rows follow the L of Elliston, leaving the walk-in gap beside the link.
  [192.65, -82.35, 2.46],
  [196.3, -83.13, 2.46],
  [200.07, -83.13, 2.46],
  [200.19, -79.69, 2.46],
  [199.84, -76.5, 2.46],
  [171.42, -76.75, 4.39],
  [171.42, -72.45, 4.39],
  [175.15, -71.2, 4.39],
  [175.15, -67.55, 4.39],
  [175.15, -63.98, 4.39],
  [188.27, -52.23, 3.54],
  [192.55, -52.08, 3.54],
  [192.51, -48.63, 3.54],
].map(([u, w, y]) => ({ u: u!, w: w!, y: y!, tone: "deck", cafe: true, arms: true }));

// Tall shrubs sit back against the walls. Low groundcover occupies the visible
// foreground between the path and the stone coping (walkthrough, 0:10 and 0:38).
// prettier-ignore
export const COURT_BEDS = [
  [195.65,-77.24,0.35,1.59,5,0.25,false],
  [193.76,-79.22,1.65,0.36,5,0.22,true],
  [189.57,-81.35,0.24,1.29,4,0.26,false],
  [178.32,-70.6,0.21,2.11,6,0.28,false],
  [178.49,-65.7,0.44,1.34,6,0.24,true],
  [194.41,-55.23,1.75,0.27,5,0.31,false],
  [201.3,-68.1,1.5,0.8,7,0.49,true],
  [203.53,-64.2,0.59,2.34,8,0.68,false],
  [202.66,-57.17,0.96,2.19,9,0.46,false],
  [198.14,-47.42,1.67,1.74,10,0.94,false],
  [196.84,-54.25,1.14,0.83,6,0.69,true],
  [183.62,-53.37,1.2,0.57,5,1.24,false],
  [181.86,-53.01,0.56,0.52,3,1.48,false],
  [174.23,-46.19,2.55,0.89,12,0.69,false],
  [168.7,-53.74,1.79,0.65,6,0.44,true],
  [174.88,-57.14,2.08,1.53,9,0.52,false],
  [169.9,-82.07,0.67,2.28,7,0.52,false],
] as const;

// Surveyed centerlines with interpolated turns, shared endpoints and an
// approach aligned to each pair of doors. Coordinates on the 58.7 degree grid.
type UV = [number, number];
const fork: UV = [182.95, -61.08],
  junction: UV = [186.54, -76.98],
  bend: UV = [198.08, -71.21];
const arch: UV = [173.65, -50.64];
function curve(...knots: UV[]): UV[] {
  const result: UV[] = [knots[0]!];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1]!,
      b = knots[i]!,
      before = knots[i - 2] ?? a,
      after = knots[i + 1] ?? b;
    const steps = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.8);
    for (let j = 1; j <= steps; j++) {
      const t = j / steps;
      const coord = (k: 0 | 1) =>
        a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t) + 0.5 * t * (1 - t) * ((1 - t) * (b[k] - before[k]) - t * (after[k] - a[k]));
      result.push([coord(0), coord(1)]);
    }
  }
  return result;
}
// prettier-ignore
export const COURT_WALKS: Record<string,UV[]> = {
  "way/1050096511":curve([202.6,-73.05],bend,[193.67,-69.56],[189.04,-66.48],fork,[178.65,-54.69],arch,[170.81,-49.18],[166.69,-48.84],[163.28,-48.97],[146.1,-49.58]),
  "way/1050096517":curve([linkCenter(6),-87.36],[linkCenter(6),-82.4],[187,-79.35],junction,[185.41,-70.72],[183.23,-63.82],fork),
  "way/1050096518":curve(junction,[188.45,-75.6],[191.37,-73.64],[195.21,-71.83],bend),
  "way/1050096519":curve([177.55,-75.4],[181.3,-75.39],[183.6,-75.4],junction),
  "way/1050096520":curve([182.4,-50.48],[178.9,-49.23],[176.81,-49.36],arch),
  "court/moore":curve([linkCenter(3),-87.36],[linkCenter(3),-84.73],[179.43,-81.68],[181.56,-79.15],[184.55,-77.54],junction),
};
// Bench backs face the lawn. Bearings are absolute, clockwise from north.
export const COURT_BENCHES = [
  [58.7, 187.81, -74.08, 3],
  [58.7, 190.28, -72.44, -5],
  [58.7, 185.31, -80.48, 63],
  [58.7, 185.28, -83.35, 58.7],
] as const;

// The walkside seats are fitted here. Procedural crowd benches otherwise
// land across the east terrace ramp and duplicate the pair near the fork.
export function inWarrenCourt(x: number, z: number): boolean {
  const [u, w] = toGrid(58.7, x, z);
  return u >= 161.2 && u <= 205.05 && w >= -87.35 && w <= -43.7;
}
