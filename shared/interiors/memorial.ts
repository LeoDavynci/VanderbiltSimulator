// Memorial Gymnasium. The bowl is in memorialArena.ts. No floor plan was available, so the ground plan here follows the outside
// walls and doors. Seen in photos: the south lobby, the entry hall (cream walls, black tile piers, gold bands, plank floor, white tile
// ceiling) and the black players' corridor, used here for the court tunnels. The other halls and the stairs borrow those colors: a guess.
import type { InteriorPlan, PlanFixture, PlanFloor, PlanPrism, PlanPoint, PlanRect, PlanStair, PlanWall } from "../interiorPlan";
import { outlineWalls, type OutlineGap } from "../planOutline";
import { BACKS, ELEVATION, GALLERY_DOOR, LEVELS, MEMORIAL_ARENA, TOWER, TUNNEL } from "./memorialArena";

type Color = readonly [number, number, number, number];

// Drawn in meters from the middle of the court (x east, y south), at ten pixels to the meter with that point at (ORIGIN, ORIGIN).
const SCALE = 10, ORIGIN = 600;
const px = (m: number): number => Math.round((ORIGIN + m * SCALE) * 1000) / 1000;
const rect = (x0: number, x1: number, y0: number, y1: number): PlanRect => [px(x0), px(x1), px(y0), px(y1)];
const point = (x: number, y: number): PlanPoint => [px(x), px(y)];
const gap = (dir: "x" | "y", at: number, a: number, b: number, kind: OutlineGap["kind"], name?: string): OutlineGap => ({ dir, at: px(at), a: px(a), b: px(b), kind, name });
const room = (name: string, x: number, y: number) => ({ name, at: point(x, y) });

const WALL = 2; // pixels, 20 cm
const CHARCOAL: Color = [0.13, 0.135, 0.15, 1], TUNNEL_WALL: Color = [0.075, 0.075, 0.08, 1], TREAD: Color = [0.2, 0.185, 0.17, 1], RAIL: Color = [0.12, 0.12, 0.125, 1];
const HALL: Color = [0.83, 0.77, 0.65, 1], CEILING: Color = [1.15, 1.12, 1.04, 1], OAK: Color = [0.62, 0.41, 0.22, 1], BAND: Color = [0.72, 0.58, 0.27, 1];
// The ceiling is over white because the lamps hang below it and light it only at a slant.
const LED: Color = [1, 1, 1, 1], PANEL: Color = [1, 0.96, 0.86, 1];

const OUT = 39.4; // the long outside walls
const LOBBY = { x: 14.6, y: 52.5 } as const;
const T = TUNNEL / 2;

// South lobby finishes, from the one photo of it.
const BLUE: Color = [0.33, 0.39, 0.47, 1], STEEL: Color = [0.68, 0.69, 0.7, 1], GOLD: Color = [0.69, 0.52, 0.2, 1], TAN: Color = [0.66, 0.56, 0.42, 1];
const CREAM: Color = [0.88, 0.85, 0.77, 1], INK: Color = [0.06, 0.06, 0.065, 1];
const SAND: Color = [0.7, 0.6, 0.455, 1], WHITE: Color = [0.86, 0.84, 0.79, 1];
const TILES: readonly (Color | null)[] = [null, SAND, null, [0.76, 0.6, 0.28, 1], SAND, WHITE, null, SAND, INK, null, WHITE];

const box = (x0: number, x1: number, y0: number, y1: number, y: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect: rect(x0, x1, y0, y1), y, h, color, surface });

/** A flat colored patch lying on the floor. */
const patch = (points: readonly (readonly [number, number])[], y: number, color: Color): PlanPrism => ({ points: points.map(([x, w]) => point(x, w)), y, h: 0, color });

