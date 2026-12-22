// Robinson Research Building (MRB I, 1989, eight storeys) and the Frances Williams Preston Building (MRB II, dedicated 1993).
// Plans: OSM outlines checked against the 0.5 m USGS roof heights. Skins: Google Earth 3D dated 10/12/2025, VUMC Reporter photo 2001.
import type { FittedSign, Massing, Slab, WallBand } from "./buildingSpecs";
import { arc, box, clockwise, planVolume, type Plan } from "./wallBands";

const brick = { facade: "brick_mcn_plain", roofColor: "mcguginRust" } as const;

const robinson: Plan = clockwise([[-799.5, 94.9], [-799.5, 111.7], [-780.5, 130.2], [-757.6, 108.8], [-746.9, 108.8], [-738.2, 108.9], [-721.9, 125.1], [-711.2, 114.2], [-701.8, 114.1], [-701.8, 94.8]]);
const eight = Array.from({ length: 7 }, (_, i) => 4.9 + i * 4.2);
export const ROBINSON: Massing = {
  grid: 6.7,
  baseH: 0,
  volumes: [
    planVolume(robinson, 34.3, brick),
    box([-757, -743], [94.7, 106], 44.2, brick),
    // Sunken plant courts on the two diamond roofs.
    planVolume([[-792, 104], [-781, 114.5], [-768, 103], [-772, 99], [-790, 99]], 36.4, { y0: 34.3, solidWall: "medPlant" }),
    planVolume([[-732, 100], [-732, 111], [-722, 120], [-713, 111], [-713, 100]], 36.4, { y0: 34.3, solidWall: "medPlant" }),
  ],
  slabs: [
    { u: [-755, -745], w: [105.9, 106.1], y0: 38, h: 5.4, tone: "slate" },
    { u: [-755.4, -750.4], w: [108.8, 111.4], y0: 4.3, h: 0.25, tone: "medSilver" },
  ],
  // Garden door in the brick core between the two diamonds, on a level landing with a walk to the path along the hospital.
  doors: [{ u: -752.9, w: 108.8, y: 0.95, width: 2.6, height: 2.8, axis: "w", glazed: true, storefront: true }],
  walks: [{ points: [[-752.9, 109], [-752.9, 114], [-751, 127.3]], width: 2.2, tone: "sidewalk" }],
  wallBands: [
    // Garage side: long ribbons on every floor over dark loading bays.
    { path: [[-799.5, 94.9], [-701.8, 94.8]], y: eight.slice(1), h: 1.45, glass: "bronze", frame: "iron", pitch: 2.1, bays: { width: 11.6, every: 13.8 } },
    { path: [[-799.5, 94.9], [-726, 94.8]], y: [2.9], h: 3.1, glass: "dark", frame: "iron", pitch: 3, bays: { width: 5.2, every: 8.1 } },
    // Diagonal fronts: two short strips on a floor, dark glass in the inner corners.
    { path: [[-711.2, 114.2], [-721.9, 125.1]], y: eight, h: 1.45, glass: "bronze", frame: "iron", pitch: 1.5, bays: { width: 5.4, every: 7.2 } },
    { path: [[-780.5, 130.2], [-799.5, 111.7]], y: eight, h: 1.45, glass: "bronze", frame: "iron", pitch: 1.5, bays: { width: 5.4, every: 7.2 } },
    { path: [[-721.9, 125.1], [-738.2, 108.9]], y: eight.map((y) => y - 0.9), h: 3.2, glass: "dark", frame: "silver", pitch: 1.5 },
    { path: [[-757.6, 108.8], [-780.5, 130.2]], y: eight.map((y) => y - 0.9), h: 3.2, glass: "dark", frame: "silver", pitch: 1.5 },
    { path: [[-701.8, 94.8], [-701.8, 114.1]], y: eight, h: 1.45, glass: "bronze", frame: "iron", pitch: 2.1, bays: { width: 5.4, every: 7.2 } },
  ],
};

