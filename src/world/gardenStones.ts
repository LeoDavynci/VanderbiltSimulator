// Garland rock garden stones: the fluted column section, the petrified log, the stacked pedestal, and the shaped rocks.
// Pure geometry, no Babylon imports. Local axes: x across, y up from the ground, z along; meters.
import type { Boulder, GardenStoneKind, RockShape } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import type { MeshData, V } from "./buildingGeometry";
import { addCarvedRock } from "./carvedRock";
import { addStoneFace, faceNormal, fbm, hash3, type Mineral, mineralOf, noise3, smooth, type StonePlace, type StonePoint } from "./rockMineral";

export interface GardenStone extends StonePlace {
  size: readonly [number, number, number]; kind: GardenStoneKind; seed: number; shape?: RockShape; drop?: number;
  far?: boolean; // the light version: fewer faces, no veins
}
/** Kinds drawn here; the rest stay with addBoulder. */
export const isGardenStone = (b: Boulder): b is Boulder & { kind: GardenStoneKind } => b.kind in CONFIG.boulders.minerals || b.kind === "pillar" || b.kind === "log" || b.kind === "pedestal";

const TAU = Math.PI * 2;
/** Rings or sides of a turned stone, far fewer in the light version. */
const cuts = (s: GardenStone, n: number): number => s.far ? Math.max(4, Math.round(n / CONFIG.siteLod.stoneSkin)) : n;
const BLOCK: RockShape["planes"] = [[1, 0, 0, 1], [-1, 0, 0, 1], [0, 0, 1, 1], [0, 0, -1, 1], [0, 1, 0, 1]];

/** Skin a grid of rings (each a loop of points) into stone faces; the last ring closes on a single point. */
function skin(m: MeshData, place: StonePlace, rings: V[][], seed: number, mineral: (i: number, p: V) => Mineral, out: (i: number, j: number) => V, at?: (p: V) => StonePoint): void {
  let face = 0;
  for (let i = 0; i + 1 < rings.length; i++) {
    const a = rings[i]!, b = rings[i + 1]!, n = a.length;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, quad = [a[j]!, a[k]!, b[k]!, b[j]!] as const;
      for (const pts of [[quad[0], quad[1], quad[2]], [quad[0], quad[2], quad[3]]] as [V, V, V][]) {
        const nn = faceNormal(...pts, out(i, j));
        if (nn) addStoneFace(m, place, pts, nn, mineral(i, pts[0]), seed, face, at);
        face++;
      }
    }
  }
}

/** Brown column section: smooth rusty face to the south-west, flutes round the east side, a pale broken top with a notch. */
function addPillar(m: MeshData, s: GardenStone): void {
  const full = CONFIG.boulders.garden.pillar, P = { ...full, around: cuts(s, full.around), rings: cuts(s, full.rings) }, [w, h, d] = s.size;
  addCarvedRock(m, s, [P.plinth[0], P.plinth[1], P.plinth[2]], { planes: BLOCK, lump: [3, 3, 3], level: 2, rough: 0.02 }, mineralOf("plinthStone"), s.seed + 1, s.drop, s.far);
  const fluted = (a: number): number => smooth(0, 0.3, Math.cos(a - P.fluteSide)); // 0 on the smooth face
  const ring = (t: number, close: number): V[] => Array.from({ length: P.around }, (_, j): V => {
    const a = (j / P.around) * TAU, taper = 1 - P.taper * (1 - t) + P.bulge * Math.sin(t * Math.PI);
    const groove = P.flute * fluted(a) * (0.4 + noise3(j * 0.9, 0, 0, s.seed)) * (j % 2 ? 1 : 0) * close;
    const r = (taper - groove - 0.05 * fbm(Math.cos(a) * 1.5, t * 2, Math.sin(a) * 1.5, s.seed)) * close;
    // the top slopes and has a bite out of it where the smooth face meets the flutes
    const bite = P.notch * Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(a - P.notchSide), Math.cos(a - P.notchSide))) / 0.45) * smooth(0.7, 1, t);
    const crown = close < 1 ? P.crown * (1 - close * close) + 0.05 * (hash3(j, Math.round(close * 10), 1, s.seed) - 0.5) : 0;
    return [Math.sin(a) * r * w / 2, P.plinth[1] + (h - P.plinth[1] - P.crown) * (t - bite) + crown - 0.05 * Math.sin(a) * smooth(0.8, 1, t), Math.cos(a) * r * d / 2];
  });
  const rings = Array.from({ length: P.rings + 1 }, (_, i) => ring(i / P.rings, 1));
  rings.push(ring(1, 0.88), ring(1, 0.55), ring(1, 0));
  const rust = mineralOf("columnRust"), grey = mineralOf("columnGrey"), pale = mineralOf("columnTop");
  skin(m, s, rings, s.seed, (i, p) => i >= P.rings ? pale : fluted(Math.atan2(p[0], p[2])) > 0.5 + (noise3(p[1] * 6, 0, 0, s.seed) - 0.5) * 0.7 ? grey : rust,
    (i, j) => i >= P.rings ? [0, 1, 0] : [Math.sin(((j + 0.5) / P.around) * TAU), 0, Math.cos(((j + 0.5) / P.around) * TAU)]);
}

