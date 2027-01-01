import { CONFIG } from "../core/config";
import { other, TEAM_SIZE, type GameState, type MatchEvent, type Ruling, type Side } from "../sim/footballTypes";
import type { Rig, SportAudio } from "./sportAudio";

const S = CONFIG.football.sound, G = S.gain, C = S.crowd, W = C.react;
const mix = ([a, b]: readonly [number, number], t: number): number => a + (b - a) * t;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export type Cry = keyof typeof C.cries;
/** corner: how loud the few visiting fans cheer at the same time. Levels are 0 to 1. */
export interface Reaction { readonly cry: Cry; readonly level: number; readonly corner: number }

/** The calls that are good for the defense. The others are good for the offense, or for whoever scored. */
const STOPS: readonly Ruling["call"][] = ["loss", "incomplete", "sack", "missed", "tryFailed", "interception", "fumble", "downs", "punt", "touchback"];
/** What the home crowd boos. Other bad news gets a groan. */
const BOOED: readonly Ruling["call"][] = ["touchdown", "fieldGoal", "sack", "safety", "downs"];

/** What the stands, Vanderbilt's but for a corner, make of something. offense: who snapped or kicked the ball. air: seconds the pass now or last thrown is in the air. */
export function crowdReaction(e: MatchEvent, offense: Side, air = 0): Reaction | null {
  const defense = other(offense), long = air >= C.longSec;
  const goodFor = (side: Side, level: number, bad: Cry = "groan"): Reaction | null =>
    level <= 0 ? null : side === 0 ? { cry: "roar", level, corner: 0 } : { cry: bad, level, corner: level };
  const sideOf = (who: number): Side => (who < TEAM_SIZE ? offense : defense);
  switch (e.kind) {
    case "throw": return long ? { cry: "ohhh", level: W.air, corner: 0 } : null;
    case "kick": return { cry: "ohhh", level: W.air, corner: 0 };
    case "catch": return long ? goodFor(offense, W.longCatch) : null;
    case "drop": return goodFor(defense, W.drop);
    case "swat": return goodFor(defense, W.swat);
    case "interception": return goodFor(defense, W.turnover);
    case "recover": return sideOf(e.who) === defense ? goodFor(defense, W.turnover) : null;
    case "tackle": return e.hard >= S.bigHit ? goodFor(sideOf(e.by), W.hit) : null;
    case "ruling": {
      const { call, gained, points } = e.ruling;
      const side = points?.side ?? (STOPS.includes(call) ? defense : offense), big = (call === "gain" || call === "firstDown") && gained >= C.bigYards;
      return goodFor(side, big ? W.bigGain : W[call], BOOED.includes(call) ? "boo" : "groan");
    }
    default: return null;
  }
}

/** 1 while the crowd should be making it hard for the visitors to hear each other: their 3rd and 4th downs. */
export const crowdTension = (s: Pick<GameState, "offense" | "down" | "stage">): number => (s.stage === "scrimmage" && s.offense === 1 && s.down >= 3 ? 1 : 0);

/** Only one cry at a time: a weaker one waits its turn and is lost, but anything ends the "ohhh". */
export const takesOver = (now: Pick<Reaction, "cry" | "level"> | null, next: Pick<Reaction, "cry" | "level">): boolean => !now || now.cry === "ohhh" || next.level >= now.level;

interface Playing { readonly kind: string; readonly from: number; readonly to: number }
/** Whether one more sound of the field fits: not too many at once, nor two of a kind on top of each other. */
export const hasRoom = (on: readonly Playing[], kind: string, now: number): boolean =>
  on.filter((p) => p.to > now).length < S.max && !on.some((p) => p.kind === kind && now - p.from < S.gapSec);

/** Things that sound together. out is only for fading them all, so their own shapes are left alone. */
interface Group { readonly out: GainNode; readonly sources: AudioScheduledSourceNode[] }
interface Shout extends Group { readonly cry: Cry; readonly level: number; readonly to: number }
interface Bed extends Group { readonly loud: GainNode; readonly bright: GainNode; next: number }

/**
 * The sounds of a football game, made in code on SportAudio's rig, so they follow its volume, sliders, pause and tab focus.
 * Call crowd() every frame of a game and stop() when it ends. Outside a game nothing runs.
 */
