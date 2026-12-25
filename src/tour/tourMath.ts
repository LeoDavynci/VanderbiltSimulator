// Pure: what a tour is, how it moves from beat to beat, and how the guide leads. No engine and no page, so it is unit tested.

export interface Spot { x: number; z: number }

/** Who a real tip is from. Never a name: students pick how much of this they show. */
export interface Signature { year: "First-year" | "Sophomore" | "Junior" | "Senior" | "Graduate student"; major?: string; term: string }

/**
 * Something a student said, in their own words. A tip without a signature is a placeholder and shows as one. `agreed` is true once a
 * second student has confirmed it.
 */
export interface Tip { id: string; text: string; signed?: Signature; agreed?: true }

/** Something to do at a stop. `enter` walks the player into a building; `sit` waits until they have sat down. */
export type Moment =
  | { kind: "look"; prompt: string }
  | { kind: "sit"; prompt: string }
  | { kind: "enter"; building: string; prompt: string; sit?: string };

export interface Choice { id: string; label: string }

export interface Stop {
  id: string;
  place: string;
  at: Spot & { yaw: number };
  hour?: number; // the clock shows this from here on
  only?: string; // a stop for whoever picked this choice
  walk: readonly string[]; // what the guide says on the way here
  say: readonly string[]; // and on arrival
  moment?: Moment;
  tips: readonly string[]; // ids
  ask?: { prompt: string; choices: readonly Choice[] };
}

export interface Tour {
  id: "day" | "week";
  title: string;
  guide: string; // the label over the guide's lines
  intro: readonly string[];
  stops: readonly Stop[];
  ending: { ask: string; body: string };
}

export type Beat =
  | { kind: "say"; text: string }
  | { kind: "moment"; moment: Moment }
  | { kind: "tip"; tip: string }
  | { kind: "ask"; prompt: string; choices: readonly Choice[] };

/** Talk first, then the thing to do, then what students say about it, then the choice. */
export const beatsOf = (stop: Stop): Beat[] => [
  ...stop.say.map((text): Beat => ({ kind: "say", text })),
  ...(stop.moment ? [{ kind: "moment", moment: stop.moment } as Beat] : []),
  ...stop.tips.map((tip): Beat => ({ kind: "tip", tip })),
  ...(stop.ask ? [{ kind: "ask", ...stop.ask } as Beat] : []),
];

export interface TourState {
  phase: "intro" | "walk" | "stop" | "end";
  stop: number;
  beat: number;
  picks: readonly string[]; // choices made
  seen: readonly string[]; // tips read
}

export const START: TourState = { phase: "intro", stop: 0, beat: 0, picks: [], seen: [] };

/** next: read on. arrive: reached the stop. skip: past the walk, or past the rest of the stop. pick: a choice. */
export type TourAction = { type: "next" } | { type: "arrive" } | { type: "skip" } | { type: "pick"; id: string };

const open = (stop: Stop, picks: readonly string[]): boolean => !stop.only || picks.includes(stop.only);

/** The next stop this player goes to, or -1 after the last. */
export function nextStop(tour: Tour, from: number, picks: readonly string[]): number {
  for (let i = from + 1; i < tour.stops.length; i++) if (open(tour.stops[i]!, picks)) return i;
  return -1;
}

/** Stops still ahead, this one not counted. A choice not made yet counts as one stop, whichever it will be. */
export function stopsLeft(tour: Tour, s: TourState): number {
  const ahead = tour.stops.slice(s.stop + 1), asked = tour.stops.slice(s.stop).some((stop) => stop.ask && !stop.ask.choices.some((c) => s.picks.includes(c.id)));
  return ahead.filter((stop) => (stop.only ? s.picks.includes(stop.only) : true)).length + (asked && ahead.some((stop) => stop.only) ? 1 : 0);
}

function leave(tour: Tour, s: TourState): TourState {
  const to = nextStop(tour, s.stop, s.picks);
  return to < 0 ? { ...s, phase: "end", beat: 0 } : { ...s, phase: "walk", stop: to, beat: 0 };
}

const read = (tour: Tour, s: TourState): TourState => {
  const beat = s.phase === "stop" ? beatsOf(tour.stops[s.stop]!)[s.beat] : undefined;
  return beat?.kind === "tip" && !s.seen.includes(beat.tip) ? { ...s, seen: [...s.seen, beat.tip] } : s;
};

