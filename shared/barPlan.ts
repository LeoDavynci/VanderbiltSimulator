// The words a bar's floor plan is written in: walls with openings, floor plates, stairs and rails, in local meters. x runs along the sidewalk from
// the left edge of the front as you face it, b runs back from the front wall, y is up from the sidewalk floor. The same x and b describe the
// outside, so doors and windows line up with it. Used by shared/tootsiesPlan.ts and shared/robertsPlan.ts, built by src/world/bars/shell.ts.
import { street, toStreet } from "./broadway/frame";

export type Span = readonly [number, number];
export interface Rect { x: Span; b: Span }
export type FloorId = 1 | 2 | 3;
export type Face = "front" | "back" | "left" | "right";
/** exit: a door the player can take. shut: a door that is only there to look at. */
export interface BarOpening { kind: "exit" | "door" | "arch" | "window" | "shut"; from: number; to: number; sill?: number; head: number }
/** dir "x" runs along the front at b = at, "b" runs front to back at x = at. low and high name the finish on the side with the lower and the higher coordinate. */
export interface BarWall { floor: FloorId; dir: "x" | "b"; at: number; from: number; to: number; t: number; low: string; high: string; openings?: readonly BarOpening[]; top?: number }
/** A straight flight up toward the back. open: which of its sides (0 low x, 1 high x) has a rail. */
export interface BarFlight { id: string; floor: FloorId; x: Span; foot: number; head: number; from: number; to: number; risers: number; open: readonly (0 | 1)[] }
export interface BarExit { id: string; floor: FloorId; name: string; x: number; b: number; face: Face; width: number; height: number }
export interface BarRoom { floor: FloorId; name: string; x: number; b: number }
export interface BarPlan {
  lot: string; corner: { u: number; w: number }; width: number; depth: number;
  level: Readonly<Record<FloorId, number>>;
  /** Height of the ceiling of each floor above the sidewalk floor. */
  ceiling: Readonly<Record<FloorId, number>>;
  floors: readonly FloorId[];
  walls: readonly BarWall[]; plates: readonly { floor: FloorId; rect: Rect; finish: string }[]; ceilings: readonly { floor: FloorId; rect: Rect; finish: string }[];
  holes: readonly { floor: FloorId; rect: Rect }[]; rails: readonly { floor: FloorId; path: readonly (readonly [number, number])[] }[];
  flights: readonly BarFlight[]; exits: readonly BarExit[]; rooms: readonly BarRoom[];
}
export const SLAB = 0.25;

/** The inside stands exactly over the real building, high in the air, so the map and the neighborhood name stay right while you are in it. */
export const planToWorld = ({ corner }: Pick<BarPlan, "corner">) => (x: number, b: number): [number, number] => street(corner.u + x, corner.w - b);
export const worldToPlan = ({ corner }: Pick<BarPlan, "corner">) => (x: number, z: number): [number, number] => { const [u, w] = toStreet(x, z); return [u - corner.u, corner.w - w]; };
