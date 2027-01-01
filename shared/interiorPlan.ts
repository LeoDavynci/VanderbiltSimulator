// A building interior as data, and the pure geometry that the renderer, the checks and the plan preview all read.
// A plan is written in pixels of the floor plan screenshot; layoutInterior turns it into (u, w) grid meters.
// Guide: .claude/skills/interior-fit/format.md
import type { ArenaSpec } from "./arena";
import { columnPrisms, finishAt, type FinishArea, type PlanColumn, type RoomFinish } from "./interiorFinishes";
import { furnitureOnPlan, type FurniturePart, type PlanFurniture } from "./interiorFurniture";
import { snapWalls, type WallLine } from "./snapWalls";

/** A side of the floor plan screenshot. */
export type Side = "top" | "right" | "bottom" | "left";
/** A building grid direction: +u is grid north, +w grid east. */
export type Facing = "+u" | "+w" | "-u" | "-w";
export type Uw = [number, number];
export interface UwRect { u: [number, number]; w: [number, number] }
/** [x0, x1, y0, y1] in plan pixels. */
export type PlanRect = readonly [number, number, number, number];
export type PlanPoint = readonly [number, number];
/** A plan point and a height in meters. */
export type PlanPoint3 = readonly [number, number, number];
type Color = readonly [number, number, number, number];

/** Ties plan pixels to the grid: pixel `px` is grid point `uw`, and the top of the screenshot faces `top`. */
export interface PlanFrame { px: PlanPoint; uw: readonly [number, number]; pxPerM: number; top: Facing }

export interface PlanOpening {
  /** "shut" is a fixed leaf. Separate interiors can attach an interaction to it. */
  kind: "door" | "open" | "fullGlass" | "window" | "exteriorWindow" | "exit" | "shut";
  /** Use the wall glazing for an exit leaf and its transom. */
  glazed?: boolean;
  /** Start and end along the wall, in pixels. */
  a: number;
  b: number;
  name?: string;
  /** Height of a door or window head above the floor, in meters. */
  head?: number;
  /** Exits only: meters the floor just inside stands above its storey, for a vestibule up a few steps. */
  rise?: number;
  /** Exits only: the side that is outdoors, needed when there is floor on both sides. */
  out?: Side;
  /** Doors only: the end the leaf hangs from, "both" for a pair. It opens by itself for whoever walks up to it. A door with a name is
   * opened with E instead, and one with neither is an open gap. */
  hinge?: "a" | "b" | "both";
  /** With `hinge`: the side of the wall the leaf swings to. */
  into?: Side;
  /** A room number on a plaque beside the door, on this side of the wall. */
  sign?: { text: string; on: Side };
}

/** dir "x" runs left to right at pixel row `at`; "y" runs top to bottom at pixel column `at`. `t` is thickness in pixels. */
export type PlanWall = WallLine & {
  openings?: readonly PlanOpening[];
  style?: "half" | "glass" | "rail";
  /** Meters, for a divider that stops short of the ceiling. */
  height?: number;
};

/** A diagonal or curved wall through a list of points: two for a straight diagonal, one every half meter or so for a curve.
 * It takes the same openings as other walls, with `a` and `b` counted in pixels along the wall from its first point.
 * An end within the snap distance of another wall joins it. */
export interface PlanPathWall extends Pick<PlanWall, "openings" | "style" | "height"> {
  points: readonly PlanPoint[];
  /** Thickness, pixels. */
  t: number;
}

export interface PlanRoom { name: string; at: PlanPoint }

/** Architectural trim and furniture. Rectangles use plan pixels, heights use meters. */
export interface PlanFixture {
  rect: PlanRect;
  y: number;
  h: number;
  color: Color;
  /** The fixture top is a seat facing this side, with feet on the given rise. */
  seat?: { faces: Side; rise: number; table?: { ahead: number; top: number } }; // table: how far in front its desk is, and its top above the rise, in meters
  /** A solid sloping surface rising from y to y+h on this side. */
  uphill?: Side;
  /** Platforms collide but form part of a walkable route between slopes. "glass" is a clear pane that collides. */
  surface?: "solid" | "platform" | "exteriorWindow" | "glass" | "glow" | "detail";
  /** Draw only the two exposed faces parallel to this wall, leaving elevator doors clear. */
  trimAlong?: "x" | "y";
  /** A masonry veneer on this face, including where a wall spans a floor opening. */
  brickFace?: Side;
}

/** Convex floor outlines, furniture and sloping rails. Points use the floor plan frame. */
export interface PlanPrism {
  points: readonly PlanPoint[];
  y: number;
  h: number;
  color: Color;
  solid?: boolean;
  /** A clear pane that collides. */
  glass?: boolean;
  /** A polygon slab that reaches the floor datum and continues the walkable surface. */
  walkable?: boolean;
  /** A tier people step up onto, so the checks do not count it as in the way. */
  tier?: boolean;
}
export interface GuardFinish {
  cap: Color;
  post: Color;
  band: Color;
  /** Deep fascia under a level run. */
  apron?: Color;
  /** Handrail width in meters, for a rail slimmer than the default. */
  grip?: number;
}
/** A straight member between two points, for braces and leaning trim. Ends are [x, y, meters above the floor]. */
export interface PlanBeam {
  from: PlanPoint3;
  to: PlanPoint3;
  /** Meters: across the beam, then in its upright plane. */
  size: readonly [number, number];
  color: Color;
  /** A clear pane, such as sloped roof glazing. */
  glass?: boolean;
  /** Shines like a lamp: neon tubes. */
  glow?: boolean;
}
/** A round pipe, duct, cup or lamp shade between two points. Radii in meters. It does not collide. */
export interface PlanTube {
  from: PlanPoint3;
  to: PlanPoint3;
  radius: number;
  /** At `to`, for a taper. */
  endRadius?: number;
  color: Color;
  glow?: boolean;
}
/** Unlit scenery outside clear glass, drawn as one mesh that goes dark at night. Uses the plan's frame and ground floor. */
export interface PlanBackdrop {
  boxes: readonly { rect: PlanRect; y: number; h: number; color: Color }[];
  prisms?: readonly { points: readonly PlanPoint[]; y: number; h: number; color: Color }[];
  beams?: readonly PlanBeam[];
  /** Painted light: [right, down, up] on the plan toward the sun, and how bright a face turned away from it is. */
  sun: PlanPoint3;
  shade: number;
}
/** A flat convex polygon at any slope: vaults, arch heads and other plaster. Seen from both sides, and it stops the camera. */
export interface PlanPanel { points: readonly PlanPoint3[]; color: Color }
export interface PlanGuard extends GuardFinish {
  points: readonly PlanPoint[];
  y: number;
  /** Lowers the band, to line up with a stringer that leaves the stone showing. */
  drop?: number;
}
/** Printed artwork in meters. Wall art uses the bottom centre. Floor art uses the centre and runs along the plan's x axis. */
export interface PlanSign {
  at: PlanPoint;
  faces: Side | "up";
  y: number;
  width: number;
  height: number;
  text: string;
  style: "number" | "exit" | "chalk" | "marker" | "screen" | "notice" | "art" | "directory" | "rug" | "panel";
}
export interface PlanFloor {
  signs?: readonly PlanSign[];
  prisms?: readonly PlanPrism[];
  beams?: readonly PlanBeam[];
  tubes?: readonly PlanTube[];
  panels?: readonly PlanPanel[];
  guards?: readonly PlanGuard[];
  /** Omit automatic ceilings here. Upper galleries still need their own slab outlines. */
  openAbove?: readonly PlanRect[];
  /** Ceiling spans over voids where the top storey has no floor. */
  canopy?: readonly PlanRect[];
  fixtures?: readonly PlanFixture[];
  /** Ready-made pieces by name, at any angle. */
  furniture?: readonly PlanFurniture[];
  /** Ready-made floor covering, ceiling, wall finish, baseboard and bands, and the areas that differ (shared/interiorFinishes.ts). */
  finish?: RoomFinish;
  areas?: readonly FinishArea[];
  /** Round or square columns. They block the way. */
  columns?: readonly PlanColumn[];
  /** "1" to "9" or "B": the key that picks it in the elevator menu. */
  id: string;
  /** Height of this floor above the ground floor, meters. One floor must be 0. */
  y: number;
  /** Only when this floor's screenshot is cropped or scaled differently from the plan's frame. */
  frame?: PlanFrame;
  slabs: readonly PlanRect[];
  walls: readonly PlanWall[];
  /** Walls that run at an angle or curve. */
  paths?: readonly PlanPathWall[];
  /** A point inside every room: the checks walk to each one. */
  rooms?: readonly PlanRoom[];
  /** A third number hangs the lamp that many meters above the floor, for ceilings below the structure. */
  lights?: readonly (PlanPoint | PlanPoint3)[];
  /** The fixtures already draw the lamps, so the lights stay unseen. */
  hideLamps?: boolean;
}

