// Rule-based looks for buildings outside Vanderbilt with no hand fit, so they do not all repeat one window.
// Picked from the OSM id, so a building looks the same on every load. Pure, no I/O.
import type { BuildingSpec, RoofTone } from "./buildingSpecs";
import { SEEN_WALLS } from "./seenWalls";
import { VANDERBILT_IDS } from "./vanderbiltIds";

const HOUSE = ["var_house_white", "var_house_blue", "var_house_brick", "var_house_sage"];
const SHOP = ["var_shop_cream", "var_shop_charcoal", "var_mid_red"];
const BLOCK = ["var_mid_buff", "var_mid_red", "var_office_grey"];
// Roofs as seen from above round campus: about as many gray as brown and dark ones, a few tan. Undefined keeps the plain gravel of a flat roof.
const PITCHED: readonly RoofTone[] = ["shingleGray", "shingleBrown", "shingleCharcoal", "shingleGray", "shingleTan", "slate", "shingleBrown"];
const FLAT: readonly (RoofTone | undefined)[] = ["membrane", "membrane", undefined, "tarRoof", "gravel"];
export const roofFor = (id: string, pitched: boolean): RoofTone | undefined => { const h = hashId(id) >>> 4; return pitched ? PITCHED[h % PITCHED.length] : FLAT[h % FLAT.length]; };
const BAYS = [3, 3.6, 4.4]; // window spacing in meters, costs no extra draw calls
export const HOUSE_MAX_AREA = 350; // m2

export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

const BLANK_ONE_IN = 4;
/** Some window columns are solid wall, so a face is not one unbroken grid. Height is ignored: the whole column goes. */
export const blankColumn = (x: number, z: number): boolean => hashId(`${Math.round(x)},${Math.round(z)}`) % BLANK_ONE_IN === 0;

export interface Variety { wall: string; groundWall?: string; bayWidth: number }

export function varietyFor(spec: Pick<BuildingSpec, "id" | "source" | "family" | "name">, area: number): Variety | undefined {
  const { id, source, family, name } = spec;
  if (source === "landmark" || VANDERBILT_IDS.has(id) || family === "F2" || family === "F8" || family === "F11") return undefined;
  const h = hashId(id);
  const pick = (list: readonly string[]) => list[h % list.length]!;
  const bayWidth = BAYS[(h >>> 8) % BAYS.length]!;
  const seen = SEEN_WALLS[id];
  const looked = (v: Variety): Variety => (seen ? { ...v, wall: seen } : v);
  if (/garage|parking/i.test(name ?? "")) return { wall: "var_garage", bayWidth: 4.4 };
  if ((family === "F7" || family === "F10") && area < HOUSE_MAX_AREA) return looked({ wall: pick(HOUSE), bayWidth });
  const shop = family === "F9" && area < 1500;
  const wall = pick(shop ? SHOP : BLOCK);
  // Shops and about half of the larger blocks get glass at street level.
  return looked(shop || (h >>> 16) % 2 ? { wall, groundWall: "var_storefront", bayWidth } : { wall, bayWidth });
}