const EAST = 121.4, WEST = 88.7, NORTH = -800.2, NECK = -825;
const CENTER = [-888, 106.3] as const, RADIUS = 23.6, FACET = 160 / 9;
const bow: Plan = arc(CENTER[0], CENTER[1], RADIUS, 100, 260, 9);
const preston: Plan = clockwise([[NORTH, WEST], [NORTH, 106], [NECK, 106], [NECK, EAST], [-884, EAST], ...bow, [-884, WEST]]);
const storeys = Array.from({ length: 6 }, (_, i) => 7 + i * 4.35);
// Steel canopy over the entrance, hung from the wall.
const canopy: Slab = (() => {
  const a = (180 - FACET) * Math.PI / 180, r = RADIUS * Math.cos(FACET * Math.PI / 360) + 1.1;
  const u = CENTER[0] + r * Math.cos(a), w = CENTER[1] + r * Math.sin(a);
  return { u: [u - 1.2, u + 1.2], w: [w - 2.7, w + 2.7], turn: 180 - FACET, y0: 3.35, h: 0.22, tone: "medSilver" };
})();
const COVERED_WALK: Slab[] = [
  { u: [-857.2, -853.8], w: [121.5, 149], y0: 4.7, h: 0.22, tone: "white" },
  ...[124, 130, 136, 142, 147.5].flatMap((w) => [-856.9, -854.1].map((u): Slab => ({ u: [u - 0.09, u + 0.09], w: [w - 0.09, w + 0.09], y0: 0, h: 4.7, tone: "white" }))),
];
const stack = (u: number, w: number): Slab => ({ u: [u - 0.6, u + 0.6], w: [w - 0.6, w + 0.6], y0: 41, h: 7.4, tone: "white" });
const RAD = Math.PI / 180, FRONT = 180 - FACET, FLAT = RADIUS * Math.cos(FACET * RAD / 2);
// One word group for each flat of the bow, read from left to right by someone standing to the southeast.
const curved = (text: string, angle: number, y0: number, width: number, height: number, fg: string): FittedSign => {
  const r = RADIUS * Math.cos(FACET * Math.PI / 360) + 0.08, a = angle * Math.PI / 180;
  return { axis: "u", turn: angle, u: CENTER[0] + r * Math.cos(a), w: CENTER[1] + r * Math.sin(a), y0, width, height, text, bg: "transparent", fg };
};
export const PRESTON: Massing = {
  grid: 6.3,
  baseH: 0,
  volumes: [
    planVolume(preston, 6.1, { solidWall: "medCream" }),
    planVolume(preston, 35.8, { ...brick, y0: 6.1 }),
    box([-883, -828], [94.8, 117.4], 41.1, { y0: 35.8, solidWall: "medPlant" }),
    box([-862, -855], [94.6, 117.6], 43.4, { y0: 41.1, solidWall: "medPlant" }),
    box([-890, -886.5], [120, 126.5], 40.4, { y0: 35.8, solidWall: "medPlant" }),
  ],
  slabs: [canopy, ...COVERED_WALK, ...[99, 103.2, 107.4].flatMap((w) => [stack(-845.5, w), stack(-874.5, w)])],
  signs: [curved("Vanderbilt-Ingram", 180 - FACET, 32.6, 6.6, 1.2, "#fbf7ee"), curved("Cancer Center", 180 - 2 * FACET, 32.6, 5.6, 1.2, "#fbf7ee"),
    curved("Preston Building", 180 - FACET, 4, 6, 0.95, "#40362f")],
  // The entrance is under the building's name, on the flat of the bow that faces Pierce Avenue.
  // The east door is where OpenStreetMap ends the covered walk from the clinic.
  doors: [{ u: -855.5, w: EAST, y: 1.68, axis: "w", width: 2.2, height: 2.6, glazed: true, storefront: true }, { u: CENTER[0] + FLAT * Math.cos(FRONT * RAD), w: CENTER[1] + FLAT * Math.sin(FRONT * RAD), y: 0.42, turn: FRONT, axis: "u", width: 3.2, height: 2.7, glazed: true, storefront: true }],
  walks: [{ points: [[CENTER[0] + FLAT * Math.cos(FRONT * RAD), CENTER[1] + FLAT * Math.sin(FRONT * RAD)], [-912.8, 114.2]], width: 3.6, tone: "sidewalk" }],
  wallBands: [
    // Three tall dark bays bend round the south end between brick piers.
    ...[[0, 3], [3, 6], [6, 9]].map(([a, b]) => ({ path: bow.slice(a!, b! + 1).map(([u, w], i, all): [number, number] => {
      const next = all[i === 0 ? 1 : i - 1]!, trim = i === 0 || i === all.length - 1 ? 0.14 : 0;
      return [u + (next[0] - u) * trim, w + (next[1] - w) * trim];
    }), y: storeys, h: 4.2, glass: "dark" as const, frame: "silver" as const, pitch: 1.7, rails: [1.5, 2.8] })),
    // Long sides: tall slots with paired small windows between them, a white-framed top row and a cream base.
    ...([[[-827, EAST], [-882, EAST]], [[-882, WEST], [-802, WEST]]] as Plan[]).flatMap((path) => [
      { path, y: [11.3], h: 17.6, glass: "dark" as const, frame: "iron" as const, pitch: 1.5, rails: [4.3, 8.6, 12.9], bays: { width: 1.5, every: 9.1 } },
      { path, y: storeys.slice(1, 5), h: 1.4, glass: "bronze" as const, frame: "cream" as const, pitch: 1.5, bays: { width: 1.5, every: 9.1, at: [-3.05, 3.05] } },
      { path, y: [30.4], h: 1.9, glass: "bronze" as const, frame: "cream" as const, pitch: 1.4, bays: { width: 5.9, every: 9.1 } },
      // The east side leaves room for its door.
      ...(path[0]![1] === EAST ? [[path[0]!, [-852.5, EAST]], [[-858.5, EAST], path[1]!]] as Plan[] : [path])
        .map((part): WallBand => ({ path: part, y: [2.6], h: 2.2, glass: "dark", frame: "cream", pitch: 2, bays: { width: 4.4, every: 6.5 } })),
    ]),
  ],
};
