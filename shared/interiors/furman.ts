// Furman Hall (READY 15). Each drawing retains its own pixel frame. Registered at
// the cross hall and the stair, with scale checked against room areas and the wings.
// The fourth sheet contains just the little plant room above the entrance.
// Door leaves missing in the drawings, heights, and interior finishes away from
// photographed classrooms are estimates. The fire escapes are outside the model.
import type {
  InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanFrame, PlanOpening,
  PlanPoint, PlanPrism, PlanPathWall, PlanRect, PlanRoom, PlanSign, PlanStair, PlanTube, Side,
} from "../interiorPlan";
import type { FinishArea } from "../interiorFinishes";
import { outlineWalls, type OutlineGap } from "../planOutline";
import { academicView } from "./academicView";
import { furnishAcademic, type AcademicRoom } from "./academic";

type Color = PlanFixture["color"];
type Use = AcademicRoom["kind"];
const maple: Color = [0.75, 0.51, 0.28, 1], brass: Color = [0.76, 0.54, 0.24, 1];
const oak: Color = [0.36, 0.19, 0.11, 1], charcoal: Color = [0.13, 0.12, 0.13, 1];
const chalk: Color = [0.92, 0.91, 0.85, 1], steel: Color = [0.34, 0.35, 0.36, 1];
const stone: Color = [0.72, 0.65, 0.54, 1], lamp: Color = [1, 0.96, 0.9, 1];
const frame = (x: number, y: number, pxPerM: number): PlanFrame =>
  ({ px: [x, y], uw: [96.5, 99.2], top: "-w", pxPerM });
const entry = frame(1000, 1095, 31.6);
const basement = frame(977, 1010, 38.8);
const second = frame(1000, 1014, 39.2);
const third = frame(1000, 1008, 39);
const tower = frame(1000, 884, 46);
const door = (at: number, width: number, name?: string): PlanOpening =>
  ({ a: at - width / 2, b: at + width / 2, kind: "door", name });
const shut = (at: number, width: number): PlanOpening => ({ ...door(at, width), kind: "shut" });
const exit = (dir: "x" | "y", at: number, pos: number, width: number, name: string): OutlineGap =>
  ({ dir, at, a: pos - width / 2, b: pos + width / 2, kind: "exit", name });
const windows = (dir: "x" | "y", at: number, width: number, ...positions: number[]): OutlineGap[] =>
  positions.map((p) => ({ dir, at, a: p - width / 2, b: p + width / 2, kind: "window" }));

