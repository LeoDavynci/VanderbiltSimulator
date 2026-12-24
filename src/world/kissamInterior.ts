import { benchSeats, gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import {
  KISSAM_INTERIOR_PLAN,
  type KissamInteriorPlan,
  type KissamPortal,
  type KissamRect,
  type KissamZone,
  type KissamZoneId,
} from "../../shared/kissamInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { freeRuns } from "./alumniInterior";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { addCylinder } from "./buildingParts";
import { addBeam, addPolygon, addPrism, clipHalfPlane, uwBox, type GridPoint3, type InteriorBuild, type InteriorLayer } from "./interiorParts";

const K = CONFIG.kissamInterior;
const RAD = Math.PI / 180;
type Tone = keyof typeof K.tones;
type Glow = keyof typeof K.glow;
type Span = readonly [number, number];
type P2 = readonly [number, number];
type Poly = readonly P2[];
type Level = 0 | 1;
type FinishZone = KissamZoneId | "service";
type Face = "u0" | "u1" | "w0" | "w1";
interface Meshes { solid: MeshData; detail: MeshData; glass: MeshData; glow: MeshData }
interface LightSpec { zone: KissamZoneId; fu: number; fw: number; y: number; range: number; intensity: number }

const LEVELS = [0, 1] as const;

const plain = (base: Tone, baseH: number, upper: Tone = "plaster") => ({ base, baseH, upper });
const FINISH: Record<FinishZone, { base: Tone; baseH: number; upper: Tone }> = {
  stairWell: plain("walnut", K.baseboard),
  vestWest: plain("limestone", K.wainscot),
  vestSouth: plain("limestone", K.wainscot),
  hallWestVoid: plain("walnut", K.wainscot),
  hallWest: plain("walnut", K.wainscot),
  hallEastVoid: plain("walnut", K.wainscot),
  hallEast: plain("walnut", K.wainscot),
  corridor: plain("walnut", K.baseboard),
  servery: plain("black", K.baseboard),
  lobby: plain("walnut", K.baseboard),
  hole: plain("walnut", K.baseboard),
  c211: plain("walnut", K.baseboard),
  c217: plain("walnut", K.baseboard),
  c210: plain("mapleDark", K.baseboard),
  c216a: plain("walnut", K.baseboard),
  c216b: plain("walnut", K.baseboard),
  c216: plain("walnut", K.baseboard),
  lobby2: plain("walnut", K.baseboard),
  service: plain("plaster", 0),
};

function tone(name: Tone, shade = 1): [number, number, number, number] {
  const c = K.tones[name];
  return [Math.min(1, c[0] * shade), Math.min(1, c[1] * shade), Math.min(1, c[2] * shade), 1];
}

function glowColor(name: Glow): [number, number, number, number] {
  const c = K.glow[name];
  return [c[0], c[1], c[2], 1];
}

const mid = (s: Span): number => (s[0] + s[1]) * 0.5;
const len = (s: Span): number => s[1] - s[0];
const lerp = (s: Span, t: number): number => s[0] + (s[1] - s[0]) * t;
const center = (r: KissamRect): P2 => [mid(r.u), mid(r.w)];
const rectAt = (u: number, w: number, du: number, dw: number): KissamRect => ({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2] });
const grow = (r: KissamRect, d: number): KissamRect => ({ u: [r.u[0] - d, r.u[1] + d], w: [r.w[0] - d, r.w[1] + d] });

export function overlaps(a: KissamRect, b: KissamRect): boolean {
  return a.u[0] < b.u[1] && a.u[1] > b.u[0] && a.w[0] < b.w[1] && a.w[1] > b.w[0];
}

const inside = (r: KissamRect, [u, w]: P2): boolean => u >= r.u[0] && u <= r.u[1] && w >= r.w[0] && w <= r.w[1];

/** Pieces of r left after cutting out every hole. */
export function subtractRect(r: KissamRect, holes: readonly KissamRect[]): KissamRect[] {
  let pieces: KissamRect[] = [r];
  for (const h of holes) {
    const next: KissamRect[] = [];
    for (const p of pieces) {
      if (!overlaps(p, h)) {
        next.push(p);
        continue;
      }
      if (p.w[0] < h.w[0]) next.push({ u: p.u, w: [p.w[0], h.w[0]] });
      if (p.w[1] > h.w[1]) next.push({ u: p.u, w: [h.w[1], p.w[1]] });
      const w: Span = [Math.max(p.w[0], h.w[0]), Math.min(p.w[1], h.w[1])];
      if (p.u[0] < h.u[0]) next.push({ u: [p.u[0], h.u[0]], w });
      if (p.u[1] > h.u[1]) next.push({ u: [h.u[1], p.u[1]], w });
    }
    pieces = next.filter((q) => len(q.u) > 0.02 && len(q.w) > 0.02);
  }
  return pieces;
}

/** Rectangle corners as a polygon. */
const rectPoly = (r: KissamRect): P2[] => [[r.u[0], r.w[0]], [r.u[1], r.w[0]], [r.u[1], r.w[1]], [r.u[0], r.w[1]]];

/** Footprint of a box of length `along` and depth `across`, centered at (u, w) and turned to face direction a (radians in u, w). */
function turned(u: number, w: number, a: number, along: number, across: number): P2[] {
  const du = Math.cos(a), dw = Math.sin(a); // depth axis
  const tu = -dw, tw = du; // length axis
  const h = along / 2, d = across / 2;
  return [
    [u - tu * h - du * d, w - tw * h - dw * d], [u + tu * h - du * d, w + tw * h - dw * d],
    [u + tu * h + du * d, w + tw * h + dw * d], [u - tu * h + du * d, w - tw * h + dw * d],
  ];
}

/** Half-planes a*u + b*w <= c that bound classroom C216: its wall faces and the angled back wall. */
export function classroomBounds(plan: KissamInteriorPlan = KISSAM_INTERIOR_PLAN, inset = 0): Array<[number, number, number]> {
  const r = plan.features.c216Room;
  const out: Array<[number, number, number]> = [
    [-1, 0, -(r.u[0] + inset)], [1, 0, r.u[1] - inset], [0, -1, -(r.w[0] + inset)], [0, 1, r.w[1] - inset],
  ];
  const back = plan.classroom.back;
  const face = 0.18 + inset; // half the drawn wall thickness
  for (let i = 1; i < back.length; i++) {
    const p = back[i - 1]!, q = back[i]!;
    const nu = q[1] - p[1], nw = -(q[0] - p[0]); // points into the room (toward +u)
    const l = Math.hypot(nu, nw);
    out.push([-nu / l, -nw / l, -((nu * p[0] + nw * p[1]) / l + face)]);
  }
  return out;
}

function clipTo(poly: Poly, bounds: ReadonlyArray<readonly [number, number, number]>): P2[] {
  let out: P2[] = [...poly];
  for (const [a, b, c] of bounds) {
    out = clipHalfPlane(out, a, b, c);
    if (out.length < 3) return [];
  }
  return out;
}

const insideBounds = (bounds: ReadonlyArray<readonly [number, number, number]>, [u, w]: P2): boolean => bounds.every(([a, b, c]) => a * u + b * w <= c + 1e-9);

/** Height of the classroom floor above level 2 at distance r from the front point. */
export function tierHeight(plan: KissamInteriorPlan, r: number): number {
  const rows = plan.classroom.rows, half = K.tierDepth / 2, n = rows.length;
  if (r >= rows[n - 1]! + half) return 0;
  for (let k = n - 1; k >= 0; k--) if (r >= rows[k]! - half) return -(n - k) * K.tierDrop;
  return -(n + 1) * K.tierDrop;
}

class Builder {
  readonly seats: FurnitureSeat[] = [];
  readonly L: [Meshes, Meshes] = [
    { solid: emptyMesh(), detail: emptyMesh(), glass: emptyMesh(), glow: emptyMesh() },
    { solid: emptyMesh(), detail: emptyMesh(), glass: emptyMesh(), glow: emptyMesh() },
  ];
  readonly g: number;
  /** Footprints of colliding geometry at body height on each level, for walkability checks. */
  readonly blockers: [KissamRect[], KissamRect[]] = [[], []];
  /** Furniture footprints already placed on each level. */
  readonly taken: [KissamRect[], KissamRect[]] = [[], []];
  readonly room: Array<[number, number, number]>;
  constructor(readonly plan: KissamInteriorPlan) {
    this.g = plan.grid;
    this.room = classroomBounds(plan);
  }

  base(lv: Level): number { return this.plan.levels[lv].y; }

  private collides(m: MeshData): boolean {
    return this.L.some((l) => l.solid === m || l.glass === m);
  }

  private block(m: MeshData, u: Span, w: Span, y0: number, h: number): void {
    if (!this.collides(m)) return;
    for (const lv of LEVELS) {
      const b = this.base(lv);
      if (y0 < b + CONFIG.student.height - 0.1 && y0 + h > b + CONFIG.student.stepHeight) this.blockers[lv].push({ u, w });
    }
  }

  box(m: MeshData, u: Span, w: Span, y0: number, h: number, c: readonly number[]): void {
    if (h <= 0) return;
    const us: Span = [Math.min(u[0], u[1]), Math.max(u[0], u[1])], ws: Span = [Math.min(w[0], w[1]), Math.max(w[0], w[1])];
    this.block(m, us, ws, y0, h);
    uwBox(m, this.g, us[0], us[1], ws[0], ws[1], y0, h, c);
  }

  at(m: MeshData, u: number, w: number, du: number, dw: number, y0: number, h: number, c: readonly number[]): void {
    this.box(m, [u - du / 2, u + du / 2], [w - dw / 2, w + dw / 2], y0, h, c);
  }

  cyl(m: MeshData, u: number, w: number, y0: number, r: number, h: number, seg: number, c: readonly number[]): void {
    this.block(m, [u - r, u + r], [w - r, w + r], y0, h);
    const [x, z] = gridPoint(this.g, u, w);
    addCylinder(m, x, y0, z, r, h, seg, c);
  }

  prism(m: MeshData, poly: Poly, y0: number, y1: number, c: readonly number[]): void {
    addPrism(m, this.g, poly, y0, y1, c);
  }

  beam(m: MeshData, a: GridPoint3, b: GridPoint3, width: number, depth: number, c: readonly number[]): void {
    addBeam(m, this.g, a, b, width, depth, c);
  }

  poly(m: MeshData, pts: readonly GridPoint3[], c: readonly number[]): void {
    addPolygon(m, this.g, pts, c);
  }

  zone(id: KissamZoneId): KissamZone {
    const z = this.plan.zones.find((q) => q.id === id);
    if (!z) throw new Error(`Kissam interior zone ${id} missing`);
    return z;
  }

  zoneAt(lv: Level, r: KissamRect): FinishZone {
    const [u, w] = center(r);
    const hit = this.plan.zones.find((z) => z.level === lv && u > z.u[0] - 0.5 && u < z.u[1] + 0.5 && w > z.w[0] - 0.5 && w < z.w[1] + 0.5);
    return hit ? hit.id : "service";
  }

  /** Wall in two finish bands from `from` to the level's wall height. */
  finishedWall(lv: Level, u: Span, w: Span, zone: FinishZone, from: number, top = this.base(lv) + this.plan.levels[lv].wallHeight): void {
    const f = FINISH[zone];
    const m = this.L[lv].solid;
    const split = this.base(lv) + f.baseH;
    if (split > from) this.box(m, u, w, from, Math.min(split, top) - from, tone(f.base));
    const y = Math.max(from, split);
    if (top > y) this.box(m, u, w, y, top - y, tone(f.upper));
  }

  /** True when a level 2 rect reaches the sunken classroom, whose walls start below level 2. */
  inPit(r: KissamRect): boolean {
    return overlaps(r, grow(this.plan.features.c216Room, 0.5));
  }

  /** Door, portal and stair arrival points of a level, kept clear of furniture. */
  doorways(lv: Level): P2[] {
    const L = this.plan.levels[lv];
    const pts = [...L.openDoors, ...L.closedDoors].map(center);
    if (lv === 0) pts.push(...this.plan.portals.map((p) => [p.spawnU, p.spawnW] as P2), ...this.plan.portals.map((p) => p.at));
    return pts;
  }

  onFloor(lv: Level, p: P2): boolean {
    return this.plan.levels[lv].floors.some((t) => inside(t, p));
  }

