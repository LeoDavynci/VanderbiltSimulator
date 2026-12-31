// The student rooms of Sutherland House, floors 2 to 5: doubles along the corridor, doubles at its ends and the triples in the four corners.
// Walls, closets, doors and windows are traced from the Ready drawings (20 px per meter). Finishes, beds and desks follow the housing office's
// virtual tours of a double and a triple. The triple in the tour has the plan of these corner rooms, with the beds in the same three places.
// Each of the three plans is drawn once and mirrored into place.
import type { FinishArea } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type { PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanRect, PlanRoom, PlanWall, Side } from "../interiorPlan";
import { HALL_EXTRA } from "./sutherlandFrame";
import { FINISH } from "./sutherlandStairs";

type Color = PlanFixture["color"];
type Span = readonly [number, number];
const OAK: Color = [0.52, 0.3, 0.14, 1], VINYL: Color = [0.72, 0.47, 0.27, 1], DESK: Color = [0.4, 0.13, 0.07, 1], FRAME: Color = [0.13, 0.13, 0.17, 1];
const MATTRESS: Color = [0.06, 0.13, 0.31, 1], WHITE: Color = [0.9, 0.9, 0.87, 1], CREAM: Color = [0.72, 0.68, 0.56, 1], GRILLE: Color = [0.5, 0.49, 0.45, 1], BLUE_BIN: Color = [0.05, 0.12, 0.5, 1], WIRE: Color = [0.93, 0.93, 0.92, 1];
/** Heights in meters: the painted ceiling, and the tile ceiling between the door and the closets. */
const CEILING = 2.95, ENTRY = 2.45;
/** Inside and outside walls, pixels. */
const T = 2.5, OUTER = 8;
/** Loft beds: mattress height in meters, length and width in pixels. */
const DECK = 1.45, WIDE = 19.4;
export const LONG = 41.2;
const BEDDING: readonly Color[] = [[0.14, 0.17, 0.2, 1], [0.62, 0.5, 0.26, 1], [0.5, 0.55, 0.6, 1], [0.32, 0.12, 0.16, 1], [0.24, 0.36, 0.3, 1], [0.7, 0.66, 0.6, 1], [0.2, 0.32, 0.46, 1]];
const RUGS: readonly Color[] = [[0.2, 0.22, 0.26, 1], [0.5, 0.46, 0.38, 1], [0.34, 0.15, 0.14, 1], [0.18, 0.3, 0.32, 1]];
const POSTERS: readonly Color[] = [[0.68, 0.55, 0.24, 1], [0.24, 0.4, 0.5, 1], [0.55, 0.22, 0.18, 1], [0.3, 0.42, 0.3, 1], [0.62, 0.58, 0.68, 1]];

export interface StudentRooms { walls: PlanWall[]; areas: FinishArea[]; fixtures: PlanFixture[]; beams: PlanBeam[]; furniture: PlanFurniture[]; rooms: PlanRoom[] }

/** How a drawn plan lies on the floor: where its origin goes, and the way its own right and down point. `scale`: plan units a pixel here is, for a
 * plan that is not 20 px per meter. `turned`: its right runs down the plan and its down across it, for rooms along an upright hall. */
export interface Place { x: number; y: number; right: 1 | -1; down: 1 | -1; scale?: number; turned?: true }
const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };
const TURNED: Record<Side, Side> = { top: "left", bottom: "right", left: "top", right: "bottom" };
const TURNS: Record<Side, number> = { top: 0, right: 90, bottom: 180, left: 270 };

type RoomOpening = { span: Span } & Pick<PlanOpening, "kind" | "hinge" | "into" | "sign">;
/** Collects one room, drawn in its own pixels. `seed` picks its bedding, rug and posters. */
export class Room {
  readonly out: StudentRooms = { walls: [], areas: [], fixtures: [], beams: [], furniture: [], rooms: [] };
  constructor(private readonly place: Place, private readonly seed: number) {}

