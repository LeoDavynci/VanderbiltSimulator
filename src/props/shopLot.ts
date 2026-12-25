// Pure: keeps street and crowd benches off the bookstore's lot, walk and terrace, where the fit lays its own ground (shared/fitBookstore.ts).
import { BOOKSTORE, WEST_END_2525 } from "../../shared/fitBookstore";
import { toGrid } from "../../shared/grid";
import { pointInRing } from "../world/buildingParts";

const RINGS = [
  ...BOOKSTORE.massing!.groundPaint!.filter((paint) => paint.paved),
  ...[BOOKSTORE.massing!, WEST_END_2525].flatMap((fit) => fit.pavements!.filter((p) => p.tone !== "mulch")),
].map(({ points }) => points);
const WALK = { u: [-642, -516.9], w: [-105.6, -100] } as const; // the shops' walk is a slab, not a pavement

export function onShopLot(x: number, z: number): boolean {
  const [u, w] = toGrid(BOOKSTORE.massing!.grid, x, z);
  return (u > WALK.u[0] && u < WALK.u[1] && w > WALK.w[0] && w < WALK.w[1]) || RINGS.some((ring) => pointInRing(u, w, ring));
}
