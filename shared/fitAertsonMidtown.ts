import type { FeatureWindow, Massing, Slab, Volume, WallBand } from "./buildingSpecs";
import { about, balconies, condensers, curtain, entry, every, fromGrid, juliets, lantern, post, r2, rim, sign, storeys, walled, windows, type Look } from "./aertsonKit";
import { join } from "./commonsHouseKit";
import { gridPoint, toGrid } from "./grid";
import { onFace, onWall, slab, unit, type Face, type Span } from "./scarrittKit";
import { clockwise, planVolume, type Plan } from "./wallBands";

// Aertson Midtown apartments (way/558056308), 21st Avenue South at Broadway. Two wings that meet at an angle: the long one on 21st Avenue on
// the 6.8 degree grid (u north, w east), the one with the pool deck on Broadway on the 55.1 degree grid of the hotel next door, turned into the
// first by fromGrid. Plan from the 2026 aerial, heights from the lidar (podium 24.1, roof 43.2, gables 47), openings measured on the Google
// Earth and Street View pictures. 21st Avenue lies 0.8 (north) to 2.7 (south) above the base. Parts list: data/reference/aertson-midtown/parts.md.

const G = 6.8, N = 55.1, STONE = "aertson_base", BRICK = "aertson_brick", TAN = "aertson_cream", METAL = "aertson_metal";
const UP = storeys(24.5, 6, 2.95), DOWN = [6.2, 9.2, 12.7, 15.65, 18.6, 21.55], ALL = [...DOWN, ...UP], ROOF = 43.2, POD = 24.1, H = 1.75;
const toN = (u: number, w: number): [number, number] => { const [a, b] = toGrid(N, ...gridPoint(G, u, w)); return [r2(a), r2(b)]; };
const box = (u: Span, w: Span, y0: number | undefined, eave: number, facade: string, more: Partial<Volume> = {}): Volume => ({ u, w, ...(y0 === undefined ? {} : { y0 }), eave, roof: "flat", facade, floors: 1, bands: [], roofColor: "aertsonRoof", ...more });
const strip = (face: Face, at: number, c: Span, y0: number, y1: number, facade: string, front = 0.04): Slab => walled(onFace(face, at, c, y0, y1 - y0, front, "stone", 0.02), facade);
/** Windows in the tan stucco: cream surround with a sill. */
const tan = (face: Face, at: number, spans: readonly Span[], y: number[], h = H, look: Look = {}): WallBand[] => windows(face, at, spans, y, h, { surround: { tone: "aertsonStone", side: 0.17, head: 0.2, sill: 0.24 }, rails: [h / 2], ...look });
/** Windows in the brick: cream lintel and sill only. */
const inBrick = (face: Face, at: number, spans: readonly Span[], y: number[], h = H): WallBand[] => windows(face, at, spans, y, h, { surround: { tone: "aertsonStone", side: 0.08, head: 0.26, sill: 0.2 }, rails: [h / 2] });
const doors = (face: Face, at: number, spans: readonly Span[], floors: readonly number[], h = 2.25): WallBand[] => windows(face, at, spans, floors.map((y) => y + 0.05), h, { rails: [], surround: { tone: "aertsonStone", side: 0.14, head: 0.2, sill: 0 } });
/** Balcony column: iron rails on cream floors, glazed doors behind. */
const column = (face: Face, at: number, c: Span, door: readonly Span[], floors: readonly number[], deep = 1.3): Partial<Massing> => ({ ...balconies(face, at, c, floors, deep, "aertsonStone"), wallBands: doors(face, at, door, floors) });
const mid = (c: Span): number => (c[0] + c[1]) / 2, half = (c: Span, d: number): Span => [c[0] + d, c[1] - d];
/** Balcony column whose floors end in solid cream blocks on brackets. */
const heavy = (face: Face, at: number, c: Span, door: readonly Span[], floors: readonly number[], deep = 1.45): Partial<Massing> => join(column(face, at, c, door, floors, deep), {
  slabs: floors.flatMap((y) => [[c[0] - 0.12, c[0] + 0.55], [c[1] - 0.55, c[1] + 0.12]].flatMap((s) => [onFace(face, at, s as Span, r2(y - 0.35), 1.42, deep + 0.1, "aertsonStone"), onFace(face, at, half(s as Span, 0.12), r2(y - 0.85), 0.5, deep * 0.55, "aertsonStone")])),
});
/** Moulded cornice, three steps outward. */
const cornice = (face: Face, at: number, c: Span, y: number, size = 1): Slab[] => [[0, 0.3, 0.2], [0.3, 0.32, 0.4], [0.62, 0.22, 0.62]].map(([d, h, f]) => onFace(face, at, c, r2(y + d! * size), h! * size, f! * size, "aertsonStone", 0.2));
const belt = (face: Face, at: number, c: Span, y: number, h = 0.24, front = 0.14): Slab => onFace(face, at, c, y, h, front, "aertsonStone");
/** Tall arched opening at the top of a gabled tower, with a small niche in the gable. */
const arch = (face: Face, at: number, c: number, width: number, y = 39): Partial<Massing> => ({
  featureWindows: [{ ...onWall(face, at + (face === "N" || face === "E" ? 0.05 : -0.05), c), y, width, height: 2.95, arch: width * 0.3, columns: 3, trim: 0.32, trimTone: "aertsonStone", glazing: "pane", glassTone: "garlandPane" } as FeatureWindow],
  slabs: [onFace(face, at, [c - 0.32, c + 0.32], 44.15, 0.75, 0.08, "aertsonStone"), onFace(face, at, [c - 0.17, c + 0.17], 44.3, 0.48, 0.1, "kimptonDark"), ...[-1, 1].map((d) => onFace(face, at, [c + d * (width / 2 + 0.55) - 0.12, c + d * (width / 2 + 0.55) + 0.12], y + 0.4, 1.9, 0.07, "aertsonStone"))],
});
/** Two gable roofs crossing over a square tower: standing seam metal between cream coped gables. */
const crossGable = (u: Span, w: Span, y0: number | undefined): Volume[] => (["u", "w"] as const).map((ridgeAlong, i): Volume => ({ u: i ? half(u, 0.02) : u, w: i ? half(w, 0.02) : w, ...(i ? { y0: 42.5 } : y0 === undefined ? {} : { y0 }), eave: 43.1, ridge: 3.9, ridgeAlong, roof: "gable", facade: TAN, floors: 1, bands: [], roofColor: "aertsonSeam", rakeTone: "aertsonStone", gableTrim: 0.3, eaveOver: 0 }));
/** Sloped metal strip round the edge of a flat roof. */
const cap = (u: Span, w: Span): Volume => ({ u, w, y0: 42, eave: 42.1, ridge: 1.5, ridgeAlong: u[1] - u[0] > w[1] - w[0] ? "u" : "w", roof: "hip", mansard: { run: 0.75, deck: "aertsonRoof", trim: "aertsonStone" }, facade: METAL, floors: 1, bands: [], roofColor: "aertsonSeam" });
/** Top storey behind metal cladding: seams, cream corner strips, a course under it and small tin awnings over the balcony doors. */
const metalStorey = (face: Face, at: number, c: Span, awnings: readonly Span[] = []): Slab[] => [strip(face, at, c, 38.95, 42.1, METAL), ...cornice(face, at, c, 38.35, 0.55), ...every(c[0] + 0.4, c[1] - 0.4, Math.max(2, Math.round((c[1] - c[0]) / 0.55))).map((x) => onFace(face, at, [x - 0.02, x + 0.02], 39, 3.1, 0.08, "aertsonSeam")),
  ...awnings.flatMap((a) => [onFace(face, at, a, 41.75, 0.1, 0.85, "aertsonSeam"), onFace(face, at, [a[0], a[0] + 0.12], 39, 2.75, 0.12, "aertsonStone"), onFace(face, at, [a[1] - 0.12, a[1]], 39, 2.75, 0.12, "aertsonStone")])];
