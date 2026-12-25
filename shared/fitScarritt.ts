import type { ArchHood, FeatureWindow, Fence, Massing, Pavement, Slab, Tube, Volume } from "./buildingSpecs";
import { archway, block, board, buttress, chimney, course, door, downpipe, gable, hall, lancets, lawnWall, lot, onFace, onWall, oriel, panels, paved, PROUD, row, scarritt, slab, unit, type Face, type Span } from "./scarrittKit";

// Scarritt-Bennett quad (way/558056302): west hall, tower, middle hall, Wightman Chapel, dining hall with its kitchen and the north dormitory range.
// Plan from the 2026 aerial, heights from the 2022 lidar, windows and doors measured on Street View (January 2025) and Google Earth by casting
// pixels onto the wall planes (data/reference/scarritt-bennett/parts.md). Base is the low ground by the north east corner: the lawns lie at 1.0 to 1.9.
const S = "stone_scarritt" as const;
type Part = Pick<Massing, "volumes"> & Partial<Pick<Massing, "featureWindows" | "slabs" | "parapetGables" | "doors" | "tubes" | "hoods" | "spires">>;

// ---- West hall: a cross block and a gabled front to 19th Avenue, two storeys, a second cross block against the tower
const WN = -111.2, WS = -124.2, FRONT = 549.2, WC = -117.4;
const bay = oriel("W", FRONT, WC, [6.45, 9.45], 3.9, 0.8, { y: 6.6, h: 2.7, columns: 3 });
const westHall: Part = {
  volumes: [
    hall([-121.5, -113.3], [FRONT, 553.7], 11.7, 1.9, { ridgeAlong: "w" }), hall([WS, WN], [551.4, 555.9], 10.6, 2, { ridgeAlong: "u" }),
    hall([WS, WN], [553.7, 581.8], 9.2, 3.35), hall([WS, WN], [578.4, 585.3], 9.2, 4.1, { ridgeAlong: "u" }), ...bay.volumes,
  ],
  parapetGables: [gable(S, "W", FRONT, WC, 8.2, 11.7, 1.9, { kneeler: [1.1, 1.15], foot: 1 }), gable(S, "N", WN, 553.65, 4.5, 10.6, 2, { kneeler: [0.6, 1] }), gable(S, "S", WS, 553.65, 4.5, 10.6, 2, { kneeler: [0.6, 1] }),
    gable(S, "N", WN, 581.85, 6.9, 9.2, 4.1, { kneeler: [0.5, 0.2] })],
  featureWindows: [
    ...bay.featureWindows, ...row("W", FRONT, [WC], 2.05, 3.05, 3.9, 4, { transomFraction: 0.5, trim: 0.24 }), ...row("W", FRONT - PROUD, [WC], 10.75, 1.5, 0.85, 1),
    ...row("S", WS, [557.4, 562.3, 567.4, 572.4], 1.9, 2.8, 2.05, 2, { transomFraction: 0.5 }), ...row("S", WS, [557.4, 562.3, 567.4, 572.4], 6, 2.25, 1.95, 2),
    ...row("S", WS, [553.1], 6.1, 2.2, 2.3, 3), ...row("N", WN, [554.6], 6.8, 2.8, 2.3, 3),
    ...row("N", WN, [560.1, 565.5, 570.6, 575], 2.4, 3, 2.1, 2, { transomFraction: 0.5 }), ...row("N", WN, [560.1, 565.5, 570.6, 575], 7, 1.95, 2, 2),
    ...row("E", 585.3, [-113.5, -119.6], 6.4, 1.9, 1.5, 2), ...row("E", 585.3, [-121.6], 2.4, 2, 1.2, 1),
  ],
  slabs: [
    ...bay.slabs, ...[-121.1, -113.7].flatMap((c) => buttress(S, "W", FRONT, c, 0.9, [[5.8, 0.55], [9.6, 0.4], [12.3, 0.22]])), onFace("W", FRONT, [-119.7, -115.1], 1.5, 0.3, 0.3), ...course([-121.5, -113.3], [FRONT, 552], 1.05, 0.22, 0.12, "W"),
    ...[551.9, 555.5].flatMap((c) => [...buttress(S, "S", WS, c, 0.8, [[5.6, 0.6], [9.4, 0.42], [11.4, 0.25]]), ...buttress(S, "N", WN, c, 0.8, [[5.6, 0.5], [9.4, 0.35], [11.4, 0.2]])]),
    // Limestone door surrounds with a hood and a lantern
    onFace("S", WS, [552.1, 554.1], 1.2, 3.5, 0.06), onFace("S", WS, [551.95, 554.25], 4.6, 0.2, 0.3), unit(-124.5, 554.5, 4.7, 0.3, 0.3, 0.45, "verdigris"), onFace("N", WN, [553.5, 555.7], 1.6, 4, 0.06), onFace("N", WN, [553.4, 555.8], 5.5, 0.2, 0.3), unit(-110.9, 556, 5.2, 0.3, 0.3, 0.45, "verdigris"),
    ...[559.9, 569.9].flatMap((c) => downpipe("S", WS, c, 9)), ...[557.6, 572.8].flatMap((c) => downpipe("N", WN, c, 9)),
  ],
  doors: [door("S", WS, 553.1, 1.4, 1.55, 3, { name: "Scarritt-Bennett Center" }), door("N", WN, 554.6, 1.65, 1.7, 3.5), door("E", 585.3, -117.4, 1.7, 1.3, 2.6)],
};

