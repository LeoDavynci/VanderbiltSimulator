import type { Fence, FittedBeam, GardenPlant, Massing, Pavement, PavementTone, Ramp, Slab, SlabTone, Stair, Tube } from "./buildingSpecs";
import { rect, run } from "./caterpillarPlaza";
import { clockwise, type Plan } from "./wallBands";

// Ground round Hospitality House, grid 58.1: street canopy, drive-in and railed ramp on Reidhurst, lawn with its block wall, the walled court, rear drive
// with slanted stalls, south lot with the dumpster pen. Read off the 2026 aerial and the street pictures. Trees are in CONFIG.trees.planted.

type Span = [number, number];
type Point = [number, number, number];
const slabs: Slab[] = [], tubes: Tube[] = [], fences: Fence[] = [], beams: FittedBeam[] = [], ramps: Ramp[] = [], stairs: Stair[] = [], plants: GardenPlant[] = [];
const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });
const low = (h: number, tone: SlabTone = "infinityWalk", rise?: number): Omit<Slab, "u" | "w" | "turn"> => ({ onGround: true, h, tone, ...(rise !== undefined && { rise }) });
const part = (u: Span, w: Span, y0: number, top: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
const ground = (u: number, w: number, du: number, dw: number, h: number, tone: SlabTone, rise?: number, turn = 0): void => { slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], ...low(h, tone, rise), ...(turn && { turn }) }); };
const kerb = (path: Plan, tone: SlabTone = "infinityWalk", h = 0.14): void => { slabs.push(...run(path, 0.18, low(h, tone), 4)); };
const plant = (kind: GardenPlant["kind"], u: number, w: number, h: number, r: number, y?: number): void => { plants.push({ kind, u, w, h, r, seed: 1100 + plants.length, ...(y !== undefined && { y }) }); };
const pipe = (path: Point[], tone: SlabTone = "catDark", radius = 0.045): void => { for (let i = 1; i < path.length; i++) tubes.push({ from: path[i - 1]!, to: path[i]!, radius, tone }); };
const railing = (path: Point[], height = 0.95): void => { for (const f of [1, 0.5]) pipe(path.map(([u, w, y]): Point => [u, w, y + height * f])); for (const [u, w, y] of path) pipe([[u, w, y - 0.2], [u, w, y + height]]); };
const line = (a: [number, number], b: [number, number], tone: PavementTone = "white", wide = 0.18): Pavement => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / (wide / 2), du = (b[1] - a[1]) / l, dw = (a[0] - b[0]) / l;
  return paved([[a[0] - du, a[1] - dw], [b[0] - du, b[1] - dw], [b[0] + du, b[1] + dw], [a[0] + du, a[1] + dw]], tone);
};

