// Behind Fifth + Broadway: where the brick lane ends it opens into two more walkways of shops, one up to Commerce Street and one east to 5th Avenue
// behind the food hall. Outlines from the map, the shape from Google Earth of October 2025: the long pale base of the office tower with its framed
// two storey entry by the corner and a garden on top, and the broad low hall beside it. Commerce Street lies four meters higher, and Google Earth
// shows a curved stair in the corner; here the walkway simply climbs. See docs/broadway.md for tenant sources.
import { box, row, type Door, type Lot, type Op, type Sign, type SignFont, type Tone, type Win } from "./kit";
import { drop } from "./slope";

export const HALL_ID = "way/1153297112", OFFICE_ID = "way/828131425";
/** Street coordinates of the two walkways, wall to wall: u, then w. */
export const ARCADE = { u: [-230.6, -215.1], w: [-91.5, -157] } as const, PASSAGE = { u: [-215.1, -134.6], w: [-92, -99] } as const;
/** The poured strip down the middle of each, as in the lane. */
export const ARCADE_STRIP = [-225.2, -220.9] as const, PASSAGE_STRIP = [-97.1, -93.9] as const;
export const OFFICE = { front: -99, top: 36.4, tower: { u: [-186, -137], w: [-108, -157.3], top: 91 }, garden: { u: [-213, -188], w: [-101, -155] } } as const;

type Shop = readonly [name: string, font: SignFont, bg: string, ink: string, tone: Tone];
interface Bay { windows: Win[]; doors: Door[]; ops: Op[]; signs: Sign[] }
/** One shop: piers, glass on both sides of its door, a flat canopy and its name over it. `y` is the ground in front of it. */
function shop([name, font, bg, ink, tone]: Shop, x: number, y: number, w: number, door = true): Bay {
  const half = w / 2, side = door ? (w - 3.1) / 2 : (w - 1.0) / 2, at = door ? 1.05 + side / 2 : 0.1 + side / 2, title = name.toLowerCase().replace(/(^|\s)(\w)/g, (q) => q.toUpperCase());
  return {
    windows: [-at, at].map((d): Win => ({ x: +(x + d).toFixed(2), y: y + 0.42, w: +side.toFixed(2), h: 3.0, cols: side > 2.6 ? 2 : 1, panes: "pane", frame: "iron", trim: 0.08 })),
    doors: door ? [{ x, y, w: 1.7, h: 2.6, name: title }] : [],
    ops: [...[-half + 0.2, half - 0.2].map((d) => box(x + d, y - 0.6, 0.4, 5.6, 0.26, tone)), box(x, y + 3.62, w, 1.34, 0.2, tone), box(x, y + 3.5, w - 0.5, 0.14, 1.35, "ink"), ...[-half + 0.7, half - 0.7].map((d) => box(x + d, y + 3.64, 0.07, 0.07, 1.3, "steel")),
      ...[-at, at].map((d) => box(x + d, y - 0.6, side + 0.2, 0.96, 0.12, "ink"))],
    signs: [{ x, y: y + 3.94, w: Math.min(w - 1.2, 1.6 + name.length * 0.36), h: 0.74, lines: [name], font, bg, ink, out: 0.24, neon: 0.9, px: 60 }],
  };
}
const joined = (bays: readonly Bay[]): Bay => ({ windows: bays.flatMap((b) => b.windows), doors: bays.flatMap((b) => b.doors), ops: bays.flatMap((b) => b.ops), signs: bays.flatMap((b) => b.signs) });
/** A row of shops up the slope, each standing on its own piece of ground. */
const upTheHill = (id: string, side: "left" | "right", shops: readonly Shop[], from: number, pitch: number): Bay => joined(shops.map((s, i) => { const x = from + (i + 0.5) * pitch; return shop(s, x, drop(id, x, side), pitch - 0.7); }));

