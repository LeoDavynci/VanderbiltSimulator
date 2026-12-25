import type { FittedSign, GardenPlant, Massing, Pavement, Ramp, Stair, Volume } from "./buildingSpecs";
import { rect, run } from "./caterpillarPlaza";
import type { Wall } from "./garlandKit";
import { houseKit, paved, type Point, type Span } from "./smallHouseKit";
import { box } from "./wallBands";

// The two old houses on 24th Avenue North next to the public lot, and the square pavilion by the lot on West End Avenue. Grid 58.1 for the houses,
// 58 for the pavilion: u runs toward 24th Avenue, w toward West End. Plan from the 2026 aerial, heights from the lidar, openings from the street pictures.

const brick = { facade: "brick_nphc_brown", blankFacade: "brick_nphc_brown", roofColor: "aertsonSlate", floors: 1 } as const;
const white = { solidWall: "white", roofColor: "aertsonSlate", floors: 1 } as const;
const slope = "aertsonSlate", stone = "infinityStrip";

// Red brick house, two and a half storeys (way/662269001) --------------------------------------------------------------------------------------
function redHouse(): Massing {
  const { slabs, tubes, beams, part, ground, proud, patch, arch, sash, pipe, kerb, condenser, dumpster, parts } = houseKit();
  const volumes: Volume[] = [], ramps: Ramp[] = [], stairs: Stair[] = [], signs: FittedSign[] = [];
  const FRONT: Wall = { axis: "u", at: -315.55, out: 1 }, BACK: Wall = { axis: "u", at: -326.4, out: -1 }, AISLE: Wall = { axis: "w", at: -306.55, out: 1 }, YARD: Wall = { axis: "w", at: -319.85, out: -1 }, INNER: Wall = { axis: "w", at: -318.3, out: -1 };
  const EAVE = 7.45, TOP = 10.47;
  volumes.push( // a gabled front range, and behind it a hip that carries the flat top; both front slopes lie in one plane
    box([-321.6, -315.55], [-319.85, -306.55], EAVE, { ...brick, roof: "gable", ridge: 3, ridgeAlong: "w", plainRoof: true, rakeTone: "bakerWhite", gableTrim: 0.12, gableTone: "bensonBrick" }),
    box([-326.4, -315.65], [-318.3, -306.6], EAVE + 0.3, { ...brick, roof: "hip", ridge: TOP - EAVE - 0.3, ridgeAlong: "w", mansard: { run: 3.05, deck: "bakerWhite", trim: "bakerWhite", over: 0.02, cornice: 0.1 } }),
    box([-319.35, -317.7], [-320.0, -319.0], 11.1, { ...brick, y0: 3 }), box([-325, -323.4], [-307.65, -306.95], 11.3, { ...brick, y0: 7 }), // chimneys
  );
  part([-323.4, -318.6], [-315.27, -309.63], TOP, TOP + 0.08, "bakerWhite");
  for (const [u, w, y] of [[[-319.5, -317.55], [-320.12, -318.85], 11.1], [[-325.12, -323.28], [-307.77, -306.83], 11.3]] as [Span, Span, number][]) { part(u, w, y, y + 0.14, "catDark"); part([u[0] + 0.3, u[1] - 0.3], [w[0] + 0.25, w[1] - 0.25], y + 0.14, y + 0.35, "catRust"); }
  for (const [w, to] of [[-318.6, -315.27], [-306.3, -309.63]] as const) beams.push({ from: [-326.7, w, EAVE + 0.05], to: [-323.42, to, TOP + 0.03], width: 0.22, depth: 0.05, tone: "stadiumCharcoal" }); // hip shingles
  // Eaves of the rear part, white cornice and gutters.
  ramps.push({ u: [-326.78, -321.92], w: [-306.65, -306.2], axis: "w", y: [EAVE + 0.36, EAVE - 0.02], canopyThickness: 0.08, tone: slope }, { u: [-326.78, -321.95], w: [-318.72, -318.25], axis: "w", y: [EAVE - 0.02, EAVE + 0.36], canopyThickness: 0.08, tone: slope }, { u: [-326.78, -326.35], w: [-318.72, -306.2], y: [EAVE - 0.02, EAVE + 0.36], canopyThickness: 0.08, tone: slope });
  for (const [f, x, out] of [[AISLE, [-326.7, -321.5], 0.32], [INNER, [-326.7, -321.6], 0.4], [BACK, [-318.65, -306.25], 0.35], [FRONT, [-319.95, -306.45], 0.32]] as [Wall, Span, number][]) { proud(f, x, [0, out - 0.1], EAVE - 0.4, EAVE - 0.18, "bakerWhite"); proud(f, x, [0, out], EAVE - 0.18, EAVE - 0.06, "bakerWhite"); }
  for (const s of [AISLE, YARD]) for (const u of [-315.6, -321.5]) proud(s, [u - 0.28, u + 0.28], [0, 0.12], EAVE - 0.4, EAVE - 0.06, "bakerWhite"); // cornice returns on the gable ends
  // Dormers: three with hipped caps to the street, one wide blank one to the back.
  for (const w of [-309.4, -313.05, -316.8]) {
    volumes.push(box([-318.7, -316.15], [w - 0.6, w + 0.6], 9.6, { ...white, y0: 7.85, roof: "hip", ridge: 0.42, ridgeAlong: "u" })); part([-318.75, -315.98], [w - 0.76, w + 0.76], 9.26, 9.38, "bakerWhite");
    const f: Wall = { axis: "u", at: -316.15, out: 1 }, mid = w === -313.05; sash(f, w, mid ? 8.2 : 8.68, 0.74, mid ? 1.14 : 0.66, { lights: 3, frame: 0.05, sill: false });
    if (!mid) for (let y = 8.12; y < 8.6; y += 0.12) patch(f, [w - 0.37, w + 0.37], y, y + 0.05, "zerfossUnit", 0.03);
    for (const s of [-1, 1] as const) patch({ axis: "w", at: w + s * 0.6, out: s }, [-318.6, -316.32], 8, 9.4, "stadiumCharcoal", 0.03);
  }
  volumes.push(box([-325.95, -322.9], [-313.65, -311.65], 9.6, { ...white, y0: 7.9, roof: "hip", ridge: 0.78, ridgeAlong: "u" }));
  // Sash windows, white frames and sills. The aisle side was read off the street picture, the yard side off the Earth picture.
  const pale = { lights: 3 } as const;
  for (const w of [-309.3, -313, -316.7]) sash(FRONT, w, 5.55, 1.05, 1.62, pale);
  for (const [u, y, width, h] of [[-317.35, 5.35, 0.85, 1.75], [-317.35, 2.15, 0.85, 1.72], [-320.05, 3.6, 1.05, 2.2], [-321.65, 4.05, 0.5, 1.7], [-322.55, 2.65, 0.85, 1.25], [-324.65, 5.35, 0.95, 1.75]] as const) sash(AISLE, u, y, width, h, pale); sash({ ...AISLE, at: AISLE.at + 0.1 }, -318.3, 8, 0.5, 1.1, { lights: 1 }); // attic light in the gable, whose face stands proud
  for (const u of [-316.7, -320.6]) for (const y of [5.35, 2.2]) sash(YARD, u, y, 0.85, 1.7, pale); sash(INNER, -324.6, 5.35, 0.9, 1.6, pale);
  for (const [w, y] of [[-317.4, 5.35], [-315.3, 5.35], [-317.4, 1.9], [-314.2, 1.9], [-312.2, 5.35]] as const) sash(BACK, w, y, 0.95, 1.65, pale);
  // Stone foot, downpipes with their boxes.
  proud(AISLE, [-326.4, -315.5], [0, 0.05], -0.6, 1.15, stone); proud(BACK, [-318.3, -311], [0, 0.05], -0.6, 1, stone); proud(YARD, [-321.6, -315.5], [0, 0.05], -0.4, 1.15, stone); proud(INNER, [-326.4, -321.6], [0, 0.05], -0.5, 1.05, stone);
  proud(AISLE, [-316.9, -316.4], [0, 0.08], 0.75, 1.1, "bakerWhite");
  for (const w of [-306.75, -319.65]) { part([-315.5, -315.28], [w - 0.16, w + 0.16], 6.45, 6.7, "bakerWhite"); pipe([[-315.4, w, 7.1], [-315.4, w, 1]], "bakerWhite", 0.06); } pipe([[-326.52, -316.4, 7.1], [-326.52, -316.4, 0.2]], "bakerWhite", 0.06); pipe([[-326, -306.45, 7.1], [-326, -306.45, 0.4]], "bakerWhite", 0.05);

  // Street porch: open bay on round columns, the rest closed in brick under a band of windows, one flat roof.
  const PORCH: Wall = { axis: "u", at: -312.35, out: 1 }, ROOM: Wall = { axis: "w", at: -311.35, out: 1 }, FLOOR = 1.36;
  volumes.push(box([-315.6, -312.35], [-319.3, -311.35], 3.96, brick));
  part([-315.6, -312.2], [-319.4, -307], 3.95, 4.28, "bakerWhite"); part([-315.6, -312.05], [-319.52, -306.88], 4.28, 4.42, "bakerWhite"); part([-315.55, -312.2], [-319.4, -307], 4.42, 4.45, "stadiumCharcoal");
  proud(PORCH, [-319.35, -311.3], [0, 0.07], 2.95, 3.96, "bakerWhite"); proud(ROOM, [-314.1, -312.3], [0, 0.07], 2.95, 3.96, "bakerWhite"); proud({ ...ROOM, at: -319.3, out: -1 }, [-315.4, -312.3], [0, 0.07], 2.95, 3.96, "bakerWhite");
  for (let i = 0; i < 6; i++) sash({ ...PORCH, at: -312.28 }, -312 - i * 1.32, 3.06, 1.1, 0.76, { frame: 0.03, sill: false, single: true, glass: "garlandDarkGlass" }); sash({ ...ROOM, at: -311.28 }, -313.2, 3.06, 1.2, 0.76, { frame: 0.03, sill: false, single: true, glass: "garlandDarkGlass" }); for (const u of [-313.2, -314.6]) sash({ axis: "w", at: -319.37, out: -1 }, u, 3.06, 1.1, 0.74, { frame: 0.03, sill: false, glass: "garlandDarkGlass" });
  proud(PORCH, [-319.4, -311.3], [0, 0.12], 2.87, 2.95, "garlandGableBrick"); proud(PORCH, [-319.35, -311.3], [0, 0.05], 0.3, 1.25, stone);
  part([-315.6, -312], [-311.4, -306.8], 0.2, FLOOR - 0.12, stone); part([-315.6, -311.95], [-311.4, -306.75], FLOOR - 0.12, FLOOR, "infinityWalk");
  for (const [u, w] of [[-312.4, -307.3], [-312.4, -307.95], [-312.4, -311.05], [-315.35, -307.3]] as const) { part([u - 0.2, u + 0.2], [w - 0.2, w + 0.2], FLOOR, FLOOR + 0.12, "bakerWhite"); tubes.push({ from: [u, w, FLOOR + 0.1], to: [u, w, 3.85], radius: 0.17, endRadius: 0.14, tone: "bakerWhite" }); part([u - 0.2, u + 0.2], [w - 0.2, w + 0.2], 3.83, 3.96, "bakerWhite"); }
  for (const w of [[-309, -307.9], [-312.2, -311.1]] as Span[]) { part([-312, -311.15], w, 0.4, 1.16, stone); part([-312, -311.1], [w[0] - 0.05, w[1] + 0.05], 1.16, 1.26, "infinityStrip"); }
  stairs.push({ u: -311.95, w: -310.05, width: 2.05, y0: 0.9, rise: FLOOR - 0.9, risers: 3, tread: 0.3, tone: "infinityWalk", bare: true, landing: 0.02 });
  proud(FRONT, [-310.45, -308.25], [0, 0.06], FLOOR, 3.42, "bakerWhite"); for (const s of [-1, 1]) sash({ ...FRONT, at: -315.49 }, -309.35 + s * 0.82, 2.05, 0.3, 1.2, { frame: 0.02, sill: false, single: true, lights: 1 }); for (const y of [2.45, 2.85]) for (const s of [-1, 1]) patch(FRONT, [-309.5 + s * 0.82, -309.2 + s * 0.82], y, y + 0.04, "bakerWhite", 0.17);
  arch(FRONT, -309.35, 1.12, 3.42, 0.5, "bakerWhite", 0.08); arch(FRONT, -309.35, 1, 3.47, 0.4, "garlandDarkGlass", 0.1); // fanlight with its spokes
  for (const [a, y] of [[-0.8, 3.68], [-0.42, 3.82], [0, 3.86], [0.42, 3.82], [0.8, 3.68]] as const) beams.push({ from: [-315.42, -309.35, 3.46], to: [-315.42, -309.35 + a, y], width: 0.05, depth: 0.04, tone: "bakerWhite" });
  for (const s of [-1, 1]) patch(FRONT, [-309.35 + s * 0.53 - 0.05, -309.35 + s * 0.53 + 0.05], FLOOR, 3.42, "bakerWhite", 0.2); patch(FRONT, [-309.83, -308.87], FLOOR, 3.36, "stvPrecast", 0.1); // grey door with six panels
  for (const s of [-1, 1]) for (const [y, h] of [[1.5, 0.55], [2.2, 0.6], [2.95, 0.3]] as const) patch(FRONT, [-309.35 + s * 0.22 - 0.15, -309.35 + s * 0.22 + 0.15], y, y + h, "infinityStrip", 0.12); proud(FRONT, [-308.99, -308.94], [0.1, 0.17], 2.3, 2.5, "catDark");
  tubes.push({ from: [-314.9, -311.2, 2.9], to: [-314.9, -311.2, 3.2], radius: 0.09, tone: "catYellow" }); // porch lantern

  // White rear porch over two floors, windows round the top, lattice at the foot; steps and slab beside it.
  volumes.push(box([-328.85, -326.35], [-310.8, -306.95], 7.35, { ...white, roof: "hip", ridge: 0.4, ridgeAlong: "w", roofColor: "bakerWhite" }));
  const REAR: Wall = { axis: "u", at: -328.85, out: -1 }, SIDE: Wall = { axis: "w", at: -306.95, out: 1 }, IN: Wall = { axis: "w", at: -310.8, out: -1 };
  for (const w of [-310.05, -308.9, -307.7]) sash(REAR, w, 5.75, 0.8, 1.05, { lights: 3 }); for (const u of [-327.05, -328.15]) { sash(SIDE, u, 5.75, 0.75, 1.05, { lights: 3 }); sash(IN, u, 5.75, 0.75, 1.05, { lights: 3 }); }
  for (const [f, x] of [[REAR, [-310.8, -306.95]], [SIDE, [-328.85, -326.6]]] as [Wall, Span][]) { for (let y = 1.1; y < 5.4; y += 0.4) patch(f, x, y, y + 0.03, "infinityJoint"); for (let k = x[0] + 0.12; k < x[1] - 0.2; k += 0.36) patch(f, [k, k + 0.22], 0.15, 0.65, "zerfossUnit"); }
  stairs.push({ u: -327.7, w: -306.95, axis: "w", width: 1.9, y0: 0.05, rise: 0.8, risers: 4, tread: 0.22, tone: "bakerWhite", bare: true, landing: 0.02 }); proud(SIDE, [-328.1, -327.25], [0, 0.05], 0.85, 2.9, "infinityStrip");

  // Yard between the houses: pergola, sail, board fence round the back patio, counter, table, chairs.
  const G = 0.45, shed = (path: [number, number][], h: number, tone: "woodOrange" | "hospUmber"): void => { slabs.push(...run(path, 0.07, { onGround: true, h, tone }, 2.4)); };
  for (const w of [-321.1, -318.75]) part([-326.5, -322], [w - 0.05, w + 0.05], 2.75, 2.93, "bakerWhite"); for (let u = -326.4; u < -321.95; u += 0.4) part([u - 0.03, u + 0.03], [-321.35, -318.5], 2.93, 3.06, "bakerWhite"); for (let w = -321; w < -318.7; w += 0.38) part([-326.55, -321.95], [w - 0.02, w + 0.02], 3.06, 3.1, "bakerWhite");
  for (const u of [-326.3, -322.2]) for (const w of [-321.1, -318.85]) part([u - 0.06, u + 0.06], [w - 0.06, w + 0.06], 0, 2.75, "bakerWhite");
  shed([[-326.6, -324.05], [-329.15, -324.05], [-329.15, -318.15], [-326.5, -318.15]], 2.25, "woodOrange"); shed([[-313.9, -324.1], [-313.9, -319.4]], 1.75, "hospUmber");
  ground(-326.6, -318.7, 0.7, 1.2, 0.9, "bakerWhite"); ground(-328.6, -319.6, 0.75, 2.6, 0.9, "bakerWhite"); ground(-328.7, -321.4, 0.6, 0.55, 0.9, "catDark"); tubes.push({ from: [-327.15, -321.1, 0.5], to: [-327.15, -321.1, 0.95], radius: 0.42, tone: "infinityStrip" });
  for (const [u, w] of [[-321.3, -323], [-322.4, -322.85], [-322.2, -321.7]] as const) { ground(u, w, 0.6, 0.6, 0.42, "medTeal"); ground(u, w - 0.27, 0.6, 0.07, 0.8, "medTeal"); } ground(-321.2, -322.35, 0.5, 0.5, 0.4, "zerfossUnit");
  // Condenser and timbers behind, bin on the drive, green street cabinet, two boards in the grass, kerbs, edging of the pad, brush on the verge.
  condenser(-327.75, -315.7, 0.1); kerb([[-329, -317.2], [-329, -314.2]], "bakerWhite", 0.2, 0.15); dumpster(-332.4, -310.1, 45, "catDark", "zerfossUnit"); ground(-304.75, -310.2, 0.55, 1.6, 0.75, "calhounOlive"); for (const u of [-309.2, -309.65]) ground(u, -306.5, 0.3, 1.9, 0.12, "catRust");
  kerb([[-329.8, -304.9], [-303.5, -304.9]], "infinityStrip"); kerb([[-304.2, -315], [-304.2, -311.85], [-310, -311.85]], "catRust", 0.38, 0.2); kerb([[-303.5, -320.95], [-311.8, -320.95]], "infinityStrip", 0.12);
  ground(-317.04, -305.9, 0.06, 0.06, 2.7, "zerfossUnit"); for (const [y0, height, text] of [[2.85, 0.5, "NO\nPARKING"], [2.4, 0.38, "TOW ZONE"]] as const) signs.push({ u: -317, w: -305.9, y0, width: 0.38, height, text, bg: "#f4f1ee", fg: "#b03a36", border: "#b03a36" });
  const plants: GardenPlant[] = [...[[-300.5, -314.6], [-300.7, -313], [-300.4, -311.6], [-300.6, -310.1]].map(([u, w], i): GardenPlant => ({ kind: "twigShrub", u: u!, w: w!, h: 0.8, r: 1, seed: 1400 + i })), { kind: "abelia", u: -312.6, w: -320.4, h: 0.9, r: 0.7, seed: 1405 }, { kind: "abelia", u: -311.6, w: -322.4, h: 1, r: 0.9, seed: 1406 }];
  const pavements: Pavement[] = [
    paved(rect(-311.9, -303.4, -320.85, -311.95), "loewsDeck"), paved(rect(-303.4, -299.6, -320.5, -316), "catBuff"), // parking pad and its apron
    paved(rect(-310.1, -303.4, -309.5, -307.9), "infinityWalk"), paved(rect(-312, -310.1, -311.95, -307.6), "infinityWalk"),
    paved(rect(-340.3, -299.6, -304.8, -298.9), "sportsplexAsphalt"), // aisle past the house
    paved([[-331, -304.9], [-339.9, -304.9], [-339.9, -324], [-337.2, -324], [-337.2, -336.8], [-333.5, -336.4], [-331.4, -333], [-331.4, -314], [-333.2, -311], [-333, -307]], "deckWorn"), // gravel drive
    paved(rect(-330, -329, -307, -304.9), "infinityWalk"), paved(rect(-329.1, -326.4, -324, -318.2), "deckStain"), paved(rect(-326.5, -314, -324, -319.9), "deckStain"),
  ];
  return {
    grid: 58.1, baseH: 0, closedEaves: true, volumes, ramps, stairs, signs, plants, pavements, ...parts(),
    sails: [{ points: [[-322.6, -321.3, 3], [-326.4, -323.9, 2.9], [-326.45, -321.3, 3]], foot: G, tone: "sportsplexCream" }],
    patioTables: [{ u: -316, w: -322.6, y: 0.65, tone: "zerfossUnit", cafe: true, arms: true, shade: "umbrellaGreen" }],
    doors: [{ u: -315.49, w: -309.35, y: FLOOR, width: 0.96, height: 2, visual: false }],
  };
}

