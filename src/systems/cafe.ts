// The Alumni Hall cafe: two baristas behind the servery, a couple of people waiting in line, ordering a drink at the front of the
// hatch and drinking it, and getting thrown out from behind the counter. The order itself is props/cafeOrderMath.ts; this draws it. Local only: nothing here is networked.
import { Color3, type Mesh, MeshBuilder, type Scene, StandardMaterial } from "@babylonjs/core";
import { gridPoint, toGrid } from "../../shared/grid";
import { ALUMNI_INTERIOR_PLAN } from "../../shared/alumniInteriorPlan";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { keyLabel, type Input } from "../core/input";
import { Barks, type Head } from "../npc/barks";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, smoothYaw, strideLen } from "../player/avatarAnim";
import { faceVariety, randomLook } from "../player/character";
import type { Walker } from "../player/walker";
import { mulberry32 } from "../props/ambientMath";
import { cupName, DRINKS, GET_OUT, hatchGap, makerBlend, NO_ORDER, staffOnly, stepOrder, wayOut, type CafeAction, type CafeOrder } from "../props/cafeOrderMath";
import type { BuildingAccess } from "./buildingAccess";
import { el, uiRoot } from "../ui/dom";

const C = CONFIG.alumniInterior.cafeOrder, Y = CONFIG.alumniInterior.elevation, KEY = CONFIG.entrances.interaction.key;
type UW = readonly [number, number] | readonly number[];
const at = (p: UW): { x: number; z: number } => { const [x, z] = gridPoint(ALUMNI_INTERIOR_PLAN.grid, p[0]!, p[1]!); return { x, z }; };
const yawOf = (d: UW): number => { const p = at(d); return Math.atan2(p.x, p.z); };
const PICKUP = at(C.pickup), HATCH = ALUMNI_INTERIOR_PLAN.passes.find((p) => p.u[1] - p.u[0] > p.w[1] - p.w[0])!;

interface Person { avatar: Avatar; x: number; z: number; yaw: number; rest: number; speed: number; phase: number; offset: number }

export class Cafe implements System {
  private people: Person[] = []; // 0 the barista at the till, 1 the one at the side window, then the line
  private order: CafeOrder = NO_ORDER;
  private time = 0;
  private prompted = "";
  private pending: { npc: number; text: string }[] = []; // lines still waiting for a free plate
  private holding = false; // the player has a cup from here in hand
  private sips = 0; // left in it
  private ownCup = false; // the player's look has a cup of its own, to go back to
  private intruder = 0; // seconds the player has been behind the counter
  private pushing = 0; // seconds the barista has been pushing them out
  private rng = mulberry32(CONFIG.crowd.seed + 101);
  private readonly barks: Barks;
  private readonly cup: Mesh;
  private readonly menu = el("div", "u-panel u-cafe", "", uiRoot());

  constructor(
    private scene: Scene, private events: EventBus, private input: Input, private walker: Walker,
    private rooms: Pick<BuildingAccess, "currentBuilding" | "hatchOpen" | "openHatch" | "swingDoor">, private playerName: () => string | null,
  ) {
    this.barks = new Barks(scene, (i, out) => this.headAt(i, out));
    this.barks.onShown = (text, head, npc) => events.emit("speech", { text, ...head, seed: 300 + npc });
    this.cup = MeshBuilder.CreateCylinder("cafeCup", { height: C.cupM, diameterTop: C.cupM * 0.62, diameterBottom: C.cupM * 0.45, tessellation: 10 }, scene);
    const paper = new StandardMaterial("cafeCup", scene);
    paper.diffuseColor = new Color3(0.93, 0.9, 0.84);
    paper.emissiveColor = new Color3(0.25, 0.24, 0.22); // readable in the dim aisle
    this.cup.material = paper;
    this.cup.isPickable = false;
    this.cup.layerMask = CONFIG.render.interiorLayerMask;
    paper.fogEnabled = false;
    this.cup.position.set(PICKUP.x, Y + C.sill + C.cupM / 2, PICKUP.z);
    this.cup.setEnabled(false);
    el("div", "u-lbl", "Order a drink", this.menu);
    DRINKS.forEach((d, i) => {
      const b = el("button", "u-btn", "", this.menu);
      b.type = "button";
      el("kbd", "", String(i + 1), b);
      el("span", "", d.name, b);
      b.onpointerdown = (e) => e.stopPropagation();
      b.onclick = () => this.act({ kind: "pick", drink: i });
    });
    const close = el("button", "u-btn", "", this.menu);
    close.type = "button";
    el("kbd", "", keyLabel(KEY), close);
    el("span", "", "Never mind", close);
    close.onclick = () => this.act({ kind: "cancel" });
    this.menu.hidden = true;
    window.addEventListener("keydown", this.onKey, true);
  }

