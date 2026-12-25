import type { Fence, GroundPaint, Massing, Override, Pavement, Slab, Tube, Volume } from "../buildingSpecs";
import { veeSign } from "../veeMark";
import { block, board, boardFence, buttress, chimney, course, door, downpipe, gable, hall, lancets, lawnWall, lot, onFace, oriel, panels, pave, paved, PROUD, row, scarritt, slab, unit, type Span } from "../scarrittKit";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// The stone buildings around Scarritt Place except the tower quad (../fitScarritt.ts). Plans from the 2026 aerial, heights from the 2022 lidar,
// windows measured on Street View (January 2025) and Google Earth by casting pixels onto the wall planes (data/reference/<slug>/parts.md).

// ---------------------------------------------------------------- Special Collections (way/463653434)
// Base is the service lane at the north west corner: the lawn on Scarritt Place is at 0.8, the garden on 19th at 2.1.
const A = "stone_archives" as const;
const SU: Span = [-236.2, -200.4], SW: Span = [483.6, 499.8], EAVE = 10.1;
const GABLES = [-210.4, -215.9, -221.4, -226.9], GARDEN = 2.1, LANDING = 2.85;
const NBAY: Span = [486.9, 496.7], MID = 491.7;

const northAndSouth = ([["N", -198.7], ["S", -237.6]] as const);
const archiveVolumes: Volume[] = [
  // Steep slate with a flat metal deck along the top.
  { u: [SU[0] + 0.45, SU[1] - 0.45], w: SW, eave: EAVE, roof: "hip", ridge: 5.75, ridgeAlong: "u", mansard: { run: 6.3, deck: "scarrittTin", trim: "limestone", tiles: true }, roofColor: "scarrittSlate", bands: [] },
  block([SU[0], SU[0] + 0.6], SW, 10.5), block([SU[1] - 0.6, SU[1]], SW, 10.5), // end walls stop at a flat coping in front of the hips
  hall([-207, -198.7], NBAY, 10.5, 4, { ridgeAlong: "u", eaveOver: 0.05 }), hall([-237.6, -229.5], NBAY, 10.3, 3.9, { ridgeAlong: "u", eaveOver: 0.05 }),
  ...GABLES.map((c) => hall([c - 2.6, c + 2.6], [494.2, 500], 9.8, 2.7, { ridgeAlong: "w", eaveOver: 0 })),
  block([-225.4, -211.8], [482, 487.4], 12.4, { roofColor: "stadiumWhite" }), block([-214.7, -212], [485.1, 489.4], 15.2, { roofColor: "stadiumWhite" }),
  hall([-207.7, -195.8], [499.9, 508.2], 5.5, 3.3, { ridgeAlong: "u", eaveOver: 0.15 }), // reading room wing toward 19th
  block([-205.6, -200.6], [508.1, 509.3], 5, { roofColor: "scarrittSlate" }),
  block([-230, -225], [499.9, 507.2], 6.7, { battlement: true, roofColor: "scarrittTin" }), // porch
];

const archiveSlabs: Slab[] = [
  ...course(SU, SW, 2.45, 0.24, 0.1, "NSEW"), ...northAndSouth.flatMap(([f, at]) => [onFace(f, at, [NBAY[0] - 0.1, NBAY[1] + 0.1], 2.45, 0.24, 0.1), onFace(f, at, [488.9, 494.5], 2.95, 0.18, 0.12)]),
  ...course([-207.7, -195.8], [499.9, 508.2], 2.45, 0.22, 0.1, "NSE"),
  ...course(SU, SW, 9.75, 0.35, 0.14, "NSW"),
  // Buttresses: a tall pair each side of the triple window and a clasping pair at the corners of the gable bay.
  ...northAndSouth.flatMap(([f, at]) => [488.4, 495].flatMap((c) => buttress(A, f, at, c, 0.8, [[2.6, 0.75], [5.9, 0.55], [9.2, 0.35]])).concat([486.9, 496.7].flatMap((c) => buttress(A, f, at, c, 0.75, [[5.2, 0.4], [10.6, 0.18]])))),
  ...[-207.7, -213.15, -218.65, -224.15, -229.65].flatMap((c) => buttress(A, "E", 499.8, c, 0.62, [[3.1, 0.62], [7.6, 0.5], [9.9, 0.28]], 1)),
  // Limestone shafts tie the two rows of three lights into one tall frame.
  ...northAndSouth.flatMap(([f, at]) => [489.33, 490.9, 492.5, 494.07].map((c) => onFace(f, at, [c - 0.11, c + 0.11], 2.9, 7.4, 0.3))),
  // Quatrefoil panels between the two rows of the triple window, a figure in its niche above.
  ...northAndSouth.flatMap(([f, at]) => [490.1, MID, 493.3].flatMap((c) => [onFace(f, at, [c - 0.42, c + 0.42], 5.95, 1.3, 0.05), unit(f === "N" ? at + 0.1 : at - 0.1, c, 6.45, 0.14, 0.42, 0.42, "archivesStone", 45)])
    .concat([onFace(f, at, [MID - 0.12, MID + 0.12], 11.9, 1.5, 0.3), onFace(f, at, [MID - 0.3, MID + 0.3], 13.1, 0.55, 0.36)])),
  onFace("N", -195.8, [504.05, 504.3], 6, 1.5, 0.2), onFace("N", -195.8, [503.95, 504.4], 7.3, 0.6, 0.28),
  // Green dumpster by the garage, historical marker at the corner of 19th.
  unit(-222, 475, 0.2, 4, 2, 1.7, "umbrellaGreen"), unit(-222, 475, 1.9, 4.1, 2.1, 0.08, "iron"), unit(-198.8, 514.6, 1.1, 0.1, 0.1, 1.9, "recPole"), unit(-198.8, 514.6, 2.2, 1.1, 0.07, 0.8, "recPole"),
  // Rooftop plant on the flat service piece.
  unit(-219, 486.1, 12.4, 2.5, 1.7, 1.7, "stadiumWhite"), unit(-218.4, 486.1, 14.1, 0.8, 0.8, 0.08, "slate"), unit(-219.6, 486.1, 14.1, 0.8, 0.8, 0.08, "slate"), unit(-224.3, 485.2, 12.4, 0.9, 1.1, 0.6, "recPole"),
  // Porch front: stepped hood over the door, landing, ramp down to the south lawn.
  onFace("N", -225, [502.7, 505.4], 6, 0.2, 0.2), slab([-225, -220.4], [502.7, 508.6], 0.8, LANDING - 0.8, "limestone", { facadeGrade: true }),
  slab([-231.6, -223], [508.6, 508.85], 1.2, 1.3, "limestone"), slab([-231.6, -225], [507.25, 507.4], 1.2, 1.3, "limestone"),
  // Fountain: three stepped tiers.
  unit(-216, 504, GARDEN - 0.3, 2.5, 2.5, 0.55, "patio", 22), unit(-216, 504, GARDEN + 0.25, 1.7, 1.7, 0.4, "limestone", 22), unit(-216, 504, GARDEN + 0.65, 1.15, 1.15, 0.3, "patio", 22),
  // Cooling units behind the south wall, in the corner by the service lane.
  ...[484.4, 485.9].flatMap((w) => [-237, -238.4].flatMap((u) => [unit(u, w, 0.2, 1.1, 1.25, 2.1, "recPole"), unit(u, w, 2.3, 0.75, 0.75, 0.06, "slate")])),
  // Service lane on Scarritt Place: kerb and the retaining wall to the garage.
  ...[-196, -204, -212, -220, -228].map((u): Slab => ({ u: [u - 4, u + 4], w: [477.6, 477.95], onGround: true, h: 0.75, tone: "limestone" })),
  { u: [-198.6, -193.4], w: [487.7, 487.95], onGround: true, h: 0.45, tone: "limestone" }, { u: [-199, -191.6], w: [481.3, 481.5], onGround: true, h: 0.15, tone: "limestone" },
  // Notices beside the lane and the fire department connection on the wing.
  onFace("N", -200.4, [485.8, 486.15], 1.6, 0.7, 0.04, "iron"), onFace("N", -200.4, [483.9, 484.2], 1.6, 0.6, 0.04, "iron"), onFace("N", -195.8, [502.2, 502.7], 2.05, 0.35, 0.05, "cupRed"), onFace("N", -195.8, [502, 502.9], 1.5, 0.4, 0.15, "iron"),
];

