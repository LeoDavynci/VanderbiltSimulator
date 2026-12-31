import type {
  PlanBeam,
  PlanTube,
  InteriorPlan,
  PlanFixture,
  PlanFloor,
  PlanPoint,
  PlanGuard,
  PlanPrism,
  PlanOpening,
  PlanRect,
  PlanRoom,
  PlanWall,
} from "../interiorPlan";

// Ready 27. All sheets registered to the first floor using Jacobs' north end and the southwest entrance.
const x = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: 2, openings });
const y = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: 2, openings });
const door = (at: number, width = 13): PlanOpening => ({ kind: "door", a: at - width / 2, b: at + width / 2 });
const hinged = (name: string, at: number, width = 9.6): PlanOpening => ({ ...door(at, width), name });
const exit = (name: string, at: number, width = 18): PlanOpening => ({ ...door(at, width), kind: "exit", name });
const shut = (at: number): PlanOpening => ({ ...door(at, 10), kind: "shut" });
const windowBay = (at: number): PlanOpening => ({ ...door(at, 19), kind: "window" });
const exteriorBay = (at: number): PlanOpening => ({ ...windowBay(at), kind: "exteriorWindow" });
const room = (name: string, a: number, b: number): PlanRoom => ({ name, at: [a, b] });
const stairBays: PlanRect[] = [[327, 365, 533, 547], [958, 992, 54, 122]];
const northTower = [y(958, 54, 122, door(111, 16)), x(54, 958, 992), y(992, 54, 122), x(122, 958, 992), y(958, 2, 54)];
const shell: PlanRect[] = [
  [112, 282, 575, 1062],
  [151, 229, 1062, 1095],
  [282, 327, 592, 906],
  [327, 732, 547, 918],
  [732, 808, 576, 883],
  [808, 958, 2, 883],
];
const westPerimeter: PlanWall[] = [
  x(575, 112, 282),
  y(112, 575, 1062),
  x(1062, 112, 151),
  y(151, 1062, 1095),
  y(229, 1062, 1095),
  x(1062, 229, 282),
  y(282, 906, 1062),
  y(282, 575, 592),
  y(327, 547, 592),
  y(327, 906, 918),
];
const centrePerimeter = [x(547, 365, 732), x(533, 327, 365), y(327, 533, 547), y(365, 533, 547), y(732, 547, 576), y(732, 883, 918), x(2, 808, 958)];
const voidRect: PlanRect = [440, 667, 768, 816];
const lifts = [
  y(775, 762, 812),
  x(762, 775, 805),
  x(812, 775, 805),
  y(805, 762, 812),
  y(365, 762, 789),
  x(762, 336, 365),
  x(789, 336, 365),
  y(336, 762, 789),
];
// Wells run from wall to wall. The Jacobs landing stops short of the west exit. The drawing has a wall between the flights of the Jacobs and west stairs, and none in the others.
const jacobsStair = [815, 864, 266, 298] as const;
const mainStair = [667, 729, 772, 806] as const;
const westStair = [328, 364, 534, 589] as const;
const northStair = [959, 991, 55, 111] as const;
const serviceStair = [201, 251, 576, 615] as const;

// Colours from the atrium, auditorium and classroom references.
type Tint = PlanFixture["color"];
const oak: Tint = [0.69, 0.39, 0.235, 1],
  maple: Tint = [0.82, 0.51, 0.31, 1];
const metal: Tint = [0.16, 0.19, 0.23, 1],
  fabric: Tint = [0.21, 0.235, 0.27, 1];
const cream: Tint = [0.94, 0.91, 0.82, 1],
  brick: Tint = [0.405, 0.235, 0.195, 1];
const silver: Tint = [0.72, 0.77, 0.82, 1],
  tile: Tint = [0.48, 0.45, 0.43, 1];

// Compensate for the warm fixture light on the white ceiling panels and projector screens.
const whitePanel: Tint = [0.68, 0.78, 1, 1],
  projection: Tint = [0.83, 0.94, 1.22, 1];
const walnut: Tint = [0.39, 0.19, 0.15, 1],
  parchment: Tint = [0.82, 0.76, 0.67, 1];
const laminate: Tint = [0.86, 0.88, 0.9, 1],
  graphite: Tint = [0.13, 0.14, 0.16, 1];
const ash: Tint = [0.61, 0.59, 0.56, 1],
  seatGrey: Tint = [0.38, 0.39, 0.41, 1];

const galleryStone: Tint = [0.72, 0.67, 0.63, 1];
const teal: Tint = [0.115, 0.285, 0.35, 1];
const zinc: Tint = [0.43, 0.53, 0.6, 1];
const porcelain: Tint = [0.96, 0.97, 1, 1];
const carpet: Tint = [0.385, 0.4, 0.425, 1];
const sage: Tint = [0.52, 0.59, 0.585, 1];
/** Waxed tan floor at the front of 134, and the dark paint of 131. */
const linoleum: Tint = [0.74, 0.59, 0.36, 1],
  shopPaint: Tint = [0.3, 0.355, 0.41, 1];
const stairFinish = { cap: oak, post: zinc, band: metal, apron: metal };
const rows = [600.3, 613.7, 625.9, 638.1, 650.3, 662.4, 674.7, 686.9];
const widths = [31, 45, 54, 57, 59, 62, 65, 67];
const rise = 0.155;
/** Underside of the dropped soffits in 134, meters. The ceiling between them is the lit part. */
const soffit = 3.62;
/** Top of the oak on the side walls of 134, meters. Plaster above. */
const oakTop = 3.4;
/** Lecture Hall 134 on the first floor's plan, in plan pixels: the white of the projection screen on the front wall, and the floor its 120 chairs stand on. */
export const LECTURE_HALL_134 = { screen: { a: [509, 553], b: 550.5, y: 0.94, h: 2.62 }, chairs: { a: [445, 618], b: [590, 716], top: 1.3 } } as const;
const bow = (row: number, x: number) => rows[row]! - (x * x) / 380;

