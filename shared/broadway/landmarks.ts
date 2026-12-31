// The two big ones at 5th Avenue, laid out in street coordinates with heights in world meters: Bridgestone Arena (roof from the laser scan,
// arenaRoof.ts) and Fifth + Broadway with the Assembly Food Hall. Drawn by src/world/broadwayLandmarks.ts. Sources: docs/broadway.md.
import { FIFTH_BACK_SIGNS } from "./fifthBack";
import { ARENA_EDGE, ARENA_HEIGHTS, ARENA_MIDDLE } from "./arenaRoof";
import { BROADWAY, street } from "./frame";
import type { Sign } from "./kit";

type P = readonly [number, number];
/** A sign hung in world heights. turn: 0 faces the river, 90 the arena side, -90 the Ryman side, 180 uphill. */
export interface HungSign { sign: Sign; u: number; w: number; turn: number; y: number }
export const hungPose = (h: HungSign): { x: number; z: number; yaw: number } => { const [x, z] = street(h.u, h.w); return { x, z, yaw: ((BROADWAY.grid + h.turn) * Math.PI) / 180 }; };

const N = ARENA_EDGE.length;
/** Something read off the 48 headings, at any angle (radians from down Broadway toward the south). */
const around = (a: number, of: (i: number) => number): number => { const t = ((a / (2 * Math.PI)) * N + N * 4) % N, i = Math.floor(t); return of(i) + (of((i + 1) % N) - of(i)) * (t - i); };
export const arenaEdge = (a: number): number => around(a, (i) => ARENA_EDGE[i]!);
export const arenaHeight = (a: number, ring: number): number => around(a, (i) => ARENA_HEIGHTS[i]![ring]!);
export const arenaAt = (a: number, r: number): [number, number] => [ARENA_MIDDLE[0] + Math.cos(a) * r, ARENA_MIDDLE[1] + Math.sin(a) * r];
export const ARENA = {
  wall: 0.89, glassTop: -15.2, // the glass stands at this share of the roof's reach, up to this height; above it the bowl leans out to the roof
  glazed: [-1.02, 1.62], facet: 7.4, tower: { u: -165.5, w: 34, foot: 8.2, neck: 5.3, top: -8, ribs: 32, mast: 45 }, lobby: { u: [-183, -157], w: [41, 58], top: -16 },
  fins: [150, 162, 174, 186, 198, 210], podiumTop: -19,
  outline: [[-257, 20.4], [-171, 20.4], [-171, 41], [-157, 41], [-157, 57], [-147, 70], [-138, 88], [-135, 110], [-137, 140], [-139, 180], [-139, 242], [-266, 242], [-266, 150], [-262, 112], [-257, 92]] as readonly P[],
} as const;

const curtain: Sign = { x: 0, y: 0, w: ARENA.facet, h: 19, lines: [], shape: "curtain", bg: "#24425f", ink: "#9fb6c8", neon: 0.8 };
const lobbyGlass: Sign = { x: 0, y: 0, w: 5.3, h: 10.2, lines: [], shape: "curtain", bg: "#24425f", ink: "#b4c7d6", neon: 0.8 };
const facets: HungSign[] = [];
for (let a: number = ARENA.glazed[0]; a < ARENA.glazed[1]; ) {
  const r = arenaEdge(a) * ARENA.wall, step = ARENA.facet / r, b = a + step, p = arenaAt(a, r), q = arenaAt(b, arenaEdge(b) * ARENA.wall), turn = (Math.atan2(p[0] - q[0], q[1] - p[1]) * 180) / Math.PI;
  facets.push({ sign: { ...curtain, x: 0 }, u: (p[0] + q[0]) / 2, w: (p[1] + q[1]) / 2, turn, y: ARENA.glassTop - 19 });
  a = b;
}
const shared = facets[0]!.sign; // one design for the whole curve
for (const f of facets) f.sign = shared;
/** On the leaning wall over the glass at angle a. */
const onCurve = (sign: Sign, a: number, y: number, out: number): HungSign => { const [u, w] = arenaAt(a, arenaEdge(a) * ARENA.wall + out); return { sign, u, w, turn: (a * 180) / Math.PI + 4, y }; };
const T = ARENA.tower, onTower = (sign: Sign, turn: number, y: number, r: number): HungSign => ({ sign, u: T.u + Math.cos((turn * Math.PI) / 180) * r, w: T.w + Math.sin((turn * Math.PI) / 180) * r, turn, y });
const band = (text: string): Sign => ({ x: 0, y: 0, w: 6.1, h: 1.35, lines: [text], bg: "#a31d22", ink: "#ffffff", tube: "#ff5a4a", neon: 1.1 });

