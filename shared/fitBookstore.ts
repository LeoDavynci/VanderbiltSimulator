import type { FeatureWindow, FittedBeam, FittedDoor, FittedSign, GroundPaint, Massing, Override, Pavement, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import type { GardenItem } from "./gardenKit";
import { box, frame, letters, pane, prism, type Pt } from "./sportsKit";
import { veeSign } from "./veeMark";

// Vanderbilt Bookstore (way/1053160442) and the 2525 West End tower it is joined to (way/1053160441). Grid 58.7: +u runs to 25th
// Avenue, -w faces West End Avenue. Plan positions are read off straight down Google Earth frames of October 2025 laid over the
// grid, heights off 2022 lidar, and the shop fronts, canopy and patio off visitor photos (2021, May 2026) and photo spheres on the walk
// (April 2017). The canopy hangs over the walk: nothing stands under it.
const G = 58.7;
const F = frame(G, 0, 0, G); // a = u, b = w
const b = (u: Pt, w: Pt, y0: number, y1: number, tone: SlabTone, extra: Partial<Slab> = {}) => box(F, u, w, y0, y1, tone, extra);
/** Low box standing on the ground at its middle. */
const onGround = (u: Pt, w: Pt, h: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab => ({ u, w, h, tone, onGround: true, ...extra });
/** Long kerb or low wall along u or w, in short lengths that step with the ground. */
const kerb = (u: Pt, w: Pt, h: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab[] => {
  const alongU = u[1] - u[0] > w[1] - w[0], [from, to] = alongU ? u : w, n = Math.max(1, Math.round((to - from) / 2.4)), l = (to - from) / n;
  return Array.from({ length: n }, (_, i) => { const run: Pt = [from + i * l, from + (i + 1) * l]; return alongU ? onGround(run, w, h, tone, extra) : onGround(u, run, h, tone, extra); });
};
const steps = (from: number, to: number, pitch: number): number[] => Array.from({ length: Math.floor((to - from) / pitch + 1e-6) + 1 }, (_, i) => from + i * pitch);

const W0 = -559.4, W1 = -517.3, REAR = -73.4; // bookstore: west end at the tower, 25th Avenue wall, rear
const EAVES = -590; // the canopy ends here, at the first tall pilaster of the tower front
const BAND = -103.6, SHOP = -100.3, UPPER = -102.2; // glass sign band, shop fronts under the canopy, wall above the band
const WALK = 0.26, SOFFIT = 4.6, SILL = 5, HEAD = 8.2, TOP = 11.2;
const MODULE = 8.05; // spacing of the shop front pilasters and the light masts
const pale: SlabTone = "shopPale", frameTone: SlabTone = "garlandMetal";

// ------------------------------------------------------------------------------------------------------------- canopy and shop fronts
/** Framed glass on a wall facing West End, cols by rows of panes: for spots beside a door, where a modeled window would be left out. */
function glazed(u: Pt, wall: number, y0: number, y1: number, cols: number, rows: readonly number[] = []): Slab[] {
  const bar = (a: Pt, lo: number, hi: number): Slab => b(a, [wall - 0.12, wall + 0.02], lo, hi, frameTone);
  return [
    b(u, [wall - 0.05, wall + 0.02], y0, y1, "garlandDim", { only: "-w", mirror: { clear: 0.94 } }),
    ...steps(0, cols, 1).map((i) => { const c = u[0] + (u[1] - u[0]) * i / cols; return bar([Math.max(u[0], c - 0.045), Math.min(u[1], c + 0.045)], y0, y1); }),
    ...[y0, ...rows, y1 - 0.09].map((y) => bar(u, y, y + 0.09)),
  ];
}
interface Front { slabs: Slab[]; windows: FeatureWindow[]; doors: FittedDoor[] }
/** One shop front between two pilasters, facing West End: a wide window, the door with its side lights, a wide window, or three windows.
 *  film is the bookstore's tan and houndstooth top light. */
function shopBay(u0: number, u1: number, wall: number, y: number, tone: SlabTone, film: boolean, door?: string): Front {
  const mid = (u0 + u1) / 2, l = u0 + 0.38, r = u1 - 0.38, base = y + 0.45, light = y + 2.42, head = y + 3.05;
  const out = (a: Pt, d: number, y0: number, y1: number, t: SlabTone): Slab => b(a, [wall - d, wall + 0.05], y0, y1, t);
  const half = door ? 1.5 : (r - l) / 6, sides: Pt[] = [[l, mid - half - 0.05], [mid + half + 0.05, r]], units: Pt[] = door ? sides : [sides[0]!, [mid - half + 0.05, mid + half - 0.05], sides[1]!];
  const slabs: Slab[] = [
    ...[u0, u1].flatMap((u) => [out([u - 0.38, u + 0.38], 0.2, y, head + 0.62, tone), out([u - 0.2, u + 0.2], 0.3, y, head + 0.4, tone)]), // stepped pilaster
    out([l, r], 0.16, head, head + 0.4, tone), out([u0, u1], 0.24, head + 0.4, head + 0.5, tone), // head and its lip
    ...units.map((a) => out(a, 0.18, y, base, tone)), ...[mid - half, mid + half].map((u) => out([u - 0.06, u + 0.06], 0.17, door ? y : base, head, frameTone)),
    ...(film ? [
      out([l, r], 0.07, light, head, "shopTan"), out([l, r], 0.08, light + 0.32, head, "stadiumFrosted"), out([l, r], 0.09, light + 0.27, light + 0.35, "garlandBlack"),
      out([l, r], 0.13, light - 0.04, light + 0.05, frameTone), out([l, r], 0.13, head - 0.07, head, frameTone), ...units.map(([a, c]) => out([(a + c) / 2 - 0.04, (a + c) / 2 + 0.04], 0.13, light, head, frameTone)),
    ] : []),
  ];
  if (door) {
    for (const side of [[mid - half + 0.05, mid - 1.08], [mid + 1.08, mid + half - 0.05]] as Pt[]) slabs.push(...glazed(side, wall, y + 0.12, film ? light - 0.04 : head, 1, film ? [] : [light]));
    if (!film) slabs.push(...glazed([mid - 1.08, mid + 1.08], wall, y + 2.5, head, 2));
  }
  const top = film ? light - 0.04 : head, glass = { trimTone: frameTone, trim: 0.08, glazing: "pane", depth: 0.12 } as const;
  const windows = units.map(([a, c]) => pane(F, (a + c) / 2, wall, "-b", base, c - a, top - base, { columns: Math.max(2, Math.round((c - a) / 1.5)), ...glass, ...(film ? {} : { transomFraction: 0.76 }) }));
  return { slabs, windows, doors: door ? [{ name: door, u: mid, w: wall - 0.04, axis: "w", flip: true, y, width: 2.1, height: 2.36, storefront: "double" }] : [] };
}
const join = (parts: Front[]): Front => ({ slabs: parts.flatMap((p) => p.slabs), windows: parts.flatMap((p) => p.windows), doors: parts.flatMap((p) => p.doors) });

/** Walk and hanging canopy from u0 to u1: two pale metal edges, a dark panelled soffit with round lights, and a white light mast at each
 *  pilaster line whose arm carries a pair of lamps back under the soffit. dy lifts it to the tower's base. */
function canopy(u0: number, u1: number, dy: number, masts: readonly number[]): Slab[] {
  return [
    b([u0, u1], [-105.2, SHOP + 0.2], -0.8, WALK + dy, "patio"), b([u0, u1], [-105.45, -105.2], -0.8, WALK + dy, "rowConcrete"),
    b([u0, u1], [-104, -102], SOFFIT + dy, SOFFIT + dy + 0.3, "stadiumWhite"), b([u0, u1], [-103.85, -102], SOFFIT + dy + 0.3, SILL + dy, pale),
    b([u0, u1], [-103.95, SHOP], SOFFIT + dy - 0.06, SOFFIT + dy + 0.02, "shopSoffit"),
    b([u0, u1], [-103.95, -102], HEAD + dy, HEAD + dy + 0.34, "stadiumWhite"),
    ...steps(u0 + 1.4, u1 - 1, MODULE / 3).map((u) => b([u - 0.15, u + 0.15], [-102.4, -102.1], SOFFIT + dy - 0.09, SOFFIT + dy - 0.05, "calhounRing")),
    ...masts.flatMap((u) => [
      b([u - 0.06, u + 0.06], [-104.95, -104.83], SOFFIT + dy - 0.3, HEAD + dy + 0.5, "stadiumWhite"), b([u - 0.05, u + 0.05], [-104.95, -103.8], HEAD + dy + 0.12, HEAD + dy + 0.22, "stadiumWhite"),
      b([u - 0.06, u + 0.06], [-105.2, -101.9], SOFFIT + dy - 0.2, SOFFIT + dy - 0.1, "stadiumWhite"), ...[-0.75, 0.35].map((d) => b([u + d, u + d + 0.4], [-102.5, -101.8], SOFFIT + dy - 0.42, SOFFIT + dy - 0.16, "zerfossUnit")),
    ]),
  ];
}

// ---------------------------------------------------------------------------------------------------------------- the bookstore
const SIDE = -93.2; // the glass band wraps the corner this far along 25th Avenue, then the brick starts
const store: Volume[] = [
  prism([[W0, SHOP], [W1 - 0.9, SHOP], [W1 - 0.9, SIDE], [W0, SIDE]], -0.3, SOFFIT + 0.3, { solidWall: "shopCream", roofColor: "slate" }),
  prism([[W0, BAND], [W1 - 0.3, BAND], [W1 - 0.3, SIDE], [W0, SIDE]], SOFFIT, HEAD, { solidWall: "shopPale", roofColor: "slate" }),
  prism([[W0, UPPER], [W1 - 1.8, UPPER], [W1 - 1.8, SIDE], [W0, SIDE]], HEAD, TOP, { solidWall: "shopPale", roofColor: "slate" }),
  prism([[W0 + 4, SIDE], [W1, SIDE], [W1, REAR], [W0 + 4, REAR]], -0.3, TOP, { solidWall: "brick", roofColor: "slate" }),
];
const BAYS = 5, BAY = (W1 - 0.9 - W0) / BAYS, DOOR_BAY = 2; // the door faces the west end of the patio (photo sphere outside it)
const shop = join(steps(0, BAYS - 1, 1).map((i) => shopBay(W0 + i * BAY, W0 + (i + 1) * BAY, SHOP, WALK, "shopTerra", true, i === DOOR_BAY ? "Vanderbilt Bookstore" : undefined)));
const DOOR_U = W0 + (DOOR_BAY + 0.5) * BAY;
const pilasters = [SIDE + 0.45, -86.6, -80.1, REAR - 0.45], rearPilasters = [-554.9, -545.6, -536.3, -527, -517.8];
const storeSlabs: Slab[] = [
  ...canopy(W0, W1 + 0.4, 0, steps(0, BAYS - 1, 1).map((i) => W0 + i * BAY)), ...shop.slabs,
  b([W1 - 1.2, W1 - 0.6], [SHOP - 0.24, SHOP + 0.3], WALK, SOFFIT, "shopTerra"), // corner of the shop front
  // the canopy and the glass band turn the corner, over the shop's side windows
  b([W1 - 1, W1 + 0.5], [-104, SIDE], SOFFIT, SOFFIT + 0.3, "stadiumWhite"), b([W1 - 1, W1 + 0.35], [-103.85, SIDE], SOFFIT + 0.3, SILL, pale),
  b([W1 - 1, W1 + 0.45], [-103.95, SIDE], HEAD, HEAD + 0.34, "stadiumWhite"),
  b([W1 - 1, W1 + 0.45], [-103.95, SIDE], SOFFIT - 0.06, SOFFIT + 0.02, "shopSoffit"), b([W1 - 0.9, W1 + 0.4], [-100.6, SIDE], -0.8, WALK, "patio"),
  b([W1 - 0.95, W1 - 0.7], [SHOP, SIDE], WALK, WALK + 0.45, "shopTerra"), b([W1 - 0.95, W1 - 0.72], [SHOP, SIDE], 3.31, 3.8, "shopTerra"),
  // copings
  b([W0, W1 - 1.65], [UPPER - 0.15, UPPER + 0.35], TOP - 0.1, TOP + 0.3, "stadiumWhite"), b([W1 - 2.15, W1 - 1.65], [UPPER, SIDE], TOP - 0.1, TOP + 0.3, "stadiumWhite"),
  b([W1 - 1.9, W1 + 0.15], [SIDE - 0.15, SIDE + 0.35], TOP - 0.1, TOP + 0.3, "stadiumWhite"), b([W1 - 0.35, W1 + 0.2], [SIDE, REAR], TOP - 0.1, TOP + 0.3, "stadiumWhite"),
  b([W0 + 4, W1 + 0.2], [REAR - 0.35, REAR + 0.2], TOP - 0.1, TOP + 0.3, "stadiumWhite"),
  // the pale seam across the dark roof, and the two vents where it ends
  (() => { const p: Pt = [-556, -99.6], q: Pt = [-520.6, -78.6], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
    const c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return { u: [c[0] - l / 2, c[0] + l / 2], w: [c[1] - 0.3, c[1] + 0.3], turn: t, y0: TOP, h: 0.12, tone: "shopTan" } satisfies Slab; })(),
  b([-521.4, -519.8], [-79.4, -78], TOP, TOP + 0.25, "shopTan"),
  // 25th Avenue wall: brick panels with pale joints between concrete pilasters, under a plain pale band
  b([W1 - 0.1, W1 + 0.2], [SIDE, REAR], 9.7, TOP, pale), b([W1 - 0.1, W1 + 0.26], [SIDE, REAR], -0.4, 0.5, "rowConcrete"),
  ...pilasters.map((w) => b([W1 - 0.1, W1 + 0.4], [w - 0.45, w + 0.45], -0.4, TOP, pale)),
  ...pilasters.slice(1).flatMap((w, i) => { const from = pilasters[i]! + 0.45, bay = (w - 0.45 - from) / 4; return [1, 2, 3].map((k) => b([W1 - 0.05, W1 + 0.05], [from + k * bay - 0.05, from + k * bay + 0.05], 0.5, 9.7, "shopTan")); }),
  // rear wall on the service lane: the same panels, two steel doors, a roof ladder and the bins
  b([W0 + 4, W1], [REAR - 0.1, REAR + 0.16], 9.7, TOP, pale), b([W0 + 4, W1], [REAR - 0.1, REAR + 0.2], -0.4, 0.5, "rowConcrete"),
  ...rearPilasters.map((u) => b([u - 0.4, u + 0.4], [REAR - 0.1, REAR + 0.3], -0.4, TOP, pale)),
  ...rearPilasters.slice(1).flatMap((u, i) => { const from = rearPilasters[i]! + 0.4, bay = (u - 0.4 - from) / 5; return [1, 2, 3, 4].map((k) => b([from + k * bay - 0.05, from + k * bay + 0.05], [REAR - 0.05, REAR + 0.05], 0.5, 9.7, "shopTan")); }),
  ...[-549.5, -531].flatMap((u) => [b([u - 0.62, u + 0.62], [REAR, REAR + 0.1], 0, 2.35, frameTone), b([u - 0.52, u + 0.52], [REAR, REAR + 0.13], 0, 2.25, "zerfossUnit"), b([u + 0.3, u + 0.4], [REAR + 0.1, REAR + 0.2], 1, 1.1, "iron"), b([u - 0.8, u + 0.8], [REAR, REAR + 0.9], 2.6, 2.7, frameTone)]),
  b([-522.6, -522.52], [REAR + 0.25, REAR + 0.33], 0.5, TOP + 0.9, "zerfossUnit"), b([-522.08, -522], [REAR + 0.25, REAR + 0.33], 0.5, TOP + 0.9, "zerfossUnit"),
  ...steps(0.8, TOP + 0.4, 0.4).map((y) => b([-522.55, -522.05], [REAR + 0.27, REAR + 0.31], y, y + 0.04, "zerfossUnit")),
  ...[-543.4, -540.8].flatMap((u) => [onGround([u - 1, u + 1], [REAR + 0.7, REAR + 2], 1.25, "signBlue"), b([u - 1.04, u + 1.04], [REAR + 0.65, REAR + 2.05], 1.35, 1.45, "iron")]),
  // cafe patio outside the door: low brick seat wall with a pale cap, open at the end by the corner
  b([-536.9, -520.8], [-109.5, -105.2], -0.8, WALK, "patio"), b([-520.8, -520.3], [-109.5, -105.6], -0.8, WALK - 0.16, "rowConcrete"),
  ...([[[-536.9, -520.8], [-109.85, -109.5]], [[-537.25, -536.9], [-109.85, -106.6]], [[-521.15, -520.8], [-109.5, -108.2]]] as [Pt, Pt][]).flatMap(([u, w]) => [
    b(u, w, -0.8, WALK + 0.4, "brick"), b([u[0] - 0.05, u[1] + 0.05], [w[0] - 0.05, w[1] + 0.05], WALK + 0.4, WALK + 0.48, pale)]),
  // kerbed island for the tree at the end of the patio
  onGround([-519.6, -517.2], [-110.2, -107.8], 0.16, "rowConcrete"), onGround([-519.4, -517.4], [-110, -108], 0.2, "mulch"),
  // low concrete seat walls between the lane and the 25th Avenue hedge, open at the crosswalk
  ...([[-111.8, -106.3], [-103.2, -95.2], [-92.2, -78]] as Pt[]).flatMap((w) => kerb([-512.1, -511.3], w, 0.48, pale, { sit: { face: "-u", height: 0.48 } })),
  // corner sign: a dark slab on a pale plinth, and a low stone wall at the kerb
  onGround([-516, -512.4], [-119.4, -118.4], 0.3, pale, { turn: 56 }), onGround([-515.8, -512.6], [-119.15, -118.65], 1.75, "stadiumCharcoal", { turn: 56 }),
  onGround([-513.3, -510.7], [-121.75, -121.35], 0.45, "limestone", { turn: 52, sit: { face: "+w", height: 0.45 } }),
  // lot lamps: a slim grey pole under a flat disc
  ...[-524.5, -553, -586, -606, -631].flatMap((u) => [onGround([u - 0.08, u + 0.08], [-122.3, -122.14], 6.2, "zerfossUnit"), ...[0, 30, 60].map((turn) => onGround([u - 0.45, u + 0.45], [-122.67, -121.77], 0.08, "zerfossUnit", { rise: 6.2, turn }))]),
  // lot kerbs and planted islands
  ...kerb([-645, -580.6], [-121.5, -121.25], 0.17, "rowConcrete"), ...kerb([-564.4, -518.7], [-121.5, -121.25], 0.17, "rowConcrete"),
  ...([[[-574.8, -570.2], [-110.6, -106]], [[-594.6, -592.6], [-110.6, -106]], [[-613.6, -611.6], [-121.2, -115.6]]] as [Pt, Pt][]).flatMap(([u, w]) => [
    onGround(u, w, 0.16, "rowConcrete"), onGround([u[0] + 0.2, u[1] - 0.2], [w[0] + 0.2, w[1] - 0.2], 0.2, "mulch")]),
];

// Ground: asphalt lot, bays square to the shops on both sides of the drive, hatched accessible aisle, crosswalk to the 25th Avenue walk.
const line = (u: number, w0: number, w1: number, half = 0.06): GroundPaint => ({ tone: "recLine", layer: 2, points: [[u - half, w0], [u + half, w0], [u + half, w1], [u - half, w1]] });
export const STALL = { pitch: 2.75, shop: [-110.8, -105.8] as Pt, street: [-121, -116] as Pt };
const shopRows: Pt[] = [[-561, -538.9], [-592.4, -575], [-636.4, -606.1]], streetRows: Pt[] = [[-611.4, -581.1], [-563.9, -519.8], [-641, -613.7]];
const rearRow = steps(-549.6, -530, STALL.pitch);
/** Middles of the marked bays, for the parked cars: grid point and whether the bonnet points at the shops. */
export const STALLS: { u: number; w: number; shops: boolean }[] = [
  ...shopRows.flatMap(([a, c]) => steps(a, c - STALL.pitch, STALL.pitch).map((u) => ({ u: u + STALL.pitch / 2, w: -108.4, shops: true }))),
  ...streetRows.flatMap(([a, c]) => steps(a, c - STALL.pitch, STALL.pitch).map((u) => ({ u: u + STALL.pitch / 2, w: -118.5, shops: false }))),
  ...rearRow.slice(1).map((u) => ({ u: u - STALL.pitch / 2, w: -65.2, shops: true })),
];
const lot: GroundPaint[] = [
  { tone: "lotAsphalt", layer: 0, paved: true, points: [[-645, -105.4], [-516.9, -105.4], [-516.9, -103.8], [-512.2, -103.8], [-512.2, -111.9], [-513.4, -115], [-516.2, -118.8], [-518.6, -121.3], [-645, -121.3], [-648, -113]] },
  ...shopRows.flatMap(([a, c]) => steps(a, c, STALL.pitch).map((u) => line(u, ...STALL.shop))), ...streetRows.flatMap(([a, c]) => steps(a, c, STALL.pitch).map((u) => line(u, ...STALL.street))),
  line(-564.2, ...STALL.shop), line(-566.4, ...STALL.shop), line(-569.6, ...STALL.shop),
  ...steps(0, 4, 1).map((i): GroundPaint => ({ tone: "recLine", layer: 2, points: [[-566.4, -110.4 + i], [-566.4, -110.65 + i], [-564.2, -109.85 + i], [-564.2, -109.6 + i]] })),
  ...steps(0, 5, 1).map((i) => line(-596.2 - i * 1.5, -110.8, -106, 0.3)), // crossing in front of the 25 bay
  ...steps(0, 4, 1).map((i) => line(-515.7 + i * 0.85, -106.2, -103.9, 0.22)),
];
// Service alley and the few bays behind the shop. It stops short of the Sigma Alpha Epsilon lot, which starts about w -60.
const rear: GroundPaint[] = [
  { tone: "lotAsphalt", layer: 0, paved: true, points: [[-555.3, -73.1], [-513.6, -73.1], [-513.6, -67.6], [-521, -67.6], [-521, -62.5], [-552, -62.5], [-552, -55], [-620, -55], [-620, -64.6], [-555.3, -64.6]] },
  ...rearRow.map((u) => line(u, -67.6, -62.8)),
];
// The drive round the restaurant's planted corner to the canopy (outline shared with the lot's west end).
const westDrive: GroundPaint = { tone: "lotAsphalt", layer: 0, paved: true, points: [[-645, -105.4], [-648, -113], [-651.8, -110.4], [-664.9, -87.8], [-655.5, -81], [-651.5, -79], [-645.2, -74], [-643.4, -76.4], [-646.1, -80.5], [-651.7, -86.6], [-649.1, -92.4], [-647.7, -98.6], [-645, -103.6]] };
const WEST_END_BED: Pt[][] = [[[-645, -121.5], [-580.4, -121.5], [-579.6, -124.8], [-645, -124.8]], [[-564.6, -121.5], [-518.8, -121.5], [-516.4, -124.8], [-565.4, -124.8]]];
const hedge = [...steps(-115.6, -106.6, 1.05), ...steps(-102.8, -78.4, 1.05)];
const cafe: Pt[] = [[-534.6, -107.6], [-531.4, -107.8], [-528, -107.6], [-524.6, -107.8]];
const cafeKit = (at: Pt[], out: number, table: "silver" | "dark", chair: "tub" | "chair"): GardenItem[] => at.flatMap(([u, w], i): GardenItem[] => [
  ...(table === "dark" ? [{ kind: "table" as const, u, w, tone: "dark" as const }] : []), ...([[u - 0.85, w, 0], [u + 0.85, w, 180], ...(i % 2 ? [[u, w - 0.85 * out, 90 * out]] : [])] as [number, number, number][])
    .map(([a, c, facing]): GardenItem => chair === "tub" ? { kind: "tub", u: a, w: c, facing } : { kind: "chair", tone: "cafe", u: a, w: c, facing }),
]);

export const BOOKSTORE: Override = {
  family: "F9", recipe: "vanderbilt-bookstore", levels: 2, floorHeight: 5.4, wall: "concrete", trim: "glass", roof: "flat", parapet: false,
  parts: ["P30", "P31", "P32"], confidence: "medium", needsPhoto: false,
  massing: {
    grid: G, baseH: 0, volumes: store, slabs: storeSlabs, modeledWindows: true,
    featureWindows: [...shop.windows, ...[-98.1, -94.9].map((w) => pane(F, W1 - 0.9, w, "+a", WALK + 0.45, 2.9, 2.6, { columns: 2, trimTone: frameTone, trim: 0.09, glazing: "pane", depth: 0.24, transomFraction: 0.78 }))],
    wallBands: [{ path: [[W0, BAND], [W1 - 0.3, BAND], [W1 - 0.3, SIDE]], y: [SILL], h: HEAD - SILL, glass: "dark", frame: "iron", pitch: MODULE / 3 }],
    signs: [
      letters(F, -536.5, BAND - 0.16, "-b", SILL + 0.62, 22.6, 1.95, "VANDERBILT BOOKSTORE", { fg: "#f3f4f2", fontScale: 1.25 }),
      // over the door: gold V and two lines of dark letters (May 2026 photo)
      veeSign({ u: DOOR_U + 1.5, w: SHOP - 0.08, y0: 3.8, height: 0.7, axis: "w", flip: true }),
      letters(F, DOOR_U - 0.45, SHOP - 0.08, "-b", 3.79, 3.6, 0.72, "VANDERBILT\nBOOKSTORE", { fg: "#3b3a3d" }),
      // small marks high on both street walls
      veeSign({ u: -526, w: UPPER - 0.08, y0: 9.35, height: 1.05, axis: "w", flip: true }), letters(F, -528.9, UPPER - 0.08, "-b", 9.35, 4.2, 1.05, "VANDERBILT\nBOOKSTORE", { fg: "#2c2c2f" }),
      veeSign({ u: W1 + 0.26, w: -81.5, y0: 9.9, height: 1, axis: "u" }), letters(F, W1 + 0.26, -84.4, "+a", 9.9, 4.2, 1, "VANDERBILT\nBOOKSTORE", { fg: "#2c2c2f" }),
      letters(F, W1 + 0.14, -89.9, "+a", 3.4, 2.3, 3.6, "GO\nDORES", { bg: "#dfe3e6", fg: "#1a1a1c", border: "#8b8f94" }),
      letters(F, -513.98, -119.03, "-b", 0.75, 2.9, 0.9, "2525\nWEST END", { turn: 56, fg: "#e9e4d6" }),
    ],
    doors: [...shop.doors, { name: "Vanderbilt Bookstore", u: W1 + 0.08, w: -83.4, axis: "u", y: 0.18, width: 1.9, height: 2.5, storefront: "double" }],
    tubes: cafe.flatMap(([u, w]): Tube[] => [{ from: [u, w, WALK + 0.7], to: [u, w, WALK + 0.74], radius: 0.5, tone: frameTone }, { from: [u, w, WALK], to: [u, w, WALK + 0.7], radius: 0.035, tone: frameTone }, { from: [u, w, WALK], to: [u, w, WALK + 0.03], radius: 0.28, tone: frameTone }]),
    beams: [ // white winged canopy over the 25th Avenue door
      { from: [W1, -83.4, 3.25], to: [W1 + 3.1, -83.4, 3.95], width: 3.4, depth: 0.16, tone: "stadiumWhite" },
      ...[-84.8, -82].map((w): FittedBeam => ({ from: [W1 + 0.1, w, 4.7], to: [W1 + 2.5, w, 3.9], width: 0.06, depth: 0.06, tone: "zerfossUnit" })),
    ],
    pavements: [
      { tone: "patio", points: [[W1, -103.6], [-516, -103.6], [-514.6, REAR], [W1, REAR]] },
      { tone: "patio", points: [[-512.2, -106.1], [-508, -106.1], [-508.1, -103.5], [-512.2, -103.5]] },
      { tone: "redBrick", points: [[-514.8, -122.4], [-511.6, -121.6], [-510.4, -119.6], [-510.1, -117], [-512.9, -115.7], [-516.2, -119.8]] },
      ...WEST_END_BED.map((points): Pavement => ({ tone: "mulch", points })),
      { tone: "mulch", points: [[-511.2, -116.2], [-509.5, -117.6], [-508.2, -115], [-508.2, -106.2], [-511.2, -106.2]] },
      { tone: "mulch", points: [[-511.2, -103.3], [-508.3, -103.3], [-509.1, -78], [-511.2, -78]] },
    ],
    groundPaint: [...lot, westDrive, ...rear],
    gardenKit: [...cafeKit(cafe, 1, "silver", "tub"), { kind: "bin", u: -538, w: -104.6 }, { kind: "bin", u: -542.8, w: -101.2 }, ...[-512.7, -510.5].map((u): GardenItem => ({ kind: "bollard", height: 0.95, u, w: -106.5, facing: 0 }))],
    plants: [
      { kind: "liriope", points: WEST_END_BED[1]!, seed: 44, density: 0.8 }, { kind: "liriope", points: WEST_END_BED[0]!, seed: 45, density: 0.8 },
    ],
    shrubs: [
      ...hedge.map((w, i) => ({ u: -510 + (i % 3) * 0.08, w, size: [1.25, 0.8, 1.25] as [number, number, number] })),
      ...[[-572.5, -107.4], [-572.5, -109.2], [-593.6, -108.4], [-612.6, -117], [-612.6, -119.6], [-513.2, -116.8], [-511.5, -118.2]].map(([u, w]) => ({ u: u!, w: w!, size: [1.3, 0.75, 1.3] as [number, number, number] })),
      ...[...steps(-643, -582, 3.4), ...steps(-562.5, -520, 3.4)].map((u, i) => ({ u, w: -123 + (i % 2) * 0.6, size: [1.2, 0.6, 1.2] as [number, number, number] })),
    ],
  },
};

// ------------------------------------------------------------------------------------------------------------------- the tower
const DY = 0.09; // the tower's base is this much lower, so everything shared with the bookstore is lifted by it
const T0 = -621.3, T1 = -555.6, TN = -97.9, TS = -65, PODIUM = 11.4, ROOF = 56.3, FLOORS = 13, FH = (ROOF - PODIUM) / FLOORS;
const FACE = -102.3, OFFICE = -101.4, brick: SlabTone = "garlandPanel"; // podium front west of the arcade, the pale office bay above it
type Side = "n" | "e" | "s" | "w";
/** Terracotta grid on one face: glass rows between spandrels, piers edged with pale lines, and a slim bar in each window. */
function plaid(side: Side, from: number, to: number, bays: number, y0: number, floors: number, plane: number): Slab[] {
  const out = side === "n" || side === "w" ? -1 : 1, across = side === "n" || side === "s";
  const at = (a: Pt, y: Pt, d: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab => {
    const depth: Pt = out < 0 ? [plane - d, plane + 0.1] : [plane - 0.1, plane + d];
    return across ? b(a, depth, y[0], y[1], tone, extra) : b(depth, a, y[0], y[1], tone, extra);
  };
  const top = y0 + floors * FH, pitch = (to - from) / bays, sill = 1.15, head = 3.2;
  const face = { n: "-w", s: "+w", e: "+u", w: "-u" } as const;
  const lines = steps(0, floors - 1, 1).flatMap((i) => [y0 + i * FH + sill, y0 + i * FH + head]);
  return [
    ...steps(0, floors - 1, 1).map((i) => at([from, to], [y0 + i * FH + sill, y0 + i * FH + head], 0.03, "garlandCurtainDark", { only: face[side], mirror: { clear: 0.96 } })),
    ...steps(0, bays, 1).flatMap((i) => {
      const c = from + i * pitch, l = Math.max(from, c - 0.36), r = Math.min(to, c + 0.36);
      return [at([l, r], [y0, top], 0.24, brick), at([Math.max(from, l - 0.12), Math.min(to, r + 0.12)], [y0, top], 0.13, pale)];
    }),
    ...steps(0, bays - 1, 1).map((i) => at([from + (i + 0.5) * pitch - 0.04, from + (i + 0.5) * pitch + 0.04], [y0 + sill, top], 0.06, frameTone)),
    ...steps(0, floors - 1, 1).map((i) => at([from, to], [y0 + i * FH + (i ? head - FH : 0), y0 + i * FH + sill], 0.09, brick)), at([from, to], [top - FH + head, top], 0.09, brick),
    ...lines.map((y) => at([from, to], [y - 0.06, y + 0.06], 0.15, pale)),
  ];
}
/** Pale office floors: ribbon windows between moulded spandrels, with a dark joint at every column. */
function ribbon(path: [Pt, Pt], y0: number, floors: number, ledge: (y: number) => Slab[]): { band: WallBand; slabs: Slab[] } {
  return { band: { path, y: steps(0, floors - 1, 1).map((i) => y0 + i * FH + 1.2), h: 2.05, glass: "teal", frame: "silver", pitch: MODULE / 4 }, slabs: steps(0, floors - 1, 1).flatMap((i) => [...ledge(y0 + i * FH + 1.08), ...ledge(y0 + i * FH + 3.25)]) };
}
const OFFICE_FLOORS = 11, OFFICE_Y = PODIUM + 1, OFFICE_TOP = PODIUM + 11 * FH + 0.6, OW = -616.9, OE = -559.5;
const officeN = ribbon([[OW, OFFICE], [OE, OFFICE]], OFFICE_Y - 0.6, OFFICE_FLOORS, (y) => [b([OW - 0.1, OE + 0.1], [OFFICE - 0.22, OFFICE + 0.1], y, y + 0.14, "stadiumWhite")]);
const officeS = ribbon([[-561, TS], [-616.4, TS]], PODIUM, OFFICE_FLOORS, (y) => [b([-616.4, -561], [TS - 0.1, TS + 0.2], y, y + 0.14, "stadiumWhite")]);
const officeW = ribbon([[T0, -66.4], [T0, -76]], PODIUM, FLOORS, (y) => [b([T0 - 0.22, T0 + 0.1], [-76, -66.4], y, y + 0.14, "stadiumWhite")]);

// Two storey restaurant with a curved end (outline from the roof edge in the straight down view), clockwise from the tower's west wall.
const CURVE: Pt[] = [[-621.3, -75.2], [-626.7, -75.7], [-630.7, -77.3], [-634.2, -79.9], [-637, -83.6], [-638.7, -88.2], [-639, -93.4], [-638.2, -98], [-636.4, -102.2]];
/** Two extra points in every span, on a smooth curve through the given ones. */
const smooth = (p: readonly Pt[]): Pt[] => p.slice(1).reduce<Pt[]>((out, q, i) => {
  const o = p[i]!, before = p[Math.max(0, i - 1)]!, after = p[Math.min(p.length - 1, i + 2)]!;
  const at = (t: number, k: 0 | 1): number => 0.5 * (2 * o[k] + (q[k] - before[k]) * t + (2 * before[k] - 5 * o[k] + 4 * q[k] - after[k]) * t * t + (3 * o[k] - before[k] - 3 * q[k] + after[k]) * t ** 3);
  return [...out, [at(1 / 3, 0), at(1 / 3, 1)], [at(2 / 3, 0), at(2 / 3, 1)], q];
}, [p[0]!]);
const rim = smooth(CURVE), FRONT_WEST: Pt = [-617.4, -102.2], round: Pt[] = [...rim, FRONT_WEST], HALL = 10.2;
const heading = (p: Pt, q: Pt): number => Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
/** Ring of boxes on the outline, standing d proud of it. */
const ring = (points: readonly Pt[], d: number, y0: number, y1: number, tone: SlabTone): Slab[] => points.slice(1).map((q, i) => {
  const p = points[i]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), nu = (q[1] - p[1]) / l, nw = -(q[0] - p[0]) / l; // outward is on the left of the walk
  const c: Pt = [(p[0] + q[0]) / 2 + nu * (d / 2 - 0.1), (p[1] + q[1]) / 2 + nw * (d / 2 - 0.1)], half = d / 2 + 0.1;
  return { u: [c[0] - l / 2 - d * 0.1, c[0] + l / 2 + d * 0.1], w: [c[1] - half, c[1] + half], turn: heading(p, q), y0, h: y1 - y0, tone };
});
const pier = (i: number, wide: number, y1: number): Slab => { const p = rim[i - 1]!, q = rim[i + 1]!, [u, w] = rim[i]!; return { u: [u - wide / 2, u + wide / 2], w: [w - 0.55, w + 0.55], turn: heading(p, q), y0: -0.4, h: y1 + 0.4, tone: "limestone", ashlar: true }; };
/** Points d outside the curve. */
const outside = (d: number, from = 0, to = rim.length - 1): Pt[] => rim.slice(from, to + 1).map((_, k): Pt => {
  const i = k + from, p = rim[Math.max(0, i - 1)]!, q = rim[Math.min(rim.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [rim[i]![0] + (q[1] - p[1]) / l * d, rim[i]![1] - (q[0] - p[0]) / l * d];
});

const tower: Volume[] = [
  prism([[T0, TN], [T1, TN], [T1, TS], [T0, TS]], PODIUM, ROOF, { solidWall: "garlandPanel", roofColor: "we2525Roof" }),
  prism([[OW, OFFICE], [OE, OFFICE], [OE, TN], [OW, TN]], PODIUM, OFFICE_TOP, { solidWall: "shopPale", roofColor: "membrane" }),
  prism([[T0, TN], [T1, TN], [T1, TS], [T0, TS]], -0.4, PODIUM, { solidWall: "shopPale", roofColor: "membrane" }),
  // canopy part of the front: cream shops, glass band and wall above, as at the bookstore
  prism([[EAVES, SHOP], [W0, SHOP], [W0, TN], [EAVES, TN]], -0.3, SOFFIT + DY + 0.3, { solidWall: "shopCream", roofColor: "slate" }),
  prism([[EAVES, BAND], [W0, BAND], [W0, TN], [EAVES, TN]], SOFFIT + DY, HEAD + DY, { solidWall: "shopPale", roofColor: "slate" }),
  prism([[EAVES, UPPER], [W0, UPPER], [W0, TN], [EAVES, TN]], HEAD + DY, TOP + DY, { solidWall: "shopPale", roofColor: "slate" }),
  // tall bays west of it, the 25 bay standing forward
  prism([[-617.4, FACE], [EAVES, FACE], [EAVES, TN], [-617.4, TN]], -0.4, TOP + DY, { solidWall: "shopPale", roofColor: "slate" }),
  prism([[-610.7, -103.7], [-602.8, -103.7], [-602.8, FACE], [-610.7, FACE]], -0.4, TOP + DY + 0.4, { solidWall: "shopPale", roofColor: "slate" }),
  prism([...rim, FRONT_WEST, [T0 + 3.9, -97.9], [T0 + 0.5, -97.9], [T0 + 0.5, -75.2]], -0.4, HALL, { solidWall: "shopPale", roofColor: "slate" }),
  // roof plant
  prism([[-605, -88], [-576, -88], [-576, -77], [-605, -77]], ROOF, 61.6, { solidWall: "shopPale", roofColor: "we2525Roof" }),
  prism([[-576, -88], [-564, -88], [-564, -77], [-576, -77]], ROOF, 60.6, { solidWall: "shopPale", roofColor: "stadiumCharcoal" }),
];
const SHOPS = 4, SHOP_BAY = (W0 - 0.78 - EAVES) / SHOPS, // the last cream pilaster stands beside the bookstore's first
   TENANTS = ["Barber", "2525 West End shops", "McAlister's Deli", "2525 West End shops"];
const cream = join(TENANTS.map((name, i) => shopBay(EAVES + i * SHOP_BAY, EAVES + (i + 1) * SHOP_BAY, SHOP, WALK + DY, "shopCream", false, name)));
const coffee = shopBay(-602.2, -590.6, FACE, WALK + DY, "shopCream", false, "Starbucks"), optical = shopBay(-617, -611.1, FACE, WALK + DY, "shopCream", false, "Image Optical");
const PERGOLA = { u: [-643.4, -621.6] as Pt, w: [-74, -66.3] as Pt, y: 4.6 };
const glassy = { trimTone: frameTone, trim: 0.1, glazing: "pane", depth: 0.1 } as const;
const towerSlabs: Slab[] = [
  ...plaid("e", TN, TS, 12, PODIUM, FLOORS, T1), ...plaid("w", TN, -76, 8, PODIUM, FLOORS, T0), ...plaid("w", -66.4, TS, 1, PODIUM, FLOORS, T0),
  ...plaid("n", T0, OW, 2, PODIUM, OFFICE_FLOORS, TN), ...plaid("n", OE, T1, 2, PODIUM, OFFICE_FLOORS, TN), ...plaid("n", T0, T1, 24, PODIUM + 11 * FH, 2, TN),
  ...plaid("s", T0, -616.4, 2, PODIUM, OFFICE_FLOORS, TS), ...plaid("s", -561, T1, 2, PODIUM, OFFICE_FLOORS, TS), ...plaid("s", T0, T1, 24, PODIUM + 11 * FH, 2, TS),
  ...officeN.slabs, ...officeS.slabs, ...officeW.slabs,
  ...steps(0, 7, 1).map((i) => OW + i * (OE - OW) / 7).map((u) => b([u - 0.05, u + 0.05], [OFFICE - 0.26, OFFICE + 0.1], OFFICE_Y, OFFICE_TOP, "stadiumCharcoal")),
  // the pale bay wraps its two short sides, and stands on the podium with a moulded foot
  b([OW - 0.15, OE + 0.15], [OFFICE - 0.3, TN], OFFICE_TOP - 0.2, OFFICE_TOP + 0.35, "stadiumWhite"), b([OW - 0.12, OE + 0.12], [OFFICE - 0.25, TN], PODIUM, PODIUM + 0.5, "stadiumWhite"),
  ...([[TN - 0.35, TN + 0.25], [TS - 0.25, TS + 0.35]] as Pt[]).map((w) => b([T0 - 0.35, T1 + 0.35], w, ROOF - 0.4, ROOF + 0.55, brick)), ...([[T0 - 0.35, T0 + 0.25], [T1 - 0.25, T1 + 0.35]] as Pt[]).map((u) => b(u, [TN, TS], ROOF - 0.4, ROOF + 0.55, brick)),
  // service side of the podium: precast piers and bands, two shutters, a steel door and louvres (not seen from the ground, estimated)
  ...steps(0, 8, 1).map((i) => T0 + 0.45 + i * (T1 - T0 - 0.9) / 8).map((u) => b([u - 0.45, u + 0.45], [TS - 0.1, TS + 0.35], -0.6, PODIUM, "rowConcrete")),
  ...[[-0.6, 0.6], [5, 5.6], [PODIUM - 0.8, PODIUM + 0.3]].map(([y0, y1]) => b([T0, T1], [TS - 0.1, TS + 0.25], y0!, y1!, "rowConcrete")), b([T1 - 0.1, T1 + 0.25], [REAR, TS], PODIUM - 0.8, PODIUM + 0.3, "rowConcrete"),
  ...steps(0, 7, 1).map((i) => T0 + 0.45 + (i + 0.5) * (T1 - T0 - 0.9) / 8).flatMap((u, i) => [
    ...steps(6.2, 9.8, 0.4).map((y) => b([u - 2.6, u + 2.6], [TS - 0.05, TS + 0.1], y, y + 0.2, "zerfossUnit")),
    ...(i === 3 || i === 4 ? steps(0.6, 4, 0.34).map((y) => b([u - 2.2, u + 2.2], [TS - 0.05, TS + 0.08], y, y + 0.31, frameTone)) : []),
    ...(i === 6 ? [b([u - 0.6, u + 0.6], [TS - 0.05, TS + 0.1], 0.6, 2.8, "zerfossUnit"), b([u - 0.9, u + 0.9], [TS, TS + 1], 3, 3.1, frameTone)] : []),
  ]),
  // street front
  ...canopy(EAVES, W0, DY, steps(1, SHOPS - 1, 1).map((i) => EAVES + i * SHOP_BAY)), ...cream.slabs, ...coffee.slabs, ...optical.slabs, b([EAVES, W0], [UPPER - 0.15, UPPER + 0.35], TOP + DY - 0.1, TOP + DY + 0.3, "stadiumWhite"),
  b([-642, EAVES], [-105.2, FACE + 0.2], -0.8, WALK + DY, "patio"), b([-642, EAVES], [-105.6, -105.2], -0.8, WALK + DY - 0.14, "rowConcrete"),
  ...[EAVES, -602.6, -610.9, -617.4].map((u) => b([u - 0.45, u + 0.45], [FACE - 0.6, FACE + 0.1], -0.4, TOP + DY + 0.2, pale)),
  ...([[-602.2, EAVES - 0.45], [-617, -611.3]] as Pt[]).flatMap((u) => [b(u, [FACE - 0.4, FACE + 0.1], 4.5, 4.8, "stadiumWhite"), b(u, [FACE - 0.3, FACE + 0.1], 4.8, 5.7, "stadiumCharcoal"), b(u, [FACE - 0.4, FACE + 0.1], 5.7, 5.95, "stadiumWhite")]),
  b([-617.6, EAVES + 0.4], [FACE - 0.35, FACE + 0.35], TOP + DY - 0.1, TOP + DY + 0.3, "stadiumWhite"), b([-610.9, -602.6], [-103.95, -103.4], TOP + DY + 0.3, TOP + DY + 0.7, "stadiumWhite"),
  // the 25 bay is glass from the walk to the top
  ...glazed([-610.4, -603.1], -103.7, 3.35, 11, 4, [5.2, 7.1, 9]), ...glazed([-610.4, -608.15], -103.7, WALK + DY, 3.3, 1), ...glazed([-605.35, -603.1], -103.7, WALK + DY, 3.3, 1),
  // restaurant: dark glass, a terracotta band, white ledges and rough stone piers
  ...ring(rim, 0.12, -0.4, 0.62, "limestone"), ...ring(rim, 0.3, 3.2, 3.45, "stadiumWhite"), ...ring(rim, 0.16, 3.45, 4.85, brick), ...ring(round, 0.34, 4.85, 5.2, "stadiumWhite"),
  ...ring(round, 0.2, 5.42, 5.52, "stadiumWhite"), ...ring(round, 0.24, 8.5, 8.75, "stadiumWhite"), ...ring(round, 0.3, HALL - 0.15, HALL + 0.25, "stadiumWhite"),
  ...ring([rim[rim.length - 1]!, FRONT_WEST], 0.12, 3.35, 4.85, "stadiumCharcoal"), ...[4, 13, 21].map((i) => pier(i, 1.5, 4.9)),
  b([-628.2, -626.8], [-102.75, -101.8], -0.4, 4.9, "limestone", { ashlar: true }), b([-637, -635.8], [-102.8, -101.6], -0.4, 4.9, "limestone", { ashlar: true }),
  ...[[-626.6, -90.6], [-626.6, -84.6]].map(([u, w]) => b([u! - 2.4, u! + 2.4], [w! - 1.8, w! + 1.8], HALL, HALL + 1.7, "zerfossUnit")),
  // slatted canopy over the west door and drop off
  ...[PERGOLA.w[0], -70.1, PERGOLA.w[1]].map((w) => b(PERGOLA.u, [w - 0.12, w + 0.12], PERGOLA.y - 0.35, PERGOLA.y, "stadiumWhite")),
  ...steps(PERGOLA.u[0] + 0.2, PERGOLA.u[1], 0.62).map((u) => b([u - 0.06, u + 0.06], [PERGOLA.w[0] - 0.5, PERGOLA.w[1] + 0.5], PERGOLA.y, PERGOLA.y + 0.2, "stadiumWhite")),
  b([-632, -621.4], [-70.1, -66.3], PERGOLA.y + 0.22, PERGOLA.y + 0.27, "garlandCurtain"),
  ...[-641.6, -634.8, -628].map((u) => onGround([u - 0.4, u + 0.4], [-66.7, -65.9], 0.75, "rowConcrete")),
];
const UMBRELLAS: Pt[] = [[-641.2, -96.6], [-641.9, -93.4], [-641.9, -90.1], [-641.2, -86.9], [-639.9, -83.7], [-637.8, -80.9], [-635.1, -78.4], [-631.8, -75.7]];
const fan = (u: number, w: number): Tube[] => [{ from: [u, w, 60.6], to: [u, w, 61.7], radius: 2.2, tone: "zerfossUnit", mouth: "iron" }];
export const WEST_END_2525: Massing = {
  grid: G, baseH: 0, volumes: tower, slabs: towerSlabs, modeledWindows: true,
  wallBands: [
    officeN.band, officeS.band, officeW.band,
    { path: [[EAVES, BAND], [W0, BAND]], y: [SILL + DY], h: HEAD - SILL, glass: "dark", frame: "iron", pitch: MODULE / 3 },
    { path: rim, y: [0.62], h: 2.58, glass: "dark", frame: "silver", pitch: 1.7 }, { path: round, y: [5.52], h: 2.98, glass: "dark", frame: "silver", pitch: 1.7 },
    { path: [rim[rim.length - 1]!, FRONT_WEST], y: [WALK + DY + 0.5], h: 2.6, glass: "dark", frame: "silver", pitch: 1.6 },
  ],
  featureWindows: [
    ...cream.windows, ...coffee.windows, ...optical.windows,
    pane(F, -596.3, FACE, "-b", 6.05, 11.2, 4.5, { columns: 6, ...glassy, transomFraction: 0.7 }), pane(F, -614.1, FACE, "-b", 6.05, 5.4, 4.5, { columns: 3, ...glassy, transomFraction: 0.7 }),
    pane(F, T0, -70.9, "-a", 5.6, 8.6, 5.2, { columns: 5, ...glassy, transomFraction: 0.5 }), ...[-74, -67.8].map((w) => pane(F, T0, w, "-a", 0.9, 2.6, 3, { columns: 2, ...glassy })),
  ],
  signs: [
    letters(F, -606.75, -103.88, "-b", 3.9, 7, 6.2, "25", { fg: "#dbe4ea", fontScale: 1.2 }),
    letters(F, -596.3, FACE - 0.34, "-b", 4.88, 8, 0.72, "STARBUCKS COFFEE"), letters(F, -614.1, FACE - 0.34, "-b", 4.88, 5, 0.72, "image optical"),
    letters(F, -614.1, FACE - 0.2, "-b", 9.5, 4.8, 1.1, "Fleming's", { fg: "#d6323a" }), letters(F, -622.4, -102.42, "-b", 3.5, 6.4, 1.2, "P.F. CHANG'S", { fg: "#f0e2c4" }),
    letters(F, EAVES + 2.5 * SHOP_BAY, SHOP - 0.08, "-b", 3.86, 4, 0.62, "McALISTER'S DELI", { fg: "#1f4a3c" }),
    (() => { const [p, q] = [outside(0.3, 22, 22)[0]!, heading(rim[21]!, rim[23]!)]; return { u: p[0], w: p[1], turn: q, axis: "w", flip: true, y0: 8.8, width: 5, height: 1.15, text: "Fleming's", bg: "transparent", fg: "#d6323a" } satisfies FittedSign; })(),
  ],
  doors: [
    ...cream.doors, ...coffee.doors, ...optical.doors,
    { name: "2525 West End", u: -606.75, w: -103.74, axis: "w", flip: true, y: WALK + DY, width: 2.6, height: 2.75, storefront: "double" },
    { name: "P.F. Chang's", u: -632, w: -102.32, axis: "w", flip: true, y: WALK + DY, width: 2.1, height: 2.6, storefront: "double" },
    { name: "2525 West End", u: T0 - 0.04, w: -70.9, axis: "u", flip: true, y: 0.32, width: 2.4, height: 2.75, storefront: "double" },
  ],
  tubes: [
    ...fan(-572.4, -83), ...fan(-567.6, -83),
    ...UMBRELLAS.flatMap(([u, w]): Tube[] => [{ from: [u, w, 0.1], to: [u, w, 2.9], radius: 0.035, tone: "iron" }, { from: [u, w, 2.2], to: [u, w, 2.85], radius: 1.4, endRadius: 0.05, tone: "cupRed" }]),
    ...[-641.6, -634.8, -628].map((u): Tube => ({ from: [u, -66.3, 0], to: [u, -66.3, PERGOLA.y - 0.3], radius: 0.14, tone: "stadiumWhite" })), ...[-641.6, -636].map((u): Tube => ({ from: [u, -73.6, 0], to: [u, -73.6, PERGOLA.y - 0.3], radius: 0.14, tone: "stadiumWhite" })),
  ],
  fences: [{ points: outside(4.4, 6, 22), height: 0.95, pitch: 0.4, tone: "iron" }],
  gardenKit: cafeKit(UMBRELLAS, 1, "dark", "chair"),
  pavements: [
    { tone: "paving", points: [...outside(6.3, 3, rim.length - 1), [-642.6, -105.2], [-617.4, -105.2], [-617.4, -99], [-621, -76]] },
    { tone: "paving", points: [[-645, -73.8], [-633.5, -74.6], [-621.3, -74.8], [-621.3, -63.6], [-645, -63.6]] },
    { tone: "mulch", points: [...outside(6.35, 12, 21), [-647.6, -98.6], [-649, -92.4], [-651.6, -86.6], [-646, -80.6]] },
  ],
  shrubs: [...outside(7.5, 13, 21), ...outside(9, 13, 18), ...outside(10.4, 13, 15)].map(([u, w]) => ({ u, w, size: [1.15, 0.7, 1.15] as [number, number, number] })), // clipped boxwoods between the walk and the lot
};