/** Bow window: three sided bay in front of a wall, four lights wide. */
const bow = (face: Face, at: number, c: Span, deep: number, rows: number[]): Partial<Massing> => {
  const o = face === "N" || face === "E" ? 1 : -1, along = face === "N" || face === "S", p = (x: number, d: number): [number, number] => (along ? [at + o * d, x] : [x, at + o * d]), k = deep * 0.95, y0 = rows[0]! - 1.1, y1 = rows.at(-1)! + 2.35;
  const outline = clockwise([p(c[0], -0.1), p(c[0], 0.02), p(c[0] + k, deep), p(c[1] - k, deep), p(c[1], 0.02), p(c[1], -0.1)]), grow = clockwise([p(c[0] - 0.15, -0.1), p(c[0] - 0.15, 0.05), p(c[0] + k - 0.1, deep + 0.16), p(c[1] - k + 0.1, deep + 0.16), p(c[1] + 0.15, 0.05), p(c[1] + 0.15, -0.1)]);
  const between = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const side = (a: [number, number], b: [number, number]): WallBand => ({ path: [between(a, b, 0.12), between(a, b, 0.88)], y: rows, h: H, glass: "smoke", calm: 0.6, frame: "iron", pitch: 9, rails: [H / 2] }), first = face === "N" || face === "W" ? 1 : -1;
  const left = first > 0 ? [p(c[0], 0.02), p(c[0] + k, deep)] : [p(c[1], 0.02), p(c[1] - k, deep)], right = first > 0 ? [p(c[1] - k, deep), p(c[1], 0.02)] : [p(c[0] + k, deep), p(c[0], 0.02)];
  return {
    volumes: [planVolume(outline, y1, { y0, facade: TAN, floors: 1, roofColor: "aertsonRoof" }), ...[y0 - 0.2, ...rows.slice(1).filter((_, i) => i % 2).map((y) => y - 0.62), y1 - 0.15].map((y, i, l) => planVolume(grow, r2(y + (i && i < l.length - 1 ? 0.2 : 0.45)), { y0: r2(y), facade: STONE, floors: 1, roofColor: "aertsonRoof" }))],
    wallBands: [...tan(face, at + o * deep, about(((c[1] - c[0]) - 2 * k) / 2 - 0.32, mid(c) - ((c[1] - c[0]) - 2 * k) / 4, mid(c) + ((c[1] - c[0]) - 2 * k) / 4), rows), side(left[0]!, left[1]!), side(right[0]!, right[1]!)],
    slabs: [onFace(face, at, half(c, 0.8), y0 - 0.75, 0.6, deep * 0.6, "aertsonStone")],
  };
};

// ---------------------------------------------------------------- Podium on 21st Avenue: stone shops, four brick storeys, a tan storey
const STEPS: { c: Span; at: number }[] = [{ c: [-22.7, -11], at: 329.1 }, { c: [-11, 1], at: 329.6 }, { c: [1, 14.2], at: 329.9 }, { c: [14.2, 25.4], at: 329.4 }, { c: [25.4, 37.3], at: 328.8 }];
const pw = (u: number): number => STEPS.find(({ c }) => u <= c[1])!.at;
const podPlan: Plan = clockwise([[-22.7, 371], [-22.7, 329.1], ...STEPS.slice(1).flatMap(({ c, at }, i): Plan => [[c[0], STEPS[i]!.at], [c[0], at]]), [37.3, 328.8], [37.3, 349], [-21.5, 349], [-21.5, 371]]);
const FLOORS = [7.6, 10.55, 13.45, 16.4], SILLS = [7.95, 10.9, 13.85, 16.8], TOPROW = 20.2;
const podWin = (u: number, width: number, top = true): WallBand[] => [...inBrick("W", pw(u), about(width, u), SILLS), ...(top ? tan("W", pw(u), about(width, u), [TOPROW]) : [])];
/** Brick balcony column with a French balcony on top. */
const podBal = (c: Span, door: Span[], solid = false): Partial<Massing> => join((solid ? heavy : column)("W", pw(mid(c)), c, door, FLOORS), { wallBands: tan("W", pw(mid(c)), door, [19.95], 2.15, { rails: [] }), fences: juliets("W", pw(mid(c)), door.map((d): Span => [d[0] - 0.15, d[1] + 0.15]), [19.95]) });
const ground = (u: number): number => r2(2.24 - u * 0.021); // sidewalk on 21st Avenue
/** Shop window in the stone base: dark granite foot, glass, louvres over it. */
const shopfront = (c: Span, look: "glass" | "roll" | "louvre", head = 5.8): Partial<Massing> => {
  const at = pw(mid(c)), g = ground(mid(c)), foot = g + 0.55, lights = Math.round((c[1] - c[0]) / 1.15);
  return { slabs: [onFace("W", at, [c[0] - 0.12, c[1] + 0.12], head, 0.16, 0.12, "aertsonDark"), onFace("W", at, [c[0] - 0.12, c[1] + 0.12], foot - 0.14, 0.14, 0.14, "aertsonSlate"), ...(look === "louvre" ? [onFace("W", at, c, head - 1.05, 1.05, 0.1, "aertsonSlate"), ...every(head - 0.95, head - 0.1, 7).map((y) => onFace("W", at, c, y, 0.04, 0.14, "iron"))] : [])],
    wallBands: [curtain("W", at - 0.06, c, [foot], head - foot, look === "roll" ? Math.round(lights / 2) : lights, { glass: ["night", "smoke", "night", "night"], rails: look === "roll" ? every(0.55, head - foot - 0.5, 5) : [2.3] })] };
};
const podium: Partial<Massing> = join(
  { volumes: [planVolume(podPlan, 7.4, { facade: STONE, floors: 2, roofColor: "aertsonRoof" }), planVolume(podPlan, 19.4, { y0: 7.3, facade: BRICK, floors: 4, roofColor: "aertsonRoof" }), planVolume(podPlan, POD, { y0: 19.3, facade: TAN, floors: 1, roofColor: "aertsonRoof" })] },
  { slabs: [
    ...STEPS.flatMap(({ c, at }): Slab[] => { const end: Span = [c[0] - 0.2, c[1] + 0.2]; return [...cornice("W", at, end, 23.75, 1.15), belt("W", at, end, 19.2, 0.42, 0.16), belt("W", at, end, 7.05, 0.3, 0.16), belt("W", at, end, 7.35, 0.22, 0.3), onFace("W", at, c, -0.4, ground(mid(c)) + 1.3, 0.05, "aertsonSlate"), walled(onFace("W", at, c, 24.85, 0.35, 0.3, "stone", 0.3), TAN), ...[3.1, 3.75, 4.4, 5.05, 5.7, 6.35].map((y) => belt("W", at, c, y, 0.06, 0.06))]; }),
    ...cornice("S", -22.7, [328.6, 371], 23.75, 1.15), belt("S", -22.7, [329, 371], 19.2, 0.42, 0.16), belt("S", -22.7, [329, 371], 7.05, 0.5, 0.2), ...cornice("N", 37.3, [328.3, 337.5], 23.75, 1.15), belt("N", 37.3, [328.6, 335], 19.2, 0.42, 0.16), belt("N", 37.3, [328.6, 337], 7.05, 0.5, 0.2),
    strip("N", 37.3, [334.8, 348.7], 5.6, 24.2, TAN), onFace("S", -22.7, [329, 371], -0.4, 4.4, 0.05, "aertsonSlate"), slab([-21.5, 37], [329.6, 345], POD, 0.06, "patio"),
    // Terrace partitions, planters and a few chairs on the podium roof
    ...[-10.7, -1.6, 4.6, 10.8, 15.8].map((u) => slab([u - 0.05, u + 0.05], [330.3, 336.6], POD, 1.5, "aertsonSlate")), ...[-7, 1.4, 7.7, 13, 21].flatMap((u) => [unit(u, 333, POD + 0.06, 0.9, 0.9, 0.7, "stripDeck"), unit(u + 1.2, 333, POD + 0.06, 0.6, 0.6, 0.45, "aertsonDark"), unit(u - 1.2, 333, POD + 0.06, 0.6, 0.6, 0.45, "aertsonDark"), unit(u, 330.9, POD + 0.06, 1.4, 0.45, 0.75, "ivy")]),
    ...[36.2, 26.4, 15.2, 13.9, 1.4, -11.6, -21.8].flatMap((u) => [onFace("W", pw(u), [u - 0.09, u + 0.09], 3.9, 1.5, 0.16, "recWhite"), onFace("W", pw(u), [u - 0.13, u + 0.13], 3.8, 1.7, 0.12, "iron")]),
  ],
    wallBands: [...inBrick("N", 37.3, about(1.1, 330.6, 333), SILLS), ...tan("N", 37.3, about(1.1, 330.6, 333), [TOPROW]), ...podWin(34.4, 1), ...podWin(28.5, 1), ...inBrick("W", 329.4, about(0.95, 21.95, 20.75), SILLS), ...tan("W", 329.4, about(1.9, 21.3), [TOPROW]), ...podWin(13.1, 1.7), ...podWin(2.3, 1.7), ...podWin(-5.2, 0.95), ...podWin(-6.5, 0.95), ...podWin(-13.1, 1.7), ...podWin(-20, 1.6)] },
  podBal([29.5, 33.4], [[30.3, 32.6]], true), podBal([23.3, 26.2].map((x) => x - 0.85) as Span, [[22.75, 24.85]]), podBal([16, 19], [[16.5, 18.6]]), podBal([4.4, 11.2], [[8.7, 10.7], [4.8, 6.8]]), podBal([-3.8, -0.7], [[-3.3, -1.2]]), podBal([-11.3, -8.3].map((x) => x + 0.35) as Span, [[-10.4, -8.4]]), podBal([-18.6, -14.5], [[-17.7, -15.4]], true),
  shopfront([29, 35.5], "roll", 5.9), shopfront([16.2, 24.9], "glass"), shopfront([7.8, 13.2], "louvre"), shopfront([1.9, 7.2], "roll"), shopfront([-7, -0.9], "roll"), shopfront([-10.4, -7.4], "louvre"), shopfront([-20, -12.5], "louvre"),
);