const marquee: Sign = { x: 0, y: 0, w: 5.2, h: 4.4, lines: ["TONIGHT", "HOCKEY", "TOMORROW", "a farewell tour (again)"], bg: "#7c1518", ink: "#ffe7bd", tube: "#ff5a48", bulbs: true, neon: 1.3 };
export const ARENA_SIGNS: readonly HungSign[] = [
  ...facets,
  onCurve({ x: 0, y: 0, w: 32, h: 4.4, lines: ["BRIDGESTONE ARENA"], shape: "letters", bg: "transparent", ink: "#ffffff", tube: "#dfe8ef", neon: 1.3 }, -0.5, -14.2, 2.4),
  onCurve({ x: 0, y: 0, w: 17, h: 11.5, lines: ["SMASHVILLE", "Yes, it is this loud every night"], bg: "#e9a91c", ink: "#14294d", neon: 0.7 }, -0.5, -27.4, 1.0),
  ...[44, 49.5, 55].map((w): HungSign => ({ sign: lobbyGlass, u: ARENA.lobby.u[1] + 0.02, w, turn: 0, y: -26.6 })), ...[-179.6, -174.1, -168.6, -163.1].map((u): HungSign => ({ sign: lobbyGlass, u, w: ARENA.lobby.w[1] + 0.02, turn: 90, y: -26.6 })),
  { sign: { x: 0, y: 0, w: 9, h: 1.7, lines: ["NISSAN"], shape: "letters", bg: "transparent", ink: "#e6edf2", tube: "#ffffff", neon: 1 }, u: ARENA.lobby.u[1] + 0.3, w: 49.5, turn: 0, y: -29 },
  onTower(band("NASHVILLE GIFTS"), 40, -27.6, 8.05), onTower(band("INFORMATION"), -5, -27.6, 8.05), onTower(band("TICKETS"), -50, -27.6, 8.05), onTower(band("OPEN LATE"), -95, -27.6, 8.05),
  onTower({ x: 0, y: 0, w: 3.4, h: 4.2, lines: ["VISITOR", "INFO"], shape: "pick", bg: "#a31d22", ink: "#ffffff", tube: "#ffffff", neon: 1.1 }, 72, -26, 8.6),
  // The marquee on the corner
  ...[0, 180].map((side): HungSign => ({ sign: marquee, u: -142.5 + (side ? -0.45 : 0.45), w: 21, turn: side - 28, y: -31.2 })),
  { sign: { x: 0, y: 0, w: 9, h: 3.4, lines: ["LET'S GO", "PREDS!"], bg: "#e9a91c", ink: "#14294d", neon: 0.9 }, u: -232, w: 20.05, turn: -90, y: -23.4 },
  { sign: { x: 0, y: 0, w: 15, h: 2.1, lines: ["BRIDGESTONE ARENA"], shape: "letters", bg: "transparent", ink: "#ece9e1", tube: "#ffffff", neon: 1 }, u: -249, w: 20.05, turn: -90, y: -21.6 },
];

