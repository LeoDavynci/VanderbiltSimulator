import type { FittedSign, Massing, Slab, Volume } from "./buildingSpecs";
import {
  GARAGE_LOOK, barrierArm, brickPortal, curtainWall, deckFacade, deckPlates, faceBox, garageBox, grade, louverPanel, roofLights, roofStripes,
  steelPortal, type DeckStack, type GarageRun, type Span,
} from "./garageKit";

// West Garage, OpenStreetMap way/544413647, on the 6.6 degree lidar grid (u about north, w about east).
// Footprint from OSM: a plain rectangle, south face (Children's Way) u -1025.1, north face (Mayfield lawn) u -987.9,
// west face (25th Ave S) w -245.8, east face (24th Ave S) w -122.7.
// The building base sits at a terrain dip at the east face (baked terrain), so level G is about 3.6 m above the base
// all round; the ground floor is set there (baked terrain samples along the faces).
// References: data/reference/west-garage (Earth 2026, imagery 2025; Street View sv-s 2025-01, sv-w 2025-02).
// No plans: bays, mouth sizes and tower sizes are estimates read from the photos.
//
// Levels: the 2025 Street View photos (sv-s, sv-w) both show an open (south) or closed (west) ground level, two open
// deck levels and the roof parapet, so G plus three decks with the roof. Height: lidar parapet 13.5 m above the base,
// which with level G at 3.6 gives a 3.0 m deck pitch (lidar sets the height, the photos the count).

const S = -1025.1;
const N = -987.9;
const W = -245.8;
const E = -122.7;
const G = 3.6; // level G above the base (baked terrain along the south and west faces, 3.5 to 4.0)

const stack: DeckStack = { pitch: 3.0, decks: 3, below: 0.35, above: 0.85, ground: G }; // parapet top 13.45 (lidar 13.5)
const deck = (k: number) => G + k * stack.pitch;
const roof = deck(stack.decks); // 12.6

// Ground along each face above the base (baked terrain samples); the knee wall stands 0.9 m over the higher of the
// ground and level G (estimate from sv-s: a low precast upstand with cars visible above it).
const kneeAbove = 0.9;
const knee = (table: [number, number][]) => { const g = grade(table); return (at: number) => Math.max(g(at), G) + kneeAbove; };

// Vehicle mouths. West: the 25th Avenue Entrance (sv-w), EXIT lane north, ENTER lane south, the island on the middle
// column line. South: the Children's Way Entrance (sv-s), one bay west of the south-east tower, EXIT lane west and
// ENTER lane east, island on a column line. Lane widths are estimates from the photos.
const westExit: Span = [-996.7, -989.2];
const westEnter: Span = [-1003.9, -997.5];
const southExit: Span = [-166.2, -158.3];
const southEnter: Span = [-157.5, -149.8];
const clearHead = G + 2.45; // yellow bars read MAXIMUM CLEARANCE 7'-6" (2.29 m), hung just under the fascia
const fasciaTop = G + 3.25;

// Towers. South-west: brick with limestone pilasters, bands and attic carrying the West Garage lettering (sv-w), with a
// glazed stair to its south (lidar 19.8 and 19.3). North: a brick stair or lift core with a white cap mid north face
// (lidar 18.7). South-east: a brick and white precast tower that stands forward of the south face at the east end
// (Earth se, sw, top and sv-s; outside the OSM footprint so lidar has no height: about one storey over the parapet,
// estimate 17.2).
const swBrick = { u: [-1021.0, -1015.5] as Span, w: [-246.8, -239.0] as Span };
const swGlass = { u: [-1025.6, -1021.0] as Span, w: [-241.0, -234.0] as Span };
const nCore = { u: [-993.0, -987.4] as Span, w: [-174.0, -167.0] as Span };
const seTower = { u: [-1029.5, -1018.0] as Span, w: [-137.0, -122.7] as Span };

