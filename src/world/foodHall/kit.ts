// The drawing kit for Assembly Food Hall: solid modelling in the hall's own plan coordinates, pictures off its printed sheet, and simple boxes to
// bump into. Pure, no Babylon imports.
import { BROADWAY } from "../../../shared/broadway/frame";
import { fromWorld, LEVEL, toWorld, type Face, type FloorId, type Rect, type Span } from "../../../shared/foodHallPlan";
import { CONFIG } from "../../core/config";
import type { FurnitureSeat } from "../../props/furnitureSeats";
import { emptyMesh, tri, vert, type MeshData, type V } from "../buildingGeometry";
import { cuts } from "../casaRosa/kit";
import type { InteriorLayer } from "../interiorParts";
import { Sculpt, type Rgb } from "../sculptKit";
import { ART, SHEET, type ArtName } from "./print";

export const F = CONFIG.foodHall, T = F.tones;
const G = (BROADWAY.grid * Math.PI) / 180;
export const YAW: Readonly<Record<Face, number>> = { front: G + Math.PI / 2, back: G - Math.PI / 2, right: G, left: G + Math.PI };
/** The step in plan coordinates (x, b) ahead of a piece. */
export const AHEAD: Readonly<Record<Face, readonly [number, number]>> = { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] };
export interface Blocker { x: Span; b: Span; y0: number; y1: number }
export const WHITE: Rgb = [1, 1, 1];
type Uv = readonly [number, number, number, number];
const INSET = 2, layer = (): InteriorLayer => ({ solid: emptyMesh(), detail: emptyMesh(), glass: emptyMesh(), glow: emptyMesh(), lights: [], seats: [] });

function uvOf(art: ArtName, a: number, b: number): [number, number] {
  const [x, y, w, h] = ART[art]!;
  return [(x + INSET + a * (w - 2 * INSET)) / SHEET, 1 - (y + INSET + (1 - b) * (h - 2 * INSET)) / SHEET];
}

export class Kit {
  readonly floors: Record<FloorId, InteriorLayer> = { 1: layer(), 2: layer(), 3: layer() };
  /** Unlit: neon, menu boards, lamps. One mesh for the whole hall. */
  readonly bright = emptyMesh();
  readonly clear = emptyMesh();
  /** The lane through the windows, which goes dark at night. */
  readonly outside = emptyMesh();
  readonly walk = emptyMesh();
  readonly blockers: Blocker[] = [];

  /** A piece at a plan point of a floor, looking a way: x to its left as it looks at you, z ahead of it. */
  at(floor: FloorId, x: number, b: number, face: Face, up = 0, mesh: MeshData = this.floors[floor].detail): Sculpt {
    const [wx, wz] = toWorld(x, b);
    return new Sculpt(mesh, [wx, LEVEL[floor] + up, wz], YAW[face]);
  }
  into(mesh: MeshData, s: Sculpt): Sculpt { return new Sculpt(mesh, s.at, s.yaw, s.size); }
  neon(s: Sculpt): Sculpt { return this.into(this.bright, s); }

  /** An invisible box to bump into, in the frame of a piece. */
  block(s: Sculpt, x: Span, z: Span, y0: number, y1: number): void {
    this.into(this.walk, s).box((x[0] + x[1]) / 2, y0, (z[0] + z[1]) / 2, x[1] - x[0], y1 - y0, z[1] - z[0], WHITE);
    const pts = [[x[0], z[0]], [x[1], z[1]]].map(([a, c]) => { const p = s.point([a!, 0, c!]); return fromWorld(p[0], p[2]); });
    this.blockers.push({ x: [Math.min(pts[0]![0], pts[1]![0]), Math.max(pts[0]![0], pts[1]![0])], b: [Math.min(pts[0]![1], pts[1]![1]), Math.max(pts[0]![1], pts[1]![1])], y0: s.at[1] + y0, y1: s.at[1] + y1 });
  }

  /** A picture looking along +z: foot at y, middle at x. Unlit unless a mesh is given. */
  card(s: Sculpt, art: ArtName, x: number, y: number, z: number, w: number, h: number, tint: Rgb = WHITE, mesh: MeshData = this.bright, uv: Uv = [0, 0, 1, 1]): void {
    this.sheet(s, art, [[x + w / 2, y, z], [x - w / 2, y, z], [x - w / 2, y + h, z], [x + w / 2, y + h, z]], [0, 0, 1], tint, mesh, uv);
  }
  /** Both sides of a hanging board. */
  banner(s: Sculpt, art: ArtName, y: number, w: number, h: number, deep = 0.05): void {
    this.card(s, art, 0, y, deep, w, h); this.card(s.part([0, 0, 0], Math.PI), art, 0, y, deep, w, h);
  }
  /** Corners: foot left, foot right, head right, head left as the viewer sees them. */
  sheet(s: Sculpt, art: ArtName, q: readonly [V, V, V, V], normal: V, tint: Rgb, mesh: MeshData, uv: Uv = [0, 0, 1, 1]): void {
    const o = s.point([0, 0, 0]), t = s.point(normal), n: V = [t[0] - o[0], t[1] - o[1], t[2] - o[2]], c = [...tint, 1];
    const ids = ([[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] as const).map(([a, b], i) => vert(mesh, s.point(q[i]!), n, uvOf(art, a, b), c));
    tri(mesh, ids[0]!, ids[1]!, ids[2]!, n); tri(mesh, ids[0]!, ids[2]!, ids[3]!, n);
  }
  /** A repeating picture over an upright face. */
  tiled(s: Sculpt, art: ArtName, x: Span, y: Span, z: number, size: number, tint: Rgb, mesh: MeshData = s.mesh): void {
    for (const [x0, x1, u0, u1] of cuts(x, size)) for (const [y0, y1, v0, v1] of cuts(y, size)) this.sheet(s, art, [[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], [0, 0, 1], tint, mesh, [1 - u1, v0, 1 - u0, v1]);
  }
  /** A repeating picture laid flat over a plan rectangle. */
  laid(r: Rect, y: number, art: ArtName, size: number, tint: Rgb, mesh: MeshData): void {
    const n: V = [0, 1, 0], c = [...tint, 1];
    for (const [x0, x1, u0, u1] of cuts(r.x, size)) for (const [b0, b1, v0, v1] of cuts(r.b, size)) {
      const ids = ([[x0, b0, u0, v0], [x1, b0, u1, v0], [x1, b1, u1, v1], [x0, b1, u0, v1]] as const).map(([x, b, u, v]) => { const [wx, wz] = toWorld(x, b); return vert(mesh, [wx, y, wz], n, uvOf(art, u, v), c); });
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, n); tri(mesh, ids[0]!, ids[2]!, ids[3]!, n);
    }
  }
  seat(floor: FloorId, s: Sculpt, x: number, z: number, height: number, kind: FurnitureSeat["kind"] = "chair", turn = 0): void {
    const [wx, wy, wz] = s.point([x, 0, z]), yaw = s.yaw + turn;
    this.floors[floor].seats!.push({ x: wx, y: wy, z: wz, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), height, kind });
  }
}
/** A steady dice roll from two numbers. */
export const roll = (i: number, j = 0): number => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