const NOSE: Plan = [[-349.4, -353.7], [-347.2, -354.8], [-344.5, -356.2], [-343.9, -356.4], [-343.45, -356], [-343.4, -355.5], [-343.75, -354.7], [-345.3, -353.8]];
const LAWN_ISLAND: Plan = [[-348.1, -392.4], [-346.8, -392.35], [-346.3, -391.9], [-345.85, -389.9], [-345.45, -387.4], [-345.5, -385.2], [-346, -384.1], [-347.2, -383.2], [-348.1, -382.9]];
const UTILITY: Plan = [[-353, -400.6], [-346.3, -400.6], [-346.3, -395.7], [-346.8, -395.05], [-352.4, -394.95]], CORNER: Plan = [[-349.7, -323.2], [-347.7, -324.6], [-344.4, -326.2], [-343.5, -325.6], [-343.5, -322.1]];
const stalls = [-378.15, -375.03, -371.91, -368.79, -365.67, -362.55, -359.43];
const pavements: Pavement[] = [
  // Reidhurst: lawn over the map's walk, the real walk and verge nearer the street, asphalt to the kerb, drive-in apron, floor of the open parking.
  paved(rect(-373.2, -369.2, -400.8, -350), "sportsplexGrass"), paved(rect(-374.85, -373.2, -400.8, -305.4), "catBuff"), paved(rect(-375.55, -374.85, -400.8, -338.9), "sportsplexGrass"), paved(rect(-375.55, -374.85, -328.8, -308.4), "sportsplexGrass"),
  paved(rect(-375.55, -374.85, -338.9, -328.8), "catBuff"), paved(rect(-377.2, -375.55, -400.8, -305.4), "infinityRoad"), paved(rect(-373.2, -367.4, -343.4, -323.2), "catBuff"), paved(rect(-374.2, -369.4, -349.6, -347), "catBuff"), paved(rect(-373.2, -369.5, -346.9, -343.4), "sportsplexGrass"),
  paved(rect(-369.5, -367.1, -349.2, -343.4), "catBuff"), paved(rect(-371.8, -369.6, -346.6, -344.2), "mulch"), paved(rect(-370.15, -369.95, -338, -330.4), "catDark"), // track of the sliding gate
  paved(rect(-369.2, -367.6, -392.4, -359.2), "mulch"), paved(rect(-369.2, -366.3, -359.2, -350.8), "mulch"), // where the ground stands above the bed
  // Court: planting, walk along the bar.
  paved(rect(-354.6, -352.1, -383, -366.5), "mulch"), paved(rect(-356.6, -354.6, -383, -366.5), "catBuff"),
  // Rear drive, aprons, floor under the canopy.
  paved([[-350.4, -383], [-348.1, -382.9], [-348.1, -398.7], [-339.8, -398.7], [-339.8, -322.1], [-349.5, -322.1], [-349.5, -342.3], [-351.4, -342.3], [-351.4, -367], [-350.4, -367]], "sportsplexAsphalt"), paved(rect(-346.4, -336.2, -402.3, -398.7), "catBuff"), paved(rect(-339.8, -337.2, -346.2, -324), "catBuff"),
  paved([[-350.9, -353.7], [-345.3, -353.8], [-345.3, -346.8], [-343.45, -345.2], [-343.45, -339.4], [-349.45, -337.2], [-349.45, -352.5]], "catBuff"), paved(NOSE, "catBuff"), paved(rect(-351.4, -350.75, -367, -353.7), "catBuff"),
  ...stalls.map((w) => line([-350.35, w], [-346.1, w - 2.35])), ...[-333.1, -330.05, -327.05].map((w) => line([-348.8, w], [-346.9, w - 1]), ), line([-345.6, -342.4], [-349.1, -340.6]), line([-344.9, -340.9], [-348.9, -338.8]), ...[0, 1, 2, 3, 4].map((i) => line([-345.9 - i * 0.7, -342.2 + i * 0.36], [-345.7 - i * 0.7, -340.5 + i * 0.37])),
  // Kerbed islands, grass strips, path at the north end, lawn round the west end.
  paved(LAWN_ISLAND, "sportsplexGrass"), paved(UTILITY, "sportsplexGrass"), paved(CORNER, "sportsplexGrass"), paved(rect(-351.6, -350.65, -382.5, -368.1), "sportsplexGrass"), paved([[-346.9, -394.95], [-346.9, -392.45], [-354.4, -392.45], [-354.4, -399.5], [-353, -399.5], [-353, -394.95]], "catBuff"),
  paved(rect(-339.7, -336.3, -375.6, -353.2), "sportsplexGrass"),
  // South lot: asphalt, concrete before the pen, lines on both sides, pad of the condensers, shaded strip behind the wall.
  paved([[-373.2, -322.1], [-373.2, -305.2], [-370, -303], [-340.4, -303], [-340.4, -322.1]], "sportsplexAsphalt"), paved(rect(-348.4, -341.4, -315.9, -306), "catBuff"), paved(rect(-360.3, -349.8, -323.1, -322.1), "catBuff"), paved(rect(-372.9, -360.3, -323.1, -322.2), "loewsLouver"),
  ...[-351.2, -353.95, -356.7, -359.45, -362.2, -364.95, -367.7, -370.45].map((u) => line([u, -320.9], [u, -317])), ...[-356.7, -359.45, -362.2, -364.95, -367.7, -370.45].map((u) => line([u, -310.2], [u, -305.2])),
];

// Kerbs.
slabs.push(...run([[-375.6, -400.8], [-375.6, -338.9]], 0.18, low(0.14), 2), ...run([[-375.6, -328.8], [-375.6, -305.4]], 0.18, low(0.14), 2)); kerb(LAWN_ISLAND); kerb(UTILITY.slice(0, 4)); kerb([[-346.8, -395.05], [-352.4, -394.95]]); kerb(CORNER.slice(0, 4)); kerb([[-350.5, -383], [-350.5, -367.2]]); kerb([[-339.8, -398], [-339.8, -346.5]]);
kerb([...NOSE.slice(0, 8)], "catYellow"); kerb([[-349.4, -353.7], [-350.6, -356.2]], "catYellow"); kerb([[-350.75, -356.2], [-350.75, -367]]);