  private at([a, b]: PlanPoint): PlanPoint {
    const { x, y, right, down, scale = 1, turned } = this.place, across = right * a * scale, along = down * b * scale;
    return turned ? [x + along, y + across] : [x + across, y + along];
  }
  private side(s: Side): Side {
    const way = (s === "left" || s === "right" ? this.place.right : this.place.down) < 0 ? OPPOSITE[s] : s;
    return this.place.turned ? TURNED[way] : way;
  }
  /** A room door in the room's own directions: the end it hangs from is the low or the high one of its span. */
  door(dir: "x" | "y", span: Span, hinge: "low" | "high", into: Side, sign?: string): RoomOpening {
    return { kind: "door", span, hinge: (hinge === "low") === ((dir === "x" ? this.place.right : this.place.down) > 0) ? "a" : "b", into: this.side(into), ...(sign ? { sign: { text: sign, on: this.side(OPPOSITE[into]) } } : {}) };
  }
  rect(a: Span, b: Span): PlanRect {
    const p = this.at([a[0], b[0]]), q = this.at([a[1], b[1]]);
    return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])];
  }
  pick<V>(from: readonly V[], n = 0): V { return from[(this.seed * 3 + n * 3) % from.length]!; }

  /** A wall filling a rectangle, along its long side. */
  wall(dir: "x" | "y", a: Span, b: Span, ...openings: RoomOpening[]): void {
    const { x, y, right, down, scale = 1, turned } = this.place;
    const [x0, x1, y0, y1] = this.rect(a, b), level = (dir === "x") !== !!turned, origin = level ? x : y, way = (dir === "x" ? right : down) * scale;
    this.out.walls.push({
      dir: level ? "x" : "y", at: level ? (y0 + y1) / 2 : (x0 + x1) / 2, t: level ? y1 - y0 : x1 - x0, from: level ? x0 : y0, to: level ? x1 : y1,
      openings: openings.map(({ span, ...as }) => { const ends = span.map((v) => origin + way * v).sort((p, q) => p - q); return { ...as, a: ends[0]!, b: ends[1]! }; }).sort((p, q) => p.a - q.a),
    });
  }
  box(a: Span, b: Span, y: number, h: number, color: Color, surface?: PlanFixture["surface"]): void { this.out.fixtures.push({ rect: this.rect(a, b), y, h, color, ...(surface ? { surface } : {}) }); }
  beam(from: readonly [number, number, number], to: readonly [number, number, number], size: readonly [number, number], color: Color): void {
    this.out.beams.push({ from: [...this.at([from[0], from[1]]), from[2]], to: [...this.at([to[0], to[1]]), to[2]], size, color });
  }
  put(piece: Omit<PlanFurniture, "at" | "turn">, at: PlanPoint, faces: Side): void { this.out.furniture.push({ ...piece, at: this.at(at), turn: TURNS[this.side(faces)] } as PlanFurniture); }
  name(name: string, at: PlanPoint): void { this.out.rooms.push({ name, at: this.at(at) }); }

  /** Floor, walls and ceiling of part of the room. */
  finish(a: Span, b: Span, entry: boolean): void {
    this.out.areas.push({
      rect: this.rect(a, b), floor: { kind: "wood", color: VINYL }, wall: false /* bare, in the plan's wall color: paint would double the triangles */, base: { color: OAK, height: 0.12 }, bands: [],
      ceiling: entry ? { kind: "tile", height: ENTRY } : { kind: "plain", height: CEILING },
    });
  }
  /** The step up from the low ceiling at the door, with the air grille in it. `b` is where the high ceiling starts, `out` the way there. */
  soffit(a: Span, b: number, out: 1 | -1): void {
    const face = (depth: number): Span => (out > 0 ? [b - 1, b + depth] : [b - depth, b + 1]), middle = (a[0] + a[1]) / 2;
    this.box(a, face(0), ENTRY, CEILING - ENTRY, FINISH.wall);
    this.box([middle - 9, middle + 9], face(0.4), ENTRY + 0.14, 0.22, GRILLE);
  }
  /** Wire shelves in a closet. */
  shelves(a: Span, b: Span): void {
    for (const y of [1, 1.85]) this.box(a, b, y, 0.025, WIRE);
  }
  /** White blinds, down over the upper part of a window. `along` is its span on the wall, `face` the inside of that wall, `room` the way into the room. */
  blinds(wall: "a" | "b", along: Span, face: number, room: 1 | -1, low: number, [sill, head]: Span = [0.84, 2.44]): void {
    const flat = (depth: number, from: number, to: number, color: Color, inset = 0): void => {
      const across: Span = room > 0 ? [face, face + depth] : [face - depth, face], span: Span = [along[0] + inset, along[1] - inset];
      this.box(wall === "a" ? span : across, wall === "a" ? across : span, from, to - from, color);
    };
    flat(0.5, low, head, WHITE);
    for (let y = low + 0.09; y < 2.3; y += 0.3) flat(0.65, y, y + 0.014, CREAM, 0.4);
    flat(1.3, sill, sill + 0.06, OAK, -0.8);
  }
  poster(wall: "a" | "b", along: number, face: number, room: 1 | -1, n: number): void {
    const half = 4 + (n % 2) * 1.5, across: Span = room > 0 ? [face, face + 0.3] : [face - 0.3, face], span: Span = [along - half, along + half];
    this.box(wall === "a" ? span : across, wall === "a" ? across : span, 1.82, 0.62, this.pick(POSTERS, n));
  }

  /** A loft bed with its long side on a wall, and a chest, a desk and a chair below. `start` is its low end along the wall, `wall` the face of the wall,
   * `faces` the way out from it. The ladder leans on the end toward `ladder`, or on the open side near that end. */
  loft(start: number, wall: number, faces: Side, ladder: "low" | "high", lean: "end" | "side", n: number): void {
    const level = faces === "top" || faces === "bottom", out = faces === "bottom" || faces === "right" ? 1 : -1;
    // Along the bed from the end away from the ladder, and out from the wall.
    const along = (l: number): number => start + (ladder === "high" ? l : LONG - l), point = (l: number, d: number): PlanPoint => (level ? [along(l), wall + out * d] : [wall + out * d, along(l)]);
    const block = (l: Span, d: Span, y: number, h: number, color: Color, surface?: PlanFixture["surface"]): void => { const p = point(l[0], d[0]), q = point(l[1], d[1]); this.box([p[0], q[0]], [p[1], q[1]], y, h, color, surface); };
    const bar = (from: readonly [number, number, number], to: readonly [number, number, number], size: number): void => this.beam([...point(from[0], from[1]), from[2]], [...point(to[0], to[1]), to[2]], [size, size], FRAME);
    this.put({ kind: "bed", size: [WIDE / 20, LONG / 20, DECK], color: MATTRESS, trim: FRAME }, point(LONG / 2, WIDE / 2 + 0.4), level ? "right" : "bottom");
    // Bedding: a blanket turned back from the pillow.
    block([1.6, 9], [3.6, WIDE - 2.8], DECK + 0.19, 0.1, WHITE); block([11, LONG - 1.4], [0.6, WIDE - 0.2], DECK + 0.17, 0.045, this.pick(BEDDING, n)); block([11, LONG - 1.4], [WIDE - 0.3, WIDE + 0.3], DECK - 0.02, 0.23, this.pick(BEDDING, n));
    // The rail that keeps people in.
    const edge = WIDE - 0.4;
    bar([13, edge, DECK - 0.05], [13, edge, DECK + 0.44], 0.035); bar([26, edge, DECK - 0.05], [26, edge, DECK + 0.44], 0.035); bar([13, edge, DECK + 0.44], [26, edge, DECK + 0.44], 0.035);
    const rung = (t: number): [number, number] => (lean === "end" ? [LONG + 7 * (1 - t), 0] : [LONG - 9, WIDE + 6.5 * (1 - t)]);
    const step = (t: number, hand: 0 | 1): [number, number, number] => { const [l, d] = rung(t); return lean === "end" ? [l, 5 + hand * 8, t * DECK] : [l + hand * 7 - 1, d, t * DECK]; };
    for (const hand of [0, 1] as const) bar(step(0, hand), step(1, hand), 0.045);
    for (const t of [0.3, 0.65]) bar(step(t, 0), step(t, 1), 0.03);
    // Below: chest, desk with its own drawers, chair.
    this.put({ kind: "drawers", size: [0.82, 0.56, 0.76], color: DESK }, point(30.6, 6.6), faces); this.put({ kind: "drawers", size: [0.42, 0.56, 0.73], count: 1, color: DESK }, point(6, 6.6), faces);
    block([1.6, 22.2], [0.8, 12.6], 0.73, 0.03, DESK, "solid"); this.put({ kind: "chair", color: CREAM, trim: FRAME }, point(16.2, 18.5), OPPOSITE[faces]);
  }
  bins(at: PlanPoint, next: PlanPoint): void { this.put({ kind: "bin", color: WHITE }, at, "top"); this.put({ kind: "bin", color: BLUE_BIN }, next, "top"); }
  rug(a: Span, b: Span): void { this.box(a, b, 0.008, 0.012, this.pick(RUGS)); this.box([a[0] + 1.6, a[1] - 1.6], [b[0] + 1.6, b[1] - 1.6], 0.008, 0.015, this.pick(RUGS, 1)); }
}

