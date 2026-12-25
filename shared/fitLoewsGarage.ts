import type { FittedBeam, Massing, Pavement, Ramp, RoofStrip, Slab, SlabTone, Tube, Volume, WallBand } from "./buildingSpecs";
import { rect, run } from "./caterpillarPlaza";
import { quad, type Wall } from "./garlandKit";
import { box, clockwise, type Plan } from "./wallBands";

// Parking garage of Loews Vanderbilt Plaza (way/544658977), grid 58.8, on the same base as the hotel (fitLoews.ts). The half by Hayes Street is
// one long ramp down toward 21st Avenue, the half by the hotel is level. Read off Google Earth frames, the 2026 aerial and the lidar.
type Span = readonly [number, number];
const LANE = 138.9, STREET = 241.7, HAYES = -262, SPLIT = -243.9, BACK = -218.1, HOTEL = 179.1;
const TOP = 15.4, FOOT = 145, FALL = -0.029, H = 1.15; // FALL: meters per meter of the ramp, and of the openings beside it
const deckY = (u: number, w: number): number => w < SPLIT && u > FOOT ? TOP + (u - FOOT) * FALL : TOP;
const RUN = STREET - FOOT;

const white = { solidWall: "white", roofColor: "loewsDeck" } as const, trim = { solidWall: "white", roofColor: "recWhite" } as const;
const volumes: Volume[] = [
  box([FOOT, STREET], [HAYES, SPLIT], TOP, { ...white, slopeU: RUN * FALL }), box([LANE, FOOT], [-257, SPLIT], TOP, white), box([LANE, HOTEL], [SPLIT, -243.1], TOP, white),
  box([HOTEL, STREET], [SPLIT, BACK], TOP, white),
  // Hayes Street parapet falls with the ramp.
  box([FOOT, STREET], [HAYES - 0.1, HAYES + 0.25], 16.95, { ...trim, slopeU: RUN * FALL }),
  box([LANE, FOOT], [HAYES - 0.12, -257], 18.6, { solidWall: "white", roofColor: "recBrown" }), box([235.6, STREET], [-226, -222.8], 17.9, { solidWall: "white", roofColor: "recBrown" }),
  box([178.6, 183.6], [-228.6, -223.8], 19.2, { solidWall: "medTan", roofColor: "catPodiumRoof" }),
];

const slabs: Slab[] = [], wallBands: WallBand[] = [], roofStrips: RoofStrip[] = [], beams: FittedBeam[] = [], tubes: Tube[] = [];
const wall = (u: Slab["u"], w: Slab["w"], top: number, y0 = 12, tone: SlabTone = "white"): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
wall([HOTEL, STREET], [SPLIT - 0.2, SPLIT + 0.2], 16.45); wall([STREET - 0.3, STREET + 0.02], [SPLIT, -229.7], 16); wall([STREET - 0.3, STREET + 0.05], [-229.7, -222.8], 18.3); wall([STREET - 0.3, STREET + 0.02], [HAYES, SPLIT], 13.75);
wall([LANE - 0.02, LANE + 0.3], [-257, -243.1], 16.4); wall([185, 235.6], [-223.6, -223.3], 16.5);
wall([LANE - 0.05, LANE + 0.3], [HAYES - 0.15, -257], 19, 18); wall([LANE, FOOT + 0.02], [HAYES - 0.15, HAYES + 0.2], 19, 18); wall([FOOT - 0.3, FOOT + 0.02], [HAYES, -257], 19, 18); wall([LANE, FOOT], [-257.3, -257], 19, 18);
wall([LANE - 0.05, LANE + 0.3], [-257, -255.9], 17.6);

