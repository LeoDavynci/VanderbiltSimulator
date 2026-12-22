// Buildings that opened after the OSM snapshot in data/osm, written as OSM ways so the generators treat them like the rest.
// Delete an entry once the real way is in the data. Sources: docs/centennial-park.md.
import { EVENT_PAVILION } from "../../shared/centennialPark";
import { toLatLon } from "../../shared/coords";
import { gridPoint } from "../../shared/grid";

const { id, name, grid, x, z, half: [hu, hw] } = EVENT_PAVILION;
const corners = [[-hu, -hw], [hu, -hw], [hu, hw], [-hu, hw], [-hu, -hw]] as const;

export const ADDED_WAYS = [{
  type: "way", id: Number(id.slice(4)), tags: { building: "yes", name, amenity: "shelter", height: "6.4" },
  geometry: corners.map(([u, w]) => { const [dx, dz] = gridPoint(grid, u, w); return toLatLon({ x: x + dx, z: z + dz }); }),
}];

export const withAdditions = <T>(els: readonly T[]): (T | (typeof ADDED_WAYS)[number])[] => [...els, ...ADDED_WAYS];