// ---------------------------------------------------------------- Towers over the podium
const BAL = UP.map((y) => r2(y - 0.35)), UPPER = BAL.slice(1);
const barPlan: Plan = clockwise([[-21.7, 345], [37.3, 345], [37.3, 348.7], [52, 348.7], [52.6, 371], [16.7, 371], [16.7, 360.5], [0, 360.5], [0, 371], [-21.7, 371]]);
/** Middle balcony stack of a gabled tower: solid cream balcony under the arch, iron rails below. */
const stack = (face: Face, at: number, c: Span, floors: readonly number[]): Partial<Massing> => { const d = half(c, 0.55); return join(column(face, at, c, [d], floors), arch(face, at, mid(c), c[1] - c[0] - 0.2), balconies(face, at, half(c, 0.05), [38.9], 1.2, "aertsonStone"), { slabs: [onFace(face, at, half(c, -0.15), 35.65, 1.35, 1.45, "aertsonStone", -1.25), ...[c[0] + 0.05, c[1] - 0.05].flatMap((x) => [onFace(face, at, [x - 0.2, x + 0.2], 34.7, 0.95, 0.8, "aertsonStone"), onFace(face, at, [x - 0.15, x + 0.15], 35.65, 1.35, 1.45, "aertsonStone")])] }); };
const upper: Partial<Massing> = join(
  { volumes: [planVolume(barPlan, ROOF, { facade: TAN, floors: 12, roofColor: "aertsonRoof" }), ...crossGable([27, 37.3], [334.8, 345.2], POD - 0.1), ...crossGable([-21.7, -10.7], [334.9, 345.9], POD - 0.1),
    box([15.7, 27.1], [336.7, 345.1], POD - 0.1, 42.1, TAN), box([-10.8, -1.5], [336.7, 345.1], POD - 0.1, 42.1, TAN), box([4.6, 10.8], [342.6, 345.1], POD - 0.1, 42.1, TAN),
    cap([15.7, 27.1], [336.7, 347]), cap([-10.8, -1.5], [336.7, 347]), cap([-1.6, 15.8], [344.9, 348]), cap([4.6, 10.8], [342.6, 346]), cap([37.2, 52], [348.6, 352]), box([-0.1, 16.8], [360.4, 371], undefined, 23.9, TAN)],
    slabs: [
      ...metalStorey("W", 336.7, [15.7, 27], [[23.1, 26.1], [16.8, 19.8]]), ...metalStorey("W", 336.7, [-10.7, -1.5], [[-4.6, -1.6], [-10.6, -7.6]]), ...metalStorey("W", 345, [-1.5, 4.6], [[0, 2.6]]), ...metalStorey("W", 345, [10.8, 15.7], [[13, 15.5]]), ...metalStorey("W", 342.6, [4.6, 10.8], [[5, 10.4]]), ...metalStorey("S", 15.7, [336.7, 345]), ...metalStorey("N", -1.5, [336.7, 345]), ...metalStorey("W", 348.7, [37.3, 52], [[47.8, 51], [37.6, 40.4]]),
      ...([["W", 334.8, [27, 37.3]], ["N", 37.3, [334.8, 348.7]], ["W", 334.9, [-21.7, -10.7]], ["S", -21.7, [334.9, 371]], ["W", 336.7, [15.7, 27]], ["W", 336.7, [-10.7, -1.5]], ["W", 345, [-1.5, 15.7]], ["E", 371, [16.7, 52.6]], ["E", 371, [-21.7, 0]], ["W", 348.7, [37.3, 52]]] as [Face, number, Span][]).flatMap(([f, at, c]) => [belt(f, at, c, 35, 0.22, 0.12), ...(f === "W" ? [belt(f, at, c, 29.05, 0.1, 0.06)] : [])]),
      ...cornice("S", -21.7, [345.9, 371.3], 42.6), ...cornice("E", 371, [-22, 0.2], 42.6), ...cornice("E", 371, [16.5, 52.8], 42.6), ...cornice("E", 360.5, [0, 16.7], 42.6), belt("E", 371, [16.7, 52.6], 23.2, 0.3), belt("E", 371, [-21.7, 0], 23.2, 0.3), onFace("S", -21.7, [364.5, 364.7], 7, 35.5, 0.05, "recPole"),
      ...rim([-21.7, 52.6], [345, 371], ROOF, 0.5, TAN, "aertsonStone", "S"), ...([[-21.7, 0], [16.7, 52.4]] as Span[]).flatMap((u) => rim(u, [360, 371], ROOF, 0.5, TAN, "aertsonStone", "E")), ...rim([0, 16.7], [345, 360.5], ROOF, 0.5, TAN, "aertsonStone", "E"),
      // Garden terrace behind: lawn patches between pavers
      slab([0.2, 16.4], [360.6, 370.6], 23.9, 0.06, "patio"), ...([[1, 7.4], [9.2, 15.6]] as Span[]).flatMap((u) => ([[361.6, 364.8], [366.4, 369.6]] as Span[]).map((w) => slab(u, w, 23.96, 0.12, "houseLawn"))), ...rim([0, 16.7], [360.5, 371], 23.9, 0.9, TAN, "aertsonStone", "E"),
    ],
    wallBands: [
      ...tan("W", 334.8, about(1.1, 35.2, 28.6), UP), ...tan("W", 334.9, about(1.1, -12.6, -19.9), UP), ...tan("W", 336.7, about(1, 21.95, 20.75, -5.4, -6.8), UP.slice(0, 5)), ...tan("W", 336.7, about(1.4, 22, 20.5, -5.35, -6.85), [39.3]), ...tan("S", 15.7, about(1.4, 339.4, 342.6), UP), ...tan("N", -1.5, about(1.4, 339.4, 342.6), UP), ...tan("W", 345, about(1.1, 3.6, 11.9), UP), ...doors("S", 4.6, [[343, 344.6]], BAL),
      ...tan("S", -21.7, about(1.1, 337.05, 343.9), UP), ...tan("S", -21.7, about(1.2, 347.3, 349.5, 359.9, 362.1), UP), ...tan("S", -21.7, [[351.7, 353.6], [354.8, 356.5]], UP.map((y) => y - 0.3), 2.15, { rails: [] }),
      ...tan("N", 37.3, about(1.1, 336.1, 342.95, 345.6, 347.3), ALL),
      ...tan("E", 371, about(2.2, 17.9, -19.3, -2.8), UP), ...tan("E", 371, about(1.4, 28.4, 36.6, 44.9), UP), ...tan("E", 371, about(1, -15.3, -7.3), UP), ...tan("E", 371, about(1.3, 22.6, 26.1, 31.3, 34, 39.3, 42.5, 47.7, 50.1, -11.2), [24.1]), ...tan("E", 360.5, about(1.8, 3, 6.5, 10, 13.5), UP), // hidden court, estimate
    ],
    fences: juliets("S", -21.7, [[351.6, 353.7], [354.7, 356.6]], UP.map((y) => y - 0.3)),
  },
  stack("W", 334.8, [29.8, 33.2], [27.1, 30.05, 33, 36.05]), stack("W", 334.9, [-17.9, -14.3], [27.1, 30.05, 33, 36.05]), stack("S", -21.7, [338.8, 342], [27.1, 30.05, 33, 36.05]), stack("N", 37.3, [337.9, 341.2], [33, 36.05]), stack("S", -21.7, [366.3, 369.7], [27.1, 30.05, 33, 36.05]),
  bow("N", 37.3, [337.5, 341.7], 0.8, ALL.slice(2, 8).concat(30.4)),
  ...([[23.2, 26], [16.9, 19.7], [-4.5, -1.7], [-10.5, -7.7]] as Span[]).map((c) => column("W", 336.7, c, [half(c, 0.4)], UPPER)), column("W", 345, [13.1, 15.5], [[13.4, 15.2]], UPPER), column("W", 345, [0.1, 2.6], [[0.4, 2.3]], UPPER), column("W", 342.6, [4.8, 10.6], [[5.2, 7.2], [8.2, 10.2]], UPPER, 1.5),
  ...([[21.4, 23.8], [25, 27.3], [38, 40.6], [41.3, 43.7], [-12.4, -10]] as Span[]).map((c) => column("E", 371, c, [half(c, 0.3)], UPPER, 1.2)), column("E", 371, [31, 34.3], [[31.2, 32.1], [33.2, 34.1]], UPPER, 1.2), column("E", 371, [47.2, 50.7], [[47.4, 48.3], [49.6, 50.5]], UPPER, 1.2),
);

