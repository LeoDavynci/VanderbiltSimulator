import type { StreetFrame } from "../broadway/frame";
import { box, type Lot, type Op, type Wall, type Win } from "../broadway/kit";
import { dark, g, grid, hipRoof, light, parts, ring, skin, unit, walls } from "./belcourtEast";
import { flatRoof, noRoofKit, shell, type Wallside } from "./commonsEdge";
import type { Strip } from "./index";
import { beside } from "./kitParts";

// Peabody's plain buildings: Home Economics, the child care center round its court, the store sheds behind the maintenance shop, and the parking
// deck with its brick neighbor below the old 1400 building. Sources: the mapped outlines, the lidar scan and Google Earth of October 2025.
type P2 = readonly [number, number];
const curb = (): number => 3.4;
const HOME: StreetFrame = { grid: 5.9, x: 462, z: -565, curb, paved: false }, CARE: StreetFrame = { grid: 6, x: 560, z: -530, curb, paved: false }, STORE = beside({ grid: 72.2, x: 545, z: -659, curb, paved: false }, 10);
const EIGHTEENTH: StreetFrame = { grid: 8.8, x: 641, z: -502, curb, paved: false }, GARDEN = beside(EIGHTEENTH, -40), YARD = beside(EIGHTEENTH, -145);
const lattice: Partial<Win> = { panes: "grid", frame: "white", trim: 0.12, cols: 3 };