export class FootballAudio {
  private bed: Bed | null = null;
  private shout: Shout | null = null;
  private corner: Shout | null = null;
  private playing: Playing[] = [];
  private loud = 1; // of the sound being made now, by distance
  private air = 0;

  constructor(private sport: SportAudio) {}

  /** offense: who had the ball before the step this came from. meters: from the camera. air: seconds a pass will fly, with a throw. */
  event(e: MatchEvent, offense: Side, { meters = 0, air = 0 }: { meters?: number; air?: number } = {}): void {
    if (e.kind === "throw") this.air = air;
    else if (e.kind === "snap") this.air = 0;
    this.loud = S.nearM / Math.max(S.nearM, meters);
    this.field(e);
    this.loud = 1;
    const r = crowdReaction(e, offense, this.air);
    if (!r || !this.bed) return;
    this.shout = this.cry(this.shout, r.cry, r.level, 1, e.kind === "throw" ? air : e.kind === "kick" ? CONFIG.football.match.kick.flightSec : undefined);
    if (r.corner) this.corner = this.cry(this.corner, "roar", r.corner, C.corner);
  }

  /** A card was picked. */
  tick(): void { this.make("tick", 0.04, () => this.sport.tone("triangle", 1500, 1150, G.tick, 0.04)); }

  /** The noise of the full stands, begun by the first call. mood 0 to 1: how happy they are. tension 0 to 1: see crowdTension. */
  crowd({ mood, tension }: { mood: number; tension: number }): void {
    const r = this.bed ? null : this.rig(), bed = (this.bed ??= r && this.startBed(r));
    if (!bed) return;
    const now = bed.out.context.currentTime;
    if (now < bed.next) return;
    bed.next = now + C.everySec;
    const m = clamp01(mood), t = clamp01(tension);
    bed.loud.gain.setTargetAtTime(mix(C.gain, m) + C.tension * t, now, C.easeSec);
    bed.bright.gain.setTargetAtTime(mix(C.bright, Math.max(m, t)), now, C.easeSec);
  }

  /** The game is over: the stands fade out and everything they used is let go. */
  stop(): void { this.end(C.fadeSec); }
  /** The same at once. */
  dispose(): void { this.end(0); }

  private end(sec: number): void {
    for (const g of [this.bed, this.shout, this.corner]) if (g) this.fade(g, sec);
    this.bed = this.shout = this.corner = null;
    this.playing = []; this.air = 0;
  }

  private field(e: MatchEvent): void {
    const { sport } = this;
    switch (e.kind) {
      case "phase": if (e.phase === "play") this.make("count", 0.5, () => { this.bark(0.7); this.bark(0.7, 0.34); }); return;
      case "snap": return this.make("snap", 0.6, () => {
        this.bark(1);
        this.hiss("bandpass", 1900, 700, G.snap, 0.06, 0.05);
        for (let i = 0; i < S.pads.hits; i++) {
          const at = S.pads.delay + Math.random() ** 1.6 * S.pads.spread, g = G.pads * (0.5 + Math.random() * 0.5), hz = 1300 + Math.random() * 1500;
          this.hiss("bandpass", hz, hz * 0.7, g, 0.05, at);
          this.tone("triangle", hz * 0.35, hz * 0.22, g * 0.35, 0.05, at);
          if (i % 3 === 0) this.tone("sine", 130, 60, g * 0.8, 0.12, at);
        }
      });
      case "throw": return this.make("throw", 0.35, () => { const p = clamp01(e.power); this.hiss("bandpass", 550 + 350 * p, 1500 + 1300 * p, G.throw * (0.5 + 0.5 * p), 0.2 + 0.12 * p, 0, 0.06); });
      case "catch": case "interception": return this.make("catch", 0.08, () => { this.hiss("lowpass", 2400, 600, G.catch, 0.06); this.tone("sine", 250, 120, G.catch * 0.7, 0.08); });
      case "drop": case "fumble": return this.make("drop", 0.5, () => [1, 0.55, 0.3].forEach((g, i) => { this.tone("triangle", 230, 135, G.drop * g, 0.11, i * 0.19 - i * i * 0.02); this.hiss("lowpass", 900, 400, G.drop * g, 0.04, i * 0.19 - i * i * 0.02); }));
      case "swat": return this.make("swat", 0.08, () => { this.hiss("bandpass", 3000, 1500, G.swat, 0.05); this.tone("triangle", 480, 260, G.swat * 0.4, 0.05); });
      case "handoff": return this.make("handoff", 0.12, () => this.hiss("lowpass", 1100, 450, G.handoff, 0.12, 0, 0.03));
      case "recover": return this.make("recover", 0.15, () => this.tone("sine", 140, 60, G.tackle * 0.4, 0.14));
      case "broken": return this.make("broken", 0.12, () => { this.hiss("bandpass", 1500, 900, G.broken, 0.08); this.tone("sine", 170, 90, G.broken, 0.08); });
      case "tackle": return this.make("tackle", 0.6, () => this.tackle(clamp01(e.hard)));
      case "whistle": return this.make("whistle", S.whistle.sec, () => { for (const hz of S.whistle.hz) this.blow("sine", hz, G.whistle, S.whistle.sec); }, true);
      case "kick": return this.make("kick", 0.3, () => sport.kick(), true);
      case "ruling": if (e.ruling.call === "touchdown" || e.ruling.quarterEnded) this.make("horn", S.horn.sec, () => { for (const hz of S.horn.hz) this.blow("sawtooth", hz, G.horn, S.horn.sec, S.horn.bright); }, true); return;
      default: return;
    }
  }

