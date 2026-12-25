// The drawing kit for the bars you can walk into: solid modelling in the bar's own plan coordinates, pictures off its printed sheet, and simple
// boxes to bump into. It was made for Casa Rosa and stands there unless it is given another place.
// Pure, no Babylon imports.
import { BROADWAY } from "../../../shared/broadway/frame";
import { fromWorld, LEVEL, toWorld, type FloorId, type Rect, type Span } from "../../../shared/casaRosaPlan";
import { CONFIG } from "../../core/config";
import type { FurnitureSeat } from "../../props/furnitureSeats";
import { emptyMesh, tri, vert, type MeshData, type V } from "../buildingGeometry";
import type { InteriorLayer, InteriorLight } from "../interiorParts";
import { Sculpt, type Rgb } from "../sculptKit";
import { ART, SHEET, type Region } from "./print";

export const R = CONFIG.casaRosa;
export const T = R.tones;
/** Which way a piece faces: the street, the back wall, the candy shop's side or the river side. */
export type Face = "front" | "back" | "left" | "right";
const G = (BROADWAY.grid * Math.PI) / 180;
export const YAW: Readonly<Record<Face, number>> = { front: G + Math.PI / 2, back: G - Math.PI / 2, right: G, left: G + Math.PI };
/** The step in plan coordinates (x, b) ahead of a piece, and to the right of the way it faces. */
export const AHEAD: Readonly<Record<Face, readonly [number, number]>> = { front: [0, -1], back: [0, 1], left: [-1, 0], right: [1, 0] };

/** Somewhere the player cannot stand, for the walking checks. */
export interface Blocker { x: Span; b: Span; y0: number; y1: number }
export type Uv = readonly [u0: number, v0: number, u1: number, v1: number];

/** The bar being built: how high its floors are, where its plan lies in the world, and what is printed on its sheet. */
export interface Place {
  level: Readonly<Record<FloorId, number>>; elevation: number; art: Readonly<Record<string, Region>>; sheet: number;
  toWorld: (x: number, b: number) => [number, number]; fromWorld: (x: number, z: number) => [number, number];
}
const CASA: Place = { level: LEVEL, elevation: R.elevation, art: ART, sheet: SHEET, toWorld, fromWorld };

const INSET = 2;
/** Texture coordinates of a point in a picture: a from its left edge, b from its foot. */
export function uvOf({ art: regions, sheet }: Pick<Place, "art" | "sheet">, art: string, a: number, b: number): [number, number] {
  const region = regions[art];
  if (!region) throw new Error(`no picture called ${art} on the sheet`);
  const [x, y, w, h] = region;
  return [(x + INSET + a * (w - 2 * INSET)) / sheet, 1 - (y + INSET + (1 - b) * (h - 2 * INSET)) / sheet];
}

export class Kit {
  constructor(readonly place: Place = CASA) {}
  readonly floors: Record<FloorId, InteriorLayer> = { 1: layer(), 2: layer(), 3: layer() };
  /** Unlit: neon, lamps, cut paper. One mesh for the whole bar. */
  readonly bright = emptyMesh();
  readonly clear = emptyMesh(); // see-through glass
  /** The street through the windows: painted daylight that goes black at night. */
  readonly street = emptyMesh();
  /** Never drawn, only bumped into and walked on. */
  readonly walk = emptyMesh();
  readonly blockers: Blocker[] = [];

  /** A piece standing at a plan point of a floor, facing a way. */
  at(floor: FloorId, x: number, b: number, face: Face, up = 0, mesh: MeshData = this.floors[floor].detail): Sculpt {
    const [wx, wz] = this.place.toWorld(x, b);
    return new Sculpt(mesh, [wx, this.place.level[floor] + up, wz], YAW[face]);
  }
  /** The same spot in another mesh. */
  into(mesh: MeshData, s: Sculpt): Sculpt { return new Sculpt(mesh, s.at, s.yaw, s.size); }
  neon(s: Sculpt): Sculpt { return this.into(this.bright, s); }

  /** An invisible box to bump into, in the frame of a piece. */
  block(s: Sculpt, x: Span, z: Span, y0: number, y1: number): void {
    this.into(this.walk, s).box((x[0] + x[1]) / 2, y0, (z[0] + z[1]) / 2, x[1] - x[0], y1 - y0, z[1] - z[0], WHITE);
    const pts = [[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]].map(([a, c]) => { const [wx, , wz] = s.point([a!, 0, c!]); return this.place.fromWorld(wx, wz); });
    const xs = pts.map((p) => p[0]), bs = pts.map((p) => p[1]);
    this.blockers.push({ x: [Math.min(...xs), Math.max(...xs)], b: [Math.min(...bs), Math.max(...bs)], y0: s.at[1] + y0, y1: s.at[1] + y1 });
  }

