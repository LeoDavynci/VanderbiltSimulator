// One room's kart races: check in, vote, grid, lights, laps, results. No engine imports: the relay runs it, and so does the game when offline.
import { K1_GRID_SLOTS, K1_LAP_M, K1_TRACK_WIDTH, k1At, k1Grid, k1Local, k1Project } from "../../shared/k1Track";
import {
  classify, KART_COUNTDOWN_SEC, KART_FINISH_SEC, KART_GRID_SEC, KART_HOLD_SEC, KART_JUMP_M, KART_JUMP_SEC, KART_LAPS, KART_LIGHTS,
  KART_MIN_LAP_SEC, KART_RACE_MAX_SEC, KART_RESULTS_SEC, type KartEntry, type KartMode, type KartPhase, type KartRacer, type KartState,
} from "./kart";

const CLOCK_SLACK_SEC = 2; // how far a racer's lap times may add up away from our own clock: lag both ways

/** What we know of a racer's kart from its poses. passed: thirds of the lap driven through in order. */
interface Driver { at: { x: number; z: number } | null; boxed: boolean; jumped: boolean; near?: number; passed: number }

export class KartSession {
  private phase: KartPhase = "open";
  private mode: KartMode = "grid";
  private next: KartEntry[] = [];
  private racers: KartRacer[] = [];
  private drivers = new Map<number, Driver>();
  private bests = new Map<number, number>(); // best lap of each player, for the next grid
  private timer: ReturnType<typeof setTimeout> | undefined;
  private until: number | null = null; // when the phase ends, if we say
  private startAt = 0; // lights out

  /** A lap that counts was driven. */
  onLap: (id: number, name: string, sec: number) => void = () => {};

  constructor(private tell: (state: KartState) => void, private random: () => number = Math.random, private now: () => number = Date.now) {}

  get state(): KartState {
    const left = this.until === null ? null : Math.max(0, (this.until - this.now()) / 1000);
    return { phase: this.phase, mode: this.mode, left, next: this.next.map((e) => ({ ...e })), racers: this.racers.map((r) => ({ ...r })) };
  }

  get idle(): boolean { return this.phase === "open" && !this.next.length; }

  join(id: number, name: string): void {
    if (this.racing(id) || this.next.some((e) => e.id === id)) return;
    this.next.push({ id, name, vote: null });
    if (this.phase === "open") this.countdown(); else this.change();
  }

  leave(id: number): void {
    if (!this.next.some((e) => e.id === id)) return;
    this.next = this.next.filter((e) => e.id !== id);
    if (this.phase === "countdown" && !this.next.length) this.open(); else this.change();
  }

  vote(id: number, mode: KartMode): void {
    const entry = this.next.find((e) => e.id === id);
    if (!entry || entry.vote === mode) return;
    entry.vote = mode;
    this.change();
  }

  lap(id: number, lap: number, sec: number): void {
    const r = this.racing(id), d = this.drivers.get(id), clock = (this.now() - this.startAt) / 1000;
    if (this.phase !== "race" || !r || !d || lap !== r.laps + 1 || !(sec >= KART_MIN_LAP_SEC) || d.passed < 3 || !(Math.abs(r.total + sec - clock) <= CLOCK_SLACK_SEC)) return;
    r.laps = lap; r.total += sec; r.last = sec;
    d.passed = 0;
    if (!(this.mode === "trial" && d.jumped && lap === 1)) { // a jumped start does not count in a trial
      r.best = Math.min(sec, r.best ?? Infinity);
      this.bests.set(id, Math.min(sec, this.bests.get(id) ?? Infinity));
      this.onLap(id, r.name, sec);
    }
    const won = this.racers.some((o) => o.done);
    if (r.laps >= KART_LAPS || (this.mode === "grid" && won)) {
      r.done = true;
      if (!won) this.arm(Math.min(KART_FINISH_SEC, KART_RACE_MAX_SEC - clock), () => this.finish());
    }
    this.settle();
  }

  quit(id: number): void {
    const r = this.racing(id);
    if (!r) return;
    r.out = true;
    this.settle();
  }