/** Fifth + Broadway in street coordinates and world heights, read off Google Earth (October 2025) and the laser scan. */
export const FIFTH = {
  terrace: -15.8, hall: { u: [-212, -163.4], wall: [-207, -166.5], front: -33, back: -76.5, profile: [[-21.5, -8.3], [-36, -5.5], [-47, -8.2], [-51, -6.7], [-55, -8.2], [-65, -4.1], [-78, -8.5]] },
  barn: { u: [-164.5, -146.5], profile: [[-54.5, -12], [-66, -8.7], [-78, -12.6]] }, deck: { u: [-157.5, -138], w: [-44, -25], y: -20 }, street5: -133.8,
} as const;
/** The brick lane between the towers and the food hall: the concrete strip down its middle, its slabs, and where the bridge crosses its end. */
export const LANE = { u: [-230.5, -215.1], w: [-16.9, -91.5] } as const, LANE_STRIP = [-225.2, -220.9] as const, LANE_END = [-83.5, -91] as const;
export const LANE_SLABS: readonly (readonly [number, number])[] = Array.from({ length: 9 }, (_, i) => [-18 - i * 8.1, -24.6 - i * 8.1] as const);
const big = (text: string, w: number, h: number, ink = "#d9dde0"): Sign => ({ x: 0, y: 0, w, h, lines: [text], shape: "letters", bg: "transparent", ink, tube: ink, neon: 1.2 });
export const FIFTH_SIGNS: readonly HungSign[] = [
  { sign: big("ASSEMBLY FOOD HALL", 21, 2.6), u: -166.1, w: -45, turn: 0, y: -11.6 },
  { sign: { x: 0, y: 0, w: 5.6, h: 2.3, lines: ["ASSEMBLY", "FOOD HALL"], bg: "#17191c", ink: "#f3efe6", tube: "#ff9a4a", neon: 1.2 }, u: FIFTH.street5 + 0.12, w: -47.6, turn: 0, y: -25.34 },
  { sign: { x: 0, y: 0, w: 12.6, h: 6.4, lines: ["FIFTH + BROADWAY", "NASHVILLE", "SHOP    DINE    LISTEN"], fonts: ["slab", "west", "tall"], sizes: [1, 1, 0.42], inks: ["#ffffff", "#ffd35a", "#ffd9e6"], bg: "#212c3b", ink: "#ffffff", tube: "#ffe4bd", neon: 1.4 }, u: -222.8, w: LANE_END[0] + 0.36, turn: 90, y: -21.35 },
  { sign: { ...big("FIFTH + BROADWAY", 9.4, 1.0, "#ffe2b0"), font: "tall" }, u: -222.8, w: LANE_END[0] + 0.36, turn: 90, y: -22.95 },
  { sign: big("SKYDECK", 5.4, 1.5, "#f3efe6"), u: FIFTH.street5 + 0.12, w: -47.6, turn: 0, y: -13.4 },
  { sign: { x: 0, y: 0, w: 4.6, h: 9.4, lines: ["NASHVILLE", "PLAYS", "HERE"], shape: "guitar", bg: "#2350b8", ink: "#dfe9ff", tube: "#8fb4ff", neon: 0.9 }, u: FIFTH.street5 + 0.16, w: -55.9, turn: 0, y: -23.4 },
  { sign: { x: 0, y: 0, w: 4.2, h: 3, lines: ["National Museum of African American Music"], art: "musicMuseum", px: 70, bg: "transparent", ink: "#ffffff", neon: .85 }, u: -157.4, w: -17.05, turn: 90, y: -29.2 },
  { sign: { ...big("ASSEMBLY FOOD HALL", 15.2, 1.98, "#fff5de"), font: "tall" }, u: FIFTH.street5+.48, w: -84.1, turn: 0, y: -18.49 },
  { sign: big("SHAKE SHACK", 9.65, 1.02, "#f3f3ea"), u: FIFTH.street5+2.23, w: -84.12, turn: 0, y: -26.53 },
];
export const HUNG_SIGNS: readonly HungSign[] = [...ARENA_SIGNS, ...FIFTH_SIGNS, ...FIFTH_BACK_SIGNS];