function architecture(level: number) {
  const guards: PlanGuard[] = [];
  const prisms: PlanPrism[] = [];
  const beams: PlanBeam[] = [];
  const guard = (points: PlanPoint[], y: number, apron: Tint) => guards.push({ ...stairFinish, points, y, apron });
  if (level < 3) {
    // The Ready arc is centred behind the landing. Carry the walkable slab right out to it.
    const arc = Array.from({ length: 15 }, (_, i): PlanPoint => {
      const angle = ((i - 7) * 0.5) / 7;
      return [696.7 - 33.4 * Math.cos(angle), 789 + 33.4 * Math.sin(angle)];
    });
    guard([[681, 772], [667, 772], ...arc, [667, 806], [681, 806]], 2.125, metal);
    prisms.push({ points: [[667, 772], ...arc, [667, 806]], y: 1.975, h: 0.15, color: silver, solid: true });
  }
  if (level > 1) {
    const edge: PlanPoint[] = [
      [467, 768],
      [486, 795],
      [487.7, 798],
      [488.6, 801],
      [488.6, 804],
      [488, 807],
      [486.4, 810],
      [484.5, 812],
      [482, 813.5],
      [482, 816],
    ];
    guard(level === 3 ? [[474, 772], ...edge.slice(1), [667, 816]] : [[667, 768], ...edge, [667, 816]], 0, porcelain);
    prisms.push({ points: [[440, 768], ...edge.slice(0, -1), [440, 813.5]], y: -0.15, h: 0.15, color: galleryStone, solid: true });
    prisms.push({
      points: [
        [440, 813.5],
        [482, 813.5],
        [482, 816],
        [440, 816],
      ],
      y: -0.15,
      h: 0.15,
      color: galleryStone,
      solid: true,
    });
  } else {
    // Square stone with narrow grout joints and inset pale border courses.
    const pitch = 5.6;
    const stones: Tint[] = [
      [0.53, 0.38, 0.27, 1],
      [0.56, 0.41, 0.31, 1],
      [0.51, 0.36, 0.26, 1],
      [0.54, 0.39, 0.28, 1],
    ];
    for (let i = 0; i < 55; i++)
      for (let j = 0; j < 15; j++) {
        const x = 355 + pitch * i,
          z = 752 + pitch * j,
          d = pitch - 0.09;
        const inlay = j === 7 || j === 9 || [9, 21, 41, 53].includes(i);
        prisms.push({
          points: [
            [x, z],
            [x + d, z],
            [x + d, z + d],
            [x, z + d],
          ],
          y: 0.008,
          h: 0,
          color: inlay ? cream : stones[(i * 13 + j * 7 + i * j + Math.floor(i / 3) + Math.floor(j / 2)) % 4]!,
        });
      }
    // The rear arc meets the side walls 13 pixels ahead of its crown.
    // Leave short straight chords for the two pairs of working doors.
    const course = 0.092;
    for (const side of [-1, 1]) {
      const across = (d: number) => Math.min(620, 531.5 + side * d);
      const rear = (d: number, depth: number): PlanPoint => [across(d), 731 - d * d / 580 + depth];
      const overDoor = (d: number, depth: number): PlanPoint => [across(d), 728 + depth * 0.9]; // inside the trim and the hall face
      const bricks = (at: typeof rear, a: number, b: number, firstCourse: number) => {
        prisms.push({
          points: [at(a, -2), at(b, -2), at(b, 1), at(a, 1)],
          y: firstCourse * course, h: 4.1 - firstCourse * course, color: brick, solid: true,
        });
        for (let row = firstCourse + 1; row < 44; row++) {
          prisms.push({
            points: [at(a, 0.98), at(b, 0.98), at(b, 1.04), at(a, 1.04)],
            y: row * course, h: 0.007, color: ash,
          });
        }
      };
      const doorway = [37, 57.6] as const;
      for (const [a, b] of [[0, 12], [12, 24], [24, 37], doorway, [57, 68], [68, 79], [79, 90]] as const) {
        if (a === doorway[0]) bricks(overDoor, a, b, 26);
        else bricks(rear, a, b, 0);
        // The alcove carpet runs back to the brick and the doors.
        prisms.push({ points: [rear(a, 0), rear(b, 0), [across(b), 752], [across(a), 752]], y: 0.013, h: 0.011, color: fabric });
      }
      // Two dropped soffits run front to back and leave three lit coves. A light strip hangs on each long edge.
      const soffitEdge = (z: number, outer: boolean, out = 0): PlanPoint =>
        [531 + side * (outer ? 34 + (z - 575) * 0.16 + out : 18 + (z - 575) * 0.09 - out), z];
      prisms.push({
        points: [soffitEdge(575, false), soffitEdge(716, false), soffitEdge(716, true), soffitEdge(575, true)],
        y: soffit, h: 4.08 - soffit, color: cream,
      });
      for (const outer of [false, true])
        beams.push({ from: [...soffitEdge(580, outer, 0.6), soffit + 0.05], to: [...soffitEdge(711, outer, 0.6), soffit + 0.05], size: [0.11, 0.06], color: cream, glow: true });
      // Chamfered corners flanking the projection screen.
      const corner = (d: number, z: number): PlanPoint => [531 + side * d, z];
      prisms.push({
        points: [corner(29, 547), corner(52, 547), corner(52, 569), corner(29, 555)],
        y: 0, h: 4.1, color: maple, solid: true,
      });
      // On the angled face of each corner: three grey panels over a whiteboard over a slatted vent.
      const cornerPanel = (from: number, to: number, depth: number, y: number, h: number, color: Tint) => {
        const at = (t: number, d: number) => corner(29 + 23 * t - 0.52 * d, 555 + 14 * t + 0.854 * d);
        prisms.push({ points: [at(from, 0), at(to, 0), at(to, depth), at(from, depth)], y, h, color });
      };
      for (const from of [0.05, 0.355, 0.66]) cornerPanel(from, from + 0.29, 0.35, 2.22, 1.2, ash);
      cornerPanel(0.05, 0.95, 0.35, 0.96, 1.12, porcelain);
      cornerPanel(0.05, 0.95, 0.9, 0.92, 0.04, silver);
      cornerPanel(0.05, 0.95, 0.2, 0.2, 0.56, graphite);
      for (let slat = 0; slat < 24; slat++) cornerPanel(0.055 + slat * 0.0375, 0.075 + slat * 0.0375, 0.5, 0.2, 0.56, oak);
      // Splayed maple panels start just beyond the two front service doors.
      const edge = (z: number, offset: number): PlanPoint => [531 + side * (49 + (z - 568) * 0.257 - offset), z];
      for (let j = 1; j < 12; j++) {
        const start = 568 + 12.5 * j,
          end = start + 12.5;
        const panel = (a: number, b: number, depth: number, y: number, h: number, color: Tint, solid = false) =>
          prisms.push({ points: [edge(a, -0.6), edge(b, -0.6), edge(b, depth), edge(a, depth)], y, h, color, solid });
        panel(start, end, 0, 0, oakTop, oak, true);
        panel(start, end, 0, oakTop, 4.08 - oakTop, cream, true);
        panel(start + 0.12, end - 0.12, 0.18, 0.09, 3.28, maple);
        panel(start, end, 0.32, 3.36, 0.085, walnut);
        panel(start, end, 0.35, 0, 0.1, metal);
        if (j > 2) {
          const height = Math.min(7 * rise, ((start - 590) * 7 * rise) / 103);
          panel(start, end, 0.58, height + 0.87, 0.055, silver);
        }
      }
    }
    // Desk segments share endpoints on each arc, including the amber front edge.
    rows.forEach((_, row) => {
      const width = widths[row]!,
        base = row * rise;
      for (let i = 0; i < 12; i++) {
        const l = width * (i / 6 - 1),
          r = width * ((i + 1) / 6 - 1);
        const strip = (start: number, end: number, y: number, h: number, color: Tint, solid = false) => {
          prisms.push({
            points: [
              [531 + l, bow(row, l) + start],
              [531 + r, bow(row, r) + start],
              [531 + r, bow(row, r) + end],
              [531 + l, bow(row, l) + end],
            ],
            y,
            h,
            color,
            solid,
            tier: solid,
          });
        };
        if (row) {
          if (row === 7) {
            prisms.push({
              points: [
                [531 + l, bow(row, l) - 1],
                [531 + r, bow(row, r) - 1],
                [531 + r, 698],
                [531 + l, 698],
              ],
              y: 0,
              h: base,
              color: carpet,
              solid: true,
              tier: true,
            });
          } else strip(-1, 11.3, 0, base, carpet, true);
          strip(-1.1, -0.9, 0, base, oak);
        }
        strip(0, 4.8, base + 0.69, 0.08, maple, true);
        strip(0.22, 4.58, base + 0.77, 0.008, ash);
        strip(0.15, 0.45, base + 0.24, 0.45, oak);
      }
    });
  }
  const tubes: PlanTube[] = [];
  if (level === 1) {
    // IMG_0685, 5 s. The frame sits on the near workbench, nose toward the aisle's far end.
    for (const side of [-1, 1]) {
      const edge = 762 + side * 4;
      const nose = 762 + side * 2;
      tubes.push(
        { from: [241, nose, 0.98], to: [269, edge, 0.98], radius: 0.025, color: silver },
        { from: [241, nose, 1.22], to: [254, edge, 1.45], radius: 0.025, color: silver },
        { from: [254, edge, 1.45], to: [269, edge, 1.24], radius: 0.025, color: silver },
        { from: [241, nose, 0.98], to: [241, nose, 1.22], radius: 0.025, color: silver },
        { from: [241, nose, 1.22], to: [248, edge, 0.98], radius: 0.025, color: silver },
        { from: [248, edge, 0.98], to: [254, edge, 1.45], radius: 0.025, color: silver },
        { from: [254, edge, 1.45], to: [261, edge, 0.98], radius: 0.025, color: silver },
        { from: [261, edge, 0.98], to: [269, edge, 1.24], radius: 0.025, color: silver },
        { from: [269, edge, 1.24], to: [269, edge, 0.98], radius: 0.025, color: silver },
        { from: [254, edge, 0.98], to: [253, edge, 1.92], radius: 0.03, color: silver },
        { from: [253, edge, 1.92], to: [264, edge, 0.98], radius: 0.025, color: silver },
      );
    }
    for (const [a, half, h] of [[241, 2, 1.22], [253, 4, 1.92], [269, 4, 1.24], [269, 4, 0.98]] as const)
      tubes.push({ from: [a, 762 - half, h], to: [a, 762 + half, h], radius: 0.03, color: silver });
    for (const b of [743, 771, 784])
      tubes.push({ from: [196, b, 3.85], to: [286, b, 3.85], radius: 0.095, color: zinc });
  }
  if (level === 3) {
    // White barrel vault springing from the high north windows.
    const crown = (b: number) => 4.04 - 0.75 * ((b - 794) / 22) ** 2;
    for (let b = 772; b < 816; b += 4)
      beams.push({ from: [553.5, b, crown(b)], to: [553.5, b + 4, crown(b + 4)], size: [227 / 9.31, 0.07], color: whitePanel, glow: true });
  }
  return { guards, prisms, beams, tubes };
}

