import type { StreetFrame } from "../broadway/frame";
import { box, type Lot, type Op, type Tone } from "../broadway/kit";
import { balcony, dark, g, grid, hipRoof, letters, light, parts, ring, skin, unit, walls } from "./belcourtEast";
import { house, noRoofKit, shell, walk, type House, type Wallside } from "./commonsEdge";
import type { Strip } from "./index";
import { hipLines, hipped, post } from "./campusRoofs";

// Music Row round Grand Avenue: 18th Avenue South from Division Street down to the old church school, and 17th at Grand. Sources: the mapped outlines
// and Google Earth of October 2025. Frames: u runs north, w is east of the middle of the street.
type P2 = readonly [number, number];
const curb = (): number => 3.4;
const EIGHTEENTH: StreetFrame = { grid: 8.2, x: 753, z: 259, curb, paved: false }, GRAND: StreetFrame = { grid: 97.4, x: 692, z: -131, curb, paved: false }, NINETEENTH: StreetFrame = { grid: 8.2, x: 612, z: 60, curb, paved: false }, SEVENTEENTH: StreetFrame = { grid: 8.5, x: 812, z: -146, curb, paved: false };
const NUMBER = "Tenant not confirmed: the plate gives the street number, on the map or counted from neighbours.";

// 901, on the corner of Chet Atkins: an off white house of two tall floors under a gray brown hip with a lower wing behind, a flat corner at the back with red
// awnings, white chimneys and vents. x runs from the south side.
function house901(): Lot {
  const u: P2 = [-233.2, -221.4], front = -10.3, W = 11.8, D = 16.3, E = 7.8, k = shell("N", u, front), f = k.front(), b = k.back(D), tall = { panes: "sash", frame: "white", trim: 0.14, cols: 1 } as const, R: Tone = "wood";
  for (const x of [2.9, 8.9]) { for (const d of [-0.55, 0.55]) f.win(x + d, 4.7, 0.9, 2.1, tall); for (const d of [-1.35, 1.35]) f.op(x + d, 4.7, 0.42, 2.1, 0.08, "charcoal"); } for (const x of [2.2, 5.4]) f.win(x, 0.9, 1.2, 2.1, tall);
  for (const w of [k.left(), k.right(W)]) for (const y of [0.9, 4.7]) for (const p of [2.4, 6, 9.8]) w.win(p, y, 1, 2.1, tall); k.right(W).win(13.8, 4.7, 1, 2.1, tall); for (const y of [0.9, 4.7]) for (const x of [7.6, 10]) b.win(x, y, 1, 2, tall); b.win(3.5, 5, 3, 1.2, { ...tall, cols: 3 }); b.op(1, 3.55, 0.95, 2.05, 0.1, "charcoal"); b.door(6, 1, 2.1, "901 18th Avenue South, stair door", -0.4);
  const chimney = (x: number, back: number, top: number): Op[] => [unit(x, E, back, 0.8, top - E, 0.8, "white"), unit(x, top, back, 1, 0.18, 1, "stone")], vent = (x: number, back: number, y: number): Op => ({ k: "tank", x, y, back, r: 0.22, h: 0.4, tone: "trimWhite" });
  /** A little hip roofed dormer with a white strip of louvres. dx, dz: which way it looks. */
  const dormer = (x: number, back: number, wx: number, wz: number, lx: number, lz: number): Op[] => [unit(x, 8.6, back, wx, 1.5, wz, "white"), ...hipped(x - wx / 2, x + wx / 2, back - wz / 2, back + wz / 2, 10.05, 0.8, R, "trimWhite", 0.25), unit(x + lx, 9.1, back + lz, lx ? 0.1 : wx - 0.5, 0.7, lz ? 0.1 : wz - 0.5, "trimWhite"), unit(x + lx * 1.03, 9.2, back + lz * 1.03, lx ? 0.1 : wx - 0.8, 0.5, lz ? 0.1 : wz - 0.8, "steel")];
  return {
    id: "way/818000388", name: "901 18th Avenue South", side: "N", u, front, depth: D, height: E, wall: "white", cover: 0, outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [0, D]]), windows: [], doors: [{ x: 8.5, w: 1.2, h: 2.3, name: "901 18th Avenue South" }],
    ops: [noRoofKit, ...k.ops, box(W / 2, 0, W, 0.5, 0.08, "stone"), ...hipped(0, W, 0, 12, E, 4.3, R, "trimWhite", 0.6), ...hipLines(-0.5, W + 0.5, -0.4, 12.4, E + 0.1, 4.2), ...hipped(5.6, W, 7.6, D, E, 2.7, R, "trimWhite", 0.6), unit(2.8, E - 0.1, 14.2, 5.6, 0.6, 4.2, "white"), unit(2.8, E + 0.5, 14.2, 5.8, 0.1, 4.4, "slate"),
      ...dormer(6.8, 2.7, 2.4, 2.2, 0, -1.12), ...dormer(2.6, 5.9, 2.2, 2.4, -1.12, 0), ...chimney(1.2, 8.7, 11.6), ...chimney(1.3, 3.4, 11.8), ...chimney(8.7, 15, 11), ...[4.1, 5.1, 6.1, 7.1].map((x) => vent(x, 9.4, 9.6)), vent(8.1, 12.3, 10), vent(8.1, 10.7, 10),
      // red awnings round the back corner, the stair up to the first floor, a machine by the wall
      { k: "ramp", pts: [[0.8, -D], [5.3, -D], [5.3, -(D + 1.1)], [0.8, -(D + 1.1)]], tops: [7.1, 7.1, 6.4, 6.4], deep: 0.15, tone: "awningRed" }, { k: "ramp", pts: [[0, -11.9], [0, -15.4], [-0.45, -15.4], [-0.45, -11.9]], tops: [7.1, 7.1, 6.6, 6.6], deep: 0.15, tone: "awningRed" },
      { k: "ramp", pts: [[1.7, -(D + 0.9)], [4.9, -(D + 0.9)], [4.9, -(D + 2)], [1.7, -(D + 2)]], tops: [3.5, 0, 0, 3.5], deep: 0.3, tone: "plank" }, unit(0.95, 3.3, D + 1, 1.6, 0.25, 2, "plank"), ...[0.25, 1.65].map((x) => unit(x, -0.4, D + 1.9, 0.16, 4.6, 0.16, "plank")), { k: "ramp", pts: [[1.7, -(D + 2)], [4.9, -(D + 2)], [4.9, -(D + 2.08)], [1.7, -(D + 2.08)]], tops: [4.5, 1, 1, 4.5], deep: 0.1, tone: "plank" }, unit(8.2, -0.3, D + 0.9, 1.2, 1.4, 1, "steel"),
      // the porch across the front, a brick landing, beds with shrubs, two pale slabs for signs at the corner
      { k: "awning", x: W / 2, y: 2.75, w: W + 0.4, h: 0.9, out: 2.4, tone: R }, box(W / 2, 2.5, W, 0.24, 2.2, "trimWhite", -1.95), unit(W / 2, -0.7, -1.15, W, 0.75, 2.3, "concrete"), ...[0.3, 3.9, 7.2, 9.8, 11.5].map((x) => post(x, -2.1, 0, 2.6)), ...[0.45, 0.85].map((y) => unit(3.7, y, -2.15, 7, 0.07, 0.07, "trimWhite")), unit(8.5, -0.8, -2.9, 1.7, 0.65, 1.1, "red"), unit(3.4, -0.8, -3.2, 6.4, 0.6, 1.4, "brown"), ...[0.9, 2.3, 3.7, 5.1, 6.3].map((x): Op => ({ k: "tank", x, y: -0.5, back: -3.1, r: 0.55, h: 1.15, tone: "moss" })), unit(13, -0.9, 6.5, 1.8, 0.6, 14, "brown"), ...[1, 5, 9, 12.6].map((q): Op => ({ k: "tank", x: 13, y: -0.6, back: q, r: 0.5, h: 1, tone: "moss" })),
      { k: "ramp", pts: [[12.6, 3.7], [10.9, 4.9], [11.05, 5.15], [12.75, 3.95]], tops: [0.6, 0.6, 0.6, 0.6], deep: 1.5, tone: "stone" }, unit(12.8, -0.9, -2.8, 0.3, 1.5, 0.9, "stone")],
    signs: [{ x: 8.5, y: 2.42, w: 0.9, h: 0.26, lines: ["901"], bg: "#22282c", ink: "#f3ead6", out: 0.16, neon: 0.2 }], ...walls(k), note: NUMBER,
  };
}

