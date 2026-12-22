import { uploadOnce } from "../core/gpuMemory";
import { Color3, DynamicTexture, Mesh, MeshBuilder, StandardMaterial, VertexBuffer, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { mulberry32 } from "../props/ambientMath";
import { BARK_LINES, LINES, pickLine, type BarkKind } from "./barkLines";
import { atlasCell, atlasRows, barkAlpha, chooseSlot, plateWidth } from "./barkMath";

const B = CONFIG.crowd.barks;
export interface Head { x: number; y: number; z: number }
interface Slot { mesh: Mesh; npc: number; born: number; busy: boolean; dist: number; pos: Head }

/** Floating one-liners over people's heads. Every line is drawn once into one atlas at start, a small pool of plates shares it, and a bark only
 * points a plate's texture coordinates at its line, so nothing is built while playing and the cost is at most B.pool draw calls. */
export class Barks implements System {
  private slots: Slot[] = [];
  private rng = mulberry32(CONFIG.crowd.seed + 77);
  private t = 0;
  private last = -Infinity;
  private lastLine = -1;
  private mat: StandardMaterial;
  private tex: DynamicTexture;
  private uvs = new Float32Array(8);
  private tmp: Head = { x: 0, y: 0, z: 0 };

  /** A plate just went up: the line, the speaker's head and who they are. */
  onShown: (text: string, head: Head, npc: number) => void = () => {};

  /** anchor puts person i's head in out and says whether they are still there. */
  constructor(private scene: Scene, private anchor: (i: number, out: Head) => boolean) {
    const cols = B.cols, rows = atlasRows(LINES.length, cols);
    this.tex = new DynamicTexture("barkAtlas", { width: cols * B.cellW, height: rows * B.cellH }, scene, true);
    this.tex.hasAlpha = true;
    this.draw(rows);
    this.mat = new StandardMaterial("barkMat", scene);
    this.mat.diffuseTexture = this.tex; this.mat.emissiveColor = Color3.White(); this.mat.disableLighting = true;
    this.mat.useAlphaFromDiffuseTexture = true; this.mat.backFaceCulling = false;
    for (let k = 0; k < B.pool; k++) {
      const mesh = MeshBuilder.CreatePlane(`bark${k}`, { width: 1, height: B.cellH / B.cellW, updatable: true }, scene);
      mesh.material = this.mat; mesh.billboardMode = Mesh.BILLBOARDMODE_ALL; mesh.isPickable = false; mesh.layerMask = CONFIG.render.sharedLayerMask;
      mesh.setEnabled(false);
      this.slots.push({ mesh, npc: -1, born: 0, busy: false, dist: 0, pos: { x: 0, y: 0, z: 0 } });
    }
  }

  /** Every line into its cell: white text with a soft shadow on a dim pill, shrunk to fit. */
  private draw(rows: number): void {
    const ctx = this.tex.getContext() as CanvasRenderingContext2D, cols = B.cols;
    ctx.clearRect(0, 0, cols * B.cellW, rows * B.cellH);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    LINES.forEach((line, i) => {
      const cx = (i % cols) * B.cellW + B.cellW / 2, cy = Math.floor(i / cols) * B.cellH + B.cellH / 2;
      let size = B.font;
      for (ctx.font = `bold ${size}px Barlow, sans-serif`; ctx.measureText(line.text).width > B.cellW - 70 && size > 20; ctx.font = `bold ${size}px Barlow, sans-serif`) size -= 2;
      const w = ctx.measureText(line.text).width + 36, h = size + 22;
      ctx.shadowColor = "transparent"; ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
      ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 2;
      ctx.fillStyle = "#fff"; ctx.fillText(line.text, cx, cy + 2);
    });
    uploadOnce(this.tex);
  }

  /** Person npc says something fitting kind. Dropped when it is too soon after the last, too far to read, or every plate is showing someone nearer. */
  say(npc: number, kind: BarkKind): void {
    if (!BARK_LINES[kind].length || this.t - this.last < B.gap) return;
    const head = this.tmp, cam = this.scene.activeCamera;
    if (!cam || !this.anchor(npc, head)) return;
    const d = Math.hypot(head.x - cam.globalPosition.x, head.y - cam.globalPosition.y, head.z - cam.globalPosition.z);
    if (d > B.maxDist || this.slots.some((s) => s.busy && s.npc === npc)) return;
    const k = chooseSlot(this.slots.map((s) => s.busy), this.slots.map((s) => s.dist), d);
    if (k < 0) return;
    const slot = this.slots[k]!, line = pickLine(kind, this.rng, this.lastLine);
    const c = atlasCell(line, B.cols, atlasRows(LINES.length, B.cols));
    this.uvs.set([c.u0, c.v0, c.u1, c.v0, c.u1, c.v1, c.u0, c.v1]);
    slot.mesh.updateVerticesData(VertexBuffer.UVKind, this.uvs);
    Object.assign(slot, { npc, born: this.t, busy: true, dist: d });
    slot.mesh.setEnabled(true);
    this.last = this.t; this.lastLine = line;
    this.onShown(LINES[line]!.text, head, npc);
  }

  /** Plates showing now, for the debug overlay. */
  get showing(): number { return this.slots.reduce((n, s) => n + (s.busy ? 1 : 0), 0); }

  update(dt: number): void {
    this.t += dt;
    const cam = this.scene.activeCamera;
    for (const s of this.slots) {
      if (!s.busy) continue;
      const age = this.t - s.born;
      if (age >= B.life) { s.busy = false; s.mesh.setEnabled(false); continue; }
      this.anchor(s.npc, s.pos); // if they are gone the plate stays where it was
      s.mesh.position.set(s.pos.x, s.pos.y + B.lift + B.rise * age, s.pos.z);
      s.mesh.visibility = barkAlpha(age, B.life, B.fadeIn, B.fadeOut);
      if (cam) {
        const g = cam.globalPosition;
        s.dist = Math.hypot(s.pos.x - g.x, s.pos.y - g.y, s.pos.z - g.z);
        s.mesh.scaling.setAll(plateWidth(s.dist, B.width, B.growFrom, B.grow));
      }
    }
  }

  dispose(): void { this.slots.forEach((s) => s.mesh.dispose()); this.mat.dispose(); this.tex.dispose(); }
}
