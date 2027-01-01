// Kirkland Hall floors 2 to 4, traced like level 1 (see kirklandPlan.ts). Not yet checked by the owner.
// Each floor was traced in its own screenshot pixels; toLevel1 moves it into the level 1 frame so all floors share one grid.

import type { KirklandLine, KirklandOpening } from "./kirklandPlan";

const THICK = 8, THIN = 2;
const open = (a: number, b: number, head?: number): KirklandOpening => ({ kind: "open", a, b, head });
const door = (a: number, b: number, label: string): KirklandOpening => ({ kind: "door", a, b, label });
const exit = (a: number, b: number, label: string): KirklandOpening => ({ kind: "exit", a, b, label });
const across = (at: number, from: number, to: number, t: number, openings?: KirklandOpening[]): KirklandLine => ({ dir: "x", at, from, to, t, openings });
const down = (at: number, from: number, to: number, t: number, openings?: KirklandOpening[]): KirklandLine => ({ dir: "y", at, from, to, t, openings });

/** center and width are the wing end walls in that screenshot; top is the wing rear wall. Level 1 has 401, 698 and 655. */
function toLevel1(lines: KirklandLine[], center: number, width: number, top: number): KirklandLine[] {
  const k = 698 / width;
  const x = (v: number): number => 401 + (v - center) * k;
  const y = (v: number): number => 655 + (v - top) * k;
  return lines.map((l) => {
    const along = l.dir === "x" ? x : y, across_ = l.dir === "x" ? y : x;
    return { ...l, at: across_(l.at), from: along(l.from), to: along(l.to), openings: l.openings?.map((o) => ({ ...o, a: along(o.a), b: along(o.b) })) };
  });
}

const LEVEL2: KirklandLine[] = [
  // Shell with the rear stair annex.
  across(420, 325, 476, THICK),
  down(325, 420, 462, THICK),
  down(476, 420, 462, THICK),
  across(464, 306, 496, THICK, [open(388, 412)]),
  down(306, 464, 677, THICK),
  down(496, 464, 677, THICK),
  across(677, 90, 306, THICK),
  across(677, 496, 709, THICK),
  down(90, 677, 874, THICK),
  down(709, 677, 874, THICK),
  across(874, 90, 235, THICK),
  across(874, 564, 709, THICK),
  down(235, 874, 892, THICK),
  down(564, 874, 892, THICK),
  across(892, 235, 306, THICK, [exit(258, 278, "South terrace door")]),
  across(892, 495, 564, THICK, [exit(522, 542, "North terrace door")]),
  down(306, 892, 940, THICK),
  down(495, 892, 940, THICK),
  across(940, 306, 495, THICK, [exit(387, 413, "Front doors")]),
  // Rear corridor: 210A to 210H.
  down(377, 469, 665, THIN, [door(473, 485, "210D"), door(526, 538, "210C"), door(580, 592, "210B"), door(630, 642, "210A")]),
  down(425, 469, 665, THIN, [door(473, 485, "210E"), door(526, 538, "210F"), door(580, 592, "210G"), door(630, 642, "210H")]),
  across(520, 309, 377, THIN), across(573, 309, 377, THIN), across(626, 309, 377, THIN), across(665, 309, 391, THIN),
  across(522, 425, 492, THIN), across(575, 425, 492, THIN), across(625, 425, 492, THIN), across(665, 411, 495, THIN),
  // 208, elevators and 215.
  down(308, 677, 735, THIN),
  down(377, 665, 735, THIN, [door(700, 716, "208")]),
  // Rear wall of the lobby, thick for the deep portals of the 2024 renovation. The portal narrows the traced gap (377 to 429) to match the front one.
  across(735, 308, 494, THICK, [open(387, 413, 3), door(463, 476, "215")]),
  down(429, 665, 735, THIN),
  down(458, 665, 735, THIN, [door(671, 689, "Elevator 200E1"), door(706, 724, "Elevator 200E2")]),
  down(494, 665, 735, THIN),
  // Hall to the wings and restrooms.
  down(235, 677, 874, THICK, [open(750, 790)]),
  down(564, 677, 874, THICK, [open(750, 790)]),
  across(735, 235, 306, THIN, [door(246, 262, "206"), door(272, 288, "207")]),
  across(735, 502, 564, THIN, [door(510, 526, "217"), door(538, 554, "219")]),
  // South wing.
  across(732, 93, 235, THIN, [door(122, 134, "205E"), door(170, 182, "205F"), door(214, 226, "205G")]),
  across(798, 93, 235, THIN, [door(122, 134, "205C"), door(170, 182, "205B"), door(214, 226, "205A")]),
  down(138, 681, 732, THIN), down(185, 681, 732, THIN), down(138, 798, 870, THIN), down(185, 798, 870, THIN),
  // North wing: 220A to 220G.
  across(746, 568, 706, THIN, [door(590, 602, "220A"), door(626, 638, "220B"), door(652, 664, "220C")]),
  across(798, 568, 706, THIN, [door(590, 602, "220G"), door(622, 634, "220F"), door(678, 690, "220E")]),
  down(605, 681, 746, THIN), down(639, 681, 746, THIN), down(616, 798, 870, THIN), down(662, 798, 870, THIN),
  // Front rooms 203, 204 and 202 either side of the vestibule.
  // Front wall of the lobby. The way into 204 was traced at 308 to 332; it sits just past the end arch pier instead.
  across(815, 308, 495, THICK, [open(326, 344, 3), open(387, 413, 3)]),
  down(308, 815, 937, THIN),
  down(377, 815, 937, THIN, [door(880, 898, "203")]),
  across(875, 308, 377, THIN),
  down(430, 815, 937, THIN, [door(866, 884, "202")]),
  down(493, 815, 937, THIN),
];