// Street canopy: ribbed roof on four posts, low walls falling with the ground, a rail down the middle, picket gate.
ramps.push({ u: [-374.15, -369.5], w: [-349.8, -346.7], y: [2.86, 2.86], canopyThickness: 0.24, paleSoffit: true, tone: "bakerWhite" });
for (let w = -349.4; w < -346.8; w += 0.6) part([-374.1, -369.55], [w - 0.15, w + 0.15], 2.8, 2.96, "bakerWhite");
for (const w of [-349.55, -347]) {
  for (const u of [-371, -373]) part([u - 0.09, u + 0.09], [w - 0.09, w + 0.09], 0, 2.65, "bakerWhite");
  ramps.push({ u: [-374, -369.7], w: [w - 0.13, w + 0.13], y: [0.35, 0.8], canopyThickness: 0.9, tone: "infinityWalk" });
}
railing([[-373.4, -348.2, 0.1], [-371.6, -348.2, 0.18], [-370, -348.2, 0.3]], 0.9); pipe([[-369.65, -349.75, 2.7], [-369.65, -349.75, 0.9]], "bakerWhite", 0.05);
// Picket fence on a low concrete wall before the open parking, white columns between the bays.
part([-369.5, -369.25], [-346.9, -338.1], -0.5, 0.55, "infinityWalk"); part([-369.5, -369.25], [-330.3, -326.3], -0.5, 0.55, "infinityWalk"); part([-369.5, -369.25], [-349.7, -349], -0.5, 0.55, "infinityWalk");
for (const w of [-345.4, -338.05, -330.35]) part([-369.45, -369.05], [w - 0.16, w + 0.16], -0.5, 2.1, "infinityStucco");
for (const [a, b, y] of [[-346.9, -338.2, 0.55], [-330.2, -326.3, 0.55], [-349.6, -346.9, 0.3]] as const) { fences.push({ points: [[-369.4, a], [-369.4, b]], height: 1.35, pitch: 0.15, y, tone: "catDark" }); for (const w of [a, b]) part([-369.44, -369.36], [w - 0.04, w + 0.04], y, y + 1.45, "catDark"); }
// Hedge behind its low white wall, shrubs beside the canopy.
slabs.push({ u: [-373.3, -373.1], w: [-343.4, -338.9], ...low(0.5, "infinityStucco") }, { u: [-373, -371.85], w: [-343.4, -338.3], ...low(0.85, "ivy") });
for (let w = -343; w < -338; w += 0.75) plant("evergreen", -372.45, w, 1.05, 0.62); plant("evergreen", -372.9, -338, 1.15, 0.7); plant("evergreen", -373.5, -337.6, 0.95, 0.55); for (const [u, w] of [[-370.6, -346.1], [-372.4, -346], [-371.7, -344.6]] as const) plant("juniper", u, w, 0.5, 0.6);
// Railed ramp at the south corner: rounded kerb, handrails, white walls that carry on beside the south wall.
kerb([[-372.05, -324.1], [-372.05, -329.2], [-372.3, -330], [-373, -330.35], [-373.25, -330.3]], "infinityStucco", 0.28); slabs.push({ u: [-373.35, -373.1], w: [-329, -322], ...low(0.75, "infinityStucco") });
railing([[-372.05, -329.6, 0.45], [-372.05, -327.8, 0.5], [-372.05, -326, 0.55], [-372.05, -324.2, 0.6]]); railing([[-372.95, -329.4, 0.45], [-372.95, -327.6, 0.5], [-372.95, -325.8, 0.55]]);
pavements.push(paved(rect(-373.05, -372.15, -325.6, -322.2), "loewsLouver"), paved(rect(-372.1, -369.7, -325.4, -322.2), "loewsLouver"));
slabs.push(...run([[-373.3, -322.1], [-360.3, -322.1]], 0.24, low(0.95, "infinityStucco"), 2.2), ...run([[-360.2, -323.1], [-360.2, -322.1]], 0.2, low(0.95, "infinityStucco")), ...run([[-360.2, -322], [-343.5, -322]], 0.2, low(0.16), 4));
for (const u of [-361, -363.8, -366.6, -369.5]) { ground(u, -321.85, 0.05, 0.05, 1.7, "catDark"); ground(u, -321.8, 0.32, 0.04, 0.42, "zerfossUnit", 1.35); } // reserved signs at the stalls

// Condensers along the south wall, their pipes curling up it, the white box.
for (const u of [-353, -354.5, -356.1, -357.7, -359.1]) { const y = 1.95 - (u + 358) * -0.07; ground(u, -322.62, 0.8, 0.8, 0.85, "zerfossUnit"); tubes.push({ from: [u, -322.62, y + 0.82], to: [u, -322.62, y + 0.92], radius: 0.33, tone: "medSilver", mouth: "catDark" }); pipe([[u + 0.5, -322.75, y + 0.35], [u + 0.62, -322.95, y + 0.95], [u + 0.6, -323.05, y + 1.35]], "bakerWhite", 0.06); }
ground(-351.4, -322.55, 0.95, 0.6, 1.25, "bakerWhite"); ground(-351.4, -322.22, 0.6, 0.04, 0.5, "zerfossUnit", 0.5);