type Edge<T> = readonly [T, T];
/** A flight bounded by two tread edges, ordered consistently from one side to the other.
 * Landings connect skewed flights. The route crosses the landing via its supplied waypoints. */
export interface StairRun<T> {
  start: Edge<T>;
  end: Edge<T>;
  steps: number;
  landing?: { outline: readonly T[]; via: readonly T[] };
}

/** A covering on treads, risers and landings that leaves the ends of each step showing.
 * `inset` is a fraction of the flight width on each side, `thickness` is meters. */
export interface StairRunner { color: Color; riser: Color; inset: number; thickness: number }

export type PlanStair = {
  from: string;
  to: string;
  /** The stair well, in the pixels of the `from` floor. */
  rect: PlanRect;
  runner?: StairRunner;
  /** An open stair with railings of this finish on every side. Otherwise walls beside the stair get a handrail and open sides a railing. */
  openSteel?: GuardFinish;
  /** False where the plan draws its own handrail on the walls. */
  handrails?: false;
} & ({
  shape: "turning";
  /** Meters of stone step showing above the stringer. */
  cheek?: number;
  runs: readonly StairRun<PlanPoint>[];
} | {
  /** Which way you face while climbing the first flight. */
  up: Side;
  shape: "straight" | "switchback";
  /** Depth of a step in meters, where the drawing or a photo gives it. */
  tread?: number;
  /** Switchbacks: what stands between the flights. Default a wall. */
  core?: "wall" | "rail";
  /** Switchbacks: the lane of the first flight, seen while facing `up`. Default left. */
  firstLane?: "left" | "right";
});

export interface PlanElevator {
  /** Repeat the car with disjoint floors when its doors open on another side. */
  car: string;
  /** Centre of the doors, on a wall line, in the pixels of the first floor listed. */
  at: PlanPoint;
  /** The side you stand on to call it. */
  faces: Side;
  /** Degrees clockwise from `faces`, for doors in a slanted wall. */
  turn?: number;
  /** Door width, meters. */
  width?: number;
  floors: readonly string[];
}

export interface InteriorPlan {
  networkRoom?: string;
  /** Still being built: the enter prompt says so. */
  inProgress?: true;
  /** Fitted door names that enter this interior. Omit to allow every entrance. */
  entranceNames?: readonly string[];
  /** Short name: mesh names, preview files and data/reference/<slug>/. */
  slug: string;
  buildingId: string;
  /** Other buildings whose doors lead into the same rooms. `entranceNames` counts for all of them. */
  shares?: readonly string[];
  /** Meters inside a door you appear, where the usual step would put you through a wall. */
  spawnStep?: number;
  /** Its LANDMARKS name, so the checks can match exits to its outside doors. */
  landmark?: string;
  grid: number;
  backdrop?: PlanBackdrop;
  /** World height of the ground floor, clear of the city and of other interiors (100 m apart). */
  elevation: number;
  /** Floor to ceiling slab height of the top floor, meters. Lower floors use the next floor's y. */
  storey: number;
  frame: PlanFrame;
  /** Exact plan units and measured window openings can differ from scan defaults. */
  dimensions?: Partial<Pick<InteriorDims, "snapPx" | "windowSill" | "windowHead">>;
  windowRows?: number;
  /** Fit vertical divisions to each measured bay instead of halving every opening. */
  windowPanelsByWidth?: boolean;
  leverColor?: Color;
  /** Tall and short vision panels in room doors. */
  dividedDoorGlass?: boolean;
  plaque?: { back: string; ink: string; edge: string; stripe: string };
  floors: readonly PlanFloor[];
  stairs?: readonly PlanStair[];
  /** Every stair is walled in, so nobody sees the furniture of another floor: only that of the player's own is drawn. */
  closedStairs?: true;
  elevators?: readonly PlanElevator[];
  /** Raked stands round a court, joined to the floors by its back doors and tunnels. */
  arena?: ArenaSpec;
  /** Decorative elliptical plaster dome, in grid meters above the entrance floor. */
  dome?: { centre: Uw; radiusU: number; radiusW: number; spring: number; trough: number; crown: number };
  finish?: Partial<Record<"floor" | "ceiling" | "wall" | "door" | "stair" | "rail", Color>>;
  lightColor?: readonly [number, number, number];
  /** Reach of each ceiling light, meters, for halls longer than usual. */
  lightRange?: number;
  /** Tint and opacity of see-through panes. Default: the blue glass of CONFIG.planInterior. */
  glass?: { tint: readonly [number, number, number]; alpha: number };
}

/** Sizes shared by every plan interior (CONFIG.planInterior and CONFIG.elevator). */
export interface InteriorDims {
  snapPx: number;
  doorHeight: number;
  windowSill: number;
  windowHead: number;
  halfWall: number;
  rail: number;
  railThickness: number;
  landing: number;
  /** Highest step, and deepest one unless the stair says otherwise. */
  riser: number;
  tread: number;
  elevatorWidth: number;
  elevatorHeight: number;
  elevatorDepth: number;
  elevatorMargin: number;
  /** Reach of a lamp, meters, unless the plan says otherwise. */
  lightRange: number;
  /** Least lampLight in a room. */
  roomLight: number;
  casing: number;
  /** Room number plaques: size, height of the middle above the floor, and space between plaque and door frame, meters. */
  sign: { width: number; height: number; y: number; gap: number; clear: number };
}

export interface Piece extends UwRect {
  fullHeightGlass?: boolean;
  color?: Color;
  /** Rails round an open steel stair match it. */
  finish?: GuardFinish;
  kind: "wall" | "sill" | "exteriorWindow" | "glass" | "door" | "rail";
  /** Above the floor it belongs to. */
  y: number;
  h: number;
}

/** A stretch of a slanted or curved wall, as a convex outline. */
export interface SlantPiece extends Pick<Piece, "fullHeightGlass" | "kind" | "y" | "h"> {
  points: Uw[];
  /** Its middle line, and how thick it is across that. */
  run: readonly [Uw, Uw];
  depth: number;
}

export interface LayoutFloor {
  id: string;
  y: number;
  height: number;
  frame: PlanFrame;
  slabs: UwRect[];
  slabPolygons: Uw[][];
  openAbove: UwRect[];
  canopy: UwRect[];
  trim: (PlanFixture & UwRect)[];
  pieces: Piece[];
  slanted: SlantPiece[];
  /** Furniture and other solid outlines people cannot walk through. */
  solids: { points: Uw[]; y: number; h: number }[];
  furniture: (Omit<FurniturePart, "points" | "seat"> & { points: Uw[] })[];
  /** Seats of the furniture: middle, unit direction faced, height above the floor. */
  seats: { at: Uw; facing: Uw; height: number; table?: { ahead: number; top: number }; toilet?: true; /** Of the tier it stands on. `height` counts from there. */ rise: number }[];
  /** Doors of toilet stalls, which hang from the start of `along`. `height`: their top above the floor, `gap`: the space under them. */
  stallDoors: { centre: Uw; along: Uw; into: Uw; width: number; height: number; gap: number; color: Color }[];
  rooms: { name: string; at: Uw }[];
  /** Middles of the doorways, open gaps and exits. */
  doors: Uw[];
  /** Named doors use the interaction key. */
  hinged: { name: string; centre: Uw; /** Unit direction of the wall. */ along: Uw; width: number; height: number }[];
  /** Room doors with a leaf. `hang` is the end of `along` the leaf hangs from, 0 for a pair, and `into` the unit direction it swings. */
  swings: { centre: Uw; along: Uw; into: Uw; hang: -1 | 0 | 1; width: number; height: number; /** Of the wall. */ thick: number }[];
  /** Middles of the room number plaques on the wall face, the unit direction they face and their height above the floor. */
  signs: { text: string; at: Uw; facing: Uw; y: number }[];
  /** Lamps, with a height above the floor where one is given. */
  lights: { at: Uw; height?: number; /** The ceiling already draws its lamps. */ unseen?: boolean }[];
}

