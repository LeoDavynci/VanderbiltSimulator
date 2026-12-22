import type { FittedDoor, FittedSign, Massing, Ramp, Slab, Volume } from "./buildingSpecs";
import {
  arcDeckFacade, arcPanels, brickPortal, deckFacade, deckPlates, faceBox, garageBox, grade, roofLights, roofStripesAcross,
  stairTower, type ArcFace, type DeckStack, type GarageRun, type Span,
} from "./garageKit";

// Kensington Garage, OpenStreetMap way/544397719, on the 58.7 degree lidar grid (u about east-north-east, w about
// south-south-east). Footprint from OSM: east face (25th Ave S) u -511.2, west face u -602.0 with a curved bulge out
// to u -605.2 between w 29 and 56, north face (the alley to the 2525 West End Garage) w 4.3, south face (the walk to
// Memorial Gymnasium) w 61.9.
// References: data/reference/kensington-garage (Earth 2026, imagery 2025; Street View sv-ne and sv-se, 2025-01).
// No plans: bays, mouth sizes and the tower and bridge sizes are estimates from the photos.
//
// Levels: sv-ne (2025-01, the newest photo) shows level G, five open deck levels and the roof parapet on the east
// face, so six decks above G with the roof. Height: lidar roof 17.3 m at the east end and 19.3 to 20.2 m at the west
// end (the roof deck falls about 2 m eastward, not modelled); one level roof is drawn at the east end lidar, 17.2 m,
// parapet 17.95 m, which also keeps the portal to parapet proportion of sv-ne (lidar sets the height, sv-ne the count).
// The pitch comes out at 2.6 m, matching the thin slots and 1 m bands in sv-ne. The ground falls about 2.3 m from the south face to the north alley (baked terrain), so
// level G is set at 1.6 m and its floor ramps up to the street grade (2.45 m) along the south half.
//
// Seen only from Earth (no ground photo, estimated): the north, west and south faces, the curved west deck edge, the
// upper block on the roof with its curved glass front, both towers and both bridges. The "brick end tower" from the
// collector's summary is not visible in any photo; the only brick is the 25th Ave portal (sv-ne, sv-se).

const E = -511.2;
const Wf = -602.0;
const N = 4.3;
const S = 61.9;
const G = 1.6;

const stack: DeckStack = { pitch: 2.6, decks: 6, below: 0.3, above: 0.75, ground: G }; // bands about 1 m deep (sv-ne)
const deck = (k: number) => G + k * stack.pitch;
const roof = deck(stack.decks); // 17.2

// Level G floor: flat at G north of w 25, then ramps up to the street grade at the south face.
const floorAt = grade([[N, G], [25, G], [S, 2.45]]);
const gFloor: Ramp = { u: [Wf, E], w: [25, S], y: [G, 2.45], axis: "w", tone: "deck" };

// Ground along each face above the base (baked terrain); the precast knee wall stands 0.9 m over the higher of the
// ground and the level G floor. On the 25th Ave face the photo shows only a low curb and rail at level G (sv-ne).
const knee = (ground: (at: number) => number, along: "u" | "w", above = 0.9) =>
  (at: number) => Math.max(ground(at), along === "w" ? floorAt(at) : G) + above;
const eastGround = grade([[N, 0.2], [12, 0.3], [20, 0.8], [30, 2.1], [40, 2.2], [S, 2.3]]);
const southGround = grade([[Wf, 1.2], [-590, 1.5], [-575, 1.7], [-560, 1.95], [-545, 2.1], [-530, 2.2], [E, 2.3]]);
const southKnee = (u: number) => Math.max(southGround(u), 2.45) + 0.9;

// 25th Ave portal (sv-ne): a narrow corner bay at the south end, then brick piers either side of two lanes (EXIT the
// south lane, ENTRANCE the north lane) whose header covers the level 2 band. The level 1 band runs across the mouth and carries the lane signs.
const cornerCol = 59.3;
const opening: Span = [50.3, 58.3]; // about 10 m over the piers: sv-ne shows the portal about 0.7 times the parapet height wide
const exitLane: Span = [54.5, 58.1];
const entranceLane: Span = [50.5, 54.1];
const mouthHead = deck(1) - stack.below;
const portalHead = deck(2) - stack.below - 0.1;
const portalTop = deck(2) + stack.above + 0.25;

