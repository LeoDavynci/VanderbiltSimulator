import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { circuitLap, courseAt, drivePrix, gridPosition, type PrixLevel } from "../modes/grandPrixDrive";
import type { Walker } from "../player/walker";
import { fsaeParkSpot } from "../props/fsaePark";
import type { GrandPrixHud, GrandPrixView } from "../ui/grandPrixHud";
import { carAt, rpmFor, shift } from "../vehicles/carPhysics";
import type { GrandPrixBoard } from "./grandPrixBoard";

const G = CONFIG.grandPrix, park = fsaeParkSpot();

interface PrixHost {
  available(): boolean;
  driving(): boolean;
  enter(): boolean;
  leave(): void;
  closeRoad(): { show(m: number): void; surface(x: number, z: number, m: number): number; dispose(): void };
}

/** R borrows the team's car. Fixed steps move it along the loop, but the stopwatch and relay use real elapsed time. */
export class GrandPrix implements System {
  private phase: GrandPrixView["phase"] = "offer";
  private drive = gridPosition();
  private level: PrixLevel = "Easy";
  private countdown = 0;
  private elapsed = 0;
  private startedAt = 0;
  private track?: ReturnType<PrixHost["closeRoad"]>;

  constructor(private events: EventBus, private input: Input, private walker: Walker, private board: GrandPrixBoard,
    private hud: GrandPrixHud, private host: PrixHost) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "grandPrix") this.stop(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.stop(); });
  }

  get running(): boolean { return this.phase !== "offer"; }

  private surface = (x: number, z: number) => this.track!.surface(x, z, this.drive.m);

  private begin(): void {
    if (!this.running) {
      if (!this.host.enter()) {
        this.events.emit("toast", { title: "Campus Grand Prix", body: "Someone is driving the team car. Try again when it’s free." });
        return;
      }
      this.events.emit("modeStarted", { kind: "grandPrix" });
      this.track = this.host.closeRoad();
      this.walker.circuitDrive = { step: this.step, surface: this.surface };
    }
    this.level = this.hud.selected;
    this.board.refresh();
    this.phase = "countdown";
    this.countdown = G.countdownSec;
    this.elapsed = 0;
    this.drive = gridPosition();
    const p = courseAt(0);
    this.walker.placeAt(p.x, this.surface(p.x, p.z), p.z, p.yaw);
  }

  private stop(): void {
    if (!this.running) return;
    this.phase = "offer";
    this.board.cancel();
    this.walker.circuitDrive = null;
    this.track?.dispose();
    this.track = undefined;
    if (this.host.driving()) this.host.leave();
    this.hud.show(null);
  }

  private step = (dt: number) => {
    const prev = this.drive, i = this.input;
    const throttle = i.held("KeyW");
    if (this.phase === "racing") {
      this.drive = drivePrix(prev, { throttle, brake: i.held("KeyS") || i.held("Space"), steer: +i.held("KeyD") - +i.held("KeyA") }, dt, this.level);
    }
    const s = this.drive, p = courseAt(s.m, s.side);
    const speed = this.phase === "racing" ? s.speed : 0;
    const slip = Math.atan2(s.side - prev.side, s.m - prev.m);
    const car = carAt(p.yaw + slip, speed);
    car.yawRate = p.bend * speed / G.bendM;
    car.steer = Math.atan((CONFIG.fsae.axleF - CONFIG.fsae.axleR) * p.bend / G.bendM) + slip;
    car.gear = shift(this.walker.carState?.gear ?? 1, speed, +throttle, false);
    car.rpm = rpmFor(speed, car.gear);
    car.ax = (s.speed - prev.speed) / dt;
    car.ay = speed * car.yawRate;
    return { x: p.x, y: this.surface(p.x, p.z), z: p.z, car };
  };

  update(dt: number): void {
    const reset = this.input.pressed("KeyR"), leave = this.input.pressed("KeyQ");
    const change = +this.input.pressed("BracketRight") - +this.input.pressed("BracketLeft");
    const recover = this.running && this.input.pressed("KeyK");
    if (!this.running) {
      const w = this.walker, p = w.body.position;
      const near = w.canSit && !w.sitting && !w.swingMode && Math.hypot(p.x - park.x, p.z - park.z) <= G.startM;
      if ((!near && !this.host.driving()) || !this.input.active || !this.host.available()) return this.hud.show(null);
      if (change) this.hud.cycle(change);
      if (reset) this.begin();
    } else if (leave || !this.host.driving() || !this.walker.circuitDrive) {
      return this.stop();
    } else if (this.phase === "results") {
      if (change) this.hud.cycle(change);
      if (reset) this.begin();
    } else if (this.phase === "countdown") {
      this.countdown = Math.max(0, this.countdown - dt);
      if (!this.countdown) {
        this.phase = "racing";
        this.startedAt = performance.now();
        this.board.start();
      }
    } else {
      this.elapsed = (performance.now() - this.startedAt) / 1000;
      if (this.drive.m >= circuitLap.length) {
        this.phase = "results";
        this.board.finish(this.elapsed);
      } else if (reset || recover) {
        this.drive = gridPosition(this.drive);
        const p = courseAt(this.drive.m);
        this.walker.placeAt(p.x, this.surface(p.x, p.z), p.z, p.yaw);
      }
    }
    const m = this.drive.m;
    this.track?.show(m);
    const landmark = circuitLap.landmarks.find((l) => l.m > m)?.name ?? "Finish line";
    this.hud.show({ phase: this.phase, level: this.level, countdown: this.countdown, elapsed: this.elapsed, progress: m / circuitLap.length,
      landmark, turn: courseAt(m).turn, board: this.board });
  }

  dispose(): void { this.stop(); this.hud.dispose(); }
}