// One set of drawing primitives for the four different sheet scales.
function storey(id: string, y: number, height: number, frame: PlanFrame, slabs: PlanRect[], gaps: OutlineGap[]) {
  const s = frame.pxPerM;
  // The sash above the radiator continues to the high transom in the
  // classroom photographs. Keep the upper lights transparent too.
  const wingEnds = id === "1" ? [276, 1723] : [103, 1897];
  for (const o of gaps) {
    if (o.kind === "window" && o.dir === "y" && wingEnds.includes(o.at))
      o.head = height - 0.55;
  }
  const walls = outlineWalls(slabs, s * 0.42, gaps);
  const areas: FinishArea[] = [];
  const paths: PlanPathWall[] = [], prisms: PlanPrism[] = [];
  const fixtures: PlanFixture[] = [], rooms: PlanRoom[] = [], furniture: AcademicRoom[] = [];
  const beams: PlanBeam[] = [], tubes: PlanTube[] = [], signs: PlanSign[] = [];
  const x = (at: number, from: number, to: number, ...openings: PlanOpening[]) =>
    walls.push({ dir: "x", at, from, to, t: s * 0.13, openings });
  const v = (at: number, from: number, to: number, ...openings: PlanOpening[]) =>
    walls.push({ dir: "y", at, from, to, t: s * 0.13, openings });
  const d = (centre: number, label?: string) => door(centre, 1.02 * s, label);
  const mark = (name: string, x: number, y: number) => rooms.push({ name, at: [x, y] });
  const use = (name: string, rect: PlanRect, front: Side, kind: Use = "office") => {
    // The narrow rooms take a seminar table with chairs on both sides. Keep
    // the walking target in the aisle by the door, away from the worktop.
    if (kind === "seminar" && ["001A", "003", "004", "226", "330"].includes(name)) {
      const [l, r, t, b] = rect;
      const small = name === "004", lab = name === "003";
      const cx = small ? r - 1.23 * s : (l + r) / 2, cy = (t + b) / 2, half = Math.min((b - t - 1.8 * s) / 2, 1.72 * s);
      const cloth: Color = name === "330" ? [0.39, 0.18, 0.27, 1] : steel;
      const east = name === "330" || name === "226" ? 1672 : r;
      areas.push({ rect: lab ? [466, 636, 274, 704] : [l, east, t, b],
        floor: { kind: "carpetTile", color: id === "B" ? [0.44, 0.39, 0.34, 1] : [0.31, 0.32, 0.34, 1] }, ceiling: { kind: "tile", long: true } });
      if (small)
        box([l + 2, l + 4, t + 3, b - 3], 0, height - 0.15, [0.56, 0.34, 0.26, 1]).brickFace = "right";
      if (name === "330" || name === "226") {
        // Brick returns surround the exterior sash. Its masonry is thicker than
        // the corridor partitions, so the veneer starts at the inner face.
        for (const [a, b] of [[279, 326], [402, 507]] as const)
          box([l + 8, l + 9, a, b], 0, height - 0.15, [0.56, 0.34, 0.26, 1]).brickFace = "right";
        // The raised landing is inside the room. The outside fire escape
        // is not modeled, so the door between its two sidelights stays shut.
        for (const v of [326, 344, 384, 402])
          box([l + 2, l + 10, v - 1.5, v + 1.5], 0, height - 0.15, charcoal);
        for (const h of [0, 1.06, 2.24, 3.05, 3.85, height - 0.23])
          for (const [a, z] of [[326,344], [384,402]] as const)
            box([l + 2, l + 10, a, z], h, 0.075, charcoal);
        box([l + 3, l + 4, 347, 381], 1.19, 0.93, [0.39, 0.52, 0.6, 1]);
        box([l + 10, l + 14, 346, 382], 1.08, 0.065, steel);
        box([l + 5, l + 29, 340, 386], 0, 0.156, stone, "platform");
        for (const [a, b, y, h] of [[1524, 1550, 0, height - 0.15], [1646, 1669, 0, height - 0.15],
          [1550, 1646, 0, 0.82], [1550, 1646, 2.49, height - 2.64]] as const)
          box([a, b, t + 8, t + 9], y, h, [0.56, 0.34, 0.26, 1]).brickFace = "bottom";
        box([east - 5, east - 2, 321, 419], 1.01, 1.2, oak);
        signs.push({ at: [east - 5.4, 370], faces: "left", width: 2.4, height: 1.12, y: 1.05, style: "chalk",
          text: "Reading seminar\nWho is telling the story?\nWhere does the voice change?" });
      }
      mark(name, small ? l + 1.08 * s : name === "001A" ? r - 0.57 * s : cx, small || name === "001A" ? cy : b - 0.51 * s);
      const span = small ? 0.55 * s : 0.54 * s;
      const long = small ? 0.4 * s : half;
      const tableRect = (a: number, b: number, w: number, h: number): PlanRect =>
        small ? [cx + b - h, cx + b + h, cy + a - w, cy + a + w] : [cx + a - w, cx + a + w, cy + b - h, cy + b + h];
      if (small) {
        tubes.push({ from: [cx, cy, 0.71], to: [cx, cy, 0.765], radius: 0.59, color: chalk });
        box(tableRect(0, 0, long, long), 0.71, 0.045, chalk, "solid");
      } else box(tableRect(0, 0, span, long), 0.71, 0.055, maple, "solid");
      for (const side of [-1, 1]) {
        const z = side * long * 0.54;
        box(tableRect(0.14 * s * side, z, 0.12 * s, 0.15 * s), 0.765, 0.022, side < 0 ? oak : charcoal);
        box(tableRect(0.14 * s * side, z, 0.11 * s, 0.14 * s), 0.787, 0.005, chalk);
        box(tableRect(0.08 * s * side, z, 0.006 * s, 0.09 * s), 0.792, 0.012, brass);
      }
      for (const side of [-1, 1]) {
        const leg = side * (long - 0.18 * s);
        box(tableRect(0, leg, 0.03 * s, 0.04 * s), 0.03, 0.69, charcoal);
        box(tableRect(0, leg, span * 0.85, 0.04 * s), 0.01, 0.04, charcoal);
        const n = small ? 1 : Math.max(2, Math.floor(2 * long / (s * 0.65)));
        for (let i = 0; i < n; i++) {
          const a = side * (span + 0.26 * s), z = long * ((2 * i + 1) / n - 1);
          const seat = box(tableRect(a, z, 0.21 * s, 0.22 * s), 0.39, 0.06, cloth);
          seat.seat = { faces: small ? side < 0 ? "bottom" : "top" : side < 0 ? "right" : "left", rise: 0, table: { ahead: 0.5, top: 0.765 } };
          box(tableRect(a + side * 0.2 * s, z, 0.035 * s, 0.21 * s), 0.45, 0.47, cloth);
          box(tableRect(a, z, 0.04 * s, 0.04 * s), 0.025, 0.37, charcoal);
          box(tableRect(a, z, 0.17 * s, 0.16 * s), 0.015, 0.033, charcoal);
        }
      }
      for (const dir of lab ? [-1, 0, 1, 2] : small ? [0] : [-1, 1]) {
        for (const col of lab ? [-1, 1] : [0]) {
          const u = col * s, v = dir * (lab ? 1.86 * s : long * 0.63);
          const wide = lab ? 0.3 * s : 0.18 * s, deep = lab ? 0.3 * s : 0.72 * s;
          box(tableRect(u, v, wide + 1, deep + 1), height - 0.25, 0.09, steel);
          box(tableRect(u, v, wide, deep), height - 0.266, 0.025, lamp, "glow");
        }
      }
      if (small) {
        box([l + 4, l + 6, cy - 30, cy + 30], 1.12, 1.05, oak);
        // Keep the return into the vestibule clear of both the lining and furniture.
        for (const [a, z, y] of [[l+4, 522, 0], [568, r-3, 0], [522, 568, 2.4]] as const)
          box([a, z, b - 4, b - 2], y, height - 0.16 - y, [0.56, 0.34, 0.26, 1]).brickFace = "top";
        for (const u of [489, 597, 637]) {
          box([u - 16, u + 16, b - 6, b - 4], 1.03, 1.18, oak);
          signs.push({ at: [u, b - 6.3], faces: "top", width: 0.76, height: 1.12, y: 1.06, style: "art", text: "furman" });
        }
        signs.push({ at: [l + 6.4, cy], faces: "right", width: 1.43, height: 0.95, y: 1.17, style: "notice", text: "furman" });
      } else if (!lab && name !== "001A") {
        box([cx - 37, cx + 37, b - 7, b - 4], 1.13, 1.02, charcoal);
        signs.push({ at: [cx, b - 7.4], faces: "top", width: 70 / s, y: 1.17, height: 0.94, style: "screen",
          text: name === "330" ? "Reading between the lines\nWho is speaking in this passage?\nLook for a change of voice." :
            "Translation seminar\nCompare your opening sentences.\nWhich words resisted translation?" });
      }
      return;
    }
    mark(name, (rect[0] + rect[1]) / 2, (rect[2] + rect[3]) / 2);
    furniture.push({ name, kind, rect, front });
  };
  // Row facing a corridor. Each bay gets a real door and its own room check.
  function row(front: Side, back: number, hall: number, start: number,
    bays: readonly (readonly [end: number, name: string, centre: number, kind?: Use])[]) {
    const horizontal = front === "top" || front === "bottom";
    const l = Math.min(back, hall), r = Math.max(back, hall);
    let first = start;
    const doors: PlanOpening[] = [];
    for (const [end, name, centre, kind] of bays) {
      if (first !== start) (horizontal ? v : x)(first, l, r);
      // Keep teaching surfaces on the masonry cross walls, clear of the sash groups.
      const teaching = kind === "seminar" && !horizontal;
      const left = teaching && front === "right" ? l + s * 0.55 : l;
      const right = teaching && front === "left" ? r - s * 0.55 : r;
      use(name, horizontal ? [first, end, l, r] : [left, right, first, end], teaching ? "top" : front, kind);
      doors.push(d(centre, name));
      first = end;
    }
    (horizontal ? x : v)(hall, start, first, ...doors);
  }
  function box(rect: PlanRect, base: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail") {
    const piece: PlanFixture = { rect, y: base, h, color, surface };
    fixtures.push(piece);
    return piece;
  }
  function finish(lights: PlanPoint[], changes: Partial<PlanFloor> = {}) {
    // Recessed fixtures over the landings and return corridors.
    const panels: readonly PlanPoint[] = id === "B" ? [[537, 968], [978, 944], [415, 538], [542, 756], [171, 1067]]
      : id === "1" ? [[550, 1052], [481, 754], [1458, 838]]
      : id === "4" ? [[965, 1145]] : [[556, 965], [290, 550], [290, 732], [1721, 607], [1721, 905]];
    for (const [a, b] of panels) {
      box([a - 13, a + 13, b - 18, b + 18], height - 0.29, 0.13, oak);
      box([a - 12, a + 12, b - 17, b + 17], height - 0.32, 0.04, lamp, "glow");
    }
    // Oak bookcases would otherwise cut through the radiators and the glazing.
    for (const room of furniture) {
      if (room.kind !== "office") continue;
      const [l, r, t, b] = room.rect;
      const blank = (side: Side): boolean => {
        const vertical = side === "left" || side === "right";
        const low = vertical ? t : l, high = vertical ? b : r;
        const at = { left: l, right: r, top: t, bottom: b }[side];
        return walls.some(w => w.dir === (vertical ? "y" : "x") && w.at === at &&
          w.from <= low && w.to >= high && !w.openings?.some(o => o.a < high && o.b > low));
      };
      if (!blank(room.front)) {
        const choices: Side[] = room.front === "left" || room.front === "right" ? ["top", "bottom"] : ["left", "right"];
        // Prefer the end away from the door when a flight of windows runs
        // down the long side, so the desk never blocks the entrance.
        const beyond = { top: b, bottom: t, left: r, right: l }[room.front];
        const vertical = room.front === "left" || room.front === "right";
        const centre = vertical ? (b + t) / 2 : (l + r) / 2;
        const opening = walls.filter(w => w.at === beyond && w.dir === (vertical ? "y" : "x"))
          .flatMap(w => w.openings ?? []).find(o => o.kind === "door" && o.a > (vertical ? t : l) && o.b < (vertical ? b : r));
        if (opening && (opening.a + opening.b) / 2 < centre) choices.reverse();
        const best = choices.find(blank);
        if (best && opening) {
          const edge = { top: t, bottom: b, left: l, right: r }[best];
          if (Math.abs((opening.a + opening.b) / 2 - edge) > 1.28 * s) room.front = best;
        }
      }
    }
    return furnishAcademic({ id, y, frame, slabs, walls, lights, rooms, fixtures, beams, tubes, signs, areas, paths, prisms, ...changes }, s, height, "furman", furniture);
  }
  return { walls, s, areas, paths, prisms, slabs, beams, fixtures, tubes, signs, x, v, d, mark, use, row, box, finish };
}
type Level = ReturnType<typeof storey>;

