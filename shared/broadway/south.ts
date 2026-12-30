import { awning, bothWays, box, cornice, hoods, row, shopfront, sills, type Lot, type Op, type Sign, type Win } from "./kit";

// South side of Broadway, from the arena at Rep. John Lewis Way (5th) down to Acme at 1st. x runs from the left edge as you face the wall,
// which on this side is the river end. Sources as in north.ts.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const plant = (x: number, y: number, back: number, w = 1.8, h = 1.1, d = 1.4): Op => ({ k: "unit", x, y, back, w, h, d, tone: "roofTin" });

// The open second floor wraps from Broadway to Fifth. Both elevations use
// the same painted panel system, with the door in the corner Broadway bay.
const ripBlade: Sign = { x: 8.4, y: 4.05, w: 1.55, h: 5.35, px: 64, lines: ["RIPPY'S", "RIBS", "BARBEQUE HONKY TONK"], art: "rippysBlade", blade: 0.34, body: [0.03, 0.97, 0.015, 0.985], bg: "#131316", ink: "#f4f1ea", tube: "#ff2f2a", neon: 1.2 };
const ripScript: Sign = { x: 11.3, y: 3.05, w: 1.76, h: 0.8, lines: ["Rippy's"], font: "script", bg: "#151212", ink: "#ff5550", tube: "#ff4136", out: 0.26, neon: 1 };
function ripFace(w: number, n: number, front: boolean) {
  const pitch = (w - 0.5) / n;
  const windows: Win[] = [], ops: Op[] = [
    box(w/2, 2.88, w, 1.08, 0.15, "ink"), box(w/2, 2.85, w, 0.09, 0.24, "yellow"),
    box(w/2, 3.94, w, 0.12, 0.21, "steel"), box(w/2, 4.54, w, 0.12, 0.22, "ink"),
    box(w/2, 8.72, w, 1.06, 0.19, "ink", 0.32), box(w/2, 9.78, w+0.36, 0.38, 0.31, "trimCream"),
    box(w/2, 10.16, w+0.58, 0.14, 0.43, "trimWhite"),
  ];
  for (let i = 0; i <= n; i++) {
    const x = 0.25 + i*pitch;
    ops.push(box(x, 0, 0.47, 3.94, 0.22, "ink"), box(x, 0.14, 0.34, 3.7, 0.24, "trimWhite"),
      box(x, 0.2, 0.24, 3.58, 0.26, "yellow"), box(x, 2.84, 0.49, 0.12, 0.28, "ink"),
      box(x, 0, 0.52, 0.65, 0.29, "ink"), box(x, 0.1, 0.36, 0.45, 0.31, "yellow"));
    if (i === n) break;
    const c = x + pitch/2;
    ops.push(box(c, 8.85, pitch-0.44, 0.78, 0.21, "yellow"), box(x, 8.85, 0.18, 0.78, 0.21, "yellow"),
      box(c, 4.6, 0.075, 4.12, -0.21, "ink", 0.26));
    if (front && i === n-1) continue;
    windows.push({ x: c, y: 0.62, w: pitch-0.55, h: 2.08, cols: 2, panes: "pane", frame: "iron", trim: 0.08 });
    ops.push(box(c, 0, pitch-0.46, 0.55, 0.14, "ink"), box(c, 0.1, pitch-0.65, 0.36, 0.16, "yellow"));
  }
  return { windows, ops };
}
const rippys: Lot = {
  id: "way/464661795", name: "Rippy's Honky Tonk", side: "S", u: [-119.9, -107.3], front: 15.1, depth: 15.2, height: 10.3, wall: "brown",
  galleryFloor: 4.55,
  blocks: [
    { x: [0, 12.6], back: [0, 15.2], y0: 9.78, top: 10.3, wall: "cream" },
    { x: [0, 0.55], back: [0, 15.2], y0: 4.55, top: 9.78, wall: "brown" },
    { x: [0.55, 12.6], back: [14.6, 15.2], y0: 4.55, top: 9.78, wall: "brown" },
    { x: [11.94, 12.6], back: [0, 0.66], y0: 4.55, top: 9.78, wall: "brown" },
    { x: [11.94, 12.6], back: [10.1, 10.76], y0: 4.55, top: 9.78, wall: "brown" },
  ],
  ...ripFace(12.6, 6, true),
  doors: [{ x: 11.34, w: 1.48, h: 2.72, name: "Rippy's Honky Tonk" }],
  signs: [ripScript, ripBlade],
  flank: { at: "right", ...ripFace(15.2, 6, false), signs: [{ ...ripBlade, x: 5.1 }, { ...ripScript, x: 1.48 }] },
};

const n427Doors = [{ x: 3.05, w: 1.5, h: 2.4, name: "Rippy's Smokin' Bar" }];
// The narrow annex shares the corner bar's paint and script, but has a
// barrel canopy and four separate upstairs windows in buff masonry.
const n427Win = row(0.17, 5.93, 4, 5.04, 0.94, 2.48, { panes: "sash", frame: "iron" });
const n427Store = shopfront(6.1, 4, "ink", 3, n427Doors, { base: 0.38, beam: 0.8 });
const rippysAnnex: Lot = {
  id: "way/464661773", name: "Rippy's Smokin' Bar", side: "S", u: [-107.3, -101.2], front: 15.4, depth: 32, frontDepth: 16.7,
  height: 10.2, wall: "tan", brickFinish: "brick_ingram_buff",
  outline: [[-101.2, 15.4], [-107.3, 15.4], [-107.3, 32.1], [-106.2, 32.1], [-106.2, 47.4], [-101.2, 47.4]],
  blocks: [
    { x: [0, 5], back: [16.7, 32], top: 10.2, wall: "tan" },
    { x: [0, 6.1], back: [1.4, 12], y0: 10.2, top: 10.8, wall: "slate", roof: "shed" },
  ],
  windows: [...n427Store.windows, ...n427Win], doors: n427Doors,
  ops: [
    ...n427Store.ops, ...[0.16, 2.03, 4.07, 5.94].map(x => box(x, 0, 0.19, 3.94, 0.19, "yellow")),
    { k: "awning", x: 3.05, y: 2.55, w: 6, h: 1.36, out: 1.6, tone: "ink", barrel: true },
    box(3.05, 3.98, 6.1, 0.16, 0.19, "trimCream"), box(3.05, 4.88, 6.1, 0.16, 0.17, "trimWhite"),
    ...[0.17, 5.93].map(x => box(x, 4.12, 0.29, 5.08, 0.13, "yellow")),
    ...n427Win.flatMap(({ x }) => [
      ...[-0.51, 0.51].map(dx => box(x + dx, 5.04, 0.08, 2.48, 0.09, "gold")),
      box(x, 4.53, 0.18, 0.12, 0.29, "ink"), box(x, 4.49, 0.16, 0.04, 0.27, "trimWhite"),
    ]),
    box(3.05, 7.52, 6.1, 0.17, 0.16, "trimWhite"), box(3.05, 9.03, 6.1, 0.15, 0.18, "steel"),
    cornice(9.18, "trimWhite", 0.68, 0.29), box(3.05, 9.86, 6.1, 0.34, 0.41, "trimCream"),
    { k: "unit", x: 0.81, y: -0.1, back: -2.26, w: 0.09, d: 0.09, h: 5.14, tone: "ink" },
  ],
  signs: [
    { x: 3.05, y: 2.6, w: 1.94, h: 0.5, lines: ["Rippy's"], font: "script", bg: "#131316", ink: "#fff7e9", out: 1.64, neon: 0.1 },
    { x: 0.81, y: 3.04, w: 1.44, h: 1.94, lines: ["✦", "The District", "★"], sizes: [0.4, 0.46, 1], font: "slab", bg: "#65372b", ink: "#fff7e9", out: 2.34, neon: 0 },
  ],
};

const mmWin = [2.47, 6.93].flatMap(x => row(x - 1.91, x + 1.91, 3, 5.02, 0.9, 2.85,
  { arch: 0.21, cols: 1, panes: "sash", frame: "iron" }));
const mmDoors = [{ x: 4.7, w: 1.8, h: 2.5, name: "Mellow Mushroom" }];
const mmStore = shopfront(9.4, 3.85, "ink", 3, mmDoors, { base: 0.43, frame: "iron" });
const mellow: Lot = {
  id: "way/464661772", name: "Mellow Mushroom", side: "S", u: [-101.2, -91.8], front: 15.4, depth: 35.4, frontDepth: 12, height: 10.4, wall: "brown", brickFinish: "brick_rect",
  blocks: [{ x: [0, 9.4], back: [12, 33], top: 10.4, wall: "brown" }, { x: [0, 5.75], back: [33, 35.4], top: 10.4, wall: "brown" }],
  outline: [[-91.8, 15.4], [-101.2, 15.4], [-101.2, 48.4], [-97.55, 48.4], [-97.55, 50.8], [-91.8, 50.8]],
  windows: [...mmStore.windows, ...mmWin], doors: mmDoors,
  ops: [
    ...mmStore.ops, ...[0.16, 3.13, 6.27, 9.24].map(x => box(x, 0, 0.3, 3.34, 0.17, "trimCream")),
    awning(4.7, 2.94, 9.36, "ink", 1.65, 1.22),
    box(4.7, 4.85, 9.4, 0.17, 0.18, "trimCream"),
    ...mmWin.flatMap(({ x }) => [
      ...[-0.49, 0.49].map(dx => box(x + dx, 5.02, 0.08, 2.75, 0.11, "yellow")),
      box(x, 7.84, 1.04, 0.09, 0.13, "yellow"), box(x, 8.59, 0.43, 0.46, 0.055, "plum"),
    ]),
    box(4.7, 8.17, 9.4, 0.12, 0.16, "brown"), cornice(9.46, "brown", 0.67, 0.31, 22),
    box(4.7, 10.13, 9.4, 0.27, 0.42, "steel"),
    { k: "deck", x0: 0.18, x1: 9.22, from: 0.38, to: 12, y: 10.4, tone: "deckWood", rail: "ink" },
    { k: "umbrella", x: 2.54, y: 10.52, back: 3.4, r: 1.68, tone: "slate" },
    { k: "umbrella", x: 7, y: 10.52, back: 2.6, r: 1.55, tone: "awningRed" },
    plant(2.8, 10.4, 17, 2.4), plant(6.2, 10.4, 24),
  ],
  signs: [
    { x: 4.7, y: 2.96, w: 6, h: 0.42, px: 52, lines: ["MELLOW MUSHROOM"], font: "tall", bg: "#171719", ink: "#fff4d5", out: 1.67, neon: 0.2 },
    ...[0.05, 9.35].map((x): Sign => ({ x, y: 3.06, w: 1.51, h: 0.44, blade: 0.04, px: 56, lines: ["Pizza · Beer"], font: "sans", bg: "#171719", ink: "#fff4d5", neon: 0 })),
    ...bothWays({ x: 0.62, y: 4.23, w: 1.64, h: 4.4, px: 58, lines: ["MELLOW", "MUSHROOM"], art: "mellowBlade", blade: 0.32,
      body: [0.055, 0.64, 0.165, 0.958], bg: "#073c41", ink: "#ffce42", neon: 1.23 }),
  ],
};

