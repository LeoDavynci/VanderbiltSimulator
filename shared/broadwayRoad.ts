// The one road from campus to Lower Broadway: Broadway itself, from the split with West End Avenue to the start of the built strip.
// Read off OpenStreetMap, local meters. tools/python/road_terrain.py reads the two constants below out of this file.
export const ROAD_LINE: readonly (readonly [number, number])[] = [[500, 240], [572, 318], [614, 367], [690, 452], [746, 514], [797, 571], [897, 679], [1102, 790], [1184, 833], [1339, 916], [1442, 971], [1687, 1100], [1747, 1131], [1860, 1191], [1890, 1207]];
/** Ground is baked, and buildings stand, this far each side of the line, meters. */
export const ROAD_MARGIN = 60;

/** Distance from a point to the road line, meters. */
export function fromRoad(x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < ROAD_LINE.length; i++) {
    const [ax, az] = ROAD_LINE[i - 1]!, [bx, bz] = ROAD_LINE[i]!;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return best;
}
