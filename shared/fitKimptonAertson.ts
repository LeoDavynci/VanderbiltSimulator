import type { Massing, Slab, Volume } from "./buildingSpecs";
import { about, balconies, condensers, curtain, entry, every, juliets, lantern, post, r2, rim, sign, storeys, walled, windows, type Look } from "./aertsonKit";
import { join } from "./commonsHouseKit";
import { onFace, paved, slab, unit, type Face, type Span } from "./scarrittKit";
import { clockwise, planVolume, type Plan } from "./wallBands";

// Kimpton Aertson Hotel (way/558056309) on the 55.1 degree grid: u runs along Broadway toward 20th Avenue, w away from Broadway. Plan from the
// 2026 aerial, heights from the lidar (tower 58.1, podium terrace 24.5, southwest wing 28.2 and 31), openings measured on the Google Earth and
// Street View pictures. Heights stand on the building base (Broadway is 0 to 0.6). Parts list: data/reference/kimpton-aertson/parts.md.

const TAN = "kimpton_greige", GREY = "kimpton_grey", PALE = "kimpton_white", DARK_BRICK = "brick_kimpton_dark", BUFF_BRICK = "brick_kimpton_cream";
const STOREY = 2.94, ROWS = storeys(5.85, 16, STOREY), LOW = storeys(5.85, 6, 2.96), UP = storeys(29.5, 8, STOREY), EIGHTH = 24.3, TOP = 54.1, H = 2;
const SOFFIT = 4.9, PODIUM = 24.5, ROOF = 57.2;
const box = (u: Span, w: Span, y0: number | undefined, eave: number, facade: string, more: Partial<Volume> = {}): Volume => ({ u, w, ...(y0 === undefined ? {} : { y0 }), eave, roof: "flat", facade, floors: 1, bands: [], roofColor: "kimptonRoof", ...more });
/** Panel of another stucco colour on a wall; its windows go on `at` plus or minus SKIN. */
const strip = (face: Face, at: number, c: Span, y0: number, y1: number, facade: string): Slab => walled(onFace(face, at, c, y0, y1 - y0, 0.04, "stone", 0.02), facade);
const SKIN = 0.05, W_TOWER = 154.8, S_FACE = 332.8, N_POD = 378.7, N_TOWER = 376.7, W_POD = 162.7, E_FACE = 207.5, W_INNER = 184, N_INNER = 354.9;
const s = (face: Face, at: number): number => at + (face === "N" || face === "E" ? SKIN : -SKIN);
const win = (face: Face, at: number, spans: readonly Span[], y: number[], h = H, look: Look = {}) => windows(face, s(face, at), spans, y, h, look);