// Keep the two existing street approaches. The yellow window banks face the river end.
const ajL = [4.9, 8.5].flatMap(y => row(0.58, 6.42, 4, y, 1.23, 2.3, { cols: 1, panes: "pane", frame: "iron", trim: 0.06 }));
const ajR = [4.9, 8.5].flatMap(y => row(7.6, 13.9, 3, y, 1.15, 2.3, { cols: 1, panes: "sash", frame: "iron" }));
const ajDoors = [{ x: 10.7, w: 1.9, h: 2.6, name: "AJ's Good Time Bar" }, { x: 1.5, w: 1.3, h: 2.4, name: "AJ's Good Time Bar" }];
const ajRoof = 17.6;
const ajs: Lot = {
  id: "way/464661793", name: "AJ's Good Time Bar", side: "S", u: [-91.8, -77.5], front: 15.6, depth: 30.5, frontDepth: 11, height: 13.3, wall: "brown",
  blocks: [{ x: [0, 14.3], back: [11, 30.5], top: ajRoof, wall: "slate" }],
  ...join(shopfront(14.3, 3.7, "yellow", 3, ajDoors, { x0: 0, x1: 6.9, base: 0.55, transom: 0.76 }),
    shopfront(14.3, 3.7, "ink", 3, ajDoors, { x0: 7.1, x1: 14.3, base: 0.55 }), {
      windows: [...ajL, ...ajR],
      ops: [
        ...[4.9, 8.5].flatMap(y => [
          box(3.5, y-0.16, 6.1, 0.16, 0.25, "yellow"), box(3.5, y+2.3, 6.1, 0.18, 0.21, "yellow"),
          ...[0.58,2.04,3.5,4.96,6.42].map(x => box(x, y, 0.17, 2.3, 0.18, "yellow")),
        ]),
        ...ajL.flatMap(w => [box(w.x,w.y+1.62,w.w,0.067,0.16,"blue"),box(w.x,w.y,w.w,0.06,0.16,"blue")]),
        ...sills(ajR, "stone"), box(3.45, 3.7, 6.9, 0.25, 0.24, "yellow"),
        cornice(12.66, "brown", 0.64, 0.42, 12, 0, 6.9), cornice(12.7, "brown", 0.6, 0.3, 9, 7, 14.3),
        awning(10.7, 2.75, 6.8, "ink", 1.6, 1), box(7, 0, 0.25, 13.3, 0.18, "red"),
        { k: "deck", x0: 0.4, x1: 13.9, from: 0.8, to: 11, y: 13.3, tone: "deckWood", rail: "ink" },
        ...[3,11].map((x): Op => ({ k: "umbrella", x, y: 13.42, back: 4.5, r: 1.55, tone: "navy", tone2: "blue" })),
        plant(4, ajRoof, 20, 3, 1.4, 2), plant(10, ajRoof, 22, 3, 1.4, 2),
      ],
    }),
  doors: ajDoors,
  signs: [
    { x: 6.86, y: 4.15, w: 1.65, h: 4.6, lines: ["AJ'S", "GOOD TIME BAR"], art: "ajBlade", blade: 0.36, body: [0.1,0.86,0.06,0.93], bg: "#15151d", ink: "#ffdb38", neon: 1.25 },
    { x: 10.7, y: 2.73, w: 6.72, h: 0.34, lines: ["Rooftop Bar   •   Live Music   •   Karaoke"], font: "tall", bg: "#101012", ink: "#fff3dc", out: 1.63 },
    { x: 10.7, y: 3.79, w: 5.7, h: 0.64, lines: ["AJ'S GOOD TIME BAR"], font: "west", bg: "#141414", ink: "#f5efe0", out: 0.2 },
    { x: 11.5, y: 13.49, w: 1.4, h: 3.76, lines: ["AJ'S"], art: "ajBlade", bg: "#171722", ink: "#ffdf8a", out: -10.87 },
    ...["LIVE MUSIC", "GOOD TIME", "BAR"].map((label,i): Sign => ({ x: 1.15+i*2.3, y: 2.73, w: 1.86, h: 0.44, lines: [label], font: "tall", bg: "#29172c", ink: "#ff4343", tube: "#ff2323", out: 0.22, neon: 1.2 })),
  ],
};

// 419 Broadway. The 2023 renovation kept three historic street levels
// and added a rooftop bar, rear stair and 20 ft masonry extension.
const boogieName = "Hank Williams Jr.’s Boogie Bar";
const boogieWin = [4.94, 8.89].flatMap(y => row(0.36, 6.94, 3, y, 1.51, 2.76,
  { cols: 2, panes: "sash", frame: "iron", trim: 0.08 }));
const boogie: Lot = {
  id: "way/464661827", name: boogieName, side: "S", u: [-77.5, -70.2], front: 15.6, depth: 33.3, frontDepth: 27.2,
  height: 14.1, wall: "red", brickFinish: "brick_rect",
  blocks: [
    { x: [0, 7.3], back: [27.2, 33.3], top: 14.1, wall: "concrete" },
    { x: [0, 7.3], back: [10.8, 27.2], y0: 14.1, top: 17.2, wall: "slate" },
    { x: [4.1, 7.3], back: [27.2, 32.9], y0: 14.1, top: 17.2, wall: "concrete" },
  ],
  windows: [...boogieWin, ...[1.34, 5.96].map((x): Win => ({ x, y: 0.63, w: 1.82, h: 2.88, cols: 1, panes: "pane", frame: "iron" }))],
  doors: [{ x: 3.65, w: 1.78, h: 2.86, name: boogieName }],
  ops: [
    ...[1.34, 5.96].flatMap(x => [box(x, 0, 1.97, 0.62, 0.17, "ink"), ...[-0.62, 0, 0.62].map(dx => box(x + dx, 0.07, 0.56, 0.47, 0.19, "navy"))]),
    ...[0.21, 2.49, 4.81, 7.09].flatMap(x => [
      box(x, 0, 0.39, 3.69, 0.27, "trimWhite"), box(x, 0, 0.43, 0.38, 0.31, "navy"),
      box(x, 3.17, 0.41, 0.53, 0.32, "navy"), box(x, 3.64, 0.54, 0.31, 0.43, "trimCream"),
    ]),
    cornice(3.88, "trimWhite", 0.66, 0.46, 28),
    ...sills(boogieWin, "trimWhite", 0.17, 0.24),
    ...boogieWin.flatMap(w => [box(w.x, w.y + w.h, 2.02, 0.21, 0.28, "trimCream"),
      box(w.x, w.y + w.h + 0.21, 2.13, 0.1, 0.36, "trimWhite"),
      ...[-0.85, 0.85].map(dx => box(w.x + dx, w.y + w.h - 0.29, 0.16, 0.3, 0.22, "trimWhite"))]),
    cornice(13.16, "trimWhite", 0.94, 0.53, 19),
    { k: "deck", x0: 0.24, x1: 7.06, from: 0.65, to: 10.8, y: 14.1, tone: "deckWood", rail: "ink", tables: 4 },
    ...row(0.38, 6.92, 4, 14.26, 1.56, 2.39).map(w => box(w.x, w.y, w.w, w.h, -10.73, "glass", 10.81)),
  ],
  signs: [
    { x: 4.81, y: 4.54, w: 1.7, h: 3.7, px: 56, lines: ["HANK", "WILLIAMS", "JR", "BOOGIE BAR"], art: "boogieBlade", blade: 0.38,
      body: [0.12, 0.88, 0.035, 0.83], bg: "#121a3a", ink: "#fff3d9", neon: 1.2 },
    { x: 4.81, y: 8.18, w: 1.32, h: 1.32, px: 48, lines: ["★"], blade: 0.57, shape: "oval", bg: "#211e23", ink: "#fff4de", tube: "#ff3928", neon: 1.1 },
  ],
};

// 417 Broadway retains the record shop's grouped sash openings beneath
// the new paint. The opening date belongs on the marquee only.
const adWin = [5.04, 9.36].flatMap(y => [1.04, 2.18, 3.32, 5.32].map((x): Win => ({
  x, y, w: x > 5 ? 1.14 : 0.94, h: 3.04, cols: 2, panes: "sash", frame: "iron", trim: 0.065,
})));
const adName = "Adcock's Honky Tonk";
const adcocks: Lot = {
  id: "way/464661779", name: adName, side: "S", u: [-70.2, -63.8], front: 15.7, depth: 46.5, frontDepth: 10.7,
  height: 14.1, wall: "white", brickFinish: "brick_garage_paint",
  blocks: [{ x: [0, 6.4], back: [10.7, 46.5], top: 15.5, wall: "white" }],
  windows: [...adWin, { x: 4.36, y: 0.58, w: 3.3, h: 2.77, cols: 3, panes: "pane", frame: "iron", bar: 0.76 },
    { x: 1.47, y: 2.85, w: 1.8, h: 0.52, cols: 2, panes: "pane", frame: "iron" }],
  doors: [{ x: 1.47, w: 1.73, h: 2.66, name: adName }],
  ops: [
    ...[0.28, 2.55, 6.17].map(x => box(x, 0, 0.27, 3.59, 0.19, "ink")),
    box(4.36, 0, 3.42, 0.56, 0.17, "navy"), box(3.2, 3.5, 6.4, 0.87, 0.26, "ink"),
    ...[5.04, 9.36].flatMap(y => [
      box(3.2, y - 0.17, 5.83, 0.17, 0.17, "ink"),
      box(2.18, y + 3.04, 3.64, 0.2, 0.19, "ink"), box(5.32, y + 3.04, 1.47, 0.2, 0.19, "ink"),
    ]),
    ...[4.56, 6.58, 8.92].map(y => box(4.26, y, 0.12, 0.13, 0.65, "ink")),
    cornice(13.64, "ink", 0.46, 0.26),
    { k: "deck", x0: 0.18, x1: 6.28, from: 0.55, to: 10.7, y: 14.1, tone: "deckWood", rail: "ink", tables: 3 },
    plant(3.2, 15.5, 22),
  ],
  signs: [
    { x: 3.2, y: 3.56, w: 4.6, h: 0.73, lines: ["Adcock's", "HONKY TONK"], fonts: ["script", "tall"], sizes: [1, 0.4], bg: "#141728", ink: "#ef5541", tube: "#ff4236", out: 0.29, neon: 1.1 },
    ...bothWays({ x: 4.26, y: 4.42, w: 3.2, h: 5.65, px: 54, lines: ["ADCOCK'S", "HONKY TONK"], art: "recordShop", blade: 0.36,
      body: [0.105, 0.979, 0.117, 0.321], bg: "#141728", ink: "#ce392d", tube: "#ff501d", neon: 1.3 }),
  ],
  note: "417 Broadway, formerly Ernest Tubb Record Shop. Grand opening December 30, 2026.",
};

