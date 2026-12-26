import { Ray, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import { seatScore, type FurnitureSeat } from "../props/furnitureSeats";

const F = CONFIG.furniture;

export class Furniture implements System {
  private prompt = "";

  constructor(
    private readonly scene: Scene,
    private readonly input: Input,
    private readonly events: EventBus,
    private readonly walker: Walker,
    private readonly seats: () => readonly FurnitureSeat[],
    private readonly occupied: (x: number, y: number, z: number) => boolean,
  ) {}

  update(): void {
    const seats = this.seats();
    const sitting = this.walker.sitting;
    if (sitting?.tour) { this.show(""); return; }
    if (sitting) {
      const present = seats.some((s) => s.x === sitting.x && s.y === sitting.y && s.z === sitting.z);
      if (!present || this.input.pressed(CONFIG.entrances.interaction.key) || this.input.pressed("Space")) this.walker.stand();
      this.show(this.walker.sitting && !this.walker.sitting.ride ? "Stand up" : "");
      return;
    }
    const seat = this.walker.canSit && !this.walker.inGame() ? this.nearest(seats) : undefined;
    if (seat && this.input.pressed(CONFIG.entrances.interaction.key)) this.walker.sit(seat);
    this.show(this.walker.sitting ? (seat?.ride ? "" : "Stand up") : seat ? seat.ride?.prompt ?? `Sit on ${seat.kind}` : "");
  }

  private nearest(seats: readonly FurnitureSeat[]): FurnitureSeat | undefined {
    const p = this.walker.pose;
    let best = Infinity;
    let nearest: FurnitureSeat | undefined;
    for (const seat of seats) {
      const dist = Math.hypot(seat.x - p.x, seat.z - p.z);
      // Score from the accessible edge of a ride so a stool behind you cannot steal E.
      const score = seatScore(seat, p) - (seat.ride ? seat.ride.reach - F.reach : 0);
      if (dist >= (seat.ride?.reach ?? F.reach) || score >= best || Math.abs(seat.y - p.y) > F.floorTolerance || this.occupied(seat.x, seat.y, seat.z)) continue;
      if (dist > 0 && !seat.ride) {
        const start = new Vector3(p.x, p.y + F.sightHeight, p.z);
        const end = new Vector3(seat.x, seat.y + F.sightHeight, seat.z);
        const ray = Ray.CreateNewFromTo(start, end);
        if (this.scene.pickWithRay(ray, (mesh) => mesh !== this.walker.body && mesh.isEnabled() && mesh.isPickable && mesh.checkCollisions, true)?.hit) continue;
      }
      nearest = seat;
      best = score;
    }
    return nearest;
  }

  private show(text: string): void {
    if (this.prompt === text) return;
    this.prompt = text;
    this.events.emit("furniturePrompt", { text });
  }
}
