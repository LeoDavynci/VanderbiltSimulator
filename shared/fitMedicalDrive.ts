// Preserve the surveyed roof levels and courts. Street View shows that several
// road-facing edges are upper floors bridging open drive-throughs below.
// Each section uses its parent survey grid. Dimensions below the roof line
// are estimates from the 2025 drive, 2026 plaza and December walking videos.
import type { FittedSign, Massing, Pavement, Slab, Volume } from "./buildingSpecs";
import { AYERS_DOORS, AYERS_FENCES, AYERS_PAVEMENTS, AYERS_SIGNS, AYERS_SLABS, AYERS_VOLUMES } from "./fitAyersTower";
import { CAMPUS_FITS_MEDICAL as survey } from "./campusFitsMedical";
import { EAST_SOUTH_BANDS, EAST_SOUTH_DOORS, EAST_SOUTH_PAVEMENTS, EAST_SOUTH_SIGNS, EAST_SOUTH_SLABS, EAST_SOUTH_VOLUMES, EAST_SOUTH_WALKS } from "./fitEastSouthTower";
import { arc } from "./wallBands";
import { CLINIC_BANDS, CLINIC_VOLUMES } from "./fitVanderbiltClinic";
import { HOSPITAL_BANDS, HOSPITAL_ROOF, HOSPITAL_UPPER } from "./fitVanderbiltHospital";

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

// The enclosed links over the drive, placed from the 0.5 m roof heights. The one between the hospital towers has three glazed floors with
// crossed braces.
// [centre u, underside, width along street, west and east abutments, kind, top].
export const hospitalLinks = [
  [-623.8, 17.8, 6.1, 200, 232, "ribbon", 22.9],
  [-636.4, 13.2, 5.4, 200, 232, "ribbon", 18.3],
  [-647.5, 22.6, 5.8, 199, 232, "truss", 35],
  [-656.7, 5.4, 5.9, 200, 232, "ribbon", 9],
  [-724.7, 17.9, 5.8, 201, 222, "silver", 23],
] as const;
export const clinicLinks = [
  [-770.9, 8.65, 8.2, 200, 225, "truss", 16.85],
  [-864, 5.25, 6.1, 188, 226, "garage", 12.35],
] as const;