/** `open` says which of the two sides in `across` have no wall. */
export interface LayoutFlight { axis: "u" | "w"; a0: number; y0: number; a1: number; y1: number; across: [number, number]; open: [boolean, boolean]; steps: number }
/** A stretch of a landing's edge where no flight meets it. */
export interface LandingEdge { from: Uw; to: Uw; open: boolean }

export interface LayoutStair {
  /** Indices into floors. */
  from: number;
  to: number;
  shape: PlanStair["shape"];
  openSteel?: GuardFinish;
  runner?: StairRunner;
  cheek?: number;
  well: UwRect;
  flights: LayoutFlight[];
  runs?: (StairRun<Uw> & { y0: number; y1: number; open: [boolean, boolean]; /** Of the landing. */ edges: LandingEdge[] })[];
  landing?: { rect: UwRect; y: number; edges: LandingEdge[] };
  core?: "wall" | "rail";
  handrails: boolean;
  /** Nothing comes up from below, so the space under the first flight is shut off. */
  closed: boolean;
  /** Another stair comes up below it in the same well, so there is no floor to walk under it. */
  stacked: boolean;
  /** Walking route from the lower floor to the upper one. */
  path: Uw[];
}

export interface LayoutExit { floor: number; name: string; at: Uw; inward: Uw; width: number; /** Half the wall thickness. */ face: number; /** Floor height inside the door above its storey. */ rise: number }
export interface LayoutElevator { car: string; at: Uw; out: Uw; width: number; floors: number[]; /** How far out from `at` the wall stands on each of those floors, meters: their drawings never line up exactly. */ faces: number[]; /** Its corners. */ shaft: Uw[] }

export interface InteriorLayout {
  floors: LayoutFloor[];
  stairs: LayoutStair[];
  elevators: LayoutElevator[];
  exits: LayoutExit[];
  lightRange: number;
  /** Mistakes in the data found while laying it out. */
  problems: string[];
}

const FACINGS: readonly Facing[] = ["+u", "+w", "-u", "-w"]; // clockwise
const VECTORS: Record<Facing, Uw> = { "+u": [1, 0], "+w": [0, 1], "-u": [-1, 0], "-w": [0, -1] };
const SIDES: readonly Side[] = ["top", "right", "bottom", "left"];
/** Walls stop this far under the floor above, so their tops never flicker through it. */
const UNDER_FLOOR = 0.005;
/** How far before and after a stair the walking route starts and ends. */
const STAIR_STEP_OFF = 0.4;

export const rightOf = ([du, dw]: Uw): Uw => [0 - dw, du];
const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];

/** The grid direction a side of the screenshot faces. */
export const dirOf = (frame: PlanFrame, side: Side): Uw => VECTORS[FACINGS[(FACINGS.indexOf(frame.top) + SIDES.indexOf(side)) % 4]!];

export function toUw(frame: PlanFrame, [x, y]: PlanPoint): Uw {
  const up = VECTORS[frame.top], right = rightOf(up);
  const dx = (x - frame.px[0]) / frame.pxPerM, dy = (frame.px[1] - y) / frame.pxPerM;
  return [frame.uw[0] + up[0] * dy + right[0] * dx, frame.uw[1] + up[1] * dy + right[1] * dx];
}

export function toPlanPx(frame: PlanFrame, [u, w]: Uw): [number, number] {
  const up = VECTORS[frame.top], right = rightOf(up);
  const du = u - frame.uw[0], dw = w - frame.uw[1];
  return [frame.px[0] + (du * right[0] + dw * right[1]) * frame.pxPerM, frame.px[1] - (du * up[0] + dw * up[1]) * frame.pxPerM];
}

export function rectUw(frame: PlanFrame, [x0, x1, y0, y1]: PlanRect): UwRect {
  const a = toUw(frame, [x0, y0]), b = toUw(frame, [x1, y1]);
  return { u: span(a[0], b[0]), w: span(a[1], b[1]) };
}

export const inRect = (r: UwRect, [u, w]: Uw, pad = 0): boolean => u > r.u[0] - pad && u < r.u[1] + pad && w > r.w[0] - pad && w < r.w[1] + pad;
const overlaps = (a: UwRect, b: UwRect): boolean => a.u[0] < b.u[1] - 0.05 && b.u[0] < a.u[1] - 0.05 && a.w[0] < b.w[1] - 0.05 && b.w[0] < a.w[1] - 0.05;

/** A rect from a span along one grid axis and a span across it. */
const axisRect = (axis: "u" | "w", along: [number, number], across: [number, number]): UwRect => (axis === "u" ? { u: along, w: across } : { u: across, w: along });

const OPENING_END_TOLERANCE = 0.1; // meters

/** Whether a point is inside a polygon or within `pad` of its edge. */
export function nearPolygon(polygon: readonly Uw[], [u, w]: Uw, pad = 0): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [au, aw] = polygon[i]!, [bu, bw] = polygon[j]!;
    if ((aw > w) !== (bw > w) && u < au + (bu - au) * (w - aw) / (bw - aw)) inside = !inside;
    if (pad && Math.hypot(...minus([u, w], onSegment([u, w], [au, aw], [bu, bw]))) < pad) return true;
  }
  return inside;
}
const minus = (a: PlanPoint, b: PlanPoint): Uw => [a[0] - b[0], a[1] - b[1]];
const lerp = (a: PlanPoint, b: PlanPoint, t: number): Uw => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The point of segment ab nearest to p. */
function onSegment(p: PlanPoint, a: PlanPoint, b: PlanPoint): Uw {
  const [du, dw] = minus(b, a), length2 = du * du + dw * dw;
  return length2 ? lerp(a, b, Math.min(1, Math.max(0, ((p[0] - a[0]) * du + (p[1] - a[1]) * dw) / length2))) : [a[0], a[1]];
}

interface Lift { at: Uw; out: Uw; width: number; label: string; found: boolean; face: number }

type Put = (a: number, b: number, y: number, h: number, kind: Piece["kind"], depth?: number, fullHeightGlass?: boolean) => void;
interface Opening extends Pick<PlanOpening, "a" | "b" | "name" | "head" | "out" | "glazed" | "rise" | "hinge" | "into" | "sign"> { kind: PlanOpening["kind"] | "lift" }
/** A wall as a line measured in meters from some origin, whatever its shape. */
interface WallRun {
  wall: Pick<PlanWall, "style" | "height">;
  thick: number;
  /** Where the solid part starts and stops. */
  ends: readonly [number, number];
  openings: Opening[];
  put: Put;
  /** A flat leaf across an opening. */
  leaf: Put;
  /** Middle of a stretch, the unit direction along it and the unit normal. */
  middle: (a: number, b: number) => { at: Uw; along: Uw; normal: Uw; width: number };
  where: (o: Opening) => string;
}

const openingProblem = (floor: LayoutFloor, o: PlanOpening): string => `floor ${floor.id}: a ${o.kind} at pixels ${o.a} to ${o.b} is off the end of its wall`;

