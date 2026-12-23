// Opt-in pieces round 21st and Grand the massing boxes cannot do (Massing.midtown): the painted corner storefront, the street side of
// the Chipotle lot, the Twenty & Grand gate, the Upper Room chapel porch and Helen's front wall. Modelled by eye from the photos listed
// in docs/twenty-grand.md. Pure, no Babylon imports. Frame: +z along the grid's u axis, +x along w, y from the building base.
import type { MidtownPart } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { detailOf, type MeshData, type V } from "./buildingGeometry";
import { Sculpt, type Rgb } from "./sculptKit";

const C = CONFIG.midtown.colors, D = CONFIG.midtown;
interface Ctx { s: Sculpt; f: Sculpt; ground: (x: number, z: number) => number }
type P2 = readonly [number, number];

/** Upright panel: an outline in x and y, `depth` thick, its front at z. */
function panel(s: Sculpt, outline: readonly P2[], z: number, depth: number, tone: Rgb): void {
  s.prism(outline.map(([x, y]): V => [x, y, z - depth]), outline.map(([x, y]): V => [x, y, z]), tone);
}
const flat = (s: Sculpt, ring: readonly V[], tone: Rgb): void => s.face(ring, [ring[0]![0], ring[0]![1], ring[0]![2] - 1], tone);

// ------------------------------------------------------------------------------------------------ 308 21st Avenue: the painted corner
type Bay = { to: number; look: "mosaic" | "sun" };
interface Front { length: number; panes: readonly P2[]; mural?: P2; bays: readonly Bay[]; sill: number }

/** Patchwork of painted rectangles, like stained glass. */
function mosaic(s: Sculpt, x0: number, x1: number, y0: number, y1: number, z: number, seed: number): void {
  const rows = 6, h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) for (let x = x0, k = 0; x < x1 - 0.01; k++) {
    const w = 0.24 + 0.3 * ((seed * 5 + r * 7 + k * 3) % 4) / 3, to = Math.min(x1, x + w), g = 0.018;
    const tone = C.mosaic[(seed + r * 5 + k * 3 + ((r * k) % 3)) % C.mosaic.length]!;
    flat(s, [[x + g, y0 + r * h + g, z], [to - g, y0 + r * h + g, z], [to - g, y0 + (r + 1) * h - g, z], [x + g, y0 + (r + 1) * h - g, z]], tone);
    x = to;
  }
}

