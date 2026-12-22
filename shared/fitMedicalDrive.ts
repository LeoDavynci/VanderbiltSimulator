// Preserve the surveyed roof levels and courts. Street View shows that several
// road-facing edges are upper floors bridging open drive-throughs below.
// Each section uses its parent survey grid. Dimensions below the roof line
// are estimates from the 2025 drive, 2026 plaza and December walking videos.
import type { FittedSign, Massing, Pavement, Slab, Volume } from "./buildingSpecs";
import { CAMPUS_FITS_MEDICAL as survey } from "./campusFitsMedical";

const flat = (u: Volume["u"], w: Volume["w"], eave: number, y0?: number, facade = "brick_owen_ribbon"): Volume => ({
  u,
  w,
  eave,
  y0,
  facade,
  bands: [],
  roof: "flat",
  roofColor: "membrane",
});
const walk = (u0: number, u1: number, w0: number, w1: number): Pavement => ({
  points: [
    [u0, w0],
    [u1, w0],
    [u1, w1],
    [u0, w1],
  ],
  tone: "paving",
});
const sign = (u: number, w: number, y0: number, width: number, height: number, text: string, alert = false): FittedSign => ({
  axis: "w",
  u,
  w,
  y0,
  width,
  height,
  text,
  bg: alert ? "#9d2037" : "#f0eadd",
  fg: alert ? "#fff" : "#302524",
});

// The first three enclosed links step down along the drive. The Ayers
// connection has two glazed levels, the garage link two rows of dark windows.
// [centre u, underside, width along street, west and east abutments, kind].
export const hospitalLinks = [
  [-614, 14.3, 6.4, 198, 232, "ribbon"],
  [-635, 10.3, 5.8, 198, 232, "ribbon"],
  [-654, 5.45, 5.7, 198, 232, "ribbon"],
  [-706, 12.4, 5.4, 201, 230, "silver"],
] as const;
export const clinicLinks = [
  [-770.9, 8.65, 8.2, 200, 225, "truss"],
  [-864, 5.25, 6.1, 188, 226, "garage"],
] as const;

// Projecting brick piers on the valet and emergency forecourts. The jambs
// and suspended floor are collidable. The road and the bays stay open.
export const hospitalPiers = [
  -764, -756, -748, -740, -732, -724, -716, -708, -700, -692, -684, -676, -668, -660, -652, -644, -636, -628, -620, -612,
];
const hospital = survey["relation/14747569"]!;
function podium(v: Volume): Volume[] {
  if (v.y0 !== undefined) return [v];
  const core = { ...v, facade: "brick_owen_ribbon", bands: [] };
  const line = 190;
  if (v.w[1] <= line) return [core];
  const roof = flat(v.u, [Math.max(line, v.w[0]), v.w[1]], v.eave, 8.1, "brick_mcn_plain");
  const back = v.w[0] < line ? [flat(v.u, [v.w[0], line], v.eave)] : [];
  return [...back, roof];
}

