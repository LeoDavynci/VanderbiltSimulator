import type { FeatureWindow, Fence, FittedSign, GardenPlant, Massing, Pavement, Ramp, Stair, Volume } from "./buildingSpecs";
import { rect } from "./caterpillarPlaza";
import type { Wall } from "./garlandKit";
import { houseKit, paint, paved, type Span } from "./smallHouseKit";
import { box } from "./wallBands";

// Black painted two storey office house on 24th Avenue North (way/662268991), grid 58.1: u runs toward 24th Avenue, w toward West End. Plan from the
// 2026 aerial, roof heights from the lidar, openings read off the wall planes in the street picture (front) and the Earth pictures (back, side street).
// Its public parking lot, which reaches to the bungalow, is drawn here too.

const { tubes, beams, part, ground, proud, patch, arch, sash, pipe, kerb, chain, condenser, dumpster, parts } = houseKit();
const volumes: Volume[] = [], ramps: Ramp[] = [], fences: Fence[] = [], stairs: Stair[] = [], signs: FittedSign[] = [], featureWindows: FeatureWindow[] = [], plants: GardenPlant[] = [];

// Walls and roof -----------------------------------------------------------------------------------------------------------------------------
const FRONT: Wall = { axis: "u", at: -314.45, out: 1 }, MID: Wall = { axis: "u", at: -314.25, out: 1 }, GABLE: Wall = { axis: "u", at: -314.05, out: 1 };
const BACK: Wall = { axis: "u", at: -331.25, out: -1 }, STREET: Wall = { axis: "w", at: -398.25, out: -1 }, END: Wall = { axis: "w", at: -377.9, out: 1 };
const EAVE = 9.05, FLOOR = 2.72, DECK = 12.8, RUN = 3.85, DOOR = -388.2, MIDDLE = DECK + 0.22; // the middle of the roof stands a little higher
const black = { solidWall: "stadiumCharcoal", roofColor: "aertsonSlate", floors: 1 } as const;
const mansard = { run: RUN, deck: "bakerWhite", trim: "stadiumCharcoal", cornice: 0.3 } as const;
volumes.push( // the slopes of the three boxes run on in one plane: the first closes the roof to the side street, the last is the step forward in the middle
  box([-331.25, -314.45], [-398.25, -390], EAVE, { ...black, roof: "hip", ridge: DECK - EAVE, ridgeAlong: "w", mansard }),
  box([-331.25, -314.45], [-394.3, -377.9], EAVE, { ...black, roof: "hip", ridge: DECK - EAVE, ridgeAlong: "w", mansard: { ...mansard, ends: false, endTone: "bakerWhite" } }),
  box([-326, -314.25], [-394.7, -381.3], EAVE, { ...black, roof: "hip", ridge: MIDDLE - EAVE, ridgeAlong: "w", mansard }),
  box([-317.4, -314.05], [-390.75, -385.6], EAVE, { ...black, roof: "gable", ridge: 2.75, ridgeAlong: "u", plainRoof: true, gableTone: "slate", rakeTone: "catDark", eaveOver: 0.2 }),
);
part([-327.72, -317.93], [-394.72, -378], DECK, DECK + 0.1, "bakerWhite"); part([-322.45, -318.3], [-391.15, -384.85], DECK, MIDDLE + 0.04, "bakerWhite"); part([-318.3, -318.06], [-390.9, -385.1], DECK, MIDDLE + 0.04, "bakerWhite"); // membrane over the deck
for (const u of [-331.6, -314.1]) { const s = u < -320 ? 1 : -1; beams.push({ from: [u, -398.6, EAVE + 0.03], to: [u + s * 3.86, -394.74, DECK + 0.03], width: 0.24, depth: 0.05, tone: "stadiumCharcoal" }); } // hip shingles
patch({ ...GABLE, at: GABLE.at + 0.03 }, [-390.7, -385.65], 8.6, EAVE, "stadiumCharcoal", 0.02);
// Blank end wall toward the lot, painted white, its dark capped rim standing over the roof.
proud(END, [-331.25, -314.45], [-0.05, 0.03], -0.6, EAVE, "bakerWhite"); for (let i = 0; i < 14; i++) { const y = EAVE + i * 0.268, d = i * 0.268 + 0.1; proud(END, [-331.4 + d, -314.3 - d], [-0.05, 0.03], y, y + 0.268, "bakerWhite"); }
{
  const rim: [number, number][] = [[-331.62, EAVE], [-327.72, DECK + 0.12], [-317.95, DECK + 0.12], [-314.08, EAVE]];
  for (const [rise, width, depth, tone] of [[0.12, 0.2, 0.36, "bakerWhite"], [0.34, 0.26, 0.1, "catDark"]] as const) rim.slice(1).forEach(([u, y], i) => beams.push({ from: [rim[i]![0], -377.98, rim[i]![1] + rise], to: [u, -377.98, y + rise], width, depth, tone }));
}
for (const [f, x] of [[BACK, [-398.6, -377.9]], [STREET, [-331.6, -314.1]]] as [Wall, Span][]) proud(f, x, [0.33, 0.42], EAVE - 0.1, EAVE + 0.02, "zerfossUnit"); // pale gutters