/** The door of a private bathroom, in the side wall by the room's door or the one by its closets. */
interface Bath { on: "door" | "closets"; span: Span; into: Side }
/** A double along the corridor. Right runs from the door's side wall to the closets, down from the corridor's wall to the window. */
function corridorDouble(room: Room, name: string, depth: number, window: Span, bath?: Bath): void {
  const wide = 64.5, jog = 50.1, low = 32, hall = HALL_EXTRA - 14.7;
  const door = (on: Bath["on"]) => (bath?.on === on ? [{ kind: "door", hinge: "a", into: bath.into, span: bath.span } as const] : []);
  room.wall("y", [-T, 0], [-T, depth + 2], ...door("door")); room.wall("y", [wide, wide + T], [hall - 1.3, depth + 2], ...door("closets"));
  room.wall("x", [-T, wide + T], [depth, depth + OUTER], { kind: "exteriorWindow", span: window });
  // The closet behind the corridor's wall, and the one beside the way in.
  room.wall("x", [26.4, wide + T], [-T, 0], { kind: "door", span: [30.4, 48.6] }); room.wall("y", [jog, jog + T], [-1, low], { kind: "door", span: [5, 24.5] }); room.wall("x", [jog, wide + 1], [low - T, low]);
  room.finish([28.9, wide], [hall, 0], true); room.finish([0, wide], [-1.4, low - 1.2], true); room.finish([0, wide], [low - 1.2, depth], false);
  room.soffit([0, jog], low, 1); room.shelves([28.9, wide], [hall, hall + 5.5]); room.shelves([wide - 7, wide], [0, low - T]);
  room.box([jog / 2 - 2, jog / 2 + 2], [low / 2 - 2, low / 2 + 2], ENTRY - 0.012, 0.01, [1, 0.97, 0.88, 1], "glow");
  room.blinds("a", window, depth, -1, 1.35);
  room.loft(depth - LONG - 1, 0, "right", "low", "end", 0); room.loft(bath?.on === "closets" ? low + 7 /* clear of the bathroom door */ : low + 11, wide, "left", "low", "end", 1);
  room.poster("b", low + 26, wide, -1, 0); room.poster("b", bath ? low + 26 : low + 12, 0, 1, 1); room.bins([wide - 4, -6.2], [wide - 12, -6.2]); room.rug([24, 40], [low + 14, low + 44]);
  room.name(name, [12, low + 6]);
}

