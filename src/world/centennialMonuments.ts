// Monuments, benches and park pieces of Centennial Park, modelled by eye from the photos listed in docs/centennial-park.md.
// Pure, no Babylon imports. Each piece fills a solid mesh (the player bumps into it) and a fine mesh (drawn only).
import { PATIO_PLANTERS, PATIO_RAIL, PATIO_TABLES, type Monument, type MonumentKind } from "../../shared/centennialPark";
import { CONFIG } from "../core/config";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { coatFigure, gownFigure, mournerGroup, seatedFigure } from "./centennialFigures";
import { mixRgb, Sculpt, shade, weathered, type Rgb, type Tone } from "./sculptKit";

type HeightAt = (x: number, z: number) => number;
/** A lettered plate: its four corners from top left clockwise as the reader sees them. */
export interface Plate { lines: readonly string[]; style: "bronze" | "dark" | "stone" | "blue"; corners: [V, V, V, V]; normal: V; aspect: number }
export interface MonumentParts { solid: MeshData; fine: MeshData; plates: Plate[]; seats: FurnitureSeat[] }

const C = CONFIG.centennialPark.colors;
const DEG = Math.PI / 180;
const verdigris: Tone = weathered(C.verdigris, C.verdigrisDeep);
const bronze: Tone = weathered(C.bronze, C.bronzeDeep, 7);
const granite: Tone = weathered(C.granite, C.graniteDeep, 3);
const rough: Tone = weathered(C.rough, C.roughDeep, 4);
const concrete: Tone = weathered(C.concrete, C.concreteDeep, 2.4);

interface Site { solid: Sculpt; fine: Sculpt; out: MonumentParts; item: Monument; ground: (x: number, z: number) => number }

/** Lettered plate centred at (x, y, z) in a frame, facing its +z, leaning back by `lean` radians. */
function plate(site: Site, s: Sculpt, x: number, y: number, z: number, w: number, h: number, style: Plate["style"], lean = 0): void {
  const lines = site.item.plaque;
  if (!lines) return;
  const up = Math.cos(lean) * h / 2, back = Math.sin(lean) * h / 2;
  // +x is on the reader's left when they face the plate.
  const corners = [s.point([x + w / 2, y + up, z - back]), s.point([x - w / 2, y + up, z - back]), s.point([x - w / 2, y - up, z + back]), s.point([x + w / 2, y - up, z + back])] as [V, V, V, V];
  const o = s.point([0, 0, 0]), n = s.point([0, Math.sin(lean), Math.cos(lean)]), l = Math.hypot(n[0] - o[0], n[1] - o[1], n[2] - o[2]);
  site.out.plates.push({ lines, style, corners, aspect: w / h, normal: [(n[0] - o[0]) / l, (n[1] - o[1]) / l, (n[2] - o[2]) / l] });
}

/** Seats along a bench whose front faces `facing` (radians), centred at a local point. */
function seats(site: Site, s: Sculpt, at: V, length: number, facing: number, height: number): void {
  const [x, y, z] = s.point(at), yaw = s.yaw + facing, n = Math.max(1, Math.floor(length / CONFIG.furniture.outdoorSeatSpacing));
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) / n - 0.5) * length;
    site.out.seats.push({ x: x + Math.cos(yaw) * d, y: y - height, z: z - Math.sin(yaw) * d, yaw, height, kind: "bench" });
  }
}