  /** Whether a footprint is on the floor and clear of walls, fixtures, other furniture and doorways. */
  free(lv: Level, r: KissamRect, clearance: number = K.doorClearance): boolean {
    return this.whyNot(lv, r, clearance) === "";
  }

  /** Why a footprint cannot take furniture, or "" when it can. */
  whyNot(lv: Level, r: KissamRect, clearance: number = K.doorClearance): string {
    if (!rectPoly(r).every((p) => this.onFloor(lv, p)) || !this.onFloor(lv, center(r))) return "off floor";
    const hit = this.blockers[lv].find((b) => overlaps(b, r));
    if (hit) return `blocked by u ${hit.u.map((x) => x.toFixed(2)).join("..")} w ${hit.w.map((x) => x.toFixed(2)).join("..")}`;
    if (this.taken[lv].some((b) => overlaps(b, r))) return "taken";
    const near = grow(r, clearance);
    const d = this.doorways(lv).find((p) => inside(near, p));
    return d ? `doorway ${d[0].toFixed(2)},${d[1].toFixed(2)}` : "";
  }

  /** Openings on one face line of a room, as spans along that face. */
  openingsOn(lv: Level, r: KissamRect, face: Face): Span[] {
    const L = this.plan.levels[lv];
    const rects: KissamRect[] = [...L.windows, ...L.openDoors, ...L.closedDoors, ...(lv === 0 ? this.plan.portals : [])];
    const line = face === "u0" ? r.u[0] : face === "u1" ? r.u[1] : face === "w0" ? r.w[0] : r.w[1];
    const alongU = face === "w0" || face === "w1";
    return rects
      .filter((q) => {
        const s = alongU ? q.w : q.u;
        return s[0] - 0.35 < line && s[1] + 0.35 > line;
      })
      .map((q): Span => (alongU ? [q.u[0] - 0.08, q.u[1] + 0.08] : [q.w[0] - 0.08, q.w[1] + 0.08]));
  }

  /** Strip on the inside face of a room, split around openings. */
  faceStrip(lv: Level, m: MeshData, r: KissamRect, face: Face, y0: number, h: number, depth: number, c: readonly number[], skip: Span[] = []): void {
    const alongU = face === "w0" || face === "w1";
    const span = alongU ? r.u : r.w;
    const line = face === "u0" ? r.u[0] : face === "u1" ? r.u[1] : face === "w0" ? r.w[0] : r.w[1];
    const dir = face === "u0" || face === "w0" ? 1 : -1;
    const off: Span = [line, line + dir * depth];
    for (const run of freeRuns(span[0], span[1], [...this.openingsOn(lv, r, face), ...skip], 0.15)) {
      if (alongU) this.box(m, run, off, y0, h, c);
      else this.box(m, off, run, y0, h, c);
    }
  }
}

/** Unit (u, w) direction pointing from the door into the building. */
function inward(p: KissamPortal): [number, number] {
  const s = p.flip ? -1 : 1;
  return p.axis === "u" ? [s, 0] : [0, s];
}

/** Thin slab on the outdoor side of a portal opening, where the leaves hang. */
function portalOuter(p: KissamPortal): KissamRect {
  const [nu, nw] = inward(p);
  if (nu !== 0) {
    const edge = nu > 0 ? p.u[0] : p.u[1];
    return { u: [edge + nu * 0.05 - 0.03, edge + nu * 0.05 + 0.03], w: p.w };
  }
  const edge = nw > 0 ? p.w[0] : p.w[1];
  return { u: p.u, w: [edge + nw * 0.05 - 0.03, edge + nw * 0.05 + 0.03] };
}

function casing(b: Builder, m: MeshData, d: KissamRect, y0: number, head: number): void {
  const thinU = len(d.u) < len(d.w);
  const c = tone("walnut");
  const t = 0.08;
  if (thinU) {
    b.box(m, [d.u[0] - 0.03, d.u[1] + 0.03], [d.w[0], d.w[0] + t], y0, head, c);
    b.box(m, [d.u[0] - 0.03, d.u[1] + 0.03], [d.w[1] - t, d.w[1]], y0, head, c);
    b.box(m, [d.u[0] - 0.03, d.u[1] + 0.03], d.w, y0 + head - t, t, c);
  } else {
    b.box(m, [d.u[0], d.u[0] + t], [d.w[0] - 0.03, d.w[1] + 0.03], y0, head, c);
    b.box(m, [d.u[1] - t, d.u[1]], [d.w[0] - 0.03, d.w[1] + 0.03], y0, head, c);
    b.box(m, d.u, [d.w[0] - 0.03, d.w[1] + 0.03], y0 + head - t, t, c);
  }
}

/** Where level 2 is open to level 1: the two Great Hall voids beside the mezzanines, and the stair opening. */
export function openAbove(plan: KissamInteriorPlan): KissamRect[] {
  const [west, east] = plan.rails;
  const hole = plan.zones.find((z) => z.id === "hole")!;
  const { hallA, hallB } = plan.features;
  const out: KissamRect[] = [{ u: hole.u, w: hole.w }];
  if (west && west.length === 4) {
    const a = west[0]!, b = west[1]!, c = west[2]!, d = west[3]!;
    out.push(
      { u: [hallA.u[0] - 0.5, a[0]], w: [Math.min(a[1], hallA.w[0]), b[1]] },
      { u: [hallA.u[0] - 0.5, c[0]], w: [b[1], Math.max(d[1], hallA.w[1])] },
    );
  }
  if (east && east.length === 4) {
    const a = east[0]!, b = east[1]!, c = east[2]!, d = east[3]!;
    out.push(
      { u: [a[0], hallB.u[1] + 0.5], w: [Math.min(a[1], hallB.w[0]), b[1]] },
      { u: [c[0], hallB.u[1] + 0.5], w: [b[1], Math.max(d[1], hallB.w[1])] },
    );
  }
  return out;
}

function buildShell(b: Builder): void {
  const p = b.plan;
  const holes = openAbove(p);
  const glassColor = [...CONFIG.ebiInterior.glassDiffuse, 1];

  // A dark base slab under level 1 so seams under the walls never show the void.
  const l1 = p.zones.filter((z) => z.level === 0);
  const uLo = Math.min(...l1.map((z) => z.u[0])) - 1, uHi = Math.max(...l1.map((z) => z.u[1])) + 1;
  const wLo = Math.min(...l1.map((z) => z.w[0])) - 1, wHi = Math.max(...l1.map((z) => z.w[1])) + 1;
  b.box(b.L[0].solid, [uLo, uHi], [wLo, wHi], -K.slabPad - 0.02, K.slabPad, tone("grout"));

  for (const lv of LEVELS) {
    const L = p.levels[lv];
    const base = L.y;
    const { solid, detail, glass, glow } = b.L[lv];
    const thick = lv === 0 ? K.slabPad : K.level2Slab;

    for (const t of L.floors) {
      const z = b.zone(t.zone);
      const inRoom = lv === 1 && t.zone === "c216" && insideBounds(b.room, center(t));
      if (!inRoom) b.box(solid, t.u, t.w, base - thick, thick, tone(z.floor ?? "lobbyTile"));
      if (z.ceiling === "open" || t.zone === "c210" || inRoom) continue;
      const ceil = z.ceiling === "tile" ? tone("ceilingTile") : tone("plaster");
      for (const q of lv === 0 ? subtractRect(t, holes) : [t]) b.box(solid, q.u, q.w, base + z.height, K.ceilingThickness, ceil);
    }
    if (lv === 1) {
      const hole = b.zone("hole");
      b.box(solid, hole.u, hole.w, base + hole.height, K.ceilingThickness, tone("ceilingTile"));
    }

    for (const wall of L.walls) {
      const from = lv === 1 && b.inPit(wall) ? base - K.pitDepth - 0.05 : base;
      b.finishedWall(lv, wall.u, wall.w, wall.zone, from);
    }

    // Windows: wall below the sill and above the head, lit glass, black frames and a stone sill.
    for (const win of L.windows) {
      const zone = b.zoneAt(lv, win);
      const f = FINISH[zone];
      const from = lv === 1 && b.inPit(win) ? base - K.pitDepth - 0.05 : base;
      b.box(solid, win.u, win.w, from, base + win.sill - from, tone(f.upper));
      b.box(solid, win.u, win.w, base + win.head, L.wallHeight - win.head, tone(f.upper));
      const alongU = len(win.u) >= len(win.w);
      const across = (s: Span, d: number): Span => [mid(s) - d, mid(s) + d];
      const gu: Span = alongU ? win.u : across(win.u, 0.03);
      const gw: Span = alongU ? across(win.w, 0.03) : win.w;
      b.box(glass, gu, gw, base + win.sill, win.head - win.sill, glassColor);
      const ledgeU: Span = alongU ? win.u : [win.u[0] - 0.04, win.u[1] + 0.04];
      const ledgeW: Span = alongU ? [win.w[0] - 0.04, win.w[1] + 0.04] : win.w;
      b.box(detail, ledgeU, ledgeW, base + win.sill - 0.04, 0.04, tone("limestone"));
      const span = alongU ? win.u : win.w;
      const n = Math.max(1, Math.round(len(span) / 1.2));
      for (let i = 0; i <= n; i++) {
        const at = lerp(span, i / n);
        const bar: Span = [at - 0.035, at + 0.035];
        if (alongU) b.box(detail, bar, across(win.w, 0.06), base + win.sill, win.head - win.sill, tone("iron"));
        else b.box(detail, across(win.u, 0.06), bar, base + win.sill, win.head - win.sill, tone("iron"));
      }
      if (zone === "c210") {
        // White roller shades pulled part way down, as in the C210 photo.
        const drop = (win.head - win.sill) * 0.42;
        const su: Span = alongU ? win.u : across(win.u, 0.09), sw: Span = alongU ? across(win.w, 0.09) : win.w;
        b.box(detail, su, sw, base + win.head - drop, drop, tone("shade"));
        b.box(detail, su, sw, base + win.head - 0.1, 0.1, tone("plaster", 0.95));
      }
    }

    // Open doorways: lintel, walnut casing, stone threshold.
    for (const d of L.openDoors) {
      const zone = b.zoneAt(lv, d);
      b.finishedWall(lv, d.u, d.w, zone === "service" ? "lobby" : zone, base + d.head);
      b.box(solid, d.u, d.w, base, 0.012, tone("limestone"));
      casing(b, detail, d, base, d.head);
    }

    // Sealed doors: wood, brushed steel or glass leaf in the middle of the wall, handles on both faces.
    for (const d of L.closedDoors) {
      const zone = b.zoneAt(lv, d);
      b.finishedWall(lv, d.u, d.w, zone, base + d.head);
      const thinU = len(d.u) < len(d.w);
      const leafU: Span = thinU ? [mid(d.u) - 0.035, mid(d.u) + 0.035] : d.u;
      const leafW: Span = thinU ? d.w : [mid(d.w) - 0.035, mid(d.w) + 0.035];
      if (d.kind === "glass") {
        b.box(glass, leafU, leafW, base, d.head, glassColor);
        b.box(solid, leafU, leafW, base, 0.12, tone("walnut"));
      } else {
        b.box(solid, leafU, leafW, base, d.head, d.kind === "steel" ? tone("steel") : tone("maple", 0.95));
        // A narrow vision lite in the wood leaves.
        if (d.kind === "wood") {
          const lu: Span = thinU ? [leafU[0] - 0.005, leafU[1] + 0.005] : [lerp(d.u, 0.62), lerp(d.u, 0.8)];
          const lw: Span = thinU ? [lerp(d.w, 0.62), lerp(d.w, 0.8)] : [leafW[0] - 0.005, leafW[1] + 0.005];
          b.box(detail, lu, lw, base + 1.2, 0.8, tone("iron", 2.5));
        }
      }
      casing(b, detail, d, base, d.head);
      const hu = thinU ? mid(d.u) : lerp(d.u, 0.18), hw = thinU ? lerp(d.w, 0.18) : mid(d.w);
      b.at(detail, hu, hw, thinU ? 0.16 : 0.04, thinU ? 0.04 : 0.16, base + 1.0, 0.04, tone("steel"));
    }

    if (lv !== 0) continue;
    // Exterior doors: glazed bronze-framed leaves on the outer face, threshold and a lit exit sign.
    for (const portal of p.portals) {
      const zone = b.zoneAt(0, portal);
      b.finishedWall(0, portal.u, portal.w, zone === "service" ? "lobby" : zone, portal.height);
      b.box(solid, portal.u, portal.w, 0, 0.012, tone("limestone"));
      const outer = portalOuter(portal);
      const leaves = portal.width > 1.6 ? 2 : 1;
      const along: Span = portal.axis === "u" ? portal.w : portal.u;
      b.box(glass, outer.u, outer.w, 0.1, portal.height - 0.2, glassColor);
      const frame = tone("iron", 1.6);
      for (let i = 0; i <= leaves; i++) {
        const at = lerp(along, i / leaves);
        if (portal.axis === "u") b.box(solid, outer.u, [at - 0.05, at + 0.05], 0, portal.height, frame);
        else b.box(solid, [at - 0.05, at + 0.05], outer.w, 0, portal.height, frame);
      }
      if (portal.axis === "u") {
        b.box(solid, outer.u, along, 0, 0.1, frame);
        b.box(solid, outer.u, along, portal.height - 0.12, 0.12, frame);
      } else {
        b.box(solid, along, outer.w, 0, 0.1, frame);
        b.box(solid, along, outer.w, portal.height - 0.12, 0.12, frame);
      }
      const [nu, nw] = inward(portal);
      b.at(glow, portal.at[0] + nu * 0.08, portal.at[1] + nw * 0.08, portal.axis === "u" ? 0.06 : 0.4, portal.axis === "u" ? 0.4 : 0.06, portal.height + 0.18, 0.16, glowColor("exit"));
      b.box(detail, portal.axis === "u" ? [portal.at[0] + nu * 0.02, portal.at[0] + nu * 0.9] : [portal.at[0] - 0.7, portal.at[0] + 0.7],
        portal.axis === "u" ? [portal.at[1] - 0.7, portal.at[1] + 0.7] : [portal.at[1] + nw * 0.02, portal.at[1] + nw * 0.9], 0, 0.008, tone("matTile"));
    }
  }
}

