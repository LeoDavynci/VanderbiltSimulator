import type { Massing } from "./buildingSpecs";
import { box, frame, letters, pane, stand, standCore } from "./sportsKit";
import { gridPoint } from "./grid";
import { veeSign } from "./veeMark";

// Soccer and lacrosse stand (way/544597212) between the grass pitch and the football practice fields: aluminium benches on steel, a press
// box at the top, and a dark screen lettered for the practice side (Google Earth 3D, October 2025; heights from 2022 lidar).
const G = 6.1;
const F = frame(G, 0, 0, G); // a = u (north), b = w (east, the pitch side)
const S = -835.2, N = -744.4, FRONT = -445.2, BACK = -457.4;
const ROWS = 13, TREAD = 0.86, RISE = 0.42, FIRST = 1.35, TOP = FIRST + (ROWS - 1) * RISE;
const at = (u: number, w: number) => gridPoint(G, u, w);
const bays = [S + 11.4, S + 34.1, S + 56.8, S + 79.5]; // openings under the rows

export const SOCCER_STAND: Massing = {
  grid: G, baseH: 0,
  volumes: [...standCore(G, [at(N, FRONT), at(S, FRONT)], { rows: ROWS, tread: TREAD, rise: RISE, front: FIRST }, 4, { solidWall: "stadiumWhite", roofColor: "membrane" }), { u: [-798.6, -784.2], w: [-457.4, -453.4], y0: TOP + 0.4, eave: TOP + 3.9, roof: "flat", solidWall: "stadiumWhite", roofColor: "stadiumWhite" }],
  slabs: [
    ...stand(G, [at(N, FRONT), at(S, FRONT)], { rows: ROWS, tread: TREAD, rise: RISE, front: FIRST, step: "recUnit", seat: "recBench", seatHeight: 0.42, seatDepth: 0.32, aisle: 1.4, section: 11.4 }),
    // raised walk along the front with its rail, and ramps of steps at both ends and the middle
    box(F, [S, N], [FRONT, -443.2], 0, 0.95, "recUnit"),
    box(F, [S, N], [-443.3, -443.2], 1.9, 1.98, "recPole"), box(F, [S, N], [-443.3, -443.2], 1.4, 1.46, "recPole"),
    ...Array.from({ length: 31 }, (_, i) => S + i * (N - S) / 30).map((u) => box(F, [u - 0.04, u + 0.04], [-443.3, -443.2], 0.95, 1.98, "recPole")),
    ...[S + 1.6, (S + N) / 2, N - 1.6].flatMap((u) => [0, 1, 2, 3].map((i) => box(F, [u - 1.4, u + 1.4], [-443.2 + i * 0.32, -443.2 + (i + 1) * 0.32], 0, 0.76 - i * 0.19, "recUnit"))),
    // dark entry openings half way up
    ...bays.flatMap((u) => [box(F, [u - 1.2, u + 1.2], [FRONT - 5.6, FRONT - 3.2], FIRST + 1.6, FIRST + 3.4, "recIron"), box(F, [u - 1.35, u + 1.35], [FRONT - 5.7, FRONT - 3.1], FIRST + 3.4, FIRST + 3.5, "recBench")]),
    // back: screen, posts and top rail
    box(F, [S, N], [BACK - 0.12, BACK], 0.4, TOP + 0.2, "stadiumCharcoal"),
    ...Array.from({ length: 16 }, (_, i) => S + i * (N - S) / 15).map((u) => box(F, [u - 0.1, u + 0.1], [BACK - 0.3, BACK - 0.1], 0, TOP + 1.3, "recPole")),
    box(F, [S, N], [BACK - 0.2, BACK - 0.1], TOP + 1.2, TOP + 1.3, "recPole"),
    ...[S, N].map((u) => box(F, [u - 0.06, u + 0.06], [BACK, FRONT], TOP + 0.9, TOP + 1.0, "recPole")),
    box(F, [-799, -783.8], [-457.8, -453.0], TOP + 3.9, TOP + 4.1, "recPole"),
    // team shelters and benches on the far touchline
    ...[-812, -773.5].flatMap((u) => [
      box(F, [u - 5.2, u + 5.2], [-365.6, -365.4], 0.1, 2.3, "hawkWall"), box(F, [u - 5.2, u + 5.2], [-367.6, -365.4], 2.3, 2.42, "hawkWall"),
      ...[-5.2, 5.2].map((d) => box(F, [u + d - 0.06, u + d + 0.06], [-367.4, -365.4], 0.1, 2.3, "hawkWall")),
      box(F, [u - 4.8, u + 4.8], [-366.4, -365.9], 0.1, 0.55, "recBench", { sit: { face: "-w", height: 0.45 } }),
    ]),
    box(F, [-794.6, -790.6], [-366.6, -365.0], 0.1, 2.5, "hawkWall"), // scorer's hut on the halfway line
  ],
  featureWindows: [pane(F, -791.4, -453.4, "+b", TOP + 1.5, 13.4, 1.5, { columns: 7, trim: 0.12, trimTone: "recIron", glassTone: "stadiumGlass" })],
  signs: [
    letters(F, -791.4, -453.3, "+b", TOP + 3.1, 11, 0.8, "VANDERBILT", { fg: "#1a1a1c" }),
    letters(F, -805.5, BACK - 0.34, "-b", 1.7, 30, 3.2, "FOOTBALL"), letters(F, -770.5, BACK - 0.34, "-b", 1.7, 34, 3.2, "VANDERBILT"),
    { ...veeSign({ u: -829, w: BACK - 0.34, y0: 1.9, height: 2.8, axis: "w", flip: true }) }, { ...veeSign({ u: -749.5, w: BACK - 0.34, y0: 1.9, height: 2.8, axis: "w", flip: true }) },
  ],
  doors: [{ u: -791.4, w: BACK - 0.14, axis: "w", flip: true, y: 0.08, width: 1.6, height: 2.3 }],
};
