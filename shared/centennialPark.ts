// Centennial Park layout: where every monument, bench, bed and tree stands. Pure data in local meters (+x east, +z north), shared by
// the path generator, the building fits and the game. Positions come from the Google Maps pins and satellite view and from live
// OpenStreetMap, checked against each other. Sources and photo dates per item: docs/centennial-park.md.
// Facings are compass degrees (0 north, clockwise): the way the front of the thing looks.
export type P2 = readonly [number, number];
type P = P2;

export type MonumentKind =
  | "thomas" | "suffrage" | "robertson" | "gunboat" | "goldStar" | "civilWar" | "womansDepartment" | "exposition"
  | "treeArt" | "memoryGarden" | "conversationBench" | "swiftBench" | "gardenUrn" | "volleyball" | "playground"
  | "cafePatio" | "seatWalls" | "springHead" | "bridgeWalls" | "lakeJet";

export interface Monument { kind: MonumentKind; name: string; x: number; z: number; facing: number; plaque?: readonly string[] }

export const MONUMENTS: readonly Monument[] = [
  { kind: "thomas", name: "John W. Thomas Statue", x: -968.5, z: 69.4, facing: 235, plaque: ["JOHN W. THOMAS", "President of the", "Centennial Exposition"] },
  { kind: "suffrage", name: "Tennessee Woman Suffrage Monument", x: -868.3, z: 137, facing: 145, plaque: ["TENNESSEE WOMAN", "SUFFRAGE MONUMENT"] },
  { kind: "robertson", name: "James Robertson Monument", x: -776.9, z: 184.5, facing: 215, plaque: ["JAMES ROBERTSON", "Founder of Nashville"] },
  { kind: "gunboat", name: "Gunboat Tennessee Monument", x: -652.8, z: 15.2, facing: 100, plaque: ["TENNESSEE"] },
  { kind: "goldStar", name: "World War I Gold Star Monument", x: -546.9, z: -128.6, facing: 215, plaque: ["GOLD STAR", "World War I"] },
  { kind: "civilWar", name: "Civil War Memorial", x: -881, z: -36.8, facing: 235, plaque: ["CIVIL WAR", "MEMORIAL"] },
  { kind: "womansDepartment", name: "Woman's Department Monument", x: -950.7, z: -17.8, facing: 190, plaque: ["WOMAN'S", "DEPARTMENT", "1897"] },
  { kind: "exposition", name: "1897 Tennessee Centennial Exposition Monument", x: -839, z: 245.3, facing: 215, plaque: ["1897 TENNESSEE", "CENTENNIAL", "EXPOSITION"] },
  { kind: "treeArt", name: "Tree Art", x: -864.6, z: 172.8, facing: 45 },
  { kind: "memoryGarden", name: "Children's Memory Garden", x: -1041.5, z: 5.5, facing: 25, plaque: ["CHILDREN'S", "MEMORY GARDEN"] },
  { kind: "swiftBench", name: "Taylor Swift Bench", x: -1064, z: 290.6, facing: 168, plaque: ["For Taylor Swift", "A bench for you to read on", "at Centennial Park", "Welcome home, Nashville"] },
  { kind: "conversationBench", name: "Dolly Parton Bench", x: -1094.1, z: 352.2, facing: 160, plaque: ["Turn a page, sing a song,", "and imagine"] },
  { kind: "conversationBench", name: "Convenient Conversation", x: -775.5, z: 106.8, facing: 250 },
  { kind: "conversationBench", name: "Conversation bench", x: -742, z: 74, facing: 20 },
  { kind: "gardenUrn", name: "Sunken Garden urn", x: -1108.2, z: 330.5, facing: 0 },
  { kind: "volleyball", name: "Volleyball Courts", x: -1256, z: 160, facing: 55 },
  { kind: "playground", name: "Centennial Park Playground", x: -986, z: -38, facing: 145 },
  { kind: "cafePatio", name: "Croquet Cafe patio", x: -1171.4, z: 328.4, facing: 161 },
  { kind: "seatWalls", name: "Musicians Corner", x: -790, z: -174, facing: 330 },
  { kind: "springHead", name: "Cockrill Spring", x: -684.4, z: -168.4, facing: 215, plaque: ["COCKRILL", "SPRING"] },
  { kind: "bridgeWalls", name: "Lake Watauga Bridge", x: -1057.2, z: 302.3, facing: 251.5, plaque: ["1906"] },
  { kind: "lakeJet", name: "Lake fountain", x: -930.9, z: 400.3, facing: 0 },
  { kind: "lakeJet", name: "Lake fountain", x: -905.8, z: 317.6, facing: 0 },
  { kind: "lakeJet", name: "Lake fountain", x: -817.3, z: 237.3, facing: 0 },
];

