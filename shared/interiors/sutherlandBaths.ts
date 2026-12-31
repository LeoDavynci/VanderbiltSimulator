// The bathrooms of Sutherland House, floors 2 to 5. Walls, toilets, stalls and shower pans stand where the Ready drawings have them (20 px per meter).
// The drawings leave out the sinks, but for the counter of the north east bathroom: the others stand in the free stretch of the wall that carries the pipes.
import { Room, joinRooms, MIRROR, type StudentRooms } from "./sutherlandRooms";
import type { PlanFixture } from "../interiorPlan";

type Color = PlanFixture["color"];
type Span = readonly [number, number];
const FLOOR: Color = [0.55, 0.55, 0.52, 1], WALL: Color = [0.86, 0.85, 0.8, 1], BASE: Color = [0.42, 0.42, 0.4, 1], PARTITION: Color = [0.72, 0.68, 0.6, 1], CURTAIN: Color = [0.88, 0.9, 0.9, 1], WIRE: Color = [0.93, 0.93, 0.92, 1];
const CEILING = 2.45;
/** Pixels: depth of a counter, a toilet and a shower, from the wall. */
const COUNTER = 11.2, TOILET = 14.4, SHOWER = 18.9;

function tiled(room: Room, a: Span, b: Span): void {
  room.out.areas.push({ rect: room.rect(a, b), floor: { kind: "tile", size: 0.3, color: FLOOR }, ceiling: { kind: "tile", height: CEILING }, wall: { kind: "tile", size: 0.4, color: WALL }, base: { color: BASE }, bands: [] });
}
const light = (room: Room, x: number, y: number): void => room.box([x - 4, x + 4], [y - 11, y + 11], CEILING - 0.012, 0.01, [1, 0.98, 0.92, 1], "glow");

/** The shared bathroom of a wing, as drawn in the north west: showers by the window wall, two stalls, sinks, and the door beside a closet. */
function wingBath(room: Room, name: string, closet: "stepped" | "square"): void {
  const left = 372.9, right = 432.9, top = 67.8, low = 190.9;
  room.wall("x", [left - 1, 437.5], [top - 8, top]); room.wall("y", [right, 437.5], [top - 1, 171.8]);
  // Pipe chase, and the stub wall that screens the showers.
  room.wall("y", [left, 382.1], [76.9, 97.7]); room.wall("x", [left - 1, 382.1], [106.9, 109.4]);
  if (closet === "stepped") {
    room.wall("x", [420.7, right + 1], [169.3, 171.8]); room.wall("y", [420.7, 423.2], [169.3, 187.3]); room.wall("x", [399.4, 423.2], [184.8, 187.3]); room.wall("y", [399.4, 401.9], [184.8, 193.4]);
  } else {
    room.wall("x", [396.3, right + 1], [169.5, 172]); room.wall("y", [396.3, 398.8], [169.5, 193.4]);
  }
  tiled(room, [left, right], [top, low]);
  room.put({ kind: "showers", count: 2, size: [1.98, SHOWER / 20], color: CURTAIN, trim: PARTITION }, [right - SHOWER / 2, 87.4], "left");
  room.put({ kind: "stalls", count: 2, size: [1.56, 1.52], color: PARTITION }, [right - 15.2, 123], "left");
  for (const y of [115.4, 130.9]) room.put({ kind: "toilet" }, [right - TOILET / 2, y], "left");
  room.put({ kind: "sinkCounter", count: 2, size: [1.4, COUNTER / 20] }, [right - COUNTER / 2, 154], "left"); room.put({ kind: "mirror", size: [1.3] }, [right - 0.2, 154], "left");
  room.put({ kind: "towels" }, [left + 1.2, 150], "right");
  for (const y of [1, 1.4]) room.box([left, 380], [97.7, 106.9], y, 0.025, WIRE); // for what people bring to the shower
  light(room, 396, 90); light(room, 396, 152);
  room.name(name, [388, 160]);
}