const LEVEL3: KirklandLine[] = [
  across(428, 322, 480, THICK),
  down(322, 428, 478, THICK),
  down(480, 428, 478, THICK),
  across(480, 304, 498, THICK, [open(330, 346)]),
  down(304, 480, 697, THICK),
  down(498, 480, 697, THICK),
  across(697, 75, 304, THICK),
  across(697, 498, 725, THICK),
  down(75, 697, 904, THICK),
  down(725, 697, 904, THICK),
  across(904, 75, 226, THICK),
  across(904, 575, 725, THICK),
  down(226, 904, 920, THICK),
  down(575, 904, 920, THICK),
  across(920, 226, 303, THICK),
  across(920, 508, 575, THICK),
  down(303, 920, 972, THICK),
  down(501, 920, 972, THICK),
  across(972, 303, 501, THICK),
  // The big room across the rear arm and the suite below it.
  across(581, 304, 498, THIN, [open(390, 412)]),
  down(368, 581, 683, THIN, [door(625, 640, "310B"), door(664, 678, "310A")]),
  down(433, 581, 683, THIN, [door(625, 640, "310E")]),
  across(633, 304, 368, THIN),
  across(652, 433, 498, THIN),
  across(686, 304, 498, THIN, [open(390, 412)]),
  // Elevators and service rooms.
  down(374, 686, 756, THIN),
  down(429, 686, 756, THIN),
  down(460, 686, 756, THIN, [door(692, 710, "Elevator 300E1"), door(724, 742, "Elevator 300E2")]),
  across(720, 304, 374, THIN, [door(325, 341, "309")]),
  across(756, 304, 374, THIN),
  across(756, 429, 498, THIN),
  down(226, 697, 920, THICK, [open(793, 825)]),
  down(575, 697, 920, THICK, [open(793, 825)]),
  // South wing.
  across(771, 79, 226, THIN, [door(90, 102, "305D"), door(126, 138, "305E"), door(166, 178, "305F"), door(204, 216, "305G")]),
  across(832, 79, 226, THIN, [door(84, 96, "305B"), door(206, 218, "305A")]),
  down(113, 704, 771, THIN), down(151, 704, 771, THIN), down(189, 704, 771, THIN), down(150, 832, 902, THIN),
  // North wing.
  across(771, 575, 723, THIN, [door(594, 606, "320A"), door(626, 638, "320B"), door(656, 668, "320C")]),
  across(826, 575, 723, THIN, [door(655, 669, "320F"), door(690, 704, "320E")]),
  down(613, 704, 771, THIN), down(650, 704, 771, THIN), down(680, 826, 902, THIN),
  // Front suite 301.
  across(845, 303, 501, THIN, [open(388, 413)]),
  down(303, 845, 920, THIN),
  down(501, 845, 920, THIN),
  across(911, 303, 501, THIN, [door(330, 342, "301E"), door(380, 392, "301D"), door(404, 416, "301C"), door(454, 466, "301B")]),
  down(352, 911, 968, THIN), down(401, 911, 968, THIN), down(450, 911, 968, THIN),
];