const poDoors = [{ x: 1.55, w: 1.2, h: 2.4, name: "Broadway police post" }];
const police: Lot = {
  id: "broadway/police-post", name: "Broadway police post", side: "S", u: [-63.8, -60.7], front: 15.8, depth: 24, height: 10.2, wall: "slate",
  windows: [{ x: 1.55, y: 5.2, w: 1.6, h: 2.0, cols: 2, panes: "sash" }], ops: [box(1.55, 3.1, 3.1, 0.9, 0.2, "navy"), cornice(9.6, "slate", 0.6, 0.24)],
  doors: poDoors, signs: [{ x: 1.55, y: 3.2, w: 2.7, h: 0.7, lines: ["POLICE"], bg: "#12305e", ink: "#ffffff", tube: "#6fb4ff", out: 0.24, neon: 0.9 }],
};

// 411 Broadway. The two glass bands sit between a corrugated pier and the alley.
const frWin = [4.55, 7.65].flatMap(y => row(2.32, 18.62, 8, y, 1.99, 2.55,
  { cols: 1, panes: "pane", frame: "white", trim: 0.047 }));
const frDoors = [5.35, 10.23].map(x => ({ x, w: 2.02, h: 2.74, name: "Friends in Low Places Bar & Honky-Tonk" }));
const friends: Lot = {
  id: "way/289308915", name: "Friends in Low Places", side: "S", u: [-60.6, -41.8], front: 15.8, depth: 51, frontDepth: 11, height: 11.8, wall: "slate",
  blocks: [{ x: [0, 18.8], back: [11, 51], top: 15.4, wall: "slate" }],
  ...join(shopfront(18.8, 3.72, "steel", 3, frDoors, { x0: 2.3, x1: 18.62, base: 0.4, frame: "white", cols: 1.38 }), {
    windows: frWin,
    ops: [
      box(1.14, 0, 2.28, 13.5, 0.21, "navy"),
      box(10.55, 10.22, 16.54, 1.58, 0.21, "navy"),
      box(10.55, 7.1, 16.54, 0.55, 0.21, "navy"),
      box(10.55, 3.7, 16.54, 0.71, 1.21, "navy"),
      ...[3.69,4.34,7.1,7.56,10.2,11.74].map(y => box(10.55,y,16.6,0.075,y<5 ? 1.27 : 0.27,"roofTin")),
      { k: "deck", x0: 0.45, x1: 18.3, from: 0.6, to: 10.95, y: 11.8, tone: "deckWood", rail: "ink", tables: 6 },
      ...[4, 8, 12, 16].map(x => plant(x, 15.4, 29, 2.6, 1.5, 2)),
    ],
  }),
  doors: frDoors,
  signs: [
    ...[4.7,16.7].map((x): Sign => ({ x, y: 3.79, w: 0.89, h: 0.48, lines: ["411"], font: "tall", bg: "transparent", ink: "#fff8ea", out: 1.3 })),
    ...bothWays({ x: 1.65, y: 3.62, w: 1.95, h: 7.8, lines: ["FRIENDS", "IN LOW PLACES"], art: "friendsBlade", blade: 0.41, body: [0.05,0.86,0.09,0.87], bg: "#14202a", ink: "#ffe3a6", neon: 1.25, px: 26 }),
  ],
};

// 409 Broadway. The pairs have a full masonry mullion and share a single stone lintel.
const nuCenters = [1.54, 3.8, 6.06];
const nuWin = [4.76, 7.86].flatMap(y => nuCenters.flatMap(x => [-0.46,0.46].map((dx): Win => ({
  x: x+dx, y, w: 0.74, h: 2.02, cols: 1, panes: "sash", frame: "white", trim: 0.065,
}))));
const nuDoors = [{ x: 3.8, w: 1.8, h: 2.6, name: "Nudie's Honky Tonk", matDepth: 0.58 }];
const nudies: Lot = {
  id: "way/471355064", name: "Nudie's Honky Tonk", side: "S", u: [-41.8, -34.2], front: 15.9, depth: 48.7, frontDepth: 12, height: 11.3, wall: "white",
  // The east edge steps in alongside the rear of way 464659473.
  outline: [[-34.2,15.9],[-41.8,15.9],[-41.8,64.6],[-34.43,64.6],[-34.43,61.9],[-34.2,61.9]],
  blocks: [
    { x: [0, 7.6], back: [12, 46], top: 17.4, wall: "white" },
    { x: [0.23, 7.6], back: [46, 48.7], top: 17.4, wall: "white" },
  ],
  ...join(shopfront(7.6, 3.47, "white", 3, nuDoors, { base: 0.31, beam: 0.24, transom: 0.53, cols: 0.92 }), {
    windows: nuWin, ops: [
      ...nuCenters.flatMap(x => [
        box(x,4.52,1.94,0.16,0.23,"stone"), box(x,6.86,1.91,0.9,0.08,"trimCream"),
        ...[6.87,7.02,7.6,7.73].map(y => box(x,y,1.94,0.08,0.19,"tan")),
        box(x,9.96,1.94,0.11,0.23,"stone"),
        ...[4.76,7.86].map(y => box(x,y,0.16,2.02,0.18,"trimWhite")),
      ]),
      box(3.8,10.08,6.77,0.09,0.28,"trimCream"), cornice(11.12,"slate",0.18,0.27),
      ...[1.43,3.8,6.17].map(x => box(x,4.33,0.18,0.11,0.39,"ink")),
      box(3.8,3.48,6.48,0.76,0.21,"steel"),
      { k: "deck", x0: 0.3, x1: 7.3, from: 0.6, to: 11.99, y: 11.3, tone: "deckWood" },
      ...([[1.85,3],[5.65,3.75],[2.65,7.15]] as const).map(([x,back]): Op => ({ k:"umbrella", x, back, y:11.42, r:1.48, tone:"tan", tone2:"trimCream" })),
      plant(2,17.4,19,2.6,1.06,2.1), plant(5.1,17.4,29,2.1,0.9,3.4),
    ],
  }),
  doors: nuDoors,
  signs: [
    { x: 3.8, y: 3.52, w: 6.4, h: 0.68, lines: ["NUDIE'S HONKY TONK"], font: "slab", bg: "#585856", ink: "#efb454", out: 0.25, neon: 0.7 },
    { x: 3.8, y: 10.27, w: 1.24, h: 0.7, lines: ["N"], art: "nudiesCrest", bg: "transparent", ink: "#433e3a", out: 0.16, neon: 0 },
    { x: 3.8, y: 2.84, w: 1, h: 0.26, lines: ["409"], font:"slab", bg:"transparent", ink:"#ffcb78", out:0.17, neon:0.4 },
    { x: 0.53, y: 4.12, w: 1.35, h: 4.8, lines: ["NUDIE'S"], art: "nudiesBlade", blade: 0.4, body: [0.04, 0.96, 0.02, 0.98], bg: "#15161a", ink: "#f3f0e6", tube: "#f2c230", neon: 1.3 },
  ],
};

const jbWin: Win[] = [...[5.3, 9.4].flatMap((y): Win[] => [{ x: 1.35, y, w: 1.3, h: 3.4, cols: 1, panes: "slim" }, { x: 8.85, y, w: 1.3, h: 3.4, cols: 1, panes: "slim" }]), { x: 5.1, y: 5.0, w: 3.7, h: 9.2, arch: 1.3, round: true, cols: 3, panes: "pane", frame: "iron", bar: 0.5 }];
const jbDoors = [{ x: 5.1, w: 2.2, h: 2.7, name: "JBJ's Nashville" }];
const jbjs: Lot = {
  id: "broadway/jbjs", name: "JBJ's Nashville", side: "S", u: [-34.2, -24], front: 15.9, depth: 46, frontDepth: 13, height: 21.5, wall: "dark",
  blocks: [{ x: [0, 10.2], back: [13, 46], top: 29, wall: "dark" }],
  windows: [...jbWin, { x: 1.7, y: 0.5, w: 1.9, h: 2.6, cols: 2, panes: "pane" }, { x: 8.5, y: 0.5, w: 1.9, h: 2.6, cols: 2, panes: "pane" }],
  ops: [{ k: "arch", x: 5.1, y: 1.7, w: 4.0, band: 0.42, out: 0.3, tone: "trimWhite", flat: 1.7 }, ...[0.35, 9.85].map((x) => box(x, 0, 0.7, 3.8, 0.28, "trimWhite")), box(5.1, 3.95, 10.2, 0.5, 0.3, "ink"), { k: "arch", x: 5.1, y: 12.9, w: 4.4, band: 0.3, out: 0.18, tone: "dark", flat: 7.6 }, ...[2.6, 7.6].map((x) => box(x, 4.4, 0.34, 13.8, 0.2, "dark")), box(5.1, 17.2, 10.2, 0.3, 0.3, "dark"), cornice(20.6, "dark", 0.9, 0.55, 12), ...[3.0, 7.2].map((x): Op => ({ k: "tank", x, y: 4.45, back: -0.42, r: 0.16, h: 0.4, tone: "awningRed" })),
    { k: "deck", x0: 0.4, x1: 9.8, from: 0.8, to: 12.6, y: 21.5, tone: "copperRed", rail: "steel", umbrellas: { tone: "trimWhite", n: 2, rows: 2 }, tables: 5 }, plant(3, 29, 24, 3, 1.6, 2.4), plant(7, 29, 30, 3, 1.6, 2.4)],
  doors: jbDoors,
  signs: [{ x: 5.1, y: 3.98, w: 5.8, h: 0.46, lines: ["JBJ'S NASHVILLE"], bg: "#121212", ink: "#ffffff", tube: "#ff3030", out: 0.34, neon: 1.1 }, { x: 9.5, y: 5.2, w: 1.5, h: 5.6, lines: ["JBJ'S BAR"], blade: 0.4, stacked: true, bg: "#161616", ink: "#ff4a42", tube: "#ff4a42", neon: 1.3 }],
};

// Merchants, 401 Broadway. The central tower splits the two groups of three.
// The painted wall advertisements face Fourth Avenue, below the sash windows.
const meWin = [4.96, 9.08].flatMap(y => [1.19, 3.28, 5.35, 9.85, 11.92, 14.01].map((x): Win =>
  ({ x, y, w: 1.13, h: 3.03, arch: 0.565, round: true, cols: 1, panes: "sash", frame: "iron" })));
const meMid = [4.96, 9.08].map((y): Win => ({ x: 7.6, y, w: 1.36, h: 3.03, arch: 0.16, cols: 1, panes: "sash", frame: "iron" }));
const meDoors = [{ x: 12.02, w: 1.72, h: 2.74, name: "Merchants (closed for now)" }];
const meSide = [4.96, 9.08].flatMap(y => [8.25, 11.4, 13.65, 16.3, 18.56, 21.62, 24.64, 27.02].map((x): Win =>
  ({ x, y, w: 1.03, h: 2.84, arch: 0.515, round: true, cols: 1, panes: "sash", frame: "iron" })));