function fittings(level: number): PlanFixture[] {
  const parts: PlanFixture[] = [];
  function block(rect: PlanRect, y: number, h: number, color: Tint, surface: PlanFixture["surface"] = "detail") {
    parts.push({ rect, y, h, color, surface });
  }
  function table(a: number, b: number, width: number, depth: number, base = 0, top: Tint = oak) {
    block([a, a + width, b, b + depth], base + 0.7, 0.07, top, "solid");
    for (const leg of [a + 1, a + width - 2]) block([leg, leg + 1, b + 1, b + depth - 1], base, 0.7, metal);
  }
  function chair(a: number, b: number, base = 0, facing = 1, upholstery: Tint = graphite, atTable = false) {
    parts.push({
      rect: [a - 2.4, a + 2.4, b - 2, b + 2],
      y: base + 0.38,
      h: 0.1,
      color: upholstery,
      seat: { faces: facing > 0 ? "top" : "bottom", rise: base, ...(atTable && { table: { ahead: 0.64, top: 0.77 } }) }, // the table edge is 4 px ahead
    });
    block([a - 2.4, a + 2.4, b + facing * 2 - 0.4, b + facing * 2 + 0.4], base + 0.43, 0.48, upholstery);
    if (upholstery === graphite) {
      for (const z of [0.58, 0.69, 0.8]) block([a - 2.1, a + 2.1, b + 2.4, b + 2.52], base + z, 0.025, seatGrey);
    }
    block([a - 0.5, a + 0.5, b - 0.5, b + 0.5], base, 0.38, metal);
    block([a - 2, a + 2, b - 0.5, b + 0.5], base, 0.06, metal);
  }
  function armchair(a: number, b: number, facing: 1 | -1) {
    chair(a, b, 0, facing, parchment);
    block([a - 3, a + 3, b - 2.8, b + 2.8], 0.08, 0.34, parchment);
    block([a - 3, a + 3, b + facing * 2.8 - 0.6, b + facing * 2.8 + 0.6], 0.39, 0.48, parchment);
    for (const edge of [a - 3.4, a + 2.4]) block([edge, edge + 1, b - 2.7, b + 2.7], 0.1, 0.54, parchment);
  }
  if (level < 3) {
    block([678, 681, 787.5, 790.5], 0, 2.04, teal, "solid");
    block([676, 683, 786.5, 791.5], 1.75, 0.22, metal);
  }
  // Leave clear breaks at the windows and doors along both sides of the long corridors.
  function dado(face: number, end: number, openings: number[], half: number, start = 302) {
    let lo = start;
    for (const at of [...openings, end + half]) {
      const hi = at - half;
      if (hi > lo) {
        block([face, face + 0.4, lo, hi], 0.12, 0.91, sage);
        block([face - 0.1, face + 0.5, lo, hi], 1.03, 0.1, oak);
        block([face - 0.06, face + 0.46, lo, hi], 0, 0.12, oak);
      }
      lo = at + half;
    }
  }
  if (level === 1) {
    dado(956.6, 840, [327, 406, 485, 564, 643, 722, 801], 10);
    dado(927, 840, [311, 379, 461, 547, 632, 713, 805], 6);
  } else {
    dado(
      871,
      604,
      Array.from({ length: 8 }, (_, i) => 325 + 36 * i),
      6,
    );
    dado(871, 820, [643, 681, 719, 757, 795], 6, 627);
    dado(
      899.6,
      840,
      Array.from({ length: 15 }, (_, i) => 323 + 37 * i),
      6,
    );
    for (const [start, end] of [[736, 768], [816, 849]] as const) {
      if (level === 3 && start === 736) continue;
      for (let x = 384; x < 710; x += 5.6) block([x, x + 0.075, start, end], 0.003, 0.003, ash);
      for (let z = start; z < end; z += 5.6) block([384, 712, z, z + 0.075], 0.003, 0.003, ash);
    }
  }
  // Polished concrete posts, gallery fascia, baseboards and light strips.
  for (const a of [383, 444, 505, 566, 618, 712]) {
    for (const b of [level === 3 ? 770 : 754, 833]) {
      if (level === 1 && b === 833) continue;
      block([a - 2, a + 2, b - 2, b + 2], 0, 4.1, silver, "solid");
      block([a - 2.3, a + 2.3, b - 2.3, b + 2.3], 0, 0.13, metal);
    }
  }
  for (const b of [level === 3 ? 769 : 751, 830]) {
    block([381, 714, b, b + 3], 3.65, 0.42, oak);
    block([381, 714, b + 1, b + 2], 3.62, 0.03, cream, "glow");
  }
  // Continuous corridor skirting and a rhythm of flush ceiling panels.
  const hall = level === 1 ? 937 : 885;
  for (const a of level === 1 ? [927, 956.5] : [871, 899.5]) {
    block([a, a + 0.5, 302, level > 1 && a === 871 ? 604 : 811], 2.58, 0.09, oak);
  }
  for (const a of [304, 753, hall]) {
    if ((a === 304 && level !== 2) || (a === 753 && level === 1)) continue;
    for (let b = a === hall ? 145 : 647; b < 838; b += 48) block([a - 2, a + 2, b, b + 14], 4.04, 0.04, cream, "glow");
  }
  if (level > 1) {
    // Wood panels and concrete spandrels behind the gallery, beneath each bank of windows.
    for (const b of [level === 3 ? 770 : 735, 848]) {
      block([382, 712, b, b + 1.5], -0.94, 0.72, maple);
      block([382, 712, b - 0.2, b + 1.7], -0.22, 0.22, silver);
      for (let a = 383; a < 712; a += 14) block([a, a + 0.3, b - 0.1, b + 1.6], -0.94, 0.72, oak);
    }
    if (level === 3)
      for (const b of [772, 850]) {
        const face = b === 772 ? 773.1 : 848.5;
        block([382, 712, face, face + 0.4], 2.42, 1.22, maple);
        if (b === 772) {
          block([390, 739, 773.05, 773.45], 0, 0.9, maple);
          for (let a = 407; a < 732; a += 28)
            block([a, a + 14, 773.05, 773.45], 0.9, 1.52, maple);
        }
        block([382, 712, face, face + 0.5], 2.38, 0.06, metal);
      }
    // Wood piers break up the south rail, IMG_0411 and IMG_0412.
    for (const a of [506, 554, 602, 650]) {
      block([a - 6.5, a + 6.5, 814.8, 817.2], -0.24, 1.42, oak);
      block([a - 7, a + 7, 814.3, 817.7], 1.18, 0.05, oak);
    }
    // The bridge lounge faces across small dark tables toward the rail.
    for (const a of [413, 432]) {
      block([a - 10, a + 10, 788, 818], 0.009, 0.012, fabric);
      table(a - 5, 800, 10, 7, 0, graphite);
      armchair(a, 794, -1);
      armchair(a, 813, 1);
    }
    // Offices seen through the gallery windows. The chair backs face the rear partitions.
    for (const north of [true, false]) {
      const count = north ? 5 : 6;
      const wall = north ? (level === 3 ? 772 : 735) : 850;
      const back = north ? 690 : 901;
      block([north ? 382 : 328, north ? 712 : 730, back, back + 1], 0, 4.1, cream, "solid");
      for (let i = 0; i < count; i++) {
        const a = north ? 428 + i * 56 : 380 + i * 67;
        const b = north ? wall - 18 : wall + 12;
        block([a - 10, a + 10, b, b + 6], 0.72, 0.07, maple, "solid");
        chair(a, north ? b - 5 : b + 11, 0, north ? -1 : 1, seatGrey);
        block([a - 9, a + 9, b + 2, b + 4], 0, 0.72, oak);
        block([a - 4, a + 4, b + 2, b + 3], 0.8, 0.46, metal);
        block([a - 8, a + 8, b, b + 3], 4, 0.06, cream, "glow");
        const side = a + (north ? 19 : 25);
        block([side, side + 1, Math.min(wall, back), Math.max(wall, back)], 0, 4.1, cream, "solid");
      }
    }
    for (const a of [400, 452, 504, 556, 608, 660]) {
      for (const b of level === 3 ? [838] : [750, 838]) block([a, a + 24, b, b + 3], 4.03, 0.05, cream, "glow");
    }
    if (level === 3) {
      for (let a = 440; a < 667; a += 23) {
        const end = Math.min(667, a + 23);
        block([a, end, 773.6, 774], 2.55, 0.72, zinc, "exteriorWindow");
        block([a, a + 1, 773.5, 774.3], 2.5, 0.8, porcelain);
      }
      for (const h of [2.48, 3.26]) block([440, 667, 773.4, 774.4], h, 0.07, porcelain);
    }
    block([396, 439, 786, 786.5], 0, 4.1, teal);
    for (const [lo, hi] of [[762, 768.5], [781.5, 792.5], [805.5, 812]] as const)
      block([773.5, 774, lo, hi], 0, 4.1, brick);
    for (const b of [775, 799]) {
      for (const edge of [b - 6.5, b + 5.5]) block([773, 774, edge, edge + 1], 0, 2.55, maple);
      block([773, 774, b - 6.5, b + 6.5], 2.4, 0.15, maple);
      block([773.5, 774, b - 6.5, b + 6.5], 2.55, 1.55, brick);
    }
    block([773, 773.5, 786, 788], 0.93, 0.34, silver);
    for (const h of [1, 1.14]) block([772.8, 773, 786.7, 787.3], h, 0.06, graphite);
    return parts;
  }

  // Tower lobby, FGHSouthEntrance.MOV. The pale tile bands lead to the lift hall.
  block([733, 957, 814, 882], 0.002, 0.004, ash);
  for (let a = 736; a < 957; a += 6) block([a, a + 0.08, 814, 882], 0.006, 0.002, tile);
  for (let b = 816; b < 882; b += 6) block([733, 957, b, b + 0.08], 0.006, 0.002, tile);
  block([733, 957, 843, 847], 0.009, 0.003, cream);
  block([832, 836, 814, 882], 0.012, 0.003, cream);
  block([825, 845, 863, 879], 0.016, 0.012, graphite);
  block([733, 957, 814, 882], 3.24, 0.09, whitePanel, "glow");
  for (const a of [752, 782, 812, 842, 872, 902, 932]) {
    for (const b of [836, 863]) block([a, a + 1.6, b, b + 1.6], 3.21, 0.04, porcelain, "glow");
  }

  // Freestanding pier between the art bench and the window seating (11-16 s).
  block([793, 807, 843, 856], 0, 3.24, porcelain, "solid");
  block([792.9, 807.1, 842.9, 856.1], 0, 0.92, sage);
  for (const h of [0, 0.92]) block([792.6, 807.4, 842.6, 856.4], h, 0.13, oak);
  block([807.1, 807.5, 848, 851], 0.14, 0.77, silver);
  block([807, 808, 847, 852], 1.18, 0.52, laminate);
  block([808, 808.1, 847.6, 851.4], 1.25, 0.38, [0.64, 0.1, 0.06, 1]);
  block([792.8, 794.8, 842, 843], 2.21, 0.22, porcelain);
  block([793.3, 794.3, 841.9, 842], 2.26, 0.12, [0.64, 0.1, 0.06, 1]);
  // The directory stands just off the west face.
  block([790, 791, 846, 853], 0.14, 1.88, graphite, "solid");
  for (const h of [0.4, 0.55, 0.7, 0.85, 1.34, 1.75]) block([789.9, 790, 847, 852], h, 0.04, parchment);
  block([788, 792, 846, 853], 0, 0.14, metal);

  // Maple bench and three rows of small patterned panels opposite the entrance.
  block([776, 823, 814, 819], 0, 0.42, oak, "solid");
  block([776, 823, 814, 819.4], 0.42, 0.05, maple);
  block([776, 823, 813, 814.4], 0.47, 0.53, oak);
  block([776, 823, 814, 816], 3.18, 0.06, porcelain, "glow");
  const prints: Tint[] = [teal, [0.85, 0.26, 0.14, 1], [0.96, 0.73, 0.14, 1], sage, walnut];
  for (let col = 0; col < 6; col++) {
    const a = 779 + col * 7.4;
    for (let row = 0; row < 3; row++) {
      const y = 1.26 + row * 0.56;
      block([a, a + 3.8, 814, 814.35], y, 0.41, prints[(col + 2 * row) % prints.length]!);
      for (let k = 0; k < 3; k++) {
        block([a + 0.4 + k, a + 1.2 + k, 814.35, 814.4], y + 0.05 + ((col + k + row) % 3) * 0.11, 0.08, cream);
      }
    }
  }
  block([772, 776, 812, 819], 0, 3.24, brick);
  for (let i = 1; i < 36; i++) block([771.96, 776.04, 812, 819.04], i * 0.09, 0.008, parchment);

  // The second bench and framed triptych face the elevator approach.
  block([733, 738, 852, 875], 0, 0.43, oak, "solid");
  block([733, 738.4, 852, 875], 0.43, 0.05, maple);
  block([733, 733.7, 852, 875], 0.48, 0.52, oak);
  block([733, 733.5, 852, 875], 1.15, 1.27, metal);
  for (const b of [852.5, 860, 867.5]) {
    block([733.5, 733.7, b, b + 7], 1.2, 1.17, zinc);
    block([733.7, 733.8, b, b + 7], 1.2, 0.48, teal);
    block([733, 733.4, b + 0.8, b + 6.2], 2.66, 0.32, seatGrey);
  }
  block([733, 735, 852, 875], 2.48, 0.04, porcelain, "glow");
  // Panelled return and the inset display case facing the east lounge.
  block([844.6, 845, 814, 848], 0, 2.69, walnut);
  block([846, 925, 848, 848.5], 0, 2.69, walnut);
  for (const h of [0, 0.94, 2.56]) {
    block([844.3, 845, 814, 848.8], h, 0.13, maple);
    block([845, 925, 848.5, 848.8], h, 0.13, maple);
  }
  for (let a = 846; a < 926; a += 13) block([a, a + 0.5, 848.5, 848.85], 0, 2.69, oak);
  block([850, 864, 848.8, 849.5], 0.22, 2.26, oak);
  block([851, 863, 849.5, 849.7], 0.34, 2, laminate);
  for (const h of [0.4, 1, 1.6]) {
    block([851, 863, 849.7, 850.6], h, 0.04, silver);
    for (const a of [853, 857, 861]) block([a, a + 1.3, 849.7, 850.3], h + 0.04, 0.32, teal);
  }

  // White glazed double doors, sidelights and transom over the existing exit.
  block([819, 851, 881, 882], 0, 2.86, porcelain);
  for (const [a, b] of [[820, 825], [827, 834], [836, 843], [845, 850]] as const) {
    block([a, b, 880.8, 881], 0.19, 2.02, laminate, "exteriorWindow");
    block([a, b, 880.8, 881], 2.35, 0.4, laminate, "exteriorWindow");
  }
  block([826, 844, 880.3, 880.8], 0.97, 0.06, silver);
  block([832, 838, 880.6, 881], 2.87, 0.2, metal);
  block([833, 837, 880.5, 880.6], 2.91, 0.12, [1, 0.08, 0.04, 1], "glow");
  for (const [a, b] of [[733, 819], [851, 957]] as const) {
    block([a, b, 881.5, 882], 0, 0.92, sage);
    block([a, b, 881, 882], 0.92, 0.14, oak);
    block([a, b, 881.4, 882], 0, 0.12, oak);
  }
  for (const a of [757, 769, 878, 890, 902]) {
    armchair(a, 877, 1);
    block([a - 4, a + 4, 881.5, 882], 1.39, 0.86, graphite);
    block([a - 3.7, a + 3.7, 881.4, 881.5], 1.43, 0.78, porcelain);
    block([a - 3, a + 3, 881.3, 881.4], 1.55, 0.54, zinc);
  }
  block([857, 868, 875, 881], 0, 0.91, ash, "solid");
  block([857, 868, 875, 881], 0.91, 0.09, metal);
  // Arched daylight opening at the end of the Jacobs wing.
  block([956, 957, 841, 882], 0, 3.24, brick);
  for (let i = -14; i <= 14; i++) {
    const b = 861 + i;
    block([955.8, 956, b, b + 1], 0.18, 1.29 + Math.sqrt(14.5 ** 2 - i ** 2) / 9.31, porcelain, "exteriorWindow");
  }
  for (const b of [854, 868]) block([955.6, 955.8, b, b + 0.5], 0.18, 2.64, porcelain);
  block([955.6, 955.8, 847, 876], 1.45, 0.06, porcelain);

  // FGHSouthEntrance.MOV, 18-24 s. The brick piers frame the stair opposite the lifts.
  for (const b of [752, 806]) {
    block([731, 737, b, b + 6], 0, 3.3, brick, "solid");
    for (let i = 1; i < 36; i++) block([730.96, 737.04, b - 0.04, b + 6.04], i * 0.09, 0.008, parchment);
  }
  block([731, 737, 758, 808], 2.85, 0.45, oak);
  block([731, 775, 751, 814], 3.25, 0.1, maple);
  block([737, 775, 751, 756], 2.88, 0.37, oak);
  block([733, 774, 751, 814], 0.003, 0.005, cream);
  for (const b of [767, 787, 807]) {
    block([752, 752.5, b, b + 0.5], 2.87, 0.38, silver);
    block([750, 754.5, b - 2, b + 2.5], 2.82, 0.08, porcelain, "glow");
    block([751, 753.5, b - 1, b + 1.5], 2.74, 0.08, cream);
  }
  for (const [lo, hi] of [[762, 768.5], [781.5, 792.5], [805.5, 812]] as const) {
    block([773.6, 774, lo, hi], 0, 2.55, maple);
    for (const h of [0.14, 0.97, 1.04]) block([773.5, 773.6, lo, hi], h, 0.025, oak);
  }
  block([773.6, 774, 762, 812], 2.55, 0.7, maple);
  block([772, 773.6, 762, 812], 2.74, 0.08, porcelain, "glow");
  block([765, 775, 761, 762], 0, 3.25, maple);
  block([773.3, 773.6, 786, 788], 0.93, 0.34, silver);
  for (const h of [1, 1.14]) block([773.1, 773.3, 786.7, 787.3], h, 0.06, graphite);

  // Continuous tiled route to the patio. Keep the classroom doors clear of the maple panels.
  block([733, 764, 640, 751], 0.002, 0.004, parchment);
  block([733, 807, 577, 640], 0.002, 0.004, parchment);
  for (let b = 580; b < 814; b += 6)
    block([733, b < 640 ? 807 : b < 751 ? 764 : 774, b, b + 0.08], 0.009, 0.002, ash);
  for (let a = 736; a < 807; a += 6)
    block([a, a + 0.08, 577, a < 764 ? 814 : 640], 0.009, 0.002, ash);
  block([289, 332, 795, 801], 0.014, 0.004, cream);
  for (const b of [591, 608, 641, 666, 691, 716, 741]) {
    block([748, 749.6, b, b + 1.6], 3.22, 0.04, porcelain, "glow");
    if (b < 640) block([781, 782.6, b, b + 1.6], 3.22, 0.04, porcelain, "glow");
  }
  for (const [lo, hi] of [[587, 619], [631, 638], [650, 735], [747, 751]] as const) {
    block([733, 733.6, lo, hi], 0, 2.45, oak);
    for (const h of [0.1, 0.96, 2.39]) block([733.6, 734, lo, hi], h, 0.07, maple);
  }
  dado(763.5, 745, [627, 683], 6, 618);
  for (const [lo, hi] of [[618, 621], [633, 677], [689, 745]] as const) block([763.6, 764, lo, hi], 1.13, 2.12, sage);
  for (const b of [621, 677]) block([763.6, 764, b, b + 12], 2.4, 0.85, sage);
  block([763.2, 763.6, 694, 731], 1.26, 1.17, oak);
  block([763, 763.2, 695, 730], 1.34, 1.01, parchment);
  for (const b of [647, 659, 671]) {
    block([763.2, 763.6, b, b + 9], 1.37, 0.83, graphite);
    block([763.1, 763.2, b + 0.3, b + 8.7], 1.4, 0.77, porcelain);
    block([763, 763.1, b + 1.4, b + 7.6], 1.53, 0.5, teal);
  }
  for (const [b, h] of [[655, 0.75], [660, 0.9]] as const) {
    block([733, 738, b, b + 4.6], h - 0.25, 0.25, silver, "solid");
    block([734, 737, b + 0.6, b + 4], h, 0.02, metal);
    block([734, 734.5, b + 0.6, b + 1], h, 0.1, silver);
  }

  // North doors, mat and sorting bins. The café is on the right when walking out.
  block([759, 785, 577, 577.5], 0, 2.94, porcelain);
  for (const a of [761.7, 772.7]) {
    block([a, a + 9.6, 577.5, 577.7], 0.2, 2.04, laminate, "exteriorWindow");
    block([a, a + 9.6, 577.5, 577.7], 2.36, 0.46, laminate, "exteriorWindow");
  }
  block([761, 783, 577.7, 578.2], 1, 0.06, silver);
  block([769, 775, 577.5, 578], 2.93, 0.16, [1, 0.08, 0.04, 1], "glow");
  block([761, 783, 580, 593], 0.013, 0.012, graphite);
  for (const [i, color] of [graphite, teal, zinc, seatGrey].entries()) {
    const a = 735 + 5.4 * i;
    block([a, a + 5, 578, 583], 0, 0.89, color, "solid");
    block([a, a + 5, 578, 583], 0.89, 0.08, metal);
    block([a + 1.7, a + 3.3, 583, 583.1], 0.65, 0.12, porcelain);
  }
  // Plan 140A wraps around the east and south edges of 140. Keep the cooler flush
  // with the corridor corner so both cases face the entry mat (34-39 s).
  for (const b of [582, 592, 602]) {
    block([806, 807, b, b + 10], 0, 2.94, graphite);
    block([805.9, 806, b + 0.5, b + 9.5], 0.93, 1.94, sage);
  }
  block([786, 793, 586, 610], 0, 1, walnut, "solid");
  block([786, 802, 610, 617], 0, 1, walnut, "solid");
  block([785.5, 793.5, 585.5, 609.5], 1, 0.07, cream);
  block([785.5, 802.5, 609.5, 617], 1, 0.07, cream);
  block([785.8, 786, 593, 600], 0.17, 0.68, graphite);
  for (const h of [0.32, 0.48, 0.64]) block([785.7, 785.8, 594, 599], h, 0.06, maple);
  block([788, 791, 588, 592], 1.07, 0.33, metal);
  block([787.9, 788, 588.3, 591.7], 1.12, 0.22, silver);
  block([786, 787, 596, 598], 1.07, 0.23, porcelain);
  block([765, 807, 616.6, 617], 0, 3.25, sage);
  for (const [a, end, h, rows] of [[765, 774, 2.11, 5], [774, 786, 1.44, 3]] as const) {
    block([a, end, 610, 616.6], 0, h, graphite, "solid");
    block([a + 0.5, end - 0.5, 609.8, 610], 0.24, h - 0.35, zinc);
    for (let row = 0; row < rows; row++) {
      const y = 0.29 + row * 0.33;
      block([a + 0.5, end - 0.5, 609.5, 609.8], y, 0.04, silver);
      for (let i = 0; i < 5; i++) {
        const x = a + 1 + i * (end - a - 1.5) / 5;
        block([x, x + 0.88, 609.6, 609.8], y + 0.04, rows === 5 ? 0.22 : 0.1, rows === 5 ? prints[(row + i) % prints.length]! : maple);
      }
    }
  }
  block([765.5, 773.5, 609.4, 609.6], 1.95, 0.05, porcelain, "glow");
  block([776, 785, 616.1, 616.6], 1.82, 0.71, graphite);
  for (const h of [1.95, 2.11, 2.27]) block([777, 784, 616, 616.1], h, 0.03, parchment);
  table(759, 611, 6, 6);
  block([755, 759, 613, 617], 0, 0.68, graphite, "solid");

  // The classroom fronts are continuous across the atrium.
  for (const [lo, hi] of [[334, 442], [620, 731]] as const) {
    block([lo, hi, 752.02, 752.3], 0, 3.64, oak);
    for (let start = lo; start < hi - 1; start += 13) {
      const end = Math.min(hi, start + 13);
      for (const [bottom, top] of [
        [0.14, 0.97],
        [1.04, 2.86],
        [2.93, 3.62],
      ] as const)
        block([start + 0.22, end - 0.22, 752.29, 752.44], bottom, top - bottom, maple);
    }
  }
  // FGHAtrium.MOV, 7-15 s. Short steps beside the longer sloped lane.
  parts.push({ rect: [663, 720, 821, 836], y: 0, h: 0.24, uphill: "right", color: galleryStone });
  block([720, 736, 807, 836], 0, 0.24, galleryStone, "platform");
  parts.push({ rect: [736, 757, 807, 836], y: 0, h: 0.24, uphill: "left", color: galleryStone });
  for (const [a, h] of [[714, 0.08], [717, 0.16]] as const) {
    block([a, a + 3, 807, 820], 0, h, galleryStone, "platform");
    block([a, a + 0.35, 807, 820], h, 0.004, ash);
  }
  for (const b of [807, 820]) {
    block([669, 724, b, b + 1], 0, 0.38, maple, "solid");
    block([669, 724, b, b + 1], 0.94, 0.06, silver);
    for (const a of [669, 687, 705, 723]) block([a, a + 0.45, b, b + 0.45], 0.38, 0.56, silver);
  }
  // Bins under the main stair, where it is high enough.
  for (const a of [676, 682, 688]) {
    block([a, a + 5, 799, 805], 0, 0.87, teal, "solid");
    block([a, a + 5, 799, 805], 0.87, 0.09, zinc);
    block([a + 1, a + 4, 800, 804], 0.96, 0.01, metal);
  }

  // Low tables in the window bays, clear of both fishbowl entrances.
  for (const start of [465, 507, 547]) {
    table(start, 827, 12, 5, 0, laminate);
    chair(start + 6, 823, 0, -1, seatGrey, true);
  }
  block([355, 663, 752, 836], 0.001, 0.002, tile);
  // Leave the tiled south aisle and both lecture hall approaches open.
  for (const [lo, hi] of [[377, 471], [496, 566], [590, 663]] as const) {
    block([lo, hi, 752, 797], 0.013, 0.011, fabric);
    for (const edge of [lo, hi]) block([edge - 1, edge + 1, 752, 799], 0.024, 0.003, cream);
  }
  block([355, 663, 797, 800], 0.013, 0.01, cream);
  for (const a of [383, 411, 600, 634]) {
    table(a, 777, 13, 9, 0, walnut);
    for (const x of [a + 3, a + 10]) {
      chair(x, 773, 0, -1, seatGrey, true);
      chair(x, 790, 0, 1, seatGrey, true);
    }
  }
  for (const a of [446, 501, 549, 592]) {
    table(a, 785, 7, 6, 0, walnut);
    for (const seat of [a - 5, a + 12]) armchair(seat, 792, 1);
  }
  for (const a of [513, 533]) armchair(a, 758, -1);
  block([520, 526, 755, 761], 0, 0.48, maple, "solid");
  for (const a of [395, 638]) {
    table(a, 754, 14, 5, 0, walnut);
    chair(a + 7, 763, 0, 1, seatGrey);
  }

  // Fishbowl: pale worktops, perimeter seating and a central group of study tables.
  block([438, 588, 838, 917], 0.008, 0.012, carpet);
  for (let a = 440; a < 588; a += 6) block([a, a + 0.07, 838, 917], 0.02, 0.002, seatGrey);
  for (const a of [451, 485, 545]) {
    for (const b of [858, 887]) {
      table(a, b, 21, 9, 0, porcelain);
      for (const x of [a + 5, a + 16]) {
        chair(x, b - 4, 0, -1, silver, true);
        chair(x, b + 13, 0, 1, silver, true);
      }
    }
    block([a, a + 22, 850, 901], 3.49, 0.05, whitePanel, "glow");
  }
  table(473, 910, 48, 6, 0, porcelain);
  for (const a of [478, 490, 502, 514]) chair(a, 906, 0, -1, silver, true);
  block([438, 588, 838, 917], 3.55, 0.06, projection);
  block([438, 439, 863, 888], 1, 1.26, maple);
  block([439, 439.3, 864, 887], 1.08, 1.1, porcelain);
  // Recessed brick frontage, downlights and paired information screens.
  block([436, 612, 752, 766], 3.41, 0.18, oak);
  block([436, 612, 765, 768], 3.4, 0.7, maple);
  for (const a of [448, 612]) block([a - 2, a + 2, 764, 768], 0, 4.1, silver, "solid");
  for (const a of [452, 480, 508, 536, 564, 592]) block([a, a + 1.6, 760, 761.6], 3.38, 0.04, cream, "glow");
  for (const a of [442, 606]) {
    block([a - 0.6, a + 0.6, 767.8, 768.3], 3.18, 0.28, metal);
    block([a - 6, a + 6, 768, 768.6], 2.47, 0.74, graphite);
    block([a - 5.6, a + 5.6, 768.6, 768.8], 2.52, 0.64, whitePanel, "glow");
    block([a - 5.6, a + 5.6, 768.8, 769], 2.52, 0.1, teal);
  }
  // The fishbowl and 110 share a low white soffit with recessed lights.
  block([347, 731, 818, 836], 3.27, 0.13, whitePanel, "glow");
  for (let a = 365; a < 731; a += 23) block([a, a + 1.4, 824, 825.4], 3.24, 0.04, porcelain, "glow");
  // Bulletin board and continuous chair rail beside 110.
  block([371, 406, 835, 836], 1.06, 1.17, oak);
  block([372, 405, 834.8, 835], 1.13, 1.03, graphite);
  for (const a of [373, 378, 388, 397, 401]) block([a, a + 3, 834.6, 834.8], a % 2 ? 1.24 : 1.69, 0.36, parchment);
  for (const [lo, hi] of [[370, 413], [590, 601], [649, 673], [685, 710]] as const) {
    block([lo, hi, 835.5, 836], 0, 0.9, sage);
    block([lo, hi, 835, 836], 0.9, 0.11, oak);
  }
  // Central control booth separates the two rear access ramps.
  block([499, 563, 701, 727], 0, 4.1, walnut, "solid");
  // Its hall side is the rear wall: two tiers of grey panels in wood trim round a narrow projection window.
  block([499, 563, 700.6, 701], 7 * rise, soffit - 7 * rise, oak);
  for (const [a, b] of [[499, 512], [512, 525], [525, 537], [537, 550], [550, 563]] as const) {
    block([a + 0.5, b - 0.5, 700.3, 700.6], 1.2, 1.05, ash);
    block([a + 0.5, b - 0.5, 700.3, 700.6], 2.35, a === 525 ? 0.6 : 1.17, a === 525 ? graphite : ash);
  }
  block([525.5, 536.5, 700.3, 700.6], 3.05, 0.47, ash);
  for (const a of [484.5, 578.5]) {
    block([a - 10.8, a + 10.8, 728, 729], 2.3, 0.12, maple);
    for (const j of [a - 9.9, a + 9.9]) block([j - 0.9, j + 0.9, 726.2, 729], 0, 2.3, oak);
  }
  for (const a of [438, 479, 503, 518, 548, 569, 587]) block([a, a + 1, 835.8, 838.2], 0, 4.08, metal);
  block([438, 588, 835.7, 838.3], 2.25, 0.09, metal);

  // Gently bowed writing benches, side aisles and a raised rear crossover.
  for (const [start, end] of [
    [445, 464],
    [598, 608],
  ] as const) {
    parts.push({ rect: [start, end, 591, 693], y: 0, h: 7 * rise, color: fabric, uphill: "bottom" });
  }
  // The east aisle widens only after it clears room 138.
  const aisleRise = 7 * rise * (650 - 591) / (693 - 591);
  parts.push({ rect: [608, 618, 650, 693], y: aisleRise, h: 7 * rise - aisleRise, color: fabric, uphill: "bottom" });
  // The aisles follow the widening rows, then level off behind the rear row.
  for (const [a, b, end] of [
    [464, 472, 665],
    [472, 480, 625],
    [590, 598, 665],
    [582, 590, 625],
  ] as const) {
    parts.push({ rect: [a, b, 591, end], y: 0, h: (7 * rise * (end - 591)) / 102, color: fabric, uphill: "bottom" });
  }
  for (const [a, b, left, right] of [[445, 466, 466, 499], [596, 618, 563, 596]] as const) {
    block([a, b, 693, 716], 0, 7 * rise, fabric, "platform");
    parts.push({ rect: [left, right, 701, 721], y: 0, h: 7 * rise, color: fabric, uphill: "top" });
  }
  for (const rect of [[445, 608, 548, 716], [608, 618, 650, 716]] as const) block(rect, 4.075, 0.015, [0.67, 0.69, 0.83, 1], "glow");
  // The flat band above the screen joins the two soffits.
  block([480, 582, 548, 575], soffit, 4.08 - soffit, cream);
  for (const a of [519, 543]) for (const b of [592, 632, 672]) block([a - 1, a + 1, b - 1, b + 1], 4.03, 0.04, cream, "glow");
  block([446, 608, 549, 591], 0.005, 0.012, linoleum);
  block([446, 608, 591, 716], 0.005, 0.012, fabric);
  block([474, 589, 716, 729], 0.005, 0.012, fabric);
  // Oak round the two front service doors.
  for (const a of [477.9, 581.7]) {
    block([a, a + 2.4, 568, 581.2], 2.3, oakTop - 2.3, oak);
    for (const [from, to] of [[568, 570], [580, 581.2]] as const) block([a, a + 2.4, from, to], 0, 2.3, oak);
  }
  // Oak below and plaster above show either side of the screen.
  block([446, 608, 548.1, 549], 0, 0.92, oak);
  block([446, 608, 548.1, 548.8], 0.92, soffit - 0.92, cream);
  block([446, 608, 548.1, 549], 2.08, 0.14, oak);
  block([508, 554, 549, 550], 0.88, 2.73, metal);
  const { screen } = LECTURE_HALL_134;
  block([...screen.a, 550, screen.b], screen.y, screen.h, projection, "glow");
  // Lectern in two heights, with raised panels toward the seats.
  for (const [a, b, top, panels] of [[554, 570, 1.12, 2], [570, 578, 0.88, 1]] as const) {
    block([a, b, 572, 580], 0, top, oak, "solid");
    block([a - 0.4, b + 0.4, 571.6, 580.6], top, 0.05, a === 554 ? oak : graphite);
    const wide = (b - a) / panels;
    for (let i = 0; i < panels; i++) for (const y of [0.12, top / 2 + 0.05])
      block([a + i * wide + 0.8, a + (i + 1) * wide - 0.8, 580, 580.3], y, top / 2 - 0.15, maple);
  }
  // The 120 chairs fan out from the screen. Preserve the passage behind the last row.
  rows.forEach((b, row) => {
    const width = widths[row]!,
      base = row * rise;
    const count = [8, 12, 14, 15, 16, 17, 18, 20][row]!;
    for (let i = 0; i < count; i++) {
      const dx = (((i + 0.5) * 2) / count - 1) * width,
        a = 531 + dx,
        front = bow(row, dx);
      chair(a, front + 8.4, base);
      if (i % 2 === 0) {
        block([a - 1.25, a + 1.25, front + 1, front + 2], base + 0.78, 0.014, graphite);
        block([a - 0.45, a + 0.45, front + 2, front + 3], base, 0.7, metal);
      }
    }
    for (const side of [-1, 1]) {
      const a = 531 + side * (48 + (b - 568) * 0.257);
      block([a - 0.45, a + 0.45, b, b + 2], base + 0.2, 0.1, cream, "glow");
    }
  });
  block([464, 598, 698, 701], 0, 7 * rise, carpet, "platform");
  table(512, 562, 17, 7, 0, laminate);
  block([559, 565, 574, 575], 1.17, 0.36, graphite);
  block([528, 534, 631, 636], 3.47, 0.22, porcelain);
  block([530, 531, 632, 633], 3.69, 0.37, metal);

  // Motorsports 131, from the doorway. Keep the aisle between the benches and the south counter open.
  const yellow: Tint = [1, 0.79, 0.025, 1];
  for (const a of [205, 240]) {
    block([a, a + 30, 756, 768], 0.84, 0.11, graphite, "solid");
    for (const leg of [a + 1, a + 27]) {
      for (const b of [757, 766]) block([leg, leg + 1.1, b, b + 1.1], 0, 0.84, yellow);
      block([leg, leg + 1.1, 756, 768], 0.04, 0.08, metal);
    }
    block([a, a + 30, 785, 789], 0, 0.92, zinc, "solid");
    block([a, a + 30, 784, 789], 0.92, 0.07, maple);
  }
  for (const b of [692, 710, 728, 746, 761, 777]) {
    block([196, 286, b, b + 2], 3.71, 0.22, silver);
    block([198, 284, b, b + 1.6], 3.63, 0.08, porcelain, "glow");
  }
  for (const a of [206, 229, 252, 275]) block([a, a + 3, 682, 789], 3.94, 0.15, porcelain);
  // Tool drawers, parts trays and pegboards behind the stools.
  for (const a of [206, 242, 261]) {
    block([a, a + 8, 783.9, 784.8], 0.99, 0.46, graphite);
    for (const h of [1.1, 1.25, 1.4]) block([a + 1, a + 7, 783.7, 783.9], h, 0.025, silver);
    block([a, a + 8, 788.2, 788.8], 1.5, 0.78, ash);
    for (const dx of [1, 3, 5, 7]) block([a + dx, a + dx + 0.45, 787.8, 788.2], 1.65, dx % 3 ? 0.32 : 0.48, metal);
  }
  for (const a of [208, 219, 227]) {
    block([a, a + 6, 759, 765], 0.95, 0.14, zinc);
    block([a + 1, a + 4, 760, 764], 1.09, 0.12, silver);
  }
  // Machine enclosure and parts racks along the right side of the shop.
  block([236, 257, 731, 744], 0, 2.23, porcelain, "solid");
  block([240, 253, 744, 744.4], 0.94, 1.06, graphite);
  block([253, 256, 744, 744.5], 1.22, 0.56, metal);
  block([257, 258, 731, 748], 0, 2.25, graphite, "solid");
  for (const b of [684, 733, 785]) {
    for (const a of [201, 228, 255, 281]) block([a, a + 1, b, b + 1], 0, 3.52, metal);
    for (const h of [2.4, 3.02]) {
      block([201, 282, b - 2, b + 3], h, 0.07, metal);
      for (let a = 202; a < 277; a += 8)
        block([a, a + 7, b - 1.8, b + 2.8], h + 0.07, 0.39, a % 3 ? graphite : zinc);
    }
  }
  for (const a of [204, 238]) table(a, 701, 25, 9, 0, graphite);
  // The roller shutter to the machine shop is down. IMG_0685 shows it in the wall opposite the door.
  block([195, 195.5, 756, 785], 0, 2.9, zinc);
  for (let slat = 1; slat < 20; slat++) block([195.5, 195.7, 756, 785], slat * 0.145, 0.02, metal);
  for (const b of [755, 785]) block([195, 196, b, b + 1], 0, 2.9, metal);
  block([195, 198, 755, 786], 2.9, 0.42, metal);
  for (const a of [203, 219, 235, 251, 267]) {
    block([a, a + 7, 783, 783.3], 2.5, 0.12, parchment);
    block([a, a + 7, 735.8, 736.1], 2.5, 0.12, parchment);
  }
  // Ground-floor E3 opens onto the tiled hall, opposite 131.
  for (const [lo, hi] of [[762, 768.5], [781.5, 789]] as const) {
    block([334, 335, lo, hi], 0, 2.92, maple);
    for (const h of [0.12, 0.91, 1.03]) block([333.8, 334, lo, hi], h, 0.025, oak);
  }
  block([334, 335, 768.5, 781.5], 2.4, 0.52, maple);
  block([333.6, 334, 784, 786], 0.98, 0.34, silver);
  block([333.4, 333.6, 784.6, 785.4], 1.1, 0.08, graphite);
  for (const [lo, hi] of [[651, 734], [746, 751]] as const) {
    block([331.4, 332, lo, hi], 0, 2.8, maple);
    for (const h of [0.92, 1.04]) block([331.3, 331.4, lo, hi], h, 0.02, oak);
  }
  // Jacobs 172: two banks with a central aisle and clear approaches to all three doors.
  for (const a of [880, 922]) for (const b of [94, 113, 132, 151]) {
    table(a, b, 22, 7, 0, laminate);
    for (const seat of [a + 5, a + 17]) chair(seat, b + 11, 0, 1, seatGrey, true);
  }
  block([889, 937, 55, 56], 0.88, 1.65, oak);
  block([890, 936, 56, 56.3], 0.96, 1.49, porcelain);
  // Flat classrooms, screen wall, chair rail, rows of paired desks and pendant lights.
  for (const [a, c, b, d] of [
    [328, 436, 838, 917],
    [334, 441, 651, 750],
    [621, 731, 650, 750],
    [610, 731, 548, 648],
    [366, 443, 548, 631],
  ] as const) {
    const tablet = b === 548 && c === 731;
    block([a, c, b, d], 0.003, 0.012, tablet ? parchment : carpet);
    if (!tablet) {
      for (let k = a + 5.6; k < c; k += 5.6) block([k, k + 0.09, b, d], 0.015, 0.002, seatGrey);
      for (let k = b + 5.6; k < d; k += 5.6) block([a, c, k, k + 0.09], 0.015, 0.002, seatGrey);
    }
    const frontEnd = tablet ? 694 : c;
    const centre = (a + frontEnd) / 2;
    if (tablet) {
      block([694, 731, 562, 618], 0, 4.09, zinc, "solid");
      block([694, 731, 618, 618.6], 0.9, 0.095, maple);
      block([694, 731, 618, 618.4], 0, 0.13, metal);
    }
    block([a, c, b, d], 4.075, 0.015, whitePanel, "glow");
    for (let line = b + 10; line < d; line += 10) block([a, c, line, line + 0.16], 4.06, 0.012, silver);
    for (let line = a + 10; line < c; line += 10) block([line, line + 0.16, b, d], 4.06, 0.012, silver);
    for (const line of [b + 17, d - 20]) block([a, c, line, line + 4], 3.9, 0.16, cream);
    // Suspended projector, teaching station, wall boards and acoustic panels.
    block([centre - 2.6, centre + 2.6, b + 37, b + 41], 3.43, 0.19, porcelain);
    block([centre - 0.45, centre + 0.45, b + 38, b + 39], 3.62, 0.44, metal);
    block([centre + 1, centre + 2, b + 36.7, b + 37], 3.46, 0.1, metal);
    const podium = a === 328 ? a + 12 : frontEnd - 16;
    block([podium, podium + 9, b + 6, b + 12], 0, 1.06, oak, "solid");
    block([podium - 0.5, podium + 9.5, b + 5.5, b + 12.5], 1.06, 0.055, graphite);
    block([podium + 1, podium + 6, b + 9, b + 10], 1.115, 0.38, metal);
    for (const [side, rail] of [[a + 0.1, a + 0.5], [frontEnd - 0.8, frontEnd - 1]] as const) {
      const stop = tablet ? (side > a + 1 ? 618 : d) : d - 18;
      if (a === 328 && side < a + 1) continue;
      block([rail, rail + 0.5, b, stop], 0.94, 0.08, oak);
      block([side, side + 0.7, b, stop], 0, 0.92, tablet ? zinc : sage);
      block([side, side + 0.7, b, stop], 1.02, 2.1, tablet ? zinc : silver);
      for (let k = b + 14; k < stop; k += 14) block([side - 0.05, side + 0.75, k, k + 0.19], 1.02, 2.1, ash);
      block([side - 0.1, side + 0.8, b + 5, Math.min(stop, b + 40)], 1.19, 1.41, oak);
      block([side - 0.16, side + 0.86, b + 6, Math.min(stop, b + 39)], 1.26, 1.27, porcelain);
    }
    block([a + 6, a + 10, b + 1, b + 1.6], 2.75, 0.43, graphite);
    block([a + 6.3, a + 9.7, b + 1.6, b + 1.7], 2.78, 0.37, porcelain);
    block([a + 7.9, a + 8.1, b + 1.7, b + 1.8], 2.96, 0.15, metal);
    block([a + 8, a + 9, b + 1.7, b + 1.8], 2.95, 0.022, metal);
    const panelStart = a, panelEnd = a === 328 ? 420 : frontEnd;
    block([panelStart, panelEnd, b + 0.3, b + 1], 0, 1.03, oak);
    for (let left = panelStart; left < panelEnd - 2; left += 12) {
      block([left + 0.4, Math.min(left + 11.6, panelEnd - 0.4), b + 1, b + 1.2], 0.12, 0.8, maple);
    }
    for (const [l, r] of [
      [panelStart, centre - 23],
      [centre + 23, panelEnd],
    ] as const) {
      if (r - l < 2) continue;
      block([l, r, b + 0.3, b + 1], 1.03, 1.69, oak);
      block([l + 0.5, r - 0.5, b + 1, b + 1.3], 1.12, 1.51, porcelain);
    }
    block([centre - 23, centre + 23, b + 1, b + 2], 1.08, 2.12, metal);
    block([centre - 22, centre + 22, b + 2, b + 2.3], 1.16, 1.96, projection, "glow");
    if (tablet) {
      // The smaller teaching room has individual blue-grey tablet chairs.
      for (let row = b + 26; row < d - 15; row += 13)
        for (const left of [a + 11, centre + 7]) {
          for (let col = left; col < left + 24; col += 8) {
            chair(col, row, 0, 1, zinc);
            block([col + 2, col + 2.6, row - 3, row + 1], 0.4, 0.29, metal);
            block([col - 0.7, col + 3, row - 4, row - 1], 0.69, 0.055, laminate, "solid");
          }
        }
      continue;
    }
    // Long pale folding tables in two banks with a centre aisle and clear door approaches.
    const span = (c - a - (c === 731 ? 46 : 36)) / 2;
    for (const col of [a + 11, centre + 7]) {
      const places = Math.floor(span / 8);
      for (let row = b + 22; row < d - 19; row += 14) {
        for (const offset of [0, span / 2]) table(col + offset, row, span / 2, 5, 0, laminate);
        for (let i = 0; i < places; i++) chair(col + ((i + 0.5) * span) / places, row + 9);
      }
      block([col, col + 2, b + 12, d - 13], 3.8, 0.08, cream, "glow");
    }
  }
  return parts;
}