// ---------------------------------------------------------------- Main tower along the alley
const towerPlan: Plan = clockwise([[333, W_INNER], [368.5, W_INNER], [368.5, 185.5], [373, 185.5], [373, W_INNER], [N_TOWER, W_INNER], [N_TOWER, 200], [375.2, 200], [375.2, 204.6], [N_TOWER, 204.6], [N_TOWER, E_FACE], [333, E_FACE]]);
const southCorner = balconies("S", 333, [201.4, 206.2], UP.map((y) => y - 0.55), 1.35, "kimptonWhite", { pitch: 0.4 });
const northBalconies = balconies("N", 375.2, [200.05, 204.55], [28.95, ...UP.slice(1).map((y) => y - 0.55), TOP - 0.55], 1.6, "kimptonWhite", { pitch: 0.4 });
const innerBalconies = balconies("W", 185.5, [368.55, 372.95], [28.95, ...UP.slice(1).map((y) => y - 0.55), TOP - 0.55], 1.6, "kimptonWhite", { pitch: 0.4 });
const nookBalconies = balconies("N", N_INNER, [181.2, 183.9], UP.map((y) => y - 0.55), 1.4, "kimptonWhite", { pitch: 0.4 });
const J_SOUTH: Span[] = [[165.7, 167.4], [172.7, 174.5], [177.5, 179.3]], J_TAN: Span[] = [[188.3, 190.3], [198.3, 200.2]], J_EAST: Span[] = [[345.7, 347.4], [351.4, 353.3], [357.1, 358.9]], J_INNER: Span[] = [[176.3, 178.4], [169.2, 171.2]];
const tower: Partial<Massing> = {
  volumes: [
    planVolume(towerPlan, ROOF, { facade: PALE, floors: 16, roofColor: "kimptonRoof" }),
    // White block toward Broadway: south strip, taller spine with the bar doors, terrace
    box([333, N_INNER], [163.2, W_INNER + 0.1], undefined, 53.9, PALE), box([339.2, 346], [164.2, W_INNER + 0.1], 53.8, 58.3, PALE, { coping: true }),
  ],
  slabs: [
    ...rim([333, N_TOWER], [W_INNER, E_FACE], ROOF, 0.9, PALE, "kimptonWhite"), ...rim([333, 339.2], [164.2, W_INNER], 53.9, 0.3, PALE, "kimptonWhite", "SW"), ...rim([346, N_INNER], [164.2, W_INNER], 53.9, 1, PALE, "kimptonWhite", "N"),
    strip("S", 333, [184, 201.3], 0, 58.1, TAN), strip("E", E_FACE, [333, 336.7], 0, 58.1, GREY), strip("E", E_FACE, [367.7, 372.5], PODIUM, 58.1, TAN), strip("N", N_TOWER, [193.7, 200], PODIUM, 58.1, TAN), strip("N", N_TOWER, [185, 191], PODIUM, 58.1, GREY),
    strip("W", W_INNER, [N_INNER, 368.5], PODIUM, 58.1, TAN), strip("N", N_INNER, [164.4, 181.2], PODIUM, 53.9, TAN), strip("W", W_INNER, [339.2, N_INNER], 53.9, 58.1, PALE),
    // Stucco joints every fourth storey
    ...[29, 40.8, 52.5].flatMap((y) => [onFace("S", 333, [164.3, 207.5], y, 0.05, 0.05, "recPole"), onFace("E", E_FACE, [336.7, N_TOWER], y, 0.05, 0.05, "recPole"), onFace("W", W_INNER, [N_INNER, 368.5], y, 0.05, 0.05, "recPole")]),
    ...[336.7, 343.2, 367.7].map((u) => onFace("E", E_FACE, [u - 0.03, u + 0.03], 3, 55, 0.05, "recPole")),
    // Bar doors under the spine, terrace furniture
    ...[[167.5, 170.6], [171.6, 174.8], [175.8, 179]].flatMap(([a, b]) => [onFace("N", 346, [a!, b!], 54, 2.9, 0.03, "divinityDark"), onFace("N", 346, [a! - 0.1, b! + 0.1], 56.9, 0.16, 0.12, "kimptonGreige"), onFace("N", 346, [(a! + b!) / 2 - 0.05, (a! + b!) / 2 + 0.05], 54, 2.9, 0.07, "iron")]), ...[171.1, 175.3].flatMap((w) => lantern("N", 346, w, 55.4)),
    slab([346.2, 354.5], [164.6, 183.8], 53.9, 0.06, "adeliciaTan"), ...[167, 171.5, 176.2, 180.4].flatMap((w) => [unit(352.6, w, 53.96, 0.8, 2.2, 0.42, "recWhite"), unit(350.9, w, 53.96, 0.8, 0.8, 0.35, "aertsonDark"), unit(353, w, 54.38, 0.22, 2.2, 0.4, "recWhite")]),
    ...southCorner.slabs, ...northBalconies.slabs, ...innerBalconies.slabs, ...nookBalconies.slabs,
  ],
  fences: [
    ...southCorner.fences, ...northBalconies.fences, ...innerBalconies.fences, ...nookBalconies.fences, ...juliets("S", 333, J_SOUTH, UP), ...juliets("S", 333.05, J_TAN, [...UP, TOP]), ...juliets("E", E_FACE, J_EAST, UP), ...juliets("W", W_INNER, [[361, 362.9]], [...UP, TOP]), ...juliets("N", N_INNER, J_INNER, UP),
  ],
  wallBands: [
    ...win("S", 333, [...J_SOUTH, [169.2, 170.8], [175.5, 176.3], [181.1, 182.7]], UP), ...win("S", 333, [...J_TAN, [185.4, 187.2], [191.7, 193.4], [194.7, 196.3]], [...UP, TOP]), ...win("S", 333, [[204, 205.8]], [...UP, TOP]),
    ...win("E", E_FACE, [[333.9, 334.7], [335.1, 335.8], [336.05, 336.6]], [EIGHTH, ...UP, TOP], H), ...win("E", E_FACE, [...J_EAST, [339.1, 340.8], [348.6, 349.4], [354.4, 355.1], [360.8, 362.4], [364.4, 366]], UP), ...win("E", E_FACE, [[368.7, 369.5], [370.4, 371.2]], [...UP, TOP]),
    curtain("E", E_FACE + SKIN, [372.6, 374.7], [29.4], 23.2, 2, { rails: UP.slice(1).map((y) => r2(y - 29.8)) }), curtain("E", E_FACE + SKIN, [372.6, 374.7], [53.5], 2.8, 2),
    ...win("E", E_FACE, [[339.1, 340.8], [342.4, 343.2]], [EIGHTH]), ...win("E", E_FACE, [[345.7, 349.5], [351.4, 355.1]], [EIGHTH], 2.3, { pitch: 0.95 }),
    ...win("N", N_TOWER, [[196, 196.95], [197.55, 198.45]], [...UP, TOP]), ...win("N", N_TOWER, [[192.2, 193.1]], [EIGHTH + 2.2, ...UP.slice(1), TOP]), curtain("N", N_TOWER + SKIN, [185.8, 190.6], [25.4], 30.9, 4, { rails: [2.6, 5.4, ...every(8.4, 28.9, 8)] }),
    ...windows("N", 375.2, [[200.6, 204]], [28.95, ...UP.slice(1).map((y) => y - 0.55), TOP - 0.55], 2.35, { pitch: 1.15, rails: [] }),
    ...win("W", W_INNER, [[364.8, 366.6], [361, 362.9], [357.5, 359.3]], [...UP, TOP]), curtain("W", W_INNER - SKIN, [373.4, 376.5], [25.4], 30.9, 3, { rails: [2.6, 5.4, ...every(8.4, 28.9, 8)] }), ...windows("W", 185.5, [[371.1, 372.7]], [28.95, ...UP.slice(1).map((y) => y - 0.55), TOP - 0.55], 2.35, { rails: [] }),
    ...win("N", N_INNER, [...J_INNER, [179.3, 180.2], [172.7, 174.5], [165.9, 167.8]], UP), ...windows("N", N_INNER, [[181.8, 183.5]], UP.map((y) => y - 0.55), 2.35, { rails: [] }),
  ],
};

