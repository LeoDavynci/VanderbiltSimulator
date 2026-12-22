import type { Massing, Override, SlabTone, Volume } from "../buildingSpecs";

// 2402 Vanderbilt Place. +w faces the street, +u the walk shared with Kappa Sigma.
// Estimated architectural heights are relative to the rear lawn. The
// engine instead anchors to the lowest vertex of the survey footprint.
const datum = 0.68;
const courtY = 1.21,
  deck = courtY - datum;
const brick = "brick_nphc_brown";
const volumes: Volume[] = [];
const slabs: NonNullable<Massing["slabs"]> = [];
const featureWindows: NonNullable<Massing["featureWindows"]> = [];
const parapetGables: NonNullable<Massing["parapetGables"]> = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
const doors: NonNullable<Massing["doors"]> = [];
const beams: NonNullable<Massing["beams"]> = [];
function wing(u: Volume["u"], w: Volume["w"], eave: number, ridge = 0, y0 = 0) {
  volumes.push({
    u,
    w,
    eave: eave + datum,
    y0: y0 ? y0 + datum : 0,
    facade: brick,
    bands: [],
    roof: ridge ? "hip" : "flat",
    ridge,
    ridgeAlong: "u",
    plainRoof: true,
    roofColor: "slate",
    eaveOver: 0.16,
  });
}
function box(
  u: number,
  w: number,
  y0: number,
  du: number,
  dw: number,
  h: number,
  tone: SlabTone,
) {
  slabs.push({
    u: [u - du / 2, u + du / 2],
    w: [w - dw / 2, w + dw / 2],
    y0: y0 ? y0 + datum : 0,
    h: y0 ? h : h + datum,
    tone,
    ...(tone === "patio" ? { facadeGrade: true } : {}),
    ...(tone === "brick" ? { facade: brick } : {}),
  });
}
// The upper west wall bridges the gallery in IMG_6036. Keep the space beneath open.
wing([-342.3, -330.4], [110.6, 122.8], 7.66, 2.32);
wing([-344.5, -342.3], [111.4, 121.6], 7.66, 0, 3.68);
wing([-330.4, -329.35], [111.4, 121.6], 7.66);
wing([-342.05, -331.8], [122.8, 124], 7.66);
wing([-344.5, -330.4], [103.4, 110.6], 3.93, 1.72);
wing([-344.5, -342.3], [110.6, 111.4], 3.68);

// Cross ridges run back from the parapets to the central roof.
for (const axis of ["u", "w"] as const) {
  volumes.push({
    u: axis === "u" ? [-344.48, -329.37] : [-342.05, -331.8],
    w: axis === "u" ? [111.4, 121.6] : [116.5, 123.98],
    eave: 7.66 + datum,
    y0: 7.62 + datum,
    roof: "gable",
    ridge: 2.32,
    ridgeAlong: axis,
    facade: brick,
    plainRoof: true,
    roofColor: "slate",
    bands: [],
    eaveOver: 0.08,
  });
}
type Face = "front" | "east" | "west" | "rear";
function face(side: Face, plane: number, center: number) {
  const axis = side === "front" || side === "rear" ? "w" : "u";
  const flip = side === "west" || side === "rear";
  function point(a = 0, d = 0) {
    const p = plane + (flip ? -d : d);
    return {
      axis,
      flip,
      ...(axis === "w" ? { u: center + a, w: p } : { u: p, w: center + a }),
    } as const;
  }
  function strip(
    a: number,
    y: number,
    width: number,
    h: number,
    tone: SlabTone,
    d = 0.05,
  ) {
    const { u, w } = point(a, d);
    box(
      u,
      w,
      y,
      axis === "w" ? width : 0.1,
      axis === "w" ? 0.1 : width,
      h,
      tone,
    );
  }
  function sash(a: number, y: number, width = 1.39, height = 1.76) {
    featureWindows.push({
      ...point(a),
      y: y + datum,
      width,
      height,
      columns: 2,
      trim: 0.073,
      trimTone: "iron",
      glassTone: "garlandPane",
      transomFraction: 0.48,
    });
    strip(a, y - 0.09, width + 0.17, 0.11, "limestone");
    strip(a, y + height, width + 0.18, 0.19, "limestone");
  }
  function gable(width: number) {
    parapetGables.push({
      ...point(),
      width,
      eave: 7.66 + datum,
      rise: 2.32,
      above: 0.2,
      apex: 0.18,
      kneeler: [0.28, 0.53],
      foot: 0.08,
      tone: "ribConcrete",
    });
    // Continue the wall texture onto the coped parapet, stopping each
    // course just short of the sloping stone cap.
    const course = 0.105;
    for (let i = 0; i < 24; i++) {
      const top = (i + 1) * course;
      const span =
        top < 0.53 ? width : 0.18 + ((width - 0.74) * (2.52 - top)) / 1.99;
      strip(0, 7.66 + i * course, span, course, "brick", 0.102);
    }
    featureWindows.push({
      ...point(0, 0.16),
      y: 8.05 + datum,
      width: 1.16,
      height: 1.16,
      round: true,
      trimTone: "limestone",
      trim: 0.115,
      glassTone: "iron",
    });
    for (let i = -4; i <= 4; i++)
      strip(
        0,
        8.61 + i * 0.094,
        2 * Math.sqrt(0.45 ** 2 - (i * 0.094) ** 2),
        0.037,
        "slate",
        0.26,
      );
    for (const a of [-3.33, 0, 3.33]) sash(a, 4.82);
  }
  return { point, sash, gable };
}
const front = face("front", 124, -336.925);
const east = face("east", -329.35, 116.5);
front.gable(10.25);
east.gable(10.2);
face("west", -344.5, 116.5).gable(10.2);
front.sash(-2.82, 1.03, 1.84, 1.68);
front.sash(0, 1.03, 1.84, 1.68);
doors.push({
  ...front.point(2.87),
  y: 0.36 + datum,
  width: 1.18,
  height: 2.42,
  paint: "cream",
  glazed: true,
});
box(-334.055, 124.145, 0.36, 1.12, 0.05, 2.39, "white");
box(-334.055, 124.18, 1.32, 0.82, 0.04, 1.24, "garlandPane");
box(-333.64, 124.21, 1.31, 0.055, 0.07, 0.18, "iron");
for (const a of [2.05, 3.69])
  featureWindows.push({
    ...front.point(a),
    y: 0.43 + datum,
    width: 0.43,
    height: 2.33,
    trimTone: "white",
    glassTone: "garlandPane",
    clearGlass: true,
  });
