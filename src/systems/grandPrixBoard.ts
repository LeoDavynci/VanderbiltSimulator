import { writeSave, type SaveData } from "../core/save";
import { RACE_BOARD_SIZE, type RaceTime } from "../net/race";
import type { Net } from "./net";

type Room = Pick<Net, "online" | "name" | "grandPrix" | "onGrandPrixBoard">;

/** Personal laps survive disconnects. Show them until a relay that supports the circuit supplies its room standings. */
export class GrandPrixBoard {
  private room: readonly RaceTime[] | null = null;
  private local: RaceTime[];
  private running = false;

  constructor(private net: Room, private save: SaveData, private store: (save: SaveData) => void = writeSave) {
    const laps = Array.isArray(save.grandPrixLaps) ? save.grandPrixLaps : [];
    this.local = laps.filter((sec) => Number.isFinite(sec) && sec > 0).sort((a, b) => a - b)
      .slice(0, RACE_BOARD_SIZE).map((sec) => ({ name: "You", sec }));
    net.onGrandPrixBoard = (board) => { this.room = board; };
  }

  get online(): boolean { return this.net.online && this.room !== null; }
  get me(): string { return this.online ? this.net.name : "You"; }
  get board(): readonly RaceTime[] { return this.online ? this.room! : this.local; }
  get best(): number | null { return this.local[0]?.sec ?? null; }

  refresh(): void { this.net.grandPrix({ t: "gpask" }); }

  start(): void {
    this.running = true;
    this.net.grandPrix({ t: "gpstart" });
  }

  cancel(): void {
    if (this.running) this.net.grandPrix({ t: "gpcancel" });
    this.running = false;
  }

  finish(sec: number): void {
    if (!this.running || !Number.isFinite(sec) || sec <= 0) return;
    this.running = false;
    this.local = [...this.local, { name: "You", sec }].sort((a, b) => a.sec - b.sec).slice(0, RACE_BOARD_SIZE);
    this.save.grandPrixLaps = this.local.map((lap) => lap.sec);
    this.store(this.save);
    this.net.grandPrix({ t: "gptime", sec });
  }
}