// Front openings, painted black like the wall. Sills 6.85 and 3.
const dark = { trim: "catDark", glass: "garlandCurtainSky", behind: "bakerWhite" } as const;
for (const x of [-379.83, -382.73, -384.68, -391.63, -393.63, -396.36]) {
  const f = x > -381 || x < -395 ? FRONT : MID;
  sash(f, x, 6.85, 0.86, 1.28, dark); sash(f, x, 2.98, 0.86, 1.74, dark); for (const y of [8.28, 4.88]) proud(f, [x - 0.55, x + 0.55], [0, 0.04], y, y + 0.2, "catDark");
}
featureWindows.push({ u: GABLE.at, w: DOOR + 0.1, y: 6.9, width: 0.85, height: 1.85, arch: 0.42, roundHead: true, glazing: "sash", trimTone: "catDark", glassTone: "garlandCurtainSky" }, { u: GABLE.at, w: DOOR + 0.1, y: 9.95, width: 0.62, height: 0.62, round: true, trimTone: "catDark", glassTone: "garlandCurtainSky" });
for (const s of [-1, 1]) patch(GABLE, [DOOR + s * 0.7 - 0.1, DOOR + s * 0.7 + 0.1], 3.35, 4.7, "garlandCurtainSky", 0.17); // side lights
patch(GABLE, [DOOR - 1.06, DOOR + 1.06], FLOOR, 4.8, "catDark", 0.13); arch(GABLE, DOOR, 1.06, 4.8, 0.42, "catDark", 0.13); patch(GABLE, [DOOR - 0.92, DOOR + 0.92], FLOOR, 4.74, "stadiumCharcoal", 0.15); arch(GABLE, DOOR, 0.92, 4.86, 0.27, "stadiumCharcoal", 0.15); // black door case under a low arch
patch(GABLE, [DOOR - 0.5, DOOR + 0.5], FLOOR + 0.04, 4.7, "catDark", 0.165); for (const y of [2.95, 3.85]) patch(GABLE, [DOOR - 0.36, DOOR + 0.36], y, y + 0.72, "stadiumCharcoal", 0.18); proud(GABLE, [DOOR + 0.4, DOOR + 0.46], [0.16, 0.24], 3.6, 3.85, "medSilver");
patch(GABLE, [-387, -386.6], 3.98, 4.36, "bakerWhite", 0.04); for (const x of [-378.87, -397.67]) proud(FRONT, [x - 0.14, x + 0.14], [0, 0.22], 7.45, 7.68, "bakerWhite"); // plaque, floodlights
for (const x of [-386.65, -389.75]) tubes.push({ from: [GABLE.at + 0.12, x, 4.55], to: [GABLE.at + 0.12, x, 5.75], radius: 0.03, tone: "catRust" }); // bracket poles beside the door
// Quoins and downpipes where the front steps.
for (const [f, x, s] of [[FRONT, -378.1, -1], [MID, -381.5, -1], [GABLE, -385.8, -1], [GABLE, -390.55, 1], [MID, -394.5, 1], [FRONT, -398.05, 1]] as const) for (let i = 0; i < 12; i++) { const l = i % 2 ? 0.32 : 0.52; proud(f, s > 0 ? [x - 0.18, x - 0.18 + l] : [x + 0.18 - l, x + 0.18], [0, 0.05], 2.9 + i * 0.46, 3.24 + i * 0.46, "catDark"); }
for (const [x, u] of [[-381.1, -314.3], [-385.4, -314.1], [-390.95, -314.1], [-394.9, -314.3]] as const) pipe([[u + 0.1, x, 8.9], [u + 0.1, x, 2.7]], "catDark");