// Home Economics: three storeys of red brick with a white stone portico of six columns between two pavilions, a flat gravel roof behind a white parapet.
function homeEconomics(): Lot {
  const u: P2 = [-25.1, 29.4], front = 10, W = 54.5, D = 12.4, H = 12.4, FY = [0.9, 4.9, 8.6], P = -7.3, k = shell("S", u, front), f = k.front(), pav = k.front(P), l = k.left(), r = k.right(W);
  const blocks = ([[0, 10.9, P, 0], [44.2, W, P, 0], [0, 12.5, D, 19.4], [21.3, 34, D, 18.7], [34, 40.2, D, 15.8], [41.4, W, D, 18.8]] as const).map(([a, e, b0, b1]) => ({ x: [a, e] as const, back: [b0, b1] as const, top: H, wall: "red" as Wall }));
  const trim = (w: Wallside, a: number, e: number): void => { w.op((a + e) / 2, H - 1.0, e - a + 0.1, 0.4, 0.16, "trimWhite"); w.op((a + e) / 2, H - 0.6, e - a + 0.3, 0.3, 0.34, "trimWhite"); w.op((a + e) / 2, H - 0.3, e - a + 0.1, 1.0, 0.1, "trimWhite"); w.op((a + e) / 2, 0, e - a, 0.6, 0.08, "stone"); };
  const rows = (w: Wallside, ps: readonly number[], wide = 1.5): void => { grid(w, ps, FY, wide, 2.1, lattice); for (const y of FY) for (const p of ps) w.op(p, y - 0.16, wide + 0.4, 0.14, 0.12, "trimWhite"); };
  // the portico: stone wall, dark glass behind the columns, entablature and attic
  for (const x of [17.4, 37.6]) { grid(f, [x], [1.6, 6.2], 1.3, 3.0, { ...lattice, cols: 2 }); skin(f, x - 1.7, x + 1.7, 0.6, 12.4, [x], [1.6, 6.2], 1.3, 3.0, "trimCream", 0.3); }
  for (const p of parts(19.6, 35.4, 5)) { if (p !== 27.5) f.win(p, 0.9, 2.2, 3.4, lattice); f.win(p, 5.4, 2.2, 3.4, lattice); }
  for (const p of parts(19.6 - 1.58, 35.4 + 1.58, 6)) f.op(p, 0.3, 0.9, 0.3, 2.95, "trimCream", 2.05);
  f.op(27.5, 9.9, 19.2, 1.5, 2.9, "trimCream"); f.op(27.5, 11.4, 19.6, 0.35, 3.2, "trimWhite"); f.op(27.5, 11.75, 17.6, 1.7, 2.4, "trimCream"); f.op(27.5, 13.45, 18, 0.25, 2.6, "trimWhite"); f.op(27.5, 4.5, 16.4, 0.5, 0.2, "trimCream");
  rows(f, [12.9, 41.8]); trim(f, 10.9, 15.7); trim(f, 39.3, 44.2);
  // the pavilions: white pilasters round a tall opening with a carved panel
  for (const [c, half] of [[5.45, 5.45], [49.35, 5.15]] as const) {
    trim(pav, c - half, c + half); for (const e of [-1, 1]) { pav.op(c + e * 2.1, 0.6, 0.9, 9.6, 0.36, "trimCream"); pav.op(c + e * 2.1, 10.2, 1.2, 0.4, 0.46, "trimWhite"); }
    pav.win(c, 0.8, 2.0, 3.3, lattice); pav.op(c, 4.3, 2.6, 1.2, 0.14, "trimCream"); pav.op(c, 4.6, 1.6, 0.6, 0.24, "trimWhite"); pav.win(c, 6.0, 2.0, 2.9, lattice); pav.op(c, 9.2, 2.8, 0.9, 0.14, "trimCream"); grid(pav, [c - 3.9, c + 3.9], [1.2, 5.2, 8.7], 0.9, 1.9, light);
  }
  for (const w of [k.right(10.9), k.left(44.2)]) { rows(w, [-5.2, -2]); trim(w, P, 0); }
  for (const [w, e] of [[l, 19.4], [r, 18.8]] as const) { rows(w, parts(P + 1, e - 1, 7)); trim(w, P, e); }
  rows(k.back(19.4), [2.6, 6.2, 9.8]); trim(k.back(19.4), 0, 12.5); rows(k.back(D), [14.6, 18.6]); trim(k.back(D), 12.5, 21.3); rows(k.back(18.7), [23.4, 27.6, 31.8]); trim(k.back(18.7), 21.3, 34); rows(k.back(15.8), [37.2]); trim(k.back(15.8), 34, 40.2); rows(k.back(18.8), [44, 48, 52]); trim(k.back(18.8), 41.4, W);
  return { id: "way/544597166", name: "Home Economics Building", side: "S", u, front, depth: D, height: H, wall: "red", blocks, outline: ring("S", u, front, [[0, P], [10.9, P], [10.9, 0], [44.2, 0], [44.2, P], [W, P], [W, 18.8], [41.4, 18.8], [41.4, D], [40.2, D], [40.2, 15.8], [34, 15.8], [34, 18.7], [21.3, 18.7], [21.3, D], [12.5, D], [12.5, 19.4], [0, 19.4]]),
    windows: [], doors: [{ x: 27.5, w: 2.0, h: 2.8, name: "Home Economics Building", y: 0.3 }],
    ops: [noRoofKit, ...k.ops, ...parts(19.6 - 1.58, 35.4 + 1.58, 6).flatMap((x): Op[] => [{ k: "tank", x, y: 0.6, back: -2.5, r: 0.42, h: 9.0, tone: "trimCream", top: 0.35 }, unit(x, 9.6, -2.5, 1.0, 0.3, 0.9, "trimWhite")]), unit(27.5, -0.5, -1.6, 19.4, 0.8, 3.2, "stone"), unit(27.5, -0.5, -3.5, 12, 0.65, 0.6, "stone"), unit(27.5, -0.5, -4.0, 12.6, 0.5, 0.6, "stone"),
      ...flatRoof(0, W, 0, D, H + 0.1, "trimWhite", "", 0.5, "brown"), ...blocks.flatMap((b) => flatRoof(b.x[0], b.x[1], b.back[0], b.back[1], H + 0.1, "trimWhite", "", 0.5, "brown")), unit(31, H + 0.2, 9, 3, 1.6, 2.4, "red"), unit(14, H + 0.2, 8, 1.6, 0.9, 1.6)],
    signs: [{ x: 27.5, y: 10.3, w: 9.6, h: 0.62, lines: ["HOME ECONOMICS"], font: "tall", shape: "letters", bg: "transparent", ink: "#4b443a", out: 2.98, neon: 0 }], ...walls(k), note: "Trees hide the ground floor: its door and windows are guesses." };
}

