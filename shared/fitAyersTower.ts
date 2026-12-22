// Jim Ayers Tower, Vanderbilt University Hospital, in the 6.5 degree grid of the East Garage record (its OSM outline predates the tower).
// Plan: Google Maps satellite view read on 22 Dec 2026, corners good to about 3 m. Look: VUMC's published views (news.vumc.org,
// 7 Sep 2025 and 12 Oct 2026) of the finished tower and its entrance, and a staff photo of the lobby roof from September 2025.
// VUMC gives 15 storeys plus a mechanical penthouse, and a lobby open since 12 October 2026. The floor pitch, stone pier sizes and
// drop-off layout are estimates. No construction is drawn (user request). Heights are metres above the record's base: Medical
// Center Drive lies at about 1.2, the 21st Avenue side at about 6.5.
import type { Fence, FittedDoor, FittedSign, Pavement, Slab, Volume } from "./buildingSpecs";

type Span = [number, number];
const PITCH = 4.07;
/** The L: a long wing on Medical Center Drive and a south wing toward 21st Avenue, open at the north east for the lobby. */
export const AYERS = { south: -784.5, north: -747.8, west: 219.65, inner: 243.3, notch: -765, east: 268.5, street: 6.5, stone: 11.4, podium: 19.8, top: 60.8, pitch: PITCH };
const A = AYERS;
const flat = (u: Span, w: Span, eave: number, y0?: number): Volume => ({ u, w, eave, roof: "flat", roofColor: "membrane", ...(y0 === undefined ? {} : { y0 }) });
const steps = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

/** Curtain wall faces, each drawn from a to b with its glass facing left of that line, over whole floors from y. */
export const AYERS_GLASS: { a: Span; b: Span; y: number; floors: number }[] = [
  { a: [A.south, A.west], b: [A.north, A.west], y: 19.93, floors: 10 }, // Medical Center Drive
  { a: [A.north, A.west], b: [A.north, 239.4], y: 19.93, floors: 10 },
  { a: [-751.8, A.inner], b: [A.notch, A.inner], y: 11.79, floors: 12 }, // over the lobby
  { a: [A.notch, A.inner], b: [A.notch, A.east], y: 11.79, floors: 12 },
  { a: [A.notch, A.east], b: [-779.8, A.east], y: 11.79, floors: 12 }, // 21st Avenue
  { a: [A.south, 264.2], b: [A.south, A.west], y: 28.07, floors: 8 }, // over the garage
];

const LOBBY = { u: [-764.9, -748.4] as Span, w: [A.inner, 256] as Span, top: 11.2 };
export const AYERS_VOLUMES: Volume[] = [
  // Cream podium on the drive, glass over it, stone at the foot of the 21st Avenue side.
  { ...flat([A.south, A.north], [220.7, 232], A.podium), solidWall: "mcnCream" },
  { ...flat([A.south, A.north], [232, A.inner], A.stone), solidWall: "towerConcrete" },
  { ...flat([A.south, A.notch], [A.inner, A.east], A.stone), solidWall: "towerConcrete" },
  { ...flat([A.south, A.north], [A.west, A.inner], A.top, A.podium), solidWall: "libraryDarkGlass" },
  { ...flat([A.south, A.north], [232, A.inner - 0.02], A.podium, A.stone), solidWall: "libraryDarkGlass" },
  { ...flat([A.south, A.notch], [A.inner, A.east], A.top, A.stone), solidWall: "libraryDarkGlass" },
  // White stone piers at the two ends of the L.
  { ...flat([-785.1, -779.8], [264.2, 269.4], 62.6), solidWall: "white" },
  { ...flat([-751.8, -747], [239.4, 244.2], 62.6), solidWall: "white" },
  // Mechanical penthouse on the south wing.
  { ...flat([-783, -767.5], [254.5, 263.5], 65, A.top), solidWall: "white" },
  // Glass lobby in the corner of the L, under a white roof with a garden on it.
  { ...flat(LOBBY.u, LOBBY.w, LOBBY.top), solidWall: "garlandGlass" },
  { ...flat([-764.9, -747.4], [A.inner, 257.4], LOBBY.top + 0.7, LOBBY.top), solidWall: "white" },
  // Central Garage reaches the south side of the tower.
  { ...flat([-807, A.south - 0.5], [222, 276.6], 25.8), solidWall: "stadiumCharcoal" },
];