for (const a of [-3.15, -1.1])
  doors.push({
    ...east.point(a),
    y: 0.81,
    width: 1,
    height: 2.32,
    paint: "black",
  });

// IMG_6036 looks into a brick recess. The door faces the street from
// the short return, perpendicular to the paired rear-wing windows.
const galleryDoor = face("front", 111.4, -343.6);
doors.push({
  ...galleryDoor.point(),
  y: 0.36 + datum,
  width: 1.04,
  height: 2.4,
  visual: false,
});
box(-343.6, 111.46, 0.36, 1.04, 0.12, 2.4, "limestone");
box(-343.6, 111.48, 2.76, 1.21, 0.16, 0.19, "limestone");
for (const y of [0.5, 1.65])
  box(-343.6, 111.54, y, 0.74, 0.05, 0.96, "garlandGlass");
box(-343.16, 111.6, 1.44, 0.055, 0.07, 0.19, "iron");
box(-342.74, 111.53, 2.54, 0.13, 0.21, 0.14, "festoon");
box(-343.4, 116.5, 3.6, 2.2, 10.2, 0.08, "garlandBronze");
for (const w of [105.23, 108.65]) {
  featureWindows.push({
    ...face("west", -344.5, w).point(),
    y: datum + 1.02,
    width: 1.55,
    height: 1.83,
    columns: 2,
    trim: 0.05,
    trimTone: "slate",
    glassTone: "towerGlassPale",
    transomFraction: 0.98,
  });
  box(-344.56, w, 0.93, 0.15, 1.7, 0.1, "limestone");
  box(-344.56, w, 2.85, 0.15, 1.7, 0.2, "limestone");
}
box(-344.77, 107, 3.58, 0.55, 7.54, 0.22, "garlandBronze");
box(-345.06, 107, 3.79, 0.15, 7.64, 0.17, "slate");
for (const w of [103.54, 110.48])
  beams.push({
    from: [-344.55, w, datum + 3.32],
    to: [-345.08, w, datum + 3.79],
    width: 0.09,
    depth: 0.09,
    tone: "slate",
  });
for (const a of [-4.9, -2.45, 2.45, 4.9])
  face("rear", 103.4, -337.45).sash(a, 1);
doors.push({
  ...face("rear", 103.4, -337.45).point(),
  y: courtY,
  width: 1.15,
  height: 2.38,
  paint: "black",
});