/**
 * The two Great Lawn promenades: a clear concrete walk down the middle and a paver strip each side with a planted square every
 * `pitch` meters, one tree in each. Measured on the satellite view: 16 m wide, 6.1 m clear, planters 4.3 by 2.9 m.
 */
export interface Promenade { id: string; from: P; to: P; first: number; gaps: readonly (readonly [number, number])[] }
export const PROMENADE = { width: 16, clear: 6.1, planter: [4.3, 2.9] as const, pitch: 10.65, edge: 0.5 };
export const PROMENADES: readonly Promenade[] = [
  { id: "east", from: [-882.6, 156.8], to: [-743.1, -43.5], first: 5.2, gaps: [[17, 33], [67, 76], [163, 173]] },
  { id: "west", from: [-959.6, 56.6], to: [-855.4, -88.5], first: 5.2, gaps: [[31, 40], [110, 121]] },
];

export interface Planter { x: number; z: number; ring: [number, number][] }
const lineOf = ({ from: [ax, az], to: [bx, bz] }: Promenade) => {
  const length = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / length, dz = (bz - az) / length;
  return { length, at: (s: number, side: number): [number, number] => [ax + dx * s - dz * side, az + dz * s + dx * side] };
};
const rect = (at: (s: number, side: number) => [number, number], s0: number, s1: number, a: number, b: number): [number, number][] =>
  [at(s0, a), at(s1, a), at(s1, b), at(s0, b)];

/** The paver strip on one side (-1 or 1) of a promenade's clear walk. */
export function promenadeStrip(p: Promenade, side: -1 | 1): [number, number][] {
  const { length, at } = lineOf(p);
  return rect(at, 0, length, side * PROMENADE.clear / 2, side * PROMENADE.width / 2);
}

/** Every planted square along both promenades, in pairs either side of the clear walk. Crossings and plazas stay open. */
export function promenadePlanters(): Planter[] {
  const { width, planter: [across, along], pitch, edge } = PROMENADE, middle = width / 2 - edge - across / 2;
  return PROMENADES.flatMap((p) => {
    const { length, at } = lineOf(p), out: Planter[] = [];
    for (let s = p.first; s < length - along; s += pitch) {
      if (p.gaps.some(([a, b]) => s + along / 2 > a && s - along / 2 < b)) continue;
      for (const side of [-middle, middle]) {
        const [x, z] = at(s, side);
        out.push({ x, z, ring: rect(at, s - along / 2, s + along / 2, side - across / 2, side + across / 2) });
      }
    }
    return out;
  });
}

