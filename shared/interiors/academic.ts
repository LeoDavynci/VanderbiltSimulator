// Shared fittings for the three academic halls. Sizes are in meters, even when the
// floor comes from a different sheet. Each room is drawn facing its teaching wall.
import type { PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanRect, PlanSign, Side } from "../interiorPlan";

import { academicDecor } from "./academicDecor";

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
      if (o.kind === "exit" && o.glazed && modern) {
        const depth = 0.065 * scale;
        for (const u of [a, b - depth]) strip(u, u + depth, 0, top, 0.02, graphite);
        strip(a, b, (o.rise ?? 0) + 2.21, 0.08, 0.02, graphite);
        strip(a + depth, b - depth, (o.rise ?? 0) + 1, 0.065, 0.045, silver, true);
      }
      if (o.kind === "open" || o.kind === "fullGlass" || o.glazed) continue;
      const window = o.kind === "window" || o.kind === "exteriorWindow";
      const head = o.head ?? (window ? 2.4 : 2.3), sill = window ? 0.9 : 0;
      // Rebate the lining into the leaf clearance so the bright wall beyond
      // cannot show through a closed door. The frame itself has no collider.
      if (!window && o.kind === "door") {
        const lip = scale * 0.024;
        strip(a, a + lip, 0, head, 0.012, wood, true);
        strip(b - lip, b, 0, head, 0.012, wood, true);
      }
      const jamb = 0.085 * scale;
      for (const u of [a - jamb, b]) strip(u, u + jamb, sill, head - sill, 0.04, wood);
      strip(a - jamb, b + jamb, head, 0.08, 0.042, wood);
      if (window) {
        strip(a, b, 0, 0.12, 0.018, wood);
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
  const darkChair = calhoun && ["203", "218", "320", "337", "423"].includes(room.name);
  const stackedBoards = calhoun && (room.name === "218" || room.name === "337");
  const studio = modern && room.name === "260";
  const tablets = style === "furman" && room.name === "209";
  const seatColor = lab ? iron : darkChair ? graphite : birch;
  // Fine inlays attached to a backing only need the broad faces.
  const inlay = (x: number, z: number, w: number, y: number, h: number, color: Color) => {
    const [a, c] = at(x - w / 2, z - 0.004), [b, d] = at(x + w / 2, z);
    fixtures.push({ rect: [Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)],
      y, h, color, trimAlong: alongX ? "x" : "y" });
  };

  // The tiled ceiling is part of the room finish. Mount the lamps below it.
  if (kind === "office" || kind === "restroom") {
    const length = Math.min(1.2, depth * 0.45);
    box(mid, depth / 2, 0.38, length + 0.06, ceiling - 0.063, 0.055, silver);
    box(mid, depth / 2, 0.32, length, ceiling - 0.076, 0.016, light, "glow");
  } else if (style === "furman" && ["109", "209"].includes(room.name)) {
    for (const x of [width * 0.25, width * 0.75]) {
      box(x, depth / 2, 0.75, depth - 1.3, ceiling - 0.07, 0.07, silver);
      const n = Math.round((depth - 1.4) / 1.2);
      const pitch = (depth - 1.4) / n;
      for (let i = 0; i < n; i++)
        box(x, 0.7 + (i + 0.5) * pitch, 0.68, pitch - 0.035, ceiling - 0.08, 0.018, light, "glow");
    }
  } else if (teaching) {
    const nx = Math.max(1, Math.floor(width / 2.4)), nz = Math.max(1, Math.floor(depth / 2.4));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = (i + 0.5) * width / nx, z = (j + 0.5) * depth / nz;
      box(x, z, Math.min(width, 1.25), 0.64, ceiling - 0.057, 0.05, silver);
      box(x, z, Math.min(width, 1.18), 0.57, ceiling - 0.065, 0.018, light, "glow");
    }
  } else if (!modern && kind !== "hall" && ceiling > 3.12) {
    // Opal glass lantern with a bronze cage and square stepped canopy.
    const z = depth / 2, y = ceiling - 0.79;
    box(mid, z, 0.25, 0.25, ceiling - 0.06, 0.064, brass);
    box(mid, z, 0.035, 0.035, y + 0.39, 0.35, iron);
    box(mid, z, 0.365, 0.365, y, 0.37, light, "glow");
    for (const dy of [-0.045, 0.37]) box(mid, z, 0.436, 0.436, y + dy, 0.045, brass);
    for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18])
      box(mid + a, z + b, 0.037, 0.037, y, 0.37, iron);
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
    if (lab && !studio) return;
    box(x, z + sign * 0.19, 0.3, 0.03, y, 0.15, graphite);
    box(x, z + sign * 0.2, 0.43, 0.045, y + 0.12, 0.27, seatColor);
  }
  function shelf(x: number, w: number): void {
    box(x, 0.23, w, 0.35, 0.015, 1.87, modern ? wood : walnut, "solid");
    const count = Math.max(2, Math.floor(w / 0.108));
    box(x, 0.25, w + 0.026, 0.42, 1.885, 0.055, wood);
    inlay(x, 0.409, w - 0.083, 0.13, 1.66, [0.19, 0.12, 0.08, 1]);
    for (let row = 0; row < 4; row++) {
      const h = 0.21 + row * 0.4;
      box(x, 0.418, w, 0.06, h - 0.055, 0.055, wood);
      for (let i = 0; i < count; i++) {
        const v = row * 7 + i + index, slot = (w - 0.11) / count;
        const u = x + (i + 0.5 - count / 2) * slot, bh = 0.215 + 0.027 * ((v * 3) % 5);
        if (v % 19 === 0) continue;
        inlay(u, 0.418, slot - 0.005, h, bh, spines[v % spines.length]!);
        if (v % 3 === 0) inlay(u, 0.425, slot * 0.66, h + bh - 0.09, 0.043, paper);
      }
    }
  }
  // Pinboards and clocks need continuous backing between the old window bays.
  function backing(x: number, w: number): boolean {
    const p = at(x, 0), centre = alongX ? p[0] : p[1], half = w * scale / 2;
    return floor.walls.some(wall => wall.dir === (alongX ? "x" : "y") &&
      Math.abs(wall.at - (alongX ? p[1] : p[0])) < wall.t / 2 + 0.03 * scale &&
      wall.from <= centre - half && wall.to >= centre + half &&
      !wall.openings?.some(o => o.a < centre + half && o.b > centre - half));
  }
  function notices(x: number, w: number): void {
    if (!backing(x, w)) return;
    // These offices sit under the sloped seating in Furman 114.
    if (style === "furman" && floor.id === "B" && ["018C", "016", "014"].includes(room.name)) return;
    box(x, 0.092, w, 0.09, 1.08, 1.02, walnut);
    signs.push({ at: at(x, 0.151), y: 1.115, faces: opposite[front], width: w - 0.07, height: 0.95,
      style: kind === "office" && index % 3 === 2 ? "art" : "notice", text: style });
  }
  function reader(x: number, z: number, y: number, cover: Color): void {
    // Two page blocks, a ribbon marker and a pencil left across one page.
    box(x, z, 0.36, 0.23, y, 0.012, cover);
    for (const side of [-1, 1]) box(x + side * 0.086, z, 0.166, 0.214, y + 0.012, 0.024, paper);
    box(x, z + 0.084, 0.013, 0.105, y + 0.021, 0.005, oxblood);
    box(x + 0.11, z, 0.011, 0.161, y + 0.036, 0.011, brass);
  }
  function desktop(x: number, z: number, y: number): void {
    // A warm document over a cool desktop with a task bar and a title line.
    inlay(x, z, 0.49, y, 0.28, [0.2, 0.36, 0.46, 1]);
    inlay(x, z + 0.006, 0.49, y, 0.022, graphite);
    inlay(x + 0.035, z + 0.006, 0.22, y + 0.039, 0.221, linen);
    inlay(x + 0.02, z + 0.012, 0.137, y + 0.215, 0.013, iron);
  }
  if (teaching) {
    const seminar = kind === "seminar";
    const w = stackedBoards ? 2.52 : Math.min(width * 0.64, seminar ? 2.2 : 4.6);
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
    // Leave the corners clear for door headers, the lectern and lab cabinetry.
    if (!lab && width - w > 3.35) notices(room.lectern === "left" ? width - 0.95 : 0.95, 1.26);
    if (stackedBoards) {
      box(mid, 0.11, w + 0.11, 0.09, 2.22, 1.09, silver);
      box(mid, 0.16, w, 0.038, 2.26, 1, slate);
      for (const side of [-1, 1]) box(mid + side * (w / 2 + 0.08), 0.164, 0.052, 0.095, 0.85, 2.51, iron);
      signs.push({ at: at(mid, 0.19), y: 2.27, faces: opposite[front], width: w - 0.04, height: 0.98,
        style: "chalk", text: "Market equilibrium\nQuantity supplied = quantity demanded\nWhat shifts the demand curve?" });
    } else if (ceiling > 2.88 && backing(mid, 0.43)) {
      box(mid, 0.124, 0.41, 0.12, 2.36, 0.41, modern ? iron : walnut);
      inlay(mid, 0.19, 0.36, 2.385, 0.36, paper);
      for (const side of [-1, 1]) {
        inlay(mid + 0.158 * side, 0.198, 0.025, 2.556, 0.018, graphite);
        inlay(mid, 0.198, 0.018, 2.553 + 0.158 * side, 0.025, graphite);
      }
      inlay(mid, 0.2, 0.016, 2.56, 0.14, iron);
      inlay(mid + 0.048, 0.204, 0.103, 2.555, 0.02, oxblood);
    }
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
      // Inset wood panel and perforated equipment bay on the audience side.
      inlay(x, 1.273, 0.68, 0.12, 0.82, wood);
      inlay(x, 1.283, 0.53, 0.24, 0.24, graphite);
      for (const h of [0.28, 0.35, 0.42]) inlay(x, 1.292, 0.42, h, 0.017, iron);
      box(x, 0.84, 0.36, 0.15, 1.076, 0.022, iron);
    }
    if (studio) {
      // Lab 260 has continuous drawers along both long sides, with a gap
      // at the entrance and a clear path beside the mobile benches.
      for (const dir of [-1, 1]) {
        const x = dir < 0 ? 0.42 : width - 0.42;
        for (let z = 1.9; z < depth - 3.65; z += 0.98) {
          box(x, z, 0.58, 0.97, 0.08, 0.78, silver, "solid");
          box(x, z, 0.66, 0.98, 0.86, 0.055, graphite);
          for (const y of [0.34, 0.71]) box(x - dir * 0.306, z, 0.04, 0.32, y, 0.025, iron);
        }
      }
    }
    if (lab && width > 5 && !studio) {
      // Wall cabinets, glazed uppers, work surface, basin and a high swan-neck tap.
      const x = 0.92;
      box(x, 0.43, 1.45, 0.66, 0.04, 0.83, birch, "solid");
      box(x, 0.43, 1.5, 0.71, 0.87, 0.055, silver);
      box(x, 0.46, 0.6, 0.37, 0.925, 0.01, graphite);
      box(x, 0.23, 0.04, 0.04, 0.93, 0.28, silver);
      box(x, 0.33, 0.04, 0.22, 1.21, 0.04, silver);
      box(x, 0.24, 1.45, 0.31, 1.48, 0.86, birch);
      for (const side of [-1, 1]) {
        const u = x + side * 0.35;
        inlay(u, 0.408, 0.59, 1.56, 0.7, [0.39, 0.51, 0.51, 1]);
        inlay(u, 0.417, 0.59, 1.89, 0.025, silver);
        box(x + side * 0.05, 0.425, 0.026, 0.046, 1.61, 0.16, graphite);
        box(u, 0.775, 0.23, 0.035, 0.76, 0.022, graphite);
      }
      inlay(x, 0.769, 0.012, 0.04, 0.83, walnut);
      box(x, 0.315, 1.29, 0.105, 1.45, 0.03, light, "glow");
    }
    // Separate banks leave a continuous center aisle and cross-aisles at both ends.
    const bank = mid - 0.62 - (room.aisle ?? 0.7);
    if (bank < 0.62 || depth < 3) return;
    if (tablets) {
      // Separate maple chairs with a right-hand writing pad and a sled base.
      for (let row = 0; row < 5; row++) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = mid + side * (0.82 + 0.71 * i), z = 2.31 + row * 1.21;
        chair(x, z, false, false);
        box(x + 0.205, z - 0.12, 0.035, 0.045, 0.43, 0.25, iron);
        box(x + 0.105, z - 0.25, 0.34, 0.27, 0.68, 0.035, paper);
      }
      return;
    }
    // The upper Calhoun teaching rooms use tighter row spacing. Keep the centre
    // aisle and a full cross passage behind the last chair.
    const compact = calhoun && ["203", "204", "218", "320", "337"].includes(room.name);
    const start = compact ? 1.96 : depth < 4.6 ? 1.38 : 2.12;
    const pitch = compact ? (depth - start - 1.51) / (room.name === "203" ? 3 : 4) : lab ? 2.1 : 1.32;
    const span = studio ? 2.14 : bank;
    const seats = Math.max(1, Math.floor(span / (lab ? 0.96 : compact ? 0.63 : 0.71)));
    for (let row = 0; start + row * pitch <= depth - (modern && room.name === "023" ? 1.8 : 1.28) && (!studio || row < 3); row++) {
      const z = start + row * pitch;
      for (const side of [-1, 1]) {
        // The first two rows in 132 stop at the steps up to the escape.
        if (style === "furman" && room.name === "132" && side > 0 && row < 2) continue;
        const x = mid + side * (0.62 + bank / 2);
        if (studio) for (const dx of [-0.94, 0.94]) for (const dz of [-0.31, 0.31])
          box(x + dx, z + dz, 0.085, 0.1, 0, 0.095, iron);
        table(x, z, span, lab ? 0.83 : 0.56, room.tableColor ?? (lab || !calhoun ? birch : seminar ? walnut : paper), lab ? 0.9 : 0.76);
        for (let i = 0; i < seats; i++) chair(x + span * ((i + 0.5) / seats - 0.5), z + (lab ? 0.6 : 0.5));
        const set = (row + index + (side > 0 ? 2 : 0)) % 4;
        const u = x + side * (span / 2 - 0.245);
        if (lab && set < 2) {
          // Bench instrument with a recessed display, twin knobs and a paper feed.
          box(u, z - 0.16, 0.375, 0.32, 0.9, 0.245, linen);
          inlay(u - 0.065, z + 0.01, 0.19, 0.945, 0.144, graphite);
          inlay(u - 0.065, z + 0.02, 0.165, 0.958, 0.118, teal);
          for (const h of [0.96, 1.045]) box(u + 0.102, z + 0.02, 0.052, 0.05, h, 0.052, iron);
          box(u, z - 0.17, 0.2, 0.16, 1.145, 0.024, paper);
        } else if (set === 2) {
          reader(u, z - 0.152, lab ? 0.9 : 0.76, spines[(row + index) % 4]!);
        } else if (!modern && set === 3) {
          box(u, z - 0.1, 0.083, 0.083, 0.76, 0.193, index % 2 ? teal : silver);
          box(u, z - 0.1, 0.062, 0.062, 0.953, 0.04, graphite);
        }
      }
    }
    return;
  }
  if (kind === "restroom") {
    const n = Math.max(1, Math.floor(width / 1.2));
    box(mid, 0.37, width - 0.16, 0.54, 0.78, 0.1, linen, "solid");
    box(mid, 0.162, width - 0.21, 0.13, 2.02, 0.07, light, "glow");
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * width / n;
      box(x, 0.39, 0.49, 0.31, 0.881, 0.03, silver);
      box(x, 0.2, 0.055, 0.08, 0.88, 0.15, graphite);
      box(x, 0.255, 0.055, 0.145, 1.01, 0.033, silver);
      box(x, 0.39, 0.058, 0.058, 0.911, 0.003, iron);
      box(x, 0.12, 0.71, 0.06, 1.1, 0.86, [0.58, 0.69, 0.74, 1]);
      if (width / n > 1.15) {
        box(x + 0.437, 0.16, 0.128, 0.135, 1.18, 0.26, paper);
        inlay(x + 0.437, 0.234, 0.052, 1.22, 0.11, teal);
      }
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
    const fabric = modern || index % 2 ? teal : oxblood;
    box(mid, 0.28, w, 0.18, 0.3, 0.63, fabric);
    for (const side of [-1, 1]) {
      box(mid + side * w / 4, 0.62, w / 2 - 0.02, 0.6, 0.33, 0.13, fabric, "detail", { faces: opposite[front], rise: 0 });
      box(mid + side * w / 4, 0.386, w / 2 - 0.024, 0.12, 0.46, 0.48, fabric);
      box(mid + side * (w / 2 - 0.11), 0.83, 0.075, 0.075, 0, 0.1, walnut);
      box(mid + side * (w / 2 - 0.055), 0.57, 0.11, 0.7, 0.4, 0.24, wood);
      if (w >= 1.8) {
        const x = mid + side * (w / 2 - 0.32);
        box(x, 0.494, 0.368, 0.137, 0.46, 0.335, side < 0 ? birch : linen);
        for (const offset of [-0.051, 0.051]) inlay(x + offset, 0.57, 0.031, 0.46, 0.335, fabric);
      }
    }
    return;
  }
  if (kind === "library") {
    const count = Math.ceil(width / 1.3);
    for (let i = 0; i < count; i++) shelf((i + 0.5) * width / count, width / count - 0.04);
    if (depth > 4 && width > 4) {
      for (const x of [0.97, width - 0.97]) {
        const z = depth * 0.55, u = x + (x < mid ? -0.415 : 0.415);
        table(x, z, 1.25, 0.92, wood);
        chair(x, z + 0.65);
        chair(x, z - 0.65, true);
        reader(x, z, 0.76, oxblood);
        // Brass reading lamp, stepped green shade and hanging pull.
        box(u, z, 0.21, 0.168, 0.76, 0.038, brass);
        box(u, z, 0.032, 0.032, 0.798, 0.342, brass);
        box(u, z, 0.302, 0.145, 1.14, 0.08, teal);
        box(u, z, 0.26, 0.104, 1.22, 0.03, teal);
        box(u, z, 0.26, 0.108, 1.125, 0.015, light, "glow");
        box(u + 0.116, z, 0.012, 0.012, 0.981, 0.144, brass);
        box(u + 0.116, z, 0.025, 0.025, 0.96, 0.025, brass);
        for (let i = 0; i < 3; i++) {
          const a = 2 * x - u + i * 0.009;
          box(a, z, 0.26, 0.32, 0.76 + i * 0.044, 0.044, spines[i]!);
          box(a, z, 0.264, 0.306, 0.768 + i * 0.044, 0.029, paper);
        }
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
  desktop(x, 0.435, 0.94);
  box(x, 0.69, 0.39, 0.15, 0.76, 0.025, graphite);
  box(x + 0.266, 0.69, 0.069, 0.1, 0.76, 0.036, iron);
  if (!modern && w > 1.24) {
    // Narrow drawer pedestal at the end opposite the stationery.
    const u = x + (index % 3 === 0 ? -1 : 1) * (w / 2 - 0.185);
    box(u, 0.507, 0.356, 0.585, 0.06, 0.65, walnut);
    for (const y of [0.075, 0.29, 0.505]) {
      inlay(u, 0.808, 0.33, y, 0.19, oak);
      box(u, 0.827, 0.155, 0.05, y + 0.12, 0.023, brass);
    }
    box(u, 0.473, 0.123, 0.123, 0.76, 0.139, index % 2 ? teal : oxblood);
    for (const side of [-1, 1]) box(u + side * 0.03, 0.47, 0.014, 0.014, 0.899, 0.046 + 0.012 * side, brass);
  }
  if (width >= 2.8 || depth > 3.4) chair(x, 1.06);
  if (width > 3.3) notices(x - 0.23, 1.25);
  // A few offices have a desk lamp, others have a paper tray and marked-up notes.
  if (index % 3 === 0 || modern && ["201", "229", "301", "349", "393"].includes(room.name)) {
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
      if (o.kind !== "door" || o.hinge) return o;
      if (!o.name) {
        if (style === "calhoun") return o;
        return { ...o, hinge: o.b - o.a >= pxPerM * 1.45 ? "both" : "a", into: horizontal ? "top" : "left" };
      }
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
  return { ...floor, ...academicDecor(floor, rooms, pxPerM, height, style, fixtures, signs), walls, fixtures, beams, signs };
}