// Back and side street: three rows of windows, the middle one lit by sky, a lean-to over the basement.
for (const x of [-383.2, -386, -388.85, -391.5, -394.1, -396.6]) { sash(BACK, x, 4.25, 0.82, 1.3, dark); sash(BACK, x, 7.4, 0.82, 0.8, { ...dark, glass: "commonsPane", single: true }); }
for (const x of [-316.8, -320.2, -323.7, -327.1]) { sash(STREET, x, 4.2, 0.82, 1.2, dark); sash(STREET, x, 7.4, 0.82, 0.8, { ...dark, glass: "commonsPane", single: true }); }
part([-331.9, -331.2], [-392.1, -384.7], -0.6, 3.15, "stadiumCharcoal"); ramps.push({ u: [-332.1, -331.2], w: [-392.2, -384.6], y: [3.15, 3.75], canopyThickness: 0.12, tone: "aertsonSlate" });
for (const [a, b] of [[-396.5, -394.55], [-394.2, -392.35]] as const) { proud(BACK, [a - 0.07, b + 0.07], [0, 0.05], 2.5, 3.42, "catDark"); patch(BACK, [a, b], 2.57, 3.35, "garlandDarkGlass", 0.07); }
for (const x of [-384.35, -392.3]) pipe([[-331.37, x, 8.9], [-331.37, x, x > -390 ? 0.4 : 3.6]], "catDark"); tubes.push({ from: [-331.2, -383.2, 2.26], to: [-331.4, -383.2, 2.26], radius: 0.24, tone: "bakerWhite" }); // downpipes, meter

// On the roof: white vent pipes with caps, two round vents, two boxes, dark pipes, stains, vents in the back slope.
const roofAt = (u: number, w: number): number => u > -322.15 && w > -390.85 && w < -385.15 ? MIDDLE : DECK + 0.1;
const cap = (u: number, w: number, h: number, r: number, tone: "bakerWhite" | "catRust"): void => { pipe([[u, w, DECK], [u, w, roofAt(u, w) + h]], tone === "catRust" ? "catRust" : "infinityStrip", r); tubes.push({ from: [u, w, roofAt(u, w) + h - 0.05], to: [u, w, roofAt(u, w) + h + 0.12], radius: r * 1.9, tone }); };
for (const [u, w] of [[-320.5, -390.7], [-321.9, -391.3], [-322.65, -390.5]] as const) cap(u, w, 0.85, 0.09, "bakerWhite"); for (const [u, w] of [[-322.75, -387.7], [-322.75, -385.8], [-325, -386.4], [-325.8, -386.4]] as const) cap(u, w, 0.6, 0.045, "catRust");
for (const [u, w] of [[-321.9, -386.3], [-326.2, -390.6]] as const) { part([u - 0.38, u + 0.38], [w - 0.38, w + 0.38], DECK, roofAt(u, w) + 0.15, "infinityStrip"); tubes.push({ from: [u, w, roofAt(u, w) + 0.15], to: [u, w, roofAt(u, w) + 0.5], radius: 0.26, tone: "medSilver" }); }
for (const [u, w] of [[-323.5, -386.4], [-324.15, -382.05]] as const) part([u - 0.32, u + 0.32], [w - 0.32, w + 0.32], DECK, DECK + 0.5, "medSilver");
// Rust and dirt blown into the back edge of the deck, as small flat spots.
([[-326.9, -385.9, 0.2], [-326.6, -385.3, 0.28], [-326.95, -384.8, 0.16], [-326.5, -384.4, 0.12], [-327.1, -384.1, 0.2], [-326.2, -385.8, 0.1], [-327.2, -389, 0.14], [-327.1, -388.3, 0.1], [-327.3, -381.2, 0.12], [-318.5, -379, 0.24], [-318.35, -380.3, 0.12], [-318.4, -393.8, 0.14]] as const).forEach(([u, w, radius], i) => tubes.push({ from: [u, w, DECK], to: [u, w, DECK + 0.14], radius, tone: i % 3 ? "catBuff" : "catRust" }));
for (const [u, w, top] of [[-331, -389.4, 10.5], [-330.9, -383.8, 10.8], [-329.1, -380.5, 11.7]] as const) { pipe([[u, w, EAVE], [u, w, top - 0.35]], "infinityStrip", 0.07); tubes.push({ from: [u, w, top - 0.4], to: [u, w, top - 0.2], radius: 0.16, tone: "bakerWhite" }); }