/** Where a plaque fits once every wall stands: beside the door, on the side away from the hinge if it can, else over the door. */
interface SignSpot { floor: LayoutFloor; text: string; at: Uw; along: Uw; facing: Uw; half: number; face: number; head: number; hang: -1 | 0 | 1 }

function placeSign({ floor, text, at, along, facing, half, face, head, hang }: SignSpot, { sign, casing }: InteriorDims): void {
  const wallAt = (p: Uw, y: number): boolean => {
    const covers = (w: { y: number; h: number; kind: Piece["kind"] }): boolean => w.kind !== "rail" && w.kind !== "door" && w.y < y && w.y + w.h > y;
    return floor.pieces.some((w) => covers(w) && inRect(w, p)) || floor.slanted.some((w) => covers(w) && nearPolygon(w.points, p));
  };
  const beside = half + casing + sign.gap + sign.width / 2, first = hang > 0 ? -1 : 1;
  for (const [shift, y] of [[first * beside, sign.y], [-first * beside, sign.y], [0, head + casing + sign.gap + sign.height / 2]] as const) {
    const middle = offset(at, along, shift);
    const fits = [-1, 0, 1].every((s) => {
      const p = offset(middle, along, s * sign.width / 2);
      return wallAt(p, y) && !wallAt(offset(p, facing, face + sign.clear), y);
    });
    if (!fits) continue;
    floor.signs.push({ text, at: offset(middle, facing, face), facing, y });
    return;
  }
}

/** Cuts one wall into its solid pieces and records its doors and exits. */
function cutWall({ wall, thick, ends, openings, put, leaf, middle, where }: WallRun, floor: LayoutFloor, index: number, dims: InteriorDims, exits: LayoutExit[], problems: string[], signs: SignSpot[]): void {
  const top = Math.min(wall.height ?? Infinity, floor.height - UNDER_FLOOR);
  const full = wall.style === "half" ? dims.halfWall : wall.style === "rail" ? dims.rail : top;
  const kind: Piece["kind"] = wall.style === "rail" ? "rail" : wall.style === "glass" ? "glass" : "wall";
  const low = wall.style === "half" || wall.style === "rail"; // nothing above an opening in these
  openings.sort((p, q) => p.a - q.a);

  let from = ends[0];
  for (const [n, o] of openings.entries()) {
    if (n && o.a < openings[n - 1]!.b - 0.02) problems.push(`floor ${floor.id}: two openings overlap at ${where(o)}`);
    put(from, o.a, 0, full, kind);
    from = Math.max(from, o.b);
    const { at, along, normal, width } = middle(o.a, o.b);
    if (o.kind === "door" || o.kind === "open" || o.kind === "exit") floor.doors.push(at);
    /** The way across the wall toward a side of the plan. */
    const toward = (side: Side, what: string): Uw => {
      const way = dirOf(floor.frame, side), facing = normal[0] * way[0] + normal[1] * way[1];
      if (Math.abs(facing) < 0.1) problems.push(`floor ${floor.id}: ${what} faces along its own wall`);
      return facing > 0 ? normal : [0 - normal[0], 0 - normal[1]];
    };
    const hang = o.hinge === "a" ? -1 : o.hinge === "b" ? 1 : 0;
    if (o.sign) signs.push({ floor, text: o.sign.text, at, along, facing: toward(o.sign.on, `sign "${o.sign.text}"`), half: width / 2, face: thick / 2, head: o.kind === "door" ? o.head ?? dims.doorHeight : dims.doorHeight, hang });
    if (low || o.kind === "open") continue;
    if (o.kind === "fullGlass") {
      put(o.a, o.b, 0, top, "glass", thick / 4, true);
      continue;
    }
    if (o.kind === "window" || o.kind === "exteriorWindow") {
      const head = Math.min(o.head ?? dims.windowHead, top);
      put(o.a, o.b, 0, dims.windowSill, "sill");
      put(o.a, o.b, dims.windowSill, head - dims.windowSill, o.kind === "window" ? "glass" : o.kind, thick / 4);
      put(o.a, o.b, head, top - head, "wall");
      continue;
    }
    const head = o.kind === "lift" ? dims.elevatorHeight : o.kind === "door" ? o.head ?? dims.doorHeight : dims.doorHeight;
    if (o.kind === "door" && o.name) floor.hinged.push({ name: o.name, centre: at, along, width: o.b - o.a, height: head });
    else if (o.kind === "door" && o.hinge) {
      if (o.into) floor.swings.push({ centre: at, along, into: toward(o.into, `door at ${where(o)}`), hang, width, height: head, thick });
      else problems.push(`floor ${floor.id}: door at ${where(o)} has a hinge but no side to swing into`);
    }
    if (o.kind === "exit" && o.glazed) put(o.a, o.b, 0, top, "glass", thick / 4, true);
    else put(o.a, o.b, head, top - head, "wall");
    if (o.kind === "shut") leaf(o.a, o.b, 0, dims.doorHeight, "door", thick / 3);
    if (o.kind !== "exit") continue;
    if (!o.glazed) leaf(o.a, o.b, 0, dims.doorHeight, "door", thick / 3);

    const name = o.name ?? "Exit";
    const side = (s: number): boolean => {
      const p: Uw = [at[0] + normal[0] * s, at[1] + normal[1] * s];
      return floor.slabs.some((r) => inRect(r, p));
    };
    const step = thick / 2 + 0.5;
    let inward: Uw | undefined;
    if (o.out) {
      const out = toward(o.out, `exit "${name}"`);
      inward = [0 - out[0], 0 - out[1]];
    } else if (side(step) !== side(-step)) {
      inward = side(step) ? normal : [0 - normal[0], 0 - normal[1]];
    } else problems.push(`floor ${floor.id}: cannot tell which side of exit "${name}" is outdoors, set out`);
    if (inward) exits.push({ floor: index, name, at, inward, width: o.b - o.a, face: thick / 2, rise: o.rise ?? 0 });
  }
  put(from, ends[1], 0, full, kind);
}

function wallPieces(wall: PlanWall & { meetFrom?: number; meetTo?: number }, floor: LayoutFloor, index: number, lifts: Lift[], dims: InteriorDims, exits: LayoutExit[], problems: string[], signs: SignSpot[]): void {
  const { frame } = floor, scale = frame.pxPerM;
  const point = (p: number): Uw => toUw(frame, wall.dir === "x" ? [p, wall.at] : [wall.at, p]);
  const start = point(wall.from), end = point(wall.to);
  const axis: "u" | "w" = Math.abs(end[0] - start[0]) > Math.abs(end[1] - start[1]) ? "u" : "w";
  const i = axis === "u" ? 0 : 1;
  const at = start[1 - i]!, thick = wall.t / scale;
  const [lo, hi] = span(start[i]!, end[i]!);
  // Ends that meet a crossing wall reach almost to its far face: corners close without two faces flickering.
  const grow = [wall.meetFrom, wall.meetTo].map((meet) => (meet ? meet / 2 / scale - UNDER_FLOOR : 0));
  const ends: [number, number] = start[i]! <= end[i]! ? [lo - grow[0]!, hi + grow[1]!] : [lo - grow[1]!, hi + grow[0]!];
  const put: Put = (a, b, y, h, kind, depth = thick, fullHeightGlass = false) => {
    if (b - a > 0.02 && h > 0.02) floor.pieces.push({ ...axisRect(axis, [a, b], [at - depth / 2, at + depth / 2]), y, h, kind, fullHeightGlass });
  };
  const openings = (wall.openings ?? []).map((o): Opening => {
    const [a, b] = span(point(o.a)[i]!, point(o.b)[i]!);
    if (a < lo - OPENING_END_TOLERANCE || b > hi + OPENING_END_TOLERANCE) problems.push(openingProblem(floor, o));
    // The grid can run the other way than the pixels do.
    const flipped = point(o.a)[i]! > point(o.b)[i]! && o.hinge !== "both" && o.hinge;
    return { ...o, a, b, ...(flipped ? { hinge: flipped === "a" ? "b" as const : "a" as const } : {}) };
  });
  for (const lift of lifts) {
    const along = lift.at[i]!;
    if (lift.out[i] !== 0 || Math.abs(lift.at[1 - i]! - at) > dims.snapPx / scale || along < lo || along > hi) continue;
    lift.face = Math.max(lift.found ? lift.face : -Infinity, (at - lift.at[1 - i]!) * lift.out[1 - i]! + thick / 2);
    lift.found = true;
    openings.push({ a: along - lift.width / 2, b: along + lift.width / 2, kind: "lift", name: lift.label });
  }
  cutWall({
    wall, thick, ends, openings, put, leaf: put,
    middle: (a, b) => ({ at: axis === "u" ? [(a + b) / 2, at] : [at, (a + b) / 2], along: axis === "u" ? [1, 0] : [0, 1], normal: axis === "u" ? [0, 1] : [1, 0], width: b - a }),
    where: (o) => `${axis} ${o.a.toFixed(1)} m`,
  }, floor, index, dims, exits, problems, signs);
}