// ---------------------------------------------------------------- Back wall of the entry court, garage openings and service bay on the alley
const COURT = [5.5, ...ALL.slice(1)].map((y) => r2(y - 0.35));
const openings = (spans: readonly Span[], rows: readonly number[], h: number): Slab[] => spans.flatMap((c) => rows.flatMap((y) => [onFace("E", 371, c, y, h, 0.03, "garlandInside"), onFace("E", 371, c, y + h * 0.45, 0.07, 0.06, "recPole")]));
const court: Partial<Massing> = join(
  bow("W", 348.7, [41.2, 47], 1.1, storeys(11.4, 7, 2.95)),
  ...([[48.3, 50.7], [37.9, 40.2]] as Span[]).map((c) => column("W", 348.7, c, [half(c, 0.35)], COURT.slice(1), 1.1)),
  {
    slabs: [
      belt("W", 348.7, [37.3, 52], 6.9, 0.4, 0.2), strip("W", 348.7, [37.3, 52], -0.4, 6.9, STONE), strip("N", 37.3, [334.8, 348.7], -0.4, 5.6, STONE, 0.05), belt("N", 37.3, [334.8, 348.7], 5.5, 0.35, 0.18),
      // Double balcony under an arch, over the bow window
      ...([[41.2, 41.9, 31.6, 6.8], [46.3, 47, 31.6, 6.8], [41.8, 42.4, 36.3, 2], [45.8, 46.4, 36.3, 2], [42.3, 43, 36.9, 1.4], [45.2, 45.9, 36.9, 1.4], [41.2, 47, 37.3, 1.05]] as const).map(([a, b, y, h]) => walled(onFace("W", 348.7, [a, b], y, h, 0.95, "stone"), TAN)), onFace("W", 348.7, [41.9, 46.3], 32, 5.5, 0.05, "divinityDark"), onFace("W", 348.7, [41.9, 46.3], 34.75, 0.3, 0.9, "aertsonStone"), ...cornice("W", 347.75, [41, 47.2], 38.3, 0.7),
      // Gym entrance, patio wall
      onFace("W", 348.7, [41.8, 46.9], 1.2, 5.5, 0.5, "aertsonStone"), onFace("W", 348.2, [42.4, 46.3], 1.3, 3.7, 0.04, "divinityDark"), ...[41.6, 47.1].flatMap((u) => lantern("W", 348.4, u, 3.2)), walled(slab([40, 50.5], [342.6, 342.85], 0.4, 1.7, "stone"), BRICK), walled(slab([40, 40.25], [342.6, 348], 0.4, 1.7, "stone"), BRICK), slab([39.95, 50.55], [342.55, 342.9], 2.1, 0.1, "aertsonStone"),
      // Alley: garage openings, service bay on concrete columns
      ...openings([[35.9, 37.3], [38, 40.2], [41.3, 43.5], [44.2, 45.6], [17, 19], [22, 24], [26, 28.5], [31, 32]], [21, 18.1, 15.1, 12.2, 9.3], 1.25), ...[21, 18.1, 15.1, 12.2, 9.3].map((y) => onFace("E", 371, [48.9, 49.8], y, 1, 0.05, "kimptonGreige")),
      onFace("E", 371, [16.8, 51.8], 1.8, 4.6, 0.02, "garlandInside"), ...every(18, 51, 6).map((u) => slab([u - 0.4, u + 0.4], [370.9, 371.6], 1.6, 4.9, "towerConcrete")), onFace("E", 371, [16.6, 52.4], 6.3, 0.9, 0.35, "adeliciaTan"), onFace("E", 371, [16.8, 51.8], 5.8, 0.08, 0.12, "recYellow"),
      unit(41.5, 372.4, 2.4, 2.2, 1.6, 1.8, "umbrellaGreen"), unit(36.4, 372.4, 2.5, 2.2, 1.6, 1.7, "signBlue"), unit(45.8, 372.4, 2.3, 2, 1.5, 1.4, "teal"), ...rim([-21.7, 0], [349, 371], 6, 0.01, TAN, "aertsonStone", "E"), onFace("E", 371, [-21.7, 0], 2, 1.6, 0.04, "recPole"),
    ],
    wallBands: [...tan("W", 348.7, about(1.2, 40.3, 48.2), [6.0]), curtain("W", 348.62, [37.8, 40.6], [1.3], 3, 3, { glass: ["night", "smoke"], rails: [2.3] }), curtain("W", 348.62, [47.8, 51.4], [1.2], 3, 3, { glass: ["night", "smoke"], rails: [2.3] })],
    fences: [32.05, 35.05].map((y) => ({ points: [[41.9, 347.85], [46.3, 347.85]] as [number, number][], y, height: 1.05, pitch: 0.3, tone: "iron" as const })),
    tubes: every(17.5, 51.5, 14).map((u) => post(u, 372, 1.8, 3.6, 0.08, "recYellow")),
    signs: [
      sign("W", 348.15, 44.35, 5.7, 3.9, 0.8, "MAYWEATHER", "transparent", "#1f2023", { subtitle: "Boxing + Fitness" }), sign("E", 371.4, 45.2, 6.4, 1, 1, "A", "#33353a", "#f4f2ec", { border: "#f4f2ec" }), sign("E", 371.4, 50.9, 6.4, 1, 1, "B", "#33353a", "#f4f2ec", { border: "#f4f2ec" }),
      sign("S", -22.8, 332.9, 19.8, 2.4, 2.8, "A", "transparent", "#2e3035", { fontScale: 1.5 }),
    ],
    doors: [entry("W", 348.1, 44.35, 1.35, 1.9, 2.5, { name: "Mayweather Boxing + Fitness", storefront: "double" })],
    patioTables: [[41.9, 344.6], [45.2, 344.6], [48.4, 344.6]].map(([u, w]) => ({ u: u!, w: w!, y: 1.3, tone: "garlandOak" as const, square: true as const, shade: "teal" as const })),
  },
);