// ---------------------------------------------------------------- Corner tower over the porte cochere
const cornerFloors = storeys(4.95, 16, STOREY), cornerBalconies = balconies("N", N_INNER, [155.2, 159.7], cornerFloors, 1.9, "kimptonWhite", { pitch: 1.5, tone: "medSilver" });
const westFloors = UP.map((y) => y - 0.55), westBalconies = balconies("W", W_TOWER, [334.4, 339.3], westFloors, 1.35, "kimptonWhite", { pitch: 0.4 });
/** Clear glass between the posts of a corner balcony. */
const cornerGlass = cornerFloors.flatMap((y): Slab[] => [slab([356.7, 356.74], [155.3, 159.6], y + 0.1, 0.85, "kimptonGlass"), slab([355, 356.7], [155.24, 155.28], y + 0.1, 0.85, "kimptonGlass"), slab([355, 356.7], [159.62, 159.66], y + 0.1, 0.85, "kimptonGlass")].map((p) => ({ ...p, mirror: { clear: 0.35, calm: 0.7 } })));
const LOWER: Span = [332.5, 345.2], W_LOWER = 154.2;
const cornerTower: Partial<Massing> = {
  volumes: [
    box([S_FACE, N_INNER], [W_TOWER, 164.3], SOFFIT, 53.9, GREY), box(LOWER, [W_LOWER, 164.3], SOFFIT, 28.3, GREY, { roofColor: "kimptonRoof" }),
    box([333.6, 354.2], [155.7, 164.2], 53.8, ROOF, PALE), box([332.2, 344.1], [153.3, 164.5], ROOF, 57.75, PALE),
  ],
  slabs: [
    slab([LOWER[0] - 0.12, LOWER[1] + 0.12], [W_LOWER - 0.12, 164.3], 28.2, 0.35, "kimptonGreige"), ...rim([332.2, 344.1], [153.3, 164.5], 57.75, 0.65, PALE, "kimptonWhite"), ...rim([S_FACE, N_INNER], [W_TOWER, 164.3], 53.9, 0.25, GREY, "kimptonGreige", "NSW"),
    strip("W", W_TOWER, [345.3, 349.2], SOFFIT, 53.9, PALE), strip("W", W_TOWER, [S_FACE, 334.4], 28.5, 53.9, PALE), strip("S", S_FACE, [W_TOWER, 156.3], 28.5, 53.9, PALE), strip("S", S_FACE, [163.3, 164.3], 28.5, 53.9, PALE), strip("N", N_INNER, [159.8, 164.3], SOFFIT, 53.9, PALE), strip("W", W_LOWER, [334, 339.6], SOFFIT + 0.4, 27.4, TAN), strip("S", LOWER[0], [W_LOWER, 155.4], SOFFIT, 28.2, PALE),
    // Setback top floor: louvres on one half, glass posts on the other
    ...every(334.4, 344.6, 22).map((u) => onFace("W", 155.7, [u - 0.09, u + 0.09], 54.4, 2.4, 0.1, "kimptonWhite")), ...every(156.4, 163.6, 15).map((w) => onFace("S", 333.6, [w - 0.09, w + 0.09], 54.4, 2.4, 0.1, "kimptonWhite")),
    onFace("W", 155.7, [334.2, 344.8], 54.4, 2.4, 0.02, "kimptonDark"), onFace("S", 333.6, [156.2, 163.8], 54.4, 2.4, 0.02, "kimptonDark"),
    // Framed A high on the north side
    onFace("N", N_INNER, [160.3, 162.2], 49.3, 2.4, 0.12, "iron"), onFace("N", N_INNER, [160.42, 162.08], 49.42, 2.16, 0.14, "kimptonWhite"),
    ...cornerBalconies.slabs, ...westBalconies.slabs, ...cornerGlass,
    slab([S_FACE, N_INNER], [W_TOWER, 163.2], SOFFIT - 0.12, 0.14, "recWhite"),
  ],
  fences: [...cornerBalconies.fences, ...westBalconies.fences],
  // Pergola: four long beams rising toward 20th Avenue, five across
  beams: [
    ...[153.8, 157.4, 161, 164.6].flatMap((w) => ([[343.9, 348, 0], [348, 352.2, 1], [352.2, 356.2, 2]] as const).map(([a, b, i]) => ({ from: [a, w, 58 + [0, 0.12, 0.36][i]!] as [number, number, number], to: [b, w, 58 + [0.12, 0.36, 0.72][i]!] as [number, number, number], width: w === 153.8 || w === 164.6 ? 1.1 : 0.6, depth: 0.5, tone: "kimptonWhite" as const }))),
    ...([[344.2, 58], [347, 58.08], [350, 58.22], [353, 58.42], [355.9, 58.69]] as const).map(([u, y]) => ({ from: [u, 153.6, y] as [number, number, number], to: [u, 164.8, y] as [number, number, number], width: 0.85, depth: 0.45, tone: "kimptonWhite" as const })),
  ],
  tubes: [[354.3, 154.9], [354.3, 164], [348.6, 154.9]].map(([u, w]) => post(u!, w!, 53.9, 58.1, 0.14, "kimptonWhite")),
  wallBands: [
    curtain("W", W_TOWER - SKIN, [350, N_INNER - 0.05], [5.3], 48.4, 4, { rails: ROWS.slice(1).flatMap((y) => [r2(y - 5.3 - 0.55), r2(y - 5.3 + 0.35)]) }), curtain("N", N_INNER, [155, 159.7], [5.3], 48.4, 4, { rails: ROWS.slice(1).map((y) => r2(y - 5.85)) }),
    ...win("W", W_TOWER, [[346.4, 348.2]], ROWS), ...win("W", W_TOWER, about(0.95, 343.05, 341.2), UP), ...win("W", W_LOWER, about(0.95, 343.05, 341.2, 338.6), ROWS.slice(0, 8)), curtain("W", W_LOWER - SKIN, [335, 337.4], [5.8], 21.4, 2, { rails: ROWS.slice(1, 7).map((y) => r2(y - 5.8 - 0.4)) }),
    ...windows("W", W_TOWER, [[335, 338.8]], westFloors, 2.35, { pitch: 1.25, rails: [] }),
    curtain("S", S_FACE - SKIN, [156.4, 158.8], [29.3], 22.7, 2, { rails: UP.slice(1).map((y) => r2(y - 29.8)) }), curtain("S", LOWER[0] - SKIN, [155.7, 158.5], [15], 12.5, 2, { rails: [2.4, 5.3, 8.3, 11] }), ...win("S", S_FACE, [[160.2, 161.2], [161.7, 162.7]], UP), ...win("S", LOWER[0], [[160.2, 161], [161.4, 162.2]], ROWS.slice(0, 8)),
    ...win("N", N_INNER, [[162.4, 163.4]], ROWS), curtain("W", 155.7, [345.4, 353.8], [54.2], 2.7, 7), curtain("N", 354.2, [156, 163.8], [54.2], 2.7, 6),
  ],
  signs: [sign("N", N_INNER + 0.15, 161.25, 49.5, 1.5, 1.95, "A", "transparent", "#26282b", { fontScale: 1.5 })],
};