const open = { glass: "night", calm: 0.88, frame: "pewter" } as const;
/** Openings in an end wall: one band per bay, with every storey it has. */
const bays = (at: Wall, spans: readonly (readonly [number, number, readonly number[]])[], h = H): void => { for (const [a, b, y] of spans) wallBands.push({ path: at.out > 0 ? [[at.at, a], [at.at, b]] : [[at.at, b], [at.at, a]], y: [...y], h, plain: true, pitch: 9, ...open }); };
const street: Wall = { axis: "u", at: STREET, out: 1 }, lane: Wall = { axis: "u", at: LANE, out: -1 };
bays(street, [[-228.6, -226.9, [13.25, 10.65, 8.05, 5.45, 1.9]], [-237.6, -229.9, [13.25, 10.65, 8.05, 5.45]], [-242.6, -238.8, [13.25, 10.65, 8.05, 5.45]], [-247.7, -243.95, [10.65, 8.05, 5.45]], [-256.5, -248.8, [10.65, 8.05, 5.45, 2.9]], [-261.6, -257.8, [10.65, 8.05, 5.45, 2.9, 0.4]]]);
bays(street, [[-237.5, -229.9, [0.1]], [-242.4, -239.2, [0.1]]], 3.4); bays(street, [[-256.8, -248.8, [0.1]], [-246.8, -244.2, [0.1]], [-225.6, -224.5, [0.1]], [-228.3, -227.3, [0.1]]], 1.6);
bays(lane, [[-258.8, -257.1, [13.75, 11.2, 8.6, 6]], [-255.8, -248.3, [13.75, 11.2, 8.6, 6]], [-247, -243.2, [13.75, 11.2, 8.6, 6]], [-241.9, -237.4, [13.6, 11.1, 8.5, 6]], [-236.1, -230.1, [13.6, 11.1, 8.5, 6.2]], [-228.7, -224.4, [13.6, 11.1, 8.5, 5.9]]]);
// Hayes Street: four long openings beside the ramp, columns set back, and the way in near 21st.
for (const k of [0, 1, 2, 3]) wallBands.push({ path: [[FOOT + 0.2, HAYES - 0.1], [235.6, HAYES - 0.1]], y: [14.15 - 2.63 * k], h: H + 0.1, plain: true, pitch: 9, grade: FALL, ...open });
// The way in is two levels high: it runs up into the lowest long opening. Its floor edge and column show in the dark.
wallBands.push({ path: [[226.4, HAYES - 0.1], [235.5, HAYES - 0.1]], y: [0.75], h: 3.2, plain: true, pitch: 9, grade: FALL, ...open });
slabs.push(quad({ axis: "w", at: HAYES - 0.1, out: -1 }, [226.4, 235.5], 0.13, 2.5, 0.28, "catPodiumRoof"), quad({ axis: "w", at: HAYES - 0.1, out: -1 }, [234.2, 234.7], 0.14, 0.7, 3.1, "catPodiumRoof"));
for (let u = 153; u < 235; u += 9) for (const k of [0, 1, 2, 3]) slabs.push(quad({ axis: "w", at: HAYES - 0.1, out: -1 }, [u - 0.3, u + 0.3], 0.14, 14.15 - 2.63 * k + (u - FOOT) * FALL, H + 0.1, "catPodiumRoof"));
// Fine grooves of the spandrels.
for (const k of [0, 1, 2]) for (const d of [0.5, 0.95]) wallBands.push({ path: [[FOOT + 0.2, HAYES - 0.05], [235.6, HAYES - 0.05]], y: [14.15 - 2.63 * k - 1.42 + d], h: 0.06, plain: true, pitch: 9, grade: FALL, glass: "dark", calm: 0.9, frame: "pewter" });

