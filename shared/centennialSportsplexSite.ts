import type { FittedBeam, Fence, FittedSign, GardenPlant, Pavement, PavementTone, Ramp, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { closed, rect, run } from "./caterpillarPlaza";
import { arc, box, clockwise, inset, type Plan } from "./wallBands";

// Lots, drives, yards and the entrance lawn round the Centennial Sportsplex, grid 76.9, read off the 2026 aerial. Slabs and posts stand on the terrain.
type Point = readonly [number, number];
type Span = [number, number];

/** Asphalt of the west lot, the drop-off and the north lot in one piece, from the 25th Avenue entry round to the far end. */
const LOTS: Plan = [
  [-627.5, -378], [-620.8, -378.7], [-602.5, -385.3], [-593.4, -387.8], [-594.8, -390.5], [-592, -394.6], [-523.5, -394.6], [-522, -390.4], [-517.6, -389.4], [-516.2, -390], [-512.4, -393.2], [-508.7, -397.9],
  [-503.5, -403.1], [-499.3, -405.4], [-494.1, -406.4], [-489.4, -406.6], [-485.2, -409], [-476.5, -409], [-473.5, -410.6], [-470.9, -413.4], [-467.2, -418.9], [-461.2, -424.7], [-456, -427.8], [-451.9, -429], [-448, -429.3],
  [-448.4, -432.3], [-449.8, -433.4], [-449.4, -436.6], [-401, -436.2], [-399.3, -433], [-397.6, -430.8], [-395.3, -431.5], [-395.3, -437], [-394.5, -448.2], [-394.1, -454], [-392.2, -458], [-387.2, -461.4], [-342, -461.4], [-338.4, -450.1],
  [-335, -445.4], [-335.7, -430], [-336.9, -413.5], [-340.9, -406], [-341, -400.1], [-452.5, -400.1], [-453.9, -404.9], [-457.7, -405.6], [-463, -404.2], [-469.3, -402.2], [-474.4, -400.7], [-480, -400.3], [-490.8, -399.3], [-494.6, -398.4],
  [-498.4, -397.2], [-502.6, -393.7], [-505.4, -390], [-506.6, -385.3], [-506.9, -373.1], [-507.7, -369.3], [-509.1, -367], [-511, -365.6], [-513.8, -364.6], [-518, -364.6], [-519.5, -362.5], [-519.5, -358.9], [-588, -358.9],
  [-590.3, -364.4], [-595, -364.6], [-600.7, -366.5], [-608.6, -369.3], [-615.7, -369.7], [-620.4, -367], [-626, -365],
];
/** Road at the far end of the lots, down to the street. */
const FAR_ROAD: Plan = [
  [-342.4, -462], [-338, -450], [-334.6, -445.4], [-335.3, -430], [-336.5, -413.5], [-340.5, -406], [-334.6, -405.2], [-331.9, -403.3], [-327.2, -391.2], [-328.1, -388.8], [-330.9, -388.2], [-325.7, -382.5], [-322.7, -381.4],
  [-320.8, -372.9], [-322, -370.6], [-324.1, -370.1], [-324.3, -358.5], [-325.6, -348.1], [-320.9, -347.7], [-316.1, -346], [-311.6, -337.8], [-311.4, -331.3], [-305.9, -327.5], [-300.9, -329], [-302.6, -345.5], [-296.6, -347.9], [-306.6, -379],
  [-317.4, -409.8], [-323.4, -408], [-329.6, -415.7], [-329.6, -418.6], [-325.4, -419.9], [-320.4, -432.9], [-324, -437], [-329, -462],
];
const FENCED: Plan = [
  [-365.6, -394.6], [-363.7, -388.7], [-384.4, -388.5], [-384.4, -380.6], [-377.4, -380.3], [-375.4, -378.7], [-374, -371.2], [-371.6, -367.9], [-368.4, -365.6], [-365, -364.6], [-363.2, -358.6], [-326, -358.5], [-327.1, -361.4],
  [-327.1, -364], [-325.5, -366], [-325.5, -375], [-329.1, -376.1], [-334.5, -375.4], [-330.2, -382.8], [-332.2, -388.2], [-337.8, -388.8], [-340.1, -394.2],
];
const SERVICE: Plan = [[-324.6, -358], [-325.5, -348.3], [-352, -349.1], [-399.6, -349.1], [-399.6, -358.3], [-380, -358.3]];
const YARD: Plan = [[-399.6, -359.7], [-399.6, -332.4], [-408.6, -332.4], [-408.6, -344], [-408, -344.2], [-408, -353.7], [-409, -353.7], [-409, -359.7]];

/** Openings under the wind screen, where the fenced lot meets the road. */
const GAPS: Plan[] = [[[-332.4, -389], [-327.4, -388.6], [-325.2, -383.2], [-330.6, -380.4]], [[-326, -370], [-319.6, -370], [-321.6, -362], [-327.6, -363.4]], [[-334.8, -375.8], [-325.1, -376.2], [-325.1, -373.4], [-334.2, -373.6]]];
/** Lawn over leftovers of the mapped drives, and the marked field south of the west hall. */
const GRASS: Plan[] = [[[-588, -358.9], [-523.6, -358.9], [-523.6, -357.8], [-588, -357.8]], [[-519.5, -362.2], [-515.4, -363], [-515.4, -357.2], [-523.6, -357.2], [-523.6, -358.7], [-519.5, -358.7]], [[-582.6, -278], [-535.4, -290.9], [-528.4, -266.3], [-575.5, -252.9]]];

/** Raised lawns in the asphalt, each with a kerb. */
const ISLANDS: Plan[] = [
  [[-586, -382.3], [-591.7, -382.2], [-595.5, -380.6], [-597.1, -377.3], [-596, -373.1], [-593.2, -371], [-591.3, -370.6], [-589.6, -372.4], [-586, -377]],
  [[-518.1, -382.2], [-517.8, -380.2], [-523.9, -371.7], [-525.7, -370.8], [-527.3, -371.7], [-526.3, -374], [-522.8, -379], [-520.4, -381.9]],
  [[-441.9, -423.2], [-445.7, -423], [-447.9, -420.1], [-450, -415.6], [-450.8, -412.7], [-448.6, -412.3], [-446.5, -412.5], [-445.7, -414.3], [-442.8, -418]],
  [[-384.8, -423.6], [-388.3, -423.4], [-388.5, -413.3], [-387.3, -412.9], [-384.4, -413.6]], [[-396, -423.4], [-396.4, -412.8], [-400.7, -412.6], [-400.5, -414.5], [-397.4, -421.5]],
  [[-385.6, -437.2], [-388.3, -440.2], [-389.8, -443.3], [-390.6, -436], [-391, -431], [-389, -429.8], [-387.9, -431.3], [-388, -436.2]],
  [[-382.9, -460.4], [-387.5, -455.7], [-388, -452.5], [-385.6, -448.8], [-383.2, -448.2], [-381.5, -451], [-379.5, -457], [-379.8, -460.4]],
  [[-341, -443.2], [-337.8, -441.8], [-336.8, -439], [-336.9, -431.6], [-338.3, -431.3], [-341.2, -435.2], [-343.3, -437.3]], [[-338, -424.1], [-336.7, -423.1], [-337.2, -413.6], [-339.9, -413.2], [-339.6, -418.7]],
];
/** Concrete walks of the entrance lawn and round the yards. */
const WALKS: Plan[] = [
  [[-486.2, -400], [-486.2, -376], [-483.6, -364.4], [-483.6, -359.4], [-508.2, -359.4], [-508.4, -357.8], [-512, -358.6], [-513.4, -360], [-513.4, -364.4], [-510.8, -365.3], [-508.8, -366.7], [-506.6, -366.8], [-505.6, -364.5], [-490.7, -364.5], [-490.7, -378.7], [-490.6, -399]],
  [[-508.8, -366.7], [-507.4, -369], [-506.6, -373], [-506.6, -378.7], [-490.7, -378.7], [-490.7, -374.7], [-505, -374.7], [-505, -370], [-506.6, -366.8]],
  [[-363.2, -361.3], [-365.5, -361.3], [-369.5, -364.4], [-375, -365.1], [-378, -365], [-378, -368.5], [-377.4, -369], [-377.4, -380.3], [-375.4, -378.7], [-374, -371.2], [-371.6, -367.9], [-368.4, -365.6], [-365, -364.6]],
  [[-588, -396.2], [-594.8, -394.8], [-594.8, -390.5], [-592, -394.6], [-523.5, -394.6], [-522, -390.4], [-517.6, -389.4], [-516.2, -390], [-512.4, -393.2], [-508.7, -397.9], [-510.2, -399], [-514.4, -394.6], [-517.4, -391.9], [-520.4, -391.8], [-522.6, -396.2]],
  [[-448, -429.3], [-446.5, -431], [-446.8, -434.4], [-449.4, -434], [-452, -430.6], [-458, -428.6], [-464, -424.2], [-463, -423], [-456, -427.8], [-451.9, -429]],
  [[-420, -399.9], [-424, -399.9], [-424, -394.5], [-420, -394.5]], [[-453.9, -404.9], [-458.2, -404.4], [-457.4, -400.3], [-452.5, -400.1]],
  [[-493, -295], [-481.6, -295], [-485, -290.5], [-485, -280.6], [-490.1, -279.7], [-490.1, -290.9]],
  // Drive, ramp walk and apron on the 25th Avenue side.
  [[-586, -343.5], [-586, -306.2], [-589.6, -306.2], [-589.6, -333.8], [-592, -335], [-608.3, -335], [-613.4, -332.6], [-615.4, -339.4], [-608.3, -339], [-594, -339], [-591.3, -341.2], [-591.3, -358.2], [-590.1, -358.2], [-590.1, -348.6], [-587.4, -348.6], [-587.4, -343.5]],
  [[-589.4, -309.4], [-606, -309.1], [-606.6, -306.4], [-589.4, -306.2]], [[-562, -292.8], [-562, -289.4], [-552.4, -289.4], [-552.4, -292.8]], [[-529.4, -292.8], [-529.4, -289.6], [-519.9, -289.6], [-519.9, -292.8]],
];

const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });
const line = (a: Point, b: Point, wide = 0.18, tone: PavementTone = "white"): Pavement => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * wide / 2, -(b[0] - a[0]) / l * wide / 2] as const;
  return paved([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], tone);
};
/** Slanted stall lines every pitch metres. slant is how far u runs over the depth of the row. */
const stalls = (u: Span, w: Span, slant: number, pitch = 3.1): Pavement[] => Array.from({ length: Math.floor((u[1] - u[0]) / pitch) + 1 }, (_, i) => line([u[0] + i * pitch, w[0]], [u[0] + i * pitch + slant, w[1]]));
const kerb = (path: Plan, tone: SlabTone = "limestone", step = 5): Slab[] => run(path, 0.18, { onGround: true, h: 0.16, tone }, step);