/** Long narrow tiles laid basket weave on the tan floor, four to a square, crossed by gold, white and black. */
function tiles(x0: number, x1: number, y0: number, y1: number): PlanPrism[] {
  const out: PlanPrism[] = [], cell = 1.2;
  for (let i = 0; x0 + i * cell < x1 - 0.05; i++) for (let j = 0; y0 + j * cell < y1 - 0.05; j++) for (const k of [0, 1, 2, 3]) {
    const color = TILES[(i * 5 + j * 3 + k * 7 + ((i * j) % 3)) % TILES.length]!;
    if (!color) continue;
    const a = x0 + i * cell, b = y0 + j * cell, half = cell / 4;
    const [l, r, t, u] = (i + j) % 2 ? [a, a + cell, b + k * half, b + (k + 1) * half] as const : [a + k * half, a + (k + 1) * half, b, b + cell] as const;
    const right = Math.min(r, x1), low = Math.min(u, y1);
    if (right - l > 0.02 && low - t > 0.02) out.push(patch([[l, t], [right, t], [right, low], [l, low]], 0.008, color));
  }
  return out;
}

const HOLE = { x0: -9.4, x1: 11.4, y0: 43.4, y1: LOBBY.y } as const;
const lobbyHole = rect(HOLE.x0, HOLE.x1, HOLE.y0, HOLE.y1);
const lobbyRing: PlanRect[] = [rect(-LOBBY.x, LOBBY.x, OUT, HOLE.y0), rect(-LOBBY.x, HOLE.x0, HOLE.y0, LOBBY.y), rect(HOLE.x1, LOBBY.x, HOLE.y0, LOBBY.y)];

/** Tiles on the two upper floors, clear of the stair well. The top step is at 47.7. */
const ringTiles = [[-LOBBY.x, LOBBY.x, OUT, HOLE.y0], [HOLE.x1, LOBBY.x, HOLE.y0, LOBBY.y], [-LOBBY.x, -10.6, HOLE.y0, 47.6], [-LOBBY.x, -10.6, 51.6, LOBBY.y], [-10.6, HOLE.x0, HOLE.y0, LOBBY.y]].flatMap(([x0, x1, y0, y1]) => tiles(x0!, x1!, y0!, y1!));

type Path = readonly (readonly [number, number])[];
/** Points along a path every `step` meters, starting half a step in on each straight, with the way it runs there. */
const along = (path: Path, step: number): { x: number; y: number; fx: number; fy: number }[] => path.slice(1).flatMap(([x, y], i) => {
  const [a, b] = path[i]!, length = Math.hypot(x - a, y - b), n = Math.max(1, Math.round(length / step)), fx = (x - a) / length, fy = (y - b) / length;
  return Array.from({ length: n }, (_, k) => { const d = ((k + 0.5) * length) / n; return { x: a + fx * d, y: b + fy * d, fx, fy }; });
});
/** Gold arrow heads on the floor, pointing from the doors to the seats. They are not in the building: they are there so nobody gets lost. */
const guide = (...paths: readonly Path[]): PlanPrism[] => paths.flatMap((path) => along(path, 1.7)).flatMap(({ x, y, fx, fy }) => {
  const at = (f: number, r: number): [number, number] => [x + fx * f - fy * r, y + fy * f + fx * r];
  const head = (tip: number, half: number, thick: number, z: number, color: Color): PlanPrism[] => [1, -1].map((s) => patch([at(tip, 0), at(tip - half, s * half), at(tip - half - thick, s * half), at(tip - thick, 0)], z, color));
  return [...head(0.29, 0.38, 0.32, 0.016, INK), ...head(0.21, 0.32, 0.18, 0.024, [1, 0.78, 0.24, 1])];
});
const west = (path: Path): Path => path.map(([x, y]) => [-x, y] as const);
/** The same way at both ends of the building. */
const both = (...paths: readonly Path[]): Path[] => [...paths, ...paths.map(west)];
/** Light panels in the ceiling over a path. */
const panels = (height: number, ...paths: readonly Path[]): PlanFixture[] => paths.flatMap((path) => along(path, 4.6)).map(({ x, y, fx }) => {
  const a = fx ? 0.6 : 0.3, b = fx ? 0.3 : 0.6;
  return box(x - a, x + a, y - b, y + b, height, 0.03, PANEL, "glow");
});