/** A double at the end of the corridor, drawn as in the top right corner of the plan. */
function endDouble(room: Room, name: string): void {
  const left = 891.7, right = 974.7, top = 95.4, low = 171.8, back = 186.3;
  room.wall("x", [889.1, right + OUTER], [top - T, top]); room.wall("y", [right, right + OUTER], [top - T, back + 2], { kind: "exteriorWindow", span: [118.7, 143.1] });
  room.wall("x", [916.7, right + 1], [low, low + T], { kind: "door", span: [922, 943] }, { kind: "door", span: [950.8, 971.8] });
  for (const x of [916.7, 945.7]) room.wall("y", [x, x + T], [low, back + 1]);
  room.finish([left - 1.2, right], [low, back], true); room.finish([left, right], [top, low], false);
  room.soffit([left, 916.7], low, -1); room.shelves([919.2, 945.7], [back - 7, back]); room.shelves([948.2, right], [back - 7, back]);
  room.box([920, 944], [114, 126], CEILING - 0.03, 0.028, [1, 0.97, 0.88, 1], "glow");
  room.blinds("b", [118.7, 143.1], right, -1, 1.35);
  room.loft(right - LONG - 1, top, "bottom", "low", "end", 0); room.loft(top + 1, left, "right", "high", "end", 1);
  room.poster("a", 922, top, 1, 0); room.poster("a", 960, low, -1, 1); room.bins([970, back - 4], [962, back - 4]); room.rug([924, 956], [128, 146]);
  room.name(name, [932, 158]);
}

