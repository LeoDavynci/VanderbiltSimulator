// Windows built as geometry instead of painted on the wall tile, so each one can be lit by itself. Everything flat (frame, panes, blind,
// night light) is painted in one atlas and costs one quad. Only what stands off the wall is modeled, without the faces nobody can see.
import { CONFIG } from "../core/config";
import { rand01 } from "../props/streetProps";
import type { WindowFace } from "./buildingCollegiate";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { face, gothicArch } from "./buildingMasonry";

const W = CONFIG.windowModels, A = W.atlas;
const K = CONFIG.massing.collegiate;
const S = CONFIG.massing.tones;
type Rgba = readonly number[];
type P2 = readonly [number, number]; // across, up

export type Glazing = keyof typeof A.glazing;
const ROWS = Object.keys(A.glazing) as Glazing[];

/** Positions on a wall: across, up and out from it, in meters. */
export interface WallFrame { pt(across: number, up: number, out: number): V; normal: V }
const wallFrame = ({ x, y, z, nx, nz }: WindowFace): WallFrame =>
  ({ normal: [nx, 0, nz], pt: (a, u, o) => [x + nx * o + nz * a, y + u, z + nz * o - nx * a] });

const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const across = (f: WallFrame): V => minus(f.pt(1, 0, 0), f.pt(0, 0, 0));

/** A bar on a wall, x its middle. sides: which faces to draw of front, left, right, top and bottom. The one against the wall never shows. */
export function ledge(mesh: MeshData, f: WallFrame, x: number, y: number, width: number, height: number, from: number, to: number, color: Rgba, sides = "flrtb"): void {
  const l = x - width / 2, r = x + width / 2, t = y + height, { pt, normal } = f, [ax, , az] = across(f);
  if (sides.includes("f")) face(mesh, [pt(l, y, to), pt(r, y, to), pt(r, t, to), pt(l, t, to)], normal, color);
  if (sides.includes("l")) face(mesh, [pt(l, y, from), pt(l, y, to), pt(l, t, to), pt(l, t, from)], [-ax, 0, -az], color);
  if (sides.includes("r")) face(mesh, [pt(r, y, from), pt(r, y, to), pt(r, t, to), pt(r, t, from)], [ax, 0, az], color);
  if (sides.includes("t")) face(mesh, [pt(l, t, from), pt(r, t, from), pt(r, t, to), pt(l, t, to)], [0, 1, 0], color);
  if (sides.includes("b")) face(mesh, [pt(l, y, from), pt(r, y, from), pt(r, y, to), pt(l, y, to)], [0, -1, 0], color);
}

/** The surround of an opening, between two outlines that run up the left, over the top and down the right: a side out of the wall and a bevel in to the glass. */
function surround(mesh: MeshData, f: WallFrame, outer: readonly P2[], inner: readonly P2[], from: number, rim: number, glass: number, color: Rgba): void {
  const [ax, , az] = across(f), [nx, , nz] = f.normal;
  for (let i = 1; i < outer.length; i++) {
    const [a, b, c, d] = [outer[i - 1]!, outer[i]!, inner[i]!, inner[i - 1]!];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), side = (a[1] - b[1]) / length, up = (b[0] - a[0]) / length; // straight away from the opening
    face(mesh, [f.pt(...a, from), f.pt(...a, rim), f.pt(...b, rim), f.pt(...b, from)], [side * ax, up, side * az], color);
    const wide = (a[0] - d[0]) * side + (a[1] - d[1]) * up, deep = rim - glass, slope = Math.hypot(wide, deep), n = wide / slope, k = -deep / slope;
    face(mesh, [f.pt(...a, rim), f.pt(...b, rim), f.pt(...c, glass), f.pt(...d, glass)], [nx * n + side * k * ax, up * k, nz * n + side * k * az], color);
  }
}

/** What is behind a window: the room's light, whether it has a shade, how far that is down (an index of A.shades) and a tint. */
export interface Look { room: number; shaded: boolean; shade: number; lit: boolean; tint: Rgba }
const SHADES = A.shades.length, COLUMNS = A.rooms.length * SHADES;
const pick = ([x, y, z]: V, salt: number, count: number): number =>
  Math.floor(rand01(Math.imul(Math.round(x * 20), 73856093) ^ Math.imul(Math.round(y * 20), 19349663) ^ Math.imul(Math.round(z * 20), 83492791), salt) * count);

/** Pure: the same window looks the same on every load, and its neighbors are drawn independently. */
export function windowLook(pos: V, share: number = W.litFraction, shaded = true): Look {
  const lit = pick(pos, 1, 1000) < 1000 * share;
  return { lit, room: lit ? 1 + pick(pos, 2, A.rooms.length - 1) : 0, shaded, shade: shaded ? pick(pos, 4, SHADES) : 0, tint: W.tints[pick(pos, 3, W.tints.length)]! };
}