// ---------------------------------------------------------------- Broadway wing (55.1 degree grid)
const wingPlan: Plan = clockwise([[294.7, 173.6], [305.3, 173.6], [305.3, 176], [314.7, 176], [314.7, 182.6], [316.8, 183], [316.8, 207.4], toN(52.6, 371), toN(51.8, 348.7)]);
const DECK = 25.4;
const wing: Partial<Massing> = join(
  { volumes: [planVolume(wingPlan, ROOF, { facade: TAN, floors: 12, roofColor: "aertsonRoof" }), ...crossGable([294.3, 305.3], [173.5, 184.6], undefined).map((v) => (v.y0 ? v : { ...v, y0: 5 })), cap([294.8, 314.6], [176.1, 193.2])],
    slabs: [
      ...metalStorey("W", 176, [305.4, 314.7], [[306, 308.9], [312, 314.6]]), ...metalStorey("S", 294.6, [184.7, 193.2], [[188.7, 191.5]]), belt("S", 294.4, [173.5, 193.3], 35, 0.22, 0.14), belt("W", 173.5, [294.3, 305.3], 35, 0.22, 0.14), belt("W", 176, [305.3, 314.7], 35, 0.22, 0.12), belt("S", 294.4, [173.5, 193.3], 5.6, 0.4, 0.2), strip("S", 294.5, [173.4, 193.3], -0.4, 5.6, STONE, 0.16), ...cornice("N", 316.8, [183, 207.5], 42.6), ...rim([300, 316.8], [183, 207.4], ROOF, 0.5, TAN, "aertsonStone", "N"),
      // The bend on the alley: garage openings over the open service deck
      ...[312.9, 315].flatMap((u) => [21, 18.1, 15.1, 12.2, 9.3].map((y) => onFace("E", 207.4, [u, u + 1.4], y, 1.5, 0.04, "garlandInside"))), onFace("E", 207.4, [312.4, 316.6], 1.8, 4.4, 0.03, "garlandInside"), onFace("E", 207.4, [312, 316.8], 6.3, 0.9, 0.2, "adeliciaTan"),
      // Garage portal
      onFace("S", 294.4, [175.6, 182.6], 0.4, 3.2, 0.1, "garlandInside"), onFace("S", 294.4, [175.4, 182.8], 3.55, 1.45, 0.22, "aertsonSlate"), ...[177.8, 180.4].map((w) => onFace("S", 294.4, [w - 0.1, w + 0.1], 0.4, 1.1, 0.35, "recYellow")),
      // Entrance canopy 2023
      slab([292.2, 294.5], [186.5, 191.5], 4.25, 0.3, "aertsonDark"), slab([292.3, 294.5], [186.6, 191.4], 4.2, 0.05, "recWhite"),
      // Open arches on the pool deck
      ...([[297.5, 299.9], [300.9, 303.3]] as Span[]).map((c) => onFace("W", 173.5, c, DECK, 2.4, 0.04, "divinityDark")), ...([[306, 308.3], [309.3, 311.6], [312.3, 314.4]] as Span[]).map((c) => onFace("W", 176, c, DECK, 2.4, 0.04, "divinityDark")),
    ],
    wallBands: [
      ...tan("S", 294.3, about(1.1, 175.4, 183), [6.2, 9.2, ...DOWN.slice(2), ...UP]), ...tan("S", 294.62, about(1, 185.85, 187.3), [...DOWN, ...UP.slice(0, 5)]), ...tan("S", 294.55, [[185.6, 187.8]], [39.3]), ...tan("S", 294.3, about(2.6, 179.2), [6.2]), ...doors("S", 294.3, [[177.9, 180.5]], [9.0], 2.3),
      ...tan("W", 173.5, about(1.1, 303.6, 296.2), UP.slice(1)), ...tan("W", 176, about(1, 311.2, 309.9), UP.slice(1, 5)), ...tan("W", 175.92, about(1.2, 311.2, 309.9), [39.3]), ...tan("N", 316.8, about(1.6, 186, 190.4, 195, 199.6, 204.4), UP.slice(1)), ...tan("N", 316.8, about(1.6, 186, 190.4, 195, 199.6, 204.4), DOWN.slice(1)), ...tan("E", 207.4, about(1.2, 313.2, 315.4), UP), // hidden by the hotel, estimate
      curtain("S", 294.3, [186.8, 191.2], [0.9], 3.2, 4, { glass: ["night", "smoke"], rails: [2.4] }),
    ],
    signs: [sign("S", 294.15, 179.1, 3.75, 6, 1.05, "V PARK \u039B", "transparent", "#f4f2ec"), sign("S", 292.15, 189, 4.6, 1.8, 0.7, "2023", "transparent", "#2a2c30")],
    doors: [entry("S", 294.2, 189, 0.95, 2, 2.6, { name: "Aertson Midtown", storefront: "double" })],
  },
  stack("S", 294.3, [177.3, 181.1], [36.05]), stack("W", 173.5, [298.2, 301.6], [30.05, 33, 36.05]), bow("S", 294.3, [176.9, 181.5], 0.95, [15.65, 18.6, 21.55, 24.5, 27.45, 30.4]), column("S", 294.6, [188.9, 191.4], [[189.2, 191.1]], [8.85, 12.35, ...DOWN.slice(3).map((y) => y - 0.35), ...BAL]), column("S", 294.3, [177.2, 181.2], [], [9.0], 1.1),
  column("W", 176, [312.2, 314.6], [[312.5, 314.3]], UPPER), column("W", 176, [306.2, 308.7], [[306.5, 308.4]], UPPER),
);

