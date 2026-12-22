import type { FeatureWindow, FittedBeam, Massing, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { PLANT_GRID, plantFence, plantGates, bar, box, boards, plainWindow, rim, skin, steelStair, unit } from "./plantKit";

// Chilled water and generator plant on 24th Ave (way/544662576, no OSM name) and the walled switchyard that fills the south half of its
// OSM outline. Photos: data/reference/plant-west (Google Earth October 2025, Street View January 2025). The roof is 13.3 m by lidar.

const BRICK = "brick_mcn_plain", PANEL = "panel_plant", SHUTTER = "shutter_plant", BOARDS = "board_plant_fence";
const TOP = 13.3, BASE = 4.1; // roof, and the top of the brick base under the pale panels
const STREET = -290.3, INNER = -275, EAST = -254.5, NORTH = 176.1, SOUTH = 211.9;
const GROUND = 2.3; // level of the switchyard gravel above the base

type Span = [number, number];
const flat = (u: Span, w: Span, eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", facade: BRICK, bands: [], roofColor: "recWhite", ...extra });

const outline: [number, number][] = [[INNER, NORTH], [-257.4, NORTH], [-257.4, 195.3], [EAST, 195.3], [EAST, SOUTH], [INNER, SOUTH]];
const volumes: Volume[] = [
  flat([STREET, INNER], [182.2, 212.6], TOP),
  flat([STREET, -272.8], [212.6, 218.5], 10.5), // lower annex, its street wall carried up as a parapet
  flat([INNER, -257.4], [NORTH, 195.3], BASE), flat([INNER, EAST], [195.3, SOUTH], BASE),
  flat([INNER, EAST], [NORTH, SOUTH], TOP, { outline, y0: BASE, facade: PANEL, roofColor: "plantRust" }),
  flat([-270.2, -263], [208.5, SOUTH], TOP + 1.8, { y0: TOP, solidWall: "stadiumTan", roofColor: "plantRust" }),
  flat([-276.6, -268.9], [223.4, 229.6], 5.7), // switchyard hut
];

// Tall slit windows: one dark pane strip in a white frame, crossed by four uneven bars (Street View from 24th Ave).
const SLIT = { y: 4.2, height: 6.9, width: 1.15, bars: [0.27, 0.42, 0.63, 0.79] };
const streetSlits = [186.2, 190.1, 193.9, 197.9, 207.8], northSlits = [-279.9, -284.2];
const slits: FeatureWindow[] = [
  ...streetSlits.map((w) => ({ u: STREET, w, flip: true })), ...northSlits.map((u) => ({ u, w: 182.2, axis: "w" as const, flip: true })),
].map((at) => ({ ...plainWindow(at, SLIT.y, SLIT.width, SLIT.height, "stadiumWhite"), transomFraction: SLIT.bars[0] }));
const slitBars: Slab[] = SLIT.bars.slice(1).flatMap((t) => {
  const y = SLIT.y + SLIT.height * t, half = SLIT.width / 2;
  return [...streetSlits.map((w) => box([STREET - 0.11, STREET], [w - half, w + half], y, y + 0.05, "stadiumWhite")),
    ...northSlits.map((u) => box([u - half, u + half], [182.09, 182.2], y, y + 0.05, "stadiumWhite"))];
});

const walls: Slab[] = [
  ...slitBars,
  // Open brick panels: a tall one between the last two windows, small ones over them, and one above the street shutter.
  skin([STREET - 0.05, STREET], [201.2, 204.6], 2, 11.2, "screen_plant_brick"),
  ...[186.2, 190.1, 193.9, 197.9, 202.9, 207.8].map((w) => skin([STREET - 0.05, STREET], [w - 0.6, w + 0.6], 11.6, 12.6, "screen_plant_brick")),
  skin([STREET - 0.05, STREET], [212.9, 215.9], 7, 10.4, "screen_plant_brick"), skin([STREET - 0.05, STREET], [213.8, 215], 10.9, 11.7, "screen_plant_brick"),
  skin([STREET - 0.08, STREET], [212.9, 215.9], 1.6, 6.5, SHUTTER),
  skin([STREET, STREET + 0.3], [212.6, 218.5], 10.5, 12.4, BRICK), box([STREET, STREET + 0.3], [212.6, 218.5], 12.35, 12.5, "recWhite"),
  skin([STREET + 0.3, STREET + 2.4], [218.2, 218.5], 10.5, 12.4, BRICK), box([STREET + 0.3, STREET + 2.4], [218.2, 218.5], 12.35, 12.5, "recWhite"),
  ...rim([STREET + 0.4, -272.8], [212.6, 218.5], 10.5, "recWhite", 0.3, 0.25),
  // North corner by the yard gate: louvre and downpipes on the brick wing.
  skin([-277.7, -275.5], [182.12, 182.2], 0.8, 3.3, SHUTTER),
  box([INNER - 0.2, INNER], [179.25, 179.65], 4.35, 4.6, "recIron"),
  box([INNER - 0.21, INNER - 0.2], [179.3, 179.6], 4.4, 4.54, "recWhite"),
  box([INNER - 0.12, INNER], [180.75, 181.05], 2.34, 2.54, "recWhite"), // door placard
  ...[-278, -282.1].map((u) => box([u - 0.07, u + 0.07], [182.04, 182.2], 0.2, 12.9, "recIron")),
  // Brick strips between the pale panels, and louvres in the base under them.
  skin([INNER - 0.05, INNER], [178.9, 180], BASE, 12, BRICK),
  ...[-259.3, -263.7, -267.8, -271.7].flatMap((u) => [skin([u - 0.75, u + 0.75], [NORTH - 0.05, NORTH], BASE, 12, BRICK),
    skin([u - 0.9, u + 0.9], [NORTH - 0.06, NORTH], 1.1, 2.9, SHUTTER), box([u + 1.6, u + 1.8], [NORTH - 0.2, NORTH], 0.4, 12.6, "recUnit")]),
  ...[179.5, 184, 188.2, 192.9].map((w) => skin([-257.4, -257.35], [w - 0.55, w + 0.55], BASE, 12, BRICK)),
  // The south east corner is plain brick to the yard and a blank buff wall to the switchyard.
  skin([-257.4, EAST + 0.04], [195.26, 195.3], BASE, TOP, BRICK), skin([EAST, EAST + 0.04], [195.26, SOUTH], BASE, TOP, BRICK),
  box([-272.8, EAST + 0.05], [SOUTH, SOUTH + 0.06], -0.5, TOP + 1.8, "blairBuff"),
  ...[-264.4, -259.8].map((u) => box([u - 0.7, u + 0.7], [SOUTH, SOUTH + 0.12], 2.7, 3.9, "blairGlass")),
  box([EAST, EAST + 0.08], [203.4, 204.5], 3.9, 6, "recSlot"), // steel door at the head of the stair
];

const ROOF_UNITS: [number, number, number, number, number][] = [[-283.6, 195.2, 2.2, 2.6, 1.6], [-279.2, 196.2, 2.4, 3, 2], [-286.8, 197, 1.8, 2, 1.4], [-287, 208.6, 1.2, 1.2, 0.8], [-277.6, 207.6, 1.2, 1.2, 0.8]];
const SKYLIGHTS: [number, number, number, number][] = [[-270, 180.6, 2, 3], [-260.6, 180.6, 2.6, 2], [-264.4, 184.4, 1.8, 2.6], [-271.2, 193.2, 2.8, 4], [-267.6, 199.2, 1.8, 1.8], [-260.2, 202, 1.8, 2.8], [-267.4, 204.6, 1.8, 2], [-258.6, 197.6, 2.2, 2]];
const stacks: [number, number][] = [[-286.9, 185.4], [-278.6, 185], [-286.8, 199.6], [-278.6, 199.2]];
const roofs: Slab[] = [
  ...rim([STREET, INNER], [182.2, 212.6], TOP, "stadiumWhite"),
  ...rim([INNER, -257.4], [NORTH, 195.6], TOP, "stadiumWhite").filter((_, i) => i !== 1), ...rim([INNER, EAST], [195.3, SOUTH], TOP, "stadiumWhite").filter((_, i) => i !== 0),
  box([-257.4, EAST], [195.3, 195.6], TOP, TOP + 0.4, "stadiumWhite"),
  ...ROOF_UNITS.flatMap(([u, w, du, dw, h]) => unit(u, w, TOP, du, dw, h)),
  ...SKYLIGHTS.map(([u, w, du, dw]) => box([u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], TOP, TOP + 0.65, "stadiumFrosted")),
  ...stacks.map(([u, w]) => box([u - 1.1, u + 1.1], [w - 1.1, w + 1.1], TOP, TOP + 0.45, "blairDark")),
  box([-266.6, -263.9], [187, 192.8], TOP + 0.4, TOP + 3, "stadiumWhite"), // air handler feeding the big duct
  ...unit(-286.6, 215.4, 10.5, 3.6, 3.6, 2.2), ...unit(-278.4, 215.4, 10.5, 4, 3.8, 2.4),
];

// Switchyard. Heights here are above the gravel. Simple repeated steel portals with insulators and bus pipes, not the real layout.
const galvanised: SlabTone = "recPole", rust: SlabTone = "zerfossRust";
function portal(u: Span, w: number, height: number, tone: SlabTone): FittedBeam[] {
  const top = GROUND + height, mid = (u[0] + u[1]) / 2;
  return [
    ...u.map((at) => bar([at, w, GROUND - 0.6], [at, w, top], tone, 0.26)),
    bar([u[0], w, top], [u[1], w, top], tone, 0.3), bar([u[0], w, top - 1.3], [mid, w, top], tone), bar([u[1], w, top - 1.3], [mid, w, top], tone),
    ...[u[0] + 0.4, mid, u[1] - 0.4].map((at) => bar([at, w, top], [at, w, top + 1.1], "recSlot", 0.3)), // insulators
  ];
}
/** Lower rust frame between the portals, carrying a row of insulators. */
function rack(u: Span, w: number): FittedBeam[] {
  const top = GROUND + 3;
  return [
    ...u.map((at) => bar([at, w, GROUND - 0.6], [at, w, top], rust, 0.2)), bar([u[0], w, top], [u[1], w, top], rust, 0.24),
    ...[0.1, 0.37, 0.63, 0.9].map((t) => u[0] + (u[1] - u[0]) * t).map((at) => bar([at, w, top], [at, w, top + 0.6], "recIron", 0.24)),
  ];
}
const bus = (from: [number, number], to: [number, number], y: number): FittedBeam => bar([...from, GROUND + y], [...to, GROUND + y], "stadiumFrosted", 0.13);
const southBays: Span[] = [[-286, -281], [-276.8, -271.8], [-264.2, -259.2]], northBays: Span[] = [[-273.2, -268.6], [-262.2, -257.6], [-250.8, -246.2]];
const breakers = southBays.flatMap((u) => [250, 254, 258].map((w): [number, number] => [(u[0] + u[1]) / 2, w])); // one under each portal bay
const yardSteel: FittedBeam[] = [
  ...([[-280.4, -277.4], [-271.2, -264.8]] as Span[]).flatMap((u) => [249.6, 254, 258.4].flatMap((w) => rack(u, w))),
  ...([[-268, -262.8], [-257, -251.4]] as Span[]).flatMap((u) => [215.8, 221].flatMap((w) => rack(u, w))),
  ...breakers.flatMap(([u, w]) => [-0.6, 0, 0.6].map((du) => bar([u + du, w, GROUND + 1.7], [u + du, w, GROUND + 2.7], "recSlot", 0.26))),
  ...southBays.flatMap((u, i) => [
    ...[248, 252, 256, 260].flatMap((w) => portal(u, w, 4.6, i === 1 ? rust : galvanised)),
    ...[u[0] + 0.4, (u[0] + u[1]) / 2, u[1] - 0.4].map((at) => bus([at, 246.4], [at, 261], 5.75)),
  ]),
  ...northBays.flatMap((u, i) => [214.6, 219.6].flatMap((w) => portal(u, w, 4.2, i === 1 ? rust : galvanised))),
  ...[213.6, 215, 216.4].map((w) => bus([-273, w], [-246.4, w], 5.35)),
  // Taller bus crossing the south bays on two pairs of posts, as seen over the 24th Ave fence.
  ...[250, 254, 258].map((w) => bus([-287, w], [-258, w], 7.4)),
  ...[-287, -269, -258].flatMap((u) => [bar([u, 250, GROUND], [u, 250, GROUND + 7.3], galvanised, 0.3), bar([u, 258, GROUND], [u, 258, GROUND + 7.3], galvanised, 0.3), bar([u, 249.6, GROUND + 7.2], [u, 258.4, GROUND + 7.2], galvanised, 0.26)]),
  // Cable trays over the long enclosures.
  ...[241.8, 242.8].map((w) => bar([-280, w, GROUND + 3.4], [-257.4, w, GROUND + 3.4], "recPole", 0.35)),
  ...[-279.6, -268.6, -257.8].map((u) => bar([u, 242.3, GROUND - 0.6], [u, 242.3, GROUND + 3.4], "recPole", 0.24)),
];
const TRANSFORMERS: [number, number][] = [[-281.2, 245], [-273.4, 245], [-266.6, 245], [-259.8, 245], [-262.4, 225.6], [-252, 226]];
const transformers: Slab[] = TRANSFORMERS.flatMap(([u, w]) => [
  box([u - 1.3, u + 1.3], [w - 0.8, w + 0.8], GROUND - 0.6, GROUND + 2.5, "recPole"),
  ...[-1.75, 1.45].map((du) => box([u + du, u + du + 0.3], [w - 1, w + 1], GROUND, GROUND + 2.1, "recSlot")),
]);
const duct: Tube["from"][] = [[-265.2, 192.6, 15.1], [-265.2, 195, 16.3], [-265.2, 197.6, 16.2], [-265.2, 199.4, 14.9], [-265.2, 199.9, 13.2]];
const tubes: Tube[] = [
  ...stacks.map(([u, w]): Tube => ({ from: [u, w, TOP], to: [u, w, 22.3], radius: 0.5, tone: rust, mouth: "recIron" })),
  { from: [-264, 178.8, TOP], to: [-264, 178.8, 22.6], radius: 0.5, tone: "ribConcrete", mouth: "recIron" },
  ...([[-286.6, 190.4], [-278.8, 190.4]] as const).map(([u, w]): Tube => ({ from: [u, w, TOP], to: [u, w, TOP + 1.1], radius: 0.6, endRadius: 0.85, tone: "recPole", mouth: "recSlot" })),
  ...TRANSFORMERS.map(([u, w]): Tube => ({ from: [u - 1.2, w, GROUND + 3], to: [u + 1.2, w, GROUND + 3], radius: 0.32, tone: "recPole" })),
  ...duct.slice(1).map((to, i): Tube => ({ from: duct[i]!, to, radius: 1, tone: "stadiumWhite" })),
  // Two duct elbows beside the penthouse.
  ...[201.4, 204.6].map((w): Tube => ({ from: [-274.4, w, TOP + 0.3], to: [-271.6, w, TOP + 1.5], radius: 1.1, tone: "recUnit", mouth: "recSlot" })),
  ...[plantGates.drive.start, plantGates.drive.end].map((w): Tube => ({ from: [-274.4, w, -0.4], to: [-274.4, w, 1.15], radius: 0.12, tone: "recYellow" })), // bollards flanking the opening
  { from: [-286, 262.6, GROUND], to: [-286, 262.6, GROUND + 10], radius: 0.25, endRadius: 0.18, tone: rust }, // tall rust line pole
];

const { drive, walk } = plantGates;
const fence = "blairDark" as const;
const yard: Slab[] = [
  // Brown board fence, stepped with the slope of 24th Ave: about 3 m above the pavement.
  ...boards([-290.1, -289.98], [218.5, 234], 1.4, 5.2, BOARDS, fence), ...boards([-290.1, -289.98], [234, 250], 1.8, 5.6, BOARDS, fence),
  ...boards([-290.1, -289.98], [250, 266], 2.2, 6, BOARDS, fence), ...boards([-290, -261.1], [265.9, 266.02], 2.2, 6, BOARDS, fence),
  ...boards([-261.2, -261.08], [261, 266], 2, 5.8, BOARDS, fence), ...boards([-261.1, -253.3], [260.9, 261.02], 1.8, 5.6, BOARDS, fence),
  skin([-290.2, -289.8], [218.5, 219.6], 1.4, 5.3, BRICK), box([-290.2, -289.8], [218.5, 219.6], 5.3, 5.42, "rowConcrete"), // brick return beside the building
  ...rim([-276.6, -268.9], [223.4, 229.6], 5.7, "stadiumWhite", 0.2, 0.25), box([-276.66, -276.6], [225.8, 226.9], GROUND, GROUND + 2.2, "recIron"),
  box([-284.8, -275], [235.3, 240.4], GROUND - 0.6, GROUND + 3.1, "stadiumWhite"), box([-271.5, -258], [235.3, 240.4], GROUND - 0.6, GROUND + 3.3, "stadiumWhite"),
  ...[-283.8, -281.4, -279, -276.6, -270, -267, -264, -261].map((u) => box([u, u + 0.9], [235.24, 235.3], GROUND + 0.1, GROUND + 2.2, "recUnit")), // cabinet doors on the lane
  ...breakers.map(([u, w]) => box([u - 0.95, u + 0.95], [w - 0.5, w + 0.5], GROUND - 0.5, GROUND + 1.7, "zerfossUnit")),
  box([-243.4, -240.6], [226.3, 228.8], GROUND - 1.2, GROUND + 1.7, "recSlot"), // small shed against the Bryan side fence
  // Signs on the board fence by its vehicle gate, and on the yard gate; the pedestrian gate has a tall black frame.
  box([-290.16, -290.1], [258.8, 259.2], 4.4, 4.95, "cupRed"), box([-290.16, -290.1], [260.4, 261], 4.25, 4.65, "cupRed"), box([-290.16, -290.1], [263.4, 264.2], 4.5, 4.9, "stadiumWhite"),
  box([-275.19, -275.1], [172.5, 173.2], 1.25, 1.65, "garlandMaroonDeep"), box([-275.19, -275.1], [172.55, 173.15], 0.55, 1.2, "cupRed"), box([-275.19, -275.1], [174, 174.45], 1.1, 1.65, "recYellow"),
  ...[walk.start, walk.end].map((w) => box([-275.18, -275.04], [w - 0.06, w + 0.06], -0.4, 3.1, "recIron")), box([-275.18, -275.04], [walk.start, walk.end], 3.1, 3.22, "recIron"),
  ...transformers, box([-287.6, -285.8], [222.6, 224.4], GROUND - 0.4, GROUND + 1.4, "sportsplexSage"), box([-283.8, -281.8], [225.4, 227.2], GROUND - 0.4, GROUND + 1.4, "sportsplexSage"),
];

export const PLANT_WEST: Massing = {
  grid: PLANT_GRID,
  baseH: 0,
  volumes,
  stairs: [{ u: INNER, w: 180.9, width: 1.5, minW: 1.5, flip: true, y0: 0.31, rise: 0.64, rails: true, bare: true, tone: "rowConcrete" }],
  doors: [{ name: "24th Avenue Plant", u: INNER, w: 180.9, flip: true, width: 1, height: 2.2, y: 0.95, buttrick: "metal", paint: "black" }],
  featureWindows: [...slits, ...[198.4, 208.6].map((w) => plainWindow({ u: EAST, w }, 8.4, 1, 1.2))],
  slabs: [...walls, ...roofs, ...yard],
  beams: [
    ...yardSteel,
    ...steelStair([-247.4, 204, 0.7], [-252.8, 204, 3.9], 1.1, "sportsplexBlue"), { from: [-252.8, 204, 3.9], to: [EAST, 204, 3.9], width: 1.3, depth: 0.18, tone: "sportsplexBlue" },
  ],
  tubes,
  fences: [
    { ...plantFence, points: [[drive.u, drive.end], [walk.u, walk.start]] },
    { ...plantFence, points: [[walk.u, walk.end], [INNER, NORTH]] },
    // Close the trailer side all the way to the boiler wall.
    { ...plantFence, points: [[drive.u, drive.start], [drive.u, 164.8], [-233.3, 164.8], [-233.3, 172.1]] },
    { ...plantFence, points: [[-254.6, 211.85], [-240.2, 212.2], [-240.2, 229.2], [-253.3, 229.6], [-253.3, 261.1]] },
  ],
  signs: [{ u: -275.16, w: 172.85, y0: 1.75, width: 3.6, height: 0.32, flip: true, text: "VANDERBILT UNIVERSITY", bg: "#16161a", fg: "#d8c690" }],
  groundPaint: [
    { points: [[-289.9, 218.6], [-272.8, 218.6], [-272.8, 212.1], [-240.3, 212.1], [-240.3, 231.5], [-253.3, 231.5], [-253.3, 260.8], [-261.2, 260.8], [-261.2, 265.8], [-289.9, 265.8]], tone: "plantRust", layer: 0, paved: true },
    { points: [[-289.8, 230.4], [-253.4, 230.4], [-253.4, 234.2], [-289.8, 234.2]], tone: "olinShade", layer: 1, paved: true },
    // Concrete pads and walks among the gravel.
    ...([[-279, -274, 247.2, 248.6], [-270.4, -265.6, 251, 252.6], [-257.4, -254.2, 246, 256], [-268, -262, 222.8, 224], [-250, -243, 222.6, 224]] as const).map(([u0, u1, w0, w1]) =>
      ({ points: [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] as [number, number][], tone: "cobble2" as const, layer: 1, paved: true })),
    // Kerbside bays on 24th Ave, and the drive with its walk in from the avenue to the yard gate.
    { points: [[-293.6, 174.8], [-275, 174.8], [-275, 182.4], [-290.2, 182.4], [-290.2, 218.4], [-293.6, 218.4]], tone: "cobble2", layer: 0, paved: true },
    { points: [[-275, 164.8], [-257.2, 164.8], [-257.2, 176.1], [-275, 176.1]], tone: "paving", layer: 0, paved: true },
    { points: [[-293.6, 165.4], [-275, 165.4], [-275, 174.8], [-293.6, 174.8]], tone: "paving", layer: 0, paved: true },
    // Estimated stall spacing along the brick wall, ending before the shutter.
    ...[184, 186.7, 189.4, 192.1, 194.8, 197.5, 200.2, 202.9, 205.6, 208.3, 211].map((w) =>
      ({ points: [[-293.6, w], [-290.8, w], [-290.8, w + 0.1], [-293.6, w + 0.1]] as [number, number][], tone: "recLine" as const, layer: 1, paved: true })),
  ],
};