interface HallSpec {
  rect: KissamRect;
  /** The glazed gable end that faces outdoors. */
  outer: "u0" | "u1";
  /** Long-wall spans open to the void from the level 2 floor up. */
  north: Span;
  south: Span;
  /** Where the iron ring chandeliers hang, in u. */
  chandeliers: number[];
}

/** One Great Hall above level 2: void walls, clerestory, glazed gable, wood deck, trusses and chandeliers. */
function buildHall(b: Builder, spec: HallSpec): void {
  const { solid, detail, glass, glow } = b.L[0];
  const r = spec.rect;
  const T = 0.3;
  const y2 = b.base(1), top2 = y2 + b.plan.levels[1].wallHeight;
  const eave = K.hallEave, ridge = eave + K.hallRidgeRise, wMid = mid(r.w);
  const glassColor = [...CONFIG.ebiInterior.glassDiffuse, 1];
  const plaster = tone("plaster"), frame = tone("iron");
  const uSpan: Span = [r.u[0] - T, r.u[1] + T];

  // Long walls: open to the void below level 2's wall tops, a plaster band, then a clerestory ribbon to the eave.
  for (const [line, span] of [[r.w[0] - T / 2, spec.north], [r.w[1] + T / 2, spec.south]] as const) {
    const w: Span = [line - T / 2, line + T / 2];
    b.box(solid, span, w, y2, top2 - y2, plaster);
    b.box(solid, uSpan, w, top2, K.clerestoryFrom - top2, plaster);
    b.box(glass, uSpan, [line - 0.03, line + 0.03], K.clerestoryFrom, eave - K.clerestoryFrom, glassColor);
    const n = Math.max(2, Math.round(len(uSpan) / 1.4));
    for (let i = 0; i <= n; i++) {
      const u = lerp(uSpan, i / n);
      b.box(detail, [u - 0.04, u + 0.04], [line - 0.08, line + 0.08], K.clerestoryFrom, eave - K.clerestoryFrom, frame);
    }
    b.box(detail, uSpan, [line - 0.1, line + 0.1], K.clerestoryFrom - 0.06, 0.06, tone("limestone"));
    b.box(solid, uSpan, [line - 0.22, line + 0.22], eave - 0.05, 0.3, tone("truss"));
  }

  // Ends: the inner end is plaster with a plaster gable; the outer end is a tall glass wall and a glazed gable.
  for (const end of ["u0", "u1"] as const) {
    const line = end === "u0" ? r.u[0] - T / 2 : r.u[1] + T / 2;
    const u: Span = [line - T / 2, line + T / 2];
    const gable: GridPoint3[] = [[line, r.w[0] - T, eave], [line, r.w[1] + T, eave], [line, wMid, ridge + 0.1]];
    if (end !== spec.outer) {
      b.box(solid, u, [r.w[0] - T, r.w[1] + T], top2, eave - top2, plaster);
      b.poly(solid, gable, plaster);
      continue;
    }
    const glazed: Span = [wMid - (len(r.w) * K.hallGlassWidth) / 2, wMid + (len(r.w) * K.hallGlassWidth) / 2];
    b.box(solid, u, [r.w[0] - T, glazed[0]], y2, K.clerestoryFrom - y2, plaster);
    b.box(solid, u, [glazed[1], r.w[1] + T], y2, K.clerestoryFrom - y2, plaster);
    b.box(glass, [line - 0.03, line + 0.03], glazed, y2, K.clerestoryFrom - y2, glassColor);
    b.box(glass, [line - 0.03, line + 0.03], [r.w[0] - T, r.w[1] + T], K.clerestoryFrom, eave - K.clerestoryFrom, glassColor);
    b.poly(glass, gable, glassColor);
    const mullions = Math.round(len(r.w) / 1.2);
    for (let i = 0; i <= mullions; i++) {
      const w = lerp([r.w[0], r.w[1]], i / mullions);
      const roof = eave + K.hallRidgeRise * (1 - Math.abs(w - wMid) / (len(r.w) / 2 + T));
      const lo = w >= glazed[0] - 0.01 && w <= glazed[1] + 0.01 ? y2 : K.clerestoryFrom;
      b.box(detail, [line - 0.08, line + 0.08], [w - 0.04, w + 0.04], lo, roof - lo, frame);
    }
    for (const y of [y2 + (K.clerestoryFrom - y2) / 2, K.clerestoryFrom, eave]) {
      b.box(detail, [line - 0.08, line + 0.08], y === eave || y === K.clerestoryFrom ? [r.w[0] - T, r.w[1] + T] : glazed, y - 0.04, 0.08, frame);
    }
  }

  // Wood plank deck on both roof slopes, with purlins under it and a ridge beam.
  const deck = tone("roofDeck");
  for (const edge of [r.w[0] - T, r.w[1] + T]) {
    b.poly(detail, [[uSpan[0], edge, eave], [uSpan[1], edge, eave], [uSpan[1], wMid, ridge], [uSpan[0], wMid, ridge]], deck);
    const purlins = Math.round(Math.abs(wMid - edge) / K.purlinSpacing);
    for (let i = 1; i < purlins; i++) {
      const t = i / purlins;
      const w = edge + (wMid - edge) * t, y = eave + K.hallRidgeRise * t - 0.1;
      b.beam(detail, [uSpan[0], w, y], [uSpan[1], w, y], 0.12, 0.18, tone("truss", 0.92));
    }
    // Plank seams on the deck, every third purlin gap.
    for (let i = 1; i < purlins * 3; i++) {
      const t = i / (purlins * 3);
      const w = edge + (wMid - edge) * t, y = eave + K.hallRidgeRise * t - 0.015;
      b.beam(detail, [uSpan[0], w, y], [uSpan[1], w, y], 0.02, 0.01, tone("roofDeck", 0.82));
    }
  }
  b.beam(detail, [uSpan[0], wMid, ridge - 0.15], [uSpan[1], wMid, ridge - 0.15], 0.22, 0.3, tone("truss"));

  // King post trusses: rafters, a bottom chord with a steel tie, the post and two struts.
  const wood = tone("truss");
  const trusses = Math.max(2, Math.round(len(r.u) / K.trussSpacing));
  for (let i = 0; i <= trusses; i++) {
    const u = lerp([r.u[0] + 0.25, r.u[1] - 0.25], i / trusses);
    const w0 = r.w[0] + 0.05, w1 = r.w[1] - 0.05;
    const chord = eave - 0.35;
    b.beam(detail, [u, w0, eave - 0.1], [u, wMid, ridge - 0.25], 0.2, 0.3, wood);
    b.beam(detail, [u, w1, eave - 0.1], [u, wMid, ridge - 0.25], 0.2, 0.3, wood);
    b.beam(detail, [u, w0, chord], [u, w1, chord], 0.2, 0.26, wood);
    b.beam(detail, [u, wMid, chord], [u, wMid, ridge - 0.3], 0.2, 0.2, wood);
    for (const w of [lerp([w0, wMid], 0.45), lerp([w1, wMid], 0.45)]) {
      const y = eave - 0.1 + K.hallRidgeRise * 0.45;
      b.beam(detail, [u, wMid, chord + 0.1], [u, w, y - 0.1], 0.14, 0.16, wood);
    }
    for (const w of [w0, w1]) {
      b.box(detail, [u - 0.12, u + 0.12], [w - 0.02, w + 0.2 * Math.sign(wMid - w) + 0.02], chord - 0.55, 0.55, tone("truss", 0.85));
      b.box(detail, [u - 0.06, u + 0.06], [w - 0.02, w + 0.02], chord - 0.2, 0.12, frame);
    }
    b.at(detail, u, wMid, 0.14, 0.14, chord - 0.12, 0.14, frame);
  }

  // Iron ring chandeliers on long chains, with candle lamps.
  for (const u of spec.chandeliers) {
    const hang = top2 - 1.2;
    const ringR = 1.0;
    const chain = eave - 0.35 - hang;
    b.cyl(detail, u, wMid, hang, 0.02, chain, 4, frame);
    b.cyl(detail, u, wMid, hang, ringR, 0.06, 18, frame);
    b.cyl(detail, u, wMid, hang, ringR - 0.06, 0.06, 18, tone("iron", 1.2));
    b.cyl(detail, u, wMid, hang - 0.45, 0.1, 0.45, 6, frame);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      b.beam(detail, [u, wMid, hang - 0.3], [u + Math.cos(a) * ringR, wMid + Math.sin(a) * ringR, hang + 0.03], 0.03, 0.03, frame);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cu = u + Math.cos(a) * ringR, cw = wMid + Math.sin(a) * ringR;
      b.cyl(detail, cu, cw, hang + 0.06, 0.035, 0.16, 6, tone("plaster"));
      b.cyl(glow, cu, cw, hang + 0.22, 0.03, 0.09, 6, glowColor("candle"));
    }
  }
}

function buildHalls(b: Builder): void {
  const f = b.plan.features;
  const [west, east] = b.plan.rails;
  const westVoid = b.zone("hallWestVoid"), eastVoid = b.zone("hallEastVoid");
  const westEdge = west?.[0]?.[0] ?? westVoid.u[1], westSouth = west?.[3]?.[0] ?? westVoid.u[1];
  const eastEdge = east?.[0]?.[0] ?? eastVoid.u[0], eastSouth = east?.[3]?.[0] ?? eastVoid.u[0];
  buildHall(b, {
    rect: f.hallA, outer: "u0", north: [f.hallA.u[0] - 0.3, westEdge], south: [f.hallA.u[0] - 0.3, westSouth],
    chandeliers: [lerp([f.hallA.u[0], westEdge], 0.28), lerp([f.hallA.u[0], westEdge], 0.75)],
  });
  buildHall(b, {
    rect: f.hallB, outer: "u1", north: [eastEdge, f.hallB.u[1] + 0.3], south: [eastSouth, f.hallB.u[1] + 0.3],
    chandeliers: [lerp([eastEdge, f.hallB.u[1]], 0.25), lerp([eastEdge, f.hallB.u[1]], 0.72)],
  });

  // Wide oak planks in both halls, laid along the hall.
  for (const id of ["hallWestVoid", "hallWest", "hallEastVoid", "hallEast"] as const) {
    const z = b.zone(id);
    for (const t of b.plan.levels[0].floors.filter((q) => q.zone === id)) {
      for (let w = Math.ceil(t.w[0] / 0.22) * 0.22; w < t.w[1]; w += 0.22) b.box(b.L[0].detail, t.u, [w - 0.006, w + 0.006], 0, 0.003, tone("plankSeam"));
    }
    if (z.ceiling === "open") continue;
    // Under the mezzanines: a plaster ceiling with recessed lights.
    for (let u = z.u[0] + 1.2; u < z.u[1] - 0.6; u += 2.2) {
      for (let w = z.w[0] + 1.2; w < z.w[1] - 0.6; w += 2.2) b.cyl(b.L[0].glow, u, w, z.height - 0.02, 0.09, 0.02, 10, glowColor("panel"));
    }
  }

  hearth(b, f.hearthWest, "u0");
  hearth(b, f.hearthEast, "u1");
}

