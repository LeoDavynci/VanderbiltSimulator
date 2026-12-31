// The seating bowl of Memorial Gymnasium, measured from published photos: camera positions solved from the court lines, then
// read off for balcony fronts, aisles, towers, scoreboard and press gallery. Rows and sections follow the published seating chart.
// Row treads, the pitch of the upper tiers and everything behind the back walls are estimates.
import type { ArenaAisle, ArenaSign, ArenaSpec, ArenaTier } from "../arena";

/** Height the interior is drawn at, far over the campus. */
export const ELEVATION = 1800;
/** Floor heights over the court: the ground concourse, the second tier's back doors, the press level. */
export const LEVELS = { concourse: 3, second: 8.6, press: 14.94 } as const;
/** Where the back walls stand, out from the middle of the court. */
export const BACKS = { lower: 34.4, upper: 37, end: 53.2, tunnel: 38.74, pressTunnel: 45.36 } as const;
export const TUNNEL = 2.4;
export const TOWER = { x: 20.7, y: 16.1 } as const;
export const GALLERY_DOOR = { from: 5.6, to: 7.2 } as const; // along the tower face from its corner
/** The flared tower tops run along the stands as far as the south bulkhead and the gallery front. */
const CROWN = { south: [9.4, 7.9], north: [9.4, 4.9] } as const;

const HALF = 20.2, END = 15.5;
const sideAisles: ArenaAisle[] = [-HALF + 0.55, -11.6, -4.1, 4.1, 11.6, HALF - 0.55].map((at) => ({ at, width: 1.1 }));
const endAisles: ArenaAisle[] = [-END + 0.55, -5.2, 5.2, END - 0.55].map((at) => ({ at, width: 1.1 }));
const names = (prefix: string, letters: string): string[] => [...letters].map((c) => prefix + c);

const sideTiers = (side: "north" | "south"): ArenaTier[] => {
  const north = side === "north", letters = north ? "ABCDE" : "KJIHG"; // west to east
  const base = { side, half: HALF, past: TOWER.x - HALF, aisles: sideAisles, yellowRisers: true } as const;
  return [
    { ...base, name: `${side} lower`, seat: north ? "chair" : "bench", yellowRisers: !north, rows: 23, front: 15.6, tread: 0.8174, z0: -0.9, rise: (LEVELS.concourse + 0.9) / 23, bow: [0, 3], back: BACKS.lower,
      dividers: [5], backWall: { height: 4.3, doors: [-11.6, -4.1, 4.1, 11.6], suite: north ? [1.35, 2.6] : undefined }, sections: names("", letters) },
    { ...base, name: `${side} second`, seat: north ? "theatre" : "bench", rows: 14, front: 26.4, tread: 0.757, z0: 5.3, rise: (LEVELS.second - 5.3) / 14, bow: [5.3, 5.3], back: BACKS.upper,
      hang: 0.35, ribbon: "ribbonLower", backWall: { height: 5.8, doors: [-11.6, -4.1, 4.1, 11.6] }, sections: names("2", letters) },
    { ...base, name: `${side} third`, seat: north ? "theatre" : "bench", rows: 12, front: 26.4, tread: 0.88, z0: 9.2, rise: (LEVELS.press - 9.2) / 12, bow: [5.3, 5.3], back: BACKS.upper,
      hang: 0.5, ribbon: "ribbonUpper", backWall: { height: 7.26, doors: [-11.6, -4.1, 4.1, 11.6] }, sections: names("3", letters) },
  ];
};

const endTiers = (side: "east" | "west"): ArenaTier[] => {
  const base = { side, half: END, past: TOWER.y - END, bow: [0, 0] } as const;
  return [
    { ...base, name: `${side} chairs`, seat: "chair", rows: 11, front: 22.1, tread: 0.85, z0: 0, rise: 3.5 / 11, aisles: endAisles, back: 32.5 },
    { ...base, name: `${side} benches`, seat: "bench", yellowRisers: true, rows: 26, front: 32.5, tread: 0.78, z0: 3.5, rise: 0.305, aisles: endAisles, back: BACKS.end, dividers: [0],
      cut: { at: 0, width: TUNNEL, from: 0, to: 8, z: LEVELS.concourse, mouth: 2.45 }, backWall: { height: 3.3, doors: [-10.4, -5.2, 5.2, 10.4], shut: true } },
    { ...base, name: `${side} balcony`, seat: "bench", yellowRisers: true, rows: 22, front: 36, tread: 0.78, z0: 10.2, rise: (LEVELS.press - 10.2) / 12, back: BACKS.end, hang: 0.45, ribbon: "ribbonUpper",
      aisles: [...endAisles, { at: 0, width: 1.3, from: 0, to: 12 }], cut: { at: 0, width: TUNNEL, from: 12, to: 22, z: LEVELS.press }, backWall: { height: 3.3, doors: [] } },
  ];
};