const houses: readonly House[] = [
  // West side, from Chet Atkins Place down to Grand
  { id: "way/818000398", name: "903 18th Avenue South", plate: "903", side: "N", u: [-248.1, -234.2], w: [10.2, 27.6], eave: 4.2, rise: 4.2, roof: "side", wall: "tan", tone: "wood", porch: "wood", dormers: 1, chimney: 0.86, note: NUMBER },
  { id: "way/742727371", name: "South Square, 907 18th Avenue South", plate: ["907", "SOUTH SQUARE"], side: "N", u: [-280, -249.6], w: [10.2, 28.8], eave: 6.0, rise: 4.0, roof: "hip", wall: "red", tone: "brown" },
  { id: "way/766475988", name: "909 18th Avenue South", plate: ["909"], side: "N", u: [-295.8, -281], w: [13, 43], eave: 3.5, rise: 3.6, roof: "front", wall: "cream", tone: "brown", door: 0.2, more: [box(9.6, 0.1, 5.4, 2.4, 0.08, "trimWhite"), ...[0.7, 1.3, 1.9].map((y): Op => box(9.6, y, 5.2, 0.06, 0.1, "steel"))], note: "Listed for lease in 2026." },
  { id: "way/818000397", name: "911 18th Avenue South", plate: "911", side: "N", u: [-323.4, -313.2], w: [16, 28.7], eave: 4.6, rise: 2.6, roof: "side", wall: "white", tone: "steel", note: NUMBER },
  { id: "way/818000387", name: "913 18th Avenue South", plate: "913", side: "N", u: [-336.2, -325.6], w: [8.7, 31], eave: 6.2, rise: 3.0, roof: "front", wall: "orange", tone: "slate", note: NUMBER },
  { id: "way/818000392", name: "Gray house at Grand and 18th", plate: "919", side: "N", u: [-378, -359.6], w: [8.6, 17.4], eave: 5.4, rise: 3.2, roof: "side", wall: "gray", tone: "tan", dormers: 1, door: 0.32, note: NUMBER },
  { id: "way/818000385", name: "Grand Avenue studios", plate: ["GRAND AVENUE", "STUDIOS"], side: "N", u: [-383, -360.4], w: [24.2, 50], eave: 6.0, rise: 5.0, roof: "hip", wall: "gray", tone: "orange", dormers: 2, note: "Two old houses joined under pink shingles. What is in them could not be confirmed, the name is made up." },
  // East side
  { id: "way/573984088", name: "Funhouse Studios", plate: ["FUNHOUSE", "STUDIOS"], side: "S", u: [-65.2, -53.4], w: [17.2, 38.6], eave: 4.4, rise: 3.8, roof: "front", wall: "brown", tone: "brown", door: 0.62 },
  { id: "way/830613551", name: "Corner house at Grand and 18th", plate: ["SONGS", "WANTED"], side: "S", u: [-375.2, -357.8], w: [9.2, 23.6], eave: 4.8, rise: 4.4, roof: "hip", wall: "slate", tone: "dark", porch: "dark", dormers: 2, note: "Tenant not confirmed, the plate is made up." },
  { id: "way/1073611395", name: "1000 18th Avenue South", plate: "1000", side: "S", u: [-414.9, -402.1], w: [13.9, 32.6], eave: 5.6, rise: 4.0, roof: "side", wall: "brown", tone: "tan", porch: "tan", dormers: 1, note: `Mostly under a tree. ${NUMBER}` },
  { id: "way/1073611396", name: "1002 18th Avenue South", plate: "1002", side: "S", u: [-427.2, -416.9], w: [17.4, 31.4], eave: 3.8, rise: 4.4, roof: "side", wall: "brown", tone: "slate", more: [{ k: "poly", pts: [[0.2, 2.6], [5.4, 2.6], [2.8, 7.4]], out: 1.2, thick: 5, tone: "slate" }, { k: "poly", pts: [[0.6, 2.4], [5.0, 2.4], [2.8, 6.6]], out: 1.26, thick: 0.1, tone: "brown" }, box(2.8, 0, 4.4, 2.6, 1.2, "brown"), box(2.8, 0.8, 1.4, 1.6, 1.26, "ink"), { k: "poly", pts: [[5.6, 2.6], [9.6, 2.6], [7.6, 6.4]], out: 0.7, thick: 4.4, tone: "slate" }, { k: "poly", pts: [[6, 2.5], [9.2, 2.5], [7.6, 5.6]], out: 0.76, thick: 0.1, tone: "cream" }], door: 0.74 },
  { id: "way/1073611397", name: "1004 18th Avenue South", plate: "1004", side: "S", u: [-441.3, -429.8], w: [14.4, 29.5], eave: 5.8, rise: 3.8, roof: "hip", wall: "gray", tone: "gray", porch: "gray", dormers: 1, note: NUMBER },
  { id: "way/1073611398", name: "1006 18th Avenue South", plate: "1006", side: "S", u: [-456.7, -445], w: [16.6, 29.6], eave: 5.8, rise: 3.4, roof: "side", wall: "slate", tone: "slate", porch: "slate", door: 0.3, note: NUMBER },
  { id: "way/1073611399", name: "1008 18th Avenue South", plate: "1008", side: "S", u: [-470.4, -460], w: [17.4, 36], eave: 8.8, rise: 0, roof: "flat", wall: "dark", tone: "dark", trim: "ink", door: 0.7 },
];