// Projecting brick piers on the valet and emergency forecourts. The jambs
// and suspended floor are collidable. The road and the bays stay open.
export const hospitalPiers = [
  -764, -756, -748, -740, -732, -724, -716, -708, -700, -692, -684, -676, -668, -660, -652, -644, -636, -628, -620,
];
export const HOSPITAL: Massing = {
  grid: 6.8,
  medicalDrive: "hospital",
  baseH: 0,
  wallBands: HOSPITAL_BANDS,
  volumes: [
    ...HOSPITAL_UPPER,
    // Inset glass wall at the back of the covered court.
    flat([-764.4, -612], [190, 191.4], 8.1, undefined, "glass_owen"),
    // The planted corner by the crossing stays low, the tower corner is cut back above it.
    {
      ...flat([-612, -598], [190, 199.4], 4.4, undefined, "brick_mcn_plain"),
      outline: [
        [-612, 190],
        [-598, 190],
        [-598, 192.5],
        [-604.9, 199.4],
        [-612, 197.6],
      ],
    },
  ],
  slabs: [
    ...HOSPITAL_ROOF,
    ...hospitalPiers.map((u): Slab => ({
      u: [u - 0.78, u + 0.78],
      w: [200.5, 204.1],
      y0: -1,
      h: 9.1,
      facade: "brick_mcn_plain",
    })),
  ],
  signs: [
    { ...sign(-613.95, 200.45, 6.2, 9, 1.16, "Vanderbilt University Hospital"), turn: -43 },
    sign(-648, 191.58, 4.6, 12, 1.2, "Vanderbilt University Hospital"),
    sign(-680, 204.2, 5.03, 6.5, 0.88, "Exit Only   /   Do Not Enter"),
    sign(-720, 204.22, 4.58, 7, 0.94, "Adult Emergency", true),
    sign(-733, 207.97, 5.6, 14, 0.97, "Vanderbilt Adult Emergency"),
    sign(-748, 204.25, 4.58, 14, 0.94, "Ambulance Entrance", true),
    { ...sign(-613.9, 200.5, 15.5, 5, 1.6, "1211"), turn: -43, bg: "transparent", fg: "#fff" },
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
const southeast = arc(-655.6, 252, 10, 90, 180, 4);
const arcVolume = (radius: number, eave: number, y0: number, facade: string, north = -600.6 + radius): Volume => ({
  ...flat([-665.6, north], [247 - radius, 262], eave, y0, facade),
  outline: [[-665.6, 247 - radius], ...eastArc(radius), ...(north < -600.6 + radius ? [[-600.6 + radius, 254], [north, 254]] as [number, number][] : []), [north, 262], ...southeast],
});
export const EAST_NORTH: Massing = {
  grid: 6.5,
  medicalDrive: "eastNorth",
  baseH: 0,
  volumes: [
    flat([-665.6, -603], [233, 250], 3.8, undefined, "brick_mcn_plain"),
    { ...flat([-665.6, -603], [250, 262], 3.8, undefined, "brick_mcn_plain"), outline: [[-603, 250], [-603, 262], ...southeast, [-665.6, 250]] },
    // The hillside comes up to the first floor at the back of the north end.
    flat([-603, -587.5], [246, 262], 3.8, undefined, "brick_mcn_plain"),
    arcVolume(19.5, 18.85, 3.8, "brick_mcn_plain", -587.5),
    { ...arcVolume(18.35, 34.9, 18.85, "glass_owen", -587.5), solidWall: "libraryDarkGlass" },
    ...survey["way/370608822"]!.volumes.filter((v) => v.eave > 34.9).map((v) => ({
      ...v,
      y0: 34.9,
      solidWall: "towerConcrete" as const,
      roofColor: "membrane" as const,
    })),
    // Brick stair tower in the middle of the north end, with a low block east of it.
    flat([-595, -580.6], [238, 254], 41.1, undefined, "brick_mcn_plain"),
    flat([-588, -581.2], [254, 261.9], 14.1, undefined, "brick_mcn_plain"),
  ],
  wallBands: [
    { path: [[-587.5, 254], [-587.5, 262], ...southeast], y: [19, 23, 27, 31], h: 3.9, glass: "blue", frame: "silver", pitch: 1.4, rails: [1.3, 2.6] },
    { path: [[-587.5, 262], ...southeast], y: [6, 10.35, 14.6], h: 1.9, glass: "bronze", frame: "iron", pitch: 1.5, bays: { width: 5.4, every: 7 } },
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
  grid: 6.5,
  medicalDrive: "eastSouth",
  slabs: EAST_SOUTH_SLABS,
  baseH: 0,
  volumes: EAST_SOUTH_VOLUMES,
  doors: EAST_SOUTH_DOORS,
  signs: EAST_SOUTH_SIGNS,
  wallBands: EAST_SOUTH_BANDS,
  pavements: [walk(-739, -666, 218.2, 224.9), ...EAST_SOUTH_PAVEMENTS],
  walks: EAST_SOUTH_WALKS,
};

// The last intersection on the drive, looking toward the northeast
// shoulder of Children's Hospital. The bowed upper lounge is cantilevered.
export const pierceArc: [number, number][] = Array.from({ length: 13 }, (_, i) => {
  const x = (i - 6) / 6;
  return [-933.9 + 4.2 * (1 - x * x), 162 + 15 * x];
});
const childrens = survey["way/370044426"]!;
// Rooftop helipad: a white-edged red square set at 45 degrees to the building, two metres above the roof.
const pad = { u: -949.9, w: 173, y: 64.3 } as const;
const onPad = (du: number, dw: number, lift: number, h: number, tone: Slab["tone"]): Slab =>
  ({ u: [pad.u - du, pad.u + du], w: [pad.w - dw, pad.w + dw], turn: 45, y0: pad.y + lift, h, tone });
const CHILDRENS_HELIPAD: Slab[] = [
  onPad(10.2, 10.2, 0, 0.5, "medSilver"), onPad(9.6, 9.6, 0.5, 0.05, "white"), onPad(8.9, 8.9, 0.56, 0.05, "helipad"),
  onPad(5.6, 1.9, 0.62, 0.05, "white"), onPad(1.9, 5.6, 0.63, 0.05, "white"), onPad(0.45, 1.3, 0.7, 0.05, "helipad"),
];
export const CHILDRENS_FRONT: Massing = {
  ...childrens,
  slabs: [...(childrens.slabs ?? []), ...CHILDRENS_HELIPAD],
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

// Low service rooms in the alley behind Medical Arts, plain brick from wall to wall. The survey's tallest box there is the drop-off canopy, which
// fitEastSouthTower.ts draws as an open roof, and the loop road runs under it.
const alley = (v: Volume): Volume => ({
  ...v,
  w: v.w[1] < 276 ? [262.05, 275.4] : v.w,
  facade: "brick_mcn_plain",
  bands: [],
  roofColor: "membrane",
});
// The Jim Ayers Tower was built over the southern part of the East Garage footprint after the laser survey, see fitAyersTower.ts.
export const EAST_GARAGE: Massing = {
  ...survey["way/370611106"]!,
  medicalDrive: "ayers",
  baseH: 0,
  volumes: [...survey["way/370611106"]!.volumes.filter((v) => !(v.u[1] <= -657 && v.u[0] >= -675)).map((v) => v.u[0] > -650 ? alley(v) : v), ...AYERS_VOLUMES],
  slabs: AYERS_SLABS,
  fences: AYERS_FENCES,
  signs: AYERS_SIGNS,
  pavements: [walk(-804, -739, 217.7, 221.3), ...AYERS_PAVEMENTS],
  doors: AYERS_DOORS,
};
export const CLINIC: Massing = {
  grid: 6.7,
  medicalDrive: "clinic",
  baseH: 0,
  volumes: [
    ...CLINIC_VOLUMES,
    // The covered unloading lane runs under the south pavilion.
    flat([-870, -857.5], [168.9, 195.6], 13.4, 5.25, "brick_mcn_plain"),
    flat([-870, -857.5], [169, 176.4], 5.25, undefined, "glass_owen"),
  ],
  wallBands: CLINIC_BANDS,
  signs: [{ ...sign(-838.7, 189.02, 4.2, 6.2, 0.95, "The Vanderbilt Clinic"), turn: 45 }],
  doors: [{ u: -838.75, w: 188.72, y: 0, width: 3.3, height: 3, axis: "w", turn: 45, glazed: true }],
  pavements: [walk(-909, -766, 195, 209.7), walk(-869, -824, 175.5, 195), walk(-911, -807, 220.35, 225.8)],
};
