import type { Fence, FittedSign, GardenPlant, GroundPaint, Massing, Pavement, PavementTone, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { closed, rect, run, stripes } from "./caterpillarPlaza";
import { strip } from "./esbWalls";
import { arc, clockwise, planVolume, type Plan } from "./wallBands";

// Forecourt, fountain, gardens and street edge of Loews Vanderbilt Plaza, grid 58.8, read off the 2026 aerial. The diagonal paving goes on from
// CAT_STRIPES.end with the same angle and pitch. Heights are above the building base; the plaza lies about 5 m over it.
const CURB: Plan = [[172, -182.2], [170, -178.1], [165.8, -170.1], [161.3, -165.7], [156.5, -162.1], [155.2, -161.6]]; // edge of the walk along the garden
const GARDEN_WALL: Plan = [[171.8, -174.1], [170.7, -173.2], [169.3, -171.4], [166.2, -167.4], [163.1, -163.9], [159.6, -161.2], [156, -159.5], [152.9, -158.1]];
const CURVE: Plan = [[172.8, -171.4], [173.4, -168.4], [174.7, -166], [176.5, -164], [178.8, -162.4], [181.6, -161.3], [184.8, -160.8]]; // foot of the podium
const ISLAND: Plan = [[154.7, -198], [155.1, -190], [155.1, -173.6], [153.6, -170.5], [150.7, -168.9], [140.1, -168.9], [138, -170.1], [137.4, -172.3], [137.4, -198]];
const PATIO: Plan = [[147.2, -195.1], [149.4, -194.7], [151.4, -193.3], [153.8, -193.3], [155, -191.4], [155, -189.6], [151.6, -189.6], [151.6, -175.4], [150.9, -173.2], [149.1, -171.4], [147.2, -170.8], [144.7, -171.4], [143.3, -172.7], [142.7, -174.5], [142.7, -179.7],
  [140.5, -179.8], [139.4, -180.7], [138.8, -182.1], [137.5, -182.1], [137.5, -183.6], [138.8, -183.6], [139.4, -184.7], [140.5, -185.8], [142.6, -185.9], [142.6, -190.9], [143.6, -193.1], [145.4, -194.6]];
const SEAT_WALL: Plan = [[151.7, -188.3], [151.7, -175.4], [150.9, -173.1], [149.1, -171.4], [147.2, -170.8], [144.9, -171.3], [143.4, -172.7], [142.7, -174]];
const SHRUBS: Plan = [[154.6, -197.4], [154.6, -193.6], [151.4, -193.5], [148.9, -195.1], [145.4, -195.1], [142.7, -193.3], [141.9, -193.1], [138.5, -195.1], [138.5, -197.4]];
const CORNER: Plan = [[137, -160.8], [140.1, -160.6], [141.9, -159.9], [142.7, -158.6], [142.7, -154.3], [137, -154.3]]; // the rest of the sign island
const TERRACE: Plan = [[244.8, -169.6], [245.1, -161.2], [244.6, -159.5], [243.2, -157.5], [240.2, -155.5], [236.7, -154.4], [226, -154.4], [226, -158.6]];
// Lay-by on West End, concrete like the walk, and its curb line; the raised island lies between it and the avenue.
const BAY: Plan = [[225.9, -151.9], [222.4, -152.6], [220.2, -155], [217.5, -156.9], [215.3, -158.1], [211.8, -158.7], [207.3, -158.7], [204.7, -158.1], [202.5, -156.9], [200.3, -154.5], [197.6, -153], [193.2, -151.9]];
const ISLE: Plan = [...arc(214.6, -153.35, 1.5, 90, -90, 6), ...arc(205.3, -153.35, 1.5, 270, 90, 6)];
const FOUNTAIN = { u: 147.1, w: [-190.1, -175.5], r: 2.05 } as const, SMALL: [number, number] = [169.8, -163.4];

/** Long basin with half round ends. */
const oval = (r: number): Plan => [...arc(FOUNTAIN.u, FOUNTAIN.w[1], r, 0, 180, 8), ...arc(FOUNTAIN.u, FOUNTAIN.w[0], r, 180, 360, 8)];
const disc = ([u, w]: readonly [number, number], r: number, steps = 14): Plan => arc(u, w, r, 0, 360 - 360 / steps, steps - 1);
const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });

export function loewsPlaza() {
  const pavements: Pavement[] = [
    paved([[137, -212], [138.8, -212], [138.8, -204.3], [153.8, -204.3], [153.8, -205.8], [170.5, -205.8], [172.2, -202.8], [172.7, -199.4], [172.7, -174.1], ...GARDEN_WALL, [151.8, -157.5], [149.5, -154.3], [137, -154.3]], "catBuff"),
    paved(rect(137, 138.8, -262, -212), "catDeck"),
    ...[[[137, -168.8], [155.1, -168.8], [155.1, -161.6], [151.6, -160.3], [142.4, -160], [137, -161]], [[142.9, -159.9], [151.4, -160.2], [149.7, -156.2], [142.9, -156.2]], rect(155.2, 172.6, -199.3, -182.2), [[154, -205.7], [170.5, -205.7], [172.1, -202.8], [172.1, -199.4], [154, -199.4]], [[155.2, -182.2], ...CURB]].flatMap((area) => stripes(area as Plan)),
    paved(ISLAND, "mulch"), paved(PATIO, "catDrop"), paved(SHRUBS, "pineStraw"),
    paved([[154.6, -187.8], [155, -174.5], [153.8, -171.4], [152.9, -172.7], [154.1, -175.4], [154.1, -187.8]], "calhounOlive"),
    paved([[142.3, -175], [142.9, -172.3], [139.4, -169.4], [138, -170.8], [137.8, -179.8], [140.1, -179.6]], "calhounOlive"), paved([[142.3, -191.4], [142.3, -189.1], [139.2, -186.5], [137.8, -186.5], [137.8, -194.9], [140.1, -194]], "calhounOlive"),
    paved(CORNER, "mulch"),
    // West garden: paved court, lawn, planted edges.
    paved([[172.7, -174.1], ...CURVE, [185, -155.7], [155.1, -155.7], [151.8, -157.5], ...[...GARDEN_WALL].reverse()], "catDrop"),
    paved([[173.6, -163.9], [172.2, -165.7], [170.2, -167.3], [168.3, -167.8], [166.2, -165.7], [164.9, -163], [166.7, -161.2], [168, -164.6], [169.6, -165.8], [171.4, -165], [172.4, -162.6]], "calhounOlive"),
    paved([[176, -161.5], [184.8, -160.6], [184.8, -155.8], [170.6, -155.8], [171.6, -158.4]], "mulch"), paved([[155.1, -155.8], [152, -157.4], [156, -159.3], [159.6, -161], [161.2, -160.8], [164.5, -157.8], [170.3, -157.2], [170.3, -155.8]], "mulch"), paved(rect(152.2, 185, -155.5, -154.3), "mulch"),
    // West End frontage, bus bay, corner terrace.
    paved([[185.2, -160.7], [203.4, -160.7], [203.4, -159.5], [202.1, -157.7], [198.6, -155.6], [186.8, -155.6]], "mulch"), paved([[186.8, -155.4], [198.6, -155.4], [202.1, -157.5], [203.4, -159.3], [203.4, -160.7], [225.6, -160.7], [225.6, -152], [186.8, -152]], "paving"), paved([...BAY, [193.2, -149.8], [225.9, -149.8]], "catDrop"), paved(strip(BAY, 0.35), "catPaver"), paved(ISLE, "catBuff"),
    paved([...TERRACE, [226, -160.7], [236.9, -160.7], ...arc(236.9, -165.6, 4.85, 78, 0, 5), [241.8, -169.6]], "patio"),
    ...([[-227.5, -219], [-216, -207], [-203.5, -195.5]] as const).map(([a, b]) => paved(rect(242.6, 245, a, b), "calhounOlive")),
  ];
  const clear = (points: Plan, tone: GroundPaint["tone"]): GroundPaint => ({ points: clockwise(points), tone, layer: 0 });
  const groundPaint: GroundPaint[] = [clear(oval(2.9), "catDrop"), clear(disc(SMALL, 1.4), "catDrop"), clear([[126.8, -157], [140.8, -157], [140.8, -155.6], [126.8, -155.6]], "mulch")];

  const slabs: Slab[] = [], tubes: Tube[] = [], low = (h: number, tone: SlabTone = "white"): Omit<Slab, "u" | "w" | "turn"> => ({ onGround: true, h, tone });
  const inner = strip(GARDEN_WALL, -1.15).slice(GARDEN_WALL.length).reverse();
  slabs.push(
    ...run(closed(ISLAND), 0.16, low(0.15, "limestone"), 4), ...run([...CORNER.slice(0, 5)], 0.16, low(0.15, "limestone"), 4), ...run(CURB.slice(1), 0.16, low(0.14, "limestone"), 4), ...run([[163.3, -181.9], [163.3, -180.3], [162.2, -179.3], [160.9, -179.3], [160.6, -181.9]], 0.16, low(0.15, "limestone")),
    // Fountain: rim, seat wall with hedge behind it, benches.
    ...run(closed(oval(2.4)), 0.7, { y0: 5, h: 1.05, tone: "limestone" }), ...run(SEAT_WALL, 0.35, low(0.55)), ...run([[152.5, -187.8], [152.5, -172.9]], 1.1, low(1, "ivy"), 3),
    ...run([[153.7, -189], [153.6, -175.6]], 0.7, low(0.2, "garlandCoralDeep"), 3), ...run([[152, -170.6], [149.6, -169.8], [144.4, -169.8], [141.6, -169.6]], 0.8, low(0.2, "garlandCoralDeep"), 3),
    ...run(GARDEN_WALL, 0.3, low(0.75), 3), ...run(inner, 0.3, low(0.95), 3), ...run(strip(GARDEN_WALL, -0.58).slice(GARDEN_WALL.length), 0.75, low(0.62, "mulch"), 3),
    // Garden walls to the street, the ramped end at the drive, a gate gap at u 165.
    ...run([[152, -157.5], [155.1, -155.9]], 0.35, low(1.2), 3), ...run([[155.1, -155.9], [157, -155.9]], 0.35, low(1), 3), ...run([[157, -155.9], [164.6, -155.9]], 0.35, low(0.75), 3), ...run([[166.2, -155.9], [168.6, -155.9]], 0.35, low(1.2), 3), ...run([[168.6, -155.9], [185, -155.9]], 0.35, low(0.7), 4),
    ...run([[153.4, -154.9], [164.4, -154.9]], 0.9, low(0.75, "ivy"), 3), ...run([[166.4, -154.9], [184, -154.9]], 0.9, low(0.7, "ivy"), 3),
    ...run([[173.9, -163.7], [172.4, -166.1], [170.2, -167.6], [168.3, -168.1]], 0.3, low(0.5)), ...run(arc(SMALL[0], SMALL[1], 1.9, 150, 300, 6), 0.28, low(0.45)), ...run(closed(disc(SMALL, 0.95)), 0.3, low(0.6, "limestone")),
    // West End frontage: ramp wall, planter walls, bus bay island.
    ...run([[220.7, -159.5], [203.4, -159.5]], 0.3, low(1.1), 3), ...run([[203.4, -159.5], [202.1, -157.7], [198.6, -155.5], [186.8, -155.5], [185.1, -160.2]], 0.3, low(0.8), 3),
    ...run(BAY, 0.16, low(0.15, "limestone"), 3), ...run([[214.8, -153.35], [205.1, -153.35]], 2.9, low(0.17, "limestone"), 1.4), ...[[215.1, 2.3], [215.7, 1.4], [204.8, 2.3], [204.2, 1.4]].map(([u, wide]): Slab => ({ u: [u! - 0.35, u! + 0.35], w: [-153.35 - wide! / 2, -153.35 + wide! / 2], ...low(0.17, "limestone") })),
    ...run(TERRACE, 0.32, low(0.5), 3),
    // Street sign: black panel in a white curved wall, on both sides of the edge between the two fits.
    ...run([[126.9, -157.1], [130, -156.4], [136.8, -156.3], [140.7, -156.9]], 0.4, low(1.25), 4), { u: [130.1, 136.6], w: [-156.45, -156.05], onGround: true, rise: 0.1, h: 1.75, tone: "garlandBlack" },
  );
  for (const [u, w, du, dw] of [[151.2, -186, 0.5, 1.8], [151.2, -182.3, 0.5, 1.8], [147.4, -171.7, 1.5, 0.5], [143.9, -192.4, 0.6, 1.5]] as const) slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], onGround: true, rise: 0.3, h: 0.12, tone: "terracotta" }, { u: [u - du / 2 + 0.05, u + du / 2 - 0.05], w: [w - dw / 2 + 0.15, w + dw / 2 - 0.15], onGround: true, h: 0.3, tone: "terracotta" });
  const volumes: Volume[] = [planVolume(clockwise(oval(FOUNTAIN.r + 0.1)), 5.85, { solidWall: "catDrop", roofColor: "sage" })];
  for (const w of [-189, -187, -184, -176.6, -173.9]) tubes.push({ from: [147.1, w, 5.8], to: [147.1, w, 6.5], radius: 0.07, endRadius: 0.02, tone: "white" });
  tubes.push({ from: [147.1, -181.2, 5.8], to: [147.1, -181.2, 6.9], radius: 0.4, endRadius: 0.1, tone: "bakerMetal" }, { from: [SMALL[0], SMALL[1], 4.9], to: [SMALL[0], SMALL[1], 5.55], radius: 0.85, tone: "catDark" }, { from: [SMALL[0], SMALL[1], 5.5], to: [SMALL[0], SMALL[1], 6], radius: 0.18, tone: "limestone" });
  // Flagpoles behind the street sign, lamp posts, bollards and planters by the porch.
  for (const [u, w, h] of [[131.3, -158.6, 8.2], [133.7, -160.2, 9.4], [136.1, -158.6, 8.2]] as const) tubes.push({ from: [u, w, 5.8], to: [u, w, 6 + h], radius: 0.07, endRadius: 0.04, tone: "bakerMetal" });
  for (const [u, w, y] of [[158.6, -152.6, 5], [168.6, -153.3, 4.4], [214.7, -153.3, 2.2], [240, -153.4, 0.8], [231.8, -152.9, 1]] as const) tubes.push({ from: [u, w, y], to: [u, w, y + 4.4], radius: 0.09, endRadius: 0.06, tone: "catDark" }, { from: [u, w, y + 4.4], to: [u, w, y + 5], radius: 0.24, endRadius: 0.16, tone: "catWhite" });
  for (const [u, w] of [[162.6, -180], [161.4, -179.7], [161.9, -181]] as const) tubes.push({ from: [u, w, 4.8], to: [u, w, 5.8], radius: 0.13, tone: "catDark" });
  for (const [u, w] of [[171.3, -177.6], [171, -175.9]] as const) tubes.push({ from: [u, w, 4.8], to: [u, w, 5.5], radius: 0.35, endRadius: 0.45, tone: "catDark", mouth: "ivy" });
  // Crossing sign beside the path through the island and the no parking board on its lawn.
  slabs.push({ u: [138.06, 138.14], w: [-184.34, -184.26], onGround: true, h: 2.3, tone: "catDark" }, { u: [138, 138.6], w: [-179.35, -179.25], onGround: true, h: 1.45, tone: "catDark" }, { u: [138.04, 138.56], w: [-179.25, -179.22], onGround: true, rise: 0.12, h: 0.85, tone: "cupRed" }, { u: [138.04, 138.56], w: [-179.25, -179.22], onGround: true, rise: 0.97, h: 0.32, tone: "white" });
  // Bus shelter on 21st: frame, glass back, curved roof.
  for (const w of [-193.4, -190]) slabs.push({ u: [244.2, 245.9], w: [w - 0.05, w + 0.05], onGround: true, rise: 0.15, h: 2.1, tone: "bakerMetal" });
  slabs.push({ u: [244.15, 244.25], w: [-193.4, -190], onGround: true, rise: 0.2, h: 2, tone: "stripGreen" }, { u: [244, 246.1], w: [-193.6, -189.8], onGround: true, rise: 2.3, h: 0.12, tone: "catDark" }, { u: [244.5, 244.9], w: [-193, -190.4], onGround: true, h: 0.45, tone: "bakerMetal" });

  const bush = (kind: GardenPlant["kind"], u: number, w: number, h: number, r: number, i: number): GardenPlant => ({ kind, u, w, h, r, seed: 900 + i });
  const plants: GardenPlant[] = [];
  // Yellow shrubs in rows by the office legs.
  for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const u = 139.4 + i * 1.75, w = -196.8 + k * 1.25; if (k < 2 || u < 141.6 || u > 151) plants.push(bush("abelia", u + (k % 2) * 0.8, w, 0.6, 0.55, plants.length)); }
  for (const [u, w, h, r] of [[209.4, -160, 3.6, 1.3], [206.1, -160, 3.4, 1.3], [203, -160, 3.8, 1.4], [199.4, -157.9, 4.4, 1.9], [195.9, -158, 4.2, 1.9], [193, -158, 4.2, 1.8], [188.4, -158.2, 4.4, 2], [172, -157, 3.4, 1.1], [169, -156.9, 2.6, 0.9], [164, -157, 3.2, 1.2], [161.8, -157.3, 3, 1.1], [181, -157, 2.4, 1.2]] as const) plants.push(bush("evergreen", u, w, h, r, plants.length));
  for (const [u, w] of [[143.6, -188.2], [141.6, -187.4], [166, -166.2], [163.6, -161.2], [246.6, -175]] as const) plants.push(bush("russetMound", u, w, 0.9, 0.8, plants.length));
  for (const [u, w] of [[244, -172.8], [243.9, -200], [243.9, -211.5], [231.5, -156.6]] as const) plants.push({ kind: "greenTree", u, w, h: 5, r: 2.1, seed: 940 + plants.length });

  const fences: Fence[] = [
    { points: TERRACE, height: 1.35, pitch: 1.3, tone: "iron" }, { points: [[164.7, -155.9], [166.1, -155.9]], height: 1.4, pitch: 0.14, tone: "iron" }, { points: [[220.6, -159.6], [203.6, -159.6]], height: 1.9, pitch: 1.5, tone: "iron" },
  ];
  const patioTables: NonNullable<Massing["patioTables"]> = [[229, -157.4], [232.6, -157.6], [236, -157.2], [239.4, -158.4], [242.6, -161.6], [243.4, -165.4]].map(([u, w]) => ({ u: u!, w: w!, y: u! > 238 ? 0.75 : 1.2, tone: "catDark" as const }));
  patioTables.push({ u: 176, w: -166.6, y: 5, tone: "stadiumTan" }, { u: 178.6, w: -165, y: 5, tone: "stadiumTan" });
  const signs: FittedSign[] = [
    { u: 133.35, w: -156.02, axis: "w", y0: 7.4, width: 5.4, height: 0.95, text: "LOEWS", bg: "transparent", fg: "#f1efe8", fontScale: 1.4 }, { u: 133.35, w: -156.02, axis: "w", y0: 6.95, width: 4.6, height: 0.42, text: "VANDERBILT HOTEL", bg: "transparent", fg: "#f1efe8", fontScale: 1.2 },
    { u: 138.1, w: -184.24, axis: "w", y0: 7.75, width: 1.5, height: 1.5, text: "\u25c6", bg: "transparent", fg: "#f2b21c", fontScale: 1.5 }, { u: 138.3, w: -179.2, axis: "w", y0: 6.15, width: 0.5, height: 0.75, text: "NO\nPARKING\nTOW AWAY\nZONE", bg: "transparent", fg: "#ffffff" },
  ];
  return { pavements, groundPaint, volumes, slabs, tubes, plants, fences, patioTables, signs };
}