/** Dressing on the hall side of every outline wall: a black base, a gold band and black piers up to the ceiling. */
function dress(walls: readonly PlanWall[], rects: readonly PlanRect[], ceiling: number): PlanFixture[] {
  const filled = (x: number, y: number): boolean => rects.some((q) => x > q[0] && x < q[1] && y > q[2] && y < q[3]);
  return walls.flatMap((w) => {
    const across = w.dir === "x", stops = [...(w.openings ?? [])].sort((p, q) => p.a - q.a), out: PlanFixture[] = [];
    let from = w.from - WALL / 2;
    for (const [a, b, last] of [...stops.map((o) => [from, o.a, o.b] as [number, number, number]), [from, w.to + WALL / 2, 0] as [number, number, number]]) {
      const start = Math.max(a, from), mid = (start + b) / 2, side = (across ? filled(mid, w.at + 3) : filled(w.at + 3, mid)) ? 1 : -1;
      from = last;
      if (b - start < 3) continue;
      const strip = (p: number, q: number, y: number, h: number, deep: number, color: Color): PlanFixture => {
        const n: [number, number] = side > 0 ? [w.at + WALL / 2, w.at + WALL / 2 + deep * SCALE] : [w.at - WALL / 2 - deep * SCALE, w.at - WALL / 2];
        return { rect: across ? [p, q, ...n] : [...n, p, q], y, h, color, surface: "detail" };
      };
      out.push(strip(start, b, 0, 0.15, 0.03, INK), strip(start, b, 2.05, 0.22, 0.05, BAND));
      const n = Math.floor((b - start) / 64);
      for (let i = 0; i < n; i++) { const c = start + ((i + 0.5) * (b - start)) / n; out.push(strip(c - 3, c + 3, 0, ceiling, 0.12, INK)); }
    }
    return out;
  });
}

/** The way into the bowl under the end stands: black walls crossed by strips of light, like the players' corridor. */
const tunnelSkin = (from: number, to: number, height: number): PlanFixture[] => [1, -1].flatMap((e) => [1, -1].flatMap((s) => {
  const x = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]), y = (d0: number, d1: number): [number, number] => (s > 0 ? [T - 0.1 - d1, T - 0.1 - d0] : [-T + 0.1 + d0, -T + 0.1 + d1]);
  return [box(...x(from, to), ...y(0, 0.02), 0, height, TUNNEL_WALL), ...Array.from({ length: Math.floor((to - from) / 1.3) }, (_, i) => box(...x(from + 0.6 + i * 1.3, from + 0.66 + i * 1.3), ...y(0.03, 0.06), 0.35, height - 0.7, LED, "glow"))];
}));