/** Stone fireplace on one face of a hearth block: raised hearth, firebox, embers, walnut mantel and a painting. */
function hearth(b: Builder, r: KissamRect, face: "u0" | "u1"): void {
  const { solid, detail, glow } = b.L[0];
  const x = face === "u0" ? r.u[0] : r.u[1];
  const s = face === "u0" ? -1 : 1;
  const off = (a: number, c: number): Span => [Math.min(x + s * a, x + s * c), Math.max(x + s * a, x + s * c)];
  const wm = mid(r.w), hw = Math.min(1.5, len(r.w) / 2);
  b.box(detail, off(0, 0.1), [wm - hw, wm + hw], 0, 3.4, tone("hearthStone"));
  for (let y = 0.35; y < 3.4; y += 0.35) b.box(detail, off(0.1, 0.105), [wm - hw, wm + hw], y, 0.012, tone("hearthStone", 0.8));
  b.box(solid, off(0, 0.75), [wm - hw - 0.1, wm + hw + 0.1], 0, 0.32, tone("limestone"));
  b.box(detail, off(0.1, 0.11), [wm - 0.7, wm + 0.7], 0.32, 0.85, tone("firebox"));
  b.box(glow, off(0.12, 0.42), [wm - 0.45, wm + 0.45], 0.32, 0.1, glowColor("ember"));
  for (const dw of [-0.28, 0.02, 0.3]) b.box(detail, off(0.15, 0.4), [wm + dw - 0.08, wm + dw + 0.08], 0.42, 0.1, tone("walnut", 0.7));
  for (const dw of [-0.55, 0.55]) b.box(detail, off(0.15, 0.55), [wm + dw - 0.03, wm + dw + 0.03], 0.32, 0.3, tone("iron"));
  b.box(solid, off(0, 0.32), [wm - hw - 0.15, wm + hw + 0.15], 1.45, 0.14, tone("walnut"));
  b.box(detail, off(0.1, 0.14), [wm - 1.0, wm + 1.0], 1.95, 1.2, tone("walnut", 0.9));
  b.box(detail, off(0.14, 0.15), [wm - 0.9, wm + 0.9], 2.05, 1.0, tone("teal", 1.1));
  b.box(detail, off(0.15, 0.16), [wm - 0.9, wm + 0.9], 2.05, 0.35, tone("produceGreen", 0.7));
  b.box(detail, off(0.15, 0.16), [wm + 0.2, wm + 0.5], 2.6, 0.3, tone("produceYellow"));
  for (const dw of [-0.9, 0.9]) {
    b.cyl(detail, x + s * 0.18, wm + dw, 1.59, 0.06, 0.04, 8, tone("iron"));
    b.cyl(detail, x + s * 0.18, wm + dw, 1.63, 0.03, 0.22, 6, tone("plaster"));
    b.cyl(glow, x + s * 0.18, wm + dw, 1.85, 0.025, 0.06, 6, glowColor("candle"));
  }
}

/** The black steel main stair: an L of solid steps, perforated guard panels and walnut handrails. */
function buildStair(b: Builder): void {
  const { solid, detail } = b.L[0];
  const f = b.plan.features;
  const hole = b.zone("hole");
  const rise = K.stairRiser;
  const n = 13;
  const lo = f.stairLower, land = f.stairLanding, up = f.stairUpper;
  const steel = tone("perfSteel"), tread = tone("walnut"), rail = tone("walnut", 1.15);
  const guardH = K.guardHeight;

  const tLo = len(lo.u) / n;
  for (let i = 0; i < n; i++) {
    const u: Span = [lo.u[0] + i * tLo, lo.u[0] + (i + 1) * tLo];
    const top = (i + 1) * rise;
    b.box(solid, u, lo.w, 0, top, steel);
    b.box(detail, [u[0] - 0.03, u[1]], lo.w, top, 0.02, tread);
    for (let w = lo.w[0] + 0.12; w < lo.w[1] - 0.05; w += 0.12) b.box(detail, [u[0] - 0.004, u[0]], [w - 0.02, w + 0.02], top - rise + 0.04, rise - 0.08, tone("iron", 2.2));
  }
  const landTop = n * rise;
  b.box(solid, land.u, land.w, 0, landTop, steel);
  b.box(detail, land.u, land.w, landTop, 0.02, tread);

  const wTop = Math.min(up.w[0], hole.w[0]);
  const tUp = (up.w[1] - wTop) / n;
  for (let i = 0; i < n; i++) {
    const w: Span = [up.w[1] - (i + 1) * tUp, up.w[1] - i * tUp];
    const top = landTop + (i + 1) * rise;
    b.box(solid, up.u, w, 0, top, steel);
    b.box(detail, up.u, [w[0], w[1] + 0.03], top, 0.02, tread);
    for (let u = up.u[0] + 0.12; u < up.u[1] - 0.05; u += 0.12) b.box(detail, [u - 0.02, u + 0.02], [w[1], w[1] + 0.004], top - rise + 0.04, rise - 0.08, tone("iron", 2.2));
  }

  // Guard panels follow the steps on every open side; a sloped walnut rail runs on top.
  const panel = (u: Span, w: Span, top: number): void => b.box(solid, u, w, top, guardH, steel);
  for (const edge of [lo.w[0], lo.w[1]]) {
    const w: Span = [edge - 0.03, edge + 0.03];
    for (let i = 0; i < n; i++) panel([lo.u[0] + i * tLo, lo.u[0] + (i + 1) * tLo], w, (i + 1) * rise);
    b.beam(detail, [lo.u[0], edge, rise + guardH + 0.04], [lo.u[1], edge, landTop + guardH + 0.04], 0.07, 0.05, rail);
    b.beam(detail, [lo.u[0], edge, 0.1], [lo.u[1], edge, landTop - 0.25], 0.05, 0.3, tone("iron"));
  }
  panel([land.u[1] - 0.03, land.u[1] + 0.03], land.w, landTop);
  panel(land.u, [land.w[1] - 0.03, land.w[1] + 0.03], landTop);
  b.box(detail, [land.u[1] - 0.04, land.u[1] + 0.04], land.w, landTop + guardH, 0.05, rail);
  b.box(detail, land.u, [land.w[1] - 0.04, land.w[1] + 0.04], landTop + guardH, 0.05, rail);
  for (const edge of [up.u[0], up.u[1]]) {
    const u: Span = [edge - 0.03, edge + 0.03];
    for (let i = 0; i < n; i++) panel(u, [up.w[1] - (i + 1) * tUp, up.w[1] - i * tUp], landTop + (i + 1) * rise);
    b.beam(detail, [edge, up.w[1], landTop + rise + guardH + 0.04], [edge, wTop, landTop + n * rise + guardH + 0.04], 0.07, 0.05, rail);
  }
}

/** Level 2 guard: walnut cap, steel rails and posts that collide, iron pickets, and a walnut fascia over the slab edge. */
function railLine(b: Builder, lv: Level, a: P2, c: P2): void {
  const { solid, detail } = b.L[lv];
  const base = b.base(lv);
  const alongU = Math.abs(c[0] - a[0]) >= Math.abs(c[1] - a[1]);
  const span: Span = alongU ? [Math.min(a[0], c[0]), Math.max(a[0], c[0])] : [Math.min(a[1], c[1]), Math.max(a[1], c[1])];
  const line = alongU ? a[1] : a[0];
  const put = (m: MeshData, s: Span, half: number, y0: number, h: number, col: readonly number[]): void => {
    if (alongU) b.box(m, s, [line - half, line + half], y0, h, col);
    else b.box(m, [line - half, line + half], s, y0, h, col);
  };
  const ext: Span = [span[0] - 0.04, span[1] + 0.04];
  put(solid, ext, 0.045, base + K.guardHeight - 0.06, 0.06, tone("walnut", 1.1));
  put(solid, ext, 0.015, base + 0.55, 0.035, tone("iron"));
  put(solid, ext, 0.015, base + 0.08, 0.035, tone("iron"));
  put(detail, ext, 0.03, base - K.level2Slab - 0.1, K.level2Slab + 0.1, tone("walnut"));
  const posts = Math.max(1, Math.round(len(span) / 1.6));
  for (let i = 0; i <= posts; i++) put(solid, [lerp(span, i / posts) - 0.03, lerp(span, i / posts) + 0.03], 0.03, base, K.guardHeight - 0.06, tone("iron"));
  for (let at = span[0] + K.railPitch; at < span[1] - 0.02; at += K.railPitch) put(detail, [at - 0.01, at + 0.01], 0.01, base + 0.08, K.guardHeight - 0.14, tone("iron"));
}

function buildRails(b: Builder): void {
  for (const line of b.plan.rails) for (let i = 1; i < line.length; i++) railLine(b, 1, line[i - 1]!, line[i]!);
}

/** Wood chair with a perforated back, facing angle a (radians in u, w), seat at y. */
function chair(b: Builder, m: MeshData, u: number, w: number, a: number, y: number, c: readonly number[] = tone("chair"), atTable = true): void {
  const du = Math.cos(a), dw = Math.sin(a), seat = gridSeat(b.g, u, w, y, du, dw, CONFIG.furniture.chairHeight);
  b.seats.push(atTable ? tableSeat(seat, 0.48, 0.76) : seat); // every table edge is about 0.3 m ahead
  b.prism(m, turned(u, w, a, 0.44, 0.42), y + 0.43, y + 0.47, c);
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const lu = u + du * t * 0.17 - dw * s * 0.18, lw = w + dw * t * 0.17 + du * s * 0.18;
    b.prism(m, turned(lu, lw, a, 0.035, 0.035), y, y + 0.43, tone("iron"));
  }
  const bu = u - du * 0.2, bw = w - dw * 0.2;
  b.prism(m, turned(bu, bw, a, 0.42, 0.035), y + 0.5, y + 0.9, c);
  b.prism(m, turned(bu - du * 0.005, bw - dw * 0.005, a, 0.3, 0.04), y + 0.66, y + 0.8, tone("walnut", 0.6));
}

/** Rectangular table, axis aligned, on black legs. */
function table(b: Builder, lv: Level, r: KissamRect, top: Tone = "maple"): void {
  const { solid, detail } = b.L[lv];
  const y = b.base(lv);
  b.box(solid, r.u, r.w, y + 0.72, 0.04, tone(top));
  b.box(detail, [r.u[0] + 0.01, r.u[1] - 0.01], [r.w[0] + 0.01, r.w[1] - 0.01], y + 0.7, 0.02, tone(top, 0.8));
  for (const u of [r.u[0] + 0.08, r.u[1] - 0.08]) for (const w of [r.w[0] + 0.08, r.w[1] - 0.08]) b.at(solid, u, w, 0.05, 0.05, y, 0.7, tone("iron"));
}

/** Long dining table with chairs down both sides. */
function diningTable(b: Builder, lv: Level, r: KissamRect, alongU: boolean): void {
  table(b, lv, r, "maple");
  const y = b.base(lv);
  const span = alongU ? r.u : r.w;
  const n = Math.max(1, Math.floor(len(span) / K.chairPitch));
  for (let i = 0; i < n; i++) {
    const at = lerp(span, (i + 0.5) / n);
    if (alongU) {
      chair(b, b.L[lv].detail, at, r.w[0] - 0.32, Math.PI / 2, y);
      chair(b, b.L[lv].detail, at, r.w[1] + 0.32, -Math.PI / 2, y);
    } else {
      chair(b, b.L[lv].detail, r.u[0] - 0.32, at, 0, y);
      chair(b, b.L[lv].detail, r.u[1] + 0.32, at, Math.PI, y);
    }
  }
}

