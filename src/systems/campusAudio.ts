import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { mixLevel } from "../core/mixer";
import { EXCHANGES } from "../npc/overheard";
import { strikesAt } from "./campusAudioMath";
import type { SoundSpot } from "./campusEvents";
import { scheduleVoice } from "./playerAudio";
import { speechBeats } from "./voiceMath";

const K = CONFIG.audio, RATE = 22050;
type Loop = "singers" | "blower" | "music";
const CHORDS: readonly (readonly number[])[] = [[130.8, 196, 261.6, 329.6], [110, 164.8, 220, 261.6], [87.3, 174.6, 220, 349.2], [98, 196, 246.9, 293.7]]; // C, Am, F, G, an octave of comfort
const BASS = [55, 55, 65.4, 49] as const;

/** The sound of people: a murmur that follows how many are talking nearby, the tower bell, and what goes on at events. All synthesized, so there is nothing to download or credit.
 * Levels are set four times a second, and what is out of earshot is not running. */
export class CampusAudio implements System {
  readonly runWhenPaused = true;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private crowdGain!: GainNode;
  private crowdTone!: BiquadFilterNode;
  private loops: Partial<Record<Loop, { gain: GainNode; stop: () => void; next: number; step: number; voices: OscillatorNode[] }>> = {};
  private noise!: AudioBuffer;
  private volume: number;
  private paused = false;
  private indoors = false;
  private focused = isTabAudioActive();
  private t = 0;
  private minute = -1;
  private readonly unwatch: () => void;