export const HOSPITAL: Massing = {
  ...hospital,
  medicalDrive: "hospital",
  baseH: 0,
  volumes: [
    ...hospital.volumes.flatMap(podium),
    // Inset glass wall at the back of the covered court.
    flat([-764.4, -612], [190, 191.4], 8.1, undefined, "glass_owen"),
    flat([-612, -602], [187.2, 191.4], 8.1, undefined, "brick_mcn_plain"),
    // The recessed brick facade ties the separate roof blocks together.
    flat([-764.4, -612], [202.8, 204.1], 21.9, 8.1, "brick_mcn_plain"),
    flat([-612, -602], [191.4, 197.6], 8.1, undefined, "brick_mcn_plain"),
    // Retain the sloping lawn under the chamfer, up to the entrance pier.
    {
      ...flat([-607.4, -598], [187.2, 199.4], 8.1, undefined, "brick_mcn_plain"),
      outline: [
        [-607.4, 187.2],
        [-598, 187.2],
        [-598, 192.5],
        [-604.9, 199.4],
        [-607.4, 199.4],
      ],
    },
    flat([-612, -598], [172.9, 190.1], 47, 9.1, "brick_mcn_plain"),
    {
      ...flat([-614, -598], [190.1, 204.1], 47, 8.1, "brick_mcn_plain"),
      outline: [
        [-614, 190.1],
        [-598, 190.1],
        [-598, 192.5],
        [-609.6, 204.1],
        [-614, 204.1],
      ],
    },
    flat([-700.7, -614], [202.8, 204.1], 46.8, 21.9, "brick_mcn_plain"),
    flat([-764.4, -700.7], [202.8, 204.1], 50.3, 21.9, "stone_owen_plain"),
  ],
  slabs: [
    ...hospital.slabs!,
    ...hospitalPiers.map((u): Slab => ({
      u: [u - 0.78, u + 0.78],
      w: [200.5, 204.1],
      y0: -1,
      h: 9.1,
      facade: "brick_mcn_plain",
    })),
  ],
  signs: [
    sign(-616, 204.2, 5.12, 7, 1.16, "Vanderbilt University Hospital"),
    sign(-648, 191.58, 4.6, 12, 1.2, "Vanderbilt University Hospital"),
    sign(-680, 204.2, 5.03, 6.5, 0.88, "Exit Only   /   Do Not Enter"),
    sign(-720, 204.22, 4.58, 7, 0.94, "Adult Emergency", true),
    sign(-733, 207.97, 5.6, 14, 0.97, "Vanderbilt Adult Emergency"),
    sign(-748, 204.25, 4.58, 14, 0.94, "Ambulance Entrance", true),
    { ...sign(-598, 182.1, 32.1, 7, 1.65, "1211"), axis: "u", u: -597.91, bg: "transparent", fg: "#fff" },
  ],
  doors: [-648, -720].map((u) => ({ u, w: 191.4, y: 1.6, width: 3.7, height: 3.2, axis: "w", glazed: true, storefront: true })),
  pavements: [
    walk(-766, -612, 190, 205.5),
    {
      points: [
        [-766, 205.5],
        [-612, 205.5],
        [-612, 208.65],
        [-660, 211.15],
        [-766, 211.15],
      ],
      tone: "paving",
    },
    {
      points: [
        [-612, 199.5],
        [-603, 199.5],
        [-588, 203],
        [-588, 207.6],
        [-612, 208.65],
      ],
      tone: "paving",
    },
  ],
};

// Quarter-circle on the northwest corner of Medical Center East. Use the
// same chords for wall, window headers and coping so the returns meet.
export function eastArc(radius: number): [number, number][] {
  return Array.from({ length: 17 }, (_, i) => {
    const a = (i * Math.PI) / 32;
    return [-600.6 + radius * Math.sin(a), 247 - radius * Math.cos(a)];
  });
}
const arcVolume = (radius: number, eave: number, y0: number, facade: string): Volume => ({
  ...flat([-665.6, -600.6 + radius], [247 - radius, 260], eave, y0, facade),
  outline: [[-665.6, 247 - radius], ...eastArc(radius), [-600.6 + radius, 260], [-665.6, 260]],
});
export const EAST_NORTH: Massing = {
  grid: 6.5,
  medicalDrive: "eastNorth",
  baseH: 0,
  volumes: [
    flat([-665.6, -603], [233, 260], 3.8, undefined, "brick_mcn_plain"),
    arcVolume(19.5, 18.85, 3.8, "brick_mcn_plain"),
    { ...arcVolume(18.35, 34.9, 18.85, "glass_owen"), solidWall: "libraryDarkGlass" },
    ...survey["way/370608822"]!.volumes.filter((v) => v.eave > 34.9).map((v) => ({
      ...v,
      y0: 34.9,
      solidWall: "towerConcrete" as const,
      roofColor: "membrane" as const,
    })),
    // Stand 5 cm proud of the w=260 face so its brick wall does not share a plane with the
    // glass arc and tower walls above, which flickered (z-fight) from the north.
    flat([-598, -580.8], [251, 260.05], 36.2, undefined, "brick_mcn_plain"),
  ],
  doors: [{ u: -646, w: 233, y: 0.8, width: 2.8, height: 2.8, axis: "w", flip: true, glazed: true }],
  signs: [-624, -630, -636].map((u) => ({ ...sign(u, 227.38, 4.03, 3.85, 0.85, "EXIT ONLY", true), flip: true })),
  pavements: [
    {
      points: [
        [-666, 218.55],
        [-655, 218.55],
        [-600, 215.64],
        [-600, 234],
        [-666, 234],
      ],
      tone: "paving",
    },
    {
      points: [
        [-600, 215.64],
        [-588, 215.64],
        [-577, 222.75],
        [-570, 232],
        [-570, 275],
        [-585, 275],
        [-600, 260],
      ],
      tone: "paving",
    },
  ],
};
export const EAST_SOUTH: Massing = {
  ...survey["way/370608823"]!,
  medicalDrive: "eastSouth",
  baseH: 0,
  volumes: survey["way/370608823"]!.volumes.map((v) => ({ ...v, facade: "brick_owen_ribbon", bands: [] })),
  doors: [{ u: -687, w: 224.9, y: 0.65, width: 2.5, height: 2.8, axis: "w", flip: true, glazed: true }],
  pavements: [walk(-739, -666, 218.2, 228.8)],
};

