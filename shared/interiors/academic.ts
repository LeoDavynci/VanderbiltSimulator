// Shared fittings for the three academic halls. Sizes are in meters, even when the
// floor comes from a different sheet. Each room is drawn facing its teaching wall.
import type { PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanRect, PlanSign, Side } from "../interiorPlan";

type Color = PlanFixture["color"];
type Hall = "garland" | "calhoun" | "furman";
export interface AcademicRoom {
  name: string;
  rect: PlanRect;
  kind: "classroom" | "seminar" | "office" | "lab" | "lounge" | "hall" | "library" | "restroom";
  front: Side;
  lectern?: "left" | "right";
  /** Meters left clear along each side of the seating banks. */
  aisle?: number;
  tableColor?: Color;
}

const walnut: Color = [0.31, 0.17, 0.095, 1], oak: Color = [0.59, 0.34, 0.17, 1];
const birch: Color = [0.85, 0.66, 0.43, 1], brass: Color = [0.83, 0.62, 0.29, 1];
const iron: Color = [0.095, 0.105, 0.12, 1], graphite: Color = [0.18, 0.2, 0.22, 1];
const linen: Color = [0.87, 0.85, 0.79, 1], paper: Color = [0.96, 0.95, 0.91, 1];
const silver: Color = [0.61, 0.63, 0.64, 1], light: Color = [1, 0.98, 0.92, 1];
const teal: Color = [0.14, 0.34, 0.34, 1], oxblood: Color = [0.46, 0.15, 0.12, 1];
const spines = [teal, oxblood, brass, graphite, linen, oak] as const;
const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

// Trim follows the actual openings. Passageways, glazing and low dividers stay clear.
// Running a single member through the thickness of a partition dresses both faces.
function millwork(floor: PlanFloor, scale: number, height: number, style: Hall, fixtures: PlanFixture[], beams: PlanBeam[], signs: PlanSign[]): void {
  const modern = style === "garland", wood = modern ? graphite : walnut;
  for (const wall of floor.walls) {
    if (wall.style || wall.height || wall.to <= wall.from) continue;
    const horizontal = wall.dir === "x";
    const strip = (a: number, b: number, y: number, h: number, deep: number, color: Color, ledge = false) => {
      if (b <= a || y + h > height) return;
      const r = wall.t / 2 + deep * scale;
      const lo = wall.at - r, hi = wall.at + r;
      fixtures.push({ rect: horizontal ? [a, b, lo, hi] : [lo, hi, a, b], y, h, color, trimAlong: ledge ? undefined : wall.dir });
    };
    const edge = (a: number, b: number) => {
      if (b - a < 0.12 * scale) return;
      strip(a, b, 0, 0.12, 0.018, wood);
      if (!modern && b - a > 0.5 * scale) strip(a, b, 0.93, 0.055, 0.026, oak);
    };
    const top = height - 0.17;
    strip(wall.from, wall.to, top - 0.095, 0.095, 0.045, modern ? silver : linen);
    let start = wall.from;
    for (const o of [...(wall.openings ?? [])].sort((a, b) => a.a - b.a)) {
      const { a, b } = o;
      edge(start, a);
      start = b;
      if ((o.kind === "door" && o.name) || o.kind === "exit") {
        const exit = o.kind === "exit", mid = (a + b) / 2;
        const text = exit ? "EXIT" : o.name!.replace(/^(\d+[A-Z]?) .*/, "$1");
        for (const dir of [-1, 1]) {
          const edge = wall.at + dir * (wall.t / 2 + scale * 0.077);
          signs.push({ text, style: exit ? "exit" : "number", width: exit ? 0.51 : 0.38, height: exit ? 0.19 : 0.143,
            at: horizontal ? [mid, edge] : [edge, mid], y: (o.head ?? 2.3) + 0.025,
            faces: horizontal ? dir > 0 ? "bottom" : "top" : dir > 0 ? "right" : "left" });
        }
      }
      if (o.kind === "open" || o.kind === "fullGlass" || o.glazed) continue;
      const window = o.kind === "window" || o.kind === "exteriorWindow";
      const head = window ? 2.4 : o.head ?? 2.3, sill = window ? 0.9 : 0;
      const jamb = 0.085 * scale;
      for (const u of [a - jamb, b]) strip(u, u + jamb, sill, head - sill, 0.04, wood);
      strip(a - jamb, b + jamb, head, 0.08, 0.042, wood);
      if (window) {
        strip(a - jamb, b + jamb, 0.84, 0.065, 0.11, linen, true);
        // Inner muntins divide the tall lancets without blocking daylight.
        strip(a, b, 1.51, 0.032, 0.012, wood);
        continue;
      }
      if (modern) continue;
      strip(a - jamb * 1.5, b + jamb * 1.5, head + 0.08, 0.036, 0.065, oak);
      if (top - head < 0.58 || b - a > 2.5 * scale) continue;
      // Paired pointed timber mouldings and a brass key above each lintel.
      const mid = (a + b) / 2, rise = Math.min(0.48, (b - a) * 0.27 / scale);
      const point = (u: number, h: number): [number, number, number] =>
        horizontal ? [u, wall.at, h] : [wall.at, u, h];
      for (const u of [a, b]) {
        const knee = point(u + (mid - u) * 0.32, head + 0.12 + rise * 0.52);
        const size = [wall.t / scale + 0.07, 0.05] as const;
        beams.push({ from: point(u, head + 0.1), to: knee, size, color: wood },
          { from: knee, to: point(mid, head + 0.1 + rise), size, color: wood });
      }
      strip(mid - jamb / 2, mid + jamb / 2, head + 0.055 + rise, 0.105, 0.05, brass);
    }
    edge(start, wall.to);
  }
}

