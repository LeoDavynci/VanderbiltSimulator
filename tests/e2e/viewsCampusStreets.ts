import { readFileSync } from "node:fs";
import { toGrid } from "../../shared/grid";
import { fitViews, type FitSpot } from "./fitViews";
import type { View } from "./views";

// Cameras the reference pictures were taken from, for buildings whose outline or height has changed since.
const FRAMED: Readonly<Record<string, FitSpot>> = {
  "moore-building": { grid: 7.696, u: 176.377, w: 566.321, reach: 77, height: 70 },
  "tristar-garage": { grid: 58.999, u: -170.923, w: -585.136, reach: 140.606, height: 19.6 },
  "nineteenth-division": { grid: 7.701, u: 296.421, w: 630.506, reach: 98.603, height: 24.4 },
  "morris-apartments": { grid: 7.704, u: 196.861, w: 630.692, reach: 91.005, height: 24 },
  "eighteenth-chet": { grid: 8.203, u: 207.337, w: 738.953, reach: 88.104, height: 31.2 },
};

// The larger buildings of the streets round campus (shared/strips), scored with the building-fit rubric. Their cameras come from the map outline.
const BUILDINGS: Readonly<Record<string, string>> = {
  "moore-building": "way/1115328363", "tristar-garage": "way/770792262", "parthenon-towers": "way/633674380", "park-plaza-east": "way/770808683",
  "eighteenth-chet": "way/771221833", "park-plaza-west": "way/340808722", "nineteenth-division": "way/683936767", "morris-apartments": "way/575904277",
  "embassy-suites": "way/592153795", "magnolia-tower": "way/761541961", "village-21": "way/544658931", "artison": "way/592153809", "moxy": "way/301635501",
  "park-plaza-garage": "way/771292911", "2010-west-end": "way/1390779602", "burch-flats": "way/778415510", "twenty-grand": "way/592153803",
  "belmont-methodist": "way/1132353495", "upper-room": "way/766475989", "elliston-23": "relation/10691763",
};

/** The grid of the longest wall, and the box round the outline in it. */
export function spotOf(ring: readonly (readonly [number, number])[], height: number): FitSpot {
  let long = 0, grid = 0;
  ring.forEach(([x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]!, l = Math.hypot(a - x, b - z); if (l > long) { long = l; grid = ((Math.atan2(a - x, b - z) * 180) / Math.PI + 360) % 90; } });
  const at = ring.map(([x, z]) => toGrid(grid, x, z)), us = at.map((p) => p[0]), ws = at.map((p) => p[1]), span = (l: number[]): number => Math.max(...l) - Math.min(...l), mid = (l: number[]): number => (Math.max(...l) + Math.min(...l)) / 2;
  return { grid, u: mid(us), w: mid(ws), reach: Math.max(30, span(us), span(ws), height * 1.1), height };
}
const map = new Map((JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: [number, number][]; height: number }[]).map((b) => [b.id, b]));
export const CAMPUS_STREETS_VIEWS: View[] = Object.entries(BUILDINGS).flatMap(([slug, id]) => { const b = map.get(id); return b ? fitViews(slug, FRAMED[slug] ?? spotOf(b.footprint, b.height)) : []; });
