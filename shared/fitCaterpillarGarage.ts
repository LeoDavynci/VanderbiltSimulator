import type { GroundPaint, Fence, FittedBeam, FittedSign, Massing, RoofStrip, Slab, Volume, WallBand } from "./buildingSpecs";
import { rect } from "./caterpillarPlaza";
import { box, clockwise, planVolume, type Plan } from "./wallBands";

// Parking deck of the Caterpillar Financial Center (way/770802842), grid 58.8 like the tower. Heights are above the deck's own base,
// which lies 1.9 m under the tower's. The rear half is one long ramp down toward the low u end; the tower covers the front edge.
const TOP = 6.1, WALL = 7.25, REAR = -261.7, SPLIT = -243.3, LOW = 28, HIGH = 128.6;
const RAMP: [number, number] = [46.6, 108.5], FOOT = 2.6, CLIMB = 3.45;
const rampY = (u: number): number => FOOT + CLIMB * (u - RAMP[0]) / (RAMP[1] - RAMP[0]);
const deckY = (u: number, w: number): number => w < SPLIT && u > RAMP[0] && u < RAMP[1] ? rampY(u) : TOP;

const deck: Plan = [[HIGH, -206.8], [HIGH, -257], [124, -257], [124, REAR], [RAMP[1], REAR], [RAMP[1], SPLIT], [RAMP[0], SPLIT], [RAMP[0], REAR], [33, REAR], [33, -256.8], [LOW, -256.8], [LOW, -224.5], [46, -224.5], [46, -222], [114.6, -222], [114.6, -206.8]];
const beige = { solidWall: "catBeige", roofColor: "catDeck" } as const;
const volumes: Volume[] = [
  planVolume(clockwise(deck), TOP, beige),
  box(RAMP, [REAR, SPLIT], FOOT, { ...beige, slopeU: CLIMB }),
  // The street wall climbs with the ramp.
  box(RAMP, [REAR - 0.25, REAR + 0.05], FOOT + 1.05, { solidWall: "catBeige", roofColor: "catBeige", slopeU: CLIMB }),
  box([LOW, 34.9], [-256.8, -252.5], 9.2, { solidWall: "catBeige", roofColor: "catBeige" }),
  box([123.2, HIGH], [-210.4, -206.8], 9.4, { solidWall: "catBeige", roofColor: "catBeige" }),
];

const slabs: Slab[] = [], beams: FittedBeam[] = [], roofStrips: RoofStrip[] = [], fences: Fence[] = [], wallBands: WallBand[] = [];
const wall = (u: Slab["u"], w: Slab["w"], y0 = TOP - 0.1, top = WALL): void => { slabs.push({ u, w, y0, h: top - y0, tone: "catBeige" }); };
wall([HIGH - 0.3, HIGH], [-257, -210.4]); wall([124, HIGH], [-257.1, -256.8]); wall([123.9, 124.2], [REAR, -257]); wall([RAMP[1], 124], [REAR - 0.2, REAR + 0.1]);
wall([33, RAMP[0]], [REAR - 0.2, REAR + 0.1]); wall([RAMP[0] - 0.3, RAMP[0]], [REAR, SPLIT], 2); wall([RAMP[0], 106.9], [SPLIT - 0.15, SPLIT + 0.15], 2, 7.05);
wall([LOW, LOW + 0.3], [-252.5, -224.5]); wall([LOW, 44], [-224.8, -224.5]); wall([33, 33.3], [REAR, -256.8]);
wall([114.7, 123.2], [-207.1, -206.8]);
// Open shaft at the low corner: the wall hangs over the void.
wall([LOW, 33], [REAR - 0.2, REAR + 0.1], 3.6); wall([LOW, LOW + 0.3], [REAR, -256.8], 3.6);
slabs.push({ u: [LOW + 0.2, 33], w: [REAR, -256.8], y0: -0.5, h: 1, tone: "catDark" });
// Posts along the ramp's divider and the street wall.
for (let u = 53; u < 107; u += 7.75) slabs.push({ u: [u - 0.35, u + 0.35], w: [SPLIT - 0.35, SPLIT + 0.35], y0: 2, h: 5.3, tone: "catBeige" });

// Long barred openings: they step down the street with the ramp, and run level on the lane side.
const barred = { glass: "night", open: true, frame: "pewter", pitch: 0.25, bar: 0.045 } as const;
for (let u = 48.6; u < 124; u += 7.75) {
  const y = Math.min(rampY(u), TOP) - 1.95;
  wallBands.push({ path: [[u - 3.1, REAR - (u < RAMP[0] || u > RAMP[1] ? 0.2 : 0.25)], [u + 3.1, REAR - (u < RAMP[0] || u > RAMP[1] ? 0.2 : 0.25)]], y: [y], h: 1.35, ...barred });
  if (u > 94) wallBands.push({ path: [[u - 3.1, REAR - 0.25], [u + 3.1, REAR - 0.25]], y: [y - 2.3], h: 0.95, ...barred });
}
for (const [a, b] of [[-255.9, -243.8], [-242.9, -233.2], [-231.8, -225.9], [-224.5, -218]] as const) wallBands.push({ path: [[HIGH, a], [HIGH, b]], y: [4.05], h: 1.15, ...barred });
wallBands.push({ path: [[128.3, -257.1], [124.6, -257.1]].reverse() as Plan, y: [4.05], h: 1.15, ...barred }, { path: [[124, REAR + 0.6], [124, -257.6]], y: [4.05], h: 1.15, ...barred },
  { path: [[LOW, -225.5], [LOW, -229.9]], y: [4.1], h: 1.2, ...barred }, { path: [[LOW, -239], [LOW, -251.5]], y: [4.1], h: 1.2, ...barred });