const BUILD: Record<MonumentKind, (site: Site) => void> = {
  // Raised square terrace with steps on all four sides, a bench and a fluted lamp column on every corner, bronze on a tall die.
  thomas(site) {
    const { solid: s, fine: f } = site, top = 0.35, half = 6, gap = 1.75; // over the crest of its knoll: the lawn is up to a meter lower at the edges
    s.box(0, -1.4, 0, 2 * (half - 1.5), top + 1.4, 2 * (half - 1.5), granite);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const c = (gap + half) / 2, w = half - gap;
      s.box(a * c, -1.4, b * c, w - 0.3, top + 1.12, w - 0.3, granite);
      s.box(a * c, top - 0.28, b * c, w, 0.28, w, granite); // projecting coping
      const cx = a * (half - 0.75), cz = b * (half - 0.75);
      s.box(cx, top, cz, 0.85, 0.14, 0.85, granite);
      s.lathe(cx, top + 0.14, cz, [[0.36, 0], [0.38, 0.08], [0.31, 0.16], [0.31, 0.2], [0.25, 2.62], [0.33, 2.7], [0.33, 2.76]], 20, granite, 0.93);
      s.box(cx, top + 2.9, cz, 0.74, 0.12, 0.74, granite);
      for (const t of [0, 1, 2]) f.limb([[cx + Math.sin(t * 2.1) * 0.2, top + 3.02, cz + Math.cos(t * 2.1) * 0.2, 0.022], [cx + Math.sin(t * 2.1) * 0.12, top + 3.3, cz + Math.cos(t * 2.1) * 0.12, 0.018], [cx + Math.sin(t * 2.1) * 0.19, top + 3.6, cz + Math.cos(t * 2.1) * 0.19, 0.018]], 5, C.iron);
      f.ball(cx, top + 3.62, cz, 0.21, 0.21, 0.21, C.globe, 12);
      // Two scrolled benches per corner, along the outer edges.
      for (const [bx, bz, turn] of [[a * 3.35, b * (half - 0.62), 0], [a * (half - 0.62), b * 3.35, Math.PI / 2]] as const) {
        const seat = s.part([bx, top, bz], turn);
        seat.box(0, 0.42, 0, 2.3, 0.1, 0.56, granite);
        seat.box(0, 0, 0, 1.55, 0.42, 0.34, granite);
        for (const e of [-1, 1]) f.part([bx, top, bz], turn).lathe(e * 0.92, 0.26, 0, [[0, -0.02], [0.13, 0], [0.13, 0.16], [0, 0.16]], 10, granite);
        seats(site, seat, [0, 0.52, 0], 2, turn ? (a > 0 ? -Math.PI : 0) : (b > 0 ? Math.PI : 0), 0.52);
      }
    }
    for (let q = 0; q < 4; q++) {
      // Each flight runs down until it meets the slope on its own side.
      const flight = s.part([0, 0, 0], (q * Math.PI) / 2), sn = Math.sin((q * Math.PI) / 2), cs = Math.cos((q * Math.PI) / 2), riser = 0.165, tread = 0.34;
      for (let i = 1; i < 14; i++) {
        const z = half - 1.5 + (i - 0.5) * tread, y = top - i * riser;
        flight.box(0, -1.6, z, 2 * gap, 1.6 + y, tread + 0.02, granite);
        if (y - riser <= site.ground(z * sn, z * cs)) break;
      }
    }
    s.taper(0, top, 0, [2.5, 2.5], [2.5, 2.5], 0.26, granite);
    s.taper(0, top + 0.26, 0, [2.05, 2.05], [1.72, 1.72], 0.3, granite);
    s.taper(0, top + 0.56, 0, [1.5, 1.5], [1.42, 1.42], 1.66, granite);
    s.box(0, top + 2.22, 0, 1.66, 0.14, 1.66, granite);
    s.box(0, top + 2.36, 0, 1.9, 0.16, 1.9, granite);
    s.box(0, top + 2.52, 0, 1.12, 0.24, 1.12, granite);
    coatFigure(f.part([0.08, top + 2.76, 0], 0, 1.42), verdigris);
    f.box(0, top + 0.86, 0.72, 0.96, 1.12, 0.08, C.plaqueBack);
    plate(site, f, 0, top + 1.42, 0.766, 0.9, 1.05, "dark");
    f.box(0, top + 0.86, -0.72, 0.96, 1.12, 0.08, C.plaqueBack);
  },

  // Five heroic bronze women walking abreast on a low sandstone drum, banners furled.
  suffrage(site) {
    const { solid: s, fine: f } = site;
    const oval = (w: number, d: number, n = 24): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * w, Math.cos(a) * d]; });
    s.plinth(oval(3.35, 2.45), -0.5, 0.62, shade(C.tan, 0.94), C.tan);
    s.plinth(oval(2.75, 1.85), 0.12, 0.52, C.tan, shade(C.tan, 1.05));
    const line: [number, number, number, number, Parameters<typeof gownFigure>[1]][] = [
      [-1.15, 0.15, 0.14, 1, { left: [-0.27, 1.95, 0.1], right: [0.3, 1.02, 0.1], hat: "small", stride: 0.05 }],
      [-0.45, 0.62, 0.05, 1.03, { left: [-0.32, 1.02, 0.08], right: [0.36, 1.08, 0.04], hat: "wide", stride: 0.1 }],
      [0.35, 0.58, -0.06, 1.02, { left: [-0.36, 1.08, 0.04], right: [0.2, 1.3, 0.2], hat: "wide", stride: 0.06 }],
      [1.05, 0.12, -0.16, 1, { left: [-0.22, 1.05, 0.14], right: [0.3, 1.55, 0.12], hat: "small", stride: 0.08 }],
      [0.05, -0.52, 0, 1.04, { left: [-0.24, 1.2, 0.18], right: [0.24, 1.2, 0.18], hat: "wide" }],
    ];
    for (const [x, z, yaw, k, pose] of line) gownFigure(f.part([x, 0.64, z], yaw, 1.45 * k), pose, bronze);
    // Rolled umbrella held high on the left, sash banner on a pole to the right.
    f.limb([[-1.62, 3.05, 0.35, 0.03], [-1.7, 3.6, 0.36, 0.075], [-1.76, 4.05, 0.36, 0.02]], 7, bronze);
    f.limb([[1.45, 1.2, 0.2, 0.025], [1.62, 4.35, 0.12, 0.025]], 6, bronze);
    f.limb([[1.2, 4.22, 0.14, 0.02], [1.98, 4.32, 0.12, 0.02]], 6, bronze);
    f.prism([[1.28, 3.05, 0.13], [1.86, 3.1, 0.24], [1.86, 3.1, 0.27], [1.28, 3.05, 0.16]], [[1.24, 4.2, 0.12], [1.96, 4.3, 0.1], [1.96, 4.3, 0.13], [1.24, 4.2, 0.15]], bronze);
    plate(site, f, 0, 0.39, 1.875, 2.3, 0.4, "stone");
  },

  // Rough two-course granite base, tapering die with a green plaque and a 50 ft shaft from the 1897 fair.
  robertson(site) {
    const { solid: s, fine: f } = site;
    s.taper(0, -0.7, 0, [3.9, 3.9], [3.5, 3.5], 1.95, rough);
    s.taper(0, 1.25, 0, [3.62, 3.62], [3.4, 3.4], 1, rough);
    s.taper(0, 2.25, 0, [2, 2], [1.62, 1.62], 1.05, granite);
    s.taper(0, 3.3, 0, [1.22, 1.22], [0.78, 0.78], 11.1, granite);
    s.taper(0, 14.4, 0, [0.78, 0.78], [0.04, 0.04], 0.84, granite);
    for (const y of [1.25, 2.25]) f.taper(0, y - 0.02, 0, [3.64, 3.64], [3.64, 3.64], 0.03, C.roughDeep);
    const tilt = Math.atan(0.19 / 1.05);
    f.box(0, 2.46, 0.93, 1.42, 0.62, 0.05, verdigris);
    plate(site, f, 0, 2.79, 0.965, 1.34, 0.6, "bronze", tilt);
  },

  // Concrete bow of the cruiser Tennessee with its bronze scroll figurehead, in a ring of black chain link.
  gunboat(site) {
    const { solid: s, fine: f } = site;
    // Sections from the flat cut stern to the stem: [z, half beam at the keel, half beam at the deck, sheer].
    const sections = [[-2.9, 2.1, 2.9, 3], [-1.6, 1.95, 2.75, 3.02], [-0.3, 1.62, 2.4, 3.08], [0.9, 1.14, 1.82, 3.16], [1.9, 0.62, 1.12, 3.26], [2.7, 0.2, 0.46, 3.36], [3.1, 0.06, 0.12, 3.42]] as const;
    const hull = sections.map(([z, keel, deck, h]): V[] => [[-keel, -0.6, z], [-(keel * 0.7 + deck * 0.3), h * 0.45, z + 0.02], [-deck, h, z + 0.1], [deck, h, z + 0.1], [keel * 0.7 + deck * 0.3, h * 0.45, z + 0.02], [keel, -0.6, z]]);
    for (let i = 1; i < hull.length; i++) s.prism(hull[i - 1]!, hull[i]!, concrete, "none");
    s.face(hull[0]!, [0, 1, 0], concrete);
    const deckEdge = sections.map(([z, , deck, h]) => [deck, h, z + 0.1] as const);
    for (const side of [-1, 1]) {
      f.limb(deckEdge.map(([x, y, z]) => [x * side, y + 0.03, z, 0.09] as const), 7, concrete);
      f.limb(deckEdge.map(([x, y, z]) => [x * side, y + 0.16, z, 0.018] as const), 5, verdigris); // rope rail
      // Bronze acanthus scrolls running aft from the crest.
      for (let k = 0; k < 4; k++) {
        const t = k / 4, z = 2.5 - t * 2.7, x = side * (0.5 + t * 1.45), y = 1.95 + 0.14 * Math.sin(k * 2.2);
        f.limb(Array.from({ length: 9 }, (_, i) => { const a = i * 0.72 + k, r = 0.52 * (1 - i / 11); return [x + side * 0.1, y + Math.sin(a) * r, z + Math.cos(a) * r, 0.1 - i * 0.006] as const; }), 6, verdigris);
      }
    }
    f.ball(0, 2.2, 3.18, 0.44, 0.72, 0.2, verdigris, 12);
    f.lathe(0, 2.78, 3.2, [[0.1, 0], [0.24, 0.12], [0.2, 0.3], [0, 0.42]], 10, verdigris);
    f.limb([[0, 1.5, 3.2, 0.2], [0, 1.1, 3.2, 0.26], [0, 0.7, 3.12, 0.1]], 8, verdigris);
    plate(site, f, 0, 2.2, 3.395, 0.62, 0.2, "bronze");
    chainLink(site, 5.4, 1.35);
  },

  // Tapered limestone pedestal on two steps with the bronze mourning group.
  goldStar(site) {
    const { solid: s, fine: f } = site;
    s.taper(0, -0.6, 0, [3.5, 3.1], [3.5, 3.1], 1.05, C.limestone);
    s.taper(0, 0.45, 0, [2.75, 2.35], [2.3, 1.95], 0.42, C.limestone);
    s.taper(0, 0.87, 0, [2.05, 1.7], [1.86, 1.52], 1.5, C.limestone);
    s.box(0, 2.37, 0, 1.96, 0.08, 1.62, C.limestone);
    mournerGroup(f.part([0, 2.45, 0.02], 0, 1.24), verdigris);
    f.box(0.98, 1.15, 0, 0.05, 0.98, 1.05, C.plaqueBack);
    plate(site, f, 0, 1.75, 0.835, 1.2, 0.5, "stone", Math.atan(0.09 / 1.5));
  },

  // Battered limestone pedestal with a roll of honor plate and a seated bronze soldier, no arms.
  civilWar(site) {
    const { solid: s, fine: f } = site;
    s.taper(0, -0.6, 0, [3.1, 3.1], [3.1, 3.1], 0.92, C.limestone);
    s.taper(0, 0.32, 0, [2.6, 2.6], [2.3, 2.3], 0.3, C.limestone);
    s.taper(0, 0.62, 0, [2.05, 2.05], [1.36, 1.36], 2, C.limestone);
    s.box(0, 2.62, 0, 1.55, 0.18, 1.55, C.limestone);
    seatedFigure(f.part([0, 2.8, 0], 0, 1.28), verdigris);
    const lean = Math.atan(0.345 / 2);
    f.prism([[-0.72, 0.78, 0.985], [0.72, 0.78, 0.985], [0.72, 0.78, 1.03], [-0.72, 0.78, 1.03]], [[-0.55, 2.4, 0.705], [0.55, 2.4, 0.705], [0.55, 2.4, 0.75], [-0.55, 2.4, 0.75]], verdigris);
    plate(site, f, 0, 1.62, 0.893, 0.98, 1.3, "bronze", lean);
  },

  // Slim white shaft with a dark globe.
  womansDepartment(site) {
    const { solid: s, fine: f } = site;
    s.box(0, -0.5, 0, 1.75, 0.72, 1.75, C.whiteStone);
    s.box(0, 0.22, 0, 1.25, 0.24, 1.25, C.whiteStone);
    s.taper(0, 0.46, 0, [0.82, 0.82], [0.62, 0.62], 2.2, C.whiteStone);
    s.box(0, 2.66, 0, 0.82, 0.16, 0.82, C.whiteStone);
    s.lathe(0, 2.82, 0, [[0.16, 0], [0.22, 0.05], [0.14, 0.14]], 14, C.whiteStone);
    s.ball(0, 3.36, 0, 0.44, 0.44, 0.44, weathered(C.globeStone, shade(C.globeStone, 0.7)), 18);
    f.limb(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [Math.sin(a) * 0.445, 3.36, Math.cos(a) * 0.445, 0.018] as const; }), 5, C.globeStone);
    plate(site, f, 0, 1.75, 0.375, 0.5, 0.72, "bronze", Math.atan(0.1 / 2.2));
  },

  // Stone ledge over the lake with a blue reader panel.
  exposition(site) {
    const { solid: s, fine: f } = site;
    s.box(0, -0.7, 0, 3.4, 1.15, 0.7, rough);
    s.box(0, 0.45, 0, 3.6, 0.12, 0.86, C.limestone);
    for (const x of [-1.55, 1.55]) { s.taper(x, -0.7, 0, [0.9, 0.95], [0.78, 0.82], 1.7, rough); s.box(x, 1, 0, 0.96, 0.14, 1, C.limestone); }
    f.prism([[-0.55, 0.57, 0.3], [0.55, 0.57, 0.3], [0.55, 0.57, 0.34], [-0.55, 0.57, 0.34]], [[-0.55, 1.05, -0.12], [0.55, 1.05, -0.12], [0.55, 1.05, -0.08], [-0.55, 1.05, -0.08]], C.iron);
    plate(site, f, 0, 0.83, 0.142, 1.02, 0.58, "blue", Math.atan(0.42 / 0.48));
  },

  // Dead trunk crowned with a windswept tangle of driftwood limbs, ivy inside.
  treeArt(site) {
    const { solid: s, fine: f } = site, bark = weathered(C.bark, C.barkDeep, 6);
    s.limb([[0, -0.4, 0, 0.62], [0.02, 0.25, 0, 0.44], [0.06, 1.6, 0.02, 0.35], [0.16, 3, 0.05, 0.33], [0.42, 4.2, 0.08, 0.37], [0.66, 5, 0.08, 0.5], [0.74, 5.9, 0.05, 0.62], [0.7, 6.5, 0, 0.5]], 11, bark);
    for (let i = 0; i < 46; i++) {
      // Driftwood limbs leave the trunk all round, curl, and are swept downwind (+x).
      const lap = i * 2.39996, up = 4.3 + (i % 11) * 0.24, long = 1.1 + ((i * 7) % 10) * 0.15, wind = 0.45 + 0.55 * ((i * 3) % 7) / 6, curl = i % 2 ? 1 : -1;
      const path = Array.from({ length: 7 }, (_, k): [number, number, number, number] => {
        const t = k / 6, turn = lap + curl * t * 1.5, r = 0.36 + long * 0.55 * Math.sin(t * 1.9);
        return [0.62 + Math.sin(turn) * r + wind * long * 1.25 * t * t, up + 0.4 * Math.sin(t * 2.6 + i) - 0.55 * t * t * (i % 3), Math.cos(turn) * r, 0.125 * (1 - t) + 0.024];
      });
      f.limb(path, 5, bark);
    }
    for (let i = 0; i < 9; i++) f.ball(0.75 + Math.sin(i * 2.4) * 0.52, 5 + (i % 4) * 0.42, Math.cos(i * 2.4) * 0.5, 0.27, 0.22, 0.25, C.ivy, 7);
  },

  // Curling pink granite seat walls round two paved bays, and the lantern pillar that carries the names.
  memoryGarden(site) {
    const { solid: s, fine: f } = site, pink = weathered(C.pinkGranite, C.pinkGraniteDeep, 2);
    const wall = (cx: number, cz: number, r: number, from: number, to: number, high: number, low: number): void => {
      const n = Math.max(6, Math.round(Math.abs(to - from) * r * 1.6));
      for (let i = 0; i < n; i++) {
        const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, rise = (k: number): number => low + (high - low) * Math.sin((k / n) * Math.PI) ** 0.6, h = rise(i), h2 = rise(i + 1);
        const p = (t: number, d: number, y: number): V => [cx + Math.sin(t) * (r + d), y, cz + Math.cos(t) * (r + d)];
        s.prism([p(a, -0.02, -0.5), p(b, -0.02, -0.5), p(b, 0.4, -0.5), p(a, 0.4, -0.5)], [p(a, 0.16, h), p(b, 0.16, h2), p(b, 0.4, h2), p(a, 0.4, h)], pink, "top");
        s.prism([p(a, -0.55, -0.5), p(b, -0.55, -0.5), p(b, 0, -0.5), p(a, 0, -0.5)], [p(a, -0.55, 0.44), p(b, -0.55, 0.44), p(b, 0, 0.44), p(a, 0, 0.44)], shade(C.pinkGranite, 1.06), "top");
        if (i % 2) site.out.seats.push(sitAt(s, p(a, -0.3, 0.44), a + Math.PI, 0.44));
      }
    };
    wall(4.2, -1.2, 5.1, 0.35, 2.75, 1.05, 0.5);
    wall(4.2, -1.2, 5.1, 3.45, 4.7, 0.9, 0.5);
    wall(-3.7, 1.4, 3.1, 2.4, 5.3, 1.15, 0.46);
    const px = -0.4, pz = 3.1;
    s.lathe(px, -0.5, pz, [[0.74, 0], [0.74, 0.62], [0.66, 0.68], [0.64, 2.75], [0.7, 2.8], [0.7, 2.9], [0, 2.9]], 24, pink);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; s.lathe(px + Math.sin(a) * 0.5, 2.4, pz + Math.cos(a) * 0.5, [[0.045, 0], [0.045, 0.52]], 6, C.pinkGraniteDeep); }
    f.lathe(px, 2.42, pz, [[0.3, 0], [0.3, 0.46], [0, 0.46]], 16, C.glow);
    s.lathe(px, 2.92, pz, [[0, 0], [0.92, 0.04], [0.92, 0.16], [0.8, 0.22], [0, 0.26]], 24, pink);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      f.part([px + Math.sin(a) * 0.652, 0.35 + row * 0.5, pz + Math.cos(a) * 0.652], a).box(0, 0, 0, 0.36, 0.4, 0.03, row % 2 ? bronze : C.plaqueBack);
    }
    plate(site, f.part([px, 0, pz], 0), 0, 2.02, 0.69, 0.62, 0.34, "bronze");
  },

  // Mid-century cast concrete "conversation" bench: a scooped shell back between two stools, on three stubby legs.
  conversationBench(site) {
    const { solid: s, fine: f } = site, cast = weathered(C.terrazzo, shade(C.terrazzo, 0.86), 9);
    // Curved aggregate pad that follows the bench.
    const rim = (a: number, r: number, y: number): V => [Math.sin(a) * r, y, 3.1 - Math.cos(a) * r];
    for (let i = 0; i < 10; i++) {
      const a = -0.62 + i * 0.124, b = a + 0.124, ring = (y: number): V[] => [rim(a, 2.35, y), rim(b, 2.35, y), rim(b, 4.05, y), rim(a, 4.05, y)];
      s.prism(ring(-0.3), ring(0.06), C.aggregate, "top");
    }
    const curve = (t: number): [number, number] => [t * 1.35, 0.55 * t * t - 0.2];
    for (const t of [-1, 0, 1]) { const [x, z] = curve(t); s.taper(x, 0.04, z, [0.26, 0.2], [0.42, 0.34], 0.36, cast, t * 0.5); }
    s.loft(Array.from({ length: 21 }, (_, i) => {
      const t = -1 + i / 10, [x, z] = curve(t), wide = 0.3 + 0.16 * Math.cos(t * Math.PI) ** 2 * (Math.abs(t) > 0.55 ? 1 : 0.6), a = -Math.atan(0.81 * t);
      const pinch = i === 0 || i === 20 ? 0.35 : 1;
      return Array.from({ length: 12 }, (_, j): V => { const q = (j / 12) * Math.PI * 2, d = Math.cos(q) * wide * pinch; return [x + Math.sin(a) * d, 0.44 + Math.sin(q) * 0.075, z + Math.cos(a) * d]; });
    }), cast);
    const back = (t: number, h: number, lean: number): V => { const [x, z] = curve(t); return [x, h, z - 0.24 - lean]; };
    const crest = (t: number): number => 0.46 + (Math.abs(t) < 0.55 ? 0.56 * Math.cos((t / 0.55) * Math.PI / 2) ** 0.6 : t < 0 ? 0.3 * Math.sin(((Math.abs(t) - 0.55) / 0.45) * Math.PI) ** 0.5 : 0);
    for (let i = 0; i < 28; i++) {
      const a = -1 + i / 14, b = -1 + (i + 1) / 14, ha = crest(a), hb = crest(b);
      if (ha < 0.48 && hb < 0.48) continue;
      s.prism([back(a, 0.42, 0), back(b, 0.42, 0), back(b, 0.42, 0.14), back(a, 0.42, 0.14)], [back(a, ha, 0.12), back(b, hb, 0.12), back(b, hb, 0.2), back(a, ha, 0.2)], cast);
    }
    seats(site, s, [0, 0.5, -0.05], 1.5, 0, 0.5);
    if (site.item.plaque) plate(site, f, 0, 0.84, -0.488, 0.34, 0.12, "bronze", 0.2);
  },

  // Varnished teak garden bench with the reader's plaque on the top rail, stone slabs in front.
  swiftBench(site) {
    const { solid: s, fine: f } = site, teak: Tone = (p) => mixRgb(C.teak, C.teakDeep, 0.5 + 0.5 * Math.sin(p[0] * 31 + p[1] * 47 + p[2] * 23)), w = 1.72;
    for (const e of [-1, 1]) {
      const x = e * (w / 2);
      s.box(x, 0, 0.24, 0.075, 0.62, 0.075, teak);
      s.prism([[x - 0.037, 0, -0.27], [x + 0.037, 0, -0.27], [x + 0.037, 0, -0.195], [x - 0.037, 0, -0.195]], [[x - 0.037, 0.98, -0.37], [x + 0.037, 0.98, -0.37], [x + 0.037, 0.98, -0.3], [x - 0.037, 0.98, -0.3]], teak);
      f.limb([[x, 0.96, -0.335, 0.045], [x, 1.02, -0.34, 0.04]], 8, teak);
      f.limb([[x, 0.67, -0.27, 0.036], [x, 0.665, -0.05, 0.042], [x, 0.64, 0.18, 0.047], [x, 0.6, 0.31, 0.044]], 8, teak); // curled arm
      f.box(x, 0.34, 0, 0.05, 0.08, 0.5, teak);
      f.prism([[x - e * 0.04, 0.24, 0.2], [x - e * 0.04, 0.24, 0.26], [x - e * 0.04, 0.38, 0.26], [x - e * 0.04, 0.38, 0.2]], [[x - e * 0.05, 0.36, 0.2], [x - e * 0.05, 0.36, 0.26], [x - e * 0.2, 0.38, 0.26], [x - e * 0.2, 0.38, 0.2]], teak);
    }
    s.box(0, 0.34, 0.25, w, 0.09, 0.04, teak);
    for (let i = 0; i < 5; i++) s.box(0, 0.415 - i * 0.006, 0.225 - i * 0.105, w, 0.028, 0.085, teak);
    s.box(0, 0.44, -0.29, w, 0.06, 0.04, teak);
    f.box(0, 0.84, -0.332, w, 0.11, 0.04, teak);
    s.prism([[-w / 2, 0.44, -0.3], [w / 2, 0.44, -0.3], [w / 2, 0.44, -0.28], [-w / 2, 0.44, -0.28]], [[-w / 2, 0.94, -0.35], [w / 2, 0.94, -0.35], [w / 2, 0.94, -0.335], [-w / 2, 0.94, -0.335]], C.teakDeep, "none");
    for (let i = 0; i < 12; i++) { const x = -w / 2 + ((i + 0.5) * w) / 12 + 0; f.prism([[x - 0.026, 0.48, -0.292], [x + 0.026, 0.48, -0.292], [x + 0.026, 0.48, -0.268], [x - 0.026, 0.48, -0.268]], [[x - 0.026, 0.86, -0.335], [x + 0.026, 0.86, -0.335], [x + 0.026, 0.86, -0.31], [x - 0.026, 0.86, -0.31]], teak); }
    plate(site, f, 0, 0.895, -0.309, 0.17, 0.095, "dark");
    for (let i = -1; i <= 1; i++) { const high = Math.max(...[0.56, 1.16].flatMap((z) => [-0.24, 0.24].map((x) => site.ground(i * 0.48 + x, z)))); s.box(i * 0.48, high - 0.3, 0.86, 0.465, 0.335, 0.6, C.slab); }
    seats(site, s, [0, 0.43, -0.02], w - 0.1, 0, 0.43);
  },

  // Classical urn on a square foot, planted full.
  gardenUrn(site) {
    const { solid: s, fine: f } = site;
    s.box(0, -0.3, 0, 0.62, 0.62, 0.62, C.limestone);
    s.lathe(0, 0.32, 0, [[0.22, 0], [0.12, 0.1], [0.12, 0.2], [0.34, 0.34], [0.5, 0.62], [0.56, 0.68], [0.56, 0.74], [0.46, 0.74]], 18, C.limestone);
    for (let i = 0; i < 11; i++) f.ball(Math.sin(i * 2.4) * 0.3, 1.1 + (i % 3) * 0.05, Math.cos(i * 2.4) * 0.3, 0.19, 0.16, 0.19, i % 3 ? C.leaf : C.petalPink, 6);
  },

  // Two sand courts side by side with nets.
  volleyball(site) {
    const { fine: f, solid: s } = site;
    for (const x of [-7, 7]) {
      for (const side of [-1, 1]) s.lathe(x + side * 5, -0.3, 0, [[0.06, 0], [0.06, 2.75], [0, 2.77]], 8, C.iron);
      for (const [y, h] of [[2.32, 0.1], [1.45, 0.07]] as const) f.box(x, y, 0, 10, h, 0.03, C.whiteStone);
      for (let i = 1; i < 40; i++) f.box(x - 5 + i * 0.25, 1.5, 0, 0.012, 0.85, 0.012, C.iron);
      for (let j = 1; j < 5; j++) f.box(x, 1.48 + j * 0.17, 0, 10, 0.012, 0.012, C.iron);
    }
  },

  // Play structure with two slides, plus a swing frame.
  playground(site) {
    const { solid: s, fine: f } = site;
    for (const [x, roof] of [[-2.4, C.playBlue], [2.4, C.playGreen]] as const) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) s.lathe(x + a * 0.9, -0.3, b * 0.9, [[0.06, 0], [0.06, 3.3]], 8, C.playTan);
      s.box(x, 1.35, 0, 1.9, 0.1, 1.9, C.playTan);
      f.taper(x, 3, 0, [2.5, 2.5], [0.08, 0.08], 0.95, roof);
      for (const [dx, dz, w, d] of [[0, -0.92, 1.8, 0.05], [x > 0 ? 0.92 : -0.92, 0, 0.05, 1.8]] as const) s.box(x + dx, 1.45, dz, w, 0.75, d, roof);
      s.prism([[x - 0.35, 1.32, 0.95], [x + 0.35, 1.32, 0.95], [x + 0.35, 1.42, 0.95], [x - 0.35, 1.42, 0.95]], [[x - 0.35, 0.18, 3.5], [x + 0.35, 0.18, 3.5], [x + 0.35, 0.28, 3.5], [x - 0.35, 0.28, 3.5]], C.playYellow);
      for (const e of [-0.38, 0.38]) f.prism([[x + e - 0.03, 1.4, 0.95], [x + e + 0.03, 1.4, 0.95], [x + e + 0.03, 1.66, 0.95], [x + e - 0.03, 1.66, 0.95]], [[x + e - 0.03, 0.26, 3.5], [x + e + 0.03, 0.26, 3.5], [x + e + 0.03, 0.5, 3.5], [x + e - 0.03, 0.5, 3.5]], C.playYellow);
    }
    s.box(0, 1.35, 0, 3, 0.08, 1, C.playTan);
    for (const b of [-0.5, 0.5]) f.box(0, 1.43, b, 3, 0.75, 0.04, C.playGreen);
    for (let i = 0; i < 6; i++) f.box(-4.1 + i * 0.09, 0.2 + i * 0.23, 0, 0.05, 0.05, 0.8, C.playTan);
    const swing = s.part([10, 0, -3], 0.3), bars = f.part([10, 0, -3], 0.3);
    for (const e of [-3, 3]) for (const d of [-1, 1]) swing.limb([[e, -0.2, d * 1.1, 0.05], [e, 2.6, 0, 0.05]], 7, C.playGreen);
    bars.limb([[-3, 2.6, 0, 0.05], [3, 2.6, 0, 0.05]], 7, C.playGreen);
    for (const x of [-1.8, -0.2, 1.4]) { for (const e of [-0.22, 0.22]) bars.limb([[x + e, 0.5, 0, 0.01], [x + e, 2.58, 0, 0.01]], 4, C.iron); bars.box(x, 0.46, 0, 0.5, 0.04, 0.2, C.iron); }
  },

  // Striped umbrellas over slatted tables, planters, and the crossed cable rail along the drive.
  cafePatio(site) {
    const { solid: s, fine: f } = site, spots = PATIO_TABLES;
    spots.forEach(([wx, wz], i) => {
      const [x, , z] = s.local([wx, 0, wz]), y = site.ground(x, z), tone = C.umbrellas[i % C.umbrellas.length]!, t = s.part([x, y, z], i * 0.7), g = f.part([x, y, z], i * 0.7);
      t.lathe(0, 0, 0, [[0.24, 0], [0.24, 0.06], [0.03, 0.08], [0.03, 2.62], [0, 2.66]], 8, C.whiteStone);
      t.lathe(0, 0.7, 0, [[0, 0], [0.44, 0], [0.44, 0.035], [0, 0.035]], 12, C.whiteStone);
      for (let k = 0; k < 8; k++) { // canopy gores, alternating with white, and their valance
        const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2, r = 1.45, p = (q: number, d: number, h: number): V => [Math.sin(q) * d, h, Math.cos(q) * d], color = k % 2 ? C.whiteStone : tone;
        g.face([p(a, 0.03, 2.56), p(a, r, 2.12), p(b, r, 2.12), p(b, 0.03, 2.56)], [0, 0, 0], color);
        g.face([p(a, 0.03, 2.55), p(a, r, 2.11), p(b, r, 2.11), p(b, 0.03, 2.55)], [0, 9, 0], shade(color, 0.8));
        g.prism([p(a, r, 1.95), p(b, r, 1.95), p(b, r - 0.01, 1.95), p(a, r - 0.01, 1.95)], [p(a, r, 2.12), p(b, r, 2.12), p(b, r - 0.01, 2.12), p(a, r - 0.01, 2.12)], color);
      }
      for (let k = 0; k < 4; k++) {
        const chair = f.part([x, y, z], i * 0.7 + (k * Math.PI) / 2).part([0, 0, 0.86], Math.PI);
        for (const e of [-0.19, 0.19]) { chair.limb([[e, 0, 0.18, 0.012], [e, 0.45, -0.14, 0.012], [e, 0.86, -0.2, 0.012]], 4, C.whiteStone); chair.limb([[e, 0, -0.2, 0.012], [e, 0.44, 0.16, 0.012]], 4, C.whiteStone); }
        for (let q = 0; q < 4; q++) chair.box(0, 0.44, -0.13 + q * 0.09, 0.42, 0.02, 0.07, C.teak);
        for (let q = 0; q < 2; q++) chair.box(0, 0.62 + q * 0.12, -0.18 - q * 0.02, 0.42, 0.09, 0.02, C.teak);
        site.out.seats.push({ ...sitAt(chair, [0, 0.46, 0], 0, 0.46), kind: "chair" });
      }
    });
    for (const [wx, wz] of PATIO_PLANTERS) {
      const [x, , z] = s.local([wx, 0, wz]), y = site.ground(x, z);
      s.lathe(x, y, z, [[0.36, 0], [0.42, 0.62], [0.36, 0.62], [0.34, 0.54], [0, 0.54]], 14, C.iron);
      for (let i = 0; i < 7; i++) f.ball(x + Math.sin(i * 2.4) * 0.22, y + 0.7 + (i % 3) * 0.05, z + Math.cos(i * 2.4) * 0.22, 0.17, 0.15, 0.17, i % 2 ? C.leaf : C.petalPink, 6);
    }
    // Straight cable rail just inside the paving, from the back corner to the front. The side toward the cafe and the walk stays open.
    const rail = PATIO_RAIL.map(([x, z]) => s.local([x, 0, z]));
    for (let i = 1; i < rail.length; i++) {
      const [ax, , az] = rail[i - 1]!, [bx, , bz] = rail[i]!, n = Math.round(Math.hypot(bx - ax, bz - az) / 1.9);
      for (let k = 0; k <= n; k++) {
        const at = (t: number, up: number, r: number): [number, number, number, number] => { const q = Math.min(1, (k + t) / n), x = ax + (bx - ax) * q, z = az + (bz - az) * q; return [x, site.ground(x, z) + up, z, r]; };
        s.limb([at(0, -0.1, 0.03), at(0, 1.02, 0.03)], 6, C.iron);
        if (k === n) continue;
        s.limb([at(0, 1, 0.026), at(1, 1, 0.026)], 6, C.iron);
        for (const up of [0.2, 0.4, 0.6, 0.8]) f.limb([at(0, up, 0.008), at(1, up, 0.008)], 4, C.iron);
      }
    }
  },

  // Low fieldstone seat walls stepping down the bowl toward the stage lawn.
  seatWalls(site) {
    const { solid: s } = site;
    for (const [r, from, to] of [[6, 1.8, 3.1], [6, 3.4, 4.5], [10.5, 2.1, 2.95], [10.5, 3.2, 4.2], [15, 2.5, 3.0], [15, 3.2, 3.75]] as const) {
      const n = Math.round((to - from) * r / 1.5);
      for (let i = 0; i < n; i++) {
        const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, m = (a + b) / 2, [x, z] = [Math.sin(m) * r, Math.cos(m) * r];
        const y = site.ground(x, z), p = (t: number, d: number, h: number): V => [Math.sin(t) * (r + d), y + h, Math.cos(t) * (r + d)];
        s.prism([p(a, -0.24, -0.5), p(b, -0.24, -0.5), p(b, 0.24, -0.5), p(a, 0.24, -0.5)], [p(a, -0.24, 0.4), p(b, -0.24, 0.4), p(b, 0.24, 0.4), p(a, 0.24, 0.4)], shade(C.fieldstone, 0.92 + 0.13 * ((i * 5) % 3) / 2), "top");
        s.prism([p(a, -0.3, 0.4), p(b, -0.3, 0.4), p(b, 0.3, 0.4), p(a, 0.3, 0.4)], [p(a, -0.3, 0.48), p(b, -0.3, 0.48), p(b, 0.3, 0.48), p(a, 0.3, 0.48)], C.limestone);
        site.out.seats.push(sitAt(s, [x, y + 0.48, z], m + Math.PI, 0.48));
      }
    }
  },

  // Stone headwall where the spring comes back to daylight, with boulders along the first bend.
  springHead(site) {
    const { solid: s, fine: f } = site;
    s.box(0, -0.8, -1.1, 5.4, 1.65, 0.6, C.fieldstone);
    s.box(0, 0.85, -1.1, 5.7, 0.12, 0.8, C.limestone);
    for (const x of [-2.6, 2.6]) { s.box(x, -0.8, 0.1, 0.6, 1.25, 2.2, C.fieldstone); s.box(x, 0.45, 0.1, 0.8, 0.1, 2.3, C.limestone); }
    f.box(0, 0.02, -0.785, 1.1, 0.5, 0.03, C.roughDeep);
    plate(site, f, 1.7, 0.45, -0.78, 1, 0.5, "bronze");
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, z = 1.2 + i * 0.62, x = side * (1.7 + ((i * 3) % 4) * 0.22) - i * 0.12, r = 0.3 + ((i * 7) % 5) * 0.07;
      s.ball(x, site.ground(x, z) + r * 0.2, z, r * 1.25, r * 0.75, r, rough, 7);
    }
  },

  // 1906 reinforced concrete bridge between the garden and the lake: solid parapets with panelled piers.
  bridgeWalls(site) {
    const { solid: s, fine: f } = site, long = 11.4;
    for (const z of [-4.6, 4.6]) {
      s.box(0, -1, z, long, 1.78, 0.34, concrete);
      s.box(0, 0.78, z, long + 0.1, 0.16, 0.56, concrete);
      for (let i = 0; i < 5; i++) {
        const x = -long / 2 + (i * long) / 4;
        s.box(x, -1, z, 0.74, 2.05, 0.74, concrete); s.box(x, 1.05, z, 0.92, 0.12, 0.92, concrete);
        if (i % 4 === 0) s.taper(x, 1.17, z, [0.7, 0.7], [0.1, 0.1], 0.2, concrete);
        if (i < 4) for (const face of [-1, 1]) f.box(x + long / 8, 0.12, z + face * 0.175, long / 4 - 1.3, 0.5, 0.03, C.concreteDeep);
      }
    }
    plate(site, f.part([-long / 2, 0, 4.6], -Math.PI / 2), 0, 0.5, 0.376, 0.44, 0.3, "bronze");
  },

  lakeJet: () => undefined, // water is drawn by centennialPark.ts
};

