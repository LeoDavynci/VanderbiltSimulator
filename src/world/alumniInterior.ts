import { gridSeat, tableSeat, type FurnitureSeat } from "../props/furnitureSeats";
import {
  ALUMNI_INTERIOR_PLAN,
  type AlumniDoor,
  type AlumniInteriorPlan,
  type AlumniPortal,
  type AlumniRect,
  type AlumniZone,
  type AlumniZoneId,
} from "../../shared/alumniInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, type MeshData } from "./buildingGeometry";
import { addBox, addCylinder } from "./buildingParts";
import { buildElevators, buildStairs, buildStoreys, holesAt, ramp, rectMinus, stairWell } from "./alumniFloors";
import { cafePrint, paintLocalJava } from "./localJavaPrint";
import { addBeam, uwAngledSpan, uwBox, type InteriorBuild, type RoomDoor } from "./interiorParts";

const A = CONFIG.alumniInterior;
const RAD = Math.PI / 180;
type Tone = keyof typeof A.tones;
type Glow = keyof typeof A.glow;
type Span = readonly [number, number];
type FinishZone = AlumniZoneId | "service";

interface Meshes { solid: MeshData; detail: MeshData; glass: MeshData; glow: MeshData; clear: MeshData }

const FINISH: Record<FinishZone, { base: Tone; baseH: number; upper: Tone }> = {
  lounge: { base: "oakPanel", baseH: A.loungePanelHeight, upper: "cream" },
  hallWest: { base: "oakTrim", baseH: A.hallWainscot, upper: "plaster" },
  hallEast: { base: "oakTrim", baseH: A.hallWainscot, upper: "plaster" },
  bistro: { base: "oakTrim", baseH: A.baseboard, upper: "plaster" },
  grad: { base: "oakTrim", baseH: A.baseboard, upper: "plaster" },
  service: { base: "plaster", baseH: 0, upper: "plaster" },
};

function tone(name: Tone, shade = 1): [number, number, number, number] {
  const c = A.tones[name];
  return [c[0] * shade, c[1] * shade, c[2] * shade, 1];
}

function glowColor(name: Glow): [number, number, number, number] {
  const c = A.glow[name];
  return [c[0], c[1], c[2], 1];
}

const mid = (s: Span): number => (s[0] + s[1]) * 0.5;
const len = (s: Span): number => s[1] - s[0];
const lerp = (s: Span, t: number): number => s[0] + (s[1] - s[0]) * t;