const runs: GarageRun[] = [
  { axis: "u", face: E, outer: 1, along: [N, cornerCol], bays: 7, knee: knee(eastGround, "w", 0.3),
    mouths: [{ span: opening, floor: 2.2, head: mouthHead }] },
  { axis: "u", face: E, outer: 1, along: [cornerCol, S], bays: 1, knee: knee(eastGround, "w", 0.3) },
  { axis: "w", face: S, outer: 1, along: [Wf, E], bays: 12, knee: southKnee },
  { axis: "w", face: N, outer: -1, along: [Wf, E], bays: 12, knee: () => G + 0.9 },
  { axis: "u", face: Wf, outer: -1, along: [N, 29.1], bays: 3, knee: (w) => floorAt(w) + 0.9 },
  { axis: "u", face: Wf, outer: -1, along: [56.0, S], bays: 1, knee: () => 2.45 + 0.9 },
];
const [east] = runs as [GarageRun];

// Curved west deck edge, from the OSM footprint points (Earth sw shows the decks following the curve).
const arc: ArcFace = {
  points: [[-601.9, 29.1], [-602.6, 30.4], [-603.6, 33.0], [-604.2, 36.4], [-604.8, 40.9], [-605.2, 45.7], [-604.7, 49.7], [-603.7, 52.9], [-602.9, 54.7], [-602.2, 56.0]],
  inside: [-580, 42],
};

// Upper block on the roof deck over the south-west half (lidar 24.5 m, Earth top, se, sw): white precast panels, two
// storeys, a dark rust roof with plant. Its outline steps out to u -543 between w 29 and 45 (lidar).
// The curved front over the west bulge is a lighter roofed part (lidar ridge 27.5 m) with a two storey glass wall set
// back about 3 m behind the deck edge, leaving a terrace (Earth sw).
const blockOutline: [number, number][] = [[-575, 24], [-548, 24], [-548, 29], [-543, 29], [-543, 45], [-553, 45], [-553, S], [-575, S]];
const glassArc: ArcFace = { points: arc.points.slice(1, -1).map(([u, w]): [number, number] => [u + 3.2, w]), inside: [-585, 42] };
const curvedOutline: [number, number][] = [[-575, 26], [-598.8, 26], [-598.8, 30.4], ...glassArc.points, [-598.8, 54.7], [-598.8, 60], [-575, 60]];
const blockTop = 24.5;
const curvedTop = 26.6;

// Towers (stairTower: concrete with a slit window per deck). North-west: lidar 28.1 m, carries the bridge to the
// 2525 West End Garage (Earth sw). South: at the east end of the upper block, about block height (Earth se, top; estimate).
const towers = [
  stairTower([Wf, -592], [N, 12], 28.1, { axis: "u", outer: -1 }, stack),
  stairTower([-553, -546.5], [55.5, S + 0.6], blockTop, { axis: "w", outer: 1 }, stack),
];

// Glazed bridges (estimates from Earth sw and top): north-west tower to the 2525 West End Garage across the alley,
// and south tower to Memorial Gymnasium at the roof level.
function bridge(u: Span, w: Span, bottom: number, top: number): Slab[] {
  return [
    garageBox(u, w, bottom, bottom + 0.6, "white"),
    garageBox([u[0] + 0.15, u[1] - 0.15], w, bottom + 0.6, top - 0.5, "towerGlassPale"),
    garageBox([u[0] - 0.1, u[1] + 0.1], w, top - 0.5, top, "white"),
  ];
}

// Dark interior 6 m behind the faces so the open slots read as a deep deck.
function interior(): Slab[] {
  return [garageBox([Wf + 6, E - 6], [N + 6, S - 6], G, roof - 0.35, "iron")];
}