function sitAt(s: Sculpt, at: V, facing: number, height: number): FurnitureSeat {
  const [x, y, z] = s.point(at);
  return { x, y: y - height, z, yaw: s.yaw + facing, height, kind: "bench" };
}

/** Black chain link ring: posts, two rails and an open diamond mesh. */
function chainLink({ solid: s, fine: f, ground }: Site, r: number, h: number): void {
  const n = 12, p = (i: number): [number, number] => { const a = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) {
    const [x0, z0] = p(i), [x1, z1] = p(i + 1), y0 = ground(x0, z0), y1 = ground(x1, z1), len = Math.hypot(x1 - x0, z1 - z0);
    s.lathe(x0, y0 - 0.3, z0, [[0.035, 0], [0.035, h + 0.34], [0, h + 0.38]], 7, C.iron);
    const at = (t: number, up: number): [number, number, number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + up, z0 + (z1 - z0) * t, 0.022];
    for (const up of [0.08, h]) f.limb([at(0, up), at(1, up)], 5, C.iron);
    const cells = Math.round(len / 0.22);
    for (let k = -Math.round(h / 0.22); k < cells; k++) for (const dir of [1, -1]) {
      // Clip each diagonal wire to the panel.
      const a = Math.max(0, k * 0.22), b = Math.min(len, k * 0.22 + h - 0.08);
      if (b - a < 0.05) continue;
      const ua = 0.08 + (a - k * 0.22), ub = 0.08 + (b - k * 0.22), t = (d: number): number => (dir > 0 ? d : len - d) / len;
      const [ax, ay, az] = at(t(a), ua), [bx, by, bz] = at(t(b), ub);
      f.limb([[ax, ay, az, 0.006], [bx, by, bz, 0.006]], 3, C.iron);
    }
  }
}

