import type { Fence, FittedBeam, GardenPlant, GroundPaint, Pavement, PavementTone, Slab, SlabTone, Stair, Tube } from "./buildingSpecs";
import { closed, rect, run } from "./caterpillarPlaza";
import { clockwise, type Plan } from "./wallBands";

// Pool court on the eighth floor, street edges, service yard and drive of the Infinity apartments, and the ground round the shop strip. Grid 58.6,
// read off the 2026 aerial and the street pictures. Street trees are in CONFIG.trees.planted.

type Span = [number, number];
const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });
const low = (h: number, tone: SlabTone = "homewoodTrim"): Omit<Slab, "u" | "w" | "turn"> => ({ onGround: true, h, tone });

/** Furniture of the pool court. D is the height of the deck. */
function court(D: number) {
  const slabs: Slab[] = [], tubes: Tube[] = [], fences: Fence[] = [], beams: FittedBeam[] = [], plants: GardenPlant[] = [];
  const at = (u: Span, w: Span, y: number, h: number, tone: SlabTone, turn = 0): void => { slabs.push({ u, w, y0: D + y, h, tone, ...(turn && { turn }) }); };
  const mid = (u: number, w: number, du: number, dw: number, y: number, h: number, tone: SlabTone, turn = 0): void => at([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], y, h, tone, turn);
  const disc = (u: number, w: number, y: number, h: number, radius: number, tone: SlabTone): void => { tubes.push({ from: [u, w, D + y], to: [u, w, D + y + h], radius, tone }); };

  // Floor: timber all over, cream pavers round the pool, two lawns.
  at([-472.3, -461.5], [-369.4, -358], 0, 0.04, "infinityDeck"); at([-461.5, -430.1], [-373.8, -356.7], 0, 0.04, "infinityDeck");
  at([-449, -430.1], [-369.3, -358], 0.04, 0.03, "homewoodCream"); at([-445.1, -438.1], [-373.1, -369.3], 0.04, 0.03, "homewoodCream"); at([-450.8, -449], [-367.6, -359.4], 0.04, 0.03, "homewoodCream");
  at([-437.1, -430.1], [-373.8, -372.4], 0.04, 0.05, "calhounOlive"); at([-460, -452.1], [-367.6, -360.2], 0.04, 0.04, "calhounOlive");
  // Pool with a pale coping and a shallow shelf at the south end, where four white loungers stand.
  at([-447.1, -431.3], [-366.8, -360.3], 0.06, 0.05, "bakerWhite"); at([-441.7, -431.5], [-366.55, -360.6], 0.1, 0.03, "villagePool"); at([-446.9, -441.7], [-366.55, -360.6], 0.1, 0.025, "infinityMint");
  for (const u of [-441, -441.35]) at([u - 0.03, u + 0.03], [-366.55, -360.6], 0.12, 0.02, "teal");
  for (const w of [-366, -364.6, -362.8, -361.6]) { mid(-446.1, w, 1.8, 0.62, 0.12, 0.28, "white"); mid(-446.8, w, 0.6, 0.62, 0.4, 0.22, "white"); }
  for (const [u, w] of [[-434.8, -366.9], [-435.3, -366.9], [-442.5, -364.7], [-442.5, -362.7]] as const) beams.push({ from: [u, w - 0.5, D + 0.8], to: [u, w + 0.4, D + 0.8], width: 0.05, depth: 0.05, tone: "bakerMetal" }, { from: [u, w - 0.5, D], to: [u, w - 0.5, D + 0.8], width: 0.05, depth: 0.05, tone: "bakerMetal" }, { from: [u, w + 0.4, D], to: [u, w + 0.4, D + 0.8], width: 0.05, depth: 0.05, tone: "bakerMetal" });
  mid(-432.9, -367.4, 1.8, 0.9, 0.07, 0.7, "bakerWhite");
  // Loungers: twelve along the west wall with stools between them, five by the pool.
  const lounger = (u: number, w: number, along: "u" | "w"): void => {
    if (along === "w") { mid(u, w + 0.15, 0.62, 1.5, 0.06, 0.3, "infinityMint"); mid(u, w - 0.75, 0.62, 0.5, 0.06, 0.55, "infinityMint"); mid(u, w - 0.75, 0.5, 0.2, 0.61, 0.08, "woodOrange"); }
    else { mid(u - 0.15, w, 1.3, 0.62, 0.08, 0.3, "infinityMint"); mid(u + 0.65, w, 0.45, 0.62, 0.08, 0.55, "infinityMint"); mid(u + 0.65, w, 0.2, 0.5, 0.63, 0.08, "woodOrange"); }
  };
  const rows = [-445.4, -446.6, -447.8, -449.1, -450.5, -451.9, -453.4, -454.6, -456, -457.3, -458.6, -460.1];
  rows.forEach((u, i) => { lounger(u, -371, "w"); if (i) disc((u + rows[i - 1]!) / 2, -371.4, 0.04, 0.45, 0.24, i % 3 ? "bakerWhite" : "zerfossUnit"); });
  for (const w of [-366.4, -364.9, -363.4, -362, -360.5]) lounger(-448.7, w, "u");
  // Corner lawn and the two daybeds.
  mid(-431.8, -371.2, 3, 2.1, 0.05, 0.42, "infinityNavy"); mid(-433.2, -371.2, 0.25, 1.7, 0.47, 0.2, "bakerWhite"); mid(-434.7, -370.9, 1.7, 1.7, 0.05, 0.42, "slate"); mid(-434.7, -371.65, 1.7, 0.25, 0.47, 0.4, "slate"); mid(-435, -371.1, 0.45, 0.45, 0.47, 0.12, "woodOrange", 20);
  disc(-435.4, -373.1, 0.09, 0.5, 0.33, "bakerWhite"); for (const u of [-434.8, -436.1]) mid(u, -373.1, 0.5, 0.5, 0.09, 0.42, "homewoodCream");
  // Disc lamps on slim poles.
  for (const [u, w] of [[-434.4, -358.5], [-441.2, -358.5], [-447.4, -358.5], [-453.6, -358.5], [-459.8, -358.5], [-430.6, -367.7], [-430.6, -359.8], [-437.4, -369.2], [-445.5, -369.2]] as const) {
    disc(u, w, 0, 2.9, 0.05, "bakerMetal"); tubes.push({ from: [u, w, D + 2.75], to: [u, w, D + 2.95], radius: 0.18, endRadius: 0.46, tone: "bakerWhite" }); disc(u, w, 2.95, 0.05, 0.46, "white");
  }
  // Seating lawn.
  for (const [w, back] of [[-367, -0.32], [-360.7, 0.32]] as const) { mid(-455.3, w, 2.6, 0.85, 0.08, 0.42, "infinityNavy"); mid(-455.3, w + back, 2.6, 0.22, 0.5, 0.35, "infinityNavy"); }
  for (const [u, w] of [[-455.5, -366.1], [-455, -361.7]] as const) { mid(u, w, 1.2, 0.55, 0.42, 0.06, "bakerWhite"); disc(u, w, 0.08, 0.36, 0.08, "bakerMetal"); }
  const chair = (u: number, w: number, turn: number, tone: SlabTone, size = 0.45, trim?: SlabTone): void => {
    const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
    mid(u, w, size, size, 0.08, 0.4, tone, turn); mid(u - c * size / 2, w - s * size / 2, 0.1, size + 0.06, 0.08, 0.8, trim ?? tone, turn); // faces its own +u
  };
  for (const [u, w, turn] of [[-454.5, -365.3, 215], [-456.8, -365.4, 145], [-453.6, -362.3, 325], [-455.9, -362.2, 35]] as const) chair(u, w, turn, "slate", 0.75, "bakerWhite");
  const table = (u: number, w: number, size: number, seats: number[], tone: SlabTone = "homewoodTrim"): void => {
    mid(u, w, size, size, 0.72, 0.05, tone); disc(u, w, 0.08, 0.64, 0.05, "catDark");
    for (const a of seats) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); chair(u + c * (size / 2 + 0.2), w + s * (size / 2 + 0.2), a + 180, "woodOrange", 0.4); }
  };
  table(-453.5, -366, 0.72, [90, 270]); table(-452.7, -363.9, 0.72, [0, 180]); table(-455.2, -363.8, 1.05, [0, 90, 180, 270]); table(-458.5, -365.7, 0.72, [0, 180]); table(-458.3, -363.5, 0.72, [0, 180]); table(-458.3, -361.8, 1.1, [0, 90, 180, 270], "catDark");
  for (const [u, w] of [[-452.5, -366.2], [-453.7, -367.2], [-452.8, -363.2], [-453.4, -360.7], [-454.4, -363], [-457.5, -362.5], [-456.9, -360.7], [-458.2, -365]] as const) disc(u, w, 0.08, 0.45, 0.26, "bakerWhite");
  // Pots with clipped evergreens, two trough planters.
  for (const [u, w] of [[-452.4, -367.1], [-459.5, -367.1], [-452.4, -360.6], [-459.6, -360.6]] as const) { tubes.push({ from: [u, w, D + 0.05], to: [u, w, D + 0.6], radius: 0.24, endRadius: 0.32, tone: "zerfossStone", mouth: "mulch" }); tubes.push({ from: [u, w, D + 0.6], to: [u, w, D + 1.9], radius: 0.34, endRadius: 0.06, tone: "ivy" }); }
  for (const [u, w] of [[-458.4, -367.3], [-459.5, -364.5]] as const) { mid(u, w, 1.05, 0.45, 0.05, 0.6, "bakerWhite"); mid(u, w, 0.85, 0.28, 0.65, 0.12, "ivy"); }
  for (const [u, w] of [[-462.1, -365.5], [-459.7, -365.2], [-461.8, -363.1]] as const) disc(u, w, 0.04, 0.5, 0.3, "zerfossStone");
  // Grill bar, heaters, fire tables, lounge set.
  at([-466.7, -463.9], [-367.6, -366], 0.04, 0.95, "homewoodTrim"); at([-466.7, -466], [-369.4, -367.6], 0.04, 0.95, "homewoodTrim"); at([-466.75, -463.85], [-367.65, -365.9], 0.99, 0.06, "homewoodCream"); at([-466.75, -465.95], [-369.4, -367.6], 0.99, 0.06, "homewoodCream"); at([-466.1, -465.4], [-369, -367.9], 0.04, 1.15, "bakerMetal");
  for (const w of [-366.3, -362.7]) { disc(-462.35, w, 0.04, 2.1, 0.06, "bakerMetal"); disc(-462.35, w, 0.04, 0.6, 0.18, "bakerMetal"); disc(-462.35, w, 2.1, 0.12, 0.28, "bakerMetal"); }
  mid(-464.35, -362.7, 1.05, 1.1, 0.04, 0.45, "zerfossUnit"); for (const d of [-0.55, 0.55]) disc(-464.35, -362.7 + d, 0.04, 0.45, 0.52, "zerfossUnit"); disc(-464.35, -362.7, 0.49, 0.08, 0.14, "woodOrange");
  disc(-467.6, -363.5, 0.04, 0.55, 0.72, "catDark"); disc(-467.6, -363.5, 0.59, 0.03, 0.35, "slate");
  for (const [u, w] of [[-466.8, -364.5], [-466.2, -363.5], [-466.7, -362.2], [-468.4, -364.95], [-469, -363.7], [-468.7, -362.3], [-469.6, -361.1], [-469.7, -359.7]] as const) chair(u, w, Math.atan2(-363.5 - w, -467.6 - u) * 180 / Math.PI, "woodOrange", 0.55);
  mid(-466.4, -359.6, 1.6, 0.9, 0.04, 0.42, "zerfossUnit"); for (const [u, w, turn] of [[-465.4, -360.7, 215], [-467.5, -360.7, 145], [-465.4, -358.7, 325], [-467.8, -358.7, 35]] as const) chair(u, w, turn, "infinityNavy", 0.75);
  mid(-469.3, -369, 1.8, 0.7, 0.04, 0.42, "infinityNavy"); mid(-469.2, -367.9, 1.7, 0.9, 0.04, 0.4, "bakerWhite"); mid(-469.1, -366.6, 1.8, 0.8, 0.04, 0.42, "slate"); mid(-469.1, -366.2, 1.8, 0.14, 0.04, 0.8, "bakerWhite");
  // Pergola over the avenue edge: beams along w on three cross beams, posts at both ends. Its height is read off the Earth views.
  for (let i = 0; i < 9; i++) beams.push({ from: [-468.65 - i * 0.46, -369.4, D + 2.65], to: [-468.65 - i * 0.46, -360, D + 2.65], width: 0.08, depth: 0.16, tone: "towerConcrete" });
  for (const w of [-369.2, -366.8, -363.6, -360.6]) { at([-472.45, -468.5], [w - 0.06, w + 0.06], 2.4, 0.2, "towerConcrete"); for (const u of [-472.35, -468.6]) at([u - 0.07, u + 0.07], [w - 0.07, w + 0.07], 0, 2.4, "towerConcrete"); }
  // Glass rail on the avenue.
  slabs.push({ u: [-472.62, -472.58], w: [-369.5, -357.9], y0: D + 0.1, h: 0.95, tone: "zerfossGlassSky", only: "-u" });
  at([-472.7, -472.5], [-369.5, -357.9], -0.25, 0.32, "homewoodTrim"); at([-472.66, -472.56], [-369.5, -357.9], 1.03, 0.07, "catDark"); for (let i = 0; i <= 4; i++) mid(-472.61, -369.45 + i * 2.87, 0.1, 0.09, 0, 1.08, "catDark");
  return { slabs, tubes, fences, beams, plants };
}