  update(dt: number): void {
    this.drink();
    const p = this.walker.pose;
    const here = this.rooms.currentBuilding === CONFIG.alumniInterior.buildingId && Math.abs(p.y - Y) < CONFIG.roomPeople.floorM;
    if (!here) { this.leave(); return; }
    if (!this.people.length) this.spawn();
    this.time += dt;
    this.act({ kind: "tick", dt });
    const [u, w] = toGrid(ALUMNI_INTERIOR_PLAN.grid, p.x, p.z), gap = hatchGap(HATCH, u, w);
    const near = gap < C.reach && Math.abs(p.y - Y) < CONFIG.entrances.interaction.heightReach;
    if (this.order.phase === "menu" && gap > C.leaveM) this.act({ kind: "cancel" });
    const open = this.rooms.hatchOpen !== false, free = this.input.active && !this.walker.sitting && !this.walker.talkingTo;
    const offer = !near || !free ? "" : this.order.phase === "ready" ? `Grab the ${DRINKS[this.order.drink]!.name}`
      : this.order.phase === "idle" ? (open ? "Order a drink" : "") : "";
    this.prompt(offer);
    const ph = this.order.phase;
    if ((offer || ph === "menu") && this.input.pressed(KEY)) this.act(ph === "ready" ? { kind: "pickup" } : ph === "menu" ? { kind: "cancel" } : { kind: "open" });
    this.guard(dt, u, w);
    const line = this.pending[0];
    if (line && this.barks.sayText(line.npc, line.text)) this.pending.shift();
    this.pose(dt, p);
    this.barks.update(dt);
  }

  /** Every change of the order goes through here, so the lines and the cup follow it. */
  private act(a: CafeAction): void {
    const was = this.order;
    this.order = stepOrder(was, a, C.makeSec);
    const now = this.order.phase;
    if (now === was.phase) return; // the timer ticks every frame while it is being made
    this.menu.hidden = now !== "menu";
    this.cup.setEnabled(now === "ready");
    if (now === "making") this.say(0, DRINKS[this.order.drink]!.line);
    if (now === "ready") this.say(0, `${DRINKS[this.order.drink]!.name} for ${cupName(this.playerName(), this.rng(), C.rightName)}!`);
    if (was.phase === "ready" && now === "idle") {
      if (!this.holding) this.ownCup = this.walker.hasCup;
      this.holding = true;
      this.sips = C.sips;
      this.walker.holdCup(true);
      this.events.emit("toast", { title: "Alumni Cafe", body: `Got the ${DRINKS[was.drink]!.name}. Probably yours. ${keyLabel(C.sipKey)} to drink it.` });
    }
  }

  private say(npc: number, text: string): void { this.pending.push({ npc, text }); }

  /** The player has a drink left, wherever they have gone with it. */
  get hasDrink(): boolean { return this.sips > 0; }

  private drink(): void {
    if (!this.holding) return;
    if (!this.walker.hasCup) { this.holding = false; this.sips = 0; return; } // a new outfit has no cup
    if (this.sips && this.input.active && this.input.pressed(C.sipKey) && this.walker.sip()) this.sips--;
    else if (!this.sips && !this.walker.sipping) {
      this.holding = false;
      this.walker.holdCup(this.ownCup);
      this.events.emit("toast", { title: "Alumni Cafe", body: "Cup empty. The deadline is still there." });
    }
  }

