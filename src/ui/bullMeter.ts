import { CONFIG } from "../core/config";
import type { BullRide } from "../world/luckyClub/bull";
import "./bullMeter.css";

const B = CONFIG.luckyClub.show.ride;
export class BullMeter {
  private panel = document.createElement("div");
  private time = document.createElement("strong");
  private hint = document.createElement("b");
  private marker = document.createElement("i");

  constructor(name: string, best: number) {
    const panel = this.panel;
    panel.className = "bull-meter";
    const track = document.createElement("div");
    track.append(this.marker);
    panel.append(name, this.time, "Best " + best.toFixed(2) + "s", track, "A ◀", this.hint, "▶ D");
    const help = document.createElement("small");
    help.textContent = "Keep the dot centered · A / D or arrow keys · E to bail";
    panel.append(help);
    document.getElementById("ui")!.append(panel);
  }

  update(r: BullRide, ready: number): void {
    this.time.textContent = r.seconds.toFixed(2) + " / " + B.win + "s";
    this.marker.style.left = (50 + 50 * r.lean) + "%";
    const drift = r.lean + r.speed * B.anticipate;
    this.hint.textContent = ready ? "Ready in " + Math.ceil(ready) :
      drift > B.deadZone ? "◀ Lean left" : drift < -B.deadZone ? "Lean right ▶" : "Balanced";
  }

  remove(): void { this.panel.remove(); }
}