// ---------------------------------------------------------------- Podium on the 20th Avenue corner and its roof terrace
const PAVILION = { u: [355.5, 375] as Span, w: [167, 185.4] as Span };
const POD_W: Span[] = [[370.3, 372], [366.7, 368.5], [362.8, 364.7], [359.2, 361]];
const podium: Partial<Massing> = {
  volumes: [box([354.8, N_POD], [W_POD, E_FACE], undefined, PODIUM, TAN, { floors: 7 }), box(PAVILION.u, PAVILION.w, PODIUM - 0.1, 30.3, PALE, { coping: true })],
  slabs: [
    ...rim([354.9, N_POD], [W_POD, E_FACE], PODIUM, 0.55, TAN, "kimptonWhite", "NEW"), slab([355.2, 378.3], [163.1, 184], PODIUM - 0.05, 0.12, "patio"),
    strip("W", W_POD, [374.4, N_POD], 5.2, PODIUM, GREY), strip("N", N_POD, [W_POD, 167.4], 5.2, PODIUM, GREY), strip("W", W_POD, [373.3, 374.4], 5.2, PODIUM, PALE), strip("N", N_POD, [167.4, 169], 5.2, PODIUM, PALE), strip("W", W_POD, [354.9, 357.6], 5.2, PODIUM, PALE),
    strip("N", N_POD, [183.4, 186.2], 5.2, PODIUM, PALE), strip("N", N_POD, [186.2, 191.3], 5.2, PODIUM, GREY), strip("N", N_POD, [191.3, 194.2], 5.2, PODIUM, PALE), strip("E", E_FACE, [354.9, 367.7], 3, PODIUM, PALE),
    onFace("W", W_POD, [354.9, N_POD + 0.1], PODIUM - 0.3, 0.28, 0.12, "kimptonWhite"), onFace("N", N_POD, [W_POD, E_FACE], PODIUM - 0.3, 0.28, 0.12, "kimptonWhite"),
    // Pavilion: three wide dark doors on each open side with lanterns between
    ...([["W", 167, [358.8, 362.7]], ["W", 167, [364.3, 368.2]], ["W", 167, [370.2, 374.4]], ["N", 375, [167.6, 171.2]], ["N", 375, [173.3, 177.2]], ["N", 375, [178.7, 182.7]]] as [Face, number, Span][]).flatMap(([f, at, c]) => [onFace(f, at, c, 24.9, 4.1, 0.03, "divinityDark"), ...[0.33, 0.67].map((t) => { const m = c[0] + (c[1] - c[0]) * t; return onFace(f, at, [m - 0.05, m + 0.05], 24.9, 4.1, 0.07, "iron"); }), onFace(f, at, [c[0] - 0.1, c[1] + 0.1], 29, 0.14, 0.14, "kimptonGreige")]),
    ...[363.5, 369.2, 357.6].flatMap((u) => lantern("W", 167, u, 27)), ...[172.3, 178].flatMap((w) => lantern("N", 375, w, 27)),
    ...[164.8, 170, 176].map((w, i) => (i ? unit(377.1, w, PODIUM + 0.07, 0.8, 2, 0.45, "recWhite") : unit(366, w, PODIUM + 0.07, 2.4, 0.8, 0.45, "recWhite"))),
  ],
  wallBands: [
    curtain("W", W_POD - SKIN, [375.3, 378.3], [5.4], 18.6, 2, { rails: LOW.slice(1).flatMap((y) => [r2(y - 6), r2(y - 5.2)]) }), curtain("N", N_POD + SKIN, [163.2, 166.7], [5.4], 18.6, 3, { rails: LOW.slice(1).flatMap((y) => [r2(y - 6), r2(y - 5.2)]) }),
    ...win("W", W_POD, [...POD_W, [356.1, 357]], LOW, 2.15), ...win("N", N_POD, [...about(1.75, 204.5, 200.8, 196.8, 181.2, 177.5, 173.9), [170.3, 171.2], [192, 193.6], [184.1, 185.1]], LOW, 2.15), curtain("N", N_POD + SKIN, [187.3, 190.1], [9.6], 14.4, 3, { rails: LOW.slice(2).map((y) => r2(y - 9.9)) }),
  ],
};

