// Pure runtime frame-time governor (adapted from flyaroundbkk's js/govern.js, MIT).
// Watches frame durations in rolling windows and moves down a ladder of quality rungs quickly when slow,
// and back up cautiously after quiet stretches. Backoff prevents oscillation on rungs that repeatedly fail,
// and plateau detection stops dropping when a display/OS cap limits frame rate regardless of GPU load.
import { CONFIG } from "../core/config";

const G = CONFIG.quality.governor;

export interface GovernorRung {
  readonly scaling: number;
  readonly post: boolean;
}

export interface GovernorOptions {
  rungs: number;
  start?: number;
  apply: (level: number) => void;
}

/** Build a rung ladder from the player's baseline resolution scaling and post-process state. Rung 0 is unchanged. */
export function governorLadder(baseScaling: number, basePost: boolean): GovernorRung[] {
  const seen = new Set<string>();
  const out: GovernorRung[] = [];
  G.scalingMultipliers.forEach((mul, idx) => {
    const scaling = Number(Math.max(baseScaling, Math.min(G.maxScaling, baseScaling * mul)).toFixed(3));
    const post = basePost && idx < G.disablePostFromRung;
    const key = `${scaling}:${post ? 1 : 0}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ scaling, post });
  });
  return out;
}

export class QualityGovernor {
  readonly rungs: number;
  level: number;
  goal: number = G.goalMs;
  lastPaceMs = 0;

  private readonly applyLevel: (level: number) => void;
  private readonly ms: Float32Array;
  private readonly sorted: Float32Array;
  private readonly fails: Uint8Array;
  private readonly until: Float64Array;
  private now = 0;
  private n = 0;
  private sum = 0;
  private blind = 0;
  private quiet = 0;
  private hitches = 0;
  private late = 0;
  private tried = -1;
  private fall: { from: number; pace: number } | null = null;

  constructor(opts: GovernorOptions) {
    this.rungs = Math.max(1, opts.rungs);
    this.level = Math.max(0, Math.min(this.rungs - 1, opts.start ?? 0));
    this.applyLevel = opts.apply;
    this.ms = new Float32Array(G.maxSamples);
    this.sorted = new Float32Array(G.maxSamples);
    this.fails = new Uint8Array(this.rungs);
    this.until = new Float64Array(this.rungs);
    this.pause(G.startBlindMs);
  }

  /** Clear accumulated samples and ignore frames for `ms` milliseconds. */
  pause(ms: number, resetHitches = false): void {
    this.n = 0;
    this.sum = 0;
    this.blind = ms;
    if (resetHitches) this.hitches = 0;
  }

  /** Reset history and backoff state, for example when the player changes quality settings manually. */
  reset(start = 0): void {
    this.level = Math.max(0, Math.min(this.rungs - 1, start));
    this.goal = G.goalMs;
    this.lastPaceMs = 0;
    this.now = 0;
    this.quiet = 0;
    this.hitches = 0;
    this.late = 0;
    this.tried = -1;
    this.fall = null;
    this.fails.fill(0);
    this.until.fill(0);
    this.pause(G.startBlindMs);
  }

  /** Jump to a rung (clamped), notify callback, and wait for frames to settle. */
  go(level: number): void {
    this.level = Math.max(0, Math.min(this.rungs - 1, level));
    this.applyLevel(this.level);
    this.quiet = 0;
    this.late = 0;
    this.pause(G.settleMs);
  }

  /** Record one rendered frame duration in milliseconds. */
  frame(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) return;
    if (ms > G.stallMs) {
      // Ignore isolated hitches; treat sustained stalls as genuinely slow.
      if (++this.hitches < G.maxHitches) {
        this.pause(G.hitchPauseMs);
        return;
      }
    } else {
      this.hitches = 0;
    }
    this.now += ms;
    if (this.blind > 0) {
      this.blind -= ms;
      return;
    }
    if (this.n < this.ms.length) this.ms[this.n++] = ms;
    this.sum += ms;
    if (this.sum < G.windowMs || this.n < G.minSamples) return;

    // Trimmed mean over the middle slice: rejects outliers while keeping vsync-quantized timing stable.
    const s = this.sorted.subarray(0, this.n);
    s.set(this.ms.subarray(0, this.n));
    s.sort();
    const a = Math.floor(this.n * G.trimFrac);
    const b = Math.max(a + 1, Math.ceil(this.n * (1 - G.trimFrac)));
    let total = 0;
    for (let i = a; i < b; i++) total += s[i]!;
    const pace = total / (b - a);
    const spread = s[b - 1]! - s[a]!;
    this.n = 0;
    this.sum = 0;
    this.judge(pace, spread);
  }

  /** Evaluate one window's trimmed mean pace and spread (ms). */
  judge(pace: number, spread: number): void {
    this.lastPaceMs = pace;
    if (pace > this.goal) {
      this.quiet = 0;
      // Slightly over target must repeat twice before dropping.
      if (pace < this.goal * G.slowWarnFactor && this.late === 0) {
        this.late = 1;
        return;
      }
      if (this.tried === this.level) {
        this.fails[this.level] = Math.min(255, this.fails[this.level]! + 1);
        this.until[this.level] = this.now + G.backoffBaseMs * G.backoffExp ** this.fails[this.level]!;
        this.tried = -1;
        if (this.level < this.rungs - 1) this.go(this.level + 1);
        return;
      }
      this.fall ??= { from: this.level, pace };
      // Several rungs lower with almost no speedup and tight frame spread implies a display/power cap.
      const plateauSpan = Math.min(G.plateauRungs, Math.max(1, this.rungs - 1));
      if (
        this.rungs >= 2 &&
        this.level - this.fall.from >= plateauSpan &&
        pace > this.fall.pace * G.plateauGainRatio &&
        spread < G.plateauSpreadMs &&
        pace < G.plateauMaxMs
      ) {
        this.goal = pace * G.plateauGoalFactor;
        const back = this.fall.from;
        this.fall = null;
        this.go(back);
        return;
      }
      if (this.level < this.rungs - 1) {
        const step = pace > this.goal * G.dropThreeFactor ? 3 : pace > this.goal * G.dropTwoFactor ? 2 : 1;
        this.go(this.level + step);
      }
      return;
    }

    this.late = 0;
    this.fall = null;
    this.quiet += G.windowMs;
    if (this.tried === this.level && this.quiet >= G.holdQuietMs) {
      this.tried = -1;
      this.fails[this.level] = 0;
    }
    const up = this.level - 1;
    const wait = pace < G.fastPaceMs ? G.fastQuietMs : G.quietMs;
    if (up >= 0 && this.quiet >= wait && this.now > this.until[up]!) {
      this.tried = up;
      this.go(up);
    }
  }
}