/** Balcony fronts: a painted wall with a steel rail on top. */
const lobbyFronts: PlanFixture[] = [
  [HOLE.x0 - 0.1, HOLE.x1 + 0.1, HOLE.y0 - 0.1, HOLE.y0 + 0.03] as const, [HOLE.x0 - 0.1, HOLE.x0 + 0.03, HOLE.y0 + 0.03, HOLE.y1] as const, [HOLE.x1 - 0.03, HOLE.x1 + 0.1, HOLE.y0 + 0.03, HOLE.y1] as const,
].flatMap(([x0, x1, y0, y1]) => [box(x0, x1, y0, y1, -0.4, 1.35, BLUE, "solid"), box(x0 - 0.01, x1 + 0.01, y0 - 0.01, y1 + 0.01, 1.02, 0.05, STEEL)]);
/** Cream undersides of the balcony over this floor. */
const lobbySoffit = (height: number): PlanFixture[] => [
  box(-LOBBY.x, LOBBY.x, OUT + 0.1, HOLE.y0, height - 0.19, 0.03, CREAM), box(HOLE.x1, LOBBY.x, HOLE.y0, LOBBY.y, height - 0.19, 0.03, CREAM), box(-10.4, HOLE.x0, HOLE.y0, LOBBY.y, height - 0.19, 0.03, CREAM),
  ...[-6, -1, 4, 9].map((x) => box(x - 0.3, x + 0.3, 41, 41.6, height - 0.22, 0.03, [1, 0.92, 0.75, 1], "glow")),
];
const lobbySides = (height: number): PlanFixture[] => [
  box(-LOBBY.x + 0.1, -LOBBY.x + 0.12, OUT, LOBBY.y, 0, height - 0.2, GOLD),
  box(-LOBBY.x, HOLE.x0, LOBBY.y - 0.12, LOBBY.y - 0.1, 0, height - 0.2, TAN), box(HOLE.x1, LOBBY.x, LOBBY.y - 0.12, LOBBY.y - 0.1, 0, height - 0.2, TAN),
];
/** The south window wall, five panes across and three up in white frames, matching the outside. Heights from the lobby floor. */
const windows: PlanFixture[] = [
  box(HOLE.x0, HOLE.x1, LOBBY.y - 0.12, LOBBY.y - 0.1, 0, 1.8, CREAM),
  box(HOLE.x0, HOLE.x1, LOBBY.y - 0.12, LOBBY.y - 0.1, 9.4, 2.3, CREAM),
  box(-7.3, 9.3, LOBBY.y - 0.16, LOBBY.y - 0.12, 1.8, 7.6, [1, 1, 1, 1], "exteriorWindow"),
  ...[[HOLE.x0, -7.3], [9.3, HOLE.x1]].map(([a, b]) => box(a!, b!, LOBBY.y - 0.18, LOBBY.y - 0.1, 1.8, 7.6, CREAM)),
  ...Array.from({ length: 6 }, (_, i) => box(-7.3 + i * 3.32 - 0.09, -7.3 + i * 3.32 + 0.09, LOBBY.y - 0.3, LOBBY.y - 0.12, 1.8, 7.6, CREAM)),
  ...[0, 1, 2, 3].map((i) => box(-7.3, 9.3, LOBBY.y - 0.3, LOBBY.y - 0.12, 1.8 + i * 2.53 - 0.09, 0.18, CREAM)),
];
const pendants: PlanFixture[] = [[-5, 46, 3.6], [-2.5, 48.4, 4.4], [0, 45.8, 5.2], [1.5, 49.4, 3.9], [3.6, 47, 4.8], [6, 48.8, 5.6], [8.2, 46, 4.2]].flatMap(([x, y, h]) => [
  box(x! - 0.01, x! + 0.01, y! - 0.01, y! + 0.01, h! + 0.3, 11.7 - h!, INK), box(x! - 0.09, x! + 0.09, y! - 0.09, y! + 0.09, h! + 0.12, 0.2, STEEL), box(x! - 0.13, x! + 0.13, y! - 0.13, y! + 0.13, h!, 0.12, [1, 0.96, 0.85, 1], "glow"),
]);
const counter = (x0: number, x1: number, y0: number, y1: number): PlanFixture[] => [box(x0, x1, y0, y1, 0, 1, CREAM, "solid"), box(x0 - 0.05, x1 + 0.05, y0, y1 + 0.05, 1, 0.06, INK, "solid")];

/** Straight runs of stair in the three towers, one over the other. */
const wells = { northeast: rect(30, 37.5, -OUT + 0.2, -35.3), northwest: rect(-37.5, -30, -OUT + 0.2, -35.3), southeast: rect(30, 37.5, 35.3, OUT - 0.2) } as const;
const stairs: PlanStair[] = (["northeast", "northwest", "southeast"] as const).flatMap((tower) => ["1", "2", "3"].map((from): PlanStair => ({
  from, to: String(Number(from) + 1), rect: wells[tower], up: tower === "northwest" ? "left" : "right", shape: "switchback", firstLane: tower === "southeast" ? "left" : "right",
})));
for (const from of ["1", "2"]) stairs.push({
  from, to: String(Number(from) + 1), rect: rect(-14.4, -10.6, 44.6, 51.6), up: "bottom", shape: "switchback",
  openSteel: { cap: STEEL, post: STEEL, band: BLUE, apron: BLUE },
});

const walls = (rects: readonly PlanRect[], gaps: readonly OutlineGap[]): PlanWall[] => outlineWalls(rects, WALL, gaps);
/** The lobby's own wall to the hall behind the stands. */
const lobbyWall = (openings: PlanWall["openings"]): PlanWall => ({ dir: "x", at: px(OUT), from: px(-LOBBY.x), to: px(LOBBY.x), t: WALL, openings });
const doorway = (x: number, width: number) => ({ kind: "door" as const, a: px(x - width / 2), b: px(x + width / 2) });
/** Outline pieces along the lobby's north side are replaced by lobbyWall. */
const bySide = (rects: readonly PlanRect[], gaps: readonly OutlineGap[], openings: PlanWall["openings"], lobby: readonly PlanRect[]): PlanWall[] => [...walls([...rects, ...lobby], gaps), lobbyWall(openings)];

