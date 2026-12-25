// What real students say. The only true lines in a tour, so nothing here may be written by us: collect it, get the student's yes to the exact
// words and signature, and have a second student agree. Until then a tip has no `signed` and shows as a placeholder that says what to look for.
// A finished one: { id, text: "their words", signed: { year: "Junior", major: "Engineering", term: "Fall 2026" }, agreed: true }
import type { Tip } from "../tourMath";

export const TIPS = [
  { id: "commons", text: "Living on the Commons: something you only learn after a month." },
  { id: "walk", text: "The walk to main campus: how people really time it." },
  { id: "class", text: "Classes in Stevenson: where to sit, or what surprised you." },
  { id: "lab", text: "Featheringill: a spot or habit worth knowing." },
  { id: "rand", text: "Lunch at Rand: when to go, what to skip, where to sit." },
  { id: "library", text: "The library: the exact spot, and when it fills up." },
  { id: "rec", text: "The Rec: how a beginner gets started without feeling silly." },
  { id: "bookstore", text: "The bookstore: what to buy there and what not to." },
  { id: "alone", text: "Being alone on campus and it being fine." },
  { id: "people", text: "How you found your people, and how long it took." },
  { id: "new", text: "Something you tried that you never expected to like." },
  { id: "night", text: "Campus at night: where people actually are." },
  { id: "belong", text: "A hard stretch of the first semester, and what helped." },
] as const satisfies readonly Tip[];

export type TipId = (typeof TIPS)[number]["id"];
export const tipOf = (id: string): Tip => TIPS.find((t) => t.id === id) ?? { id, text: "" };
/** Collected, signed and agreed by a second student. */
export const isReal = (tip: Tip): boolean => !!tip.signed && !!tip.agreed;
export const missingTips = (): string[] => TIPS.filter((t) => !isReal(t)).map((t) => t.id);
