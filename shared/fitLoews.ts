import type { FittedBeam, FittedSign, Massing, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { closed, rect, run } from "./caterpillarPlaza";
import { quad, type Wall } from "./garlandKit";
import { loewsPlaza } from "./loewsPlaza";
import { arc, box, clockwise, planVolume, type Plan } from "./wallBands";

// Loews Vanderbilt Plaza (way/544658976), grid 58.8: u runs toward 21st Avenue, w toward West End Avenue. Two hotel slabs in an L (wing A
// along u, wing B along w) on a low podium, and an office tower at low u. Corners were solved from pairs of Google Earth frames, the podium
// from the 2026 aerial, heights from the lidar. The garage is fitLoewsGarage.ts, the forecourt and gardens loewsPlaza.ts.
type Span = readonly [number, number];
type Look = Partial<Omit<WallBand, "path" | "y" | "h">>;
const ROOF = 44.3, HIGH = 51.2, PODIUM = 14.4;
const LOW_U = 179.05, REAR = -217.6, FRONT = -199.2, END_A = 239.2, FACE_B = 196.7, END_B = -165.1;
const FLOOR = 2.925, SILL = 15.4, PUNCH = 1.05; // hotel windows
const KINK_A = 18.26, RATE_A = 0.699, KINK_B = 32.4, RATE_B = 0.72; // where the end walls start to lean back, and meters back per meter up
const OFFICE = 3.66, OFFICE_SILL = 41.35; // office storeys, counted down from the top row

const white = { solidWall: "white", roofColor: "membrane" } as const, trim = { solidWall: "white", roofColor: "recWhite" } as const;
const glass: Look = { glass: "onyx", calm: 0.8, frame: "iron" };
/** A run along a wall, laid so that outside is on its left. */
const along = (wall: Wall, [a, b]: Span): Plan => {
  const [p, q] = (wall.axis === "w") === (wall.out > 0) ? [b, a] : [a, b];
  return wall.axis === "w" ? [[p, wall.at], [q, wall.at]] : [[wall.at, p], [wall.at, q]];
};
const row = (wall: Wall, span: Span, y: number[], h: number, look: Look = {}): WallBand => ({ path: along(wall, span), y, h, glass: "onyx", frame: "iron", pitch: 1.4, ...glass, ...look });
/** Rows on an end wall that leans back above `foot`. A row across the bend is two rows, or its pane would cut through the wall. */
const bent = (wall: Wall, span: Span, y: number[], h: number, look: Look, lean: { foot: number; rate: number }): WallBand[] => y.flatMap((at) => {
  const cuts = at < lean.foot && at + h > lean.foot ? [[at, lean.foot], [lean.foot, at + h]] as const : [[at, at + h]] as const;
  // Leaning panes sit almost flush: from the street their frames would show over the bend.
  return cuts.map(([a, b]) => row(a < lean.foot ? wall : { ...wall, at: wall.at - 0.03 * wall.out }, span, [a], b - a, { calm: 0.78, ...look, lean }));
});
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
/** Hotel ribbons are one smoked glass; on the leaning ends every fourth pane or so is paler. */
const RIBBON: Look = { calm: 0.9, pitch: 2.05 }, SLOPED: Look = { glass: ["onyx", "onyx", "smoke", "onyx"], calm: 0.9, pitch: 2.05, bar: 0.05 };

function hotel(): { volumes: Volume[]; bands: WallBand[]; slabs: Slab[]; tubes: Tube[]; beams: FittedBeam[]; signs: FittedSign[] } {
  const bands: WallBand[] = [], slabs: Slab[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [], louver = { solidWall: "loewsLouver", roofColor: "loewsLouver", y0: 44 } as const;
  const topA = END_A - (ROOF - KINK_A) * RATE_A, topB = END_B - (ROOF - KINK_B) * RATE_B, core = { solidWall: "white", roofColor: "membrane", y0: 14 } as const;
  const volumes: Volume[] = [
    box([LOW_U + 0.05, topA], [REAR + 0.05, FRONT], ROOF, core), box([topA, END_A], [REAR + 0.05, FRONT], ROOF, { ...trim, y0: 14, slopeU: KINK_A - ROOF }),
    box([LOW_U + 0.05, FACE_B], [FRONT, topB], ROOF, core), box([LOW_U + 0.05, FACE_B], [topB, END_B], ROOF, { ...trim, y0: 14, slopeW: KINK_B - ROOF }),
    planVolume(clockwise([[LOW_U + 0.05, REAR + 0.05], [205.7, REAR + 0.05], [205.7, FRONT], [197, FRONT], [197, -197.9], [LOW_U + 0.05, -197.9]]), HIGH, { ...white, y0: 44 }),
    box([205.7, 208.7], [REAR + 1, FRONT], HIGH, { ...louver, slopeU: -6.9 }), box([LOW_U + 1, 197], [-197.9, -194.7], HIGH, { ...louver, slopeW: -6.9 }),
    // Side walls that stand past the roofs and the leaning ends, one stepped outline each.
    box([LOW_U, 206.5], [REAR, REAR + 1], 51.6, { ...trim, y0: 14 }), box([206.5, 210.4], [REAR, REAR + 1], 51.6, { ...trim, y0: 14, slopeU: -5.25 }),
    box([210.4, 223.05], [REAR, REAR + 1], 46.35, { ...trim, y0: 14 }), box([223.05, 240.36], [REAR, REAR + 1], 46.2, { ...trim, y0: 14, slopeU: -24.95 }),
    box([LOW_U, LOW_U + 1], [REAR, -197.9], 51.5, { ...trim, y0: 14 }), box([LOW_U, LOW_U + 1], [-197.9, -194], 51.5, { ...trim, y0: 14, slopeW: -5.35 }),
    box([LOW_U, LOW_U + 1], [-194, -172.6], 46.15, { ...trim, y0: 14 }), box([LOW_U, LOW_U + 1], [-172.6, -163.8], 45.75, { ...trim, y0: 14, slopeW: -12.35 }),
  ];
  const rear: Wall = { axis: "w", at: REAR, out: -1 }, side: Wall = { axis: "u", at: LOW_U, out: -1 }, front: Wall = { axis: "w", at: FRONT, out: 1 }, inner: Wall = { axis: "u", at: FACE_B, out: 1 };
  slabs.push(quad(front, [197, 205.7], 0.03, ROOF + 0.6, 6.3, "loewsLouver"));
  // Louvre lines across the dark slopes.
  for (const k of range(9)) {
    const t = (k + 0.5) / 9, y = HIGH - 6.9 * t;
    slabs.push({ u: [205.7 + 3 * t - 0.04, 205.7 + 3 * t + 0.08], w: [REAR + 1, FRONT], y0: y - 0.12, h: 0.16, tone: "catDark" }, { u: [LOW_U + 1, 197], w: [-197.9 + 3.2 * t - 0.04, -197.9 + 3.2 * t + 0.08], y0: y - 0.12, h: 0.16, tone: "catDark" });
  }
  slabs.push({ u: [208.7, topA], w: [FRONT - 0.3, FRONT], y0: ROOF - 0.05, h: 0.55, tone: "white" }, { u: [FACE_B - 0.3, FACE_B], w: [-194.7, topB], y0: ROOF - 0.05, h: 0.55, tone: "white" });
  // Punched windows, one column at a time. The leaning side cuts a corner off every second row.
  const single: Look = { pitch: 1.45 }, sills = range(9).map((r) => SILL + FLOOR * r), BIG = 41.9;
  const cut = (wall: Wall, edge: number, out: 1 | -1, y: number): void => { bands.push(row(wall, out > 0 ? [edge, edge + 0.9] : [edge - 0.9, edge], [y], PUNCH, { plain: true })); slabs.push(quad(wall, out > 0 ? [edge + 0.9, edge + 1.5] : [edge - 1.5, edge - 0.9], 0.08, y, 0.55, "garlandBlack")); };
  for (const k of range(14)) {
    const u1 = 237.7 - 4.1 * k, span: Span = [u1 - 2.85, u1];
    bands.push(row(rear, span, sills.filter((_, r) => r <= 2 * k + 1), PUNCH, single));
    if (k < 4) cut(rear, u1 - 2.85, 1, sills[2 * k + 2]!); else bands.push(row(rear, span, k === 10 || k === 12 ? [BIG, 44.3] : [BIG], 1.55, single));
  }
  bands.push(row(rear, [181.6, 182.7], [44.3], 1.55, single), row(side, [-205.05, -204.2], [...sills, BIG], PUNCH, { plain: true }));
  for (const k of range(9)) {
    const w0 = -202.9 + 4.125 * k, bay = k === 1 || k === 2; // the round bay covers the top of two columns
    bands.push(row(side, [w0, w0 + 2.8], sills.filter((_, r) => r <= (bay ? 5 : 21 - 2 * k)), PUNCH, single));
    if (k > 6) cut(side, w0, 1, sills[22 - 2 * k]!); else if (!bay) bands.push(row(side, [w0, w0 + 2.8], [BIG], 1.5, single));
  }
  // Ribbons. The end rows shorten the inner faces as the ends lean back.
  const rows = range(10).map((r) => ({ y: r < 9 ? 15.05 + FLOOR * r : 41.45, h: r < 9 ? 1.15 : 1.75 }));
  for (const { y, h } of rows) {
    bands.push(row(front, [FACE_B + 0.1, END_A - Math.max(0, y + h - KINK_A) * RATE_A - 0.15], [y], h, RIBBON), row(inner, [FRONT + 0.1, END_B - Math.max(0, y + h - KINK_B) * RATE_B - 0.15], [y], h, RIBBON));
    bands.push(...bent({ axis: "u", at: END_A, out: 1 }, [REAR + 1.05, FRONT - 0.15], [y], h, y > KINK_A ? SLOPED : RIBBON, { foot: KINK_A, rate: RATE_A }),
      ...bent({ axis: "w", at: END_B, out: 1 }, [LOW_U + 1.05, FACE_B - 0.15], [y], h, y > KINK_B ? { ...SLOPED, plain: true } : RIBBON, { foot: KINK_B, rate: RATE_B }));
  }
  for (const s of [[-216, -212.2], [-210.9, -206], [-204.7, -200]] as const) bands.push(row({ axis: "u", at: END_A, out: 1 }, s, [23.3], 0.55, { plain: true, lean: { foot: KINK_A, rate: RATE_A } }));
  for (const s of [[181, 185.2], [186.6, 191], [192.4, 196]] as const) bands.push(row({ axis: "w", at: END_B, out: 1 }, s, [34.5], 0.5, { plain: true, lean: { foot: KINK_B, rate: RATE_B } }));

  // Hooded bay on the end of wing A.
  const hood: Span = [-208.4, -202.4];
  volumes.push(box([219, 225.2], [hood[0], hood[1]], 45.2, { ...trim, y0: 38.4 }), box([222, 225.3], [hood[0] + 0.3, hood[1] - 0.3], 48, { y0: 45, solidWall: "loewsTeal", roofColor: "teal", slopeU: -2.1 }), box([219, 222], [hood[0] + 0.3, hood[1] - 0.3], 48, { ...trim, y0: 44 }));
  for (const w of hood) { const cheek: Volume["w"] = w < -205 ? [w, w + 0.35] : [w - 0.35, w]; volumes.push(box([219, 223.6], cheek, 48.4, { ...trim, y0: 44 }), box([223.6, 225.5], cheek, 48.4, { ...trim, y0: 38.4, slopeU: -2.6 })); }
  bands.push(row({ axis: "u", at: 225.3, out: 1 }, [hood[0] + 0.4, hood[1] - 0.4], [44.6], 1.3, { glass: "smoke", pitch: 1.05 }));
  // Round glass bay of the low u wall: skirt, glass, gridded dome.
  const [cu, cw, r] = [180.5, -195.35, 4.7], bay = (y0: number, y1: number, r0: number, r1: number, tone: SlabTone): Tube => ({ from: [cu, cw, y0], to: [cu, cw, y1], radius: r0, endRadius: r1, tone });
  tubes.push(bay(33, 36.3, 2.2, r, "white"), bay(36.3, 38.2, r, r, "white"), bay(38.2, 41.2, r - 0.12, r - 0.12, "libraryDarkGlass"), bay(41.2, 41.4, r + 0.2, r + 0.2, "bakerMetal"), bay(41.4, 42.6, r + 0.1, 4.1, "bakerMetal"), bay(42.6, 43.6, 4.1, 2.9, "garlandMetal"), bay(43.6, 44.1, 2.9, 1.2, "bakerMetal"));
  bands.push({ path: arc(cu, cw, r, 108, 252, 10), y: [38.25], h: 2.9, glass: "smoke", calm: 0.4, frame: "iron", pitch: 1.2 });
  for (const a of range(9)) { const t = (112 + a * 17) * Math.PI / 180, on = (q: number, y: number): [number, number, number] => [cu + q * Math.cos(t), cw + q * Math.sin(t), y]; beams.push({ from: on(4.82, 41.45), to: on(4.15, 42.62), width: 0.07, depth: 0.07, tone: "catDark" }, { from: on(4.15, 42.62), to: on(2.95, 43.62), width: 0.07, depth: 0.07, tone: "catDark" }); }

  // Roof plant: ducts, small units, vents.
  const unit = (u: number, w: number, du: number, dw: number, y: number, h: number, tone: SlabTone = "bakerWhite", turn = 0): void => { slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], y0: y, h, tone, turn }); };
  unit(214, -207.2, 9.5, 1.5, ROOF, 1.1, "garlandMetal"); unit(217.8, -210.2, 1.6, 6, ROOF, 1, "bakerMetal"); unit(210.6, -212.4, 1.5, 1.2, ROOF, 0.5);
  unit(185.4, -190.4, 1.8, 7.5, ROOF, 1.2, "garlandMetal"); unit(186.6, -183.6, 1.6, 7.4, ROOF, 1.1, "garlandMetal", 18); unit(188.4, -177.6, 1.6, 5.2, ROOF, 1.1, "garlandMetal", 8); unit(193.6, -177.2, 1.3, 1.6, ROOF, 0.5); unit(191.6, -193.7, 1, 1, ROOF, 1.2); unit(194, -193.9, 1, 1, ROOF, 1.1);
  for (const [u, w, d] of [[198.9, -211.4, 1.7], [199.6, -209, 1.2], [198.6, -203.4, 1.2], [194, -203.3, 1.2], [190.2, -209.4, 1], [186, -208, 1.8], [189.6, -214.8, 1.1], [185, -213, 0.9], [201.8, -206, 1]] as const) unit(u, w, d, d, HIGH, 0.6, "catWhite");
  tubes.push({ from: [201, -217, HIGH], to: [201, -217, 53.4], radius: 0.22, tone: "catDark" }, { from: [196, -216.6, HIGH], to: [196, -216.6, 53.8], radius: 0.18, tone: "bakerMetal" });
  const name = { text: "LOEWS", bg: "transparent", fg: "#4d5360", fontScale: 1.7 };
  const signs: FittedSign[] = [{ ...name, u: LOW_U - 0.16, w: -180.5, axis: "u", flip: true, y0: 43.35, width: 10.2, height: 2.3 }, { ...name, u: FACE_B + 0.16, w: -178.8, axis: "u", y0: 39.45, width: 10.6, height: 2 }];
  return { volumes, bands, slabs, tubes, beams, signs };
}