/** Hung over the long sides: gold along the north, black with the flag in the middle along the south. */
const banners: ArenaSign[] = Array.from({ length: 11 }, (_, i): ArenaSign => {
  const x = -16.2 + i * 3.02;
  return { art: `gold${i < 9 ? i : i - 8}`, tl: [x, -20.4, 17], tr: [x + 2.2, -20.4, 17], height: 3.4, both: true, tint: 0.8 };
}).concat(Array.from({ length: 11 }, (_, i): ArenaSign => {
  const x = 15.4 - i * 2.8, flag = i === 5;
  return { art: flag ? "flag" : `black${(i < 5 ? i : i - 1) % 6}`, tl: [x, 20.4, 17], tr: [x - (flag ? 2.3 : 2.2), 20.4, 17], height: flag ? 3.7 : 3.4, both: true };
}));
const pennants: ArenaSign[] = [1, -1].flatMap((e) => Array.from({ length: 8 }, (_, i): ArenaSign => {
  const y = e * (-13.4 + i * 3.5);
  return { art: i % 2 ? "flagBlack" : "flagGold", tl: [e * 33, y, 18.4], tr: [e * 33, y + e * 2.3, 18.4], height: 1.45, both: true, tint: 0.6 };
}));

/** The student lobby: light boards on the balcony fronts, menus over the counters, pennants over the upper doors. */
const lobby: ArenaSign[] = [
  { art: "ribbonLobby", tl: [-9.2, 43.48, LEVELS.concourse + 3.5], tr: [11.2, 43.48, LEVELS.concourse + 3.5], height: 0.6 },
  { art: "ribbonLower", tl: [-9.2, 43.48, LEVELS.concourse + 6.3], tr: [11.2, 43.48, LEVELS.concourse + 6.3], height: 0.6 },
];
const menus: ArenaSign[] = [
  { art: "menu", tl: [-7.6, 39.6, LEVELS.concourse + 2.35], tr: [-5.2, 39.6, LEVELS.concourse + 2.35], height: 0.75 },
  { art: "menu", tl: [-2, 39.6, LEVELS.concourse + 5.1], tr: [0.4, 39.6, LEVELS.concourse + 5.1], height: 0.75 },
  { art: "menu", tl: [3, 39.6, LEVELS.concourse + 5.1], tr: [5.4, 39.6, LEVELS.concourse + 5.1], height: 0.75 },
  { art: "section2J", tl: [-6.4, 39.6, LEVELS.second + 2.5], tr: [-5.4, 39.6, LEVELS.second + 2.5], height: 0.95 },
  { art: "section2I", tl: [-0.5, 39.6, LEVELS.second + 2.5], tr: [0.5, 39.6, LEVELS.second + 2.5], height: 0.95 },
  { art: "section2H", tl: [5.4, 39.6, LEVELS.second + 2.5], tr: [6.4, 39.6, LEVELS.second + 2.5], height: 0.95 },
];

export const MEMORIAL_ARENA: ArenaSpec = {
  centre: [-557.6, 149.5],
  floor: -LEVELS.concourse,
  tiers: [...sideTiers("north"), ...sideTiers("south"), ...endTiers("east"), ...endTiers("west")],
  hall: {
    wood: [22.1, 14.3], pit: -0.9, pitWidth: 1.3, steps: [-19.65, -11.6, 11.6, 19.65], roof: 22.2,
    truss: { bottom: 19.3, top: 21.7, bay: 5.5, halfX: 20.7, halfY: 37, endHalfY: 16.1, endX: 53.2, reachX: 33, reachY: 22 },
    ceiling: { z: 17.6, from: 24, to: BACKS.upper }, // just over the exit signs of the top doors
    crown: { from: 16.9, wide: 18.5, to: 19.1, out: 0.6 },
    towers: [
      { corner: [TOWER.x, TOWER.y], faces: [9.4, 10.9], crown: CROWN.south, windows: true },
      { corner: [-TOWER.x, TOWER.y], faces: [9.4, 10.9], crown: CROWN.south },
      { corner: [TOWER.x, -TOWER.y], faces: [9.4, 10.9], crown: CROWN.north, door: { ...GALLERY_DOOR, z: LEVELS.press, height: 2.3 } },
      { corner: [-TOWER.x, -TOWER.y], faces: [9.4, 10.9], crown: CROWN.north, door: { ...GALLERY_DOOR, z: LEVELS.press, height: 2.3 } },
    ],
    walls: [1, -1].flatMap((x) => [1, -1].flatMap((y) => [
      // Beside the long stands, stopping where the concourse behind them runs through.
      { from: [x * TOWER.x, y * 27] as const, to: [x * TOWER.x, y * BACKS.lower] as const, z: [-0.9, 22.2] as const, panels: true },
      { from: [x * TOWER.x, y * BACKS.lower] as const, to: [x * TOWER.x, y * BACKS.upper] as const, z: [6, 22.2] as const },
      // Beside the end stands. The lobby passes under the outer part.
      { from: [x * 30.1, y * TOWER.y] as const, to: [x * 42, y * TOWER.y] as const, z: [0, 22.2] as const, panels: true },
      { from: [x * 42, y * TOWER.y] as const, to: [x * BACKS.end, y * TOWER.y] as const, z: [6, 22.2] as const },
    ])),
    gallery: { front: 26, bow: 5.3, half: 20.65, depth: 4.2, z: LEVELS.press, ceiling: 17.5, drop: 1.6 },
    spots: { y: 17.5, z: 18.4, count: 16, half: 18 },
    speakers: [[-8.5, -7.5, 18.6], [8.5, -7.5, 18.6], [-8.5, 7.5, 18.6], [8.5, 7.5, 18.6], [-3.2, 6, 19], [3.2, 6, 19]],
    signs: [...banners, ...pennants, ...lobby, ...menus],
  },
};