// Plinth, ramp and steps ---------------------------------------------------------------------------------------------------------------------
for (const w of [[-398.7, -389.4], [-387.2, -377.75]] as Span[]) { part([-314.5, -313.9], w, -0.4, FLOOR - 0.2, "catDark"); part([-314.5, -313.85], w, FLOOR - 0.2, FLOOR, "bakerWhite"); }
part([-314.3, -312.95], [-389.4, -387.2], 0.8, FLOOR, "infinityWalk"); // landing at the door
ramps.push({ u: [-313.85, -312.95], w: [-387.2, -380.3], y: [FLOOR, 2.15], axis: "w", tone: "infinityWalk", foundation: true });
stairs.push({ u: -312.95, w: -388.6, width: 1.25, y0: 2.2, rise: FLOOR - 2.2, risers: 3, tread: 0.3, tone: "infinityWalk", bare: true, landing: 0.02 });
const rail = (points: [number, number][], y: number | number[]): void => { fences.push({ points, y, height: 0.95, pitch: 0.16, tone: "catDark" }); };
rail([[-313, -387.2], [-313, -380.4]], [FLOOR, 2.2]); rail([[-313, -380.4], [-311.7, -380.4]], [2.2, 2.15]); rail([[-311.7, -378.8], [-313.9, -378.8]], 2.15);
rail([[-313.95, -389.35], [-313.95, -391.4]], FLOOR); for (const w of [-389.3, -387.9]) rail([[-313.1, w], [-312, w]], [FLOOR, 2.3]);