// The Level 1 directory puts Nike opposite the turn toward Ariat. North of
// it the plan marks circulation, not the six separate storefronts formerly here.
const HALL_SHOPS: readonly Shop[] = [
  ["NIKE", "sans", "#17191b", "#ffffff", "ink"],
  ["NIKE", "sans", "#17191b", "#ffffff", "ink"],
  ["FIFTH + BROADWAY", "sans", "#202628", "#fff9e8", "steel"],
  ["Parking Access", "script", "#26282a", "#fffdf1", "ink"],
  ["FIFTH + BROADWAY", "sans", "#202628", "#fff9e8", "steel"],
  ["Commerce Street", "sans", "#202628", "#fff9e8", "ink"],
];
const LEFT_SHOPS: readonly Shop[] = [
  ["ARIAT", "slab", "#3b2416", "#ffe0a8", "wood"],
  ["FIFTH + BROADWAY", "sans", "#202628", "#fff9e8", "steel"],
  ["Commerce Street", "sans", "#202628", "#fff9e8", "ink"],
  ["501 COMMERCE", "sans", "#182630", "#ffffff", "ink"],
  ["LOBBY", "sans", "#182630", "#ffffff", "ink"],
];
const FRONT_SHOPS: readonly Shop[] = [
  ["FIFTH + BROADWAY", "sans", "#202628", "#fff9e8", "steel"],
  ["SHOPS", "sans", "#202628", "#fff9e8", "ink"],
  ["FIFTH + BROADWAY", "sans", "#202628", "#fff9e8", "steel"],
  ["DINING", "sans", "#202628", "#fff9e8", "ink"],
  ["SHAKE SHACK", "sans", "#19221d", "#c4ed91", "ink"],
  ["SHAKE SHACK", "sans", "#19221d", "#c4ed91", "ink"],
];

const plain = { x: 0, cols: 4, panes: "pane", frame: "iron", trim: 0.08 } as const;
/** Shop windows of the hall on Commerce Street: middle, and half the width of the awning. */
export const COMMERCE_AWNINGS: readonly (readonly [number, number])[] = [[-268, 4.4], [-253, 5.4], [-237, 4.6]];

// ---- the broad low hall west of the walkway
const HW = 86.4, hallSide = upTheHill(HALL_ID, "right", HALL_SHOPS, 0.8, 8.55), dock = (x: number): number => drop(HALL_ID, x);
// A single athletic storefront with two glazed bays. Keep the existing door
// approaches on the sloping arcade. The mural is an original color study.
hallSide.signs.splice(0, 2,
  { x: 9.35, y: 3.53, w: 16.8, h: 4.6, lines: ["Nike"], art: "athleticMural", bg: "#162638", ink: "#fff", out: .32, neon: .44, px: 19 });
const directoryX = 17.9, directoryY = drop(HALL_ID, directoryX, "right");
hallSide.signs.push({ x: directoryX, y: directoryY+.87, w: .94, h: 1.72,
  lines: ["5+B", "DIRECTORY", "↑  COMMERCE", "↓  BROADWAY"], sizes: [1.7,.73,.56,.56],
  inks: ["#ffffff", "#ffb962", "#cbf6fa", "#cbf6fa"], font: "sans", bg: "#123344", ink: "#ffffff", out: .55, neon: .88, px: 70 });