/** Benches between the promenade planters, back to the lawn and facing the walk, plus the ones along the lake and the garden. */
export function parkBenches(): { x: number; z: number; yaw: number }[] {
  const out: { x: number; z: number; yaw: number }[] = [];
  const { width, pitch } = PROMENADE;
  for (const p of PROMENADES) {
    const { length, at } = lineOf(p);
    for (let s = p.first + pitch / 2, i = 0; s < length - 4; s += pitch, i++) {
      if (i % 2 || p.gaps.some(([a, b]) => s > a - 2 && s < b + 2)) continue;
      for (const side of [-1, 1]) {
        const [x, z] = at(s, side * (width / 2 - 1.1)), [cx, cz] = at(s, 0);
        out.push({ x, z, yaw: Math.atan2(cx - x, cz - z) });
      }
    }
  }
  const deg = Math.PI / 180;
  for (const [x, z, facing] of LAWN_BENCHES) out.push({ x, z, yaw: facing * deg });
  return out;
}
const LAWN_BENCHES: readonly (readonly [number, number, number])[] = [
  [-1036.5, 283.2, 20], [-1006, 285.5, 10], [-965, 290.2, 10], [-828.3, 227.6, 90], [-848.4, 256.8, 44], [-870.1, 266.9, 50], // lake shore, facing the water
  [-789, 218, 227], [-817, 257, 261], [-855.9, 312.1, 244], [-883.5, 345, 272], // east shore
  [-789.4, 143, 90], [-779.4, 100.8, 60], [-753, 66.5, 25], // lawn drive, facing the bandshell
  [-1085.6, 313.2, 325], // Sunken Garden
];

/** Park trees. Height and crown radius in meters. */
export interface ParkTree { x: number; z: number; height: number; crownRadius: number; genus: string }
export function parkTrees(): ParkTree[] {
  const street = promenadePlanters().map(({ x, z }, i): ParkTree => {
    const k = ((i * 37) % 11) / 11;
    return { x, z, height: 6.4 + k * 1.8, crownRadius: 1.9 + k * 0.5, genus: i % 2 ? "Quercus" : "Ulmus" };
  });
  return [...street, ...GARDEN_TREES.map(([x, z, height, crownRadius, genus]) => ({ x, z, height, crownRadius, genus }))];
}
const GARDEN_TREES: readonly (readonly [number, number, number, number, string])[] = [
  [-1076.5, 296.6, 8.2, 2.6, "Lagerstroemia"], [-1079.8, 297.4, 8.6, 2.6, "Lagerstroemia"], [-1078.6, 293.9, 7.8, 2.4, "Lagerstroemia"], // crape myrtles behind the bench
  [-1068.4, 292.8, 7.4, 2.3, "Lagerstroemia"], [-1071.2, 281, 8.8, 3.4, "Acer"],
  [-1112.6, 310.5, 11, 3.6, "Magnolia"], [-1122.4, 336, 7.2, 2.6, "Cornus"], [-1086.4, 344.6, 7, 2.5, "Cornus"],
];