// Painted stalls: rows by the street wall, either side of the divider and by the hotel. Wheel stops at their heads.
const stripe = (u: number, [w0, w1]: Span): void => { const y = deckY(u, (w0 + w1) / 2) + 0.03; roofStrips.push({ u, width: 0.11, w: [w0, w1], y: [y, y], tone: "limestone" }); };
const stop = (u: number, w: number): void => { slabs.push({ u: [u - 0.85, u + 0.85], w: [w - 0.09, w + 0.09], y0: deckY(u, w) - 0.03, h: 0.16, tone: "catPodiumRoof" }); };
for (let k = 0; k < 34; k++) {
  const u = 236 - 2.74 * k, free = u > HOTEL + 6;
  if (u > 148) { stripe(u, [-260.2, -255.7]); stop(u - 1.37, -260.2); }
  if (u < 226 && u > 146) { stripe(u, [-248.4, -244.4]); stop(u - 1.37, -244.7); }
  if (free) { stripe(u, [-241.2, -236.7]); stop(u - 1.37, -241.2); }
  if (u < 232 && free) { stripe(u, [-228.6, -224.2]); stop(u - 1.37, -224.3); }
}
const line = (a: Plan[number], b: Plan[number]): void => { beams.push({ from: [a[0], a[1], deckY(...a) + 0.03], to: [b[0], b[1], deckY(...b) + 0.03], width: 0.1, depth: 0.03, tone: "limestone" }); };
for (const d of [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6]) line([236.2 + Math.max(0, d), -260.6 + Math.max(0, -d)], [241.2 + Math.min(0, d), -255.6 - Math.max(0, d)]);
line([236.2, -260.6], [236.2, -255.6]); line([236.2, -255.6], [241.2, -255.6]);
for (const [a, b] of [[-259, -257.6], [-256.8, -255.4], [-253.2, -251.6], [-250.9, -249.4], [-248.8, -247.3], [-246.6, -245]] as const) roofStrips.push({ u: 228.6, width: 0.18, w: [a, b], y: [deckY(228.6, -250) + 0.03, deckY(228.6, -250) + 0.03], tone: "catDark" });
roofStrips.push({ u: 176.6, width: 0.16, w: [-261.5, -244.2], y: [deckY(176.6, -250) + 0.03, deckY(176.6, -250) + 0.03], tone: "catDark" });
// Metal roof over the covered strip beside the hotel, seams across it.
const ramps: Ramp[] = [{ u: [198.6, 229], w: [-223.1, -219.2], y: [15.75, 16.6], axis: "w", canopyThickness: 0.14, tone: "catScreen" }];
for (let u = 200.1; u < 229; u += 1.52) roofStrips.push({ u, width: 0.08, w: [-223.1, -219.2], y: [15.8, 16.65], tone: "catDark" });
// Light poles on the divider and the street wall.
for (const [u, w] of [[234.6, SPLIT], [213.7, SPLIT], [196.3, SPLIT], [226, HAYES + 0.4], [205, HAYES + 0.4], [184, HAYES + 0.4], [163, HAYES + 0.4]] as const) {
  const y = deckY(u, w - 0.1); tubes.push({ from: [u, w, y], to: [u, w, y + 5.2], radius: 0.08, tone: "catDark" }); slabs.push({ u: [u - 0.2, u + 0.2], w: [w - 0.1, w + 0.75], y0: y + 5.1, h: 0.16, tone: "catDark" });
}

// Gas meter pipes and yellow bollards at the Hayes corner, from the Street View picture.
const pipe = (from: Tube["from"], to: Tube["to"], radius = 0.09, tone: SlabTone = "catPodiumRoof"): void => { tubes.push({ from, to, radius, tone }); };
pipe([241, -262.8, 0], [241, -262.8, 1.1], 0.13); pipe([241, -262.8, 1.1], [238.6, -262.8, 1.25], 0.12); pipe([238.6, -262.8, 1.25], [234.2, -262.8, 1.35]); pipe([239.4, -262.8, 1.2], [239.4, -262.8, 3.2]); pipe([238.8, -262.8, 0.6], [237.9, -262.8, 0.6], 0.16); pipe([236.4, -262.4, 0.3], [236.4, -262.4, 3.2], 0.07, "catDark");
for (const [u, w] of [[240, -263.7], [237.9, -263.5]] as const) pipe([u, w, 0], [u, w, 1.55], 0.12, "catYellow");
slabs.push({ u: [235.7, 236], w: [-262.9, -262.3], y0: 0, h: 1.7, tone: "white" });
// Lane side: hedge, generator pen, awnings over the service bays.
slabs.push(...run([[138.1, -258.6], [138.1, -243]], 0.9, { onGround: true, h: 1.2, tone: "ivy" }, 3), ...run([[138.8, -240.4], [137.3, -240.4], [137.3, -236], [138.8, -236]], 0.2, { onGround: true, h: 0.7, tone: "catFin" }), { u: [137.5, 138.8], w: [-240.2, -236.2], onGround: true, h: 0.4, tone: "catDark" });
ramps.push({ u: [137.5, LANE], w: [-236, -230.2], y: [5.1, 6], canopyThickness: 0.1, tone: "bakerMetal" });

const pavements: Pavement[] = [{ points: clockwise(rect(236.8, 242, -265.4, -262.2)), tone: "mulch" }, { points: clockwise(rect(225.4, 236.8, -269.5, -262.1)), tone: "catDeck" }];

export const LOEWS_GARAGE: Massing = { grid: 58.8, baseH: 0, volumes, slabs, wallBands, roofStrips, beams, tubes, ramps, pavements };