// ---------------------------------------------------------------- Pool podium on Broadway
const poolPlan: Plan = clockwise([[294.6, 166.7], [298.3, 166.7], [298.3, 162.7], [308.2, 162.7], [308.2, 163.5], [320.2, 163.5], [320.2, 162.9], [332.4, 162.9], [332.4, 183.6], [294.6, 183.6]]);
const PF = [7.15, 10.15, 13.1, 16.05], poolFaces: [Face, number, Span][] = [["W", 162.7, [298.1, 308.4]], ["W", 163.5, [308.2, 320.2]], ["W", 162.9, [320, 332.4]], ["S", 294.6, [166.5, 173.6]], ["S", 298.3, [162.5, 166.7]]];
const poolBal = (at: number, c: Span): Partial<Massing> => { const d: Span = [mid(c) - 1.05, mid(c) + 1.05]; return join(heavy("W", at, c, [d], PF), { wallBands: [...tan("W", at, [d], [19.75], 2.15, { rails: [] }), ...tan("W", at, about(1.1, mid(c) - 0.8, mid(c) + 0.8), [5.1], 1.6)], fences: juliets("W", at, [[d[0] - 0.15, d[1] + 0.15]], [19.75]) }); };
const lounger = (u: number, w: number, head: 1 | -1): Slab[] => [slab([u - 0.33, u + 0.33], [w - 0.95, w + 0.95], DECK + 0.25, 0.1, "recWhite"), unit(u, w + head * 0.8, DECK + 0.35, 0.66, 0.3, 0.35, "recWhite"), unit(u, w, DECK, 0.5, 1.5, 0.25, "recPole")];
const ARCHES: { c: Span; at: number }[] = [{ c: [325.2, 328], at: 162.9 }, { c: [320.6, 323.4], at: 162.9 }, { c: [314.8, 318], at: 163.5 }, { c: [310.2, 313.4], at: 163.5 }, { c: [304.4, 307], at: 162.7 }, { c: [299.7, 302.3], at: 162.7 }, { c: [329.6, 331.6], at: 162.9 }];
const pool: Partial<Massing> = join(
  { volumes: [planVolume(poolPlan, 7.1, { facade: STONE, floors: 2, roofColor: "aertsonRoof" }), planVolume(poolPlan, 19.4, { y0: 7, facade: BRICK, floors: 4, roofColor: "aertsonRoof" }), planVolume(poolPlan, DECK - 0.05, { y0: 19.3, facade: TAN, floors: 1, roofColor: "aertsonRoof" })],
    slabs: [
      ...poolFaces.flatMap(([f, at, c]) => [...cornice(f, at, c, 24.1, 1.15), belt(f, at, c, 19.2, 0.42, 0.16), belt(f, at, c, 6.8, 0.3, 0.16), belt(f, at, c, 4.4, 0.25, 0.12), walled(onFace(f, at, c, 25.2, 0.75, 0.25, "stone", 0.3), TAN), onFace(f, at, c, 25.95, 0.1, 0.32, "aertsonStone", 0.36), onFace(f, at, c, -0.4, 1.1, 0.05, "aertsonSlate")]),
      // Deck: boards, pool with letters, shallow lounge, counter, cabanas
      slab([298.7, 332.2], [163.9, 183.4], DECK - 0.06, 0.08, "adeliciaTan"), slab([294.9, 298.7], [167, 173.4], DECK - 0.06, 0.08, "adeliciaTan"), slab([307.6, 329.6], [166.1, 172.6], DECK, 0.06, "recWhite"), slab([308, 329.2], [166.5, 172.2], DECK + 0.02, 0.06, "aertsonPool"), slab([318.2, 329.8], [172, 180.8], DECK, 0.06, "recWhite"), slab([318.6, 329.4], [172, 180.4], DECK + 0.02, 0.07, "villagePool"),
      ...every(310.5, 326.5, 8).flatMap((u) => [slab([u - 0.6, u + 0.6], [168.9, 169.1], DECK + 0.06, 0.04, "signBlue"), slab([u - 0.1, u + 0.1], [168.4, 170.2], DECK + 0.06, 0.045, "signBlue")]), ...[-1, 1].map((d) => ({ ...unit(324 + d * 0.8, 176.4, DECK + 0.08, 0.35, 4, 0.03, "recWhite"), turn: d * 22 })),
      ...[312, 313.6, 315.2, 316.8, 320, 321.6, 323.2, 324.8, 326.4, 328].flatMap((u) => lounger(u, 164.9, -1)), ...[319.5, 321.5, 323.5, 325.5, 327.5].flatMap((u) => lounger(u, 182, 1)), ...[320.4, 322.4, 325.6, 327.6].flatMap((u) => [174.4, 178.4].flatMap((w) => [unit(u, w, DECK + 0.1, 0.65, 1.8, 0.25, "recWhite")])),
      ...[169.2, 172].flatMap((w) => [slab([330.1, 332], [w - 1.1, w + 1.1], DECK + 2.3, 0.12, "recWhite"), unit(331.2, w, DECK, 1.4, 1.8, 0.45, "recWhite"), ...[330.2, 331.9].flatMap((u) => [w - 1, w + 1].map((c) => unit(u, c, DECK, 0.1, 0.1, 2.3, "aertsonSlate")))]),
      unit(303.8, 164.1, DECK, 6.4, 0.75, 1, "aertsonStone"), unit(303.8, 164.1, DECK + 1, 6.5, 0.85, 0.08, "aertsonDark"), unit(302.4, 164.1, DECK + 1.05, 1, 0.7, 0.3, "medSilver"), ...[[309.5, 164.6], [317.2, 173.9], [317.2, 177.4], [317.2, 180.9], [331.3, 175.6]].map(([u, w]) => unit(u!, w!, DECK, 0.8, 0.8, 0.95, "ivy")),
      // Iron pergola on the front corner
      ...[295.4, 299.6].flatMap((u) => [167.6, 170.4, 173].map((w) => unit(u, w, DECK, 0.16, 0.16, 2.8, "iron"))), ...[295.4, 299.6].map((u) => slab([u - 0.1, u + 0.1], [167.2, 173.3], DECK + 2.8, 0.2, "iron")), ...every(167.4, 173.1, 11).map((w) => slab([295, 300], [w - 0.05, w + 0.05], DECK + 3, 0.14, "iron")),
      // Sushi bar with a red fascia
      onFace("S", 294.6, [167, 173.4], 4.5, 0.95, 0.28, "plantRust"), onFace("S", 294.6, [167.4, 173.2], 0.5, 3.8, 0.04, "garlandInside"),
      ...[1.4, 2.05, 2.7, 3.35, 4].flatMap((y) => [belt("W", 162.7, [298.3, 308.2], y, 0.06, 0.06), belt("W", 163.5, [308.2, 320.2], y, 0.06, 0.06), belt("W", 162.9, [320.2, 332.4], y, 0.06, 0.06)]), ...ARCHES.flatMap(({ c, at }) => [onFace("W", at, [c[0] - 0.25, c[1] + 0.25], 0.1, 3.35, 0.1, "aertsonStone"), onFace("W", at, c, 0.1, 2.9, 0.13, "divinityDark"), onFace("W", at, half(c, 0.35), 3, 0.3, 0.13, "divinityDark"), onFace("W", at, half(c, 0.8), 3.3, 0.18, 0.13, "divinityDark")]), ...[308.9, 303.3, 319.4, 324.3].flatMap((u) => lantern("W", u < 308.2 ? 162.7 : u < 320 ? 163.5 : 162.9, u, 2.4)),
    ],
    wallBands: [
      ...inBrick("W", 163.5, about(0.9, 318.8, 316.9, 315, 313.1, 311.2, 309.3), [8.6, 11.5, 14.5, 17.35], 1.6), ...tan("W", 163.5, about(0.9, 318.8, 316.9, 315, 313.1, 311.2, 309.3), [5.1, 20.3], 1.6), ...inBrick("S", 294.6, about(1.15, 167.9, 170.3, 172.6), [8.8, 11.7, 14.6, 17.35], 1.6), ...tan("S", 294.6, about(1.15, 167.9, 170.3, 172.6), [20.6]), ...tan("S", 294.6, about(1.15, 167.9, 170.3, 172.6), [5.65], 1.1), ...inBrick("S", 298.3, about(1.1, 164.7), [8.8, 11.7, 14.6, 17.35], 1.6), ...tan("S", 298.3, about(1.1, 164.7), [5.1, 20.6], 1.6),
      curtain("S", 294.55, [167.6, 173], [0.7], 3.3, 5, { glass: ["night", "smoke"], rails: [2.3] }),
    ],
    signs: [sign("S", 294.27, 170.2, 4.55, 5.4, 0.85, "ICHIGO ICHIE", "transparent", "#ffffff"), sign("W", 162.35, 317.5, 3.75, 3.8, 0.8, "HENLEY", "#1e2b33", "#e7c98d")],
    doors: [entry("W", 163.4, 308.95, 0.5, 1.1, 2.4, { name: "Henley", storefront: true }), entry("S", 294.5, 171.6, 0.7, 1.8, 2.4, { name: "Ichigo Ichie", storefront: "double" })],
    // Street patio of the restaurant under string lights
    patioTables: every(310, 326, 6).flatMap((u, i) => [{ u, w: 160.6, y: 0.1, tone: "garlandOak" as const, square: true as const }, ...(i % 2 ? [{ u, w: 157.8, y: 0, tone: "garlandOak" as const, square: true as const }] : [])]),
    tubes: [...every(309, 327, 4).map((u) => post(u, 155.6, -0.4, 3.4, 0.06, "iron")), ...every(309, 327, 4).flatMap((u) => every(155.6, 162, 6).map((w, i) => post(u, w, 3.05 + Math.abs(i - 2.5) * 0.12, 3.2 + Math.abs(i - 2.5) * 0.12, 0.08, "festoon")))],
    fences: [{ points: [[308.6, 162.4], [308.6, 155.4], [327.4, 155.4], [327.4, 162.4]], y: 0.1, height: 1, pitch: 1.2, tone: "iron" }],
    plants: every(309.5, 326.5, 9).map((u, i) => ({ kind: "evergreen" as const, u, w: 154.6, h: 0.9, r: 0.6, seed: i + 200 })),
  },
  poolBal(162.9, [325.2, 328.4]), poolBal(162.9, [320.7, 323.5]), poolBal(162.7, [304.1, 307.2]), poolBal(162.7, [299.6, 302.7]),
);