/** Clip the segment a-b (u, w points) to a rect. Returns undefined when nothing is left. */
export function clipSegment(a: Span, b: Span, r: AlumniRect): [Span, Span] | undefined {
  let t0 = 0, t1 = 1;
  const d = [b[0] - a[0], b[1] - a[1]];
  const lo = [r.u[0], r.w[0]], hi = [r.u[1], r.w[1]];
  for (let k = 0; k < 2; k++) {
    const p = [-d[k]!, d[k]!];
    const q = [a[k]! - lo[k]!, hi[k]! - a[k]!];
    for (let j = 0; j < 2; j++) {
      if (Math.abs(p[j]!) < 1e-9) {
        if (q[j]! < 0) return undefined;
        continue;
      }
      const t = q[j]! / p[j]!;
      if (p[j]! < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
    }
  }
  if (t1 - t0 < 1e-6) return undefined;
  return [[a[0] + d[0]! * t0, a[1] + d[1]! * t0], [a[0] + d[0]! * t1, a[1] + d[1]! * t1]];
}

/** Parts of [lo, hi] not covered by the blocked spans, each at least minLength long. */
export function freeRuns(lo: number, hi: number, blocked: readonly Span[], minLength = 0.3): Span[] {
  const sorted = [...blocked].sort((p, q) => p[0] - q[0]);
  const runs: Span[] = [];
  let at = lo;
  for (const [b0, b1] of sorted) {
    if (b1 <= at) continue;
    if (b0 > at) runs.push([at, Math.min(b0, hi)]);
    at = Math.max(at, b1);
    if (at >= hi) break;
  }
  if (at < hi) runs.push([at, hi]);
  return runs.filter((r) => r[1] - r[0] >= minLength);
}

function zoneAt(plan: AlumniInteriorPlan, r: AlumniRect): FinishZone {
  const u = mid(r.u), w = mid(r.w);
  const hit = plan.zones.find((z) => u > z.u[0] - 0.5 && u < z.u[1] + 0.5 && w > z.w[0] - 0.5 && w < z.w[1] + 0.5);
  return hit ? hit.id : "service";
}

class Builder {
  shutter?: InteriorBuild["shutter"];
  readonly print = emptyMesh();
  readonly seats: FurnitureSeat[] = [];
  readonly doors: RoomDoor[] = [];
  readonly m: Meshes = { solid: emptyMesh(), detail: emptyMesh(), glass: emptyMesh(), glow: emptyMesh(), clear: emptyMesh() };
  readonly g: number;
  /** Footprints of colliding geometry at body height, for walkability checks. */
  readonly blockers: AlumniRect[] = [];
  constructor(readonly plan: AlumniInteriorPlan) { this.g = plan.grid; }

  private block(m: MeshData, u: Span, w: Span, y0: number, h: number): void {
    if ((m === this.m.solid || m === this.m.glass) && y0 < CONFIG.student.height - 0.1 && y0 + h > CONFIG.student.stepHeight) this.blockers.push({ u, w });
  }

  box(m: MeshData, u: Span, w: Span, y0: number, h: number, c: readonly number[]): void {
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

  zone(id: AlumniZoneId): AlumniZone {
    const z = this.plan.zones.find((q) => q.id === id);
    if (!z) throw new Error(`Alumni interior zone ${id} missing`);
    return z;
  }

  /** Wall in two finish bands from the floor to the plan's wall height. */
  finishedWall(u: Span, w: Span, zone: FinishZone, from = 0): void {
    const f = FINISH[zone];
    const top = this.plan.wallHeight;
    if (f.baseH > from) this.box(this.m.solid, u, w, from, f.baseH - from, tone(f.base));
    const y = Math.max(from, f.baseH);
    if (top > y) this.box(this.m.solid, u, w, y, top - y, tone(f.upper));
  }

  /** Openings on a zone face, as spans along that face. */
  openingsOn(z: AlumniZone, face: "u0" | "u1" | "w0" | "w1"): Span[] {
    const p = this.plan;
    const rects: AlumniRect[] = [...p.windows, ...p.openDoors, ...p.closedDoors, ...p.portals, ...p.passes, ...p.bayFloors];
    if (z.id === "lounge") rects.push(p.features.loungeHearth);
    const line = face === "u0" ? z.u[0] : face === "u1" ? z.u[1] : face === "w0" ? z.w[0] : z.w[1];
    const alongU = face === "w0" || face === "w1";
    return rects
      .filter((r) => {
        const s = alongU ? r.w : r.u;
        return s[0] - 0.3 < line && s[1] + 0.3 > line;
      })
      .map((r): Span => (alongU ? [r.u[0] - 0.12, r.u[1] + 0.12] : [r.w[0] - 0.12, r.w[1] + 0.12]));
  }
}

function buildShell(b: Builder): void {
  const p = b.plan;
  const { solid, detail, glass, glow } = b.m;
  const pad = A.slabPad;
  const top = p.wallHeight;

  // A dark base slab under the whole floor so seams under the walls never show the void.
  const all = p.zones;
  const uLo = Math.min(...all.map((z) => z.u[0])) - 1, uHi = Math.max(...all.map((z) => z.u[1])) + 1;
  const wLo = Math.min(...all.map((z) => z.w[0])) - 1, wHi = Math.max(...all.map((z) => z.w[1])) + 1;
  const floorHoles = holesAt("1"), ceilingHoles = holesAt("2");
  const slab = (u: Span, w: Span, y: number, h: number, c: readonly number[], holes = floorHoles): void => {
    for (const r of rectMinus({ u, w }, holes)) b.box(solid, r.u, r.w, y, h, c);
  };
  slab([uLo, uHi], [wLo, wHi], -pad, pad - 0.01, tone("stoneBorder"));
  // And a lid under level 2, for the rooms with no ceiling of their own.
  slab([uLo, uHi], [wLo, wHi], A.levels["2"] - A.storeySlab - 0.03, 0.02, tone("plaster"), ceilingHoles);
  // Grass far below, in case anything ever slips outside the walls. The sky behind it is the backdrop colour.
  const far = A.groundReach;
  ramp(glow, { axis: "u" }, uLo - far, A.levels.B - 0.3, uHi + far, A.levels.B - 0.3, [wLo - far, wHi + far], tone("grass"));

  for (const z of p.zones) {
    slab(z.u, z.w, -pad, pad, tone(z.floor));
    const ceil = z.ceiling === "tile" ? tone("ceilingTile") : z.ceiling === "strapwork" ? tone("cream", 0.97) : tone("plaster");
    slab([z.u[0] - 0.2, z.u[1] + 0.2], [z.w[0] - 0.2, z.w[1] + 0.2], z.height, A.ceilingThickness, ceil, ceilingHoles);
  }
  const lounge = b.zone("lounge");
  for (const bay of p.bayFloors) {
    b.box(solid, bay.u, bay.w, -pad, pad, tone(lounge.floor));
    b.box(solid, bay.u, bay.w, lounge.height, A.ceilingThickness, tone("cream", 0.97));
  }

  const wells = A.stairs.filter((s) => "flight" in s).map(stairWell);
  for (const r of p.rooms) {
    slab(r.u, r.w, -pad, pad, tone("officeCarpet"));
    slab(r.u, r.w, A.levels["2"] - A.storeySlab - A.ceilingThickness - 0.01, A.ceilingThickness, tone("ceilingTile"), ceilingHoles);
  }

  // Each face takes the finish of the room it looks into, so no wainscot shows through on the other side.
  const facing = (u: number, w: number): FinishZone =>
    p.zones.find((z) => u > z.u[0] - 0.15 && u < z.u[1] + 0.15 && w > z.w[0] - 0.15 && w < z.w[1] + 0.15)?.id ?? "service";
  for (const wall of p.walls) {
    for (const r of rectMinus(wall, wells)) {
      if (len(r.u) < len(r.w)) {
        b.finishedWall([r.u[0], mid(r.u)], r.w, facing(r.u[0] - 0.25, mid(r.w)));
        b.finishedWall([mid(r.u), r.u[1]], r.w, facing(r.u[1] + 0.25, mid(r.w)));
      } else {
        b.finishedWall(r.u, [r.w[0], mid(r.w)], facing(mid(r.u), r.w[0] - 0.25));
        b.finishedWall(r.u, [mid(r.w), r.w[1]], facing(mid(r.u), r.w[1] + 0.25));
      }
    }
  }

  // Windows: sill and head in the wall finish, lit glass between, mullions and a transom bar.
  const glassColor = [...CONFIG.ebiInterior.glassDiffuse, 1];
  for (const win of p.windows) {
    const zone = zoneAt(p, win);
    const f = FINISH[zone];
    b.box(solid, win.u, win.w, 0, win.sill, tone(f.base === "oakPanel" ? "oakPanel" : "plaster"));
    b.box(solid, win.u, win.w, 0, 0.05, tone(f.base));
    b.box(solid, win.u, win.w, win.head, top - win.head, tone(f.upper));
    b.box(solid, win.u, win.w, win.sill - 0.05, 0.05, tone("limestone"));
    const alongU = len(win.u) >= len(win.w);
    const gu: Span = alongU ? win.u : [mid(win.u) - 0.03, mid(win.u) + 0.03];
    const gw: Span = alongU ? [mid(win.w) - 0.03, mid(win.w) + 0.03] : win.w;
    b.box(glass, gu, gw, win.sill, win.head - win.sill, glassColor);
    const bar = (at: number): Span => [at - 0.035, at + 0.035];
    for (let i = 1; i < A.windowMullions; i++) {
      const t = i / A.windowMullions;
      if (alongU) b.box(solid, bar(lerp(win.u, t)), [mid(win.w) - 0.06, mid(win.w) + 0.06], win.sill, win.head - win.sill, tone("limestone"));
      else b.box(solid, [mid(win.u) - 0.06, mid(win.u) + 0.06], bar(lerp(win.w, t)), win.sill, win.head - win.sill, tone("limestone"));
    }
    const transom = win.head - A.windowTransomFromHead;
    if (alongU) b.box(solid, win.u, [mid(win.w) - 0.06, mid(win.w) + 0.06], transom, 0.06, tone("limestone"));
    else b.box(solid, [mid(win.u) - 0.06, mid(win.u) + 0.06], win.w, transom, 0.06, tone("limestone"));
  }

  // Lounge bays: angled oriel walls with tall lit glass.
  for (const bw of p.bayWindows) {
    uwAngledSpan(solid, b.g, bw.a, bw.b, 0.3, 0, bw.sill, tone("oakPanel"));
    uwAngledSpan(solid, b.g, bw.a, bw.b, 0.3, bw.head, top - bw.head, tone("cream"));
    uwAngledSpan(glass, b.g, bw.a, bw.b, 0.08, bw.sill, bw.head - bw.sill, glassColor);
    for (const t of [0.25, 0.5, 0.75]) {
      const u = bw.a[0] + (bw.b[0] - bw.a[0]) * t, w = bw.a[1] + (bw.b[1] - bw.a[1]) * t;
      b.at(solid, u, w, 0.09, 0.09, bw.sill, bw.head - bw.sill, tone("limestone"));
    }
  }

  // Servery pass: steel counter body, granite top, wall above.
  for (const pass of p.passes) {
    if (len(pass.w) > len(pass.u)) {
      b.finishedWall(pass.u, pass.w, "bistro", pass.head);
      b.box(solid, pass.u, pass.w, 0, pass.sill, tone("plaster"));
      b.at(b.m.clear, mid(pass.u), mid(pass.w), 0.025, len(pass.w), pass.sill, pass.head - pass.sill, [0.25, 0.33, 0.42, 1]);
      for (const h of [pass.sill, pass.head]) b.at(detail, mid(pass.u), mid(pass.w), 0.145, len(pass.w) + 0.12, h - 0.04, 0.08, tone("oakTrim"));
      for (const w of pass.w) b.at(detail, mid(pass.u), w, 0.14, 0.08, pass.sill, pass.head - pass.sill, tone("oakTrim"));
      continue;
    }
    b.box(solid, pass.u, pass.w, 0, pass.sill - 0.05, tone("steel", 0.9));
    b.box(solid, pass.u, [pass.w[0] - 0.18, pass.w[1]], pass.sill - 0.05, 0.05, tone("plaster"));
    b.finishedWall(pass.u, pass.w, "bistro", pass.head);
  }

  // Open doorways: lintel, oak casing, stone threshold.
  for (const d of p.openDoors) {
    const zone = zoneAt(p, d);
    b.finishedWall(d.u, d.w, zone === "service" ? "hallWest" : zone, d.head);
    b.box(solid, d.u, d.w, 0, 0.012, tone("limestone"));
    casing(b, d, d.head);
  }

  // Sealed doors: wood, brushed steel or glass leaf in the middle of the wall.
  for (const d of p.closedDoors) {
    const zone = zoneAt(p, d);
    b.finishedWall(d.u, d.w, zone, d.head);
    if (d.label.startsWith("Elevator")) continue; // the elevator component draws these
    const thinU = len(d.u) < len(d.w);
    const leafU: Span = thinU ? [mid(d.u) - 0.035, mid(d.u) + 0.035] : d.u;
    const leafW: Span = thinU ? d.w : [mid(d.w) - 0.035, mid(d.w) + 0.035];
    if (d.kind === "glass") {
      b.box(glass, leafU, leafW, 0, d.head, glassColor);
      b.box(solid, leafU, leafW, 0, 0.12, tone("oakTrim"));
    } else {
      b.box(solid, leafU, leafW, 0, d.head, d.kind === "steel" ? tone("steel") : tone("oakPanel", 1.08));
    }
    casing(b, d, d.head);
    // Handles on both faces.
    const hu = thinU ? mid(d.u) : lerp(d.u, 0.82), hw = thinU ? lerp(d.w, 0.82) : mid(d.w);
    b.at(detail, hu, hw, thinU ? 0.16 : 0.04, thinU ? 0.04 : 0.16, 0.98, 0.04, tone("bronze"));
  }

  // Exterior doors: glazed oak leaves on the outer face, lintel, threshold and an exit sign.
  for (const portal of p.portals) {
    const zone = zoneAt(p, portal);
    b.finishedWall(portal.u, portal.w, zone === "service" ? "hallEast" : zone, portal.height);
    b.box(solid, portal.u, portal.w, 0, 0.012, tone("limestone"));
    const outer = portalOuter(portal);
    const leaves = portal.width > 1.6 ? 2 : 1;
    const along: Span = portal.axis === "u" ? portal.w : portal.u;
    b.box(glass, outer.u, outer.w, 0.1, portal.height - 0.2, glassColor);
    for (let i = 0; i <= leaves; i++) {
      const at = lerp(along, i / leaves);
      if (portal.axis === "u") b.box(solid, outer.u, [at - 0.05, at + 0.05], 0, portal.height, tone("oakTrim"));
      else b.box(solid, [at - 0.05, at + 0.05], outer.w, 0, portal.height, tone("oakTrim"));
    }
    if (portal.axis === "u") {
      b.box(solid, outer.u, along, 0, 0.1, tone("oakTrim"));
      b.box(solid, outer.u, along, portal.height - 0.12, 0.12, tone("oakTrim"));
    } else {
      b.box(solid, along, outer.w, 0, 0.1, tone("oakTrim"));
      b.box(solid, along, outer.w, portal.height - 0.12, 0.12, tone("oakTrim"));
    }
    const [nu, nw] = inward(portal);
    b.at(glow, portal.at[0] + nu * 0.08, portal.at[1] + nw * 0.08, portal.axis === "u" ? 0.06 : 0.4, portal.axis === "u" ? 0.4 : 0.06, portal.height + 0.18, 0.16, glowColor("exit"));
  }
}

function casing(b: Builder, d: AlumniDoor, head: number): void {
  const thinU = len(d.u) < len(d.w);
  const c = d.access ? tone("stoneBorder") : tone("oakTrim");
  const t = A.doorCasing;
  if (thinU) {
    b.box(b.m.solid, [d.u[0] - 0.03, d.u[1] + 0.03], [d.w[0], d.w[0] + t], 0, head, c);
    b.box(b.m.solid, [d.u[0] - 0.03, d.u[1] + 0.03], [d.w[1] - t, d.w[1]], 0, head, c);
    b.box(b.m.solid, [d.u[0] - 0.03, d.u[1] + 0.03], d.w, head - t, t, c);
  } else {
    b.box(b.m.solid, [d.u[0], d.u[0] + t], [d.w[0] - 0.03, d.w[1] + 0.03], 0, head, c);
    b.box(b.m.solid, [d.u[1] - t, d.u[1]], [d.w[0] - 0.03, d.w[1] + 0.03], 0, head, c);
    b.box(b.m.solid, d.u, [d.w[0] - 0.03, d.w[1] + 0.03], head - t, t, c);
  }
}

/** Unit (u, w) direction pointing from the door into the building. */
function inward(p: AlumniPortal): [number, number] {
  const s = p.flip ? -1 : 1;
  return p.axis === "u" ? [s, 0] : [0, s];
}

/** Thin slab on the outdoor side of a portal opening, where the leaves hang. */
function portalOuter(p: AlumniPortal): AlumniRect {
  const [nu, nw] = inward(p);
  if (nu !== 0) {
    const edge = nu > 0 ? p.u[0] : p.u[1];
    return { u: [edge + nu * 0.05 - 0.03, edge + nu * 0.05 + 0.03], w: p.w };
  }
  const edge = nw > 0 ? p.w[0] : p.w[1];
  return { u: p.u, w: [edge + nw * 0.05 - 0.03, edge + nw * 0.05 + 0.03] };
}

function floorLines(b: Builder, z: AlumniZone, along: "u" | "w", spacing: number, c: readonly number[], width = 0.02): void {
  const s = along === "u" ? z.w : z.u;
  for (let at = s[0] + spacing; at < s[1] - 0.05; at += spacing) {
    const line: AlumniRect = along === "u" ? { u: z.u, w: [at - width / 2, at + width / 2] } : { u: [at - width / 2, at + width / 2], w: z.w };
    // Not across a stairwell, where it would hang in mid air.
    for (const r of rectMinus(line, holesAt("1"))) b.box(b.m.detail, r.u, r.w, 0, 0.004, c);
  }
}

function border(b: Builder, r: AlumniRect, inset: number, width: number, y: number, h: number, c: readonly number[], m = b.m.detail): void {
  const u0 = r.u[0] + inset, u1 = r.u[1] - inset, w0 = r.w[0] + inset, w1 = r.w[1] - inset;
  b.box(m, [u0, u0 + width], [w0, w1], y, h, c);
  b.box(m, [u1 - width, u1], [w0, w1], y, h, c);
  b.box(m, [u0, u1], [w0, w0 + width], y, h, c);
  b.box(m, [u0, u1], [w1 - width, w1], y, h, c);
}

function chandelier(b: Builder, u: number, w: number, ceil: number, hang: number, r: number): void {
  const iron = tone("iron");
  b.cyl(b.m.detail, u, w, hang, 0.025, ceil - hang, 5, iron);
  b.cyl(b.m.detail, u, w, hang, r, 0.05, 12, iron);
  b.cyl(b.m.detail, u, w, hang - 0.25, 0.08, 0.25, 6, iron);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cu = u + Math.cos(a) * r, cw = w + Math.sin(a) * r;
    b.cyl(b.m.detail, cu, cw, hang + 0.05, 0.035, 0.12, 6, tone("cream"));
    b.cyl(b.m.glow, cu, cw, hang + 0.17, 0.03, 0.08, 6, glowColor("candle"));
  }
}

function chair(b: Builder, u: number, w: number, face: [number, number], c: readonly number[], atTable = false): void {
  const seat = gridSeat(b.g, u, w, 0, ...face, CONFIG.furniture.chairHeight);
  b.seats.push(atTable ? tableSeat(seat, 0.47, 0.77) : seat);
  const m = b.m.detail;
  b.at(m, u, w, 0.44, 0.44, 0.42, 0.05, c);
  for (const du of [-0.18, 0.18]) for (const dw of [-0.18, 0.18]) b.at(m, u + du, w + dw, 0.04, 0.04, 0, 0.42, c);
  b.at(m, u - face[0] * 0.2, w - face[1] * 0.2, face[0] !== 0 ? 0.04 : 0.42, face[1] !== 0 ? 0.04 : 0.42, 0.47, 0.5, c);
}

function table(b: Builder, u: number, w: number, du: number, dw: number, c = tone("tableWood")): void {
  b.at(b.m.solid, u, w, du, dw, 0.72, 0.05, c);
  for (const su of [-1, 1]) for (const sw of [-1, 1]) b.at(b.m.solid, u + su * (du / 2 - 0.1), w + sw * (dw / 2 - 0.1), 0.06, 0.06, 0, 0.72, tone("oakTrim"));
}

function sofa(b: Builder, u: number, w: number, lengthU: number, face: [number, number], c: readonly number[]): void {
  const alongU = face[0] === 0;
  b.seats.push(gridSeat(b.g, u, w, 0, ...face, CONFIG.furniture.loungeHeight));
  const du = alongU ? lengthU : 0.9, dw = alongU ? 0.9 : lengthU;
  b.at(b.m.solid, u, w, du, dw, 0.1, 0.34, c);
  const bu = u - face[0] * 0.36, bw = w - face[1] * 0.36;
  b.at(b.m.solid, bu, bw, alongU ? lengthU : 0.18, alongU ? 0.18 : lengthU, 0.44, 0.42, c);
  for (const s of [-1, 1]) {
    if (alongU) b.at(b.m.detail, u + s * (lengthU / 2 - 0.08), w, 0.16, 0.9, 0.44, 0.2, c);
    else b.at(b.m.detail, u, w + s * (lengthU / 2 - 0.08), 0.9, 0.16, 0.44, 0.2, c);
  }
}

function buildLounge(b: Builder): void {
  const z = b.zone("lounge");
  const p = b.plan;
  const { solid, detail, glow } = b.m;
  const panelH = A.loungePanelHeight;

  // Chevron oak floor, a dark border, and the long room's oak paneling with stiles and rails.
  const wMid = mid(z.w), half = len(z.w) / 2, rise = half * 0.7;
  const dark = tone("herringboneDark");
  for (let u = z.u[0] - rise; u < z.u[1]; u += 0.7) {
    for (const [a, c] of [[[u, z.w[0]], [u + rise, wMid]], [[u + rise, wMid], [u, z.w[1]]]] as const) {
      const seg = clipSegment(a, c, z);
      if (seg) uwAngledSpan(detail, b.g, seg[0], seg[1], 0.025, 0, 0.004, dark);
    }
  }
  border(b, z, 0.3, 0.14, 0, 0.005, tone("oakTrim"));

  const faces: Array<{ face: "u0" | "u1" | "w0" | "w1"; line: number; dir: 1 | -1 }> = [
    { face: "w0", line: z.w[0], dir: 1 }, { face: "w1", line: z.w[1], dir: -1 },
    { face: "u0", line: z.u[0], dir: 1 }, { face: "u1", line: z.u[1], dir: -1 },
  ];
  const trim = tone("oakTrim");
  for (const f of faces) {
    const alongU = f.face === "w0" || f.face === "w1";
    const span = alongU ? z.u : z.w;
    const off: Span = [f.line + f.dir * 0.0, f.line + f.dir * 0.05];
    for (const run of freeRuns(span[0], span[1], b.openingsOn(z, f.face))) {
      const put = (s: Span, y: number, h: number): void => alongU ? b.box(detail, s, off, y, h, trim) : b.box(detail, off, s, y, h, trim);
      put(run, panelH - 0.08, 0.1);
      put(run, 0.9, 0.07);
      put(run, 0, 0.16);
      const n = Math.max(1, Math.round(len(run) / A.panelStileSpacing));
      for (let i = 0; i <= n; i++) {
        const at = lerp(run, i / n);
        put([at - 0.05, at + 0.05], 0, panelH);
      }
      // Bronze sconces on the long walls, between windows.
      if (alongU && len(run) > 2) {
        const at = mid(run), su = at, sw = f.line + f.dir * 0.12;
        b.at(detail, su, sw, 0.14, 0.12, 2.25, 0.32, tone("bronze"));
        b.at(glow, su, sw + f.dir * 0.02, 0.1, 0.1, 2.36, 0.18, glowColor("candle"));
      }
    }
  }

  // Strapwork plaster ceiling: a diagonal rib lattice, two cross beams and a cornice.
  const ceil = z.height;
  const rib = tone("cream", 0.9);
  const span = len(z.u) + len(z.w);
  for (let c = -span; c < span; c += A.strapworkSpacing) {
    for (const dir of [1, -1]) {
      const a: Span = [z.u[0] + c, dir > 0 ? z.w[0] : z.w[1]];
      const e: Span = [z.u[0] + c + span, dir > 0 ? z.w[0] + span : z.w[1] - span];
      const seg = clipSegment(a, e, z);
      if (seg) uwAngledSpan(detail, b.g, seg[0], seg[1], 0.07, ceil - 0.07, 0.07, rib);
    }
  }
  for (const t of [1 / 3, 2 / 3]) {
    const u = lerp(z.u, t);
    b.box(solid, [u - 0.22, u + 0.22], z.w, ceil - 0.32, 0.32, tone("cream", 0.95));
  }
  border(b, z, 0, 0.22, ceil - 0.25, 0.25, tone("cream", 0.93), solid);

  // Fireplace on the hall wall: limestone surround, firebox with embers, mantel shelf.
  const h = p.features.loungeHearth;
  const fw: Span = [z.w[1] - 0.55, z.w[1]];
  b.box(solid, [h.u[0] - 0.2, h.u[1] + 0.2], [z.w[1] - 0.75, z.w[1]], 0, 0.1, tone("limestone", 0.95));
  b.box(solid, h.u, fw, 0, 1.55, tone("limestone"));
  b.box(detail, [mid(h.u) - 0.5, mid(h.u) + 0.5], [fw[0] - 0.01, fw[0] + 0.1], 0.1, 0.95, tone("firebox"));
  b.box(glow, [mid(h.u) - 0.35, mid(h.u) + 0.35], [fw[0] + 0.02, fw[0] + 0.25], 0.1, 0.12, glowColor("ember"));
  b.box(solid, [h.u[0] - 0.1, h.u[1] + 0.1], [fw[0] - 0.12, z.w[1]], 1.55, 0.12, tone("limestone", 1.04));
  b.box(solid, [h.u[0] + 0.15, h.u[1] - 0.15], [fw[0] + 0.15, z.w[1]], 1.67, 1.9, tone("limestone", 0.97));

  // Study tables toward the Kirkland end, lounge groups toward the lawn end.
  const chairC = tone("oakTrim", 1.15);
  for (const t of [0.62, 0.78]) {
    for (const s of [0.3, 0.6]) {
      const u = lerp(z.u, t), w = lerp(z.w, s);
      table(b, u, w, 2.6, 1.0);
      for (const du of [-0.85, 0, 0.85]) {
        chair(b, u + du, w - 0.78, [0, 1], chairC, true);
        chair(b, u + du, w + 0.78, [0, -1], chairC, true);
      }
    }
  }
  for (const t of [0.13, 0.33]) {
    const u = lerp(z.u, t), w = lerp(z.w, 0.4);
    b.box(detail, [u - 1.7, u + 1.7], [w - 1.6, w + 1.9], 0, 0.012, tone("rug"));
    sofa(b, u, w - 1.15, 2.2, [0, 1], tone("leather"));
    b.at(solid, u, w, 1.1, 0.6, 0, 0.42, tone("oakTrim"));
    sofa(b, u - 0.7, w + 1.2, 0.85, [0, -1], tone("fabric"));
    sofa(b, u + 0.7, w + 1.2, 0.85, [0, -1], tone("fabric"));
  }
  // The Kirkland end is a step higher, with a ramp down beside the west windows.
  const high = p.features.platform, slope = p.features.ramp;
  for (const r of [high, ...p.bayFloors.filter((bay) => bay.u[0] > high.u[0])]) b.box(solid, r.u, r.w, 0, A.platformHeight, tone("herringbone", 0.92));
  ramp(solid, { axis: "u" }, slope.u[0], 0, slope.u[1], A.platformHeight, slope.w, tone("herringbone", 0.8));

  for (const t of [0.2, 0.5, 0.8]) chandelier(b, lerp(z.u, t), wMid, ceil, 3.05, 0.6);
}

function buildHalls(b: Builder): void {
  const p = b.plan;
  const { glow } = b.m;
  for (const id of ["hallWest", "hallEast"] as const) {
    const z = b.zone(id);
    floorLines(b, z, "u", 0.6, tone("stoneBorder", 1.4), 0.015);
    floorLines(b, z, "w", 0.6, tone("stoneBorder", 1.4), 0.015);
    for (let u = z.u[0] + 1.2; u < z.u[1] - 0.6; u += 2.4) {
      const w = mid(z.w);
      if (holesAt("2").some((h) => u > h.u[0] && u < h.u[1] && w > h.w[0] && w < h.w[1])) continue;
      b.cyl(glow, u, w, z.height - 0.02, 0.11, 0.02, 10, glowColor("panel"));
    }
  }

  // The cross aisle is between this waiting area and the lawn exit (5662-63).
  const d = b.m.detail;
  b.at(d, -57.44, -13.4, 6.64, 5.07, 0.004, 0.005, tone("stoneBorder", 0.86));
  b.at(d, -60.14, -13.07, 0.97, 2.03, 0.01, 0.005, tone("iron"));
  for (const a of [-58.18, -57.18, -56.18]) {
    sofa(b, a, -11.11, 0.99, [0, -1], tone("leather", 1.28));
    b.at(d, a, -11.16, 0.96, 0.64, 0.43, 0.07, tone("fabric"));
  }
  for (const a of [-58.95, -55.4]) {
    b.cyl(d, a, -11.2, 0, 0.058, 0.48, 8, tone("bronze"));
    b.cyl(d, a, -11.2, 0.48, 0.34, 0.035, 16, tone("tableWood"));
  }
  for (const w of [-14.45, -11.69]) {
    b.at(d, -60.77, w, 0.12, 0.19, 2.14, 0.47, tone("bronze"));
    b.at(glow, -60.69, w, 0.076, 0.14, 2.2, 0.33, glowColor("drum"));
  }
  const door = p.portals.find(q => q.id === "lawnWest");
  if (door) {
    const face = portalOuter(door);
    for (let i = 1; i < 7; i++) b.at(d, mid(face.u) + 0.05, mid(face.w), 0.07, door.width, door.height * i / 7, 0.064, tone("oakTrim"));
    for (const t of [0.21, 0.79]) b.at(d, mid(face.u) + 0.05, lerp(face.w, t), 0.07, 0.079, 0, door.height, tone("oakTrim"));
  }
  // Framed wall panel over the chairs. No portrait from the reference.
  b.at(d, -57.18, -16.06, 1.78, 0.075, 1.22, 2.1, tone("bronze"));
  b.at(d, -57.18, -16.01, 1.61, 0.04, 1.31, 1.92, tone("oakPanel", 0.71));
  const bench = p.features.westBench;
  for (const t of [0.15, 0.41, 0.88]) {
    const a = lerp(bench.u, t);
    chair(b, a, mid(bench.w), [0, 1], tone("fabric", 1.35));
    for (const side of [-1, 1]) b.at(d, a + 0.266 * side, mid(bench.w), 0.047, 0.61, 0.6, 0.059, tone("oakTrim"));
  }
  b.cyl(d, lerp(bench.u, 0.65), mid(bench.w), 0, 0.09, 0.6, 10, tone("iron"));
  b.cyl(d, lerp(bench.u, 0.65), mid(bench.w), 0.6, 0.32, 0.04, 14, tone("tableWood"));
}

// Owner photos 5658 and 5659, looking toward the display and back toward the pass.
// One local frame per run: distances along the bench and out from its back.
function cafeRun(b: Builder, u: number, w: number, du: number, dw: number, length: number, tables: number): void {
  const { solid, detail } = b.m;
  const { banquetteSeat: seat, cafe } = A;
  const oak = tone("slatWood"), black = tone("iron", 0.62);
  const pos = (s: number, d: number): [number, number] => [u + du * d + dw * s, w + dw * d + Math.abs(du) * s];
  const part = (mesh: MeshData, s: number, d: number, width: number, depth: number, y: number, h: number, color: readonly number[]) =>
    b.at(mesh, ...pos(s, d), du ? depth : width, du ? width : depth, y, h, color);
  const center = length / 2;
  part(solid, center, 0.06, length, 0.12, 0, 1.04, tone("oakPanel"));
  part(detail, center, 0.065, length, 0.18, 1.04, 0.045, oak);
  part(solid, center, 0.32, length, 0.55, 0, seat - 0.13, tone("oakTrim", 0.69));
  part(detail, center, 0.61, length, 0.03, seat - 0.18, 0.04, oak);
  const pitch = length / tables;
  for (let i = 0; i < tables; i++) {
    const s = (i + 0.5) * pitch;
    const hide = tone("cafeLeather", i % 2 ? 1 : 0.94);
    part(solid, s, 0.385, pitch - 0.009, 0.55, seat - 0.13, 0.13, hide);
    part(solid, s, 0.184, pitch - 0.012, 0.14, seat, 0.52, hide);
    part(detail, s, 0.181, pitch - 0.014, 0.115, seat + 0.52, 0.024, tone("cafeLeather", 1.15));
    part(detail, s, 0.655, pitch - 0.01, 0.01, seat - 0.03, 0.009, tone("officeChair"));
    // Square steel base, central pedestal and a thin bevel under the wood top.
    const width = dw && i === 0 ? 0.72 : Math.min(pitch - 0.13, du < 0 ? 0.94 : cafe.tableWidth);
    part(detail, s, 0.98, 0.64, 0.58, 0.009, 0.002, tone("oakTrim", 0.73));
    part(detail, s, 0.98, 0.52, 0.48, 0.012, 0.02, black);
    part(solid, s, 0.98, 0.085, 0.085, 0.032, 0.678, black);
    part(solid, s, 0.98, width - 0.03, 0.71, 0.71, 0.018, tone("oakTrim"));
    part(solid, s, 0.98, width, 0.74, 0.728, 0.032, tone("cafeTop", 0.94 + 0.03 * (i % 3)));
    const count = width > 1.05 ? 2 : 1;
    const study = (du === -1 && i === tables - 1) || (du === 1 && i === 2); // someone left their laptop here, on the bench side
    for (let j = 0; j < count; j++) {
      const at = s + (j - (count - 1) / 2) * 0.56;
      b.seats.push(tableSeat(gridSeat(b.g, ...pos(at, 0.44), 0, du, dw, seat, "bench"), 0.38, 0.76, study ? Number(!j) : 0));
      if (dw && i === 0) continue; // inside corner is served by the adjoining bench
      const chairSeat = gridSeat(b.g, ...pos(at, cafe.chairCenter), 0, -du, -dw, seat);
      b.seats.push(study ? chairSeat : tableSeat(chairSeat, 0.41, 0.76));
      const d = cafe.chairCenter;
      part(detail, at, d, 0.43, 0.42, seat - 0.052, 0.052, black);
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) addBeam(detail, b.g,
          [...pos(at + side * 0.195, d + end * 0.21), 0.012],
          [...pos(at + side * 0.17, d + end * 0.165), seat - 0.03], 0.032, 0.032, black);
        addBeam(detail, b.g, [...pos(at + side * 0.17, d + 0.17), seat],
          [...pos(at + side * 0.19, d + 0.218), 0.79], 0.03, 0.032, black);
        uwAngledSpan(detail, b.g, pos(at, d + 0.238), pos(at + side * 0.22, d + 0.2), 0.037, 0.705, 0.13, black);
      }
    }
    // A few study spots, keeping the tabletops and sight lines mostly clear.
    if (study) {
      b.cyl(detail, ...pos(s + 0.21, 1.08), 0.76, 0.043, 0.13, 10, tone("cream"));
      b.cyl(detail, ...pos(s + 0.21, 1.08), 0.8, 0.044, 0.05, 10, tone("tableWood"));
      b.cyl(detail, ...pos(s + 0.21, 1.08), 0.89, 0.048, 0.014, 10, tone("plaster"));
    }
  }
}

