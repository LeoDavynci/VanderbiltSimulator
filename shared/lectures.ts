// The classes you can walk in on and watch: which room, and what happens there. A video plays on the room's screen for whoever sits down (LectureHall). A live
// class is taught by a made-up professor who writes the board full line by line (LiveClass). A new class is a new entry here.
import type { InteriorPlan } from "./interiorPlan";
import { FEATHERINGILL_INTERIOR, LECTURE_HALL_134 } from "./interiors/featheringill";

/** An upright rectangle on a wall that faces down the plan: from and to along the wall and its line, in plan pixels, with its foot and height in meters. */
export interface WallRect { a: readonly [number, number]; b: number; y: number; h: number }
interface LectureRoom { plan: InteriorPlan; room: string; title: string }
/** video: a file under public/, an .mp4 (H.264 and AAC) or a .webm. Until it is there the room shows its waiting slide. chairs: the floor the seats stand on. */
export interface VideoLecture extends LectureRoom { format: "video"; video: string; aspect: number; screen: WallRect; chairs: { a: readonly [number, number]; b: readonly [number, number]; top: number } }

/** Something chalked on the board. Places are shares of its width and height from the upper left; size is a share of its height. */
export type Chalk =
  | { k: "text"; x: number; y: number; size: number; text: string; color?: string }
  | { k: "line"; pts: readonly (readonly [number, number])[]; color?: string; dash?: true };
/** chalk goes up first, one after another, then the lines are said to the room. */
export interface LessonStep { chalk?: readonly Chalk[]; say: readonly string[] }
export interface LiveLecture extends LectureRoom {
  format: "live"; professor: string;
  board: WallRect;
  floor: number; // where the professor's feet are, meters above the plan's elevation
  heading: string; steps: readonly LessonStep[];
}
export type Lecture = VideoLecture | LiveLecture;

const curve = (from: number, to: number, n: number, f: (t: number) => readonly [number, number]): (readonly [number, number])[] => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n));
const YELLOW = "#f4dd7a", PINK = "#f3a3b5", BLUE = "#9fd0f0";

/** Newton's law of cooling, honestly worked out: 25 min times ln(63 / 18) is 31 minutes. */
const PIZZA: readonly LessonStep[] = [
  { say: ["Good morning. If this is not your class, stay. It is nobody's class.", "Today: heat transfer. Specifically, leftover pizza."] },
  { chalk: [{ k: "text", x: 0.04, y: 0.29, size: 0.1, text: "dT/dt = -k (T - Troom)" }], say: ["The pizza cools faster the hotter it is. Like a group project.", "k is a constant. We will measure it, badly, on Thursday."] },
  { chalk: [{ k: "text", x: 0.04, y: 0.43, size: 0.085, text: "T(t) = Troom + (T0 - Troom) e^(-kt)" }], say: ["Separate, integrate, and do not ask me where the plus C went.", "It went into T zero. It is very happy there."] },
  {
    chalk: [
      { k: "line", pts: [[0.62, 0.24], [0.62, 0.68], [0.96, 0.68]] }, { k: "text", x: 0.585, y: 0.27, size: 0.075, text: "T" }, { k: "text", x: 0.945, y: 0.76, size: 0.075, text: "t" },
      { k: "line", pts: [[0.62, 0.61], [0.95, 0.61]], color: BLUE, dash: true }, { k: "line", pts: curve(0, 4.2, 28, (t) => [0.62 + t * 0.077, 0.61 - 0.33 * Math.exp(-t)]), color: PINK },
      { k: "text", x: 0.655, y: 0.27, size: 0.06, text: "roof of mouth gone", color: PINK }, { k: "text", x: 0.8, y: 0.55, size: 0.06, text: "sad", color: BLUE },
    ],
    say: ["Here it removes the roof of your mouth. Here it is merely sad.", "Every meal you have had in college is somewhere on this curve."],
  },
  { chalk: [{ k: "text", x: 0.04, y: 0.57, size: 0.075, text: "T0 = 85 C, Troom = 22 C, k = 0.04 / min", color: YELLOW }], say: ["Eighty five degrees out of the oven. I used my own thumb.", "We want forty. Forty is when you can chew and still pretend it is fresh."] },
  { chalk: [{ k: "text", x: 0.04, y: 0.7, size: 0.085, text: "t = (1/k) ln((85 - 22) / (40 - 22))" }], say: ["Twenty five minutes, times the log of three and a half.", "Someone is reaching for a calculator. I admire that."] },
  {
    chalk: [{ k: "text", x: 0.06, y: 0.86, size: 0.115, text: "t = 31 min", color: YELLOW }, { k: "line", pts: [[0.045, 0.785], [0.295, 0.785], [0.295, 0.935], [0.045, 0.935], [0.045, 0.785]], color: YELLOW }],
    say: ["Thirty one minutes. Nobody has ever waited thirty one minutes.", "So the theory is correct, and the experiment is always early."],
  },
  { chalk: [{ k: "text", x: 0.42, y: 0.9, size: 0.065, text: "HW: 1 to 40, odd, even and imaginary", color: BLUE }], say: ["Homework is on the board. The board is not on the internet.", "That is all. Please take your crusts with you."] },
];

export const LECTURES: readonly Lecture[] = [
  { format: "video", plan: FEATHERINGILL_INTERIOR, room: "134", title: "FGH 134", video: "lectures/fgh-134.mp4", aspect: 16 / 9, ...LECTURE_HALL_134 },
  {
    format: "live", plan: FEATHERINGILL_INTERIOR, room: "136", title: "FGH 136", professor: "Professor Chalkwell", floor: 0,
    board: { a: [653.4, 698.6], b: 652.5, y: 1.1, h: 2.06 }, heading: "ENGR 1340   Heat transfer and leftover pizza", steps: PIZZA,
  },
];