// The child care center: one storey of red brick under four slate hipped roofs, a pale porch round a green play court in the middle.
function childCare(): Lot {
  const u: P2 = [-18.4, 16.4], front = -0.3, W = 34.8, D = 35.3, E = 3.7, k = shell("N", u, front), f = k.front(), l = k.left(), r = k.right(W), b = k.back(D);
  const sash = { ...lattice, cols: 2 }; grid(f, [2.6, 14.2, 17.8, 26.4, 29.4, 32.4], [0.9], 1.6, 1.7, sash); f.win(23.2, 0.9, 1.2, 1.7, sash); for (const w of [l, r]) grid(w, parts(1.5, D - 1.5, 8), [0.9], 1.6, 1.7, sash); grid(b, parts(1.5, W - 1.5, 8), [0.9], 1.6, 1.7, sash);
  const court = [k.back(13), k.front(24), k.right(12), k.left(22.6)] as const; court.forEach((w, i) => grid(w, i < 2 ? [14.6, 20] : [15.8, 21.2], [0.6], 2.2, 2.2, { ...dark, cols: 2 }));
  const porch = (x0: number, x1: number, b0: number, b1: number): Op => unit((x0 + x1) / 2, 2.95, (b0 + b1) / 2, x1 - x0, 0.2, b1 - b0, "trimCream");
  return { id: "relation/8765588", name: "Stallworth Child Care", side: "N", u, front, depth: 13, height: E, wall: "red", blocks: [{ x: [0, W], back: [24, D], top: E, wall: "red" }, { x: [0, 12], back: [13, 24], top: E, wall: "red" }, { x: [22.6, W], back: [13, 24], top: E, wall: "red" }], outline: ring("N", u, front, [[0, 0], [W, 0], [W, D], [0, D]]),
    windows: [], doors: [{ x: 21.2, w: 1.6, h: 2.2, name: "Stallworth Child Care" }, { x: 8.4, w: 1.4, h: 2.2, name: "Stallworth Child Care, south door" }],
    ops: [noRoofKit, ...k.ops, ...hipRoof(0, W, 0, 13, E, 3.2, "slate"), ...hipRoof(0, W, 24, D, E, 3.0, "slate"), ...hipRoof(0, 12, 0, D, E, 3.0, "slate"), ...hipRoof(22.6, W, 0, D, E, 3.0, "slate"),
      porch(12, 22.6, 13, 15), porch(12, 22.6, 22, 24), porch(12, 14, 15, 22), porch(20.6, 22.6, 15, 22), ...[14, 20.6].flatMap((x) => [15, 22].map((z) => unit(x, 0, z, 0.2, 2.95, 0.2, "trimWhite"))), unit(17.3, 0, 18.5, 10.4, 0.1, 10.8, "turf"), unit(16.2, 0.1, 18, 1.8, 0.5, 1.8, "yellow"), unit(18.6, 0.1, 19.6, 0.9, 1.1, 2.4, "awningRed"), { k: "tank", x: 15.4, y: 0.1, back: 20.4, r: 0.7, h: 0.35, tone: "blue" },
      // the south door's own gable on two posts
      { k: "poly", pts: [[5.0, 3.1], [11.8, 3.1], [8.4, 5.5]], out: 2.4, thick: 6, tone: "slate" }, { k: "poly", pts: [[5.4, 3.12], [11.4, 3.12], [8.4, 5.2]], out: 2.46, thick: 0.1, tone: "trimWhite" }, box(8.4, 2.85, 6.4, 0.3, 2.3, "trimWhite", -0.1), ...[5.4, 11.4].map((x) => unit(x, 0, -2.1, 0.3, 2.9, 0.3, "trimWhite")), box(21.2, 2.5, 2.6, 0.16, 1.2, "trimWhite"), ...[[4, 7], [30, 8], [6, 28], [29, 29]].map(([x, z]) => unit(x!, E + 1.8, z!, 0.7, 0.9, 0.7, "steel"))],
    signs: [{ x: 21.2, y: 2.72, w: 3.0, h: 0.42, lines: ["CHILD CARE"], bg: "#1f2c4a", ink: "#ffffff", out: 0.2, neon: 0.3 }], ...walls(k), note: "The walls to the court are guesses, the court is closed." };
}