// ---- Tower: stepped corner buttresses up to pinnacles and one tall traceried opening on each face
const TU: Span = [-129.8, -124.4], TW: Span = [578.9, 585.2], TOP = 33.2;
const towerFaces: [Face, number, Span][] = [["N", TU[1], TW], ["S", TU[0], TW], ["E", TW[1], TU], ["W", TW[0], TU]];
const belfry = (face: Face, at: number, c: number): ArchHood => ({ ...onWall(face, at, c), y: 20, width: 2.7, height: 9.4, rise: 1.9, frame: 0.3, pointed: true, panel: "iron" });
const tower: Part = {
  volumes: [block(TU, TW, TOP, { roofColor: "slate" })],
  hoods: towerFaces.map(([f, at, [a, b]]) => belfry(f, at, (a + b) / 2)),
  featureWindows: [
    ...towerFaces.filter(([f]) => f !== "E").flatMap(([f, at, [a, b]]) => lancets(f, at, [(a + b) / 2], f === "S" ? 11.6 : 14.4, 2.2, 0.75, 1, 0.5)), ...lancets("W", TW[0], [-128.2], 6.2, 2, 0.7, 1, 0.45), ...row("W", TW[0], [-128.2], 2.4, 1.2, 0.55, 1),
  ],
  slabs: [
    unit((TU[0] + TU[1]) / 2, 582, TOP, 2, 2.4, 0.4, "verdigris"),
    ...towerFaces.flatMap(([f, at, [a, b]]) => [
      // Stone tracery over the dark louvres: one mullion, two transoms
      onFace(f, at, [(a + b) / 2 - 0.12, (a + b) / 2 + 0.12], 20, 8.6, 0.24), ...[22.8, 25.6].map((y) => onFace(f, at, [(a + b) / 2 - 1.05, (a + b) / 2 + 1.05], y, 0.18, 0.22)), ...Array.from({ length: 12 }, (_, i) => onFace(f, at, [(a + b) / 2 - 1.05, (a + b) / 2 + 1.05], 20.35 + i * 0.62, 0.09, 0.18, "slate")),
      ...[a + 0.42, b - 0.42].flatMap((c) => buttress(S, f, at, c, 0.84, [[10.5, 0.75], [19.4, 0.55], [30.4, 0.38], [33.6, 0.22]])),
      // Blind tracery shafts beside and over the opening, band under it and the pierced parapet
      ...[-1.75, 1.75].map((d) => onFace(f, at, [(a + b) / 2 + d - 0.09, (a + b) / 2 + d + 0.09], 19.6, 12.6, 0.14)), ...[-0.9, -0.3, 0.3, 0.9].map((d) => onFace(f, at, [(a + b) / 2 + d - 0.06, (a + b) / 2 + d + 0.06], 30, 2.7, 0.1)),
      onFace(f, at, [a, b], 19.1, 0.35, 0.2), onFace(f, at, [a, b], 32.7, 0.3, 0.24), onFace(f, at, [a, b], TOP, 0.75, 0.12, "scarrittStone", 0.3), onFace(f, at, [a - 0.05, b + 0.05], TOP + 0.75, 0.16, 0.18, "limestone", 0.36), onFace(f, at, [a, b], 10.4, 0.25, 0.12),
    ]),
    ...TU.flatMap((u) => TW.map((w) => unit(u, w, 32.4, 0.8, 0.8, 2.7, "scarrittStone"))), ...TU.flatMap((u) => TW.map((w) => unit(u, w, 35, 0.94, 0.94, 0.14, "limestone"))),
  ],
  spires: TU.flatMap((u) => TW.map((w) => ({ u, w, y: 35.1, half: 0.36, h: 2.4, tone: "limestone" as const }))),
};