/** One painted street front: base, piers, dark glass, cornice, and the arched billboard parapet above it. Faces +z, x runs along it. */
function paintedFront(s: Sculpt, f: Sculpt, { length, panes, mural, bays, sill }: Front): void {
  const { cornice, band, top, rise } = D.corner, blue = C.paint, deep = C.paintDeep;
  s.box(length / 2, -0.6, 0.02, length, 0.6 + sill, 0.24, deep);
  s.box(length / 2, sill, 0.0, length, cornice - sill, 0.12, blue);
  for (const [a, b] of panes) { // glass in a painted frame with a rail across the top light
    f.box((a + b) / 2, sill + 0.12, 0.075, b - a, cornice - sill - 0.5, 0.03, C.darkGlass);
    f.box((a + b) / 2, cornice - 1.05, 0.1, b - a, 0.07, 0.04, blue);
    for (const x of [a - 0.09, b + 0.09]) s.box(x, sill, 0.1, 0.18, cornice - sill, 0.14, blue);
  }
  if (mural) { // the yellow painted window, covered in white scribbles
    const [a, b] = mural, x = (a + b) / 2;
    f.box(x, sill - 0.1, 0.09, b - a, cornice - sill - 0.2, 0.05, C.muralYellow);
    f.box(x, sill + 0.5, 0.125, (b - a) * 0.62, 1.5, 0.02, C.darkGlass);
    for (let i = 0; i < 9; i++) f.box(x - 0.45 + (i % 3) * 0.45, sill + 0.72 + Math.floor(i / 3) * 0.42, 0.14, 0.2 + 0.08 * (i % 2), 0.14, 0.012, C.cream, 0);
  }
  s.box(length / 2, cornice, 0.12, length + 0.2, 0.28, 0.42, blue);
  s.box(length / 2, cornice + 0.28, 0.06, length + 0.1, 0.1, 0.3, deep);
  let from = 0;
  bays.forEach(({ to, look }, i) => {
    const middle = (from + to) / 2, half = (to - from) / 2;
    if (look === "mosaic") {
      s.box(middle, band, -0.06, to - from, top - band, 0.24, blue);
      mosaic(f, from + 0.22, to - 0.22, band + 0.16, top - 0.2, 0.075, i * 3 + Math.round(length));
      s.box(middle, top, 0, to - from + 0.12, 0.2, 0.42, blue);
    } else { // sunburst under a round arch
      const n = 22, crown = (t: number): P2 => [middle - half * Math.cos(t * Math.PI), top + rise * Math.sin(t * Math.PI) ** 0.8];
      const rim = Array.from({ length: n + 1 }, (_, k) => crown(k / n)), inner = rim.map(([x, y]): P2 => [middle + (x - middle) * 0.93, band + 0.12 + (y - band) * 0.88]);
      panel(s, [[from, band], ...rim, [to, band]], 0.06, 0.24, blue);
      const foot: P2 = [middle, band + 0.12], sun = [[middle - half * 0.93, band + 0.12] as P2, ...inner, [middle + half * 0.93, band + 0.12] as P2];
      for (let k = 1; k < sun.length; k++) {
        const [a, b] = [sun[k - 1]!, sun[k]!], rays = 2;
        for (let q = 0; q < rays; q++) {
          const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.075];
          flat(f, [[foot[0], foot[1], 0.075], at(q / rays), at((q + 1) / rays)], (k + q) % 2 ? C.sunOrange : C.cream);
        }
      }
      for (let k = 1; k <= n; k++) { // rounded cap over the arch
        const [ax, ay] = rim[k - 1]!, [bx, by] = rim[k]!;
        s.prism([[ax, ay - 0.03, -0.26], [ax, ay + 0.2, -0.26], [ax, ay + 0.2, 0.22], [ax, ay - 0.03, 0.22]], [[bx, by - 0.03, -0.26], [bx, by + 0.2, -0.26], [bx, by + 0.2, 0.22], [bx, by - 0.03, 0.22]], blue, "none");
      }
    }
    from = to;
  });
}

function cornerStore({ s, f }: Ctx): void {
  const west: Front = { length: 14.9, sill: 0.95, panes: [[0.5, 1.7], [2.1, 3.3], [3.7, 4.9], [5.3, 6.5], [6.9, 8.1], [8.5, 9.6], [11.7, 12.8], [13.2, 14.4]], bays: [{ to: 3.6, look: "mosaic" }, { to: 11.9, look: "sun" }, { to: 14.9, look: "mosaic" }] };
  const south: Front = { length: 23.7, sill: 1.3, panes: [[1, 4.2], [8.2, 10], [14.6, 16.8], [17.4, 19.6], [20.4, 22.8]], mural: [11, 13.2], bays: [{ to: 7.4, look: "mosaic" }, { to: 14.6, look: "sun" }, { to: 23.7, look: "mosaic" }] };
  const at = (k: Sculpt, side: "w" | "s"): Sculpt => side === "w" ? k.part([0, 0, 0], -Math.PI / 2) : k.part([23.7, 0, 0], Math.PI);
  paintedFront(at(s, "w"), at(f, "w"), west);
  paintedFront(at(s, "s"), at(f, "s"), south);
  s.box(-0.08, -0.6, -0.08, 0.5, D.corner.top + 0.8, 0.5, C.paint); // corner pier
  // The plain blue shed behind the demolition strip: three windows and a door in the same paint.
  const shed = f.part([43.1, 0, 3.9], Math.PI);
  for (const x of [1.2, 3.4, 8.2, 11, 13.8]) shed.box(x + 0.8, 1.75, 0.03, 1.6, 1.3, 0.05, C.darkGlass);
}