// Balustrade on 19th: solid stone foot, turned balusters, moulded rail and square piers. Sidewalk level is 1.35.
const WALK = 1.35, LINE = 516.8, FOOT = WALK + 0.6, RAIL = FOOT + 0.62;
const balustrade = ([a, b]: Span): { slabs: Slab[]; tubes: Tube[] } => {
  const n = Math.round((b - a) / 1.15);
  return {
    slabs: [slab([a, b], [LINE - 0.24, LINE + 0.24], WALK - 0.6, 1.2, "limestone"), slab([a, b], [LINE - 0.19, LINE + 0.19], RAIL, 0.17, "limestone")],
    tubes: Array.from({ length: n }, (_, i): Tube[] => {
      const u = a + ((i + 0.5) * (b - a)) / n;
      return [{ from: [u, LINE, FOOT], to: [u, LINE, FOOT + 0.3], radius: 0.075, endRadius: 0.13, tone: "limestone" }, { from: [u, LINE, FOOT + 0.3], to: [u, LINE, RAIL], radius: 0.13, endRadius: 0.075, tone: "limestone" }];
    }).flat(),
  };
};
const pier = (u: number, wide = 0.8): Slab[] => [unit(u, LINE, WALK - 0.6, wide, 0.62, 1.95, "limestone"), unit(u, LINE, RAIL + 0.08, wide + 0.14, 0.76, 0.14, "limestone")];
const RUNS = [balustrade([-213.7, -203]), balustrade([-224.6, -218]), balustrade([-237.6, -225.4])];
const GATE: Span = [-217.4, -214.5];
const gate: Slab[] = [...[-213.9, -218].flatMap((u) => pier(u, 1.05)), ...[-202.6, -225, -238].flatMap((u) => pier(u)),
  ...[-213.9, -218].map((u) => unit(u, LINE + 0.32, 1.95, 0.62, 0.05, 0.68, "scarrittBronze"))];

const sFlue = chimney(-229.3, 487.6, 11, 16.4, 1, 1.7, "archivesStone"), nFlue = chimney(-201.5, 503.9, 8, 12.4, 0.9, 1.4, "archivesStone");
const FLAG = "commonsWalk" as const;
const archivePaving: Pavement[] = [
  paved([-217.3, -214.6], [505, 517], FLAG),
  pave([[-214.2, 500.9], [-212.9, 502.6], [-211, 502.8], [-211, 505.7], [-212.9, 505.8], [-214.5, 507.4], [-217.4, 507.4], [-219.2, 505.7], [-219.2, 502.7], [-217.4, 500.9]], FLAG),
  paved([-211.1, -209.6], [500.6, 511], FLAG), paved([-209.7, -207.7], [500.4, 501.9], FLAG),
  paved([-231, -209.7], [509.6, 510.9], FLAG), paved([-209.7, -205], [509.6, 510.9], FLAG),
  paved([-239, -231.6], [502.4, 510.9], FLAG), paved([-239, -237.6], [499.8, 502.4], FLAG),
  // Beds
  paved([-209.6, -207.7], [502, 509.4], "mulch"), pave([[-211.1, 505.9], [-211.1, 509.4], [-214.4, 509.4], [-214.4, 507.7], [-213, 506]], "mulch"), paved([-214.4, -211.2], [500.3, 502.5], "mulch"),
  paved([-224.8, -218], [500.3, 502.6], "mulch"), pave([[-217.6, 507.8], [-217.6, 509.4], [-220.2, 509.4], [-220.2, 506.4], [-219.4, 506]], "mulch"), paved([-237.4, -230.2], [500.3, 502.3], "mulch"),
  // Lane, loading pad and the crossing on 19th
  paved([-199, -191.6], [481.5, 487.7]), paved([-238, -191.6], [477.95, 481.3], "patio"), paved([-217.4, -214.5], [520.4, 523.4]),
];

const FENCE = { height: 0.95, pitch: 0.16, tone: "iron" } as const;
const archiveFences: Fence[] = [
  { ...FENCE, points: [[-220.5, 508.5], [-223, 508.5], [-231.6, 508.5]], y: [LANDING, LANDING, 2.15] }, { ...FENCE, points: [[-225.2, 507.5], [-231.6, 507.5]], y: [2.65, 2.15] },
  { ...FENCE, points: [[-220.5, 505.9], [-220.5, 508.5]], y: LANDING }, ...[502.8, 505.9].map((w): Fence => ({ ...FENCE, pitch: 0.6, points: [[-220.6, w], [-219, w]], y: [LANDING, GARDEN] })),
  { ...FENCE, points: [[-224.9, 502.8], [-220.6, 502.8]], y: LANDING },
  ...GATE.map((u): Fence => ({ ...FENCE, pitch: 1.4, points: [[u, 515.8], [u, 517.6]], y: [GARDEN, 1.4] })),
  { ...FENCE, points: [[-209.5, 509.3], [-207.9, 509.3], [-207.9, 511]] },
];