/** Ground where the lidar trees predate the 2026 park or stand on something modelled here: they are not drawn. */
const CLEARED: readonly (readonly P[])[] = [
  ...PROMENADES.map((p) => { const { length, at } = lineOf(p), h = PROMENADE.width / 2 + 1.2; return rect(at, -2, length + 2, -h, h); }),
  [[-1119.5, 315], [-1106, 313.5], [-1088, 317.5], [-1073.5, 327], [-1086, 345], [-1106, 351], [-1123, 350], [-1124, 326]], // Sunken Garden bowl
  [[-1071, 311], [-1070, 281], [-1046, 281], [-1050, 312]], // bridge, garden steps and the reading bench
  [[-1098, 356], [-1098, 347.5], [-1089, 347.5], [-1089, 356]], // Dolly Parton Bench
  [[-1068.5, 360.5], [-1058.5, 347.5], [-1009, 389], [-1020, 403]], // Event Pavilion and its terrace
  [[-1186, 336], [-1172, 312], [-1146, 316], [-1142, 342], [-1160, 354]], // Croquet Cafe patio
  [[-978.5, 70.5], [-969, 57.8], [-958, 66.6], [-967.5, 80]], // Thomas terrace
  [[-1054, 14], [-1046, -3.5], [-1031.5, -2.5], [-1031.5, 14], [-1040, 20]], // Children's Memory Garden
  [[-890, 171], [-880, 158], [-859, 172], [-869, 186]], // Parthenon east plaza and Tree Art
  [[-660, 22], [-660, 8], [-645, 8], [-645, 22]], // Gunboat Tennessee
  [[-722, 91], [-705, 84], [-694, 101], [-709, 111]], // bandshell
  [[-782, 189], [-782, 179], [-771, 179], [-771, 189]], // James Robertson
  [[-552, -124], [-552, -134], [-541.5, -134], [-541.5, -124]], [[-886, -32], [-886, -42], [-876, -42], [-876, -32]], [[-955, -13], [-955, -22], [-946, -22], [-946, -13]],
  [[-1009, -26], [-1009, -52], [-966, -52], [-966, -22]], [[-1271, 163], [-1257, 140], [-1240, 153], [-1255, 178]], // playground, volleyball
];
export function inside(x: number, z: number, ring: readonly P[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j]!, [bx, bz] = ring[i]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
export const inParkClearing = (x: number, z: number): boolean => x > -1300 && x < -530 && z > -240 && z < 420 && CLEARED.some((ring) => inside(x, z, ring));

/** Sunken Garden beds (OSM garden outlines): soil rings with what grows in them. `hole` keeps the lawn inside a border bed. */
export type BedPlant = "annuals" | "border" | "hedge" | "shade" | "cover";
/** `hue` picks the flower color (CONFIG.centennialPark.annuals), otherwise beds take turns. */
export interface Bed { ring: readonly P[]; plant: BedPlant; stone?: true; hue?: number }
const disc = (x: number, z: number, r: number, n = 14): P[] => Array.from({ length: n }, (_, i): P => { const a = (i / n) * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; });
export const GARDEN_BEDS: readonly Bed[] = [
  // The long border round the bowl, split into convex runs: outer stone edge outside, inner edge on the lawn.
  { plant: "border", stone: true, ring: [[-1117.8, 328.7], [-1121.5, 337.1], [-1121.9, 343.8], [-1118.3, 342.6], [-1117.3, 335.9], [-1115.6, 330.1]] },
  { plant: "border", stone: true, ring: [[-1121.9, 343.8], [-1120.5, 347.7], [-1116.5, 349.3], [-1109, 349.4], [-1108.8, 346.1], [-1115.2, 346.2], [-1118.1, 343.8]] },
  { plant: "border", stone: true, ring: [[-1109, 349.4], [-1101.2, 347.1], [-1095.9, 345.2], [-1090.3, 343], [-1093.8, 336.4], [-1097.7, 341], [-1102.7, 344.4], [-1107.8, 346]] },
  { plant: "border", stone: true, ring: [[-1088, 335.4], [-1084.3, 329.8], [-1078.5, 332.3], [-1075.3, 328.1], [-1088, 318.5], [-1088.1, 324.7], [-1090.9, 330.7]] },
  { plant: "annuals", stone: true, ring: disc(-1098.5, 327.6, 5.6, 22) }, // the big round bed
  { plant: "annuals", ring: disc(-1115.2, 343, 1.9) }, { plant: "annuals", ring: disc(-1108.6, 336.7, 1.9) },
  { plant: "annuals", ring: disc(-1100.5, 336.9, 1.8) }, { plant: "cover", ring: disc(-1108.2, 330.5, 1.95) }, // the urn stands here
  { plant: "annuals", ring: disc(-1088.8, 305.5, 1.8) }, { plant: "annuals", ring: disc(-1117, 355, 3.4, 18) },
  { plant: "shade", ring: [[-1117, 326.1], [-1122.5, 323.3], [-1118.6, 311.9], [-1114.5, 301.1], [-1108.8, 305.1], [-1106.2, 315.2], [-1107.9, 318.6]] },
  { plant: "shade", ring: [[-1062.4, 306.5], [-1064, 311.4], [-1067.6, 309.6], [-1069.6, 305.8], [-1068, 303.9], [-1065.4, 305.4]] }, { plant: "border", ring: [[-1058.7, 295.7], [-1061.8, 294.7], [-1065.4, 305.4], [-1062.4, 306.5]] }, // stepped beds by the bridge
  { plant: "annuals", hue: 0, ring: [[-1069.8, 290.9], [-1065.6, 290.1], [-1065.3, 292.3], [-1069.4, 292.9]] }, { plant: "annuals", hue: 0, ring: [[-1062.8, 289.8], [-1060, 289], [-1060.4, 292.7], [-1062.7, 292.3]] }, // red impatiens either side of the Taylor Swift Bench
];
/** Clipped yew hedges, as lines: behind the reading bench and round the crape myrtles. */
export const HEDGES: readonly { line: readonly P[]; height: number; width: number }[] = [
  { line: [[-1069.8, 293.6], [-1064, 293.2], [-1060.6, 293.6]], height: 1.35, width: 1.1 },
  { line: [[-1073.1, 304], [-1073.8, 301.3], [-1078.2, 301.1], [-1081, 300.5], [-1083.5, 297.6], [-1084, 294.4], [-1082.9, 292.2]], height: 0.95, width: 0.9 },
  { line: [[-953.6, -20.2], [-952, -21.4]], height: 0.8, width: 0.9 }, { line: [[-949.4, -21.6], [-947.8, -20.7]], height: 0.8, width: 0.9 }, // Woman's Department
];
/** Round tree lawns and strips planted elsewhere in the park. */
export const PARK_BEDS: readonly Bed[] = [
  { plant: "cover", ring: disc(-1046.6, 3.4, 1.7, 12) }, { plant: "annuals", ring: disc(-1036.2, 4.2, 2.2, 14) }, // Memory Garden islands
  { plant: "border", ring: [[-1186, 341], [-1183.6, 343.4], [-1170.8, 349.5], [-1171.6, 347.2]] },
];

/** Croquet Cafe patio, in world meters: paving, its rail on the two lawn sides, umbrella tables and planters. */
export const CAFE_PATIO: readonly P[] = [[-1184.4, 337.6], [-1172, 314.6], [-1147.4, 317.6], [-1143.8, 338.4], [-1158.6, 350.8], [-1172.4, 346]];
export const PATIO_RAIL: readonly P[] = [[-1173.2, 344.9], [-1183.6, 337.4], [-1171.7, 315.2], [-1163.2, 316.2]];
export const PATIO_TABLES: readonly P[] = [[-1180, 336.2], [-1177.5, 331.4], [-1175, 326.6], [-1172.4, 321.8], [-1175.2, 339.2], [-1172.7, 334.4], [-1170.4, 328.6], [-1167.4, 320.2]];
export const PATIO_PLANTERS: readonly P[] = [[-1163.9, 317.3], [-1172.4, 343.6], [-1180.6, 333]];

/** The promenade walks, drives and links OSM does not have yet (2026 north side, Memory Garden, pavilion, cafe). */
export interface ParkPath { id: string; kind: "road" | "sidewalk" | "plaza"; width: number; points: readonly P[]; area?: true; pavers?: true }
export const PARK_PATHS: readonly ParkPath[] = [
  ...PROMENADES.flatMap((p) => ([-1, 1] as const).map((side): ParkPath => ({ id: `park/promenade-${p.id}-${side < 0 ? "a" : "b"}`, kind: "plaza", width: 0, area: true, pavers: true, points: promenadeStrip(p, side) }))),
  // The clear walks keep the junctions of the OSM ways they replace. The east one divides round the Suffrage Monument.
  { id: "park/promenade-west-walk", kind: "sidewalk", width: PROMENADE.clear, points: [[-959.6, 56.6], [-941.22, 31.0], [-915.28, -5.11], [-891.26, -38.57], [-855.4, -88.5]] },
  { id: "park/promenade-west-end", kind: "sidewalk", width: 3.2, points: [[-855.4, -88.5], [-851.5, -94.4]] },
  { id: "park/promenade-east-top", kind: "sidewalk", width: PROMENADE.clear, points: [[-882.6, 156.8], [-873.5, 143.7]] },
  { id: "park/suffrage-plaza", kind: "plaza", width: 0, area: true, pavers: true, points: [[-876, 141.9], [-871, 145.4], [-860.6, 130.4], [-865.6, 126.9]] },
  { id: "park/suffrage-round", kind: "sidewalk", width: 2.4, points: [[-873.5, 143.7], [-866.6, 142.6], [-861.6, 135.4], [-863.1, 128.7]] },
  { id: "park/promenade-east-walk", kind: "sidewalk", width: PROMENADE.clear, points: [[-863.1, 128.7], [-841.7, 98.07], [-786.6, 18.95], [-743.1, -43.5]] },
  { id: "park/promenade-east-end", kind: "sidewalk", width: 4, points: [[-743.1, -43.5], [-737.12, -53.01], [-732.55, -60.99]] },
  { id: "park/27th-walk", kind: "sidewalk", width: 2.6, points: [[-1040.2, 156], [-1036.4, 150.3], [-1017.4, 123.2], [-998.9, 96.9], [-966.2, 50.2], [-958.7, 55.3]] },
  // The new park drive past the cafe and round the Sunken Garden (OSM way 1487906354, tagged construction until it opened in autumn 2026).
  { id: "park/north-drive", kind: "road", width: 5.5, points: [[-993.8, 474.4], [-997.2, 459.8], [-1002.3, 449.9], [-1015.1, 438.1], [-1033.8, 421.5], [-1045, 412.3], [-1073.5, 391.3], [-1081.1, 386.3], [-1095.7, 379], [-1112, 372], [-1119.5, 367.6], [-1126.6, 360.9], [-1130.8, 353.5], [-1132.6, 345.2], [-1130.9, 334.6], [-1127.2, 322.7], [-1118, 294.9], [-1115.7, 284], [-1114.9, 272.2], [-1116, 253.7], [-1118, 236.9], [-1116, 226.6], [-1111.2, 206.2]] },
  { id: "park/cafe-drive", kind: "road", width: 5.5, points: [[-1124.4, 362.9], [-1134, 375.5], [-1150.6, 394.3]] }, // out to Park Plaza
  { id: "park/cafe-walk", kind: "sidewalk", width: 2.4, points: [[-1124, 300], [-1131.6, 322.7], [-1136.6, 336], [-1137, 346.8], [-1131.6, 357.2], [-1127.4, 360.3]] },
  { id: "park/cafe-link", kind: "sidewalk", width: 2.4, points: [[-1136.4, 335.4], [-1146, 332.5]] },
  { id: "park/cafe-patio", kind: "plaza", width: 0, area: true, pavers: true, points: CAFE_PATIO },
  { id: "park/museum-walk", kind: "sidewalk", width: 3, points: [[-909.66, 196.6], [-910.4, 194.4]] },
  { id: "park/picnic-walk", kind: "sidewalk", width: 2.4, points: [[-908.22, -169.51], [-914.2, -162.6], [-920.6, -159.3]] },
  { id: "park/police-walk", kind: "sidewalk", width: 1.9, points: [[-1241.7, 232.9], [-1246, 223.6]] },
  // Event Pavilion: links to the lake loop at both ends and a walk up to the drive.
  { id: "park/pavilion-west", kind: "sidewalk", width: 3, points: [[-1053.9, 345.5], [-1057.6, 354.4], [-1056.6, 361.2]] },
  { id: "park/pavilion-east", kind: "sidewalk", width: 3, points: [[-1020.4, 391.4], [-1009.6, 390.6], [-1000.8, 387]] },
  { id: "park/pavilion-drive", kind: "sidewalk", width: 3, points: [[-1047.2, 380.1], [-1052.3, 386.2], [-1057.8, 402.9]] },
  { id: "park/pavilion-terrace", kind: "plaza", width: 0, area: true, pavers: true, points: [[-1066.2, 362.4], [-1057.4, 351.9], [-1011.6, 390.4], [-1020.4, 400.9]] },
  { id: "park/dolly-walk", kind: "sidewalk", width: 1.8, points: [[-1093.1, 349.8], [-1087.5, 349.6], [-1081.9, 351.9]] },
  // West side of 27th: the asphalt path past the Woman's Department monument.
  { id: "park/27th-path", kind: "sidewalk", width: 2.4, points: [[-1010, 88.6], [-991, 57], [-969, 20], [-947.5, -13], [-939.6, -29], [-934.2, -47.8]] },
  { id: "park/womans-department", kind: "sidewalk", width: 1.6, points: [[-947.5, -13], [-950.9, -15]] },
  // Children's Memory Garden: down from the white walk, round the oval and out to the trail.
  { id: "park/memory-in", kind: "sidewalk", width: 2.2, points: [[-1036.5, 21.4], [-1041.5, 18.8], [-1044.8, 14.2], [-1044.8, 12.3]] },
  { id: "park/memory-oval", kind: "plaza", width: 0, area: true, pavers: true, points: [[-1052.6, 9.8], [-1048.5, 13.2], [-1041.2, 12.4], [-1034.2, 11], [-1030.4, 6.4], [-1031, 0.6], [-1035.6, -3], [-1041.8, -2.2], [-1046, 1.2], [-1051.4, 3.6]] },
  { id: "park/memory-out", kind: "sidewalk", width: 1.8, points: [[-1038.4, -4.6], [-1040, -8.8], [-1043.6, -13.2]] },
  { id: "park/robertson-plaza", kind: "plaza", width: 0, area: true, pavers: true, points: [[-783, 183.6], [-778.6, 178], [-771.2, 184], [-775.4, 189.8]] },
  { id: "park/thomas-link", kind: "sidewalk", width: 2.2, points: [[-974.8, 60], [-973.4, 62.1]] },
];
/** OSM ways that are gone or redrawn above. */
export const RETIRED_PATHS: ReadonlySet<string> = new Set([
  "way/490448841", "way/490448842", "way/490448784", "way/261716693", // 2026 north side: car parks under the Event Pavilion and the lawn by the cafe
  "way/490448859", "way/628221726", "way/628221729", // Parthenon: redrawn to the museum entrance; the stair is modelled
  "way/957722223", "way/544397725", "way/628234998", "way/628235003", "way/1451745608", // Great Lawn before the 2021 promenades: old centre lines and the fountain circle
]);

/** Event Pavilion on Lake Watauga (opened August 2026, not in OSM yet). Footprint in the grid of its fit. */
export const EVENT_PAVILION = { id: "way/900000001", name: "Centennial Park Event Pavilion", grid: 50, x: -1038.6, z: 376.6, half: [18.5, 8] as const };

/** Named places in the park that are not buildings, for the map labels and landmark discovery. */
export interface ParkPlace { id: string; name: string; footprint: [number, number][] }
export function parkPlaces(): ParkPlace[] {
  const square = (x: number, z: number, r: number): [number, number][] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
  const seen = new Set<string>(["Croquet Cafe patio", "Lake fountain", "Sunken Garden urn", "Conversation bench"]);
  const named = MONUMENTS.filter(({ name }) => !seen.has(name) && !!seen.add(name)).map(({ name, x, z }): ParkPlace => ({ id: `park/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, footprint: square(x, z, 2) }));
  return [...named, { id: "park/sunken-garden", name: "Sunken Garden", footprint: square(-1104.5, 334.7, 8) }, { id: "park/great-lawn", name: "Great Lawn", footprint: square(-866.6, 29.6, 25) }];
}
