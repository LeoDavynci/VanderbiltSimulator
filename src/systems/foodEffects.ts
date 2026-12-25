// The boosts from cafe food and drinks: applies them to the player and lists them on the right of the screen.
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { FOODS } from "../../shared/foodDatabase";
import { boostText, consumed, stacked, ticked, type Boosts } from "../props/foodEffectMath";
import { el, uiRoot } from "../ui/dom";

export class FoodEffects implements System {
  private left: Boosts = new Map();
  private readonly box = el("div", "u-effects", "", uiRoot());
  private shown = "";

  /** blocked: a timed run is on, when boosts would spoil the leaderboards. */
  constructor(events: EventBus, private target: { boost: { speed: number; jump: number } }, private blocked: () => boolean) {
    events.on("modeStarted", () => { this.left = new Map(); this.apply(); });
  }

  /** A sip or bite of item: starts its boost, or tops it back up. */
  consume(item: number): void { this.left = consumed(this.left, item); }

  update(dt: number): void {
    this.left = ticked(this.left, dt);
    this.apply();
  }

  private apply(): void {
    const off = this.blocked();
    const total = stacked(this.left);
    this.target.boost = off ? { speed: 1, jump: 1 } : total;
    const rows: (readonly [string, string, string])[] = [...this.left].map(([item, sec]) => [FOODS[item]!.name, off ? "paused for the timed run" : boostText(FOODS[item]!), `${Math.ceil(sec)}s`]);
    if (rows.length > 1 && !off) rows.push(["Stacked total", boostText(total), ""]);
    const text = rows.join("|");
    if (text === this.shown) return; // the page changes once a second, not every frame
    this.shown = text;
    this.box.replaceChildren(...rows.map(([name, what, time]) => {
      const row = el("div", "u-panel u-effect");
      el("b", "", name, row);
      el("span", "", what, row);
      el("i", "", time, row);
      return row;
    }));
  }
}
