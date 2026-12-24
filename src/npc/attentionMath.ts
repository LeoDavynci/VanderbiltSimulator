// Pure: who turns to look at, or stops for, something that just happened. No Babylon imports so Vitest can run it.
export type StimulusKind = "bop" | "crash" | "scrape" | "honk" | "bite" | "clown";
export type Reaction = "look" | "stop";
/** Something happened at (x, z). strength 0..1 scales how far it carries. */
export interface Stimulus { kind: StimulusKind; x: number; z: number; strength: number }
/** A person who could react: their index and position. */
export interface Listener { i: number; x: number; z: number }
/** One person's planned reaction: wait delay seconds, then look or stop for sec seconds. */
export interface Planned { i: number; reaction: Reaction; delay: number; sec: number }
export interface KindRule { range: number; stop: number; cooldown: number }
export interface AttentionCfg {
  max: number; edgeOdds: number; baseDelay: number; delayPerM: number; jitter: number;
  stopSec: readonly [number, number]; lookSec: readonly [number, number];
  spread: { range: number; odds: number; delay: number };
  kinds: Record<StimulusKind, KindRule>;
}

const span = (r: readonly [number, number], u: number): number => r[0] + (r[1] - r[0]) * u;

/** Who reacts to a stimulus and how. The nearest people go first and at most cfg.max react in all. Odds fall from 1 at the spot to
 * edgeOdds at the edge of reach; closer people are likelier to stop than just look. Anyone who stops makes a close neighbor look, a bit later. */
export function planReactions(stim: Stimulus, who: readonly Listener[], cfg: AttentionCfg, rnd: () => number): Planned[] {
  const rule = cfg.kinds[stim.kind];
  const reach = rule.range * (0.4 + 0.6 * Math.min(1, Math.max(0, stim.strength)));
  const near = who.map((l) => ({ l, d: Math.hypot(l.x - stim.x, l.z - stim.z) })).filter((q) => q.d <= reach).sort((a, b) => a.d - b.d || a.l.i - b.l.i);
  const out: Planned[] = [];
  for (const { l, d } of near) {
    if (out.length >= cfg.max) break;
    const u = d / reach;
    if (rnd() >= 1 - (1 - cfg.edgeOdds) * u) continue;
    const reaction: Reaction = rnd() < rule.stop * (1 - 0.6 * u) ? "stop" : "look";
    out.push({ i: l.i, reaction, delay: cfg.baseDelay + d * cfg.delayPerM + rnd() * cfg.jitter, sec: span(reaction === "stop" ? cfg.stopSec : cfg.lookSec, rnd()) });
  }
  const taken = new Set(out.map((p) => p.i));
  for (const p of out.slice()) {
    if (p.reaction !== "stop") continue;
    const src = who.find((l) => l.i === p.i)!;
    for (const l of who) {
      if (out.length >= cfg.max) return out;
      if (taken.has(l.i) || Math.hypot(l.x - src.x, l.z - src.z) > cfg.spread.range || rnd() >= cfg.spread.odds) continue;
      taken.add(l.i);
      out.push({ i: l.i, reaction: "look", delay: p.delay + cfg.spread.delay + rnd() * cfg.jitter, sec: span(cfg.lookSec, rnd()) });
    }
  }
  return out;
}

/** How far to turn the head, radians, to face (tx, tz) from (x, z) while the body faces yaw: wrapped to -PI..PI, then held within maxTurn. Positive turns right. */
export function glanceToward(yaw: number, x: number, z: number, tx: number, tz: number, maxTurn: number): number {
  const a = Math.atan2(tx - x, tz - z) - yaw, rel = Math.atan2(Math.sin(a), Math.cos(a));
  return Math.max(-maxTurn, Math.min(maxTurn, rel));
}