const meShop = join(
  shopfront(15.2, 4.1, "ink", 3, [], { x1: 9.12, base: 0.54, transom: 0.74 }),
  shopfront(15.2, 4.1, "ink", 1, meDoors, { x0: 9.12, base: 0.54, transom: 0.74 }),
);
const mePier = (x: number): Op[] => [
  box(x, 0, 0.37, 3.88, 0.24, "trimCream"), box(x, 0, 0.56, 0.54, 0.32, "steel"),
  box(x, 0.54, 0.48, 0.16, 0.31, "trimWhite"), box(x, 3.27, 0.49, 0.3, 0.29, "trimWhite"),
  box(x, 3.57, 0.68, 0.24, 0.36, "trimCream"), box(x, 3.81, 0.79, 0.12, 0.41, "trimWhite"),
];
const merchants: Lot = {
  closed: true, id: "way/289308914", name: "Merchants", side: "S", u: [-24, -8.8], front: 15.1, depth: 31.6, frontDepth: 28.3,
  height: 14.3, wall: "brown", brickFinish: "brick_rect",
  blocks: [{ x: [8.25, 15.2], back: [28.3, 31.6], top: 14.3, wall: "brown" }],
  outline: [[-8.8, 15.1], [-24, 15.1], [-24, 46.7], [-17.05, 46.7], [-17.05, 43.4], [-8.8, 43.4]],
  windows: [...meShop.windows, ...meWin, ...meMid], doors: meDoors,
  ops: [
    ...meShop.ops, ...[0.26, 6.08, 9.12, 14.94].flatMap(mePier),
    cornice(4.04, "ink", 0.56, 0.43, 36), awning(12.02, 2.83, 2.06, "trimCream", 1.3, 0.74),
    ...hoods(meWin, "trimCream", 0.21, 0.15), ...sills([...meWin, ...meMid], "trimCream"),
    ...meWin.flatMap(w => [
      box(w.x, w.y + w.h + 0.03, 0.22, 0.29, 0.22, "trimWhite"),
      ...[-0.68, 0.68].map(dx => box(w.x + dx, w.y + 2.35, 0.3, 0.14, 0.23, "trimWhite")),
    ]),
    ...[6.28, 8.92].map(x => box(x, 4.6, 0.28, 9.8, 0.2, "brown")),
    box(7.6, 8.56, 15.2, 0.075, 0.14, "trimCream"),
    ...[3.14, 12.06].flatMap((x): Op[] => [
      cornice(13.25, "ink", 1.05, 0.48, 12, x - 3.14, x + 3.14),
      { k: "poly", pts: [[x - 2.1, 14.3], [x + 2.1, 14.3], [x, 15.07]], out: 0.39, thick: 0.72, tone: "ink" },
      { k: "poly", pts: [[x - 1.55, 14.34], [x + 1.55, 14.34], [x, 14.9]], out: 0.41, thick: 0.05, tone: "slate" },
    ]),
    box(7.6, 14.28, 3, 0.93, 0.24, "brown", 2.85), cornice(15.08, "ink", 0.34, 0.4, 10, 6, 9.2),
    { k: "gable", x: 7.6, y: 15.42, w: 3.41, h: 2.23, depth: 3.45, tone: "slate" },
    box(7.6, 17.59, 0.045, 0.93, -1.49, "ink", 1.52),
    ...[0.24, 6.04, 9.16, 14.96].map(x => box(x, 12.69, 0.47, 1.51, 0.49, "ink")),
    // A slatted bench and bin beside the storefront, off the door approach.
    ...[2.2, 3.89].map(x => box(x, 0, 0.09, 0.54, 1.05, "ink", -0.59)),
    ...[0.51, 0.68, 0.85, 1.02].map(z => box(3.04, 0.54, 2.04, 0.07, z, "plank", -z + 0.09)),
    ...[0.76, 0.95].map(y => box(3.04, y, 2.04, 0.14, 0.51, "plank", -0.48)),
    ...[2.2, 3.89].map(x => box(x, 0.45, 0.07, 0.64, 0.48, "ink", -0.45)),
    box(1.18, 0, 0.6, 0.94, 1.33, "ink", -0.79), box(1.18, 0.94, 0.67, 0.12, 1.36, "steel", -0.76),
    plant(4, 14.3, 12, 2.4, 1.4, 2), plant(11, 14.3, 16, 2.4, 1.4, 2),
  ],
  signs: [
    { x: 0.36, y: 4.72, w: 2.35, h: 6.6, px: 58, lines: ["MERCHANTS", "RESTAURANT & GRILL"], art: "merchantsBlade", blade: 0.44,
      body: [0.25, 0.75, 0.008, 0.81], bg: "#267c74", ink: "#fff1cf", neon: 0.25 },
    { x: 7.6, y: 8.38, w: 1.5, h: 0.45, lines: ["1892"], font: "slab", bg: "#caad76", ink: "#43321f", out: 0.2, neon: 0 },
    { x: 3.14, y: 13.38, w: 3.1, h: 0.64, lines: ["DRUGS"], font: "slab", bg: "#201e19", ink: "#b6aa8c", out: 0.52, neon: 0 },
  ],
  flank: { at: "left", windows: [
    ...meSide, ...row(0.35, 7.25, 5, 0.37, 1.2, 3.22, { frame: "iron", panes: "pane", bar: 0.72 }),
    ...row(10.6, 18.6, 3, 1.22, 1.24, 1.43, { frame: "iron", panes: "sash" }),
    ...row(19.36, 27.95, 3, 0.12, 1.1, 2.62, { frame: "iron", arch: 0.55, round: true, panes: "sash" }),
  ], ops: [
    ...sills(meSide, "brown"), ...hoods(meSide, "brown", 0.14, 0.11),
    box(3.8, 0, 7.6, 0.34, 0.13, "ink"), ...[0.26, 7.4].flatMap(mePier),
    cornice(4.04, "ink", 0.56, 0.43, 18, 0, 7.6), cornice(13.65, "ink", 0.65, 0.37, 39),
  ], signs: [
    { x: 12.8, y: 3.05, w: 10.1, h: 1.33, lines: ["M E R C H A N T S"], font: "slab", bg: "#224d45", ink: "#d8ca9f", out: 0.05, neon: 0 },
    { x: 9.12, y: 0.18, w: 2.63, h: 2.58, lines: ["RESTAURANT", "& BAR"], font: "slab", bg: "#33574b", ink: "#dbcd9d", out: 0.055, neon: 0 },
  ] },
};

// 329 Broadway. The corner cuts back to Fourth Avenue between the two projecting signs.
const hcBays = [2.3, 6.9], hcAvenue = [7.1, 11, 14.4, 17.8, 21.2, 24.6];
const hcDoors = [{ x: 5.5, w: 2.2, h: 2.8, matDepth: 0.86, name: "Honky Tonk Central" }];
const hcGlass = (x: number, y: number, w: number, h: number): Win =>
  ({ x, y, w, h, cols: w > 2.7 ? 3 : 2, panes: "pane", frame: "iron", trim: 0.09, bar: 0.76 });
const hcBlade = (x: number): Sign => ({
  x, y: 4.7, w: 2.28, h: 3.12, lines: ["HONKY", "TONK", "CENTRAL"], blade: 0.62, art: "centralBlade",
  bg: "#151218", ink: "#e3f4ff", tube: "#ff472c", bulbs: true, neon: 1.4,
});
const hcBalcony = (x: number, y: number, half: number): Op[] => {
  const count = Math.round(2 * half / 0.16);
  const post = (at: number, out: number): Op => ({
    k: "wedge", y: y + 0.12, h: 0.93, tone: "ink",
    pts: [[at - 0.016, out - 0.016], [at + 0.016, out - 0.016], [at + 0.016, out + 0.016], [at - 0.016, out + 0.016]],
  });
  return [
    box(x, y, half * 2, 0.12, 0.9, "ink"),
    box(x, y + 1.05, half * 2, 0.055, 0.9, "ink", -0.89),
    ...Array.from({ length: count + 1 }, (_, i) => post(x - half + i * 2 * half / count, 0.88)),
    ...[-half, half].flatMap(dx => [
      box(x + dx, y + 1.05, 0.055, 0.055, 0.9, "ink"),
      ...[0.18, 0.36, 0.54, 0.72].map(out => post(x + dx, out)),
    ]),
  ];
};
const hcCap = (start: number, end: number): Op[] => [
  box((start + end) / 2, 11.8, end - start, 1.75, 0.18, "ink"),
  box((start + end) / 2, 12.97, end - start, 0.13, 0.32, "black"),
  box((start + end) / 2, 13.33, end - start, 0.22, 0.45, "ink"),
];
const honkyTonkCentral: Lot = {
  id: "way/464661797", name: "Honky Tonk Central", side: "S", u: [12.5, 26.3], front: 15.6, depth: 35, height: 13.4, wall: "orange",
  frontRightCut: [4.6, 5],
  extra: { doors: [{ u: 14.8, at: 18.1, face: "N", x: 0, w: 2.1, h: 2.7, unseen: true, name: "Honky Tonk Central" }] },
  windows: [
    hcGlass(2.3, 0.34, 3.6, 3.05), hcGlass(5.5, 2.96, 2.2, 0.43), hcGlass(7.8, 0.34, 1.65, 3.05),
    ...hcBays.flatMap(x => [hcGlass(x, 4.9, 3.6, 3.25), hcGlass(x, 9, 3.6, 2.65)]),
  ],
  ops: [
    ...[0.19, 9.01].map(x => box(x, 0, 0.38, 11.8, 0.29, "orange")),
    box(4.6, 3.51, 0.68, 8.29, 0.24, "orange"),
    ...[4.75, 8.9].flatMap(y => hcBays.flatMap(x => hcBalcony(x, y, 1.96))),
    ...hcCap(0, 9.2), plant(4, 13.4, 9), plant(9, 13.4, 14, 3, 1.4, 2),
  ],
  doors: hcDoors,
  signs: [
    hcBlade(8.96),
    { x: 5.5, y: 3.62, w: 2.02, h: 0.78, lines: ["HONKY TONK", "CENTRAL"], font: "west", bg: "#2d201e", ink: "#fff0d8", out: 0.28, neon: 0.65 },
    { x: 2.3, y: 2.81, w: 1.4, h: 0.38, lines: ["LIVE MUSIC"], font: "script", bg: "#171625", ink: "#eef2ff", tube: "#42a6ff", out: 0.1, neon: 1.1 },
  ],
  flank: {
    at: "right",
    windows: hcAvenue.flatMap(x => [hcGlass(x, 0.76, 2.6, 2.6), hcGlass(x, 4.9, 2.8, 3.1), hcGlass(x, 9, 2.8, 2.65)]),
    ops: [
      ...[5.25, 8.95].map(x => box(x, 0, 0.5, 11.8, 0.27, "orange")),
      ...[4.75, 8.9].flatMap(y => hcBalcony(7.1, y, 1.55)),
      ...hcCap(5, 9.2),
      ...hcAvenue.slice(1).map(x => box(x, 0, 2.8, 0.7, 0.09, "ink")),
      box(22.1, 13.24, 25.8, 0.17, 0.12, "brown"),
    ],
    signs: [
      hcBlade(5.24),
      { x: 30.55, y: 5, w: 7.85, h: 6.4, lines: ["HONKY", "TONK", "CENTRAL"], shape: "letters", font: "west", bg: "transparent", ink: "#39231a", out: 0.04, neon: 0 },
    ],
  },
};