const archives: Massing = scarritt(8.2, {
  volumes: archiveVolumes,
  parapetGables: [
    gable(A, "N", -198.7, MID, 9.9, 10.5, 4, { kneeler: [0.95, 0.6], foot: 3.6 }), gable(A, "S", -237.6, MID, 9.9, 10.3, 3.9, { kneeler: [0.95, 0.6], foot: 3.4 }),
    ...GABLES.map((c) => gable(A, "E", 500, c, 5.3, 9.8, 2.7, { above: 0.25, apex: 0.3, kneeler: [0.3, 0.1], foot: 3.5 })),
    gable(A, "N", -195.8, 504.05, 8.4, 5.5, 3.3, { above: 0.3, apex: 0.35, kneeler: [0.3, 0.12] }), gable(A, "S", -207.7, 504.05, 8.4, 5.5, 3.3, { above: 0.3, apex: 0.35, kneeler: [0.3, 0.12] }),
  ],
  spires: [...GABLES.map((u) => ({ u, w: 499.9 })), { u: -198.8, w: MID, y: 15.2 }, { u: -237.5, w: MID, y: 14.9 }, { u: -196, w: 504.05, y: 9.2 }].map(({ y = 12.9, ...at }: { u: number; w: number; y?: number }) => ({ ...at, y, half: 0.17, h: 0.8, tone: "limestone" as const })),
  roofStrips: [-215.6, -219.6, -222.2].map((u) => ({ u, width: 0.8, w: [488, 488.8] as Span, y: [14.2, 14.92] as Span, tone: "slate" as const })),
  featureWindows: [
    // Gable ends: three tall pointed lights over three square ones, slit windows beside them.
    ...northAndSouth.flatMap(([f, at]) => [
      ...lancets(f, at + (f === "N" ? PROUD : -PROUD), [490.1, MID, 493.3], 7.3, 3.7, 1.15, 1, 0.8), ...row(f, at, [490.1, MID, 493.3], 3.2, 2.65, 1.02, 1), ...lancets(f, at, [487.65, 495.85], 3.2, 1.9, 0.62, 1, 0.4),
    ]),
    ...row("N", -198.7, [490.1, 493.3], 0.75, 1.4, 0.85, 1), ...row("N", -198.7, [MID], 0.75, 1.4, 1.6, 2),
    ...(["N", "S"] as const).flatMap((f) => { const at = f === "N" ? SU[1] : SU[0]; return [...lancets(f, at, [484.9, 498.5], 7, 2.3, 0.72, 1, 0.45), ...row(f, at, [484.9], 3.3, 1.65, 1.5, 2), ...row(f, at, [498.6], 3.3, 1.65, 0.7, 1)]; }),
    ...row("N", SU[1], [484.9], 0.45, 1.5, 0.8, 1),
    // Garden front.
    ...GABLES.slice(0, 3).flatMap((c) => lancets("E", 500 + PROUD, [c], 6.55, 4.15, 2, 2, 0.95, { transomFraction: [0.31, 0.62] })), ...lancets("E", 500 + PROUD, [GABLES[3]!], 7.6, 3.1, 2, 2, 0.95, { transomFraction: 0.45 }), // the last one rises behind the porch parapet
    ...GABLES.slice(0, 3).flatMap((c) => row("E", 500, [c - 1.15, c + 1.15], 3.35, 1.7, 1.55, 2)),
    ...row("E", 499.8, [-203.6], 7, 1.7, 2.4, 4), ...row("E", 499.8, [-206.2], 7.3, 1.2, 0.6, 1), ...row("E", 499.8, [-233.2], 6.8, 1.9, 1.9, 3), ...row("E", 499.8, [-233.2], 3.35, 1.7, 1.9, 3),
    // Wing and porch.
    ...row("S", -207.7, [504.5], 2.95, 1.95, 2.1, 3), ...row("N", -195.8, [504.2], 2.85, 2.6, 2.9, 4, { transomFraction: 0.62 }), ...row("W", 499.9, [-197.6], 3, 1.6, 1.4, 2),
    ...lancets("E", 509.3, [-203.1], 2.75, 1.9, 2.6, 3, 0.35), ...row("E", 508.2, [-198.4], 2.95, 1.9, 1.7, 2), ...lancets("E", 507.2, [-227.5], 2.75, 2.75, 2.35, 3, 0.75, { transomFraction: 0.55 }),
    ...lancets("S", -230, [503.6], 2.75, 2.75, 2.35, 3, 0.75, { transomFraction: 0.55 }),
    // Service side, seen only between the trees (spacing estimated).
    ...row("W", SW[0], [-203.4, -207.6, -228.4, -232.8], 7, 1.7, 1.55, 2), ...row("W", SW[0], [-203.4, -207.6, -228.4, -232.8], 3.4, 1.7, 1.55, 2), ...row("W", SW[0], [-203.4, -207.6], 0.45, 1.5, 1.2, 2),
    ...row("W", 482, [-214, -218.6, -223.2], 8.2, 1.7, 1.2, 1), ...row("W", 482, [-214, -218.6, -223.2], 4.2, 1.7, 1.2, 1), ...row("S", -225.4, [484.7], 9, 1.3, 0.55, 1), ...row("W", 485.1, [-213.4], 13, 1.2, 0.6, 1),
  ],
  slabs: [...archiveSlabs, ...gate, ...RUNS.flatMap((r) => r.slabs), ...sFlue.slabs, ...nFlue.slabs],
  tubes: [...RUNS.flatMap((r) => r.tubes), ...sFlue.tubes, ...nFlue.tubes, { from: [-216, 504, GARDEN + 0.95], to: [-216, 504, GARDEN + 1.02], radius: 0.4, tone: "slate" },
    ...[-214.9, -217].flatMap((u): Tube[] => [{ from: [u, 512.9, GARDEN - 0.1], to: [u, 512.9, GARDEN + 0.65], radius: 0.3, endRadius: 0.47, tone: "iron", mouth: "mulch" }]),
    { from: [-238, 488.2, 0.4], to: [-238, 488.2, 1.9], radius: 0.6, tone: "limestone" }],
  stairs: [
    { u: -220.4, w: 504.35, width: 3, y0: GARDEN, rise: LANDING - GARDEN, tread: 0.36, risers: 5, bare: true, landing: 0.1, light: true },
    { u: -215.95, w: 515.7, width: 2.9, axis: "w", y0: WALK, rise: GARDEN - WALK, tread: 0.4, risers: 4, bare: true, landing: 0.1, light: true },
  ],
  ramps: [{ u: [-231.6, -225], w: [507.4, 508.6], y: [2.12, LANDING], tone: "patio" }],
  doors: [door("N", -225, 504.05, LANDING, 1.5, 2.75, { name: "Special Collections", paint: undefined }), door("S", -207.7, 501.15, GARDEN + 0.1, 1.15, 2.6, { paint: undefined })],
  pavements: archivePaving,
  fences: archiveFences,
  patioTables: [[-233.4, 504.6], [-235.8, 504.6], [-233.4, 507.8], [-235.8, 507.8]].map(([u, w]) => ({ u: u!, w: w!, y: GARDEN, tone: "iron" as const, cafe: true })),
  signs: [veeSign({ u: -213.9, w: LINE + 0.36, y0: 2.03, height: 0.5, axis: "w" }), { u: -218, w: LINE + 0.36, y0: 1.98, width: 0.6, height: 0.6, axis: "w", text: "1101", subtitle: "19TH AVENUE SOUTH", bg: "#453829", fg: "#d8b96c" }],
  plants: [[-208.6, 503], [-208.7, 505.4], [-208.6, 507.8], [-212.6, 501.2], [-220, 501.3], [-222.6, 501.4], [-219.1, 508], [-212.4, 508.2], [-232.5, 501.2], [-235, 501.2]].map(([u, w], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: 0.7, r: 0.5, seed: i + 1 })),
});