/** Rows of long dining tables over an area, skipping any that would hit walls, fixtures or doorways. */
function diningRows(b: Builder, lv: Level, area: KissamRect, along: "u" | "w"): number {
  const L = K.tableLength, D = K.tableDepth;
  const cross = along === "u" ? area.w : area.u, alongS = along === "u" ? area.u : area.w;
  const rows = Math.max(1, Math.floor(len(cross) / K.tableRowPitch));
  let placed = 0;
  for (let i = 0; i < rows; i++) {
    const c = cross[0] + (len(cross) - (rows - 1) * K.tableRowPitch) / 2 + i * K.tableRowPitch;
    const count = Math.floor((len(alongS) + K.tableGap) / (L + K.tableGap));
    const start = alongS[0] + (len(alongS) - (count * L + (count - 1) * K.tableGap)) / 2;
    for (let j = 0; j < count; j++) {
      const slot = start + j * (L + K.tableGap);
      // Slide the table along its slot, then try a shorter one, before giving up on the slot.
      const tries: Array<[number, number]> = [[slot, L], [slot + 0.5, L], [slot - 0.5, L], [slot, L * 0.67], [slot + L * 0.33, L * 0.67]];
      const C: Span = [c - D / 2, c + D / 2];
      const fit = tries.map(([a, l]) => {
        const r: KissamRect = along === "u" ? { u: [a, a + l], w: C } : { u: C, w: [a, a + l] };
        const foot: KissamRect = along === "u" ? { u: [a - 0.1, a + l + 0.1], w: [C[0] - 0.7, C[1] + 0.7] } : { u: [C[0] - 0.7, C[1] + 0.7], w: [a - 0.1, a + l + 0.1] };
        return { r, foot };
      }).find((t) => b.free(lv, t.foot, K.tableClearance));
      if (!fit) continue;
      b.taken[lv].push(fit.foot);
      diningTable(b, lv, fit.r, along === "u");
      placed++;
    }
  }
  return placed;
}

function sofa(b: Builder, lv: Level, u: number, w: number, length: number, face: readonly [number, number], c: readonly number[]): void {
  const { solid, detail } = b.L[lv];
  const y = b.base(lv);
  const alongU = face[0] === 0;
  const du = alongU ? length : 0.9, dw = alongU ? 0.9 : length;
  b.at(solid, u, w, du, dw, y + 0.08, 0.36, c);
  b.at(detail, u, w, du - 0.02, dw - 0.02, y, 0.08, tone("iron"));
  const bu = u - face[0] * 0.36, bw = w - face[1] * 0.36;
  b.at(solid, bu, bw, alongU ? length : 0.18, alongU ? 0.18 : length, y + 0.44, 0.42, c);
  for (const s of [-1, 1]) {
    if (alongU) b.at(detail, u + s * (length / 2 - 0.08), w, 0.16, 0.9, y + 0.44, 0.18, c);
    else b.at(detail, u, w + s * (length / 2 - 0.08), 0.9, 0.16, y + 0.44, 0.18, c);
  }
  const cushions = Math.max(1, Math.round(length / 0.75));
  for (let i = 0; i < cushions; i++) {
    const at = length * ((i + 0.5) / cushions - 0.5);
    b.seats.push(gridSeat(b.g, alongU ? u + at : u, alongU ? w : w + at, y, ...face, CONFIG.furniture.loungeHeight));
  }
  for (let i = 1; i < cushions; i++) {
    const t = -length / 2 + (length * i) / cushions;
    if (alongU) b.at(detail, u + t, w + face[1] * 0.05, 0.02, 0.75, y + 0.44, 0.01, tone("iron", 2));
    else b.at(detail, u + face[0] * 0.05, w + t, 0.75, 0.02, y + 0.44, 0.01, tone("iron", 2));
  }
}

function plant(b: Builder, lv: Level, u: number, w: number): void {
  const { solid, detail } = b.L[lv];
  const y = b.base(lv);
  b.cyl(solid, u, w, y, 0.26, 0.5, 10, tone("slate", 0.7));
  b.cyl(detail, u, w, y + 0.5, 0.05, 0.4, 5, tone("walnut", 0.6));
  b.cyl(detail, u, w, y + 0.8, 0.45, 0.5, 9, tone("produceGreen", 0.7));
  b.cyl(detail, u + 0.08, w - 0.05, y + 1.25, 0.32, 0.35, 8, tone("produceGreen", 0.85));
}

/** The free spot closest to (u, w) for a footprint of du by dw, searched on a 0.3 m spiral out to `reach`. */
function nearestFree(b: Builder, lv: Level, u: number, w: number, du: number, dw: number, clearance: number, reach = 2.4): P2 | undefined {
  const offsets: P2[] = [];
  for (let x = -reach; x <= reach + 1e-6; x += 0.3) for (let y = -reach; y <= reach + 1e-6; y += 0.3) offsets.push([x, y]);
  offsets.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
  for (const [x, y] of offsets) if (b.free(lv, rectAt(u + x, w + y, du, dw), clearance)) return [u + x, w + y];
  return undefined;
}

/** Sofa, two armchairs, a coffee table, rug and a floor lamp, near the given spot. */
function loungeGroup(b: Builder, lv: Level, u0: number, w0: number, alongU: boolean, fabric: Tone): boolean {
  const spot = nearestFree(b, lv, u0, w0, alongU ? 3.4 : 3.0, alongU ? 3.0 : 3.4, 1.0);
  if (!spot) return false;
  const [u, w] = spot;
  const foot = alongU ? rectAt(u, w, 3.4, 3.0) : rectAt(u, w, 3.0, 3.4);
  b.taken[lv].push(foot);
  const { detail, solid, glow } = b.L[lv];
  const y = b.base(lv);
  b.box(detail, [foot.u[0] + 0.2, foot.u[1] - 0.2], [foot.w[0] + 0.2, foot.w[1] - 0.2], y, 0.01, tone("rust", 0.65));
  b.box(detail, [foot.u[0] + 0.35, foot.u[1] - 0.35], [foot.w[0] + 0.35, foot.w[1] - 0.35], y + 0.01, 0.002, tone("rust", 0.85));
  if (alongU) {
    sofa(b, lv, u, w - 1.0, 2.2, [0, 1], tone(fabric));
    sofa(b, lv, u - 0.75, w + 1.05, 0.85, [0, -1], tone("slate"));
    sofa(b, lv, u + 0.75, w + 1.05, 0.85, [0, -1], tone("slate"));
  } else {
    sofa(b, lv, u - 1.0, w, 2.2, [1, 0], tone(fabric));
    sofa(b, lv, u + 1.05, w - 0.75, 0.85, [-1, 0], tone("slate"));
    sofa(b, lv, u + 1.05, w + 0.75, 0.85, [-1, 0], tone("slate"));
  }
  b.at(solid, u, w, alongU ? 1.1 : 0.6, alongU ? 0.6 : 1.1, y, 0.42, tone("walnut"));
  b.at(detail, u + 0.2, w + 0.1, 0.25, 0.18, y + 0.42, 0.03, tone("boxBlue"));
  const lu = alongU ? u + 1.45 : u - 1.25, lw = alongU ? w - 1.2 : w + 1.45;
  b.cyl(detail, lu, lw, y, 0.15, 0.03, 8, tone("iron"));
  b.cyl(detail, lu, lw, y, 0.015, 1.45, 4, tone("iron"));
  b.cyl(glow, lu, lw, y + 1.35, 0.17, 0.25, 10, glowColor("candle"));
  return true;
}

/** Round cafe table with chairs around it, near the given spot. */
function cafeTable(b: Builder, lv: Level, u0: number, w0: number, chairs = 3): boolean {
  const spot = nearestFree(b, lv, u0, w0, 1.9, 1.9, 0.9, 1.5);
  if (!spot) return false;
  const [u, w] = spot;
  const foot = rectAt(u, w, 1.9, 1.9);
  b.taken[lv].push(foot);
  const { solid, detail } = b.L[lv];
  const y = b.base(lv);
  b.cyl(solid, u, w, y, 0.06, 0.72, 6, tone("iron"));
  b.cyl(solid, u, w, y + 0.72, 0.42, 0.04, 14, tone("maple"));
  b.cyl(detail, u, w, y, 0.25, 0.03, 10, tone("iron"));
  for (let i = 0; i < chairs; i++) {
    const a = (i / chairs) * Math.PI * 2 + 0.3;
    chair(b, detail, u + Math.cos(a) * 0.72, w + Math.sin(a) * 0.72, a + Math.PI, y, undefined, i === 0); // room for one laptop on a small round top
  }
  return true;
}

function buildDining(b: Builder): void {
  const f = b.plan.features;
  const west = b.zone("hallWestVoid"), westUnder = b.zone("hallWest"), east = b.zone("hallEastVoid"), lobby = b.zone("lobby");
  diningRows(b, 0, { u: [f.hallA.u[0] + 0.3, west.u[1] + 0.6], w: [f.hallA.w[0] + 0.3, f.hallA.w[1] - 0.3] }, "u");
  diningRows(b, 0, { u: [f.hearthWest.u[1] + 1.4, westUnder.u[1] - 0.3], w: [f.hallA.w[0] + 0.3, f.hallA.w[1] - 0.3] }, "w");
  diningRows(b, 0, { u: [f.hearthEast.u[1] + 1.4, f.hallB.u[1] - 0.3], w: [f.hallB.w[0] + 0.3, f.hallB.w[1] - 0.3] }, "u");
  diningRows(b, 0, { u: [lobby.u[0] + 5.2, f.stairLower.u[0] - 1.2], w: [f.officeGlass.w[1] + 0.6, lobby.w[1] - 4.0] }, "u");
  for (const [u, w] of [[150.6, -57.2], [153.4, -57.2], [150.6, -64.6], [153.6, -60.5], [156.6, -60.8]] as const) cafeTable(b, 0, u, w, 4);
  const plants: P2[] = [[east.u[0] + 0.6, east.w[1] - 0.6], [west.u[0] + 0.6, west.w[0] + 0.6], [lobby.u[1] - 4.2, lobby.w[1] - 0.6], [f.stairLower.u[0] - 0.6, f.stairLower.w[1] + 0.8]];
  for (const [u, w] of plants) if (b.free(0, rectAt(u, w, 0.6, 0.6), 0.4)) plant(b, 0, u, w);
}