function cafeScreens(b: Builder, island: AlumniRect, start: number, end: number): void {
  const { detail, clear, solid } = b.m;
  const [left, right] = island.u, oak = tone("oakTrim");
  const top = A.slatSoffitHeight, glass = left + 0.06, corner = island.w[0] + 0.12;
  b.box(clear, [glass - 0.01, glass + 0.01], [corner, end], 1.085, top - 1.085, [0.26, 0.22, 0.19, 1]);
  for (const y of [1.1, 1.8, 2.54, top - 0.06]) b.at(detail, glass, (corner + end) / 2, 0.105, end - corner, y, 0.05, oak);
  for (let i = 0; i <= 5; i++) b.at(solid, glass, lerp([corner, end], i / 5), 0.12, 0.075, 1.085, top - 1.085, oak);

  // Each perforated felt face shares one printed pattern.
  const x = right - 0.06, pitch = (end - start) / 3;
  for (let panel = 0; panel < 3; panel++) {
    const w = start + (panel + 0.5) * pitch;
    for (const side of [-1, 1]) b.at(detail, x, w + side * 0.48, 0.014, 0.014, 1.085, top - 1.085, tone("steel"));
    b.at(solid, x, w, 0.056, pitch - 0.22, 1.155, 1.72, tone("felt", 0.62));
    for (const side of [-1, 1]) {
      cafePrint(b.print, "felt", x + side * 0.032, w, 1.16, pitch - 0.23, 1.71, side < 0 ? "-u" : "+u");
    }
  }
}

