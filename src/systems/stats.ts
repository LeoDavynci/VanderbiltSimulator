// Counts time played, distance, web swings, bonks, crashes and records into the save, and keeps a signed in player's copy of their progress in their account.
import type { Account } from "../core/account";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { SaveData } from "../core/save";
import { mergeStats, sameStats, statsOf } from "../core/stats";

const S = CONFIG.stats;

export type SyncState = "local" | "guest" | "saving" | "saved" | "failed";

/** What the player is doing right now. own: they are moving themselves, not flying with the dev cheat, in the helicopter or piloting the drone. */
export interface Motion { swinging: boolean; driving: boolean; own: boolean; speed: number; height: number }

export class StatsTracker implements System {
  readonly runWhenPaused = true;
  private last: { x: number; z: number } | null = null;
  private swinging = false;
  private crashGap = 0;
  private saveIn: number = S.saveSec;
  private syncIn = 0;
  private user: string | null = null;
  private result: "saving" | "saved" | "failed" = "saving";
  private busy: Promise<void> | null = null;

  constructor(
    private save: SaveData, private account: Pick<Account, "id" | "readStats" | "writeStats"> | null, private persist: () => void,
    private playing: () => boolean, private pos: () => { x: number; z: number }, private motion: () => Motion,
    private restored: (discovered: readonly string[]) => void, events: EventBus,
  ) {
    events.on("bop", ({ mine }) => { if (mine) save.bonks = (save.bonks ?? 0) + 1; });
    events.on("crash", () => { // one scrape of the bumper can report more than once
      if (this.crashGap > 0 || !motion().driving) return;
      this.crashGap = S.crashGapSec;
      save.crashes = (save.crashes ?? 0) + 1;
    });
  }

  /** Where the account copy stands, for the profile. */
  get state(): SyncState { return !this.account ? "local" : this.account.id ? this.result : "guest"; }

  update(dt: number): void {
    if (this.account && this.account.id !== this.user) { this.user = this.account.id; this.result = "saving"; this.syncIn = 0; }
    if ((this.syncIn -= dt) <= 0) { this.syncIn = S.syncSec; void this.sync(); }
    if ((this.saveIn -= dt) <= 0) { this.saveIn = S.saveSec; this.persist(); }
    if (!this.playing()) { this.last = null; return; }
    this.crashGap -= dt;
    const s = this.save, p = this.pos(), m = this.motion(), swinging = m.swinging;
    if (m.own) {
      if (m.speed <= S.maxSpeedMps) s.topSpeedMps = Math.max(s.topSpeedMps ?? 0, m.speed);
      if (Number.isFinite(m.height)) s.highestM = Math.max(s.highestM ?? 0, m.height);
    }
    s.timePlayedSec = (s.timePlayedSec ?? 0) + dt;
    const moved = this.last ? Math.hypot(p.x - this.last.x, p.z - this.last.z) : 0;
    if (moved > 0 && moved <= S.maxSpeedMps * dt) s.distanceM = (s.distanceM ?? 0) + moved; // a jump farther than that is a reset or a door, not travel
    this.last = { x: p.x, z: p.z };
    if (swinging && !this.swinging) s.websSwung = (s.websSwung ?? 0) + 1;
    this.swinging = swinging;
  }

  /** Save here and to the account now, for a hidden tab or a sign out. */
  flush(): Promise<void> {
    this.persist();
    return this.sync();
  }

  private sync(): Promise<void> {
    return (this.busy ??= this.combine().finally(() => { this.busy = null; }));
  }

  /** Read the account copy, combine it with this browser's, and write back anything it is missing. A failed read writes nothing. */
  private async combine(): Promise<void> {
    if (!this.account) return;
    const id = this.account.id;
    if (!id) return;
    try {
      const cloud = await this.account.readStats(id);
      if (this.account.id !== id) return;
      const someoneElses = this.save.statsOwner !== undefined && this.save.statsOwner !== id; // a shared computer: do not hand one player's finds to another
      const merged = mergeStats(someoneElses ? null : statsOf(this.save), cloud);
      Object.assign(this.save, merged, { statsOwner: id });
      this.persist();
      this.restored(merged.discovered);
      if (!sameStats(merged, cloud)) await this.account.writeStats(id, merged);
      this.result = "saved";
    } catch {
      this.result = "failed";
    }
  }
}