export function sportsplexSite() {
  const slabs: Slab[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [], fences: Fence[] = [], volumes: Volume[] = [], ramps: Ramp[] = [];
  const ground = (u: Span, w: Span, h: number, tone: SlabTone, rise?: number, turn?: number): void => { slabs.push({ u, w, onGround: true, h, tone, ...(rise !== undefined && { rise }), ...(turn !== undefined && { turn }) }); };
  // Everything flat goes to the ground layer, markings too: seen from high up that layer hides whatever lies on it. The smaller piece shows.
  const pavements: Pavement[] = [
    ...[LOTS, FAR_ROAD, FENCED, SERVICE, ...GAPS].map((p) => paved(p, "sportsplexAsphalt")), ...GRASS.map((p) => paved(p, "sportsplexGrass")), ...ISLANDS.flatMap((p) => [paved(inset(p, -0.12), "commonsWalk"), paved(p, "sportsplexGrass")]),
    paved(YARD, "paving"), ...WALKS.map((p) => paved(p, "paving")), paved([[-347, -349], [-347, -340.5], [-357, -340.5], [-357, -349]], "paving"), // the last one is the dumpster pad
    paved([[-483.3, -408.8], [-483.3, -400], [-490.6, -399.4], [-490.6, -406.4], [-485.2, -408.8]], "paving"), // raised crossing
    // Field: ten chalked lanes side by side, each cut by three lines (Google Earth SW). Nine show, the far end lies behind the street wires.
    ...Array.from({ length: 10 }, (_, i) => i).flatMap((i) => { const at = (along: number, down: number): Point => [-530.2 - i * 4.4 - along * 0.965 + down * 0.207, -284.6 + i * 1.44 + along * 0.262 + down * 0.978]; const chalk = (a: Point, b: Point): Pavement => line(a, b, 0.1, "sportsplexChalk"); return [chalk(at(0, 0), at(0, 18.5)), chalk(at(3.5, 0), at(3.5, 18.5)), ...[0, 3.1, 9.2, 15.4, 18.5].map((d) => chalk(at(0, d), at(3.5, d)))]; }),
    // West lot: outer row, two middle rows nose to nose, row by the building.
    ...stalls([-594.5, -530], [-394.4, -389.2], 3.8), ...stalls([-582, -524], [-382, -376.7], -4.1), ...stalls([-579, -528], [-376.5, -371.2], -4.1), line([-586, -376.6], [-525, -376.6]), ...stalls([-590, -527], [-364, -359.1], 3.5),
    // North lot, the near and the far block.
    ...stalls([-435, -402], [-435.8, -430.8], 3.7), ...stalls([-438, -399], [-423.4, -418], -4.1), ...stalls([-440, -400], [-417.8, -412.4], -4.1), line([-442, -417.9], [-400, -417.9]), ...stalls([-452, -346], [-405.4, -400.3], 3.8),
    ...stalls([-381, -341], [-423.4, -418], -4.1), ...stalls([-381, -341], [-417.8, -412.4], -4.1), line([-385, -417.9], [-340, -417.9]), ...stalls([-386, -347], [-442.4, -437.4], 3.7), ...stalls([-387, -347], [-436.6, -431.6], 3.7), ...stalls([-378, -346], [-454.2, -449], -3.5),
    // Fenced lot: half a basketball court and faded stalls.
    line([-352, -376.9], [-368, -376.9], 0.1), ...arc(-361, -376.9, 7, 95, 265, 14).slice(1).map((p, i) => line(arc(-361, -376.9, 7, 95, 265, 14)[i]!, p, 0.1)), ...stalls([-352, -341], [-394, -389], 0, 2.7), ...stalls([-352, -330], [-366, -361], 0, 2.7),
    // Crossing bars, humps, arrows.
    ...Array.from({ length: 6 }, (_, i) => paved(rect(-489.7, -487.3, -406.5 + i * 1.12, -405.9 + i * 1.12), "white")), paved(rect(-592.1, -591.6, -370, -365), "catDark"), paved(rect(-396.9, -396.5, -429.7, -424.5), "catDark"), paved(rect(-447.9, -447.4, -428, -425.4), "catDark"),
  ];
  // Accessible stalls: blue squares, white hatching.
  const accessible = (u: number, w: number): void => { pavements.push(paved(rect(u - 0.75, u + 0.75, w - 0.75, w + 0.75), "signBlue"), line([u - 0.4, w - 0.2], [u + 0.45, w - 0.2], 0.16), line([u - 0.4, w - 0.2], [u - 0.4, w + 0.4], 0.16)); };
  for (const [u, w] of [[-433.2, -431.8], [-440, -431.6], [-445, -431.6], [-520.8, -360.9], [-529, -360.6], [-524.8, -390.6], [-528.6, -390.4], [-363.6, -386], [-365.4, -383], [-364, -372.6]] as const) accessible(u, w);
  for (let i = 0; i < 5; i++) pavements.push(line([-438.6 + i * 0.9, -435.4], [-436.4 + i * 0.9, -431.2]), line([-527.4 + i * 1.1, -363.6], [-524.6 + i * 1.1, -359.4]));
  // Loading zone: yellow line and hatching along the kerb of the lawn.
  const zone: Plan = [[-505, -390.4], [-506.9, -385], [-507.2, -373], [-508, -369.5], [-509.4, -367.3]];
  zone.slice(1).forEach((b, i) => {
    const a = zone[i]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    pavements.push(line([a[0] + n[0] * 1.7, a[1] + n[1] * 1.7], [b[0] + n[0] * 1.7, b[1] + n[1] * 1.7], 0.14, "catYellow"));
    for (let d = 0.6; d < len; d += 1.3) { const u = a[0] + (b[0] - a[0]) * d / len, w = a[1] + (b[1] - a[1]) * d / len; pavements.push(line([u + n[0] * 0.2, w + n[1] * 0.2], [u + n[0] * 1.7 + (b[0] - a[0]) / len * 0.8, w + n[1] * 1.7 + (b[1] - a[1]) / len * 0.8], 0.14, "catYellow")); }
  });

  // Kerbs. The drop-off and the crossing have theirs painted yellow.
  for (const island of ISLANDS) slabs.push(...kerb(closed(island)));
  slabs.push(...kerb(LOTS.slice(1, 6)), ...kerb(LOTS.slice(6, 9), "catYellow"), ...kerb(LOTS.slice(8, 25), "catYellow"), ...kerb([[-446.8, -436.2], [-401, -436.2], [-399.3, -433], [-397.6, -430.8], [-395.3, -431.5], [-395.3, -437], [-394.5, -448.2], [-394.1, -454], [-392.2, -458], [-387.2, -461.4]]),
    ...kerb([[-341, -400.1], [-452.5, -400.1]], "limestone", 7), ...kerb([[-457.7, -405.6], [-463, -404.2], [-469.3, -402.2], [-474.4, -400.7], [-483.3, -400.1]]), ...kerb([[-490.8, -399.3], [-494.6, -398.4], [-498.4, -397.2], [-502.6, -393.7], [-505.4, -390]]), ...kerb([[-505.4, -390], [-506.6, -385.3], [-506.9, -373.1], [-507.7, -369.3], [-509.1, -367]], "catYellow"),
    ...kerb([[-511, -365.6], [-513.8, -364.6], [-518, -364.6], [-519.5, -362.5]], "catYellow"), ...kerb([[-519.5, -362.5], [-519.5, -358.9], [-588, -358.9], [-590.3, -364.4], [-595, -364.6], [-600.7, -366.5], [-608.6, -369.3], [-615.7, -369.7], [-620.4, -367]], "limestone", 6),
    ...kerb([[-343.5, -437], [-385.6, -437]], "limestone", 7), ...kerb(FENCED.slice(5, 11)), ...kerb([[-335, -375.6], [-330.2, -382.8], [-332.2, -388.2], [-337.8, -388.8], [-340.1, -394.2]]), ...kerb([[-326, -358.6], [-383, -358.6]], "limestone", 7),
    ...kerb([[-340.9, -406], [-334.6, -405.2], [-331.9, -403.3], [-327.2, -391.2], [-328.1, -388.8], [-330.9, -388.2]]), ...kerb([[-325.7, -382.5], [-322.7, -381.4], [-320.8, -372.9], [-322, -370.6], [-324.1, -370.1]]), ...kerb([[-325.6, -348.1], [-320.9, -347.7], [-316.1, -346], [-311.6, -337.8], [-311.4, -331.3]]));
  // Low walls of the drive and of the ramp walk from 25th.
  slabs.push(...run([[-592, -334.6], [-609, -334.6]], 0.3, { onGround: true, h: 0.4, tone: "libraryAggregate" }, 5), ...run([[-594, -339.3], [-608, -339.3]], 0.25, { onGround: true, h: 0.18, tone: "limestone" }, 5));
  for (const w of [-309.6, -306]) slabs.push(...run([[-587, w], [-605, w]], 0.35, { onGround: true, h: w < -308 ? 0.8 : 0.4, tone: "libraryAggregate" }, 4));
  fences.push({ points: [[-588.2, -309.4], [-590.6, -309.4]], height: 1.05, pitch: 0.4, tone: "bakerMetal" }); beams.push({ from: [-588.1, -309.4, 2.55], to: [-590.7, -309.4, 2.55], width: 0.12, depth: 0.08, tone: "sportsplexRed" });

  // Containers: ribbed boxes with a frame.
  const container = (u: Span, w: Span, y0: number, h: number, tone: SlabTone, roof: SlabTone = tone): void => {
    slabs.push({ u, w, y0, h, tone }, { u: [u[0] - 0.04, u[1] + 0.04], w: [w[0] - 0.04, w[1] + 0.04], y0: y0 + h - 0.12, h: 0.16, tone: roof }, { u: [u[0] - 0.03, u[1] + 0.03], w: [w[0] - 0.03, w[1] + 0.03], y0, h: 0.14, tone: "zerfossUnit" });
    const n = Math.floor((w[1] - w[0]) / 0.75);
    for (let i = 1; i < n; i++) for (const side of [u[0] - 0.03, u[1]]) slabs.push({ u: [side, side + 0.03], w: [w[0] + i * 0.75 - 0.12, w[0] + i * 0.75 + 0.12], y0: y0 + 0.14, h: h - 0.3, tone: tone === "catScreen" ? "bakerMetal" : tone === "umbrellaGreen" ? "stripGreen" : "limestone" });
  };
  container([-589.3, -586.9], [-332.8, -326.9], 1.65, 2.55, "bakerWhite"); container([-589.3, -586.9], [-319.6, -313.4], 1.65, 2.5, "homewoodCream");
  slabs.push({ u: [-589.38, -589.3], w: [-330.4, -329], y0: 1.75, h: 2.1, tone: "zerfossUnit" }, { u: [-588.6, -587.8], w: [-328.6, -327.8], y0: 4.2, h: 0.65, tone: "homewoodCream" });
  container([-403.2, -400.8], [-331.1, -325.1], 4.6, 2.6, "catScreen", "bakerMetal"); container([-406.4, -404], [-331.1, -325.1], 4.4, 2.6, "umbrellaGreen", "stripGreen"); container([-406.4, -404], [-322.6, -316.6], 4.6, 2.6, "catScreen", "bakerMetal");
  container([-550.3, -544.3], [-295.5, -293], 1.6, 2.5, "catScreen", "bakerMetal");
  ground([-532.4, -531.2], [-295.8, -294.8], 0.7, "bakerMetal"); ground([-534.4, -533.2], [-295.8, -294.8], 0.5, "zerfossUnit"); ground([-456.8, -454.6], [-289.6, -286], 0.3, "homewoodCream");

  // Loading yard: retaining wall with a rail, grey shed, bins.
  slabs.push({ u: [-399.8, -399.4], w: [-349.2, -332.2], y0: 0, h: 4.3, tone: "towerConcrete" }, { u: [-401.2, -399.4], w: [-332.4, -332], y0: 0, h: 4.8, tone: "towerConcrete" });
  fences.push({ points: [[-399.6, -349], [-399.6, -332.3]], y: 4.3, height: 1.1, pitch: 3, tone: "zerfossUnit" });
  volumes.push(box([-408.5, -401.1], [-337.4, -332.4], 4.9, { solidWall: "medSilver", roofColor: "catPodiumRoof" }));
  slabs.push({ u: [-406, -403.8], w: [-341, -338.6], y0: 1.3, h: 1.6, tone: "catDark" }, { u: [-402.8, -400.6], w: [-346.6, -344.6], y0: 1.4, h: 1.2, tone: "zerfossUnit" }, { u: [-407.4, -406], w: [-356.6, -354.8], y0: 1.3, h: 1.4, tone: "bakerMetal" });
  // Dark wind screen round the fenced lot, chain fence along the service drive with its gate.
  slabs.push(...run([[-384, -394.8], [-332.3, -394.8], [-328.7, -376.7], [-324.6, -376.4], [-324.8, -358.4], [-379, -358.9]], 0.08, { onGround: true, h: 2.3, tone: "catDark" }, 5));
  // Posts and a top rail only: the wire of the mesh breaks up into dots from the air.
  const chain = (path: Plan, h: number): void => {
    slabs.push(...run(path, 0.12, { onGround: true, rise: h - 0.12, h: 0.12, tone: "zerfossUnit" }, 3));
    path.slice(1).forEach((b, i) => { const a = path[i]!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k <= n; k++) { const u = a[0] + (b[0] - a[0]) * k / n, w = a[1] + (b[1] - a[1]) * k / n; ground([u - 0.07, u + 0.07], [w - 0.07, w + 0.07], h, "zerfossUnit"); } });
  };
  chain([[-399.4, -349.1], [-376, -349], [-352, -348.9]], 1.9); chain([[-345.3, -345.6], [-337, -347], [-325.4, -348.2]], 1.9); chain([[-352, -348.9], [-358.3, -345.4], [-351.7, -337.4], [-345.3, -345.6]], 1.7);
  for (const [u, w] of [[-351.2, -343.2], [-353.4, -345.6], [-352, -340.2], [-354.8, -342.6]] as const) { ground([u - 0.9, u + 0.9], [w - 1.2, w + 1.2], 1.5, "catDark", undefined, -40); ground([u - 0.95, u + 0.95], [w - 1.25, w + 1.25], 0.08, "stadiumCharcoal", 1.5, -40); }

  // Trailer in two halves with its doors, stoops and skirt, the caged steps and a unit in a pen.
  for (const w of [[-381.7, -375.5], [-375.4, -369.2]] as Span[]) {
    volumes.push(box([-382.4, -377.6], w, 5.5, { y0: 2.6, solidWall: "medSilver", roofColor: "sportsplexRoof" }));
    slabs.push({ u: [-382.2, -377.8], w: [w[0] + 0.1, w[1] - 0.1], y0: 1, h: 1.7, tone: "zerfossUnit" }, { u: [-377.6, -377.54], w: [w[1] - 1.9, w[1] - 0.95], y0: 2.8, h: 2.1, tone: "catScreen" }, { u: [-377.6, -377.53], w: [w[0] + 1.2, w[0] + 2.1], y0: 3.6, h: 1.1, tone: "stadiumCharcoal" }, { u: [-377.6, -377.53], w: [w[0] + 3, w[0] + 3.7], y0: 3.6, h: 1.1, tone: "stadiumCharcoal" });
    for (let i = 0; i < 3; i++) slabs.push({ u: [-377.6, -376.2 - i * 0.35 + 0.35], w: [w[1] - 2.2, w[1] - 0.7], y0: 1.4, h: 0.5 + i * 0.3, tone: "homewoodCream" });
    fences.push({ points: [[-377.5, w[1] - 0.7], [-376.3, w[1] - 0.7]], y: [2.6, 2], height: 0.95, pitch: 0.4, tone: "bakerWhite" });
  }
  for (let i = 0; i < 5; i++) slabs.push({ u: [-384.2, -379.6 + i * 0.35], w: [-367.9, -365], y0: 1.5, h: 1.6 - i * 0.24, tone: "towerConcrete" });
  for (const w of [-368, -364.9]) { slabs.push({ u: [-384.2, -377.8], w: [w - 0.12, w + 0.12], y0: 1.4, h: 1.9, tone: "homewoodCream" }); fences.push({ points: [[-384, w], [-378, w]], y: 3.3, height: 0.95, pitch: 0.4, tone: "bakerMetal" }); }
  ground([-380.4, -378.6], [-361.3, -360], 1.3, "zerfossUnit"); chain([[-377.8, -358.9], [-377.8, -362], [-383.6, -362]], 1.8);
  for (const [u, w] of [[-392.4, -359], [-394.8, -359.1], [-397.6, -359], [-404.4, -358.9]] as const) ground([u - 0.5, u + 0.5], [w - 0.4, w + 0.4], 1.1, u < -404 ? "umbrellaGreen" : "zerfossUnit");

  // Entrance lawn: shelter with a red roof on braced posts, picnic tables, benches, bikes, bin, round planter.
  for (const u of [-500, -497.8]) for (const w of [-382, -379.7]) { slabs.push({ u: [u - 0.09, u + 0.09], w: [w - 0.09, w + 0.09], y0: -0.3, h: 2.9, tone: "sportsplexBrick" }); beams.push({ from: [u, w, 1.5], to: [u + (u < -499 ? 0.8 : -0.8), w, 2.55], width: 0.1, depth: 0.1, tone: "sportsplexBrick" }); }
  volumes.push(box([-500.6, -497.2], [-382.5, -379.2], 2.6, { y0: 2.45, roof: "gable", ridge: 1.15, ridgeAlong: "w", solidWall: "brick", roofColor: "terracotta", plainRoof: true }));
  /** Picnic table of weathered boards: top and two seats along w, a leg frame near each end. */
  const table = (u: number, w: number, turn = 0): void => {
    const a = turn * Math.PI / 180, part = (across: number, along: number, half: Span, h: number, tone: SlabTone, rise?: number): void => { const cu = u + across * Math.cos(a) - along * Math.sin(a), cw = w + across * Math.sin(a) + along * Math.cos(a); ground([cu - half[0], cu + half[0]], [cw - half[1], cw + half[1]], h, tone, rise, turn); };
    part(0, 0, [0.38, 0.95], 0.07, "homewoodWalk", 0.7); for (const x of [-0.7, 0.7]) part(x, 0, [0.14, 0.95], 0.06, "homewoodWalk", 0.42);
    for (const end of [-0.65, 0.65]) { part(0, end, [0.8, 0.04], 0.09, "libraryAggregate", 0.33); for (const x of [-0.42, 0.42]) part(x, end, [0.05, 0.04], 0.7, "libraryAggregate"); }
  };
  table(-499.4, -372.9); table(-495.5, -373); table(-496.4, -387.4, 30); table(-498.6, -390.8, 20); table(-482.4, -380.6); table(-498.9, -380.8, 90);
  for (const [u, w, turn] of [[-485.2, -376.4, 0], [-491.4, -376.2, 0], [-485.4, -370.8, 0], [-491.4, -371.2, 0]] as const) { ground([u - 0.22, u + 0.22], [w - 0.9, w + 0.9], 0.08, "umbrellaGreen", 0.4, turn); ground([u + (u > -488 ? 0.2 : -0.26), u + (u > -488 ? 0.26 : -0.2)], [w - 0.9, w + 0.9], 0.45, "umbrellaGreen", 0.45, turn); for (const s of [-0.8, 0.8]) ground([u - 0.22, u + 0.22], [w + s - 0.04, w + s + 0.04], 0.42, "umbrellaGreen"); }
  tubes.push({ from: [-488.3, -373.6, 0], to: [-488.3, -373.6, 0.75], radius: 0.95, tone: "limestone", mouth: "mulch" });
  for (let i = 0; i < 4; i++) { ground([-481.6 + i * 0.7, -481.55 + i * 0.7], [-363.4, -362.6], 0.05, "iron", 0.8); for (const w of [-363.4, -362.65]) ground([-481.6 + i * 0.7, -481.55 + i * 0.7], [w, w + 0.05], 0.8, "iron"); }
  for (const [u, w] of [[-480, -411.6], [-503.6, -406.8]] as const) for (let i = 0; i < 4; i++) { ground([u - 1.4 + i * 0.8, u - 1.35 + i * 0.8], [w - 0.45, w + 0.45], 0.05, "bakerMetal", 0.8); for (const s of [-0.45, 0.4]) ground([u - 1.4 + i * 0.8, u - 1.35 + i * 0.8], [w + s, w + s + 0.05], 0.8, "bakerMetal"); }
  ground([-501.2, -500.6], [-360.6, -360], 0.8, "bakerWhite"); ground([-501.25, -500.55], [-360.65, -359.95], 0.35, "sportsplexRed", 0.8);

  // Signs on posts: accessible stalls, the lot board and the street board.
  const post = (u: number, w: number, h: number): void => ground([u - 0.03, u + 0.03], [w - 0.03, w + 0.03], h, "zerfossUnit");
  for (const u of [-517.4, -523.5]) { post(u, -357.6, 2.3); ground([u - 0.18, u + 0.18], [-357.66, -357.63], 0.65, "signBlue", 1.5); }
  for (const w of [-374.4, -372.3]) ground([-594.36, -594.24], [w - 0.05, w + 0.05], 2.4, "zerfossUnit");
  ground([-594.42, -594.36], [-374.5, -372.2], 1.6, "white", 0.8); ground([-594.24, -594.18], [-374.5, -372.2], 1.6, "white", 0.8);
  for (const [u, w] of [[-613, -361.2], [-615.8, -360.2]] as const) ground([u - 0.07, u + 0.07], [w - 0.07, w + 0.07], 2.1, "bakerMetal");
  slabs.push({ u: [-616, -612.8], w: [-360.8, -360.6], turn: 18, onGround: true, rise: 0.7, h: 1.5, tone: "sportsplexTeal" });
  const signs: FittedSign[] = [
    { u: -508.3, w: -377.6, axis: "u", flip: true, tiltDeg: -90, y0: 0.14, width: 3.6, height: 0.6, text: "LOADING ZONE", bg: "transparent", fg: "#ffcf55" }, // lies on the asphalt
    { u: -594.44, w: -373.35, axis: "u", flip: true, y0: 2.6, width: 2.3, height: 0.55, text: "CENTENNIAL\nSPORTSPLEX", bg: "#b8242e", fg: "#ffffff" }, { u: -594.44, w: -373.35, axis: "u", flip: true, y0: 1.75, width: 2, height: 0.6, text: "PARKING FOR\nGUESTS ONLY", bg: "transparent", fg: "#b8242e" },
    { u: -594.16, w: -373.35, axis: "u", y0: 2.6, width: 2.3, height: 0.55, text: "CENTENNIAL\nSPORTSPLEX", bg: "#b8242e", fg: "#ffffff" },
  ];

  // Tall white light poles, a dome lamp on each.
  for (const [u, w, block] of [[-591.6, -376.25, true], [-537, -376.6, true], [-564.3, -376.6, true], [-447.2, -417.8, true], [-411.9, -417.9, true], [-380.4, -417.9, true], [-345.8, -417.9, true], [-380.8, -455.4, true], [-354.7, -377.2, false], [-511.3, -405.9, false], [-324.3, -362.1, false]] as const) {
    ground([u - 0.3, u + 0.3], [w - 0.3, w + 0.3], block ? 0.9 : 0.4, "limestone");
    tubes.push({ from: [u, w, -0.5], to: [u, w, 13.6], radius: 0.13, endRadius: 0.08, tone: "bakerWhite" }, { from: [u, w, 13.55], to: [u, w, 13.75], radius: 0.42, tone: "bakerMetal" }, { from: [u, w, 13.75], to: [u, w, 14.05], radius: 0.4, endRadius: 0.12, tone: "white" });
  }

  // Players' benches of the field.
  for (const [u, w] of [[-540.6, -284.6], [-549.9, -281.2]] as const) { ground([u - 2, u + 2], [w - 0.2, w + 0.2], 0.06, "bakerMetal", 0.42, -16); ground([u - 2, u + 2], [w + 0.2, w + 0.26], 0.35, "bakerMetal", 0.5, -16); for (const s of [-1.6, 1.6]) ground([u + s * 0.96 - 0.05, u + s * 0.96 + 0.05], [w - s * 0.276 - 0.18, w - s * 0.276 + 0.18], 0.44, "zerfossUnit"); }

  // Shrubs: the hedge by the steps, the round bush, planting at the porch and the crossing.
  const plants: GardenPlant[] = [];
  const bush = (u: number, w: number, r: number, h = r * 1.3): void => { plants.push({ kind: "evergreen", u, w, h, r, seed: 640 + plants.length }); };
  // The hedge and the big bush have a green core, so they stay when the leaves are not drawn.
  ground([-505.4, -494.4], [-361.1, -359.8], 1.35, "ivy"); tubes.push({ from: [-506.6, -366.4, 0.2], to: [-506.6, -366.4, 1.3], radius: 1.1, endRadius: 1.5, tone: "calhounOlive" }, { from: [-506.6, -366.4, 1.3], to: [-506.6, -366.4, 2.2], radius: 1.5, endRadius: 0.6, tone: "calhounOlive", mouth: "calhounOlive" });
  for (let u = -505; u < -494.5; u += 1.15) bush(u, -360.5, 0.95, 1.6);
  for (const [u, w, r] of [[-484.8, -358.6, 1], [-482.8, -358.5, 1.1], [-480.8, -358.2, 1], [-478.8, -357, 1.2], [-477, -356, 1.1], [-506.6, -366.4, 1.5], [-509.8, -357.2, 0.9], [-483, -411.8, 1.1], [-480.8, -412.6, 1], [-492.2, -409.8, 1.1], [-492.4, -412, 1.1]] as const) bush(u, w, r);
  return { slabs, tubes, beams, fences, volumes, ramps, pavements, signs, plants };
}
