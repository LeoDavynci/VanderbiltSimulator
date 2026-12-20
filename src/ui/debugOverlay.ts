import { SceneInstrumentation } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Game, System } from "../core/game";
import type { ChunkManager } from "../world/chunkManager";
import type { Input } from "../core/input";
import { DebugDetail } from "./debugDetail";
import { estimateTextureBytes, formatDebug, topCosts } from "./debugFormat";

export interface DebugSources {
  position: () => { x: number; y: number; z: number };
  npcs?: () => number; // supplied by the crowd system later
  chunks?: () => number; // supplied by chunk streaming later
  streaming?: () => Pick<ChunkManager, "maxFrameMs" | "layerMs"> | null;
  physics?: () => { ms: number; steps: number }; // the player's fixed physics steps last frame
}

const REFRESH_SEC = 0.25; // redraw a few times a second so the overlay itself stays cheap
const W = 360, H = 470, GRAPH_H = 70, GRAPH_MS = 50, SAMPLES = W - 16;
const GOOD = "#5ad17a", WARN = "#f2c14e", BAD = "#ef6461", DIM = "#aab";

// F3 toggles an overlay with the PRD numbers (section 10), a frame time graph, a CPU breakdown and budget bars.
export class DebugOverlay implements System {
  private el: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private inst: SceneInstrumentation;
  private visible = false;
  private since = 0;
  private frames = 0;
  private history: number[] = [];
  private scene = { find: 0, shadows: 0, draw: 0 };
  private phys = { ms: 0, steps: 0 };
  private detail: DebugDetail;

  constructor(private game: Game, private input: Input, private src: DebugSources) {
    this.inst = new SceneInstrumentation(game.scene);
    this.detail = new DebugDetail(game.scene, game.engine, W + 16);
    this.el = document.createElement("canvas");
    const dpr = window.devicePixelRatio || 1;
    this.el.width = W * dpr;
    this.el.height = H * dpr;
    Object.assign(this.el.style, {
      position: "fixed", top: "8px", left: "8px", width: `${W}px`, height: `${H}px`, display: "none",
      background: "rgba(0,0,0,0.7)", borderRadius: "6px", pointerEvents: "none", zIndex: "10",
    });
    this.ctx = this.el.getContext("2d")!;
    this.ctx.scale(dpr, dpr);
    document.body.appendChild(this.el);
  }

  update(): void {
    if (this.input.pressed("F3")) this.toggle();
    if (!this.visible) return;
    // Real time between frames, not the clamped game dt, so long hitches show at full size.
    const ms = this.game.frameMs;
    this.history.push(ms);
    if (this.history.length > SAMPLES) this.history.shift();
    // Counters hold the previous frame's scene.render().
    this.scene.find += this.inst.activeMeshesEvaluationTimeCounter.current;
    this.scene.shadows += this.inst.renderTargetsRenderTimeCounter.current;
    this.scene.draw += this.inst.renderTimeCounter.current;
    const ph = this.src.physics?.();
    if (ph) { this.phys.ms += ph.ms; this.phys.steps += ph.steps; }
    this.frames++;
    this.since += ms / 1000;
    if (this.since < REFRESH_SEC) return;
    this.draw();
    this.detail.draw(this.history, this.since);
    this.reset();
  }

  private toggle(): void {
    this.visible = !this.visible;
    this.el.style.display = this.visible ? "block" : "none";
    this.detail.setVisible(this.visible);
    // Timing costs a little, so it only runs while the overlay is open.
    this.inst.captureActiveMeshesEvaluationTime = this.visible;
    this.inst.captureRenderTargetsRenderTime = this.visible;
    this.inst.captureRenderTime = this.visible;
    if (this.game.engine.getCaps().timerQuery) this.game.engine.captureGPUFrameTime(this.visible);
    this.ctx.clearRect(0, 0, W, H);
    this.history = [];
    this.reset();
    if (!this.visible) this.game.profile = null;
  }

  private reset(): void {
    this.since = this.frames = 0;
    this.scene = { find: 0, shadows: 0, draw: 0 };
    this.phys = { ms: 0, steps: 0 };
    if (this.visible) this.game.profile = {};
  }

  private text(s: string, x: number, y: number, color = "#fff"): void {
    this.ctx.fillStyle = color;
    this.ctx.fillText(s, x, y);
  }

  private bar(label: string, value: string, fraction: number, color: string, y: number): void {
    this.text(label, 8, y);
    this.ctx.fillStyle = "#333a";
    this.ctx.fillRect(150, y - 9, 120, 10);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(150, y - 9, 120 * Math.min(1, Math.max(0, fraction)), 10);
    this.text(value, 278, y);
  }

