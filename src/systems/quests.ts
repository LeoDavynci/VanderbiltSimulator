import { Vector3, type Mesh, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { compass } from "../modes/run";
import { toLine } from "../npc/dialogMath";
import { play, type ScenePlay } from "../player/actorCue";
import { smoothYaw, type AvatarPose } from "../player/avatarAnim";
import { normalizeLook } from "../player/character";
import { sceneActor, type SceneActor } from "../player/sceneActor";
import type { Walker } from "../player/walker";
import type { Circle } from "../props/colliders";
import { advance, DONE, newThief, propSpot, readFacts, stepOf, stepThief, thiefCaught, type Quest, type QuestFacts, type Spot, type Stand, type Thief } from "../quests/questMath";
import { formatDistance } from "../ui/waypointMath";
import { fridgeMesh, questMark, stolenCard, wearLanyard } from "../world/questProps";
import { SquirrelRig } from "../world/squirrelMesh";
import type { TalkPeople } from "./talk";

const Q = CONFIG.quest, C = CONFIG.colliders;
/** The giver's number in Talk, past the crowd's and the professors'. */
export const QUEST_GIVER = 900_000;
const F = Q.fridge, HUG: Partial<AvatarPose> = F.pose;
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** Where the prop is and how it is turned. tip is toward whoever carries it. */
interface Pose { x: number; y: number; z: number; yaw: number; tip: number }

export interface QuestHost {
  playing(): boolean; // in the world, not on the title screen
  handsFree(): boolean; // on foot outdoors with nothing else going on, so able to carry something
  busy(): boolean; // a race or a game is on: keep quiet
  floorAt(x: number, z: number): number;
  guide(goal: Spot | null): void; // the ordinary way there, along the paths
}

/**
 * Runs one quest from its data: the giver, the thing to carry, the thief, and where to go next. Progress is a step name in the save.
 * Nothing here locks the player. Whatever takes them off their feet (a ride, a game, a door, fast travel) puts the fridge down where
 * they last stood with it, and the giver has more.
 */
export class QuestSystem implements System {
  private facts: QuestFacts;
  private held = false;
  private giver: SceneActor | null = null;
  private giverYaw: number;
  private stood: Spot; // where the giver is: their place, or a step back from it
  private look: { x: number; z: number; left: number } | null = null; // who the giver is turned to
  private waving: ScenePlay | null = null;
  private waveIn = 0;
  private chatSec = 0; // how long this line takes
  private readonly fridge: Mesh;
  private readonly mark: Mesh;
  private at: Pose | null = null; // the fridge as drawn
  private moving: { from: Pose; t: number; sec: number; hop: number } | null = null; // on its way into the arms or to the ground
  private lift = 0; // held higher over rising ground
  private solid = false; // the fridge blocks the way once the player has stepped clear of it
  private thief: { rig: SquirrelRig; card: Mesh; lanyard: Mesh; at: Thief; yaw: number; stops: Spot[]; given: { from: Vector3; t: number } | null } | null = null;
  private stealing = false; // it happens now, rather than before a reload
  private outro = 0; // seconds left of the ending
  private guided: Spot | null = null;
  private last: Spot = { x: 0, z: 0 };
  private prompted = false;
  private shown = "";
  private time = 0;

  constructor(private scene: Scene, private events: EventBus, private input: Pick<Input, "pressed">, private walker: Walker, private quest: Quest, private host: QuestHost, private save: SaveData) {
    this.facts = readFacts(quest, save.quests?.[quest.id]);
    this.giverYaw = quest.giver.yaw;
    this.stood = { x: quest.giver.x, z: quest.giver.z };
    this.fridge = fridgeMesh(scene);
    this.mark = questMark(scene);
    this.fridge.setEnabled(false);
    this.mark.setEnabled(false);
  }

  /** Where to go now, for the maps and the beam. Null when there is nothing to do or another game is on. */
  get target(): (Spot & { name: string }) | null {
    const s = stepOf(this.quest, this.facts);
    if (!s || this.host.busy()) return null;
    const at = s.kind === "talk" ? this.quest.giver : s.kind === "chase" ? this.thief?.at ?? s.stops[0] : this.held ? s.to : propSpot(this.quest, this.facts);
    return { x: at.x, z: at.z, name: this.quest.title };
  }

  /** Where to light the beam: only once the quest is under way, and not in the player's face. */
  get beam(): (Spot & { name: string }) | null {
    const to = stepOf(this.quest, this.facts)?.kind === "talk" ? null : this.target, me = this.walker.pose;
    return to && Math.hypot(to.x - me.x, to.z - me.z) > Q.beamOffM ? to : null;
  }

  /** The ring to bring the thing to, while it is in your arms. */
  get ring(): (Spot & { name: string }) | null { return this.held ? this.target : null; }

  get carrying(): boolean { return this.held; }
  get step(): string { return this.facts.step; }

  /** Everyone else to talk to, and the giver. */
  people(others: TalkPeople): TalkPeople {
    const { giver, lines } = this.quest;
    return {
      talkTarget: (x, y, z, range, view, skip) => {
        const dx = this.stood.x - x, dz = this.stood.z - z, d = Math.hypot(dx, dz);
        const mine = this.giver && !this.walker.indoors && skip !== QUEST_GIVER && d <= range && Math.abs(this.host.floorAt(this.stood.x, this.stood.z) - y) < C.personH
          && (!view || dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw) >= view.cos * d);
        return mine ? QUEST_GIVER : others.talkTarget(x, y, z, range, view, skip);
      },
      headAt: (i, out) => {
        if (i !== QUEST_GIVER) return others.headAt(i, out);
        Object.assign(out, { ...this.stood, y: this.host.floorAt(this.stood.x, this.stood.z) + CONFIG.npc.dialog.eyeY });
        return this.giver !== null && !this.walker.indoors;
      },
      faceTo: (i, x, z, sec) => { if (i === QUEST_GIVER) this.look = { x, z, left: sec }; else others.faceTo(i, x, z, sec); },
      actor: (i) => { if (i !== QUEST_GIVER) return others.actor(i); this.waving?.cancel(); return this.giver; },
      who: (i) => (i === QUEST_GIVER ? { label: giver.label, persona: 0, swears: false } : others.who(i)),
      script: (i) => (i === QUEST_GIVER ? toLine((this.held && lines.holding) || lines[this.facts.step]!) : null),
      gestures: (i, text, sec) => {
        if (i !== QUEST_GIVER || !this.giver) return [];
        this.giver.chat = { talk: true, t: 0 };
        this.chatSec = sec;
        return this.handsOver(text) ? [{ at: 0, duration: Q.giveSec, op: "pose", joints: Q.give }] : [];
      },
      heard: (i, text) => { if (i === QUEST_GIVER) this.heard(text); },
    };
  }

  /** The giver and the standing fridge, for collisions. */
  readonly solids = (visit: (c: Circle) => void): void => {
    if (this.giver) visit({ ...this.stood, r: C.personR, y0: this.host.floorAt(this.stood.x, this.stood.z), h: C.personH });
    if (this.solid && this.fridge.isEnabled()) { const p = this.fridge.position; visit({ x: p.x, z: p.z, r: F.r, y0: p.y, h: F.h }); }
  };

  update(dt: number): void {
    if (!this.host.playing()) return;
    this.time += dt;
    const me = this.walker.pose, jump = Math.hypot(me.x - this.last.x, me.z - this.last.z);
    this.updateGiver(dt, me);
    if (this.held && (jump > Q.jumpM || !this.host.handsFree())) this.putDown();
    this.last = { x: me.x, z: me.z };
    const s = stepOf(this.quest, this.facts), quiet = this.host.busy();
    if (s?.kind === "carry" && this.held) {
      if (this.walker.motion.grounded) this.facts.prop = this.beside(); // whoever writes the save next keeps it
      if (Math.hypot(me.x - s.to.x, me.z - s.to.z) < Q.arriveM) this.next();
    }
    const near = s?.kind === "carry" && !this.held && this.host.handsFree() && !this.walker.talkingTo && this.reaches(me);
    this.prompt(near);
    if (near && this.input.pressed("KeyE")) { this.pickUp(this.at!); this.write(); }
    this.updateThief(dt, me);
    this.placeFridge(dt, me);
    this.placeMark();
    this.guide();
    this.show(quiet, me);
  }

  private write(): void {
    this.save.quests = { ...this.save.quests, [this.quest.id]: this.facts };
    writeSave(this.save);
  }

  private next(): void {
    const held = this.held;
    this.facts = advance(this.quest, this.facts);
    if (held) this.letGo();
    this.write();
    this.stealing = stepOf(this.quest, this.facts)?.kind === "chase";
  }

  private handsOver(text: string): boolean {
    const s = stepOf(this.quest, this.facts);
    return (s?.kind === "talk" && text === s.until) || (s?.kind === "carry" && text === s.again);
  }

  private heard(text: string): void {
    if (!this.handsOver(text)) return;
    if (stepOf(this.quest, this.facts)?.kind === "talk") this.next();
    const { prop, giver } = this.quest;
    this.pickUp({ x: prop.x, y: this.host.floorAt(prop.x, prop.z), z: prop.z, yaw: giver.yaw, tip: 0 }); // always the one beside the giver
    this.write();
  }

  /** Into the arms from where it is. The player turns to it and bends down on the way. */
  private pickUp(from: Pose): void {
    const { x, z } = this.walker.pose;
    this.facts.prop = this.beside();
    this.held = true;
    this.move(from, this.walker.pose);
    this.solid = false; // or it shoves its own carrier along
    this.last = { x, z };
    this.walker.load = { maxSpeed: F.maxSpeed, turn: F.turn, face: { x: from.x, z: from.z }, pose: (p) => {
      const k = this.moving ? this.moving.t / this.moving.sec : 1;
      return { ...p, ...HUG, lean: lerp(p.lean, HUG.lean!, smooth(k)) + F.move.stoop * Math.sin(Math.PI * k) ** 2 };
    } };
  }

  private move(from: Pose, to: Spot): void {
    const d = Math.hypot(from.x - to.x, from.z - to.z), M = F.move;
    this.moving = { from, t: 0, sec: M.sec + M.perM * d, hop: Math.max(0, d - M.hopFromM) * M.hopPerM };
  }

  /** The spot next to the player where it gets set down, clear of a bike they may be getting on. */
  private beside(): Stand {
    const { x, y, z } = this.walker.pose, yaw = this.walker.avatarView.root.rotation.y, sin = Math.sin(yaw), cos = Math.cos(yaw), B = F.beside;
    const px = x + B.x * cos + B.z * sin, pz = z + B.z * cos - B.x * sin, floor = this.host.floorAt(px, pz);
    return { x: px, y: Math.abs(floor - y) < F.sameFloorM ? floor : y, z: pz, yaw };
  }

  /** Out of the arms and down to its spot. */
  private letGo(): void {
    this.held = this.solid = false;
    this.walker.load = null;
    if (this.at) this.move(this.at, propSpot(this.quest, this.facts));
  }

  private putDown(): void {
    this.letGo();
    this.write();
    this.events.emit("toast", { title: "Fridge down", body: "It is waiting where you left it. It has nowhere to be." });
  }

  private reaches(me: { x: number; y: number; z: number }): boolean {
    const p = this.fridge.position;
    return Math.hypot(p.x - me.x, p.z - me.z) < Q.pickM && Math.abs(p.y - me.y) < CONFIG.rides.verticalReach;
  }

  private prompt(on: boolean): void {
    if (on === this.prompted) return;
    this.prompted = on;
    this.events.emit("questPrompt", { text: on ? "Pick up the mini-fridge" : "" });
  }

  private placeFridge(dt: number, me: Spot): void {
    const goal = this.held ? this.inArms(dt) : this.standing(me), m = this.moving;
    this.fridge.setEnabled(!!goal);
    if (!goal) { this.at = this.moving = null; return; }
    let at = goal, k = 1;
    if (m) {
      m.t = Math.min(m.sec, m.t + dt);
      k = smooth(m.t / m.sec);
      const turn = Math.atan2(Math.sin(goal.yaw - m.from.yaw), Math.cos(goal.yaw - m.from.yaw));
      at = { x: lerp(m.from.x, goal.x, k), y: lerp(m.from.y, goal.y, k) + m.hop * 4 * k * (1 - k), z: lerp(m.from.z, goal.z, k), yaw: m.from.yaw + turn * k, tip: lerp(m.from.tip, goal.tip, k) };
      if (m.t >= m.sec) { this.moving = null; if (this.walker.load) this.walker.load.face = null; }
    }
    this.at = at;
    this.fridge.position.set(at.x, at.y, at.z);
    this.fridge.rotation.set(-at.tip, at.yaw, this.held ? this.walker.avatarView.root.rotation.z * k : 0);
    if (this.held && !this.walker.inFirstPerson) this.grip(k);
  }

  /** On the ground, where the save says. Null when it is too far off to see. */
  private standing(me: Spot): Pose | null {
    const at = propSpot(this.quest, this.facts), d = Math.hypot(at.x - me.x, at.z - me.z);
    this.solid ||= !this.moving && d > F.r + CONFIG.student.radius;
    return d < Q.showM ? { x: at.x, y: at.y ?? this.host.floorAt(at.x, at.z), z: at.z, yaw: at.yaw ?? this.quest.giver.yaw, tip: 0 } : null;
  }

  /** Held in front of the hips, so it sways and dips with them, and higher where the ground rises ahead. */
  private inArms(dt: number): Pose {
    const { root, bones, restScale } = this.walker.avatarView, p = this.walker.pose, first = this.walker.inFirstPerson;
    const yaw = first ? p.yaw : root.rotation.y, ahead = first ? F.aheadFirst : F.gap * restScale + F.d / 2, sin = Math.sin(yaw), cos = Math.cos(yaw);
    const far = ahead + F.d / 2, rise = this.host.floorAt(root.position.x + sin * far, root.position.z + cos * far) - root.position.y;
    this.lift += ((rise > 0 && rise < F.maxLift ? rise : 0) - this.lift) * (1 - Math.exp(-F.liftRate * dt));
    if (first) return { x: p.x + sin * ahead, y: root.position.y + F.upFirst, z: p.z + cos * ahead, yaw, tip: F.tip };
    const hips = (bones.torso[0]!.parent as TransformNode).position;
    root.computeWorldMatrix(true);
    const at = Vector3.TransformCoordinates(new Vector3(hips.x, hips.y - CONFIG.riderBody.hipY + (F.up + this.lift) / restScale, hips.z + ahead / restScale), root.getWorldMatrix());
    return { x: at.x, y: at.y, z: at.z, yaw, tip: F.tip };
  }

  /** Both hands flat on its sides, wherever it is, after the body has been posed. */
  private grip(k: number): void {
    const f = this.fridge, G = F.grip, body = this.walker.avatarView;
    f.computeWorldMatrix(true);
    const m = f.getWorldMatrix(), dir = (x: number, y: number, z: number): Vector3 => Vector3.TransformNormal(new Vector3(x, y, z), m);
    for (const side of [0, 1] as const) {
      const s = side ? 1 : -1;
      body.reach(side, Vector3.TransformCoordinates(new Vector3(s * (F.w / 2 + G.pad), G.up, G.in - F.d / 2), m), dir(-s, 0, 0), dir(0, 0.15, 1), dir(s, -0.6, -0.3), k);
    }
  }

  private updateGiver(dt: number, me: Spot): void {
    const g = this.quest.giver, d = Math.hypot(g.x - me.x, g.z - me.z), offering = stepOf(this.quest, this.facts)?.kind === "talk";
    if (!this.giver && d < Q.showM) this.giver = sceneActor(this.scene, normalizeLook(g.look), g, this.host.floorAt);
    else if (this.giver && d > Q.showM + Q.hideM) { this.waving?.cancel(); this.giver.dispose(); this.giver = null; }
    if (!this.giver) return;
    if (this.look && (this.look.left -= dt) <= 0) this.look = null;
    if (this.giver.chat && (this.giver.chat.t += dt) > this.chatSec) this.giver.chat = null;
    this.giverYaw = smoothYaw(this.giverYaw, this.look ? Math.atan2(this.look.x - g.x, this.look.z - g.z) : g.yaw, dt * Q.giverTurn);
    const back = this.held && d > 0 ? Math.max(0, Q.roomM - d) / d : 0, dx = g.x + (g.x - me.x) * back - this.stood.x, dz = g.z + (g.z - me.z) * back - this.stood.z;
    const step = Math.min(1, (Q.stepMps * dt) / (Math.hypot(dx, dz) || 1));
    this.stood = { x: this.stood.x + dx * step, z: this.stood.z + dz * step };
    this.giver.walk(this.stood.x, this.stood.z, this.giverYaw);
    // Waves people over while there is a job going. Talking cancels it.
    if ((this.waveIn -= dt) > 0 || !offering || d < Q.wave.nearM || d > Q.wave.farM) return;
    this.waveIn = Q.wave.everySec;
    this.look = { ...me, left: Q.wave.sec };
    this.waving = play(this.giver, [{ at: 0, duration: Q.wave.sec, op: "pose", clip: "wave" }]);
  }

  /** The mark floats over whoever or whatever the player should walk up to: the giver, the fridge left standing, the thief. */
  private placeMark(): void {
    const s = stepOf(this.quest, this.facts), M = Q.mark, g = this.stood, f = this.fridge.position, t = this.thief?.at;
    const at = this.host.busy() || !s ? null : s.kind === "talk" ? this.giver && { x: g.x, y: this.host.floorAt(g.x, g.z) + M.overGiver, z: g.z }
      : s.kind === "chase" ? t && { x: t.x, y: this.thief!.rig.root.position.y + M.overThief, z: t.z }
      : !this.held && this.fridge.isEnabled() ? { x: f.x, y: f.y + F.h + M.overFridge, z: f.z } : null;
    this.mark.setEnabled(!!at);
    if (!at) return;
    this.mark.position.set(at.x, at.y + Math.sin(this.time * M.bobRate) * M.bob, at.z);
    this.mark.rotation.y = this.time * M.spin;
  }

  private updateThief(dt: number, me: Spot): void {
    const s = this.quest.steps.find((q) => q.kind === "chase"), chasing = s?.id === this.facts.step, T = Q.thief;
    if (!chasing) this.outro = Math.max(0, this.outro - dt);
    if (s?.kind !== "chase" || (!chasing && !this.thief)) return;
    if (!this.thief) {
      const rig = new SquirrelRig(this.scene, T.build), head = rig.root.getDescendants(false, (n) => n.name === "squirrel-head")[0] as SquirrelRig["root"];
      rig.root.scaling.scaleInPlace(T.scale);
      const lanyard = wearLanyard(this.scene, head), card = stolenCard(this.scene, head), first = s.stops[0];
      card.setEnabled(!this.stealing); // after a reload it already has the card and waits at its first stop
      this.thief = { rig, card, lanyard, yaw: 0, given: null, stops: [first, ...s.stops], at: this.stealing ? newThief(s.den) : { ...first, leg: 1, yaw: 0, running: false, rest: 0 } };
      this.stealing = false;
    }
    const t = this.thief;
    let hop = 0;
    if (chasing) {
      if (t.at.leg === 0 && t.at.running) { // up to the player, wherever they are
        const dx = s.den.x - me.x, dz = s.den.z - me.z, d = Math.hypot(dx, dz) || 1;
        t.stops[0] = { x: me.x + (dx / d) * T.besideM, z: me.z + (dz / d) * T.besideM };
      }
      t.at = stepThief(t.at, t.stops, me, dt, T);
      if (t.at.leg === 0 && !t.at.running) { // a hop up at the pocket, and it has the card
        const k = (T.stealSec - t.at.rest - T.hop.at) / T.hop.sec;
        hop = T.hop.h * Math.max(0, 4 * k * (1 - k));
        if (k > 0.5 && !t.card.isEnabled()) { t.card.setEnabled(true); this.events.emit("toast", s.alarm); }
      }
      if (this.host.handsFree() && thiefCaught(t.at, me, T)) {
        t.card.setParent(null);
        t.given = { from: t.card.position.clone(), t: 0 };
        t.at = { ...t.at, running: false, rest: Q.outro.stareSec };
        t.rig.sitUp(Q.outro.stareSec);
        this.outro = Q.outro.sec;
        this.next();
        this.events.emit("toast", { title: this.quest.ending.title, body: this.quest.ending.body });
      }
    } else { // it sits up and looks at you, badge and all, then goes home
      t.lanyard.rotation.x += ((t.at.running ? 0 : Q.outro.hang) - t.lanyard.rotation.x) * (1 - Math.exp(-Q.outro.hangRate * dt));
      if (!t.at.running) t.at = { ...t.at, rest: t.at.rest - dt, yaw: Math.atan2(me.x - t.at.x, me.z - t.at.z) };
      if (!t.at.running && t.at.rest <= 0 && t.at.leg > 0) { t.stops[0] = s.den; t.at = { ...t.at, leg: t.at.leg - 1, running: true }; } // back from stop to stop
      if (t.at.running) t.at = { ...stepThief(t.at, t.stops, me, dt, T), rest: 0 };
      if (t.at.leg === 0 && !t.at.running) {
        for (const m of [t.card, ...t.rig.root.getChildMeshes().filter((c) => c.name.startsWith("quest"))]) m.dispose(false, true);
        t.rig.dispose();
        this.thief = null;
        return;
      }
    }
    if (t.given && t.card.isEnabled()) this.handBack(t.card, t.given, dt);
    t.yaw = smoothYaw(t.yaw, t.at.yaw, dt);
    const { x, z } = t.at, sin = Math.sin(t.yaw) * T.scale / 4, cos = Math.cos(t.yaw) * T.scale / 4, floor = this.host.floorAt;
    t.rig.place(x, floor(x, z) + hop, z, t.yaw, Math.atan2(floor(x + sin, z + cos) - floor(x - sin, z - cos), T.scale / 2)); // along the slope
    t.rig.animate(t.at.running ? T.speed / T.scale : 0, hop === 0, false, dt); // its stride is as much longer as it is bigger
  }

  /** The card goes from the squirrel to the player's hand. */
  private handBack(card: Mesh, given: { from: Vector3; t: number }, dt: number): void {
    given.t += dt;
    const p = this.walker.pose, hand = this.walker.avatarView.handPos(1) ?? new Vector3(p.x, p.y + CONFIG.riderBody.hipY, p.z);
    Vector3.LerpToRef(given.from, hand, Math.min(1, smooth(given.t / Q.card.sec)), card.position);
    if (given.t >= Q.card.sec) card.setEnabled(false);
  }

  /** The line on the map. The thief gets none: it would be out of date at once. */
  private guide(): void {
    const s = stepOf(this.quest, this.facts), to = s?.kind === "carry" ? this.target : null;
    if (to?.x === this.guided?.x && to?.z === this.guided?.z) return;
    this.guided = to;
    this.host.guide(to);
  }

  private show(quiet: boolean, me: Spot): void {
    const s = stepOf(this.quest, this.facts), to = this.target, end = this.quest.ending, ending = this.facts.step === DONE && this.outro > 0;
    const far = to ? Math.hypot(to.x - me.x, to.z - me.z) : 0;
    const fetching = s?.kind === "carry" && !this.held;
    const view = quiet || (!s && !ending) ? null : {
      title: `Quest · ${this.quest.title}`,
      objective: s ? (fetching ? s.fetch : s.objective) : end.objective,
      way: to && far > Q.hereM ? `${formatDistance(far)} ${compass(me, to)}` : "",
      hint: s ? (fetching ? "" : s.hint ?? "") : end.hint,
      squirrel: s?.kind === "chase" || ending,
    };
    const key = JSON.stringify(view);
    if (key !== this.shown) { this.shown = key; this.events.emit("questView", { view }); }
  }
}