// ------------------------------------------------------------------------------------------ street side of the Chipotle and Subway lot
function stripLot({ s, f, ground }: Ctx): void {
  // Wooden utility poles along 21st with three lines each.
  const poles = D.poles.map(([z, x]) => { const y = ground(x, z); return { x, y, z }; }), height = D.poleHeight;
  for (const { x, y, z } of poles) {
    s.lathe(x, y - 0.5, z, [[0.17, 0], [0.12, height + 0.5], [0, height + 0.5]], 7, C.pole);
    for (const h of [height - 0.6, height - 1.9]) f.box(x, y + h, z, 2.3, 0.12, 0.12, C.pole);
    for (const e of [-1, 0, 1]) f.lathe(x + e * 1.02, y + height - 0.48, z, [[0.045, 0], [0.06, 0.12], [0, 0.18]], 6, C.insulator);
    f.lathe(x + 0.42, y + height - 3.4, z, [[0.24, 0], [0.24, 0.9], [0, 1]], 9, C.steel);
  }
  for (let i = 1; i < poles.length; i++) for (const [e, h, sag] of [[-1.02, -0.3, 0.7], [0, -0.3, 0.75], [1.02, -0.3, 0.7], [0.2, -2.2, 0.9], [-0.2, -3.2, 1]] as const) {
    const a = poles[i - 1]!, b = poles[i]!;
    f.limb(Array.from({ length: 7 }, (_, k): [number, number, number, number] => { const t = k / 6; return [a.x + (b.x - a.x) * t + e, a.y + (b.y - a.y) * t + height + h - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t, 0.016]; }), 3, C.wire);
  }

  { // Bus shelter: white frame, glass back and ends, a bench. Open toward the street.
    const { z, x, long, deep } = D.shelter, y = ground(x, z), k = s.part([x, y, z], -Math.PI / 2), g = f.part([x, y, z], -Math.PI / 2);
    for (const e of [-1, 1]) for (const d of [-1, 1]) k.box((e * long) / 2, -0.1, (d * deep) / 2, 0.08, 2.4, 0.08, C.white);
    k.box(0, 2.3, 0, long + 0.4, 0.12, deep + 0.4, C.white);
    k.box(0, 0.25, -deep / 2, long - 0.1, 1.85, 0.03, C.shelterGlass);
    k.box(long / 2, 0.25, -0.2, 0.03, 1.85, deep - 0.5, C.shelterGlass);
    k.box(0.35, 0.42, -deep / 2 + 0.34, 1.7, 0.06, 0.38, C.white);
    for (const e of [-0.4, 1.1]) k.box(e, 0, -deep / 2 + 0.34, 0.06, 0.42, 0.34, C.white);
    g.box(long / 2 + 0.34, 0, deep / 2 - 0.3, 0.07, 2.7, 0.07, C.steel);
    g.box(long / 2 + 0.34, 2.15, deep / 2 - 0.3, 0.42, 0.55, 0.04, C.busBlue);
  }

  { // Billboard on one steel leg between the two lots, its faces along 21st.
    const { z, x, low, wide, high } = D.billboard, y = ground(x, z);
    s.lathe(x, y - 0.4, z, [[0.42, 0], [0.42, low + 0.4 + high * 0.5]], 12, C.rust);
    s.box(x, y + low - 0.35, z, wide * 0.96, 0.3, 0.5, C.rust);
    s.box(x, y + low, z, wide, high, 0.5, C.steel);
    for (const e of [-1, 1]) { f.box(x, y + low - 0.5, z + e * 0.72, wide, 0.05, 0.75, C.rust); for (let k = 0; k < 5; k++) f.limb([[x - wide * 0.4 + k * wide * 0.2, y + low - 0.45, z + e * 0.5, 0.02], [x - wide * 0.4 + k * wide * 0.2, y + low - 0.5, z + e * 1.5, 0.02]], 4, C.steel); }
  }

  { // Coffee shop pole sign: a green disc with a pale ring.
    const { z, x } = D.poleSign, y = ground(x, z);
    s.box(x, y - 0.3, z, 0.24, 5, 0.24, C.steelDark);
    for (const e of [-1, 1]) for (const [r, d, tone] of [[1.05, 0.12, C.coffeeGreen], [0.86, 0.14, C.white], [0.74, 0.16, C.coffeeGreen]] as const) {
      const ring = Array.from({ length: 26 }, (_, k): V => { const a = (k / 26) * Math.PI * 2; return [x + Math.sin(a) * r, y + 5.6 + Math.cos(a) * r, z + e * d]; });
      s.face(ring, [x, y + 5.6, z], tone);
    }
    s.lathe(x, y + 4.4, z, [[0.12, 0], [0.12, 0.3]], 8, C.steelDark);
  }

  // Paper flags along the upstairs gallery.
  const { from, to, x, y } = D.bunting, n = 34;
  const hang = (t: number): number => y - 0.32 * Math.abs(Math.sin(t * Math.PI * 4));
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 0.8) / n, za = from + (to - from) * a, zb = from + (to - from) * b;
    for (const e of [-1, 1]) f.face([[x, hang(a), za], [x, hang(b), zb], [x, hang((a + b) / 2) - 0.26, (za + zb) / 2]], [x + e, y, za], C.flags[i % C.flags.length]!);
  }
}

