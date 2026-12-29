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
  "elliston-23": { grid: 41.902, u: -57.52, w: -384.03, reach: 129.21, height: 20.7 },
  "artison-18th": { grid: 8.199, u: 207.19, w: 679.16, reach: 83.30, height: 21.8 },
  "embassy-suites": { grid: 59.009, u: 703.98, w: 53.26, reach: 70.00, height: 36.4 },
  "university-square-condos": { grid: 53.204, u: 500.88, w: 374.55, reach: 136, height: 15.85 },
  "broadview": { grid: 58.999, u: 515.05, w: 23.20, reach: 112.44, height: 26.4 },
  "eighteenth-deck": { grid: 8.202, u: 104.64, w: 739.16, reach: 78.50, height: 8.4 },
  "2010-west-end": { grid: 58.903, u: 368.59, w: -186, reach: 125, height: 84 },
  "west-end-row": { grid: 58.900, u: 295.05, w: -135.47, reach: 112.17, height: 6.6 },
  "west-end-umc": { grid: 58.892, u: -71.43, w: -191.51, reach: 121.81, height: 13.4 },
  "cathedral-block": { grid: 59.001, u: 378.68, w: -104.13, reach: 123.30, height: 15.8 },
  "hampton-west-end": { grid: 59.000, u: 503.03, w: -87.17, reach: 52.40, height: 16.7 },
  "hampton-elliston": { grid: 58.501, u: -250.56, w: -330.68, reach: 81.63, height: 5.2 },
  "sportsplex-tennis": { grid: 76.994, u: -537.80, w: -449.85, reach: 108.31, height: 7.4 },
  "office-depot": { grid: 58.895, u: -165.29, w: -219.97, reach: 127.62, height: 13 },
  "holiday-inn-express": { grid: 58.504, u: 64.72, w: -333.65, reach: 104.36, height: 27.2 },
  "hayes-street": { grid: 58.504, u: 129.70, w: -291.55, reach: 105.10, height: 20.6 },
  "broadway-lyle-shops": { grid: 42.004, u: 583.41, w: 208.44, reach: 86.11, height: 5.6 },
  "elliston-mural-deck": { grid: 58.5, u: -8, w: -428, reach: 75, height: 10 },
  "2222-elliston": { grid: 58.500, u: -33.23, w: -358.57, reach: 102.60, height: 13.2 },
  "2325-elliston": { grid: 46.004, u: -205.97, w: -296.50, reach: 155.91, height: 12.5 },
  "901-eighteenth": { grid: 8.175, u: 136.16, w: 687.87, reach: 30.00, height: 6.3 },
  "brandau-place": { grid: 58.501, u: -113.14, w: -423.91, reach: 88.34, height: 6.8 },
  "broadway-wedge-bars": { grid: 42.002, u: 354.85, w: 228.03, reach: 47.21, height: 9.9 },
  "division-bars": { grid: 55.496, u: 493.00, w: 177.36, reach: 137.15, height: 23.2 },
  "division-east": { grid: 55.486, u: 589.46, w: 146.70, reach: 97.36, height: 11.8 },
  "eighteenth-row": { grid: 55.495, u: 746.55, w: 191.09, reach: 88.83, height: 6.6 },
  "eighteenth-townhouses": { grid: 8.191, u: 289.04, w: 678.12, reach: 75.21, height: 16.2 },
  "hospitality-house": { grid: 59.003, u: -347.30, w: -347.88, reach: 91.91, height: 9.9 },
  "nineteenth-offices": { grid: 7.707, u: 105.34, w: 583.55, reach: 43.10, height: 11.4 },
  "terrace-place": { grid: 58.493, u: 348.86, w: 53.08, reach: 113.70, height: 15.2 },
  "university-catholic": { grid: 58.499, u: 404.22, w: -50.70, reach: 37.20, height: 7.6 },
};

// The larger buildings of the streets round campus (shared/strips), scored with the building-fit rubric. Their cameras come from the map outline.
const BUILDINGS: Readonly<Record<string, string>> = {
  "moore-building": "way/1115328363", "tristar-garage": "way/770792262", "parthenon-towers": "way/633674380", "park-plaza-east": "way/770808683",
  "eighteenth-chet": "way/771221833", "park-plaza-west": "way/340808722", "nineteenth-division": "way/683936767", "morris-apartments": "way/575904277",
   "magnolia-tower": "way/761541961", "village-21": "way/544658931", "moxy": "way/301635501",
  "park-plaza-garage": "way/771292911", "burch-flats": "way/778415510", "twenty-grand": "way/592153803",
  "belmont-methodist": "way/1132353495", "upper-room": "way/766475989",
};