// Tall groups of three lights in deep dark reveals. The red brick liners and
// long radiator cabinets below them are visible in the 109 and 209 panoramas.
function sashWalls(level: Level, left: number, right: number, groups: number[], w: number, high: number) {
  const { s, box } = level;
  for (const wall of [left, right]) {
    const direction = wall === left ? 1 : -1;
    const face = (q: number) => wall + direction * q * s;
    const strip = (a: number, b: number, k: number): PlanRect =>
      [Math.min(face(0.2), face(k)), Math.max(face(0.2), face(k)), a, b];
    for (const g of groups) {
      const a = g - w / 2, b = g + w / 2;
      box(strip(a, b, 0.44), 0.1, 0.62, stone);
      for (let j = 1; j < 7; j++) box(strip(a + 2, b - 2, 0.46), 0.1 + j * 0.085, 0.018, steel);
      box(strip(a - 3, b + 3, 0.49), 0.78, 0.09, charcoal);
      // The glass mesh carries the vertical divisions, including the split
      // groups at the offices. Only the two deep jambs stand proud of it.
      for (const p of [a, b]) box(strip(p - 1.8, p + 1.8, 0.33), 0.87, high - 1.4, charcoal);
      for (const h of [2.4, high - 0.58]) box(strip(a - 2, b + 2, 0.32), h, 0.065, charcoal);
      for (const edge of [a - 10, b + 10]) {
        box(strip(edge - 8, edge + 8, 0.27), 0.08, high - 0.27, [0.51, 0.25, 0.15, 1]);
        for (let j = 1; j < (high - 0.25) / 0.1; j++) {
          const joint = edge + (j % 2 ? 4 : -4);
          if (j % 3 === 0) box(strip(joint - 3.7, joint + 3.7, 0.285), j * 0.1, 0.09, [0.43, 0.19, 0.12, 1]);
          box(strip(edge - 8, edge + 8, 0.28), j * 0.1 - 0.013, 0.012, [0.68, 0.53, 0.42, 1]);
        }
      }
    }
  }
}