function cafeCeiling(b: Builder, island: AlumniRect, height: number): void {
  const { solid, detail, glow } = b.m;
  const [left, right] = island.u, [west, east] = island.w;
  const top = A.slatSoffitHeight, y = top - A.pendantDrop, center = mid(island.u);
  const metal = tone("bronze", 0.65);
  b.box(solid, [left - 0.35, right + 0.35], [west - 0.1, east + 0.32], top, height - top, tone("plaster"));
  b.box(detail, island.u, island.w, top - 0.025, 0.025, tone("oakTrim", 0.42));
  for (let i = 0; i < A.cafe.ceilingBoards; i++) {
    const pitch = len(island.w) / A.cafe.ceilingBoards;
    b.at(detail, center, west + (i + 0.5) * pitch, len(island.u), pitch - 0.009, top - 0.04, 0.016, tone("oakPanel", 1.04 + 0.055 * (i % 3)));
  }
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const u = center + side * 1.65, w = lerp(island.w, (i + 0.5) / 7);
    b.cyl(detail, u, w, top - 0.055, 0.101, 0.015, 12, tone("steel"));
    b.cyl(glow, u, w, top - 0.058, 0.079, 0.005, 12, glowColor("panel"));
  }
  for (const t of A.cafe.pendants) {
    const w = lerp(island.w, t);
    b.cyl(detail, center, w, top - 0.1, 0.104, 0.06, 16, metal);
    b.cyl(detail, center, w, y + 0.14, 0.015, top - y - 0.24, 8, metal);
    b.at(detail, center, w, 0.82, 0.026, y + 0.125, 0.035, metal);
    for (const sign of [-1, 1]) b.at(detail, center + sign * 0.397, w, 0.026, 0.026, y + 0.05, 0.09, metal);
    const at = (i: number): Span => [center + 0.39 * Math.cos(i * Math.PI / 16), w + 0.39 * Math.sin(i * Math.PI / 16)];
    for (let i = 0; i < 32; i++) {
      uwAngledSpan(detail, b.g, at(i), at(i + 1), 0.066, y + 0.025, 0.075, metal);
      uwAngledSpan(glow, b.g, at(i), at(i + 1), 0.06, y, 0.026, glowColor("drum"));
    }
  }
}

