// Remembers where the player stands so the next visit starts there: in the save (this browser) and, when signed in, in the account.
import type { Account } from "../core/account";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { movedEnough, type Spot } from "../core/resume";
import type { SaveData } from "../core/save";

const R = CONFIG.resume;

export class ResumePoint implements System {
  readonly runWhenPaused = true;
  private noteIn = 0;
  private accountIn = R.accountSec;
  private sent: Spot | null = null;
  private user: string | null = null;

  /** here: where to start again, or null when there is no good answer right now (mid doorway). On foot and outdoors it is where they stand; in a car or helicopter the spot below, since they get out there; indoors the doorstep. */
  constructor(private save: SaveData, private account: Pick<Account, "id" | "saveSpot"> | null, private persist: () => void, private playing: () => boolean, private here: () => Spot | null) {}

  update(dt: number): void {
    if (this.account && this.account.id !== this.user) { this.user = this.account.id; this.sent = null; }
    if (!this.playing()) return;
    if ((this.noteIn -= dt) <= 0) { this.noteIn = R.noteSec; this.note(); }
    if ((this.accountIn -= dt) <= 0) { this.accountIn = R.accountSec; void this.upload(); }
  }

  /** Put the current spot in the save object. */
  note(): void {
    const p = this.playing() ? this.here() : null;
    if (p) this.save.position = { x: p.x, y: p.y, z: p.z };
  }

  /** Save here and to the account now, for a hidden tab, the title screen or a sign out. */
  flush(): Promise<void> {
    this.note();
    this.persist();
    return this.upload();
  }

  private async upload(): Promise<void> {
    const p = this.save.position;
    if (!this.account?.id || !p || !movedEnough(this.sent, p)) return;
    this.sent = p;
    if (!(await this.account.saveSpot(p))) this.sent = null; // try again next time
  }
}