const hall: Lot = {
  id: HALL_ID, name: "Fifth + Broadway, west shops", side: "N", u: [-317, ARCADE.u[0]], front: -103, depth: 52.5, frontDepth: 26, height: 16.8, wall: "stone", cover: 0,
  outline: [[-317, -103], [ARCADE.u[0], -103], [ARCADE.u[0], -155.5], [-275.7, -155.5], [-275.7, -129], [-317, -129]],
  blocks: [{ x: [41.3, HW], back: [26, 52.5], top: 16.8, wall: "stone" }],
  windows: row(2, 38, 5, 9.4, 4.6, 2.6, { cols: 4, panes: "pane", frame: "iron", trim: 0.08 }),
  ops: [box(20.5, 0, 41, 3.4, 0.14, "concrete"), ...[4.2, 11.4, 29.6, 36.8].map((x) => box(x, dock(x), 5.2, 3.6, 0.2, "steel")), box(20.5, 7.6, 41, 0.4, 0.2, "steel"), box(20.5, 14.6, 41, 2.3, 0.7, "trimWhite")],
  doors: [{ x: 20.5, y: dock(20.5), w: 2.0, h: 2.6, name: "Loading dock" }],
  signs: [{ x: 20.5, y: dock(20.5) + 3.1, w: 5.6, h: 0.8, lines: ["DELIVERIES"], font: "tall", bg: "#22262a", ink: "#ffd35a", out: 0.16, neon: 0.5 }],
  flank: { at: "right", ...hallSide, windows: [...hallSide.windows, ...row(1, 52, 6, 10.2, 6.4, 3.2, { cols: 5, panes: "pane", frame: "iron", trim: 0.08 })],
    ops: [...hallSide.ops,
      box(directoryX, directoryY-.5, 1.06, 3.26, .51, "ink"),
      ...[.78,9.34,17.9,26.44,34.99,43.54,52.09].map(x =>
        box(x,drop(HALL_ID,x,"right")-.58,.48,9.94-drop(HALL_ID,x,"right"),.31,"ink")),
      ...[5.075,13.625].flatMap(x => [-2.45,2.45].flatMap(d => {
        const y = drop(HALL_ID,x,"right");
        return [box(x+d,y+1.04,2.53,.08,.18,"wood"),box(x+d,y+1.87,2.53,.08,.18,"wood"),
          ...[1.12,1.95].flatMap(h => [-.7,0,.7].flatMap((offset,i) => [
            box(x+d+offset,y+h,.48,.055,.23,"trimWhite"),
            box(x+d+offset-.07,y+h+.055,.3,.105,.21,i===1 ? "awningRed" : "ink"),
          ]))].map(op => op.k === "box" ? { ...op, ground: false } : op);
      })),
      ...Array.from({length: 6},(_,i)=>box(5.25+i*8.5,11.21,6.5,.1,.18,"ink")),

      ...[9.35, 26.45, 43.55].flatMap((x, i) => [
        box(x, 3.22+i*1.78, 17.04, .22, 1.62, "ink"),
        box(x, 3.44+i*1.78, 17.04, 5.94-i*1.78, .17, "steel"),
        ...Array.from({length: 17}, (_, j) => box(x-8+j,3.44+i*1.78,.065,5.94-i*1.78,.215,"ink")),
      ]),
      box(26.2, 9.4, 52.4, 0.3, 0.5, "steel"), box(26.2, 14.4, 52.4, 2.5, 0.9, "trimWhite"), ...Array.from({ length: 7 }, (_, i) => box(0.4 + i * 8.6, 9.7, 0.5, 4.7, 0.34, "stone"))] },
  extra: {
    windows: [...COMMERCE_AWNINGS.map(([u, half]) => ({ ...plain, y: 3.05 - (u + 253) * 0.024, w: half * 2 - 0.6, h: 2.6, u, at: -155.5, face: "N" as const })), ...[-268, -258, -248, -238].map((u) => ({ ...plain, y: 8.3, w: 7.4, h: 3.0, cols: 5, u, at: -155.5, face: "N" as const }))],
    doors: [[-261, "Commerce Street west entrance", 2.72], [-245, "Commerce Street east entrance", 2.3]].map(([u, name, y]) => ({ x: 0, y: y as number, w: 2.0, h: 2.7, name: name as string, u: u as number, at: -155.5, face: "N" as const })),
  },
};

