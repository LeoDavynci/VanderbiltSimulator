import { CONFIG } from "../core/config";

import { knockAt } from "../player/knock";

export const SLAP = 2;
const C = CONFIG.barFight;
export interface Spot { x: number; y: number; z: number }
export interface Pursuer extends Spot {
  yaw: number; speed: number; phase: number; punchP: number | null;
  home: Spot; start: number; fall?: number;
  next: number; done: boolean; stun: number;
}
export const distance = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Follow the player's route so the chase can turn corners and climb stairs. */
export class BarPursuit {
  readonly runners: Pursuer[];
  private trail: Spot[] = [];
  private cooldown: number = C.grace;
  private swinging?: Pursuer;
  streak = 0;
  best = 0;
  hits = 0;

  constructor(readonly club: boolean, homes: readonly Spot[], start: Spot) {
    this.trail.push({ ...start });
    this.runners = homes.map(p => this.runner(p, 0));
  }

  private runner(home: Spot, start: number): Pursuer {
    return { ...home, home, start, yaw: 0, speed: 0, phase: 0, punchP: null, next: start, done: false, stun: 0 };
  }

  knockOff(seat: Spot & { yaw: number }, attackerYaw: number): Pursuer {
    // Fall diagonally back from the table, then join at the current part of the route.
    const r = this.runner(seat, this.trail.length - 1);
    r.yaw = seat.yaw + (Math.cos(attackerYaw - seat.yaw) >= 0 ? 1 : -1) * Math.PI / 4;
    r.fall = 0;
    this.runners.push(r);
    return r;
  }

  get finished(): boolean { return this.hits === this.runners.length; }
  get settled(): boolean { return this.finished && this.runners.every(r => r.next < -1); }

  update(dt: number, player: Spot, grounded: boolean, hit: (yaw: number) => boolean): void {
    if (!this.finished) {
      this.streak += dt;
      this.best = Math.max(this.best, this.streak);
      if (grounded && distance(player, this.trail[this.trail.length - 1]!) > C.breadcrumb) this.trail.push({ ...player });
    }
    this.cooldown -= dt;
    let nearest: Pursuer | undefined, range: number = C.reach;
    for (const [i, r] of this.runners.entries()) {
      r.stun = Math.max(0, r.stun - dt);
      if (r.punchP !== null) {
        r.punchP += dt / CONFIG.avatar.punch.sec;
        if (r.punchP >= 1) r.punchP = null;
      }
      if (r.next < -1) continue;
      if (r.fall !== undefined) {
        r.fall += dt;
        const air = knockAt(SLAP, r.fall, C.chairRest);
        r.x = r.home.x - Math.sin(r.yaw) * C.chairDistance * air.q;
        r.z = r.home.z - Math.cos(r.yaw) * C.chairDistance * air.q;
        r.y = r.home.y + air.y;
        if (air.done) delete r.fall;
        continue;
      }
      const dir = r.done ? -1 : 1;
      while (r.next >= r.start && this.trail[r.next] && distance(r, this.trail[r.next]!) < C.breadcrumb * 0.65) r.next += dir;
      if (r.done && r.next < r.start) r.next = -1;
      const goal = this.trail[r.next] ?? (r.done ? r.home : player);
      const d = distance(r, goal), gap = distance(r, player);
      if (r.done && r.next === -1 && d < 0.08) { r.next = -2; continue; }
      const close = !r.done && gap < C.reach && Math.abs(player.y - r.y) < C.vertical;
      const target = close ? player : goal;
      r.yaw = Math.atan2(target.x - r.x, target.z - r.z);
      r.speed = 0;
      if (r.stun || r.punchP !== null) continue;
      if (close && gap < range) { nearest = r; range = gap; }
      const step = Math.min(dt * (this.club ? C.speed : C.guardSpeed), d);
      if (step > 0 && (!close || gap > 1)) {
        r.speed = step / dt;
        r.phase += step * 3;
        r.x += (goal.x - r.x) * step / d;
        r.z += (goal.z - r.z) * step / d;
        if (grounded || goal !== player) r.y += (goal.y - r.y) * step / d;
      }
      // Give each runner room without blocking anyone behind the front row.
      for (let j = 0; j < i; j++) {
        const b = this.runners[j]!;
        if (b.done || r.done) continue;
        const diff = distance(r, b);
        if (diff >= C.spacing) continue;
        const push = (C.spacing - diff) * Math.min(1, dt * 10);
        r.x += push * (diff ? (r.x - b.x) / diff : Math.cos(i));
        r.z += push * (diff ? (r.z - b.z) / diff : Math.sin(i));
      }
    }
    if (this.swinging) {
      const r = this.swinging;
      if (r.punchP === null || r.punchP * CONFIG.avatar.punch.sec >= C.windup) {
        this.swinging = undefined;
        if (!r.stun && distance(r, player) <= C.reach && Math.abs(player.y - r.y) < C.vertical && hit(r.yaw)) {
          this.hits++;
          this.streak = 0;
          this.cooldown = this.club ? C.crowdRecovery : C.recovery;
          r.done = true;
          r.next = Math.min(r.next, this.trail.length - 1);
        }
      }
    } else if (nearest && this.cooldown <= 0) {
      this.swinging = nearest;
      nearest.punchP = 0;
    }
  }
}