// Low brick guard, square piers and a continuous floor around the street corner.
box(-343.4, 116.5, 0, 2.2, 10.2, 0.36, "patio");
box(-344.33, 115.1, 0.36, 0.34, 7.4, 0.76, "brick");
for (const w of [111.6, 115.2, 118.72, 121.4])
  box(-344.29, w, 0.36, 0.53, 0.54, 3.32, "brick");
box(-343.4, 122.2, 0, 2.2, 1.2, 0.36, "patio");
box(-343.275, 123.4, 0, 2.45, 1.2, 0.36, "patio");
box(-330.6, 123.4, 0, 2.4, 1.2, 0.36, "patio");
box(-336.95, 125.28, 0, 15.1, 2.56, 0.36, "patio");
box(-336.95, 125.4, 3.38, 15.42, 2.86, 0.23, "white");
box(-336.95, 125.4, 3.61, 15.55, 2.98, 0.09, "slate");
// Return the canopy to the masonry on both sides of the projecting front.
for (const [u, width] of [
  [-343.35, 2.6],
  [-330.52, 2.56],
] as const) {
  box(u, 123.4, 3.38, width, 1.14, 0.23, "white");
  box(u, 123.35, 3.61, width, 1.12, 0.09, "slate");
}
box(-343.48, 122.2, 3.38, 2.34, 1.26, 0.23, "white");
box(-343.48, 122.2, 3.61, 2.34, 1.18, 0.09, "slate");
for (const u of [-344.34, -329.56])
  box(u, 123.94, 2.85, 0.14, 0.15, 0.54, "slate");
// Gutters and downpipes mark the setbacks at the gallery and the service entry.
for (const u of [-342.4, -330.3])
  box(u, 122.72, 3.7, 0.13, 0.13, 3.96, "slate");
box(-344.6, 107, 3.89, 0.21, 7.5, 0.14, "slate");
box(-344.59, 110.54, 0.1, 0.13, 0.13, 3.83, "slate");
for (const w of [113.35, 115.4]) {
  box(-329.24, w, 0.13, 0.07, 0.98, 2.31, "garlandBronze");
  box(-329.17, w + 0.36, 1.12, 0.08, 0.16, 0.05, "iron");
}
for (const u of [-344, -341.18, -338.36, -335.54, -332.72, -329.9]) {
  box(u, 126.21, 0.36, 0.31, 0.31, 2.92, "white");
  box(u, 126.21, 3.28, 0.48, 0.48, 0.1, "limestone");
}
for (const u of [-344.34, -329.56]) {
  beams.push({
    from: [u, 124, 2.85 + datum],
    to: [u, 125.65, 3.38 + datum],
    width: 0.105,
    depth: 0.12,
    tone: "slate",
  });
}
for (const u of [-340.5, -337.7]) {
  for (const offset of [-0.67, 0.67])
    box(u + offset, 124.62, 0.36, 0.09, 0.44, 0.46, "iron");
  box(u, 124.62, 0.82, 1.74, 0.52, 0.075, "deck");
  for (let j = 0; j < 4; j++)
    box(u, 124.39, 0.9 + j * 0.115, 1.74, 0.07, 0.093, "deck");
}
for (const u of [
  -343.7, -342.65, -341.6, -340.55, -339.5, -338.45, -337.4, -336.35, -331.88,
  -330.57,
])
  shrubs.push({ u, w: 127.12, size: [0.95, u > -333 ? 1.28 : 0.64, 0.83] });
for (const w of [118, 119.1, 120.2, 121.3])
  shrubs.push({ u: -328.67, w, size: [0.84, 0.78, 1] });
// A separate raised yard between the service wing and the AEPi wall.
// The west gate is visible in IMG_6036. Hoop spacing is estimated.
const mid = -337.45,
  centreW = 100.25;
box(mid, centreW, -1.65, 15.5, 6.3, 1.65 + courtY - datum - 0.12, "brick");
box(mid, centreW, courtY - datum - 0.12, 15.5, 6.3, 0.12, "patio");
const iron = { height: 1.68, pitch: 0.135, tone: "iron", y: courtY } as const;
const fences: NonNullable<Massing["fences"]> = [
  {
    ...iron,
    points: [
      [-345.14, 101.68],
      [-345.14, 97.17],
      [-329.76, 97.17],
      [-329.76, 103.33],
      [-330.4, 103.33],
    ],
  },
  {
    ...iron,
    points: [
      [-345.14, 103.2],
      [-345.14, 103.34],
      [-344.5, 103.34],
    ],
  },
];
for (const w of [97.48, 103.02])
  box(mid, w, deck + 0.004, 13.2, 0.055, 0.013, "white");
