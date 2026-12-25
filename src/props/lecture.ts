// Watching the lecture in Featheringill 134: who may start it, when it runs, how loud it is, and where its screen hangs. No engine imports.
import { gridPoint, toGrid } from "../../shared/grid";
import { toPlanPx, toUw, type PlanPoint } from "../../shared/interiorPlan";
import { FEATHERINGILL_INTERIOR as plan, LECTURE_HALL_134 as hall } from "../../shared/interiors/featheringill";
import { mixLevel, type Mix } from "../core/mixer";
import { CONFIG } from "../core/config";

const L = CONFIG.lecture;

/** clip: none before anyone sat down, then loading, then ready, or missing when there is no file to play. missing is not tried again until you leave. */
export interface Lecture { seated: boolean; on: boolean; held: boolean; clip: "none" | "loading" | "ready" | "missing" }
export type LectureEvent = "sit" | "stand" | "toggle" | "play" | "stuck" | "hold" | "release" | "loaded" | "failed" | "leave";
export const NO_LECTURE: Lecture = { seated: false, on: false, held: false, clip: "none" };

/** Sitting down starts it, getting up pauses it, leaving forgets it. held is the game's own pause: it comes back as it was. */
export function lectureStep(s: Lecture, event: LectureEvent): Lecture {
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
    case "leave": return { ...NO_LECTURE, held: s.held };
  }
}
/** Whether the picture moves: the video, or the waiting slide in its place. */
export const lectureRuns = (s: Lecture): boolean => s.seated && s.on && !s.held;

/** How loud, 0 to 1: the game's volume, the sound effects slider for music and bells, the lecture's own volume, and the way to the screen. */
export function lectureVolume(settings: { volume: number; mix?: Mix }, own: number, distance: number): number {
  return Math.min(1, Math.max(0, settings.volume * mixLevel(settings.mix, "crowd") * own * L.level * (L.nearM / Math.max(L.nearM, distance))));
}
export const stepVolume = (own: number, by: -1 | 1): number => Math.min(1, Math.max(0, Math.round((own + by * L.volumeStep) * 100) / 100));

type Spot = [number, number, number];
const world = (at: PlanPoint, y: number): Spot => { const [x, z] = gridPoint(plan.grid, ...toUw(plan.frame, at)); return [x, plan.elevation + y, z]; };

/** Corners as the audience sees them: lower left, lower right, upper right, upper left. aspect: a picture as tall as the screen in its middle, or all of it. */
export function screenCorners(gap: number, aspect?: number): [Spot, Spot, Spot, Spot] {
  const { a, b, y, h } = hall.screen, mid = (a[0] + a[1]) / 2, half = aspect === undefined ? (a[1] - a[0]) / 2 : Math.min((a[1] - a[0]) / 2, (h * aspect * plan.frame.pxPerM) / 2), at = b + gap * plan.frame.pxPerM;
  return [world([mid - half, at], y), world([mid + half, at], y), world([mid + half, at], y + h), world([mid - half, at], y + h)];
}
export const SCREEN_MIDDLE: Spot = world([(hall.screen.a[0] + hall.screen.a[1]) / 2, hall.screen.b], hall.screen.y + hall.screen.h / 2);

/** Is this one of the hall's chairs? */
export function inHall(seat: { x: number; y: number; z: number }): boolean {
  const [px, py] = toPlanPx(plan.frame, toGrid(plan.grid, seat.x, seat.z)), { a, b, top } = hall.chairs, up = seat.y - plan.elevation;
  return px > a[0] && px < a[1] && py > b[0] && py < b[1] && up > -0.1 && up < top;
}