// The rear of 114 meets the first-floor doors at grade. The dropped teaching
// wall, two seating banks and three sloping aisles occupy the void above plant.
function auditorium(level: Level) {
  const { box, beams, x, v, mark } = level;
  const floor = -2.05, carpet: Color = [0.25, 0.22, 0.2, 1];
  const amber: Color = [0.93, 0.7, 0.23, 1], panel: Color = [0.63, 0.37, 0.14, 1];
  // The stage is below the storey datum. Continue each angled wall down to
  // the carpet and leave a cased passage to the two backstage alcoves.
  for (const side of [-1, 1]) {
    const p = (u: number, z: number): PlanPoint => [side < 0 ? u : 1987 - u, z];
    // The splay ends on the stage, clear of the last step and the cross aisle.
    const edge = p(724, 584), turn = p(782, 565), end = p(830, 529), rear = p(866, 505);
    const panel = (a: PlanPoint, b: PlanPoint, y: number, h: number, color: Color, width = 2) => {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const dx = (b[1] - a[1]) * width / length, dz = (a[0] - b[0]) * width / length;
      level.prisms.push({ points: [[a[0] + dx, a[1] + dz], [b[0] + dx, b[1] + dz],
        [b[0] - dx, b[1] - dz], [a[0] - dx, a[1] - dz]], y, h, color, solid: true });
    };
    for (const [a, b] of [[edge, turn], [end, rear]] as const) {
      level.paths.push({ points: [a, b], t: 4 });
      panel(a, b, floor, -floor, chalk);
      panel(a, b, floor, 0.14, oak, 2.8);
    }
    panel(turn, end, floor + 2.29, 4.3 - floor - 2.29, chalk);
    panel(turn, end, floor + 2.19, 0.1, oak, 3.5);
    for (const [a, b] of [[turn, p(786, 562)], [p(826, 532), end]] as const) panel(a, b, floor, 2.19, oak, 3.5);
    const u = side < 0 ? 762 : 1225;
    box([u - 13, u + 13, 510, 518], floor, 0.82, oak, "platform");
    box([u - 14, u + 14, 510, 519], floor + 0.82, 0.045, maple);
    box([u - 9, u + 9, 520, 542], 3.92, 0.07, lamp, "glow");
    level.signs.push({ at: [u, 507], faces: "bottom", width: 0.64, height: 0.25,
      y: floor + 1.53, style: "number", text: side < 0 ? "114B" : "114C" });
  }
  for (const r of [[728, 740, 618, 932], [1247, 1259, 618, 932], [728, 1259, 918, 934]] as const)
    box(r, 3.85, 0.44, chalk);
  x(500, 724, 1263);
  v(724, 495, 950);
  v(1263, 495, 945);
  // Centre the paired leaves in the passages beside the stairs. They open
  // toward the rear aisle when the player opens them from either side.
  const entries = [875, 1125];
  x(937, 724, 1263, ...entries.map((u): PlanOpening => ({
    ...door(u, 52), hinge: "both", into: "top", head: 2.35,
  })));
  for (const u of entries) {
    level.signs.push({ at: [u, 941], faces: "bottom", width: 0.62, height: 0.22, y: 2.52, style: "number", text: "114" },
      { at: [u, 933], faces: "top", width: 0.56, height: 0.2, y: 2.52, style: "exit", text: "EXIT" });
    box([u - 13, u + 13, 1004, 1030], 4.12, 0.08, lamp, "glow");
  }
  mark("114", 1000, 899);
  box([725, 1262, 501, 610], floor - 0.18, 0.18, carpet, "platform");
  for (const [a, b] of [[724, 728], [1259, 1263]] as const) {
    box([a, b, 500, 870], floor, -floor + 0.04, chalk, "platform");
    const u = a < 900 ? b + 1 : a - 1;
    beams.push({ from: [u, 610, floor + 0.94], to: [u, 870, 0.94], size: [0.08, 0.07], color: maple });
    box([a - 1, b + 1, 574, 604], 1.1, 0.55, charcoal);
  }
  // Two banks of ten seats in ten rows. Three loose seats share the back aisle.
  function seat(cx: number, cy: number, rise: number) {
    const cushion = box([cx - 7.3, cx + 7.3, cy - 7, cy + 6], rise + 0.34, 0.12, charcoal);
    cushion.seat = { faces: "top", rise };
    box([cx - 7.4, cx + 7.4, cy + 5, cy + 8], rise + 0.36, 0.6, charcoal);
    box([cx - 5, cx + 5, cy - 2, cy + 4], rise, 0.35, steel);
    box([cx + 7, cx + 8.8, cy - 7, cy + 6], rise + 0.59, 0.055, maple);
    // End caps, rear writing shelves and the pivot under each maple arm.
    box([cx + 7.1, cx + 8.6, cy + 2, cy + 5], rise + 0.31, 0.28, steel);
    box([cx - 6.7, cx + 6.7, cy + 8, cy + 8.6], rise + 0.69, 0.047, maple);
  }
  for (let row = 0; row < 10; row++) {
    const y = 610 + row * 26, rise = floor * (1 - (row + 0.5) / 10);
    for (const left of [770, 1019]) {
      box([left, left + 190, y, y + 26], floor - 0.1, rise - floor + 0.1, carpet, "platform");
      for (let col = 0; col < 10; col++) seat(left + 9 + col * 19, y + 12, rise);
    }
    for (const [a, b] of [[728, 770], [960, 1019], [1209, 1259]] as const) {
      box([a, b, y, y + 26], rise - 0.105, 0.205, carpet, "platform").uphill = "bottom";
      box([a, b, y + 12, y + 14], rise + 0.008, 0.018, amber);
    }
  }
  for (const cx of [769, 788, 807]) seat(cx, 892, 0);
  box([725, 1262, 871, 934], 0, 0.018, carpet);
  box([724, 1263, 496, 504], floor, 6.2, oak, "platform");
  for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) {
    const acoustic = (i === 0 || i === 11) && j % 2;
    box([726 + i * 44.5, 770 + i * 44.5, 504, 506], floor + j * 0.75, 0.73, acoustic ? charcoal : panel);
  }
  box([858, 1132, 506, 512], floor + 0.73, 4.58, charcoal);
  box([862, 1128, 512, 513], floor + 0.83, 4.38, chalk);
  level.signs.push({ at: [995, 513.5], faces: "bottom", width: 8.26, height: 4.23, y: floor + 0.9,
    style: "screen", text: "The language of cinema\nShot and reverse shot\nWhose point of view do we share?" });
  box([822, 854, 550, 570], floor, 1.1, steel, "platform");
  box([820, 856, 548, 572], floor + 1.1, 0.06, charcoal);
  box([828, 850, 549, 552], floor + 1.16, 0.36, charcoal);
  box([1094, 1160, 554, 576], floor + 0.71, 0.06, maple);
  for (const p of [1098, 1154]) box([p, p + 2, 555, 574], floor, 0.71, steel);
  for (const a of [743, 823, 903, 983, 1063, 1143, 1223]) for (let b = 552; b < 920; b += 64)
    box([a, a + 21, b, b + 19], 3.97, 0.06, lamp, "glow");
  box([990, 1005, 745, 760], 3.48, 0.56, steel);
  box([984, 1011, 738, 759], 3.37, 0.12, chalk);
  box([989, 998, 736, 740], 3.385, 0.09, charcoal);
  box([990, 996, 735, 736], 3.4, 0.06, lamp, "glow");
  // The auditorium ceiling runs over a void in the first-floor slab.
  // Subdivide the canopy, including the return grilles by the projector.
  for (let a = 743; a < 1263; a += 38.6) box([a, a + 0.55, 505, 934], 4.275, 0.025, [0.72, 0.7, 0.65, 1]);
  for (let r = 520; r < 932; r += 19.3) box([728, 1259, r, r + 0.54], 4.276, 0.024, [0.72, 0.7, 0.65, 1]);
  for (const a of [801, 954, 1111, 1226]) for (const r of [593, 825]) {
    box([a - 9, a + 9, r - 9, r + 9], 4.065, 0.17, steel);
    for (const k of [8, 6, 4, 2]) box([a - k, a + k, r - k, r + k], 4.01 + k * 0.006, 0.014, chalk);
  }
  for (const a of [750, 1237]) for (const y of [1.3, 1.55, 1.8]) {
    box([a - 6, a + 6, 506, 514], y, 0.24, charcoal);
    box([a - 5, a + 5, 513, 515], y + 0.025, 0.19, steel);
  }
  for (const a of [828, 838, 848]) box([a - 3, a + 3, 570, 571], floor + 0.15, 0.78, charcoal);
  box([829, 849, 552, 553], floor + 1.18, 0.31, [0.19, 0.33, 0.41, 1]);
  box([829, 847, 557, 564], floor + 1.16, 0.02, steel);
  level.signs.push({ at: [945, 934], faces: "top", width: 1.06, height: 0.74, y: 1.28, style: "art", text: "furman" });
}

// Stone ribs, coffered soffit, bronze hanging lamps and a base for the hall's
// commemorative sculpture. Profiles and positions inferred from the bay spacing.
function gallery(level: Level, hall: number, near: number, far: number, h: number, main = false) {
  const { beams, tubes, box } = level;
  const centre = (near + far) / 2, half = (far - near) / 2, spring = h - 1.45;
  const cap = h - 0.28;
  // Keep the arch footings and their projecting plinths between door leaves.
  const piers = main ? [690, 838, 1163, 1374] : [627, 816, 1168, 1455];
  for (const p of piers) {
    for (const sign of [-1, 1]) {
      const edge = centre + sign * (half - 4);
      box([p - 5, p + 5, edge - 4, edge + 4], 0, spring, stone);
      for (const y of [0.12, spring - 0.22, spring - 0.08])
        box([p - 7, p + 7, edge - 6, edge + 6], y, 0.09, oak);
      for (let j = 0; j < 6; j++) {
        const pt = (k: number) => [p, centre + sign * (half - 4) * (1 - (k / 6) ** 2),
          spring + (cap - spring) * k / 6] as const;
        beams.push({ from: pt(j), to: pt(j + 1), size: [0.19, 0.16], color: stone });
      }
    }
    box([p - 5, p + 5, centre - 3, centre + 3], cap - 0.14, 0.19, brass);
  }
  for (const u of [...piers, hall]) {
    for (const [a, b, radius, color] of [
      [h - 0.91, h - 0.14, 0.023, charcoal], [h - 1.03, h - 0.91, 0.21, brass],
      [h - 1.44, h - 1.03, 0.17, lamp], [h - 1.49, h - 1.44, 0.21, brass],
    ] as const) tubes.push({ from: [u, centre, a], to: [u, centre, b], radius, color, glow: color === lamp });
  }
  if (main) {
    for (const [base, high, w, tone] of [[0, 0.15, 14, oak], [0.15, 0.87, 11, stone], [1.02, 0.12, 13, oak]] as const)
      box([935 - w, 935 + w, 1380 - w, 1380 + w], base, high, tone, "solid");
    box([930, 940, 1368, 1369], 0.69, 0.17, brass);
    for (const [a, b, radius, endRadius] of [[1.14, 1.23, 0.2, 0.17], [1.23, 1.48, 0.31, 0.13], [1.48, 1.6, 0.11, 0.13], [1.6, 1.78, 0.15, 0.16], [1.78, 1.86, 0.16, 0.07]] as const)
      tubes.push({ from: [935, 1380, a], to: [935, 1380, b], radius, endRadius, color: [0.33, 0.24, 0.14, 1] });
  }
}

