import { gridPoint } from "../grid";
import { dirOf, toUw, type InteriorPlan, type PlanFloor, type PlanFixture, type PlanRoom, type PlanOpening, type PlanWall } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";
import { ebiRange, EBI_RESIDENCE as halls } from "./ebi";
import { bathroom as bath, bedroom } from "./ebiUnits";
import { joinRooms, Room, type StudentRooms } from "./sutherlandRooms";

// The units that load on their own: apartments and restrooms with a door to the outside or to the public rooms, and the lower level. All others stand
// behind their doors in the residence (ebiUnits.ts).
const units = new Map([["1114", "ADG"], ["1120", "CF"], ["1124", "A"], ["1007", "lav"], ["1009", "lav"], ["1008", "wc"], ["1121", "wc"], ["1015E", "wc"], ["1000S1", "lower"]]);

export const EBI_UNIT_DOORS = halls.floors.flatMap(floor => floor.walls.flatMap(wall =>
  (wall.openings ?? []).flatMap(({ sign, kind, a, b }) => {
    if (kind !== "shut" || !sign || !units.has(sign.text)) return [];
    const mid = (a + b) / 2;
    const [x, z] = gridPoint(halls.grid, ...toUw(halls.frame, wall.dir === "x" ? [mid, wall.at] : [wall.at, mid]));
    const [nx, nz] = gridPoint(halls.grid, ...dirOf(halls.frame, sign.on));
    return [{ building: halls.buildingId, name: sign.text === "1000S1" ? "Lower level restrooms" : "Enter " + sign.text, code: sign.text,
      x, z, y: halls.elevation + floor.y, nx, nz, width: b - a, height: 2.1 }];
  })));

/** Rooms with a door of their own to the outside, by the name of that door. */
export const EBI_OUTSIDE_UNITS = { "EBI apartment 1114": "1114", "EBI apartment 1120": "1120", "EBI office restroom": "1015E" } as const;
const outdoors: readonly string[] = Object.values(EBI_OUTSIDE_UNITS), publicHalls: readonly string[] = ["1007", "1008", "1009", "1121", "1124"];

// Shut leaves in the dining cross hall and the library hall, in the public plan grid.
export function ebiPublicDoors(elevation: number) {
  return ([
    ["1007", -62.952, -50.34, 0, -1],
    ["1008", -61.086, -53.42, 0, 1],
    ["1009", -59.527, -53.42, 0, 1],
    ["1121", -24.04, -67.3, 1, 0],
    ["1124", -17.45, -68.8, -1, 0],
  ] as const).map(([code, u, w, du, dw]) => {
    const [x, z] = gridPoint(halls.grid, u, w), [nx, nz] = gridPoint(halls.grid, du, dw);
    return { building: halls.buildingId, name: (code === "1124" ? "Enter " : "Restroom ") + code, code, x, z, y: elevation, nx, nz, width: 1, height: 2.1 };
  });
}

const walnut = [0.35, 0.17, 0.11, 1] as const;
const mint = [0.64, 0.8, 0.77, 1] as const;
const pane = (at: number): PlanOpening => ({ kind: "window", a: at - 0.45, b: at + 0.45 });

/** Pixels of the shared room kit to the meter, and the size of a bedroom and a bathroom in them. */
const PX = 20, BED = { wide: 70, deep: 96 }, BATH = 56;

