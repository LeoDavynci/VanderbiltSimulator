import type { Boulder, Fence, FittedSign, GardenPlant, GroundPaint, Massing, Pavement, PavementTone, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { closed, rect, run } from "./caterpillarPlaza";
import { arc, clockwise, inset, planVolume, type Plan } from "./wallBands";

// Motor court, garage ramp, corner patio and street edge of Homewood Suites, grid 58, read off the 2026 aerial and the street pictures. Heights
// are above the building base; the court and West End lie about 2.7 m over it. Street trees are in CONFIG.trees.planted.

const HUB = [-342.4, -179.1] as const; // middle of the four planters
const COURT: Plan = [[-338.4, -161.6], [-338.2, -164], [-337, -166.3], [-334.8, -169.5], [-331.8, -171.6], [-330.2, -174], [-327.9, -178], [-327, -182], [-323, -184], [-322.6, -191], [-336.1, -200.2], [-341, -201.2], [-341.5, -193.8], [-346, -192.6], [-350, -190.7], [-353, -188], [-355.2, -184.5], [-356, -180], [-356.3, -166.7], [-353, -166.6], [-349.5, -165.9], [-347.4, -164.3], [-346.4, -161.6]];
const LONG_BED: Plan = [[-347.9, -161], [-347.9, -164.2], [-348.6, -165.4], [-359.4, -165.5], [-359.6, -164.6], [-363.4, -164.6], [-363.4, -162.9], [-373.6, -162.9], [-373.6, -165.2], [-377.6, -165.2], [-378.9, -164.4], [-379.1, -161]];
const RIGHT_BED: Plan = [[-334.4, -161.7], [-334.4, -166.4], [-336, -166.4], [-337.3, -164.8], [-337.5, -161.7]];
const HEDGE: Plan = [[-342.7, -197.1], [-342.7, -195.8], [-348.3, -194.5], [-348.7, -195.8]], TRIANGLE: Plan = [[-352, -198.1], [-352.1, -197.1], [-354.7, -194.6], [-356.9, -194.4], [-358.2, -197.2], [-357.9, -198.2]];
const SQUARE: Plan = [[-354.6, -190.2], [-356.3, -188.3], [-358.8, -190.5], [-357, -192.4]], WALL_BED: Plan = rect(-359, -357.6, -182.2, -178.7);
const PATIO: Plan = [[-303.3, -216.3], [-303.2, -221], [-306, -223.9], [-310.4, -227.8], [-311.4, -228.2], [-316, -227.3], [-320, -226.4]];
const PATIO_BED: Plan = [[-304.6, -223.2], [-306, -224.6], [-310.3, -228.3], [-310.8, -229.6], [-308.5, -229.4], [-305.6, -227.5], [-304.6, -225]];
const PITS: Plan = [[-312.3, -157.3], [-323, -157.3], [-333.3, -157.3], [-352.5, -157.3], [-362.8, -157.3], [-373.8, -157.3]];

const disc = ([u, w]: readonly [number, number], r: number, steps = 14): Plan => arc(u, w, r, 0, 360 - 360 / steps, steps - 1);
const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });
const low = (h: number, tone: SlabTone = "homewoodCream"): Omit<Slab, "u" | "w" | "turn"> => ({ onGround: true, h, tone });
const turned = (points: Plan, deg: number, [u, w]: readonly [number, number]): Plan => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return points.map(([a, b]) => [u + a * c - b * s, w + a * s + b * c]); };