/** Where a wall end that nearly touches a slanted wall should stop: on its middle line. */
function ontoPath(wall: PlanWall, side: "from" | "to", paths: readonly PlanPathWall[], reach: number, allowed: (wall: PlanWall, side: "from" | "to", at: number) => boolean): number {
  const end = wall[side], i = wall.dir === "x" ? 0 : 1;
  let best = end, gap = reach;
  for (const { points } of paths) for (let k = 1; k < points.length; k++) {
    const a = points[k - 1]!, b = points[k]!, across = b[1 - i]! - a[1 - i]!;
    const t = across ? (wall.at - a[1 - i]!) / across : NaN;
    if (!(t >= 0 && t <= 1)) continue;
    const at = a[i]! + t * (b[i]! - a[i]!);
    if (Math.abs(at - end) > gap || !allowed(wall, side, at)) continue;
    best = at;
    gap = Math.abs(at - end);
  }
  return best;
}

const offset = (p: Uw, n: Uw, by: number): Uw => [p[0] + n[0] * by, p[1] + n[1] * by];
/** Corners of the round post that closes the notch where a slanted wall meets another at an angle. */
const POST_SIDES = 12;
/** A lift faces out of a slanted wall when it is within about 6 degrees of square to it. */
const LIFT_SQUARE = 0.1;
/** Sharp bends stop their mitred corner this many half thicknesses out. */
const MAX_MITRE = 3;

function pathPieces(wall: PlanPathWall, floor: LayoutFloor, index: number, walls: readonly PlanWall[], paths: readonly PlanPathWall[], lifts: Lift[], dims: InteriorDims, exits: LayoutExit[], problems: string[], signs: SignSpot[]): void {
  const { frame } = floor, scale = frame.pxPerM, thick = wall.t / scale;
  const drawn = wall.points.filter((p, i) => !i || Math.hypot(...minus(p, wall.points[i - 1]!)) > 0);
  if (drawn.length < 2) {
    problems.push(`floor ${floor.id}: a slanted wall needs two different points`);
    return;
  }
  const last = drawn.length - 1;
  // Join the ends to the walls they nearly touch.
  const joined = [0, last].map((k) => {
    const end = drawn[k]!;
    let best: Uw | undefined, gap = dims.snapPx;
    for (const w of walls) {
      const near = onSegment(end, w.dir === "x" ? [w.from, w.at] : [w.at, w.from], w.dir === "x" ? [w.to, w.at] : [w.at, w.to]);
      const d = Math.hypot(...minus(end, near));
      if (d <= gap) [best, gap] = [near, d];
    }
    return best;
  });
  const pixels = drawn.map((p, k): PlanPoint => (k === 0 ? joined[0] : k === last ? joined[1] : undefined) ?? p);
  // Openings are counted from the first point as it was drawn.
  const shift = Math.hypot(...minus(pixels[1]!, pixels[0]!)) - Math.hypot(...minus(drawn[1]!, drawn[0]!));
  const line = pixels.map((p) => toUw(frame, p));
  const steps = line.slice(1).map((p, k) => {
    const [du, dw] = minus(p, line[k]!), length = Math.hypot(du, dw);
    return { length, along: [du / length, dw / length] as Uw, normal: [0 - dw / length, du / length] as Uw };
  });
  const starts = steps.map((_, k) => steps.slice(0, k).reduce((sum, s) => sum + s.length, 0));
  const total = starts[last - 1]! + steps[last - 1]!.length;
  const stepAt = (s: number): number => Math.max(0, starts.filter((from) => from <= s).length - 1);
  const point = (s: number, k = stepAt(s)): Uw => offset(line[k]!, steps[k]!.along, s - starts[k]!);
  /** Direction and length of the slanted joint at bend k, per meter of offset. */
  const mitre = (k: number): Uw => {
    const p = steps[k - 1]!.normal, q = steps[k]!.normal, sum: Uw = [p[0] + q[0], p[1] + q[1]];
    const length = Math.hypot(...sum) || 1, m: Uw = [sum[0] / length, sum[1] / length];
    const by = Math.min(MAX_MITRE, 1 / Math.max(0.01, m[0] * p[0] + m[1] * p[1]));
    return [m[0] * by, m[1] * by];
  };
  const add = (p: Uw, q: Uw, across: readonly [Uw, Uw], y: number, h: number, kind: Piece["kind"], depth: number, fullHeightGlass: boolean): void => {
    floor.slanted.push({ points: [offset(p, across[0], depth / 2), offset(q, across[1], depth / 2), offset(q, across[1], -depth / 2), offset(p, across[0], -depth / 2)], run: [p, q], depth, y, h, kind, fullHeightGlass });
  };
  const put: Put = (a, b, y, h, kind, depth = thick, fullHeightGlass = false) => {
    if (b - a <= 0.02 || h <= 0.02) return;
    const cuts = [a, ...starts.filter((s) => s > a + 1e-6 && s < b - 1e-6), b];
    for (let i = 1; i < cuts.length; i++) {
      const p = cuts[i - 1]!, q = cuts[i]!, k = stepAt((p + q) / 2), { normal } = steps[k]!;
      add(point(p, k), point(q, k), [i > 1 ? mitre(k) : normal, i < cuts.length - 1 ? mitre(k + 1) : normal], y, h, kind, depth, fullHeightGlass);
    }
  };
  const middle: WallRun["middle"] = (a, b) => {
    const p = point(a), q = point(b), [du, dw] = minus(q, p), length = Math.hypot(du, dw);
    return { at: lerp(p, q, 0.5), along: [du / length, dw / length], normal: [0 - dw / length, du / length], width: length };
  };
  const leaf: Put = (a, b, y, h, kind, depth = thick, fullHeightGlass = false) => {
    const { normal } = middle(a, b);
    add(point(a), point(b), [normal, normal], y, h, kind, depth, fullHeightGlass);
  };
  const openings = (wall.openings ?? []).map((o): Opening => {
    const [a, b] = span((o.a + shift) / scale, (o.b + shift) / scale);
    if (a < -OPENING_END_TOLERANCE || b > total + OPENING_END_TOLERANCE) problems.push(openingProblem(floor, o));
    return { ...o, a: Math.max(0, a), b: Math.min(total, b) };
  });
  for (const lift of lifts) for (const [k, { along, length }] of steps.entries()) {
    const [du, dw] = minus(lift.at, line[k]!), past = du * along[0] + dw * along[1];
    const square = Math.abs(lift.out[0] * along[0] + lift.out[1] * along[1]) < LIFT_SQUARE;
    if (lift.found || !square || past < 0 || past > length || Math.abs(du * along[1] - dw * along[0]) > dims.snapPx / scale) continue;
    lift.found = true;
    lift.face = thick / 2 - du * lift.out[0] - dw * lift.out[1];
    openings.push({ a: starts[k]! + past - lift.width / 2, b: starts[k]! + past + lift.width / 2, kind: "lift", name: lift.label });
  }
  cutWall({ wall, thick, ends: [0, total], openings, put, leaf, middle, where: (o) => `${o.a.toFixed(1)} m along a slanted wall` }, floor, index, dims, exits, problems, signs);
  if (wall.style === "glass" || wall.style === "rail") return;
  const height = wall.style === "half" ? dims.halfWall : Math.min(wall.height ?? Infinity, floor.height - UNDER_FLOOR);
  for (const [k, end] of [line[0]!, line[last]!].entries()) {
    const corner = pixels[k ? last : 0]!;
    const meets = joined[k] ?? paths.find((p) => p !== wall && [p.points[0]!, p.points[p.points.length - 1]!].some((q) => Math.hypot(...minus(q, corner)) <= dims.snapPx));
    if (!meets) continue;
    const points = Array.from({ length: POST_SIDES }, (_, i): Uw => {
      const turn = i / POST_SIDES * 2 * Math.PI;
      return [end[0] + Math.cos(turn) * thick / 2, end[1] + Math.sin(turn) * thick / 2];
    });
    floor.slanted.push({ points, run: [end, end], depth: thick, y: 0, h: height, kind: "wall" });
  }
}