// Behind the maintenance shop: a white tin hut with skylights, turned to the lane, and a black lean-to.
function whiteHut(): Lot {
  const u: P2 = [-7, 6.6], front = -5.4, W = 13.6, D = 8.7, H = 3.1, k = shell("N", u, front), f = k.front(), b = k.back(D);
  grid(f, [1.8, 3.9, 8.9, 11.4], [1.0], 1.1, 1.2, light); grid(b, [3, 7, 11], [1.2], 1.1, 0.9, light); for (const w of [k.left(), k.right(W)]) w.op(D / 2, 0, 2.8, 2.6, 0.06, "steel");
  const tri = (out: number): Op => ({ k: "poly", pts: [[0, H - 0.05], [D, H - 0.05], [D / 2, H + 1.25]], out, thick: 0.16, tone: "white" });
  return { id: "way/1073870764", name: "Peabody store hut", side: "N", u, front, depth: D, height: H, wall: "white", windows: [], doors: [{ x: 6.4, w: 1.1, h: 2.1, name: "Peabody store hut" }],
    ops: [...k.ops, { k: "ridge", x0: -0.2, x1: W + 0.2, y: H + 0.05, from: -0.3, to: D + 0.3, h: 1.4, tone: "trimWhite" }, ...Array.from({ length: 10 }, (_, i) => unit(1.2 + i * 1.24, H + 0.76, i % 2 ? 2.2 : 6.5, 0.4, 0.16, 0.4, "ink"))], signs: [], flank: { at: "left", windows: [], ops: [...k.side, tri(0.02), tri(0.14 - W)] }, extra: { windows: k.windows } };
}
function blackShed(): Lot {
  const u: P2 = [-176.2, -158.9], front = -89.9, W = 17.3, D = 7.4, H = 3.0, k = shell("N", u, front), f = k.front();
  for (const p of [2.6, 6.4, 14.4]) { f.op(p, 0.05, 3.3, 2.3, 0.05, "ink"); f.op(p, 2.35, 3.5, 0.15, 0.1, "steel"); } for (const p of [0.6, 4.5, 8.4, 12.4, 16.6]) f.op(p, 0, 0.2, H, 0.12, "steel"); k.back(D).win(8.6, 1.4, 1.4, 0.8, dark);
  return { id: "way/1073870765", name: "Peabody mower shed", side: "N", u, front, depth: D, height: H, wall: "slate", cover: 1, windows: [], doors: [{ x: 10.4, w: 1.1, h: 2.1, name: "Peabody mower shed" }], ops: [...k.ops, unit(W / 2, H + 0.02, D / 2, W + 0.5, 0.12, D + 0.6, "dark"), ...[3.4, 6.9, 10.4, 13.9].map((x) => unit(x, H + 0.14, D / 2, 0.1, 0.06, D + 0.4, "steel")), unit(11, H + 0.14, 4, 1.0, 0.4, 1.0, "ink")], signs: [], ...walls(k), note: "Only its black roof can be seen, in part: walls and use are guesses." };
}
// A brick store with a leaning tin roof by the Dean's Residence, a white pergola on its garden side.
function gardenStore(): Lot {
  const u: P2 = [-265.2, -256.8], front = 10.4, W = 8.4, D = 8.1, H = 4.2, k = shell("S", u, front), r = k.right(W), l = k.left();
  r.door(5.6, 1.1, 2.1, "Garden store"); r.win(2.4, 0.9, 1.8, 1.4, { ...lattice, cols: 2 }); r.op(4.05, 2.7, 7.6, 0.18, 1.9, "trimWhite"); for (const p of parts(0.4, 7.7, 7)) r.op(p, 2.88, 0.1, 0.14, 2.1, "trimWhite"); for (const p of [0.5, 7.6]) r.op(p, 0, 0.22, 2.7, 1.8, "trimWhite", 1.58);
  grid(l, [2.4, 5.6], [1.2], 1.0, 1.3, light); k.front().win(4.2, 1.2, 1.2, 1.3, light); k.back(D).win(4.2, 1.2, 1.2, 1.3, light);
  const wedge = (out: number, thick: number, tone: "steel" | "red", d = 0): Op => ({ k: "poly", pts: [[-0.3 + d, H + 1.3 - d], [W + 0.3 - d, H + 0.05 - d * 0.2], [W + 0.3 - d, H - 0.12], [-0.3 + d, H - 0.12]], out, thick, tone });
  return { id: "way/544597171", name: "Garden store", side: "S", u, front, depth: D, height: H, wall: "red", windows: [], doors: [], ops: [noRoofKit, ...k.ops, wedge(0.3, D + 0.6, "steel"), wedge(0.34, 0.06, "red", 0.35), wedge(-D - 0.32, 0.06, "red", 0.35)], signs: [], ...walls(k), note: "Seen over a hedge; what it holds is a guess." };
}
// The small brick hut in the yard of Hobbs.
function yardHut(): Lot {
  const u: P2 = [-296.6, -291.2], front = 10.6, W = 5.4, D = 4.9, H = 3.7, k = shell("S", u, front), r = k.right(W);
  r.door(3.4, 1.2, 2.1, "Hobbs yard hut"); r.op(1.4, 1.2, 1.4, 1.0, 0.05, "steel"); k.back(D).op(2.7, 1.4, 1.8, 0.9, 0.05, "steel"); k.front().win(2.7, 1.6, 0.9, 0.7, dark); for (const [w, len] of [[k.front(), W], [k.back(D), W], [k.left(), D], [r, D]] as const) w.op(len / 2, H - 0.3, len + 0.1, 0.45, 0.12, "trimCream");
  return { id: "way/544597183", name: "Hobbs yard hut", side: "S", u, front, depth: D, height: H, wall: "red", cover: 2, windows: [], doors: [], ops: [...k.ops, unit(3.4, H, 2.6, 1.2, 0.6, 1.2, "steel")], signs: [], ...walls(k), note: "Half under trees; its door is a guess." };
}

