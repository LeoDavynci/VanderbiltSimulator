import type { FittedDoor, Massing, Pavement, Slab, SlabTone, Stair, Volume } from "./buildingSpecs";

// FirstBank Stadium (way/187083441), rebuilt from 2026 Google Maps 3D, Jan 2025 Street View (Huber Center and
// Kensington lane), Dec 2022 Natchez Trace Street View (corroborated by 2026 3D), and 2022 USGS LiDAR CHM.
// Grid 9.2 aligns with Dudley Field (+u = NNE along field, +w = ESE across field). Heights are meters above baseY (-7.20 m).
const GRID = 9.2;
const RAD = Math.PI / 180;

// Local frame for the angled North End Zone building (Huber Center), aligned with 26th Ave S.
// along: 0..54 m ENE along the north facade; depth: 0..42 m SSE toward Dudley Field.
const H0_U = -454.5, H0_W = -508.0;
const H_AU = 0.506, H_AW = 0.863;
const H_DU = -0.863, H_DW = 0.506;
const huberPt = (along: number, depth: number): [number, number] => [
  +(H0_U + H_AU * along + H_DU * depth).toFixed(2),
  +(H0_W + H_AW * along + H_DW * depth).toFixed(2),
];
const huberQuad = (a0: number, a1: number, d0: number, d1: number): [number, number][] => [
  huberPt(a0, d0), huberPt(a0, d1), huberPt(a1, d1), huberPt(a1, d0),
];
const HUBER_TURN = 59.6 - 90; // -30.4 deg relative to grid 9.2

/** Oriented quad in grid 9.2 (u, w) using the exact Slab.turn rotation sign. */
const rotQuad = (cu: number, cw: number, hu: number, hw: number, turnDeg: number): [number, number][] => {
  const c = Math.cos(turnDeg * RAD), s = Math.sin(turnDeg * RAD);
  const corners: readonly [number, number][] = [[-hu, -hw], [hu, -hw], [hu, hw], [-hu, hw]];
  return corners.map(([du, dw]) => [+(cu + du * c - dw * s).toFixed(2), +(cw + du * s + dw * c).toFixed(2)]);
};