// ---- Middle hall: two storeys between two cross gabled pavilions, two brick chimneys on the east slope
const HW = 573.7, HE = 587.2, PAV = [-167.4, -142.4], north = chimney(-143.6, 583.4, 10.5, 15.2, 0.75, 1.3, "brick", 2), south = chimney(-161.2, 583.4, 10.5, 15.2, 0.75, 1.3, "brick", 2);
const both = [["W", HW], ["E", HE]] as const;
const middleHall: Part = {
  volumes: [hall([-167.4, -142.4], [HW + 0.35, HE - 0.35], 8.85, 4.05), ...PAV.map((c) => hall([c - 4.1, c + 4.1], [HW, HE], 11, 1.95, { ridgeAlong: "w" })), block([-138.6, -136.5], [575.9, 585.8], 8.6), block([-172.2, -171.2], [575, 586], 8.4)],
  parapetGables: both.flatMap(([f, at]) => PAV.map((c) => gable(S, f, at, c, 8.2, 11, 1.95, { kneeler: [1.05, 1.2] }))),
  featureWindows: [
    ...both.flatMap(([f, at]) => [
      ...row(f, at, PAV, 1.75, 2.75, 3, 3, { transomFraction: 0.5, trim: 0.2 }), ...row(f, at, PAV, 5.75, 2.75, 3, 3, { transomFraction: 0.5, trim: 0.2 }), ...row(f, at + (f === "W" ? -PROUD : PROUD), PAV, 11, 1.1, 0.65, 1),
    ]),
    ...row("W", HW + 0.35, [-149.2, -161.1], 1.75, 2.75, 3.15, 4, { transomFraction: 0.5 }), ...row("W", HW + 0.35, [-148.7, -152.1, -155.4, -158.6, -161.9], 5.9, 2.45, 1.4, 2, { transomFraction: 0.5 }), ...row("W", HW + 0.35, [-153.2, -156.8], 2, 2, 0.6, 1),
    ...row("E", HE - 0.35, [-148.6, -152.6, -156.8, -161], 1.75, 2.75, 2.4, 3, { transomFraction: 0.5 }), ...row("E", HE - 0.35, [-148.6, -152.6, -156.8, -161], 5.9, 2.45, 2.2, 3, { transomFraction: 0.5 }),
    ...row("W", 575.9, [-137.5], 2, 1.1, 0.5, 1), ...row("W", 575.9, [-137.5], 4.7, 1, 0.5, 1),
  ],
  slabs: [
    ...both.flatMap(([f, at]) => [...panels(f, at, PAV, 4.5, 2.9, 1.25), ...PAV.flatMap((c) => [-0.95, 0, 0.95].map((d) => unit(c + d, f === "W" ? at - 0.07 : at + 0.07, 4.9, 0.4, 0.08, 0.5, "archivesStone"))), ...PAV.flatMap((c) => [c - 3.7, c + 3.7].flatMap((e) => buttress(S, f, at, e, 0.8, [[4.6, 0.5], [8.6, 0.35], [11.2, 0.2]]))), ...PAV.map((c) => onFace(f, at, [c - 1.7, c + 1.7], 1.4, 0.2, 0.14))]),
    // Limestone door case with side lights
    onFace("W", HW + 0.35, [-157.3, -152.7], 0.9, 3.75, 0.05), onFace("W", HW + 0.35, [-156.3, -153.7], 4.55, 0.2, 0.18),
    ...["W" as const].flatMap((f) => [-146.9, -163].flatMap((c) => downpipe(f, HW + 0.35, c, 8.7))), onFace("W", HW, [-164.2, -145.6], 8.55, 0.22, 0.12, "verdigris"),
    // Terrace walls and the low step at the door
    ...lawnWall([-163.2, 571.3], [-157.6, 571.3], 0.55), ...lawnWall([-152.2, 571.3], [-146, 571.3], 0.55), ...lawnWall([-171, 571.3], [-163.2, 571.3], 0.4), slab([-157, -153], [571.7, 573.9], 0.4, 0.62, "limestone", { facadeGrade: true }),
    ...north.slabs, ...south.slabs,
  ],
  tubes: [...north.tubes, ...south.tubes],
  doors: [door("W", HW + 0.35, -155, 1, 2.05, 3, { arch: 0.75 }), door("E", HE - 0.35, -154.7, 1.6, 1.2, 2.5)],
};