/** A lounge or hall with its furniture modeled in front: neutral by day, always lit at night, and no shade in the way. */
export const INTERIOR: Look = { room: 1, shaded: false, shade: 0, lit: true, tint: W.tints[0] };

/** One light of glass, any convex outline. Its bounding box is fitted to the atlas cell. */
export function addLight(mesh: MeshData, f: WallFrame, outline: readonly P2[], out: number, glazing: Glazing, look: Look): void {
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const uv = outline.map(([x, y]): [number, number] => {
    const inside = (t: number, size: number): number => (A.inset + t * (size - 2 * A.inset)) / size;
    return [(look.room * SHADES + look.shade + inside((x - x0) / w, A.cell[0])) / COLUMNS, 1 - (ROWS.indexOf(glazing) + 1 - inside((y - y0) / h, A.cell[1])) / ROWS.length];
  });
  let i = 0;
  face(mesh.windows ??= emptyMesh(), outline.map((p) => f.pt(...p, out)), f.normal, look.tint, () => uv[i++]!);
}

/** The thin sheet in front of the glass that reflects the sky and the street. */
export function addReflection(mesh: MeshData, f: WallFrame, outline: readonly P2[], out: number, look: Look): void {
  face(mesh.glass ??= emptyMesh(), outline.map((p) => f.pt(...p, out)), f.normal, [...W.sheet, look.lit ? W.sheetAlpha.lit : W.sheetAlpha.dark]);
}

export const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A tall light in stacked tiers, with a shade of its own that comes down from the top over all of them.
 *  It reflects pane by pane, so that the dark bars are not washed out by a sheet in front of them. */
export function addTallLight(mesh: MeshData, f: WallFrame, l: number, r: number, low: number, high: number, tiers: number, out: number, glazing: Glazing, look: Look): void {
  const steps = SHADES - 1, drop = look.shaded ? pick(f.pt((l + r) / 2, low, 0), 4, steps * tiers + 1) : 0;
  const g = A.glazing[glazing], w = r - l, h = (high - low) / tiers, [fx, fy] = [g.frame[0] * w, g.frame[1] * h];
  const bx = g.bar * w / 2, by = (g.rail || g.bar * A.cell[0] / A.cell[1]) * h / 2;
  for (let k = 0; k < tiers; k++) {
    const y = high - h * (k + 1);
    addLight(mesh, f, rect(l, r, y, y + h), out, glazing, { ...look, shade: Math.min(steps, Math.max(0, drop - steps * k)) });
    for (let i = 0; i < g.cols; i++) for (let j = 0; j < g.rows; j++) addReflection(mesh, f, rect(
      l + (i ? w * i / g.cols + bx : fx), l + (i < g.cols - 1 ? w * (i + 1) / g.cols - bx : w - fx),
      y + (j ? h * j / g.rows + by : fy), y + (j < g.rows - 1 ? h * (j + 1) / g.rows - by : h - fy)), out + W.reflection - W.light, look);
  }
}

/** Round, wheel and spandrel windows still go through addFeatureWindow. */
export const canModel = (w: WindowFace): boolean => !w.round && !w.wheel && !(w.profile === "tracery" && w.arch && !w.lancets);