  /** Someone behind the counter: the barista from the side window tells them off, comes over and pushes them out of the staff door. */
  private guard(dt: number, u: number, w: number): void {
    const s = this.people[1]!, [bu, bw] = toGrid(ALUMNI_INTERIOR_PLAN.grid, s.x, s.z), home = C.window.at;
    if (!this.pushing && !(this.walker.enabled && staffOnly(C.staff, u, w))) {
      this.intruder = 0;
      this.walkTo(s, bu > C.staff[0]!.u[1]! && Math.abs(bw - C.corner[1]!) > 0.1 ? [bu, C.corner[1]!] : home, C.walkSpeed, dt);
      return;
    }
    if (!this.intruder) {
      const line = GET_OUT[Math.floor(this.rng() * GET_OUT.length)]!;
      this.say(1, line);
      this.events.emit("toast", { title: "Barista", body: line }); // up close the plate over their head can be out of view
    }
    this.intruder += dt;
    const apart = Math.hypot(bu - u, bw - w);
    if (!this.pushing && (this.intruder < C.warn || apart > C.armM + 0.1 && this.intruder < C.patience)) {
      this.walkTo(s, bu < C.staff[0]!.u[1]! && u > C.staff[0]!.u[1]! ? C.corner : [u, w], C.chaseSpeed, dt, C.armM);
      return;
    }
    this.pushing += dt;
    this.rooms.swingDoor("staff door", true);
    const next = at(wayOut(C.corner, C.outside, u, w)), p = this.walker.pose, out = Math.atan2(next.x - p.x, next.z - p.z);
    if (w < C.outside[1]! + 0.4 || this.pushing > C.giveUp) {
      const o = at(C.outside);
      if (this.pushing > C.giveUp) this.walker.placeAt(o.x, Y, o.z, yawOf([0, -1]));
      this.walker.drive = this.walker.gaze = null;
      this.pushing = this.intruder = 0;
      this.rooms.swingDoor("staff door", false);
      this.rooms.openHatch(); // whatever they did in there, the cafe stays open
      return;
    }
    this.walker.drive = { vx: Math.sin(out) * C.pushSpeed, vz: Math.cos(out) * C.pushSpeed, face: out + Math.PI }; // stumbling backward, facing the barista
    this.walker.gaze = { yaw: Math.atan2(s.x - p.x, s.z - p.z), pitch: -0.12, rate: C.turnRate };
    const d = at([u, Math.max(w, C.staff[1]!.w[0]!)]); // they stop at the door
    this.walkTo(s, toGrid(ALUMNI_INTERIOR_PLAN.grid, d.x, d.z), C.chaseSpeed, dt, C.armM);
    s.yaw = Math.atan2(p.x - s.x, p.z - s.z);
  }