function fitRoom(floor: PlanFloor, room: AcademicRoom, scale: number, height: number, style: Hall, fixtures: PlanFixture[], signs: PlanSign[], index: number): void {
  const { front, kind, rect: [l, r, t, b] } = room;
  const alongX = front === "top" || front === "bottom";
  const width = (alongX ? r - l : b - t) / scale, depth = (alongX ? b - t : r - l) / scale;
  if (width < 1 || depth < 1) return;
  const mid = width / 2, ceiling = height - 0.16;
  const at = (x: number, z: number): PlanPoint => {
    switch (front) {
      case "top": return [l + x * scale, t + z * scale];
      case "bottom": return [r - x * scale, b - z * scale];
      case "left": return [l + z * scale, b - x * scale];
      case "right": return [r - z * scale, t + x * scale];
    }
  };
  const box = (x: number, z: number, w: number, d: number, y: number, h: number, color: Color,
    surface: PlanFixture["surface"] = "detail", seat?: PlanFixture["seat"]) => {
    const [x0, y0] = at(x - w / 2, z - d / 2), [x1, y1] = at(x + w / 2, z + d / 2);
    fixtures.push({ rect: [Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1)], y, h, color, surface, seat });
  };
  const modern = style === "garland", calhoun = style === "calhoun";
  const wood = modern ? birch : oak;
  const lab = kind === "lab", teaching = lab || kind === "classroom" || kind === "seminar";
  const seatColor = lab ? iron : calhoun && index % 3 === 1 ? graphite : birch;
  const carpet: Color = calhoun ? [0.22, 0.25, 0.3, 1] : [0.28, 0.29, 0.31, 1];

  // Flush flooring, woven stripes, suspended acoustic tiles and recessed light panels.
  if (kind !== "hall") {
    const tile = lab || kind === "restroom";
    box(mid, depth / 2, width, depth, 0.002, 0.006, tile ? linen : carpet);
    if (kind === "office" || kind === "restroom") {
      const length = Math.min(1.2, depth * 0.45);
      box(mid, depth / 2, 0.38, length + 0.06, ceiling - 0.063, 0.055, silver);
      box(mid, depth / 2, 0.32, length, ceiling - 0.076, 0.016, light, "glow");
    }
    if (teaching) {
      for (let x = 0.6; x < width - 0.15; x += 1.2) {
        if (!tile) box(x, depth / 2, 0.085, depth, 0.009, 0.002, [0.25, 0.27, 0.31, 1]);
        box(x, depth / 2, 0.021, depth, ceiling - 0.02, 0.02, silver);
      }
      for (let z = 0.6; z < depth; z += 0.6) box(mid, z, width, 0.016, ceiling - 0.019, 0.018, silver);
      const nx = Math.max(1, Math.floor(width / 2.4)), nz = Math.max(1, Math.floor(depth / 2.4));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = (i + 0.5) * width / nx, z = (j + 0.5) * depth / nz;
        box(x, z, Math.min(width, 1.25), 0.64, ceiling - 0.057, 0.05, silver);
        box(x, z, Math.min(width, 1.18), 0.57, ceiling - 0.065, 0.018, light, "glow");
      }
    }
  }

  // Long trestle tables and chair shells. Solid worktops keep the aisle playable.
  function table(x: number, z: number, w: number, d: number, top: Color, h = 0.76): void {
    box(x, z, w, d, h - 0.05, 0.05, top, "solid");
    for (const side of [-1, 1]) {
      const u = x + side * (w / 2 - 0.12);
      box(u, z, 0.065, 0.09, 0.06, h - 0.11, graphite);
      box(u, z, 0.07, d - 0.04, 0.015, 0.055, iron);
    }
    box(x, z - d * 0.32, w - 0.2, 0.04, h - 0.19, 0.14, graphite);
  }
  function chair(x: number, z: number, reverse = false, desk = true): void {
    const sign = reverse ? -1 : 1, y = lab ? 0.58 : 0.45;
    box(x, z, 0.43, 0.42, y - 0.06, 0.06, seatColor, "detail", {
      faces: reverse ? opposite[front] : front, rise: 0, table: desk ? { ahead: 0.5, top: lab ? 0.9 : 0.76 } : undefined,
    });
    for (const offset of [-0.175, 0.175]) {
      box(x + offset, z + sign * 0.09, 0.031, 0.035, 0.02, y - 0.04, iron);
      box(x + offset, z, 0.032, 0.39, 0.013, 0.03, iron);
    }
    if (lab) return;
    box(x, z + sign * 0.19, 0.3, 0.03, y, 0.15, graphite);
    box(x, z + sign * 0.2, 0.43, 0.045, y + 0.12, 0.27, seatColor);
  }
  function shelf(x: number, w: number): void {
    box(x, 0.23, w, 0.35, 0.015, 1.87, modern ? wood : walnut, "solid");
    const count = Math.max(2, Math.floor(w / 0.17));
    for (let row = 0; row < 4; row++) {
      const h = 0.21 + row * 0.4;
      box(x, 0.418, w, 0.06, h - 0.055, 0.055, wood);
      for (let i = 0; i < count; i++) {
        const v = row * 5 + i + index;
        box(x + ((i + 0.5) / count - 0.5) * (w - 0.12), 0.42, (w - 0.15) / count, 0.045,
          h, 0.21 + 0.025 * (v % 5), spines[v % spines.length]!);
      }
    }
  }
  function notices(x: number, w: number): void {
    // Pinboards need a continuous patch of wall, especially on the old window bays.
    const p = at(x, 0), centre = alongX ? p[0] : p[1], half = w * scale / 2;
    const backing = floor.walls.some(wall => wall.dir === (alongX ? "x" : "y") &&
      Math.abs(wall.at - (alongX ? p[1] : p[0])) < wall.t / 2 + 0.03 * scale &&
      wall.from <= centre - half && wall.to >= centre + half &&
      !wall.openings?.some(o => o.a < centre + half && o.b > centre - half));
    if (!backing) return;
    box(x, 0.092, w, 0.09, 1.08, 1.02, walnut);
    box(x, 0.147, w - 0.08, 0.03, 1.12, 0.94, oak);
    for (let i = 0; i < 4; i++) {
      const cx = x + (i - 1.5) * w * 0.225, y = 1.25 + (i * 3 + index) % 5 * 0.08;
      box(cx, 0.166, w * 0.19, 0.012, y, 0.39, i % 3 ? paper : birch);
      box(cx, 0.174, w * 0.14, 0.009, y + 0.25, 0.066, spines[(i + index) % 4]!);
      box(cx, 0.175, 0.027, 0.012, y + 0.36, 0.027, oxblood);
    }
  }
  if (teaching) {
    const seminar = kind === "seminar";
    const w = Math.min(width * 0.64, seminar ? 2.2 : 4.6);
    const slate: Color = calhoun ? [0.23, 0.32, 0.36, 1] : [0.105, 0.16, 0.15, 1];
    box(mid, 0.11, w + 0.11, 0.09, 0.95, 1.27, seminar ? iron : silver);
    box(mid, 0.165, w, 0.038, 1, 1.17, seminar ? [0.08, 0.13, 0.18, 1] : modern ? paper : slate);
    const lessons = {
      calhoun: ["Opportunity cost", "Demand and elasticity", "Marginal analysis"],
      garland: ["Observation and inference", "Visual perception", "Experimental design"],
      furman: ["Narrative voice", "Translation workshop", "Language and memory"],
    };
    const examples = {
      calhoun: ["One hour of sleep or one more review session?", "How much does quantity change when price rises?", "Compare the next cup of coffee with the last."],
      garland: ["What did you measure? What did you infer?", "How does contrast affect response time?", "Identify the variable. Choose a control."],
      furman: ["Whose story is it? Who gets to tell it?", "Find an idiom that changes in translation.", "What do we remember when the words are gone?"],
    };
    const topic = index % 3;
    signs.push({ at: at(mid, 0.192), y: 1.015, faces: opposite[front], width: w - 0.04, height: 1.14,
      style: seminar ? "screen" : modern ? "marker" : "chalk",
      text: [lessons[style][topic], examples[style][topic], seminar ? "Small groups  /  10 min" : "Discuss in pairs. Bring one example."].join("\n") });
    if (!seminar) {
      box(mid, 0.21, w, 0.12, 0.93, 0.045, silver);
      box(mid + w * 0.27, 0.22, 0.16, 0.055, 0.978, 0.05, graphite);
      box(mid - w * 0.23, 0.22, 0.09, 0.018, 0.98, 0.018, modern ? teal : paper);
      if (depth > 4) {
        const z = depth * 0.43;
        box(mid, z, 0.06, 0.06, ceiling - 0.34, 0.32, iron);
        box(mid, z, 0.45, 0.36, ceiling - 0.46, 0.14, linen);
        box(mid - 0.1, z - 0.18, 0.1, 0.045, ceiling - 0.44, 0.1, graphite);
      }
    }
    if (width > 4 && depth > 3) {
      // Instructor console, gooseneck microphone, confidence monitor.
      const x = room.lectern === "left" ? 1 : width - 1;
      box(x, 0.98, 0.77, 0.57, 0.02, 0.99, graphite, "solid");
      box(x, 0.98, 0.86, 0.66, 1.01, 0.065, wood);
      box(x, 1.15, 0.05, 0.05, 1.07, 0.19, iron);
      box(x, 1.15, 0.46, 0.045, 1.19, 0.29, iron);
      box(x - 0.33, 1.14, 0.018, 0.018, 1.07, 0.33, iron);
      box(x - 0.33, 1.14, 0.04, 0.08, 1.4, 0.04, graphite);
    }
    if (lab && width > 5) {
      // Wall cabinets, glazed uppers, work surface, basin and a high swan-neck tap.
      const x = 0.92;
      box(x, 0.43, 1.45, 0.66, 0.04, 0.83, birch, "solid");
      box(x, 0.43, 1.5, 0.71, 0.87, 0.055, silver);
      box(x, 0.46, 0.6, 0.37, 0.925, 0.01, graphite);
      box(x, 0.23, 0.04, 0.04, 0.93, 0.28, silver);
      box(x, 0.33, 0.04, 0.22, 1.21, 0.04, silver);
      box(x, 0.24, 1.45, 0.31, 1.48, 0.86, birch);
      for (const dx of [-0.35, 0.35]) box(x + dx, 0.402, 0.59, 0.024, 1.56, 0.7, [0.39, 0.51, 0.51, 1]);
    }
    // Separate banks leave a continuous center aisle and cross-aisles at both ends.
    const bank = mid - 0.62 - (room.aisle ?? 0.7);
    if (bank < 0.62 || depth < 3) return;
    const start = depth < 4.6 ? 1.38 : 2.12, pitch = lab ? 2.1 : 1.32;
    const seats = Math.max(1, Math.floor(bank / (lab ? 0.96 : 0.71)));
    for (let row = 0; start + row * pitch <= depth - 1.28; row++) {
      const z = start + row * pitch;
      for (const side of [-1, 1]) {
        const x = mid + side * (0.62 + bank / 2);
        table(x, z, bank, lab ? 0.83 : 0.56, room.tableColor ?? (lab || !calhoun ? birch : seminar ? walnut : paper), lab ? 0.9 : 0.76);
        for (let i = 0; i < seats; i++) chair(x + bank * ((i + 0.5) / seats - 0.5), z + (lab ? 0.6 : 0.5));
        if ((row + index + side) % 3 === 0) {
          box(x, z, 0.28, 0.21, lab ? 0.905 : 0.765, 0.035, spines[(row + index) % 4]!);
          box(x, z, 0.26, 0.2, lab ? 0.94 : 0.8, 0.008, paper);
        }
      }
    }
    return;
  }
  if (kind === "restroom") {
    const n = Math.max(1, Math.floor(width / 1.2));
    box(mid, 0.37, width - 0.16, 0.54, 0.78, 0.1, linen, "solid");
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * width / n;
      box(x, 0.39, 0.49, 0.31, 0.881, 0.03, silver);
      box(x, 0.2, 0.055, 0.08, 0.88, 0.15, graphite);
      box(x, 0.12, 0.71, 0.06, 1.1, 0.86, [0.58, 0.69, 0.74, 1]);
      if (depth > 4 && i < n - 1) {
        const u = (i + 1) * width / n;
        box(u, depth - 0.8, 0.055, 1.45, 0.2, 1.7, silver, "solid");
        box(x, depth - 0.5, 0.42, 0.61, 0.02, 0.41, paper, "solid");
        box(x, depth - 0.23, 0.45, 0.21, 0.42, 0.41, paper);
      }
    }
    return;
  }
  if (kind === "lounge" || kind === "hall") {
    notices(mid, Math.min(width * 0.83, 1.76));
    if (depth < 2.8) return;
    const w = Math.min(width - 0.4, 2.4);
    box(mid, 0.57, w, 0.71, 0.1, 0.23, walnut, "solid");
    box(mid, 0.28, w, 0.18, 0.3, 0.63, teal);
    for (const side of [-1, 1]) {
      box(mid + side * w / 4, 0.62, w / 2 - 0.02, 0.6, 0.33, 0.13, teal, "detail", { faces: opposite[front], rise: 0 });
      box(mid + side * (w / 2 - 0.055), 0.57, 0.11, 0.7, 0.4, 0.24, wood);
    }
    return;
  }
  if (kind === "library") {
    const count = Math.ceil(width / 1.3);
    for (let i = 0; i < count; i++) shelf((i + 0.5) * width / count, width / count - 0.04);
    if (depth > 4 && width > 4) {
      for (const x of [0.97, width - 0.97]) {
        table(x, depth * 0.55, 1.25, 0.92, wood);
        chair(x, depth * 0.55 + 0.65);
        chair(x, depth * 0.55 - 0.65, true);
      }
    }
    return;
  }
  // Faculty offices have a bookcase, a pinboard and a computer workstation.
  if (width < 2.15 || depth < 2.35) {
    if (depth > 1.8) shelf(mid, Math.min(1.1, width - 0.12));
    else notices(mid, width * 0.78);
    return;
  }
  const w = Math.min(1.53, width * 0.55), x = width - w / 2 - 0.14;
  shelf((width - w) / 2, Math.min(1.04, width - w - 0.38));
  table(x, 0.51, w, 0.68, wood);
  box(x, 0.39, 0.24, 0.18, 0.76, 0.035, iron);
  box(x, 0.39, 0.045, 0.05, 0.79, 0.19, graphite);
  box(x, 0.39, 0.54, 0.065, 0.91, 0.33, iron);
  box(x, 0.428, 0.49, 0.014, 0.94, 0.28, [0.2, 0.36, 0.46, 1]);
  box(x, 0.69, 0.39, 0.15, 0.76, 0.025, graphite);
  if (width >= 2.8 || depth > 3.4) chair(x, 1.06);
  if (width > 3.3) notices(x - 0.23, 1.25);
  // A few offices have a desk lamp, others have a paper tray and marked-up notes.
  if (index % 3 === 0) {
    box(x + 0.4, 0.45, 0.2, 0.17, 0.76, 0.035, brass);
    box(x + 0.4, 0.45, 0.03, 0.03, 0.79, 0.37, brass);
    box(x + 0.4, 0.45, 0.26, 0.17, 1.15, 0.12, teal);
    box(x + 0.4, 0.45, 0.23, 0.15, 1.14, 0.015, light, "glow");
  } else {
    box(x - 0.41, 0.59, 0.28, 0.35, 0.76, 0.045, index % 2 ? oxblood : teal);
    box(x - 0.4, 0.59, 0.24, 0.31, 0.805, 0.022, paper);
    box(x - 0.4, 0.64, 0.16, 0.015, 0.827, 0.014, iron);
  }
}

