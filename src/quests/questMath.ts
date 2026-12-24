// Pure: what a quest is, the few facts that say how far the player got, and how a thief runs. No engine, so it is unit tested.
import type { Turn } from "../npc/dialogue/types";
import type { Look } from "../player/character";

export interface Spot { x: number; z: number }
export interface Stand extends Spot { y: number; yaw: number }

export type QuestStep = { id: string } & (
  /** Over once the giver has said the line `until`. */
  | { kind: "talk"; until: string }
  /** Bring the prop to a place, where it is left just so. Hearing `again` puts a new one in your arms. */
  | { kind: "carry"; to: Spot & { yaw: number }; again: string }
  /** Catch the thief, who comes out of its den, takes the thing off you and runs from stop to stop, and goes home the way it came when caught. `alarm` is shown as the theft happens. */
  | { kind: "chase"; den: Spot; stops: readonly [Spot, Spot, ...Spot[]]; alarm: { title: string; body: string } });

export interface Quest {
  id: string;
  title: string;
  giver: Spot & { yaw: number; label: string; look: Partial<Look> };
  /** Where the prop stands until the giver hands it over. */
  prop: Spot;
  steps: readonly QuestStep[];
  /** What the giver says at each step, with the prop in your arms ("holding"), and once the quest is "done". */
  lines: Readonly<Record<string, Turn>>;
  ending: { title: string; body: string };
}

/** What the save keeps: the step the player is on ("done" after the last), where they left the prop, and whether they were told of it. */
export interface QuestFacts { step: string; prop?: Stand; found?: boolean }

export const DONE = "done";
export const stepOf = (q: Quest, f: QuestFacts): QuestStep | null => q.steps.find((s) => s.id === f.step) ?? null;

/** The facts from a save, or the start of the quest when there are none or they make no sense. */
export function readFacts(q: Quest, raw: unknown): QuestFacts {
  const r = (raw && typeof raw === "object" ? raw : {}) as { step?: unknown; found?: unknown; prop?: Partial<Stand> | null };
  const step = r.step === DONE || q.steps.some((s) => s.id === r.step) ? (r.step as string) : q.steps[0]!.id;
  const { x, y, z, yaw } = r.prop ?? {};
  const facts: QuestFacts = r.found === true ? { step, found: true } : { step };
  return [x, y, z, yaw].every(Number.isFinite) ? { ...facts, prop: { x: x!, y: y!, z: z!, yaw: yaw! } } : facts;
}

/** Whether the player has just come across the quest: not told of it yet, not started, and near its giver. */
export const finds = (q: Quest, f: QuestFacts, me: Spot, radiusM: number): boolean =>
  !f.found && f.step === q.steps[0]!.id && Math.hypot(q.giver.x - me.x, q.giver.z - me.z) <= radiusM;

/** On to the next step. A prop that was brought goes to its place. */
export function advance(q: Quest, f: QuestFacts): QuestFacts {
  const i = q.steps.findIndex((s) => s.id === f.step);
  return i < 0 ? f : { ...(q.steps[i]!.kind !== "carry" && f), step: q.steps[i + 1]?.id ?? DONE };
}

/** Where the prop stands when nobody carries it: by the giver, where it was left, or where it was delivered. */
export function propSpot(q: Quest, f: QuestFacts): Spot & Partial<Stand> {
  if (f.prop) return f.prop;
  const at = f.step === DONE ? q.steps.length : q.steps.findIndex((s) => s.id === f.step);
  const brought = q.steps.slice(0, at).reverse().find((s) => s.kind === "carry");
  return brought?.kind === "carry" ? brought.to : q.prop;
}

/** The thief: at a stop, or on the way to stop `leg`. Stop 0 is where it steals. rest: seconds until it may set off again. */
export interface Thief extends Spot { leg: number; yaw: number; running: boolean; rest: number }
export interface ThiefParams { noticeM: number; speed: number; restSec: number; stealSec: number; grabM: number }

/** Off from its den to where it steals. */
export const newThief = (den: Spot): Thief => ({ ...den, leg: 0, yaw: 0, running: true, rest: 0 });

/** One tick: it watches from each stop until the player is near, then runs to the next, and is cornered at the last. */
export function stepThief(t: Thief, stops: readonly Spot[], me: Spot, dt: number, P: ThiefParams): Thief {
  if (!t.running) {
    const rest = Math.max(0, t.rest - dt), off = rest === 0 && t.leg < stops.length - 1 && Math.hypot(me.x - t.x, me.z - t.z) < P.noticeM;
    return { ...t, rest, yaw: Math.atan2(me.x - t.x, me.z - t.z), ...(off ? { leg: t.leg + 1, running: true } : {}) };
  }
  const to = stops[t.leg]!, dx = to.x - t.x, dz = to.z - t.z, d = Math.hypot(dx, dz), step = P.speed * dt;
  if (d <= step) return { ...t, x: to.x, z: to.z, running: false, rest: t.leg ? P.restSec : P.stealSec };
  return { ...t, x: t.x + (dx / d) * step, z: t.z + (dz / d) * step, yaw: Math.atan2(dx, dz) };
}

/** Not during the theft and the first dash, so there is always a chase. */
export const thiefCaught = (t: Thief, me: Spot, P: ThiefParams): boolean => t.leg > 1 && Math.hypot(me.x - t.x, me.z - t.z) < P.grabM;