// ---- the base of the office tower: shops on the passage and up the hill, offices over them, a garden on the roof
const OW = OFFICE_W(), portal = 16, officeSide = upTheHill(OFFICE_ID, "left", LEFT_SHOPS, 9.2, 9.6);
function OFFICE_W(): number { return -137 - ARCADE.u[1]; }
const pitch = (OW - 25) / FRONT_SHOPS.length, frontShops = joined(FRONT_SHOPS.map((s, i) => { const x = 24.6 + (i + 0.5) * pitch; return shop(s, x, drop(OFFICE_ID, x), pitch - 0.6); }));
/** The end of the base on 5th Avenue: shop windows that climb with the sidewalk, offices over them. */
const FIFTH_WINDOWS = [...[[-104.5, 0.35], [-113, 0.8], [-121.5, 1.35], [-134.5, 2.4], [-143, 3.05], [-151.5, 3.75]].map(([at, y]) => ({ ...plain, u: -137, at: at!, face: "E" as const, y: y!, w: at! < -140 ? 6.6 : 7, h: 2.9 })), ...[-104.5, -113, -121.5, -130, -138.5, -147].map((at) => ({ ...plain, u: -137, at, face: "E" as const, y: 8.6, w: 7.2, h: 3.6 }))];
const corner = shop(["ARIAT", "slab", "#3b2416", "#ffe0a8", "wood"], 3.9, drop(OFFICE_ID, 3.9), 6.6);
const office: Lot = {
  id: OFFICE_ID, name: "501 Commerce", side: "N", u: [ARCADE.u[1], -137], front: OFFICE.front, depth: 58.3, height: OFFICE.top, wall: "stone", cover: 1,
  blocks: [{ x: [OFFICE.tower.u[0] - ARCADE.u[1], OFFICE.tower.u[1] - ARCADE.u[1]], back: [OFFICE.front - OFFICE.tower.w[0], OFFICE.front - OFFICE.tower.w[1]], y0: OFFICE.top, top: OFFICE.tower.top, wall: "glass" }],
  windows: [...corner.windows, ...frontShops.windows, ...[-5.1, 5.1].map((d): Win => ({ x: portal + d, y: 0.5, w: 4.0, h: 3.9, cols: 2, panes: "pane", frame: "iron", trim: 0.08 })), ...row(portal - 7.4, portal + 7.4, 4, 5.1, 3.4, 5.2, { cols: 3, panes: "grid", frame: "iron", trim: 0.08 }), ...row(25, OW - 0.4, 10, 6.5, 4.6, 3.4, { cols: 4, panes: "pane", frame: "iron", trim: 0.07 }), ...row(0.6, 7.6, 1, 6.5, 5.6, 3.4, { cols: 4, panes: "pane", frame: "iron", trim: 0.07 }), ...row(0.6, OW - 0.6, 14, 11.6, 4.5, 2.4, { cols: 5, panes: "slim", frame: "iron", trim: 0.06 })],
  ops: [...corner.ops, ...frontShops.ops, box(OW / 2, 10.7, OW, 0.34, 0.24, "trimWhite"), box(OW / 2, 14.7, OW + 0.3, 1.8, 0.5, "trimCream"),
    // the framed entry, a sandy stone ring round two floors of glass
    ...[portal - 8.1, portal + 8.1].map((x) => box(x, 0, 0.9, 11.4, 0.95, "tan")), box(portal, 10.6, 17.1, 1.1, 0.95, "tan"), box(portal, 4.5, 15.2, 0.4, 0.8, "steel")],
  doors: [{ x: portal, w: 2.8, h: 3.2, y: drop(OFFICE_ID, portal), name: "501 Commerce lobby" }, ...corner.doors, ...frontShops.doors],
  signs: [...corner.signs, ...frontShops.signs, { x: portal, y: 9.2, w: 7.6, h: 0.9, lines: ["501 COMMERCE"], font: "sans", shape: "letters", bg: "transparent", ink: "#f4efe2", tube: "#ffe2b0", out: 0.9, neon: 1 }],
  flank: { at: "left", ...officeSide, windows: [...officeSide.windows, { x: 4.6, y: 0.7, w: 6.4, h: 3.0, cols: 3, panes: "pane", frame: "iron", trim: 0.08 }, ...row(0.8, 57.6, 8, 11.0, 5.2, 2.8, { cols: 4, panes: "pane", frame: "iron", trim: 0.07 })],
    ops: [...officeSide.ops, box(29, 10.3, 58, 0.3, 0.3, "trimWhite"), box(29, 14.7, 58, 1.8, 0.5, "trimCream"), box(4.6, 3.86, 7.6, 0.6, 0.24, "ink")] },
  extra: {
    windows: [...FIFTH_WINDOWS, ...Array.from({ length: 7 }, (_, i) => -208.5 + i * 10.9).filter((u) => Math.abs(u + 176) > 3).flatMap((u) => [4.5, 11.2].map((y) => ({ x: 0, y, w: 7.6, h: y > 9 ? 2.8 : 4.6, cols: 4, panes: "pane" as const, frame: "iron" as const, trim: 0.08, u, at: -157.3, face: "N" as const })))],
    doors: [{ u: -137, at: -128, face: "E", x: 0, w: 2.0, h: 2.7, y: 1.24, name: "Shake Shack" }, { u: -175.8, at: -157.3, face: "N", x: 0, w: 2.8, h: 3.2, y: 3.62, name: "501 Commerce lobby" }],
  },
};