// Clipped turret bays with the same carpet and ceiling as the attached offices.
function bay(f: Level, l: number, r: number, top: number, b: number, trim: number) {
  f.areas.push({ rect: [l, r, top, b], floor: { kind: "carpetTile", color: [0.41, 0.38, 0.35, 1] },
    ceiling: { kind: "tile", long: true } });
  f.paths.push({ points: [[l, b - trim], [l + trim, b]], t: 5 }, { points: [[r - trim, b], [r, b - trim]], t: 5 });
}

function firstFloor(): PlanFloor {
  const slabs: PlanRect[] = [[276, 1723, 496, 1371], [735, 1260, 346, 496], [735, 1260, 1371, 1411],
    [753, 855, 1411, 1456], [1144, 1245, 1411, 1456]];
  const groups = [593, 732, 873, 1014, 1153, 1292];
  const f = storey("1", 0, 4.45, entry, slabs, [
    exit("x", 1411, 1000, 66, "Front arch"),
    ...windows("y", 276, 81, ...groups), ...windows("y", 1723, 81, ...groups),
    { dir: "x", at: 496, ...shut(1508, 38) },
    { dir: "x", at: 496, ...shut(653, 33) },
    ...windows("x", 496, 72, 349, 1340, 1640), ...windows("x", 496, 52, 531), ...windows("x", 1371, 78, 360, 519, 667, 1344, 1484, 1643),
    ...windows("x", 1456, 36, 804, 1195),
  ]);
  const { x, v, d, row, use, mark } = f;
  bay(f, 1144, 1245, 1411, 1456, 32);
  // West offices and the two conference rooms. The wider north end of the
  // passage serves 101, 102 and 104 before it narrows beside 109.
  x(679, 276, 436);
  x(637, 276, 397, d(368, "101"));
  row("left", 276, 436, 679, [[798, "103", 708], [943, "105", 823]]);
  x(637, 397, 583, d(465, "102"), d(519, "104"));
  v(397, 496, 637); v(491, 496, 637);
  use("101", [276, 397, 496, 637], "left");
  use("102", [397, 491, 496, 637], "top"); use("104", [491, 583, 496, 637], "top");
  v(583, 496, 1095, d(717, "106"), d(895, "108"), d(984, "110"));
  x(805, 583, 724); x(951, 583, 724);
  use("106", [583, 724, 496, 805], "right", "seminar");
  use("108", [583, 724, 805, 951], "top", "seminar");
  x(851, 436, 498); v(498, 851, 1210, d(888, "107"), d(1011, "109"));
  x(943, 276, 498); mark("107", 466, 886);
  f.box([441, 495, 854, 866], 0.04, 1.9, oak, "solid");
  for (let y = 0.35; y < 1.92; y += 0.32) f.box([443, 493, 865, 868], y, 0.045, maple);
  use("109", [276, 479, 943, 1210], "bottom", "classroom");
  // The original wall remains visible behind the board in 109.
  f.box([282, 496, 1206, 1209], 0.04, 4.22, [0.53, 0.33, 0.25, 1]).brickFace = "top";
  // The second slate lines the wall beyond the 109 entry. Keep the spare
  // chairs stacked in the corner opposite the door, out of the side aisle.
  f.box([494, 497, 1045, 1155], 1.01, 1.24, oak);
  f.signs.push({ at: [493.5, 1100], faces: "left", width: 3.33, height: 1.16, y: 1.05, style: "chalk",
    text: "Point of view\nDescribe the scene twice.\nWhat does each narrator leave out?" });
  for (let i = 0; i < 4; i++) {
    const y = 0.4 + i * 0.095, u = 309 + i;
    f.box([u - 7, u + 7, 951, 965], y, 0.054, maple);
    f.box([u - 7, u + 7, 950 - i, 952 - i], y + 0.045, 0.4, maple);
    for (const a of [u - 6, u + 6]) for (const b of [953, 963])
      f.box([a, a + 1, b, b + 1], y - 0.39, 0.39, charcoal);
  }
  // Lift facing the alcove, service desk and washrooms.
  x(1016, 583, 724); v(684, 1016, 1095); v(724, 951, 1095);
  x(1095, 583, 820, door(638, 52), d(777, "112"));
  use("110", [583, 724, 951, 1016], "right", "office");
  use("112", [724, 820, 946, 1095], "left", "restroom");
  v(820, 937, 1095);
  // Three steps and a push bar at the closed exterior landing of room 132.
  for (let i = 0; i < 3; i++)
    f.box([1466 + i * 10, 1476 + i * 10, 504, 534], 0, (i + 1) * 0.148, stone, "platform");
  f.box([1496, 1532, 504, 534], 0, 0.444, stone, "platform");
  f.box([1493, 1523, 499, 502], 1.42, 0.07, steel);
  f.box([1498, 1518, 499, 500], 1.61, 0.49, [0.43, 0.56, 0.6, 1]);
  // East offices, north seminar room and service wall.
  x(686, 1263, 1723, d(1381, "130"), d(1456, "132")); v(1415, 496, 686);
  use("130", [1263, 1415, 496, 686], "top"); use("132", [1415, 1723, 496, 666], "left", "classroom");
  row("right", 1723, 1497, 686, [[818, "129", 747], [948, "127", 877], [1079, "125", 1014], [1210, "123", 1158, "seminar"]]);
  // A short shared return serves 128 and 130 off the east corridor.
  v(1359, 686, 767, d(720, "128"));
  x(767, 1359, 1415);
  v(1415, 767, 937, d(879, "126"));
  x(814, 1263, 1415);
  use("128", [1263, 1359, 686, 814], "left");
  use("126", [1263, 1415, 814, 937], "left");
  v(1415, 937, 1095); v(1263, 945, 1095); x(1007, 1263, 1415);
  x(1095, 1184, 1415, d(1212, "122"), d(1337, "124")); v(1184, 937, 1095);
  use("122", [1184, 1263, 937, 1095], "right", "restroom");
  use("124", [1263, 1415, 1007, 1095], "top"); x(945, 1263, 1415, d(1310));
  mark("126A", 1320, 976);
  // The two turret offices project on either side of the arched vestibule.
  x(1210, 276, 870, d(535, "111"), d(657, "113"), d(795, "115"));
  v(455, 1210, 1371, d(1268, "111A")); v(583, 1210, 1371); v(724, 1210, 1371); v(870, 1210, 1411);
  use("111A", [276, 455, 1210, 1371], "left"); use("111", [455, 583, 1210, 1371], "bottom");
  use("113", [583, 724, 1210, 1371], "bottom"); use("115", [735, 870, 1210, 1411], "bottom");
  x(1210, 1133, 1723, d(1199, "117"), d(1335, "119"), d(1460, "121"));
  v(1133, 1210, 1411); v(1253, 1210, 1411); v(1415, 1210, 1371); v(1535, 1210, 1371, d(1272, "121A"));
  use("117", [1133, 1253, 1210, 1411], "bottom"); use("119", [1253, 1415, 1210, 1371], "bottom");
  use("121", [1415, 1535, 1210, 1371], "bottom"); use("121A", [1535, 1723, 1210, 1371], "right");
  mark("Vestibule", 1000, 1350); mark("Cross hall", 1000, 1160);
  auditorium(f);
  gallery(f, 1000, 1095, 1210, 4.45, true); sashWalls(f, 276, 1723, groups, 81, 4.45);
  // Remove just the sloping part of 114 from the floor. Keep a level rear aisle.
  return f.finish([[1000, 1270], [547, 1090], [1442, 1080], [492, 621], [1489, 633], [973, 700], [789, 1160], [1253, 1160]], {
    slabs: [[276, 724, 496, 870], [1263, 1723, 496, 870], [276, 1723, 870, 1371], ...slabs.slice(2)],
    canopy: [[724, 1263, 496, 870]],
    guards: ([[879, 954], [1049, 1123]] as const).map(([a, b]) => ({
      points: [[a, 1353], [b, 1353]], y: 0, post: charcoal, cap: oak, band: stone, grip: 0.073,
    })),
  });
}