const westLift: PlanFixture[] = [
  ...[768.5, 780.5].map((b): PlanFixture => ({ rect: [366, 367, b, b + 1], y: 0, h: 2.55, color: oak })),
  { rect: [366, 367, 768.5, 781.5], y: 2.4, h: 0.15, color: oak },
  { rect: [366, 366.5, 783, 785], y: 0.93, h: 0.34, color: silver },
  { rect: [366.5, 366.7, 783.7, 784.3], y: 1.04, h: 0.06, color: graphite },
];

const ground: PlanFloor = {
  id: "1",
  y: 0,
  slabs: [...shell, ...stairBays, [282, 327, 539, 592]],
  ...architecture(1),
  fixtures: fittings(1),
  furniture: [
    ...[214, 235, 258].map(a => ({ kind: "stool" as const, at: [a, 781] as PlanPoint, turn: 180, color: graphite })),
    { kind: "bin", at: [323, 886], color: [0.11, 0.17, 0.42, 1] },
    { kind: "bin", at: [273, 767], size: [0.48, 0.5, 0.85], color: ash },
  ],
  areas: [
    { rect: [195, 287, 681, 789], floor: { kind: "concrete", color: silver }, wall: { kind: "paint", color: shopPaint } },
    ...([[288, 335, 620, 837], [282, 327, 837, 906]] as const).map(rect => ({ rect, floor: { kind: "tile" as const, size: 0.6, color: parchment },
      ceiling: { kind: "tile" as const, long: true, height: 3.25, lights: { kind: "can" as const, every: [2.3, 2.4] as const } },
      wall: { kind: "paint" as const, color: sage }, bands: [{ from: 0.88, to: 0.98, color: maple }] })),
    { rect: [335, 347, 789, 837], floor: { kind: "tile", size: 0.6, color: parchment }, ceiling: { kind: "tile", long: true, height: 3.25 } },
    { rect: [733, 807, 577, 751], ceiling: { kind: "tile", long: true, height: 3.25 } },
    { rect: [113, 281, 906, 1061], floor: { kind: "tile", size: 0.6, color: parchment }, base: { color: oak }, ceiling: { kind: "tile", long: true, lights: { kind: "panel", every: [4, 4] } } },
    { rect: [868, 957, 55, 183], ceiling: { kind: "tile", long: true, lights: { kind: "panel", every: [3, 3] } } },
    { rect: [927, 957, 265, 840], floor: { kind: "tile", size: 0.6, color: parchment }, ceiling: { kind: "tile", long: true } },
  ],
  openAbove: [voidRect],
  walls: [
    ...westPerimeter,
    ...centrePerimeter,
    ...lifts,
    x(1095, 151, 229, exit("Southwest", 202)),
    // Carry the vestibule to the exterior landing at the head of the court steps.
    x(539, 282, 327, { ...exit("North court", 303), glazed: true }),
    y(282, 539, 575),
    y(327, 539, 547),
    x(906, 282, 327, { ...exit("West lobby", 309, 26), glazed: true }),
    x(918, 327, 732, exit("Patio", 533, 22), ...[452, 480, 506, 558, 579].map(exteriorBay)),
    x(576, 732, 808, exteriorBay(746), exit("North lobby", 772, 22), exteriorBay(795)),
    x(883, 732, 958, exit("Tower", 835)),
    y(808, 2, 576, exit("Jacobs north", 74), exit("Jacobs west", 260), exteriorBay(282)),
    ...northTower, y(958, 122, 883, exit("Jacobs east", 248), ...[327, 406, 485, 564, 643, 722, 801].map(exteriorBay)),
    // West wing and the vestibule beyond 110.
    x(905, 112, 282, door(190, 25)),
    x(1000, 112, 282, hinged("Southwest hall", 186, 17), hinged("Southwest hall", 267, 16)),
    y(194, 619, 846, shut(672), shut(803)),
    x(680, 194, 288),
    x(790, 194, 288),
    y(288, 645, 846, { kind: "fullGlass", a: 746, b: 769 },
      { ...hinged("131", 776, 11), sign: { text: "131", on: "right" } }, { kind: "fullGlass", a: 782, b: 788 }, shut(812)),
    x(619, 112, 288, door(223, 27)),
    x(846, 112, 288),
    x(871, 112, 282, shut(169), shut(238)),
    // Ready 27 F1. The cross hall ends at 129. The two larger rooms open
    // sideways into the recessed entrances either side of the auditorium.
    x(632, 327, 444, shut(354), hinged("129", 371)),
    y(365, 547, 632),
    y(444, 547, 650, hinged("129", 625)),
    x(650, 333, 459, shut(449)),
    y(333, 650, 751, hinged("132", 740)),
    x(751, 333, 442),
    y(442, 650, 751, hinged("132", 739)),
    y(479, 568, 581, shut(575)),
    y(583, 568, 581, shut(575)),
    x(727, 474, 495, hinged("134", 484.5, 17)),
    x(727, 568, 589, hinged("134", 578.5, 17)),
    x(751, 620, 732),
    x(649, 605, 732, shut(615)),
    y(609, 547, 649),
    y(732, 576, 649, hinged("138", 625), hinged("138", 643)),
    y(732, 649, 751, hinged("136", 741)),
    y(620, 649, 751, hinged("136", 739)),
    // South classroom, lounge and reception.
    // IMG_0685, 0 s: a glazed screen from the lift to 110, with the paired doors in it.
    { ...y(347, 789, 837, hinged("Atrium", 827, 18)), style: "glass" },
    x(837, 327, 437, hinged("110", 427), { kind: "fullGlass", a: 348, b: 370 }, { kind: "fullGlass", a: 414, b: 421 }),
    y(327, 837, 906, hinged("110", 847)),
    y(437, 837, 918),
    { ...x(837, 437, 589, hinged("lounge", 495), door(533, 18)), style: "glass" },
    y(589, 837, 918),
    y(732, 837, 883),
    x(837, 589, 732, shut(607), { kind: "fullGlass", a: 614, b: 637 }, shut(643), shut(679), shut(716)),
    // The café opens directly onto the hallway to the elevators.
    y(765, 618, 745, shut(627), shut(683)),
    x(618, 765, 808),
    x(745, 765, 808),
    y(808, 576, 813, shut(630), shut(703)),
    x(813, 808, 882, shut(835)),
    y(846, 813, 847),
    x(847, 846, 926),
    x(264, 882, 926),
    y(926, 264, 847, ...[311, 379, 461, 547, 632, 713, 805].map(shut)),
    y(882, 264, 813, ...[337, 391, 457, 527, 601, 675, 757].map(shut)),
    x(299, 808, 882),
    x(232, 808, 958, door(881, 23)),
    // Jacobs 172 opens onto the north lobby, west room and south corridor.
    x(54, 808, 958, shut(849), shut(884)),
    x(95, 808, 867, shut(821), shut(844)),
    y(867, 54, 184, hinged("172", 74, 20), hinged("172", 160, 20)),
    x(184, 808, 958, hinged("172", 873)),
    y(862, 184, 212, shut(206)),
    x(212, 808, 862),
    y(898, 192, 232, shut(202), door(222, 16)),
    x(192, 898, 958),
  ],
  rooms: [
    room("Atrium", 520, 795),
    room("Lecture Hall 134", 529, 580),
    room("132", 386, 730),
    room("136", 676, 730),
    room("138", 652, 630),
    room("129", 397, 612),
    room("110", 386, 853),
    room("Student lounge", 513, 861),
    room("West hall", 308, 797),
    room("Southwest hall", 190, 987),
    room("Jacobs", 946, 524),
    room("172", 912, 133),
    room("Tower lobby", 835, 860),
    room("North lobby", 770, 597),
    room("Café", 781, 603),
    room("Motorsports 131", 265, 776),
    room("131 rear benches", 246, 720),
  ],
  lights: [
    [399, 800],
    [615, 758],
    [518, 796],
    [549, 869],
    [529, 603],
    [380, 702],
    [671, 693],
    [516, 880],
    [308, 718],
    [311, 772],
    [246, 765],
    [232, 708],
    [912, 121],
    [190, 950],
    [905, 247],
    [940, 576],
    [760, 740],
    [750, 682],
    [777, 600],
    [754, 786],
    [796, 833],
    [838, 860],
    [904, 865],
  ],
};
// The upper floors share the gallery, two bridges, and Jacobs' double-loaded corridor.