/** Whether a wall or window rises to `top` beside most of a line on a floor, `out` being the way to look from it. `top` is above the floor, at each end. */
function walled(floor: LayoutFloor, from: Uw, to: Uw, out: Uw, top: Uw): boolean {
  const count = 10, ceiling = floor.height - UNDER_FLOOR * 2;
  let covered = 0;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count, need = Math.min(top[0] + (top[1] - top[0]) * t, ceiling);
    const tall = (p: { y: number; h: number; kind: Piece["kind"] }): boolean => p.kind !== "rail" && p.y + p.h >= need;
    const at = [0.02, 0.08, 0.14].map((d): Uw => [from[0] + (to[0] - from[0]) * t + out[0] * d, from[1] + (to[1] - from[1]) * t + out[1] * d]);
    if (at.some((p) => floor.pieces.some((w) => tall(w) && inRect(w, p)) || floor.slanted.some((w) => tall(w) && nearPolygon(w.points, p)))) covered++;
  }
  return covered >= count * WALLED_SHARE;
}

/** Unit direction square to a line, away from `inner`. */
function outward(a: Uw, b: Uw, inner: Uw): Uw {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), out: Uw = [(b[1] - a[1]) / length, (a[0] - b[0]) / length];
  return (inner[0] - a[0]) * out[0] + (inner[1] - a[1]) * out[1] > 0 ? [-out[0], -out[1]] : out;
}

/** The stretches of a landing's outline that need a railing or a handrail: all but where the flights come in. */
function landingEdges(outline: readonly Uw[], flights: readonly Edge<Uw>[], floor: LayoutFloor, top: number): LandingEdge[] {
  const step = 0.05, reach = 0.15, shortest = 0.3;
  const inside: Uw = [outline.reduce((sum, p) => sum + p[0], 0) / outline.length, outline.reduce((sum, p) => sum + p[1], 0) / outline.length];
  return outline.flatMap((a, i) => {
    const b = outline[(i + 1) % outline.length]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.round(length / step));
    const at = (n: number): Uw => [a[0] + (b[0] - a[0]) * n / count, a[1] + (b[1] - a[1]) * n / count];
    const free = Array.from({ length: count }, (_, n) => !flights.some(([p, q]) => Math.hypot(...minus(at(n + 0.5), onSegment(at(n + 0.5), p, q))) < reach));
    const out: LandingEdge[] = [];
    for (let from = 0, n = 0; n <= count; n++) {
      if (free[n]) continue;
      if ((n - from) * length / count >= shortest) {
        const ends = [at(from), at(n)] as const;
        out.push({ from: ends[0], to: ends[1], open: !walled(floor, ...ends, outward(...ends, inside), [top, top]) });
      }
      from = n + 1;
    }
    return out;
  });
}

/** How far the flights of a straight or switchback stair reach. A flight is as long as its steps are deep, and no shorter
 * than the one below it in the same well, whose opening it stands over. The rest of the well is floor at the foot of the stair. */
function flightLength(stair: PlanStair, plan: InteriorPlan, floors: LayoutFloor[], dims: InteriorDims): number {
  if (stair.shape === "turning") return 0;
  const low = floors.find((f) => f.id === stair.from)!, high = floors.find((f) => f.id === stair.to)!;
  const well = rectUw(low.frame, stair.rect), up = dirOf(low.frame, stair.up), axis = up[0] ? "u" : "w";
  const length = well[axis][1] - well[axis][0], width = well[axis === "u" ? "w" : "u"][1] - well[axis === "u" ? "w" : "u"][0];
  const room = stair.shape === "straight" ? length : length - Math.min(dims.landing, width / 2, length * 0.4);
  const flights = stair.shape === "straight" ? 1 : 2;
  const steps = Math.max(1, Math.ceil((high.y - low.y) / flights / dims.riser - 1e-6));
  const below = (plan.stairs ?? []).find((o) => o !== stair && o.to === stair.from && o.shape === stair.shape && floors.some((f) => f.id === o.from)
    && overlaps(rectUw(floors.find((f) => f.id === o.from)!.frame, o.rect), well));
  return Math.min(room, Math.max(steps * (stair.tread ?? dims.tread), below ? flightLength(below, plan, floors, dims) : 0));
}

