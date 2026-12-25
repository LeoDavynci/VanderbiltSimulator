// The block round 21st Avenue and Grand Avenue: parking lots, parked cars, street furniture and the names of the shops.
// Pure data. Positions were read off the Google satellite view (2026) and checked against OpenStreetMap; every source and date is in
// docs/twenty-grand.md. Lots are written in the grid of the Chipotle building: u along 21st Avenue (north), w toward 20th (east).
import { inside, type ParkPath } from "./centennialPark";
import { gridPoint, toGrid } from "./grid";

type P = [number, number];
type Span = readonly [number, number];
export const CORNER_GRID = 7.4;

/** Stalls side by side. The row starts at `from` and runs along the other axis; `nose` is the way the cars point. */
export interface StallRow { nose: "+u" | "-u" | "+w" | "-w"; deep: Span; from: number; count: number; accessible?: readonly number[] }
export interface Lot { id: string; building: string; ring: readonly P[]; rows: readonly StallRow[]; tone: "slate" | "rowConcrete"; beds?: readonly (readonly P[])[] }

const rect = (u: Span, w: Span): P[] => [[u[0], w[0]], [u[0], w[1]], [u[1], w[1]], [u[1], w[0]]];
export const STALL = { pitch: 2.7, depth: 4.8, line: 0.11 } as const;

export const LOTS: readonly Lot[] = [
  { // the corner lot in front of Chipotle and Subway
    id: "corner", building: "way/558056296", tone: "slate", ring: [[-79.9, 330.6], [-79.9, 346], [-66.4, 346], [-66.4, 359.3], [-50.3, 359.3], [-50.3, 330.6]],
    rows: [{ nose: "+u", deep: [-55.5, -50.7], from: 331.8, count: 6 }, { nose: "-u", deep: [-65.2, -60.4], from: 341.4, count: 5, accessible: [4] }],
  },
  { // between Subway and Starbucks, and round the back to the alley
    id: "middle", building: "way/558056296", tone: "slate", ring: [[-92.4, 330.6], [-92.4, 357.9], [-110, 357.9], [-110, 380.1], [-79.8, 380.1], [-79.8, 330.6]],
    rows: [{ nose: "+u", deep: [-85.3, -80.5], from: 347, count: 11 }, { nose: "-w", deep: [358.5, 363.3], from: -108.6, count: 5, accessible: [4] }, { nose: "+w", deep: [373.5, 378.3], from: -109.2, count: 7 }],
  },
  { // Panera and the taco company
    id: "panera", building: "way/558056293", tone: "slate", ring: [[-136.6, 344.3], [-136.6, 367], [-118.9, 367], [-118.9, 330.6], [-113.2, 330.6], [-113.2, 380.6], [-165.6, 380.6], [-165.6, 343.4], [-154.6, 343.4], [-154.6, 330.6], [-149.2, 330.6], [-149.2, 344.3]],
    rows: [{ nose: "+u", deep: [-142.6, -137.8], from: 346.2, count: 7, accessible: [0] }, { nose: "-u", deep: [-154.6, -149.8], from: 347.6, count: 5 },
      { nose: "-u", deep: [-165.3, -160.5], from: 345, count: 9 }, { nose: "+w", deep: [373.8, 378.6], from: -158.5, count: 7 }],
    beds: [rect([-156.4, -154.9], [346, 362.6])],
  },
  { // public lot across the alley
    id: "alley", building: "way/558056296", tone: "slate", ring: [[-105, 383.9], [-105, 416], [-57.7, 416], [-57.7, 382.9]],
    rows: [{ nose: "+u", deep: [-63, -58.2], from: 386.6, count: 10 }, { nose: "+u", deep: [-76.4, -71.6], from: 391.2, count: 7 }, { nose: "-u", deep: [-81.3, -76.5], from: 391.2, count: 7 }, { nose: "-u", deep: [-104.6, -99.8], from: 386.6, count: 10 }],
  },
  { // the two long lots behind 19th & Grand
    id: "grand", building: "way/558056300", tone: "slate", ring: [[-140.8, 433.6], [-140.8, 460.2], [-57.5, 460.2], [-57.5, 417.6], [-105, 417.6], [-105, 384.2], [-138.4, 384.2], [-138.4, 433.6]],
    rows: [{ nose: "-w", deep: [417.8, 422.6], from: -103.6, count: 15 }, { nose: "+w", deep: [428, 432.8], from: -103.6, count: 15 }, { nose: "-w", deep: [433.8, 438.6], from: -139.6, count: 28 },
      { nose: "+w", deep: [443.6, 448.4], from: -133, count: 24 }, { nose: "+w", deep: [455.2, 460], from: -139.6, count: 28 }, { nose: "+u", deep: [-111, -106.2], from: 387, count: 10 }, { nose: "-u", deep: [-138, -133.2], from: 387, count: 13 }],
    beds: [rect([-103.8, -57.7], [432.9, 433.7]), rect([-133.2, -68], [448.4, 449])],
  },
  { id: "nineteenth", building: "way/558056300", tone: "rowConcrete", ring: rect([-99, -52], [472, 486.4]), rows: [{ nose: "-w", deep: [472.3, 477.1], from: -90, count: 12, accessible: [0, 1] }] },
  { // Twenty & Grand residents, both sides of the paved walk to the door
    id: "residents", building: "way/592153803", tone: "slate", ring: [[-33.4, 402.8], [-33.4, 413], [19.5, 413], [19.5, 402.8]],
    rows: [{ nose: "+w", deep: [407.9, 412.7], from: -32.4, count: 8 }, { nose: "+w", deep: [407.9, 412.7], from: 2, count: 4, accessible: [0] }],
  },
];