/** Everything one landmark draws, standing on the ground at its spot. */
export function monumentParts(item: Monument, groundAt: HeightAt): MonumentParts {
  const out: MonumentParts = { solid: emptyMesh(), fine: emptyMesh(), plates: [], seats: [] }, y = groundAt(item.x, item.z), yaw = item.facing * DEG;
  const solid = new Sculpt(out.solid, [item.x, y, item.z], yaw), fine = new Sculpt(out.fine, [item.x, y, item.z], yaw);
  const ground = (x: number, z: number): number => { const [wx, , wz] = solid.point([x, 0, z]); return groundAt(wx, wz) - y; };
  BUILD[item.kind]({ solid, fine, out, item, ground });
  return out;
}

/** Round trunk-like things also stop vehicles and the crowd, which only know circles: [radius, height]. */
export const FOOTPRINT: Partial<Record<MonumentKind, readonly [number, number]>> = {
  suffrage: [2.6, 4], robertson: [2, 15], goldStar: [1.7, 4], civilWar: [1.6, 4.5], womansDepartment: [0.95, 3.8], treeArt: [0.45, 6], gunboat: [3, 3.3], swiftBench: [0.6, 0.9], conversationBench: [1, 0.9], gardenUrn: [0.4, 1.1],
};
export type { Rgb };