function office(): { volumes: Volume[]; bands: WallBand[]; slabs: Slab[]; tubes: Tube[]; beams: FittedBeam[] } {
  const LOW = 138.9, STEP = 153.7, HI = 179.1, FACE = -197.7, KINK = 38, RATE = 0.746, ARCADE = 11.5, WALL = -205.9, slabs: Slab[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [];
  const back = FACE - (ROOF - KINK) * RATE;
  const volumes: Volume[] = [
    box([LOW + 0.05, STEP], [-243.1, -204.3], ROOF, white), box([LOW + 0.05, STEP], [-204.3, back], ROOF, { ...white, y0: ARCADE }), box([LOW + 0.05, STEP], [back, FACE], ROOF, { ...trim, y0: ARCADE, slopeW: KINK - ROOF }),
    box([STEP, HI], [-243.1, WALL], ROOF, white),
    box([LOW, LOW + 1], [-243.1, -204.3], 46.1, trim), box([LOW, LOW + 1], [-204.3, -201.9], 46.1, { ...trim, y0: 9.2 }), box([LOW, LOW + 1], [-201.9, -196.6], 46.05, { ...trim, y0: 9.2, slopeW: -7.25 }),
    // Penthouse with its sloped glass and the white side walls that frame it.
    box([152.8, HI + 0.1], [-230.1, -215.8], 57.4, { solidWall: "white", roofColor: "recWhite", y0: 44 }), box([153, HI], [-215.8, -211.1], 55.2, { ...trim, y0: 44 }),
    box([153.6, HI - 0.9], [-211.1, -205.75], 55.2, { solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal", y0: 44, slopeW: -8.9 }),
    ...[152.7, HI - 0.85].flatMap((u): Volume[] => [box([u, u + 1.05], [-215.8, -211.9], 57.7, { ...trim, y0: 14.5 }), box([u, u + 1.05], [-211.9, -204.9], 57.7, { ...trim, y0: u < 160 ? 40 : 14.5, slopeW: -12 })]),
    box([152.75, HI + 0.05], [-238.3, -230], 47.9, { ...white, y0: 44 }),
    // Cooling tower box, open on top.
    box([152.4, 164.1], [-240.1, -230.1], 50.9, { solidWall: "stadiumCharcoal", roofColor: "stadiumWhite", y0: 47 }),
  ];
  const lane: Wall = { axis: "u", at: LOW, out: -1 }, rear: Wall = { axis: "w", at: -243.1, out: -1 }, high: Wall = { axis: "u", at: HI, out: 1 }, pentHigh: Wall = { axis: "u", at: HI + 0.11, out: 1 }, step: Wall = { axis: "u", at: STEP, out: 1 }, front: Wall = { axis: "w", at: FACE, out: 1 };
  const pent: Wall = { axis: "u", at: 152.8, out: -1 }, down = (from: number, n: number): number[] => range(n).map((k) => OFFICE_SILL - OFFICE * (from + k));
  const slot: Look = { pitch: 1.15 };
  const bands: WallBand[] = [
    ...([[-241.9, -237.4], [-236.1, -230], [-228.8, -224.3]] as const).map((s) => row(lane, s, [...down(0, 7), 16.45], PUNCH, slot)),
    ...([[-222.9, -217.9], [-216.7, -211.8], [-210.5, -205.5]] as const).map((s) => row(lane, s, down(0, 7), PUNCH, slot)),
    row(lane, [-204.3, -202.5], down(0, 1), PUNCH, slot), row(lane, [-204.3, -199.7], down(1, 6), PUNCH, slot),
    ...([[-222.9, -217.9], [-216.8, -211.8], [-210.6, -205.5], [-204.2, -198.5]] as const).map((s) => row(lane, s, [13.65], 1.85, { glass: "dark", pitch: 1.7 })),
    row(lane, [-216.8, -212], [4.9], 4.4, { pitch: 1.6, calm: 0.88 }),
    ...([[170.3, 177.2], [162.1, 169], [153.9, 160.8], [145.7, 152.6], [139.9, 144.3]] as const).map((s, k) => row(rear, s, [...down(0, 7), ...(k < 3 ? [16.6] : [])], PUNCH, slot)),
    ...([[146, 152.7], [139.6, 144.4]] as const).map((s) => row(rear, s, [15.5], 2.6, { plain: true, calm: 0.88 })),
    row({ ...high, at: HI + 0.06 }, [-237.5, -230.1], [OFFICE_SILL + OFFICE], PUNCH, slot), row(pentHigh, [-230.1, -218.9], [OFFICE_SILL + OFFICE], PUNCH, slot), row(high, [-242.3, -218.9], down(0, 7), PUNCH, slot), row(pentHigh, [-223.6, -219.4], [49.1], 2.3, { plain: true }),
    ...bent(front, [139.95, 153.5], down(1, 6), 1.1, { glass: "onyx", calm: 0.9, pitch: 2.2 }, { foot: KINK, rate: RATE }), row(step, [-205.7, FACE - 0.6], down(1, 7), 1.1, slot), row(step, [-205.7, -202.6], down(0, 1), PUNCH, slot),
    // Top storey behind the leaning front: blue glass at the corner, a deep framed window beside it.
    row(front, [139.95, 144.6], [41], 3.2, { glass: "smoke", calm: 0.7, pitch: 1.2, lean: { foot: KINK, rate: RATE } }), row(front, [145.3, 152.5], [41.3], 2.9, { glass: ["teal", "smoke"], pitch: 1.8, lean: { foot: KINK, rate: RATE } }),
    { path: along({ axis: "w", at: WALL, out: 1 }, [STEP, HI]), y: range(9).map((k) => 44.45 - OFFICE * (k + 1)), h: OFFICE, glass: "onyx", calm: 0.88, frame: "pewter", pitch: 1.1, rails: [1.22, 2.44] },
    // Lit office rows behind the dark glass, estimated.
    ...([[42.2, 158, 178], [38.6, 155, 163], [35, 156, 178], [31.3, 154.5, 165], [31.3, 172, 178], [27.6, 154.5, 162]] as const).map(([y, a, b]): WallBand => ({ path: along({ axis: "w", at: WALL + 0.1, out: 1 }, [a, b]), y: [y], h: 0.9, glass: ["smoke", "onyx", "smoke"], calm: 0.7, frame: "pewter", pitch: 1.1 })),
    { path: along({ axis: "w", at: -205.65, out: 1 }, [STEP, HI - 0.9]), y: [46.4], h: 8.8, glass: "onyx", calm: 0.9, frame: "pewter", pitch: 1.1, rails: range(7).map((k) => 1.1 * (k + 1)), lean: { foot: 46.4, rate: 0.6 } },
    // Penthouse end wall and the strip under the plant.
    ...([[-223.2, -222.3, 44.7, 1.6], [-215.6, -214.6, 44.5, 2.1], [-211, -210.1, 44.5, 2.1], [-223.2, -222.35, 51.5, 0.7], [-223.2, -222.35, 49.4, 0.7]] as const).map(([a, b, y, h]) => row(pent, [a, b], [y], h, { plain: true })),
    row({ axis: "w", at: -238.3, out: -1 }, [169.8, 176.2], [45.8], 1.15, slot), row({ axis: "w", at: -238.3, out: -1 }, [153.6, 168.6], [45.8], 1.15, slot), row(pent, [-236.8, -231], [45.2], 1.2, slot),
    row({ axis: "w", at: WALL, out: 1 }, [160, 168.6], [5.6], 3.4, { glass: "dark", pitch: 1.8 }),
  ];
  slabs.push(quad(pent, [-213.7, -212.1], 0.04, 48.1, 2.4, "limestone"));
  const post = (u: Slab["u"], w: Slab["w"], y0: number, top: number, tone: SlabTone = "white"): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
  // Legs of the arcade, and the frame round the deep window.
  post([LOW, LOW + 1.2], [-198.2, -196.6], 0, 9.3); post([143.3, 144.6], [-198.7, FACE + 0.05], 0, ARCADE); post([152.5, STEP], [-198.7, FACE + 0.05], 0, ARCADE); post([152.4, STEP], [-204.4, -203.4], 0, ARCADE);
  post([144.6, 145.3], [-204, -199.9], 41, 45.2); post([152.5, STEP], [-204, -199.9], 41, 45.2); post([144.6, STEP], [-203.9, -202.3], ROOF - 0.1, 45.2); post([144.6, STEP], [-201, -199.8], 40.9, 41.35);
  post([LOW, 147], [-243.15, -242.6], ROOF, 46.1); post([147, HI], [-243.15, -242.7], ROOF, 45.2);
  // Ledge between the curtain wall and the sloped glass, with two brackets.
  post([STEP, HI - 0.9], [WALL - 0.1, WALL + 0.35], 44.45, 44.8, "stadiumCharcoal"); for (const u of [161.6, 170.5]) post([u - 0.35, u + 0.35], [WALL - 0.3, WALL + 0.5], 44.6, 46.5, "garlandMetal");
  // Teal barrel over the plant and the louvred cooling tower.
  tubes.push({ from: [164.2, -230, 48], to: [178.6, -230, 48], radius: 6.7, tone: "loewsTeal", mouth: "medPlant" });
  slabs.push({ u: [164.2, 178.5], w: [-234.6, -230], y0: 52.7, h: 0.25, tone: "verdigris" });
  for (const y of [47.1, 48.15, 49.2, 50.25, 51.3]) for (const s of [{ u: [152.2, 164.3], w: [-240.4, -239.9] }, { u: [151.95, 152.45], w: [-240.3, -230.2] }, { u: [164.05, 164.5], w: [-240.3, -236] }] as Pick<Slab, "u" | "w">[]) slabs.push({ ...s, y0: y, h: 0.62, tone: y % 2 < 1 ? "verdigris" : "catFin" });
  for (const s of [{ u: [152.3, 164.2], w: [-240.3, -240] }, { u: [152.2, 152.5], w: [-240.3, -230.2] }, { u: [164, 164.3], w: [-240.3, -230.2] }] as Pick<Slab, "u" | "w">[]) slabs.push({ ...s, y0: 47, h: 5.2, tone: "catDark" });
  for (const u of [157.3, 161.2]) { tubes.push({ from: [u, -234.9, 50.9], to: [u, -234.9, 51.5], radius: 1.75, tone: "bakerMetal", mouth: "garlandInside" }); for (const turn of range(6)) slabs.push({ u: [u - 0.1, u + 0.1], w: [-236.5, -233.3], turn: turn * 30, y0: 51.55, h: 0.05, tone: "bakerWhite" }); }
  // Low roof: brown grating walk, drains. Penthouse roof: units, vents, three antenna frames.
  post([150.6, 151.7], [-236, -208.6], ROOF, ROOF + 0.12, "medTan"); for (const w of [-229, -208.8]) post([145.4, 146.4], [w - 0.5, w + 0.5], ROOF, ROOF + 0.15, "limestone"); post([140.4, 142.2], [-222, -220.4], ROOF, ROOF + 0.5, "catFin");
  for (const [u, w, d, tone] of [[160.6, -217.5, 2.1, "bakerMetal"], [161.5, -223.2, 1.5, "catRust"], [159, -226.7, 1.5, "bakerWhite"], [158.8, -223, 1.5, "bakerWhite"], [157.8, -229, 1.7, "bakerWhite"], [155.9, -223.8, 1.5, "bakerWhite"], [153.9, -224.9, 1.9, "bakerWhite"], [153.6, -228.7, 1.5, "bakerWhite"]] as const) slabs.push({ u: [u - d / 2, u + d / 2], w: [w - d / 2, w + d / 2], y0: 57.4, h: 0.9, tone });
  for (const [u, w] of [[176.3, -224.5], [157, -225.6], [154.4, -217.6]] as const) {
    slabs.push({ u: [u - 1.5, u + 1.5], w: [w - 1.2, w + 1.2], y0: 57.7, h: 0.18, tone: "catFin" });
    for (const [du, dw] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]] as const) { tubes.push({ from: [u + du, w + dw, 57.4], to: [u + du, w + dw, 60], radius: 0.06, tone: "bakerMetal" }, { from: [u + du, w + dw, 58.4], to: [u + du, w + dw, 60.1], radius: 0.15, tone: "bakerWhite" }); }
    beams.push({ from: [u - 1.3, w - 1, 59.2], to: [u + 1.3, w - 1, 59.2], width: 0.08, depth: 0.08, tone: "bakerMetal" }, { from: [u - 1.3, w + 1, 59.2], to: [u + 1.3, w + 1, 59.2], width: 0.08, depth: 0.08, tone: "bakerMetal" });
  }
  return { volumes, bands, slabs, tubes, beams };
}

/** Walk a path in pieces of `step` metres: pieces at even places when even, the ones between when not. */
function pieces(path: Plan, step: number, even: boolean): Plan[] {
  return path.slice(1).flatMap(([u1, w1], i): Plan[] => {
    const [u0, w0] = path[i]!, n = Math.max(1, Math.round(Math.hypot(u1 - u0, w1 - w0) / step)), at = (t: number): Plan[number] => [u0 + (u1 - u0) * t / n, w0 + (w1 - w0) * t / n];
    return range(n).filter((k) => (k % 2 === 0) === even).map((k) => [at(k), at(k + 1)]);
  });
}
const cornerOf = (from: number, to: number, steps: number): Plan => arc(236.9, -165.6, 4.8, from, to, steps);
const CURVE: Plan = [[172.8, -171.4], [173.4, -168.4], [174.7, -166], [176.5, -164], [178.8, -162.4], [181.6, -161.3], [184.8, -160.8]];
const STREET_FACE: Plan = [[172.8, -182], ...CURVE, ...cornerOf(90, 0, 6), [241.7, -218]];

function podium(): { volumes: Volume[]; bands: WallBand[]; slabs: Slab[]; tubes: Tube[]; beams: FittedBeam[]; signs: FittedSign[] } {
  const PORCH: Plan = [[172.8, -182.1], [159.2, -182.1], [158, -182.6], [157.6, -183.8], [157.6, -197.8], [158, -199], [159.2, -199.4], [172.8, -199.4]], LIP = 15.1;
  const volumes: Volume[] = [
    planVolume(clockwise([...STREET_FACE, [179, -218], [179, -205.9], [170.6, -205.9], [172.3, -202.8], [172.8, -199.4]]), PODIUM, { solidWall: "white", roofColor: "loewsRoof" }),
    planVolume(clockwise(PORCH), 12.5, { solidWall: "white", roofColor: "recBrown", y0: 9.6 }),
    // The lip of the porch climbs to the podium's, and drops behind it as a curved screen.
    box([168, 171.6], [-182.45, -182.05], 13.2, { ...trim, y0: 12, slopeU: 1.9 }), box([171.6, 173.1], [-182.45, -182.05], LIP, { ...trim, y0: 12 }),
    // Sloped pale canopy between porch and hotel.
    box([173.6, 178.9], [-196.5, -184.2], 13, { y0: 12.3, solidWall: "medCream", roofColor: "wesleyCream", slopeU: 2.2 }),
  ];
  const slabs: Slab[] = [
    ...run(STREET_FACE, 0.42, { y0: 14.1, h: LIP - 14.1, tone: "white" }), ...run(STREET_FACE, 0.1, { y0: LIP + 0.2, h: 0.12, tone: "iron" }),
    ...run([[158.9, -199.2], ...PORCH.slice(1, 6).reverse(), [168, -182.25]], 0.36, { y0: 12.2, h: 1, tone: "white" }), ...run([[158.9, -199.2], [172.8, -199.2]], 0.36, { y0: 12.2, h: 1, tone: "white" }),
    ...run([[170.4, -205.6], [171.3, -204.2], [172.1, -202.4], [172.5, -199.2]], 0.4, { y0: 0, h: 14.9, tone: "white" }),
    ...[9.1, 10.35, 10.6, 10.85, 11.1].flatMap((y) => run(STREET_FACE.slice(1), 0.05, { y0: y, h: 0.05, tone: "catFin" })),
  ];
  // Joints of the panels, one flat strip each.
  const west: Wall = { axis: "w", at: -160.8, out: 1 }, avenue: Wall = { axis: "u", at: 241.7, out: 1 };
  for (let u = 187; u < 237; u += 4) slabs.push(quad(west, [u - 0.03, u + 0.03], 0.02, u > 197 ? 8.8 : 4, u > 197 ? 5.3 : 10, "catFin")); for (let w = -169.5; w > -217; w -= 4) slabs.push(quad(avenue, [w - 0.03, w + 0.03], 0.02, 8.2, 5.9, "catFin"));
  const shop: Look = { pitch: 1.05, calm: 0.7, rails: [1.3, 2.5] }, onCurve = (a: number, b: number): Plan => { // metres along the curve
    let left = 0; const out: Plan = [];
    CURVE.slice(1).forEach(([u1, w1], i) => { const [u0, w0] = CURVE[i]!, len = Math.hypot(u1 - u0, w1 - w0), p = (d: number): Plan[number] => [u0 + (u1 - u0) * d / len, w0 + (w1 - w0) * d / len]; const s = Math.max(a - left, 0), e = Math.min(b - left, len); if (e > s) { if (!out.length) out.push(p(s)); out.push(p(e)); } left += len; });
    return out.reverse();
  };
  const bands: WallBand[] = [
    ...[0.2, 2.5, 4.8, 7.1, 9.4, 14.4].map((s): WallBand => ({ path: onCurve(s, s + 1.25), y: [10.4], h: 2.5, glass: "onyx", calm: 0.6, frame: "iron", pitch: 3 })),
    { path: onCurve(0.6, 10.8), y: [5.2], h: 2.5, glass: "onyx", calm: 0.6, frame: "iron", pitch: 1.6 },
    row(west, [199.5, 233.9], [5.9], 2.7, { pitch: 1.15, calm: 0.75 }), row(west, [209.2, 212.6], [2.7], 2.3, shop), row(west, [213.2, 220.8], [2.6], 2.3, shop), row(west, [222.3, 225.5], [1.6], 3.3, shop), row(west, [226.6, 231.2], [1.2], 3.7, shop), row(west, [232.4, 236.6], [1], 3.9, shop),
    { path: cornerOf(28, 62, 2), y: [0.7], h: 4.2, glass: "onyx", ...shop, frame: "iron", pitch: 1.05 }, row(avenue, [-169.6, -165.9], [0.6], 4.3, shop), row(avenue, [-174.2, -170.6], [0.6], 4.3, shop),
    row(avenue, [-198.2, -180.1], [6.6], 1.35, { ...shop, pitch: 0.9 }), row(avenue, [-182.9, -181.5], [1.2], 3.7, { plain: true, calm: 0.85 }), row(avenue, [-186.7, -185], [1.2], 3.7, { plain: true, calm: 0.85 }), row(avenue, [-190.2, -187.6], [1.2], 3.9, { plain: true, calm: 0.85 }), row(avenue, [-192.7, -191.7], [4], 1, { plain: true }), row(avenue, [-177.7, -176.8], [3.8], 0.9, { plain: true }), row(avenue, [-208.3, -206.9], [1.4], 2.6, { plain: true, calm: 0.85 }),
    // Lobby glass at the back of the porch.
    row({ axis: "u", at: 172.8, out: -1 }, [-199, -182.4], [5], 4.4, { glass: "dark", pitch: 1.5, rails: [2.6], calm: 0.7 }),
  ];
  slabs.push(quad({ axis: "u", at: 172.8, out: -1 }, [-174.6, -172.4], 0.04, 6.4, 1.8, "catFin"));
  // Striped valance over the restaurant windows.
  const valance: Plan = [[212.8, -160.6], [236.9, -160.6], ...arc(236.9, -165.6, 5, 90, 0, 8).slice(1), [241.9, -174.6]];
  for (const even of [true, false]) for (const p of pieces(valance, 0.42, even)) slabs.push(...run(p, 0.06, { y0: 4.9, h: 0.55, tone: even ? "garlandBlack" : "white" }));
  // Black canopy over the street door, its curved top in three planes.
  const DOOR: Slab["u"] = [222, 225.7];
  slabs.push({ u: DOOR, w: [-160.8, -154.9], y0: 4.3, h: 0.7, tone: "garlandBlack" }, { u: [222.35, 225.35], w: [-160.8, -154.95], y0: 5, h: 0.35, tone: "garlandBlack" }, { u: [222.95, 224.75], w: [-160.8, -155], y0: 5.35, h: 0.25, tone: "garlandBlack" });
  for (const u of [222.15, 225.55]) slabs.push({ u: [u - 0.06, u + 0.06], w: [-155.2, -155.08], y0: 0.5, h: 3.9, tone: "iron" });
  // Navy blade sign on the round corner, white and red on its West End face.
  slabs.push({ u: [239.5, 241.5], w: [-161.75, -161.35], turn: 45, y0: 7.4, h: 6.5, tone: "loewsNavy" },
    { u: [239.52, 241.16], w: [-161.56, -161.2], turn: 45, y0: 7.7, h: 5.9, tone: "bakerWhite" }, { u: [239.55, 241.12], w: [-161.545, -161.165], turn: 45, y0: 9.4, h: 2.8, tone: "cupRed" });
  // Curved white buttress on 21st.
  slabs.push({ u: [241.7, 242.7], w: [-179.8, -179.4], y0: 0, h: 5.1, tone: "white" }, { u: [242.7, 243.6], w: [-179.8, -179.4], y0: 0, h: 4.4, tone: "white" }, { u: [243.6, 244.4], w: [-179.8, -179.4], y0: 0, h: 3.1, tone: "white" });

  // Podium roof: drains, framed skylights, fenced plant, fans.
  for (const [u, w] of [[188.1, -163.5], [202.2, -165.2], [212.6, -165.1], [223.3, -165], [233.9, -165.1], [240, -165.6], [240.2, -190], [234, -190], [223.5, -190], [212.8, -190], [202.3, -190]] as const) slabs.push({ u: [u - 0.4, u + 0.4], w: [w - 0.4, w + 0.4], y0: PODIUM, h: 0.08, tone: "bakerWhite" }, { u: [u - 0.15, u + 0.15], w: [w - 0.15, w + 0.15], y0: PODIUM + 0.08, h: 0.03, tone: "catDark" });
  for (const w of [-169.2, -165.3]) { slabs.push({ u: [215.4, 219.4], w: [w - 1.15, w + 1.15], y0: PODIUM, h: 0.8, tone: "bakerWhite" }); for (const turn of [25, -25]) for (const u of [216.4, 218.4]) slabs.push({ u: [u - 0.05, u + 0.05], w: [w - 1.1, w + 1.1], turn, y0: PODIUM + 0.8, h: 0.03, tone: "catDeck" }); }
  slabs.push(...run(closed(rect(232.7, 238.8, -177.8, -171.6)), 0.15, { y0: PODIUM + 0.35, h: 1.1, tone: "catWhite" }), ...run([[215, -194.6], [207, -194.6], [207, -190.6], [214.6, -190.6]], 0.15, { y0: PODIUM + 0.2, h: 1.2, tone: "limestone" }),
    { u: [217, 221.6], w: [-194.6, -192.2], y0: PODIUM + 0.2, h: 1.8, tone: "catRust" }, { u: [217, 221.6], w: [-194.6, -192.2], y0: PODIUM + 2, h: 0.08, tone: "bakerMetal" }, { u: [213.4, 217], w: [-194, -193], y0: PODIUM + 0.2, h: 1, tone: "garlandMetal" }, { u: [198, 199.7], w: [-197, -195.6], y0: PODIUM, h: 0.5, tone: "bakerWhite" });
  const tubes: Tube[] = [];
  const stack = (u: number, w: number, r: number, h: number, tone: SlabTone = "bakerWhite"): void => { tubes.push({ from: [u, w, PODIUM], to: [u, w, PODIUM + h], radius: r, tone, mouth: "garlandInside" }); };
  for (const u of [223.5, 224.7, 226, 227.6, 229]) stack(u, -193.1, 0.48, 1); for (const [u, w] of [[208.6, -193.4], [210.4, -193], [234.6, -174.8], [235.8, -173.4], [237.2, -175.8]] as const) stack(u, w, 0.6, 1.3); stack(200.4, -167, 0.35, 0.6);
  // Bars of the pale glazed slope between porch and hotel.
  const beams: FittedBeam[] = [], slope = (u: number, w: number): [number, number, number] => [u, w, 13.03 + (u - 173.6) * 2.2 / 5.3];
  for (let k = 0; k <= 7; k++) { const w = -196.45 + k * 12.2 / 7; beams.push({ from: slope(173.6, w), to: slope(178.9, w), width: 0.09, depth: 0.06, tone: "catFin" }); }
  for (const u of [173.65, 175.4, 177.15, 178.85]) beams.push({ from: slope(u, -196.5), to: slope(u, -184.2), width: 0.09, depth: 0.06, tone: "catFin" });
  // Fenced unit beside the hotel on the curve.
  slabs.push({ u: [174.6, 177.4], w: [-177.2, -173], y0: PODIUM, h: 1.1, tone: "catWhite" }, { u: [174.9, 177.1], w: [-176.8, -173.4], y0: PODIUM + 1.1, h: 0.5, tone: "catFin" });
  // Ceilings of the porch and the arcade, in a cool tone: warm pale ones are darkened to near black under a roof.
  slabs.push({ u: [158.2, 172.7], w: [-199.2, -182.5], y0: 9.5, h: 0.1, tone: "medSilver" }, { u: [140.1, 153.6], w: [-204.2, -197.9], y0: 11.4, h: 0.1, tone: "medSilver" });
  // Porch: framed skylights in two rows, columns, sign.
  for (const u of [159.6, 163, 166.5, 170.2]) for (const w of [-193.9, -187.5]) { slabs.push({ u: [u - 0.6, u + 0.6], w: [w - 2.1, w + 2.1], y0: 12.5, h: 0.3, tone: "catWhite" }); for (const k of [-1, 0, 1]) slabs.push({ u: [u - 0.45, u + 0.45], w: [w + k * 1.36 - 0.6, w + k * 1.36 + 0.6], y0: 12.8, h: 0.05, tone: "catDark" }); }
  for (const [u, w] of [[160.6, -183.6], [160.6, -197.8], [171, -183.4]] as const) tubes.push({ from: [u, w, 4.2], to: [u, w, 9.7], radius: 0.42, tone: "white" });
  const signs: FittedSign[] = [
    { u: 162.8, w: -182.02, axis: "w", y0: 9.95, width: 4.4, height: 1.1, text: "LOEWS", bg: "transparent", fg: "#2c2f36", fontScale: 1.5 }, { u: 162.8, w: -182.02, axis: "w", y0: 9.7, width: 4.2, height: 0.4, text: "VANDERBILT HOTEL", bg: "transparent", fg: "#2c2f36", fontScale: 1.2 },
  ];
  return { volumes, bands, slabs, tubes, beams, signs };
}

const rooms = hotel(), offices = office(), base = podium(), plaza = loewsPlaza();

export const LOEWS: Massing = {
  grid: 58.8,
  baseH: 0,
  closedEaves: true,
  volumes: [...rooms.volumes, ...offices.volumes, ...base.volumes, ...plaza.volumes],
  wallBands: [...rooms.bands, ...offices.bands, ...base.bands],
  slabs: [...rooms.slabs, ...offices.slabs, ...base.slabs, ...plaza.slabs],
  tubes: [...rooms.tubes, ...offices.tubes, ...base.tubes, ...plaza.tubes],
  beams: [...rooms.beams, ...offices.beams, ...base.beams],
  doors: [
    { name: "main", u: 172.7, w: -190.6, axis: "u", flip: true, y: 4.95, width: 3.4, height: 2.6, glazed: true, storefront: true },
    { name: "office", u: 164, w: -205.8, axis: "w", y: 4.9, width: 2.4, height: 2.6, glazed: true, storefront: true },
    { name: "restaurant", u: 223.9, w: -160.7, axis: "w", y: 1.35, width: 2, height: 2.5, glazed: true, storefront: true },
  ],
  signs: [...rooms.signs, ...base.signs, ...plaza.signs],
  fences: plaza.fences,
  patioTables: plaza.patioTables,
  plants: plaza.plants,
  pavements: plaza.pavements,
  groundPaint: plaza.groundPaint,
};