// ---------------------------------------------------------------- 21st Avenue: blades, shop signs, sidewalk
const shopSign = (u: number, width: number, text: string, bg: string, fg: string, subtitle?: string) => sign("W", pw(u) - 0.2, u, 6.05, width, 0.75, text, bg, fg, subtitle ? { subtitle } : {});
const street: Partial<Massing> = {
  slabs: [
    slab([28.8, 35.7], [327.7, 328.8], 5.95, 0.22, "aertsonStone"), ...[29, 35.6].map((u) => slab([u - 0.12, u + 0.12], [328.3, 328.8], 1.4, 4.6, "aertsonStone")),
    // Blades on both ends of the podium: flat dark panel in a frame
    ...([[36.9, 326.9, 10.6, 20.4], [-21.9, 327.2, 10, 19.6]] as const).flatMap(([u, w, a, b]) => [slab([u - 0.12, u + 0.12], [w - 0.05, w + 1.75], a - 0.08, b - a + 0.16, "aertsonDark"), slab([u - 0.05, u + 0.05], [w + 1.7, w + 2.6], a + 1.2, 0.15, "iron"), slab([u - 0.05, u + 0.05], [w + 1.7, w + 2.6], b - 1.3, 0.15, "iron")]),
    // Planters, bike rack bases, bin
    ...[11.5, 7].flatMap((u) => [unit(u, 325.6, ground(u) - 0.1, 2.4, 1, 0.65, "recWhite"), unit(u, 325.6, ground(u) + 0.55, 2.1, 0.75, 0.2, "ivy")]), ...[29.6, 30.8, 32, 33.2].map((u) => unit(u, 325.8, ground(u) - 0.1, 0.35, 0.8, 0.55, "aertsonDark")), unit(17, 325.6, ground(17) - 0.1, 0.65, 0.65, 1.1, "aertsonSlate"),
    ...[24, 9.5, -5.5].flatMap((u) => [...[-1, 1].map((d) => unit(u + d * 0.5, 325, ground(u) + 3.8, 0.6, 0.05, 1.25, "aertsonDark")), ...[-1, 1].map((d) => unit(u + d * 0.5, 325, ground(u) + 4.1, 0.3, 0.07, 0.7, "hawkGold", 25))]),
  ],
  tubes: [24, 9.5, -5.5].flatMap((u) => [post(u, 325, ground(u) - 0.3, ground(u) + 0.6, 0.13, "aertsonSlate"), post(u, 325, ground(u) + 0.6, ground(u) + 6.3, 0.07, "aertsonSlate"), post(u, 324.6, ground(u) + 5.9, ground(u) + 6.2, 0.2, "iron")]),
  signs: [
    ...([[36.9, 326.9, 10.6, 9.8, "THE RESIDENCES"], [-21.9, 327.2, 10, 9.6, "AERTSON MIDTOWN"]] as const).map(([u, w, y, h, text]) => ({ u: u + 0.22, w: w + 0.85, y0: y, width: 1.6, height: h, text, layout: "stacked" as const, bg: "#a8a196", fg: "#26272a", border: "#2c2d31" })),
    ...([[36.9, 326.9, 10.6, 9.8, "THE RESIDENCES"], [-21.9, 327.2, 10, 9.6, "AERTSON MIDTOWN"]] as const).map(([u, w, y, h, text]) => ({ u: u - 0.22, w: w + 0.85, flip: true, y0: y, width: 1.6, height: h, text, layout: "stacked" as const, bg: "#a8a196", fg: "#26272a", border: "#2c2d31" })),
    sign("W", 327.65, 33.6, 6.05, 2.4, 0.9, "nada", "transparent", "#d8879b"), sign("W", 328.95, -8.9, 4.2, 1.9, 0.5, "AINSWORTH", "transparent", "#c9a45c"),
    shopSign(20.6, 4.6, "FIVE IRON GOLF", "#15171a", "#ffffff"), shopSign(10.5, 4.4, "CORTLAND AERTSON", "#23262b", "#e9dfc8"), shopSign(-16.2, 4.2, "MILANO NAILS SPA", "#f4eee6", "#8a4b5f"),
  ],
  doors: ([[21.4, "Five Iron Golf"], [9.4, "Cortland Aertson"], [-14.4, "Milano Nails Spa"], [-8.9, "Ainsworth"]] as const).map(([u, name]) => entry("W", pw(u) - 0.12, u, ground(u), 1.8, 2.4, { name, storefront: true })).concat([entry("W", 328.65, 30.4, ground(30), 1.1, 2.4, { name: "Nada", storefront: true })]),
  pavements: [{ points: [[-24, 324.3], [-24, 329.8], [37.3, 329.8], [37.3, 324.3]], tone: "commonsWalk" }, { points: [[37.3, 324.3], [37.3, 329.4], [62, 331], [66, 335.6], [58.7, 326.7]], tone: "commonsWalk" }, { points: [[37.3, 329], [37.3, 348.6], [51.6, 348.6], [66, 335.6], [62, 330.6]], tone: "paving" }, { points: [[-24, 326.4], [-22.8, 326.4], [-22.8, 371], [-24, 371]], tone: "commonsWalk" }],
  groundPaint: [{ tone: "aertsonDark", layer: 0, paved: true, points: [[-22.5, 371.2], [54, 371.2], [58, 380], [-22.5, 377.5]] }],
  plants: [...[33.8, 27, 19.6, 4.2, -1.4, -12, -18.5].map((u, i) => ({ kind: "bareTree" as const, u, w: 325.4, h: 6.6, r: 2, seed: i + 300 })), ...[352.5, 360.5, 368].map((w, i) => ({ kind: "evergreen" as const, u: -23.6, w, h: 1, r: 0.7, seed: i + 320 }))],
};
/** Low name wall beside the garage drive, on the Broadway corner. */
const corner: Partial<Massing> = {
  slabs: [slab([289.6, 290], [167.2, 173.4], 0.1, 1.35, "kimptonGreige"), slab([289.5, 290.1], [167.1, 173.5], 1.45, 0.1, "aertsonStone"), slab([290.1, 294], [167.3, 173.3], 0.1, 0.65, "mulch")], signs: [sign("S", 289.55, 170.3, 0.55, 5.6, 0.7, "AERTSON MIDTOWN", "transparent", "#4a4b4f")],
  plants: every(168.2, 172.6, 4).map((w, i) => ({ kind: i % 2 ? "tanTuft" as const : "evergreen" as const, u: 291.6, w, h: 0.8, r: 0.6, seed: i + 340, y: 0.5 })), pavements: [{ points: [[283, 160], [283, 174], [294.6, 174], [294.6, 166.7], [298.3, 166.7], [298.3, 162.7], [332, 162.8], [332, 153], [300, 153]], tone: "commonsWalk" }],
};