// ---------------------------------------------------------------- Low wing by the pool of the apartments
const garage = (face: Face, at: number, spans: readonly Span[], rows: readonly number[], h: number): Slab[] => spans.flatMap(([a, b]) => rows.flatMap((y) => [onFace(face, at, [a, b], y, h, 0.05, "garlandInside"), onFace(face, at, [a, b], y + h * 0.42, 0.08, 0.09, "recPole")]));
const wing: Partial<Massing> = {
  volumes: [box([320, 333.1], [194, E_FACE], undefined, 28.2, PALE), box([320, 333.1], [183.5, 194], undefined, 31, PALE)],
  slabs: [
    ...rim([320, 333], [194, E_FACE], 28.2, 0.6, PALE, "kimptonWhite", "SE"), ...rim([320, 333], [183.5, 194], 31, 0.5, PALE, "kimptonWhite", "SWE"),
    // Open garage deck under the wing on the alley, on concrete columns
    onFace("E", E_FACE, [320.4, 332.6], 1.8, 4.4, 0.03, "garlandInside"), ...[320.6, 326.5, 332.4].map((u) => slab([u - 0.4, u + 0.4], [207.3, 208.2], 1.6, 4.8, "towerConcrete")), onFace("E", E_FACE, [320, 333], 6.1, 0.8, 0.3, "kimptonWhite"),
    // Louvred yard with the chiller
    ...rim([320.3, 326.5], [185.5, 192.5], 31, 3.6, PALE, "kimptonWhite", "NSEW", 0.25), unit(322.9, 188.9, 31, 2.7, 4.2, 2.9, "bakerMetal"), ...[322.2, 323.6].flatMap((u) => [187.5, 188.9, 190.3].map((w) => unit(u, w, 33.9, 1, 1, 0.05, "aertsonDark"))),
    // Pool side: dark doors under a flat awning
    ...([[321, 323.4], [324.2, 326.6], [327.4, 329.8], [330.6, 332.3]] as Span[]).flatMap((c) => [onFace("W", 183.5, c, 25.5, 3.6, 0.04, "divinityDark"), onFace("W", 183.5, [c[0] - 0.12, c[1] + 0.12], 29.1, 0.2, 0.2, "kimptonGreige")]), onFace("W", 183.5, [320, 333], 30, 0.18, 0.12, "kimptonWhite"),
    ...garage("E", E_FACE, [[328.8, 332.3], [333.8, 336.6]], [21, 18, 15.1, 12.1, 9.1], 1.6), ...garage("E", E_FACE, [[345.7, 349.3]], [20.8, 17.7, 14.7], 1.7),
    ...[323.5, 325.3, 340.1, 341.9].flatMap((u) => [22, 19, 16, 13, 10].map((y) => onFace("E", E_FACE, [u - 0.5, u + 0.5], y - 0.4, 0.9, 0.05, "kimptonGreige"))), ...[22, 18, 15].map((y) => onFace("E", E_FACE, [353.2, 354.2], y - 0.4, 0.9, 0.05, "kimptonGreige")),
    ...[338.5, 361, 365.5].flatMap((u) => [onFace("E", E_FACE, [u - 0.6, u + 0.6], 2.3, 2.5, 0.06, "aertsonDark"), onFace("E", E_FACE, [u - 0.7, u + 0.7], 4.8, 0.14, 0.1, "recPole")]), onFace("E", E_FACE, [320, N_TOWER], 2, 1.1, 0.04, "recPole"),
  ],
  wallBands: [...win("E", E_FACE, [[323.9, 324.8], [325.5, 326.4], [329, 330.8], [331.6, 332.5]], [EIGHTH]), ...win("S", 320, about(1.6, 187.2, 191, 197, 201, 205), [EIGHTH + 0.6], 1.9)], // the south wall is hidden from the street, estimate
};