/** One step of the tour. An action that makes no sense now changes nothing. */
export function stepTour(tour: Tour, s: TourState, a: TourAction): TourState {
  if (s.phase === "intro") return a.type === "next" ? { ...s, phase: "walk", stop: 0, beat: 0 } : s;
  if (s.phase === "walk") return a.type === "arrive" || a.type === "skip" ? read(tour, { ...s, phase: "stop", beat: 0 }) : s;
  if (s.phase === "end") return s;
  const beats = beatsOf(tour.stops[s.stop]!), beat = beats[s.beat];
  if (beat?.kind === "ask") {
    // Skipping a choice takes the first: the stops after it need one.
    const id = a.type === "pick" ? a.id : a.type === "skip" ? beat.choices[0]!.id : null;
    return id !== null && beat.choices.some((c) => c.id === id) ? leave(tour, { ...s, picks: [...s.picks, id] }) : s;
  }
  if (a.type === "skip") {
    const ask = beats.findIndex((b) => b.kind === "ask");
    return ask < 0 ? leave(tour, s) : { ...s, beat: ask };
  }
  if (a.type !== "next") return s;
  return s.beat + 1 < beats.length ? read(tour, { ...s, beat: s.beat + 1 }) : leave(tour, s);
}

/** How far along a saved tour is, or the start when it makes no sense any more. */
export function readTour(tour: Tour, raw: unknown): TourState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TourState>;
  const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const stop = Number.isInteger(r.stop) ? r.stop! : -1, picks = words(r.picks);
  if ((r.phase !== "walk" && r.phase !== "stop") || !tour.stops[stop] || !open(tour.stops[stop]!, picks)) return START;
  return { phase: "walk", stop, beat: 0, picks, seen: words(r.seen) }; // back on the way to the stop they were at
}

/** Where a tour that is under way starts again: at the stop before the one it is going to. */
export function startSpot(tour: Tour, s: TourState): Spot & { yaw: number } {
  let from = s.stop;
  for (let i = s.stop - 1; i >= 0 && s.phase === "walk"; i--) if (open(tour.stops[i]!, s.picks)) { from = i; break; }
  return tour.stops[from]!.at;
}

/** In front of someone who stands at a spot, m meters away and turned to them. */
export const faceTo = (at: Spot & { yaw: number }, m: number): Spot & { yaw: number } => ({ x: at.x - Math.sin(at.yaw) * m, z: at.z - Math.cos(at.yaw) * m, yaw: at.yaw });

// The guide ----------------------------------------------------------------------------------------------------------------------

type Pt = readonly [number, number];
const seg = (a: Pt, b: Pt): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const pathLength = (pts: readonly Pt[]): number => pts.slice(1).reduce((sum, p, i) => sum + seg(pts[i]!, p), 0);

/** The point `s` meters along a path, and the way it runs there (0 north, clockwise). */
export function pointAt(pts: readonly Pt[], s: number): Spot & { yaw: number } {
  let left = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, l = seg(a, b);
    if (l > 0 && (left <= l || i === pts.length - 1)) { const k = Math.min(1, left / l); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
    left -= l;
  }
  const p = pts[0] ?? [0, 0];
  return { x: p[0], z: p[1], yaw: 0 };
}

/** How far along a path someone is, and how far off it. */
export function alongPath(pts: readonly Pt[], me: Spot): { s: number; off: number } {
  let best = { s: 0, off: Infinity }, run = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, l = seg(a, b);
    const t = l > 0 ? Math.max(0, Math.min(1, ((me.x - a[0]) * (b[0] - a[0]) + (me.z - a[1]) * (b[1] - a[1])) / (l * l))) : 0;
    const off = Math.hypot(a[0] + (b[0] - a[0]) * t - me.x, a[1] + (b[1] - a[1]) * t - me.z);
    if (off < best.off) best = { s: run + l * t, off };
    run += l;
  }
  return best;
}

export interface LeadParams { leadM: number; waitM: number; backM: number; speed: number }
export interface Lead { s: number; waiting: boolean }

/**
 * The guide's next step along the path: a few meters ahead of the player, as fast as they go up to `speed`. Falls the player further than
 * waitM behind, or wanders off, the guide stops and stays until they are back within backM. It never turns back for them.
 */
export function stepGuide(g: Lead, length: number, me: { s: number; off: number }, dt: number, P: LeadParams): Lead {
  const gap = Math.hypot(g.s - me.s, me.off), waiting = g.waiting ? gap > P.backM : gap > P.waitM;
  if (waiting) return { ...g, waiting };
  return { s: Math.max(g.s, Math.min(length, me.s + P.leadM, g.s + P.speed * dt)), waiting };
}

/** Which of the guide's lines goes with this much of the walk: they are spread evenly, the first at the start. */
export const walkLine = (lines: readonly string[], done: number): string | null =>
  lines[Math.min(lines.length - 1, Math.floor(Math.max(0, done) * lines.length))] ?? null;

export const signature = (s: Signature): string => `${s.year}${s.major ? `, ${s.major}` : ""} · ${s.term}`;