// Photos 5720 and 5721. The open grey door leads into 106. Turn right
// through the second opening to reach the staff side of the counter.
function javaEntry(b: Builder, entry: AlumniDoor, inner: AlumniDoor): void {
  const { solid, detail: d, glow } = b.m;
  const w = entry.w[1], hinge = entry.u[1] - 0.04, u = entry.u[0] - 0.24;
  const steel = tone("steel", 0.83), trim = tone("stoneBorder"), ink = tone("iron");
  const P = CONFIG.planInterior, width = hinge - entry.u[0] - 0.04, height = entry.head - 0.12;
  const data = emptyMesh(), cx = -width / 2; // side -1: hinged at the north jamb, as in the photos
  addBox(data, cx, 0.02, 0, width, height, P.leafDepth, 0, steel);
  for (const face of [-1, 1]) addBox(data, -(width - 0.13), P.handle, face * P.leafDepth, 0.16, 0.04, P.leafDepth, 0, ink);
  const [x, z] = gridPoint(b.g, hinge - width / 2, mid(entry.w));
  const [tx, tz] = gridPoint(b.g, 1, 0);
  b.doors.push({ name: "staff door", x, y: A.elevation, z, tx, tz, width, height, leaves: [{ data, side: -1 }] });
  cafePrint(b.print, "staff", u, entry.w[0] - 0.009, 1.59, 0.18, 0.103);
  for (let i = 0; i < 4; i++) {
    b.at(d, u - i * 0.14, entry.w[0] - 0.017, 0.082, 0.032, 1.16, 0.126, tone("plaster"));
    b.at(d, u - i * 0.14, entry.w[0] - 0.04, 0.037, 0.021, 1.18, 0.073, steel);
  }

  // Wall-mounted bottle filler, catch tray, cable and dispenser at the window.
  const wall = inner.u[1], tap = w - 0.61;
  b.at(solid, wall + 0.09, tap, 0.18, 0.4, 0.77, 0.64, steel);
  cafePrint(b.print, "filler", wall + 0.186, tap, 0.83, 0.326, 0.48, "+u");
  b.at(d, wall + 0.16, tap, 0.2, 0.34, 1.3, 0.074, trim);
  b.at(d, wall + 0.16, tap, 0.26, 0.348, 0.8, 0.04, ink);
  b.at(d, wall + 0.022, tap - 0.16, 0.034, 0.083, 0.31, 0.12, tone("plaster"));
  addBeam(d, b.g, [wall + 0.1, tap, 0.78], [wall + 0.045, tap - 0.16, 0.39], 0.014, 0.014, ink);
  const stand = entry.u[1] + 0.19;
  b.at(d, stand, w - 0.7, 0.045, 0.045, 0, 1.35, trim);
  b.at(d, stand, w - 0.7, 0.16, 0.16, 1, 0.32, ink);
  b.at(d, stand, w - 0.79, 0.12, 0.045, 1.14, 0.15, steel);
  b.at(d, stand, w - 0.76, 0.2, 0.25, 0.89, 0.03, steel);

  // Back prep corridor. Keep the turn at the inner door clear of the oven.
  const end = b.plan.features.servery.w[1] + 2.73, prep = hinge + 0.06;
  b.box(d, [wall, -52.73], [w, end], 0, 0.014, tone("stoneTile", 0.91));
  for (let i = 1; i < 8; i++) b.at(d, wall + i * 0.25, mid([w, end]), 0.02, end - w, 0.014, 0.004, tone("fabric"));
  for (let i = 0; i < 6; i++) b.at(d, wall + 1, w + i * 0.84, 2, 0.02, 0.014, 0.004, tone("fabric"));
  b.at(solid, prep, 6.6, 0.63, 2.87, 0, 0.89, trim);
  b.at(d, prep, 6.6, 0.69, 2.9, 0.89, 0.055, steel);
  b.at(solid, prep, 5.67, 0.62, 0.73, 0.945, 0.59, ink);
  cafePrint(b.print, "oven", prep - 0.318, 5.67, 0.97, 0.69, 0.53, "-u");
  b.at(d, prep - 0.36, 5.67, 0.06, 0.57, 1.39, 0.036, steel);
  b.at(solid, wall + 0.33, 7.35, 0.62, 1.98, 0, 0.88, steel);
  b.at(d, wall + 0.33, 7.35, 0.68, 2, 0.88, 0.055, tone("plaster"));
  // Return wall of the prep space, just beyond the turn into the servery.
  b.box(d, [-57.09, wall], [6.1, end], 0, 0.014, tone("stoneTile", 0.91));
  b.box(d, [-57.09, wall], [6.1, end], A.cafe.serviceCeiling, 0.06, tone("ceilingTile"));
  b.at(solid, -56.68, 7.52, 0.74, 1.67, 0, 2.12, trim);
  for (let i = 0; i < 2; i++) {
    b.at(d, -56.29, 7.11 + i * 0.82, 0.04, 0.802, 0.08, 2, steel);
    b.at(d, -56.24, 7.45 + i * 0.14, 0.06, 0.04, 0.82, 0.47, ink);
  }
  for (const y of [1.41, 1.83]) {
    b.at(d, -54.14, end - 0.13, 1.13, 0.29, y, 0.04, trim);
    for (let i = 0; i < 5; i++) {
      const a = -54.55 + i * 0.2;
      b.at(d, a, end - 0.13, 0.164, 0.18, y + 0.04, 0.227, tone(i % 2 ? "tableWood" : "oakPanel"));
      b.at(d, a, end - 0.231, 0.115, 0.02, y + 0.09, 0.09, tone("plaster"));
    }
  }
  for (const v of [5.16, 7.35]) b.at(glow, wall + 1, v, 0.2, 1.09, A.cafe.serviceCeiling - 0.03, 0.035, glowColor("drum"));
  b.box(d, [wall, -52.73], [w, end], A.cafe.serviceCeiling, 0.06, tone("ceilingTile"));
}