// ---------------------------------------------------------------- West hall, "Whiteman Chapel" on the map (way/558056306)
// A two storey hall round a flat gravel roof: steep slate skirts, coped cross gables at the ends of its west and east ranges.
const S = "stone_scarritt" as const;
const GU: Span = [-251.5, -222.3], GW: Span = [555.7, 605.3], BAY = -233.35, WING = 580.75;
const ends = [["N", GU[1]], ["S", GU[0]]] as const, RANGES = [559.95, 601.45];
const WEST_BAYS = [-225.2, -241.6, -249.1], SLITS = [-249.3, -247.6, -246, -242.6, -240.9, -239.2, -235.7, -234, -232.3, -228.9, -227.2, -225.5], EAST_LOW = [-235.6, -232.2, -228.9, -225.5];
const SIDE = [566.3, 569, 572.6, 575.3, 587.8, 590.5, 594.1], gymFlue = chimney(-250.4, 604, 7, 11, 1.2, 1.2, "scarrittStone", 0);
const gym: Massing = scarritt(8.4, {
  volumes: [
    { u: GU, w: GW, eave: 8.3, roof: "hip", ridge: 3.35, ridgeAlong: "w", mansard: { run: 4.95, deck: "recBrown", trim: "scarrittStone", tiles: true }, roofColor: "scarrittSlate", bands: [] },
    block([-246.8, -227], [560.6, 600.4], 11.75, { roofColor: "recBrown", coping: false }), // gravel roof
    ...RANGES.map((c) => hall(GU, [c - 4.25, c + 3.85], 8.3, 3.2, { ridgeAlong: "u" })), hall([-237.6, -229.1], [552.2, 561.5], 8.6, 2.75, { ridgeAlong: "w" }), hall([-227.5, -217.2], [576.4, 585.1], 8.4, 3, { ridgeAlong: "u" }),
  ],
  parapetGables: [
    ...ends.flatMap(([f, at]) => RANGES.map((c) => gable(S, f, at, c, 8.3, 8.3, 3.2, { above: 0.3, kneeler: [1.25, 1.65] }))),
    gable(S, "W", 552.2, BAY, 5.2, 10, 2, { kneeler: [1.25, 1.2], foot: 10.2 }), gable(S, "N", -217.2, WING, 8.8, 8.4, 3, { kneeler: [1.3, 1.2], foot: 4.5 }),
  ],
  featureWindows: [
    // West front: four lights over panels over four lights, one light on each storey of the bay.
    ...row("W", GW[0], WEST_BAYS, 5.5, 1.8, 3.1, 4), ...row("W", GW[0], WEST_BAYS, 0.95, 1.75, 3.1, 4), ...[0.98, 4.3, 7.7].flatMap((y) => row("W", 552.2 - PROUD, [BAY], y, 1.95, 0.75, 1)),
    ...row("N", -229.1, [554], 5.2, 1.7, 0.8, 1), ...ends.flatMap(([f, at]) => [...row(f, at, [560.2], 5.3, 1.8, 2.9, 4), ...row(f, at, [560.2], 0.95, 1.75, 2.9, 4), ...row(f, at, [601.3], 5.2, 1.8, 2.9, 4), ...row(f, at, [601.3], 1.3, 1.7, 2.2, 3)]),
    // North side: pointed pairs below, small casements above, traceried window over the wing's arched door.
    ...lancets("N", GU[1], SIDE, 0.9, 2.5, 1.35, 2, 0.8), ...row("N", GU[1], SIDE, 5.5, 1.5, 1.15, 2), ...lancets("N", -217.2 + PROUD, [WING], 4.3, 4.3, 2.4, 3, 1.4), ...row("W", 576.4, [-219.7], 5.5, 1.5, 0.9, 1), ...row("E", 585.1, [-219.7], 5.5, 1.5, 0.9, 1),
    // South side behind the trees: pairs on both floors, spacing estimated from Google Earth.
    ...[566.5, 570.9, 575.3, 579.7, 584.1, 588.5, 592.9].flatMap((c) => [...row("S", GU[0], [c], 5.5, 1.5, 1.3, 2), ...row("S", GU[0], [c], 1.1, 1.6, 1.3, 2)]),
    ...row("E", GW[1], SLITS, 5, 1.95, 0.85, 1), ...row("E", GW[1], EAST_LOW, 0.95, 1.95, 1.5, 2),
  ],
  slabs: [
    ...panels("W", GW[0], WEST_BAYS, 2.75, 3.1, 2.7), ...WEST_BAYS.flatMap((c) => [-1.15, -0.4, 0.4, 1.15].map((d) => unit(c + d, GW[0] - 0.07, 4.35, 0.42, 0.07, 0.55, "archivesStone"))), ...ends.flatMap(([f, at]) => panels(f, at, [560.2], 2.75, 2.9, 2.5)),
    ...[-229.6, -237.1].flatMap((c) => buttress(S, "W", 552.2, c, 1, [[4.3, 0.5], [7.4, 0.35], [10, 0.2]])), ...[-222.8, -251].flatMap((c) => buttress(S, "W", GW[0], c, 0.9, [[4.6, 0.55], [8.6, 0.3]])),
    ...ends.flatMap(([f, at]) => [556.2, 563.7, 597.7, 604.8].flatMap((c) => buttress(S, f, at, c, 0.85, [[4.6, 0.55], [9, 0.3]]))), ...[576.9, 584.6].flatMap((c) => buttress(S, "N", -217.2, c, 0.85, [[4.6, 0.55], [8.8, 0.3]])),
    onFace("N", -217.2, [WING - 1.5, WING + 1.5], 0.1, 3.7, 0.07), onFace("N", -229.1, [552.9, 555.1], 0.2, 3.1, 0.06),
    ...[-224.1 + 0.5, -228.4, -238.9, -245.4].flatMap((c) => downpipe("W", GW[0], c, 8.1, "slate")), ...[-223.2, -237.3, -244.2].flatMap((c) => downpipe("E", GW[1], c, 8.1, "slate")), ...[565, 574, 587, 596].flatMap((c) => downpipe("N", GU[1], c, 8.1, "slate")),
    // Battlemented car porch: two openings to the lot, dark flat roof.
    ...([[-251.2, -247.3], [-244.45, -243.45], [-241.4, -240.4]] as Span[]).map((u) => slab(u, [608.1, 608.75], -0.3, 3.7, "scarrittStone", { facade: S })), slab([-240.95, -240.4], [605.3, 608.1], -0.3, 3.7, "scarrittStone", { facade: S }), slab([-251.2, -250.7], [605.3, 608.1], -0.3, 3.7, "scarrittStone", { facade: S }),
    slab([-251.2, -240.4], [608.1, 608.75], 3.4, 0.75, "scarrittStone", { facade: S }), slab([-251, -240.5], [605.3, 608.2], 3.4, 0.35, "slate"),
    // Areaways with railings on the south wall and by the porch (the ground cannot be cut, so a dark floor), bollards round the utility box
    ...([[[-253.7, -252], [598, 602.8]], [[-250.6, -246.6], [608.9, 610.3]]] as [Span, Span][]).map(([u, w]): Slab => ({ u, w, onGround: true, h: 0.14, tone: "slate" })),
    ...[[-252.7, 609.6], [-252.3, 611.6], [-251.7, 613.8], [-252.1, 616], [-252.7, 618], [-253.5, 619.6], [-255, 620.1], [-256.4, 619.8]].map(([u, w]): Slab => ({ u: [u! - 0.08, u! + 0.08], w: [w! - 0.08, w! + 0.08], onGround: true, h: 0.95, tone: "wesleyCream" })), unit(-255, 617.8, -0.2, 1, 1.7, 1.5, "zerfossUnit"),
    // Roll-off container and the double headed light in the lot
    unit(-235.4, 656.8, 0.35, 6.4, 2.4, 1.6, "calhounRust"), unit(-235.4, 656.8, 1.95, 6.1, 2.1, 0.06, "deck"), unit(-239.4, 657.8, 0.2, 0.16, 0.16, 8, "recPole"), unit(-239.4, 657.8, 8.1, 0.1, 2.4, 0.1, "recPole"), ...[656.7, 658.9].map((w) => unit(-239.4, w, 8, 0.3, 0.6, 0.14, "recPole")), ...Array.from({ length: 10 }, (_, i) => slab([-251.1 + i * 1.1, -250.45 + i * 1.1], [608.1, 608.75], 4.15, 0.45, "limestone")), slab([-240.95, -240.4], [605.3, 608.1], 3.4, 0.9, "scarrittStone", { facade: S }),
    // Roof units over the east range, condenser on the south side
    unit(-231.4, 599, 11.75, 0.8, 0.8, 0.6, "recPole"), unit(-235.4, 598.7, 11.75, 1.3, 0.8, 0.5, "recWhite"), unit(-239.4, 598.4, 11.75, 0.9, 0.9, 0.5, "recPole"), unit(-241.6, 598.6, 11.75, 0.6, 0.6, 0.7, "recWhite"), unit(-253.6, 590, 0.4, 1.6, 4, 1.7, "recPole"), ...[588.6, 589.9, 591.2].map((w) => unit(-253.6, w, 2.1, 1, 1, 0.06, "slate")),
    ...gymFlue.slabs, ...Array.from({ length: 4 }, (_, i): Slab => ({ u: [-228.5 - i * 2.7 - 0.9, -228.5 - i * 2.7 + 0.9], w: [609.6, 609.75], onGround: true, h: 0.12, tone: "limestone" })),
  ],
  doors: [door("N", -229.1, 554, 0.3, 1.35, 2.7), door("N", -217.2, WING, 0.4, 1.9, 3.1), door("E", GW[1], -238.3, 0.15, 1.2, 2.4, { arch: undefined, pointed: undefined })],
  fences: [[[-252, 598], [-253.7, 598], [-253.7, 602.8], [-252, 602.8]], [[-250.6, 608.9], [-250.6, 610.3], [-246.6, 610.3], [-246.6, 608.9]]].map((points) => ({ points: points as [number, number][], height: 1, pitch: 0.16, tone: "iron" as const })),
  signs: [{ u: -230.1, w: GW[1] + 0.06, y0: 3.75, width: 3.3, height: 0.55, axis: "w", text: "PROJECT TRANSFORMATION", bg: "#26304f", fg: "#f3f1ea" }],
  pavements: [paved([-240.3, -219.6], [605.3, 609.2], "commonsWalk"), paved([-219.6, -216], [604, 614], "commonsWalk"), paved([-237.6, -235.6], [609.2, 620], "commonsWalk")],
  groundPaint: lot([[-216, 614], [-216, 625.6], [-231.5, 625.6], [-231.5, 664.6], [-271, 664.6], [-271, 628], [-257, 620], [-252, 620], [-252, 609.3], [-219.6, 609.3], [-219.6, 614]], [
    { across: [-236.8, -231.7], from: 626, pitch: 2.72, lines: 15, dir: "w" }, { across: [609.5, 614.4], from: -225.9, pitch: -3.1, lines: 4, dir: "u" }, { across: [-221.4, -216.3], from: 616.8, pitch: 2.75, lines: 4, dir: "w" },
    { across: [-251.5, -246.6], from: 630.5, pitch: 2.72, lines: 11, dir: "w" }, { across: [-256.6, -251.6], from: 630.5, pitch: 2.72, lines: 11, dir: "w" },
  ]).concat(lot([[-258.5, 543], [-258.5, 589.5], [-264.4, 589.5], [-264.4, 543]], [{ across: [-264.2, -259], from: 546.5, pitch: 3, lines: 15, dir: "w" }]), [[-227.45, 613.2], [-233.65, 613.2], [-234.3, 660], [-234.3, 662.7]].map(([u, w]): GroundPaint => ({ tone: "signBlue", layer: 1, points: [[u! - 0.6, w! - 0.6], [u! + 0.6, w! - 0.6], [u! + 0.6, w! + 0.6], [u! - 0.6, w! + 0.6]] }))),
  walks: [{ points: [[-196.5, 566], [-198, 575], [-207, 580], [-212.6, 586], [-216, 597], [-217.6, 606]], width: 1.9 }, { points: [[-212.8, 586], [-216, 580.8]], width: 1.8 }, { points: [[-196.6, 554.4], [-214, 554.2], [-222, 551.2], [-228, 549.6], [-257.6, 549.9]], width: 1.3 }],
  plants: [[-224.4, 554.6], [-226.4, 554.6], [-240.6, 554.6], [-242.4, 554.6], [-248.2, 554.6], [-221.2, 566], [-221.2, 571], [-221.2, 591]].map(([u, w], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: 0.9, r: 0.65, seed: i + 1 })),
});

