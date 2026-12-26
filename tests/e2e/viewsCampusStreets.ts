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
   "magnolia-tower": "way/761541961", "village-21": "way/544658931", "moxy": "way/301635501",
  "park-plaza-garage": "way/771292911", "burch-flats": "way/778415510", "twenty-grand": "way/592153803",
  "belmont-methodist": "way/1132353495", "upper-room": "way/766475989",
};

// The blocks between 25th Avenue and 18th, north of West End and round Division: the large ones alone, small neighbors together. The first of a list sets the grid.
const BLOCKS: Readonly<Record<string, readonly string[]>> = {
  "elliston-23": ["relation/10691763", "strip/elliston-23-wing"],
  "artison": ["way/592153809"],
  "embassy-suites": ["way/592153795"],
  "university-square": ["way/592153812"],
  "broadview": ["strip/broadview-lyle", "strip/broadview-broadway", "way/683936806", "way/683936807"],
  "eighteenth-deck": ["way/592153801"],
  "2010-west-end": ["way/1390779602"],
  "west-end-row": ["strip/2014-west-end", "strip/2022-west-end", "strip/2028-west-end", "strip/dgx", "way/544053310"],
  "west-end-umc": ["strip/west-end-umc-cloister", "strip/west-end-umc-sanctuary", "strip/west-end-umc-hall", "way/770804610"],
  "cathedral": ["way/543962489", "way/544053312", "way/544053311", "way/544053313"],
  "hampton-west-end": ["way/544658959"],
  "hampton-elliston": ["way/770804615", "way/770804616"],
  "sportsplex-tennis": ["way/347331064", "way/347331063"],
  "terrace-place": ["way/544658975", "way/723536872", "way/544658967", "way/544658974", "way/543962488", "way/544658968", "way/544658973", "way/771275339"],
  "hospitality-house": ["way/662268998", "way/662268991", "way/662268971", "way/662269001", "way/770791890"],
  "office-depot": ["strip/office-depot", "strip/fedex-office", "strip/2304-west-end", "way/837516258", "way/1390777181", "way/770804611", "way/770804613"],
  "2222-elliston": ["strip/2222-elliston", "strip/2222-elliston-east", "way/662615015", "way/770791896"],
  "holiday-inn-express": ["strip/2221-elliston-wing", "strip/2221-elliston", "strip/exit-in", "strip/the-end", "strip/samurai-sushi"],
  "hayes-street": ["way/662618644", "way/662618641"],
  "2325-elliston": ["way/766335462", "way/766335464", "way/347331057"],
  "division-bars": ["way/683962461", "way/683962457", "way/450607577", "way/683962462", "way/683962451", "way/820346883", "way/820346887", "way/683936791", "way/683936786", "way/683936771", "way/683962487", "strip/broadway-wedge-west", "strip/broadway-wedge-middle", "strip/broadway-wedge-east"],
  "broadway-lyle": ["way/683936788", "way/683936790", "strip/bar-roka", "strip/bar-roka-side", "strip/raising-canes"],
  "eighteenth-row": ["way/818000396", "way/818000395", "way/573984091", "way/683936778", "way/683936777", "way/573984090", "way/573984089", "way/683962465", "way/683962466", "way/573984102", "way/573984100", "way/683936779", "way/818000388"],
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