function upper(isThird: boolean): PlanFloor {
  const id = isThird ? "3" : "2";
  // At the subdivided offices the party wall meets a solid post in
  // the sash group. Each side gets its own pane and sill.
  const groups = [386, 566, 730, 916, 1088, 1263];
  const west = windows("y", 103, 101, ...groups);
  const east = windows("y", 1897, 101, ...groups);
  if (isThird) west.splice(4, 1, ...windows("y", 103, 57, 1066), ...windows("y", 103, 28, 1125));
  else east.splice(1, 1, ...windows("y", 1897, 26, 529), ...windows("y", 1897, 60, 586));
  const slab: PlanRect[] = [[103, 484, 270, 1353], [1515, 1897, 270, 1353], [484, 1515, 818, 1353],
    [681, 1325, 1353, 1400], [700, 806, 1400, 1456], [1185, 1291, 1400, 1456]];
  const f = storey(id, isThird ? 8.96 : 4.45, isThird ? 4.68 : 4.51, isThird ? third : second, slab, [
    ...west, ...east,
    ...windows("x", 270, 96, 185, 382, 1598, 1793),
    { dir: "y", at: 1515, a: 326, b: 344, kind: "fullGlass" },
    { dir: "y", at: 1515, ...shut(364, 40) },
    { dir: "y", at: 1515, a: 384, b: 402, kind: "fullGlass" },
    ...windows("y", 484, 83, 552), ...windows("y", 484, isThird ? 48 : 83, isThird ? 719 : 747),
    ...windows("y", 1515, 75, 561, 747),
    ...windows("x", 818, 98, 602, 756, 1238, 1411), ...windows("x", 818, 210, 1000),
    ...windows("x", 1353, 94, 204, 594, 1402, 1596, 1791), ...windows("x", 1353, isThird ? 94 : 73, isThird ? 411 : 423), ...windows("x", 1400, 102, 923, 1074),
    ...windows("x", 1456, 44, 750, 1238),
  ]);
  const { x, v, d, mark, row, use, box } = f;
  mark("Gallery", 1000, 1081);
  bay(f, 1185, 1291, 1400, 1456, 32);
  // Paired stair flights and the glazed wall to the lecture hall roof.
  v(829, 818, 1014); v(1170, 818, 1014);
  for (const p of [930, 965, 1000, 1035, 1070])
    box([p - 2, p + 2, 826, 832], 0.88, 1.54, charcoal);
  // The three upper lobbies use a common elevator shaft.
  v(484, 818, 1014); v(609, 915, 1014); v(688, 818, 1014);
  x(915, 484, 688, d(567)); x(1014, 484, 829, door(563, 59), d(770, id + (isThird ? "16" : "12")));
  use(id + (isThird ? "16" : "12"), [688, 829, 818, 1014], "left", "restroom");
  use(id + (isThird ? "14" : "10"), [484, 688, 818, 915], "top");
  // The west wing widens into the faculty lounge before the cross hall.
  row("left", 103, 255, 270, [[510, id + "01", 477], [670, id + "03", 628], [830, id + "05", 759], [isThird ? 985 : 1015, id + "07", 874]]);
  x(454, 255, 484, d(291, id + "02"));
  use(id + "02", [255, 484, 270, 454], "left", "seminar");
  if (isThird) {
    row("right", 484, 327, 454, [[615, "304", 577], [751, "306", 695], [887, "308", 812]]);
    x(887, 327, 484); v(407, 887, 1103, d(996, "310"));
    x(1039, 407, 484); use("310", [407, 484, 887, 1039], "top");
    x(985, 103, 255); v(255, 985, 1103, d(1055, "309")); x(1103, 103, 407, door(350, 57));
    use("309", [103, 255, 985, 1103], "left"); use("312", [255, 407, 887, 959], "right", "lounge");
    v(407, 1103, 1156, door(1129, 40));
    x(1156, 103, 484, d(441, "311")); v(484, 1156, 1353);
    use("311", [103, 422, 1156, 1353], "top", "classroom");
  } else {
    row("right", 484, 324, 454, [[619, "204", 581], [795, "206", 758]]);
    x(795, 324, 484); x(1015, 103, 484, door(441, 55, "208"));
    use("208", [255, 484, 795, 1015], "right", "lounge");
    v(377, 1015, 1353, d(1097, "209")); v(484, 1156, 1353);
    x(1156, 377, 484, d(438, "211"));
    box([372, 375, 1173, 1311], 1, 1.24, oak);
    f.signs.push({ at: [371.6, 1242], faces: "left", y: 1.04, width: 3.4, height: 1.16, style: "chalk",
      text: "El pasado\n¿Qué ocurrió ayer?\nCuenta la historia desde otra perspectiva." });
    use("209", [103, 352, 1015, 1353], "top", "classroom"); use("211", [377, 484, 1156, 1353], "bottom");
  }
  // The second floor has one projecting classroom. Above it the two
  // offices share the same bay with a small flight up to 419.
  if (isThird) {
    x(1156, 484, 1515, d(568, "313"), d(739, "315"), d(909, "317"), d(1030, "319"), d(1205, "321"), d(1409, "323"));
    for (const c of [665, 855, 1002, 1144, 1331, 1515]) v(c, 1156, c === 665 || c > 1325 ? 1353 : 1400);
    use("313", [484, 665, 1156, 1353], "bottom"); use("315", [681, 855, 1156, 1400], "bottom");
    use("317", [855, 1002, 1156, 1400], "bottom"); mark("319", 1033, 1245);
    use("321", [1144, 1325, 1156, 1400], "bottom"); use("323", [1331, 1515, 1156, 1353], "bottom");
    box([1005, 1020, 1220, 1322], 0.74, 0.08, maple);
    box([1006, 1009, 1202, 1310], 1.19, 0.86, charcoal);
    x(1014, 1170, 1515, d(1235, "318"), d(1406, "320")); v(1321, 818, 1014);
    use("318", [1170, 1321, 818, 1014], "top"); use("320", [1321, 1515, 818, 1014], "top");
  } else {
    x(1156, 484, 1515, d(582, "215"), d(748, "213"), d(995, "217"), d(1244, "219"), d(1419, "221"));
    for (const c of [683, 827, 1170, 1324]) v(c, 1156, 1400);
    v(1515, 1156, 1353);
    use("215", [484, 683, 1156, 1353], "bottom"); use("213", [683, 827, 1156, 1400], "bottom");
    use("217", [827, 1170, 1180, 1400], "right", "classroom"); use("219", [1170, 1324, 1156, 1400], "bottom");
    use("221", [1324, 1515, 1156, 1353], "bottom");
    // The door to 218 faces the gallery across from 219.
    x(1014, 1170, 1515, d(1244, "218"), shut(1414, 40));
    use("218", [1170, 1515, 818, 1014], "right", "office");
  }
  v(1515, 818, 1014);
  x(444, 1672, 1897, d(1714, id + (isThird ? "32" : "28")));
  use(id + (isThird ? "32" : "28"), [1672, 1897, 270, 444], "top");
  if (isThird) {
    row("left", 1515, 1672, 270, [[510, "330", 476, "seminar"], [657, "328", 607], [848, "326", 762], [937, "324", 889]]);
    x(937, 1515, 1672);
    row("right", 1897, 1745, 444, [[621, "333", 569], [791, "331", 748], [977, "329", 910], [1147, "327", 1030]]);
    x(1147, 1515, 1897, d(1557, "325"));
    use("322", [1595, 1745, 941, 1147], "bottom", "lounge");
    use("325", [1515, 1897, 1147, 1353], "top", "classroom");
  } else {
    row("left", 1515, 1672, 270, [[513, "226", 478, "seminar"], [660, "224", 614], [808, "222", 743], [1004, "220", 855]]);
    x(1004, 1515, 1672);
    row("right", 1897, 1746, 444, [[548, "231A", 488], [662, "231", 598], [834, "229", 789], [982, "227", 912], [1156, "225", 1105]]);
    x(1156, 1515, 1897, d(1567, "223A"), d(1722, "223B")); v(1695, 1156, 1353);
    use("223A", [1515, 1695, 1156, 1353], "bottom"); use("223B", [1695, 1897, 1156, 1353], "bottom");
  }
  gallery(f, 1000, 1014, 1156, 4.51);
  sashWalls(f, 103, 1897, groups, 101, isThird ? 4.68 : 4.51);
  return f.finish([[1000, 1080], [280, 482], [290, 1000], [1705, 482], [1715, 1000], [625, 1081], [1350, 1081], [998, 1288]]);
}

