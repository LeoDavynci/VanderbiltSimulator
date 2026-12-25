import { Color3, Mesh, StandardMaterial, Vector3, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { BullMeter } from "../ui/bullMeter";
import { kevinMesh } from "../world/honkyTonk/showpieces";
import { mount, rideOn, verdict, type BullRide } from "../world/luckyClub/bull";
import { bullMesh } from "../world/luckyClub/moving";

const S = CONFIG.luckyClub.show, B = S.ride;
type Bull = NonNullable<FurnitureSeat["ride"]>["name"];

/** Furniture handles E and returns the rider to the edge of the ring. */
export class BullGame implements System {
  private seats?: readonly FurnitureSeat[];
  private seat?: FurnitureSeat;
  private bull?: Mesh;
  private ride?: BullRide;
  private meter?: BullMeter;
  private ready = 0;
  private phase = 0;
  private seed = 0;
  private best = 0;

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker,
    private available: () => readonly FurnitureSeat[], private calm: () => boolean) {}

  update(dt: number): void {
    const seats = this.available();
    if (seats !== this.seats) {
      this.seats = seats;
      this.seat = seats.find(s => s.ride);
      this.dispose();
      if (this.seat?.ride) this.build(this.seat.ride.name);
    }
    const seat = this.seat, bull = this.bull;
    if (!seat?.ride || !bull) return;
    const name = seat.ride.name, calm = this.calm();
    if (this.walker.sitting === seat) {
      if (!this.ride) {
        this.ride = mount();
        this.ready = B.ready;
        this.seed = Math.random() * Math.PI * 2;
        this.meter = new BullMeter(name, this.best);
      }
      const elapsed = Math.max(0, dt - this.ready);
      this.ready = Math.max(0, this.ready - dt);
      const steer = +this.input.held("KeyD") - +this.input.held("KeyA");
      this.ride = rideOn(this.ride, elapsed, steer, this.seed, calm);
      this.meter?.update(this.ride, this.ready);
      if (this.ride.off || this.ride.seconds >= B.win) {
        this.walker.stand();
        this.finish(name);
      }
    } else if (this.ride) this.finish(name);

    this.phase += dt * Math.PI * S.bpm / 60;
    const r = this.ride, t = this.phase, motion = (calm ? 0.3 : 1) * (r ? Math.min(1, 0.4 + r.seconds / B.win) : 0.25);
    bull.position.set(seat.x, seat.y + B.pivot[name] + S.bull.lift * motion * Math.abs(Math.sin(t / 2)), seat.z);
    bull.rotation.set(S.bull.pitch * motion * Math.sin(t), seat.yaw + (r ? 0.12 : S.bull.yaw) * Math.sin(t / 16),
      S.bull.roll * motion * Math.sin(t * 0.67) - (r?.lean ?? 0) * B.tilt);
    if (r) {
      const at = Vector3.TransformCoordinates(new Vector3(0, 0.41, -0.02), bull.computeWorldMatrix(true));
      this.walker.body.position.set(at.x, at.y - seat.height + CONFIG.student.height / 2, at.z);
    }
  }

  private build(name: Bull): void {
    const mesh = this.bull = new Mesh(name, this.scene);
    const d = new VertexData(), data = name === "Kevin" ? kevinMesh() : bullMesh();
    d.positions = data.positions; d.indices = data.indices; d.normals = data.normals; d.colors = data.colors; d.uvs = data.uvs;
    d.applyToMesh(mesh);
    const mat = new StandardMaterial(name, this.scene);
    mat.maxSimultaneousLights = 10;
    mat.specularColor = new Color3(0.25, 0.25, 0.28);
    mat.emissiveColor = new Color3(0.1, 0.07, 0.1);
    mesh.material = mat;
    mesh.layerMask = CONFIG.render.interiorLayerMask;
    mesh.isPickable = false;
    this.best = 0;
    try { this.best = Math.max(0, Math.min(B.win, Number(localStorage.getItem("vandy.bull." + name)) || 0)); } catch { /* private browsing */ }
  }

  private finish(name: Bull): void {
    const seconds = this.ride?.seconds ?? 0;
    this.clear();
    if (!seconds) return;
    const result = verdict(seconds, this.best, name);
    this.events.emit("toast", { ...result, body: result.body + " E to ride again." });
    if (seconds > this.best) {
      this.best = seconds;
      try { localStorage.setItem("vandy.bull." + name, String(seconds)); } catch { /* keep the in-room score */ }
    }
  }

  private clear(): void {
    this.ride = undefined;
    this.meter?.remove();
    this.meter = undefined;
  }

  dispose(): void {
    this.clear();
    this.bull?.dispose(false, true);
    this.bull = undefined;
  }
}