const { lower, upper, end, tunnel, pressTunnel } = BACKS;
const N = TOWER.x - 0.1;

const ground: PlanFloor = (() => {
  const halls = [
    rect(-50, 50, -OUT, -lower), rect(28, 50, -lower, -28), rect(-50, -28, -lower, -28), // north concourse and its two ends
    rect(42, end, -28, 28), rect(-end, -42, -28, 10), // east and west lobbies
    rect(-20.6, 55.8, lower, OUT), rect(28, 50, 28, lower),
    rect(33.7, 42, -T, T), rect(-42, -33.7, -T, T), // tunnels to the end stands
    rect(9, LOBBY.x, LOBBY.y, 60),
  ];
  const gaps = [
    gap("x", -lower, -N, N, "open"), gap("x", lower, -20.6, N, "open"),
    gap("y", 33.7, -T, T, "open"), gap("y", -33.7, -T, T, "open"),
    gap("y", end, -1.8, 1.8, "exit", "East doors"), gap("y", 50, -31.6, -29, "exit", "Northeast doors"),
    gap("y", 55.8, 35.6, 38, "exit", "Southeast doors"), gap("y", LOBBY.x, 57.2, 59.4, "exit", "South doors"),
  ];
  const lobby = rect(-LOBBY.x, LOBBY.x, OUT, LOBBY.y), outline = walls(halls, gaps);
  // Plank tiles everywhere but the tunnels, in pieces that do not overlap.
  const floors = [[-50, 50, -OUT, -lower], [28, 50, -lower, -28], [-50, -28, -lower, -28], [42, end, -28, 28], [-end, -42, -28, 10], [-20.6, 55.8, lower, OUT], [28, 50, 28, lower], [-LOBBY.x + 0.1, LOBBY.x - 0.1, OUT, LOBBY.y - 0.1], [9.1, LOBBY.x - 0.1, LOBBY.y, 59.9]] as const;
  const inLobby: Path = [[14.2, 58.3], [12.9, 58.3], [12.9, 46], [0, 46], [0, 37.4]];
  const ways: Path[] = [
    inLobby, [[52.8, 0], [47, 0], [34.4, 0]], [[49.6, -31], [28.8, -31], [28.8, -36.9], [0, -36.9]], [[47, -1.5], [47, -29.6]], [[47, 1.5], [47, 29.6]],
    [[55.4, 36.9], [47, 36.9], [28.8, 36.9], [-19, 36.9]], [[47, 31], [47, 35.6]], [[-1.4, -36.9], [-28.8, -36.9], [-28.8, -31], [-47, -31], [-47, 0], [-34.4, 0]],
  ];
  return {
    id: "1", y: 0, slabs: [...halls, lobby], openAbove: [lobbyHole, rect(33.7, tunnel, -T, T), rect(-tunnel, -33.7, -T, T)],
    walls: [...bySide(halls, gaps, [doorway(-11.6, 1.9), doorway(0, 3), doorway(9, 1.9)], [lobby]),
      { dir: "x", at: px(LOBBY.y), from: px(9), to: px(LOBBY.x), t: WALL, openings: [doorway(12.9, 2)] }],
    prisms: [
      ...floors.flatMap(([a, b, c, d]) => tiles(a, b, c, d)), ...guide(...ways),
    ],
    fixtures: [
      { rect: rect(BACKS.tunnel - 6.24, 33.7, -T, T), y: 0, h: 0.5, color: CHARCOAL, uphill: "left" }, { rect: rect(-33.7, -BACKS.tunnel + 6.24, -T, T), y: 0, h: 0.5, color: CHARCOAL, uphill: "right" },
      ...lobbySides(2.8), ...lobbySoffit(2.8), ...windows, ...pendants,
      ...counter(-8.4, -3.6, 40.6, 41.5), box(-8.4, -3.6, OUT + 0.12, OUT + 0.14, 0, 2.6, GOLD),
      box(12.2, 13.6, 45, 45.4, 0, 1.1, INK, "solid"),
      ...dress(outline, halls, 2.65), ...tunnelSkin(33.75, 42.1, 2.6), ...panels(2.61, ...ways.filter((w) => w !== inLobby)),
    ],
    rooms: [room("South lobby", 1, 47), room("South doors", 12.8, 56), room("South concourse", 0, 37), room("North concourse", 0, -37), room("East lobby", 47, 0),
      room("Northeast hall", 45, -33), room("Southeast hall", 45, 33), room("West lobby", -47, 0), room("Northwest hall", -45, -33), room("East tunnel", 38, 0), room("West tunnel", -38, 0)],
    lights: [point(1, 41.4), point(-6, 47), point(6, 47), point(12.9, 47), point(12, 56), point(0, 37), point(0, -37), point(47, 0), point(-47, 0)],
  };
})();