// ---- Wightman Chapel: tall nave, large west window over the portal, low aisles between buttresses
const NN = -178.5, NS = -189.7, BAYS = [556.4, 560.4, 564.4, 568.4, 572.4, 576.4], CC = -184.1, PORT = 551.6;
const nave = [["N", NN], ["S", NS]] as const;
const chapel: Part = {
  volumes: [
    hall([NS, NN], [552, 591], 13.7, 3), hall([-179.5, -176.2], [578.4, 584.6], 11.6, 2, { ridgeAlong: "u" }), hall([-191.6, -188.6], [579, 583.2], 8.2, 1.6, { ridgeAlong: "u" }),
    { ...block([-191.6, -189.6], [557, 579], 4.5), slopeU: 1.4, coping: false, roofColor: "scarrittSlate" }, { ...block([-178.6, -176.5], [553.6, 578.6], 5.8), slopeU: -1.5, coping: false, roofColor: "scarrittSlate" },
    hall([-192.8, -189.4], [552, 557], 7.4, 1.6, { ridgeAlong: "u" }), hall([-187, -180.2], [590.6, 595.6], 10.8, 1.5, { ridgeAlong: "w" }),
  ],
  parapetGables: [gable(S, "W", 552, CC, 11.2, 13.7, 3, { kneeler: [1.2, 0.7], foot: 8.6 }), gable(S, "E", 591, CC, 11.2, 13.7, 3, { kneeler: [1.2, 0.7] }), gable(S, "N", -176.2, 581.5, 6.2, 11.6, 2, { kneeler: [0.9, 0.8] }), gable(S, "S", -192.8, 554.5, 5, 7.4, 1.6, { kneeler: [0.5, 0.2] }),
    gable(S, "E", 595.6, -183.6, 6.8, 10.8, 1.5, { kneeler: [0.8, 0.4] })],
  featureWindows: [
    ...lancets("W", 552 - PROUD, [CC], 5.9, 7.6, 4.7, 5, 2.7, { transomFraction: 0.42, trim: 0.32 }),
    ...nave.flatMap(([f, at]) => lancets(f, at, f === "S" ? [...BAYS, 586.4] : BAYS, 7.6, 5.5, 2.75, 3, 2, { trim: 0.24 })), ...lancets("N", -176.2, [581.5], 6.6, 4.2, 2.3, 3, 1.4), ...lancets("N", NN, [587.6], 7.6, 5.5, 2.4, 3, 1.8),
    ...BAYS.flatMap((c) => [...row("S", -191.6, [c - 0.6, c + 0.6], 2.1, 1.3, 0.55, 1), ...row("N", -176.5, [c - 0.6, c + 0.6], 2.3, 1.15, 0.55, 1)]),
    ...row("W", 552, [-191.2], 3, 1.6, 0.7, 1), ...lancets("S", -192.8, [554.5], 3.2, 2.2, 1.2, 2, 0.6), ...row("E", 595.6, [-185.2, -182], 6.2, 2, 0.8, 1), ...row("E", 595.6, [-185.2, -182], 2.4, 1.6, 0.8, 1),
  ],
  slabs: [
    ...[-188.9, -179.3].flatMap((c) => buttress(S, "W", 552, c, 1, [[5, 0.95], [9.5, 0.7], [13.4, 0.4]])), ...nave.flatMap(([f, at]) => [553, 590].flatMap((c) => buttress(S, f, at, c, 0.95, [[5, 0.9], [9.5, 0.65], [12.8, 0.35]]))),
    ...nave.flatMap(([f, at]) => [558.4, 562.4, 566.4, 570.4, 574.4, 578.2].flatMap((c) => buttress(S, f, at, c, 0.7, [[5.9, 2.4], [9, 0.75], [12.4, 0.45]]))), ...[-188.9, -179.3].flatMap((c) => buttress(S, "E", 591, c, 1, [[5, 0.8], [9.5, 0.55], [12.8, 0.3]])),
    // Portal: limestone case, two doors, blind panels over them
    onFace("W", 552, [-186.4, -181.8], 0.8, 5, 0.4), onFace("W", 552, [-186.6, -181.6], 5.65, 0.25, 0.55), ...[-185.5, -184.6, -183.6, -182.7].map((c) => onFace("W", PORT, [c - 0.33, c + 0.33], 4.75, 0.6, 0.05, "archivesStone")), onFace("W", PORT, [-184.25, -183.95], 1.2, 3.4, 0.06),
    ...[-187.2, -181].map((u) => unit(u, 551.6, 3.2, 0.3, 0.3, 0.55, "iron")), slab([-186.6, -181.6], [549.4, 551.7], 0.7, 0.72, "limestone", { facadeGrade: true }), slab([-187, -181.2], [548.9, 549.5], 0.7, 0.54, "limestone", { facadeGrade: true }),
    onFace("S", -191.6, [557, 579], 4.4, 0.16, 0.12, "verdigris"), onFace("N", -176.5, [553.6, 578.6], 4.2, 0.16, 0.12, "verdigris"),
    // Plant pen behind the east end
    unit(-183, 597.6, 1.5, 1.6, 1.2, 1.4, "recPole"), unit(-185.4, 597.6, 1.5, 1.1, 1.1, 1.1, "recPole"), ...lawnWall([-187.3, 600.2], [-180.6, 600.2], 1.5, 0.35), ...lawnWall([-187.3, 596], [-187.3, 600.2], 1.5, 0.35), ...lawnWall([-180.6, 596], [-180.6, 600.2], 1.5, 0.35),
  ],
  doors: [...[-185.1, -183.1].map((c) => door("W", PORT, c, 1.42, 1.45, 3, { arch: 0.5, name: "Wightman Chapel" })), door("E", 595.6, -183.6, 1.6, 1.1, 2.3, { arch: undefined, pointed: undefined })],
};

