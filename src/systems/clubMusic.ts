// The songs in the clubs, made in code: a kick on every beat, hats between, a bass, and a plucked line that has wandered in from another kind of
// bar. It also keeps the time the lights follow. No recordings.
import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import { mixLevel } from "../core/mixer";
import { partAt } from "../world/luckyClub/show";

const S = CONFIG.luckyClub.show, M = S.music, STEP = 60 / S.bpm / 4; // sixteenths
/** What makes one club's song its own. */
export interface Song { /** One bass note for every two bars, Hz. */ roots: readonly number[]; /** Sixteen steps in half notes above the root, -1 rests. */ roll: readonly number[]; lead: OscillatorType; /** The bass slides up into each note like an engine turning over. */ growl: boolean; /** Somebody hits an anvil instead of clapping. */ anvil: boolean }
export const BANJO: Song = { roots: [55, 65.41, 73.42, 49], roll: [0, 7, 12, 3, 7, 12, 0, 7, 10, 12, 7, 3, 0, 7, 12, 15], lead: "triangle", growl: false, anvil: false };
export const DIESEL: Song = { roots: [41.2, 41.2, 49, 36.71], roll: [0, -1, 12, -1, 10, 12, -1, 7, 0, -1, 12, 15, -1, 10, 7, -1], lead: "square", growl: true, anvil: true };

export class ClubMusic {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private filter!: BiquadFilterNode; private noise!: AudioBuffer;
  private volume: number; private paused = false; private focused = isTabAudioActive(); private inside = false;
  private song = BANJO; private step = 0; private next = 0; private clock = 0;
  private readonly unwatch: () => void;

  constructor(events: EventBus, volume: number) {
    this.volume = volume;
    events.on("settingsChanged", (s) => { this.volume = s.volume * mixLevel(s.mix, "crowd"); this.sync(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.sync(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.sync(); });
  }
  private get audible(): boolean { return this.inside && this.focused && !this.paused && this.volume > 0; }
  private sync(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.audible ? this.volume * M.gain : 0;
    if (this.audible) { if (this.ctx.state === "suspended") void this.ctx.resume(); } else if (this.ctx.state === "running") void this.ctx.suspend();
  }
  /** The door opened from inside a key press, so the browser lets the sound start. */
  enter(song: Song): void {
    this.song = song; this.inside = true; this.clock = 0; this.step = 0;
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; } // no sound card: the lights keep their own time
      const ctx = this.ctx, squeeze = ctx.createDynamicsCompressor(); this.master = ctx.createGain(); this.filter = ctx.createBiquadFilter(); this.filter.type = "lowpass"; this.filter.frequency.value = M.openHz; this.filter.connect(squeeze).connect(this.master).connect(ctx.destination);
      this.noise = ctx.createBuffer(1, 22050, 22050); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    this.next = this.ctx.currentTime + 0.05; this.sync();
  }
  leave(): void { this.inside = false; this.sync(); }

  /** Moves on, and says how many seconds into the night it is. near: 1 in the hall, 0 behind a wall. */
  update(dt: number, near: number): number {
    this.clock += dt;
    const ctx = this.ctx; if (!ctx || !this.audible || ctx.state !== "running") return this.clock;
    this.filter.frequency.setTargetAtTime(M.muffledHz * (M.openHz / M.muffledHz) ** near, ctx.currentTime, 0.15);
    const heard = this.step * STEP - (this.next - ctx.currentTime), off = heard - this.clock; // the picture follows the sound
    if (Math.abs(off) > 0.5) { this.step = Math.ceil(this.clock / STEP); this.next = ctx.currentTime + this.step * STEP - this.clock; } else this.clock += off * Math.min(1, dt * 4);
    while (this.next < ctx.currentTime + M.lookahead) { this.play(this.step++, Math.max(this.next, ctx.currentTime)); this.next += STEP; }
    return this.clock;
  }
  private note(type: OscillatorType, hz: number, at: number, sec: number, level: number, to?: number): void { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + sec * 0.5); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(level, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, at + sec); o.connect(g).connect(this.filter); o.start(at); o.stop(at + sec + 0.02); }
  private hiss(at: number, sec: number, level: number, hz: number): void { const c = this.ctx!, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; f.type = "highpass"; f.frequency.value = hz; g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(0.0005, at + sec); n.connect(f).connect(g).connect(this.filter); n.start(at, Math.random() * 0.5); n.stop(at + sec); }
  private play(step: number, at: number): void {
    const beat = step / 4, { part, t } = partAt(beat), song = this.song, root = song.roots[Math.floor(beat / 8) % song.roots.length]!, s = step % 16, loud = part === "drop" ? 1 : 0.8;
    if (part !== "break" && step % 4 === 0) this.note("sine", 128, at, 0.3, 0.95 * loud, 43);
    if (part !== "break" && step % 4 === 2) this.hiss(at, 0.07, 0.16 * loud, 7000);
    if ((part === "groove" || part === "drop") && step % 8 === 4) { if (song.anvil) for (const [hz, l] of [[1318, 0.09], [2093, 0.06], [3322, 0.04]] as const) this.note("sine", hz, at, 0.3, l * loud); this.hiss(at, 0.16, (song.anvil ? 0.18 : 0.3) * loud, 1500); } // the clap
    if (part === "build" && (t < 0.5 ? step % 4 === 0 : t < 0.8 ? step % 2 === 0 : true)) this.hiss(at, 0.09, 0.1 + 0.2 * t, 1800);
    if (part !== "break" && step % 4 !== 0) { this.note("sawtooth", root, at, STEP * 0.95, part === "drop" ? 0.3 : 0.2, song.growl ? root * 1.5 : undefined); if (song.growl) this.note("square", root * 2, at, STEP * 0.6, 0.08, root * 1.5); }
    const n = song.roll[s]!; if (n >= 0 && (part !== "drop" || s % 4 !== 1)) { const hz = root * 4 * 2 ** (n / 12); this.note(song.lead, hz, at, 0.22, song.lead === "square" ? 0.1 : 0.24); this.note("square", hz * 2, at, 0.05, 0.05); }
    if (part === "drop" && (s === 0 || s === 6 || s === 12)) for (const k of [0, 7, 12]) this.note("sawtooth", root * 4 * 2 ** (k / 12), at, 0.24, 0.09);
    if (part === "break" && step % 32 === 0) for (const k of [0, 7, 12, 15]) this.note("triangle", root * 2 * 2 ** (k / 12), at, STEP * 30, 0.1);
  }
  dispose(): void { this.unwatch(); void this.ctx?.close(); }
}