export function homewoodSite() {
  const volumes: Volume[] = [], slabs: Slab[] = [], tubes: Tube[] = [], plants: GardenPlant[] = [], boulders: Boulder[] = [], groundPaint: GroundPaint[] = [];
  const pavements: Pavement[] = [
    // The whole block is concrete, a little past the kerbs so no lawn shows along the streets; smaller areas lie over it.
    paved([[-297.5, -230], [-297.5, -160], [-299, -156.5], [-302, -154.8], [-306, -154.4], [-390.3, -154.4], [-390.3, -219.7], [-311, -238.6], [-305, -239.7], [-301, -238], [-298.6, -234.5]], "paving"),
    paved(COURT, "homewoodCourt"),
    paved([[-359.9, -200], [-343.2, -203.4], [-342, -194], [-346.2, -192.8], [-350.2, -190.9], [-353.2, -188.2], [-355.4, -184.6], [-356.2, -180], [-356.5, -168.4], [-359.9, -168.4]], "homewoodWalk"),
    // Ramp and apron, the passage under the wing, the service yard.
    paved([[-386.3, -176], [-386.3, -161.6], [-379.3, -161.6], [-379.3, -164.4], [-377.4, -165.6], [-359.9, -165.6], [-359.9, -177.4], [-376.4, -177.4], [-377.4, -176]], "homewoodCourt"),
    paved([[-386.3, -195.4], [-383, -198.6], [-379.1, -198.6], [-379.1, -176.1], [-386.3, -176.1]], "homewoodWalk"),
    paved(rect(-386, -379.2, -191.9, -191.6), "catDark"), paved(rect(-386, -379.2, -178.9, -178.6), "catDark"),
    paved([[-380.5, -180.4], [-380.9, -180.4], [-380.9, -180.7], [-381.3, -180.7], [-380.7, -181.5], [-380.1, -180.7], [-380.5, -180.7]], "white"), paved([[-384.4, -181.4], [-384.8, -181.4], [-384.8, -180.9], [-385.2, -180.9], [-384.6, -180.1], [-384, -180.9], [-384.4, -180.9]], "white"),
    paved(LONG_BED, "mulch"), paved(RIGHT_BED, "mulch"), paved(PATIO_BED, "mulch"),
    paved([[-349, -161.2], [-349.2, -163.8], [-352.6, -163.4], [-355, -161.2]], "calhounOlive"), paved([[-360.2, -161.2], [-360.2, -162.2], [-376, -162.2], [-376, -161.2]], "calhounOlive"),
    paved(rect(-357.5, -356.9, -172.8, -167.7), "catDark"),
    ...PITS.flatMap(([u, w]) => [paved(rect(u - 1.5, u + 1.5, w - 0.9, w + 0.9), "mulch"), paved(rect(u - 1.4, u - 0.45, w - 0.8, w + 0.8), "calhounOlive"), paved(rect(u + 0.45, u + 1.4, w - 0.8, w + 0.8), "calhounOlive")]),
    ...[-225, -195.5, -181.5, -167].map((w) => paved(rect(-302.1, -300.7, w - 0.8, w + 0.8), "mulch")), ...[-191.5, -189.7].map((w) => paved(rect(-302.9, -301.7, w - 0.45, w + 0.45), "catDark")),
    ...[[-324.8, -230.2], [-336.6, -227.4], [-348.2, -224.7], [-360.4, -221.8], [-372, -219]].map(([u, w]) => paved(turned(rect(-1.5, 1.5, -0.8, 0.8), -13.3, [u!, w!]), "mulch")),
  ];
  // Painted stall: a frame and five slanted lines.
  const stripe = (a: [number, number], b: [number, number]): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * 0.07, -(b[0] - a[0]) / l * 0.07] as const; pavements.push(paved([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], "white")); };
  stripe([-350.6, -198.1], [-348.4, -193.1]); stripe([-353.2, -196.2], [-351.4, -192.2]);
  for (let i = 0; i <= 5; i++) stripe([-350.6 + i * 0.44, -198.1 + i], [-353.2 + i * 0.36, -196.2 + i * 0.8]);

  const plant = (kind: GardenPlant["kind"], u: number, w: number, h: number, r: number, y?: number): void => { plants.push({ kind, u, w, h, r, seed: 700 + plants.length, ...(y !== undefined && { y }) }); };
  /** Raised bed: soil in a stone wall with a rounded top edge. ground is the paving height round it. */
  const planter = (outline: Plan, ground: number, h: number): void => {
    const ring = clockwise(outline);
    volumes.push(planVolume(inset(ring, 0.12), ground + h - 0.12, { solidWall: "homewoodCream", roofColor: "mulch", floors: 1 }));
    slabs.push(...run(closed(inset(ring, 0.16)), 0.32, { y0: ground - 0.5, h: h + 0.5, tone: "homewoodCream" }));
    groundPaint.push({ points: ring, tone: "homewoodCream", layer: 0 }, { points: inset(ring, 0.35), tone: "calhounOlive", layer: 1 });
  };
  const PETAL: Plan = [[4.75, -1.65], [4.95, 0], [4.75, 1.65], [3.3, 1.85], [2.25, 1.15], [2.55, 0], [2.25, -1.15], [3.3, -1.85]];
  for (const deg of [0, 90, 180, 270]) {
    planter(turned(PETAL, deg, HUB), 2.62, 0.62);
    const [cu, cw] = turned([[3.75, 0]], deg, HUB)[0]!;
    slabs.push({ u: [cu - 0.75, cu + 0.75], w: [cw - 1.15, cw + 1.15], turn: deg, y0: 3, h: 0.2, tone: "calhounOlive" }); // low ground cover
    turned([[3.4, -1], [3.4, 0], [3.4, 1], [4.2, -0.6], [4.2, 0.6]], deg, HUB).forEach(([u, w], i) => plant(i === 1 ? "evergreen" : i > 2 ? "russetMound" : "juniper", u, w, i === 1 ? 0.65 : 0.4, 0.42, 0.5));
  }
  planter(HEDGE, 2.65, 0.45); planter(TRIANGLE, 2.75, 0.5); planter(WALL_BED, 2.45, 0.45);
  // The square bed has its soil as a slab, so a tree can stand in it.
  slabs.push(...run(closed(inset(SQUARE, 0.16)), 0.32, { y0: 2.15, h: 1, tone: "homewoodCream" }), { u: [-358.25, -355.15], w: [-191.5, -189.2], turn: 41.3, y0: 2.2, h: 0.85, tone: "mulch" });
  groundPaint.push({ points: clockwise(SQUARE), tone: "homewoodCream", layer: 0 }, { points: inset(SQUARE, 0.35), tone: "calhounOlive", layer: 1 });
  for (let i = 0; i < 4; i++) plant("evergreen", -343.4 - i * 1.5, -196.3 + i * 0.36, 2.5, 0.72, 0.35);
  for (const [u, w] of [[-353.4, -197.2], [-355, -196.8], [-356.6, -197.2], [-356.2, -196], [-355.6, -189.7], [-357.4, -190.9], [-358.3, -181.2], [-358.3, -179.7]] as const) plant("abelia", u, w, 0.7, 0.55, 0.4);

  // Silver sculpture on its block: a rounded body, a head, and a wheel of lights on a stem.
  slabs.push({ u: [HUB[0] - 0.7, HUB[0] + 0.7], w: [HUB[1] - 0.7, HUB[1] + 0.7], y0: 2.2, h: 1.6, tone: "homewoodCream" });
  const [hu, hw] = HUB, bar = (a: Tube["from"], b: Tube["to"], radius: number, endRadius = radius, tone: SlabTone = "bakerMetal"): void => { tubes.push({ from: a, to: b, radius, endRadius, tone }); };
  bar([hu, hw, 3.8], [hu, hw, 4.3], 0.3, 0.46); bar([hu, hw, 4.3], [hu, hw, 5], 0.46, 0.2); bar([hu - 0.25, hw + 0.1, 5.25], [hu + 0.4, hw + 0.25, 5.4], 0.24, 0.12, "white"); bar([hu, hw, 5], [hu, hw - 0.1, 7.4], 0.06, 0.03);
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; bar([hu, hw - 0.1, 7.4], [hu + Math.cos(a) * 0.95, hw - 0.1, 7.4 + Math.sin(a) * 0.95], 0.015, 0.05, i % 2 ? "bakerMetal" : "white"); }

  // Round planters and the small round seats.
  for (const [u, w, r, h] of [[-339, -197.9, 1.35, 0.65], [-325.8, -189.5, 1.35, 0.65], [-323.6, -183, 0.95, 0.5], [-358, -184.3, 1.1, 0.5], [-358.2, -163.3, 1.05, 0.6]] as const) {
    tubes.push({ from: [u, w, 2.2], to: [u, w, 2.7 + h], radius: r, tone: "homewoodCream", ...(r > 1.3 && { mouth: "mulch" as const }) });
    groundPaint.push({ points: clockwise(disc([u, w], r + 0.1)), tone: "homewoodCream", layer: 0 });
  }
  plant("evergreen", -339, -197.9, 2.9, 0.75, 0.6); plant("evergreen", -325.8, -189.5, 2.6, 0.7, 0.6); plant("juniper", -339.5, -197.4, 0.5, 0.5, 0.6);

  // Flagpole, accessible sign, benches and a board by the doors.
  bar([-346.3, -198.2, 2.4], [-346.3, -198.2, 12.4], 0.06, 0.035); slabs.push({ u: [-346.75, -346.35], w: [-198.22, -198.18], y0: 5, h: 1.5, tone: "cupRed" });
  const post = (u: number, w: number, h: number, half = 0.035, tone: SlabTone = "catDark"): void => { slabs.push({ u: [u - half, u + half], w: [w - half, w + half], onGround: true, h, tone }); };
  post(-351.2, -198.9, 2.1); slabs.push({ u: [-351.4, -351], w: [-198.86, -198.83], onGround: true, rise: 1.45, h: 0.6, tone: "signBlue" });
  for (const [u, w] of [[-325, -193.6], [-334.6, -200.1]] as const) slabs.push({ u: [u - 0.9, u + 0.9], w: [w - 0.25, w + 0.25], turn: 33.5, ...low(0.45, "catDark") }, { u: [u - 0.8, u + 0.8], w: [w - 0.35, w - 0.29], turn: 33.5, ...low(0.85, "catDark") });
  slabs.push({ u: [-344.6, -342.8], w: [-199.8, -199.3], turn: -13.3, onGround: true, rise: 0.32, h: 0.14, tone: "homewoodCream" }, { u: [-344, -343.4], w: [-199.7, -199.4], turn: -13.3, ...low(0.32) });
  slabs.push({ u: [-333.7, -333.3], w: [-196.6, -196.54], turn: 33.5, ...low(1.1, "white") });

  // Kerbs of the court and the beds, the walled yard by the low wing.
  slabs.push(...run(COURT.slice(12, 19), 0.16, low(0.13, "homewoodTrim"), 4), ...run(COURT.slice(18), 0.16, low(0.13, "homewoodTrim"), 4), ...run(COURT.slice(0, 5), 0.16, low(0.13, "homewoodTrim"), 4), ...run([[-359.6, -161], [-379.1, -161], [-378.9, -164.4], [-377.6, -165.2]], 0.18, low(0.15, "homewoodTrim"), 4));
  slabs.push(...run([[-322.6, -181.8], [-326.7, -181.8], [-326.7, -177.9]], 0.3, low(1.9)), ...run([[-323.2, -179.7], [-326.4, -179.7]], 0.12, low(1.1, "iron")));

  // Terrace on West End: stone piers with a cream rail between them.
  const TERRACE: Plan = [[-326.4, -162], [-328.9, -162], [-331.7, -162], [-334.4, -162], [-334.4, -166.6], [-332.2, -169.2]];
  const fences: Fence[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]].map(([a, b]) => ({ points: [TERRACE[a!]!, TERRACE[b!]!], height: 1.15, pitch: 0.16, tone: "homewoodTrim" as const }));
  for (const [u, w] of TERRACE) slabs.push({ u: [u - 0.3, u + 0.3], w: [w - 0.3, w + 0.3], ...low(1.25) }, { u: [u - 0.37, u + 0.37], w: [w - 0.37, w + 0.37], onGround: true, rise: 1.25, h: 0.12, tone: "homewoodTrim" });
  slabs.push(...run(TERRACE, 0.28, low(0.2), 3));

  // Beds on West End: box shrubs, low russet mounds, edging rocks.
  for (const [u, w] of [[-349.2, -162.6], [-350.9, -162.9], [-352.6, -162.8], [-354.4, -163], [-356.3, -162.8]] as const) plant("evergreen", u, w, 1.15, 0.95);
  for (const [u, w] of [[-348.7, -164.6], [-361, -163.4], [-362.4, -162.3], [-366, -161.9], [-370.2, -161.9], [-374.6, -163.6], [-376.2, -162.8], [-377.6, -163.9], [-335, -164.6], [-336.7, -162.6]] as const) plant("russetMound", u, w, 0.8, 0.75);
  for (const [u, w] of [[-335.4, -162.5], [-335, -165.7], [-364.4, -162.1], [-372.4, -162]] as const) plant("evergreen", u, w, 1.3, 0.8);
  const rocks: Plan = [...Array.from({ length: 8 }, (_, i): [number, number] => [-347.8 - 0.1 * (i % 2), -161.2 - i * 0.52]), ...Array.from({ length: 7 }, (_, i): [number, number] => [-337.5 + 0.2 * (i % 2), -161.8 - i * 0.55]), ...Array.from({ length: 9 }, (_, i): [number, number] => [-360.4 - i * 0.55, -161.5 - 0.35 * (i % 3)]), ...Array.from({ length: 8 }, (_, i): [number, number] => [-374.5 - 0.25 * (i % 2), -161.4 - i * 0.45])];
  rocks.forEach(([u, w], i) => boulders.push({ u, w, size: [0.6 + 0.1 * (i % 3), 0.32 + 0.06 * (i % 2), 0.45], turn: i * 47, kind: i % 3 ? "limestone" : "sandstone", seed: 300 + i }));
  for (const [u, w] of PITS) for (const d of [-0.95, 0.95]) plant("juniper", u + d, w, 0.4, 0.6);

  // Street furniture: two tall lamps, posts, the crossing marker, the round vent on 24th.
  for (const [u, w, y] of [[-355.6, -156.2, 2.6], [-311, -156.3, 3.1]] as const) { bar([u, w, y - 0.3], [u, w, y + 0.9], 0.26, 0.15, "catDark"); bar([u, w, y + 0.9], [u, w, y + 9.4], 0.13, 0.09, "catDark"); bar([u, w, y + 9.35], [u, w + 1.1, y + 9.5], 0.1, 0.14, "catDark"); }
  post(-328, -156.2, 1.1); post(-300.8, -197.6, 2.7, 0.035, "bakerMetal"); slabs.push({ u: [-301.05, -300.55], w: [-197.55, -197.52], onGround: true, rise: 1.5, h: 1.15, tone: "white" });
  slabs.push({ u: [-342.8, -342.3], w: [-158.2, -157.9], ...low(0.1, "catDark") }, { u: [-342.72, -342.38], w: [-158.08, -158.02], ...low(1.15, "homewoodLime") }, { u: [-342.66, -342.44], w: [-158.02, -158], onGround: true, rise: 0.65, h: 0.24, tone: "cupRed" });
  bar([-303.5, -196.5, 2], [-303.5, -196.5, 3.35], 0.9, 0.9, "homewoodTrim"); bar([-303.5, -196.5, 3.35], [-303.5, -196.5, 3.5], 1);
  for (let i = 0; i < 8; i++) if (i % 4) { const a = i * Math.PI / 4; slabs.push({ u: [-303.5 + Math.cos(a) * 0.9 - 0.04, -303.5 + Math.cos(a) * 0.9 + 0.04], w: [-196.5 + Math.sin(a) * 0.9 - 0.28, -196.5 + Math.sin(a) * 0.9 + 0.28], turn: i * 45, y0: 2.5, h: 0.6, tone: "catDark" }); }

  // Corner patio in a low wall with a rail, its gate side toward 24th, planting outside.
  slabs.push(...run(PATIO, 0.3, low(0.75), 3), ...run([[-303.3, -216.3], [-306.4, -216.2]], 0.25, low(0.9)), ...run([[-304.6, -207.8], [-304.4, -212.4]], 0.25, low(0.7)));
  fences.push({ points: PATIO.slice(0, 5), height: 1.45, pitch: 0.2, tone: "iron" }, { points: PATIO.slice(4), height: 1.35, pitch: 0.2, tone: "iron" });
  const patioTables: NonNullable<Massing["patioTables"]> = [[-304.8, -218.4], [-305.6, -221.4], [-308.4, -223], [-311, -225.8], [-307.5, -221]].map(([u, w]) => ({ u: u!, w: w!, y: 2.2, tone: "homewoodTrim" as const }));
  for (const [u, w] of [[-305.2, -224.6], [-306.3, -226.2], [-307.6, -226.9], [-308.6, -228.2], [-309.8, -228.9], [-307, -227.9]] as const) plant(u > -307.5 ? "russetMound" : "evergreen", u, w, 1.1, 0.85);
  for (const w of [-209, -210.8]) plant("russetMound", -305.6, w, 0.9, 0.7);

  // Garage ramp between its walls. The wall by the building stands to 4.3 with meters and a walk behind it.
  const stem = (u: [number, number], w: [number, number], y0: number, top: number, tone: SlabTone = "homewoodTrim"): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
  stem([-379.1, -378.75], [-198.8, -176], -1.6, 4.3, "homewoodCream"); stem([-383.1, -378.75], [-198.9, -198.55], -1.6, 4.2); stem([-378.8, -377.6], [-198.6, -176], -1.6, 2.6);
  for (let i = 0; i < 6; i++) stem([-378.35, -377.7], [-192.6 + i * 1.9, -191.2 + i * 1.9], 2.6, 4.1 + 0.3 * (i % 2), "zerfossUnit");
  slabs.push(...run([[-383, -198.7], [-386.4, -195.4]], 0.35, { y0: -1.6, h: 5.2, tone: "homewoodTrim" }));
  stem([-386.6, -386.25], [-195.4, -184], -1.6, 2.5); stem([-386.6, -386.25], [-184, -174], -1.2, 2.2); stem([-388.9, -388.55], [-210, -199], -0.5, 1.9); slabs.push(...run([[-388.7, -199], [-388.7, -160]], 0.35, low(0.8, "homewoodTrim"), 3));
  fences.push({ points: [[-386.4, -195.4], [-386.4, -174]], y: [2.5, 2.2], height: 1, pitch: 0.25, tone: "zerfossUnit" });
  slabs.push({ u: [-383.3, -382.2], w: [-182.6, -177.2], ...low(0.16, "limestone") });
  for (const w of [-181.6, -178.2]) slabs.push({ u: [-383, -382.6], w: [w - 0.2, w + 0.2], ...low(1.35, "white") }, { u: [-383.02, -382.58], w: [w - 0.22, w + 0.22], onGround: true, rise: 1.1, h: 0.2, tone: "signBlue" });
  slabs.push({ u: [-382.4, -379.4], w: [-181.65, -181.55], onGround: true, rise: 1, h: 0.1, tone: "white" }, { u: [-386, -383.2], w: [-178.25, -178.15], onGround: true, rise: 1, h: 0.1, tone: "white" });
  // Service yard toward Elliston: red container, grey bin in a pen.
  slabs.push({ u: [-387.2, -383.2], w: [-200.6, -198.7], turn: 45, ...low(1.7, "terracotta") }, { u: [-386.8, -383.8], w: [-207.6, -203.8], ...low(1.8, "zerfossUnit") }, { u: [-386.9, -383.7], w: [-207.7, -203.7], onGround: true, rise: 1.8, h: 0.1, tone: "catDark" });
  slabs.push(...run([[-383, -210.4], [-388.7, -210]], 0.3, low(1.6, "homewoodTrim")));
  const signs: FittedSign[] = [{ u: -300.8, w: -197.5, axis: "w", y0: 3.75, width: 0.48, height: 1.1, text: "NO\nPARKING\nANY\nTIME", bg: "transparent", fg: "#b3202a" }];
  return { volumes, slabs, tubes, plants, boulders, fences, patioTables, pavements, groundPaint, signs };
}