// ---- Dining hall and kitchen
const DS = -131, DN = -121.6, DE = 629.4, TALL = [596.6, 600.3, 604, 607.6, 611.2];
const flue = chimney(-120.6, 628.9, 5, 14.7, 1.1, 1.5, "scarrittStone", 2), stack = chimney(-117, 622.6, 8.5, 13.8, 0.9, 2, "brick", 3);
const diningHall: Part = {
  volumes: [
    hall([DS, DN], [591.9, 618.7], 8.4, 3.2), hall([DS, DN], [618.5, DE], 8.4, 3.2, { ridgeAlong: "w" }), hall([-125.4, -108.2], [616.1, DE], 7.4, 3.3, { ridgeAlong: "u" }), hall([-117, -110.8], [607.8, 619.6], 6.2, 2.3, { ridgeAlong: "w" }),
    block([-129.4, -121.7], [DE, 636.9], 2.7),
  ],
  parapetGables: [gable(S, "E", DE, -126.3, 9.4, 8.4, 3.2, { kneeler: [0.7, 0.3] }), gable(S, "E", 618.6, -126.3, 9.3, 8.4, 3.2, { above: 0.12, apex: 0.2, kneeler: [0.2, 0.05], foot: 0 }), gable(S, "W", 591.9, -126.3, 9.4, 8.4, 3.2, { kneeler: [0.7, 0.3] }), gable(S, "N", -108.2, 622.75, 13.3, 7.4, 3.3, { kneeler: [0.9, 0.35] }), gable(S, "W", 607.8, -113.9, 6.2, 6.2, 2.3, { kneeler: [0.8, 0.5] })],
  featureWindows: [
    ...row("S", DS, TALL, 3, 4.5, 2.1, 3, { transomFraction: [0.36, 0.7] }), ...row("S", DS, [625.8], 2.9, 5.2, 2.5, 3, { transomFraction: [0.33, 0.66], trim: 0.24 }), ...row("N", DN, TALL.slice(0, 4), 3, 4.5, 2.1, 3, { transomFraction: [0.36, 0.7] }),
    ...row("E", DE, [-115, -111.3], 3.3, 2.6, 2.1, 2, { transomFraction: 0.5 }), ...row("E", DE, [-115, -111.3], 0.3, 2.1, 1.5, 2), ...row("E", DE, [-113.1], 0.3, 2.1, 0.7, 1), ...row("E", DE, [-118.6], 3.3, 2.6, 1.2, 1, { transomFraction: 0.5 }), ...row("E", DE, [-128.2, -124.6], 3.4, 2.2, 0.9, 1),
    ...row("W", 607.8, [-113.9], 5.9, 1.2, 1.2, 2), ...row("W", 607.8, [-113.9], 2.4, 1.8, 1.4, 2), ...row("N", -108.2, [619.4, 626], 3.3, 2.2, 1.8, 2),
  ],
  slabs: [
    ...TALL.concat(614.8).flatMap((c) => buttress(S, "S", DS, c - 1.82, 0.6, [[4.4, 0.45], [7.6, 0.28]])), ...buttress(S, "S", DS, 628.6, 0.8, [[3.4, 0.6], [7.4, 0.35]]), onFace("S", DS, [592, 613.2], 2.6, 0.2, 0.12), onFace("S", DS, [591.9, DE], 8.1, 0.22, 0.14, "verdigris"),
    ...downpipe("S", DS, 615.4, 8.2), ...downpipe("E", DE, -109.3, 7.2),
    // Loading deck roof: condensers, skylight, pavers
    unit(-128, 631.6, 2.7, 0.9, 1.6, 1.3, "recPole"), unit(-124.6, 631.2, 2.7, 1.2, 1.2, 1.2, "recPole"), unit(-126, 634, 2.7, 1, 1.4, 0.2, "slate"),
    // Service yard beside the parking lot
    ...lawnWall([-109, DE], [-109, 657], 1.5, 0.4), ...lawnWall([-114.2, 640], [-114.2, 657], 1.4, 0.4), ...lawnWall([-114.2, 657], [-109, 657], 1.4, 0.4), unit(-111.7, 650, 1, 2.3, 5.2, 1.5, "recPole"), ...[648, 649.4, 650.8, 652.2].flatMap((w) => [-112.3, -111.1].map((u) => unit(u, w, 2.5, 0.9, 0.9, 0.06, "slate"))),
    ...flue.slabs, ...stack.slabs, unit(-117.4, 626.6, 9, 0.8, 0.8, 1.7, "recPole"),
  ],
  tubes: [...flue.tubes, ...stack.tubes],
  doors: [door("S", DS, 617.9, 1.85, 1.3, 2.4), door("N", -108.2, 622.7, 1.9, 1.7, 2.6), door("E", DE, -119.4, 0.7, 1, 2.1)],
};