// South lot: wheel stops, timber edge, bin, lamps.
for (const u of [-349.8, -352.6, -355.3, -358.1, -360.8, -363.6, -366.3, -369, -371.8]) ground(u, -321, 1.85, 0.2, 0.22, "sportsplexCream");
slabs.push(...run([[-340.1, -321.8], [-340.4, -313]], 0.22, low(0.3, "catRust"), 3), ...run([[-340.7, -313.4], [-341.1, -306.6]], 0.22, low(0.3, "catRust"), 3)); ground(-352.35, -317.4, 1, 1.25, 1.1, "catDark");
for (const [u, w, toward] of [[-340.3, -306.8, -1.7], [-375.2, -317, 1.5]] as const) { tubes.push({ from: [u, w, 0.4], to: [u, w, 9], radius: 0.11, endRadius: 0.07, tone: "zerfossUnit" }); pipe([[u, w, 8.9], [u + (toward < 0 ? -0.8 : 1.4), w + toward, 9.1]], "zerfossUnit"); ground(u + (toward < 0 ? -0.9 : 1.5), w + toward * 1.15, 0.35, 0.8, 0.14, "bakerMetal", 8.5); }
// Dumpster pen: brown walls with a pale cap, open gate leaves toward the lot.
const pen: Plan = [[-341.2, -316.8], [-340.9, -320.8], [-348.1, -320.8], [-348.1, -316.7]];
slabs.push(...run(pen, 0.2, low(1.95, "hospUmber"), 2.4), ...run(pen, 0.3, low(0.08, "catDeck", 1.95), 2.4), ...run([[-341.3, -316.8], [-344.6, -315.95]], 0.1, low(1.8, "catBrick")), ...run([[-344.8, -316.8], [-348.2, -316.6]], 0.1, low(1.8, "catBrick"))); pavements.push(paved(rect(-348, -341.2, -320.7, -316.8), "infinityStrip"));
for (const u of [-343.2, -346.1]) { ground(u, -318.5, 1.75, 1.9, 1.25, "slate"); ground(u, -318.5, 1.8, 1.95, 0.1, "infinityStrip", 1.25); ground(u, -317.5, 0.5, 0.04, 0.4, "signBlue", 0.5); }

// Reidhurst lawn: tan block wall holding the bed, cone evergreens, shrubs, tan grasses, condensers, the white slab sign with lamp arms.
const LINK_FACE = -366.35;
slabs.push(...run([[-369.3, -392.6], [-369.3, -351.6], [-368.9, -350.9], [-368, -350.6]], 0.3, { y0: -0.6, h: 2.1, tone: "homewoodTrim" }), ...run([[-369.36, -392.6], [-369.36, -351.6]], 0.3, { y0: 0.95, h: 0.03, tone: "catPodiumRoof" }), ...run([[-369.36, -392.6], [-369.36, -351.6]], 0.3, { y0: 1.22, h: 0.03, tone: "catPodiumRoof" }), ...run([[-369.3, -392.7], [-369.3, -351.6]], 0.36, { y0: 1.45, h: 0.07, tone: "homewoodTrim" }));
part([-369.2, -367.6], [-392.4, -359.2], -0.4, 1.46, "mulch"); part([-369.2, LINK_FACE], [-359.2, -350.8], -0.4, 1.5, "mulch");
const cone = (u: number, w: number, y: number, h: number, r: number): void => { tubes.push({ from: [u, w, y], to: [u, w, y + h * 0.55], radius: r * 0.85, endRadius: r, tone: "ivy" }, { from: [u, w, y + h * 0.55], to: [u, w, y + h], radius: r, endRadius: 0.08, tone: "ivy" }); };
for (const w of [-360.3, -367.4, -376, -384.4]) cone(-368.4, w, 1.45, 1.95, 0.42);
const BED = 1.46;
for (let k = 0; k < 4; k++) for (const w of [-361.2, -363.5, -365.6]) if (w - 8.3 * k > -392) plant("abelia", -368.5, w - 8.3 * k, 0.6, 0.35, BED); for (const w of [-358.8, -361.9, -369.3, -374.4, -378.1, -386.4]) plant("switchgrass", -368.9, w, 0.75, 0.42, BED); for (const w of [-358.6, -357.4, -356.2, -354.6]) plant("abelia", -368.4, w, 0.6, 0.35, BED); for (const w of [-353, -352.1, -351.4]) plant("juniper", -367.9, w, 0.45, 0.5, BED);
for (const w of [-358.3, -356.9, -355.6]) { part([-367.8, -367.05], [w - 0.38, w + 0.38], 1.5, 2.35, "zerfossUnit"); tubes.push({ from: [-367.42, w, 2.35], to: [-367.42, w, 2.4], radius: 0.3, tone: "medSilver", mouth: "catDark" }); pipe([[-367, w + 0.5, 1.8], [-366.5, w + 0.6, 2.1], [-366.4, w + 0.6, 2.9]], "hospRidge", 0.05); }
part([-373.2, -371], [-359.3, -358.95], -0.7, 1.38, "bakerWhite"); for (const w of [-359.31, -358.94]) part([-372.25, -371.85], [w - 0.005, w + 0.005], 0.75, 1.02, "catRust"); // its lettering cannot be read, so only the coloured mark is drawn
for (const u of [-372.9, -371.3]) for (const s of [-1, 1]) beams.push({ from: [u, -359.12, 1.4], to: [u, -359.12 + s * 0.6, 1.5], width: 0.05, depth: 0.05, tone: "bakerWhite" }, { from: [u, -359.12 + s * 0.52, 1.48], to: [u, -359.12 + s * 0.75, 1.36], width: 0.16, depth: 0.12, tone: "bakerWhite" });

