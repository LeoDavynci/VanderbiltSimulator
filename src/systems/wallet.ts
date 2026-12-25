import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { writeSave, type SaveData } from "../core/save";
import { raceDay } from "../net/race";

/** Commodore Cash: pays for whatever the games report, for each minute played, and a bonus for the first play of each day. */
export class Wallet implements System {
  private played = 0; // seconds toward the next minute's pay

  constructor(private events: EventBus, private save: SaveData, private playing: () => boolean,
    private store: (save: SaveData) => void = writeSave, private now: () => Date = () => new Date()) {
    events.on("earn", ({ kind }) => this.pay(CONFIG.cash.pay[kind]));
    events.emit("cash", { balance: save.cash ?? 0, gained: 0 });
  }

  get balance(): number { return this.save.cash ?? 0; }

  /** False, and nothing taken, when there is not enough. */
  spend(price: number): boolean {
    if (price > this.balance) return false;
    this.pay(-price);
    return true;
  }

  update(dt: number): void {
    if (!this.playing()) return; // the title screen pays nothing
    this.played += dt;
    if (this.played >= CONFIG.cash.minuteSec) {
      this.played -= CONFIG.cash.minuteSec;
      this.pay(CONFIG.cash.pay.minute);
    }
    const day = raceDay(this.now());
    if (this.save.cashDay === day) return;
    this.save.cashDay = day;
    this.pay(CONFIG.cash.pay.daily);
  }

  private pay(gained: number): void {
    const balance = this.balance + gained;
    this.save.cash = balance;
    this.store(this.save);
    this.events.emit("cash", { balance, gained });
  }
}