export function furnishAcademic(floor: PlanFloor, pxPerM: number, height: number, style: Hall, rooms: readonly AcademicRoom[]): PlanFloor {
  const fixtures = [...(floor.fixtures ?? [])], beams = [...(floor.beams ?? [])];
  const signs = [...(floor.signs ?? [])];
  millwork(floor, pxPerM, height, style, fixtures, beams, signs);
  rooms.forEach((room, index) => fitRoom(floor, room, pxPerM, height, style, fixtures, signs, index));
  // Office leaves share the floor's instanced swing mesh. The hinge nearest
  // the corner lets the door swing into the office, away from the corridor.
  const offices = new Map(rooms.filter(r => r.kind === "office").map(r => [r.name, r.rect]));
  const walls = floor.walls.map(wall => {
    const horizontal = wall.dir === "x";
    const openings = wall.openings?.map((o): PlanOpening => {
      if (o.kind !== "door" || !o.name || o.hinge) return o;
      const rect = offices.get(o.name);
      if (!rect) return o;
      const [l, r, t, b] = rect;
      const [lo, hi, near, far] = horizontal ? [l, r, t, b] : [t, b, l, r];
      if (o.a < lo || o.b > hi || (wall.at !== near && wall.at !== far)) return o;
      const into = horizontal ? wall.at === near ? "bottom" : "top" : wall.at === near ? "right" : "left";
      return { ...o, name: undefined, hinge: o.a - lo < hi - o.b ? "a" : "b", into };
    });
    return { ...wall, openings };
  });
  return { ...floor, walls, fixtures, beams, signs };
}