// ---------------------------------------------------------------- Roof
const T = ROOF, roof: Partial<Massing> = {
  volumes: [box([27.5, 31.5], [348.5, 354.7], T, 46.3, TAN, { coping: true }), box([21.8, 25], [350.2, 354.3], T, 45.4, TAN, { coping: true }), box([-11.5, -8.2], [353.2, 359.5], T, 46.7, TAN, { coping: true })],
  slabs: [
    ...[48.2, 41.8, 36.6].flatMap((u) => [352.6, 364.4].flatMap((w) => condensers([u - 0.9, u + 0.9], [w, w + 1.5, w + 3], T))), ...[28.4].flatMap((u) => condensers([u - 0.9, u + 0.9], [364.4, 365.9, 367.4], T)), ...[14.4, 10.2, 4.4, 0.6].flatMap((u) => [349.6, 354.6].flatMap((w) => condensers([u - 0.8, u + 0.8], [w, w + 1.4, w + 2.8], T))),
    ...[-6.2, -14].flatMap((u) => [349.6, 362.6].flatMap((w) => condensers([u - 0.8, u + 0.8], [w, w + 1.4, w + 2.8], T))), unit(23, 363, T, 2.4, 2.4, 1.4, "recWhite"), unit(-11, 350.5, T, 1.8, 2, 1.2, "recWhite"), unit(-17.6, 356, T, 2.2, 1.8, 1.1, "bakerMetal"),
  ],
};
const wingRoof: Partial<Massing> = { slabs: ([[313, 187], [313, 193.5], [311, 200], [306, 188], [301.5, 188.5], [306, 207], [301.5, 200], [297, 196.5], [296.5, 205]] as const).flatMap(([u, w]) => condensers([u - 0.8, u + 0.8], [w - 1.4, w, w + 1.4], T)) };

const { volumes = [], ...rest } = join(podium, upper, court, street, roof, ...[wing, pool, corner, wingRoof].map((part) => fromGrid(part, N, G)));
export const AERTSON_MIDTOWN: Massing = { grid: G, baseH: 0, closedEaves: true, ...rest, volumes };