function layoutStair(stair: PlanStair, floors: LayoutFloor[], from: number, to: number, dims: InteriorDims, run: number): LayoutStair {
  const low = floors[from]!, high = floors[to]!;
  const well = rectUw(low.frame, stair.rect);
  if (stair.shape === "turning") {
    const total = stair.runs.reduce((sum, run) => sum + run.steps, 0);
    const at = (p: PlanPoint) => toUw(low.frame, p);
    const edge = ([a, b]: Edge<PlanPoint>): Edge<Uw> => [at(a), at(b)];
    const middle = ([[u, w], [v, z]]: Edge<Uw>): Uw => [(u + v) / 2, (w + z) / 2];
    const path: Uw[] = [];
    let y = low.y;
    const runs = stair.runs.map((r, i) => {
      const start = edge(r.start), end = edge(r.end), y0 = y;
      y += (high.y - low.y) * r.steps / total;
      const a = middle(start), b = middle(end);
      const du = b[0] - a[0], dw = b[1] - a[1], t = STAIR_STEP_OFF / Math.hypot(du, dw);
      if (!i) path.push([a[0] - du*t, a[1] - dw*t]);
      path.push(a, b);
      const landing = r.landing && { outline: r.landing.outline.map(at), via: r.landing.via.map(at) };
      if (landing) path.push(...landing.via);
      if (i === stair.runs.length - 1) path.push([b[0] + du*t, b[1] + dw*t]);
      const top = (y: number): number => y - low.y + dims.rail, far = [...end], near = [...start];
      const open = ([0, 1] as const).map((n) => !walled(low, near[n]!, far[n]!, outward(near[n]!, far[n]!, near[1 - n]!), [top(y0), top(y)]));
      return { start, end, steps: r.steps, y0, y1: y, landing, open: [open[0]!, open[1]!] as [boolean, boolean], edges: [] as LandingEdge[] };
    });
    if (!stair.openSteel) for (const run of runs) if (run.landing) run.edges = landingEdges(run.landing.outline, runs.flatMap((r) => [r.start, r.end]), low, run.y1 - low.y + dims.rail);
    return { from, to, shape: stair.shape, openSteel: stair.openSteel, runner: stair.runner, cheek: stair.cheek, handrails: stair.handrails ?? true, well, closed: false, stacked: false, path, flights: [], runs };
  }
  const up = dirOf(low.frame, stair.up);
  const axis: "u" | "w" = up[0] !== 0 ? "u" : "w";
  const i = axis === "u" ? 0 : 1, sign = up[i]!;
  const across = well[axis === "u" ? "w" : "u"];
  const end = sign > 0 ? well[axis][1] : well[axis][0];
  const length = well[axis][1] - well[axis][0], width = across[1] - across[0];
  const depth = stair.shape === "straight" ? 0 : Math.min(dims.landing, width / 2, length * 0.4);
  const turn = end - sign * depth, entry = turn - sign * run;
  well[axis] = span(entry, end);
  const middle = (across[0] + across[1]) / 2;
  const point = (a: number, c: number): Uw => (axis === "u" ? [a, c] : [c, a]);
  const before = entry - sign * STAIR_STEP_OFF;
  const flight = (a0: number, y0: number, a1: number, y1: number, across: [number, number]): LayoutFlight => {
    const top = (y: number): number => y - low.y + dims.rail;
    const open = ([-1, 1] as const).map((side, n) => !walled(low, point(a0, across[n]!), point(a1, across[n]!), point(0, side), [top(y0), top(y1)]));
    return { axis, a0, y0, a1, y1, across, open: [open[0]!, open[1]!], steps: Math.max(1, Math.ceil((y1 - y0) / dims.riser - 1e-6)) };
  };
  const base = { from, to, shape: stair.shape, openSteel: stair.openSteel, runner: stair.runner, handrails: stair.handrails ?? true, well, closed: false, stacked: false };
  if (stair.shape === "straight") {
    return {
      ...base,
      flights: [flight(entry, low.y, end, high.y, across)],
      path: [point(before, middle), point(entry, middle), point(end, middle), point(end + sign * STAIR_STEP_OFF, middle)],
    };
  }
  const half = (low.y + high.y) / 2;
  // +1 when the right hand side of someone climbing is the larger coordinate across.
  const rightSign = rightOf(up)[1 - i]!;
  const firstUpper = (stair.firstLane === "right") === (rightSign > 0);
  const lower: [number, number] = [across[0], middle], upper: [number, number] = [middle, across[1]];
  const first = firstUpper ? upper : lower, second = firstUpper ? lower : upper;
  const c1 = (first[0] + first[1]) / 2, c2 = (second[0] + second[1]) / 2;
  const far = end - (sign * depth) / 2;
  const guard = half - low.y + dims.rail;
  const core = stair.openSteel ? "rail" : stair.core ?? "wall";
  const flights = [flight(entry, low.y, turn, half, first), flight(turn, half, entry, high.y, second)];
  // The side between the flights has the wall, or is open.
  for (const f of flights) f.open[f.across[0] === middle ? 0 : 1] = core === "rail";
  return {
    ...base,
    core,
    flights,
    landing: {
      rect: axisRect(axis, span(turn, end), across), y: half,
      edges: ([[point(turn, across[0]), point(end, across[0]), point(0, -1)], [point(end, across[0]), point(end, across[1]), point(sign, 0)], [point(end, across[1]), point(turn, across[1]), point(0, 1)]] as const)
        .map(([a, b, out]) => ({ from: a, to: b, open: !walled(low, a, b, out, [guard, guard]) })),
    },
    path: [point(before, c1), point(entry, c1), point(far, c1), point(far, c2), point(entry, c2), point(before, c2)],
  };
}

/** How far into a switchback the wall between its flights starts. */
const WALL_START = 0.2;
/** Share of a stair's side that needs a wall beside it to go without a railing. */
const WALLED_SHARE = 0.8;
/** Underside of a flight below its slope, in risers. It clears the back of every step, on skewed flights too. */
export const SOFFIT_RISERS = 1.65;

/** Rails around the hole a stair leaves in the floor it arrives at, and the walls under it. */
function stairPieces(s: LayoutStair, floors: LayoutFloor[], all: readonly LayoutStair[], dims: InteriorDims): void {
  const low = floors[s.from]!, high = floors[s.to]!;
  const flight = s.flights[0]!, axis = flight.axis, other = axis === "u" ? "w" : "u";
  const along = s.well[axis], across = s.well[other];
  const sign = Math.sign(flight.a1 - flight.a0);
  const entry = flight.a0, end = sign > 0 ? along[1] : along[0];
  const t = dims.railThickness;
  const put = (floor: LayoutFloor, a: [number, number], c: [number, number], h: number, kind: Piece["kind"]): void => {
    floor.pieces.push({ ...axisRect(axis, a, c), y: 0, h, kind, finish: kind === "rail" ? s.openSteel : undefined });
  };
  const point = (a: number, c: number): Uw => (axis === "u" ? [a, c] : [c, a]);
  // No rail where the upper floor has a wall along the opening.
  const rail = (a: [number, number], c: [number, number], from: Uw, to: Uw, out: Uw): void => {
    if (!walled(high, from, to, out, [dims.rail, dims.rail])) put(high, a, c, dims.rail, "rail");
  };
  const next = all.find((o) => o.from === s.to && overlaps(o.well, s.well));
  rail(along, [across[0] - t, across[0]], point(along[0], across[0]), point(along[1], across[0]), point(0, -1));
  rail(along, [across[1], across[1] + t], point(along[0], across[1]), point(along[1], across[1]), point(0, 1));
  const entryEdge = span(entry, entry - sign * t);
  if (s.shape === "straight") {
    if (!next) rail(entryEdge, across, point(entry, across[0]), point(entry, across[1]), point(-sign, 0));
    return;
  }
  const second = s.flights[1]!, middle = (across[0] + across[1]) / 2, turn = flight.a1;
  if (!s.openSteel) rail(span(end, end + sign * t), across, point(end, across[0]), point(end, across[1]), point(sign, 0));
  if (!next) rail(entryEdge, flight.across, point(entry, flight.across[0]), point(entry, flight.across[1]), point(-sign, 0));
  if (s.core === "wall") {
    // The next flight up may put its own wall in the middle of this well: the rail stops where that starts.
    const above = next?.core === "wall" && next.flights[0]!.axis === axis ? next.flights[0]!.a0 + sign * WALL_START : turn;
    const stop = sign > 0 ? Math.min(turn, above) : Math.max(turn, above);
    if (sign * (stop - entry) > t) put(high, span(entry, stop), [middle - t / 2, middle + t / 2], dims.rail, "rail");
    put(low, span(entry + sign * WALL_START, turn), [middle - t / 2, middle + t / 2], low.height - UNDER_FLOOR, "wall");
  }
  // Shut the cupboard under the second flight, where the landing is too low to walk.
  if (s.closed && !s.openSteel) put(low, span(entry, entry + sign * t), second.across, second.y1 - low.y - SOFFIT_RISERS * (second.y1 - second.y0) / second.steps, "wall");
}

/** Lamp light at a point: 1 right under a lamp, fading to 0 at its range, summed over the lamps. Heights and walls do not count. */
export const lampLight = (at: Uw, lamps: readonly { at: Uw }[], range: number): number =>
  lamps.reduce((sum, l) => sum + Math.max(0, 1 - Math.hypot(l.at[0] - at[0], l.at[1] - at[1]) / range), 0);