// Upper block dressing: a dark window band on its north and east faces (Earth nw, ne), mullions and transoms on the
// curved glass, and a white spandrel at the glass head.
function upperBlock(): Slab[] {
  const out: Slab[] = [];
  const northFace: GarageRun = { axis: "w", face: 24, outer: -1, along: [-575, -548], knee: () => 0, bays: 1 };
  const eastFace: GarageRun = { axis: "u", face: -543, outer: 1, along: [29, 45], knee: () => 0, bays: 1 };
  const westFace: GarageRun = { axis: "w", face: 26, outer: -1, along: [-598.8, -575], knee: () => 0, bays: 1 };
  for (const r of [northFace, eastFace, westFace]) {
    out.push(faceBox(r, [r.along[0] + 1.2, r.along[1] - 1.2], 0, 0.05, roof + 3.9, roof + 5.4, "towerGlass"));
    out.push(faceBox(r, [r.along[0] + 1.2, r.along[1] - 1.2], 0, 0.05, roof + 0.9, roof + 2.3, "towerGlass"));
  }
  const gBottom = roof + 0.6, gTop = curvedTop - 1.4;
  out.push(...arcPanels(glassArc, 0.02, 0.08, gBottom, gTop, "recGlass"));
  for (const y of [gBottom, roof + 3.3, gTop - 0.12]) out.push(...arcPanels(glassArc, 0.08, 0.18, y, y + 0.12, "recMullion"));
  out.push(...arcPanels(glassArc, 0.02, 0.2, gTop, curvedTop, "white"));
  for (const [u, w] of glassArc.points) out.push(garageBox([u - 0.12, u + 0.12], [w - 0.06, w + 0.06], gBottom, gTop, "recMullion"));
  // Glass door onto the terrace (Earth sw) and the terrace paving between the glass and the deck edge.
  out.push(garageBox([-602.1, -601.7], [43.6, 45.4], roof, roof + 2.3, "recMullion"));
  out.push(garageBox([-604.9, -599], [31, 55], roof, roof + 0.05, "patio"));
  return out;
}

// Roof deck: light poles on the column lines, stall stripes in rows along the north edge, by the upper block and
// across the open east end, and the two pale expansion joints that run across the deck (Earth top).
function roofDressing(): Slab[] {
  const out: Slab[] = [];
  const poles: [number, number][] = [];
  for (const u of [-590, -568, -546, -527]) poles.push([u, 12.5]);
  for (const u of [-535, -519]) for (const w of [27, 41, 54]) poles.push([u, w]);
  out.push(...roofLights(poles, roof, 5.0));
  out.push(...roofStripesAcross([-590, -515], [N + 0.6, N + 5.4], roof));
  out.push(...roofStripesAcross([-590, -550], [18.6, 23.4], roof));
  for (const w of [[19.3, 24.1], [35.3, 40.1], [S - 5.4, S - 0.6]] as Span[]) out.push(...roofStripesAcross([-540, -514], w, roof));
  out.push(garageBox([-542.3, -541.7], [N + 0.5, 24], roof, roof + 0.02, "stone"));
  out.push(garageBox([-530.3, -529.7], [20, S - 0.5], roof, roof + 0.02, "stone"));
  return out;
}

// Signs on the level 1 band inside the portal (sv-ne): light grey lane boards with the garage name over EXIT and
// ENTRANCE, a clearance strip under the ENTRANCE board, and a small pay sign on the north pier.
const band1 = deck(1) - stack.below;
const fy = E + 0.06;
const lane = (s: Span) => (s[0] + s[1]) / 2;
const signs: FittedSign[] = [
  { u: fy, w: lane(exitLane), y0: band1 + 0.12, width: 2.5, height: 0.62, axis: "u", layout: "stacked", text: "EXIT", subtitle: "KENSINGTON GARAGE", bg: "#e8e8e4", fg: "#1d2a3a" },
  { u: fy, w: lane(entranceLane), y0: band1 + 0.12, width: 2.5, height: 0.62, axis: "u", layout: "stacked", text: "ENTRANCE", subtitle: "KENSINGTON GARAGE", bg: "#e8e8e4", fg: "#1d2a3a" },
  { u: fy, w: lane(entranceLane), y0: band1 - 0.2, width: 2.5, height: 0.16, axis: "u", text: "CLEARANCE 6'-8\"", bg: "#e8e8e4", fg: "#1d2a3a" },
  { u: E + 0.6, w: opening[0] - 0.55, y0: 3.0, width: 0.8, height: 1.0, axis: "u", text: "P", subtitle: "PERMIT", layout: "stacked", bg: "#1f5fb8", fg: "#ffffff" },
];