// Painted stalls. A stripe lies across u at its own height, so it follows the ramp.
const stripe = (u: number, w0: number, w1: number, y = deckY(u, (w0 + w1) / 2)): void => { roofStrips.push({ u, width: 0.11, w: [w0, w1], y: [y, y], tone: "white" }); };
const line = (from: Plan[number], to: Plan[number]): void => { beams.push({ from: [from[0], from[1], deckY(...from) + 0.02], to: [to[0], to[1], deckY(...to) + 0.02], width: 0.11, depth: 0.03, tone: "white" }); };
for (let k = 0; k < 33; k++) { const u = 119.96 - 2.59 * k; if (u > 35 && Math.abs(u - RAMP[0]) > 0.5) stripe(u, -260.9, -255.9); }
for (let k = 0; k < 27; k++) { const u = 114.6 - 2.59 * k; if (u < 108 || u > 109) { stripe(u, -248.5, SPLIT - 0.2); } stripe(u, SPLIT + 0.2, -237.7); }
for (let k = 0; k < 11; k++) stripe(112.3 - 2.28 * k, -230.4, -226.1);
for (let k = 0; k < 7; k++) stripe(65.4 - 2.28 * k, -230.4, -225.8);
for (const u of [42.1, 39.5, 36.9, 34.3]) stripe(u, -230.7, -225.3);
for (let w = -252.6; w < -228; w += 2.59) line([123, w], [128.2, w]);
for (let w = -249.6; w < -230; w += 2.59) line([28.9, w], [34.4, w]);
for (let i = 0; i < 6; i++) { line([75.9, -248.3 + i * 0.85], [78.4, -247.6 + i * 0.85]); if (i < 4) line([75.9, -240.8 + i * 0.85], [78.4, -240.1 + i * 0.85]); }
const lane = (path: Plan): void => path.slice(1).forEach((p, i) => line(path[i]!, p));
lane([[49.4, -252.2], [80, -252.2], [108.4, -252.2], [115, -252.2], [117.3, -251.2], [118.3, -248.6], [118.3, -237.6]]);
lane([[65.2, -234.3], [42, -234.3], [39.4, -235.4], [38.4, -238], [38.4, -242.6]]);

// Roof terrace in the corner over the entrance.
const box2 = (u: Slab["u"], w: Slab["w"], y0: number, h: number, tone: Slab["tone"]): void => { slabs.push({ u, w, y0, h, tone }); };
box2([114.7, 128.3], [-227.7, -207.1], TOP, 0.06, "catPaver");
const planter = (u: Slab["u"], w: Slab["w"]): void => {
  box2(u, w, TOP, 0.75, "catFin"); box2([u[0] + 0.1, u[1] - 0.1], [w[0] + 0.1, w[1] - 0.1], TOP + 0.75, 0.04, "mulch");
  box2([u[0] + 0.12, u[1] - 0.12], [w[0] + 0.12, w[1] - 0.12], TOP + 0.75, 0.55, "ivy");
};
for (const u of [116.7, 118.9, 121.1, 123.3, 125.5]) planter([u, u + 2], [-224.4, -223.4]);
planter([115.1, 120.9], [-214.8, -213.8]); planter([115, 115.8], [-213.7, -211.4]); planter([123.3, 128.2], [-214.8, -213.9]); planter([123.3, 124.2], [-213.8, -210.6]);
planter([115.1, 121], [-209.4, -208.5]); planter([114.9, 115.7], [-219.5, -216.6]);
box2([124.4, 128.2], [-213.8, -210.5], TOP + 0.02, 0.08, "catDark"); // light shaft of the stair
// Pergola with a slatted roof, and an open trellis beside it.
for (const u of [124.5, 127.2]) { for (const w of [-222.2, -219.3, -216.4]) box2([u - 0.08, u + 0.08], [w - 0.08, w + 0.08], TOP, 2.9, "catDark"); box2([u - 0.08, u + 0.08], [-222.6, -216], TOP + 2.9, 0.2, "catDark"); }
for (let w = -222.4; w < -216; w += 0.42) box2([124.1, 127.6], [w - 0.09, w + 0.09], TOP + 3.1, 0.14, "stadiumTan");
for (const u of [116.5, 120.4]) { for (const w of [-213.6, -211.5]) box2([u - 0.06, u + 0.06], [w - 0.06, w + 0.06], TOP, 2.5, "catDark"); box2([u - 0.06, u + 0.06], [-213.6, -211.5], TOP + 2.5, 0.12, "catDark"); }
for (const w of [-213.6, -211.5]) box2([116.5, 120.4], [w - 0.06, w + 0.06], TOP + 2.5, 0.12, "catDark");
// Tables with four stools each; count and places estimated from the aerial.
for (const [u, w] of [[117, -221.6], [119.8, -221.4], [122.4, -221.8], [117.6, -218.2], [120.6, -217.8], [122.4, -211.8]] as const) {
  box2([u - 0.5, u + 0.5], [w - 0.5, w + 0.5], TOP + 0.68, 0.06, "catDark"); box2([u - 0.06, u + 0.06], [w - 0.06, w + 0.06], TOP + 0.06, 0.62, "catDark");
  for (const [du, dw] of [[0.85, 0], [-0.85, 0], [0, 0.85], [0, -0.85]] as const) box2([u + du - 0.22, u + du + 0.22], [w + dw - 0.22, w + dw + 0.22], TOP + 0.06, 0.42, "stadiumTan");
}
fences.push({ points: [[114.8, -227.6], [116.5, -227.6]], y: TOP, height: 1.1, pitch: 0.25, tone: "iron" });

