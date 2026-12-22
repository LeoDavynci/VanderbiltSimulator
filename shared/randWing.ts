import type { FeatureWindow, FittedDoor, Slab, SlabTone } from "./buildingSpecs";
import { WINDOW_TYPES } from "./windowTypes";

// Yard and east faces of the dining wing, against the OSM outline. onSurvey moves them with the building.
type Span = [number, number];
const slabs: Slab[] = [];
const box = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h, tone }); };
const yard = { ...WINDOW_TYPES.bronzeGlass, axis: "w", flip: true } as const;
// The upper floor glass is two rows with a metal ledge between them (0616, 0660).
const twoRows = (v: { u: number; width: number; columns: number }): FeatureWindow[] =>
  [{ ...yard, ...v, w: 116.7, y: 8.55, height: 1.5, transomFraction: 0.6 }, { ...yard, ...v, w: 116.7, y: 10.27, height: 0.83 }];

// The floor plan has five dining bays between 0.4 m piers. Their ground floor glass stands a meter
// in front of the upper floor and the brick end wall.
const FRONT = 115.7;
const piers = [-137, -133.6, -129.4, -125.2, -121, -116.8];
const windows: FeatureWindow[] = piers.slice(1).flatMap((right, i) => {
  const left = piers[i]!;
  return [
    { ...yard, u: (left + right) / 2, w: FRONT, y: 4.55, width: right - left - 0.42, height: 2.75, columns: 4, transomFraction: 0.7 },
    ...twoRows({ u: (Math.max(left, -135.8) + right) / 2, width: right - Math.max(left, -135.8) - 0.42, columns: 4 }),
  ];
});
for (const u of piers) {
  box([u - 0.2, u + 0.2], [FRONT - 0.12, FRONT + 0.1], 4, 3.4, "alumniBrick");
  box([u - 0.17, u + 0.17], [FRONT - 0.25, FRONT - 0.12], 6.48, 0.13, "iron");
  if (u > -136) box([u - 0.13, u + 0.13], [116.3, 116.69], 8.26, 3.63, "towerConcrete");
}
box([-137.1, -109.66], [115.2, 116.72], 7.3, 0.96, "towerConcrete");

// The end of the wing is solid brick with the building name, a tall window at the corner
// and a strip of high windows (0611, 0616). The doors and a glazed recess are beside it.
const brickFace = (u: Span, h: number): void => {
  slabs.push({ u, w: [116.4, 116.72], y0: 3.9, h, facade: "brick_student_center", tone: "alumniBrick" });
};
brickFace([-109.66, -104.05], 5.45);
brickFace([-104.05, -101], 3.2);
box([-104.1, -100.98], [116.34, 116.72], 7.1, 0.12, "towerConcrete");
box([-109.66, -104.05], [116.34, 116.72], 9.35, 0.12, "towerConcrete");
windows.push(...[
  { u: -102.6, y: 7.3, width: 2.3, height: 2.65, transomFraction: 0.7 },
  { u: -102.6, y: 10.2, width: 2.3, height: 1.3 },
  ...[-105.1, -106.95, -108.8].map((u) => ({ u, y: 9.6, width: 1.5, height: 1.9 })),
  { u: -111.4, y: 4.5, width: 2.5, height: 2.6, columns: 2, transomFraction: 0.7 },
].map((v): FeatureWindow => ({ ...yard, w: 116.7, columns: 3, transomFraction: 0.5, ...v })),
...twoRows({ u: -114.95, width: 3.2, columns: 3 }), ...twoRows({ u: -111.45, width: 2.9, columns: 3 }));
box([-135.9, -109.8], [116.42, 116.72], 10.07, 0.18, "towerConcrete");
box([-103.89, -101.28], [116.42, 116.72], 9.97, 0.21, "towerConcrete");
for (const [u, y] of [[-104.05, 7.2], [-106.03, 9.45], [-107.88, 9.45]] as const) {
  box([u - 0.16, u + 0.16], [116.3, 116.69], y, 11.85 - y, "towerConcrete");
}
for (const u of [-113.1, -109.8, -101.15]) box([u - 0.13, u + 0.13], [116.3, 116.69], 8.26, 3.63, "towerConcrete");

// Open metal sunshade along the eave of the end wall.
for (let i = 0; i < 6; i++) box([-110.2, -100.4], [114.45 + i * 0.3, 114.53 + i * 0.3], 12.1, 0.1, "slate");
for (const u of [-110.2, -107.88, -106.03, -104.05, -101.3, -100.5]) box([u, u + 0.1], [114.4, 116.3], 11.98, 0.16, "slate");
// Wall lamps on their conduits.
for (const u of [-108.9, -106.4, -103.4]) {
  box([u - 0.03, u + 0.03], [116.34, 116.4], 4.6, 1.9, "iron");
  box([u - 0.17, u + 0.17], [116.1, 116.4], 6.5, 0.12, "iron");
}

// The corner block stands 1.5 m proud of the east glazing and has a black service door on its return.
// The notice board and tall window face the path. Beyond are a full-height glass bay and a ground floor
// window behind a concrete pier and fascia (0619, 0620, Street View 2026).
const corner = { ...WINDOW_TYPES.bronzeGlass, u: -101, depth: 0.06, transomFraction: 0.7 } as const;
const face = -102.5;
windows.push(
  { ...corner, w: 118.05, y: 7.3, width: 1.6, height: 2.65, columns: 1 },
  { ...corner, w: 118.05, y: 10.2, width: 1.6, height: 1.3, columns: 1, transomFraction: 0.5 },
  ...([[121.45, 7.75, 3.9, 3.85], [121.45, 4.45, 3.9, 3], [126.5, 4.55, 4.1, 2.6], [126.5, 8.5, 4.1, 2.75]] as const).map(
    ([w, y, width, height]): FeatureWindow => ({ ...corner, u: face, w, y, width, height, columns: 3 })),
);
box([-101, -100.88], [116.95, 119.1], 5.12, 1.72, "woodOrange");
for (let i = 0; i < 7; i++) box([-100.88, -100.86], [116.95, 119.1], 5.29 + i * 0.22, 0.018, "door");
box([-102.45, -101.5], [119.25, 119.31], 4.25, 2.15, "door");
box([-101.02, -100.8], [116.34, 119.25], 7.1, 0.12, "towerConcrete");
box([-101.02, -100.88], [117.08, 118.99], 9.97, 0.21, "towerConcrete");
for (const w of [116.95, 119.12]) box([-101.02, -100.8], [w - 0.13, w + 0.13], 7.22, 4.62, "towerConcrete");
box([face - 0.1, -101.6], [123.64, 124.25], 4.25, 4.05, "towerConcrete");
box([face - 0.1, -101.6], [123.64, 128.8], 7.3, 1, "towerConcrete");
for (const w of [119.45, 123.65, 124.2, 128.65]) box([face - 0.02, face + 0.2], [w - 0.13, w + 0.13], 8.3, 3.54, "towerConcrete");
box([face - 0.1, -100.7], [116, 128.8], 11.84, 0.38, "towerConcrete");
box([-135.92, -101], [116, 116.72], 11.84, 0.38, "towerConcrete");

const doors: FittedDoor[] = [
  { name: "Rand Dining", u: -114.95, w: FRONT, axis: "w", flip: true, y: 4.25, width: 2.7, height: 2.8, glazed: true, storefront: true },
  // Three pairs of doors close the west end of the terrace on the plan.
  { name: "Rand Lobby", u: -137.1, w: 112.75, y: 4.25, width: 3.3, height: 2.7, glazed: true, storefront: true },
];

export const randWing = { slabs, windows, doors, front: FRONT };