box(mid, centreW, deck + 0.004, 0.055, 5.54, 0.013, "white");
for (const s of [-1, 1]) {
  const pole = mid + s * 7.1,
    board = pole - s * 0.78,
    rim = board - s * 0.31;
  box(pole, centreW, deck, 0.13, 0.13, 3.45, "iron");
  box(pole - s * 0.39, centreW, deck + 3.29, 0.82, 0.1, 0.11, "iron");
  box(board, centreW, deck + 2.88, 0.075, 1.78, 1.04, "towerGlassPale");
  box(board - s * 0.08, centreW, deck + 3.02, 0.2, 0.13, 0.06, "terracotta");
  box(mid + s * 6.6, centreW, deck + 0.004, 0.055, 5.54, 0.013, "white");
  box(mid + s * 3.15, centreW, deck + 0.004, 0.055, 2.6, 0.013, "white");
  for (const t of [-1, 1]) {
    box(
      mid + s * 4.875,
      centreW + t * 1.3,
      deck + 0.004,
      3.45,
      0.055,
      0.013,
      "white",
    );
    box(board, centreW + t * 0.88, deck + 2.88, 0.09, 0.046, 1.04, "iron");
    box(board, centreW, deck + 3.38 + t * 0.51, 0.09, 1.79, 0.045, "iron");
  }
  function point(i: number, r: number, h: number): [number, number, number] {
    const angle = (i * Math.PI) / 8;
    return [
      rim + r * Math.cos(angle),
      centreW + r * Math.sin(angle),
      courtY + h,
    ];
  }
  for (let i = 0; i < 16; i++) {
    beams.push({
      from: point(i, 0.23, 3.05),
      to: point(i + 1, 0.23, 3.05),
      width: 0.035,
      depth: 0.035,
      tone: "terracotta",
    });
    if (i % 2 === 0)
      beams.push({
        from: point(i, 0.23, 3.05),
        to: point(i + 1, 0.15, 2.67),
        width: 0.016,
        depth: 0.016,
        tone: "white",
      });
  }
}
export const LEADERSHIP_SERVICE: Override = {
  family: "F7",
  recipe: "greek-east",
  levels: 2,
  floorHeight: 3.8,
  wall: brick,
  trim: "limestone",
  roof: "hip",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 60.2,
    baseH: 0,
    volumes,
    doors,
    slabs,
    featureWindows,
    parapetGables,
    shrubs,
    beams,
    fences,
    stairs: [
      {
        axis: "u",
        flip: true,
        u: -345.2,
        w: 102.44,
        width: 1.48,
        minW: 1.48,
        landing: 0.33,
        tread: 0.36,
        risers: 6,
        y0: 0.02,
        rise: courtY - 0.02,
        rails: true,
        bare: true,
        tone: "patio",
      },
    ],
    groundPaint: [
      {
        points: [
          [-344.5, 103.4],
          [-344.5, 110.9],
          [-346.6, 110.9],
          [-347.5, 103.4],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
      {
        points: [
          [-344.5, 126.56],
          [-335.2, 126.56],
          [-335.2, 127.76],
          [-344.5, 127.76],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
      {
        points: [
          [-332.9, 126.56],
          [-329.4, 126.56],
          [-329.4, 127.76],
          [-332.9, 127.76],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
      {
        points: [
          [-329.35, 116.55],
          [-328.02, 116.55],
          [-328.02, 121.9],
          [-329.35, 121.9],
        ],
        layer: 1,
        tone: "mulch",
        paved: true,
      },
    ],
    signs: [
      {
        ...east.point(-3.15, 0.18),
        y0: 1.99,
        width: 0.36,
        height: 0.32,
        text: "FIRE",
        bg: "#912934",
        fg: "#ffffff",
      },
    ],
    ramps: [
      {
        u: [-335.02, -333.08],
        w: [126.56, 129.4],
        axis: "w",
        y: [0.36 + datum, 0.84],
        foundation: true,
        tone: "paving",
      },
    ],
    walks: [
      { points: [[-347.24, 102.44], [-350.6, 102.44]], width: 1.48, tone: "sidewalk" },
      {
        points: [
          [-334.05, 129.4],
          [-334.05, 132.22],
        ],
        width: 1.94,
        tone: "sidewalk",
      },
      {
        points: [
          [-329.35, 114.4],
          [-326, 114.4],
        ],
        width: 3.35,
        tone: "sidewalk",
      },
    ],
  },
};