  private tackle(hard: number): void {
    const g = G.tackle * (0.35 + 0.65 * hard);
    this.tone("sine", 130 - 25 * hard, 42, g, 0.16 + 0.14 * hard);
    this.hiss("lowpass", 700, 200, g * 0.7, 0.1);
    this.hiss("bandpass", 2700, 1500, g * (0.25 + 0.5 * hard), 0.035, 0.01); // the helmets
    this.tone("triangle", 980, 620, g * 0.25 * hard, 0.06, 0.01);
    if (hard < S.bigHit) return;
    for (let i = 0; i < 5; i++) this.tone("triangle", i % 2 ? 190 : 330 - i * 20, i % 2 ? 330 - i * 20 : 190, g * 0.3 * 0.72 ** i, 0.09, 0.12 + i * 0.075); // boing
  }

  /** One syllable from the quarterback, more of a dog than a word. */
  private bark(level: number, delay = 0): void {
    this.tone("sawtooth", 210, 130, G.count * level * 0.35, 0.11, delay, 0.012);
    this.tone("triangle", 620, 430, G.count * level * 0.6, 0.1, delay, 0.012);
    this.hiss("bandpass", 1300, 800, G.count * level * 0.4, 0.07, delay);
  }

  private tone(type: OscillatorType, from: number, to: number, gain: number, sec: number, delay = 0, attack?: number): void { this.sport.tone(type, from, to, gain * this.loud, sec, delay, attack); }
  private hiss(type: BiquadFilterType, from: number, to: number, gain: number, sec: number, delay = 0, attack?: number): void { this.sport.hiss(type, from, to, gain * this.loud, sec, attack, delay); }

  /** One steady note, held to its end. */
  private blow(type: OscillatorType, hz: number, gain: number, sec: number, bright = 8000): void {
    const r = this.rig();
    if (!r) return;
    const t = r.ctx.currentTime, osc = r.ctx.createOscillator(), dull = r.ctx.createBiquadFilter(), out = r.ctx.createGain(), g = gain * this.loud;
    osc.type = type; dull.frequency.value = bright;
    osc.frequency.setValueAtTime(hz * 0.94, t); osc.frequency.linearRampToValueAtTime(hz, t + 0.05);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(g, t + 0.03); out.gain.setValueAtTime(g, t + sec - 0.09); out.gain.linearRampToValueAtTime(0, t + sec);
    osc.connect(dull).connect(out).connect(r.hits);
    osc.start(t); osc.stop(t + sec);
  }