/** A fitted window: stone surround, mullions and recessed lights. Stone goes in `mesh`, glass in the layers of `root`. */
export function addModeledWindow(mesh: MeshData, w: WindowFace, root: MeshData = mesh): void {
  const f = wallFrame(w), { width, height } = w, stone = w.stone ?? S.stone, bar = K.window.mullion;
  const trim = Math.min(w.trim ?? (w.profile ? K.rothschildWindow[w.profile].trim : K.window.trim), width / 5, height / 5);
  const arch = Math.min(w.arch ?? 0, height / 2), half = width / 2, open = half - trim, top = height - trim;
  const depth = w.depth ?? 0, box = depth > W.projects ? depth : 0, base = box || Math.max(0, depth - W.rim), light = base + W.light; // a deeper flat window clears the brick skin around it
  const iron = w.stone === S.iron && !w.profile;
  const head = w.roundHead ? (t: number): number => Math.sqrt(Math.max(0, 1 - t * t)) : gothicArch;
  const crown = (t: number): number => top - arch + arch * head(t / open); // height of the opening at a distance from its middle
  const segments = arch ? W.archSegments : 1, stations = Array.from({ length: segments + 1 }, (_, i) => 2 * i / segments - 1);
  const over = (h: number, y: number): P2[] => stations.map((t) => [t * h, arch ? y - arch + arch * head(t) : y]);
  surround(mesh, f, [[-half, 0], ...over(half, height), [half, 0]], [[-open, 0], ...over(open, top), [open, 0]], box, base + W.rim, light, stone);
  if (iron) ledge(mesh, f, 0, 0, width, trim, box, base + W.rim, stone, "ft"); // these stand on a sill of their own
  else ledge(mesh, f, 0, -W.sill.drop, width + trim * W.sill.wide, trim + W.sill.drop, box, base + W.rim + W.sill.over, stone);

  const count = Math.max(1, w.columns ?? 2);
  const cuts = [-open, ...(w.mullions?.map((t) => 2 * open * (t - 0.5)) ?? Array.from({ length: count - 1 }, (_, i) => 2 * open * (i + 1) / count - open)), open];
  const narrow = 2 * open / (cuts.length - 1) - bar, sash = iron || !w.profile || (w.profile !== "oriel" && narrow <= W.sashWidth);
  const tiers = arch || iron ? 1 : Math.max(1, Math.round((top - trim) / (sash || w.glazing ? W.sashTier : narrow * W.tier)));
  const glazing: Glazing = w.glazing ? w.glazing : iron || (sash && !arch) ? "sash" : narrow < W.slimBelow ? "slim" : "grid";
  const usual = windowLook(f.pt(0, 0, 0), w.allLit ? 1 : width * height > W.large ? W.litLarge : W.litFraction, w.shades), look: Look = w.pane ? { ...usual, tint: usual.tint.map((v, i) => (i < 3 ? v * w.pane![i]! : v)) as Rgba } : usual;
  for (let i = 1; i < cuts.length; i++) {
    const l = cuts[i - 1]! + (i > 1 ? bar / 2 : 0), r = cuts[i]! - (i < cuts.length - 1 ? bar / 2 : 0), mid = (l + r) / 2;
    if (w.lancets) addLancet(root, f, w, l, r, trim, crown(mid), arch, light, look);
    else if (arch) {
      const steps = Math.max(2, Math.ceil(W.archSegments / (cuts.length - 1)));
      addLight(root, f, [[l, trim], [r, trim], ...Array.from({ length: steps + 1 }, (_, k): P2 => { const t = r + (l - r) * k / steps; return [t, crown(t)]; })], light, glazing, look);
    } else addTallLight(root, f, l, r, trim, top, tiers, light, glazing, look);
    if (i < cuts.length - 1) ledge(mesh, f, cuts[i]!, trim, bar, (w.lancets ? top - arch : crown(cuts[i]!)) - trim, light, base + W.mullionOut, stone, "flr");
  }
  if (w.lancets) {
    // Stone field between the pointed lights.
    face(mesh, [f.pt(-open, trim, base + W.light / 2), f.pt(open, trim, base + W.light / 2), ...over(open, top).reverse().map((p) => f.pt(...p, base + W.light / 2))], f.normal, stone);
    if (w.diamondLights && count === 3) for (const [x, low, tall] of [[-open / 3, 0.76, 0.55], [open / 3, 0.76, 0.55], [0, 0.35, 0.325]] as const) {
      const reach = open * 0.233, at = (part: number): number => top - (low - tall * part) * arch;
      addLight(root, f, [[x, at(0)], [x + reach, at(0.6)], [x, at(1)], [x - reach, at(0.6)]], light, "slim", { ...look, shade: 0 });
    }
  } else if (arch) addReflection(root, f, [[-open, trim], [open, trim], ...over(open, top).reverse()], base + W.reflection, look);
  for (const t of [w.transomFraction ?? []].flat()) ledge(mesh, f, 0, height * t, 2 * open, bar, light, base + W.mullionOut, stone, "ftb");
  if (!box) return;
  ledge(mesh, f, 0, 0, width, height, 0, box, stone, "lrtb");
  for (const side of [-1, 1]) {
    const [ax, , az] = across(f), wing: WallFrame = { normal: [side * ax, 0, side * az], pt: (a, u, o) => f.pt(side * (half + o), u, a) };
    addTallLight(root, wing, trim, box - trim / 2, trim, top, tiers, W.light, "slim", look);
  }
}

/** One pointed light of a traceried window. */
function addLancet(root: MeshData, f: WallFrame, w: WindowFace, l: number, r: number, low: number, crown: number, arch: number, out: number, look: Look): void {
  const top = w.diamondLights ? w.height - low - arch * 0.5 : crown, rise = arch * (w.diamondLights ? 0.46 : 0.72), half = (r - l) / 2, mid = (l + r) / 2;
  const steps = W.archSegments;
  const outline: P2[] = [[l, low], [r, low], ...Array.from({ length: steps + 1 }, (_, i): P2 => {
    const t = 1 - 2 * i / steps;
    return [mid + half * t, top - rise + rise * gothicArch(t)];
  })];
  addLight(root, f, outline, out, half * 2 < W.slimBelow ? "slim" : "grid", { ...look, shade: look.shaded ? pick(f.pt(mid, low, 0), 4, SHADES) : 0 });
  addReflection(root, f, outline, out + W.reflection - W.light, look);
}