// ---------------------------------------------------------------- The hall beside it with the flat stair tower (way/558056303)
const LS = -207.4, LN = -194, SOUTH_LOW = [599.5, 602.9, 606.8, 610.8, 614.4], NORTH = [599.6, 603.4, 607.1, 610.8, 614.3], T: [Span, Span] = [[-208.2, -191.4], [616.3, 623.5]];
const parapetRound = ([u, w]: [Span, Span], y: number): Slab[] => [...course(u, w, y, 0.8, 0.04, "NSEW", "scarrittStone"), ...course(u, w, y + 0.8, 0.22, 0.12)];
/** New curved concrete ramp from the lot to the walk behind the stair tower, with a low wall on the lot side. */
const RAMP: [number, number][] = [[-215.9, 612.9], [-214.2, 613.2], [-213, 614.4], [-212.3, 616.4], [-211.5, 618.6], [-211.1, 621]];
const besideRamp = (off: number): [number, number][] => RAMP.map(([u, w], i) => { const [a, b] = RAMP[Math.max(0, i - 1)]!, [c, d] = RAMP[Math.min(RAMP.length - 1, i + 1)]!, l = Math.hypot(c - a, d - b); return [u - ((d - b) / l) * off, w + ((c - a) / l) * off]; });
const library: Massing = scarritt(8.4, {
  volumes: [hall([LS, LN], [596.4, 616.5], 8.5, 3.3), hall([LS, LN], [594.3, 598.6], 8.9, 2.3, { ridgeAlong: "u" }), hall([-204.2, -197], [590.8, 596.5], 7.7, 2, { ridgeAlong: "w" }), block(...T, 11.6, { roofColor: "slate", coping: false })],
  parapetGables: [gable(S, "S", LS, 596.45, 4.4, 8.9, 2.3, { kneeler: [0.7, 0.7], foot: 0.4 }), gable(S, "N", LN, 596.45, 4.4, 8.9, 2.3, { kneeler: [0.7, 0.7] }), gable(S, "W", 590.8, -200.6, 7.3, 7.7, 2, { kneeler: [1, 0.8] })],
  featureWindows: [
    ...row("S", LS, SOUTH_LOW, 0.8, 2.7, 2, 3, { transomFraction: 0.45 }), ...row("S", LS, [599.3, 606.7, 610.5], 4.85, 2.45, 1.35, 2, { transomFraction: 0.45 }), ...row("S", LS, [603.1, 614], 4.85, 2.45, 2.7, 4, { transomFraction: 0.45 }), ...row("S", LS, [596.4], 3.2, 2.4, 1.35, 2, { transomFraction: 0.45 }), ...row("S", LS, [596.4], 7, 1.3, 0.8, 1),
    ...row("N", LN, NORTH, 0.8, 2.9, 2, 3, { transomFraction: 0.45 }), ...row("N", LN, NORTH, 4.85, 2.45, 1.6, 2, { transomFraction: 0.45 }), ...row("N", LN, [596.4], 4.7, 2.7, 1.5, 2, { transomFraction: 0.45 }), ...row("N", LN, [596.4], 1, 2.6, 1.5, 2, { transomFraction: 0.45 }),
    ...lancets("W", 590.8, [-200.6], 1.4, 5, 3.2, 4, 1.6, { transomFraction: 0.5 }), ...row("W", 594.3, [-206, -195.4], 3.4, 2.2, 0.8, 1),
    // Stair tower: four slits, a five light group and a pair beside the door; pairs on three floors toward the walk.
    ...row("S", T[0][0], [617.6, 619.1, 620.6, 622.1], 8.5, 1.45, 0.75, 1), ...row("S", T[0][0], [619.8], 4.95, 1.95, 3.5, 5), ...row("S", T[0][0], [621.6], 0.5, 2.8, 1.6, 2, { transomFraction: 0.45 }),
    ...[1, 4.9, 8.5].flatMap((y) => row("E", T[1][1], [-205.2, -199.4, -194.3], y, 1.7, 1.35, 2)), ...row("N", T[0][1], [619.9], 8, 2.1, 1.4, 2), ...row("N", T[0][1], [618], 4.2, 2.9, 1.5, 2, { transomFraction: 0.45 }), ...row("N", T[0][1], [621.4], 1, 2, 1.4, 2),
  ],
  slabs: [
    ...parapetRound(T, 11.6), ...course(...T, 0.7, 0.2, 0.09, "SEN"), ...["S" as const, "N" as const].flatMap((f) => [601.2, 608.7].flatMap((c) => downpipe(f, f === "S" ? LS : LN, c, 8.3, "slate"))),
    ...[["S", LS], ["N", LN]].flatMap(([f, at]) => [594.8, 598.2].flatMap((c) => buttress(S, f as "S" | "N", at as number, c, 0.7, [[4.4, 0.45], [8.4, 0.25]]))), ...[-203.7, -197.5].flatMap((c) => buttress(S, "W", 590.8, c, 0.8, [[4, 0.5], [7.4, 0.3]])),
    onFace("S", LS, [594.95, 596.75], 0, 2.9, 0.06), onFace("S", T[0][0], [617.1, 618.6], 0.2, 2.6, 0.06),
    unit(-194, 619.4, 11.6, 1.4, 1.2, 0.8, "recPole"), unit(-198.5, 621.4, 11.6, 3.2, 3, 0.5, "slate"), unit(-206.6, 618, 11.6, 0.7, 0.7, 0.7, "recPole"),
    // Chiller yard behind the tower
    unit(-202.1, 627.2, 0.4, 3.9, 2.3, 1.8, "recPole"), ...[-203.4, -202.1, -200.8].flatMap((u) => [626.6, 627.8].map((w) => unit(u, w, 2.2, 0.95, 0.95, 0.06, "slate"))), unit(-206.1, 627, 0.4, 1.1, 2, 1.1, "zerfossUnit"), ...besideRamp(1.05).slice(1).map(([u, w], i): Slab => { const [a, b] = besideRamp(1.05)[i]!; return { u: [(a + u - Math.hypot(u - a, w - b)) / 2, (a + u + Math.hypot(u - a, w - b)) / 2], w: [(b + w) / 2 - 0.1, (b + w) / 2 + 0.1], turn: Math.atan2(w - b, u - a) * 180 / Math.PI, onGround: true, h: 0.4, tone: "limestone" }; }), slab([-207.6, -196.5], [623.5, 630.1], 0, 0.45, "patio"), ...boardFence([[-207.6, 623.8], [-207.6, 630.2], [-196.4, 630.2], [-196.4, 623.8]], 1.9),
  ],
  doors: [door("S", LS, 595.85, 0.3, 1.15, 2.4), door("S", T[0][0] - 0.12, 617.85, 0.45, 1.05, 2.1, { arch: undefined, pointed: undefined })],
  pavements: [pave([...besideRamp(-0.95), ...besideRamp(0.95).reverse()], "gardenPaving")],
  walks: [{ points: [[-211.1, 620.6], [-210.9, 632], [-210, 636.5], [-206.6, 642.6]], width: 1.9 }],
  plants: [[-208.6, 600.8], [-208.6, 604.8], [-208.6, 608.8]].map(([u, w], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: 0.6, r: 0.5, seed: i + 1 })),
});