/** Petrified log along z: two lobes split by a groove, long grain ridges, a cream hollow and ragged ends (+z splintered, -z a cut orange face). */
function addLog(m: MeshData, s: GardenStone): void {
  const full = CONFIG.boulders.garden.log, L = { ...full, around: cuts(s, full.around), rings: cuts(s, full.rings) }, [w, h, d] = s.size, rings: V[][] = [];
  const section = (t: number, close: number): V[] => Array.from({ length: L.around }, (_, j): V => {
    const a = (j / L.around) * TAU, sx = Math.sin(a), cy = Math.cos(a); // a runs from the top over the +x side
    const grain = (hash3(j, 0, 2, s.seed) - 0.5) * L.ridge * 2 + (fbm(j * 0.8, t * 3, 4, s.seed) - 0.5) * L.ridge * 2;
    const split = L.groove * Math.max(0, 1 - Math.abs(a - TAU * (a > Math.PI ? 1 : 0) + 0.25) / 0.45) * (0.5 + 0.5 * t);
    const hollow = L.hollow * smooth(0.5, 0, Math.hypot((t - 0.36) * 4, (a > Math.PI ? a - TAU : a) + 0.85));
    const waist = 1 - L.waist * smooth(0.55, 1, t) - 0.1 * smooth(0.2, 0, t) + 0.12 * (fbm(t * 4, 0, 8, s.seed) - 0.5);
    const r = Math.max(0.15, waist * (1 + grain - split - hollow)) * close;
    const ragged = close === 1 || t < 0.5 ? (noise3(j * 0.45, 3, 3, s.seed) - 0.6 + 0.3 * (hash3(j, 3, 3, s.seed) - 0.5)) * L.ragged * (t > 0.5 ? smooth(0.8, 1, t) * 2 : smooth(0.1, 0, t) * 0.5) : 0;
    const flat = Math.sign(cy) * Math.abs(cy) ** 0.8;
    return [sx * r * w / 2 + 0.06 * w * (t - 0.5), h * 0.42 + flat * r * h * 0.56, (t - 0.5 + ragged) * d];
  });
  rings.push(section(0, 0), section(0, 0.5), section(0, 0.85));
  for (let i = 0; i <= L.rings; i++) rings.push(section(i / L.rings, 1));
  rings.push(section(0.95, 0.55), section(0.9, 0));
  const sunk = rings.map((r) => r.map((p): V => [p[0], Math.max(-(CONFIG.boulders.garden.sink + (s.drop ?? 0)), p[1] < h * 0.2 ? p[1] - (s.drop ?? 0) : p[1]), p[2]]));
  const bark = mineralOf("petrified"), cut = mineralOf("petrifiedEnd"), cream = mineralOf("petrifiedHeart"), last = sunk.length - 3;
  skin(m, s, sunk, s.seed, (i, p) => {
    if (i < 3) return cut;
    const t = p[2] / d + 0.5, a = Math.atan2(p[0] / w, (p[1] - h * 0.42) / h);
    return Math.hypot((t - 0.36) * 4.5, a + 0.85) < 0.2 + 0.4 * noise3(p[0] * 9, p[1] * 9, p[2] * 9, s.seed) ? cream : bark;
  }, (i, j) => i < 3 ? [0, 0, -1] : i >= last ? [0, 0, 1] : [Math.sin(((j + 0.5) / L.around) * TAU), Math.cos(((j + 0.5) / L.around) * TAU), 0]);
}

/** Weathered buff shaft on a rough pale block: upright ribs, wrinkled courses and a worn top. */
function addPedestal(m: MeshData, s: GardenStone): void {
  const full = CONFIG.boulders.garden.pedestal, P = { ...full, around: cuts(s, full.around), rings: cuts(s, full.rings) }, [w, h, d] = s.size;
  addCarvedRock(m, s, [P.base[0], P.base[1], P.base[2]],
    { planes: [[1, 0.06, 0, 1], [-1, 0.1, 0, 1], [0, 0.05, 1, 1], [0, 0.12, -1, 1], [0, 1, 0.03, 1], [-1, 0.5, -1, 1.75], [1, 0.4, 0.8, 1.7]], lump: [3, 3, 3], rough: 0.05 }, mineralOf("pedestalBase"), s.seed + 1, s.drop, s.far);
  const top = P.base[1] - 0.02;
  const ring = (t: number, close: number): V[] => Array.from({ length: P.around }, (_, j): V => {
    const a = (j / P.around) * TAU, sx = Math.sin(a), cz = Math.cos(a);
    const square = 1 / (Math.abs(sx) ** 8 + Math.abs(cz) ** 8) ** 0.125; // rounded square
    const rib = P.rib * ((noise3(j * 0.7, t * 1.5, 0, s.seed) - 0.5) * 2 - (j % 4 === 0 ? 0.6 : 0));
    const course = P.course * (fbm(sx * 2, t * 9, cz * 2, s.seed + 4) - 0.5) * 2;
    const worn = 1 - 0.1 * smooth(0.82, 1, t) - 0.05 * smooth(0.45, 0.6, t) * (sx < 0 ? 1 : 0);
    const r = square * (1 + rib + course) * worn * close;
    return [sx * r * w / 2, top + (h - top) * (t - (close < 1 ? 0 : 0.03)) + (close < 1 ? 0.03 * (hash3(j, 1, 6, s.seed) - 0.5) : 0), cz * r * d / 2];
  });
  const rings = Array.from({ length: P.rings + 1 }, (_, i) => ring(i / P.rings, 1));
  rings.push(ring(1, 0.7), ring(1, 0));
  const stone = mineralOf("pedestalShaft");
  skin(m, s, rings, s.seed, () => stone, (i, j) => i >= P.rings ? [0, 1, 0] : [Math.sin(((j + 0.5) / P.around) * TAU), 0, Math.cos(((j + 0.5) / P.around) * TAU)]);
}

/** Any stone of the rock garden. */
export function addGardenStone(m: MeshData, s: GardenStone): void {
  if (s.kind === "pillar") addPillar(m, s);
  else if (s.kind === "log") addLog(m, s);
  else if (s.kind === "pedestal") addPedestal(m, s);
  else addCarvedRock(m, s, s.size, s.shape ?? {}, mineralOf(s.kind), s.seed, s.drop, s.far);
}