function gallery(third: boolean): PlanFloor {
  const front = third ? 772 : 735;
  const northHall = third ? 627 : 619;
  const offices = (start: number, count: number, spacing: number) => Array.from({ length: count }, (_, i) => shut(start + i * spacing));
  // IMG_4662 shows banks of three lights and narrow sidelights flanking the office doors.
  const galleryFront = (start: number, count: number, pitch: number, firstBay: number, bays: number): PlanOpening[] => {
    const doors = offices(start, count, pitch).map((d, i) => (i < bays ? hinged("office", start + i * pitch) : d));
    if (third) return [...doors, ...Array.from({ length: bays }, (_, i) => windowBay(firstBay + i * pitch))];
    const glass = (a: number, b: number): PlanOpening => ({ kind: "fullGlass", a, b });
    return [
      ...doors.flatMap((d) => [glass(d.a - 5, d.a), d, glass(d.b, d.b + 5)]),
      ...Array.from({ length: bays }, (_, i) => {
        const centre = firstBay + i * pitch;
        return glass(centre - 12, centre + 12);
      }),
    ];
  };
  return {
    ...architecture(third ? 3 : 2),
    fixtures: [...fittings(third ? 3 : 2), ...westLift],
    areas: [
      { rect: [327, 900, 604, 627], floor: { kind: "tile", size: 0.6, color: parchment }, ceiling: { kind: "tile", long: true, lights: { kind: "panel", every: [3.6, 2.4] } } },
      { rect: [113, 281, 576, 1061], floor: { kind: "tile", size: 0.6, color: parchment }, base: { color: oak }, ceiling: { kind: "tile", long: true, lights: { kind: "panel", every: [4, 4] } } },
      { rect: [328, 390, 628, 849], floor: { kind: "tile", size: 0.6, color: parchment } },
      { rect: [715, 807, 628, 849], floor: { kind: "tile", size: 0.6, color: parchment } },
      { rect: [327, 808, 627, 850], ceiling: { kind: "tile", long: true } },
      { rect: [870, 901, 110, 883], floor: { kind: "tile", size: 0.6, color: parchment }, ceiling: { kind: "tile", long: true } },
      { rect: [395, 440, 785, 828], wall: { kind: "paint", color: teal } },
    ],
    id: third ? "3" : "2",
    y: third ? 8.5 : 4.25,
    slabs: [
      ...(third ? [] : shell.slice(0, 3)),
      [327, 732, 547, third ? 772 : 768],
      [327, 440, third ? 772 : 768, 816],
      [667, 732, third ? 772 : 768, 816],
      [327, 732, 816, 918],
      ...shell.slice(4), ...stairBays,
    ],
    ...(third ? { canopy: [voidRect] } : { openAbove: [voidRect] }),
    walls: [
      ...(third
        ? [y(327, 547, 918)]
        : [
            ...westPerimeter,
            x(1095, 151, 229),
            x(592, 282, 327),
            x(906, 282, 327),
            y(195, 575, 1062, ...offices(640, 9, 46)),
            y(220, 650, 823, shut(706), shut(770)),
            y(220, 849, 1062, ...offices(875, 4, 49)),
            x(650, 220, 310, shut(271)),
            x(823, 220, 310, shut(260)),
            x(849, 220, 327, shut(277)),
          ]),
      ...centrePerimeter,
      x(576, 732, 808, exteriorBay(772)),
      x(918, 327, 732),
      x(883, 732, 958),
      y(808, 2, 576, exteriorBay(282)),
      ...northTower, y(958, 122, 883),
      ...lifts,
      // Office banks on both sides of the atrium, and cross halls to Jacobs.
      x(604, 365, 870, ...offices(381, 12, 30), shut(836)),
      y(365, 547, 604),
      x(northHall, third ? 327 : 220, 870, ...offices(398, 6, 65)),
      y(390, northHall, front, shut(660), shut(717)),
      y(739, northHall, front, shut(661), shut(719)),
      x(front, 390, 739, ...(third
        ? Array.from({ length: 11 }, (_, i): PlanOpening => ({ kind: "window", a: 421 + i * 28, b: 435 + i * 28, head: 3.3 }))
        : galleryFront(401, 6, 56, 428, 5))),
      // Enclosed washrooms leave a clear cross corridor on the classroom side.
      ...([[337, 368], [763, 794]] as const).flatMap(([left, right]) => [
        x(640, left, right), x(735, left, right), x(687, left, right),
        y(left, 640, 735, ...(left === 763 ? [shut(654), shut(720)] : [])),
        y(right, 640, 735, ...(left === 337 ? [shut(654), shut(720)] : [])),
      ]),
      x(785, 395, 440),
      y(395, 785, 828, door(805, 13)),
      x(828, 395, 440, { kind: "fullGlass", a: 398, b: 437 }),
      y(440, 785, 828, { kind: "fullGlass", a: 788, b: 825 }),
      x(850, 327, 870, ...galleryFront(349, 8, 67, 380, 6)),
      y(870, 110, 604, ...offices(130, 4, 33), door(281, 36), ...offices(325, 8, 36)),
      x(262, 808, 870),
      x(301, 808, 870),
      y(870, 604, 627, door(615, 17)),
      y(870, 627, 820, ...offices(643, 5, 38)),
      x(820, 808, 870, shut(842)),
      y(808, 627, 820, shut(681), shut(743)),
      y(901, 110, 883, door(130, 18), ...offices(175, 19, 37)),
      x(110, 808, 901, door(885, 21)),
      x(54, 808, 958, shut(845), shut(900)),
      { ...y(667, 768, 772), style: "rail" },
      { ...y(667, 806, 816), style: "rail" },
    ],
    rooms: [
      ...(third ? [] : [room("Gallery", 547, 757)]),
      room("West bridge", 403, 805),
      room("East bridge", 750, 792),
      room("North hall", 796, third ? 615 : 611),
      room("Jacobs", 885, 476),
      room("South hall", 511, 834),
      ...(third ? [] : [room("West wing", 207, 957)]),
    ],
    lights: [
      [420, 793],
      [747, 790],
      [554, third ? 746 : 757],
      [554, 833],
      [346, 614],
      [698, 614],
      [885, 170],
      [885, 423],
      [885, 716],
      [third ? 392 : 177, 835],
    ],
  };
}