/** The four corners of one stall in lot coordinates. */
const stallBox = (row: StallRow, i: number): P[] => {
  const s0 = row.from + i * STALL.pitch, along: Span = [s0, s0 + STALL.pitch];
  return row.nose[1] === "u" ? rect(row.deep, along) : rect(along, row.deep);
};

export type Paint = { points: P[]; tone: "slate" | "rowConcrete" | "recLine" | "signBlue"; layer: number; paved?: true };
/** Asphalt, stall lines and accessible stalls of the lots a building carries, in that building's own grid. */
export function lotPaint(building: string, grid: number): Paint[] {
  const own = (ring: readonly P[]): P[] => ring.map(([u, w]) => toGrid(grid, ...gridPoint(CORNER_GRID, u, w)));
  return LOTS.filter((l) => l.building === building).flatMap((lot) => [
    { points: own(lot.ring), tone: lot.tone, layer: 0, paved: true as const },
    ...lot.rows.flatMap((row): Paint[] => {
      const line = (s: number): P[] => { const a: Span = [s - STALL.line / 2, s + STALL.line / 2]; return row.nose[1] === "u" ? rect(row.deep, a) : rect(a, row.deep); };
      return [
        ...(row.accessible ?? []).map((i): Paint => { const [[u0, w0], , [u1, w1]] = stallBox(row, i) as [P, P, P, P]; return { points: own(rect([u0 + 0.3, u1 - 0.3], [w0 + 0.3, w1 - 0.3])), tone: "signBlue", layer: 1 }; }),
        ...Array.from({ length: row.count + 1 }, (_, i): Paint => ({ points: own(line(row.from + i * STALL.pitch)), tone: "recLine", layer: 1 })),
      ];
    }),
  ]);
}
/** Planted islands in the lots, in a building's own grid. */
export const lotBeds = (building: string, grid: number): P[][] =>
  LOTS.filter((l) => l.building === building).flatMap((l) => (l.beds ?? []).map((ring) => ring.map(([u, w]) => toGrid(grid, ...gridPoint(CORNER_GRID, u, w)))));

export interface ParkedCar { lot: string; x: number; z: number; yaw: number; variant: number }
/** Who is parked today: about half the stalls, never an accessible one, always the same cars. Yaw is a compass heading in radians. */
export function parkedCars(share: number, variants: number): ParkedCar[] {
  const turn = { "+u": 0, "+w": 90, "-u": 180, "-w": 270 } as const;
  return LOTS.flatMap((lot, l) => lot.rows.flatMap((row, r) => Array.from({ length: row.count }, (_, i) => {
    const roll = Math.abs(Math.sin((l + 1) * 78.23 + r * 37.7 + i * 12.9898) * 43758.5453) % 1;
    if (roll > share || row.accessible?.includes(i)) return null;
    const [[u0, w0], , [u1, w1]] = stallBox(row, i) as [P, P, P, P], [x, z] = gridPoint(CORNER_GRID, (u0 + u1) / 2, (w0 + w1) / 2);
    return { lot: lot.id, x, z, yaw: ((CORNER_GRID + turn[row.nose]) * Math.PI) / 180, variant: Math.floor(roll * 9973) % variants };
  }).filter((c): c is ParkedCar => c !== null)));
}