// VCL photographs: brick with exposed mortar, whiteboard, coffee tables
// and gray check upholstery in 003. 001A has a display over a low credenza.
function languageCentre(f: Level) {
  const { x, v, d, box, mark, use } = f;
  v(466, 274, 813, { ...door(754, 49), hinge: "a", into: "left" });
  // Two cupboard leaves facing the reception desk beside the outer lobby.
  for (const u of [279, 313]) {
    box([u - 17, u + 17, 405, 423], 0.03, 2.08, oak, "solid");
    box([u - 16, u + 16, 423, 425], 0.05, 2.02, maple);
    const pull = u === 279 ? u + 12 : u - 12;
    box([pull - 1, pull + 1, 425, 427], 0.91, 0.15, brass);
  }
  x(403, 244, 466, d(421, "002E")); v(244, 274, 503);
  x(503, 88, 244, d(215, "002C")); x(648, 88, 219, d(186, "002A"));
  v(219, 612, 815); x(612, 219, 365); v(365, 612, 815, d(777, "001A"));
  x(815, 88, 466, d(406, "001"));
  // Keep the basement partitions outside the depressed floor of 114.
  x(704, 466, 636, d(512, "003")); v(636, 274, 815);
  use("002C", [88, 244, 274, 503], "top"); use("002E", [244, 466, 274, 403], "top");
  use("002A", [88, 219, 648, 815], "bottom"); use("002", [244, 466, 403, 612], "left", "lounge");
  use("001A", [219, 365, 612, 815], "left", "seminar");
  box([221, 224, 666, 762], 1.02, 1.2, steel);
  f.signs.push({ at: [224.4, 714], faces: "right", width: 2.38, height: 1.12, y: 1.06, style: "marker",
    text: "Pair practice\nWhere did you grow up?\nDescribe the view from your window." });
  box([246, 349, 798, 811], 0.02, 0.72, maple);
  box([257, 335, 806, 812], 1.1, 0.97, charcoal);
  f.signs.push({ at: [296, 805.5], faces: "top", width: 1.91, height: 0.88, y: 1.14, style: "screen",
    text: "Conversation partners\nIntroduce your hometown.\nWhat would you show a visitor?" });
  for (const u of [268, 300, 332]) for (let k = 0; k < 3; k++)
    box([u - 5, u + 5, 796, 798], 0.18 + k * 0.21, 0.02, steel);
  use("001", [88, 449, 815, 988], "left", "library");
  v(466, 815, 1010); x(988, 88, 466, d(410, "001 foyer"));
  x(1061, 170, 360, d(221, "005B"), shut(314, 34)); v(286, 988, 1061);
  v(170, 988, 1152, d(1106, "005A")); v(360, 988, 1152, door(1096, 49));
  use("005A", [88, 170, 988, 1152], "left", "restroom"); use("005B", [170, 286, 988, 1061], "left", "restroom");
  // The projector faces the brick partition on the east. Tables stop short
  // of the two pairs of armchairs by the entrance.
  use("003", [466, 636, 274, 581], "right", "seminar"); mark("003 seating", 570, 628);
  // Keep the brick face inside the west edge of the sunken auditorium above.
  for (const wall of [475, 634]) {
    box([wall - 4, wall + 4, 287, 701], 0.04, 3.24, [0.56, 0.34, 0.26, 1]).brickFace = wall === 475 ? "right" : "left";
  }
  box([547, 549, 427, 429], 2.98, 0.43, charcoal);
  box([540, 556, 418, 438], 2.84, 0.15, chalk);
  box([556, 558, 421, 425], 2.87, 0.09, charcoal);
  box([558, 559, 422, 424], 2.89, 0.05, lamp, "glow");
  box([624, 638, 314, 528], 1.03, 1.35, chalk);
  box([620, 629, 314, 528], 0.98, 0.05, steel);
  f.signs.push({ at: [623.5, 421], faces: "left", width: 5.36, height: 1.26, y: 1.07, style: "marker",
    text: "Au café\nQu'est-ce que vous prenez ?\nUn café au lait et deux croissants, s'il vous plaît." });
  for (const k of [591, 630, 669]) {
    const seat = box([594, 628, k - 16, k + 16], 0.06, 0.39, steel);
    seat.seat = { faces: "left", rise: 0 };
    box([621, 629, k - 16, k + 16], 0.45, 0.44, charcoal);
    for (const side of [-1, 1]) {
      const v = k + side * 13;
      box([594, 621, v - 3, v + 3], 0.45, 0.19, steel);
    }
    for (let j = -3; j <= 3; j++) for (let row = 0; row < 4; row++)
      box([620, 622, k + 4 * j, k + 4 * j + 4], 0.45 + row * 0.11, 0.11, (j + row) % 2 ? steel : stone);
  }
  box([556, 584, 644, 672], 0.01, 0.42, maple, "solid");
  for (const [start, color] of [[590, [0.3, 0.55, 0.61, 1]], [634, [0.83, 0.55, 0.29, 1]]] as const) {
    box([479, 482, start, start + 33], 1.17, 1.1, charcoal);
    box([482, 483, start + 2, start + 31], 1.22, 1.0, color);
    box([483, 484, start + 5, start + 28], 2.05, 0.069, chalk);
  }
}