const basement: PlanFloor = {
  id: "B",
  y: -3.7,
  slabs: [[119, 282, 575, 670]],
  walls: [x(575, 119, 282), y(119, 575, 670), y(282, 575, 670, shut(636)), x(670, 119, 282, shut(227)), x(616, 119, 251, shut(199))],
  finish: { floor: { kind: "concrete" }, base: { color: metal }, ceiling: { kind: "tile", long: true } },
  rooms: [room("Service hall", 144, 645)],
  lights: [[159, 644], [261, 644]],
};
export const FEATHERINGILL_INTERIOR: InteriorPlan = {
  slug: "featheringill-hall",
  networkRoom: "featheringill-hall",
  buildingId: "way/178414029",
  landmark: "Featheringill / Jacobs Hall",
  elevation: 1600,
  grid: 5.9,
  dividedDoorGlass: true,
  storey: 4.25,
  frame: { px: [808, 2], uw: [-309.6, 36.4], pxPerM: 9.31, top: "+u" },
  finish: { floor: galleryStone, wall: [0.92, 0.91, 0.9, 1], stair: silver, rail: metal, door: oak, ceiling: [1, 1, 1, 1] },
  floors: [basement, ground, gallery(false), gallery(true)],
  elevators: [
    { car: "E1", at: [775, 775], faces: "left", floors: ["1", "2", "3"] },
    { car: "E2", at: [775, 799], faces: "left", floors: ["1", "2", "3"] },
    { car: "E3", at: [336, 775], faces: "left", floors: ["1"] },
    { car: "E3", at: [365, 775], faces: "right", floors: ["2", "3"] },
  ],
  stairs: [
    { from: "B", to: "1", rect: serviceStair, up: "left", shape: "switchback", core: "rail" },
    ...["1", "2"].flatMap((from) => {
      const flight = { from, to: String(Number(from) + 1), shape: "switchback" } as const;
      return [
        { ...flight, rect: mainStair, openSteel: stairFinish, up: "left" as const },
        { ...flight, rect: jacobsStair, up: "left" as const },
        { ...flight, rect: northStair, up: "top" as const, core: "rail" as const },
        { ...flight, rect: westStair, up: "top" as const },
      ];
    }),
    // Leave a full landing beside the southwest exit. The flight direction is inferred.
    { from: "1", to: "2", rect: [152, 192, 1063, 1094], up: "left", shape: "switchback" },
  ],
};