const on19: readonly House[] = [
  { id: "way/830613558", name: "914 19th Avenue South", plate: "914", side: "S", u: [-138.6, -125.2], w: [15.6, 31], eave: 6.0, rise: 3.6, roof: "hip", wall: "white", tone: "slate", porch: "slate", dormers: 1, rear: { x: [0.4, 13], depth: 8.6, top: 3.4, roof: "trimWhite" }, note: NUMBER },
  { id: "way/830613553", name: "918 19th Avenue South", plate: "918", side: "S", u: [-154.2, -141.6], w: [15.4, 30.2], eave: 6.4, rise: 3.0, roof: "hip", wall: "white", tone: "brown", door: 0.3, more: [...[1.9, 3.9].map((x): Op => ({ k: "arch", x, y: 1.6, w: 1.6, band: 0.22, out: 0.12, tone: "trimWhite" })), unit(6.3, 0, -2.6, 12.4, 1.0, 0.3, "white"), unit(6.3, 0, -1.4, 5, 0.2, 2.2, "concrete"), ...[1.4, 3.4, 9.2, 11.2].map((x) => unit(x, 0.2, -2.0, 1.4, 1.1, 0.8, "green")), unit(3.4, 3.1, -0.7, 5.6, 0.16, 1.4, "concrete"), unit(3.4, 3.26, -1.35, 5.6, 0.9, 0.08, "ink")] },
  { id: "way/830613559", name: "920 19th Avenue South", plate: "920", side: "S", u: [-168, -157], w: [15.2, 36.8], eave: 4.8, rise: 4.0, roof: "front", wall: "slate", tone: "dark", porch: "dark", dormers: 0, note: NUMBER },
];
const on17: readonly House[] = [
  { id: "way/1073611403", name: "1007 17th Avenue South", plate: "1007", side: "N", u: [-122.2, -112.2], w: [12.2, 41.2], eave: 5.8, rise: 2.6, roof: "front", wall: "slate", tone: "brown", note: NUMBER },
  { id: "way/1073611404", name: "1009 17th Avenue South", plate: "1009", side: "N", u: [-138.9, -126.2], w: [18.5, 35.5], eave: 5.8, rise: 3.2, roof: "hip", wall: "white", tone: "steel", porch: "steel", note: NUMBER },
  { id: "way/1073611405", name: "1011 17th Avenue South", plate: "1011", side: "N", u: [-154.1, -141.7], w: [18.5, 35.7], eave: 5.8, rise: 3.2, roof: "hip", wall: "gray", tone: "slate", porch: "slate", chimney: 0.3, note: NUMBER },
  { id: "way/1073611406", name: "1013 17th Avenue South", plate: "1013", side: "N", u: [-168.3, -159], w: [19.9, 43.6], eave: 5.2, rise: 2.4, roof: "front", wall: "white", tone: "brown", note: NUMBER },
  { id: "way/1073611407", name: "1015 17th Avenue South", plate: "1015", side: "N", u: [-183.6, -173.9], w: [11.6, 41.2], eave: 5.8, rise: 2.8, roof: "front", wall: "slate", tone: "brown", note: NUMBER },
  { id: "way/1073611408", name: "1017 17th Avenue South", plate: "1017", side: "N", u: [-199.5, -187.2], w: [17.7, 33.8], eave: 6.0, rise: 3.4, roof: "hip", wall: "slate", tone: "slate", porch: "slate", dormers: 1, note: NUMBER },
  { id: "way/1073611409", name: "1019 17th Avenue South", plate: "1019", side: "N", u: [-213.8, -203.7], w: [18.1, 35], eave: 5.0, rise: 3.8, roof: "side", wall: "brown", tone: "slate", porch: "slate", dormers: 1, chimney: 0.14, note: NUMBER },
  { id: "way/1073611410", name: "1021 17th Avenue South", plate: "1021", side: "N", u: [-227.1, -219], w: [18.5, 35.5], eave: 3.6, rise: 3.4, roof: "front", wall: "cream", tone: "slate", porch: "slate", note: NUMBER },
];
const onGrand: readonly House[] = [
  { id: "way/617433254", name: "1706 Grand Avenue", plate: ["1706"], side: "N", u: [47.0, 60.4], w: [13.9, 30.9], eave: 6.4, rise: 3.8, roof: "hip", wall: "white", tone: "gray", porch: "gray" },
];
// 1708 Grand: a small office of orange brick, tall slots of glass upstairs and a white roof.
function slotOffice(): Lot {
  const u: P2 = [30.0, 44.8], front = -11.7, W = u[1] - u[0], D = 21.7, H = 6.4, k = shell("N", u, front), f = k.front(), b = k.back(D), l = k.left(), r = k.right(W), n = Math.round(W / 1.7);
  grid(f, parts(1, W - 1, n), [3.7], 0.8, 2.0, { ...dark, cols: 1 }); grid(f, parts(1, W - 1, n).filter((x) => Math.abs(x - W / 2) > 2), [0.9], 0.8, 1.4, { ...dark, cols: 1 }); for (const w of [l, r]) grid(w, parts(1, D - 1, 5), [0.9, 3.9], 0.9, 1.5, { ...dark, cols: 1 }); grid(b, parts(1, W - 1, 6), [0.9, 3.9], 1.4, 1.4);
  return { id: "way/617433641", name: "1708 Grand Avenue", side: "N", u, front, depth: D, height: H, wall: "orange", cover: 0, windows: [], doors: [{ x: +(W / 2).toFixed(2), w: 1.8, h: 2.3, name: "1708 Grand Avenue" }], ops: [...k.ops, box(W / 2, 3.1, W + 0.1, 0.3, 0.14, "brown"), box(W / 2, H - 0.3, W + 0.1, 0.4, 0.16, "orange"), box(W / 2, 2.5, 4, 0.2, 1.3, "ink"), unit(W * 0.3, H, 6, 2, 1, 2), unit(W * 0.7, H, 10, 2, 1, 2)], signs: [{ x: W / 2, y: 2.75, w: 3.6, h: 0.5, lines: ["MARVELOUS NOISES"], bg: "#5a2a72", ink: "#ffe9a8", out: 0.2, neon: 0.6 }], ...walls(k), note: "A maker of music lessons is marked here on Google Earth; the sign is made up." };
}
// 1010 and 1012: rows of three tall narrow houses, dark boards with a tall slot of glass each, white roofs stepping back from the street.
function trio(id: string, name: string, u: P2, front: number, D: number): Lot {
  const W = u[1] - u[0], n = 3, w = W / n, H = 12.8, k = shell("S", u, front), f = k.front(), b = k.back(D), l = k.left(), r = k.right(W), F = [0.6, 3.7, 6.8, 9.9];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w; for (const y of F.slice(1)) { f.win(x - 0.7, y, 1.2, 2.3, { ...dark, cols: 1 }); f.win(x + 0.8, y, 0.8, 1.6, { ...dark, cols: 1 }); b.win(x, y, 1.5, 1.7, { ...dark, cols: 2 }); }
    f.op(x + w / 2 - 0.12, 0, 0.24, H + 0.5, 0.28, i % 2 ? "slate" : "ink"); f.op(x + 0.8, 0.2, 1.1, 2.7, 0.06, "deckWood"); b.op(x, 0.1, 2.6, 2.4, 0.06, "steel"); f.op(x, 6.5, w - 0.3, 0.14, 0.5, "steel");
  }
  grid(l, parts(1, D - 1, 5), F.slice(1), 0.9, 1.6, dark); grid(r, parts(1, D - 1, 5), F.slice(1), 0.9, 1.6, dark);
  return { id, name, side: "S", u, front, depth: D, height: H, wall: "slate", cover: 0, windows: [], doors: Array.from({ length: n }, (_, i) => ({ x: +((i + 0.5) * w - 0.75).toFixed(2), w: 1.0, h: 2.2, name })),
    ops: [...k.ops, ...Array.from({ length: n }, (_, i): Op[] => { const x = (i + 0.5) * w, o = i * 0.35; return [unit(x, H, D / 2, w - 0.1, 0.5 + o, D, "ink"), unit(x, H + 0.5 + o, D / 2, w - 0.4, 0.06, D - 0.4, "trimWhite"), unit(x, H + 0.5 + o, D * 0.6, 1.4, 0.9, 1.2, "steel")]; }).flat()], signs: [], ...walls(k) };
}