// ---- North dormitory range: two storeys, a flat roofed three storey block with the door, a taller gabled end on Grand Avenue
const RW = 604.3, RE = 615.6, PAIRS = [-108.6, -105.8, -101.7, -99, -94.9, -92.2, -80.9, -78.2, -74.1, -71.4, -67.3, -64.6];
const head = oriel("N", -54, 611.5, [4.5, 7.6], 2.9, 0.75, { y: 5, h: 2.2, columns: 2 });
const dormitory: Part = {
  volumes: [
    hall([-111.2, -89.6], [RW, RE], 6.9, 3), hall([-84, -57.8], [RW, RE], 6.9, 3), block([-90.3, -83.6], [RW - 0.35, RE + 0.35], 11.2, { roofColor: "slate" }), hall([-61.3, -54.3], [RW - 0.2, RE + 0.2], 8.3, 1.9, { ridgeAlong: "w" }), hall([-58, -54], [607.4, RE + 0.2], 9.1, 1.5, { ridgeAlong: "u" }), ...head.volumes,
  ],
  parapetGables: [gable(S, "N", -54, 611.5, 8.2, 9.1, 1.5, { kneeler: [2, 1] }), gable(S, "W", RW - 0.2, -57.8, 7, 8.3, 1.9, { kneeler: [1.3, 0.9] }), gable(S, "E", RE + 0.2, -57.8, 7, 8.3, 1.9, { kneeler: [1.3, 0.9] }), gable(S, "S", -111.2, 609.95, 11.3, 6.9, 3, { kneeler: [0.9, 0.5] })],
  featureWindows: [
    ...([["W", RW], ["E", RE]] as const).flatMap(([f, at]) => [...row(f, at, PAIRS, 1.8, 1.5, 1.35, 2), ...row(f, at, PAIRS, 4.5, 1.25, 1.35, 2)]),
    ...row("W", RW - 0.2, [-58], 1.9, 1.6, 2.1, 3), ...row("W", RW - 0.2, [-56.6, -59.2], 4.5, 1.25, 0.9, 1), ...row("W", RW - 0.2, [-58], 7.3, 0.95, 0.9, 1), ...row("E", RE + 0.2, [-59.6, -56.4], 1.8, 1.5, 1.35, 2), ...row("E", RE + 0.2, [-59.6, -56.4], 4.5, 1.3, 1.35, 2), ...row("E", RE + 0.2, [-58], 7.3, 0.95, 1.3, 2),
    ...head.featureWindows, ...row("N", -54, [609, 614], 5, 1.45, 0.9, 1), ...row("N", -54, [609, 614], 2.1, 1.65, 0.95, 1), ...row("N", -54, [611.5], 2.1, 1.65, 1.8, 3), ...row("N", -54, [611.5], 0, 0.85, 1.5, 2), ...row("N", -54, [611.5], 8.1, 1.1, 1.5, 2),
    // Flat block: stair windows on the parking side, one over the door on the lawn side
    ...row("W", RW - 0.35, [-86.9], 8.1, 1.15, 1.3, 2), ...row("W", RW - 0.35, [-86.9], 5.2, 1.2, 1.5, 2), ...row("E", RE + 0.35, [-88.9, -85.1], 8.7, 1.15, 1.3, 2), ...row("E", RE + 0.35, [-85.1], 6.2, 1, 1.4, 2), ...row("E", RE + 0.35, [-88.9], 5.1, 1.2, 1.4, 2), ...row("E", RE + 0.35, [-88.9, -85.1], 2.4, 1.3, 1.4, 2),
    ...row("S", -111.2, [606.2], 5.2, 1.3, 1.3, 2),
  ],
  slabs: [
    ...head.slabs, ...[[-86, 605.6], [-85.8, 606.8], [-87, 608.3], [-88.5, 609.7], [-87, 614.2], [-88.6, 613.7]].map(([u, w], i) => unit(u!, w!, 11.2, 0.8, 0.8, i % 2 ? 0.5 : 0.75, "recPole")), ...([["W", RW], ["E", RE]] as const).flatMap(([f, at]) => [-110.6, -97, -90.7, -83.2, -76.1, -69.3, -62].flatMap((c) => downpipe(f, at, c, 6.8))), ...course([-90.3, -83.6], [RW - 0.35, RE + 0.35], 10.3, 0.22, 0.12),
    onFace("W", RW - 0.35, [-88.4, -85.4], 1, 3.7, 0.12), onFace("W", RW - 0.35, [-88.6, -85.2], 4.65, 0.22, 0.24), ...course([-58, -54], [607.4, RE + 0.2], 1.35, 0.18, 0.1, "N"),
    ...lawnWall([-69, 602.8], [-62.5, 602.8], 0.8, 0.4), ...lawnWall([-82, 602.8], [-73, 602.8], 0.6, 0.4),
    onFace("E", RE, [-64, -61.9], 3.6, 0.2, 0.5), slab([-64.2, -61.7], [RE, RE + 1.7], 0.2, 0.75, "patio", { facadeGrade: true }),
  ],
  doors: [door("W", RW - 0.47, -86.9, 1.45, 1.9, 2.9, { arch: 0.9, glazed: true }), door("E", RE, -62.95, 0.95, 1.1, 2.4, { arch: undefined, pointed: undefined })],
};