const runs: GarageRun[] = [
  { axis: "u", face: S, outer: -1, along: [W, E], bays: 14,
    knee: knee([[-250, 3.32], [-240, 3.69], [-230, 3.91], [-220, 4.08], [-210, 4.03], [-190, 3.98], [-180, 4.08], [-170, 3.84], [-150, 3.69], [-130, 3.65], [-120, 3.45]]),
    mouths: [{ span: [southExit[0] - 0.3, southEnter[1] + 0.3], floor: 0, head: clearHead }] },
  { axis: "u", face: N, outer: 1, along: [W, E], bays: 14,
    knee: knee([[-250, 3.43], [-240, 3.49], [-230, 3.71], [-220, 4.04], [-210, 4.28], [-200, 4.48], [-190, 4.68], [-180, 4.84], [-170, 4.8], [-160, 4.46], [-150, 4.39], [-140, 3.94], [-130, 2.53]]) },
  // West face: ground level closed in precast up to the level 1 band (sv-w), open decks above.
  { axis: "w", face: W, outer: -1, along: [swBrick.u[1], N], bays: 3, knee: () => deck(1) - stack.below - 0.1,
    mouths: [{ span: [westEnter[0] - 0.3, westExit[1] + 0.3], floor: 0, head: clearHead }] },
  { axis: "w", face: E, outer: 1, along: [seTower.u[1], N], bays: 4, knee: () => G + kneeAbove },
];
const [south, , west] = runs as [GarageRun, GarageRun, GarageRun, GarageRun];

// Dark interior 6 m behind the faces so the open slots read as a deep deck.
function interior(): Slab[] {
  return [garageBox([S + 6, N - 6], [W + 6, E - 6], G, roof - 0.35, "iron")];
}

// Roof: a low wall down the middle where the two halves of the deck meet (Earth top and lidar ridge), light poles on
// two rows (Earth obliques), stall stripes in four rows along the faces and either side of the middle aisle.
function roofDressing(): Slab[] {
  const out: Slab[] = [garageBox([-1006.7, -1006.3], [-236, -134], roof, roof + 0.9, "towerConcrete")];
  const poles: [number, number][] = [];
  for (const u of [-1015, -998]) for (const w of [-228, -204, -180, -156, -140]) poles.push([u, w]);
  out.push(...roofLights(poles, roof, 5.5));
  out.push(...roofStripes([-1024.5, -1019.7], [-233, -139], roof));
  out.push(...roofStripes([-1011.5, -1006.9], [-240, -128], roof));
  out.push(...roofStripes([-1006.1, -1001.5], [-240, -128], roof));
  out.push(...roofStripes([-993.3, -988.5], [-244, -176], roof));
  out.push(...roofStripes([-993.3, -988.5], [-165, -125], roof));
  return out;
}

// South-west tower: limestone base course, corner pilasters, floor bands and the attic with a projecting cornice.
function swTower(): Slab[] {
  const lime = "limestone" as const;
  const wrapU: Span = [swBrick.u[0] - 0.12, swBrick.u[1] + 0.12], wrapW: Span = [swBrick.w[0] - 0.12, swBrick.w[1] + 0.12];
  const face: GarageRun = { axis: "w", face: swBrick.w[0], outer: -1, along: swBrick.u, knee: () => 0, bays: 1 };
  const southFace: GarageRun = { axis: "u", face: swBrick.u[0], outer: -1, along: swBrick.w, knee: () => 0, bays: 1 };
  const out: Slab[] = [
    { ...garageBox(wrapU, wrapW, 0, G + 0.9, lime), foundation: true },
    garageBox(wrapU, wrapW, 16.4, 19.4, lime),
    garageBox([wrapU[0] - 0.15, wrapU[1] + 0.15], [wrapW[0] - 0.15, wrapW[1] + 0.15], 19.4, 19.8, lime),
    faceBox(face, [swBrick.u[0], swBrick.u[0] + 0.9], 0, 0.14, G, 16.4, lime),
    faceBox(face, [swBrick.u[1] - 0.9, swBrick.u[1]], 0, 0.14, G, 16.4, lime),
    faceBox(southFace, [swBrick.w[0], swBrick.w[0] + 0.9], 0, 0.14, G, 16.4, lime),
    faceBox(face, [-1018.9, -1017.6], 0, 0.04, G, G + 2.3, "slate"), // stair door (sv-w, dark leaf at the foot)
  ];
  for (const y of [deck(1), deck(2), deck(3)]) out.push(garageBox(wrapU, wrapW, y - 0.2, y + 0.2, lime));
  return out;
}