/** The Kitchen: a curved buffet counter on the orange line, the cook line behind it, and the navy soffit above. */
function buildServery(b: Builder): void {
  const { solid, detail, glass, glow } = b.L[0];
  const sv = b.plan.servery;
  const z = b.zone("servery");
  const ceil = z.height;
  const f = b.plan.features;

  // Dark porcelain with grout lines, and a white acoustic grid with long light strips.
  for (const t of b.plan.levels[0].floors.filter((q) => q.zone === "servery")) {
    for (let u = Math.ceil(t.u[0] / 1.2) * 1.2; u < t.u[1]; u += 1.2) b.box(detail, [u - 0.006, u + 0.006], t.w, 0, 0.003, tone("grout"));
    for (let w = Math.ceil(t.w[0] / 0.6) * 0.6; w < t.w[1]; w += 0.6) b.box(detail, t.u, [w - 0.006, w + 0.006], 0, 0.003, tone("grout"));
  }
  for (let u = Math.ceil(z.u[0] / 0.6) * 0.6; u < z.u[1]; u += 0.6) b.box(detail, [u - 0.012, u + 0.012], z.w, ceil - 0.01, 0.01, tone("ceilingGrid"));
  for (let w = Math.ceil(z.w[0] / 0.6) * 0.6; w < z.w[1]; w += 0.6) b.box(detail, z.u, [w - 0.012, w + 0.012], ceil - 0.01, 0.01, tone("ceilingGrid"));
  for (let w = z.w[0] + 1.8; w < z.w[1] - 1; w += 2.4) b.box(glow, [z.u[0] + 0.8, z.u[1] - 0.8], [w - 0.06, w + 0.06], ceil - 0.03, 0.02, glowColor("strip"));

  const C = sv.center, R = sv.radius, N = K.counterSegments, H = K.counterHeight;
  const pt = (r: number, a: number): P2 => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
  const ring = (r0: number, r1: number, a0: number, a1: number): P2[] => [pt(r0, a0), pt(r1, a0), pt(r1, a1), pt(r0, a1)];
  const front = R - K.counterDepth / 2, back = R + K.counterDepth / 2;
  const foods: Tone[] = ["foodA", "foodB", "foodC", "foodD", "produceRed", "foodA", "produceGreen"];
  const glassColor = [...CONFIG.ebiInterior.glassDiffuse, 1];
  for (let i = 0; i < N; i++) {
    const a0 = sv.from + ((sv.to - sv.from) * i) / N, a1 = sv.from + ((sv.to - sv.from) * (i + 1)) / N, am = (a0 + a1) / 2;
    b.prism(solid, ring(front + 0.06, back, a0, a1), 0, 0.12, tone("steel"));
    b.prism(solid, ring(front, back, a0, a1), 0.12, H - 0.05, tone(i % 3 === 1 ? "orangeWood" : "maple"));
    b.prism(detail, ring(front - 0.01, front, a0 + 0.002, a1 - 0.002), 0.45, 0.47, tone("walnut"));
    b.prism(solid, ring(front - 0.06, back + 0.03, a0, a1), H - 0.05, H, tone("cobalt"));
    for (let k = 0; k < 5; k++) {
      const fa = a0 + (a1 - a0) * ((k * 0.37 + 0.1) % 1), fr = front + 0.05 + ((k * 0.29) % 1) * (K.counterDepth - 0.1);
      const [fu, fw] = pt(fr, fa);
      b.prism(detail, turned(fu, fw, fa, 0.02, 0.02), H, H + 0.002, tone("plaster"));
    }
    for (let j = 0; j < 3; j++) {
      const p0 = a0 + ((a1 - a0) * (j + 0.08)) / 3, p1 = a0 + ((a1 - a0) * (j + 0.92)) / 3;
      b.prism(detail, ring(R - 0.24, R + 0.2, p0, p1), H, H + 0.06, tone("steel", 1.1));
      b.prism(detail, ring(R - 0.21, R + 0.17, p0, p1), H + 0.06, H + 0.075, tone(foods[(i * 3 + j) % foods.length]!));
    }
    const [pu, pw] = pt(front + 0.04, a0);
    b.prism(solid, turned(pu, pw, a0, 0.04, 0.04), H, H + 0.55, tone("steel"));
    b.prism(glass, ring(front - 0.03, R - 0.02, a0, a1), H + 0.52, H + 0.55, glassColor);
    b.prism(glow, ring(front + 0.06, R - 0.1, a0, a1), H + 0.49, H + 0.515, glowColor("heatLamp"));
    b.prism(solid, ring(front - 0.36, front - 0.3, a0, a1), H - 0.12, H - 0.08, tone("steel"));
    const [ru, rw] = pt(front - 0.18, am);
    b.prism(detail, turned(ru, rw, am, 0.03, 0.3), H - 0.12, H - 0.09, tone("steel", 0.9));
    // Navy soffit band over the counter with a white light line, menu boards and track lights.
    b.prism(detail, ring(front - 0.45, back + 0.4, a0, a1), K.soffitFrom, ceil - 0.01, tone("navy"));
    b.prism(glow, ring(front - 0.45, front - 0.38, a0, a1), K.soffitFrom - 0.025, K.soffitFrom, glowColor("strip"));
    if (i % 2 === 0) b.prism(glow, ring(front - 0.48, front - 0.46, a0 + 0.003, a1 - 0.003), K.soffitFrom + 0.12, K.soffitFrom + 0.6, glowColor("menu"));
    const [cu, cw] = pt(front - 0.05, am);
    b.cyl(detail, cu, cw, K.soffitFrom - 0.18, 0.05, 0.18, 6, tone("black"));
  }
  b.prism(solid, ring(front, back, sv.to, sv.to + 0.004), 0, H, tone("maple", 0.9));
  b.prism(solid, ring(front, back, sv.from - 0.004, sv.from), 0, H, tone("maple", 0.9));

  // Blue-green glass mosaic column at the west end of the line.
  const [mu, mw] = pt(front - 1.0, sv.from + 0.005);
  b.cyl(solid, mu, mw, 0, 0.34, ceil, 14, tone("mosaic"));
  for (let k = 0; k < 40; k++) {
    const a = k * 2.4, y = 0.2 + ((k * 0.61) % 1) * (ceil - 0.4);
    b.at(detail, mu + Math.cos(a) * 0.345, mw + Math.sin(a) * 0.345, 0.07, 0.07, y, 0.07, tone("mosaic", k % 2 ? 1.45 : 0.7));
  }

  // Cook line behind the counter: steel counters, subway tile, hoods, a pizza oven and kettles.
  const kl = f.kitchenLine;
  const backWalls = b.plan.levels[0].walls.filter((q) => q.w[1] <= kl.w[0] + 0.1 && q.w[1] > kl.w[0] - 0.6 && q.u[0] < kl.u[1] && q.u[1] > kl.u[0] && len(q.u) > 0.5);
  const wallFace = Math.max(kl.w[0] - 0.2, ...backWalls.map((q) => q.w[1]));
  const doorSpans = b.plan.levels[0].closedDoors.filter((d) => d.w[1] > wallFace - 0.5 && d.w[0] < wallFace + 0.5).map((d): Span => [d.u[0] - 0.2, d.u[1] + 0.2]);
  const runs = freeRuns(kl.u[0] + 0.2, kl.u[1], doorSpans, 0.8);
  for (const run of runs) {
    b.box(solid, run, [wallFace + 0.02, wallFace + 0.72], 0, 0.88, tone("steel", 0.92));
    b.box(solid, run, [wallFace + 0.02, wallFace + 0.75], 0.88, 0.05, tone("steel", 1.08));
    for (let u = run[0] + 0.6; u < run[1] - 0.3; u += 0.6) b.box(detail, [u - 0.005, u + 0.005], [wallFace + 0.72, wallFace + 0.725], 0.1, 0.7, tone("iron", 2));
    b.box(detail, run, [wallFace, wallFace + 0.015], 0.93, 1.45, tone("subway"));
    for (let y = 1.08; y < 2.38; y += 0.15) b.box(detail, run, [wallFace + 0.015, wallFace + 0.02], y, 0.008, tone("ceilingGrid", 0.9));
    b.box(solid, run, [wallFace, wallFace + 1.15], 2.2, 0.55, tone("steel"));
    b.box(detail, run, [wallFace + 1.1, wallFace + 1.16], 2.12, 0.12, tone("steel", 0.85));
    b.box(glow, [run[0] + 0.2, run[1] - 0.2], [wallFace + 0.5, wallFace + 0.7], 2.18, 0.02, glowColor("strip"));
    for (let u = run[0] + 0.5; u < run[1] - 0.4; u += 1.3) {
      b.box(detail, [u - 0.35, u + 0.35], [wallFace + 0.1, wallFace + 0.6], 0.93, 0.03, tone("black"));
      b.cyl(detail, u + 0.5, wallFace + 0.4, 0.93, 0.14, 0.22, 10, tone("steel", 1.15));
    }
  }
  const ovenU = (runs[0]?.[0] ?? kl.u[0]) + 1.2;
  const ovenW = wallFace + 1.55;
  b.at(solid, ovenU, ovenW, 1.5, 1.1, 0, 0.95, tone("rust", 0.8));
  b.cyl(solid, ovenU, ovenW, 0.95, 0.7, 0.55, 14, tone("rust", 0.75));
  b.cyl(detail, ovenU, ovenW, 1.5, 0.25, 0.7, 10, tone("steel", 0.6));
  b.at(glow, ovenU, ovenW + 0.56, 0.5, 0.04, 0.6, 0.3, glowColor("oven"));
  for (const du of [3.2, 4.1]) {
    b.cyl(solid, ovenU + du, ovenW - 0.1, 0, 0.38, 0.95, 12, tone("steel", 1.05));
    b.cyl(detail, ovenU + du, ovenW - 0.1, 0.95, 0.4, 0.04, 12, tone("steel", 0.9));
  }
  const prepU: Span = [lerp(kl.u, 0.45), lerp(kl.u, 0.75)], prepW: Span = [wallFace + 1.5, wallFace + 2.2];
  b.box(solid, prepU, prepW, 0, 0.9, tone("steel", 0.95));
  b.box(detail, prepU, prepW, 0.9, 0.04, tone("steel", 1.1));
  for (const u of [lerp(prepU, 0.25), lerp(prepU, 0.7)]) b.at(detail, u, mid(prepW), 0.5, 0.35, 0.94, 0.08, tone("foodD"));
}

/** Little market: glass-door coolers, gondola shelving with navy caps, angled produce crates, checkout and a glowing sign column. */
function buildMarket(b: Builder): void {
  const { solid, detail, glow } = b.L[0];
  const mk = b.plan.features.market;
  const walls = b.plan.levels[0].walls;
  const products: Tone[] = ["boxRed", "boxBlue", "boxWhite", "produceYellow", "boxGreen", "boxPurple", "produceOrange", "foodC", "boxWhite"];

  // Coolers along the south wall, facing into the market.
  const southWalls = walls.filter((q) => q.u[0] < mk.u[1] - 1 && q.u[1] > mk.u[1] - 4 && q.w[0] > mk.w[1] - 0.6 && q.w[0] < mk.w[1] + 1.2);
  const south = Math.min(mk.w[1] + 0.6, ...southWalls.map((q) => q.w[0]));
  const coolU: Span = [mk.u[1] - 6.4, mk.u[1] + 0.02];
  const face = south - 0.85;
  b.box(solid, coolU, [face, south], 0, 2.3, tone("cooler"));
  const doors = Math.round(len(coolU) / 0.76);
  for (let i = 0; i < doors; i++) {
    const d: Span = [lerp(coolU, i / doors), lerp(coolU, (i + 1) / doors)];
    for (let k = 0; k < 5; k++) {
      const y = 0.25 + k * 0.36;
      b.box(detail, d, [face - 0.05, face], y - 0.02, 0.02, tone("steel"));
      for (let j = 0; j < 4; j++) {
        const pu: Span = [lerp(d, (j + 0.1) / 4), lerp(d, (j + 0.9) / 4)];
        b.box(detail, pu, [face - 0.045, face], y, 0.16 + ((i + j + k) % 3) * 0.04, tone(products[(i * 7 + j * 3 + k) % products.length]!));
      }
    }
    b.box(detail, [d[0], d[0] + 0.05], [face - 0.08, face - 0.05], 0.1, 1.95, tone("black"));
    b.box(detail, [d[1] - 0.16, d[1] - 0.13], [face - 0.12, face - 0.08], 0.9, 0.55, tone("steel", 1.1));
  }
  b.box(detail, coolU, [face - 0.08, face - 0.05], 0.05, 0.08, tone("black"));
  b.box(detail, coolU, [face - 0.08, face - 0.05], 2.03, 0.04, tone("black"));
  b.box(glow, coolU, [face - 0.07, face - 0.05], 2.07, 0.2, glowColor("cooler"));

  // Two gondolas with navy caps and rounded ends.
  const gU: Span = [mk.u[0] + 2.9, mk.u[0] + 7.1];
  for (const wc of [lerp(mk.w, 0.33), lerp(mk.w, 0.6)]) {
    const gw: Span = [wc - 0.55, wc + 0.55];
    b.box(solid, gU, gw, 0, 0.15, tone("navy"));
    b.box(solid, gU, [wc - 0.05, wc + 0.05], 0.15, 1.5, tone("steel", 0.95));
    for (let k = 0; k < 5; k++) {
      const y = 0.15 + k * 0.3;
      for (const side of [-1, 1]) {
        const sw: Span = side < 0 ? [gw[0], wc - 0.05] : [wc + 0.05, gw[1]];
        b.box(detail, gU, sw, y, 0.025, tone("steel", 1.05));
        for (let j = 0; j < 8; j++) {
          const pu: Span = [lerp(gU, (j + 0.06) / 8), lerp(gU, (j + 0.94) / 8)];
          const pw: Span = side < 0 ? [gw[0] + 0.05, wc - 0.1] : [wc + 0.1, gw[1] - 0.05];
          b.box(detail, pu, pw, y + 0.025, 0.14 + ((j * 5 + k * 3) % 4) * 0.03, tone(products[(j * 2 + k + (side > 0 ? 4 : 0)) % products.length]!));
        }
      }
    }
    b.box(solid, gU, gw, 1.65, 0.1, tone("navy"));
    for (const u of gU) b.cyl(detail, u, wc, 1.65, 0.55, 0.1, 12, tone("navy"));
    for (const u of gU) b.cyl(detail, u, wc, 0, 0.5, 0.15, 12, tone("navy"));
  }

  // Angled wooden produce crates, three tiers rising toward the back.
  const cu0 = mk.u[0] + 0.8;
  const cW: Span = [lerp(mk.w, 0.25), lerp(mk.w, 0.7)];
  const produce: Tone[] = ["produceRed", "produceGreen", "produceYellow", "produceOrange", "produceGreen", "produceRed"];
  b.box(solid, [cu0 - 0.1, cu0 + 1.35], cW, 0, 0.25, tone("walnut"));
  const crates = Math.floor(len(cW) / 0.6);
  for (let t = 0; t < 3; t++) {
    const u0 = cu0 + (2 - t) * 0.42, lo = 0.25 + t * 0.22;
    for (let i = 0; i < crates; i++) {
      const w: Span = [lerp(cW, i / crates) + 0.02, lerp(cW, (i + 1) / crates) - 0.02];
      b.box(detail, [u0, u0 + 0.4], w, lo, 0.2, tone("crate"));
      b.poly(detail, [[u0 + 0.38, w[0] + 0.03, lo + 0.18], [u0 + 0.38, w[1] - 0.03, lo + 0.18], [u0 + 0.03, w[1] - 0.03, lo + 0.32], [u0 + 0.03, w[0] + 0.03, lo + 0.32]], tone(produce[(i + t * 2) % produce.length]!));
    }
  }

  // Checkout with a wood front, register and card screen, beside the entrance from the lobby.
  const ckU: Span = [mk.u[0] + 1.0, mk.u[0] + 3.0], ckW: Span = [mk.w[1] - 1.25, mk.w[1] - 0.6];
  b.box(solid, ckU, ckW, 0, 0.95, tone("orangeWood", 0.95));
  b.box(solid, [ckU[0] - 0.03, ckU[1] + 0.03], [ckW[0] - 0.05, ckW[1] + 0.03], 0.95, 0.04, tone("cobalt"));
  for (let u = ckU[0] + 0.1; u < ckU[1]; u += 0.1) b.box(detail, [u - 0.012, u + 0.012], [ckW[1], ckW[1] + 0.01], 0.1, 0.8, tone("maple", 1.05));
  b.at(detail, lerp(ckU, 0.35), mid(ckW), 0.4, 0.35, 0.99, 0.12, tone("black"));
  b.at(glow, lerp(ckU, 0.35), mid(ckW) - 0.12, 0.34, 0.03, 1.11, 0.24, glowColor("screen"));
  b.at(detail, lerp(ckU, 0.75), mid(ckW) + 0.12, 0.1, 0.06, 0.99, 0.12, tone("black"));

  // Mosaic pillar with a glowing blue-violet vertical sign.
  const su = mk.u[0] + 0.45, sw = mk.w[1] - 2.2;
  b.cyl(solid, su, sw, 0, 0.32, b.zone("servery").height, 12, tone("mosaic", 0.9));
  b.at(glow, su + 0.33, sw, 0.08, 0.45, 0.9, 1.9, glowColor("sign"));
  b.at(detail, su + 0.31, sw, 0.04, 0.55, 0.8, 2.1, tone("navy"));
  for (let k = 0; k < 6; k++) b.at(detail, su + 0.38, sw, 0.02, 0.3, 1.1 + k * 0.28, 0.06, tone("plaster"));
}