function lower(): PlanFloor {
  const f = storey("B", -3.56, 3.56, basement, [
    [88, 1865, 274, 1348], [657, 1291, 88, 274], [657, 1291, 1348, 1396],
    [677, 792, 1396, 1452], [1164, 1273, 1396, 1452],
  ], [
    exit("y", 1865, 1083, 70, "East walk"), exit("y", 88, 537, 65, "Language centre"),
    ...windows("x", 274, 87, 187, 372, 560, 1392, 1765), ...windows("x", 1348, 91, 186, 381, 575, 1384, 1575),
    ...windows("x", 1348, 30, 1723), ...windows("x", 1348, 60, 1784),
    ...windows("x", 1452, 36, 734, 1219),
    ...windows("y", 88, 90, 365, 738, 906, 1268), ...windows("y", 1865, 91, 387, 565, 742, 916, 1263),
  ]);
  const { x, v, d, row, use, mark, box } = f;
  mark("Lower lobby", 976, 1086);
  bay(f, 677, 792, 1396, 1452, 35);
  languageCentre(f);
  // The mechanical spaces under the auditorium stay behind service doors.
  x(815, 466, 1487, d(542, "004")); x(912, 466, 660, d(545));
  v(589, 912, 1010); v(660, 815, 1010); x(1010, 466, 809, door(547, 60), shut(727, 43));
  use("004", [466, 660, 815, 912], "left", "seminar");
  v(809, 815, 1010); v(1156, 815, 1010);
  row("left", 809, 949, 815, [[914, "008B", 886], [1010, "008A", 944]]);
  row("right", 1156, 1015, 815, [[914, "008C", 885], [1010, "008D", 947]]);
  x(1010, 809, 1156, d(982, "008"));
  row("top", 815, 1010, 1156, [[1298, "010", 1226], [1487, "012", 1400]]);
  v(1304, 274, 815);
  row("left", 1304, 1487, 274, [[442, "018C", 345], [610, "016", 544], [815, "014", 748]]);
  v(1487, 815, 1010); x(439, 1487, 1708, d(1558, "018")); v(1708, 274, 510, d(366, "018A"));
  use("018", [1487, 1708, 274, 439], "top"); use("018A", [1708, 1865, 274, 510], "right");
  x(510, 1587, 1865); v(1587, 439, 510, shut(476, 35));
  row("right", 1865, 1587, 510, [[670, "025", 615], [829, "023", 767], [990, "021", 909]]);
  x(990, 1587, 1865);
  x(1152, 88, 793, d(401, "007"), d(548, "009"), d(738, "011"));
  v(465, 1152, 1348); v(638, 1152, 1348); v(793, 1152, 1396);
  use("007", [88, 465, 1174, 1348], "right", "classroom"); use("009", [465, 638, 1152, 1348], "bottom");
  use("011", [657, 793, 1152, 1396], "bottom");
  v(1141, 1152, 1396); x(1152, 1141, 1865, shut(1192, 36), d(1340, "015"), d(1560, "017"), d(1694, "017B"));
  v(1287, 1152, 1396); v(1487, 1152, 1348); v(1625, 1152, 1348); v(1746, 1152, 1348, d(1270, "017A"));
  use("015", [1287, 1487, 1152, 1348], "bottom"); use("017", [1487, 1625, 1152, 1348], "bottom");
  use("017B", [1625, 1746, 1152, 1348], "bottom"); use("017A", [1746, 1865, 1152, 1348], "right");
  for (const p of [498, 762, 976, 1260, 1490, 1710]) box([p - 15, p + 15, 1070, 1092], 3.32, 0.06, lamp, "glow");
  return f.finish([[977, 1080], [390, 824], [569, 427], [380, 482], [300, 1203], [1550, 550], [1535, 1086], [1102, 1211]],
    { openAbove: [[632, 1306, 260, 746]] });
}

function attic(): PlanFloor {
  const f = storey("4", 13.64, 3.32, tower, [[807, 1197, 1018, 1324]], windows("x", 1324, 73, 995));
  f.mark("419", 980, 1147);
  f.areas.push({ rect: [807, 1197, 1018, 1324], ceiling: { kind: "tile", long: true } });
  for (const u of [849, 925, 1001]) {
    f.box([u - 29, u + 29, 1254, 1307], 0.05, 1.5, steel, "solid");
    for (let j = 0; j < 9; j++) f.box([u - 25, u + 25, 1252, 1254], 0.31 + j * 0.1, 0.039, charcoal);
    f.tubes.push({ from: [u, 1280, 1.55], to: [u, 1280, 2.78], radius: 0.21, color: steel });
    f.tubes.push({ from: [u, 1280, 2.78], to: [u, 1020, 2.78], radius: 0.21, color: steel });
    f.box([u - 9, u + 9, 1037, 1051], 3.04, 0.055, lamp, "glow");
  }
  return f.finish([[972, 1147], [910, 1233]]);
}

// The centre stair rises between two returns. The split flights flank the entrance
// on B. Its middle stays level and clear through to the front doors on level one.
function flights(from: string, to: string, rects: readonly PlanRect[], up: Side): PlanStair[] {
  return rects.map((rect, i) => ({
    from, to, rect, up, shape: "switchback", firstLane: i ? "left" : "right",
    openSteel: { post: charcoal, cap: oak, band: stone, grip: 0.073 },
  }));
}
export const FURMAN_INTERIOR: InteriorPlan = {
  get backdrop() { return academicView(this); },
  windowPanelsByWidth: true,
  slug: "furman-hall", landmark: "Furman Hall", buildingId: "way/261715434",
  grid: 57.7, elevation: 2800, frame: entry, storey: 3.32,
  floors: [lower(), firstFloor(), upper(false), upper(true), attic()],
  stairs: [
    ...flights("B", "1", [[829, 920, 1173, 1327], [1037, 1128, 1173, 1327]], "bottom"),
    ...flights("1", "2", [[910, 997, 944, 1099], [1003, 1090, 944, 1099]], "top"),
    ...flights("2", "3", [[888, 996, 830, 1019], [1004, 1112, 830, 1019]], "top"),
    { from: "3", to: "4", rect: [1057, 1140, 1204, 1372], up: "bottom", shape: "switchback" },
  ],
  elevators: [{ car: "EA", at: [589, 960], faces: "left", floors: ["B", "1", "2", "3"] }],
  finish: { floor: [0.68, 0.61, 0.5, 1], wall: [0.86, 0.82, 0.73, 1], door: maple,
    rail: oak, stair: stone, ceiling: chalk },
  lightRange: 19, lightColor: [1, 0.94, 0.86],
};