/** These set themselves on the slope, so slope.ts leaves them alone. */
export const FIFTH_BACK: readonly Lot[] = [hall, office];

// ---- what stands and hangs in the walkways
/** The food hall's back wall along the passage: its bays, and what fills each one. */
export const BACK_WALL = { w: -92, u: [-214.6, -137.4], bay: 9.65, low: 5.1, top: -17.0, fills: ["shop", "leaves", "poster", "shop", "leaves", "shop", "poster", "leaves"] } as const;
export const bayAt = (i: number): number => BACK_WALL.u[0] + (i + 0.5) * BACK_WALL.bay;
/** Long tubs of plants: middle, then half lengths along u and w. */
export const TUBS: readonly { u: number; w: number; a: number; b: number }[] = [
  ...[-106.5, -118.5, -130.5, -142.5].flatMap((w) => [-227.3, -218.7].map((u) => ({ u, w, a: 0.5, b: 1.9 }))),
  ...[1, 4, 7].map((i) => ({ u: bayAt(i), w: -92.95, a: 2.4, b: 0.45 })),
];
/** Trees: u, w, height. The walkway's stand in the tubs, the rest along Commerce Street. */
export const FIFTH_BACK_TREES: readonly (readonly [number, number, number])[] = [...[-106.5, -130.5].flatMap((w) => [-227.3, -218.7].map((u) => [u, w, 5.4] as const)), ...[-266, -254, -242, -206, -194, -182, -168, -156, -144].map((u) => [u, -165.2, 6.4] as const)];
/** Benches: u, w, and the way they face as for Piece. */
export const FIFTH_BACK_BENCHES: readonly (readonly [number, number, number])[] = [...[-112.5, -124.5, -136.5].flatMap((w) => [[-227.5, w, 90], [-218.5, w, -90]] as const), ...[2, 6].map((i) => [bayAt(i), -92.9, 180] as const)];
/** Strings of lamps across the walkways: from, to, and how high over the ground. */
export const STRINGS: readonly { a: readonly [number, number]; b: readonly [number, number]; h: number }[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ a: [ARCADE.u[0] + 0.3, -104 - i * 7.6] as const, b: [ARCADE.u[1] - 0.3, -104 - i * 7.6] as const, h: 6.6 })),
  ...Array.from({ length: 12 }, (_, i) => ({ a: [-213 + i * 6.4, -92.4] as const, b: [-209.8 + i * 6.4, -98.7] as const, h: 5.7 })),
];