// Ground -------------------------------------------------------------------------------------------------------------------------------------
const pavements: Pavement[] = [
  paved(rect(-314, -303.4, -397.5, -377.65), "sportsplexAsphalt"), paved([[-303.4, -384], [-303.4, -377.75], [-308.3, -377.75], [-306.4, -381.9], [-305.5, -383.6]], "loewsDeck"), // front lot with the dark patch
  paved([[-299.6, -393.7], [-303.4, -392.1], [-303.4, -383.9], [-299.6, -383]], "catBuff"), paved(rect(-303.4, -301.4, -402, -399.9), "catBuff"), // scored apron, corner
  ...[-300.1, -300.65, -301.2, -301.75, -302.3, -302.85].map((u) => paint([u, -392.9], [u, -383.6], 0.06, "catRust")),
  paved([[-302.95, -397.3], [-302.95, -392.2], [-303.4, -392.2], [-306.1, -397.1], [-306.1, -397.3]], "mulch"),
  paved(rect(-313, -311.3, -389.2, -388), "infinityWalk"), paved(rect(-314, -311.6, -380.4, -378.75), "infinityWalk"), paved(rect(-312.95, -312.6, -387.2, -380.4), "infinityWalk"),
  paint([-306.15, -397.3], [-303.5, -391.9]), paint([-309.2, -397.3], [-306.4, -391.4]), paint([-312.45, -397.2], [-309.15, -390.9]), paint([-313.9, -394], [-312, -390.4]), // slanted stalls
  paint([-305.15, -383.5], [-305.25, -378.5]), paint([-307.8, -380.75], [-307.9, -378.8]), paint([-310.45, -384.1], [-310.5, -378.8]), paved(rect(-309.85, -308.6, -380.9, -379.75), "infinityMint"),
  // Public lot over the map's grass and loop of drives, both street drives, yard and grass behind the house.
  paved([[-303.4, -377.65], [-303.4, -337.3], [-336.4, -337.3], [-336.4, -346.9], [-339.8, -346.9], [-339.8, -352.6], [-336.4, -352.6], [-336.4, -377.65]], "sportsplexAsphalt"), paved(rect(-303.4, -299.6, -364.9, -358.5), "catBuff"), paved(rect(-303.4, -299.6, -370.4, -369.2), "catBuff"),
  paved([[-331.9, -399], [-331.9, -377.8], [-336.4, -377.8], [-337.2, -381], [-339.7, -383.5], [-339.7, -395], [-336.2, -398.6]], "deckWorn"), paved([[-336.4, -377.8], [-336.4, -375.6], [-339.7, -375.6], [-339.7, -383.5], [-337.2, -381]], "sportsplexGrass"),
  paved(rect(-336.2, -335.7, -402, -398.7), "catBuff"),
  // Stalls: one slanted block, one herringbone, one row along the white wall.
  ...[-311.5, -314.75, -318, -321.25, -324.5].map((u) => paint([u, -368.6], [u - 6.5, -359.3])), paint([-308.1, -363.9], [-311.35, -359.3]), paint([-308.1, -365.9], [-308.1, -360]), paint([-327.85, -368.6], [-331.2, -364]), paint([-327.85, -368.6], [-331.2, -368.6]), paint([-331.2, -368.6], [-331.2, -359.5]),
  ...[-308.3, -311.6, -314.9, -318.15, -321.35, -324.6].flatMap((u) => [paint([u, -349.6], [u - 3.1, -354.15]), paint([u, -349.6], [u - 3.1, -345])]), paint([-308.3, -354.15], [-308.3, -345]), paint([-331.3, -354.2], [-331.3, -345.1]), paint([-331.3, -354.2], [-328.2, -349.6]), paint([-331.3, -345.1], [-328.2, -349.6]),
  ...[-354.15, -352.95, -351.7, -347.4, -346.1].map((w) => paint([-308.3, w], [-309.9, w])), ...[-352.9, -351.9, -348.4, -347.3].map((w) => paint([-331.3, w], [-330.1, w])), ...[-367.4, -366.2].map((w) => paint([-331.2, w], [w === -367.4 ? -328.7 : -329.6, w])),
  ...[-319.7, -323.1, -326.9, -330.3].map((u) => paint([u - 0.3, -377.3], [u + 2.4, -373.9])), paint([-314.9, -377.3], [-313.7, -375.7]),
  // Arrows, two manholes, an old patch.
  ...([[-330.9, -356.9, 1, 0], [-309.3, -342.2, 1, 0], [-330.9, -341.7, 1, 0], [-305.3, -365.7, 0, 1], [-333.3, -368.1, 0, 1]] as const).flatMap(([u, w, du, dw]) => [paint([u - du * 0.5, w - dw * 0.5], [u + du * 0.1, w + dw * 0.1], 0.2), paved([[u + du * 0.55, w + dw * 0.55], [u + du * 0.1 - dw * 0.3, w + dw * 0.1 - du * 0.3], [u + du * 0.1 + dw * 0.3, w + dw * 0.1 + du * 0.3]], "white")]),
  paved(rect(-323.8, -323.1, -372.5, -371.6), "loewsDeck"), paved(rect(-306.4, -305.6, -358.4, -357.5), "loewsDeck"), paved([[-315.8, -375.4], [-315.6, -372.6], [-317, -371.9], [-318.3, -373.2], [-317.8, -376]], "deckWorn"),
];