// North core and south-east tower: brick with a white precast cap band, white corner strips and a glazed stair slot.
function brickTower(box: { u: Span; w: Span }, top: number, capFrom: number, glass: { run: GarageRun; along: Span }): Slab[] {
  const grow = 0.1;
  const out: Slab[] = [garageBox([box.u[0] - grow, box.u[1] + grow], [box.w[0] - grow, box.w[1] + grow], capFrom, top, "white")];
  out.push(...curtainWall(glass.run, glass.along, G + 0.4, capFrom - 0.4, 1, 5, "towerGlass", "white"));
  return out;
}
const seSouth: GarageRun = { axis: "u", face: seTower.u[0], outer: -1, along: seTower.w, knee: () => 0, bays: 1 };
const nNorth: GarageRun = { axis: "u", face: nCore.u[1], outer: 1, along: nCore.w, knee: () => 0, bays: 1 };
const swGlassWest: GarageRun = { axis: "w", face: swGlass.w[0], outer: -1, along: swGlass.u, knee: () => 0, bays: 1 };
const swGlassSouth: GarageRun = { axis: "u", face: swGlass.u[0], outer: -1, along: swGlass.w, knee: () => 0, bays: 1 };

function seTowerDress(): Slab[] {
  return [
    ...brickTower(seTower, 17.2, 15.4, { run: seSouth, along: [-131.4, -128.4] }),
    { ...faceBox(seSouth, seTower.w, 0, 0.08, 0, G + 0.8, "white"), foundation: true },
    faceBox(seSouth, [seTower.w[0], seTower.w[0] + 1.0], 0, 0.1, G, 15.4, "white"),
    faceBox(seSouth, [seTower.w[1] - 1.0, seTower.w[1]], 0, 0.1, G, 15.4, "white"),
    faceBox(seSouth, [-126.0, -124.4], 0, 0.04, G, G + 2.3, "slate"), // stair door (estimate)
  ];
}

// Ground level of the west face: the louvre panel in the south bay and a utility box (sv-w).
function westWall(): Slab[] {
  return [
    ...louverPanel(west, [-1012.8, -1008.4], G + 0.3, G + 2.6),
    faceBox(west, [-1006.6, -1005.8], 0, 0.25, G + 1.0, G + 1.9, "white"),
    // The deck columns carry on down the closed ground storey as pilasters (sv-w); the middle one is the lane island.
    ...[west.along[0], -1006.3, N].map((at) => faceBox(west, [Math.max(west.along[0], at - 0.3), Math.min(N, at + 0.3)], 0, 0.15, 0, deck(1) - stack.below, "towerConcrete")),
  ];
}

// Signs: the lane fascias of both portals (EXIT, ENTER, entrance names, clearance bars), the zone board by the west
// ENTER lane, and the West Garage lettering on the attic of the south-west tower (sv-w) and the cap of the
// south-east tower (Earth sw). The photos show these as horizontal lettering, not a vertical blade.
const dark = "#16181b", light = "#f2f2ee";
const lane = (s: Span) => (s[0] + s[1]) / 2;
const westFace = W - 0.52, southFace = S - 0.52;
const signs: FittedSign[] = [
  { u: lane(westExit), w: westFace, y0: clearHead + 0.08, width: 2.6, height: 0.42, axis: "w", flip: true, text: "EXIT", bg: dark, fg: light },
  { u: lane(westEnter), w: westFace, y0: clearHead + 0.08, width: 2.6, height: 0.42, axis: "w", flip: true, text: "ENTER", bg: dark, fg: light },
  { u: (westEnter[0] + westExit[1]) / 2, w: westFace, y0: clearHead + 0.52, width: 5.0, height: 0.26, axis: "w", flip: true, text: "25th Avenue Entrance", bg: dark, fg: light },
  { u: lane(westExit), w: W - 0.12, y0: clearHead - 0.19, width: 4.0, height: 0.15, axis: "w", flip: true, text: "MAXIMUM CLEARANCE 7'-6\"", bg: "#f2c230", fg: "#1a1a1a" },
  { u: lane(westEnter), w: W - 0.12, y0: clearHead - 0.19, width: 4.0, height: 0.15, axis: "w", flip: true, text: "MAXIMUM CLEARANCE 7'-6\"", bg: "#f2c230", fg: "#1a1a1a" },
  { u: -1004.9, w: W - 0.08, y0: G + 0.8, width: 1.3, height: 1.4, axis: "w", flip: true, layout: "stacked", text: "ZONE 3", subtitle: "F PERMIT", bg: "#1d3557", fg: "#f2c230" },
  { u: southFace, w: lane(southExit), y0: clearHead + 0.08, width: 2.6, height: 0.42, axis: "u", flip: true, text: "EXIT", bg: dark, fg: light },
  { u: southFace, w: lane(southEnter), y0: clearHead + 0.08, width: 2.6, height: 0.42, axis: "u", flip: true, text: "ENTER", bg: dark, fg: light },
  { u: southFace, w: (southExit[0] + southEnter[1]) / 2, y0: clearHead + 0.52, width: 6.4, height: 0.26, axis: "u", flip: true, text: "Childrens Way Entrance | Staff", bg: dark, fg: light },
  { u: S - 0.12, w: lane(southExit), y0: clearHead - 0.19, width: 4.0, height: 0.15, axis: "u", flip: true, text: "MAXIMUM CLEARANCE 7'-6\"", bg: "#f2c230", fg: "#1a1a1a" },
  { u: S - 0.12, w: lane(southEnter), y0: clearHead - 0.19, width: 4.0, height: 0.15, axis: "u", flip: true, text: "MAXIMUM CLEARANCE 7'-6\"", bg: "#f2c230", fg: "#1a1a1a" },
  { u: (swBrick.u[0] + swBrick.u[1]) / 2, w: swBrick.w[0] - 0.14, y0: 17.6, width: 4.8, height: 1.0, axis: "w", flip: true, text: "West Garage", bg: "#d9d1bf", fg: "#6d6252" },
  { u: seTower.u[0] - 0.12, w: (seTower.w[0] + seTower.w[1]) / 2, y0: 15.75, width: 8.0, height: 1.1, axis: "u", flip: true, text: "West Garage", bg: "#ecebe6", fg: "#5f5a52" },
];