// ---------------------------------------------------------------- Street level
const BASE_TOP = 5.2, shop = (face: Face, at: number, c: Span, y: number, h: number, lights: number) => curtain(face, s(face, at) + (face === "N" ? 0.05 : -0.05), c, [y], h, lights, { glass: ["night", "night", "smoke"], calm: 0.88, rails: [] });
const base: Partial<Massing> = {
  slabs: [
    // Podium base: dark brick foot, cream brick, dark line, pale fascia
    ...([["W", W_POD, [357.6, N_POD + 0.08]], ["N", N_POD, [W_POD - 0.08, E_FACE]]] as [Face, number, Span][]).flatMap(([f, at, c]) => [walled(onFace(f, at, c, -0.6, 1.9, 0.09, "stone"), DARK_BRICK), walled(onFace(f, at, c, 1.3, 2.6, 0.08, "stone"), BUFF_BRICK), onFace(f, at, c, 3.9, 0.2, 0.12, "kimptonDark"), onFace(f, at, c, 4.1, BASE_TOP - 4.1, 0.14, "kimptonWhite"), onFace(f, at, c, BASE_TOP, 0.12, 0.24, "kimptonGreige")]),
    ...[373.8, 365.6, 359.4].flatMap((u) => lantern("W", W_POD - 0.1, u, 2.2)),
    // Pale posters behind the spa windows (artwork left out)
    ...([[374.6, 377.4], [367, 370.2], [370.7, 372.3], [362.3, 364.4]] as Span[]).map((c, i) => onFace("W", W_POD, c, 0.75, 1.9, 0.26, i % 2 ? "adeliciaTan" : "recWhite")),
    // Tan fascia and dark brick window surround in the last bay
    strip("N", N_POD + 0.14, [202.3, E_FACE], 4.1, 5.4, TAN), walled(onFace("N", N_POD, [203.1, 206.2], 1.3, 2.6, 0.1, "stone"), DARK_BRICK),
    // Twentieth Avenue entrance: dark brick portal, canopy, blade
    walled(onFace("N", N_POD, [185.2, 191.4], -0.4, 9.9, 0.55, "stone"), DARK_BRICK), slab([378.9, 381.3], [188, 194.2], 5.7, 0.55, "kimptonDark"), slab([379, 381.2], [188.1, 194.1], 5.62, 0.08, "recWhite"), slab([379.4, 380.7], [186.7, 187.1], 2, 4.8, "kimptonGreige"), onFace("N", N_POD + 0.55, [187.6, 190.8], 0.9, 2.7, 0.03, "garlandInside"),
    ...lantern("N", N_POD + 0.1, 179.5, 2.7), ...lantern("N", N_POD + 0.1, 183.1, 2.7), onFace("N", N_POD, [173, 179], 3.1, 0.7, 0.16, "aertsonSlate"), ...every(3.2, 3.7, 4).map((y) => onFace("N", N_POD, [173, 179], y, 0.05, 0.2, "recPole")),
    // Garage gate
    walled(onFace("N", N_POD, [190.5, 202.3], -0.2, 5.8, 0.4, "stone"), DARK_BRICK), onFace("N", N_POD + 0.4, [191.9, 200], 0.6, 3.6, 0.03, "garlandInside"), onFace("N", N_POD + 0.4, [191.9, 200], 3.55, 0.12, 0.08, "recYellow"), ...lantern("N", N_POD + 0.4, 191.2, 2.8), ...lantern("N", N_POD + 0.4, 201.2, 2.8),
    // Porte cochere: piers, inner block, flat canopy along the drive and round the corner
    slab([331.4, 357.5], [150.8, 154.9], 4.4, 0.55, "kimptonGreige"), slab([331.3, 357.6], [150.7, 155], 4.85, 0.12, "kimptonWhite"), slab([330.3, 333], [150.8, 163], 4.4, 0.55, "kimptonGreige"), slab([331.6, 357.3], [151, 154.8], 4.34, 0.06, "recWhite"),
    slab([334.2, 338.6], [146.6, 151], 4.75, 0.6, "kimptonGreige"), slab([334.3, 338.5], [146.7, 151], 4.69, 0.06, "recWhite"),
    walled(slab([332.6, 334.4], [154.4, 157], -0.5, 5.4, "stone"), DARK_BRICK), walled(slab([345, 349.4], [155.4, 158.2], -0.5, 1.7, "stone"), DARK_BRICK), slab([345.05, 349.35], [155.45, 158.15], 1.2, 3.7, "kimptonWhite"), walled(slab([332.9, 340], [160.4, 163.2], -0.5, 5.4, "stone"), GREY),
    walled(onFace("W", 163.2, [340, N_INNER], -0.4, 5.3, 0.04, "stone"), BUFF_BRICK), ...[341.4, 350.3].flatMap((u) => lantern("W", 163.2, u, 2.4)),
    // Steps of planting on the island: silver edging, boulders are in `boulders`
    ...([[343.5, 149.85]] as const).flatMap(([u, w]) => [unit(u, w, 0, 1.5, 0.34, 1.95, "kimptonDark"), unit(u, w, 0, 1.7, 0.5, 0.25, "kimptonWhite")]),
    ...([[153.1, 153.25], [148.4, 148.55]] as Span[]).map((w) => slab([335, 352], w, -0.2, 0.62, "medSilver")), slab([334.9, 335.05], [148.4, 153.2], -0.2, 0.62, "medSilver"), slab([335.1, 351.9], [148.6, 153.1], -0.2, 0.5, "mulch"),
    // Bench and bin, planters with bike racks on 20th
    unit(380.6, 183.2, 0.5, 0.6, 0.6, 1.5, "aertsonDark"), ...[176.5, 170].flatMap((w) => [unit(381, w, 0, 0.9, 2.2, 1.15, "kimptonGreige"), unit(381, w, 1.15, 0.7, 2, 0.12, "ivy")]),
  ],
  tubes: [
    ...([[353.7, 155.6], [343.4, 155.6], [337.5, 155.6], [355.6, 151.6], [352.2, 151.6]] as const).map(([u, w]) => post(u, w, -0.5, 4.6, 0.36, "kimptonWhite")),
    // Swoosh of tubes under the hotel blade
    ...([[331.7, 153.9, 12, 331.7, 151.7, 9.4], [331.7, 151.7, 12, 331.7, 154.3, 9], [331.9, 154.2, 9.4, 331.9, 151.2, 8]] as const).map(([a, b, c, d, e, f]) => ({ from: [a, b, c] as [number, number, number], to: [d, e, f] as [number, number, number], radius: 0.07, tone: "medSilver" as const })),
    ...[321, 330, 357.2, 377].flatMap((u) => [post(u, 145.2, -0.3, 1, 0.16, "iron"), post(u, 145.2, 1, 4.6, 0.08, "iron"), post(u, 145.2, 4.6, 5.3, 0.2, "festoon"), post(u, 145.2, 5.3, 5.5, 0.12, "iron")]),
    ...[352.5, 361.5].map((u) => post(u, 154, -0.3, 1, 0.12, "recWhite")), ...[320.8, 326, 337.8, 344, 351, 358].map((u) => post(u, 208.3, 2, 3.5, 0.1, "recYellow")),
  ],
  wallBands: [
    shop("W", W_POD, [374.2, 377.7], 0.3, 2.6, 3), shop("W", W_POD, [366.6, 372.6], 0.3, 2.6, 4), shop("W", W_POD, [362, 364.7], 0.3, 2.6, 2), shop("W", W_POD, [357.8, 358.9], 0.5, 2.4, 1), shop("N", N_POD, [173, 179], 0.7, 2.4, 5), shop("N", N_POD, [163.4, 170.6], 0.4, 2.6, 5), shop("N", N_POD, [203.7, 205.6], 2, 1.7, 2),
    curtain("W", 163.15, [350.8, N_INNER - 0.2], [0.4], 3.4, 4, { glass: ["night", "smoke"], rails: [2.5] }), curtain("W", 163.15, [342, 349.8], [0.4], 3.4, 6, { glass: ["smoke", "night"], rails: [2.5] }), curtain("W", 160.4, [334.6, 339.6], [0.5], 3, 4, { glass: ["night", "smoke"], rails: [2.4] }),
  ],
  doors: [
    entry("W", 163.05, 340.9, 0.36, 2.2, 2.7, { name: "Kimpton Aertson Hotel", storefront: "double" }), entry("W", W_POD - 0.1, 361.05, 0.1, 1.5, 2.5, { name: "Woodhouse Spa", storefront: true }), entry("N", N_POD + 0.1, 181.2, 0.9, 1.9, 2.5, { storefront: "double" }), entry("N", N_POD + 0.6, 189.2, 1.2, 1.9, 2.4, { storefront: "double" }),
  ],
  signs: [
    sign("W", 150.68, 344.6, 4.43, 9, 0.5, "THE AERTSON HOTEL", "transparent", "#26282b"), sign("W", 146.55, 336.4, 4.82, 3, 0.45, "BROADWAY", "transparent", "#26282b"), sign("W", 146.75, 336.2, 5.35, 3, 1.25, "2021", "transparent", "#3a3d42", { twoSided: true, fontScale: 1.4 }), sign("W", 163, 345.8, 3.85, 6.4, 0.6, "KIMPTON AERTSON HOTEL", "#22252a", "#f2ead8"),
    sign("W", W_POD - 0.17, 369.6, 3.2, 8.8, 0.62, "THE WOODHOUSE DAY SPA", "transparent", "#3a3532"), sign("W", W_POD - 0.28, 376, 1.1, 2.2, 1.1, "WOODHOUSE", "#2d2a28", "#e9dcc3", { subtitle: "Spa, inside the hotel" }),
    sign("S", 332.35, 153.4, 11.5, 1.5, 6.2, "AERTSON HOTEL", "#2a2c30", "#f4f2ec", { layout: "stacked", twoSided: true }), sign("W", 149.66, 343.5, 0.5, 1.2, 1.2, "A", "transparent", "#f4f2ec", { fontScale: 1.4 }),
    sign("N", 381.35, 191.1, 5.72, 5.4, 0.45, "20TH AVENUE SOUTH", "transparent", "#f4f2ec"), sign("W", 186.66, 380.05, 2.2, 1.1, 4.4, "AERTSON", "transparent", "#26282b", { layout: "stacked" }), sign("E", 187.14, 380.05, 2.2, 1.1, 4.4, "AERTSON", "transparent", "#26282b", { layout: "stacked" }),
    sign("N", N_POD + 0.6, 196, 4, 5, 1, "V PARK \u039B", "#a5a199", "#26272a"),
  ],
  pavements: [paved([318, 380], [142.4, 148.4], "commonsWalk"), paved([352, 362], [148.4, 162.6], "paving"), paved([333, 352], [153.3, 163.2], "paving"), paved([362, 382.5], [148.4, 162.6], "commonsWalk"), paved([378.8, 384.8], [160, 208], "commonsWalk"), paved([320, 335], [148.4, 154.4], "commonsWalk"),
    paved([356.4, 358.4], [147.5, 149.5], "mulch")], // pit round the street tree on the map,
  groundPaint: [{ tone: "aertsonDark", layer: 0, paved: true, points: [[311, 207.6], [381.5, 207.6], [381.5, 212.6], [311, 212.6]] }],
  boulders: ([[337.2, 150.2, 1.5], [340.4, 151.6, 1.1], [346.8, 150.9, 1.6], [350.2, 150, 1.2]] as const).map(([u, w, d], i) => ({ u, w, size: [d, d * 0.6, d * 0.8] as [number, number, number], turn: i * 40, kind: "limestone" as const, seed: i + 3, y: 0.35 })),
  plants: [
    ...every(336, 351.3, 12).flatMap((u, i) => [{ kind: "evergreen" as const, u, w: 152.4, h: 0.9, r: 0.65, seed: i + 1, y: 0.3 }, ...(i % 2 ? [{ kind: "tanTuft" as const, u, w: 149.4, h: 0.6, r: 0.5, seed: i + 30, y: 0.3 }] : [{ kind: "redMound" as const, u, w: 149.5, h: 0.5, r: 0.5, seed: i + 50, y: 0.3 }])]),
    ...[184.6, 175, 165.6].map((w, i) => ({ kind: "greenTree" as const, u: 382, w, h: 6.5, r: 1.9, seed: i + 80 })), ...[338.4, 348.6].map((u, i) => ({ kind: "orangeTree" as const, u, w: 151, h: 3.6, r: 1.2, seed: i + 90, y: 0.3 })),
  ],
};