// two pairs of tall windows on each floor, after Google Earth
const hxWin = [2.05, 5.45].map((x): Win => ({ x, y: 9.0, w: 2.3, h: 2.5, arch: 1.15, round: true, cols: 2, panes: "slim", frame: "iron", trim: 0.12 })), hxLow = [2.05, 5.45].map((x): Win => ({ x, y: 5.4, w: 2.3, h: 2.3, cols: 2, panes: "sash", frame: "iron", trim: 0.12 }));
const hxDoors = [{ x: 3.75, w: 1.8, h: 2.7, name: "Honky Tonk Central" }];
// The playable bar still spans this lot. Preserve its entry and upper openings.
const hxCrown = (rise: number) => Array.from({ length: 17 }, (_, i): [number, number] =>
  [3.75 + 1.48 * Math.cos(i * Math.PI / 16), 13.2 + rise + 1.28 * Math.sin(i * Math.PI / 16)]);
const centralAnnex: Lot = {
  id: "way/464661805", name: "Nashville Gifts (325 Broadway)", side: "S", u: [26.3, 33.8], front: 15.6, depth: 28, height: 13.2, wall: "red",
  ...join(shopfront(7.5, 4.0, "ink", 3, hxDoors, { base: 0.4 }), { windows: [...hxWin, ...hxLow], ops: [
    ...hoods(hxWin, "ink", 0.15, 0.11), ...sills([...hxWin, ...hxLow], "trimCream"),
    ...hxWin.flatMap(({ x }) => [
      box(x, 10.32, 2.28, 0.065, 0.06, "ink"),
      ...[-1, 1].map((d): Op => ({ k: "poly", out: 0.055, thick: 0.08, tone: "ink",
        pts: [[x - 0.04, 10.35], [x + 0.04, 10.35], [x + d * 0.8 + 0.04, 11.15], [x + d * 0.8 - 0.04, 11.15]] })),
    ]),
    box(3.75, 13.13, 7.5, 0.1, 0.18, "ink"),
    { k: "poly", pts: hxCrown(0), out: 0.21, thick: 0.48, tone: "red" },
    { k: "poly", pts: hxCrown(0.1), out: 0.19, thick: 0.44, tone: "ink" },
    box(3.75, 13.32, 0.89, 0.45, 0.24, "tan"), box(3.75, 14.45, 0.62, 0.19, 0.29, "dark"),
    ...[0.32, 7.18].flatMap(x => [box(x, 13.16, 0.6, 0.3, 0.16, "red"), box(x, 13.46, 0.64, 0.09, 0.22, "ink")]),
    ...[0.15, 2.49, 5.01, 7.35].map(x => box(x, 0, 0.16, 4.78, 0.19, "trimWhite")),
    box(3.75, 3.43, 7.36, 0.08, 0.2, "trimWhite"), box(3.75, 3.46, 5.53, 1.22, 0.15, "ink"),
    box(3.75, 4.68, 7.42, 0.16, 0.24, "trimWhite"), plant(3, 13, 14, 2.4),
  ] }),
  doors: hxDoors, signs: [
    { x: 3.75, y: 3.54, w: 3.85, h: 1.04, lines: ["NASHVILLE", "GIFTS"], font: "tall", bg: "#19161a", ink: "#fffaf2", out: 0.2, neon: 0.4 },
    { x: 3.75, y: 4.94, w: 1.04, h: 3.85, lines: ["NASHVILLE", "GIFTS"], art: "nashvilleGiftsBlade", blade: 0.28, body: [0.11, 0.89, 0.005, 0.995], bg: "#fff7e9", ink: "#a81132", neon: 0.65 },
  ],
};

// 323 Broadway. The display projects between the shop entrance and the
// solid mail door. Only the glass door is a destination.
const showcaseSashes = row(0.36, 5.34, 3, 4.57, 0.83, 2.14, { cols: 2, panes: "sash", frame: "iron", trim: 0.07 });
const showcase: Lot = {
  id: "way/464661801", name: "Music City Showcase", side: "S", u: [33.8, 39.5], front: 15.7, depth: 35, height: 8.6, wall: "red",
  notch: { x: [0.19, 5.27], back: 0.78, h: 2.53 },
  blocks: [{ x: [1.32, 4.03], back: [0, 0.78], top: 2.53, wall: "dark" }],
  doors: [{ x: 0.75, back: 0.78, w: 0.9, h: 2.19, name: "Music City Showcase" }],
  windows: [...showcaseSashes, { x: 2.67, y: 0.38, w: 2.46, h: 2.04, cols: 2, frame: "iron", panes: "pane", trim: 0.06 }],
  ops: [
    box(2.85, 8.48, 5.7, 0.13, 0.15, "dark"), ...sills(showcaseSashes, "dark"),
    box(2.67, 0, 2.72, 0.31, 0.08, "stone"),
    box(4.65, 0, 1.22, 2.47, -0.71, "ink", 0.78), box(4.65, 0.05, 1.01, 2.14, -0.66, "wood", 0.74),
    box(4.26, 0.98, 0.065, 0.16, -0.61, "brass", 0.68),
    ...Array.from({ length: 9 }, (_, i): Op => ({ k: "box", x: 0.17 + (i + 0.5) * 0.57, y: 0.01, w: 0.56, h: 0.05, out: 0.38, back: 0.78, tone: "stone" })),
    box(2.85, 2.53, 5.64, 1.88, 0.17, "dark"), box(2.85, 2.65, 5.38, 1.62, 0.2, "trimCream"),
    box(2.85, 2.5, 5.62, 0.17, 0.39, "dark", 0.77), box(2.85, 2.54, 5.54, 0.09, 0.41, "mint"),
    ...[0.78, 2.65, 4.63].map(x => box(x, 2.46, 0.22, 0.04, 0.29, "trimCream")),
    ...[0.12, 1.33, 4.02, 5.44].flatMap(x => [
      box(x, 0, 0.13, 2.5, 0.16, "dark"),
      ...Array.from({ length: 7 }, (_, i) => box(x, 0.12 + i * 0.34, 0.09, 0.26, 0.19, "mint")),
    ]),
    ...[0.15, 5.55].flatMap(x => [box(x, 2.55, 0.26, 1.85, 0.28, "dark"),
      ...Array.from({ length: 4 }, (_, i) => box(x, 2.69 + i * 0.4, 0.18, 0.34, 0.31, "mint"))]),
    ...[0.15, 1.94, 3.76, 5.55].flatMap(x => [
      box(x, 4.29, 0.27, 0.43, 0.29, "dark"), box(x, 4.39, 0.17, 0.22, 0.31, "mint"), box(x, 4.45, 0.09, 0.11, 0.32, "gold"),
    ]),
    plant(3, 8.3, 16),
  ],
  signs: [
    { x: 2.85, y: 2.72, w: 5, h: 1.48, lines: ["MUSIC CITY", "SHOWCASE"], art: "musicCityShowcase", px: 96, out: 0.23, bg: "#efddc8", ink: "#f1cd91", neon: 0.32 },
    { x: 4.65, y: 1.23, w: 0.54, h: 0.12, lines: ["323 MAIL"], out: -0.64, bg: "#291c19", ink: "#fff9ec" },
    { x: 2.02, y: 1.87, w: 0.76, h: 0.34, lines: ["OPEN"], shape: "oval", out: 0.08, bg: "#211a22", ink: "#ff6650", tube: "#fb3b36", neon: 1.2 },
  ],
};
// 321 Broadway. The sign hangs beside Music City Showcase, leaving the
// painted brick over the central entry clear.
const bootDisplays = [1.08, 5.02];
const bettyBoots: Lot = {
  id: "way/464661809", name: "Betty Boots", side: "S", u: [39.5, 45.6], front: 15.7, depth: 33, height: 11.7,
  wall: "pink", paintedBrick: true,
  notch: { x: [1.99, 4.11], back: 1.08, h: 3.47 },
  doors: [{ x: 3.05, w: 1.62, h: 2.52, back: 1.08, name: "Betty Boots" }],
  windows: [
    ...bootDisplays.flatMap((x): Win[] => [
      { x, y: 0.49, w: 1.46, h: 2.14, panes: "pane", frame: "limestone", trim: 0.065 },
      { x, y: 2.81, w: 1.46, h: 0.59, panes: "pane", frame: "limestone", trim: 0.065 },
    ]),
    { x: 3.05, y: 2.82, w: 1.76, h: 0.57, deep: -1.08, panes: "pane", frame: "limestone", trim: 0.06 },
  ],
  ops: [
    ...bootDisplays.flatMap(x => [
      box(x, 0, 1.72, 0.43, 0.1, "tan"), box(x, 0.09, 1.34, 0.27, 0.13, "trimCream"),
      box(x, 0.13, 1.26, 0.19, 0.15, "tan"), box(x, 2.67, 1.72, 0.1, 0.15, "trimCream"),
    ]),
    ...[0.17, 1.98, 4.12, 5.93].flatMap(x => [
      box(x, 0, 0.24, 3.52, 0.17, "tan"),
      ...[0.14, 2.8].flatMap(y => {
        const h = y < 1 ? 2.44 : 0.61;
        return [box(x, y, 0.16, h, 0.19, "trimCream"), box(x, y + 0.04, 0.1, h - 0.08, 0.2, "tan")];
      }),
    ]),
    box(3.05, 3.47, 5.99, 0.11, 0.2, "tan", 1.08),
    box(3.05, 3.58, 6.08, 0.05, 0.23, "dark"),
    ...[2.56, 3.54].map(x => box(x, 3.43, 0.24, 0.04, -0.35, "trimWhite", 0.54)),
    box(3.05, 6.28, 0.84, 1.48, 0.045, "dark"), box(3.05, 6.17, 0.97, 0.11, 0.1, "pink"),
    ...Array.from({ length: 11 }, (_, i) => box(3.05, 6.38 + i * 0.12, 0.74, 0.044, 0.073, "steel")),
    box(3.05, 11.58, 6.1, 0.14, 0.15, "dark"), plant(3, 11.7, 9),
  ],
  signs: bothWays({ x: 5.61, y: 3.82, w: 2.35, h: 4.5, lines: ["BETTY", "BOOTS"], art: "bettyBoots",
    blade: 0.24, body: [0.1, 0.91, 0.04, 0.27], bg: "#14181f", ink: "#e8302a", tube: "#ff4b5e", neon: 1.3, px: 86 }),
};