const white = (u: Span, w: Span, y0: number, h: number): Slab => ({ u, w, y0, h, tone: "white" });
const band = (y0: number, h: number, out: number): Slab[] => [
  white([A.south, A.north + out], [A.west - out, A.west], y0, h),
  white([A.north, A.north + out], [A.west, 239.4], y0, h),
  white([A.notch, -751.8], [A.inner, A.inner + out], y0, h),
  white([A.notch, A.notch + out], [A.inner, A.east + out], y0, h),
  white([-779.8, A.notch], [A.east, A.east + out], y0, h),
];
const garageDecks: Slab[] = Array.from({ length: 9 }, (_, i): Slab[] => {
  const y = 0.75 + i * 3.2;
  return [
    { u: [-807, A.south - 0.5], w: [221.3, 222], y0: y, h: 1.5, tone: "towerConcrete" },
    { u: [-807, A.south - 0.5], w: [276.6, 277.3], y0: y, h: 1.5, tone: "towerConcrete" },
    { u: [A.south - 0.5, A.south + 0.1], w: [269.5, 277.3], y0: y, h: 1.5, tone: "towerConcrete" },
  ];
}).flat();
export const AYERS_SLABS: Slab[] = [
  // White grid over the curtain wall: roof band, a band every second floor on the 21st Avenue side, and uprights.
  ...band(A.top - 0.5, 1.7, 0.3),
  ...[19.93, 28.07, 36.21, 44.35, 52.49].flatMap((y) => band(y - 0.14, 0.28, 0.26).slice(2)),
  ...steps(A.inner, A.east, 5).map((w) => white([A.notch, A.notch + 0.3], [w - 0.16, w + 0.16], A.stone, A.top - A.stone)),
  ...steps(-779.6, A.notch, 3).map((u) => white([u - 0.16, u + 0.16], [A.east, A.east + 0.3], A.stone, A.top - A.stone)),
  ...steps(A.notch, -752, 3).slice(1).map((u) => white([u - 0.16, u + 0.16], [A.inner, A.inner + 0.3], LOBBY.top + 0.7, A.top - LOBBY.top - 0.7)),
  // Small square windows up the stone piers.
  ...Array.from({ length: 13 }, (_, i): Slab[] => {
    const y = 9.2 + i * PITCH;
    return [
      { u: [-782.9, -782.1], w: [269.36, 269.44], y0: y, h: 1.3, tone: "stvGlass" },
      { u: [-749.8, -749], w: [244.16, 244.24], y0: y + (i ? 0 : 4), h: 1.3, tone: "stvGlass" },
    ];
  }).flat(),
  // Lobby: pale posts in the glass, roof garden behind a white parapet.
  ...steps(-764.6, -748.7, 6).map((u) => white([u - 0.08, u + 0.08], [256, 256.1], A.street, LOBBY.top - A.street)),
  ...steps(243.8, 255.8, 5).map((w) => white([-748.4, -748.3], [w - 0.08, w + 0.08], A.street, LOBBY.top - A.street)),
  white([-764.9, -747.4], [257.1, 257.4], LOBBY.top + 0.7, 0.9),
  white([-747.7, -747.4], [244.3, 257.1], LOBBY.top + 0.7, 0.9),
  ...[[-763.5, -756.5], [-755.5, -749]].flatMap(([a, b]): Slab[] => [
    { u: [a!, b!], w: [252.6, 256.2], y0: LOBBY.top + 0.7, h: 0.5, tone: "mulch" },
    ...steps(a! + 0.8, b! - 0.8, 4).map((u, i): Slab => ({ u: [u - 0.55, u + 0.55], w: [253.4 + (i % 2) * 0.9, 254.6 + (i % 2) * 0.9], y0: LOBBY.top + 1.1, h: 0.7 + (i % 3) * 0.25, turn: i * 31, tone: "umbrellaGreen" })),
  ]),
  // Dark name wall under the south wing, and the slatted canopy over the drop-off.
  { u: [A.notch, A.notch + 0.14], w: [257.6, 268.2], y0: 6.7, h: 2.7, tone: "stadiumCharcoal" },
  white([-759.4, -758.9], [255.6, 275.5], 10.5, 0.55),
  white([-764.9, -764.4], [257.4, 275.5], 10.5, 0.55),
  ...steps(257.6, 275.2, 13).map((w) => white([-764.4, -759.4], [w - 0.14, w + 0.14], 10.55, 0.42)),
  ...[264.5, 274.8].map((w) => white([-759.3, -759], [w - 0.15, w + 0.15], 6, 4.5)),
  white([-764.8, -764.5], [274.65, 274.95], 6, 4.5),
  // Planted island in the drop-off, with a pale kerb.
  { u: [-756.2, -750.6], w: [265.4, 277.6], y0: 6, h: 0.72, tone: "towerConcrete" },
  { u: [-755.9, -750.9], w: [265.7, 277.3], y0: 6.6, h: 0.18, tone: "mulch" },
  // Steel bollards along the name wall and the door.
  ...steps(254, 268, 7).map((o): Slab => ({ u: [-758.2, -758], w: [o + 3.4, o + 3.6], y0: 6.2, h: 1.25, tone: "slate" })),
  ...garageDecks,
];
export const AYERS_FENCES: Fence[] = [
  { points: [[-746.2, 259], [-746.2, 282]], height: 1.05, pitch: 1.2, tone: "slate" }, // steel rail along the walk
];
export const AYERS_DOORS: FittedDoor[] = [
  { name: "Jim Ayers Tower", u: -753.4, w: 256, y: A.street + 0.06, width: 3, height: 3, axis: "w", glazed: true, storefront: "double" },
  { name: "Jim Ayers Tower", u: -774.5, w: 220.7, y: 1.4, width: 3.4, height: 3, axis: "w", flip: true, glazed: true },
];
export const AYERS_SIGNS: FittedSign[] = [
  { u: A.notch + 0.34, w: 255.9, y0: 56.4, width: 22, height: 3.4, axis: "u", text: "Vanderbilt Health", bg: "#26323b", fg: "#f6f6f2", fontScale: 1.3 },
  { u: A.notch + 0.18, w: 263, y0: 7.3, width: 8.6, height: 1.7, axis: "u", text: "Jim Ayers Tower", subtitle: "Vanderbilt University Hospital", bg: "#2b2530", fg: "#e8e2d6", fontScale: 1.3 },
];
export const AYERS_PAVEMENTS: Pavement[] = [
  // Drop-off court from the lobby to the drive on the 21st Avenue side, with a planted island.
  { points: [[-764.8, 256.1], [-745.6, 256.1], [-745.6, 289], [-757.5, 291], [-764.8, 282]], tone: "patio" },
  { points: [[-784.4, 268.7], [-764.8, 268.7], [-764.8, 272.6], [-784.4, 272.6]], tone: "patio" },
];

