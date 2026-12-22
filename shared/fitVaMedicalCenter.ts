// VA Medical Center: cream wards in an H plan around small courts, a front of rising rings on 24th Avenue, and the brick research wing with a
// long dark glass wall. Plan and roof levels: 0.5 m USGS roof heights. Skins: Google Earth 3D, October 2025. The front door and the forecourt
// steps follow the OpenStreetMap steps and sidewalk. Heights are above the building base, the ground is about 5 m higher at the front.
import type { Massing, Slab, Volume, WallBand } from "./buildingSpecs";
import { arc, box, planVolume, type Plan } from "./wallBands";

const cream = { solidWall: "medCream" } as const, brick = { facade: "brick_mcn_plain" } as const, plant = { solidWall: "medPlant" } as const;
const FRONT: readonly [number, number] = [-725, -62];
const ring = (r: number): Plan => arc(FRONT[0], FRONT[1], r, 7.5, 367.5, 24).slice(0, -1);
const rows = (from: number, top: number): number[] => Array.from({ length: Math.max(0, Math.floor((top - 0.9 - from) / 4.1) + 1) }, (_, i) => from + i * 4.1);

const wards: Volume[] = [
  // West range on 24th Avenue, with the lower blocks at its two ends.
  box([-779, -671], [-73, -59], 16.7, cream),
  box([-771.5, -734], [-59, -50], 20.4, cream),
  box([-716, -670.5], [-59, -50], 20.4, cream),
  box([-670.5, -655], [-74, -49], 13.9, cream),
  box([-791, -779], [-75, -50], 13, cream),
  box([-799, -791], [-75, -50], 9.5, cream),
  // Cross wing and its east tower.
  box([-736, -717], [-60, -38], 25.4, cream),
  box([-732, -712.5], [-38, -3], 25.4, cream),
  box([-736, -712.5], [-3, 14], 27, cream),
  box([-733, -719], [1, 11], 28.2, { ...plant, y0: 27 }),
  // Long ward wing with a taller block at each end.
  box([-773, -651.5], [-38.5, -15.5], 20.4, cream),
  box([-793, -773], [-39, -16], 27.6, cream),
  box([-805, -793], [-39, -16], 20.4, cream),
  box([-672, -651.5], [-38, -15], 27.7, { ...cream, y0: 20.4 }),
  box([-651.5, -639], [-38, -15], 20.4, cream),
  box([-640, -635], [-27, -20], 17, cream),
  box([-683, -670], [-50, -38], 20.4, cream),
  box([-683, -670], [-15.5, -2.5], 20.4, cream),
  box([-775, -761.5], [-50, -38.5], 20.4, cream),
  box([-775, -761.5], [-16, -3], 20.4, cream),
  box([-761, -738], [-49, -39], 7.4, cream),
  // Low clinical and service floors behind, with plant on them.
  box([-762, -670], [-15.5, 38], 9.6, cream),
  box([-670, -657], [-15.5, 38], 11, cream),
  box([-788, -762], [-12, 23], 9.4, cream),
  box([-775.5, -762], [-3, 14], 14.4, cream),
  box([-683, -658], [-2.5, 15], 14.2, cream),
  box([-697, -688], [6, 26], 14.9, plant),
  box([-761, -751], [6, 15], 14.9, plant),
  box([-746, -737], [29, 47], 14.1, cream),
  box([-761, -744], [38, 61], 9.4, cream),
  box([-718, -701], [38, 46], 9.6, cream),
];
const front = [[18, 13.2], [14.4, 16.7], [11, 20.4], [7.8, 23.9]].map(([r, top]) => planVolume(ring(r!), top!, { solidWall: "medCream" }));

const research: Volume[] = [
  box([-634.5, -618.5], [38, 58], 36, brick),
  box([-697.5, -681.5], [37, 58], 36, brick),
  box([-681.5, -634.5], [37.5, 55], 31.8, brick),
  box([-680, -636], [55, 58], 15, { solidWall: "libraryDarkGlass" }),
  ...[-626.5, -689.5].map((u) => box([u - 5, u + 5], [42, 54], 37.4, { ...plant, y0: 36 })),
];
// Enclosed brick bridge from the research wing to the passage between Light Hall and Robinson, and the white one to the parking garage.
const bridges: Volume[] = [
  box([-703, -698], [46, 90.5], 13.7, { ...brick, y0: 9.4 }),
  box([-819.4, -798.8], [-51, -47], 8.6, { ...cream, y0: 5 }),
];