const second: PlanFloor = (() => {
  const towers = [rect(27, 39.5, -OUT, -33), rect(-39.5, -27, -OUT, -33), rect(27, 39.5, 33, OUT)];
  return {
    id: "2", y: 2.8, slabs: [...towers, ...lobbyRing], openAbove: [],
    walls: [...walls(towers, []), ...walls([rect(-LOBBY.x, LOBBY.x, OUT, LOBBY.y)], [])],
    prisms: ringTiles,
    fixtures: [
      ...dress(walls(towers, []), towers, 2.65), ...lobbyFronts, ...lobbySides(2.8), ...lobbySoffit(2.8),
      ...counter(-7, 10.4, 40.7, 41.4), box(-7, 10.4, OUT + 0.12, OUT + 0.14, 0, 2.6, INK),
    ],
    rooms: [room("Lobby balcony", 5, 42.4), room("Northeast stairs", 28.4, -34.4), room("Northwest stairs", -28.4, -34.4), room("Southeast stairs", 28.4, 34.4)],
    lights: [point(-6, 42.4), point(3, 42.4), point(12.9, 47), point(28.4, -34.4), point(-28.4, -34.4), point(28.4, 34.4)],
  };
})();

const third: PlanFloor = (() => {
  const halls = [rect(-39.5, 39.5, -OUT, -upper), rect(27, 39.5, -upper, -33), rect(-39.5, -27, -upper, -33), rect(-20.6, 39.5, upper, OUT), rect(27, 39.5, 33, upper)];
  const gaps = [gap("x", -upper, -N, N, "open"), gap("x", upper, -20.6, N, "open")];
  const ways: Path[] = [...both([[28.8, -34.2], [28.8, -38.2], [0.8, -38.2]]), [[28.8, 34.2], [28.8, 38.2], [-19, 38.2]]];
  return {
    id: "3", y: LEVELS.second - LEVELS.concourse, slabs: [...halls, ...lobbyRing], canopy: [lobbyHole],
    walls: bySide(halls, gaps, [doorway(-5.9, 2.2), doorway(0, 2.2), doorway(5.9, 2.2)], [rect(-LOBBY.x, LOBBY.x, OUT, LOBBY.y)]),
    prisms: [...ringTiles, ...guide(...ways, [[0, 41.8], [0, 38.8]])],
    fixtures: [
      ...dress(walls(halls, gaps), halls, 3.4), ...lobbyFronts, ...lobbySides(6.2), ...panels(3.36, ...ways.map((w) => w.slice(1))),
      // The storey is as tall as a tier of seats, so a lower ceiling hangs in the halls, closed off where the stair halls start.
      ...[[-27, 27, -OUT + 0.1, -upper], [-20.5, 27, upper, OUT - 0.1]].map(([a, b, c, d]) => box(a!, b!, c!, d!, 3.4, 0.05, CEILING)),
      ...[[-27.1, -27, -OUT + 0.1, -upper], [27, 27.1, -OUT + 0.1, -upper], [27, 27.1, upper, OUT - 0.1]].map(([a, b, c, d]) => box(a!, b!, c!, d!, 3.4, 2.78, HALL)),
    ],
    rooms: [room("Upper lobby", 5, 42.4), room("Second tier south", 0, 38.2), room("Second tier north", 0, -38.2), room("Northeast stairs", 28.4, -35), room("Northwest stairs", -28.4, -35), room("Southeast stairs", 28.4, 35)],
    lights: [point(-6, 42.4), point(3, 42.4), point(12.9, 47), point(0, 38.2), point(0, -38.2), point(28.4, -35), point(-28.4, -35), point(28.4, 35)],
  };
})();