// Medical Center East, South Tower: the tall dark glass corner over 21st Avenue beside the lobby (VUMC views above). Same grid.
const CORNER = { u: [-738.4, -730.2] as Span, w: [272.4, 279.5] as Span, y: 8.6, h: 19.6 };
export const EAST_CORNER_GLASS: Slab[] = [
  { u: [-738.48, -738.4], w: CORNER.w, y0: CORNER.y, h: CORNER.h, tone: "stvGlass" },
  { u: CORNER.u, w: [279.5, 279.58], y0: CORNER.y, h: CORNER.h, tone: "stvGlass" },
  ...steps(CORNER.w[0], CORNER.w[1], 5).map((w): Slab => ({ u: [-738.56, -738.46], w: [w - 0.05, w + 0.05], y0: CORNER.y, h: CORNER.h, tone: "slate" })),
  ...steps(CORNER.u[0], CORNER.u[1], 6).map((u): Slab => ({ u: [u - 0.05, u + 0.05], w: [279.56, 279.66], y0: CORNER.y, h: CORNER.h, tone: "slate" })),
  ...steps(CORNER.y, CORNER.y + CORNER.h, 10).flatMap((y): Slab[] => [
    { u: [-738.56, -738.46], w: CORNER.w, y0: y - 0.05, h: 0.1, tone: "slate" },
    { u: CORNER.u, w: [279.56, 279.66], y0: y - 0.05, h: 0.1, tone: "slate" },
  ]),
];
