import type { EventBus } from "../core/events";
import { writeSave, type SaveData } from "../core/save";
import { topScores, type HoopScore } from "../net/hoops";

export interface HoopBoardHost {
  me(): string | null; // your name on the board, null when not online
  ask(): void;
  post(points: number): void;
  record(text: string): void; // tell the player about someone's new record
}

/** The basketball leaderboard, most points in a row without a miss: this week's board and the best ever, kept by the relay. Your own best is kept on this computer. */
export class HoopBoard {
  board: readonly HoopScore[] = []; // this week
  private roomTop: HoopScore | null = null;
  private announce = false; // show the board once it arrives
  private final = ""; // shown over the board once the player has stopped
  private beaten = false; // this streak passed your best

  constructor(private events: EventBus, private host: HoopBoardHost, private save: SaveData, private store: (save: SaveData) => void = writeSave) {}

  /** The best ever: the room's, or your own when playing alone. */
  get top(): HoopScore | null { return this.host.me() ? this.roomTop : this.best ? { name: "You", points: this.best } : null; }
  get best(): number { return this.save.bestBasketball ?? 0; }

  refresh(): void { this.final = ""; this.host.ask(); }

  /** Points of the streak so far. A new best is saved at once, so closing the tab does not lose it. */
  streak(points: number): void {
    if (points <= this.best) return;
    this.beaten = true;
    this.save.bestBasketball = points;
    this.store(this.save);
  }

  /** The streak is over. The relay decides whether it counts: the board here may be last week's. */
  finish(points: number): void {
    if (this.beaten) this.events.emit("earn", { kind: "best" }); // once a streak, not once a basket
    this.beaten = false;
    const me = this.host.me();
    if (!me) return;
    this.announce = points > (this.board.find((e) => e.name === me)?.points ?? 0);
    this.host.post(points);
  }

  /** The player has stopped: their best streak of the visit, over the week's board. A score the relay has yet to add shows once it answers. */
  leave(points: number, why = ""): void {
    this.final = `Final score: ${points}`;
    this.show(why);
  }

  private show(why = ""): void {
    const places = this.host.me() ? topScores(this.board, this.host.me()).map((e) => `${e.rank}. ${e.name}  ${e.points}`) : [];
    this.events.emit("toast", { title: "Basketball", body: [this.final, why, places.length ? "Best of the week" : `Your best ${this.best}`, ...places].filter(Boolean).join("\n") });
  }

  receive(board: readonly HoopScore[], top: HoopScore | null, record = false): void {
    this.board = board;
    this.roomTop = top;
    if (record && top) this.host.record(`${top.name} set a new basketball record: ${top.points} points without a miss`);
    if (!this.announce) return;
    this.announce = false;
    this.show();
  }
}