// Red block planter with the white box sign, the A-board and signs, hydrant.
kerb([[-306.1, -397.4], [-302.9, -397.4], [-302.9, -392.2]], "garlandCoralDeep", 0.3, 0.3); ground(-303.6, -394.7, 0.09, 0.09, 1, "zerfossUnit"); ground(-303.6, -394.7, 0.42, 0.75, 0.5, "bakerWhite", 0.95);
for (const [u, w] of [[-303.7, -396], [-304.5, -396.4], [-303.6, -393.3]] as const) plants.push({ kind: "brownMound", u, w, h: 0.3, r: 0.4, seed: 1300 + plants.length });
ground(-300.4, -394, 0.08, 0.8, 1.15, "catDark"); signs.push({ u: -300.35, w: -394, y0: 2.15, width: 0.72, height: 0.5, text: "PUBLIC\nPARKING", bg: "#f2f3f7", fg: "#4b50c4", fontScale: 1.2 }, { u: -300.35, w: -394, y0: 1.6, width: 0.72, height: 0.55, text: "\u2190", bg: "#4b50c4", fg: "#ffffff", fontScale: 1.6 });
ground(-299.9, -380.5, 0.06, 0.06, 3.1, "zerfossUnit"); signs.push({ u: -299.85, w: -380.5, y0: 4.05, width: 0.5, height: 0.68, text: "NO\nPARKING\nTO CORNER", bg: "#f4f1ee", fg: "#b03a36", border: "#b03a36" });
tubes.push({ from: [-302.6, -400.5, 1], to: [-302.6, -400.5, 1.95], radius: 0.14, tone: "cupRed" }, { from: [-302.6, -400.5, 1.95], to: [-302.6, -400.5, 2.15], radius: 0.15, endRadius: 0.05, tone: "catYellow" });
// Iron fence on its kerb along the side street, with two small lot signs.
kerb([[-314, -397.55], [-306.2, -397.55]], "infinityStrip", 0.2); fences.push({ points: [[-314, -397.55], [-306.2, -397.55]], height: 1.25, pitch: 0.16, tone: "catDark" });
for (const u of [-312.6, -308.2]) { ground(u, -397.45, 0.5, 0.04, 0.75, "signBlue", 0.55); ground(u, -397.42, 0.26, 0.04, 0.26, "bakerWhite", 0.8); }
// Wheel stops, lamp with two heads, one lamp at the bungalow, blue arrow of the lot sign.
for (const u of [-305.55, -308.95, -312.4]) ground(u, -376.3, 1.85, 0.2, 0.15, "sportsplexCream", undefined, -25); ground(-309.3, -378.75, 1.85, 0.2, 0.15, "sportsplexCream");
pipe([[-321.2, -364.05, 1], [-321.2, -364.05, 9.8]], "zerfossUnit", 0.09); for (const s of [-1, 1]) { pipe([[-321.2, -364.05, 9.7], [-321.2 - s * 0.2, -364.05 + s * 0.9, 9.8]], "zerfossUnit", 0.04); part([-321.4 - s * 0.2, -321 - s * 0.2], [-364.05 + s * 1.15 - 0.35, -364.05 + s * 1.15 + 0.35], 9.72, 9.88, "bakerWhite"); }
pipe([[-323.2, -337.5, 1], [-323.2, -337.5, 8.6]], "zerfossUnit", 0.08); part([-323.3, -322.9], [-338.9, -338.2], 8.5, 8.65, "bakerWhite"); pipe([[-323.2, -337.5, 8.5], [-323.1, -338.4, 8.6]], "zerfossUnit", 0.04);
ground(-303.5, -377.5, 0.07, 0.07, 2.2, "zerfossUnit"); for (const rise of [0.95, 1.6]) ground(-303.45, -377.5, 0.04, 0.6, 0.45, "bakerWhite", rise); ground(-309.8, -377.5, 0.05, 0.05, 1.7, "zerfossUnit"); ground(-309.75, -377.5, 0.04, 0.35, 0.65, "sportsplexRed", 1.05);
// Chain-link along both streets and the lane, broken at the drives; low white wall by the bungalow.
chain([[-303.5, -377.6], [-303.5, -365.2]]); chain([[-303.5, -358.2], [-303.5, -337.3], [-312, -337.3]]); chain([[-331.6, -377.75], [-336.45, -377.75], [-336.45, -352.7]]);
kerb([[-336.45, -377.7], [-336.45, -352.7]], "infinityStrip"); kerb([[-336.5, -346.8], [-336.5, -337.3], [-331.8, -337.3]], "bakerWhite", 0.55, 0.2); chain([[-336.5, -346.8], [-336.5, -337.4]], 1.45);
// Behind the house: white cabinet, eight condensers, teal bin.
part([-333.45, -332.85], [-398.7, -397.3], -0.3, 1.25, "bakerWhite"); for (const [u, w] of [[-332.6, -395.7], [-332.4, -394.4], [-332.5, -393.1], [-333.4, -394.5], [-333.4, -393.1], [-334, -395.6], [-334.4, -394.4], [-334.35, -393.1]] as const) condenser(u, w, 0.15);
dumpster(-337.75, -397.4, 25, "medTeal", "stripBlue"); chain([[-331.7, -399.6], [-335.6, -399.6]], 1.1);

export const ELLISTON_HOUSE: Massing = {
  grid: 58.1, baseH: 0, volumes, ramps, fences, stairs, signs, featureWindows, plants, pavements, ...parts(),
  doors: [{ u: GABLE.at, w: DOOR, y: FLOOR, width: 1, height: 2, visual: false }],
};
