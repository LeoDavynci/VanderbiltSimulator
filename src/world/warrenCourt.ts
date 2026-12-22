// The residence court is on the far side of the Delbruck arch. Windows, the
// enclosed walk and the Elliston door all use the same daylight and night layers.
import { gridPoint } from "../../shared/grid";
import { COURT_LINK, ELLISTON_ENTRY, DELBRUCK_ENTRY, RICE_ENTRY, linkGrade } from "../../shared/warrenCourtFit";
import type { Massing } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import { detailOf, emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { addEastHallGlazing } from "./warrenHall";
import { addArchDoors } from "./warrenArch";
import { addBeam, uwBox } from "./interiorParts";

const S = CONFIG.massing.tones;
const C = CONFIG.warrenCourtyard;
type Color = readonly number[];

export function addWarrenCourt(mesh: MeshData, grid: number, base: number, building: NonNullable<Massing["warrenCourt"]>): void {
  const detail = detailOf(mesh),
    lamps = (mesh.lamps ??= emptyMesh()),
    glass = (mesh.glass ??= emptyMesh());
  const box = (m: MeshData, u: number, w: number, y: number, du: number, dw: number, h: number, c: Color) =>
    uwBox(m, grid, u - du / 2, u + du / 2, w - dw / 2, w + dw / 2, base + y, h, c);
  const pt = (u: number, w: number, y: number): V => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, base + y, z];
  };
  const normal = (u: number, w: number): V => {
    const [x, z] = gridPoint(grid, u, w);
    return [x, 0, z];
  };

  // An illuminated backing and a thin reflective layer give the full-height
  // windows a cooler reflection at grazing angles, warmer at twilight.
  function bay(u: number, w: number, y: number, width: number, h: number, count: number, dir: number, axisW = false) {
    const run = width / count;
    const forward = axisW ? normal(0, dir) : normal(dir, 0);
    const at = (a: number, d: number, up: number): V => (axisW ? pt(u + a, w + d * dir, y + up) : pt(u + d * dir, w + a, y + up));
    const strip = (a: number, up: number, span: number, rise: number, depth: number, tone: Color) => {
      if (axisW) box(detail, u + a, w + dir * 0.28, y + up, span, depth, rise, tone);
      else box(detail, u + dir * 0.28, w + a, y + up, depth, span, rise, tone);
    };
    for (let i = 0; i < count; i++) {
      const lo = -width / 2 + i * run,
        hi = lo + run;
      const pane = (layer: MeshData, d: number, color: Color) =>
        face(layer, [at(lo, d, 0), at(hi, d, 0), at(hi, d, h), at(lo, d, h)], forward, color);
      pane(lamps, 0.215, C.backing[i % 3]!);
      // A glimpse of pendant fixtures and a low shadow behind each sill.
      if (h > 6) {
        const projection = (layer: MeshData, a: number, b: number, lo: number, hi: number, color: Color) =>
          face(layer, [at(a, 0.226, lo), at(b, 0.226, lo), at(b, 0.226, hi), at(a, 0.226, hi)], forward, color);
        const p = lo + run * 0.73,
          drop = h * (i % 2 ? 0.53 : 0.63);
        projection(detail, p - 0.012, p + 0.012, drop + 1, h, S.deck);
        projection(lamps, p - 0.062, p + 0.062, drop, drop + 1, S.white);
        projection(detail, lo, hi, 0, 0.13, S.deck);
        projection(detail, lo + run * 0.14, lo + run * 0.67, 0.13, 0.37 + (i % 2) * 0.17, S.door);
      }
      pane(glass, 0.247, C.reflective);
      strip(lo + run / 2, 0.08, 0.028, h - 0.16, 0.035, S.iron);
      for (const f of [0.31, 0.51, 0.71]) strip(lo + run / 2, f * h, run, 0.046, 0.052, C.sash);
    }
    for (let i = 0; i <= count; i++) {
      const a = -width / 2 + i * run;
      strip(a, 0, 0.22, h, 0.22, S.limestone);
      strip(a, 0, 0.085, h, 0.28, S.stone);
      strip(a, h, 0.32, 0.16, 0.33, S.limestone);
    }
    for (const f of [0, 0.16, 0.86, 1]) strip(0, f * h - 0.08, width + 0.24, 0.16, 0.24, S.limestone);
    strip(0, h + 0.16, width + 0.44, 0.12, 0.35, S.stone);
  }

  // Four mullioned lights at the double-height lounges. The upper clerestory
  // and lower rail are limestone. Only the middle transom is dark metal.
  function lounge(u: number, w: number, y: number, height: number, axisW: boolean) {
    const T = C.trim,
      width = 7.45,
      run = width / 4;
    const at = (x: number, h: number, d: number): V => (axisW ? pt(u + x, w - d, y + h) : pt(u - d, w + x, y + h));
    const forward = axisW ? normal(0, -1) : normal(-1, 0);
    const block = (x: number, h: number, span: number, rise: number, d: number, depth: number, tone: Color, layer = detail) =>
      axisW ? box(layer, u + x, w - d, y + h, span, depth, rise, tone) : box(layer, u - d, w + x, y + h, depth, span, rise, tone);
    const panel = (m: MeshData, x: number, h: number, span: number, rise: number, d: number, tone: Color) =>
      face(m, [at(x - span / 2, h, d), at(x + span / 2, h, d), at(x + span / 2, h + rise, d), at(x - span / 2, h + rise, d)], forward, tone);
    const low = 1.28,
      high = height - 1.27;
    for (let i = 0; i < 4; i++) {
      const x = run * (i - 1.5);
      const amber = C.lounge[i]!;
      // A glimpse through the window of the rear wall, gallery and furniture.
      const wash = (start: number, end: number, dark: number, light: number) => {
        const tint = (k: number) => [amber[0] * k, amber[1] * k, amber[2] * k, 1];
        const k = vert(lamps, at(x - run / 2, start, 0.112), forward, [0, 0], tint(dark));
        vert(lamps, at(x + run / 2, start, 0.112), forward, [0, 0], tint(dark * 0.94));
        vert(lamps, at(x + run / 2, end, 0.112), forward, [0, 0], tint(light));
        vert(lamps, at(x - run / 2, end, 0.112), forward, [0, 0], tint(light * 1.08));
        tri(lamps, k, k + 1, k + 2, forward);
        tri(lamps, k, k + 2, k + 3, forward);
      };
      wash(0, low, 0.61, 1.01);
      wash(low, high, 0.92, 1.14);
      wash(high, height, 1.13, 0.91);
      panel(lamps, x + 0.42, low, 0.057, high - low, 0.123, [0.67, 0.36, 0.1, 1]);
      panel(lamps, x, 0.13, run - 0.13, 0.31 + (i % 2) * 0.14, 0.127, [0.26, 0.126, 0.071, 1]);
      panel(lamps, x - 0.13, 0.28, 0.51, 0.36, 0.133, [0.42, 0.225, 0.097, 1]);
      if (i === 0 || i === 3) {
        panel(lamps, x, 1.59, run - 0.22, 0.72, 0.131, [0.657, 0.266, 0.064, 1]);
        for (let j = 0; j < 7; j++) panel(lamps, x - 0.63 + j * 0.207, 1.59, 0.027, 0.72, 0.135, [0.4, 0.181, 0.06, 1]);
      }
      if (i === 1 || i === 2) {
        const drop = height * (i === 1 ? 0.516 : 0.568),
          p = x + (i === 1 ? 0.23 : -0.2);
        block(p, drop, 0.017, height - drop, 0.146, 0.02, T.dark);
        block(p, drop, 0.173, 1.23, 0.166, 0.085, [1.57, 1.45, 0.92, 1], lamps);
        block(p, drop - 0.031, 0.171, 0.041, 0.166, 0.088, T.bronze);
        block(p, drop + 1.23, 0.171, 0.073, 0.166, 0.088, T.bronze);
      }
      panel(glass, x, 0, run, height, 0.222, [0.295, 0.412, 0.466, 0.113]);
      block(x, low + (high - low) * 0.5, run, 0.092, 0.247, 0.091, T.bronze);
      for (const h of [low, high]) block(x, h - 0.127, run, 0.25, 0.234, 0.125, T.dark);
      for (const side of [-1, 1]) block(x + side * (run / 2 - 0.125), 0, 0.075, height, 0.217, 0.099, T.bronze);
      // Recessed limestone panels above the transom.
      block(x, height + 0.12, run, 0.63, 0.109, 0.203, T.face);
      block(x, height + 0.19, run - 0.34, 0.414, 0.219, 0.047, T.shade);
      block(x, height + 0.237, run - 0.445, 0.316, 0.25, 0.047, T.face);
    }
    for (let i = 0; i <= 4; i++) {
      const x = (i - 2) * run;
      block(x, -0.09, 0.241, height + 0.964, 0.235, 0.39, T.face);
      block(x, -0.05, 0.125, height + 0.86, 0.428, 0.056, T.light);
      for (const h of [low, high, height + 0.073]) {
        block(x, h - 0.156, 0.312, 0.255, 0.271, 0.425, T.light);
        block(x, h + 0.092, 0.34, 0.058, 0.266, 0.461, T.shade);
      }
      block(x, height + 0.737, 0.33, 0.24, 0.266, 0.45, T.light);
      if (i === 0 || i === 4) {
        for (let j = 0; j < 9; j++) {
          block(x + (i === 0 ? -1 : 1) * 0.193, 0.12 + j * 0.86, 0.146, 0.39, 0.12, 0.223, T.face);
        }
      }
    }
    for (const h of [0, low, high, height, height + 0.75]) {
      block(0, h - 0.096, width + 0.28, 0.195, 0.219, 0.323, T.face);
      block(0, h + 0.068, width + 0.31, 0.061, 0.283, 0.33, T.light);
    }
    block(0, height + 0.91, width + 0.73, 0.11, 0.198, 0.395, T.light);
    block(0, -0.224, width + 0.55, 0.15, 0.15, 0.492, T.light);
    block(0, -0.281, width + 0.45, 0.06, 0.119, 0.34, T.shade);
  }

  if (building === "kissam") {
    addEastHallGlazing(detail, lamps, glass, grid, base);
    return;
  }
  // The towers have deep dressed-stone reveals and a continuous window
  // stack above the common room, with a short projecting drip at every sill.
  function surround(u: number, w: number, dir: number, alongW: boolean, levels: number[]) {
    const block = (across: number, out: number, y: number, width: number, depth: number, h: number, c: Color) =>
      alongW ? box(detail, u + across, w + dir * out, y, width, depth, h, c) : box(detail, u + dir * out, w + across, y, depth, width, h, c);
    for (const y of levels) {
      for (const q of [-1, 1]) {
        block(q * 2.74, 0.14, y - 0.45, 0.27, 0.33, 4.14, S.limestone);
        block(q * 0.9, 0.17, y - 0.39, 0.17, 0.24, 4.08, S.stone);
      }
      block(0, 0.14, y - 0.59, 5.67, 0.29, 0.48, S.limestone);
      block(0, 0.24, y - 0.17, 5.91, 0.28, 0.16, S.stone);
      block(0, 0.29, y - 0.23, 5.86, 0.18, 0.053, S.deck);
    }
    for (const q of [-1, 1]) {
      block(3.95 * q, 0.19, levels[0]! - 8.71, 0.32, 0.42, 8.25, S.limestone);
      block(4.15 * q, 0.13, levels[0]! - 8.71, 0.09, 0.22, 8.25, S.stone);
    }
  }
  if (building === "moore") {
    bay(90.7, -76.45, 4.99, 7.36, 5.58, 4, 1);
    surround(90.7, -76.45, 1, false, [11.05, 15]);
    bay(118.45, -90.2, 9.2, 5.03, 3.05, 4, 1, true);
    courtEntry(RICE_ENTRY);
    return;
  }
  addArchDoors(detail, lamps, glass, grid, base);
  lounge(202.2, -79.65, 3.1, 8.22, false);
  lounge(185.5, -46.5, 4.19, 7.38, true);
  courtEntry(ELLISTON_ENTRY);
  courtEntry(DELBRUCK_ENTRY);
  // Single mahogany leaf with a silver pull and push bar. A second line of
  // pale glazing behind the door suggests the small vestibule in the walk.
  function courtEntry(door: typeof ELLISTON_ENTRY) {
    const alongW = door.axis === "w";
    const dir = door.flip ? -1 : 1;
    const at = (out: number, across: number): [number, number] =>
      alongW ? [door.u + dir * across, door.w + dir * out] : [door.u + dir * out, door.w - dir * across];
    const entry = (m: MeshData, out: number, across: number, up: number, depth: number, width: number, h: number, color: Color) =>
      box(m, ...at(out, across), door.y + up, alongW ? width : depth, alongW ? depth : width, h, color);
    entry(mesh, 0.045, 0, 0, 0.1, door.width, door.height, C.sash);
    for (const side of [-1, 1]) {
      entry(mesh, 0.077, side * 0.685, 0, 0.16, 0.23, 2.63, S.limestone);
      for (const y of [0.22, 1.13, 2.05]) entry(detail, 0.087, side * 0.845, y, 0.18, 0.11, 0.35, S.stone);
      entry(detail, 0.121, side * 0.52, 0.01, 0.08, 0.085, 2.41, C.sash);
    }
    entry(mesh, 0.08, 0, 2.43, 0.18, 1.61, 0.32, S.limestone);
    entry(detail, 0.11, 0, 2.75, 0.25, 1.87, 0.11, S.stone);
    entry(lamps, 0.104, 0, 0.27, 0.02, 0.76, 1.99, [1.026, 0.736, 0.154, 1]);
    entry(detail, 0.124, 0, 0.94, 0.035, 0.83, 0.046, S.towerConcrete);
    entry(detail, 0.128, 0, 1.31, 0.026, 0.16, 0.19, S.garlandGlass);
    entry(detail, 0.195, 0.426, 0.9, 0.035, 0.03, 0.38, S.white);
    for (const y of [0.9, 1.25]) entry(detail, 0.17, 0.426, y, 0.09, 0.035, 0.03, S.towerConcrete);
    entry(detail, 0.135, 0.91, 1.05, 0.093, 0.11, 0.2, S.iron);
    entry(lamps, 0.186, 0.91, 1.23, 0.02, 0.082, 0.02, S.cupRed);
    entry(detail, 0.092, 0.91, 1.45, 0.04, 0.24, 0.32, S.white);
    entry(detail, 0.186, 0, 2.409, 0.107, 0.219, 0.356, C.trim.bronze);
    entry(lamps, 0.259, 0, 2.47, 0.138, 0.153, 0.27, C.bulb);
    for (const y of [2.435, 2.74]) entry(detail, 0.258, 0, y, 0.17, 0.2, 0.037, S.iron);
    const pipeH = door === RICE_ENTRY ? 16.5 : 21.9;
    entry(detail, 0.132, -1.194, -0.24, 0.137, 0.115, pipeH, S.deck);
    entry(detail, 0.201, -1.201, -0.24, 0.012, 0.032, pipeH, C.sash);
    for (let y = 0.23; y < pipeH - 0.45; y += 2.14) entry(detail, 0.14, -1.194, y, 0.167, 0.151, 0.055, S.iron);
    // Deep limestone hood framing the red leaf and a row of soldier bricks.
    entry(detail, 0.056, 0, 2.862, 0.182, 1.94, 0.201, [0.376, 0.197, 0.144, 1]);
    for (let i = -11; i <= 11; i++) entry(detail, 0.15, i * 0.082, 2.871, 0.01, 0.009, 0.184, [0.59, 0.462, 0.353, 1]);
    const doorPane = (offset: number, height: number) => pt(...at(0.139, offset), door.y + height);
    face(
      glass,
      [doorPane(-0.38, 0.27), doorPane(0.38, 0.27), doorPane(0.38, 2.26), doorPane(-0.38, 2.26)],
      alongW ? normal(0, dir) : normal(dir, 0),
      C.reflective,
    );
    // Inner vestibule sidelights and the warning sticker on the outside of the glass.
    for (const side of [-1, 1]) entry(detail, 0.115, side * 0.257, 0.49, 0.02, 0.022, 1.47, S.limestone);
    entry(detail, 0.158, 0, 1.406, 0.02, 0.155, 0.085, S.groundcover);
    entry(detail, 0.156, 0, 1.349, 0.02, 0.155, 0.063, S.signBlue);
    for (let i = 0; i < 3; i++) entry(detail, 0.146, 0.91, 1.49 + i * 0.04, 0.02, 0.17, 0.012, S.deck);
    entry(detail, 0.145, 0.91, 1.645, 0.02, 0.081, 0.071, S.cupRed);
    entry(detail, 0.167, 1.11, 1.104, 0.083, 0.085, 0.084, S.towerConcrete);

    // Layered jambs, a recessed lever plate, the round camera and the interior
    // ceiling lights visible through the outside glass in the last frames.
    for (const side of [-1, 1]) {
      entry(detail, 0.168, side * 0.485, 0.04, 0.033, 0.028, 2.33, S.deck);
      for (let i = 0; i < 5; i++) entry(detail, 0.164, side * 0.685, 0.39 + i * 0.47, 0.009, 0.23, 0.014, S.stone);
    }
    entry(detail, 0.126, 0, 0.01, 0.24, 1.1, 0.042, S.stone);
    entry(detail, 0.125, 0.56, 1, 0.033, 0.113, 0.31, S.towerConcrete);
    entry(detail, 0.107, 0.92, 1.94, 0.14, 0.147, 0.13, S.stone);
    entry(detail, 0.191, 0.92, 1.956, 0.043, 0.085, 0.077, S.iron);
    for (const y of [1.94, 2.14]) entry(lamps, 0.131, 0, y, 0.016, 0.23, 0.058, S.white);
    entry(detail, 0.13, 0, 0.34, 0.034, 0.69, 0.22, S.deck);
  }

  // A real walkable, glazed gallery. Two open double-leaf portals meet
  // the curved paths. All sill heights track the ramp, including the glass.
  const {
    u: [start, end],
    w: [back, front],
    bays,
  } = COURT_LINK;
  const pitch = (end - start) / bays;
  const roof = C.linkEave;
  const middle = (front + back) / 2;
  box(mesh, (start + end) / 2, middle, roof, end - start, front - back + 1.15, 0.29, S.iron);
  box(detail, (start + end) / 2, middle, roof - 0.06, end - start, front - back + 0.83, 0.068, S.door);
  // Bronze fascia, folded drip edge and the recessed warm soffit visible
  // from the lawn. Each strip stops at the cross beams below.
  box(detail, (start + end) / 2, front + 0.584, roof - 0.088, end - start, 0.101, 0.366, C.trim.dark);
  box(detail, (start + end) / 2, front + 0.635, roof + 0.216, end - start, 0.117, 0.074, C.trim.iron);
  // Low reveals on both ends of the gallery.
  box(detail, start + 0.115, middle, 4.54, 0.17, 2.49, 2.19, S.stone);
  box(lamps, start + 0.219, middle, 4.62, 0.052, 2.33, 2.03, C.backing[1]);
  for (const offset of [-0.61, 0, 0.61]) box(detail, start + 0.262, middle + offset, 4.62, 0.05, 0.055, 2.04, S.deck);
  box(detail, start + 0.262, middle, 5.95, 0.05, 2.35, 0.061, S.deck);
  box(lamps, end - 0.22, middle, 4.72, 0.12, 0.8, 0.12, S.white);
  for (let i = 0; i <= bays; i++) {
    const a = start + i * pitch,
      b = a + pitch,
      mid = (a + b) / 2;
    for (const w of [front, back]) {
      const foot = linkGrade(a);
      box(mesh, a, w, foot - 0.13, 0.26, 0.27, roof - foot + 0.13, S.limestone);
      box(detail, a, w, roof - 0.27, 0.4, 0.42, 0.27, S.stone);
      if (i === bays) continue;
      const open = w === front ? COURT_LINK.portals.some((bay) => bay === i) : i === COURT_LINK.smithBay;
      const y = linkGrade(mid);
      if (open) {
        // The two garden pairs are moving leaves managed by BuildingAccess.
        // The third opening is flush against Smith's exterior doors.
        for (const side of [-1, 1]) {
          box(detail, mid + side * 1.166, w, y, 0.11, 0.19, 2.53, S.white);
          box(detail, mid + side * 1.166, w, y + 2.4, 0.21, 0.22, 0.11, S.stone);
        }
        box(mesh, mid, w, y + 2.5, pitch, 0.135, 0.09, S.white);
        box(detail, mid, w + 0.12, y + 2.588, 0.48, 0.089, 0.229, C.trim.dark);
        box(lamps, mid, w + 0.174, y + 2.619, 0.39, 0.033, 0.15, C.exit);
      } else {
        box(mesh, mid, w, y - 0.1, 0.073, 0.09, roof - y + 0.08, S.white);
        for (const lift of [0.06, 0.82])
          addBeam(detail, grid, [a, w, base + linkGrade(a) + lift], [b, w, base + linkGrade(b) + lift], 0.083, 0.072, S.white);
      }
      const bottom = (u: number) => (open ? y + 2.57 : linkGrade(u));
      face(glass, [pt(a, w, bottom(a)), pt(b, w, bottom(b)), pt(b, w, roof), pt(a, w, roof)], normal(0, w === front ? 1 : -1), C.galleryGlass);
      box(detail, mid, w, roof - 0.19, pitch, 0.18, 0.17, S.deck);
    }
    if (i === bays) continue;
    box(lamps, mid, middle, roof - 0.069, pitch - 0.15, front - back + 0.826, 0.012, C.soffit);
    box(lamps, mid, middle, roof - 0.117, 1.1, 0.23, 0.053, C.bulb);
    box(detail, mid, front + 0.278, roof - 0.096, 0.286, 0.271, 0.034, C.trim.bronze);
    box(lamps, mid, front + 0.278, roof - 0.124, 0.214, 0.193, 0.035, C.bulb);
    if (i !== COURT_LINK.smithBay) {
      // Deep shade inside the far line of glass, broken by the Smith opening.
      const floor = linkGrade(b);
      box(detail, mid, back - 0.165, floor, pitch, 0.021, roof - floor - 0.12, [0.196, 0.143, 0.096, 1]);
      box(lamps, mid, back - 0.143, roof - 0.392, pitch - 0.16, 0.035, 0.244, C.soffit);
    }
    box(detail, a, middle, roof - 0.21, 0.14, front - back + 0.77, 0.15, S.door);
    // Tile joints run straight across the sloped floor.
    box(detail, a, middle, linkGrade(a) + 0.004, 0.023, front - back, 0.004, S.slate);
  }
  // Limestone cheeks and recessed lights beside the sloping walk (0:22).
  for (const side of [-1, 1]) {
    const w = -75.39 + side * 1.51;
    const line = (lift: number, width: number, depth: number, tone: Color) =>
      addBeam(mesh, grid, [177.48, w, base + 4.39 + lift], [183.57, w, base + 3.19 + lift], width, depth, tone);
    line(-0.39, 0.35, 1.35, S.brick);
    line(0.35, 0.43, 0.145, S.limestone);
    for (const f of [0.16, 0.49, 0.82]) {
      const u = 177.48 + 6.09 * f,
        h = 4.39 - 1.2 * f + 0.115;
      box(detail, u, w - side * 0.18, h - 0.028, 0.34, 0.038, 0.142, S.deck);
      box(lamps, u, w - side * 0.204, h, 0.25, 0.021, 0.082, S.white);
    }
  }
  addBeam(detail, grid, [204.91, -74.18, base + 1.92], [204.46, -74.18, base + 1.57], 0.15, 0.16, S.deck);
  // Dark litter bin at the open corner of the Elliston tables (0:42).
  box(mesh, 201.64, -75.17, 2.46, 0.55, 0.54, 0.75, S.deck);
  box(detail, 201.64, -75.17, 3.21, 0.52, 0.52, 0.135, S.iron);
  box(detail, 201.64, -75.17, 3.345, 0.61, 0.59, 0.058, S.deck);
  for (const side of [-1, 1]) box(detail, 201.64 + side * 0.246, -75.17, 3.2, 0.054, 0.54, 0.165, S.deck);
  // Wall lights face the tables and the paths on the other side of the caps.
  for (const [u, w, y, across] of [
    [191.4, -79.95, 2.63, false],
    [195.92, -79.95, 2.63, false],
    [200.9, -74.45, 2.63, false],
    [177.5, -69.53, 4.55, true],
    [177.5, -64, 4.55, true],
    [190.4, -81.72, 2.63, true],
    [190.4, -84.26, 2.63, true],
    [196.75, -78.42, 2.63, true],
    [196.75, -75.97, 2.63, true],
    [187.23, -54.6, 3.7, false],
    [190.48, -54.6, 3.7, false],
    [193.83, -54.6, 3.7, false],
  ] as const) {
    const d = (across ? u === 177.5 : w === -79.95 || w === -74.45) ? 1 : -1;
    const lamp = (m: MeshData, t: number, length: number, height: number, tone: Color) =>
      box(m, u + (across ? d * t : 0), w + (across ? 0 : d * t), y - height / 2, across ? 0.025 : length, across ? length : 0.025, height, tone);
    for (const t of [0.023, -0.423]) {
      lamp(detail, t, 0.32, 0.126, S.deck);
      lamp(lamps, t + Math.sign(t) * 0.015, 0.238, 0.072, S.white);
    }
  }
}
