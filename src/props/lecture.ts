// Watching a lecture (shared/lectures.ts): when a video runs, how loud it is, and where screens, boards and chairs are in the world. No engine imports.
import { gridPoint, toGrid } from "../../shared/grid";
import { toPlanPx, toUw, type InteriorPlan, type PlanPoint } from "../../shared/interiorPlan";
import type { LiveLecture, VideoLecture, WallRect } from "../../shared/lectures";
import { mixLevel, type Mix } from "../core/mixer";
import { CONFIG } from "../core/config";

const L = CONFIG.lecture;

/** clip: none before anyone sat down, then loading, then ready, or missing when there is no file to play. missing is not tried again until you leave. */
export interface Watching { seated: boolean; on: boolean; held: boolean; clip: "none" | "loading" | "ready" | "missing" }
export type LectureEvent = "sit" | "stand" | "toggle" | "play" | "stuck" | "hold" | "release" | "loaded" | "failed" | "leave";
export const NOT_WATCHING: Watching = { seated: false, on: false, held: false, clip: "none" };

/** Sitting down starts it, getting up pauses it, leaving forgets it. held is the game's own pause: it comes back as it was. */
export function lectureStep(s: Watching, event: LectureEvent): Watching {
  switch (event) {
    case "sit": return { ...s, seated: true, on: true, clip: s.clip === "none" ? "loading" : s.clip };
    case "stand": return { ...s, seated: false, on: false };
    case "toggle": return s.seated ? { ...s, on: !s.on } : s;
    case "play": return s.seated ? { ...s, on: true } : s;
    case "stuck": return { ...s, on: false }; // the browser would not start it without another click
    case "hold": return s.held ? s : { ...s, held: true };
    case "release": return s.held ? { ...s, held: false } : s;
    case "loaded": return s.clip === "loading" ? { ...s, clip: "ready" } : s;
    case "failed": return s.clip === "none" ? s : { ...s, clip: "missing" };
    case "leave": return { ...NOT_WATCHING, held: s.held };
  }
}
/** Whether the picture moves: the video, or the waiting slide in its place. */
export const lectureRuns = (s: Watching): boolean => s.seated && s.on && !s.held;

/** How loud, 0 to 1: the game's volume, the sound effects slider for music and bells, the lecture's own volume, and the way to the screen. */
export function lectureVolume(settings: { volume: number; mix?: Mix }, own: number, distance: number): number {
  return Math.min(1, Math.max(0, settings.volume * mixLevel(settings.mix, "crowd") * own * L.level * (L.nearM / Math.max(L.nearM, distance))));
}
export const stepVolume = (own: number, by: -1 | 1): number => Math.min(1, Math.max(0, Math.round((own + by * L.volumeStep) * 100) / 100));

export type Spot = readonly [number, number, number];
/** Corners as the audience sees them: lower left, lower right, upper right, upper left. */
export type Corners = readonly [Spot, Spot, Spot, Spot];
export const planSpot = (plan: InteriorPlan, at: PlanPoint, y: number): Spot => { const [x, z] = gridPoint(plan.grid, ...toUw(plan.frame, at)); return [x, plan.elevation + y, z]; };

/** A rectangle on a wall, gap meters in front of it. aspect: a picture as tall as the rectangle in its middle, instead of all of it. */
export function wallCorners(plan: InteriorPlan, { a, b, y, h }: WallRect, gap: number, aspect?: number): Corners {
  const px = plan.frame.pxPerM, mid = (a[0] + a[1]) / 2, half = Math.min((a[1] - a[0]) / 2, aspect === undefined ? Infinity : (h * aspect * px) / 2), at = b + gap * px;
  return [planSpot(plan, [mid - half, at], y), planSpot(plan, [mid + half, at], y), planSpot(plan, [mid + half, at], y + h), planSpot(plan, [mid - half, at], y + h)];
}
export const wallMiddle = (plan: InteriorPlan, { a, b, y, h }: WallRect): Spot => planSpot(plan, [(a[0] + a[1]) / 2, b], y + h / 2);

/** Is this one of the room's chairs? */
export function inRoom({ plan, chairs }: VideoLecture, seat: { x: number; y: number; z: number }): boolean {
  const [px, py] = toPlanPx(plan.frame, toGrid(plan.grid, seat.x, seat.z)), { a, b, top } = chairs, up = seat.y - plan.elevation;
  return px > a[0] && px < a[1] && py > b[0] && py < b[1] && up > -0.1 && up < top;
}

/** The floor in front of a live class's board: x along it, 0 to 1 as the room sees it, off meters from the wall. */
export const boardSpot = ({ plan, board, floor }: LiveLecture, x: number, off: number): Spot => planSpot(plan, [board.a[0] + (board.a[1] - board.a[0]) * x, board.b + off * plan.frame.pxPerM], floor);
/** Close enough to a live class to see or hear it, on its own storey. */
export function near(lecture: LiveLecture, p: { x: number; y: number; z: number }, range: number): boolean {
  const [x, y, z] = wallMiddle(lecture.plan, lecture.board);
  return Math.hypot(p.x - x, p.z - z) < range && Math.abs(p.y - y) < lecture.plan.storey;
}
