import { downtown, street, toStreet } from "./frame";

/** The top of the river bank as [u, w]: a railing runs along it. */
export const RIVER_WALL: readonly (readonly [number, number])[] = [[305, -92], [306, -80], [307, -40], [312, -26], [325.5, -18], [326, 0], [334, 38], [335.5, 60], [338, 88], [347, 118], [350, 128]];

// The playable strip is smaller than the terrain and scenery. Stop just inside the riverside railing.
export const STRIP = { west: -405, north: -87, south: 102 } as const;
export function eastEdge(w: number): number {
  for (let i = 1; i < RIVER_WALL.length; i++) {
    const [u0, w0] = RIVER_WALL[i - 1]!, [u1, w1] = RIVER_WALL[i]!;
    if (w <= w1) return u0 + (u1 - u0) * (w - w0) / (w1 - w0) - 0.5;
  }
  return RIVER_WALL.at(-1)![0] - 0.5;
}

export const stripOutline = [
  street(STRIP.west, STRIP.north), street(eastEdge(STRIP.north), STRIP.north),
  ...RIVER_WALL.filter(([, w]) => w > STRIP.north && w < STRIP.south).map(([u, w]) => street(u - 0.5, w)),
  street(eastEdge(STRIP.south), STRIP.south), street(STRIP.west, STRIP.south),
];

/** Null means no correction. Slide along the edge instead of resetting to a spawn point. */
const roadHalfWidth = 16;
export function stripCorrection(x: number, z: number, onFoot = false): [number, number] | null {
  if (!downtown(x)) return null;
  const [u, w] = toStreet(x, z);
  // Main now joins the campus road to the strip. Leave the carriageway and
  // sidewalks open, sliding onto the closer edge at either entrance corner.
  if (u < STRIP.west) {
    if (Math.abs(w) <= roadHalfWidth + 1e-6) return null;
    if (Math.abs(w) - roadHalfWidth < STRIP.west - u) return street(u, Math.sign(w) * roadHalfWidth);
  }
  const side = Math.min(STRIP.south, Math.max(STRIP.north, w));
  const along = Math.min(onFoot ? swimLimit : eastEdge(side), Math.max(STRIP.west, u));
  return Math.abs(u - along) + Math.abs(w - side) > 1e-6 ? street(along, side) : null;
}

export const FAR_BANK = { u: [462, 640], w: [-330, 330], y: [-47.9, -40.5], water: -47.25, shore: 302, cell: 6, trees: 110, stadium: { u: 600, w: 60, rx: 62, rz: 100, h: 34 } } as const;
const swimLimit = FAR_BANK.u[0] - 2;
export const swimOutline = [
  street(-610, -roadHalfWidth), street(STRIP.west, -roadHalfWidth),
  street(STRIP.west, STRIP.north), street(swimLimit, STRIP.north),
  street(swimLimit, STRIP.south), street(STRIP.west, STRIP.south),
  street(STRIP.west, roadHalfWidth), street(-610, roadHalfWidth),
];

export const riverSteps = { top: -39.55, fall: 0.645, start: 307, landing: 337, end: 340, center: -67.5, width: 3 } as const;

/** The river sheet continues past the last terrain chunk. Keep the stadium scenery beyond reach. */
export function overRiver(x: number, z: number): boolean {
  if (!downtown(x)) return false;
  const [u, w] = toStreet(x, z);
  return w >= STRIP.north - .01 && w <= STRIP.south + .01 && u >= riverSteps.end && u <= swimLimit + .01;
}

/** Support only from below. Terrain, docks and bridges above this surface still win. */
export function riverFloor(x: number, z: number): number {
  if (!downtown(x)) return -Infinity;
  const [u, w] = toStreet(x, z), s = riverSteps;
  if (u < s.start - 2 || w < STRIP.north - 1 || w > STRIP.south + 1) return -Infinity;
  if (w >= -89 && w <= -46 && u < s.end + 6) {
    if (u < s.start) return s.top + (u - s.start) * .25;
    if (u < s.landing) {
      const step = Math.abs(w - s.center) <= s.width / 2 ? .75 : 3;
      return s.top - Math.floor((u - s.start) / step) * step * s.fall / 3;
    }
    if (u < s.end) return -46;
    if (Math.abs(w - s.center) <= s.width / 2) return -46 - (1 + Math.floor((u - s.end) / .75)) * s.fall / 4;
  }
  return u >= s.end ? FAR_BANK.water - .06 : -Infinity;
}