// The two 317 Broadway parcels share a blade at the seam. On the south
// side local x increases toward Betty Boots, away from the river.
const brewUpper = (top: number) => {
  const windows = [top - 6.92, top - 3.72].flatMap(y =>
    row(0.66, 7.24, 3, y, 1.13, 2.45, { cols: 1, panes: "sash", frame: "iron", trim: 0.07 }));
  return { windows, ops: [
    ...sills(windows, "ink", 0.075, 0.09),
    box(3.95, top - 0.27, 7.9, 0.27, 0.23, "ink"),
    box(3.95, top - 0.36, 7.9, 0.09, 0.3, "dark"),
    box(3.95, top - 0.64, 7.55, 0.28, 0.14, "copperRed"),
    ...[0.36, 7.54].map(x => box(x, top - 1.09, 0.38, 0.47, 0.14, "copperRed")),
  ] };
};
// The river half stands 7 cm lower on the grade. Keep the cornice, fascia
// and awnings level across the two doors at the parcel line.
const brewhouse: Lot = {
  id: "way/464661774", name: "Broadway Brewhouse", side: "S", u: [53.5, 61.4], front: 15.9, depth: 46,
  height: 11.57, wall: "cream", brickFinish: "brick_house_buff",
  notch: { x: [5.95, 7.35], back: 0.61, h: 2.94 },
  doors: [{ x: 6.65, w: 1.14, h: 2.5, back: 0.61, name: "Broadway Brewhouse" }],
  ...join(brewUpper(11.57), {
    windows: row(0.28, 5.88, 4, 0.79, 1.22, 1.97, { cols: 1, panes: "pane", frame: "iron", trim: 0.06 }),
    ops: [
      box(3.95, 2.94, 7.9, 1.56, 0.12, "ink"), box(3.95, 4.46, 7.9, 0.08, 0.18, "black"),
      box(2.975, 0, 5.95, 2.96, 0.08, "dark"), box(7.625, 0, 0.55, 2.96, 0.15, "ink"),
      ...[0.28, 1.68, 3.08, 4.48, 5.88].map(x => box(x, 0, 0.13, 2.96, 0.15, "ink")),
      box(3.08, 0.65, 5.73, 0.085, 0.2, "ink"), box(3.08, 1.31, 5.73, 0.055, 0.22, "ink", -0.2),
      ...Array.from({ length: 31 }, (_, i) => box(0.28 + (i + 1) * 0.175, 0.73, 0.03, 0.58, 0.19, "ink", -0.21)),
      awning(3.87, 2.71, 7.48, "ink", 1.27, 0.61),
      plant(4, 11.57, 18, 2.4),
    ],
  }),
  signs: [
    { x: 5.18, y: 2.03, w: 0.83, h: 0.34, lines: ["OPEN"], shape: "oval", bg: "#151420", ink: "#ffc8ed", tube: "#ec79c9", out: 0.16, neon: 1 },
    { x: 3.95, y: 5.04, w: 0.86, h: 0.35, lines: ["PACIFICO"], font: "tall", bg: "#16171b", ink: "#ffeab6", tube: "#ff922f", out: 0.12, neon: 0.8 },
    { x: 6.14, y: 5.12, w: 0.83, h: 0.54, lines: ["BUD", "LIGHT"], font: "sans", bg: "#101c38", ink: "#eef7ff", tube: "#4576ff", out: 0.12, neon: 0.9 },
  ],
};
const mojo: Lot = {
  id: "way/464661783", name: "Broadway Brewhouse & Mojo Grill", side: "S", u: [45.6, 53.5], front: 15.9, depth: 36,
  height: 11.5, wall: "cream", brickFinish: "brick_house_buff",
  notch: { x: [0.09, 1.49], back: 0.61, h: 2.87 },
  doors: [{ x: 0.79, w: 1.14, h: 2.5, back: 0.61, name: "Broadway Brewhouse & Mojo Grill" }],
  ...join(brewUpper(11.5), {
    windows: row(1.56, 7.66, 4, 0.72, 1.34, 1.97, { cols: 1, panes: "pane", frame: "iron", trim: 0.06 }),
    ops: [
      box(3.95, 2.87, 7.9, 1.56, 0.12, "ink"), box(3.95, 4.39, 7.9, 0.08, 0.18, "black"),
      box(4.69, 0, 6.42, 2.89, 0.08, "dark"), box(4.62, 0.58, 6.27, 0.085, 0.17, "ink"),
      ...[0.085, 1.55, 3.08, 4.61, 6.14, 7.68].map(x => box(x, 0, 0.13, 2.9, 0.15, "ink")),
      awning(4.03, 2.64, 7.48, "ink", 1.27, 0.61),
      plant(4, 11.5, 18, 2.4),
    ],
  }),
  signs: bothWays({ x: 0.16, y: 4.48, w: 3.55, h: 1.87, lines: ["BROADWAY", "BREWHOUSE", "& MOJO"],
    art: "brewBlade", body: [0, 0.84, 0, 1], blade: 0.12, bg: "#13161d", ink: "#cfe6ff", tube: "#397aff", neon: 1.1, px: 72 }),
};
// Two banks of double sash windows above a bowed red marquee at 307 Broadway.
const alWin = [4.95, 9.1].flatMap(y => [1.92, 4.13, 6.34, 9.67, 11.98, 14.29].map((x): Win => ({
  x, y, w: x < 8 ? 1.48 : 1.88, h: 2.85, cols: 2, panes: "pane", frame: "teal", trim: 0.105, bar: 0.56,
})));
// Keep each prism convex so its flat ends face the street from both angles.
const alMarquee = (y: number, h: number, lip: number, tone: "ink" | "awningRed"): Op[] => {
  const out = 0.52 + lip;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const t = 1 - i / 8;
    return [8.05 + t * 6.2, out + 0.94 * (1 - t * t)] as const;
  });
  return [
    { k: "wedge", y, h, tone, pts: [[1.85, 0], [14.25, 0], ...arc] },
    ...[0.925, 15.175].map(x => box(x, y, 1.85, h, out, tone)),
  ];
};
export const ALDEAN_STAIRS = "Aldean's downstairs";
export const ALDEAN_STOOLS = [2, 3.15, 4.3, 5.45, 6.6, 7.75, 8.9, 10.05];
const alDoors = [{ x: 8.05, w: 2.4, h: 2.8, matDepth: 1.1, name: "Jason Aldean's Kitchen + Rooftop Bar" }];
const aldean: Lot = {
  id: "way/464661784", name: "Jason Aldean's Kitchen + Rooftop Bar", side: "S", u: [75.5, 91.6], front: 15.5, depth: 42, frontDepth: 23, height: 13.8, wall: "red",
  blocks: [{ x: [-24.7, 0], back: [16.2, 42], top: 19.3, wall: "red" }, { x: [0, 16.1], back: [23, 42], top: 19.3, wall: "red" }],
  extra: { doors: [{ u: 76.925, at: 38.5, face: "N", x: 0, y: 13.86, w: 2, h: 2.5, name: ALDEAN_STAIRS }] },
  ...join(shopfront(16.1, 3.36, "ink", 5, alDoors, { base: 0.32, beam: 0.37, transom: 0.8, cols: 0.93 }), { windows: alWin, ops: [
    ...sills(alWin, "red", 0.11, 0.14),
    ...[0.35, 8.05, 15.75].flatMap(x => [
      box(x, 4.5, 0.6, 8.6, 0.18, "red"), box(x, 12.16, 0.78, 0.14, 0.27, "red"),
      box(x, 12.31, 0.78, 0.54, 0.24, "red"),
    ]),
    ...[4.18, 11.92].flatMap(cx => [-2.6, -1.3, 0, 1.3, 2.6].map(dx => box(cx + dx, 12.45, 1.05, 0.46, 0.13, "red"))),
    box(8.05, 8.25, 16.1, 0.11, 0.12, "red"), box(8.05, 12.99, 16.1, 0.13, 0.21, "red"), cornice(13.29, "red", 0.51, 0.31),
    ...[6.63, 9.47].map(x => box(x, 0, 0.33, 3.05, 0.32, "ink")),
    box(8.05, 2.8, 2.65, 0.23, 0.27, "ink"),
    ...alMarquee(3.01, 0.09, 0.06, "ink"), ...alMarquee(3.1, 0.76, 0, "awningRed"), ...alMarquee(3.86, 0.11, 0.07, "ink"),
    box(8.05, 3.97, 16.1, 0.66, 0.26, "ink"), box(8.05, 4.63, 16.1, 0.12, 0.47, "ink"),
    ...Array.from({ length: 9 }, (_, i) => box(0.25 + i * 1.95, 3.98, 0.19, 0.63, 0.34, "ink")),
    ...Array.from({ length: 65 }, (_, i) => box(0.21 + i * 0.245, 4.65, 0.075, 0.075, 0.52, "trimCream")),
    ...[5.7, 8.05, 10.4].map(x => box(x, 2.975, 0.8, 0.04, 1.03, "trimCream", -0.53)),
    { k: "deck", x0: 0.4, x1: 15.7, from: 0.8, to: 22.95, y: 13.8, tone: "deckWood", rail: "ink", tables: 8 }, ...[2, 6, 10, 14].map((x) => plant(x, 19.3, 24, 2.8, 1.4, 2))] }),
  doors: alDoors,
  signs: [
    { x: 3.12, y: 16.78, w: 4.5, h: 1, lines: ["JASON"], font: "slab", bg: "#201818", ink: "#fff4d7", out: -22.82, neon: 1.4 },
    { x: 8.5, y: 16.78, w: 5.4, h: 1, lines: ["ALDEAN'S"], font: "slab", bg: "#201818", ink: "#fff4d7", out: -22.82, neon: 1.4 },
    { x: 12.35, y: 16.78, w: 1.68, h: 0.87, lines: ["ROOFTOP"], font: "tall", bg: "#241514", ink: "#ff6754", tube: "#ff5145", out: -22.82, neon: 1.4 },
    { x: 14.675, y: 16.54, w: 2.1, h: 0.5, lines: ["DOWNSTAIRS"], font: "tall", bg: "#201419", ink: "#ffdfaa", out: -22.85, neon: 1 },
    { x: 8.05, y: 3.96, w: 8.7, h: 1.94, lines: ["JASON ALDEAN'S"], font: "tall", shape: "letters", bg: "transparent", ink: "#ff4147", tube: "#ff2739", out: 1.48, neon: 1.5 },
    { x: 8.05, y: 3.12, w: 7.7, h: 0.71, lines: ["KITCHEN + ROOFTOP BAR"], font: "sans", shape: "letters", bg: "transparent", ink: "#c5e7ff", tube: "#81caff", out: 1.49, neon: 1.2 },
    { x: 6.63, y: 1.04, w: 0.3, h: 0.62, lines: ["MENU", "•••", "•••"], font: "slab", bg: "#efdfbd", ink: "#261617", out: 0.35 },
  ],
  flank: { at: "right", windows: [], ops: [box(21, 3.8, 42, 0.4, 0.14, "ink")], signs: [] },
};

const poWin = [5.1, 10.0].flatMap((y) => row(0.6, 12.4, 6, y, 1.2, 3.3, { arch: 0.6, round: true, cols: 1, panes: "sash", frame: "iron" }));
const ptDoors = [{ x: 6.5, w: 2.4, h: 2.8, name: "Posty's" }];
const postys: Lot = {
  id: "way/1343832629", name: "Posty's", side: "S", u: [91.6, 104.6], front: 15.6, depth: 16, height: 15.8, wall: "red",
  ...join(shopfront(13, 4.0, "ink", 5, ptDoors, { base: 0.4, beamTone: "gold" }), { windows: poWin, ops: [...hoods(poWin, "red", 0.26, 0.2), ...sills(poWin, "red", 0.2, 0.22), box(6.5, 4.0, 13, 0.7, 0.32, "wood"), box(6.5, 8.95, 13, 0.3, 0.24, "red"), ...[0.3, 12.7].map((x) => box(x, 4.7, 0.6, 10.2, 0.22, "red")), cornice(14.7, "red", 0.7, 0.36, 18), cornice(15.4, "green", 0.4, 0.6), ...Array.from({ length: 21 }, (_, i) => box(0.5 + i * 0.6, 3.9, 0.1, 0.12, 0.5, "gold")), ...[2.5, 4.5, 6.5, 8.5, 10.5].map((x) => box(x, 5.1, 0.3, 9.4, 0.12, "red")), { k: "deck", x0: 0.4, x1: 12.6, from: 0.8, to: 15.4, y: 15.8, tone: "turf", rail: "ink", turf: true, umbrellas: { tone: "ink", n: 3 }, tables: 6 }] }),
  doors: ptDoors, signs: [{ x: 6.5, y: 4.04, w: 5.2, h: 0.62, lines: ["POSTY'S"], font: "west", bg: "#3b2413", ink: "#ffd447", tube: "#ffc21f", bulbs: true, out: 0.36, neon: 1.3 }, { x: 1.0, y: 5.0, w: 1.9, h: 5.4, lines: ["POSTY'S", "NASHVILLE"], blade: 0.4, shape: "arrow", bg: "#23160d", ink: "#ffd447", tube: "#ffb91f", bulbs: true, neon: 1.4 }],
};