export function apartmentSite(deck: number) {
  const { slabs, tubes, fences, beams, plants } = court(deck);
  const groundPaint: GroundPaint[] = [], stairs: Stair[] = [];
  const plant = (kind: GardenPlant["kind"], u: number, w: number, h: number, r: number, y?: number): void => { plants.push({ kind, u, w, h, r, seed: 500 + plants.length, ...(y !== undefined && { y }) }); };
  const pavements: Pavement[] = [
    // Drive from Reidhurst round the yard and past the shops to 25th Avenue.
    paved([[-386.6, -359.8], [-386.6, -353.6], [-394, -353], [-422, -353], [-422, -312], [-443.6, -312], [-443.6, -316.6], [-474.4, -316.6], [-474.4, -326.1], [-444.3, -326.1], [-444.3, -335.2], [-428.4, -335.2], [-428.4, -375.1], [-409.8, -375.1], [-410, -360.6], [-404.6, -360.6], [-404.6, -359.6]], "sportsplexAsphalt"),
    // 25th Avenue walk with its rounded corner, side walks, entrance apron and drive.
    paved([[-473.8, -334.6], [-477.2, -334.6], [-477.2, -389], [-476.4, -393.5], [-474.5, -396.8], [-471.5, -398.1], [-441.8, -398.1], [-440.5, -397.9], [-431.5, -397.9], [-429.4, -397.4], [-428.2, -396], [-428, -393.6], [-472, -393.6], [-472, -382], [-473.8, -382]], "infinityWalk"),
    paved([[-390, -398], [-420.6, -398], [-421.9, -397], [-422.4, -395.6], [-422.4, -393.6], [-390.4, -393.6]], "infinityWalk"),
    paved(rect(-440.6, -418, -398.2, -386), "infinityWalk"), paved([[-422.4, -398.6], [-428, -398.6], [-428, -386], [-422.4, -386]], "sportsplexAsphalt"),
    // The real kerbs stand farther out than the game's roads: asphalt fills the gap.
    paved(rect(-480.2, -477.1, -396, -334.4), "infinityRoad"), paved([[-480.2, -334.4], [-477.1, -334.4], [-477.1, -316.6], [-480.2, -316.6]], "infinityRoad"), paved(rect(-477.2, -388, -401.6, -397.9), "infinityRoad"), 
    paved(rect(-390.4, -388.8, -398, -359), "infinityWalk"),
    // Yard: concrete by the walls, brick-coloured pad, gravel strips, the cabinet enclosure, pad and walk by the parking deck.
    paved([[-411.2, -374.8], [-411.2, -366.6], [-412.6, -366.6], [-412.6, -369.3], [-414.3, -371.8], [-419.8, -373.5], [-419.8, -374.8]], "infinityWalk"), paved(rect(-414.3, -412.6, -371.8, -369.3), "homewoodCourt"),
    paved([[-415.5, -373.5], [-415.5, -372.9], [-420.5, -372.9], [-422, -373.6], [-422.6, -374.8], [-419.8, -374.8], [-419.8, -373.5]], "catDeck"),
    paved([[-412.6, -367.3], [-412.6, -366.5], [-422, -366.5], [-422, -359.3], [-422.6, -359.3], [-422.6, -365.6], [-421.6, -366.8], [-420.2, -367.3]], "catDeck"),
    paved(rect(-422, -412.7, -366.4, -359.4), "infinityWalk"), paved([[-404.7, -360.5], [-412.6, -359.1], [-412.6, -362.3], [-417.8, -362.3], [-417.8, -359.3], [-422, -359.3], [-422, -357.7], [-412, -357.6], [-404.7, -359]], "catDeck"),
    paved(rect(-423, -414.1, -357.6, -355.5), "infinityWalk"),
    // Beds: Reidhurst, side street, gravel corners, tree pits.
    paved(rect(-391.1, -390.4, -394, -359.5), "mulch"), paved(rect(-388.7, -387.7, -361.9, -359), "catDeck"), paved(rect(-388.7, -387.7, -395, -392.1), "catDeck"),
    paved(rect(-417.5, -403.8, -395.6, -394.3), "mulch"), paved(rect(-460.9, -443.9, -395.8, -394.3), "mulch"),
    paved([[-418.2, -397.5], [-418.2, -397], [-419.6, -396.4], [-421.4, -396.5], [-421.2, -397.2], [-420.2, -397.5]], "catDeck"), paved([[-428.8, -396.3], [-430.2, -397.4], [-431.5, -396], [-431.5, -395.7], [-428.8, -395.7]], "catDeck"), paved([[-439, -395.7], [-440.6, -395.7], [-441.9, -397.4], [-441, -397.4]], "catDeck"),
    ...[-385.1, -378.8, -373.1, -366.7, -360.4, -354.5, -348.4, -342.4].map((w) => paved(rect(-477.15, -476, w - 0.8, w + 0.8), "mulch")),
    // Walk between the south wall and the shops.
    paved(rect(-446, -427.8, -337.4, -335.1), "infinityWalk"), paved([[-428.4, -337.2], [-473.8, -337.2], [-473.8, -334.2], [-443.9, -334.2], [-443.9, -335.2], [-428.4, -335.2]], "infinityWalk"), paved(rect(-454, -444, -336.7, -335.6), "mulch"),
  ];

  // 25th Avenue terrace: a concrete wall in three steps with a rail on top, patios at the doors, planting between them.
  const patios: Span[] = [[-372.9, -370], [-366.6, -363.9], [-360.5, -357.8], [-354.4, -351.7], [-351, -348.4], [-341.3, -338]];
  slabs.push({ u: [-473.8, -472.05], w: [-380.6, -337.2], y0: -0.6, h: 1.78, tone: "mulch" });
  for (const w of patios) slabs.push({ u: [-473.8, -472.05], w, y0: 0.9, h: 0.34, tone: "infinityWalk" });
  for (const [a, b, top] of [[-380.7, -366.6, 1.5], [-366.6, -351.6, 1.65], [-351.6, -337.2, 1.85]] as const) {
    slabs.push({ u: [-474.1, -473.8], w: [a, b], y0: -0.6, h: top + 0.6, tone: "homewoodTrim" }, { u: [-474, -473.9], w: [a, b], y0: top + 0.38, h: 0.07, tone: "catDark" }, { u: [-473.96, -473.94], w: [a, b], y0: top, h: 0.4, tone: "zerfossGlassSky", only: "-u" });
    for (let w = a + 0.05; w < b; w += 1.6) slabs.push({ u: [-473.98, -473.92], w: [w - 0.03, w + 0.03], y0: top, h: 0.4, tone: "catDark" });
  }
  for (let w = -379.8; w < -338; w += 0.95) if (!patios.some(([a, b]) => w > a - 0.3 && w < b + 0.3)) plant(Math.round(w * 7) % 3 ? "juniper" : "evergreen", -473.25, w, 0.75, 0.5, 0.6 - (w + 385) * 0.0114); // on the raised soil while the street climbs beside it
  for (const w of [-371.5, -352.5, -340]) slabs.push({ u: [-473.5, -473.1], w: [w - 0.2, w + 0.2], y0: 1.15, h: 0.45, tone: "catDark" });
  slabs.push({ u: [-474.4, -473.6], w: [-392.8, -388.7], ...low(0.45, "homewoodTrim") }); for (const w of [-392.2, -391.2, -390.2, -389.2]) plant("evergreen", -474, w, 0.6, 0.45, 0.4); // planter at the corner

  // Reidhurst: low wall west of the round box shrubs, patios at the doors.
  slabs.push({ u: [-390.6, -390.35], w: [-394.2, -366.4], ...low(0.55) }, { u: [-391.75, -390.6], w: [-379.8, -373.2], ...low(0.35, "infinityWalk") }, { u: [-391.1, -390.4], w: [-366.3, -363], ...low(0.25, "infinityWalk") }, { u: [-391.1, -390.6], w: [-389.3, -386.8], ...low(0.35, "infinityWalk") });
  for (const w of [-359.8, -360.6, -361.4, -362.2, -362.9]) plant("evergreen", -390.65, w, 0.75, 0.42);
  for (let w = -393.5; w < -367; w += 1.1) if (!(w > -380 && w < -373) && !(w > -389.4 && w < -386.7)) plant("juniper", -390.85, w, 0.5, 0.42);
  // Side street beds in low walls with a clipped hedge.
  for (const [a, b] of [[-417.5, -403.8], [-460.9, -443.9]] as Span[]) {
    slabs.push(...run([[a, -394.4], [a, -395.75], [b, -395.75], [b, -394.4]], 0.22, low(0.5)), { u: [a + 0.3, b - 0.3], w: [-395.5, -394.7], ...low(0.62, "ivy") });
  }
  slabs.push(...run([[-421.9, -396.9], [-420.6, -398], [-391, -398]], 0.18, low(0.14, "infinityWalk"), 5), ...run([[-428, -394.5], [-428.2, -396], [-429.4, -397.4], [-431.5, -398]], 0.18, low(0.14, "infinityWalk")), ...run([[-441.8, -398.1], [-471.5, -398.1], [-474.5, -396.8], [-476.4, -393.5], [-477.2, -389], [-477.2, -334.6]], 0.18, low(0.14, "infinityWalk"), 6));
  slabs.push({ u: [-469.9, -469.3], w: [-398.05, -397.5], ...low(0.16, "catDark") }, { u: [-420.9, -420.2], w: [-398.05, -397.5], ...low(0.16, "catDark") }); // drains
  // Yellow warning pad at the corner.
  pavements.push(paved([[-474.2, -396.6], [-473, -395.6], [-473.5, -394.9], [-474.9, -395.8]], "pergolaYellow"), paved([[-390.4, -396.9], [-389.1, -397.4], [-388.9, -396.8], [-390.2, -396.2]], "pergolaYellow"));

  // Yard: walls 3.2 over the base round the cabinets, a lower wall toward the stair head.
  const wall = (path: Plan, top: number): void => { slabs.push(...run(path, 0.3, { y0: -0.6, h: top + 0.6, tone: "homewoodTrim" }), ...run(path, 0.4, { y0: top, h: 0.1, tone: "homewoodCream" })); };
  wall(closed([[-412.6, -366.5], [-412.6, -362.35], [-417.9, -362.35], [-417.9, -359.35], [-422.1, -359.35], [-422.1, -366.5]]), 3.2); wall([[-412.6, -362.35], [-412.65, -359], [-404.6, -359]], 1.5);
  for (const [u, w, du, dw, h, tone] of [[-415.7, -365, 2.6, 1.4, 1.7, "stvSage"], [-418.2, -365, 1.9, 1.6, 1.8, "stvSage"], [-421, -364.7, 0.85, 1.95, 1.5, "bakerWhite"], [-420.7, -362.2, 1.2, 1.6, 1.4, "stvSage"], [-416.2, -363.6, 1, 0.7, 1.2, "zerfossUnit"]] as const) slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], y0: 0, h, tone });
  slabs.push({ u: [-416.2, -414.1], w: [-361.4, -359.8], y0: -0.2, h: 0.7, tone: "homewoodCourt" }, { u: [-415.9, -414.4], w: [-361.1, -360.1], y0: 0.5, h: 0.5, tone: "bakerMetal" }, { u: [-413.5, -412.9], w: [-370.8, -370.2], ...low(0.05, "catDark") });
  slabs.push(...run([[-415.5, -372.8], [-420.5, -372.8], [-422, -373.5], [-422.7, -374.8]], 0.15, low(0.14, "homewoodCream")), ...run([[-412.7, -367.4], [-420.2, -367.4], [-421.6, -366.9], [-422.7, -365.6], [-422.7, -359.3]], 0.15, low(0.14, "homewoodCream")), ...run([[-404.6, -358.9], [-409, -358.9], [-411.5, -357.7], [-414, -357.6]], 0.15, low(0.14, "homewoodCream")));
  slabs.push({ u: [-412.6, -411.5], w: [-374.6, -373.4], ...low(1.2, "catDark") }, { u: [-412.3, -411.2], w: [-363.9, -362.4], ...low(1.3, "catDark") }); // bins

  // Nose-in parking across the side street: asphalt up to the real kerb, wheel stops (no painted lines in the aerial), kerbed grass ends and island.
  const kerbs: Plan[] = [[[-474.2, -408.2], [-472, -408.3], [-470, -409], [-468.8, -410.5], [-468.6, -412.4]], [[-435.5, -412.4], [-435.2, -410], [-434, -408.4], [-431.5, -407.4], [-428.5, -407.4], [-426, -408.4], [-424.7, -410], [-424.4, -412.4]], [[-410.3, -412.4], [-409.8, -410.2], [-408, -408.2], [-405, -407.3], [-390, -407.2], [-387, -407.8], [-385, -409.4]]];
  pavements.push(paved([[-389, -406.6], [-474.2, -406.6], ...kerbs[0]!, ...kerbs[1]!, ...kerbs[2]!.slice(0, 5)], "infinityRoad"));
  slabs.push(...kerbs.flatMap((k) => run(k, 0.18, low(0.15, "infinityWalk"), 4)), ...run([[-468.6, -412.45], [-435.5, -412.45]], 0.12, low(0.15, "infinityWalk"), 6), ...run([[-424.4, -412.45], [-410.3, -412.45]], 0.12, low(0.15, "infinityWalk"), 6));
  for (const [from, to] of [[-467.2, -436.5], [-423, -411.4]] as Span[]) for (let u = from; u <= to; u += 2.7) slabs.push({ u: [u - 0.9, u + 0.9], w: [-412.2, -411.98], ...low(0.14, "white") });
  for (const [u, w] of [[-428.8, -409.3], [-430.4, -408.6]] as const) slabs.push({ u: [u - 0.35, u + 0.35], w: [w - 0.35, w + 0.35], ...low(0.9, "zerfossUnit") }); // utility boxes on the island
  for (let i = 0; i < 9; i++) slabs.push({ u: [-396 + i * 1.3, -395.4 + i * 1.3], w: [-408.4, -407.95], turn: i * 37 % 60, ...low(0.35, "zerfossStone") }); // boulders at the Reidhurst end

  // Corner by the shops: the walk along the south wall lies above the terrace, steps on two sides, a rail and a dark cover plate.
  for (const [u0, u1, h] of [[-473.6, -470.2, 0.45], [-470.2, -466.5, 0.4], [-466.5, -463, 0.25], [-463, -460, 0.12]] as const) slabs.push({ u: [u0, u1], w: [-336.95, -335], ...low(h, "infinityWalk") });
  for (const [k, h] of [0.3, 0.15].entries()) slabs.push({ u: [-473.95 - k * 0.35, -473.6 - k * 0.35], w: [-336.95, -335], ...low(h, k ? "infinityWalk" : "homewoodTrim") }, { u: [-473.6, -470.4], w: [-335 + k * 0.32, -334.68 + k * 0.32], ...low(h, k ? "infinityWalk" : "homewoodTrim") });
  fences.push({ points: [[-474.5, -335], [-473.55, -335], [-473.55, -334.3]], y: [1.15, 1.58, 1.2], height: 1, pitch: 1.2, tone: "catDark" });
  slabs.push({ u: [-472.7, -471.3], w: [-336.85, -336.05], ...low(0.49, "sportsplexGravel") });

  // Side walk: a landing at the garage door, two short flights down, a rail, the long planter.
  slabs.push({ u: [-435.6, -428.5], w: [-336.9, -335.5], y0: -0.5, h: 1.75, tone: "infinityWalk" }, { u: [-440.3, -438.4], w: [-336.9, -335.5], y0: -0.5, h: 1.45, tone: "infinityWalk" });
  for (let i = 0; i < 3; i++) slabs.push({ u: [-436.5 - i * 0.3, -435.6], w: [-336.9, -335.5], y0: -0.5, h: 1.68 - i * 0.08, tone: "infinityWalk" });
  for (let i = 0; i < 5; i++) slabs.push({ u: [-440.6 - i * 0.35, -440.3], w: [-336.9, -335.5], y0: -0.5, h: 1.42 - i * 0.05, tone: "infinityWalk" });
  fences.push({ points: [[-428.5, -335.45], [-435.6, -335.45], [-442.3, -335.45]], y: [1.25, 1.2, 0.8], height: 1, pitch: 1.2, tone: "catDark" });
  slabs.push(...run(closed(rect(-454, -444, -336.75, -335.55)), 0.16, low(0.45))); for (let u = -453.4; u < -444; u += 1) plant("juniper", u, -336.15, 0.45, 0.45, 0.35);
  // Tall street lamp and the parking sign on 25th.
  tubes.push({ from: [-476.7, -352.3, 0.4], to: [-476.7, -352.3, 10.6], radius: 0.16, endRadius: 0.1, tone: "bakerMetal" }, { from: [-476.7, -352.3, 10.4], to: [-478.8, -352.3, 10.7], radius: 0.05, tone: "bakerMetal" }, { from: [-478.6, -352.3, 10.7], to: [-479.3, -352.3, 10.65], radius: 0.12, tone: "zerfossUnit" });
  slabs.push({ u: [-476.6, -476.54], w: [-363.6, -363.54], ...low(2.6, "catDark") }, { u: [-476.64, -476.61], w: [-363.85, -363.3], onGround: true, rise: 1.95, h: 0.6, tone: "bakerWhite" });
  return { slabs, tubes, fences, beams, plants, pavements, groundPaint, stairs };
}

