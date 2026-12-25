// Pure: which photo scan each surface of the campus gets in the Hyper style.
import { CONFIG } from "../core/config";

const S = CONFIG.hyper.scans;
export type SurfaceName = keyof typeof S;
export const SURFACE_NAMES = Object.keys(S) as SurfaceName[];
export const layerOf = (name: SurfaceName): number => SURFACE_NAMES.indexOf(name);

type Rgb = readonly number[];

/** What a named color stands for, first match wins. The names are the tones in CONFIG and shared/, such as calhounBrick or bensonSlate. */
const BY_NAME: readonly (readonly [RegExp, SurfaceName])[] = [
  [/pool|water|glass|pane|curtain|window|screen|mirror/i, "glass"],
  [/brick|clinker/i, "brick"],
  [/slate|shingle|mansard|hip|spire/i, "slate"],
  [/copper|verdigris|metal|tin\b|tin$|bronze|iron|steel|silver|aluminium|mullion|frame|rail|pole|grate|gold|ridge|lamp/i, "metal"],
  [/turf|lawn|grass|sedge|plant(?!Maroon|Pink|Rust)|ivy|hedge|^green$/i, "grass"],
  [/mulch|soil|dirt|bed$|clay/i, "soil"],
  [/straw|litter|leaf/i, "litter"],
  [/gravel|sand|rust$|olive$/i, "gravel"],
  [/aggregate|pebble/i, "aggregate"],
  [/road|asphalt|track/i, "asphalt"],
  [/oak|wood|deck|bench|door|soffit|plank/i, "wood"],
  [/concrete|paving|walk|court|curb|steps|plaza|sidewalk|precast|apron|riser/i, "concrete"],
  [/rock/i, "ashlar"],
  [/stone|trim|carved|granite|cream|jamb|cap|white/i, "stone"],
];
export const surfaceNamed = (name: string): SurfaceName => BY_NAME.find(([re]) => re.test(name))?.[1] ?? "plaster";

const INDOORS: readonly (readonly [RegExp, SurfaceName])[] = [
  [/glass|window|screen|mirror/i, "glass"],
  [/brick|firebox/i, "brick"],
  [/carpet|rug|felt|fabric|chair|couch|sofa|cushion|bed|book|leather|curtain/i, "carpet"],
  [/oak|wood|walnut|maple|mahogany|plank|herringbone|door|desk|table|bench/i, "planks"],
  [/stoneWall|limestone|hearth|concrete/i, "stone"],
  [/tile|terrazzo|mosaic|granite|stone|subway|grout/i, "tile"],
  [/steel|iron|metal|bronze|brass|truss|rail|frame/i, "metal"],
];
/** The same for rooms, where a plain "floor" is boards when its color is warm and tiles when it is grey. */
export function indoorSurface(name: string, [r, , b]: Rgb): SurfaceName {
  return INDOORS.find(([re]) => re.test(name))?.[1] ?? (/floor|stair/i.test(name) ? (r! - b! > 0.12 ? "planks" : "tile") : "plaster");
}

/** The scan for a painted wall kind. */
export function wallSurface(wall: string): SurfaceName {
  if (/^(greek_west_stone|stone_kirkland|stone_owen|stone_law_base|stone_scarritt|stone_house)/.test(wall)) return "ashlar";
  if (/brick|sportsplex_brick|cat_podium/.test(wall)) return "brick";
  if (/stone|adelicia_podium/.test(wall)) return "stone";
  if (/concrete|garage/.test(wall)) return "concrete";
  return "plaster";
}

const isRgb = (v: unknown): v is Rgb => Array.isArray(v) && v.length >= 3 && v.length <= 4 && v.every((n) => typeof n === "number" && n >= 0 && n <= 1.01);
const GENERIC = /^(colors?|base|line|joint|palette|deep|dark|light|face|shade)$/; // fields that do not say what the thing is
/** Every named color inside a config block. */
function named(block: unknown, out: [string, Rgb][] = [], name = ""): [string, Rgb][] {
  if (isRgb(block)) out.push([name, block]);
  else if (block && typeof block === "object") for (const [k, v] of Object.entries(block)) named(v, out, Array.isArray(block) || GENERIC.test(k) ? name : k);
  return out;
}

const key = (r: number, g: number, b: number): number => (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);