// Former American National Bank at 301 Broadway. The two straight elevations meet at the bank entrance.
const lkRadius = 3.45, lkEntry = lkRadius * (1 - Math.SQRT1_2);
const bankBays = (length: number, n: number) => row(lkRadius, length - 0.3, n, 1.35, 1.72, 4.76, { cols: 3, panes: "grid", frame: "iron", trim: 0.11 });
const lkBar = (x: number, out: number, title: string, y = 12): Sign => ({
  x, y, out, w: 2.83, h: 0.59, lines: [title], ink: "#ffcd75", bg: "#231e21", font: "slab", neon: 0.9, px: 49,
});
const lkGlass = { y: 8.81, w: 2.85, h: 3, cols: 3, panes: "grid", frame: "iron" } as const;
const lukes: Lot = {
  id: "way/464661828", name: "Luke's 32 Bridge", side: "S", u: [104.6, 116.3], front: 15.7, depth: 16, height: 8.6, wall: "stone",
  frontLeftRadius: lkRadius,
  windows: bankBays(11.7, 3),
  doors: [{ x: lkEntry, back: lkEntry, w: 2.35, h: 3.1, unseen: true }],
  ops: [
    { k: "deck", x0: 1.45, x1: 7.6, from: 1.45, to: 10, y: 8.6, tone: "deckWood", tables: 5 },
    ...[2.4, 5.4, 8.4].map((back): Op => ({ k: "umbrella", x: 2.4, back, y: 8.7, r: 1.35, tone: "brass", tone2: "gold" })),
  ],
  blocks: [
    { x: [0, 11.7], back: [10, 16], y0: 8.6, top: 13.8, wall: "red" },
    { x: [7.6, 11.7], back: [0, 10], y0: 8.6, top: 13.8, wall: "red" },
    { x: [5.2, 10.6], back: [10.7, 15.4], y0: 13.8, top: 16.18, wall: "red" },
  ],
  extra: { windows: [
    ...[2, 5.56].map(x => ({ ...lkGlass, x, u: 116.3 - x, at: 25.7, face: "N" as const })),
    ...[1.88, 5.09, 8.3].map(x => ({ ...lkGlass, x, u: 108.7, at: 15.7 + x, face: "E" as const })),
    { ...lkGlass, x: 7.9, u: 108.4, at: 26.4, y: 13.97, h: 1.21, face: "N" },
  ] },
  signs: [
    ...bothWays({ art: "lukeBlade", blade: 0.42, x: 3.39, y: 3.52, w: 2.5, h: 6.1, body: [0.32, 0.58, 0.14, 0.88], lines: ["LUKE'S", "32 BRIDGE"], bg: "#311926", ink: "#ffcd75", neon: 1.15, px: 62 }),
    { x: lkEntry, y: 7.91, cant: -45, w: 2.65, h: 0.76, out: -0.82, lines: ["THE AMERICAN", "NATIONAL BANK"], font: "west", bg: "transparent", ink: "#796957", neon: 0, px: 60 },
    { x: lkEntry, y: 7.02, cant: -45, w: 2.9, h: 0.31, out: -0.52, lines: ["301 BROADWAY BRANCH"], font: "west", bg: "transparent", ink: "#715f50", neon: 0, px: 60 },
    lkBar(2, -9.88, "LUKE BRYAN"), lkBar(5.56, -9.88, "32 BRIDGE"), lkBar(7.9, -10.58, "LUKE BRYAN", 15.25),
  ],
  flank: { at: "left", windows: bankBays(16, 4), signs: [lkBar(1.88, -7.48, "32 BRIDGE"), lkBar(5.09, -7.48, "LUKE BRYAN"), lkBar(8.3, -7.48, "32 BRIDGE")] },
};

// Kid Rock's at Third. The masonry runs the full depth. Only the rooftop bar steps in.
// The second and third floors have folding window walls behind flush iron guards.
const krDoors = [{ x: 8.3, w: 2.6, h: 2.8, name: "Kid Rock's Big Honky Tonk" }];
const krSideDoors = [{ x: 21, w: 2, h: 2.6, name: "Kid Rock's Big Honky Tonk" }];
const krBays = (width: number, count: number) => {
  const windows: Win[] = [], ops: Op[] = [];
  for (const { x, w } of row(0.5, width - 0.5, count, 0, 3.35, 1)) {
    for (const y of [4.56, 8.37, 12.18]) {
      windows.push({ x, y, w, h: 3.08, cols: 4, panes: "grid", frame: "iron", trim: 0.085 });
      if (y > 12) continue;
      ops.push(box(x, y - 0.08, w + 0.12, 0.1, 0.22, "ink"), box(x, y + 0.98, w, 0.07, 0.22, "ink", -0.21));
      for (let i = -9; i <= 9; i++) ops.push(box(x + i * 0.18, y, 0.036, 0.99, 0.2, "ink", -0.22));
    }
  }
  for (const x of [0.26, width - 0.26]) ops.push(box(x, 0, 0.52, 15.65, 0.21, "stone"));
  ops.push(box(width / 2, 15.55, width, 0.54, 0.31, "ink"), box(width / 2, 16.09, width, 0.16, 0.53, "black"));
  return { windows, ops };
};
const krThird = join(shopfront(37, 4, "ink", 9, krSideDoors, { x0: 0.5, x1: 36.5, base: 0.28, cols: 0.87, transom: 0.78 }), krBays(37, 9));
const kidRock: Lot = {
  id: "way/1343827098", name: "Kid Rock's Big Honky Tonk & Steakhouse", side: "S", u: [131.9, 148.5], front: 15.8, depth: 37, height: 16.6, wall: "red",
  blocks: [{ x: [0.4, 16.2], back: [9, 37], y0: 16.6, top: 20.4, wall: "white" }],
  ...join(shopfront(16.6, 4, "ink", 5, krDoors, { x0: 0.5, x1: 16.1, base: 0.28, cols: 0.8, transom: 0.78 }), krBays(16.6, 4), { windows: [], ops: [
    { k: "deck", x0: 0.4, x1: 16.2, from: 0.6, to: 8.6, y: 16.6, tone: "deckWood", rail: "ink", umbrellas: { tone: "violet", n: 6 }, tables: 6 },
    plant(8, 20.4, 18, 5, 1.8, 6), plant(12, 20.4, 28, 3, 1.4, 3),
  ] }),
  doors: krDoors,
  signs: [
    { x: 8.3, y: 3.49, w: 10.8, h: 0.46, lines: ["KID ROCK'S BIG HONKY TONK & STEAKHOUSE"], font: "west", bg: "#101010", ink: "#ffffff", out: 0.24, neon: 0.8 },
    ...bothWays({ art: "kidBlade", px: 56, x: 16.2, y: 4.5, w: 3.2, h: 10.5, blade: 0.45, body: [0.36, 0.65, 0.12, 0.88], lines: ["KID ROCK’S", "HONKY TONK"], bg: "#191719", ink: "#fff5ce", neon: 1.4 }),
  ],
  flank: { at: "right", ...krThird, doors: krSideDoors },
};

const stWin = [4.8, 8.2, 11.6].flatMap((y) => row(0.7, 7.5, 3, y, 1.05, 1.9, { cols: 1, panes: "sash", frame: "iron" }));
const stDoors = [{ x: 4.1, w: 1.8, h: 2.6, name: "Kid Rock's (east door)" }];
const n219: Lot = {
  id: "way/1343827097", name: "219 Broadway", side: "S", u: [148.5, 156.7], front: 15.9, depth: 36.5, frontDepth: 12, height: 14.9, wall: "brown",
  blocks: [{ x: [0, 8.2], back: [12, 36.5], top: 19.8, wall: "white" }],
  ...join(shopfront(8.2, 3.6, "ink", 3, stDoors, { base: 0.5 }), { windows: stWin, ops: [...sills(stWin, "brown"), ...hoods(stWin, "brown", 0.2, 0.12), box(4.1, 3.6, 8.2, 0.7, 0.24, "ink"), cornice(13.8, "brown", 0.5, 0.3, 16), cornice(14.3, "brown", 0.8, 0.6, 9)] }),
  doors: stDoors, signs: [{ x: 4.1, y: 3.66, w: 4.6, h: 0.56, lines: ["MERCH & MORE"], bg: "#1a1a1a", ink: "#e9e2d0", out: 0.28, neon: 0.6 }],
};

const jrWin = [4.6, 8.4, 12.2, 16.0].flatMap((y) => row(0.9, 12.8, 3, y, 3.3, 3.1, { cols: 3, panes: "pane", frame: "iron", trim: 0.1, bar: 0.36 }));
const jrDoors = [{ x: 6.85, w: 2.6, h: 2.8, name: "Jelly Roll's Goodnight Nashville" }];
const goodnight: Lot = {
  id: "way/464661807", name: "Jelly Roll's Goodnight Nashville", side: "S", u: [156.7, 170.4], front: 16, depth: 36.5, frontDepth: 13, height: 20.6, wall: "red",
  blocks: [{ x: [0.4, 13.3], back: [13, 36.5], top: 27.6, wall: "slate" }],
  ...join(shopfront(13.7, 3.9, "ink", 4, jrDoors, { base: 0.3 }), { windows: jrWin, ops: [...[0.4, 4.85, 8.85, 13.3].map((x) => box(x, 0, 0.8, 20.2, 0.34, "red")), ...[7.75, 11.55, 15.35].map((y) => box(6.85, y, 13.7, 0.5, 0.2, "steel")), box(6.85, 3.9, 13.7, 0.6, 0.38, "ink"), box(6.85, 19.2, 13.7, 1.4, 0.38, "red"), cornice(20.4, "trimWhite", 0.24, 0.46), { k: "deck", x0: 0.5, x1: 13.2, from: 0.7, to: 12.6, y: 20.6, tone: "deckWood", rail: "steel", umbrellas: { tone: "ink", n: 3 }, tables: 6 }, plant(6, 27.6, 22, 6, 1.6, 4)] }),
  doors: jrDoors,
  signs: [{ x: 6.85, y: 3.94, w: 10.2, h: 0.54, lines: ["JELLY ROLL'S GOODNIGHT NASHVILLE"], font: "slab", bg: "#121214", ink: "#ffffff", tube: "#a45bff", out: 0.42, neon: 1.1 }, { x: 8.85, y: 4.8, w: 1.37, h: 9.4, lines: ["GOODNIGHT NASHVILLE"], font: "slab", blade: 0.5, stacked: true, bg: "#1b1030", ink: "#ffd76a", tube: "#b26bff", bulbs: true, neon: 1.4 }],
};