// ---------------------------------------------------------------- Three storey dormitory on the cross walk (way/558056304)
const D4: [Span, Span] = [[-187.9, -177.1], [622.8, 661.3]], FLOORS = [0.75, 3.85, 6.95], D4_BAYS = [629.6, 633.4, 637.4, 641.4, 645.2, 649, 652.9, 656.9];
const dormFour: Massing = scarritt(8.4, {
  volumes: [hall(...D4, 9.1, 3.1), hall([-187.9, -177.1], [623.2, 627.5], 9.1, 2.4, { ridgeAlong: "u" })],
  parapetGables: [gable(S, "E", D4[1][1], -182.5, 11, 9.1, 3.1, { above: 0.7, kneeler: [1.1, 1.2], foot: 0.25 }), gable(S, "W", D4[1][0], -182.5, 11, 9.1, 3.1, { kneeler: [1.1, 1], foot: 0.25 }), gable(S, "N", D4[0][1], 625.15, 4.7, 9.1, 2.4, { kneeler: [0.8, 0.8], foot: 0.25 })],
  featureWindows: [
    ...([["N", D4[0][1]], ["S", D4[0][0]]] as const).flatMap(([f, at]) => FLOORS.flatMap((y) => row(f, at, D4_BAYS.concat(625.2), y, 1.7, 1.35, 2))),
    ...FLOORS.flatMap((y) => row("E", D4[1][1], [-178.9, -186.2], y, 1.7, 1.2, 2)), ...FLOORS.slice(1).flatMap((y) => [...row("E", D4[1][1], [-182.6], y, 1.7, 1.2, 2), ...row("W", D4[1][0], [-182.5, -179.3, -185.8], y, 1.7, 1.2, 2)]), ...row("E", D4[1][1] + PROUD, [-182.6], 9.9, 1.4, 0.9, 1), ...row("W", D4[1][0], [-179.3, -185.8], FLOORS[0]!, 1.7, 1.2, 2),
  ],
  slabs: [
    ...course(...D4, 0.35, 0.2, 0.1, "NS"), ...([["N", D4[0][1]], ["S", D4[0][0]]] as const).flatMap(([f, at]) => [628, 639.4, 651, 660.6].flatMap((c) => downpipe(f, at, c, 8.8, "slate"))),
    onFace("E", D4[1][1], [-183.5, -181.7], 0, 2.9, 0.07), onFace("W", D4[1][0], [-183.4, -181.6], 0, 2.9, 0.07),
    unit(-190.4, 651, 0.3, 1.2, 2, 1.3, "recPole"), unit(-190.8, 654.4, 0.3, 1, 1, 1, "zerfossUnit"), slab([-193.4, -188], [648.6, 656.5], -0.1, 0.5, "patio"), ...boardFence([[-188, 648.5], [-193.5, 648.5], [-193.5, 656.6], [-188, 656.6]], 1.8),
  ],
  doors: [door("E", D4[1][1], -182.6, 0.3, 1.1, 2.3), door("W", D4[1][0], -182.5, 0.15, 1.1, 2.4)],
  walks: [{ points: [[-182.6, 661.4], [-182.6, 668.5]], width: 1.3 }, { points: [[-182.5, 622.6], [-182.5, 619.6], [-186, 618.6]], width: 1.3 }],
});