// ----------------------------------------------------------------------------------------------- Twenty & Grand: gate towers and corners
/** Battered shingle pier with a pale cornice and a cap that rises to one corner. */
function gateTower(s: Sculpt, x: number, y: number, z: number, width: number, height: number, lean: -1 | 1): void {
  const top = width * 0.84, cap = width * 0.5;
  s.taper(x, y - 0.6, z, [width, width], [top, top], height + 0.6, C.shingle);
  for (let i = 1; i < 9; i++) { const t = i / 9, w = width + (top - width) * t + 0.03; s.box(x, y + height * t, z, w, 0.03, w, C.shingleLine); }
  s.box(x, y + height, z, top + 0.12, cap, top + 0.12, C.precast);
  s.box(x, y + height + cap, z, top + 0.34, 0.24, top + 0.34, C.precast);
  const h = (top + 0.16) / 2, y0 = y + height + cap + 0.24, low = cap * 0.7, high = cap * 2.1;
  const plan: readonly P2[] = [[-h, -h], [h, -h], [h, h], [-h, h]];
  s.prism(plan.map(([a, b]): V => [x + a, y0, z + b]), plan.map(([a, b]): V => [x + a, y0 + (Math.sign(a) === -1 && Math.sign(b) === lean ? high : a > 0 && Math.sign(b) !== lean ? low * 0.6 : low), z + b]), C.precast);
}

function grandGate({ s, f, ground }: Ctx): void {
  const { gate, sails, floor } = D.grand;
  for (const lean of [-1, 1] as const) gateTower(s, gate.w, floor, gate.u + lean * gate.half, gate.width, gate.height, lean === 1 ? -1 : 1);
  s.limb([[gate.w, floor + gate.height + 0.55, gate.u - gate.half + 1, 0.24], [gate.w, floor + gate.height + 0.55, gate.u + gate.half - 1, 0.24]], 12, C.precast);
  for (const e of [-1, 1]) f.lathe(gate.w + 1.75, ground(gate.w + 1.75, gate.u + e * 2.1), gate.u + e * 2.1, [[0.03, 0], [0.03, 0.4], [0.16, 0.42], [0, 0.56]], 8, C.steelDark); // path lights
  // Matching towers under the south wall on Grand.
  for (const { u, w, width, height } of sails) gateTower(s, w, ground(w, u), u, width, height, 1);
}