const LEVEL4: KirklandLine[] = [
  // The rear half of the arm is roof on this floor, so the shell stops at 412.
  across(592, 302, 500, THICK),
  down(302, 592, 706, THICK),
  down(500, 592, 706, THICK),
  across(706, 74, 302, THICK),
  across(706, 500, 726, THICK),
  down(74, 706, 912, THICK),
  down(726, 706, 912, THICK),
  across(912, 74, 226, THICK),
  across(912, 575, 726, THICK),
  down(226, 912, 928, THICK),
  down(575, 912, 928, THICK),
  across(928, 226, 296, THICK),
  across(928, 508, 575, THICK),
  down(296, 928, 980, THICK),
  down(501, 928, 980, THICK),
  across(980, 296, 501, THICK),
  // 411, 412, 413.
  down(430, 595, 700, THIN, [door(668, 682, "413")]),
  across(658, 302, 430, THIN, [open(388, 412)]),
  down(374, 658, 730, THIN, [door(672, 688, "411")]),
  across(730, 302, 374, THIN),
  // Elevators and 413A.
  down(429, 700, 764, THIN),
  down(462, 700, 764, THIN, [door(704, 720, "Elevator 400E1"), door(736, 752, "Elevator 400E2")]),
  down(500, 706, 764, THIN),
  across(764, 429, 500, THIN),
  down(304, 730, 764, THIN),
  across(764, 304, 374, THIN, [door(318, 332, "408A"), door(348, 362, "409")]),
  down(226, 706, 928, THICK, [open(800, 836)]),
  down(575, 706, 928, THICK, [open(800, 836)]),
  // South wing.
  across(778, 78, 226, THIN, [door(88, 100, "405D"), door(122, 134, "405E"), door(160, 172, "405F"), door(198, 210, "405G")]),
  across(841, 78, 226, THIN, [door(84, 96, "405B"), door(208, 220, "405A")]),
  down(112, 712, 778, THIN), down(150, 712, 778, THIN), down(188, 712, 778, THIN), down(150, 841, 910, THIN),
  // North wing.
  across(780, 575, 724, THIN, [door(594, 606, "420A"), door(626, 638, "420B"), door(656, 668, "420C")]),
  across(836, 575, 724, THIN, [door(606, 618, "420G"), door(656, 668, "420F"), door(706, 718, "420E")]),
  down(614, 712, 780, THIN), down(650, 712, 780, THIN), down(626, 836, 910, THIN), down(674, 836, 910, THIN),
  // Front suite 401.
  across(852, 302, 500, THIN, [open(388, 412)]),
  down(302, 852, 928, THIN),
  down(500, 852, 928, THIN),
  across(918, 302, 450, THIN, [door(326, 338, "401D"), door(380, 392, "401C"), door(430, 442, "401B")]),
  down(352, 918, 976, THIN), down(401, 918, 976, THIN), down(450, 885, 976, THIN, [door(895, 909, "401A")]),
  across(885, 450, 500, THIN),
];

export const KIRKLAND_UPPER: Readonly<Record<2 | 3 | 4, readonly KirklandLine[]>> = {
  2: toLevel1(LEVEL2, 399.5, 619, 677),
  3: toLevel1(LEVEL3, 400, 650, 697),
  4: toLevel1(LEVEL4, 400, 652, 706),
};