  /** Makes a sound if there is room for it. always: too important to be left out, but still not twice at once. */
  private make(kind: string, sec: number, sound: () => void, always = false): void {
    const r = this.rig();
    if (!r) return;
    const now = r.ctx.currentTime;
    this.playing = this.playing.filter((p) => p.to > now || now - p.from < S.gapSec);
    if (!hasRoom(always ? this.playing.filter((p) => p.kind === kind) : this.playing, kind, now)) return;
    this.playing.push({ kind, from: now, to: now + sec });
    sound();
  }

  /** SportAudio's, or null while silent and until the page has been clicked or typed in. */
  private rig(): Rig | null {
    return typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive === false ? null : this.sport.live();
  }

  private noise(r: Rig): AudioBufferSourceNode {
    const src = r.ctx.createBufferSource();
    src.buffer = r.noise; src.loop = true;
    src.start(0, Math.random() * r.noise.duration);
    return src;
  }
  private band(r: Rig, hz: number, q: number): BiquadFilterNode {
    const f = r.ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = hz; f.Q.value = q;
    return f;
  }

  private startBed(r: Rig): Bed {
    const { ctx } = r, out = ctx.createGain(), churn = ctx.createGain(), loud = ctx.createGain(), bright = ctx.createGain(), src = this.noise(r);
    loud.gain.value = 0; bright.gain.value = C.bright[0];
    src.connect(this.band(r, C.low, 0.6)).connect(loud);
    src.connect(this.band(r, C.high, 0.7)).connect(bright).connect(loud);
    loud.connect(churn).connect(out).connect(r.crowd);
    const waves = C.churn.map(({ hz, by }) => {
      const osc = ctx.createOscillator(), depth = ctx.createGain();
      osc.frequency.value = hz; depth.gain.value = by;
      osc.connect(depth).connect(churn.gain); osc.start();
      return osc;
    });
    return { out, loud, bright, sources: [src, ...waves], next: 0 };
  }

  /** Everybody at once: many voices off each other's pitch and breath, through two vowel bands. Gives back what is sounding now. */
  private cry(now: Shout | null, cry: Cry, level: number, share: number, sec = C.cries[cry].sec * (0.6 + 0.4 * level)): Shout | null {
    const r = this.rig(), k = C.cries[cry];
    if (!r) return now;
    const { ctx } = r, t = ctx.currentTime, on = now && now.to > t ? now : null;
    if (!takesOver(on, { cry, level })) return now;
    if (on) this.fade(on, C.cutSec);
    const out = ctx.createGain(), shape = ctx.createGain(), peak = t + sec * k.attack, to = t + sec, voices = ctx.createGain(), breath = ctx.createGain(), src = this.noise(r);
    shape.gain.setValueAtTime(0, t); shape.gain.linearRampToValueAtTime(k.gain * level * share, peak); shape.gain.linearRampToValueAtTime(0, to);
    shape.connect(out).connect(r.crowd);
    voices.gain.value = 1 / Math.sqrt(k.voices); breath.gain.value = k.noise;
    for (const i of [0, 1] as const) {
      const f = this.band(r, k.from[i], 2.5);
      f.frequency.setValueAtTime(k.from[i], t); f.frequency.linearRampToValueAtTime(k.to[i], to);
      voices.connect(f); breath.connect(f); f.connect(shape);
    }
    src.connect(breath);
    const people = Array.from({ length: k.voices }, () => {
      const osc = ctx.createOscillator(), hz = mix(k.hz, Math.random()), late = Math.random() * 0.12 * sec;
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(hz, t + late); osc.frequency.exponentialRampToValueAtTime(hz * k.slide * (0.94 + Math.random() * 0.12), to);
      osc.connect(voices); osc.start(t + late);
      return osc;
    });
    const sources = [src, ...people];
    for (const s of sources) s.stop(to);
    src.onended = () => out.disconnect();
    return { cry, level, to, out, sources };
  }

  /** Down to nothing, then unplugged. At once when the sound is off, since time stands still for it then. */
  private fade({ out, sources }: Group, sec: number): void {
    const { context: ctx } = out, now = ctx.currentTime;
    if (sec <= 0 || ctx.state !== "running") { for (const s of sources) s.stop(); out.disconnect(); return; }
    out.gain.setValueAtTime(1, now); out.gain.linearRampToValueAtTime(0, now + sec);
    for (const s of sources) s.stop(now + sec);
    sources[0]!.onended = () => out.disconnect();
  }
}