const world = (ring: readonly P[]): P[] => ring.map(([u, w]) => gridPoint(CORNER_GRID, u, w));
/** Asphalt where no tree, bench or bush may stand. Lidar also took the utility poles on 21st for trees. */
const CLEARED: readonly P[][] = [...LOTS.map((l) => world(l.ring)), world(rect([-130, -32], [326.6, 331])), world(rect([-10.6, 2.6], [402, 426])),
  rect([-198, -191], [372.6, 376]).map(([u, w]) => gridPoint(6.6, u, w)), rect([-87, -75], [507, 520]).map(([u, w]) => gridPoint(7, u, w)),
  rect([-28.6, -22.4], [465.6, 495]).map(([u, w]) => gridPoint(6.4, u, w))]; // the ways in to Helen's, 19th & Grand and the west door of The Upper Room
export const inCornerClearing = (x: number, z: number): boolean => x > 300 && x < 520 && z > -245 && z < 40 && CLEARED.some((ring) => inside(x, z, ring));

/** Trees in the lots' islands and on the lawns along Grand, from the satellite view: [u, w, height, crown]. */
export const cornerTrees = (): { x: number; z: number; height: number; crownRadius: number; genus: string }[] =>
  ([[-155.6, 349, 7, 2.3, "Lagerstroemia"], [-155.6, 359.4, 7.6, 2.5, "Lagerstroemia"], [-54, 391, 8.5, 3.1, "Quercus"], [-53.6, 408, 9, 3.3, "Quercus"], [-62, 466.5, 9.5, 3.4, "Acer"], [-80, 466.2, 8.4, 3, "Acer"]] as const)
    .map(([u, w, height, crownRadius, genus]) => { const [x, z] = gridPoint(CORNER_GRID, u, w); return { x, z, height, crownRadius, genus }; });

/** Lights in the lots, on the strips between the stalls and at the edges. */
export const cornerLamps = (): { x: number; z: number }[] =>
  ([[-62, 416.8], [-82, 416.8], [-102, 416.8], [-80, 448.7], [-104, 448.7], [-128, 448.7], [-155.6, 354.2], [-58, 331.1], [-74, 331.1], [-94.4, 366.5]] as const).map(([u, w]) => { const [x, z] = gridPoint(CORNER_GRID, u, w); return { x, z }; });

/** OSM ways replaced here: the walk at the Twenty & Grand gate (modelled steps) and the aisles now painted as whole lots. */
export const CORNER_RETIRED_PATHS: ReadonlySet<string> = new Set(["way/778145249",
  "way/1436357596", "way/736555333", "way/736555334", "way/736555335", "way/711244415", "way/711244416", "way/711244417", "way/736556511",
  "way/736556510", "way/716911450", "way/750465746", "way/778145236"]);

/** Driveways from the street into the lots, each [from, to] in lot coordinates. */
const DRIVES: readonly (readonly [string, P, P, number])[] = [
  ["corner-21st", [-72.6, 319.1], [-72.6, 331], 6], ["middle-21st", [-86.8, 319], [-86.8, 331], 6], ["panera-north", [-116, 319], [-116, 331], 5.4], ["panera-south", [-151.9, 319.3], [-151.9, 331], 5.2],
  ["corner-grand", [-43.4, 353.4], [-50.8, 353.4], 5.4], ["grand-west", [-41.6, 425.3], [-58, 425.3], 5.2], ["grand-east", [-41, 451.8], [-58, 451.8], 5.6], ["nineteenth", [-41, 481.6], [-52.4, 481.6], 5.4], ["residents", [17.2, 429.4], [17.2, 412.6], 4.6],
];
export const CORNER_PATHS: readonly ParkPath[] = DRIVES.map(([id, a, b, width]) => ({ id: `corner/${id}`, kind: "road", width, points: [gridPoint(CORNER_GRID, ...a), gridPoint(CORNER_GRID, ...b)] }));

/** Shops that share a building, so the map and discovery can name each of them. Points are world meters. */
const SHOPS: readonly (readonly [string, number, number])[] = [
  ["Chipotle", 353, -99], ["Dunkin'", 334.6, -121.5], ["Sarabha's Creamery", 352.2, -102], ["PayMore Electronics", 351.2, -107], ["Milano Nails Spa", 327.6, -52], ["Five Iron Golf", 328.4, -17.5], ["Henley", 346.4, 42.1], ["Woodhouse Spa", 408, 70], ["CAVA", 332, -252], ["CVS", 328, -274],
];
export function cornerPlaces(): { id: string; name: string; footprint: P[] }[] {
  return SHOPS.map(([name, x, z]) => ({ id: `midtown/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, footprint: [[x - 2, z - 2], [x + 2, z - 2], [x + 2, z + 2], [x - 2, z + 2]] }));
}