const letters = (text: string, w: number, h: number, ink: string, font: SignFont = "sans"): Sign => ({ x: 0, y: 0, w, h, lines: [text], font, shape: "letters", bg: "transparent", ink, tube: ink, neon: 1.1, px: Math.min(56, 520 / w) });
const poster = (lines: string[], fonts: SignFont[], bg: string, inks: string[], sizes: number[]): Sign => ({ x: 0, y: 0, w: 7.6, h: 3.9, lines, fonts, sizes, inks, bg, ink: inks[0]!, neon: 0.7, px: 52 });
const shopName = (text: string, font: SignFont, bg: string, ink: string): Sign => ({ x: 0, y: 0, w: 5.6, h: 0.62, lines: [text], font, bg, ink, neon: 0.9, px: 60 });
const wall = BACK_WALL.w;
export const FIFTH_BACK_SIGNS: readonly { sign: Sign; u: number; w: number; turn: number; y: number }[] = [
  { sign: letters("THE BACK IS ALSO THE FRONT", 26, 1.7, "#ffd9a0", "slab"), u: -200, w: wall - 0.42, turn: -90, y: -20.4 },
  { sign: letters("SHOPS THAT WAY, SHOPS THIS WAY", 27, 1.5, "#ffd9a0", "tall"), u: -160, w: wall - 0.42, turn: -90, y: -20.3 },
  { sign: poster(["HOWDY-ISH", "you found the quiet part"], ["west", "script"], "#1f5a63", ["#ffe6b0", "#ffc4b0"], [1, 0.42]), u: bayAt(2), w: wall - 0.3, turn: -90, y: -27.6 },
  { sign: poster(["TAKE THE PHOTO", "everyone is waiting"], ["slab", "script"], "#b9532f", ["#fff3d8", "#ffe08a"], [1, 0.45]), u: bayAt(6), w: wall - 0.3, turn: -90, y: -27.6 },
  { sign: shopName("NASHVILLE, IN A MUG", "sans", "#f0e6d2", "#30241c"), u: bayAt(0), w: wall - 0.42, turn: -90, y: -24.62 },
  { sign: shopName("HATS FOR INDOORS", "west", "#38210f", "#ffdf9c"), u: bayAt(3), w: wall - 0.42, turn: -90, y: -24.62 },
  { sign: shopName("Boots, Seasonal", "script", "#231a2e", "#ffc9e6"), u: bayAt(5), w: wall - 0.42, turn: -90, y: -24.62 },
  { sign: letters("FIFTH + BROADWAY", 11, .86, "#fff6db"), u: -253, w: -155.98, turn: -90, y: -19.3 },
  { sign: shopName("SHAKE SHACK", "sans", "#19221d", "#c4ed91"), u: -136.7, w: -128, turn: 0, y: -23.9 },
  { sign: poster(["PLEASE HUG", "the wall, not the band"], ["slab", "script"], "#5b1a4a", ["#ffd9ea", "#ffe6b0"], [1, 0.42]), u: ARCADE.u[0] + 0.32, w: -96.8, turn: 0, y: -27.05 },
  { sign: letters("501 COMMERCE", 12, 1.12, "#ffffff"), u: -175.8, w: -159.65, turn: -90, y: -20.75 },
  ...[[-170, -107.52, 90], [-136.53,-128,0]].map(([u,w,turn]) => ({
    sign: { ...letters("AB  |  AllianceBernstein", 24, 2.95, "#ffffff"), px: 13 },
    u: u!, w: w!, turn: turn!, y: 56.1,
  })),
  { sign: letters("FIFTH + BROADWAY", 10.4, 1.05, "#ffe2b0", "tall"), u: -222.85, w: -155.95, turn: -90, y: -17.75 },
  { sign: letters("COMMERCE STREET, UP THE HILL", 11.6, 0.7, "#ffe2b0", "tall"), u: -222.85, w: -102.4, turn: 90, y: -21.3 },
];
/** Frames over the walkway where it meets the lane and Commerce Street: w of the middle, and the underside. */
export const GATES = [{ w: -103, low: -21.5 }, { w: -155.4, low: -18 }] as const;