// The parking deck on 18th: weathered concrete, open levels between ribs. Half its roof climbs three meters to the top level at the
// Chet Atkins end, with a stair tower at two corners, a satellite dish and a glazed bridge over the alley to the offices behind.
function deck18(): Lot {
  const u: P2 = [-301.4, -221.5], front = 12.8, W = 79.9, D = 37.6, H = 9.4, T = 12.4, k = shell("S", u, front), f = k.front(), b = k.back(D), l = k.left(), r = k.right(W), P = "latte" as const;
  /** Open levels every 3.1 m between piers. */
  const open = (w: Wallside, from: number, to: number, n: number, top = H, out = 0.5): void => {
    const s = (to - from) / n, c = (from + to) / 2;
    for (let y = 0.4; y + 2 < top; y += 3.1) { w.op(c, y, to - from, 1.9, 0.12, "dark"); w.op(c, y + 0.95, to - from, 0.1, 0.2, P); w.op(c, y - 0.35, to - from, 0.3, 0.3, "trimCream"); }
    for (let i = 0; i <= n; i++) w.op(from + i * s, 0, 0.5, top + 0.3, out, P);
  };
  open(f, 21, 66.6, 8); open(f, 1, 20, 4, T); open(b, 17, 78, 11); open(b, 6.2, 7, 1, T); open(r, 6, D - 1, 5, H, 0.8); open(l, 1, 30, 6, T);
  // the two ways in for cars: a plain bay each, with a barrier on 18th
  f.op(70.3, 0, 7, 10.4, 0.6, P); f.op(70.3, 0, 6, 2.6, 0.66, "dark"); b.op(11.6, 0, 9, T + 1, 0.6, P); b.op(11.6, 2.9, 6, 2.8, 0.66, "dark"); b.op(11.6, 5.9, 3.4, 0.7, 0.75, "yellow");
  f.op(22.4, 0, 0.2, H, 0.6, "trimWhite"); // ivy: many small overlapping clumps, thick at the foot and ragged at the top
  for (let i = 0; i < 46; i++) { const x = 32 + ((i * 7.31) % 20), top = 3.4 + 4.2 * Math.abs(Math.sin(x * 0.9)), y = ((i * 0.618) % 1) * top; f.op(x, Math.max(0, y - 0.6), 1.5 + (i % 3) * 0.5, 1.1 + (i % 4) * 0.25, 0.54 + (i % 5) * 0.03, "moss"); }
  /** A stair in an open tower bay: flights that go up to and fro, with a rail. a, b: the bay along the front, z: its depth. */
  const stair = (a: number, e: number, z: number, y0: number, n: number): Op[] => Array.from({ length: n }, (_, i): Op[] => { const lo = y0 + i * 2.9, up = i % 2 === 0, y: [number, number] = up ? [lo, lo + 2.9] : [lo + 2.9, lo]; return [[z, 0.8, 0, 0.35], [z + (z < 9 ? -0.05 : 0.75), 0.08, 0.95, 0.1]].map(([q, d, h, deep]): Op => ({ k: "ramp", pts: [[a, -q!], [e, -q!], [e, -(q! + d!)], [a, -(q! + d!)]], tops: [y[0] + h!, y[1] + h!, y[1] + h!, y[0] + h!], deep: deep!, tone: h ? "trimWhite" : P })); }).flat();
  b.op(3.8, 2.7, 4.5, 11.6, 0.1, "ink"); for (const x of [1.3, 6.3]) b.op(x, 0, 0.5, 16.6, 0.9, P); f.op(77.2, 2.6, 3.6, 9.4, 0.1, "ink"); f.door(75.2, 1, 2.2, "18th Avenue parking");
  for (const y of [5.6, 8.8, 12.8]) k.left(1).win(33.8, y, 1.4, 1.6, { ...dark, cols: 2, deep: 0.1 }); for (const y of [1.4, 4.6, 7.8]) k.right(79.4).win(2, y, 1.2, 1.4, { ...dark, cols: 2, deep: 0.1 });
  const wall = (x: number, back: number, w: number, d: number, y: number): Op => unit(x, y - 0.35, back, w, 1.35, d, P), slope = (x: number): number => T - ((x - 20.2) / 45.8) * (T - H), stub = (x: number, back: number, y: number): Op => unit(x, y, back, 0.55, 1.4, 0.55, "trimCream");
  const rise = (z0: number, z1: number, up: number, deep: number, tone: "tan" | "latte"): Op => ({ k: "ramp", pts: [[20.2, -z0], [66, -z0], [66, -z1], [20.2, -z1]], tops: [T + up, H + up, H + up, T + up], deep, tone });
  return { id: "way/592153801", name: "18th Avenue parking deck", side: "S", u, front, depth: D, height: H, wall: P, cover: 0, windows: [], doors: [],
    blocks: [{ x: [0, 20.2], back: [0, D], top: T, wall: P }, { x: [1, 6.6], back: [31, D], y0: T, top: 16.6, wall: P }, { x: [74.2, 79.4], back: [0, 3.8], y0: H, top: 13, wall: P }],
    ops: [noRoofKit, ...k.ops, unit(50, H, 18.8, 59.6, 0.1, 37.4, "tan"), unit(10.1, T, 18.8, 20, 0.1, 37.4, "tan"), rise(18, 37.4, 0.08, 3.4, "tan"),
      wall(47.2, 0.1, 53.6, 0.45, H), wall(79.8, 20.8, 0.45, 33.6, H), wall(72.9, D - 0.1, 14, 0.45, H), wall(10.1, 0.1, 20.4, 0.45, T), wall(0.1, 15.5, 0.45, 31, T), wall(13.4, D - 0.1, 13.6, 0.45, T), wall(20.2, 9, 0.4, 18, T), rise(17.6, 18, 1, 3.6, P), rise(D - 0.35, D + 0.12, 1, 3.6, P), unit(20.45, H + 0.35, 9.4, 0.12, 1.9, 15.6, "dark"),
      ...Array.from({ length: 9 }, (_, i) => 26 + i * 5.5).flatMap((x) => [stub(x, 0.1, H), ...(x < 66 ? [stub(x, 17.8, slope(x)), stub(x, D - 0.1, slope(x))] : [])]), ...[5.5, 11, 16.5].map((x) => stub(x, 0.1, T)), ...[5, 10.5, 16, 21.5, 27].flatMap((z) => [stub(0.1, z, T), stub(79.8, z + 1, H)]),
      unit(3.8, 16.6, 34.3, 5, 0.12, 6, "ink"), unit(76.8, 13, 1.9, 4.6, 0.12, 3.2, "ink"), ...stair(1.6, 6, D + 0.1, 2.8, 4), ...stair(75.8, 78.9, -0.9, 2.7, 3),
      // the dish and its racks, stalls, one lamp, and the bridge to the offices
      { k: "tank", x: 4.6, y: T, back: 4, r: 0.25, h: 1.4, tone: "steel" }, { k: "tank", x: 4.6, y: T + 1.4, back: 4, r: 0.6, h: 1.1, tone: "trimWhite", top: 2.2 }, unit(9, T, 3, 2.2, 1.5, 0.9, "steel"), unit(12, T, 3, 1.4, 1.1, 0.9, "gray"),
      ...Array.from({ length: 17 }, (_, i) => 24 + i * 2.8).flatMap((x): Op[] => [unit(x, H + 0.1, 3, 0.13, 0.03, 4.8, "trimWhite"), unit(x, H + 0.1, 14.8, 0.13, 0.03, 4.8, "trimWhite"), ...(x < 64 ? [20.8, 34.6].map((z): Op => ({ k: "ramp", pts: [[x, -(z - 2.4)], [x + 0.13, -(z - 2.4)], [x + 0.13, -(z + 2.4)], [x, -(z + 2.4)]], tops: [slope(x) + 0.12, slope(x) + 0.12, slope(x) + 0.12, slope(x) + 0.12], deep: 0.05, tone: "trimWhite" })) : [])]),
      ...Array.from({ length: 4 }, (_, i) => 70 + i * 2.6).map((x) => unit(x, H + 0.1, 34, 0.13, 0.03, 4.8, "trimWhite")), ...Array.from({ length: 8 }, (_, i) => 8.6 + i * 2.7).flatMap((z) => [3, 17.2].map((x) => unit(x, T + 0.1, z, 4.8, 0.03, 0.13, "trimWhite"))), unit(51, H, 11.5, 0.14, 6, 0.14, "steel"), unit(51, H + 5.9, 11.5, 1.6, 0.14, 0.3, "steel"),
      unit(26.6, 11, 43.6, 3, 3.4, 12, "slate"), unit(26.6, 11.9, 43.6, 3.1, 1.5, 11.6, "glass"), ...parts(38, 49.4, 9).map((z) => unit(26.6, 11.8, z, 3.2, 1.7, 0.12, "ink")), unit(26.6, 12.6, 43.6, 3.18, 0.1, 11.6, "ink"),
      // the barrier on 18th, a planted corner at the foot of the stair on the alley
      unit(73.6, 0, -1.6, 0.4, 1.1, 0.4, "yellow"), unit(70.7, 0.95, -1.6, 5.6, 0.12, 0.12, "trimWhite"), unit(3.6, 2.2, 41, 6.4, 0.75, 3, "stone"), unit(3.6, 2.95, 41, 6, 0.1, 2.6, "turf")],
    signs: [{ x: 70.3, y: 2.9, w: 3.4, h: 0.6, lines: ["PARKING, IN TUNE"], bg: "#1f4a7a", ink: "#ffffff", out: 0.75, neon: 0.5 }], flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors } };
}
// 917: a white two storey block with a black roof on the alley and a plain wing out to 18th.
function whiteBlock(): Lot {
  const u: P2 = [-335.4, -312.6], front = 11.8, W = 22.8, D = 22, B = 36.6, k = shell("S", u, front), n = k.front(D), b = k.back(B), l = k.left(), r = k.right(W), wl = k.left(6.8), wr = k.right(16.8), H = 6.6;
  grid(wl, parts(1, 21, 5), [1.0], 1.4, 1.5); grid(wr, parts(1, 21, 5), [1.0], 1.4, 1.5); grid(n, [3, 19.6], [1.0, 4.0], 1.6, 1.4); grid(b, parts(1, 22, 6), [1.0, 4.0], 1.6, 1.4); grid(l, [25.5, 31], [1.0, 4.0], 1.6, 1.4); grid(r, [25.5, 31], [1.0, 4.0], 1.6, 1.4);
  return { id: "way/619186838", name: "917 18th Avenue South", side: "S", u: [-329.4, -319.4], front, depth: D, height: 3.9, wall: "white", cover: 1, blocks: [{ x: [-6.8, 16], back: [D, B], top: H, wall: "white" }], outline: ([[6.8, 0], [16.8, 0], [16.8, D], [W, D], [W, B], [0, B], [0, D], [6.8, D]] as const).map(([x, z]): P2 => [u[1] - x, front + z]),
    windows: [1.6, 8.4].map((x) => ({ x, y: 1.0, w: 1.6, h: 1.5, cols: 2, ...dark })), doors: [{ x: 5, w: 1.3, h: 2.2, name: "917 18th Avenue South" }], ops: [...k.ops.map((o): Op => ("x" in o ? { ...o, x: o.x - 6.8 } : o)), box(5, 2.5, 3, 0.16, 1.2, "ink"), box(5, 3.6, 10.1, 0.35, 0.16, "ink"), unit(0, H, 28, 2, 1.0, 2), unit(9, H, 31, 2, 1.0, 2)],
    signs: [{ x: 5, y: 2.75, w: 2.4, h: 0.5, lines: ["917"], bg: "#1c1f22", ink: "#f2ead8", out: 0.2, neon: 0.4 }], flank: { at: "left", windows: [], ops: [] }, extra: { windows: k.windows }, note: NUMBER };
}