  /** A picture on a wall or board: foot at y, middle at x, looking along +z of the piece. Unlit unless a mesh is given. */
  card(s: Sculpt, art: string, x: number, y: number, z: number, w: number, h: number, tint: Rgb = WHITE, mesh: MeshData = this.bright, uv: Uv = [0, 0, 1, 1]): void {
    this.sheet(s, art, [[x + w / 2, y, z], [x - w / 2, y, z], [x - w / 2, y + h, z], [x + w / 2, y + h, z]], [0, 0, 1], tint, mesh, uv);
  }
  /** Both sides of a hanging picture. */
  banner(s: Sculpt, art: string, x: number, y: number, z: number, w: number, h: number, tint: Rgb = WHITE, mesh: MeshData = this.bright): void {
    this.card(s, art, x, y, z + 0.004, w, h, tint, mesh);
    this.card(s.part([0, 0, 0], Math.PI), art, -x, y, -z + 0.004, w, h, tint, mesh);
  }
  /** A picture on any four corners: foot left, foot right, head right, head left as the viewer sees them. */
  sheet(s: Sculpt, art: string, q: readonly [V, V, V, V], normal: V, tint: Rgb, mesh: MeshData, uv: Uv = [0, 0, 1, 1], lift: number = R.proud): void { // lift: this far off the board behind it, or the two flicker
    const o = s.point([0, 0, 0]), t = s.point(normal), n: V = [t[0] - o[0], t[1] - o[1], t[2] - o[2]], c = [...tint, 1];
    const ids = ([[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] as const).map(([a, b], i) => vert(mesh, s.point([q[i]![0] + normal[0] * lift, q[i]![1] + normal[1] * lift, q[i]![2] + normal[2] * lift]), n, uvOf(this.place, art, a, b), c));
    tri(mesh, ids[0]!, ids[1]!, ids[2]!, n);
    tri(mesh, ids[0]!, ids[2]!, ids[3]!, n);
  }
  /** A repeating picture over a wall face, x and y in the frame of the piece. */
  tiled(s: Sculpt, art: string, x: Span, y: Span, z: number, size: number, tint: Rgb, mesh: MeshData): void {
    for (const [x0, x1, u0, u1] of cuts(x, size)) for (const [y0, y1, v0, v1] of cuts(y, size)) {
      this.sheet(s, art, [[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], [0, 0, 1], tint, mesh, [1 - u1, v0, 1 - u0, v1], 0);
    }
  }
  /** A repeating picture laid flat over a plan rectangle, looking up or down. Lettering reads right from the side it is seen from. */
  laid(r: Rect, y: number, art: string, size: number, tint: Rgb, mesh: MeshData, up = true): void {
    const n: V = [0, up ? 1 : -1, 0], c = [...tint, 1];
    for (const [x0, x1, u0, u1] of cuts(r.x, size)) for (const [b0, b1, v0, v1] of cuts(r.b, size)) {
      const ids = ([[x0, b0, u0, v0], [x1, b0, u1, v0], [x1, b1, u1, v1], [x0, b1, u0, v1]] as const).map(([x, b, u, v]) => { const [wx, wz] = this.place.toWorld(x, b); return vert(mesh, [wx, y, wz], n, uvOf(this.place, art, up ? u : 1 - u, v), c); });
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, n);
      tri(mesh, ids[0]!, ids[2]!, ids[3]!, n);
    }
  }

  seat(floor: FloorId, s: Sculpt, x: number, z: number, height: number, kind: FurnitureSeat["kind"] = "chair", turn = 0, playerOnly = false): void {
    const [wx, wy, wz] = s.point([x, 0, z]), yaw = s.yaw + turn;
    (this.floors[floor].seats ??= []).push({ x: wx, y: wy, z: wz, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), height, kind, ...(playerOnly ? { playerOnly } : {}) });
  }

  light(floor: FloorId, x: number, b: number, up: number, color: InteriorLight["color"], range: number, intensity: number): void {
    const [wx, wz] = this.place.toWorld(x, b);
    this.floors[floor].lights.push({ x: wx, y: this.place.elevation + this.place.level[floor] + up, z: wz, range, intensity, color });
  }
}

export const WHITE: Rgb = [1, 1, 1];
function layer(): InteriorLayer { return { solid: emptyMesh(), detail: emptyMesh(), glass: emptyMesh(), glow: emptyMesh(), lights: [], seats: [] }; }

/** A span cut where a repeating picture starts over: from, to, and where in the picture that is. Counted from zero, so neighbors match up. */
export function cuts([a, b]: Span, size: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let from = a; from < b - 1e-6;) {
    const k = Math.floor(from / size + 1e-6), to = Math.min(b, (k + 1) * size);
    out.push([from, to, from / size - k, to / size - k]);
    from = to;
  }
  return out;
}
/** A small eight sided bead: bulbs, flames, glass drops. Far cheaper than a ball. */
export function bead(s: Sculpt, x: number, y: number, z: number, r: number, h: number, tone: Rgb): void {
  const ring = ([[r, 0], [0, r], [-r, 0], [0, -r]] as const).map(([a, c]): V => [x + a, y, z + c]);
  for (const i of range(4)) for (const up of [h, -h]) s.face([ring[i]!, ring[(i + 1) % 4]!, [x, y + up, z]], [x, y, z], tone);
}
/** An upright bar without its hidden ends. */
export function bar(s: Sculpt, x: number, y: number, z: number, w: number, h: number, d: number, tone: Rgb): void {
  const low = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, c]): V => [x + (a * w) / 2, y, z + (c * d) / 2]);
  s.prism(low, low.map(([a, b, c]): V => [a, b + h, c]), tone, "none");
}
/** n numbers spread evenly between two ends, half a step in from each. */
export const spread = ([a, b]: Span, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n);
export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