const btWin: Win[] = [{ x: 2.1, y: 5.0, w: 1.5, h: 1.3, cols: 2, panes: "sash", frame: "door" }, { x: 4.8, y: 5.0, w: 1.5, h: 1.3, cols: 2, panes: "sash", frame: "door" }], btDoors = [{ x: 3.9, w: 1.8, h: 2.5, name: "Bootleggers Inn" }];
const bootleggers: Lot = {
  id: "way/464661769", name: "Bootleggers Inn", side: "S", u: [170.4, 177.2], front: 16.1, depth: 30, height: 8.4, wall: "wood",
  ...join(shopfront(6.8, 3.0, "plank", 3, btDoors, { base: 0.8, frame: "door" }), { windows: btWin, ops: [box(3.4, 3.0, 6.8, 0.3, 0.3, "plank"), ...Array.from({ length: 17 }, (_, i): Op => box(0.2 + i * 0.4, 3.3, 0.36, 5.2 + 0.12 * ((i * 3) % 4), 0.07 + 0.03 * (i % 2), i % 3 ? "wood" : "plank")), plant(3, 8.2, 14)] }),
  doors: btDoors, signs: [{ x: 3.3, y: 3.6, w: 5.6, h: 1.1, lines: ["BOOTLEGGERS"], font: "west", bg: "#241a12", ink: "#f0dfb8", tube: "#ff9b3d", out: 0.18, neon: 0.8 }, { x: 5.8, y: 1.0, w: 1.5, h: 1.9, lines: ["WANTED", "someone to close", "their tab"], bg: "#e8d9b0", ink: "#3b2a18", out: 0.3, neon: 0 }, { x: 0.9, y: 4.5, w: 0.9, h: 3.4, lines: ["MOONSHINE"], font: "west", blade: 0.3, stacked: true, bg: "#1f1712", ink: "#ffe08a", tube: "#ffb347", neon: 1.1 }],
};

const wrWin = [4.8, 8.0].flatMap((y) => row(0.7, 29.1, 6, y, 3.9, 2.4, { cols: 4, panes: "grid", frame: "white", trim: 0.1 }));
const wrDoors = [{ x: 15, w: 2.4, h: 2.7, name: "Whiskey River Saloon" }, { x: 26, w: 1.6, h: 2.5, name: "Whiskey River Saloon" }];
const whiskeyRiver: Lot = {
  id: "way/267480814", name: "Whiskey River Saloon", side: "S", u: [213, 242.8], front: 15.8, depth: 45.8, frontDepth: 11, height: 12.1, wall: "dark",
  blocks: [{ x: [0, 29.8], back: [11, 38], top: 16.8, wall: "dark" }],
  ...join(shopfront(29.8, 3.4, "ink", 8, wrDoors, { base: 0.6 }), { windows: wrWin, ops: [box(14.9, 3.4, 29.8, 1.05, 0.26, "ink"), ...row(0.7, 29.1, 6, 0, 1, 1).map((w) => awning(w.x, 2.4, 4.1, "ink", 1.2, 0.85)), ...sills(wrWin, "dark", 0.18, 0.18), ...row(0, 29.8, 7, 0, 1, 1).map((_, i) => box(0.3 + i * 4.87, 4.4, 0.6, 7, 0.18, "dark")), cornice(11.2, "dark", 0.9, 0.4, 36), { k: "deck", x0: 0.5, x1: 29.3, from: 0.8, to: 10.6, y: 12.1, tone: "deckWood", rail: "ink", umbrellas: { tone: "tan", n: 6 }, tables: 12 }, plant(8, 16.8, 20, 4, 1.6, 3), plant(20, 16.8, 22, 4, 1.6, 3)] }),
  doors: wrDoors, signs: [{ x: 14.9, y: 3.46, w: 14, h: 0.92, lines: ["WHISKEY RIVER SALOON"], font: "west", bg: "#17181b", ink: "#f5f2ea", tube: "#ffcf7a", out: 0.3, neon: 1.1 }, { x: 28.6, y: 4.6, w: 1.2, h: 5.6, lines: ["WHISKEY RIVER"], font: "west", blade: 0.45, stacked: true, bg: "#5a2412", ink: "#ffe1a1", tube: "#ff9b36", bulbs: true, neon: 1.3 }],
  flank: { at: "right", windows: [4.8, 8.0].flatMap((y) => row(1, 37.4, 7, y, 3.7, 2.4, { cols: 4, panes: "grid", frame: "white", trim: 0.1 })), ops: [box(23, 3.4, 45.8, 1.0, 0.16, "ink"), box(23, 11.2, 45.8, 0.9, 0.36, "dark")] },
};

const ugWin = [0.6, 4.6, 8.4, 12.1].flatMap((y, i) => row(0.9, 14.6, 3, y, 3.9, i ? 2.9 : 3.1, { cols: 3, panes: "pane", frame: "iron", trim: 0.08, bar: 0.4 })).filter((w) => !(w.y < 1 && Math.abs(w.x - 7.75) < 1));
const ugDoors = [{ x: 7.75, w: 2.2, h: 2.7, name: "Nashville Underground (closed)" }];
const underground: Lot = {
  closed: true, id: "broadway/underground", name: "105 Broadway", side: "S", u: [249.5, 265], front: 16.4, depth: 45, frontDepth: 13, height: 15.6, wall: "concrete",
  blocks: [{ x: [0, 15.5], back: [13, 45], top: 20.4, wall: "dark" }],
  windows: ugWin, ops: [...[0.4, 5.15, 10.35, 15.1].map((x) => box(x, 0, 0.8, 15.8, 0.24, "trimWhite")), ...[3.8, 7.6, 11.4, 15.1].map((y) => box(7.75, y, 15.5, 0.75, 0.22, "trimWhite")), { k: "deck", x0: 0.5, x1: 15, from: 0.7, to: 12.6, y: 15.8, tone: "deckWood", rail: "steel", umbrellas: { tone: "awningRed", n: 4 } }, plant(6, 20.4, 26, 4, 1.6, 3)],
  doors: ugDoors, signs: [{ x: 7.75, y: 3.84, w: 6.4, h: 0.66, lines: ["FOR SALE: ONE BASEMENT", "floors above included"], bg: "#f1ece0", ink: "#8d211b", out: 0.26, neon: 0 }],
  note: "Nashville Underground closed 31 May 2026; the Basin Alley building is for sale",
};

// 101 Broadway. The painted street face wraps only the base of the First Avenue corner.
const acWin = [5, 9.65].flatMap(y => [3, 7.5, 12].map((x): Win => ({
  x, y, w: x === 7.5 ? 3.02 : 2.46, h: y === 5 ? 3.12 : 2.7, arch: 0.31, round: true,
  cols: x === 7.5 ? 3 : 2, panes: "grid", frame: "iron", trim: 0.085,
})));
const acSide = [0.65, 5, 9.65].flatMap(y => row(y < 1 ? 12 : 7.9, 40.7, y < 1 ? 7 : 8, y, 1.51, 2.88,
  { cols: 1, panes: "grid", frame: "iron", arch: 0.19, round: true, trim: 0.075 }));
const acme: Lot = {
  id: "way/267485084", name: "Acme Feed & Seed", side: "S", u: [265, 280], front: 16.6, depth: 45.5, frontDepth: 25, height: 14.9, wall: "brown",
  blocks: [{ x: [0, 15], back: [25, 45.5], top: 18.6, wall: "brown" }],
  windows: [...acWin, ...[3,12].map((x): Win => ({ x, y: 0.6, w: 2.44, h: 3.26, cols: 2, panes: "pane", frame: "iron", bar: 0.72 })),
    { x: 7.5, y: 2.94, w: 2.65, h: 0.89, cols: 3, panes: "pane", frame: "iron" }],
  doors: [{ x: 7.5, w: 2.42, h: 2.72, name: "Acme Feed & Seed" }],
  ops: [
    box(7.5, 0, 15, 14.9, 0.061, "white"), ...sills(acWin, "trimCream"),
    ...[6.12,8.88].map(x => box(x, 0, 0.28, 2.92, 0.2, "navy")),
    box(7.5, 2.72, 3, 0.19, 0.21, "navy"), box(7.5, 4.6, 15, 0.14, 0.15, "trimCream"),
    box(7.5, 9.36, 15, 0.11, 0.14, "trimCream"), cornice(14.42, "white", 0.5, 0.25, 32),
    { k: "poly", pts: [[4.6,14.8],[10.4,14.8],[10.4,15.27],[7.5,15.85],[4.6,15.27]], out: 0.29, thick: 0.45, tone: "white" },
    { k: "deck", x0: 0.4, x1: 14.6, from: 0.8, to: 24.8, y: 14.9, tone: "deckWood", rail: "ink", tables: 6 },
    plant(7, 18.6, 33, 4, 1.6, 3),
  ],
  signs: [
    { x: 7.5, y: 8.49, w: 5.8, h: 0.7, lines: ["ACME FARM SUPPLY"], font: "slab", bg: "#59768b", ink: "#fff6de", out: 0.17 },
    { x: 0.92, y: 7.58, w: 1.55, h: 6.2, lines: ["ACME"], art: "acmeBlade", px: 88, blade: 0.35, body: [0.16,0.84,0.03,0.71], bg: "#a62321", ink: "#ffdc89", neon: 1.15 },
  ],
  flank: {
    at: "left", windows: [...acSide, { x: 10, y: 2.6, w: 1.91, h: 0.95, arch: 0.91, round: true, frame: "iron", cols: 2 }],
    ops: [box(5.93, 0, 11.86, 4.61, 0.061, "white"), ...sills(acSide, "dark", 0.1, 0.13),
      { k: "arch", x: 10, w: 2.12, y: 2.6, band: 0.14, out: 0.18, flat: 2.6, tone: "plank" }],
    doors: [{ x: 10, w: 1.85, h: 2.43, name: "Acme Feed & Seed" }],
    signs: [
      { x: 4, y: 6.45, w: 5.4, h: 7.5, art: "acmeMural", lines: ["ACME", "FEED & SEED", "101 BROADWAY"], bg: "#e4dfd3", ink: "#273644", px: 32, out: 0.04 },
      { x: 6.7, y: 3.65, w: 4.25, h: 0.5, lines: ["ACME FARM SUPPLY"], font: "slab", bg: "#59768b", ink: "#fff6de", out: 0.16 },
    ],
  },
};

export const SOUTH: readonly Lot[] = [rippys, rippysAnnex, mellow, ajs, boogie, adcocks, police, friends, nudies, jbjs, merchants, honkyTonkCentral, centralAnnex, showcase, bettyBoots, mojo, brewhouse, aldean, postys, lukes, kidRock, n219, goodnight, bootleggers, whiskeyRiver, underground, acme];