const press: PlanFloor = (() => {
  const walk = [TOWER.x + 0.25, TOWER.x + 2.35] as const, inner = -(TOWER.y + GALLERY_DOOR.from - 0.3);
  const halls = [
    rect(-55.8, 55.8, -OUT, -upper), rect(27, 55.8, -upper, -33), rect(-55.8, -27, -upper, -33),
    rect(walk[0], walk[1], -upper, inner), rect(-walk[1], -walk[0], -upper, inner), // out to the press gallery
    rect(end, 55.8, -33, 33), rect(-55.8, -end, -33, 4), // behind the end balconies
    rect(-20.6, 55.8, upper, OUT), rect(27, 55.8, 33, upper),
    rect(pressTunnel, end, -T, T), rect(-end, -pressTunnel, -T, T),
  ];
  const door: [number, number] = [-(TOWER.y + GALLERY_DOOR.to), -(TOWER.y + GALLERY_DOOR.from)];
  const gaps = [
    gap("x", -upper, -N, N, "open"), gap("x", upper, -20.6, N, "open"),
    gap("y", walk[0], ...door, "open"), gap("y", -walk[0], ...door, "open"), gap("y", pressTunnel, -T, T, "open"), gap("y", -pressTunnel, -T, T, "open"),
  ];
  const ways: Path[] = [
    ...both([[28.8, -34.1], [28.8, -38.2], [0.8, -38.2]], [[21.9, -37.4], [21.9, -22.6]], [[30.2, -34.1], [54.5, -34.1], [54.5, 0], [45.8, 0]]),
    [[28.8, 34.1], [28.8, 38.2], [-19, 38.2]], [[30.2, 34.1], [54.5, 34.1], [54.5, 1.6]],
  ];
  return {
    id: "4", y: LEVELS.press - LEVELS.concourse, slabs: halls, openAbove: [rect(pressTunnel, end, -T, T), rect(-end, -pressTunnel, -T, T)],
    walls: walls(halls, gaps),
    prisms: guide(...ways),
    fixtures: [
      ...dress(walls(halls, gaps), halls, 2.85), ...tunnelSkin(pressTunnel + 0.05, end + 0.1, 2.6), ...panels(2.81, ...ways),
    ],
    rooms: [room("Third tier north", 0, -38.2), room("Third tier south", 0, 38.2), room("Press gallery walk, east", 21.9, -30), room("Press gallery walk, west", -21.9, -30),
      room("East balcony", 54.5, 0), room("West balcony", -54.5, 0), room("Northeast stairs", 28.4, -34.4), room("Northwest stairs", -28.4, -34.4), room("Southeast stairs", 28.4, 34.4)],
    lights: [point(0, -38.2), point(0, 38.2), point(21.9, -30), point(-21.9, -30), point(54.5, 0), point(-54.5, 0), point(28.4, -34.4), point(-28.4, -34.4), point(28.4, 34.4)],
  };
})();

export const MEMORIAL_INTERIOR: InteriorPlan = {
  slug: "memorialGym",
  buildingId: "way/544597209",
  landmark: "Memorial Gymnasium",
  grid: 60.7,
  elevation: ELEVATION,
  storey: 3,
  frame: { px: [ORIGIN, ORIGIN], uw: MEMORIAL_ARENA.centre, pxPerM: SCALE, top: "-w" },
  finish: { floor: TAN, ceiling: CEILING, wall: HALL, door: OAK, stair: TREAD, rail: RAIL },
  lightColor: [1, 0.95, 0.86],
  lightRange: 34,
  floors: [ground, second, third, press],
  stairs,
  arena: MEMORIAL_ARENA,
};