// The apartments below 1012: five storeys of dark brick with pale bays and black balconies under a brown roof, round a court.
const AF = [0.7, 3.8, 6.9, 10.0, 13.1];
function courtFlats(): Lot {
  const u: P2 = [-562.2, -518.5], front = 11.8, W = 43.7, D = 13, B = 36.4, H = 15.8, k = shell("S", u, front), f = k.front(), l = k.left(), r = k.right(W), b = k.back(B);
  const side = (w: Wallside, a: number, e: number, n: number): void => { const ps = parts(a, e, n); ps.forEach((p, i) => { if (i % 3 === 1) { for (const y of AF) { w.win(p, y - 0.4, 2.3, 2.3, { ...dark, cols: 2 }); if (y > 1) balcony(w, p, y - 0.4, 3.0, 1.3); } } else { grid(w, [p], AF, 1.4, 1.7, { ...light, cols: 2 }); if (i % 3 === 2) skin(w, p - 1.7, p + 1.7, 3.2, H - 0.2, [p], AF.slice(1), 1.4, 1.7, "trimWhite", 0.12); } }); w.op((a + e) / 2, 2.95, e - a + 1.8, 0.24, 0.16, "trimCream"); };
  side(f, 1, 42.7, 12); side(l, 1, B - 1, 9); side(r, 1, B - 1, 9); side(b, 1, 42.7, 11);
  const hip = (x0: number, x1: number, b0: number, b1: number, h: number): Op[] => hipRoof(x0, x1, b0, b1, H, h, "brown", "trimWhite", 0.7);
  return { id: "relation/18699039", name: "Apartments at 1016 18th", side: "S", u, front, depth: D, height: H, wall: "brown", blocks: [{ x: [0, 13], back: [D, B], top: H, wall: "brown" }, { x: [30.7, W], back: [D, B], top: H, wall: "brown" }, { x: [13, 30.7], back: [B - 9, B], top: H, wall: "brown" }], outline: ring("S", u, front, [[0, 0], [W, 0], [W, B], [0, B]]), windows: [], doors: [{ x: 21.8, w: 1.8, h: 2.4, name: "Apartments at 1016 18th" }].map((d) => ({ ...d, x: parts(1, 42.7, 12)[5]! + 1.75 })),
    ops: [noRoofKit, ...k.ops, ...hip(0, W, 0, D, 3.0), ...hip(0, 13, 6, B, 3.0), ...hip(30.7, W, 6, B, 3.0), ...hip(8, 36, B - 9, B, 2.6)], signs: [{ x: parts(1, 42.7, 12)[5]! + 1.75, y: 2.5, w: 1.8, h: 0.4, lines: ["1016"], bg: "#2a211c", ink: "#f0e4cc", out: 0.2, neon: 0.4 }], ...walls(k), note: "Name not confirmed, the number is counted from its neighbours." };
}