// ---- Links over the walks: open pointed arches below, a room above (the campus walks run through at u -174 and -133.4)
const links: Part = {
  volumes: [
    hall([-176.4, -172], [579.7, 584.1], 6.9, 1.3, { y0: 5.6, ridgeAlong: "u" }), hall([-136.7, -129.9], [580.8, 585.5], 7.9, 1.4, { y0: 5.6, ridgeAlong: "u" }), hall([-129, -124.2], [585.2, 592], 7, 1.3, { y0: 5.6, ridgeAlong: "w" }),
  ],
  hoods: [archway("W", 580.8, -133.4, 1.4, 6.6, 4.2, 4.4), archway("E", 585.5, -133.4, 1.4, 6.6, 4.2, 0.1), archway("W", 579.7, -174.1, 1.4, 4.2, 4.2, 4.2), archway("E", 584.1, -174.1, 1.4, 4.2, 4.2, 0.1)],
  featureWindows: [...row("W", 580.8, [-134.4, -132.4], 6.2, 1.1, 0.8, 1), ...row("E", 585.5, [-134.4, -132.4], 6.2, 1.1, 0.8, 1), ...row("W", 579.7, [-174.1], 5.9, 0.8, 1.2, 2), ...row("E", 584.1, [-174.1], 5.9, 0.8, 1.2, 2)],
};