// The blocks between 25th Avenue and 18th, north of West End and round Division: the large ones alone, small neighbors together. The first of a list sets the grid.
const BLOCKS: Readonly<Record<string, readonly string[]>> = {
  "elliston-23": ["relation/10691763", "strip/elliston-23-wing"],
  "artison-18th": ["way/592153809"],
  "embassy-suites": ["way/592153795"],
  "university-square-condos": ["way/592153812"],
  "broadview": ["strip/broadview-lyle", "strip/broadview-broadway", "way/683936806", "way/683936807"],
  "eighteenth-deck": ["way/592153801"],
  "2010-west-end": ["way/1390779602"],
  "west-end-row": ["strip/2014-west-end", "strip/2022-west-end", "strip/2028-west-end", "strip/dgx", "way/544053310"],
  "west-end-umc": ["strip/west-end-umc-cloister", "strip/west-end-umc-sanctuary", "strip/west-end-umc-hall"],
  "cathedral-block": ["way/543962489", "way/544053312", "way/544053311", "way/544053313"],
  "hampton-west-end": ["way/544658959"],
  "hampton-elliston": ["way/770804615", "way/770804616"],
  "sportsplex-tennis": ["way/347331064", "way/347331063"],
  "terrace-place": ["way/544658975", "way/723536872", "way/544658967", "way/544658974", "way/544658968", "way/771275339"],
  "hospitality-house": ["way/662268998", "way/662268991", "way/662268971", "way/662269001"],
  "office-depot": ["strip/office-depot", "strip/fedex-office", "strip/2304-west-end", "way/837516258", "way/1390777181", "way/770804611", "way/770804613", "way/770804610"],
  "elliston-mural-deck": ["strip/elliston-mural-deck", "strip/elliston-old-house"],
  "2222-elliston": ["strip/2222-elliston", "way/662615015"],
  "holiday-inn-express": ["strip/2221-elliston-wing", "strip/2221-elliston", "strip/exit-in", "strip/the-end", "strip/samurai-sushi"],
  "hayes-street": ["way/662618644", "way/662618641"],
  "2325-elliston": ["way/766335462", "way/766335464", "way/347331057"],
  "division-bars": ["way/683962461", "way/683962457", "way/450607577", "way/683962451", "way/820346883", "way/820346887"],
  "broadway-lyle-shops": ["way/683936788", "way/683936790", "strip/bar-roka", "strip/bar-roka-side", "strip/raising-canes"],
  "eighteenth-row": ["way/683936779", "way/573984091", "way/683936777", "way/573984102", "way/573984100"],
  "university-catholic": ["way/543962488", "way/544658973"],
  "brandau-place": ["way/770791890", "way/770791896"],
  "division-east": ["way/683936771", "way/683936786", "way/683936791", "way/683962462"],
  "broadway-wedge-bars": ["strip/broadway-wedge-west", "strip/broadway-wedge-middle", "strip/broadway-wedge-east"],
  "nineteenth-offices": ["way/683962487"],
  "eighteenth-townhouses": ["way/683962465", "way/683962466", "way/818000396", "way/818000395", "way/573984090", "way/573984089"],
  "901-eighteenth": ["way/818000388"],
};

/** The grid of the longest wall, and the box round the outline in it. */
export function spotOf(ring: readonly (readonly [number, number])[], height: number, all = ring): FitSpot {
  let long = 0, grid = 0;
  ring.forEach(([x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]!, l = Math.hypot(a - x, b - z); if (l > long) { long = l; grid = ((Math.atan2(a - x, b - z) * 180) / Math.PI + 360) % 90; } });
  const at = all.map(([x, z]) => toGrid(grid, x, z)), us = at.map((p) => p[0]), ws = at.map((p) => p[1]), span = (l: number[]): number => Math.max(...l) - Math.min(...l), mid = (l: number[]): number => (Math.max(...l) + Math.min(...l)) / 2;
  return { grid, u: mid(us), w: mid(ws), reach: Math.max(30, span(us), span(ws), height * 1.1), height };
}
const map = new Map((JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: [number, number][]; height: number }[]).map((b) => [b.id, b]));
const alone = Object.entries(BUILDINGS).map(([slug, id]) => [slug, [id]] as const);
export const CAMPUS_STREETS_VIEWS: View[] = [...alone, ...Object.entries(BLOCKS)].flatMap(([slug, ids]) => {
  const list = ids.flatMap((id) => map.get(id) ?? []), first = list[0];
  return first ? fitViews(slug, FRAMED[slug] ?? spotOf(first.footprint, Math.max(...list.map((b) => b.height)), list.flatMap((b) => b.footprint))) : [];
});
