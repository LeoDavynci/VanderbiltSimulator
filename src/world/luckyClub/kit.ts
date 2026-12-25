// The drawing kit of the clubs: solid pieces placed in plan coordinates, signs off the printed sheet, and simple boxes to bump into.
// Pure, no Babylon imports.
import { fromWorld, toWorld, type Face, type Span } from "../../../shared/luckyClubPlan";
import { CONFIG } from "../../core/config";
import type { FurnitureSeat } from "../../props/furnitureSeats";
import { emptyMesh, tri, vert, type MeshData, type V } from "../buildingGeometry";
import { AHEAD, YAW } from "../casaRosa/kit";
import type { InteriorLight } from "../interiorParts";
import { Sculpt, type Rgb } from "../sculptKit";
import { LUCKY_SHEET, type Sign, type SignSheet } from "./print";

export const C = CONFIG.luckyClub;
export const T = C.tones;
export { AHEAD, YAW };
/** Somewhere the player cannot stand, for the walking checks. */
export interface Blocker { x: Span; b: Span; y0: number; y1: number }
export const WHITE: Rgb = [1, 1, 1];
export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
export const pick = (i: number): number => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

/** Where a club stands: from its plan to the world and back, and how far its fronts are turned from the ones on the north side of Broadway. */
export interface Site { toWorld: (x: number, b: number) => [number, number]; fromWorld: (x: number, z: number) => [number, number]; turn: number }
const LUCKY_SITE: Site = { toWorld, fromWorld, turn: 0 };

export class Kit<K extends string = Sign> {
  readonly solid = emptyMesh(); readonly detail = emptyMesh(); readonly glass = emptyMesh(); readonly glow = emptyMesh();
  readonly clear = emptyMesh(); readonly walk = emptyMesh(); readonly signs = emptyMesh();
  readonly blockers: Blocker[] = []; readonly seats: FurnitureSeat[] = []; readonly lights: InteriorLight[] = [];
  constructor(readonly site: Site, private readonly sheet: SignSheet<K>) {}

  /** A piece standing at a plan point, facing a way: +z ahead of it. */
  at(x: number, b: number, face: Face, up = 0, mesh: MeshData = this.detail): Sculpt { const [wx, wz] = this.site.toWorld(x, b); return new Sculpt(mesh, [wx, up, wz], YAW[face] + this.site.turn); }
  into(mesh: MeshData, s: Sculpt): Sculpt { return new Sculpt(mesh, s.at, s.yaw, s.size); }
  lit(s: Sculpt): Sculpt { return this.into(this.glow, s); }
  /** A block between plan coordinates. */
  slab(mesh: MeshData, x: Span, b: Span, y: Span, tone: Rgb): void { const s = this.at((x[0] + x[1]) / 2, (b[0] + b[1]) / 2, "back", 0, mesh); s.box(0, y[0], 0, x[1] - x[0], y[1] - y[0], b[1] - b[0], tone); }
  /** An invisible block between plan coordinates. */
  block(x: Span, b: Span, y: Span): void { this.slab(this.walk, x, b, y, WHITE); this.blockers.push({ x, b, y0: y[0], y1: y[1] }); }
  /** The same in the frame of a piece. */
  bump(s: Sculpt, x: Span, z: Span, y0: number, y1: number): void {
    const pts = ([[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]] as const).map(([a, c]) => { const [wx, , wz] = s.point([a, 0, c]); return this.site.fromWorld(wx, wz); }), xs = pts.map((p) => p[0]), bs = pts.map((p) => p[1]);
    this.block([Math.min(...xs), Math.max(...xs)], [Math.min(...bs), Math.max(...bs)], [s.at[1] + y0, s.at[1] + y1]);
  }
  /** A sign: foot at y, middle at x, looking along +z of the piece. */
  sign(s: Sculpt, name: K, x: number, y: number, z: number, h: number, tint: Rgb = WHITE): void {
    const SHEET = this.sheet.size, [px, py, pw, ph] = this.sheet.place[name], w = (h * pw) / ph, u = [(px + 1) / SHEET, (px + pw - 1) / SHEET] as const, v = [1 - (py + ph - 1) / SHEET, 1 - (py + 1) / SHEET] as const, o = s.point([0, 0, 0]), t = s.point([0, 0, 1]), n: V = [t[0] - o[0], 0, t[2] - o[2]];
    const ids = ([[w / 2, 0, 0, 0], [-w / 2, 0, 1, 0], [-w / 2, h, 1, 1], [w / 2, h, 0, 1]] as const).map(([dx, up, i, j]) => vert(this.signs, s.point([x + dx, y + up, z]), n, [u[i], v[j]], [...tint, 1]));
    tri(this.signs, ids[0]!, ids[1]!, ids[2]!, n); tri(this.signs, ids[0]!, ids[2]!, ids[3]!, n);
  }
  seat(s: Sculpt, x: number, z: number, height: number, turn = 0): void { const [wx, wy, wz] = s.point([x, 0, z]), yaw = s.yaw + turn; this.seats.push({ x: wx, y: wy, z: wz, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), height, kind: "chair" }); }
}
/** A picture on four corners of its own mesh, foot left, foot right, head right, head left as the viewer sees them. */
export function picture(m: MeshData, q: readonly [V, V, V, V], n: V, u: Span = [0, 1], v: Span = [0, 1]): void {
  const ids = ([[u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]] as const).map(([a, b], i) => vert(m, [...q[i]!], [...n], [a, b], [1, 1, 1, 1])); tri(m, ids[0]!, ids[1]!, ids[2]!, n); tri(m, ids[0]!, ids[2]!, ids[3]!, n);
}
export const luckyKit = (): Kit => new Kit(LUCKY_SITE, LUCKY_SHEET);
