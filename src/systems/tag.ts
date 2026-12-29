import { Color3, Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { keyLabel, type Input } from "../core/input";
import type { TagGame } from "../net/tag";
import { TAG_INVITE_SEC } from "../net/tag";
import type { Walker } from "../player/walker";
import { el, uiRoot } from "../ui/dom";
import { formatTime } from "../modes/run";
import type { Net } from "./net";

const C = CONFIG.tag;
interface Choice { key: string; label: string; run: () => void }

/** What marks another player in our game: all drawn over the world, so buildings never hide them. */
interface Mark { root: TransformNode; arrow: Mesh; body: Mesh; ring: Mesh }

// Tag with other players in the room: walk up and invite one, punch to pass "it", stay inside the ring, on foot. The relay decides
// (src/net/tag.ts); this draws the ring, the marks over the other players and the prompt.
export class Tag implements System {
  private game: TagGame | null = null;
  private invite: { from: number; until: number } | null = null;
  private outLeft: number = C.outSec;
  private wall: Mesh | null = null;
  private readonly marks = new Map<number, Mark>();
  private left = 0; // seconds left in the round, for the clock
  private status = "";
  private shown = "";
  private choices: Choice[] = [];
  private covered = false; // a menu is open
  private readonly panel = el("div", "u-prompt u-tag-prompt");

  constructor(
    private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private net: Net,
    private heightAt: (x: number, z: number) => number,
  ) {
    this.panel.hidden = true;
    this.panel.onpointerdown = (e) => e.stopPropagation();
    uiRoot().appendChild(this.panel);
    net.onTag = (game, left, loser) => { this.left = left; this.setGame(game, loser); };
    net.onTagNote = (note) => {
      if (note.t === "tinvited") this.invite = { from: note.from, until: performance.now() + TAG_INVITE_SEC * 1000 }; // by the clock: this system rests during a football game
      else this.toast(note.busy ? "A game is already running. Ask a player to invite you." : `${net.nameOf(note.id)} said no.`);
    };
    events.on("screenChanged", ({ screen }) => { this.covered = screen !== "none"; });
    events.on("modeStarted", ({ kind }) => { if (kind !== "tag" && this.playing) this.quit(); });
  }

  private get playing(): boolean { return !!this.game?.players.includes(this.net.id); }

  private toast(body: string): void { this.events.emit("toast", { title: "Tag", body }); }

  private quit(): void { this.net.sendTag({ t: "tquit" }); }

  private setGame(next: TagGame | null, loser?: number): void {
    const me = this.net.id, was = this.game, wasIn = !!was?.players.includes(me), isIn = !!next?.players.includes(me);
    this.game = next;
    this.walker.onFootOnly = isIn;
    this.net.tagged = new Set(isIn ? next!.players.filter((p) => p !== me) : []);
    if (!isIn) {
      if (wasIn) {
        this.toast(loser === undefined ? "Game over. A player left." : loser === me ? "Time! You were it. You lose." : `Time! ${this.net.nameOf(loser)} was it and loses. You win!`);
        this.show("");
      }
      this.clearMeshes();
      return;
    }
    if (!wasIn) {
      this.invite = null;
      this.outLeft = C.outSec;
      this.events.emit("modeStarted", { kind: "tag" });
      this.walker.stand(); // nobody plays from a bench
      this.drawRing(next!);
    }
    if (!wasIn || was!.it !== next!.it) this.toast(next!.it === me ? "You are it! Punch someone." : `${this.net.nameOf(next!.it)} is it. Run!`);
  }

  private drawRing(g: TagGame): void {
    this.clearMeshes();
    const low: Vector3[] = [], high: Vector3[] = [];
    for (let i = 0; i <= C.segments; i++) {
      const a = (i / C.segments) * Math.PI * 2, x = g.x + Math.sin(a) * C.radiusM, z = g.z + Math.cos(a) * C.radiusM, y = this.heightAt(x, z);
      low.push(new Vector3(x, y, z));
      high.push(new Vector3(x, y + C.wallM, z));
    }
    this.wall = MeshBuilder.CreateRibbon("tagRing", { pathArray: [low, high] }, this.scene);
    this.wall.material = this.glow("tagRingMat", new Color3(1, 0.8, 0.2), C.wallAlpha);
    this.wall.isPickable = false;
  }

  private glow(name: string, color: Color3, alpha: number): StandardMaterial {
    const m = new StandardMaterial(name, this.scene);
    m.emissiveColor = color; m.disableLighting = true; m.alpha = alpha; m.backFaceCulling = false; m.fogEnabled = false;
    return m;
  }

  private makeMark(): Mark {
    const red = Color3.FromHexString(C.color), h = CONFIG.student.height;
    const root = new TransformNode("tagMark", this.scene);
    const arrow = MeshBuilder.CreateCylinder("tagArrow", { diameterTop: 0.5, diameterBottom: 0, height: 0.6, tessellation: 8 }, this.scene);
    const body = MeshBuilder.CreateCapsule("tagBody", { radius: 0.4, height: h + 0.1 }, this.scene);
    const ring = MeshBuilder.CreateTorus("tagFocus", { diameter: 1.4, thickness: 0.1, tessellation: 24 }, this.scene);
    arrow.material = this.glow("tagArrowMat", red, 1);
    body.material = this.glow("tagBodyMat", red, C.highlightAlpha);
    ring.material = this.glow("tagFocusMat", red, 1);
    body.position.y = h / 2;
    ring.position.y = 0.08;
    for (const m of [arrow, body, ring]) { m.parent = root; m.isPickable = false; m.renderingGroupId = 1; } // group 1 starts with a clear depth buffer: seen through anything
    return { root, arrow, body, ring };
  }

  /** Arrow and highlight on every other player; the red ring on the ones we watch: everyone if we are it, else whoever is. */
  private drawMarks(g: TagGame): void {
    const me = this.walker.pose, it = g.it === this.net.id;
    for (const id of g.players) {
      if (id === this.net.id) continue;
      let mark = this.marks.get(id);
      if (!mark) this.marks.set(id, (mark = this.makeMark()));
      const at = this.net.poseOf(id);
      mark.root.setEnabled(!!at);
      if (!at) continue;
      mark.root.position.set(at.x, at.y, at.z);
      const scale = Math.max(1, Math.hypot(at.x - me.x, at.z - me.z) / C.markerScaleM); // stays readable across the ring
      mark.arrow.scaling.setAll(scale);
      mark.ring.scaling.set(scale, scale, scale);
      mark.arrow.position.y = C.markerLiftM + 0.3 * (scale - 1);
      mark.ring.setEnabled(it || id === g.it);
    }
  }

  private clearMeshes(): void {
    this.wall?.dispose(false, true);
    this.wall = null;
    for (const m of this.marks.values()) { for (const mesh of [m.arrow, m.body, m.ring]) mesh.dispose(false, true); m.root.dispose(); }
    this.marks.clear();
  }

  private show(text: string): void {
    if (text === this.status) return;
    this.status = text;
    this.events.emit("modeStatus", { text });
  }

  /** The nearest player on foot close enough to ask, who is not already playing. */
  private inviteTarget(): { id: number; name: string } | null {
    const g = this.game, me = this.walker.pose;
    if (!this.net.online || (g && !this.playing) || !this.walker.enabled || this.walker.riding) return null;
    let best: { id: number; name: string } | null = null, near: number = C.inviteRange;
    for (const p of this.net.positions) {
      const d = Math.hypot(p.x - me.x, p.z - me.z), y = this.net.poseOf(p.id)!.y;
      if (d < near && Math.abs(y - me.y) < 2 && !g?.players.includes(p.id)) { best = p; near = d; }
    }
    return best;
  }

  /** Rebuild the prompt only when it changes, so a click is not lost to a rebuild. */
  private prompt(text: string, choices: Choice[]): void {
    this.choices = choices;
    this.panel.hidden = this.covered || !choices.length;
    const id = text + choices.map((c) => c.label).join();
    if (id === this.shown) return;
    this.shown = id;
    this.panel.replaceChildren();
    if (text) el("span", "", text, this.panel);
    choices.forEach((c, i) => {
      const b = el("button", "u-tag-btn", "", this.panel);
      b.type = "button";
      el("kbd", "", keyLabel(c.key), b);
      el("span", "", c.label, b);
      b.onclick = () => { this.choices[i]?.run(); b.blur(); };
    });
  }

  private answer(from: number, yes: boolean): void {
    this.net.sendTag({ t: "tanswer", from, yes });
    this.invite = null;
  }

  update(dt: number): void {
    if (this.invite && performance.now() >= this.invite.until) this.invite = null;
    const other = !this.playing && this.walker.inGame(); // in another game: no invites either way until it is over
    const invite = other ? null : this.invite, target = invite || other ? null : this.inviteTarget();
    if (invite) {
      this.prompt(`${this.net.nameOf(invite.from)} invites you to play tag`, [
        { key: C.yesKey, label: "Join", run: () => { if (this.walker.enabled) this.answer(invite.from, true); else this.toast("Get out first."); } },
        { key: C.noKey, label: "No thanks", run: () => this.answer(invite.from, false) },
      ]);
    } else {
      const choices: Choice[] = [];
      if (target) choices.push({ key: C.inviteKey, label: `Invite ${target.name} to tag`, run: () => {
        this.net.sendTag({ t: "tinvite", to: target.id, x: this.walker.pose.x, z: this.walker.pose.z });
        this.toast(`Asked ${target.name}.`);
      } });
      if (this.playing) choices.push({ key: C.quitKey, label: "Quit tag", run: () => this.quit() });
      this.prompt("", choices);
    }
    if (this.input.active) for (const c of this.choices) if (this.input.pressed(c.key)) { c.run(); break; }
    this.play(dt);
  }

  private play(dt: number): void {
    const g = this.game;
    if (!g || !this.playing) return;
    this.left = Math.max(0, this.left - dt);
    this.drawMarks(g);
    const me = this.walker.pose, it = g.it === this.net.id;
    const out = Math.hypot(me.x - g.x, me.z - g.z) > C.radiusM;
    const before = this.outLeft;
    this.outLeft = out ? this.outLeft - dt : C.outSec;
    if (before > 0 && this.outLeft <= 0) this.quit();
    this.show(out ? `Back into the ring: ${Math.max(0, Math.ceil(this.outLeft))}` : `Tag ${formatTime(Math.ceil(this.left)).slice(0, -2)}: ${it ? "you are it" : `${this.net.nameOf(g.it)} is it`}`);
  }
}
