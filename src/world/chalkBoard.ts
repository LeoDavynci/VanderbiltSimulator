// The chalkboard of a live class: a dark green panel in a wooden frame over the room's screen, painted as far as the lesson has got.
import { DynamicTexture, type Mesh, type Scene, type StandardMaterial } from "@babylonjs/core";
import type { Chalk, LiveLecture } from "../../shared/lectures";
import { CONFIG } from "../core/config";
import { wallCorners } from "../props/lecture";
import type { Moment, Timetable } from "../props/liveClass";
import { chalkAt } from "../props/liveClass";
import { wallPanel } from "./wallPanel";

const C = CONFIG.liveClass, B = C.board;

function stroke(c: CanvasRenderingContext2D, item: Chalk, part: number, w: number, h: number, wide: number, tall: number): void {
  c.fillStyle = c.strokeStyle = item.color ?? B.chalk;
  if (item.k === "text") {
    const text = item.text.slice(0, Math.ceil(item.text.length * part));
    c.font = `${item.size * h}px ${B.font}`; c.textAlign = "left"; c.textBaseline = "middle";
    const full = c.measureText(item.text).width, room = Math.min(1, (item.text.length * item.size * h * C.letter) / Math.max(1, full)); // no wider than the hand travels
    c.save(); c.translate(item.x * w, item.y * h); c.scale(room, 1); c.fillText(text, 0, 0); c.globalAlpha = 0.35; c.fillText(text, 0.8, 0.8); c.restore();
    return;
  }
  const end = chalkAt(item, part, wide, tall), whole = part >= 1;
  c.lineWidth = B.line * h; c.lineCap = c.lineJoin = "round"; c.setLineDash(item.dash ? [0.03 * h, 0.03 * h] : []);
  c.beginPath(); c.moveTo(item.pts[0]![0] * w, item.pts[0]![1] * h);
  let gone = 0; const total = item.pts.slice(1).map((p, i) => Math.hypot((p[0] - item.pts[i]![0]) * wide, (p[1] - item.pts[i]![1]) * tall)), length = total.reduce((a, b) => a + b, 0) * part;
  for (const [i, n] of total.entries()) { if (!whole && gone + n > length) { c.lineTo(end[0] * w, end[1] * h); break; } c.lineTo(item.pts[i + 1]![0] * w, item.pts[i + 1]![1] * h); gone += n; }
  c.stroke(); c.setLineDash([]);
}

/** The whole board at a moment of the class. */
export function paintBoard(c: CanvasRenderingContext2D, w: number, h: number, lecture: LiveLecture, plan: Timetable, now: Pick<Moment, "done" | "part" | "wiped">): void {
  const tall = lecture.board.h, f = B.frame * h;
  c.globalAlpha = 1; c.fillStyle = B.green; c.fillRect(0, 0, w, h);
  for (let i = 0; i < B.smears; i++) { const q = Math.sin(i * 91.7) * 43758.5453, r = q - Math.floor(q); c.fillStyle = "rgba(225,235,225,0.035)"; c.beginPath(); c.ellipse(r * w, ((i * 0.37) % 1) * h, w * 0.12, h * 0.06, r * 3, 0, Math.PI * 2); c.fill(); } // yesterday's class
  c.fillStyle = B.chalk; c.font = `${0.085 * h}px ${B.font}`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(lecture.heading, 0.04 * w, 0.13 * h); c.fillRect(0.04 * w, 0.19 * h, 0.92 * w, 0.006 * h);
  c.save();
  if (now.wiped > 0) { c.beginPath(); c.rect(now.wiped * w, 0.2 * h, w, h); c.clip(); } // the heading stays for the next class
  plan.chalk.slice(0, now.done).forEach((item) => stroke(c, item, 1, w, h, plan.wide, tall));
  if (now.part > 0 && plan.chalk[now.done]) stroke(c, plan.chalk[now.done]!, now.part, w, h, plan.wide, tall);
  c.restore();
  c.strokeStyle = B.wood; c.lineWidth = f * 2; c.strokeRect(0, 0, w, h);
}

export class ChalkBoard {
  private readonly mesh: Mesh;
  private readonly mat: StandardMaterial;
  private readonly tex: DynamicTexture;
  private drawn = "";

  constructor(scene: Scene, private readonly lecture: LiveLecture, private readonly plan: Timetable) {
    const { mesh, mat } = wallPanel(scene, `chalkboard ${lecture.room}`, wallCorners(lecture.plan, lecture.board, B.gap));
    this.mesh = mesh; this.mat = mat;
    this.tex = new DynamicTexture(`chalkboard ${lecture.room}`, { width: B.px, height: Math.round((B.px * lecture.board.h) / plan.wide) }, scene, true);
    mat.emissiveTexture = this.tex;
  }

  show(now: Moment): void {
    const key = `${now.done} ${Math.round(now.part * B.steps)} ${Math.round(now.wiped * B.steps)}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { width, height } = this.tex.getSize();
    paintBoard(this.tex.getContext() as unknown as CanvasRenderingContext2D, width, height, this.lecture, this.plan, now);
    this.tex.update();
  }

  dispose(): void { this.mat.dispose(); this.tex.dispose(); this.mesh.dispose(); }
}