  constructor(events: EventBus, volume: number, private world: { murmur: () => number; sounds: () => readonly SoundSpot[]; pos: () => { x: number; z: number }; time: () => { hour: number; weekday: number } }) {
    this.volume = volume;
    events.on("settingsChanged", (s) => { this.volume = s.volume * mixLevel(s.mix, "crowd"); this.sync(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.sync(); });
    events.on("indoorsChanged", ({ indoors }) => { this.indoors = indoors; this.sync(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.sync(); });
    const start = (): void => { window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); void this.build().catch((error: unknown) => console.warn("No crowd sound", error)); };
    window.addEventListener("pointerdown", start); window.addEventListener("keydown", start);
  }

  private get audible(): boolean { return this.focused && !this.paused && !this.indoors && this.volume > 0; }
  private sync(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.audible ? this.volume : 0;
    if (this.audible) { if (this.ctx.state === "suspended") void this.ctx.resume(); } else if (this.ctx.state === "running") void this.ctx.suspend();
  }

  private async build(): Promise<void> {
    const C = K.crowd, off = new OfflineAudioContext(1, C.loopSec * RATE, RATE); // rendered once off the main thread: many people reading the overheard lines at once
    for (let v = 0; v < C.voices; v++) {
      let at = (v / C.voices) * 1.6;
      for (let k = 0; at < C.loopSec - 3; k++) {
        const line = speechBeats(EXCHANGES[(v * 7 + k * 3) % EXCHANGES.length]!.lines.map((l) => l[1]).join(" "), 100 + v * 13);
        const beats = line.beats.filter((b) => at + b.at + b.sec < C.loopSec - 0.05).map((b) => ({ ...b, at: b.at + at }));
        scheduleVoice(off.destination, { ...line, beats }, 0.16);
        at += line.sec + 0.3 + ((v * 3 + k) % 4) * 0.25;
      }
    }
    const voices = await off.startRendering(), ctx = new AudioContext(), mix = voices.getChannelData(0);
    let sum = 0;
    for (const v of mix) sum += v * v;
    const level = C.rms / Math.max(1e-6, Math.sqrt(sum / mix.length)); // the same loudness however the lines happened to fall
    for (let i = 0; i < mix.length; i++) mix[i]! *= level;
    this.master = ctx.createGain(); this.master.connect(ctx.destination);
    this.crowdGain = ctx.createGain(); this.crowdGain.gain.value = 0;
    this.crowdTone = ctx.createBiquadFilter(); this.crowdTone.type = "lowpass"; this.crowdTone.frequency.value = C.cutoff[0];
    this.crowdTone.connect(this.crowdGain).connect(this.master);
    for (const [rate, side] of [[1, -0.5], [0.87, 0.5]] as const) { // two copies out of step, so the loop never shows
      const src = ctx.createBufferSource(), pan = ctx.createStereoPanner();
      src.buffer = voices; src.loop = true; src.playbackRate.value = rate; pan.pan.value = side;
      src.connect(pan).connect(this.crowdTone); src.start(0, rate === 1 ? 0 : C.loopSec / 2);
    }
    this.noise = ctx.createBuffer(1, RATE, RATE);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    this.sync();
  }

  update(dt: number): void {
    const ctx = this.ctx, now = this.world.time(), minute = Math.floor(now.hour * 60), rung = this.minute;
    if (minute !== this.minute) { this.minute = minute; if (ctx && this.audible && rung >= 0) this.ring(strikesAt(minute, now.weekday)); }
    if (!ctx || !this.audible) return;
    this.play();
    if ((this.t -= dt) > 0) return;
    this.t = 0.25;
    const C = K.crowd, m = this.world.murmur(), p = this.world.pos();
    this.crowdGain.gain.setTargetAtTime(C.gain * m ** 0.7, ctx.currentTime, C.easeSec);
    this.crowdTone.frequency.setTargetAtTime(C.cutoff[0] + (C.cutoff[1] - C.cutoff[0]) * m, ctx.currentTime, C.easeSec);
    const level: Record<Loop, number> = { singers: 0, blower: 0, music: 0 };
    for (const s of this.world.sounds()) level[s.kind] = Math.max(level[s.kind], 1 - Math.hypot(s.x - p.x, s.z - p.z) / K[s.kind].range);
    for (const kind of Object.keys(level) as Loop[]) {
      const on = this.loops[kind];
      if (level[kind] <= 0) { if (on) { on.stop(); delete this.loops[kind]; } continue; }
      (on ?? this.start(kind)).gain.gain.setTargetAtTime(K[kind].gain * level[kind] ** 1.5, ctx.currentTime, 0.4);
    }
  }

  private start(kind: Loop): NonNullable<CampusAudio["loops"][Loop]> {
    const ctx = this.ctx!, gain = ctx.createGain(), running: AudioScheduledSourceNode[] = [], voices: OscillatorNode[] = [];
    gain.gain.value = 0; gain.connect(this.master);
    const osc = (type: OscillatorType, hz: number, to: AudioNode): OscillatorNode => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(to); o.start(); running.push(o); return o; };
    if (kind === "singers") {
      const mouth = ctx.createGain(); mouth.gain.value = 0.35;
      for (const [hz, q, g] of [[750, 5, 1], [1150, 7, 0.6], [2700, 9, 0.18]] as const) { const f = ctx.createBiquadFilter(), l = ctx.createGain(); f.type = "bandpass"; f.frequency.value = hz; f.Q.value = q; l.gain.value = g; mouth.connect(f).connect(l).connect(gain); }
      CHORDS[0]!.forEach((hz, k) => { const o = osc("sawtooth", hz, mouth); o.detune.value = k === 3 ? K.singers.detune * 1.8 : (k % 2 ? 1 : -1) * K.singers.detune * 0.4; voices.push(o); }); // the soprano is trying
      const wobble = ctx.createGain(); wobble.gain.value = 14; for (const v of voices) wobble.connect(v.detune); osc("sine", 5.4, wobble);
    }
    if (kind === "blower") {
      const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), motor = ctx.createGain(); src.buffer = this.noise; src.loop = true; band.type = "bandpass"; band.frequency.value = 900; band.Q.value = 0.7; motor.gain.value = 0.25;
      src.connect(band).connect(gain); src.start(); running.push(src); motor.connect(gain);
      const hum = osc("sawtooth", 118, motor), sway = ctx.createGain(); sway.gain.value = 160; sway.connect(hum.detune); sway.connect(band.detune); osc("sine", 0.45, sway); // revving, mostly while the guide speaks
    }
    const loop = { gain, voices, next: ctx.currentTime + 0.1, step: 0, stop: () => { for (const n of running) n.stop(); gain.disconnect(); } };
    return (this.loops[kind] = loop);
  }

  /** Notes are queued a moment ahead of when they sound. */
  private play(): void {
    const ctx = this.ctx!, soon = ctx.currentTime + 0.2, s = this.loops.singers, m = this.loops.music;
    if (s && s.next < soon) {
      const at = Math.max(s.next, ctx.currentTime), chord = CHORDS[s.step++ % CHORDS.length]!;
      s.voices.forEach((o, k) => o.frequency.setTargetAtTime(chord[k]!, at + k * 0.03, 0.05));
      s.next = at + K.singers.chordSec;
    }
    if (m && m.next < soon) { // heard through a wall: a kick and a bass line
      const at = Math.max(m.next, ctx.currentTime), beat = 60 / K.music.bpm, step = m.step++;
      const hit = (hz: number, to: number, start: number, sec: number, level: number): void => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(hz, start); o.frequency.exponentialRampToValueAtTime(to, start + sec * 0.6); g.gain.setValueAtTime(level, start); g.gain.exponentialRampToValueAtTime(0.001, start + sec); o.connect(g).connect(m.gain); o.start(start); o.stop(start + sec); };
      const root = BASS[Math.floor(step / 4) % BASS.length]!;
      hit(120, 42, at, 0.28, 1); hit(root * 2, root * 2, at + beat / 2, beat * 0.45, 0.55);
      m.next = at + beat;
    }
  }

  /** The tower bell, softer the farther off. A bell's partials: the hum an octave down, the strike, a minor third, the fifth and two above. */
  private ring(strikes: number): void {
    const ctx = this.ctx, B = K.bell, p = this.world.pos(), near = 1 - Math.hypot(p.x - B.x, p.z - B.z) / B.range;
    if (!ctx || strikes <= 0 || near <= 0) return;
    for (let n = 0; n < strikes; n++) for (const [ratio, level, last] of [[0.5, 0.5, 1], [1, 0.8, 0.8], [1.19, 0.5, 0.6], [1.5, 0.3, 0.5], [2, 0.5, 0.45], [2.74, 0.2, 0.25]] as const) {
      const at = ctx.currentTime + 0.05 + n * B.gapSec, o = ctx.createOscillator(), g = ctx.createGain(), sec = B.sec * last;
      o.frequency.value = B.hz * ratio;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(B.gain * level * (0.15 + 0.85 * near * near), at + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, at + sec);
      o.connect(g).connect(this.master); o.start(at); o.stop(at + sec);
    }
  }

  /** A dog, d meters away. */
  bark(d: number): void {
    const ctx = this.ctx, near = 1 - d / K.bark.range;
    if (!ctx || !this.audible || near <= 0) return;
    for (let n = 0; n < 1 + Math.floor(Math.random() * 3); n++) {
      const at = ctx.currentTime + n * 0.24, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), hz = 330 + Math.random() * 120;
      o.type = "sawtooth"; o.frequency.setValueAtTime(hz * 0.7, at); o.frequency.linearRampToValueAtTime(hz * 1.4, at + 0.04); o.frequency.exponentialRampToValueAtTime(hz * 0.6, at + 0.14);
      f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 1.5;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(K.bark.gain * near * near, at + 0.015); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      o.connect(f).connect(g).connect(this.master); o.start(at); o.stop(at + 0.17);
    }
  }

  dispose(): void { this.unwatch(); void this.ctx?.close(); }
}