// Partitions and sizes are estimates. The rooms and their furniture are those of the residence.
function floor(code: string, type: string): PlanFloor {
  const lower = type === "lower", lav = type === "lav", wc = type === "wc", suite = !lower && !lav && !wc;
  const back = outdoors.includes(code) ? "Outside" : publicHalls.includes(code) ? "Public hall" : "Residence hall";
  const exit = (at: number): PlanOpening => ({ kind: "exit", a: at - 0.48, b: at + 0.48, name: back });
  const width = lower ? 4 : lav ? 5 : wc ? 3 : BED.wide / PX, depth = wc ? 3.3 : BED.deep / PX;
  const extras: Record<string, string[]> = { "1114": ["1114E", "1114H", "1114M"], "1120": ["1120G", "1120H"] };
  const annex = extras[code] ?? [];
  const labels = lower ? ["0005", "0006", "0018H", "0022", "0023"] : suite ? [...type].map((letter) => code + letter) : [code];
  const span = width * labels.length, end = suite || lower ? 1.9 : 0;
  const walls: PlanWall[] = [], rooms: PlanRoom[] = [], furniture: PlanFurniture[] = [], fixtures: PlanFixture[] = [], parts: StudentRooms[] = [];
  const areas: NonNullable<PlanFloor["areas"]>[number][] = [];
  const x = (at: number, from: number, to: number, openings?: PlanOpening[]) => walls.push({ dir: "x", at, from, to, t: 0.13, openings });
  const y = (at: number, from: number, to: number, openings?: PlanOpening[]) => walls.push({ dir: "y", at, from, to, t: 0.13, openings });
  const slabs: [number, number, number, number][] = [[0, span, -depth, end]];
  /** A room of the shared kit, its door side at `near` and its start at `left`. */
  const kit = (left: number, near: number, down: 1 | -1, draw: (room: Room) => void): void => {
    const room = new Room({ x: left, y: near, right: 1, down, scale: 1 / PX }, Number(code.slice(0, 4)) + parts.length);
    draw(room); parts.push(room.out);
  };
  if (lower) x(end, 0, span);
  y(0, -depth, end, suite || lower ? [exit(0.95)] : []);
  y(span, -depth, annex.length ? 0 : end);
  for (const [i, name] of labels.entries()) {
    const left = width * i, right = left + width, mid = left + width / 2;
    if (i) y(left, -depth, 0);
    if (!suite) x(-depth, left, right);
    x(0, left, right, [suite || lower ? { kind: "door", a: left + 0.3, b: left + 1.25, into: "top", hinge: "a", sign: { text: name, on: "bottom" } } : exit(mid)]);
    if (suite) kit(left, 0, -1, (room) => bedroom(room, name, [0, BED.wide], [0, BED.deep], ["right"]));
    else if (wc || (lower && i > 1)) kit(left, 0, -1, (room) => bath(room, name, [0, width * PX], [0, depth * PX], false));
    else {
      rooms.push({ name: name + " bath", at: [mid, -depth / 2] });
      furniture.push({ kind: "stalls", at: [left + 1.5, -depth + 0.94], turn: 180, count: 2, size: [2.7, 1.7] },
        { kind: "sinkCounter", at: [right - 0.43, -2.1], turn: -90, count: 2 }, { kind: "mirror", at: [right - 0.08, -2.1], turn: -90, size: [1.3] }, { kind: "towels", at: [right - 0.12, -0.8], turn: -90 });
      for (const u of [0.825, 2.175]) furniture.push({ kind: "toilet", at: [left + u, -depth + 0.53], turn: 180 });
      if (name.endsWith("6") || name === "1009") furniture.push({ kind: "urinal", at: [left + 0.32, -1.9], turn: 90 });
    }
  }
  if (suite) {
    const right = Math.max(span, 7), divider = right - BATH / PX;
    const primary = code + ({ "1114": "C", "1120": "D", "1124": "B" } as Record<string, string>)[code]!;
    slabs.push([0, right, end, 6.4]);
    y(0, end, 6.4);
    if (right > span) x(end, span, divider);
    y(divider, end, 6.4, right > span ? [{ kind: "door", a: 2.4, b: 3.4, into: "right", hinge: "a", sign: { text: primary, on: "left" } }] : []);
    x(6.4, 0, divider, [pane(1), pane(2.25), pane(3.5)]);
    rooms.push({ name: code + " lounge", at: [2.3, 2.6] });
    let start = divider;
    for (const name of [primary, ...annex]) {
      const kitchen = name === "1114M" || name === "1120H", stop = start + (kitchen ? 4.6 : BATH / PX);
      if (start !== divider) {
        slabs.push([start, stop, 0, 6.4]);
        x(0, start, stop);
      }
      x(end, start, stop, right > span ? [] : [{ kind: "door", a: start + 0.3, b: start + 1.25, hinge: "a", into: "bottom", sign: { text: name, on: "top" } }]);
      y(stop, end, 6.4);
      if (kitchen) {
        x(6.4, start, stop);
        areas.push({ rect: [start, stop, end, 6.4], floor: { kind: "tile" } });
        rooms.push({ name: name + " kitchen", at: [start + 1.4, 4] });
        furniture.push({ kind: "fridge", at: [stop - 0.62, 3.85], turn: -90 },
          { kind: "sinkCounter", at: [start + 1.3, 5.96], count: 1, size: [2.2, 0.62] },
          { kind: "drawers", at: [stop - 1.15, 2.32], turn: 180, size: [1.98, 0.64, 0.86] });
        ebiRange(fixtures, stop - 1.15, 2.64);
      } else kit(start, end, 1, (room) => bath(room, name, [0, BATH], [0, (6.4 - end) * PX], true));
      start = stop;
    }
    if (annex.length) y(start, 0, end);
    furniture.push({ kind: "sofa", at: [0.65, 4.5], turn: 90, color: walnut },
      { kind: "coffeeTable", at: [2, 4.4], turn: 90 },
      { kind: "armchair", at: [2, 5.8], color: mint },
      { kind: "armchair", at: [3.5, 4.5], turn: -90, color: walnut });
    if (divider > 7) furniture.push({ kind: "pedestalTable", at: [divider - 1.7, 4.3], count: 4 });
  }
  const inside = joinRooms(parts);
  return {
    id: lower ? "B" : code[0]!, y: 0, slabs, walls: [...walls, ...inside.walls], rooms: [...rooms, ...inside.rooms], furniture: [...furniture, ...inside.furniture],
    fixtures: [...fixtures, ...inside.fixtures], beams: inside.beams, areas: [...areas, ...inside.areas],
    lights: suite ? [[1, 1], [span - 1, 1]] : [],
    finish: { ...halls.floors[0]!.finish, floor: suite ? { kind: "wood", color: [0.49, 0.29, 0.19, 1] } : { kind: "tile" },
      ceiling: { kind: "plain", height: 2.85, lights: { kind: "can", every: [3, 3] } } },
  };
}

export function ebiRoom(code: string): InteriorPlan {
  const type = units.get(code);
  if (!type) throw new Error("Unknown EBI unit " + code);
  // Stack groups over EBI so the minimap stays on campus and remote players stay in their own rooms.
  const index = [...units.keys()].indexOf(code);
  return {
    ...halls, slug: "ebi" + code, spawnStep: 0.85,
    elevation: halls.elevation + 100 + Math.floor(index / 12) * 10,
    frame: { ...halls.frame, uw: toUw(halls.frame, [-40 + index % 4 * 21, Math.floor(index % 12 / 4) * 15]) },
    floors: [floor(code, type)], elevators: [], stairs: [],
  };
}