// ---------------------------------------------------------------- Roofs
const T = ROOF, roof: Partial<Massing> = {
  volumes: [box([359.5, 365], [195, 198.3], T, 61, PALE, { coping: true }), box([346, 350.5], [186.7, 193], T, 60.9, PALE, { coping: true })],
  slabs: [
    ...condensers([374.6, 376], every(197, 201.5, 4), T), ...condensers([372.3, 374.2], every(188.2, 191, 3), T), ...condensers([368.6, 370], every(196.4, 200, 4), T), ...condensers([367.6, 369.6], every(187.8, 191.8, 4), T), ...condensers([357.3, 359], every(200.4, 204.8, 4), T), ...condensers([350.6, 352.4], every(200.4, 204.8, 4), T),
    ...condensers([343.5, 345.2], every(187.4, 191.8, 4), T), ...condensers(every(335.2, 341.8, 5), [197.6, 200, 202.4], T), ...condensers([335.6, 337.8, 340], [185.4, 186.8], T), ...condensers([335.6, 337.8, 340], [189.8, 192], T),
    ...condensers([342, 344.3], every(166.4, 170.8, 4), 58.3), ...condensers([342, 344.3], every(176.4, 180.8, 4), 58.3), ...condensers([339.4, 341], every(158.4, 162.6, 4), 57.75), ...condensers([335.6, 337.6], every(165.2, 167.8, 3), 53.9), ...condensers([335.6, 337.6], [173, 174.4], 53.9), ...condensers([335.6, 337.6], [179.4, 181.2], 53.9), ...condensers(every(322, 327, 4), [195.8, 198.2], 28.2),
    unit(355, 189.5, T, 1.6, 2.4, 1.2, "bakerMetal"),
  ],
  tubes: [post(363.5, 201.6, T, T + 2.2, 1.15, "recWhite"), ...[[354.6, 197], [347.5, 197.5], [364, 190.4]].map(([u, w]) => post(u!, w!, T, T + 0.9, 0.25, "bakerMetal"))],
};

const { volumes = [], ...rest } = join(tower, cornerTower, podium, wing, base, roof);
export const KIMPTON_AERTSON: Massing = { grid: 55.1, baseH: 0, closedEaves: true, ...rest, volumes };
