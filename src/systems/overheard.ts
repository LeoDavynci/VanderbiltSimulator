import { downtown } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { BROADWAY_EXCHANGES, EXCHANGES, pickExchange, type Exchange, type Mood } from "../npc/overheard";
import { mulberry32 } from "../props/ambientMath";

const O = CONFIG.crowd.social.overheard;
/** The crowd's side: who is talking near a place, and giving one of them the floor. */
export interface Talkers { talkers(x: number, z: number, range: number): number[][]; cue(group: readonly number[], who: number): boolean }

/** Friends near the player say something to each other: one short exchange at a time, a line at a time, dropped when they part or walk off. */
export class Overheard implements System {
  private rng = mulberry32(CONFIG.crowd.seed + 301);
  private t = 3;
  private at = 0;
  private now: { group: number[]; ex: Exchange; broadway: boolean } | null = null;
  private recent: Exchange[] = [];
  /** The last speaker laughs. */
  onLaugh: (npc: number) => void = () => {};

  constructor(private crowd: Talkers, private say: (npc: number, text: string) => boolean, private player: () => { x: number; z: number }, private quiet: () => boolean, private moods: () => Mood[]) {}

  update(dt: number): void {
    if ((this.t -= dt) > 0) return;
    if (this.quiet()) { this.now = null; this.t = 1; return; }
    const p = this.player(), broadway = downtown(p.x);
    if (this.now?.broadway !== broadway) this.now = null;
    if (!this.now) {
      const groups = this.crowd.talkers(p.x, p.z, O.range), group = groups[Math.floor(this.rng() * groups.length)], ex = group && pickExchange(group.length, this.moods(), this.rng, this.recent, broadway ? BROADWAY_EXCHANGES : EXCHANGES);
      if (!group || !ex) { this.t = 1; return; }
      this.now = { group, ex, broadway }; this.at = 0;
      this.recent.push(ex);
      if (this.recent.length > O.recent) this.recent.shift();
    }
    const { group, ex } = this.now, [who, text] = ex.lines[this.at]!;
    if (!this.crowd.cue(group, who) || !this.say(group[who]!, text)) { this.now = null; this.t = 1; return; }
    this.t = O.lineSec;
    if (++this.at < ex.lines.length) return;
    if (this.rng() < O.laugh) this.onLaugh(group[(who + 1) % group.length]!);
    this.now = null;
    this.t += O.gap[0] + this.rng() * (O.gap[1] - O.gap[0]);
  }
}
