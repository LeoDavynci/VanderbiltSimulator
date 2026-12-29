import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { kickoff } from "../../src/modes/footballRules";
import type { MatchEvent, Ruling, Side } from "../../src/sim/footballTypes";
import { crowdReaction, crowdTension, FootballAudio, hasRoom, takesOver } from "../../src/systems/footballAudio";
import { SportAudio } from "../../src/systems/sportAudio";

const S = CONFIG.football.sound, LONG = S.crowd.longSec;
const ruling = (call: Ruling["call"], more: Partial<Ruling> = {}): MatchEvent => ({ kind: "ruling", ruling: { state: kickoff(0), points: null, call, gained: 0, quarterEnded: false, ...more } });
const cry = (e: MatchEvent, offense: Side, air?: number): string | undefined => crowdReaction(e, offense, air)?.cry;

describe("crowdReaction", () => {
  it("cheers what helps Vanderbilt, whoever has the ball", () => {
    expect(cry(ruling("firstDown"), 0)).toBe("roar");
    expect(cry(ruling("firstDown"), 1)).toBe("groan");
    for (const call of ["sack", "downs", "missed", "interception", "fumble", "incomplete"] as const) expect(cry(ruling(call), 1), call).toBe("roar");
    expect(cry(ruling("sack"), 0)).toBe("boo");
    expect(cry(ruling("missed"), 0)).toBe("groan");
  });
  it("goes by who scored, not who had the ball, and lets the corner cheer the visitors", () => {
    const td = (side: Side): MatchEvent => ruling("touchdown", { points: { side, n: 6 } });
    expect(crowdReaction(td(0), 1)).toEqual({ cry: "roar", level: 1, corner: 0 });
    expect(crowdReaction(td(1), 0)).toEqual({ cry: "boo", level: 1, corner: 1 });
    expect(cry(ruling("safety", { points: { side: 0, n: 2 } }), 1)).toBe("roar");
  });
  it("holds its breath for a long pass and a kick only", () => {
    const pass: MatchEvent = { kind: "throw", who: 0, power: 0.5 }, caught: MatchEvent = { kind: "catch", who: 2 };
    expect(cry(pass, 1, LONG)).toBe("ohhh");
    expect(cry(pass, 0, LONG / 2)).toBeUndefined();
    expect(cry({ kind: "kick", needle: 0, good: true, yards: 40, seed: 1 }, 0)).toBe("ohhh");
    expect(cry(caught, 0, LONG)).toBe("roar");
    expect(cry(caught, 1, LONG)).toBe("groan");
    expect(cry(caught, 0, 0)).toBeUndefined();
  });
  it("tells a lost fumble from one fallen on, and a big hit from a small one", () => {
    expect(cry({ kind: "recover", who: 3 }, 0)).toBeUndefined();
    expect(cry({ kind: "recover", who: 14 }, 0)).toBe("groan");
    expect(cry({ kind: "recover", who: 14 }, 1)).toBe("roar");
    expect(cry({ kind: "tackle", who: 1, by: 15, hard: 1 }, 1)).toBe("roar");
    expect(cry({ kind: "tackle", who: 1, by: 15, hard: 0.2 }, 1)).toBeUndefined();
  });
  it("shrugs at a short gain and not at a long one", () => {
    expect(cry(ruling("gain", { gained: 3 }), 0)).toBeUndefined();
    expect(crowdReaction(ruling("firstDown", { gained: 30 }), 0)!.level).toBeGreaterThan(crowdReaction(ruling("firstDown", { gained: 10 }), 0)!.level);
  });
});

it("gets loud on the visitors' 3rd and 4th downs only", () => {
  const at = (offense: Side, down: 1 | 2 | 3 | 4, stage: "scrimmage" | "try" = "scrimmage"): number => crowdTension({ offense, down, stage });
  expect([at(1, 3), at(1, 4), at(1, 2), at(0, 3), at(1, 3, "try")]).toEqual([1, 1, 0, 0, 0]);
});

it("lets a louder cry cut in, a weaker one not, and anything end the ohhh", () => {
  expect(takesOver(null, { cry: "roar", level: 0.1 })).toBe(true);
  expect(takesOver({ cry: "roar", level: 1 }, { cry: "groan", level: 0.4 })).toBe(false);
  expect(takesOver({ cry: "groan", level: 0.4 }, { cry: "roar", level: 1 })).toBe(true);
  expect(takesOver({ cry: "ohhh", level: 0.6 }, { cry: "groan", level: 0.2 })).toBe(true);
});