// ----------------------------------------------------------------------------------------------------- The Upper Room: chapel and court
function chapelPorch({ s, f, ground }: Ctx): void {
  const { floor, radius, columns, height } = D.chapel, arc = (r: number, n = 18): P2[] => [[r, 0.3], ...Array.from({ length: n + 1 }, (_, i): P2 => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, -Math.sin(a) * r]; }), [-r, 0.3]];
  s.plinth(arc(radius + 0.35), floor - 0.9, 0.9, C.limestone);
  for (const t of columns) { // the middle bay is the wide one, in front of the door
    const a = t * Math.PI, x = Math.cos(a) * (radius - 0.15), z = -Math.sin(a) * (radius - 0.15);
    s.box(x, floor, z, 0.52, 0.12, 0.52, C.white, a);
    s.lathe(x, floor + 0.12, z, [[0.21, 0], [0.2, height * 0.35], [0.165, height - 0.32], [0.23, height - 0.26], [0.24, height - 0.14]], 14, C.white);
    s.box(x, floor + height - 0.02, z, 0.5, 0.12, 0.5, C.white, a);
  }
  s.plinth(arc(radius + 0.12), floor + height + 0.1, 0.55, C.white);
  s.plinth(arc(radius + 0.32), floor + height + 0.65, 0.16, C.white);
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; f.lathe(Math.cos(a) * radius, floor + height + 0.8, -Math.sin(a) * radius, [[0.05, 0], [0.09, 0.2], [0.05, 0.45]], 6, C.white); }
  for (let i = 0; i < 12; i++) { const at = (k: number): [number, number, number, number] => { const a = (k / 12) * Math.PI; return [Math.cos(a) * radius, floor + height + 1.3, -Math.sin(a) * radius, 0.07]; }; s.limb([at(i), at(i + 1)], 5, C.white); }

  { // Court fountain west of the chapel: a tiled pool with one bowl.
    const { x, z } = D.chapel.fountain, y = ground(x, z);
    s.lathe(x, y - 0.3, z, [[1.55, 0], [1.55, 0.72], [1.68, 0.76], [1.68, 0.86], [1.3, 0.86], [1.3, 0.6], [0, 0.6]], 8, C.brickPale);
    f.lathe(x, y + 0.42, z, [[1.3, 0], [0, 0.005]], 8, C.pool);
    s.lathe(x, y + 0.3, z, [[0.16, 0], [0.12, 0.7], [0.62, 0.98], [0.62, 1.04], [0.5, 1], [0, 0.94]], 14, C.limestone);
    f.lathe(x, y + 1.2, z, [[0.05, 0], [0.03, 0.55], [0, 0.6]], 7, C.pool);
  }
}

// ---------------------------------------------------------------------------------------------------------- Helen's Hot Chicken front
function helens({ s, f }: Ctx): void {
  const { half, low, crown } = D.helens, wall = s.part([0, 0, 0], Math.PI), fine = f.part([0, 0, 0], Math.PI);
  const n = 20, curve = Array.from({ length: n + 1 }, (_, i): P2 => { const t = i / n, x = -half + 2 * half * t; return [x, low + (crown - low) * Math.max(0, Math.cos((x / half) * Math.PI * 0.62)) ** 1.6]; });
  for (let i = 1; i <= n; i++) { // stucco parapet with a tiled top, cut round the door by the fitted openings
    const [ax, ay] = curve[i - 1]!, [bx, by] = curve[i]!;
    panel(wall, [[ax, 3.7], [bx, 3.7], [bx, by], [ax, ay]], 0.14, 0.3, C.stucco);
    panel(wall, [[ax, ay], [bx, by], [bx, by + 0.14], [ax, ay + 0.14]], 0.24, 0.5, C.rust);
  }
  // Neon outline of the sign, and the red arch over the door.
  const { x, y, w, h } = D.helens.sign, tube = (path: readonly P2[], tone: Rgb): void => fine.limb(path.map(([a, b]) => [a, b, 0.42, 0.035] as const), 5, tone);
  const pill = Array.from({ length: 21 }, (_, i): P2 => { const a = (i / 20) * Math.PI * 2, up = Math.cos(a) >= 0 ? 1 : -1; return [x + Math.sin(a) * w, y + up * h + Math.cos(a) * w * 0.7]; });
  tube(pill, C.neonRed);
  tube(Array.from({ length: 11 }, (_, i): P2 => { const a = (i / 10) * Math.PI; return [D.helens.door - Math.cos(a) * 0.95, 3.5 + Math.sin(a) * 0.55]; }), C.neonRed);
}

const DRAW: Record<MidtownPart["kind"], (c: Ctx) => void> = { cornerStore, stripLot, grandGate, chapelPorch, helens };

export function addMidtownPart(roofs: MeshData, grid: number, { kind, u, w }: MidtownPart, baseY: number, groundAt: HeightAt): void {
  const [x, z] = gridPoint(grid, u, w), yaw = (grid * Math.PI) / 180, at: V = [x, baseY, z], s = new Sculpt(roofs, at, yaw);
  DRAW[kind]({ s, f: new Sculpt(detailOf(roofs), at, yaw), ground: (lx, lz) => { const p = s.point([lx, 0, lz]); return groundAt(p[0], p[2]) - baseY; } });
}