/** Meeting room C210 from the photo: maple table rows facing a screen, mustard wall with wood panels, coffered ACT ceiling. */
function buildC210(b: Builder): void {
  const { solid, detail, glass, glow } = b.L[1];
  const y = b.base(1);
  const R = b.plan.features.c210Room;
  const z = b.zone("c210");
  const ceil = y + z.height;
  const wm = mid(R.w);

  // Beige patterned carpet: a plaid of brown bands.
  for (let u = R.u[0] + 0.45; u < R.u[1]; u += 0.9) {
    b.box(detail, [u - 0.035, u + 0.035], R.w, y, 0.003, tone("carpetFleck"));
    b.box(detail, [u + 0.2, u + 0.215], R.w, y, 0.003, tone("carpetFleck", 1.12));
  }
  for (let w = R.w[0] + 0.45; w < R.w[1]; w += 0.9) {
    b.box(detail, R.u, [w - 0.035, w + 0.035], y, 0.004, tone("carpetFleck"));
    b.box(detail, R.u, [w + 0.2, w + 0.215], y, 0.004, tone("carpetFleck", 1.12));
  }

  // Acoustic tile ring around a raised plaster coffer.
  const inner: KissamRect = { u: [R.u[0] + K.cofferInset, R.u[1] - K.cofferInset], w: [R.w[0] + K.cofferInset, R.w[1] - K.cofferInset] };
  const ringRects = subtractRect(grow(R, 0.3), [inner]);
  for (const q of ringRects) {
    b.box(solid, q.u, q.w, ceil, K.ceilingThickness, tone("ceilingTile"));
    for (let u = Math.ceil(q.u[0] / 0.6) * 0.6; u < q.u[1]; u += 0.6) b.box(detail, [u - 0.012, u + 0.012], q.w, ceil - 0.01, 0.01, tone("ceilingGrid"));
    for (let w = Math.ceil(q.w[0] / 0.6) * 0.6; w < q.w[1]; w += 0.6) b.box(detail, q.u, [w - 0.012, w + 0.012], ceil - 0.01, 0.01, tone("ceilingGrid"));
  }
  const top = ceil + K.cofferRise;
  b.box(solid, inner.u, inner.w, top, K.ceilingThickness, tone("plaster"));
  for (const u of inner.u) b.box(solid, [u - 0.03, u + 0.03], inner.w, ceil, K.cofferRise, tone("plaster", 0.96));
  for (const w of inner.w) b.box(solid, inner.u, [w - 0.03, w + 0.03], ceil, K.cofferRise, tone("plaster", 0.96));
  // Recessed downlights in the ring, suspended linear pendants in the coffer, a projector in the middle.
  for (let u = R.u[0] + 1.0; u < R.u[1] - 0.5; u += 1.8) for (const w of [R.w[0] + 1.1, R.w[1] - 1.1]) b.cyl(glow, u, w, ceil - 0.015, 0.09, 0.015, 10, glowColor("panel"));
  for (let w = R.w[0] + 1.0; w < R.w[1] - 0.5; w += 1.8) for (const u of [R.u[0] + 1.1, R.u[1] - 1.1]) b.cyl(glow, u, w, ceil - 0.015, 0.09, 0.015, 10, glowColor("panel"));
  const hang = top - K.pendantDrop;
  for (const t of [0.3, 0.7]) {
    const w = lerp(inner.w, t);
    const pu: Span = [inner.u[0] + 0.5, inner.u[1] - 0.5];
    b.box(detail, pu, [w - 0.06, w + 0.06], hang, 0.07, tone("steel", 0.9));
    b.box(glow, [pu[0] + 0.05, pu[1] - 0.05], [w - 0.045, w + 0.045], hang - 0.01, 0.012, glowColor("strip"));
    for (const u of [pu[0] + 0.3, pu[1] - 0.3]) b.box(detail, [u - 0.005, u + 0.005], [w - 0.005, w + 0.005], hang + 0.07, top - hang - 0.07, tone("iron"));
  }
  const pjU = lerp(inner.u, 0.45);
  b.at(detail, pjU, wm, 0.03, 0.03, top - 0.45, 0.45, tone("iron"));
  b.at(detail, pjU, wm, 0.42, 0.36, top - 0.6, 0.16, tone("plaster", 0.9));
  b.at(glow, pjU - 0.22, wm + 0.08, 0.02, 0.08, top - 0.55, 0.07, glowColor("screen"));

  // Screen on the west wall, chair rail all round, mustard east wall with tall wood panels.
  b.box(detail, [R.u[0], R.u[0] + 0.03], [wm - 1.8, wm + 1.8], y + 0.95, 1.85, tone("whiteboard"));
  b.box(detail, [R.u[0], R.u[0] + 0.1], [wm - 1.95, wm + 1.95], y + 2.8, 0.12, tone("black"));
  b.box(detail, [R.u[0], R.u[0] + 0.035], [wm - 1.8, wm + 1.8], y + 0.95, 0.06, tone("black"));
  for (const face of ["u0", "u1", "w0", "w1"] as const) b.faceStrip(1, detail, R, face, y + K.chairRail - 0.04, 0.08, 0.035, tone("maple"));
  b.faceStrip(1, detail, R, "u1", y + K.chairRail + 0.04, z.height - K.chairRail - 0.04, 0.02, tone("mustard"));
  b.faceStrip(1, detail, R, "u1", y + K.baseboard, K.chairRail - 0.04 - K.baseboard, 0.02, tone("mustard", 0.85));
  const opens = b.openingsOn(1, R, "u1");
  for (let w = R.w[0] + 0.5; w + 0.5 < R.w[1]; w += 0.62) {
    const pw: Span = [w, w + 0.5];
    if (Math.floor((w - R.w[0]) / 0.62) % 5 === 4) continue;
    if (opens.some((o) => o[0] < pw[1] + 0.3 && o[1] > pw[0] - 0.3)) continue;
    b.box(detail, [R.u[1] - 0.05, R.u[1] - 0.02], pw, y + 0.2, 2.75, tone("maple", 1.02));
    b.box(detail, [R.u[1] - 0.055, R.u[1] - 0.05], [pw[0] + 0.24, pw[0] + 0.26], y + 0.2, 2.75, tone("mapleDark"));
  }
  // Glass sidelights beside the doors.
  for (const d of b.plan.levels[1].openDoors.filter((q) => q.u[0] < R.u[1] + 0.3 && q.u[1] > R.u[1] - 0.3 && q.w[0] > R.w[0] - 0.5 && q.w[1] < R.w[1] + 0.5)) {
    const sw: Span = d.w[0] - 0.5 > R.w[0] ? [d.w[0] - 0.45, d.w[0] - 0.12] : [d.w[1] + 0.12, d.w[1] + 0.45];
    b.box(glass, [R.u[1] - 0.04, R.u[1] - 0.02], sw, y + 0.15, 2.15, [...CONFIG.ebiInterior.glassDiffuse, 1]);
    b.box(detail, [R.u[1] - 0.06, R.u[1] - 0.04], [sw[0] - 0.05, sw[1] + 0.05], y + 2.3, 0.06, tone("walnut"));
    for (const e of sw) b.box(detail, [R.u[1] - 0.06, R.u[1] - 0.04], [e - 0.03, e + 0.03], y + 0.1, 2.25, tone("walnut"));
  }

  // Rows of maple tables for two, facing the screen, with a center aisle.
  const rowsU: number[] = [];
  for (let u = R.u[0] + 2.5; u < R.u[1] - 1.7; u += 1.6) rowsU.push(u);
  for (const u of rowsU) {
    for (const block of [[R.w[0] + 0.7, wm - 0.65], [wm + 0.65, R.w[1] - 0.7]] as const) {
      const n = Math.floor((block[1] - block[0]) / 1.84);
      const start = block[0] + (block[1] - block[0] - n * 1.84) / 2;
      for (let i = 0; i < n; i++) {
        const w0 = start + i * 1.84;
        const r: KissamRect = { u: [u - 0.3, u + 0.3], w: [w0 + 0.02, w0 + 1.82] };
        table(b, 1, r, "maple");
        b.box(detail, [u + 0.26, u + 0.28], [r.w[0] + 0.1, r.w[1] - 0.1], y + 0.35, 0.35, tone("mapleDark"));
        for (const t of [0.27, 0.73]) chair(b, detail, u + 0.62, lerp(r.w, t), Math.PI, y);
        b.taken[1].push({ u: [u - 0.3, u + 0.9], w: r.w });
      }
    }
  }
  const front: KissamRect = { u: [R.u[0] + 0.9, R.u[0] + 1.6], w: [wm + 0.9, wm + 2.7] };
  table(b, 1, front, "maple");
  chair(b, detail, mid(front.u) - 0.6, mid(front.w), 0, y, undefined, false);
  b.at(detail, mid(front.u), mid(front.w) + 0.3, 0.3, 0.4, y + 0.76, 0.02, tone("black"));
  b.at(glow, mid(front.u) + 0.05, mid(front.w) + 0.3, 0.02, 0.36, y + 0.78, 0.22, glowColor("screen"));
  // A wall clock over the door wall.
  b.cyl(detail, R.u[1] - 0.06, wm, y + 2.95, 0.17, 0.04, 14, tone("plaster"));
}