// Brick bungalow (way/662268971) --------------------------------------------------------------------------------------------------------------
function bungalow(): Massing {
  const { beams, part, ground, proud, patch, arch, sash, pipe, condenser, parts } = houseKit();
  const volumes: Volume[] = [], signs: FittedSign[] = [], EAVE = 3.95, FLOOR = 1.22;
  const FRONT: Wall = { axis: "u", at: -313.75, out: 1 }, BACK: Wall = { axis: "u", at: -328.2, out: -1 }, LOT: Wall = { axis: "w", at: -335.4, out: -1 }, YARD: Wall = { axis: "w", at: -324.35, out: 1 }, BAY: Wall = { axis: "w", at: -323.85, out: 1 }, GABLE: Wall = { axis: "u", at: -310.65, out: 1 };
  volumes.push(
    box([-328.2, -313.75], [-335.4, -324.35], EAVE, { ...brick, roof: "hip", ridge: 2.65, ridgeAlong: "u" }),
    box([-324.35, -322.4], [-331.35, -328.25], 5.8, { ...white, y0: 5.6, roof: "gable", ridge: 0.7, ridgeAlong: "u", plainRoof: true, eaveOver: 0.02, gableTone: "slate", rakeTone: "bakerWhite", gableTrim: 0.08 }), // gablet at the back of the ridge
    box([-317, -310.75], [-330.7, -324.35], EAVE, { ...white, y0: 3.7, roof: "gable", ridge: 1.4, ridgeAlong: "u", plainRoof: true, gableTone: "white", rakeTone: "bakerWhite", gableTrim: 0.16 }),
    { ...box([-322.9, -319.6], [-324.35, -323.85], EAVE - 0.02, brick), outline: [[-319.6, -324.35], [-320.4, -323.85], [-322.1, -323.85], [-322.9, -324.35]] },
    box([-317.2, -316.4], [-325.4, -324.6], 6.6, { ...brick, y0: 3.8 }), box([-311.35, -310.8], [-330.75, -330.1], 3.7, brick), // chimney, brick pier of the porch
  );
  part([-317.3, -316.3], [-325.5, -324.5], 6.6, 6.72, "catDark"); part([-317, -316.6], [-325.2, -324.8], 6.72, 6.9, "catDark");
  for (const [a, b] of [[[-328.5, -335.7, EAVE], [-322.68, -329.88, 6.6]], [[-328.5, -324.05, EAVE], [-322.68, -329.88, 6.6]], [[-322.68, -329.88, 6.6], [-319.28, -329.88, 6.6]], [[-313.45, -335.7, EAVE], [-319.28, -329.88, 6.6]], [[-318, -327.52, 5.35], [-310.65, -327.52, 5.35]]] as [Point, Point][]) beams.push({ from: [a[0], a[1], a[2] + 0.02], to: [b[0], b[1], b[2] + 0.02], width: 0.22, depth: 0.06, tone: "stadiumCharcoal" }); // ridge and hip shingles
  // White gutters and the pale foundation.
  for (const [u, w] of [[[-313.5, -313.38], [-335.7, -331]], [[-328.55, -328.45], [-335.7, -324]], [[-328.5, -313.45], [-335.78, -335.68]], [[-328.5, -310.7], [-324.07, -323.97]]] as [Span, Span][]) part(u, w, EAVE - 0.08, EAVE + 0.03, "bakerWhite");
  proud(BACK, [-335.4, -324.35], [0, 0.04], -0.6, 0.85, "infinityStrip"); proud(LOT, [-328.2, -313.75], [0, 0.04], -0.6, 0.9, "infinityStrip"); proud(YARD, [-328.2, -313.75], [0, 0.04], -0.6, 0.9, "infinityStrip");
  // Openings: front ones measured, side and back ones partly hidden by trees and estimated.
  const cream = { trim: "sportsplexCream", lights: 3 } as const;
  sash(FRONT, -326.95, 1.85, 0.98, 1.62, cream); for (const w of [-332.4, -333.4]) sash(FRONT, w, 1.85, 0.86, 1.65, cream);
  for (const u of [-316.6, -320, -323.4, -326.6]) sash(LOT, u, 1.85, 0.95, 1.5, cream); for (const u of [-315.6, -325.8]) sash(YARD, u, 1.85, 0.9, 1.5, cream); sash(BAY, -321.25, 1.85, 1.3, 1.5, cream);
  for (const [w, width, h] of [[-333.6, 0.95, 1.4], [-330.8, 0.55, 0.75], [-327.2, 0.95, 1.4]] as const) sash(BACK, w, 3.3 - h, width, h, cream);
  // Porch: boarded gable with an arched louvre, a low arch over the opening, square tapered posts.
  for (const y of [4.12, 4.34, 4.56, 4.78, 5, 5.2]) { const half = (EAVE + 1.35 - y) / 1.4 * 3.3; patch(GABLE, [-327.52 - half, -327.52 + half], y, y + 0.035, "infinityJoint"); }
  proud(GABLE, [-327.9, -327.15], [0, 0.05], 4.3, 4.95, "bakerWhite"); arch(GABLE, -327.52, 0.375, 4.93, 0.2, "bakerWhite", 0.05); patch(GABLE, [-327.82, -327.22], 4.36, 4.93, "catDark", 0.085); arch(GABLE, -327.52, 0.3, 4.92, 0.15, "catDark", 0.085); for (let y = 4.42; y < 5; y += 0.13) patch(GABLE, [-327.82, -327.22], y, y + 0.05, "bakerWhite", 0.115);
  proud(GABLE, [-330.1, -324.35], [-0.2, 0.02], 3.45, 3.72, "bakerWhite");
  for (let i = 0; i < 16; i++) { const m = -1 + (i + 0.5) / 8; proud(GABLE, [-327.22 + (m - 0.0625) * 2.87, -327.22 + (m + 0.0625) * 2.87], [-0.2, 0.02], 3.02 + 0.42 * Math.sqrt(1 - m * m), 3.46, "bakerWhite"); } // low arch under it
  part([-313.75, -310.7], [-330.8, -324.3], 0, FLOOR, "garlandGableBrick"); part([-310.7, -310.35], [-330.6, -324.6], 0, FLOOR - 0.16, "infinityStrip");
  for (const [u, w] of [[-310.95, -324.6], [-313, -324.6], [-310.95, -329.95], [-313.5, -330.45]] as const) { part([u - 0.17, u + 0.17], [w - 0.17, w + 0.17], FLOOR, FLOOR + 0.3, "bakerWhite"); part([u - 0.12, u + 0.12], [w - 0.12, w + 0.12], FLOOR + 0.3, 3.5, "bakerWhite"); part([u - 0.16, u + 0.16], [w - 0.16, w + 0.16], 3.4, 3.72, "bakerWhite"); }
  pipe([[-310.7, -330.95, 3.85], [-310.7, -330.95, 1]], "bakerWhite"); pipe([[-313.55, -335.3, 3.85], [-313.55, -335.3, 1]], "bakerWhite"); part([-313.7, -313.55], [-328.15, -328], 2.95, 3.15, "catYellow"); // downpipes, lamp by the door
  // Pipes on the roof, condenser, green sign board on two posts. The sign names a private person, so only the trade and the street number are drawn.
  for (const [u, w, y, top] of [[-320.7, -332.8, 5, 5.75], [-321.7, -330.7, 5.9, 6.5], [-318.2, -329.9, 6, 6.6], [-326, -330.2, 4.8, 5.4], [-326.2, -331.2, 4.8, 5.3]] as const) pipe([[u, w, y], [u, w, top]], u < -325 ? "catDark" : "bakerWhite", 0.09);
  condenser(-329.1, -325.1, 0.35);
  for (const w of [-333.72, -335.18]) ground(-304.8, w, 0.12, 0.12, 2.75, "hospUmber"); ground(-304.8, -334.45, 0.07, 1.3, 1.25, "umbrellaGreen", 1.15); ground(-304.8, -334.45, 0.07, 0.9, 0.14, "umbrellaGreen", 2.4);
  signs.push({ u: -304.75, w: -334.45, y0: 2.1, width: 1.2, height: 0.95, text: "CONSULTING\nGROUP\n209 24TH AVE N", bg: "transparent", fg: "#f3f6f0", border: "#f3f6f0" });
  const plants: GardenPlant[] = [[-311.9, -331.6], [-312.9, -331.3], [-313, -334.9]].map(([u, w], i) => ({ kind: "evergreen", u: u!, w: w!, h: 0.7, r: 0.6, seed: 1410 + i }));
  const pavements: Pavement[] = [paved(rect(-310.4, -303.4, -333.2, -331.9), "catDeck"), paved(rect(-313.7, -310.4, -333.2, -330.9), "catDeck"), paved(rect(-301.4, -299.6, -333.1, -332.2), "catDeck")];
  return { grid: 58.1, baseH: 0, closedEaves: true, volumes, signs, plants, pavements, ...parts(), doors: [{ u: FRONT.at, w: -329, y: FLOOR, width: 0.98, height: 2.1, glazed: true, paint: "green" }] };
}

