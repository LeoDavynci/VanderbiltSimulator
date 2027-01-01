// Kirkland Hall level 1 as simple parts, traced by hand from the floor plan. Not yet checked by the owner.
// Coordinates are pixels of that trace (x toward the north wing, y down toward the front); kirklandU/kirklandW map them to the (u, w) grid.
// A wall is one straight line; doors and exits are openings cut into it. Windows are not traced yet.

import type { WallLine } from "./snapWalls";

const PX_PER_M = 13.3;
export const kirklandU = (y: number): number => (y - 697) / PX_PER_M;
export const kirklandW = (x: number): number => (387 - x) / PX_PER_M;

/** head: height of an opening taller than a door, in meters. It gets a black metal lining. */
export type KirklandOpening = { kind: "open" | "door" | "exit"; a: number; b: number; label?: string; head?: number };
export type KirklandLine = WallLine & { openings?: KirklandOpening[] };

const THICK = 8, THIN = 2;
const open = (a: number, b: number): KirklandOpening => ({ kind: "open", a, b });
const door = (a: number, b: number, label: string): KirklandOpening => ({ kind: "door", a, b, label });
const exit = (a: number, b: number, label: string): KirklandOpening => ({ kind: "exit", a, b, label });
/** across runs left to right at y = at; down runs top to bottom at x = at. */
const across = (at: number, from: number, to: number, t: number, openings?: KirklandOpening[]): KirklandLine => ({ dir: "x", at, from, to, t, openings });
const down = (at: number, from: number, to: number, t: number, openings?: KirklandOpening[]): KirklandLine => ({ dir: "y", at, from, to, t, openings });

export const KIRKLAND_LEVEL1: readonly KirklandLine[] = [
  // Outer shell: rear stair annex, rear arm, both wings, front stair halls and front block.
  across(366, 320, 482, THICK, [exit(388, 414, "Rear doors")]),
  down(320, 366, 412, THICK),
  down(482, 366, 412, THICK),
  across(414, 296, 507, THICK, [open(386, 416)]),
  down(296, 414, 655, THICK),
  down(507, 414, 655, THICK, [exit(616, 634, "Side door by 114A")]),
  across(655, 52, 296, THICK),
  across(655, 507, 750, THICK),
  down(52, 655, 868, THICK),
  down(750, 655, 868, THICK),
  across(868, 52, 222, THICK),
  across(868, 575, 750, THICK),
  down(222, 868, 890, THICK),
  down(575, 868, 890, THICK),
  across(890, 222, 297, THICK, [exit(248, 272, "South stair door")]),
  across(890, 504, 575, THICK, [exit(528, 552, "North stair door")]),
  down(297, 890, 938, THICK),
  down(504, 890, 938, THICK),
  across(938, 297, 504, THICK),
  // Rear corridor, rooms 109 to 112 on the south side.
  down(373, 421, 722, THIN, [door(447, 461, "112"), door(508, 522, "111"), door(567, 581, "110"), door(686, 702, "109")]),
  across(477, 300, 373, THIN),
  across(536, 300, 373, THIN),
  across(596, 300, 373, THIN),
  across(722, 300, 384, THIN),
  // Rooms 113, 114, 114A, the elevators and 114AA on the north side.
  down(430, 421, 722, THIN, [door(447, 461, "113"), door(522, 540, "114"), door(683, 697, "114AA")]),
  across(477, 430, 507, THIN),
  across(613, 430, 507, THIN, [open(452, 476)]),
  across(637, 430, 507, THIN),
  across(677, 430, 464, THIN),
  down(464, 637, 722, THIN, [door(647, 667, "Elevator 100E1"), door(687, 707, "Elevator 100E2")]),
  across(722, 418, 507, THIN),
  // Crossing hall, with the openings to the wings.
  down(222, 655, 890, THICK, [open(737, 781)]),
  down(575, 655, 890, THICK, [open(737, 781)]),
  across(735, 222, 296, THIN, [door(238, 256, "106"), door(262, 280, "107")]),
  across(735, 507, 575, THIN, [door(516, 532, "117"), door(540, 558, "118")]),
  across(783, 222, 307, THIN, [open(236, 276)]),
  across(783, 496, 575, THIN, [open(522, 562)]),
  across(797, 332, 470, THIN, [door(345, 363, "103"), open(388, 414)]),
  // South wing: six offices around the open room 105.
  across(713, 56, 222, THIN, [door(92, 106, "105E"), door(144, 158, "105F"), door(196, 210, "105G")]),
  across(785, 56, 222, THIN, [door(92, 106, "105C"), door(144, 158, "105B"), door(196, 210, "105A")]),
  down(111, 659, 713, THIN),
  down(162, 659, 713, THIN),
  down(111, 785, 864, THIN),
  down(162, 785, 864, THIN),
  // North wing: rooms 120 and 120A.
  down(588, 659, 864, THIN, [door(764, 782, "120"), door(820, 838, "120A")]),
  across(792, 588, 746, THIN, [door(652, 668, "120A to 120")]),
  // Front rooms 103, 101 and 102.
  down(299, 797, 935, THIN),
  down(367, 797, 935, THIN),
  down(436, 797, 935, THIN, [door(815, 831, "102")]),
  down(469, 797, 935, THIN, [door(822, 836, "102A"), door(866, 880, "102B")]),
  down(501, 797, 935, THIN),
  across(848, 469, 501, THIN),
  across(890, 436, 501, THIN, [door(447, 463, "102C")]),
];