// 1005 17th: nine storeys of green glass set back on a long plinth, half of it in white frames, a dark stone tower at the corner of Grand.
function grandOffice(): Lot {
  const u: P2 = [-103.8, -20.7], front = -18.8, W = 83.1, D = 7.4, B = 33.8, P = 10.2, T = 31.4, k = shell("N", u, front), f = k.front(), l = k.left(), r = k.right(W), b = k.back(B);
  for (const p of parts(2, 38, 4)) { f.win(p, 5.8, 7.2, 3.2, { ...dark, cols: 5 }); f.win(p, 0.5, 6.4, 3.8, { ...dark, cols: 3, bar: 0.72 }); f.op(p + 4.5, 0, 1.2, P, 0.4, "trimWhite"); } f.op(1.6, 0, 1.6, P, 0.4, "trimWhite"); for (const y of [4.6, 9.4]) f.op(20.5, y, 39, 0.8, 0.42, "trimWhite");
  f.win(52, 5.4, 24, 4.0, { ...dark, cols: 14 }); f.op(52, 9.6, 25, 0.5, 0.5, "steel"); f.op(52, 4.6, 25, 0.6, 0.5, "steel"); f.win(46, 0.5, 8, 3.6, { ...dark, cols: 4 }); f.op(57.5, 0, 8, 4.0, 0.04, "ink"); f.op(68.6, 0, 6.4, 15.4, 0.9, "slate"); f.win(77.5, 0.5, 9, 3.8, { ...dark, cols: 5 }); f.win(77.5, 5.4, 9, 4.0, { ...dark, cols: 5 });
  for (const w of [l, r]) { grid(w, [3.8], [0.6, 5.6], 5.4, 3.4, { ...dark, cols: 4 }); grid(w, parts(9, 33, 4), [0.6, 5.6], 5.0, 3.4, { ...dark, cols: 4 }); } for (const p of parts(2, 81, 13)) b.op(p, 0.9, 5, 2.2, 0.04, "ink"); for (const p of parts(2, 81, 13)) b.op(p, 4.6, 5, 2.2, 0.04, "ink");
  for (const y of [1.2, 4.4, 7.6]) { l.op(20.4, y, 24, 2.2, 0.05, "ink"); l.op(20.4, y + 1.0, 24, 0.7, 0.09, "concrete"); } l.op(20.4, P, 27, T - P, 0.12, "slate"); for (let i = 0; i < 6; i++) for (const p of parts(8.6, 32.4, 5)) l.op(p, P + 1.0 + i * 3.4, i % 2 ? 3.4 : 3.0, 2.0, 0.2, "ink");
  return { id: "way/1153297098", name: "17th & Grand", side: "N", u, front, depth: D, height: P, wall: "concrete", cover: 2, blocks: [{ x: [0, 72], back: [D, B], top: T, wall: "tower" }, { x: [72, W], back: [D, B], top: P, wall: "concrete" }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, B], [0, B]]), windows: [], doors: [{ x: 68.6, w: 2.2, h: 2.7, name: "17th & Grand" }].map((d) => ({ ...d, x: 64 })),
    ops: [...k.ops, unit(22, P, 3.6, 40, 0.3, 5.6, "concrete"), unit(54, P, 3.6, 22, 0.35, 5.8, "turf"), ...parts(4, 38, 7).flatMap((x, i) => [unit(x, P + 0.3, 2.6, 1.6, 0.6, 1.0, i % 2 ? "green" : "deckWood")]), ...[14, 30].map((x): Op => ({ k: "umbrella", x, y: P + 0.3, back: 4, r: 1.4, tone: "trimWhite" })), unit(30, T, 20, 34, 3, 12, "steel"), unit(68.6, P, 4, 6.4, 5.2, 7.4, "slate")],
    signs: [letters(68.6, 13.4, 5.6, 0.9, "17TH & GRAND", "#eef6f4", { out: 1.0, neon: 1 }), { x: 11, y: 4.7, w: 4.6, h: 0.6, lines: ["SALAD, PROBABLY"], bg: "#1d2326", ink: "#e8f2ea", out: 0.5, neon: 0.5 }, { x: 29, y: 4.7, w: 5, h: 0.6, lines: ["COFFEE AND CONTRACTS"], font: "tall", bg: "#20201f", ink: "#ffd98a", out: 0.5, neon: 0.6 }], ...walls(k), note: "Music publishers have the offices. The ground floor shops could not be confirmed, their signs are made up." };
}