// Gate details in the portal (sv-ne): a pay station island between the lanes with a ticket post, gate arm posts and
// a white bollard at each jamb.
function gate(): Slab[] {
  const f = 2.2, out: Slab[] = [];
  out.push(garageBox([E - 6, E - 0.4], [54.2, 54.4], f, f + 0.15, "patio")); // lane divider curb
  out.push(garageBox([E - 3.2, E - 2.7], [54.05, 54.55], f, f + 1.3, "slate")); // ticket post
  out.push(garageBox([E - 3.3, E - 2.6], [53.95, 54.65], f + 1.3, f + 1.5, "slate"));
  for (const w of [51.0, 57.6]) out.push(garageBox([E - 1.6, E - 1.4], [w - 0.1, w + 0.1], f, f + 1.1, "iron")); // gate arm posts
  out.push(garageBox([E - 1.55, E - 1.45], [51.0, 53.9], f + 0.95, f + 1.05, "white"));
  out.push(garageBox([E - 1.55, E - 1.45], [54.7, 57.6], f + 0.95, f + 1.05, "white"));
  for (const w of [49.0, 59.6]) out.push(garageBox([E + 0.6, E + 0.8], [w - 0.1, w + 0.1], f, f + 1.0, "white")); // jamb bollards
  // Curb and pipe rail along the level G opening north of the portal (sv-ne).
  for (const [a, b] of [[30, 49.2]] as Span[]) {
    out.push(faceBox(east, [a, b], 0.3, 0.36, floorAt((a + b) / 2) + 0.95, floorAt((a + b) / 2) + 1.0, "iron"));
  }
  return out;
}

// Pedestrian doors at the foot of the two stair towers, on their outer faces and clear of the slit windows. Without fitted doors
// the game sited one inside the deck, behind the knee wall, where nobody could reach it. No photo shows either face at ground
// level, so position, size and the small canopies are estimates. The south one looks to Memorial Gymnasium, the west one to the stadium.
const SOUTH_DOOR = { u: -551.4, y: 2.12 }, WEST_DOOR = { w: 6.0, y: 0.35 };
const doors: FittedDoor[] = [
  { u: SOUTH_DOOR.u, w: S + 0.6, axis: "w", y: SOUTH_DOOR.y, width: 1.5, height: 2.3, glazed: true },
  { u: Wf, w: WEST_DOOR.w, axis: "u", flip: true, y: WEST_DOOR.y, width: 1.5, height: 2.3, glazed: true },
];
const canopies: Slab[] = [
  garageBox([SOUTH_DOOR.u - 1.1, SOUTH_DOOR.u + 1.1], [S + 0.6, S + 1.9], SOUTH_DOOR.y + 2.6, SOUTH_DOOR.y + 2.75, "towerConcrete"),
  garageBox([Wf - 1.3, Wf], [WEST_DOOR.w - 1.1, WEST_DOOR.w + 1.1], WEST_DOOR.y + 2.6, WEST_DOOR.y + 2.75, "towerConcrete"),
];

// Walks to the doors: along the south face, between the wall and the surveyed row of hornbeams, from the lane by the stadium to the
// 25th Avenue sidewalk, and a short one from the west door to the same lane. Widths are estimates.
const walks: NonNullable<Massing["walks"]> = [
  { points: [[-614, 63.9], [-560, 63.9], [-503.6, 63.6]], width: 2.2, tone: "sidewalk" },
  { points: [[Wf - 0.1, WEST_DOOR.w], [-607.5, WEST_DOOR.w + 0.6], [-613.5, 14.5]], width: 2.0, tone: "sidewalk" },
];

const volumes: Volume[] = [
  ...towers.map((t) => t.volume),
  { u: [-575, -543], w: [24, S], outline: blockOutline, y0: roof, eave: blockTop, roof: "flat", roofColor: "mcguginRust", solidWall: "white" },
  { u: [-598.8, -575], w: [26, 60], outline: curvedOutline, y0: roof, eave: curvedTop, roof: "flat", roofColor: "recBrown", solidWall: "white" },
];

export const KENSINGTON_GARAGE: Massing = {
  grid: 58.7,
  volumes,
  doors,
  walks,
  signs,
  ramps: [gFloor],
  slabs: [
    ...runs.flatMap((run) => deckFacade(run, stack, { kneeTone: "towerConcrete" })),
    ...arcDeckFacade(arc, stack, 2.2 + 0.9, 2, "towerConcrete"),
    ...brickPortal(east, opening, 1.0, portalHead, portalTop, 0.45),
    ...deckPlates([{ u: [Wf, E], w: [N, S] }, { u: [-605.0, Wf], w: [31, 54.5] }], stack, "deck", "stadiumTan"),
    ...interior(),
    ...towers.flatMap((t) => t.slabs),
    ...bridge([-600.5, -594.5], [-13.2, N], 7.0, 10.0),
    ...bridge([-551.8, -547.8], [S + 0.6, 74.5], roof + 0.2, roof + 3.2),
    ...upperBlock(),
    ...roofDressing(),
    ...gate(),
    ...canopies,
  ],
};
