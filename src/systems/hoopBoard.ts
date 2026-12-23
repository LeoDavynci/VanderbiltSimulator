import type { EventBus } from "../core/events";
import { writeSave, type SaveData } from "../core/save";
import { topScores, type HoopScore } from "../net/hoops";

export interface HoopBoardHost {
  me(): string | null; // your name on the board, null when not online
  ask(): void;
  post(points: number): void;
  record(text: string): void; // tell the player about someone's new record
}

/** The basketball leaderboard, most points in a row without a miss. Your own best is kept on this computer, the shared board by the relay. */
export class HoopBoard {
  board: readonly HoopScore[] = [];
  private announce = false; // show the board once it arrives

  constructor(private events: EventBus, private host: HoopBoardHost, private save: SaveData, private store: (save: SaveData) => void = writeSave) {}

  get best(): number { return this.save.bestBasketball ?? 0; }

  refresh(): void { this.host.ask(); }

  /** Points of the streak so far. A new best is saved at once, so closing the tab does not lose it. */
  streak(points: number): void {
    if (points <= this.best) return;
    this.save.bestBasketball = points;
    this.store(this.save);
  }

  /** The streak is over. */
  finish(points: number): void {
    const me = this.host.me();
    if (!me || points <= (this.board.find((e) => e.name === me)?.points ?? 0)) return;
    this.announce = true;
    this.host.post(points);
  }

  receive(board: readonly HoopScore[], record = false): void {
    this.board = board;
    const top = board[0], me = this.host.me();
    if (record && top) this.host.record(`${top.name} set a new basketball record: ${top.points} points without a miss`);
    if (!this.announce) return;
    this.announce = false;
    this.events.emit("toast", { title: "Points without a miss", body: topScores(board, me).map((e) => `${e.rank}. ${e.name}  ${e.points}`).join("\n") });
  }
}
