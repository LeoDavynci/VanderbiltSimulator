import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { Avatar } from "../player/avatar";
import { defaultLook } from "../player/character";
import type { Walker } from "../player/walker";
import { el, uiRoot } from "../ui/dom";
import type { BuildingAccess } from "./buildingAccess";
import type { ClubShow } from "./clubRoom";
import type { RoomPeople } from "./roomPeople";
import { BarPursuit, distance, SLAP, type Spot } from "./barPursuit";
import { pursuitPose } from "./pursuitPose";

const C = CONFIG.barFight, P = CONFIG.avatar.punch;
const seconds = (t: number): string => t.toFixed(1) + "s";

/** Local NPCs, just like the room's seated visitors and the live show. */
export class BarFight implements System {
  private readonly hud = el("div", "u-bar-fight", "", uiRoot());
  private venue: string | null = null;
  private chase?: BarPursuit;
  private guards: Avatar[] = [];
  private approach: Spot[] = [];
  private time = 0;
  private result = 0;

  constructor(private scene: Scene, private walker: Walker, private access: BuildingAccess,
    private show: ClubShow, private people: RoomPeople, private events: EventBus) {
    this.hud.hidden = true;
  }

  private target(p: Spot, yaw?: number) {
    let range: number = P.reach, found: { point: Spot; react: () => void } | undefined;
    const check = (point: Spot, react: () => void) => {
      const dx = point.x - p.x, dz = point.z - p.z, d = Math.hypot(dx, dz);
      if (Math.abs(point.y - p.y) > C.vertical || d > range) return;
      if (yaw !== undefined && dx * Math.sin(yaw) + dz * Math.cos(yaw) < P.coneCos * d) return;
      range = d;
      found = { point, react };
    };
    for (const seat of this.people.patrons()) check(seat, () => {
      if (this.chase) this.people.unseat(seat, this.chase.knockOff(seat, yaw ?? seat.yaw));
    });
    const dancers = this.show.current?.dancers ?? [];
    for (let i = 0; i < dancers.length; i++) {
      const dancer = dancers[i]!;
      if (!dancer.dj && (!this.chase || this.chase.runners[i]?.next === -2)) check(dancer, () => {
        const runner = this.chase?.runners[i];
        if (runner) runner.stun = C.flinch;
      });
    }
    if (this.chase) for (const r of this.chase.runners) {
      if (!r.done && r.fall === undefined) check(r, () => { r.stun = C.flinch; r.punchP = null; });
    }
    return found;
  }

  inReach(x: number, y: number, z: number): Spot | null {
    return this.venue ? this.target({ x, y, z })?.point ?? null : null;
  }

  punch(p: Spot, yaw: number): boolean {
    if (!this.venue) return false;
    const target = this.target(p, yaw);
    if (!target) return false;
    this.start();
    target.react();
    return true;
  }

  /** Also called for a successful hit on another player in the room. */
  start(): void {
    if (!this.venue || (this.chase && !this.chase.finished)) return;
    if (this.chase) this.clear();
    const p = this.walker.pose, room = this.show.current;
    if (room) {
      const homes = room.dancers.filter(d => !d.dj);
      if (!homes.length) return;
      this.chase = new BarPursuit(true, homes, p);
      room.pursuit = this.chase.runners;
    } else {
      const homes = [5, 9].map(n => this.approach.at(-n) ?? this.approach[0] ?? p);
      this.chase = new BarPursuit(false, homes, p);
      this.guards = homes.map((home, i) => {
        const guard = new Avatar(this.scene, { ...defaultLook(), cloth: 2, bottomColor: 2, build: 3,
          hairStyle: 0, skin: i ? 4 : 1, bag: 0, glasses: 1 });
        guard.root.scaling.setAll(1.09);
        guard.place(home.x, home.y, home.z, 0);
        guard.setVisible(true);
        return guard;
      });
    }
    this.result = 0;
  }

  private finish(text: string): void {
    this.result = C.resultSec;
    this.hud.textContent = text + " · Best evasion " + seconds(this.chase!.best);
    this.hud.hidden = false;
  }

  update(dt: number): void {
    const venue = (this.show.current || this.access.broadwayBar) ? this.access.currentBuilding : null;
    if (venue !== this.venue) {
      if (this.chase && !this.chase.finished) this.finish("Escaped");
      this.clear();
      this.venue = venue;
    }
    if (this.result > 0 && (this.result -= dt) <= 0) this.hud.hidden = true;
    if (!venue) return;
    const p = this.walker.pose, grounded = this.walker.motion.grounded;
    const c = this.chase;
    if (!c) {
      if (grounded && (!this.approach.length || distance(this.approach.at(-1)!, p) > C.breadcrumb)) {
        this.approach.push(p);
        if (this.approach.length > 10) this.approach.shift();
      }
      return;
    }
    this.time += dt;
    const active = !c.finished;
    c.update(dt, p, grounded, yaw => {
      const hit = c.club ? this.walker.crowdSlap(yaw) : this.walker.hit(yaw, SLAP);
      if (hit) this.events.emit("bop", { slap: true });
      return hit;
    });
    this.guards.forEach((guard, i) => {
      const r = c.runners[i]!;
      guard.setVisible(r.next !== -2);
      guard.place(r.x, r.y, r.z, r.yaw);
      guard.apply(pursuitPose(r, this.time, guard.root.scaling.y), dt);
    });
    if (c.finished) {
      if (active) this.finish(c.club ? "Crowd settled" : "Fight over");
      if (c.settled) this.clear();
      return;
    }
    const who = `${c.club ? "Crowd" : "Bar chase"} · ${c.runners.length - c.hits} left`;
    const text = `${who}   |   Evading ${seconds(c.streak)}   ·   Best ${seconds(c.best)}`;
    this.hud.hidden = false;
    if (this.hud.textContent !== text) this.hud.textContent = text;
  }

  private clear(): void {
    if (this.show.current) this.show.current.pursuit = [];
    for (const g of this.guards) g.dispose();
    this.people.recall();
    this.guards = [];
    this.chase = undefined;
    this.approach = [];
  }

  dispose(): void { this.clear(); this.hud.remove(); }
}