// The parking deck off 18th: a level of tan concrete on walls of rough stone, bays painted on top, lamps along the middle.
function stoneDeck(): Lot {
  const u: P2 = [-397.6, -379.8], front = 9, W = 17.8, D = 73.4, H = 3.5, k = shell("S", u, front), f = k.front(), l = k.left(), r = k.right(W), b = k.back(D);
  for (const [w, len] of [[l, D], [r, D], [f, W], [b, W]] as const) { w.op(len / 2, H - 0.3, len + 0.1, 0.4, 0.2, "concrete"); w.op(len / 2, H + 0.1, len, 0.8, 0.02, "stone", -0.35); w.op(len / 2, H + 0.9, len + 0.1, 0.14, 0.12, "concrete", -0.42); }
  for (const p of parts(3, D - 3, 12)) { r.op(p, 1.5, 2.6, 0.9, 0.03, "ink"); r.op(p + 2.8, 0, 0.6, H - 0.3, 0.2, "stone"); } f.op(4.6, 0.05, 5.6, 2.6, 0.05, "ink"); f.op(4.6, 2.65, 6, 0.3, 0.14, "concrete"); f.win(15.4, 1.0, 1.4, 1.1, dark);
  return { id: "way/823263996", name: "Stone parking deck", side: "S", u, front, depth: D, height: H, wall: "stone", cover: 2, windows: [], doors: [{ x: 11.6, w: 1.4, h: 2.2, name: "Stone parking deck" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W - 0.6, 0.06, D - 0.6, "tan"), ...parts(6, D - 4, 24).flatMap((z) => [2.8, W - 2.8].map((x) => unit(x, H + 0.06, z, 4.6, 0.02, 0.1, "trimWhite"))), ...parts(8, D - 8, 5).flatMap((z): Op[] => [{ k: "tank", x: W / 2, y: H, back: z, r: 0.08, h: 5.4, tone: "steel" }, unit(W / 2, H + 5.4, z, 1.6, 0.12, 0.4, "steel")]), unit(W - 2.4, H, 70.4, 4.4, 2.4, 5.2, "stone"), unit(W - 2.4, H + 2.4, 70.4, 4.8, 0.2, 5.6, "slate")],
    signs: [{ x: 4.6, y: 2.98, w: 4.6, h: 0.46, lines: ["PARK, THEN CLIMB"], bg: "#1f4a7a", ink: "#ffffff", out: 0.22, neon: 0.4 }], ...walls(k), note: "The 18th Avenue end stands in shade: the mouth and the door are guesses. Cars cannot drive up." };
}
// The brick house at the edge of the deck: three storeys of orange brick with arched windows and a slate roof, like the old 1400 building beside it.
function archHouse(): Lot {
  const u: P2 = [-378.9, -367.4], front = 54.4, W = 11.5, D = 17.4, H = 11.2, k = shell("S", u, front), arched: Partial<Win> = { panes: "sash", frame: "white", trim: 0.1, cols: 1, round: true, arch: 0.55 }, walls4 = [[k.front(), W, 3], [k.back(D), W, 3], [k.left(), D, 5], [k.right(W), D, 5]] as const;
  for (const [w, len, n] of walls4) { const ps = parts(0.8, len - 0.8, n); if (w === walls4[0][0]) grid(w, [ps[0]!, ps[2]!], [1.0], 1.15, 2.1, arched); else grid(w, w === walls4[3][0] ? [] : ps, [1.0], 1.15, 2.1, arched); grid(w, ps, [4.7], 1.15, 2.3, arched); grid(w, ps, [8.3], 1.15, 1.9, light); for (const p of ps) w.op(p, 8.16, 1.6, 0.14, 0.14, "trimCream"); w.op(len / 2, 3.6, len, 0.3, 0.12, "stone"); w.op(len / 2, H - 0.45, len, 0.5, 0.24, "trimWhite"); }
  return { id: "way/544662601", name: "The arched house", side: "S", u, front, depth: D, height: H, wall: "orange", windows: [], doors: [{ x: W / 2, w: 1.4, h: 2.3, name: "The arched house" }], ops: [noRoofKit, ...k.ops, box(W / 2, 2.6, 2.6, 0.24, 1.0, "stone"), ...hipRoof(0, W, 0, D, H, 3.6, "slate"), unit(W / 2, H + 3.5, D / 2, 0.24, 0.24, 6, "copperRed"), unit(2, H, 12, 0.9, 4.2, 0.9, "orange")], signs: [], ...walls(k), note: "No name on the map; the name is ours. Its street end is a guess." };
}
function stoneHut(): Lot {
  const u: P2 = [-405.8, -403], front = 75.3, W = 2.8, D = 3.8, H = 2.7, k = shell("S", u, front), r = k.right(W);
  r.door(2.5, 1.0, 2.05, "Stone hut", 0.25); r.win(0.9, 1.1, 0.7, 0.8, dark); k.left().win(1.9, 1.1, 1.2, 0.8, dark);
  return { id: "way/837311162", name: "Stone hut", side: "S", u, front, depth: D, height: H, wall: "stone", cover: 1, windows: [], doors: [], ops: [...k.ops, unit(W / 2, H, D / 2, W + 0.5, 0.16, D + 0.5, "slate")], signs: [], ...walls(k), note: "Too small to read in the pictures: a hut of the deck's stone, a guess." };
}

export const PEABODY_EDGE: readonly Strip[] = [
  { id: "HomeEconomics", name: "Peabody, Home Economics", frame: HOME, lots: [homeEconomics()], replaces: [], ground: [g("walk", "plaza", 0.4, 3.4, 0, 5.8)] },
  { id: "ChildCare", name: "Peabody, child care", frame: CARE, lots: [childCare()], replaces: [], ground: [g("walk-main", "plaza", 1.9, 3.7, 0, 4.6), g("walk-south", "plaza", -11, -9, 0, 4.6)] },
  { id: "PeabodyStore", name: "Behind the maintenance shop", frame: STORE, lots: [whiteHut()], replaces: [] },
  { id: "EighteenthPeabody", name: "18th Avenue South, Peabody side", frame: EIGHTEENTH, lots: [blackShed(), stoneDeck(), archHouse(), stoneHut()], replaces: [] },
  { id: "DeansGarden", name: "Peabody, by the Dean's Residence", frame: GARDEN, lots: [gardenStore()], replaces: [] },
  { id: "HobbsYard", name: "Peabody, behind Hobbs", frame: YARD, lots: [yardHut()], replaces: [] },
];