// Photo 5719. Local coordinates run from the register toward pickup.
// Use the same solid counters as before. Small fittings only enter the detail batch.
function buildCoffeeBar(b: Builder, sv: AlumniRect): void {
  const { detail: d, glow } = b.m;
  const front = sv.w[0] + 0.25, back = sv.w[1] - 0.3, center = mid(sv.u);
  const dark = tone("iron", 0.68), brass = tone("bronze"), milk = tone("plaster"), metal = tone("steel");
  const top = 0.965, red = [0.72, 0.065, 0.056, 1];
  const cup = (u: number, w: number, y: number, h: number) => {
    b.cyl(d, u, w, y, 0.052, h, 8, milk);
    b.cyl(d, u, w, y + h - 0.012, 0.058, 0.012, 8, milk);
    if (h > 0.2) cafePrint(b.print, "cup", u, w - 0.054, y, 0.089, h * 0.85);
  };

  // Back bar, boiler with twin taps, burr grinder and red two-group machine.
  const machine = center - 1.42;
  b.at(d, machine, back, 1.04, 0.55, top, 0.07, metal);
  b.at(d, machine, back + 0.11, 1.04, 0.28, 1.035, 0.44, red);
  b.at(d, machine, back, 1.06, 0.54, 1.36, 0.23, red);
  b.at(d, machine, back - 0.275, 1.06, 0.03, 1.384, 0.045, metal);
  cafePrint(b.print, "espresso", machine, back - 0.287, 1.43, 1.03, 0.15);
  for (const sign of [-1, 1]) {
    const u = machine + sign * 0.235;
    b.cyl(d, u, back - 0.16, 1.26, 0.076, 0.1, 8, brass);
    b.at(d, u + sign * 0.073, back - 0.26, 0.038, 0.22, 1.29, 0.035, dark);
    cup(u, back - 0.17, 1.035, 0.11);
    cup(u, back, 1.59, 0.135);
    b.at(d, machine, back + sign * 0.18, 0.99, 0.025, 1.62, 0.032, metal);
  }
  addBeam(d, b.g, [machine + 0.45, back - 0.22, 1.37], [machine + 0.48, back - 0.29, 1.09], 0.022, 0.022, metal);
  const boiler = center + 0.48;
  b.at(d, boiler, back + 0.08, 0.65, 0.35, top, 0.79, metal);
  b.at(d, boiler, back - 0.09, 0.69, 0.35, 1.6, 0.16, metal);
  b.at(glow, boiler, back - 0.273, 0.057, 0.02, 1.636, 0.07, glowColor("notice"));
  for (const sign of [-1, 1]) {
    const u = boiler + sign * 0.158;
    b.cyl(d, u, back - 0.15, top, 0.125, 0.49, 10, sign > 0 ? dark : metal);
    b.cyl(d, u, back - 0.15, 1.45, 0.105, 0.049, 8, dark);
    b.at(d, u, back - 0.16, 0.05, 0.06, 1.52, 0.08, dark);
  }
  const grinder = center - 0.18;
  b.at(d, grinder, back, 0.23, 0.33, top, 0.39, dark);
  b.at(d, grinder, back - 0.17, 0.12, 0.12, 1.23, 0.1, metal);
  b.cyl(d, grinder, back, 1.355, 0.128, 0.23, 10, tone("oakTrim", 0.64));
  b.cyl(d, grinder, back, 1.585, 0.14, 0.03, 10, dark);
  b.at(d, center - 0.58, back + 0.07, 0.44, 0.45, 1.32, 0.036, milk);
  for (let i = 0; i < 3; i++) cup(center - 0.44 - i * 0.14, back, top, 0.19 + i * 0.037);

  // Suspended white fascia with dimensional lettering, seasonal poster and screens.
  const signW = back - 0.19;
  b.at(d, center, back + 0.04, len(sv.u), 0.41, 1.955, 0.805, milk);
  cafePrint(b.print, "name", center - 1.11, signW, 2.12, 1.86, 0.345);
  cafePrint(b.print, "fall", center + 0.10, signW - 0.012, 1.925, 0.46, 0.64);
  for (const [i, key] of (["drinks", "food", null] as const).entries()) {
    const u = center + 1.916 - i * 0.621;
    b.at(d, u, signW - 0.03, 0.61, 0.065, 2.01, 0.38, dark);
    if (key) cafePrint(b.print, key, u, signW - 0.069, 2.025, 0.584, 0.344);
  }

  // Pastry case and card reader on the window side.
  const display = center + 1.62;
  for (const sign of [-1, 1]) {
    b.at(d, display + sign * 0.344, front, 0.032, 0.46, top, 0.46, dark);
    b.at(d, display, front, 0.72, 0.46, sign < 0 ? top : 1.425, 0.032, dark);
  }
  b.at(b.m.clear, display, front - 0.23, 0.66, 0.012, 1, 0.422, [0.34, 0.42, 0.47, 1]);
  for (const y of [1, 1.213]) {
    b.at(d, display, front, 0.68, 0.42, y, 0.02, metal);
    b.at(glow, display, front - 0.19, 0.68, 0.02, y + 0.2, 0.012, glowColor("drum"));
    for (let i = -1; i <= 1; i++) {
      b.cyl(d, display + i * 0.195, front - 0.048, y + 0.02, 0.058, 0.058, 7, tone("oakTrim"));
      b.cyl(d, display + i * 0.195, front - 0.048, y + 0.078, 0.075, 0.046, 8, tone("cafeTop", 1.38));
    }
  }
  const till = center + 0.96;
  b.at(d, till, front, 0.26, 0.24, top, 0.18, dark);
  b.at(d, till, front, 0.39, 0.07, 1.1, 0.23, dark);
  cafePrint(b.print, "till", till, front - 0.041, 1.125, 0.345, 0.174);
  b.at(d, till, front - 0.23, 0.12, 0.16, top, 0.09, dark);
  b.at(d, till, front - 0.24, 0.08, 0.07, 1.056, 0.01, metal);

  // Twin black dispensers, tea cartons, nested cups and pump bottles.
  for (const u of [center + 0.265, center - 0.265]) {
    b.at(d, u, front, 0.47, 0.49, top, 0.54, dark);
    b.at(d, u, front, 0.435, 0.44, 1.505, 0.138, tone("iron", 1.36));
    b.at(d, u, front, 0.45, 0.45, 1.643, 0.025, dark);
    cafePrint(b.print, "cooler", u, front - 0.253, 1, 0.44, 0.623);
    b.at(d, u, front + 0.276, 0.44, 0.12, 1.369, 0.142, metal);
    b.at(d, u, front + 0.275, 0.42, 0.14, top, 0.035, dark);
    for (const side of [-1, 1]) b.at(d, u + side * 0.105, front + 0.3, 0.037, 0.048, 1.281, 0.09, dark);
  }
  const rack = center + 0.612;
  b.at(d, rack, front - 0.12, 0.21, 0.22, top, 0.43, dark);
  cafePrint(b.print, "rack", rack, front - 0.236, 0.99, 0.194, 0.39);
  for (let i = 0; i < 3; i++) cup(center - 0.608, front - 0.17 + 0.128 * i, top, 0.39 + 0.09 * i);
  for (let i = 0; i < 6; i++) {
    const u = center - 0.77 - i % 3 * 0.124, w = front - 0.145 + Math.floor(i / 3) * 0.217;
    const y = top + 0.21 + Math.floor(i / 3) * 0.088;
    b.cyl(d, u, w, top, 0.052, y - top, 7, tone(i % 2 ? "bronze" : "oakTrim"));
    b.cyl(d, u, w, y, 0.024, 0.097, 6, milk);
    b.at(d, u, w + 0.033, 0.028, 0.115, y + 0.097, 0.018, milk);
    cafePrint(b.print, i % 2 ? "caramel" : "vanilla", u, w - 0.054, top + 0.035, 0.082, 0.135);
  }
  for (const side of [-1, 1]) b.at(d, center - 0.89, front + side * 0.236, 0.415, 0.021, 1.07, 0.02, dark);

  // Wire basket on the customer side, outside the moving shutter and the main aisle.
  const snack = center + 0.22, lip = front - 0.79;
  b.at(d, snack, lip, 0.61, 0.31, 0.86, 0.038, tone("tableWood"));
  for (const s of [-1, 1]) {
    b.at(d, snack + s * 0.245, lip + 0.12, 0.028, 0.05, 0.47, 0.39, dark);
    b.at(d, snack + s * 0.245, lip + 0.034, 0.026, 0.22, 0.818, 0.034, dark);
    for (const y of [0.922, 1.01]) {
      b.at(d, snack, lip + s * 0.119, 0.54, 0.018, y, 0.014, dark);
      b.at(d, snack + s * 0.26, lip, 0.02, 0.25, y, 0.014, dark);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const u = snack + i * 0.076, height = 0.148 + 0.026 * Math.sin(i * 2.4);
    b.at(d, u, lip - 0.119, 0.012, 0.018, 0.897, 0.12, dark);
    b.at(d, u, lip, 0.072, 0.097, 0.898, height, i % 2 ? brass : milk);
    b.at(d, u, lip, 0.075, 0.035, 0.898 + height, 0.014, milk);
    b.at(d, u, lip - 0.052, 0.059, 0.013, 0.955, 0.042, tone("oakTrim"));
  }
  for (const side of [-1, 1]) {
    b.at(d, center - 0.89 + side * 0.2, front, 0.02, 0.476, 1.07, 0.02, dark);
    for (const s of [-1, 1]) b.at(d, center - 0.89 + side * 0.2, front + s * 0.235, 0.02, 0.02, top, 0.12, dark);
  }

  // Rinse sink, goose-neck tap and under-shelf work light.
  const sink = center + 1.49;
  b.at(d, sink, back, 0.74, 0.51, top, 0.018, metal);
  b.at(d, sink, back, 0.65, 0.41, top + 0.018, 0.008, tone("stoneBorder"));
  b.cyl(d, sink, back, top + 0.026, 0.048, 0.006, 8, dark);
  b.cyl(d, sink, back + 0.23, top, 0.026, 0.35, 8, metal);
  b.at(d, sink, back + 0.1, 0.044, 0.31, 1.297, 0.042, metal);
  b.cyl(d, sink, back - 0.04, 1.246, 0.025, 0.07, 8, metal);
  for (const side of [-1, 1]) b.cyl(d, sink + side * 0.116, back + 0.22, 0.98, 0.033, 0.074, 8, metal);
  b.at(glow, center, back - 0.085, 4.29, 0.037, 1.943, 0.014, glowColor("panel"));
  for (let i = 0; i < 3; i++) {
    const u = center - 0.45 - i * 0.13;
    b.at(d, u, back, 0.11, 0.135, 1.356, 0.12, dark);
    b.at(d, u, back - 0.07, 0.07, 0.013, 1.398, 0.026, metal);
  }
  // Narrow spirals hung from the drop ceiling, as in 5719.
  for (const offset of [-1.47, 0.78, 1.66]) {
    const point = (i: number): [number, number, number] =>
      [center + offset + 0.051 * Math.cos(i), front + 1.24 + 0.051 * Math.sin(i), A.cafe.serviceCeiling - i * 0.028];
    for (let i = 0; i < 18; i++) addBeam(d, b.g, point(i), point(i + 1), 0.013, 0.006, milk);
  }
}

function buildBistro(b: Builder): void {
  const z = b.zone("bistro");
  const p = b.plan;
  const { solid, detail, glow } = b.m;
  const isl = p.features.boothIsland;
  const [left, right] = isl.u, [west, east] = isl.w;
  const start = west + A.cafe.endClearance, end = east - A.boothGap;
  const center = mid(isl.u);

  // Staggered wood planks stop at the charcoal border of the tiled side aisle.
  floorLines(b, z, "w", 0.24, tone("bistroTile", 0.82), 0.012);
  for (let i = 0; i < 36; i++) {
    const step = len(isl.w) / 36;
    for (let u = left - (i % 3) * 0.44; u < right; u += 1.32) {
      const a = Math.max(left, u), d = Math.min(right, u + 1.312);
      if (d > a) b.box(detail, [a, d], [west + i * step, west + (i + 1) * step - 0.007], 0, 0.009, tone("bistroTile", 0.93 + 0.08 * Math.sin(i * 13 + u)));
    }
  }
  for (const side of [-1, 1]) {
    const edge = side > 0 ? right : left;
    b.at(detail, edge + side * 0.07, mid(isl.w), 0.14, len(isl.w), 0, 0.009, tone("bistroBorder"));
    for (let row = 0; row < 5; row++) for (let j = 0; j < 8; j++) {
      b.at(detail, edge + side * (0.31 + row * 0.34), west + (j + 0.5) * len(isl.w) / 8,
        0.333, len(isl.w) / 8 - 0.008, 0, 0.008, tone("stoneWall", 0.91 + (j + row) % 3 * 0.04));
    }
  }
  // The glazed side wraps all the way to the TV wall. Only the felt side
  // has an entry. Keep a single small table tucked into the inside corner.
  cafeRun(b, left, start, 1, 0, end - start, 4);
  b.box(solid, [left, left + 0.12], [west, start], 0, 1.04, tone("oakPanel"));
  b.box(detail, [left - 0.025, left + 0.155], [west + 0.16, start], 1.04, 0.045, tone("slatWood"));
  b.box(solid, [left + 0.12, left + 0.25], [west + 0.24, start], A.banquetteSeat, 0.52, tone("cafeLeather"));
  b.box(solid, [left + 0.16, left + 0.66], [west + 0.66, start], 0, A.banquetteSeat, tone("cafeLeather"));
  b.seats.push(gridSeat(b.g, left + 0.44, west + 1.45, 0, 1, 0, A.banquetteSeat, "bench"));
  cafeRun(b, right, start, -1, 0, end - start, 4);
  cafeRun(b, left + 0.25, west, 0, 1, len(isl.u) - 0.25, 3);
  b.at(detail, right + 0.006, mid([start, end]), 0.022, end - start, 0.14, 0.895, tone("stoneBorder"));
  cafeScreens(b, isl, start, end);
  cafeCeiling(b, isl, z.height);

  // Cream display wall, oak base and a blue notice screen above the end bench.
  b.box(solid, isl.u, [west - 0.112, west + 0.035], 1.085, A.slatSoffitHeight - 1.085, tone("plaster"));
  b.at(detail, center, west + 0.085, 1.32, 0.09, 1.78, 0.77, tone("iron"));
  b.at(glow, center, west + 0.134, 1.25, 0.012, 1.815, 0.7, glowColor("notice"));
  for (let i = 0; i < 5; i++) b.at(detail, center + 0.17, west + 0.145, 0.68 - i * 0.043, 0.01, 2.36 - 0.098 * i, i ? 0.018 : 0.052, tone("bookC"));
  for (let i = 0; i < 3; i++) b.at(detail, center - 0.4 + i * 0.1, west + 0.145, 0.079, 0.01, 1.96, 0.16 + i * 0.09, tone("bookB"));
  b.at(detail, center, east + 0.025, len(isl.u), 0.93, 0.001, 0.009, tone("bistroBorder", 0.64));

  // 5680, looking along the terrace aisle toward 106. Keep both cabinets
  // outside the clear width of the exit and the dark walk-off mat.
  const terrace = p.portals.find(d => d.id === "kirkland")!;
  const doorW = mid(terrace.w), wallU = terrace.at[0], binU = wallU - 0.31;
  const aisle = wallU - right;
  b.at(detail, right + aisle / 2, doorW, aisle - 0.09, terrace.width + 0.09, 0.014, 0.012, tone("iron", 0.65));
  for (const side of [-1, 1]) {
    const w = doorW + side * (terrace.width / 2 + 0.77);
    b.at(detail, binU, w, 0.47, 0.91, 0.01, 0.09, tone("iron"));
    b.at(solid, binU, w, 0.54, 1.04, 0.1, 0.86, tone("steel", 0.67));
    b.at(detail, binU, w, 0.56, 1.06, 0.96, 0.03, tone("steel", 0.96));
    b.cyl(detail, binU, w - side * 0.22, 0.99, 0.126, 0.005, 16, tone("iron"));
    b.at(detail, binU, w + side * 0.25, 0.24, 0.28, 0.99, 0.32, tone("iron"));
    b.at(detail, binU - 0.125, w + side * 0.25, 0.012, 0.18, 1.05, 0.035, tone("steel"));
  }
  // Carry the tile to the grey service door at the end of the passage.
  const endDoor = p.openDoors.find(d => d.access === "terrace")!;
  javaEntry(b, endDoor, p.openDoors.find(d => d.access === "counter")!);
  for (let i = 0; i < 7; i++) {
    const pitch = (aisle - 0.14) / 7;
    const from = east - A.boothGap;
    for (let w = from - i % 3 * 0.43; w < endDoor.w[0]; w += 1.29) {
      const a = Math.max(w, from), c = Math.min(w + 1.29, endDoor.w[0]);
      if (c - a > 0.02) b.at(detail, right + 0.14 + (i + 0.5) * pitch, (a + c) / 2,
        pitch - 0.008, c - a - 0.009, 0.009, 0.004, tone("stoneTile", 0.97 + 0.04 * Math.sin(i * 9 + w)));
    }
  }
  const soffit = A.slatSoffitHeight;
  const aisleU = (wallU + right) / 2;
  b.box(detail, [right + 0.35, wallU], [west, endDoor.w[0]], soffit, z.height - soffit, tone("ceilingTile"));
  for (let i = 0; i < 16; i++) {
    const w = west + i * 0.61;
    b.at(detail, aisleU + 0.175, w, aisle - 0.35, 0.02, soffit - 0.009, 0.01, tone("steel"));
    if (i % 3 === 0) b.cyl(glow, aisleU, w + 0.3, soffit - 0.03, 0.096, 0.032, 14, glowColor("panel"));
  }
  b.at(detail, aisleU, doorW, 0.67, 0.67, soffit - 0.04, 0.045, tone("stoneBorder"));
  b.at(detail, aisleU, doorW, 0.56, 0.56, soffit - 0.06, 0.025, tone("limestone"));
  for (let i = -3; i <= 3; i++) b.at(detail, aisleU + 0.055 * i, doorW, 0.03, 0.37, soffit - 0.064, 0.01, tone("stoneBorder"));

  // The service hatch faces the booths. A separate interior window in the
  // south aisle looks along the two counters (owner photos 5666 to 5668).
  const sv = p.features.servery;
  const [front, rear] = sv.w;
  const [south, north] = sv.u;
  const iron = tone("iron"), steel = tone("steel", 0.73);
  const hatch = p.passes.find(r => len(r.u) > len(r.w));
  if (hatch) {
    // Within the wall thickness so the raised panel disappears into the header.
    const u = mid(hatch.u), w = mid(hatch.w), width = len(hatch.u), lift = hatch.head - hatch.sill;
    // Staff side face: only someone inside the servery can work the hatch.
    const [x, z] = gridPoint(b.g, u, hatch.w[1]);
    const [nx, nz] = gridPoint(b.g, 0, 1);
    const mesh = emptyMesh();
    b.shutter = { mesh, initiallyOpen: true, lift, seconds: A.cafe.hatchSeconds,
      target: { building: A.buildingId, x, y: A.elevation, z, nx, nz, width, height: lift } };
    b.at(mesh, u, w, width, 0.024, hatch.sill, lift, tone("oakTrim", 0.55));
    for (let i = 0; i < 15; i++) {
      b.at(mesh, u, w - 0.017, width, 0.012, hatch.sill + i * lift / 15, lift / 15 - 0.008, tone("oakTrim", 0.91 + i % 3 * 0.05));
    }
    b.at(mesh, u, w - 0.026, width, 0.021, hatch.sill, 0.045, steel);
    b.at(mesh, u, w - 0.031, 0.38, 0.016, hatch.sill + 0.11, 0.045, tone("bronze"));
    for (const edge of hatch.u) b.at(detail, edge, w, 0.065, 0.14, hatch.sill, lift, iron);
    b.at(detail, u, w - 0.06, width + 0.14, 0.2, hatch.head, 0.13, iron);
    b.at(glow, u, w - 0.115, width - 0.12, 0.028, hatch.head - 0.015, 0.016, glowColor("drum"));
    b.at(detail, u, w - 0.066, width, 0.03, 0.05, 0.9, tone("stoneBorder", 0.86));
    b.at(detail, u, w - 0.072, width, 0.028, 0.018, 0.041, steel);
  }
  b.box(detail, sv.u, sv.w, 0, 0.012, tone("stoneTile", 0.79));
  const ceiling = A.cafe.serviceCeiling;
  b.box(solid, sv.u, sv.w, ceiling, A.ceilingThickness, tone("plaster"));
  for (let i = 1; i < 6; i++) {
    const w = lerp(sv.w, i / 6);
    b.at(detail, mid(sv.u), w, len(sv.u), 0.02, 0.012, 0.003, steel);
    b.at(detail, mid(sv.u), w, len(sv.u), 0.02, ceiling - 0.007, 0.01, steel);
  }
  for (let i = 1; i < 8; i++) {
    const u = lerp(sv.u, i / 8);
    b.at(detail, u, mid(sv.w), 0.02, len(sv.w), ceiling - 0.008, 0.01, steel);
    b.at(detail, u, mid(sv.w), 0.02, len(sv.w), 0.012, 0.003, steel);
  }
  for (const u of [south + 1.1, north - 1.1]) {
    const w = front + 0.93;
    for (const side of [-1, 1]) b.at(detail, u + side * 0.68, w, 0.016, 0.016, ceiling - 0.31, 0.31, steel);
    b.at(detail, u, w, 1.86, 0.128, ceiling - 0.36, 0.096, iron);
    b.at(glow, u, w, 1.84, 0.12, ceiling - 0.373, 0.014, glowColor("panel"));
    for (const side of [-1, 1]) b.at(glow, u + side * 0.49, rear - 0.96, 0.15, 0.15, ceiling - 0.023, 0.025, glowColor("panel"));
  }
  const vent = mid(sv.w);
  b.at(detail, mid(sv.u), vent, 0.63, 0.63, A.cafe.serviceCeiling - 0.043, 0.04, steel);
  for (let i = -3; i <= 3; i++) b.at(detail, mid(sv.u), vent + 0.07 * i, 0.49, 0.033, A.cafe.serviceCeiling - 0.046, 0.006, tone("stoneBorder"));
  for (const side of [-1, 1]) {
    const w = side < 0 ? front + 0.24 : rear - 0.29;
    const face = w - side * 0.352;
    b.at(solid, mid(sv.u), w, len(sv.u), 0.68, 0.02, 0.88, steel);
    b.at(detail, mid(sv.u), w, len(sv.u), 0.76, 0.90, 0.065, tone("plaster"));
    for (let i = 0; i < 6; i++) {
      const u = lerp(sv.u, (i + 0.5) / 6);
      cafePrint(b.print, "fridge", u, face, 0.085, 0.731, 0.78, side < 0 ? "+w" : "-w");
      b.at(detail, u, face - side * 0.035, 0.2, 0.032, 0.74, 0.027, iron);
    }
  }
  buildCoffeeBar(b, sv);
}

function buildGrad(b: Builder): void {
  const z = b.zone("grad");
  const { solid, detail, glow } = b.m;

  // Reception desk beside the hall door, workstations toward Kirkland, a lounge corner toward the lawn.
  const door = b.plan.openDoors.find((d) => d.w[1] > z.w[0] - 0.5 && d.w[0] < z.w[0] + 0.5);
  const du = door ? mid(door.u) : lerp(z.u, 0.2);
  const rd: AlumniRect = { u: [du + 1.0, du + 2.7], w: [z.w[0] + 1.3, z.w[0] + 1.95] };
  b.box(solid, rd.u, rd.w, 0, 1.05, tone("oakPanel"));
  b.box(solid, [rd.u[0] - 0.05, rd.u[1] + 0.05], [rd.w[0] - 0.08, rd.w[1] + 0.05], 1.05, 0.05, tone("granite"));
  chair(b, mid(rd.u), rd.w[1] + 0.55, [0, -1], tone("officeChair"));

  for (const u of [z.u[1] - 1.6, z.u[1] - 3.5]) {
    for (const t of [0.35, 0.55, 0.75]) {
      const w = lerp(z.w, t);
      b.at(solid, u, w, 0.75, 1.5, 0.72, 0.04, tone("desk"));
      for (const s of [-0.68, 0.68]) b.at(solid, u, w + s, 0.7, 0.05, 0, 0.72, tone("steel", 0.6));
      b.at(glow, u + 0.28, w, 0.03, 0.55, 0.85, 0.32, glowColor("menu"));
      b.at(detail, u + 0.3, w, 0.05, 0.6, 0.8, 0.4, tone("officeChair"));
      chair(b, u - 0.6, w, [1, 0], tone("officeChair"));
    }
  }

  const lu = z.u[0] + 1.6, lw = lerp(z.w, 0.62);
  b.box(detail, [lu - 1.3, lu + 1.4], [lw - 1.6, lw + 1.6], 0, 0.012, tone("rug", 0.8));
  sofa(b, lu - 0.65, lw, 2.0, [1, 0], tone("fabric", 0.9));
  b.at(solid, lu + 0.35, lw, 0.6, 1.0, 0, 0.4, tone("tableWood"));
  sofa(b, lu + 0.35, lw - 1.25, 0.8, [0, 1], tone("leather"));
  sofa(b, lu + 0.35, lw + 1.25, 0.8, [0, -1], tone("leather"));

  // Bookshelves on the west wall between the north corner and the reception desk.
  const sw: Span = [z.w[0] + 0.02, z.w[0] + 0.42];
  const su: Span = [rd.u[1] + 0.6, z.u[1] - 0.4];
  if (len(su) > 1) {
    b.box(solid, su, sw, 0, 2.2, tone("oakTrim"));
    const books = [tone("bookA"), tone("bookB"), tone("bookC")];
    for (let r = 0; r < 5; r++) b.box(detail, [su[0] + 0.06, su[1] - 0.06], [sw[1], sw[1] + 0.03], 0.3 + r * 0.38, 0.26, books[r % 3]!);
  }

  for (let u = z.u[0] + 1.5; u < z.u[1] - 0.5; u += 2.4) {
    for (let w = z.w[0] + 1.6; w < z.w[1] - 0.5; w += 2.4) b.at(glow, u, w, 1.2, 0.6, z.height - 0.02, 0.02, glowColor("panel"));
  }
}

function builtRooms(plan: AlumniInteriorPlan): Builder {
  const b = new Builder(plan);
  buildShell(b);
  buildLounge(b);
  buildHalls(b);
  buildBistro(b);
  buildGrad(b);
  return b;
}

/** Grid footprints of everything the player collides with between step height and head height. */
export function alumniBlockers(plan: AlumniInteriorPlan = ALUMNI_INTERIOR_PLAN): AlumniRect[] {
  return builtRooms(plan).blockers;
}

/** Pure builder for Alumni Hall's interior. Level 1 is at floor height 0. */
export function buildAlumniInterior(plan: AlumniInteriorPlan = ALUMNI_INTERIOR_PLAN): InteriorBuild {
  const b = builtRooms(plan);

  const g = plan.grid;
  const exits: BuildingEntrance[] = plan.portals.map((p) => {
    const [x, z] = gridPoint(g, p.at[0], p.at[1]);
    const [iu, iw] = inward(p);
    const [nx, nz] = gridPoint(g, iu, iw);
    return { building: A.buildingId, name: p.label, x, z, y: A.elevation, nx, nz, width: p.width, height: p.height };
  });

  const lights = A.lights.map((l) => {
    const z = b.zone(l.zone);
    const longU = len(z.u) >= len(z.w);
    const u = longU ? lerp(z.u, l.along) : mid(z.u);
    const w = longU ? mid(z.w) : lerp(z.w, l.along);
    const [x, zz] = gridPoint(g, u, w);
    return { x, y: A.elevation + l.y, z: zz, range: l.range, intensity: l.intensity };
  });

  // Arrive just inside whichever exterior door is closest to the one used outside.
  const spawn = (outside: BuildingEntrance) => {
    const [ou, ow] = toGrid(g, outside.x, outside.z);
    let best = plan.portals[0]!, bestD = Infinity;
    for (const p of plan.portals) {
      const d = Math.hypot(p.at[0] - ou, p.at[1] - ow);
      if (d < bestD) { best = p; bestD = d; }
    }
    const [x, z] = gridPoint(g, best.spawnU, best.spawnW);
    return { x, y: A.elevation, z, yaw: (g + best.spawnTurn) * RAD };
  };

  const walk = emptyMesh();
  buildStairs(walk, b.m.detail, b.m.solid);
  const storeys = buildStoreys();
  const elevators = buildElevators({ "1": b.m, ...Object.fromEntries(storeys.map((s) => [s.id, s])) });
  // The grass is solid too, so a fall outside lands on it.
  const lawn = A.groundReach, y = A.levels.B - 0.3;
  ramp(walk, { axis: "u" }, -57 - lawn, y, -57 + lawn, y, [-lawn, lawn]);

  // Leaving by a door comes out of the outside door on the same face: the one nearest it on the plan.
  const outsideFor = (exit: BuildingEntrance, doors: readonly BuildingEntrance[]): BuildingEntrance | undefined => {
    const portal = plan.portals[exits.indexOf(exit)];
    if (!portal) return undefined;
    const distance = (d: BuildingEntrance): number => {
      const [u, w] = toGrid(g, d.x, d.z);
      return Math.hypot(portal.at[0] - u, portal.at[1] - w);
    };
    return [...doors].sort((p, q) => distance(p) - distance(q))[0];
  };

  return { ...b.m, decals: { mesh: b.print, size: A.cafe.atlasSize, paint: paintLocalJava }, shutter: b.shutter, roomDoors: b.doors, seats: b.seats, exits, outsideFor, lights, spawn, storeys, walk, elevators };
}