  /** Left the room. The relay reuses ids, so their lap time goes too. */
  drop(id: number): void {
    this.bests.delete(id);
    if (!this.racing(id)) { this.leave(id); return; }
    this.next = this.next.filter((e) => e.id !== id);
    this.quit(id);
  }

  /** A pose, in world coordinates. */
  seen(id: number, x: number, z: number): void {
    const r = this.racing(id), d = this.drivers.get(id);
    if (!r || !d) return;
    const p = k1Local({ x, z });
    if (this.phase !== "race") {
      d.at = p;
      const box = k1Grid(r.slot);
      d.boxed ||= Math.hypot(p.x - box.x, p.z - box.z) <= KART_JUMP_M;
      return;
    }
    const off = (s: number): boolean => { const q = k1At(s); return Math.hypot(p.x - q.x, p.z - q.z) > K1_TRACK_WIDTH; };
    let s = k1Project(p.x, p.z, d.near).s;
    if (off(s)) s = k1Project(p.x, p.z).s; // lost them over a gap in the poses: look everywhere
    if (off(s)) return;
    d.near = s;
    // Karts start behind the line, in the last third, so that only counts once the first two have been driven.
    if (Math.floor((s / K1_LAP_M) * 3) === d.passed) d.passed++;
  }

  dispose(): void { clearTimeout(this.timer); }

  private change(): void { this.tell(this.state); }

  /** The racer, while their race is still on for them. */
  private racing(id: number): KartRacer | undefined {
    if (this.phase !== "grid" && this.phase !== "lights" && this.phase !== "race") return undefined;
    return this.racers.find((r) => r.id === id && !r.done && !r.out);
  }

  private arm(sec: number, then: () => void, shown = true): void {
    clearTimeout(this.timer);
    this.until = shown ? this.now() + sec * 1000 : null;
    this.timer = setTimeout(then, sec * 1000);
  }

  private open(): void {
    clearTimeout(this.timer);
    this.phase = "open"; this.until = null; this.racers = [];
    this.change();
  }

  private countdown(): void {
    this.phase = "countdown"; this.racers = [];
    this.arm(KART_COUNTDOWN_SEC, () => this.grid());
    this.change();
  }

  private grid(): void {
    const field = this.next.splice(0, K1_GRID_SLOTS), votes = (m: KartMode): number => field.filter((e) => e.vote === m).length;
    this.mode = votes("trial") > votes("grid") ? "trial" : "grid";
    const time = (e: KartEntry): number => this.bests.get(e.id) ?? Number.MAX_VALUE; // not Infinity: two without a time must compare equal
    field.sort((a, b) => time(a) - time(b));
    this.racers = field.map(({ id, name }, slot) => ({ id, name, slot, laps: 0, last: null, best: null, total: 0, penalty: 0, done: false, out: false }));
    this.drivers = new Map(field.map((e) => [e.id, { at: null, boxed: false, jumped: false, passed: 0 }]));
    this.phase = "grid";
    this.arm(KART_GRID_SEC, () => this.lights());
    this.change();
  }

  private lights(): void {
    const [lo, hi] = KART_HOLD_SEC;
    this.phase = "lights";
    this.arm(KART_LIGHTS + lo + (hi - lo) * this.random(), () => this.go(), false);
    this.change();
  }

  private go(): void {
    this.phase = "race";
    this.startAt = this.now();
    for (const r of this.racers) {
      const d = this.drivers.get(r.id)!, box = k1Grid(r.slot);
      d.jumped = d.boxed && !!d.at && Math.hypot(d.at.x - box.x, d.at.z - box.z) > KART_JUMP_M;
      if (d.jumped && this.mode === "grid") r.penalty = KART_JUMP_SEC;
    }
    this.arm(KART_RACE_MAX_SEC, () => this.finish(), false);
    this.change();
  }

  /** After someone finished a lap or left the race: over, or just tell. */
  private settle(): void {
    if (this.racers.every((r) => r.done || r.out)) this.finish(); else this.change();
  }

  private finish(): void {
    this.phase = "results";
    this.racers = classify(this.racers, this.mode);
    this.arm(KART_RESULTS_SEC, () => (this.next.length ? this.countdown() : this.open()));
    this.change();
  }
}