// ---------------------------------------------------------------- Two storey dormitory on 18th Avenue (way/558056305)
const D5: [Span, Span] = [[-227, -177.9], [676, 686.6]], EAST5 = [-222.2, -219.5, -212.8, -209.2, -200, -196.3, -193.5, -189.9, -186.6], LOW = 1.7, HIGH = 4.8;
const lookout = oriel("E", 687.1, -180, [4.4, 6.3], 2.3, 0.6, { y: 4.55, h: 1.5, columns: 2 }), dormFlue = chimney(-201.9, 679.7, 8, 11.9, 1, 1.7, "brick", 3);
const outerBay: [number, number][] = [[-207.4, 686.4], [-207.4, 686.6], [-206.2, 688.2], [-202.8, 688.2], [-201.6, 686.6], [-201.6, 686.4]];
const lawnBoard = board(-206.6, 691.2, 65, 0.85, { text: "SCARRITT\nBENNETT\nCENTER", bg: "#eef0e8", fg: "#4c5a2a", width: 1.5, height: 1.75, low: 0.7 }), mapBoard = board(-187.5, 692, 40, 0.4, { text: "SCARRITT\nBENNETT\nCENTER", bg: "#a9c83c", fg: "#1d2f4e", width: 1.05, height: 1.6, low: 0.25 });
const corners5 = [["E", 686.6, 687.1], ["W", 676, 675.4]] as const;
const dormFive: Massing = scarritt(8.4, {
  volumes: [
    hall(...D5, 6.7, 3.2), ...corners5.flatMap(([f, , at]) => [[-182.2, -178.4], [-226.5, -223.9]].map(([a, b]) => hall([a!, b!], f === "E" ? [681, at] : [at, 681.6], 6.9, 1.5, { ridgeAlong: "w" }))), hall([-181, -177.3], [678, 684.6], 7.4, 2.5, { ridgeAlong: "u" }),
    hall([-208.4, -201.5], [673.5, 680.5], 6.7, 2.6, { ridgeAlong: "w" }), hall([-230.8, -226], [676, 681.9], 6.6, 1.8, { ridgeAlong: "u" }), { u: [-207.4, -201.6], w: [686.4, 688.2], outline: outerBay, eave: 7.6, roof: "flat", roofColor: "slate", coping: true, bands: [] }, ...lookout.volumes,
  ],
  parapetGables: [
    gable(S, "N", -177.3, 681.3, 6.8, 7.4, 2.5, { kneeler: [1.1, 0.9], foot: 1 }), gable(S, "S", D5[0][0], 681.3, 10.8, 6.7, 3.2, { kneeler: [1.2, 1], foot: 0.2 }), gable(S, "W", 673.5, -204.95, 7, 6.7, 2.6, { kneeler: [1, 0.7], foot: 0.2 }), gable(S, "S", -230.8, 678.95, 6, 6.6, 1.8, { kneeler: [1, 0.7], foot: 0.1 }),
    ...corners5.flatMap(([f, , at]) => [[-180.05, 4.4], [-225.45, 3.2]].map(([c, wide]) => gable(S, f, at, c!, wide!, 6.9, 1.5, { above: 0.35, apex: 0.35, kneeler: [0.7, 0.8], foot: 0.4 }))),
  ],
  featureWindows: [
    ...[LOW, HIGH].flatMap((y) => [...row("E", 686.6, EAST5, y, 1.45, 1.45, 2), ...row("E", 686.6, [-215.7], y, 1.45, 1.95, 3), ...row("E", 687.1, [-225.4], y, 1.45, 1.35, 2), ...row("W", 676, [-222.2, -219.5, -215.7, -212.8, -199, -196.3, -193.5, -189.9, -186.6], y, 1.45, 1.45, 2), ...row("W", 675.4, [-225.4, -180], y, 1.45, 1.3, 2), ...row("W", 673.5, [-205], y, 1.6, 2.4, 3),
      // Two storey bay: four lights in front, one on each slanted side.
      ...row("E", 688.2, [-204.5], y, 1.6, 3.2, 4), ...([[-206.8, 53], [-202.2, -53]] as const).map(([u, turn]) => ({ ...row("E", 687.4, [u], y, 1.6, 1.35, 2)[0]!, turn }))]),
    ...row("E", 687.1, [-180], LOW, 1.45, 1.35, 2), ...lookout.featureWindows, ...row("N", -177.3, [681.3], 4.7, 1.6, 2, 3), ...row("N", -177.3 + PROUD, [681.3], 8.1, 1.1, 0.8, 1), ...row("N", -177.3, [683.2], LOW, 1.45, 0.9, 1),
    ...[LOW, HIGH].flatMap((y) => row("S", -230.8, [678.9], y, 1.5, 1.4, 2)), ...row("S", D5[0][0], [684.4], HIGH, 1.45, 1.4, 2), ...row("S", D5[0][0], [684.6], LOW, 1.45, 1.4, 2), ...row("E", 681.9, [-229.2], HIGH, 1.3, 1, 2),
  ],
  slabs: [
    ...course(...D5, 1.18, 0.22, 0.1, "EWS"), ...course([-207.4, -201.6], [686.4, 688.2], 1.18, 0.22, 0.1, "E"), ...course([-206.4, -202.6], [686.4, 688.2], 6.75, 0.2, 0.1, "E"), ...lookout.slabs,
    ...[-223.6, -211, -198.1, -184.3].flatMap((c) => [...downpipe("E", 686.6, c, 6.5, "slate"), ...downpipe("W", 676, c, 6.5, "slate")]), ...dormFlue.slabs,
    // North door: limestone case, stone cheeked steps
    onFace("N", -177.3, [678.1, 680.5], 1, 3, 0.07), ...[677.8, 680.8].map((w) => slab([-177.3, -174.9], [w - 0.2, w + 0.2], -0.3, 1.5, "scarrittStone", { facade: S })), ...[677.8, 680.8].map((w) => slab([-177.3, -174.8], [w - 0.26, w + 0.26], 1.2, 0.12, "limestone")),
    // Terrace in the south east corner
    slab([-233.4, -227], [682, 687], 0.2, 0.85, "patio"), ...([[[-232, 687.2], [-227.2, 687.2]], [[-234.2, 681.6], [-234.2, 687.2]]] as [[number, number], [number, number]][]).flatMap(([a, b]) => lawnWall(a, b, 0.65)), onFace("E", 681.9, [-230, -228.2], 1, 2.8, 0.06),
    // Cheeks of the steps down to 18th Avenue, sculpture base on the south lawn
    ...[-172.4, -175.6].map((u) => slab([u - 0.25, u + 0.25], [699.6, 703], -1.3, 1.5, "scarrittStone", { ashlar: true })), unit(-239.9, 678.2, 0.6, 2.5, 2.9, 0.75, "limestone"), unit(-239.6, 678.6, 1.35, 1.2, 1.5, 0.12, "slate"),
    ...lawnBoard.slabs, ...mapBoard.slabs,
  ],
  tubes: dormFlue.tubes,
  stairs: [{ u: -177.2, w: 679.3, width: 2.4, y0: 0, rise: 1.15, tread: 0.34, risers: 6, bare: true, landing: 0.5, light: true }],
  doors: [door("N", -177.3, 679.3, 1.15, 1.25, 2.3, { paint: undefined }), door("E", 681.9, -229.1, 1.05, 1.15, 2.4), door("W", 673.5, -207.6, 1, 1.05, 2.2)],
  fences: [{ points: [[-230.6, 682.3], [-230.6, 685.4]], height: 0.95, pitch: 0.16, tone: "iron", y: 1.05 }],
  walks: [{ points: [[-174.6, 679.3], [-173.8, 679.3]], width: 2.2 }, { points: [[-192, 623.6], [-203, 639.5], [-218, 652], [-231, 665.5]], width: 1.8 }],
  signs: [...lawnBoard.signs, ...mapBoard.signs],
  plants: [[-175.9, 687.4, 1.5, 1.5], [-176.2, 685.4, 1.3, 1.1], [-175.9, 675.4, 1.4, 1.4], [-176, 673.6, 1.2, 1.1], [-228.6, 687.9, 0.6, 0.5]].map(([u, w, h, r], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: h!, r: r!, seed: i + 1 })),
});

// ---------------------------------------------------------------- Shed under the trees (way/778145234): only its roof shows, walls estimated
const shed: Massing = scarritt(8.4, {
  volumes: [hall([-209.1, -203], [648, 655.6], 3.1, 1.9, { ridgeAlong: "w", roofColor: "scarrittShingle", eaveOver: 0.45, rakeTone: "scarrittBronze" })],
  featureWindows: [...row("S", -209.1, [650, 653.6], 1.3, 1.1, 1.1, 2), ...row("N", -203, [650.2, 653.6], 1.3, 1.1, 1.1, 2), ...row("E", 655.6, [-205.4], 1.3, 1.1, 1.1, 2)],
  doors: [door("W", 648, -206, 0.25, 1, 2.1, { arch: undefined, pointed: undefined, paint: undefined })],
});