const slab = (u: [number, number], w: [number, number], y0: number, h: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab => ({
  u, w, y0, h, tone, ...extra,
});

const huberSlab = (a0: number, a1: number, d0: number, d1: number, y0: number, h: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab => {
  const [cu, cw] = huberPt((a0 + a1) / 2, (d0 + d1) / 2);
  const ha = (a1 - a0) / 2, hd = (d1 - d0) / 2;
  return { u: [cu - hd, cu + hd], w: [cw - ha, cw + ha], turn: HUBER_TURN, y0, h, tone, ...extra };
};

const SE_BOARD_TURN = -40;
const SE_BOARD_U = -608.4;
const SE_BOARD_W = -427.6;
const SE_SCREEN_DX = 1.4 * Math.cos(SE_BOARD_TURN * RAD);
const SE_SCREEN_DZ = 1.4 * Math.sin(SE_BOARD_TURN * RAD);

// South End Zone outlines read from the October 2025 top view.
const SEZ_RING: [number, number][] = [
  [-618.5, -550.4], [-638.0, -548.0], [-647.8, -513.5], [-651.5, -496.7], [-653.6, -437.5], [-645.0, -424.0], [-631.4, -411.6], [-615.2, -398.5], [-601.0, -421.3],
  [-626.0, -443.0], [-626.0, -503.0], [-612.0, -526.0],
];
const SEZ_RING_TOP = 14.2;
const SEZ_GOLD: [number, number][] = [[-617.5, -530.1], [-595.7, -514.0], [-608.4, -492.0], [-630.5, -504.8]];
/** Boxes along the outer face of the ring, from outline corner i0 to i1, proud of it by out meters. */
const alongRing = (i0: number, i1: number, y0: number, h: number, out: number, tone: SlabTone): Slab[] => SEZ_RING.slice(i0, i1).map((p, k) => {
  const q = SEZ_RING[i0 + k + 1]!, du = q[0] - p[0], dw = q[1] - p[1], half = Math.hypot(du, dw) / 2;
  const cu = (p[0] + q[0]) / 2 - (dw / half / 2) * out / 2, cw = (p[1] + q[1]) / 2 + (du / half / 2) * out / 2;
  return { u: [cu - half, cu + half], w: [cw - out / 2 - 0.1, cw + out / 2 + 0.1], turn: Math.atan2(dw, du) / RAD, y0, h, tone };
});

// Open iron picket fence spans diagonally between the West Grandstand north brick pier and Huber SW corner.
const GATE1_A: readonly [number, number] = [-485.0, -525.5];
const GATE1_B: readonly [number, number] = [-470.5, -508.5];
const GATE1_DU = GATE1_B[0] - GATE1_A[0];
const GATE1_DW = GATE1_B[1] - GATE1_A[1];
const GATE1_LEN = Math.hypot(GATE1_DU, GATE1_DW);
const GATE1_TURN = +(Math.atan2(GATE1_DW, GATE1_DU) / RAD).toFixed(2);
const GATE1_FENCE: Slab[] = [
  ...[0, 1, 2].flatMap((seg): Slab[] => {
    const f = (seg + 0.5) / 3;
    const cu = +(GATE1_A[0] + GATE1_DU * f).toFixed(2);
    const cw = +(GATE1_A[1] + GATE1_DW * f).toFixed(2);
    const half = +(GATE1_LEN / 6).toFixed(2);
    return [
      { onGround: true, u: [cu - half, cu + half], w: [cw - 0.04, cw + 0.04], y0: 0.15, h: 0.08, turn: GATE1_TURN, tone: "iron" },
      { onGround: true, u: [cu - half, cu + half], w: [cw - 0.04, cw + 0.04], y0: 1.98, h: 0.08, turn: GATE1_TURN, tone: "iron" },
    ];
  }),
  ...Array.from({ length: 35 }, (_, i): Slab => {
    const f = i / 34;
    const cu = +(GATE1_A[0] + GATE1_DU * f).toFixed(2);
    const cw = +(GATE1_A[1] + GATE1_DW * f).toFixed(2);
    return { onGround: true, u: [cu - 0.03, cu + 0.03], w: [cw - 0.03, cw + 0.03], y0: 0.0, h: 2.08, tone: "iron" };
  }),
];

const volumes: Volume[] = [
  // West Press Box: twin white stair/elevator shaft towers (35.5 m, caps 37.3 m) flanking the stepped-down press box (21.5..30.0 m).
  { u: [-522.5, -513.5], w: [-549.2, -536.5], y0: -0.5, eave: 3.2, roof: "flat", solidWall: "brick", roofColor: "stadiumWhite" },
  { u: [-522.5, -513.5], w: [-549.2, -536.5], y0: 3.2, eave: 35.5, roof: "flat", solidWall: "stadiumWhite", roofColor: "stadiumWhite" },
  { u: [-520.5, -515.5], w: [-547.0, -540.0], y0: 35.5, eave: 37.3, roof: "flat", solidWall: "stadiumWhite", roofColor: "stadiumWhite" },
  { u: [-578.5, -569.5], w: [-549.2, -536.5], y0: -0.5, eave: 4.4, roof: "flat", solidWall: "brick", roofColor: "stadiumWhite" },
  { u: [-578.5, -569.5], w: [-549.2, -536.5], y0: 4.4, eave: 35.5, roof: "flat", solidWall: "stadiumWhite", roofColor: "stadiumWhite" },
  { u: [-576.5, -571.5], w: [-547.0, -540.0], y0: 35.5, eave: 37.3, roof: "flat", solidWall: "stadiumWhite", roofColor: "stadiumWhite" },
  { u: [-569.5, -522.5], w: [-548.5, -537.0], y0: 21.5, eave: 30.0, roof: "flat", solidWall: "stadiumWhite", roofColor: "slate" },
  { u: [-560.0, -532.0], w: [-547.0, -539.0], y0: 30.0, eave: 31.4, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "slate" },

  // West Gate G concourse gatehouse pavilion behind the steel colonnade.
  { u: [-559.5, -550.5], w: [-533.0, -527.5], y0: -0.5, eave: 6.4, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumWhite" },

  // North End Zone (Huber Center): recessed north lobby base, glazed storefront, dark NE flank, 3-tier curtain wall (5.7..17.6), frosted gym (17.8..22.8).
  { u: [-480, -425], w: [-512, -440], outline: huberQuad(0.2, 53.8, 5.2, 35.0), y0: -0.5, eave: 5.7, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
  { u: [-480, -445], w: [-508, -460], outline: huberQuad(7.5, 31.5, 4.85, 5.25), y0: 1.65, eave: 5.4, roof: "flat", facade: "stadium_glass", floors: 1, bayWidth: 4.0, roofColor: "stadiumCharcoal" },
  { u: [-465, -425], w: [-490, -455], outline: huberQuad(31.5, 54.0, 0.0, 5.2), y0: -0.5, eave: 5.7, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
  // Connector filling the triangular seam between Huber Center south wall and the North End Zone club deck.
  { u: [-478, -440], w: [-505, -438], outline: [[-472.0, -503.0], huberPt(0.2, 22.0), huberPt(53.8, 34.0), [-470.0, -438.5]], y0: -0.5, eave: 14.2, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
  // Cantilevered 3-tier curtain wall (5.7..17.6 m) and set-back frosted polycarbonate practice-gym roof box (17.8..22.8 m).
  { u: [-480, -424], w: [-512, -440], outline: huberQuad(0.0, 54.0, 0.0, 34.0), y0: 5.7, eave: 17.6, roof: "flat", facade: "stadium_glass", floors: 3, bayWidth: 4.0, roofColor: "stadiumCharcoal" },
  { u: [-478, -426], w: [-508, -442], outline: huberQuad(2.0, 52.0, 5.5, 31.0), y0: 17.8, eave: 22.8, roof: "flat", solidWall: "stadiumFrosted", roofColor: "stadiumWhite" },
  // SE charcoal corner tower (Jan 2025 Kensington Street View).
  { u: [-475, -445], w: [-460, -438], outline: huberQuad(43.5, 54.5, 24.5, 41.5), y0: -0.5, eave: 22.5, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
  // Stadium-facing North End Zone concourse and club deck behind the north endzone.
  { u: [-481.0, -468.0], w: [-503.0, -438.0], y0: 4.2, eave: 14.5, roof: "flat", facade: "stadium_glass", floors: 2, bayWidth: 4.5, roofColor: "stadiumCharcoal" },
  // Giant North End Zone videoboard & framing tower centered behind the north goalposts.
  { u: [-473.5, -470.5], w: [-481.0, -453.0], y0: 14.5, eave: 26.8, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
  // Gate 1 NW elevated steel concourse bridge linking West Grandstand north rim cleanly to Huber Center SW.
  { u: [-485.0, -465.0], w: [-533.0, -500.0], outline: [[-482.5, -527.0], [-476.0, -531.5], [-465.0, -505.5], [-472.5, -501.0]], y0: 7.4, eave: 8.6, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },

  // South End Zone (2025 Vandy United): recessed glazed concourse (0..5.6), 3-tier glazed club (5.6..19.3), flush neck (19.3..19.8), tapered overhanging white canopy (19.8..21.8).
  { u: [-643.5, -626.0], w: [-525.0, -418.0], outline: [[-643.5, -525.0], [-626.0, -525.0], [-626.0, -418.0], [-640.5, -418.0]], y0: -0.5, eave: 8.0, roof: "flat", facade: "stadium_glass", floors: 2, bayWidth: 4.5, roofColor: "stadiumCharcoal" },
  // Charcoal ring over the glazed concourse, from Natchez Trace round to the East Grandstand, under one level white roof (Earth, October 2025).
  { u: [-653.6, -601.0], w: [-550.4, -398.5], outline: SEZ_RING, y0: 8.0, eave: SEZ_RING_TOP, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumWhite" },
  // Center club box set back on the ring, glazed to the field.
  { u: [-648.0, -630.5], w: [-497.5, -441.0], outline: [[-630.5, -497.5], [-631.0, -446.0], [-648.0, -441.0], [-646.5, -497.5]], y0: SEZ_RING_TOP, eave: 20.2, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumWhite" },
  // Gold suite wing on the Natchez Trace side, higher than the club box.
  { u: [-630.5, -595.7], w: [-530.1, -492.0], outline: SEZ_GOLD, y0: SEZ_RING_TOP, eave: 22.0, roof: "flat", solidWall: "stadiumGold", roofColor: "stadiumWhite" },
  { u: [-616.0, -605.0], w: [-525.0, -503.0], y0: -0.5, eave: 8.5, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
  // Ground storey under the ring's two ends: tan masonry at the Natchez Trace corner, glass at the East Grandstand.
  { u: [-640.0, -618.0], w: [-548.0, -525.0], outline: [[-619.5, -547.5], [-636.5, -545.5], [-643.0, -525.0], [-618.0, -525.0]], y0: -0.5, eave: 8.0, roof: "flat", solidWall: "stadiumTan", roofColor: "stadiumWhite" },
  { u: [-641.5, -605.0], w: [-420.0, -400.5], outline: [[-640.5, -418.0], [-620.0, -418.0], [-608.0, -403.0], [-616.0, -400.5], [-630.0, -412.5]], y0: -0.5, eave: 8.0, roof: "flat", facade: "stadium_glass", floors: 2, bayWidth: 4.5, roofColor: "stadiumCharcoal" },
  // Low cream service pavilion on the corner and the glazed team entrance standing out in front of the ring.
  { u: [-647.5, -636.5], w: [-547.5, -525.0], outline: [[-637.0, -547.4], [-640.0, -534.8], [-643.5, -525.0], [-648.5, -527.0], [-647.0, -546.0]], y0: -0.5, eave: 7.9, roof: "flat", solidWall: "stadiumTan", roofColor: "stadiumWhite" },
  { u: [-657.0, -643.0], w: [-522.0, -489.0], outline: [[-643.0, -522.0], [-643.0, -489.0], [-650.5, -489.0], [-656.5, -519.0]], y0: 1.4, eave: 6.8, roof: "flat", facade: "stadium_glass", floors: 1, bayWidth: 3.0, roofColor: "stadiumWhite" },
  // Videoboard cabinet on the ring's inner edge, turned to midfield with its screen in front.
  { u: [-620.0, -595.0], w: [-440.0, -417.0], outline: rotQuad(SE_BOARD_U, SE_BOARD_W, 1.3, 10.4, SE_BOARD_TURN), y0: 16.6, eave: 27.4, roof: "flat", solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" },
];

const slabs: Slab[] = [
  // Walkable perimeter apron rings around Dudley Field (sub-base sits 30 cm below the +0.60 m rendered turf so 260 m aerials never z-fight).
  slab([-607.5, -601.1], [-501.2, -434.2], 0.34, 0.20, "stadiumCharcoal", { facadeGrade: true }),
  slab([-491.5, -485.0], [-501.2, -434.2], 0.34, 0.20, "stadiumCharcoal", { facadeGrade: true }),
  slab([-601.1, -491.5], [-501.2, -491.7], 0.34, 0.20, "stadiumCharcoal", { facadeGrade: true }),
  slab([-601.1, -491.5], [-442.8, -434.2], 0.34, 0.20, "stadiumCharcoal", { facadeGrade: true }),
  slab([-601.5, -491.0], [-492.0, -442.5], 0.12, 0.18, "stadiumTurf", { facadeGrade: true }),

  // West Press Box field-facing glass ribbons, Natchez-facing strip, and outward twin-tower window slots.
  slab([-569.0, -523.0], [-537.1, -536.7], 22.6, 2.9, "stadiumGlass"),
  slab([-569.0, -523.0], [-537.1, -536.7], 26.4, 2.9, "stadiumGlass"),
  slab([-565.0, -527.0], [-548.8, -548.4], 24.8, 2.4, "stadiumGlass"),
  ...[14.0, 20.0, 26.0].flatMap((y): Slab[] => [
    slab([-521.0, -515.0], [-549.4, -549.0], y, 2.2, "stadiumGlass"),
    slab([-577.0, -571.0], [-549.4, -549.0], y, 2.2, "stadiumGlass"),
  ]),

  // Huber Center north cantilevered wood-toned soffit, steel columns, east masonry trim, and limestone/frosted cladding.
  huberSlab(0.0, 33.5, 0.0, 5.4, 5.40, 0.30, "stadiumSoffit"),
  huberSlab(3.0, 3.8, 0.4, 1.2, 0.0, 5.4, "iron"),
  huberSlab(30.6, 31.4, 0.4, 1.2, 0.0, 5.4, "iron"),
  huberSlab(31.5, 54.0, -0.08, 0.08, 2.6, 0.18, "limestone"),
  huberSlab(31.5, 54.0, -0.08, 0.08, 5.45, 0.22, "limestone"),
  huberSlab(53.7, 54.2, 0.2, 26.5, -0.4, 6.1, "stadiumTan"),
  huberSlab(53.7, 54.2, 0.2, 26.5, 5.7, 11.9, "stadiumFrosted"),
  // Huber Center north landing (+1.65 m), 3 wood-capped center bench tiers, and 3 west mulch-topped concrete planters.
  huberSlab(7.5, 33.0, -0.5, 5.2, 0.0, 1.65, "limestone", { facadeGrade: true }),
  huberSlab(15.5, 23.5, -2.2, -0.5, 0.0, 1.22, "limestone"),
  huberSlab(15.7, 23.3, -2.1, -1.4, 1.22, 0.14, "stadiumSoffit", { sit: { face: "+u" } }),
  huberSlab(15.5, 23.5, -3.9, -2.2, 0.0, 0.78, "limestone"),
  huberSlab(15.7, 23.3, -3.8, -3.1, 0.78, 0.14, "stadiumSoffit", { sit: { face: "+u" } }),
  huberSlab(15.5, 23.5, -5.6, -3.9, 0.0, 0.35, "limestone"),
  huberSlab(15.7, 23.3, -5.5, -4.8, 0.35, 0.14, "stadiumSoffit", { sit: { face: "+u" } }),
  huberSlab(8.0, 15.5, -2.5, -0.5, 0.0, 1.45, "limestone"),
  huberSlab(8.2, 15.3, -2.3, -0.7, 1.45, 0.10, "mulch"),
  huberSlab(8.0, 15.5, -4.5, -2.5, 0.0, 0.98, "limestone"),
  huberSlab(8.2, 15.3, -4.3, -2.7, 0.98, 0.10, "mulch"),
  huberSlab(8.0, 15.5, -6.3, -4.5, 0.0, 0.52, "limestone"),
  huberSlab(8.2, 15.3, -6.1, -4.7, 0.52, 0.10, "mulch"),

  // North End Zone lower field-level club patio & giant videoboard screen face.
  slab([-491.5, -487.5], [-498.0, -438.0], 0.3, 1.2, "stadiumCharcoal"),
  slab([-487.5, -484.0], [-498.0, -438.0], 1.5, 1.0, "stadiumCharcoal"),
  slab([-484.0, -480.5], [-498.0, -438.0], 2.5, 1.1, "stadiumCharcoal"),
  slab([-480.5, -478.0], [-500.0, -438.0], 3.6, 0.8, "stadiumCharcoal"),
  slab([-473.8, -473.4], [-480.0, -454.0], 15.8, 9.8, "stadiumScreen"),
  slab([-481.2, -480.8], [-501.0, -440.0], 14.5, 0.9, "stadiumWhite"),

  // Gate 1 NW bridge supports, top pedestrian railings (-24.5 deg), and full-span open iron picket fence.
  slab([-477.5, -476.7], [-524.0, -523.2], -0.5, 8.0, "iron"),
  slab([-470.5, -469.7], [-512.5, -511.7], -0.5, 8.0, "iron"),
  ...GATE1_FENCE,
  slab([-478.0, -477.6], [-528.5, -503.0], 8.6, 1.1, "iron", { turn: -24.5 }),
  slab([-470.8, -470.4], [-526.0, -500.5], 8.6, 1.1, "iron", { turn: -24.5 }),

  // South End Zone limestone colonnade piers, horizontal glass spandrels, field balcony ledges, and mulch planters.
  ...[-516, -496, -476, -460, -440, -424].map((w) => slab([-646.3, -645.5], [w - 0.35, w + 0.35], 0.0, 8.0, "limestone")),
  // Ring trim: gold line under the band, dark parapet, the ribbed window over the plaza and the slanted lights by Natchez Trace.
  ...alongRing(0, 7, 7.75, 0.35, 0.3, "stadiumGold"), ...alongRing(0, 7, SEZ_RING_TOP - 0.3, 0.75, 0.3, "stadiumCharcoal"),
  slab([-652.6, -651.9], [-492.0, -458.0], 9.0, 3.8, "stadiumGlass"),
  ...Array.from({ length: 18 }, (_, i) => slab([-653.1, -652.3], [-491.4 + i * 1.92, -491.2 + i * 1.92], 8.9, 4.0, "stadiumWhite")),
  ...Array.from({ length: 6 }, (_, i): Slab => { const t = 0.35 + i * 0.09, u = -638.0 - 9.8 * t - 0.35, w = -548.0 + 34.5 * t; return { u: [u - 0.1, u + 0.1], w: [w - 0.12, w + 0.12], y0: 8.8, h: 4.4, tone: "stadiumWhite" }; }),
  // Club box: glass to the field and to the plaza, and the blue sloped strip on the ring roof in front of it.
  slab([-630.8, -630.2], [-496.5, -446.8], 14.7, 4.8, "stadiumGlass"),
  slab([-647.6, -646.9], [-493.0, -446.0], 14.8, 3.4, "stadiumGlass"),
  // Gold wing: dark suite fronts toward the field.
  { u: [-614.4, -589.6], w: [-503.5, -502.9], turn: 120, y0: 15.2, h: 6.0, tone: "stadiumGlass" },
  ...[17.0, 19.2].map((y): Slab => ({ u: [-614.6, -589.4], w: [-503.6, -502.6], turn: 120, y0: y, h: 0.25, tone: "stadiumCharcoal" })),
  // Roof court between the two: turf, planters and tables.
  slab([-644.5, -634.0], [-509.0, -500.0], SEZ_RING_TOP, 0.12, "patio"), slab([-643.0, -636.5], [-507.0, -503.0], SEZ_RING_TOP + 0.12, 0.05, "stadiumTurf"),
  slab([-645.6, -645.2], [-510.0, -498.5], SEZ_RING_TOP, 1.1, "stadiumGlass"),
  // Videoboard legs.
  ...[-6.5, 0, 6.5].map((d): Slab => ({ u: [SE_BOARD_U - d * Math.sin(SE_BOARD_TURN * RAD) - 0.35, SE_BOARD_U - d * Math.sin(SE_BOARD_TURN * RAD) + 0.35], w: [SE_BOARD_W + d * Math.cos(SE_BOARD_TURN * RAD) - 0.35, SE_BOARD_W + d * Math.cos(SE_BOARD_TURN * RAD) + 0.35], y0: SEZ_RING_TOP, h: 2.6, tone: "stadiumCharcoal" })),
  // South Jess Neely plaza architectural retaining planter beds with mulch caps & SE concourse landing.
  slab([-654.0, -650.5], [-510.0, -478.0], 1.6, 1.25, "limestone"),
  slab([-653.8, -650.7], [-509.8, -478.2], 2.85, 0.10, "mulch"),
  slab([-654.0, -650.5], [-458.0, -434.0], 1.6, 0.9, "limestone"),
  slab([-653.8, -650.7], [-457.8, -434.2], 2.50, 0.10, "mulch"),
  slab([-641.8, -639.0], [-436.0, -417.0], 2.0, 0.8, "patio"),
  slab(
    [SE_BOARD_U + SE_SCREEN_DX - 0.25, SE_BOARD_U + SE_SCREEN_DX + 0.25],
    [SE_BOARD_W + SE_SCREEN_DZ - 9.8, SE_BOARD_W + SE_SCREEN_DZ + 9.8],
    17.1,
    9.8,
    "stadiumScreen",
    { turn: SE_BOARD_TURN },
  ),
];

const stairs: Stair[] = [
  // Huber Center north entrance flight on the east side beside the stone wall, rising from plaza (-0.35) to +1.65 landing with pipe rails.
  { u: huberPt(26.8, -0.5)[0], w: huberPt(26.8, -0.5)[1], width: 6.0, turn: HUBER_TURN, y0: -0.35, rise: 2.00, rails: true, bare: true, tone: "patio" },
  // South End Zone Jess Neely plaza entrance steps & SE concourse stairs rising from +2.00 m plaza to +2.80 m threshold.
  { u: -643.6, w: -468.0, width: 10.0, axis: "u", flip: true, y0: 2.00, rise: 0.80, rails: true, bare: true, tone: "patio" },
  { u: -640.6, w: -426.0, width: 6.0, axis: "u", flip: true, y0: 2.00, rise: 0.80, rails: true, bare: true, tone: "patio" },
];

const pavements: Pavement[] = [
  // North Huber Center light architectural paver plaza connecting 26th Ave S, Kensington paver lane, and Gate 1.
  {
    points: [huberPt(-8, -14), huberPt(-8, 18), huberPt(59, 42), huberPt(59, -15)],
    tone: "promenade",
  },
  // Huber Center east concrete walk, mulch planter border, wide Kensington cobble paver lane, and NE open Parmer court.
  {
    points: huberQuad(53.8, 56.0, 0.0, 42.0),
    tone: "patio",
  },
  {
    points: huberQuad(56.0, 58.0, 0.0, 36.0),
    tone: "mulch",
  },
  {
    points: huberQuad(58.0, 68.5, -14.0, 46.0),
    tone: "cobble2",
  },
  {
    points: [[-486.0, -442.0], [-486.0, -396.0], [-432.0, -396.0], [-432.0, -442.0]],
    tone: "cobble2",
  },
  // West Gate G entry walkway & Natchez Trace exterior sidewalk apron along the brick kneewall.
  {
    points: [[-561.0, -554.0], [-561.0, -532.5], [-549.0, -532.5], [-549.0, -554.0]],
    tone: "patio",
  },
  {
    points: [[-604.0, -554.5], [-604.0, -550.5], [-485.0, -549.5], [-485.0, -553.5]],
    tone: "patio",
  },
  // South Jess Neely Dr pedestrian plaza joining Jess Neely sidewalk (way/1452692420) and walkways (way/724179523, way/724179524).
  {
    points: [[-672.0, -536.0], [-668.0, -402.0], [-635.0, -402.0], [-647.5, -536.0]],
    tone: "patio",
  },
  // Continuous east walkway linking Parmer court, East Grandstand perimeter, and East Annex (way/840679510).
  {
    points: [[-488.0, -400.0], [-488.0, -384.0], [-452.0, -395.0], [-452.0, -412.0]],
    tone: "patio",
  },
  {
    points: [[-530.0, -396.0], [-530.0, -372.0], [-486.0, -384.0], [-486.0, -402.0]],
    tone: "patio",
  },
  {
    points: [[-560.0, -372.5], [-528.0, -365.0], [-528.0, -372.5]], // stops short of the Hawkins Field bullpen
    tone: "patio",
  },
];

const doors: FittedDoor[] = [
  // Huber Center North Lobby on the east side under the wood-toned cantilevered soffit.
  {
    name: "FirstBank Stadium",
    u: huberPt(26.8, 5.10)[0], w: huberPt(26.8, 5.10)[1],
    y: 1.65, width: 3.4, height: 2.8, axis: "u", storefront: true,
  },
  // West Grandstand Gate G storefront portal off Natchez Trace (leads to West Sideline field tunnel).
  {
    name: "FirstBank Stadium",
    u: -555.0, w: -533.1,
    y: 2.8, width: 3.4, height: 2.8, axis: "w", flip: true, storefront: true,
    travel: { u: -555.0, w: -498.5, y: 0.60, turn: 90, prompt: "Enter FirstBank Stadium (Dudley Field)" },
  },
  // West Sideline field tunnel portal returning to Natchez Trace Gate G.
  {
    name: "FirstBank Stadium",
    u: -555.0, w: -500.7,
    y: 0.54, width: 2.8, height: 2.2, axis: "w", storefront: true,
    travel: { u: -555.0, w: -535.2, y: 2.8, turn: -90, prompt: "Exit to Gate G (Natchez Trace)" },
  },
  // South End Zone Jess Neely Plaza center entrance & SE concourse entrance under the shaded colonnade.
  {
    name: "FirstBank Stadium",
    u: -643.5, w: -468.0,
    y: 2.8, width: 3.4, height: 2.8, axis: "u", flip: true, storefront: true,
  },
  {
    name: "FirstBank Stadium",
    u: -640.5, w: -426.0,
    y: 2.8, width: 3.4, height: 2.8, axis: "u", flip: true, storefront: true,
  },
];

export const STADIUM_MASSING: Massing = {
  grid: GRID,
  stadiumBowl: true,
  volumes,
  slabs,
  stairs,
  pavements,
  doors,
  // Under the turf deck, so unseen up close: it keeps the field green in the distant shells (src/world/farFields.ts).
  groundPaint: [{ tone: "stadiumTurf", layer: 0, points: [[-601.1, -491.7], [-491.5, -491.7], [-491.5, -442.8], [-601.1, -442.8]] }],
};