/** A triple, drawn as in the top right corner: a wide room with windows on two sides, behind an entry with three closets. */
function cornerTriple(room: Room, name: string): void {
  const left = 838.9, right = 962.4, top = 27.1, low = 92.9, inner = 857.1, hall = 889.1, door = 150.8, open = (span: Span) => ({ kind: "door", span }) as const;
  const across = [[871.6, 883.8], [889.9, 914.3], [920.4, 932.6]] as const, beside = [41.5, 53.7] as const;
  room.wall("x", [left - OUTER, right + OUTER], [top - OUTER, top], ...across.map((span) => ({ kind: "exteriorWindow", span }) as const));
  room.wall("y", [right, right + OUTER], [top - OUTER, low + 1], { kind: "exteriorWindow", span: beside }); room.wall("y", [left - OUTER, left], [top - OUTER, 80]);
  // Closets, from the big room to the door.
  room.wall("x", [left - 1, 860.1], [73.1, 75.6]); room.wall("y", [857.6, 860.1], [73.1, 101.5], open([79.4, 95.9])); room.wall("x", [841, 860.1], [99, 101.5]);
  room.wall("y", [854.6, inner], [100, door + 1], open([104.4, 122]), open([129.8, 148])); room.wall("x", [841, inner], [124.9, 127.4]); room.wall("x", [838, 851.5], [door, door + T]);
  room.wall("y", [839.8, 842.3], [75, 85]); room.wall("y", [hall, hall + T], [low, door + T]);
  room.finish([842.3, hall], [low, door + 1.2], true); room.finish([left, right], [top - OUTER /* the piers between the windows take the finish they stand in */, low], false); room.finish([left, 859.5], [74.4, 100], true);
  room.soffit([inner, hall], low, -1); room.box([859.5, 860.4], [73.1, low], CEILING - 0.02, 0.02, FINISH.wall);
  room.shelves([842.3, 850], [75.6, 99]); room.shelves([842.3, 849], [101.5, 124.9]); room.shelves([842.3, 849], [127.4, door]);
  room.box([871, 875], [118, 122], ENTRY - 0.012, 0.01, [1, 0.97, 0.88, 1], "glow");
  for (const span of across) room.blinds("a", span, top, 1, 1.25);
  room.blinds("b", beside, right, -1, 1.25);
  room.loft(top + 2, left, "right", "high", "side", 0); room.loft(right - LONG - 1, top, "bottom", "low", "end", 1); room.loft(right - LONG - 1, low, "top", "low", "end", 2);
  room.poster("a", 905, low, -1, 0); room.poster("b", 68, right, -1, 1); room.poster("b", 112, hall, -1, 2); room.bins([896, low - 4], [903.5, low - 4]); room.rug([880, 908], [50, 72]);
  room.name(name, [873, 104]);
}