// ---------------------------------------------------------------- One storey house on the corner of Grand Avenue (way/558056301), grid 6.8
const HW: Span = [-81.2, -66.2], FRONT = 550.4, DARK = { trimTone: "scarrittBronze", trim: 0.12 } as const, shingled = { roofColor: "scarrittShingle", rakeTone: "scarrittBronze", eaveOver: 0.35 } as const;
const boards = (face: "N" | "S" | "E" | "W", at: number, span: Span): Slab[] => [onFace(face, at, span, 0, 2.85, 0.05, "recBrown"), ...Array.from({ length: Math.floor((span[1] - span[0]) / 0.6) }, (_, i) => onFace(face, at, [span[0] + 0.3 + i * 0.6, span[0] + 0.36 + i * 0.6], 0, 2.85, 0.09, "deck"))];
const post = (u: number, w: number, top: number, thick = 0.14): Slab => unit(u, w, 0, thick, thick, top, "scarrittBronze");
const house: Massing = scarritt(6.8, {
  volumes: [
    hall(HW, [FRONT, 556.7], 2.95, 3.1, { ridgeAlong: "u", ...shingled }), hall([-77.4, -67.2], [554.6, 577.8], 2.95, 3.05, { ridgeAlong: "w", ...shingled }), hall([-72.3, -60], [563.6, 572.4], 2.95, 2.9, { ridgeAlong: "u", ...shingled }), hall([-79.9, -72.5], [562.5, 567.7], 2.95, 2.6, { ridgeAlong: "u", ...shingled }),
    // Entry porch and the little hood over the east door, both open under their gables
    hall([-74.45, -71.25], [548.4, 552.4], 2.9, 1.05, { ridgeAlong: "w", y0: 2.72, ...shingled, eaveOver: 0.15, gableTone: "slate" }), hall([-73.7, -71.1], [577.6, 579.2], 2.7, 0.7, { ridgeAlong: "w", y0: 2.55, ...shingled, eaveOver: 0.15, gableTone: "slate" }),
    block([-79.4, -77.2], [556.6, 562.4], 2.75, { y0: 2.55, roofColor: "slate", coping: false }), block([-67.3, -63.7], [557, 561.7], 2.5, { y0: 2.36, roofColor: "wesleyCream", coping: false }),
  ],
  featureWindows: [
    ...row("W", FRONT, [-80], 0.55, 2.3, 2.1, 3, DARK), ...row("W", FRONT, [-75.5], 0.55, 2.3, 1.7, 2, DARK), ...row("W", FRONT, [-68.35], 0.55, 2.3, 0.9, 1, DARK), ...row("S", HW[0], [553.5], 0.9, 2.5, 2.4, 3, { ...DARK, arch: 1.2, roundHead: true }),
    ...row("S", -77.4, [558.2, 560.8], 0.45, 2, 2.3, 2, DARK), ...row("S", -79.9, [563.9, 566.3], 0.9, 1.6, 1.2, 1, DARK), ...row("E", 577.8, [-75.4, -69], 1, 1.4, 1.3, 2, DARK), ...row("E", 572.4, [-62.6, -65], 1.1, 1.2, 0.9, 1, DARK), ...row("N", -60, [566.2, 570], 1.1, 1.3, 1, 1, DARK), ...row("S", -77.4, [570.6, 574.4], 1, 1.4, 1.5, 2, DARK), ...row("N", -67.2, [558.4, 560.6], 0.5, 2, 1.8, 2, DARK), ...row("N", -67.2, [574.8], 1, 1.3, 1.2, 1, DARK),
  ],
  slabs: [
    ...boards("N", -60, [563.6, 572.4]), ...boards("E", 572.4, [-67.2, -60]), ...boards("W", 563.6, [-67.2, -60]), ...boards("N", -67.2, [572.4, 577.8]), ...boards("N", -67.2, [556.7, 563.6]),
    // West chimney: broad stone breast, brick stack over a sloped shoulder
    unit(-77.75, 550.2, 0, 2.2, 0.75, 3.95, "scarrittStone"), unit(-77.75, 550.2, 3.95, 1.8, 0.7, 0.2, "limestone"), unit(-77.7, 550.3, 4.1, 1.3, 0.65, 2.7, "brick"), unit(-77.7, 550.3, 6.8, 1.45, 0.8, 0.15, "limestone"), unit(-74.4, 567, 4.5, 1.1, 0.75, 2.45, "brick"), unit(-74.4, 567, 6.95, 1.2, 0.85, 0.1, "slate"),
    // Porch posts, header and braces; posts of the canopies
    ...[-74.3, -71.4].flatMap((u) => [post(u, 548.6, 2.75, 0.18), post(u, 550.2, 2.75, 0.18), unit(u, 549.4, 2.55, 0.16, 1.9, 0.2, "scarrittBronze")]), unit(-72.85, 548.6, 2.55, 3, 0.16, 0.2, "scarrittBronze"), onFace("W", FRONT, [-74.2, -71.5], 0.3, 2.4, 0.05, "scarrittBronze"),
    ...[-73.5, -71.3].map((u) => post(u, 579, 2.6)), ...[556.8, 559.5, 562.2].map((w) => post(-79.3, w, 2.6)), ...[557.2, 561.5].map((w) => post(-63.9, w, 2.4, 0.09)), ...[-74.05, -71.65].map((u) => unit(u, 547.8, 0.35, 0.5, 0.5, 0.55, "limestone")),
    // Terrace walls, planters
    ...lawnWall([-82.7, 546.8], [-73.9, 546.8], 0.4, 0.35), ...lawnWall([-71.8, 546.8], [-65, 546.8], 0.4, 0.35), ...lawnWall([-82.7, 546.8], [-82.7, 550.4], 0.4, 0.35), ...lawnWall([-84.5, 556.6], [-84.5, 562.4], 0.45, 0.35), ...[563.9, 566.4].map((w): Slab => ({ u: [-80.6, -80], w: [w - 0.6, w + 0.6], onGround: true, h: 0.4, tone: "deck" })),
    // Rough limestone walls: low along 19th, a retaining wall along Grand Avenue
    ...lawnWall([-71.3, 535.5], [-54, 535.5], 0.5, 0.45), ...lawnWall([-87, 535.5], [-74.7, 535.5], 0.5, 0.45), ...Array.from({ length: 10 }, (_, i): Slab[] => [slab([-54.25, -53.75], [535 + i * 5.2, 540.2 + i * 5.2], -1.9, 2.05 - i * 0.02, "archivesStone", { ashlar: true }), slab([-54.32, -53.68], [535 + i * 5.2, 540.2 + i * 5.2], 0.15 - i * 0.02, 0.14, "limestone")]).flat(), slab([-57.5, -54], [586.7, 587.2], -1.9, 1.85, "archivesStone", { ashlar: true }), slab([-57.5, -54], [586.63, 587.27], -0.05, 0.14, "limestone"),
    ...[[-61.6, 574.1], [-64.5, 574.1]].map(([u, w]): Slab => ({ u: [u! - 0.9, u! + 0.9], w: [w! - 0.1, w! + 0.1], onGround: true, h: 0.13, tone: "limestone" })),
  ],
  doors: [door("W", FRONT - 0.05, -72.85, 0.4, 1.5, 2.15, { arch: undefined, pointed: undefined, paint: "black" }), door("E", 577.8, -72.4, 0.4, 1, 2.1, { arch: undefined, pointed: undefined, paint: undefined })],
  tubes: [[-82.9, 551.4], [-84, 554.4], [-83.8, 562.9]].map(([u, w]) => ({ from: [u!, w!, 0.3] as [number, number, number], to: [u!, w!, 0.85] as [number, number, number], radius: 0.26, endRadius: 0.36, tone: "limestone" as const, mouth: "mulch" as const })),
  pavements: [pave([[-84.8, 556.8], [-84.8, 562.4], [-85.2, 563.9], [-84.2, 569.9], [-85.4, 574], [-86.4, 572.4], [-87.1, 565.3], [-88.4, 561.2], [-88.6, 559.6], [-87, 558.1]], "mulch"), paved([-79.9, -77.5], [567.9, 571.3], "mulch"), paved([-82.6, -65.1], [546.9, 550.4], "commonsWalk"), paved([-84.3, -77.4], [556.6, 562.4], "commonsWalk"), paved([-82.5, -81.2], [550.5, 554.8], "commonsWalk")],
  walks: [{ points: [[-72.7, 532], [-72.7, 547]], width: 1.35 }, { points: [[-82.4, 555.7], [-85.2, 555.8], [-91.4, 558.8]], width: 1.6 }, { points: [[-72.4, 579], [-72.4, 584.4]], width: 1.1 }],
  groundPaint: lot([[-60.2, 573.2], [-59.5, 580], [-56.8, 587.6], [-53.5, 592.4], [-53.5, 602], [-60, 600.4], [-68, 597], [-73.2, 592], [-73.2, 584.4], [-67.4, 583.9], [-66, 581], [-65.9, 573.2]], []),
  patioTables: [{ u: -81.2, w: 559.4, y: 0.42, tone: "iron", cafe: true }],
  plants: [[-63.6, 546.6, 1.5, 1], [-62.2, 546.4, 1.5, 1], [-60.8, 546.6, 1.4, 1], [-84, 547.6, 1, 0.9], [-85.6, 548, 1, 0.9], [-87.2, 548.2, 1, 0.9], [-69, 546, 0.4, 0.4], [-67, 546, 0.4, 0.4], [-76, 546, 0.4, 0.4], [-79, 546, 0.4, 0.4], [-85.7, 558, 0.7, 0.6], [-85.6, 559.7, 0.8, 0.6], [-85.6, 561.3, 0.6, 0.6], [-86.9, 562.8, 0.5, 0.4], [-86.5, 564.4, 0.5, 0.4], [-86.4, 565.6, 0.5, 0.4], [-85.4, 567.6, 0.5, 0.4], [-85.4, 569.8, 0.9, 0.7], [-85.6, 571.8, 0.9, 0.7], [-87.4, 560.8, 0.5, 0.4], [-78.9, 568.8, 1.2, 0.8], [-70.4, 579, 0.8, 0.7], [-74.6, 579, 0.8, 0.7], [-79, 571, 1.4, 1.2]].map(([u, w, h, r], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: h!, r: r!, seed: i + 1 })),
});

const stone = (recipe: string, levels: number, wall: Override["wall"], massing: Massing): Override =>
  ({ family: "F5", recipe, levels, floorHeight: 4, wall, roof: "gable", parts: [], confidence: "medium", needsPhoto: false, massing });

export const SCARRITT_CAMPUS: Record<string, Override> = {
  "way/463653434": stone("special-collections", 3, A, archives),
  "way/558056306": stone("scarritt-west-hall", 2, S, gym),
  "way/558056303": stone("scarritt-stair-tower-hall", 2, S, library),
  "way/558056304": stone("scarritt-dormitory", 3, S, dormFour),
  "way/558056305": stone("scarritt-18th-dormitory", 2, S, dormFive),
  "way/778145234": stone("scarritt-shed", 1, S, shed),
  "way/558056301": stone("scarritt-house", 1, S, house),
};
