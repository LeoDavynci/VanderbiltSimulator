import { downtown } from "../../shared/broadway/frame";
import { broadwayLook } from "../player/broadwayLook";
// Students sitting in the chairs and on the benches of the building the player walks into, so a room is not empty. Each seat has a fixed chance of someone in it,
// and only the ones near the player are drawn. Local only: nothing here is networked.
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { mulberry32 } from "../props/ambientMath";
import { hash01, seatKey, seatsToShow } from "../props/roomPeopleMath";
import { sameSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { Avatar } from "../player/avatar";
import { avatarPose, strideLen, type AvatarState } from "../player/avatarAnim";
import { faceVariety, randomLook } from "../player/character";

import type { Pursuer } from "./barPursuit";
import { pursuitPose } from "./pursuitPose";

const R = CONFIG.roomPeople;
interface Sitter { avatar: Avatar; seat: FurnitureSeat; offset: number; runner?: Pursuer }

export class RoomPeople implements System {
  private sitters = new Map<string, Sitter>();
  private inside = false;
  private time = 0;
  private next = 0;

  constructor(
    private scene: Scene, private seats: () => readonly FurnitureSeat[], private indoors: () => boolean,
    private player: () => { x: number; y: number; z: number },
  ) {}

  /** Whether a student is in the seat at (x, y, z), so the player's sit prompt skips it. */
  occupies(x: number, y: number, z: number): boolean {
    for (const s of this.sitters.values()) if (sameSeat(s.seat, { x, y, z })) return true;
    return false;
  }

  *patrons(): IterableIterator<FurnitureSeat> {
    for (const s of this.sitters.values()) if (!s.runner) yield s.seat;
  }

  unseat(seat: FurnitureSeat, runner: Pursuer): void {
    const s = this.sitters.get(seatKey(seat));
    if (s) s.runner = runner;
  }

  recall(): void {
    for (const s of this.sitters.values()) if (s.runner) this.reseat(s);
  }

  private reseat(s: Sitter): void {
    delete s.runner;
    s.avatar.place(s.seat.x, s.seat.y, s.seat.z, s.seat.yaw);
  }

  /** How many are drawn right now. */
  get count(): number { return this.sitters.size; }

  update(dt: number): void {
    const inside = this.indoors();
    if (!inside && this.inside) this.clear();
    if (inside && !this.inside) this.next = 0;
    this.inside = inside;
    if (!inside) return;
    this.time += dt;
    if ((this.next -= dt) <= 0) { this.next = R.everySec; this.refresh(); }
    for (const s of this.sitters.values()) {
      if (s.runner) {
        const r = s.runner;
        if (r.next >= -1) {
          s.avatar.place(r.x, r.y, r.z, r.yaw);
          s.avatar.apply(pursuitPose(r, this.time, s.avatar.root.scaling.y), dt);
          continue;
        }
        this.reseat(s);
      }
      const state: AvatarState = {
        mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: this.time + s.offset, climbT: 0,
        seat: "chair", seatHeight: s.seat.height, stride: strideLen(0), scale: s.avatar.root.scaling.y, idleT: this.time + s.offset,
      };
      s.avatar.apply(avatarPose(state), dt);
    }
  }

  /** Draw the taken seats near the player and drop the ones left behind. */
  private refresh(): void {
    const want = new Map(seatsToShow(this.seats(), this.player()).map((s) => [seatKey(s), s]));
    for (const [key, s] of this.sitters) if (!s.runner && !want.has(key)) { s.avatar.dispose(); this.sitters.delete(key); }
    for (const [key, seat] of want) {
      if (this.sitters.has(key)) continue;
      const seed = Math.floor(hash01(key) * 4294967295), rng = mulberry32(seed), look = { ...randomLook(rng), ...faceVariety(seed) };
      const avatar = new Avatar(this.scene, downtown(seat.x) ? broadwayLook(look, seed) : look);
      avatar.place(seat.x, seat.y, seat.z, seat.yaw);
      avatar.setVisible(true);
      this.sitters.set(key, { avatar, seat, offset: rng() * 20 });
    }
  }

  private clear(): void {
    for (const s of this.sitters.values()) s.avatar.dispose();
    this.sitters.clear();
  }

  dispose(): void { this.clear(); }
}