/** Ground round the shop strip. Slabs follow the terrain, so its different base does not matter. */
export const SHOP_SITE = (() => {
  const pavements: Pavement[] = [paved(rect(-474.3, -470.4, -334.8, -325.6), "catBeige"), paved(rect(-476.4, -475.4, -334.4, -326.3), "mulch"), paved([[-474.3, -334.6], [-477.2, -334.6], [-477.2, -316.6], [-474.3, -316.6]], "infinityWalk")];
  const slabs: Slab[] = [];
  const line = (a: [number, number], b: [number, number]): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06, du = (b[1] - a[1]) / l, dw = (a[0] - b[0]) / l;
    pavements.push(paved([[a[0] - du, a[1] - dw], [b[0] - du, b[1] - dw], [b[0] + du, b[1] + dw], [a[0] + du, a[1] + dw]], "white"));
  };
  for (let i = 0; i < 8; i++) line([-471.9 + i * 3.35, -325.4], [-470 + i * 3.35, -324.3]); // slanted stalls beside the shops
  line([-462, -324.4], [-462, -321.4]); line([-464.2, -324.4], [-464.2, -321.4]); line([-462, -321.4], [-464.2, -321.4]); line([-462, -324.4], [-464, -322.8]);
  for (let i = 0; i < 5; i++) line([-430 - i * 2.8, -334.6], [-430 - i * 2.8, -330]);
  slabs.push({ u: [-476.4, -475.4], w: [-334.4, -326.3], ...low(0.3, "homewoodTrim") });
  const plants: GardenPlant[] = Array.from({ length: 8 }, (_, i) => ({ kind: "evergreen" as const, u: -475.9, w: -333.9 + i * 1.02, h: 0.9, r: 0.6, seed: 900 + i, y: 0.25 }));
  return { slabs, pavements, plants, patioTables: [[-471.9, -331.3], [-471.9, -329.4]].map(([u, w]) => ({ u: u!, w: w!, y: 0.62, tone: "catDark" as const })) };
})();