  private draw(): void {
    const c = this.ctx, B = CONFIG.budgets, frames = Math.max(1, this.frames);
    const target = 1000 / B.fps, floor = 1000 / B.floorFps;
    const rate = (ms: number): string => (ms <= target * 1.05 ? GOOD : ms <= floor ? WARN : BAD);
    const avg = this.history.reduce((a, b) => a + b, 0) / this.history.length;
    const worst = Math.max(...this.history);
    c.clearRect(0, 0, W, H);
    c.font = "bold 13px ui-monospace, Menlo, monospace";
    this.text(`${(1000 / avg).toFixed(0)} fps   ${avg.toFixed(1)} ms avg   ${worst.toFixed(0)} ms worst`, 8, 18, rate(avg));

    c.font = "11px ui-monospace, Menlo, monospace";
    this.text("Frame time, newest on the right. Spikes = stutter.", 8, 34, DIM);
    const base = 42 + GRAPH_H;
    this.history.forEach((ms, i) => {
      const h = (Math.min(ms, GRAPH_MS) / GRAPH_MS) * GRAPH_H;
      c.fillStyle = rate(ms);
      c.fillRect(8 + i, base - h, 1, h);
    });
    for (const [ms, fps] of [[target, B.fps], [floor, B.floorFps]] as const) {
      const y = base - (ms / GRAPH_MS) * GRAPH_H;
      c.fillStyle = "#fff6";
      c.fillRect(8, y, SAMPLES, 1);
      this.text(`${fps} fps`, W - 50, y - 2);
    }

    let y = base + 20;
    this.text(`CPU ms per frame (bar full = ${target.toFixed(1)} ms)`, 8, y, DIM);
    const rows: [string, number][] = [
      ["draw meshes", this.scene.draw / frames],
      ["shadows/targets", this.scene.shadows / frames],
      ["find visible", this.scene.find / frames],
      ...(this.src.physics ? [[`player physics x${(this.phys.steps / frames).toFixed(1)}`, this.phys.ms / frames] as [string, number]] : []),
      ...topCosts(this.game.profile ?? {}, frames, 6),
    ];
    for (const [name, ms] of rows) this.bar(name, `${ms.toFixed(2)}`, ms / target, ms > target / 2 ? BAD : ms > target / 5 ? WARN : GOOD, (y += 15));

    const engine = this.game.engine;
    const gpu = engine.getCaps().timerQuery && engine.getGPUFrameTimeCounter();
    this.text(`GPU frame ${gpu ? gpu.count ? (gpu.current / 1e6).toFixed(2) + " ms" : "pending" : "unavailable"}`, 8, (y += 15));
    const stream = this.src.streaming?.();
    if (stream) {
      const worst = Object.entries(stream.layerMs).sort((a, b) => b[1].maxStepMs - a[1].maxStepMs)[0];
      const step = worst ? `   ${worst[0]} step ${worst[1].maxStepMs.toFixed(1)} ms` : "";
      this.text(`Stream peak ${stream.maxFrameMs.toFixed(1)} ms${step}`, 8, (y += 15));
    }

    this.text("Budgets", 8, (y += 24), DIM);
    const textureBytes = estimateTextureBytes(this.game.scene.textures.map((t) => t.getSize()));
    const stats = {
      fps: avg > 0 ? 1000 / avg : 0,
      frameMs: avg,
      drawCalls: this.inst.drawCallsCounter.current,
      triangles: this.game.scene.getActiveIndices() / 3,
      textureBytes,
      npcs: this.src.npcs?.() ?? null,
      chunks: this.src.chunks?.() ?? null,
      ...this.src.position(),
    };
    for (const [name, used, max, shown] of [
      ["draw calls", stats.drawCalls, B.drawCalls, `${stats.drawCalls}/${B.drawCalls}`],
      ["triangles", stats.triangles, B.triangles, `${(stats.triangles / 1e6).toFixed(2)}/${B.triangles / 1e6}M`],
      ["texture mem", textureBytes / 1048576, B.textureMB, `${(textureBytes / 1048576).toFixed(0)}/${B.textureMB}MB`],
    ] as const) this.bar(name, shown, used / max, used > max ? BAD : used > max * 0.8 ? WARN : GOOD, (y += 15));

    y += 10;
    for (const line of formatDebug(stats).slice(3)) this.text(line, 8, (y += 15));
  }

  dispose(): void {
    if (this.visible) this.toggle();
    this.detail.dispose();
    this.inst.dispose();
    this.el.remove();
  }
}