// The last intersection on the drive, looking toward the northeast
// shoulder of Children's Hospital. The bowed upper lounge is cantilevered.
export const pierceArc: [number, number][] = Array.from({ length: 13 }, (_, i) => {
  const x = (i - 6) / 6;
  return [-933.9 + 4.2 * (1 - x * x), 162 + 15 * x];
});
const childrens = survey["way/370044426"]!;
export const CHILDRENS_FRONT: Massing = {
  ...childrens,
  medicalDrive: "pierce",
  baseH: 0,
  volumes: [
    ...childrens.volumes.map((v) => ({ ...v, solidWall: "towerConcrete" as const, bands: [] })),
    { ...flat([-958.1, -932.1], [176.8, 193.76], 20.1), solidWall: "mcnCream" },
    { ...flat([-942.5, -934.3], [176.8, 191.1], 62.7, 19.9), solidWall: "mcnCream" },
    {
      ...flat([-935, -929.7], [147, 177], 61.8, 36.7),
      solidWall: "libraryDarkGlass",
      outline: [[-935, 147], ...pierceArc, [-935, 177]],
    },
    { ...flat([-955.5, -942.5], [191.1, 192.45], 62.8, 19.9), solidWall: "mcnCream" },
  ],
  pavements: [walk(-998, -928, 193.7, 201.8), walk(-934, -927.5, 131, 193.7)],
};

// The 15-level Jim Ayers Tower was built over the southern part of the
// East Garage footprint after the laser survey. Its upper levels overhang
// the cream podium. Estimate the floor pitch from the two-storey link.
export const EAST_GARAGE: Massing = {
  ...survey["way/370611106"]!,
  medicalDrive: "ayers",
  volumes: [
    ...survey["way/370611106"]!.volumes,
    { ...flat([-804, -744], [220.7, 249.8], 19.8), solidWall: "mcnCream" },
    { ...flat([-804, -744], [219.65, 249.8], 60.8, 19.8), solidWall: "libraryDarkGlass" },
    flat([-800, -748], [249.8, 258.7], 61.1, 38, "glass_owen"),
    flat([-803, -795], [239, 248], 65, 60.8, "stone_owen_plain"),
    flat([-780, -751], [233, 246], 64, 60.8, "stone_owen_plain"),
    flat([-756, -746], [222, 228], 63, 60.8, "stone_owen_plain"),
  ],
  pavements: [walk(-804, -739, 217.7, 221.3)],
  doors: [{ u: -787, w: 220.7, y: 1.75, width: 3.8, height: 3, axis: "w", flip: true, glazed: true }],
};
export const CLINIC: Massing = {
  ...survey["relation/14747568"]!,
  medicalDrive: "clinic",
  baseH: 0,
  volumes: [
    ...survey["relation/14747568"]!.volumes.map((v) => ({ ...v, facade: "brick_owen_ribbon", bands: [] })),
    // The entry runs diagonally between the street wall and the light court.
    {
      ...flat([-852, -825.5], [169, 202.4], 17.32, undefined, "stone_owen_plain"),
      outline: [
        [-852, 175.5],
        [-825.5, 202.4],
        [-825.5, 169],
        [-852, 169],
      ],
    },
    flat([-898.3, -870], [193.7, 195.6], 17.9, undefined, "brick_mcn_plain"),
    flat([-870, -857.5], [168.9, 195.6], 17.9, 5.25, "brick_mcn_plain"),
    flat([-870, -857.5], [169, 176.4], 5.25, undefined, "glass_owen"),
  ],
  signs: [{ ...sign(-839, 189.12, 4.2, 10, 1, "The Vanderbilt Clinic"), turn: 45 }],
  doors: [{ u: -839, w: 188.72, y: 0.58, width: 3.3, height: 3, axis: "w", turn: 45, glazed: true }],
  pavements: [walk(-909, -766, 195, 209.7), walk(-869, -824, 175.5, 195), walk(-911, -807, 220.35, 225.8)],
};