/** Names a vertex color by the palette it was picked from. Colors the palettes do not hold, such as shaded copies, go by the closest hue. */
export function surfaceLookup(blocks: readonly unknown[], pick: (name: string, color: Rgb) => SurfaceName = surfaceNamed, exact: Readonly<Record<string, Rgb>> = {}, exactPick = pick): (r: number, g: number, b: number) => number {
  const known = new Map<number, number>(), tones: { h: Rgb; lum: number; layer: number }[] = [];
  const hue = (r: number, g: number, b: number): { h: Rgb; lum: number } => { const lum = Math.max(1e-3, (r + g + b) / 3); return { h: [r / lum, g / lum, b / lum], lum }; };
  for (const block of blocks) for (const [name, c] of named(block)) {
    const k = key(c[0]!, c[1]!, c[2]!);
    if (known.has(k)) continue;
    const layer = layerOf(pick(name, c));
    known.set(k, layer);
    tones.push({ ...hue(c[0]!, c[1]!, c[2]!), layer });
  }
  // Exact colors only: these name themselves without drawing any other shade toward them.
  for (const [name, c] of Object.entries(exact)) { const k = key(c[0]!, c[1]!, c[2]!); if (!known.has(k)) known.set(k, layerOf(exactPick(name, c))); }
  return (r, g, b) => {
    const k = key(r, g, b), hit = known.get(k);
    if (hit !== undefined) return hit;
    const a = hue(r, g, b);
    let best = Infinity, layer = 0;
    for (const t of tones) {
      const d = Math.hypot(a.h[0]! - t.h[0]!, a.h[1]! - t.h[1]!, a.h[2]! - t.h[2]!) + 0.35 * Math.abs(Math.log(a.lum / t.lum));
      if (d < best) { best = d; layer = t.layer; }
    }
    known.set(k, layer);
    return layer;
  };
}

/** What the trim on Lower Broadway is made of, by the tone it is painted in (CONFIG.broadway.tones). */
export const broadwaySurface = (tone: string): SurfaceName => /^(red|orange|brown|dark|gray|tan|purple|white|pink|cream|redPaint)$/.test(tone) ? "brick" : /wood|plank/i.test(tone) ? "wood" : /^(steel|roofTin|brass|copperRed)$/.test(tone) ? "metal" : tone === "turf" ? "grass" : tone === "stone" ? "stone" : tone === "concrete" ? "concrete" : "plaster";

/** Names the vertex colors of buildings and everything built outdoors. */
export const campusLookup = (): ReturnType<typeof surfaceLookup> => surfaceLookup([CONFIG.paths.colors, CONFIG.pathStyle, CONFIG.ground, CONFIG.massing, CONFIG.facade], surfaceNamed, CONFIG.broadway.tones, broadwaySurface);
/** Names the vertex colors of every fitted interior. */
export const indoorLookup = (): ReturnType<typeof surfaceLookup> =>
  surfaceLookup([...Object.entries(CONFIG).filter(([k]) => k.endsWith("Interior")).map(([, v]) => v), CONFIG.residence, CONFIG.arena], indoorSurface, { ...CONFIG.casaRosa.floors, ...CONFIG.honkyTonk.floors });

/** One layer number per vertex, from its color. */
export function tagVertices(colors: ArrayLike<number>, at: (r: number, g: number, b: number) => number): Float32Array {
  const scale = colors instanceof Uint8Array ? 1 / 255 : 1, out = new Float32Array(colors.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = at(colors[i * 4]! * scale, colors[i * 4 + 1]! * scale, colors[i * 4 + 2]! * scale);
  return out;
}

/** How the Hyper shader treats a material, by its name. `scan` fixes one layer, "tagged" reads it per vertex, null keeps the drawn color only. */
export interface HyperLook { kind: "ground" | "solid" | "room" | "leaf" | "blade" | "person" | "plain"; scan: SurfaceName | "tagged" | null; rough: number; metal: number; keepColor?: boolean }
export function hyperLook(name: string): HyperLook {
  const look = (kind: HyperLook["kind"], scan: HyperLook["scan"], rough = 0.8, metal = 0): HyperLook => ({ kind, scan, rough, metal });
  if (name === "terrainMat") return look("ground", "grass", 0.9);
  if (name === "paths") return look("ground", "tagged");
  if (name === "aggregatePaths") return look("ground", "aggregate");
  if (/^(brick|promenade)Paths$/.test(name)) return { ...look("ground", "stone"), keepColor: true };
  if (/^(roofs|roofDetail|siteDetail|westEndTowerStone|parkMonuments)$/.test(name)) return look("solid", "tagged");
  if (/^buildingLobby$|Finish$/.test(name)) return look("room", "tagged", 0.7);
  if (/^facadeMat_/.test(name)) return look("solid", wallSurface(name.slice(10)));
  if (name === "foliage") return look("leaf", "bark", 0.55);
  if (name === "shrubFoliage") return look("leaf", null, 0.55);
  if (/^(conditionOfManStone|buttrickGranite)$/.test(name)) return look("solid", "stone");
  if (name === "propWood") return look("solid", "wood");
  if (/^(lampPole|signals|signPost|plantIron|betaIron)$/.test(name)) return look("plain", null, 0.42);
  if (/^grass\w*Mat$/.test(name)) return look("blade", null, 0.6);
  if (/^real(Avatar|Crowd)$/.test(name)) return look("person", null, 0.8); // realistic bodies, see personLook.ts
  if (/^(avatar|crowd|standCrowd|chancellorMat|mrCMat)$/.test(name)) return look("person", null, 0.62);
  if (/^(car|rides|remoteRides|crowdRides|playerHeli|heli|fsae\w*|kart\w*)$/i.test(name)) return look("plain", null, 0.28);
  if (/bronze|statue|sculpture|cylinder/i.test(name)) return look("plain", null, 0.38, 1);
  if (name === "windows") return look("plain", null, 0.08);
  return look("plain", null);
}
