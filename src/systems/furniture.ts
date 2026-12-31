import { Ray, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import { pointedAt, spot } from "../player/pointing";
import type { FurnitureSeat } from "../props/furnitureSeats";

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
    const seat = this.pointed()?.seat;
    if (seat && this.input.pressed(CONFIG.entrances.interaction.key)) this.walker.sit(seat);
    this.show(this.walker.sitting ? (seat?.ride ? "" : "Stand up") : seat ? seat.ride?.prompt ?? `Sit on ${seat.kind}` : "");
  }

  /** The free seat in reach that the dot is on, and how far along the pointer. A ride (the bull, a tour) only has to be near. */
  pointed(): { seat: FurnitureSeat; far: number } | undefined {
    if (this.walker.sitting || !this.walker.canSit || this.walker.inGame()) return undefined;
    const p = this.walker.pose, pointer = this.walker.pointer;
    let best: { seat: FurnitureSeat; far: number } | undefined;
    for (const seat of this.seats()) {
      // A rider may stand on the padded rim or bull platform above the room floor.
      const elevation = p.y - seat.y;
      if (elevation < -F.floorTolerance || elevation > (seat.ride?.mountHeight ?? F.floorTolerance)) continue;
      const dist = Math.hypot(seat.x - p.x, seat.z - p.z);
      if (dist >= (seat.ride?.reach ?? F.reach)) continue;
      const far = seat.ride ? dist : pointedAt(pointer, spot(seat, ...CONFIG.pointing.seat));
      if (far >= (best?.far ?? Infinity) || this.occupied(seat.x, seat.y, seat.z)) continue;
      if (dist > 0 && !seat.ride) {
        const start = new Vector3(p.x, p.y + F.sightHeight, p.z);
        const end = new Vector3(seat.x, seat.y + F.sightHeight, seat.z);
        const ray = Ray.CreateNewFromTo(start, end);
        if (this.scene.pickWithRay(ray, (mesh) => mesh !== this.walker.body && mesh.isEnabled() && mesh.isPickable && mesh.checkCollisions, true)?.hit) continue;
      }
      best = { seat, far };
    }
    return best;
  }

  private show(text: string): void {
    if (this.prompt === text) return;
    this.prompt = text;
    this.events.emit("furniturePrompt", { text });
  }
}