export function layoutInterior(plan: InteriorPlan, dims: InteriorDims): InteriorLayout {
  const problems: string[] = [];
  if (plan.dimensions) dims = { ...dims, ...plan.dimensions };
  const lightRange = plan.lightRange ?? dims.lightRange;
  const exits: LayoutExit[] = [];
  const sorted = [...plan.floors].sort((a, b) => a.y - b.y);
  const indexOf = (id: string): number => sorted.findIndex((f) => f.id === id);
  if (new Set(sorted.map((f) => f.id)).size !== sorted.length) problems.push("two floors share an id");
  if (sorted.filter((f) => f.y === 0).length !== 1) problems.push("exactly one floor must have y 0");

  const floors: LayoutFloor[] = sorted.map((f, i) => {
    const frame = f.frame ?? plan.frame;
    const furniture = (f.furniture ?? []).flatMap((piece) => furnitureOnPlan(piece, frame.pxPerM));
    const onGrid = (points: readonly PlanPoint[]): Uw[] => points.map((point) => toUw(frame, point));
    const right = dirOf(frame, "right"), down = dirOf(frame, "bottom"), height = sorted[i + 1] ? sorted[i + 1]!.y - f.y : plan.storey;
    // A lamp hangs from the ceiling that is drawn over it, or it would light the room from above that ceiling.
    const lamp = (x: number, y: number, h?: number): LayoutFloor["lights"][number] => {
      const ceiling = finishAt(f, [x, y]).ceiling || undefined;
      return { at: toUw(frame, [x, y]), height: h ?? ceiling?.height, unseen: ceiling?.lights !== undefined };
    };
    const rooms = (f.rooms ?? []).map((r) => ({ name: r.name, at: toUw(frame, r.at) }));
    const lights = (f.lights ?? (f.rooms ?? []).map((r) => r.at)).map((p) => lamp(p[0], p[1], p[2]));
    // Lamps placed by hand can miss a room. It gets its own.
    for (const { at } of f.rooms ?? []) if (lampLight(toUw(frame, at), lights, lightRange) < dims.roomLight) lights.push(lamp(at[0], at[1]));
    return {
      id: f.id,
      y: f.y,
      height,
      frame,
      slabs: f.slabs.map((r) => rectUw(frame, r)),
      slabPolygons: (f.prisms ?? []).filter((p) => p.walkable).map((p) => onGrid(p.points)),
      slanted: [],
      solids: [...[...(f.prisms ?? []), ...columnPrisms(f.columns, frame.pxPerM, height)].filter((p) => (p.solid || p.glass) && !p.walkable && !p.tier), ...furniture.filter((p) => p.solid)]
        .map((p) => ({ points: onGrid(p.points), y: p.y, h: p.h })),
      furniture: furniture.filter((p) => !p.door).map(({ points, y, h, color, solid, unseen }) => ({ points: onGrid(points), y, h, color, solid, unseen })),
      seats: furniture.flatMap(({ points, y, h, seat }) => {
        if (!seat) return [];
        const middle = points.reduce(([a, b], [x, z]): PlanPoint => [a + x / points.length, b + z / points.length], [0, 0]);
        const [x, z] = seat.facing;
        return [{ at: toUw(frame, middle), facing: [right[0] * x + down[0] * z, right[1] * x + down[1] * z] as Uw, height: y + h - (seat.rise ?? 0), table: seat.table, toilet: seat.toilet, rise: seat.rise ?? 0 }];
      }),
      stallDoors: furniture.flatMap(({ points, y, h, color, door }) => {
        if (!door) return [];
        const [a, b, c] = onGrid(points) as [Uw, Uw, Uw], width = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, z] = door.into;
        return [{ centre: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2] as Uw, along: [(b[0] - a[0]) / width, (b[1] - a[1]) / width] as Uw, into: [right[0] * x + down[0] * z, right[1] * x + down[1] * z] as Uw, width, height: y + h, gap: y, color }];
      }),
      openAbove: (f.openAbove ?? []).map((r) => rectUw(frame, r)),
      canopy: (f.canopy ?? []).map((r) => rectUw(frame, r)),
      trim: (f.fixtures ?? []).filter((p) => p.surface !== "solid").map((p) => ({ ...p, ...rectUw(frame, p.rect) })),
      pieces: (f.fixtures ?? []).filter((p) => p.surface === "solid").map((p) => ({
        ...rectUw(frame, p.rect), kind: "wall", y: p.y, h: p.h, color: p.color,
      })),
      rooms,
      doors: [], hinged: [], swings: [], signs: [],
      lights,
    };
  });

  const elevators: LayoutElevator[] = [];
  const lifts = floors.map((): Lift[] => []);
  const cars = plan.elevators ?? [];
  for (const e of cars) {
    const listed = e.floors.map(indexOf);
    const singleStop = listed.length === 1 && !cars.some(other => other !== e && other.car === e.car && other.floors.length);
    if (!listed.length || listed.some((n) => n < 0) || singleStop) {
      problems.push(`elevator ${e.car}: needs at least two floors that exist`);
      continue;
    }
    if (e.floors.some((id) => !/^(B|[1-9])$/.test(id))) problems.push(`elevator ${e.car}: floor ids must be B or 1 to 9`);
    const frame = floors[listed[0]!]!.frame;
    const at = toUw(frame, e.at), faces = dirOf(frame, e.faces), side = rightOf(faces), width = e.width ?? dims.elevatorWidth;
    const turn = (e.turn ?? 0) * Math.PI / 180;
    const out: Uw = turn ? [faces[0] * Math.cos(turn) + side[0] * Math.sin(turn), faces[1] * Math.cos(turn) + side[1] * Math.sin(turn)] : faces;
    const half = width / 2 + dims.elevatorMargin;
    const corner = (along: number, back: number): Uw => [at[0] - out[1] * along - out[0] * back, at[1] + out[0] * along - out[1] * back];
    const shaft = [corner(-half, 0), corner(half, 0), corner(half, dims.elevatorDepth), corner(-half, dims.elevatorDepth)];
    const stops = listed.map((): Lift => ({ at, out, width, label: e.car, found: false, face: 0 }));
    for (const [i, n] of listed.entries()) lifts[n]!.push(stops[i]!);
    elevators.push({ car: e.car, at, out, width, floors: listed, get faces() { return stops.map((s) => s.face); }, shaft });
  }

  const signs: SignSpot[] = [];
  sorted.forEach((f, n) => {
    const floor = floors[n]!;
    const tolerance = OPENING_END_TOLERANCE * floor.frame.pxPerM;
    const paths = f.paths ?? [];
    const keepsOpenings = (wall: PlanWall, side: "from" | "to", at: number): boolean => {
      const other = wall[side === "from" ? "to" : "from"];
      const sign = wall[side] <= other ? 1 : -1;
      return !wall.openings?.some(({ a, b }) => {
        const edge = Math.min(sign * a, sign * b);
        return (edge < sign * at - tolerance) !== (edge < sign * wall[side] - tolerance);
      });
    };
    const walls = snapWalls(f.walls, dims.snapPx, keepsOpenings).map((wall) => ({
      ...wall,
      from: wall.meetFrom ? wall.from : ontoPath(wall, "from", paths, dims.snapPx, keepsOpenings),
      to: wall.meetTo ? wall.to : ontoPath(wall, "to", paths, dims.snapPx, keepsOpenings),
    }));
    for (const wall of walls) wallPieces(wall, floor, n, lifts[n]!, dims, exits, problems, signs);
    for (const path of paths) pathPieces(path, floor, n, walls, paths, lifts[n]!, dims, exits, problems, signs);
    for (const lift of lifts[n]!) if (!lift.found) problems.push(`floor ${f.id}: elevator ${lift.label} has no wall at its doors`);
  });
  for (const spot of signs) placeSign(spot, dims);

  const stairs: LayoutStair[] = [];
  for (const s of plan.stairs ?? []) {
    const from = indexOf(s.from), to = indexOf(s.to);
    if (from < 0 || to !== from + 1) problems.push(`stair ${s.from} to ${s.to}: must join one floor to the next one up`);
    else if (s.shape === "turning" && (!s.runs.length || s.runs.some((r, i) =>
      !Number.isInteger(r.steps) || r.steps < 1 || (i < s.runs.length - 1 && !r.landing)
      || r.start.some((a, j) => a[0] === r.end[j]![0] && a[1] === r.end[j]![1])))) {
      problems.push(`stair ${s.from} to ${s.to}: invalid flights or missing landing`);
    } else stairs.push(layoutStair(s, floors, from, to, dims, flightLength(s, plan, floors, dims)));
  }
  for (const s of stairs) s.stacked = stairs.some((o) => o.to === s.from && overlaps(o.well, s.well));
  for (const s of stairs) s.closed = !s.runs && !s.stacked;
  for (const s of stairs) if (!s.runs) stairPieces(s, floors, stairs, dims);

  return { floors, stairs, elevators, exits, lightRange, problems };
}