// Square pavilion on posts, dark green roof with white hips and patches (way/662268975). Post count and counter are estimated. ----------------------
function pavilion(): Massing {
  const { part, ground, beams, parts } = houseKit(), u: Span = [-351.8, -346.3], w: Span = [-256.2, -250.8], um = (u[0] + u[1]) / 2, wm = (w[0] + w[1]) / 2, EAVE = 2.75, TOP = 4.3;
  for (const a of [u[0] + 0.2, um, u[1] - 0.2]) for (const b of [w[0] + 0.2, wm, w[1] - 0.2]) if (a !== um || b !== wm) part([a - 0.08, a + 0.08], [b - 0.08, b + 0.08], -0.6, EAVE, "bakerWhite");
  ground(um, w[0] + 0.25, 5, 0.2, 1, "hospUmber"); ground(u[0] + 0.25, wm, 0.2, 5, 1, "hospUmber"); ground(um, w[1] - 0.25, 5, 0.2, 1, "hospUmber");
  const apex: Point = [um, wm, TOP + 0.03], R = 0.3;
  for (const a of [u[0] - R, u[1] + R]) for (const b of [w[0] - R, w[1] + R]) beams.push({ from: [a, b, EAVE + 0.03], to: apex, width: 0.3, depth: 0.06, tone: "bakerWhite" });
  const at = (s: number, t: number): number => EAVE + (TOP - EAVE) * t + 0.02 * s;
  for (const s of [-1, 1]) for (const k of [-1.5, 1.5]) { // white patches at the foot of each slope
    const du = (u[1] - um + R), dw = (w[1] - wm + R);
    beams.push({ from: [um + s * du, wm + k, at(1, 0)], to: [um + s * du * 0.66, wm + k, at(1, 0.34)], width: 0.85, depth: 0.05, tone: "bakerWhite" }, { from: [um + k, wm + s * dw, at(1, 0)], to: [um + k, wm + s * dw * 0.66, at(1, 0.34)], width: 0.85, depth: 0.05, tone: "bakerWhite" });
  }
  return { grid: 58, baseH: 0, volumes: [box(u, w, EAVE, { solidWall: "white", y0: EAVE - 0.18, roof: "hip", ridge: TOP - EAVE, ridgeAlong: "u", roofColor: "umbrellaGreen", floors: 1 })], pavements: [paved(rect(u[0], u[1], w[0], w[1]), "catBuff")], ...parts() };
}

export const RED_BRICK_HOUSE = redHouse(), BRICK_BUNGALOW = bungalow(), LOT_PAVILION = pavilion();