const canopies: Slab[] = [
  // Zigzag covered walk by the north door, and the blue awning at the south end.
  ...([[[-657, -640], [16, 20]], [[-644, -640], [16, 30]]] as const).map(([u, w]): Slab => ({ u: [u[0], u[1]], w: [w[0], w[1]], y0: 8.4, h: 0.25, tone: "white" })),
  ...[[-655, 17], [-649, 17], [-643, 17], [-655, 19], [-649, 19], [-643, 24], [-641, 24], [-641, 29], [-643, 29]].map(([u, w]): Slab => ({ u: [u! - 0.1, u! + 0.1], w: [w! - 0.1, w! + 0.1], y0: 4.4, h: 4, tone: "white" })),
  { u: [-812, -800], w: [-72, -63], y0: 5.4, h: 0.3, tone: "signBlue" },
  ...[-811, -801].flatMap((u) => [-71, -64].map((w): Slab => ({ u: [u - 0.12, u + 0.12], w: [w - 0.12, w + 0.12], y0: 0.4, h: 5, tone: "white" }))),
  // Curved white wall at the top of the forecourt steps.
  ...Array.from({ length: 11 }, (_, i): Slab => {
    const a = 236 + i * 6.8, u = FRONT[0] + 32.5 * Math.cos(a * Math.PI / 180) * 0.62, w = -76 + 19 * Math.sin(a * Math.PI / 180);
    return { u: [u - 0.2, u + 0.2], w: [w - 1.25, w + 1.25], turn: a, h: 1.1, onGround: true, tone: "white" };
  }),
  // Porch over the main door.
  { u: [-729.5, -720.5], w: [-83.6, -79.6], y0: 8.5, h: 0.35, tone: "white" },
  ...[-729, -721].map((u): Slab => ({ u: [u - 0.2, u + 0.2], w: [-83.3, -82.9], y0: 4.4, h: 4.1, tone: "white" })),
  // Rooftop plant on the wards.
  ...[[-700, -27], [-752, -27], [-664, -27], [-783, -27], [-690, -65], [-760, -65]].map(([u, w]): Slab => ({ u: [u! - 3, u! + 3], w: [w! - 2, w! + 2], y0: u === -664 || u === -783 ? 27.6 : w === -65 ? 16.7 : 20.4, h: 1.7, tone: "medSilver" })),
];

const small = (path: Plan, y: number[], every = 3.3): WallBand => ({ path, y, h: 1.35, glass: "dark", frame: "iron", pitch: 9, bays: { width: 1.7, every }, plain: true });
const ringRow = (r: number, y: number, h: number, from = 202.5, to = 337.5): WallBand => ({ path: arc(FRONT[0], FRONT[1], r, from, to, Math.round((to - from) / 15)), y: [y], h, glass: "dark", frame: "iron", pitch: 9, plain: true });

export const VA_MEDICAL_CENTER: Massing = {
  grid: 6, baseH: 0,
  volumes: [...wards, ...front, ...research, ...bridges],
  slabs: canopies,
  doors: [
    { u: -725, w: FRONT[1] - 18 * Math.cos(Math.PI / 24), y: 5.36, axis: "w", flip: true, width: 3, height: 2.8, glazed: true, storefront: true },
    { u: -618.5, w: 48, y: 5.37, axis: "u", width: 1.9, height: 2.5, glazed: true }, // research wing, position estimated
  ],
  signs: [{ axis: "w", u: -724, w: 14.1, y0: 23.6, width: 15, height: 1.6, text: "VA MEDICAL CENTER", bg: "transparent", fg: "#2f4a73" }],
  walks: [{ points: [[-725, -80.2], [-725, -88]], width: 4, tone: "sidewalk" }],
  wallBands: [
    small([[-779, -73], [-742, -73]], rows(6.3, 16.7)), small([[-708, -73], [-671, -73]], rows(6.3, 16.7)),
    small([[-670.5, -74], [-655, -74]], rows(6.3, 13.9)), small([[-655, -74], [-655, -49]], rows(6.3, 13.9)),
    small([[-799, -75], [-779, -75]], rows(3.4, 9.5)),
    small([[-773, -38.5], [-651.5, -38.5]], rows(10.4, 20.4)), small([[-651.5, -15.5], [-773, -15.5]], rows(14.4, 20.4)),
    small([[-639, -38], [-639, -15]], rows(6.3, 20.4)), small([[-651.5, -38], [-639, -38]], rows(6.3, 20.4)), small([[-639, -15], [-651.5, -15]], rows(6.3, 20.4)),
    small([[-805, -39], [-773, -39]], rows(3.4, 20.4)), small([[-805, -16], [-805, -39]], rows(3.4, 20.4)), small([[-773, -16], [-805, -16]], rows(3.4, 20.4)),
    small([[-712.5, 14], [-736, 14]], rows(10.6, 22.5)), small([[-712.5, -3], [-712.5, 14]], rows(10.6, 27)), small([[-736, 14], [-736, -3]], rows(10.6, 27)),
    // The front rings: one continuous dark strip on each step.
    ringRow(18, 9.6, 1.7), ringRow(18, 5.9, 2, 202.5, 262.5), ringRow(18, 5.9, 2, 277.5, 337.5), ringRow(14.4, 14.1, 1.4), ringRow(11, 17.8, 1.4), ringRow(7.8, 21.4, 1.4),
    // Research wing: dark glass over seven floors on both long sides, a few small windows in the brick ends.
    ...([[[-636, 55], [-680, 55]], [[-680, 37.5], [-636, 37.5]]] as Plan[]).map((path): WallBand => ({ path, y: [15.4, 19.5, 23.6], h: 4, glass: "dark", frame: "iron", pitch: 2.2 })),
    small([[-618.5, 58], [-634.5, 58]], rows(11, 34), 5.3), small([[-681.5, 58], [-697.5, 58]], rows(11, 34), 5.3),
    { path: [[-703, 86], [-703, 58.5]], y: [10.7], h: 1.6, glass: "dark", frame: "iron", pitch: 9, plain: true, bays: { width: 3, every: 4.4 } },
    { path: [[-698, 58.5], [-698, 86]], y: [10.7], h: 1.6, glass: "dark", frame: "iron", pitch: 9, plain: true, bays: { width: 3, every: 4.4 } },
    { path: [[-819, -51], [-799, -51]], y: [6], h: 1.7, glass: "blue", frame: "iron", pitch: 9, plain: true },
    { path: [[-799, -47], [-819, -47]], y: [6], h: 1.7, glass: "blue", frame: "iron", pitch: 9, plain: true },
  ],
};