  /** Walks a person toward plan point `to`, stopping `gap` meters short. */
  private walkTo(s: Person, to: UW, speed: number, dt: number, gap = 0): void {
    const t = at(to), dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz), step = Math.min(speed * dt, Math.max(0, d - gap));
    s.speed = step > 1e-3 ? speed : 0;
    if (!s.speed) return;
    s.x += (dx / d) * step; s.z += (dz / d) * step;
    s.yaw = smoothYaw(s.yaw, Math.atan2(dx, dz), dt * C.turnRate);
  }

  private prompt(text: string): void {
    if (text === this.prompted) return;
    this.prompted = text;
    this.events.emit("cafePrompt", { text });
  }

  /** Digits pick a drink while the menu is open, and the hotbar never hears them. E or walking off closes it. */
  private readonly onKey = (e: KeyboardEvent): void => {
    if (this.order.phase !== "menu" || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = /^Digit([1-9])$/.exec(e.code)?.[1];
    if (!n) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this.act({ kind: "pick", drink: Number(n) - 1 });
  };

  private spawn(): void {
    const add = (spot: UW, yaw: number, seed: number, cup: number, bag = 0): void => {
      const rng = mulberry32(seed), avatar = new Avatar(this.scene, { ...randomLook(rng), ...faceVariety(seed), cup, ...(bag ? {} : { bag: 0 }) });
      const { x, z } = at(spot);
      avatar.place(x, Y, z, yaw);
      avatar.setVisible(true);
      this.people.push({ avatar, x, z, yaw, rest: yaw, speed: 0, phase: 0, offset: rng() * 20 });
    };
    add(C.till.at, yawOf(C.till.face), 9101, 1); // holds your drink when it is ready
    add(C.window.at, yawOf(C.window.face), 9102, 0);
    C.line.forEach((spot, i) => { const s = at(spot); add(spot, Math.atan2(PICKUP.x - s.x, PICKUP.z - s.z), 9110 + i, 0, 1); });
  }

  private pose(dt: number, p: { x: number; z: number }): void {
    const maker = this.people[0]!;
    if (this.order.phase === "making") {
      const { k, walking } = makerBlend(this.order.t, C.makeSec, C.walkSec), a = at(C.till.at), b = at(C.machine.at);
      const out = this.order.t < C.makeSec / 2;
      maker.x = a.x + (b.x - a.x) * k;
      maker.z = a.z + (b.z - a.z) * k;
      maker.speed = walking ? C.walkSpeed : 0;
      maker.rest = walking ? Math.atan2((b.x - a.x) * (out ? 1 : -1), (b.z - a.z) * (out ? 1 : -1)) : yawOf(C.machine.face);
    } else { maker.speed = 0; maker.rest = yawOf(C.till.face); }
    this.people.forEach((s, i) => {
      const watch = i < 2 && s.speed === 0 && this.order.phase !== "making" && Math.hypot(p.x - s.x, p.z - s.z) < C.lookM;
      if (i !== 1 || !s.speed && !this.pushing) s.yaw = smoothYaw(s.yaw, watch ? Math.atan2(p.x - s.x, p.z - s.z) : s.rest, dt * C.turnRate);
      s.phase = advancePhase(s.phase, s.speed, dt, strideLen(s.speed));
      s.avatar.place(s.x, Y, s.z, s.yaw);
      const t = this.time + s.offset;
      const pose = avatarPose({ mode: "walk", speed: s.speed, grounded: true, vy: 0, slide: false, ride: null, phase: s.phase, time: t, climbT: 0, idleT: t,
        stride: strideLen(s.speed), scale: s.avatar.root.scaling.y, cup: i === 0 && this.order.phase === "ready" });
      s.avatar.apply(i === 1 && this.pushing ? { ...pose, armL: 1.35, armR: 1.35, elbowL: 0.2, elbowR: 0.2, lean: pose.lean + 0.15 } : pose, dt, i === 0 && this.order.phase === "ready");
    });
  }

  private headAt(i: number, out: Head): boolean {
    const s = this.people[i];
    if (!s) return false;
    out.x = s.x; out.y = Y + CONFIG.crowd.barks.head * s.avatar.root.scaling.y; out.z = s.z;
    return true;
  }

  private leave(): void {
    if (!this.people.length && this.order === NO_ORDER) return;
    for (const s of this.people) s.avatar.dispose();
    this.people = [];
    this.order = NO_ORDER; // walking out abandons the order
    this.menu.hidden = true;
    this.cup.setEnabled(false);
    this.pending = [];
    this.intruder = 0;
    if (this.pushing) { this.pushing = 0; this.walker.drive = this.walker.gaze = null; }
    this.prompt("");
  }

  dispose(): void {
    this.leave();
    window.removeEventListener("keydown", this.onKey, true);
    this.barks.dispose();
    this.cup.dispose(false, true);
    this.menu.remove();
  }
}