it("limits how many sounds overlap", () => {
  const on = Array.from({ length: S.max }, (_, i) => ({ kind: `k${i}`, from: 0, to: 1 }));
  expect(hasRoom(on, "catch", 0.5)).toBe(false);
  expect(hasRoom(on, "catch", 1.1)).toBe(true);
  expect(hasRoom([on[0]!], "k0", S.gapSec / 2)).toBe(false);
  expect(hasRoom([on[0]!], "k0", S.gapSec * 2)).toBe(true);
});

/** Just enough Web Audio to count what is started and what is left plugged into the output. */
class FakeContext {
  static made: FakeContext[] = [];
  currentTime = 0; sampleRate = 100; state = "running"; destination = {};
  sources: { stopAt: number; onended: (() => void) | null }[] = [];
  gains: { value: number; plugged: boolean; to: unknown }[] = [];
  constructor() { FakeContext.made.push(this); }
  private param = (): object => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  private node(more: object = {}): object {
    const n = { context: this, plugged: false, to: null as unknown, connect(o: unknown) { n.plugged = true; n.to = o; return o; }, disconnect() { n.plugged = false; }, gain: this.param(), frequency: this.param(), Q: this.param(), ...more };
    return n;
  }
  createGain(): object { const g = this.node(); this.gains.push(g as never); return g; }
  createBiquadFilter(): object { return this.node(); }
  private source(): object {
    const s = this.node({ stopAt: Infinity, onended: null, start() {}, stop: (t = 0) => { (s as { stopAt: number }).stopAt = t; } });
    this.sources.push(s as never);
    return s;
  }
  createOscillator(): object { return this.source(); }
  createBufferSource(): object { return this.source(); }
  createBuffer(_: number, n: number): object { return { duration: n / this.sampleRate, getChannelData: () => new Float32Array(n) }; }
  resume(): Promise<void> { this.state = "running"; return Promise.resolve(); }
  suspend(): Promise<void> { this.state = "suspended"; return Promise.resolve(); }
}

describe("FootballAudio", () => {
  const start = (active = true, volume = 1): { audio: FootballAudio; events: EventBus } => {
    FakeContext.made = [];
    vi.stubGlobal("AudioContext", FakeContext);
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive: active } });
    const events = new EventBus();
    return { audio: new FootballAudio(new SportAudio(events, volume)), events };
  };
  const unended = (c: FakeContext): number => c.sources.filter((s) => s.stopAt === Infinity).length;
  const left = (c: FakeContext, before: number): number => c.gains.slice(before).filter((g) => g.plugged && c.gains.slice(0, before).includes(g.to as never)).length;
  afterEach(() => { vi.unstubAllGlobals(); });

  it("makes nothing before the first click, at volume 0, or while paused", () => {
    for (const [active, volume, paused] of [[false, 1, false], [true, 0, false], [true, 1, true]] as const) {
      const { audio, events } = start(active, volume);
      if (paused) events.emit("pauseChanged", { paused });
      audio.crowd({ mood: 1, tension: 1 }); audio.event({ kind: "snap" }, 0); audio.tick();
      expect(FakeContext.made).toHaveLength(0);
    }
  });
  it("lets go of the stands and their cries when the game ends, also while paused", () => {
    for (const paused of [false, true]) {
      const { audio, events } = start();
      audio.crowd({ mood: 0.5, tension: 0 });
      audio.event(ruling("touchdown", { points: { side: 1, n: 6 } }), 1);
      const c = FakeContext.made[0]!, RIG = 3; // master, hits and crowd stay
      expect(unended(c)).toBe(1 + S.crowd.churn.length);
      expect(left(c, RIG)).toBeGreaterThanOrEqual(3); // the bed, the boo and the corner
      if (paused) events.emit("pauseChanged", { paused: true });
      audio.stop();
      expect(unended(c)).toBe(0);
      c.sources.forEach((s) => s.onended?.());
      expect(c.gains.slice(RIG).filter((g) => g.plugged && g.to === c.gains[2])).toHaveLength(0);
    }
  });
  it("has no crowd reaction outside a game", () => {
    const { audio } = start();
    audio.event(ruling("gain", { gained: 40 }), 0);
    expect(FakeContext.made.flatMap((c) => c.sources)).toHaveLength(0);
  });
});
