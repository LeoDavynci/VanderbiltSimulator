// The keys of the football game, as the Pad the match is stepped with. Read once a frame, handed to one step: a press is never lost between two steps nor used twice.
import { IDLE_PAD, RECEIVERS, type Pad } from "../sim/footballTypes";

export interface KeySource { pressed(code: string): boolean; held(code: string): boolean }
/** What the keys mean now. set: lined up. live: the ball is snapped. ready: everyone is in place, so the snap may go. cards: how many there are to pick from. */
export interface KeysNow { readonly on: "call" | "set" | "live" | "kick" | "rest"; readonly attack: boolean; readonly passing: boolean; readonly ready: boolean; readonly cards: number; readonly needle: number }

const DIGITS = [1, 2, 3, 4, 5, 6].map((n) => [`Digit${n}`, `Numpad${n}`] as const);

export class FootballKeys {
  private pad: Pad = { ...IDLE_PAD };
  private snap = false; // asked for, and waiting for everyone to be in place
  private was: KeysNow["on"] = "rest";

  /** No badge fills: a throw goes the moment its key goes down. */
  get held(): { readonly key: number; readonly power: number } | null { return null; }

  read(keys: KeySource, now: KeysNow, steer: (right: number, forward: number) => { mx: number; mz: number }, _dt: number): void {
    const p = this.pad, tap = (code: string): boolean => keys.pressed(code), down = (code: string): number => (keys.held(code) ? 1 : 0);
    if (now.on !== this.was) { this.clear(); this.was = now.on; }
    Object.assign(p, steer(down("KeyD") - down("KeyA"), down("KeyW") - down("KeyS")));
    p.sprint = keys.held("ShiftLeft") || keys.held("ShiftRight");
    const space = tap("Space"), hit = tap("KeyE"), dive = tap("KeyX"), swap = tap("KeyQ"), digit = DIGITS.findIndex((codes) => codes.map(tap).some(Boolean));
    if (tap("KeyT") && now.on !== "live") p.timeout = true;
    if (now.on === "call" && digit >= 0 && digit < now.cards) p.call = digit;
    if (now.on === "kick" && now.attack && (hit || space)) p.needle = now.needle;
    if (now.on === "rest" && space) p.action = true;
    if (now.on === "set" && now.attack) {
      if (space) this.snap = true;
      if (this.snap && now.ready) { this.snap = false; p.action = true; }
    }
    if ((now.on === "set" && !now.attack) || now.on === "live") { p.action ||= space; p.hit ||= hit; p.dive ||= dive; p.swap ||= swap; }
    if (now.on === "live" && now.passing && digit >= 0 && digit < RECEIVERS.length) { p.throwTo = digit; p.power = 1; }
  }

  // The same from the mouse.
  card(index: number): void { this.pad.call = index; }
  timeout(): void { this.pad.timeout = true; }
  skip(): void { this.pad.skip = true; }

  /** For one step of the match: what is held stays, what was pressed is used up. */
  take(): Pad {
    const { mx, mz, sprint } = this.pad, now = this.pad;
    this.pad = { ...IDLE_PAD, mx, mz, sprint };
    return now;
  }
  clear(): void { this.pad = { ...IDLE_PAD }; this.snap = false; }
}