// The rooms, by the number they have on floors 3 to 5 and on floor 2 where that differs.
type Named = readonly [room: string, second?: string];
/** Side wall beside the door and the one with the closets, the depth to the window, and the window. The first eight are north of the corridor. */
const ALONG: readonly (readonly [...Named, door: number, closets: number, depth: number, window: Span])[] = [
  ["22", "22", 236.3, 171.8, 111, [21, 45.4]], ["20", "20", 238.9, 303.4, 111, [17, 41.4]], ["18", "18", 370.4, 305.9, 123.1, [10.9, 35.3]],
  ["10", "08", 641.2, 705.7, 123.1, [10.9, 35.3]], ["08", "", 772.8, 708.3, 111, [17, 41.4]], ["06", "06", 775.3, 839.8, 111, [21.1, 45.5]],
  ["23", "21", 236.3, 171.8, 111, [21, 45.4]], ["21", "19", 238.9, 303.4, 111, [17, 41.4]], ["19", "17", 370.4, 305.9, 123.1, [10.9, 34.2]], ["15", "14", 504.6, 440, 123.1, [1, 22.1]],
  ["14", "13", 507.1, 571.6, 123.1, [1, 22.1]], ["09", "09", 641.2, 705.7, 123.1, [10.9, 35.3]], ["07", "07", 772.8, 708.3, 111, [17, 41.4]], ["05", "05", 775.3, 839.8, 111, [21.1, 45.5]],
];
const NORTH = 6;
/** On floor 2 rooms 206 and 208 have a bathroom of their own, built in sutherlandBaths.ts. */
const BATHS: Readonly<Record<string, Bath>> = { "206": { on: "door", span: [30.2, 50.6], into: "left" }, "208": { on: "closets", span: [81, 101.4], into: "right" } };
/** Middles the four corners are mirrored about, doubled. */
export const MIRROR = { x: 1011.6, y: 453 } as const;
const CORNERS: readonly (readonly [right: 1 | -1, down: 1 | -1, double: Named, triple: Named])[] = [
  [1, 1, ["02"], ["04"]], [-1, 1, ["26"], ["24"]], [1, -1, ["01"], ["03"]], [-1, -1, ["27", "25"], ["25", "23"]],
];

export function studentRooms(floor: "2" | "3" | "4" | "5"): StudentRooms {
  const all: StudentRooms[] = [], number = ([room, second]: Named): string => (floor === "2" ? second ?? room : room);
  const add = (named: Named, place: Place, build: (room: Room, name: string) => void): void => {
    if (!number(named)) return;
    const room = new Room(place, Number(floor) * 31 + all.length);
    build(room, `room ${floor}${number(named)}`); all.push(room.out);
  };
  ALONG.forEach(([room, second, door, closets, depth, window], i) => add([room, second], { x: door, y: i < NORTH ? 190.9 : 262, right: closets > door ? 1 : -1, down: i < NORTH ? -1 : 1 },
    (r, name) => corridorDouble(r, name, depth, window, floor === "2" ? BATHS[`2${second ?? room}`] : undefined)));
  for (const [right, down, double, triple] of CORNERS) {
    const place: Place = { x: right > 0 ? 0 : MIRROR.x, y: down > 0 ? 0 : MIRROR.y, right, down };
    add(double, place, endDouble); add(triple, place, cornerTriple);
  }
  const rooms = joinRooms(all);
  return { ...rooms, walls: once(rooms.walls) };
}

export function joinRooms(all: readonly StudentRooms[]): StudentRooms {
  const joined = <K extends keyof StudentRooms>(k: K): StudentRooms[K] => all.flatMap((r) => r[k] as unknown[]) as StudentRooms[K];
  return { walls: joined("walls"), areas: joined("areas"), fixtures: joined("fixtures"), beams: joined("beams"), furniture: joined("furniture"), rooms: joined("rooms") };
}

/** Neighbors both bring the wall between them: keep one, as long as the longer. `px` is a pixel of the drawing in the plan's units. */
export function once(walls: readonly PlanWall[], px = 1): PlanWall[] {
  const kept: PlanWall[] = [];
  for (const w of walls) {
    const i = kept.findIndex((k) => k.dir === w.dir && Math.abs(k.at - w.at) < px && Math.abs((k.t ?? 0) - (w.t ?? 0)) < px && Math.min(k.to, w.to) - Math.max(k.from, w.from) > 10 * px);
    if (i < 0) kept.push(w);
    else kept[i] = { ...kept[i]!, from: Math.min(kept[i]!.from, w.from), to: Math.max(kept[i]!.to, w.to), openings: [...(kept[i]!.openings ?? []), ...(w.openings ?? [])].sort((a, b) => a.a - b.a) };
  }
  return kept;
}