const volumes: Volume[] = [
  { u: swBrick.u, w: swBrick.w, eave: 19.8, roof: "flat", roofColor: "membrane", solidWall: "brick" },
  { u: swGlass.u, w: swGlass.w, eave: 19.3, roof: "flat", roofColor: "membrane", solidWall: "white" },
  { u: nCore.u, w: nCore.w, eave: 18.7, roof: "flat", roofColor: "membrane", solidWall: "brick" },
  { u: seTower.u, w: seTower.w, eave: 17.2, roof: "flat", roofColor: "membrane", solidWall: "brick" },
];

export const WEST_GARAGE: Massing = {
  grid: 6.6,
  volumes,
  signs,
  slabs: [
    ...runs.flatMap((run) => deckFacade(run, stack, { kneeTone: "towerConcrete" })),
    ...steelPortal(west, [westEnter, westExit], G, clearHead, fasciaTop),
    ...steelPortal(south, [southExit, southEnter], G, clearHead, fasciaTop),
    // Children's Way portal: a white precast frame round the steel fascia, up over the level 1 band (sv-s).
    ...brickPortal(south, [southExit[0] - 0.3, southEnter[1] + 0.3], 1.0, fasciaTop, deck(1) + stack.above + 0.1, 0.7, "white"),
    ...barrierArm(S + 4, lane(southExit) + 3.6, "w", -1, 3.2, G),
    ...barrierArm(S + 4, lane(southEnter) - 3.6, "w", 1, 3.2, G),
    ...[-153.6, -152.2, -150.8].map((w): Slab => garageBox([S + 1.4, S + 1.6], [w - 0.1, w + 0.1], G, G + 1.1, "recYellow")), // bollards (sv-s)
    ...[-993.4, -992.2, -991.0, -989.8].map((u): Slab => garageBox([u - 0.1, u + 0.1], [W + 1.3, W + 1.5], G, G + 1.1, "recYellow")), // bollards (sv-w)
    ...deckPlates([{ u: [S, N], w: [W, E] }], stack, "deck", "patio", GARAGE_LOOK.plateInset),
    ...interior(),
    ...swTower(),
    ...curtainWall(swGlassWest, swGlass.u, G + 0.4, 18.8, 2, 5, "towerGlass", "white"),
    ...curtainWall(swGlassSouth, swGlass.w, G + 0.4, 18.8, 3, 5, "towerGlass", "white"),
    ...brickTower(nCore, 18.7, 17.6, { run: nNorth, along: [-171.6, -169.4] }),
    ...seTowerDress(),
    ...westWall(),
    ...roofDressing(),
  ],
};