// Court: round fountain, stone edging, two chairs, shrubs.
tubes.push({ from: [-353.5, -375.5, 2.1], to: [-353.5, -375.5, 2.65], radius: 0.62, tone: "zerfossStone" }, { from: [-353.5, -375.5, 2.65], to: [-353.5, -375.5, 2.68], radius: 0.46, tone: "slate" }, { from: [-353.5, -375.5, 2.6], to: [-353.5, -375.5, 3.15], radius: 0.14, tone: "zerfossStone" }, { from: [-353.5, -375.5, 3.15], to: [-353.5, -375.5, 3.3], radius: 0.2, endRadius: 0.36, tone: "zerfossStone", mouth: "slate" });
for (let w = -382.4; w < -367; w += 0.62) ground(-354.62, w, 0.24, 0.5, 0.16 + (Math.round(w * 9) % 3) * 0.03, "zerfossStone", undefined, Math.round(w * 13) % 9); for (const w of [-380.6, -379.6]) { ground(-355.9, w, 0.5, 0.5, 0.45, "catDark"); ground(-356.15, w, 0.06, 0.5, 0.95, "catDark"); }
for (const [u, w, r] of [[-353.4, -381.3, 0.7], [-352.8, -379.2, 0.6], [-353.8, -378, 0.6], [-353.2, -373.6, 0.5], [-353.7, -371.9, 0.55], [-352.8, -369.9, 0.6], [-353.6, -368, 0.6]] as const) plant("evergreen", u, w, 0.8, r);

// Under the rear canopy: orange benches; wheel stop and cabinets elsewhere.
for (const w of [-351.3, -348.4, -345.4]) { ground(-346, w, 0.5, 1.9, 0.08, "woodOrange", 0.4); ground(-346.28, w, 0.07, 1.9, 0.45, "woodOrange", 0.48); for (const s of [-0.85, 0.85]) ground(-346.05, w + s, 0.45, 0.07, 0.62, "woodOrange"); }
ground(-348.2, -325.8, 0.2, 1.8, 0.14, "sportsplexCream", undefined, -20);
ground(-348.8, -398.4, 4.1, 0.3, 1.5, "infinityStucco"); ground(-350.5, -397.3, 2.5, 1.05, 1.5, "bakerMetal"); ground(-349, -395.75, 1.9, 0.95, 1.4, "bakerMetal");
for (const [u, w] of [[-347.1, -390.6], [-346.8, -389.3], [-346.9, -385.6]] as const) plant("evergreen", u, w, 0.9, 0.7);
ground(-338, -355, 1.9, 1.7, 1.3, "calhounOlive"); ground(-338, -355, 1.95, 1.75, 0.1, "catDark", 1.3); // green dumpster on the strip across the lane
// Steps up from the side street.
stairs.push({ u: -353.75, w: -399.4, width: 1.5, axis: "w", flip: true, y0: -0.15, rise: 0.75, risers: 5, tread: 0.45, tone: "infinityWalk", bare: true, landing: 0.1 });

export const HOSPITALITY_SITE = { slabs, tubes, beams, ramps, rest: { pavements, fences, stairs, plants } satisfies Partial<Massing> };