// Generator enclosure against the tower, open on top.
for (const [u, w] of [[[44, 44.3], [-229.6, -218.4]], [[50, 50.3], [-229.6, -224.6]], [[44, 50.3], [-229.6, -229.3]], [[44, 46.3], [-218.7, -218.4]]] as [Slab["u"], Slab["w"]][]) wall(u, w, 2, 10.8);
box2([44.2, 50.2], [-229.4, -218.6], TOP, 1.6, "catDark"); box2([45.9, 48.2], [-226.4, -220.6], 7.7, 1.9, "stadiumTan"); box2([46.2, 48], [-225.6, -222.8], 9.6, 0.5, "bakerMetal");
for (const w of [-227.6, -223.5]) box2([43.9, 44.05], [w - 0.45, w + 0.45], w < -225 ? TOP : 5.2, 2.2, "catGranite");
// Bin pen on the pavement side: beige posts, dark bars.
for (const w of [-238.4, -230.3]) box2([25, 28], [w - 0.2, w + 0.2], 0.5, 4.3, "catBeige");
box2([25.2, 25.35], [-238.2, -230.5], 1, 3.5, "catDark"); box2([25.8, 27.4], [-235, -232.8], 1, 2.4, "umbrellaGreen");
// Stair between the two levels.
const stairs: Massing["stairs"] = [{ u: 77.1, w: SPLIT + 0.1, axis: "w", flip: true, width: 1.6, y0: rampY(77.1), rise: TOP - rampY(77.1), landing: 0.3, light: true, bare: true }];

// Way in from the plaza: two bays under a fascia with the name.
for (const [a, b] of [[115.2, 118.7], [119.3, 122.8]] as const) slabs.push({ u: [a, b], w: [-206.85, -206.72], y0: 2.6, h: 2.55, tone: "garlandInside" });
box2([119, 119.1], [-206.8, -206.6], 2.7, 1.1, "catYellow");
box2([124.3, 125.5], [-206.85, -206.72], 3, 2.5, "catDark"); box2([27.88, 28.02], [-254.9, -253.7], 0.8, 2.3, "catDark");
const signs: FittedSign[] = [
  { u: 118.6, w: -206.68, axis: "w", y0: 5.75, width: 5, height: 1.25, text: "CATERPILLAR", bg: "transparent", fg: "#17181a", fontScale: 1.35 },
  { u: 117, w: -206.66, axis: "w", y0: 5.17, width: 3.4, height: 0.56, text: "\u25c4 EXIT", bg: "#1d3a5f", fg: "#f1efe8" },
  { u: 121, w: -206.66, axis: "w", y0: 5.17, width: 3.4, height: 0.56, text: "ENTRANCE", bg: "#1d3a5f", fg: "#f1efe8" },
];

// The mapped drives run on the decks, so the ground layer keeps clear of them down here.
const groundPaint: GroundPaint[] = ([[35.2, 41, -256, -231], [41, 121, -256, -250], [41, 115, -237, -231], [115, 121, -250, -206.6]] as const)
  .map(([u0, u1, w0, w1]) => ({ points: clockwise(rect(u0, u1, w0, w1)), tone: "catDeck", layer: 0 }));

export const CATERPILLAR_GARAGE: Massing = {
  grid: 58.8,
  baseH: 0,
  volumes, slabs, beams, roofStrips, fences, wallBands, stairs, signs, groundPaint,
  tubes: [{ from: [107.2, SPLIT, TOP], to: [107.2, SPLIT, 15], radius: 0.14, endRadius: 0.09, tone: "catDark" }, { from: [107.2, SPLIT - 1.3, 15], to: [107.2, SPLIT + 1.3, 15], radius: 0.12, tone: "catDark" }],
};
