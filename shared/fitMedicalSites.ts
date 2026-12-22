import type { Override, Slab, WallBand } from "./buildingSpecs";
import { CHILDRENS_OUTPATIENT } from "./fitChildrensHospital";
import { VA_MEDICAL_CENTER } from "./fitVaMedicalCenter";
import { LIGHT_HALL } from "./fitLightHall";
import { PRESTON, ROBINSON } from "./fitMedicalResearch";
import { exterior, site } from "./siteFit";

const rehab = site(3.2, -1089, 106);
const psych = site(6.8, -1083, 18);
const arts = site(6.6, -613, 286);
const office = site(58.2, -1034, 81.5);
const white = { roofColor: "membrane", parapet: true } as const;

export const MEDICAL_SITES: Record<string, Override> = {
  "way/544597165": { ...exterior("va-medical", "F6", "medCream", 6, VA_MEDICAL_CENTER), confidence: "medium", needsPhoto: false },
  "way/370044425": { ...exterior("childrens-outpatient", "F6", "medCream", 12, CHILDRENS_OUTPATIENT), confidence: "medium", needsPhoto: false },
  // Two storey brick office at the crossing on the west edge. Its map height of 20 m belonged to the trees around it, the roof is at 8 m.
  "way/838040112": exterior("brick-office", "F6", "brick_mcn_plain", 2, {
    grid: 58.2, baseH: 0,
    doors: [{ u: -1032, w: 72.2, y: 0.02, axis: "w", flip: true, width: 2.2, height: 2.4, glazed: true, storefront: true }],
    volumes: [office.polygon([[-12.9, -9.3], [13.4, -9.3], [13.4, 10.1], [-4, 10.1], [-4, 8.4], [-12.9, 8.4]], 7.8, { bands: [], roofColor: "slate" })],
    slabs: [
      { ...office.bounds(-1.5, 5.5, -11.4, -9.3), y0: 3.6, h: 0.3, tone: "slate" },
      ...Array.from({ length: 6 }, (_, i): Slab => ({ ...office.bounds(-6 + i * 1.6, -5 + i * 1.6, -1, 0), y0: 7.8, h: 0.9, tone: "ingramMetal" })),
    ],
    wallBands: ([[[13.4, -9.3], [-12.9, -9.3]], [[-12.9, 8.4], [-4, 8.4]], [[-4, 10.1], [13.4, 10.1]], [[13.4, 10.1], [13.4, -9.3]], [[-12.9, -9.3], [-12.9, 8.4]]] as [number, number][][])
      .map((path, i): WallBand => ({ path: [...path].reverse().map(office.point), y: i === 0 ? [5] : [1.7, 5], h: 1.5, glass: "dark", frame: "iron", pitch: 9, bays: { width: 3.4, every: 4.3 }, plain: true }))
      // Ground floor windows either side of the street door.
      .concat(([[[-12.9, -9.3], [-0.3, -9.3]], [[4.3, -9.3], [13.4, -9.3]]] as [number, number][][]).map((path): WallBand => ({ path: path.map(office.point), y: [1.3], h: 1.5, glass: "dark", frame: "iron", pitch: 9, bays: { width: 3.4, every: 4.3 }, plain: true }))),
    walks: [{ points: [[-1032, 72], [-1032, 64]], width: 2, tone: "sidewalk" }],
  }),
  "way/544597164": { ...exterior("light-hall", "F3", "brick_mcn_plain", 11, LIGHT_HALL), confidence: "medium", needsPhoto: false },
  "way/370611113": { ...exterior("robinson-research", "F6", "brick_mcn_plain", 8, ROBINSON), confidence: "medium", needsPhoto: false },
  "way/370611114": { ...exterior("preston-research", "F6", "brick_mcn_plain", 8, PRESTON), confidence: "medium", needsPhoto: false },
  // Leave the garden between the rounded west wing and the diagonal east wing open.
  "way/544658950": exterior("stallworth", "F6", "concrete_mrb", 3, {
    ...rehab.entry("west", [2, -37], 0.95, [[3.3, -57.5], [2, -42]], 2.6, 2.85, 2.4),
    volumes: [
      rehab.polygon([[-33, -55], [-39, 35], [-36, 47], [-32, 47], [-32, 52], [-13, 54],
        [-13, -38], [-19, -38], [-19, -54]], 14.1, white),
      rehab.polygon([[-13, -38], [-9, -38], [-1, -37], [8, -37], [31, -35], [37, -35], [38, -26],
        [37, -15], [35, -7], [15, -10], [14, -17], [-9, -17], [-9, -9], [-13, -9]], 9.8, { ...white, floors: 2 }),
      rehab.polygon([[-19, -54], [-13, -54], [-9, -46], [-2, -45], [-2, -38], [-19, -38]], 5.8, { ...white, floors: 1 }),
      rehab.polygon([[-13, 30], [2, 28], [5, 48], [-2, 52], [-13, 51]], 9.8, white),
      rehab.polygon([[2, 28], [15, 22], [9, 2], [14, -1], [21, 20], [29, 44], [5, 48]], 9.8, white),
      rehab.polygon([[9, 2], [7, -17], [14, -17], [15, -10], [14, -1]], 6.2, { ...white, floors: 1 }),
      rehab.plant(-33, -28, -36, -28, 14.1, 18.7), rehab.plant(-32, -29, -49, -39, 14.1, 18.9),
      rehab.plant(-24, -20, -53, -41, 14.1, 18.9),
    ],
  }),
  "way/544658951": exterior("psychiatric-hospital", "F6", "brick_wilson_windows", 4, {
    ...psych.entry("north", [25, 1], 0.16, [[45.8, 1]], 2.2, 2.75, 2.7),
    volumes: [
      psych.flat(-11, 5, -56, 56, 15.2, { roofColor: "slate", floors: 4 }),
      psych.flat(-9, -1, 56, 61, 15.7, { roofColor: "slate" }),
      psych.flat(-6, 5, -60, -56, 15.2, { roofColor: "slate" }),
      psych.polygon([[5, -44], [12, -38], [31, -38], [31, -27], [28, -20], [25, -20],
        [25, 10], [31, 17], [31, 28], [29, 31], [23, 47], [5, 47]], 15.3, { roofColor: "slate" }),
      psych.polygon([[-11, -36], [-18, -28], [-31, -28], [-31, -18], [-27, -11],
        [-19, -11], [-19, -6], [-11, -6]], 15.2, { roofColor: "slate" }),
      psych.polygon([[-11, 2], [-27, 2], [-27, 8], [-31, 8], [-31, 19], [-17, 19], [-11, 24]], 15.2, { roofColor: "slate" }),
      psych.plant(5, 23, -30, -27, 15.3, 17.6),
    ],
  }),
  // Medical Arts, 1955: six window storeys of red brick between eleven cream piers on both long sides, blank ends, brick plant room.
  // Google Earth 3D dated 10/12/2025, roof heights from the lidar.
  "way/370611108": exterior("medical-arts", "F6", "brick_mcn_plain", 6, {
    // The door stands in the middle of a bay, never behind a pier.
    ...arts.entry("east", [2.74, 9], 0.17, [[2.74, 11.9]], 2.25, 2.9, 0),
    volumes: [
      arts.flat(-30.5, 30, -9.5, 9, 23.5, { bands: [], roofColor: "recBrown" }),
      arts.flat(-4, 9, -8, 7, 28.7, { y0: 23.5, bands: [], roofColor: "recBrown" }),
      arts.plant(-11, -4, -1, 7, 23.5, 29.6),
      arts.flat(10, 24, -2, 1, 25, { y0: 23.5, bands: [], roofColor: "recBrown" }),
    ],
    slabs: [
      ...Array.from({ length: 11 }, (_, i): Slab[] => [9, -9.95].map((w): Slab => {
        const u = -30.1 + i * 5.97;
        return { ...arts.bounds(u - 0.35, u + 0.35, w, w + 0.45), y0: -0.6, h: 24.3, tone: "medCream" };
      })).flat(),
      ...[9, -9.9].map((w): Slab => ({ ...arts.bounds(-30.5, 30, w, w + 0.4), y0: 22.9, h: 0.75, tone: "medCream" })),
      // Bronze hood over the 21st Avenue door.
      { ...arts.bounds(0.4, 5.08, 9, 12.2), y0: 3.3, h: 0.9, tone: "stripDeck" },
      ...[0.6, 4.88].map((u): Slab => ({ ...arts.bounds(u - 0.12, u + 0.12, 11.9, 12.1), y0: 0, h: 3.3, tone: "iron" })),
    ],
    wallBands: ([[[30, 9], [-30, 9]], [[-30, -9.5], [30, -9.5]]] as [number, number][][]).flatMap((side, i): WallBand[] => [
      { path: side.map(arts.point), y: [5.1, 8.3, 11.5, 14.7, 17.9, 20.9], h: 1.55, glass: "blue", frame: "cream", pitch: 0.62, bays: { width: 5.1, every: 5.97 } },
      ...(i === 0 ? [[[30, 9], [5.72, 9]], [[-0.25, 9], [-30, 9]]].map((run) => ({ path: (run as [number, number][]).map(arts.point), y: [1], h: 2.4, glass: "dark", frame: "cream", pitch: 1.3, bays: { width: 3.6, every: 5.97 } }) as WallBand) : []),
    ]),
  }),
};