// ---- Grounds
const LAWN = 533.7, walkRing = (u: number, w: number, ru: number, rw: number, n = 28): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [u + ru * Math.cos(a), w + rw * Math.sin(a)]; });
const map = board(-131.6, 540.4, 90, 1.05, { text: "SCARRITT", subtitle: "BENNETT CENTER", bg: "#a9c83c", fg: "#1d2f4e", width: 1.05, height: 1.6, low: 0.25 }), east = board(-153.1, 697.7, 90, 0.9, { text: "SCARRITT-BENNETT", subtitle: "CENTER", bg: "#e9e7df", fg: "#1b1b1d", width: 2, height: 0.75, low: 0.65 });
const drive = board(-69, 597, 0, 1.2, { text: "SCARRITT", subtitle: "BENNETT CENTER", bg: "#a9c83c", fg: "#1d2f4e", width: 0.9, height: 1.35, low: 0.25 });
const siteSlabs: Slab[] = [
  ...([[-131.9, -107.4], [-172.6, -135], [-179.4, -175.4], [-194.5, -187.6], [-208, -197.3]] as Span[]).flatMap(([a, b]) => lawnWall([a, LAWN], [b, LAWN], 0.5)),
  ...map.slabs, ...east.slabs, ...drive.slabs, unit(-107.2, 556.5, 1.2, 1.1, 1.6, 1.5, "limestone"),
];
const sitePaving: Pavement[] = [
  { points: [[-187.4, 535.6], [-179.8, 535.6], [-179.8, 541], [-181.4, 549.2], [-186.8, 549.2], [-187.4, 543]], tone: "patio" }, paved([-114.8, -106.4], [586.8, 600]), paved([-135.9, -131.4], [591.6, 613]), paved([-134.6, -131.4], [613, 620]),
  paved([-157, -153], [566.4, 571.7]), paved([-119, -114.8], [586, 591.8]),
];
// Parking lot between the dormitory, the kitchen and 18th Avenue
const parking = lot([[-40, 619.4], [-40, 632], [-82, 636], [-82, 667], [-108.4, 667], [-108.4, 701], [-115.6, 701], [-115.6, 659.4], [-108.4, 659.4], [-108.4, 619.4]], [
  { across: [631, 636], from: -70, pitch: -2.7, lines: 5, dir: "u" }, { across: [642, 647], from: -88, pitch: -2.7, lines: 6, dir: "u" }, { across: [647, 652], from: -88, pitch: -2.7, lines: 6, dir: "u" }, { across: [661.6, 666.6], from: -86, pitch: -2.7, lines: 8, dir: "u" }, { across: [-108, -103.4], from: 621, pitch: 2.7, lines: 14, dir: "w" }, { across: [-115.4, -110.8], from: 662, pitch: 2.7, lines: 13, dir: "w" },
]);
const terraceRail: Fence[] = [{ points: [[-136, 616.6], [-136, 620.4]], height: 0.9, pitch: 0.4, tone: "iron" }, { points: [[-181, 595.8], [-181, 600]], height: 1.6, pitch: 0.16, tone: "deck" }];

const parts = [westHall, tower, middleHall, chapel, diningHall, dormitory, links];
const all = <K extends keyof Part>(key: K): NonNullable<Part[K]>[number][] => parts.flatMap((p) => (p[key] ?? []) as NonNullable<Part[K]>[number][]);

export const SCARRITT: Massing = scarritt(8.4, {
  volumes: all("volumes") as Volume[],
  parapetGables: all("parapetGables") as Massing["parapetGables"],
  featureWindows: all("featureWindows") as FeatureWindow[],
  slabs: [...(all("slabs") as Slab[]), ...siteSlabs],
  tubes: all("tubes") as Tube[],
  spires: tower.spires, hoods: all("hoods") as Massing["hoods"], doors: all("doors") as Massing["doors"], signs: [...map.signs, ...east.signs, ...drive.signs],
  walks: [
    { points: walkRing(-85, 574.5, 12.6, 18.2), width: 1.6 }, ...[1.4, 2.7, 4, 5.3, 6.6, 7.9, 9.2].map((r) => ({ points: walkRing(-85, 581, r, r, 24), width: 0.28 })), // the oval walk and the grass labyrinth inside it
    { points: [[-97, 586], [-101, 590], [-106.5, 592.5]], width: 1.6 }, { points: [[-106.4, 535.5], [-108.2, 545], [-109.4, 551], [-109.2, 555.6], [-108.6, 575], [-109.6, 587]], width: 1.7 }, { points: [[-109.4, 554.6], [-111.2, 554.6]], width: 1.8 },
    { points: [[-86.9, 604], [-86.9, 599.5], [-86, 592.8]], width: 1.8 }, { points: [[-133.4, 553.1], [-124.2, 553.1]], width: 1.9 }, { points: [[-134.5, 617.8], [-140, 617.8], [-152, 606], [-172.6, 599]], width: 1.6 },
  ],
  patioTables: [[-109.7, 595.2], [-110.4, 597.7], [-112, 596.4]].map(([u, w]) => ({ u: u!, w: w!, y: 1.6, tone: "recWhite" as const, cafe: true as const })),
  pavements: sitePaving, groundPaint: parking, fences: terraceRail,
  plants: [
    ...Array.from({ length: 7 }, (_, i) => ({ kind: "evergreen" as const, u: -137.2, w: 593.4 + i * 1.6, h: 1.4, r: 0.95, seed: i + 1 })), // hedge along the dining terrace
    ...[[-125.6, 556.4], [-125.6, 558], [-125.6, 559.6], [-125.6, 564.4], [-125.6, 566], [-110, 558.6], [-110, 560.4], [-110, 562.2], [-147.4, 572.6], [-162.4, 572.6], [-165.4, 572.6], [-169.6, 572.6], [-112, 548.4], [-122.6, 548.6], [-120, 548], [-114.6, 548]].map(([u, w], i) => ({ kind: "evergreen" as const, u: u!, w: w!, h: 1, r: 0.8, seed: i + 20 })),
  ],
});
