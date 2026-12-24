// Corrections to the mapped road data, read off the city's 2026 aerial. tools/build/roads.ts applies them.
import type { Control } from "./roads";

/** at: the junction (local meters). stops: for control "stop", the headings (degrees, as driven) that have a sign. */
export interface JunctionFix { at: readonly [number, number]; control: Control; stops?: readonly number[]; why: string }
export const JUNCTION_FIXES: readonly JunctionFix[] = [
  { at: [-1389.7, 525.66], control: "none", why: "28th Avenue North: the city lists a light at Road A, but the road is not there yet: plain street" },
  { at: [-858.34, -1592.58], control: "stop", stops: [52], why: "Hillside Drive / Overlook Drive: a quiet bend, only the side street would stop" },
  { at: [-489.01, 607.52], control: "allWay", why: "23rd Avenue North / Murphy Avenue: stop bar on 23rd as well" },
  { at: [-414.23, -1491.12], control: "allWay", why: "Fairfax Avenue / 25th Avenue South: stop bars on all three arms" },
  { at: [-178.07, -627.53], control: "allWay", why: "Highland Avenue / 24th Avenue South: stop bar on 24th as well, crosswalks on three sides" },
  { at: [57.22, -531.77], control: "none", why: "Garland Avenue: turning circle" },
  { at: [742.2, -1546.32], control: "none", why: "Acklen Circle: campus loop, no bars" },
  { at: [753.49, -1528.93], control: "none", why: "Acklen Circle: campus loop, no bars" },
  { at: [462.53, -479.87], control: "allWay", why: "Edgehill Avenue / 19th Avenue South / Magnolia Circle: stop bars on both sides of Edgehill" },
  { at: [502.36, -1684.24], control: "allWay", why: "Portland Avenue / 18th Avenue South: stop bars on all arms" },
  { at: [640.75, -501.81], control: "allWay", why: "Edgehill Avenue / 18th Avenue South: stop bars on all four arms" },
  { at: [651.58, -1447.13], control: "stop", stops: [7], why: "Belmont Boulevard / Acklen Avenue: Belmont Boulevard ends here" },
];

/** Corners the aerial could not settle. They keep what the map and the rules say, and docs/road-report.md lists them. */
export const UNSURE: readonly { at: readonly [number, number]; why: string }[] = [
  { at: [-931.75, -700.62], why: "no stop bars to be seen" }, // 30th Avenue South / Vanderbilt Place
  { at: [-858.34, -1592.58], why: "trees over the road" }, // Hillside Drive / Overlook Drive
  { at: [-489.01, 607.52], why: "half hidden by the footbridge" }, // 23rd Avenue North / Murphy Avenue
  { at: [-431.89, 515.35], why: "the bars are worn" }, // 23rd Avenue North / Patterson Street
  { at: [-381.96, 52.03], why: "in shade" }, // Elliston Place / 24th Avenue North
  { at: [-225.42, -1347.93], why: "in shade" }, // Acklen Avenue / 24th Avenue South
  { at: [-212.51, -1237.26], why: "trees over the road" }, // Belcourt Avenue / 24th Avenue South
  { at: [-178.07, -627.53], why: "the bars are worn" }, // Highland Avenue / 24th Avenue South
  { at: [-169.14, -549.05], why: "trees over the road" }, // Garland Avenue / 24th Avenue South
  { at: [-4.85, -1644.89], why: "no stop bars to be seen" }, // Calhoun Avenue / Portland Avenue
  { at: [175.32, -1281.78], why: "bars on 21st may be yield lines for the crosswalk" }, // 21st Avenue South / Belcourt Avenue
  { at: [178.45, -1252.64], why: "bars on 21st may be yield lines for the crosswalk" }, // 21st Avenue South / Belcourt Avenue
  { at: [287.93, -1394.89], why: "no stop bars to be seen" }, // 20th Avenue South / Acklen Avenue
  { at: [437.7, 50.86], why: "in shade" }, // Chet Atkins Place / 20th Avenue South
  { at: [651.58, -1447.13], why: "no stop bars to be seen" }, // Belmont Boulevard / Acklen Avenue
  { at: [724.35, 49.76], why: "in shade" }, // 18th Avenue South / Chet Atkins Place
];

/** OSM tags to add or replace, by way id. */
export const WAY_FIXES: Readonly<Record<string, Readonly<Record<string, string>>>> = {};

/** Signals mapped as two that work as one, by a point near each. */
export const ONE_SIGNAL: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [
  [[-502, -138], [-532, -155]], // West End at 25th Avenue South and at Elliston Place, one crossing 35 m long
];