/** Tiered classroom C216: curved rows stepping down toward the screen, desks with chairs, side and center aisles. */
function buildClassroom(b: Builder): void {
  const { solid, detail, glow } = b.L[1];
  const y = b.base(1);
  const cr = b.plan.classroom;
  const F = cr.front, rows = cr.rows, n = rows.length, half = K.tierDepth / 2;
  const R = b.plan.features.c216Room;
  const z = b.zone("c216");
  const bottom = y - K.pitDepth - 0.06;
  const pt = (r: number, a: number): P2 => [F[0] + Math.cos(a) * r, F[1] + Math.sin(a) * r];
  const ring = (r0: number, r1: number, a0: number, a1: number): P2[] => [pt(r0, a0), pt(r1, a0), pt(r1, a1), pt(r0, a1)];
  const step = 3 * RAD;

  const bands = [
    { r0: rows[n - 1]! + half, r1: 40, h: 0 },
    ...rows.map((r, k) => ({ r0: r - half, r1: r + half, h: -(n - k) * K.tierDrop })).reverse(),
    { r0: 0.05, r1: rows[0]! - half, h: -(n + 1) * K.tierDrop },
  ];
  bands.forEach((band, i) => {
    for (let a = Math.PI / 2; a < Math.PI * 1.5 - 1e-6; a += step) {
      const poly = clipTo(ring(band.r0, band.r1, a, a + step), b.room);
      if (poly.length >= 3) b.prism(solid, poly, bottom, y + band.h, tone("classCarpet", i % 2 ? 0.94 : 1.02));
      if (i < bands.length - 1) {
        const nose = clipTo(ring(band.r0, band.r0 + 0.05, a, a + step), b.room);
        if (nose.length >= 3) b.prism(detail, nose, y + band.h, y + band.h + 0.004, tone("slate", 1.5));
      }
    }
  });

  // Ceiling over the room, with downlights and two linear lights over the front.
  const roomPoly = clipTo(rectPoly(grow(R, 0.2)), classroomBounds(b.plan, -0.2));
  b.prism(solid, roomPoly, y + z.height, y + z.height + K.ceilingThickness, tone("ceilingTile"));
  for (let u = R.u[0] + 1.5; u < R.u[1] - 0.5; u += 2.0) {
    for (let w = R.w[0] + 1.2; w < R.w[1] - 0.5; w += 2.0) if (insideBounds(b.room, [u, w])) b.cyl(glow, u, w, y + z.height - 0.015, 0.09, 0.015, 10, glowColor("panel"));
  }
  for (const w of [lerp(R.w, 0.3), lerp(R.w, 0.7)]) b.box(glow, [R.u[1] - 3.0, R.u[1] - 1.2], [w - 0.06, w + 0.06], y + z.height - 0.02, 0.02, glowColor("strip"));

  // Desks: chord segments along each row, with modesty panels and two chairs each.
  const aisle = classroomBounds(b.plan, 1.0);
  for (let k = 0; k < n; k++) {
    const r = rows[k]!, h = y - (n - k) * K.tierDrop;
    const d0 = r - half + 0.1, d1 = d0 + 0.45;
    const da = 1.6 / r;
    for (let a = Math.PI / 2 + da / 2; a < Math.PI * 1.5; a += da) {
      if (Math.abs(a - Math.PI) < 0.65 / r + da / 2) continue;
      const a0 = a - da / 2 + 0.02 / r, a1 = a + da / 2 - 0.02 / r;
      const top = ring(d0, d1, a0, a1);
      const seat = ring(d1, r + half - 0.1, a0, a1);
      if (![...top, ...seat].every((p) => insideBounds(aisle, p))) continue;
      b.prism(solid, top, h + 0.72, h + 0.75, tone("maple"));
      b.prism(detail, ring(d0, d0 + 0.03, a0, a1), h + 0.3, h + 0.72, tone("mapleDark"));
      for (const e of [a0 + 0.04 / r, a1 - 0.04 / r]) b.prism(detail, ring(d0, d1 - 0.05, e - 0.02 / r, e + 0.02 / r), h, h + 0.72, tone("iron"));
      for (const t of [0.27, 0.73]) {
        const ca = a0 + (a1 - a0) * t;
        const [cu, cw] = pt(r + 0.22, ca);
        chair(b, detail, cu, cw, ca + Math.PI, h, tone("slate", 0.9), false);
      }
    }
  }

  // Front: screen and whiteboards on the east wall, a lectern and a demo table on the stage.
  const stage = y - (n + 1) * K.tierDrop;
  const sc = b.plan.features.screen;
  b.box(glow, [R.u[1] - 0.04, R.u[1] - 0.01], sc.w, stage + 1.15, 1.95, glowColor("screen"));
  b.box(detail, [R.u[1] - 0.05, R.u[1]], [sc.w[0] - 0.08, sc.w[1] + 0.08], stage + 3.12, 0.12, tone("black"));
  for (const wb of [[R.w[0] + 0.6, sc.w[0] - 0.4], [sc.w[1] + 0.4, R.w[1] - 0.6]] as const) {
    if (wb[1] - wb[0] < 0.8) continue;
    b.box(detail, [R.u[1] - 0.03, R.u[1]], wb, stage + 0.95, 1.25, tone("whiteboard"));
    b.box(detail, [R.u[1] - 0.09, R.u[1]], wb, stage + 0.9, 0.04, tone("steel"));
  }
  const lu = R.u[1] - 1.3, lw = sc.w[1] + 0.9;
  b.at(solid, lu, lw, 0.6, 0.55, stage, 1.05, tone("walnut"));
  b.at(detail, lu, lw, 0.66, 0.6, stage + 1.05, 0.04, tone("maple"));
  b.at(detail, lu - 0.1, lw, 0.03, 0.36, stage + 1.09, 0.25, tone("black"));
  table(b, 1, { u: [R.u[1] - 1.6, R.u[1] - 0.9], w: [sc.w[0] - 0.4, sc.w[0] + 1.6] }, "maple");
  // Fabric acoustic panels along the side walls.
  for (const face of ["w0", "w1"] as const) {
    const line = face === "w0" ? R.w[0] : R.w[1], dir = face === "w0" ? 1 : -1;
    for (let u = R.u[0] + 2.5; u < R.u[1] - 1.0; u += 1.6) {
      if (!insideBounds(b.room, [u, line + dir * 0.5])) continue;
      const fl = y + tierHeight(b.plan, Math.hypot(u - F[0], line - F[1]));
      b.box(detail, [u - 0.6, u + 0.6], [line, line + dir * 0.05], fl + 1.1, 1.6, tone("fabricPanel", 1 + ((u * 7) % 3) * 0.06));
    }
  }
}

/** Upper floor lounges around the voids and the lobby: sofa groups, study tables, benches and plants. */
function buildLounges(b: Builder): void {
  const c211 = b.zone("c211"), c217 = b.zone("c217"), lobby2 = b.zone("lobby2");
  const groups: Array<[number, number, boolean, Tone]> = [
    [c211.u[1] - 2.2, c211.w[0] + 2.0, true, "teal"], [c211.u[1] - 2.2, c211.w[1] - 2.1, true, "rust"],
    [c217.u[0] + 2.6, c217.w[0] + 2.1, true, "teal"], [c217.u[0] + 2.6, c217.w[1] - 2.1, true, "rust"],
    [lobby2.u[0] + 2.0, lobby2.w[1] - 2.2, true, "slate"], [lobby2.u[1] - 2.4, lobby2.w[1] - 2.2, true, "teal"],
  ];
  for (const [u, w, along, fab] of groups) loungeGroup(b, 1, u, w, along, fab);
  const cafes: P2[] = [
    [c211.u[0] + 2.4, c211.w[0] + 1.4], [c211.u[0] + 4.2, c211.w[0] + 1.4], [c211.u[1] - 1.4, mid(c211.w)],
    [c217.u[0] + 1.3, mid(c217.w)], [c217.u[0] + 5.6, mid(c217.w)],
    [lobby2.u[0] + 1.6, mid(lobby2.w)], [lobby2.u[0] + 1.6, mid(lobby2.w) + 3.0], [lobby2.u[1] - 1.6, lobby2.w[1] - 5.0],
  ];
  for (const [u, w] of cafes) cafeTable(b, 1, u, w, 3);
  const plants: P2[] = [[c211.u[1] - 0.6, c211.w[0] + 0.6], [c217.u[0] + 0.6, c217.w[1] - 0.6], [lobby2.u[0] + 0.6, lobby2.w[1] - 0.6], [lobby2.u[1] - 0.6, lobby2.w[1] - 0.6]];
  for (const [u, w] of plants) if (b.free(1, rectAt(u, w, 0.6, 0.6), 0.5)) plant(b, 1, u, w);
  // Benches on level 1 along the west corridor's inner wall.
  const cor = b.zone("corridor");
  for (const w of [cor.w[0] + 6, cor.w[0] + 11]) {
    const r: KissamRect = { u: [cor.u[1] - 0.95, cor.u[1] - 0.45], w: [w - 1.0, w + 1.0] };
    if (!b.free(0, r, 0.8)) continue;
    const center = gridSeat(b.g, mid(r.u), w, 0, -1, 0, CONFIG.furniture.kissamBenchHeight, "bench");
    b.seats.push(...benchSeats(center, center.height));
    b.box(b.L[0].solid, r.u, r.w, 0.4, 0.06, tone("maple"));
    for (const e of r.w) b.box(b.L[0].detail, r.u, [e - 0.06, e + 0.06], 0, 0.4, tone("iron"));
  }
}

function builtRooms(plan: KissamInteriorPlan): Builder {
  const b = new Builder(plan);
  buildShell(b);
  buildHalls(b);
  buildStair(b);
  buildRails(b);
  buildServery(b);
  buildMarket(b);
  buildClassroom(b);
  buildC210(b);
  buildDining(b);
  buildLounges(b);
  return b;
}

/** Grid footprints of what the player collides with at body height on each level, and the furniture placed. */
export function kissamLayout(plan: KissamInteriorPlan = KISSAM_INTERIOR_PLAN): { blockers: [KissamRect[], KissamRect[]]; taken: [KissamRect[], KissamRect[]] } {
  const b = builtRooms(plan);
  return { blockers: b.blockers, taken: b.taken };
}

/** Pure builder for the Kissam Center level 1 and 2 interior, level 1 floor at height 0. */
export function buildKissamInterior(plan: KissamInteriorPlan = KISSAM_INTERIOR_PLAN): InteriorBuild {
  const b = builtRooms(plan);
  const g = plan.grid;
  const exits: BuildingEntrance[] = plan.portals.map((p) => {
    const [x, z] = gridPoint(g, p.at[0], p.at[1]);
    const [iu, iw] = inward(p);
    const [nx, nz] = gridPoint(g, iu, iw);
    return { building: K.buildingId, name: p.id === "southLawn" ? "Exit to Warren arch" : p.label, x, z, y: K.elevation, nx, nz, width: p.width, height: p.height };
  });

  const lightsOf = (lv: Level): InteriorLayer["lights"] => {
    const list: readonly LightSpec[] = K.lights[lv];
    return list.map((l) => {
      const z = b.zone(l.zone);
      const [x, zz] = gridPoint(g, lerp(z.u, l.fu), lerp(z.w, l.fw));
      return { x, y: K.elevation + b.base(z.level) + l.y, z: zz, range: l.range, intensity: l.intensity };
    });
  };

  // Arrive just inside whichever exterior door is closest to the one used outside.
  const spawn = (outside: BuildingEntrance) => {
    const [ou, ow] = toGrid(g, outside.x, outside.z);
    let best = plan.portals[0]!, bestD = Infinity;
    for (const p of plan.portals) {
      const d = Math.hypot(p.at[0] - ou, p.at[1] - ow);
      if (d < bestD) { best = p; bestD = d; }
    }
    const [x, z] = gridPoint(g, best.spawnU, best.spawnW);
    return { x, y: K.elevation, z, yaw: (g + best.spawnTurn) * RAD };
  };

  return { ...b.L[0], seats: b.seats, lights: lightsOf(0), exits, spawn,
    outsideFor(exit, doors) {
      const index = exits.indexOf(exit);
      if (plan.portals[index]?.id !== "southLawn") return;
      return doors.find(d => Math.hypot(d.x - exit.x, d.z - exit.z) < 4);
    },
    storeys: [{ id: "2", ...b.L[1], lights: lightsOf(1) }], isolateLights: true };
}