const east: readonly Lot[] = [deck18(), whiteBlock(), trio("way/1073611400", "1010 18th Avenue South", [-486.5, -475.4], 15.2, 17), trio("way/1073611402", "1012 18th Avenue South", [-515.9, -504.9], 15.2, 17), trio("strip/1010-18th-back", "1010 18th Avenue South, back row", [-486.5, -475.4], 35.6, 13), trio("strip/1012-18th-back", "1012 18th Avenue South, back row", [-515.9, -504.9], 35.6, 13), courtFlats()];
export const MUSIC_ROW: readonly Strip[] = [
  { id: "MusicRow18", name: "18th Avenue South on Music Row", frame: EIGHTEENTH, lots: [house901(), ...houses.map(house), ...east], replaces: ["way/1073611401"],
    ground: [g("walk-901", "plaza", -225.4, -224, -7.8, -3.6), g("yard-901", "slab", -234, -221, -31, -27.4), ...houses.map(walk), g("lot-901", "road", -281, -217, -49, -30), g("trio-drive", "road", -504.6, -486.8, 7, 49.4), g("lot-grand", "road", -356.8, -337, 9, 50), g("deck-alley", "road", -305, -218, 50.8, 62.6), g("deck-walk", "plaza", -301.4, -221.5, 8.6, 11.2), g("lot-909", "road", -312, -297, -48, -9), g("lot-913", "road", -358.6, -338, -50, -9), g("lot-church", "road", -494, -474, -52, -9)],
    cars: [{ from: [-276, -33.6], to: [-222, -33.6], turn: 90, every: 2.8, skip: [1, 4, 5, 9, 12, 15, 16] }, { from: [-276, -45.6], to: [-222, -45.6], turn: 90, every: 2.8, skip: [0, 3, 6, 7, 11, 14, 18] }, { from: [-290, 53.6], to: [-252, 53.6], turn: 60, every: 3.1, skip: [1, 4, 5, 8, 10] }, { from: [-352, 14], to: [-352, 46], turn: 0, every: 2.9, skip: [4] }, { from: [-342, 14], to: [-342, 46], turn: 0, every: 2.9, skip: [1, 7] }, { from: [-353, -14], to: [-353, -44], turn: 0, every: 2.9, skip: [2, 5] }, { from: [-490, -16], to: [-490, -46], turn: 0, every: 2.9, skip: [1, 3, 6, 7] }] },
  { id: "Grand", name: "Grand Avenue on Music Row", frame: GRAND, lots: [slotOffice(), ...onGrand.map(house)], replaces: [], ground: onGrand.map(walk) },
  { id: "MusicRow19", name: "19th Avenue South at Grand", frame: NINETEENTH, lots: on19.map(house), replaces: [], ground: [...on19.map(walk), g("lot-918", "road", -124, -108, 14, 48)] },
  { id: "MusicRow17", name: "17th Avenue South at Grand", frame: SEVENTEENTH, lots: [grandOffice(), ...on17.map(house)], replaces: [], ground: [...on17.map(walk), g("grand-walk", "plaza", -104, -20, -18.6, -6.4)] },
];