/** The small bathroom behind the elevator. */
function eastBath(room: Room, name: string): void {
  const left = 577.7, right = 638.7, top = 126.6;
  room.wall("x", [614.5, right + 1], [120, top]); room.wall("y", [574, left], [top - 1, 190.4]); room.wall("y", [607.9, 610.5], [top - 1, 138.8]);
  room.wall("x", [574, 609.2], [187.8, 190.4]); room.wall("y", [606.7, 609.2], [187.8, 193.4]); room.wall("x", [606.7, 612.3], [190.9, 193.4]);
  tiled(room, [left, right], [top, 190.9]);
  // One wide stall, its front in line with the stub wall.
  room.put({ kind: "stalls", count: 1, size: [1.83, 1.53], color: PARTITION }, [left + 15.3, 145], "right"); room.put({ kind: "toilet" }, [left + TOILET / 2, 136.2], "right");
  room.box([left, 597.7], [163.4, 168], 0, 2.1, PARTITION, "solid");
  room.put({ kind: "showers", size: [0.99, 0.98], color: CURTAIN, trim: PARTITION }, [left + 9.8, 177.9], "right");
  room.put({ kind: "sinkCounter", count: 2, size: [1.4, 0.6] }, [624.6, top + 6], "bottom"); room.put({ kind: "mirror", size: [1.3] }, [624.6, top + 0.2], "bottom");
  room.put({ kind: "towels" }, [right - 1.2, 152], "left"); light(room, 624, 160);
  room.name(name, [624, 178]);
}

/** The bathrooms of rooms 206 and 208, which only floor 2 has. */
function privateBaths(room: Room): void {
  room.wall("x", [707, 774], [72, 80], { kind: "exteriorWindow", span: [731.2, 755.7] }); room.wall("y", [768.9, 772.8], [79, 137.2]);
  room.wall("x", [707, 733], [128.5, 137.2]); room.wall("x", [732.3, 773], [134.5, 137.2]); room.wall("y", [732.3, 738], [119.7, 135]);
  tiled(room, [708, 768.9], [80, 134.5]);
  room.put({ kind: "toilet", size: [0.38, 0.72, 0.8] }, [768.9 - TOILET / 2, 92.9], "left");
  room.put({ kind: "sinkCounter", count: 1, size: [1.1, 0.56] }, [720.2, 122.9], "top"); room.put({ kind: "mirror", size: [0.9] }, [720.2, 128.3], "top");
  // Not drawn, but the corner is empty and a bathroom of its own has one.
  room.put({ kind: "showers", size: [1.5, 0.95], color: CURTAIN, trim: PARTITION }, [753.7, 125], "top");
  light(room, 742, 104); room.name("bathroom of 208", [735, 100]);

  room.wall("y", [709, 711.5], [136, 175.1]); room.wall("x", [709, 717.5], [172.6, 175.1]); room.wall("y", [715, 717.5], [172.6, 193.4]);
  room.wall("y", [735.7, 738.2], [172.6, 193.4]); room.wall("x", [735.7, 773], [172.6, 175.1], { kind: "shut", span: [744, 769] }); room.wall("x", [715, 773], [190.9, 193.4]);
  tiled(room, [711.5, 772.8], [137.2, 172.6]); tiled(room, [717.5, 735.7], [172.6, 190.9]);
  room.put({ kind: "toilet", size: [0.38, 0.72, 0.8] }, [711.5 + TOILET / 2, 150.2], "right");
  room.put({ kind: "sinkCounter", count: 1, size: [0.9, 0.5] }, [738, 142.2], "bottom"); room.put({ kind: "mirror", size: [0.8] }, [738, 137.4], "bottom");
  room.put({ kind: "showers", size: [0.91, 0.91], color: CURTAIN, trim: PARTITION }, [726.6, 181.8], "top");
  light(room, 742, 157); room.name("bathroom of 206", [752, 158]);
}

export function bathrooms(floor: "2" | "3" | "4" | "5"): StudentRooms {
  const all: StudentRooms[] = [];
  const at = (right: 1 | -1, down: 1 | -1, build: (room: Room) => void): void => {
    const room = new Room({ x: right > 0 ? 0 : MIRROR.x, y: down > 0 ? 0 : MIRROR.y, right, down }, 0);
    build(room); all.push(room.out);
  };
  const two = floor === "2";
  at(1, 1, (r) => wingBath(r, `restroom ${floor}16`, "stepped")); at(1, -1, (r) => wingBath(r, `restroom ${floor}${two ? 15 : 17}`, "stepped"));
  at(-1, -1, (r) => wingBath(r, `restroom ${floor}11`, "square")); at(1, 1, (r) => eastBath(r, `restroom ${floor}12`));
  if (two) at(1, 1, privateBaths);
  return joinRooms(all);
}
