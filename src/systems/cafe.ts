// The Alumni Hall cafe and the counter of Cook Out: two baristas behind the counter, a couple of people waiting in line, ordering a drink at the front of the
// hatch and eating or drinking it anywhere, and getting thrown out from behind the counter. The order itself is props/cafeOrderMath.ts; this draws it. Local only: nothing here is networked.
import { Color3, Mesh, MeshBuilder, type Scene, StandardMaterial, type TransformNode } from "@babylonjs/core";
import { gridPoint, toGrid } from "../../shared/grid";
import { ALUMNI_INTERIOR_PLAN } from "../../shared/alumniInteriorPlan";
import { COOK_OUT_INTERIOR } from "../../shared/interiors/cookOut";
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
import { cupName, DRINKS, GET_OUT, hatchGap, makerBlend, MENUS, NO_ORDER, staffOnly, stepOrder, wayOut, type CafeAction, type CafeOrder } from "../props/cafeOrderMath";
import type { BuildingAccess } from "./buildingAccess";
import { buildFood } from "../props/cafeModels";
import { CafeMenu, menuKey } from "../ui/cafeMenu";

const C = CONFIG.alumniInterior.cafeOrder, KEY = CONFIG.entrances.interaction.key;
type UW = readonly number[];
/** Where everyone stands and what goes where at a counter, in plan (u, w): customers on its -w side. */
interface Spots {
  orderAt: UW; pickup: UW; serveAt: UW; side: number; sill: number; line: readonly UW[];
  till: { at: UW; face: UW }; machine: { at: UW; face: UW }; window: { at: UW; face: UW };
  staff: readonly { u: UW; w: UW }[]; corner: UW; outside: UW; // staff: where customers get thrown out of, none to leave them be
}
/** Somewhere to order: name on the menu and the toasts, offer at the counter, items it sells, seed of its people. */
export interface Counter { building: string; y: number; grid: number; name: string; offer: string; items: readonly number[]; seed: number; hatch: { u: UW; w: UW }; spots: Spots }
export const COUNTERS: readonly Counter[] = [
  { building: CONFIG.alumniInterior.buildingId, y: CONFIG.alumniInterior.elevation, grid: ALUMNI_INTERIOR_PLAN.grid, name: "Alumni Cafe", offer: "Order food or a drink", items: MENUS.alumni, seed: 9101,
    hatch: ALUMNI_INTERIOR_PLAN.passes.find((p) => p.u[1] - p.u[0] > p.w[1] - p.w[0])!, spots: C },
  { building: COOK_OUT_INTERIOR.buildingId, y: COOK_OUT_INTERIOR.elevation, grid: COOK_OUT_INTERIOR.grid, name: "Cook Out", offer: "Order a milkshake", items: MENUS.cookOut, seed: 9201,
    hatch: CONFIG.cookOutOrder.counter, spots: CONFIG.cookOutOrder },
];

interface Person { avatar: Avatar; x: number; z: number; yaw: number; rest: number; speed: number; phase: number; offset: number }

export class Cafe implements System {
  private people: Person[] = []; // 0 the barista at the till, 1 the one at the side window, then the line
  private order: CafeOrder = NO_ORDER;
  private time = 0;
  private prompted = "";
  private pending: { npc: number; text: string }[] = []; // lines still waiting for a free plate
  private holding = -1; // the item from here in the player's hand, -1 for none
  private sips = 0; // or bites, left in it
  private intruder = 0; // seconds the player has been behind the counter
  private pushing = 0; // seconds the barista has been pushing them out
  private rng = mulberry32(CONFIG.crowd.seed + 101);
  private readonly barks: Barks;
  private served: TransformNode | null = null; // the order waiting on the counter
  private arrow: Mesh | null = null; // points down at it
  private here = COUNTERS[0]!; // the counter we are at, or were at last
  private readonly menus = new Map(COUNTERS.map((c) => [c, new CafeMenu(c.name, c.items, (drink) => this.act({ kind: "pick", drink }), () => this.act({ kind: "cancel" }))]));

  constructor(
    private scene: Scene, private events: EventBus, private input: Input, private walker: Walker,
    private rooms: Pick<BuildingAccess, "currentBuilding" | "hatchOpen" | "openHatch" | "swingDoor">, private playerName: () => string | null,
    private wallet: { readonly balance: number; spend(price: number): boolean },
    private pointer: { release(): void; capture(): void }, private consume: (item: number) => void,
  ) {
    this.barks = new Barks(scene, (i, out) => this.headAt(i, out));
    this.barks.onShown = (text, head, npc) => events.emit("speech", { text, ...head, seed: 300 + npc });
    window.addEventListener("keydown", this.onKey, true);
  }

  private get menu(): CafeMenu { return this.menus.get(this.here)!; }
  private at(p: UW): { x: number; z: number } { const [x, z] = gridPoint(this.here.grid, p[0]!, p[1]!); return { x, z }; }
  private yawOf(d: UW): number { const p = this.at(d); return Math.atan2(p.x, p.z); }

  update(dt: number): void {
    this.eat();
    const p = this.walker.pose;
    const here = COUNTERS.find((c) => this.rooms.currentBuilding === c.building && Math.abs(p.y - c.y) < CONFIG.roomPeople.floorM);
    if (here !== this.here) this.leave();
    if (!here) return;
    this.here = here;
    const { y: Y, spots: S } = here;
    if (!this.people.length) this.spawn();
    this.time += dt;
    this.act({ kind: "tick", dt });
    const [u, w] = toGrid(here.grid, p.x, p.z), gap = hatchGap(here.hatch, u, w);
    const near = gap < C.reach && Math.abs(p.y - Y) < CONFIG.entrances.interaction.heightReach;
    const spot = this.order.phase === "ready" ? S.pickup : S.orderAt, atSpot = near && Math.abs(u - spot[0]!) < S.side;
    if (this.arrow) {
      this.arrow.position.y = Y + S.sill + C.arrowM + Math.sin(this.time * 4) * 0.05;
      this.arrow.rotation.y = this.time * 2;
    }
    if (this.order.phase === "menu" && gap > C.leaveM) this.act({ kind: "cancel" });
    const open = this.rooms.hatchOpen !== false, free = this.input.active && !this.walker.sitting && !this.walker.talkingTo && !this.walker.inGame();
    const offer = !atSpot || !free ? "" : this.order.phase === "ready" ? `Grab the ${DRINKS[this.order.drink]!.name}`
      : this.order.phase === "idle" ? (open ? here.offer : "") : "";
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
    // Checked when ordering, paid on pickup, so walking out on an order costs nothing.
    if (a.kind === "pick" && (DRINKS[a.drink]?.price ?? 0) > this.wallet.balance) {
      this.menu.say("Not enough Commodore Cash for that one.");
      return;
    }
    if (a.kind === "pickup" && was.phase === "ready" && !this.wallet.spend(DRINKS[was.drink]!.price)) return;
    this.order = stepOrder(was, a, C.makeSec);
    const now = this.order.phase;
    if (now === was.phase) return; // the timer ticks every frame while it is being made
    this.showMenu(now === "menu");
    this.serve(now === "ready" ? this.order.drink : -1);
    if (now === "making") this.say(0, DRINKS[this.order.drink]!.line);
    if (now === "ready") {
      this.say(0, `${DRINKS[this.order.drink]!.name} for ${cupName(this.playerName(), this.rng(), C.rightName)}!`);
      this.events.emit("toast", { title: this.here.name, body: "Order up! Pick it up at the right end of the counter, under the arrow." });
    }
    if (was.phase === "ready" && now === "idle") {
      const { name, kind } = DRINKS[was.drink]!;
      this.holding = was.drink;
      this.sips = C.sips;
      this.walker.hold(was.drink, C.sips);
      this.events.emit("toast", { title: this.here.name, body: `Got the ${name}. Probably yours. ${keyLabel(C.sipKey)} to ${kind === "food" ? "take a bite" : "drink it"}.` });
    }
  }

  private say(npc: number, text: string): void { this.pending.push({ npc, text }); }

  /** Open or close the full screen menu. While it is open the mouse is free and the game gets no keys. */
  private showMenu(open: boolean): void {
    if (open === this.menu.open) return;
    if (open) this.menu.show(this.wallet.balance); else this.menu.hide();
    document.body.classList.toggle("is-cafe", open); // the menus ignore the mouse coming free
    this.input.setEnabled(!open);
    if (open) this.pointer.release(); else this.pointer.capture();
  }

  /** Put the ordered item's model on the counter, or clear it with -1. */
  private serve(item: number): void {
    const { y: Y, spots: S } = this.here, pickup = this.at(S.pickup);
    this.served?.dispose(false, true);
    this.served = null;
    this.arrow?.dispose(false, true);
    this.arrow = null;
    if (item < 0) return;
    const head = MeshBuilder.CreateCylinder("cafeArrow", { height: 0.14, diameterTop: 0.15, diameterBottom: 0, tessellation: 4 }, this.scene);
    const shaft = MeshBuilder.CreateCylinder("cafeArrow", { height: 0.12, diameter: 0.055, tessellation: 4 }, this.scene);
    shaft.position.y = 0.13;
    this.arrow = Mesh.MergeMeshes([head, shaft], true)!;
    const gold = new StandardMaterial("cafeArrow", this.scene);
    gold.emissiveColor = new Color3(1, 0.8, 0.15);
    gold.disableLighting = true;
    gold.fogEnabled = false;
    this.arrow.material = gold;
    this.arrow.isPickable = false;
    this.arrow.layerMask = CONFIG.render.interiorLayerMask;
    this.arrow.position.set(pickup.x, Y + S.sill + C.arrowM, pickup.z);
    this.served = buildFood(this.scene, item);
    this.served.position.set(pickup.x, Y + S.sill, pickup.z);
    for (const m of this.served.getChildMeshes()) {
      m.layerMask = CONFIG.render.interiorLayerMask;
      (m.material as StandardMaterial).fogEnabled = false;
    }
  }

  /** What the player has left in hand, wherever they have gone with it. */
  get inHand(): "food" | "drink" | undefined { return this.sips > 0 ? (DRINKS[this.holding]!.kind === "food" ? "food" : "drink") : undefined; }

  private eat(): void {
    if (this.holding < 0) return;
    if (this.sips && this.input.active && this.walker.clickEats && this.input.pressed(C.sipKey) && this.walker.sip()) {
      this.sips--;
      this.consume(this.holding);
    } else if (!this.sips && !this.walker.sipping) {
      const { name, kind } = DRINKS[this.holding]!;
      this.holding = -1;
      this.walker.hold(null);
      this.events.emit("toast", { title: this.here.name, body: kind === "food" ? `That was the ${name}. No crumbs, no regrets.` : "Cup empty. The deadline is still there." });
    }
  }

  /** Someone behind the counter: the barista from the side window tells them off, comes over and pushes them out of the staff door. */
  private guard(dt: number, u: number, w: number): void {
    const S = this.here.spots, grid = this.here.grid;
    if (!S.staff.length) return;
    const s = this.people[1]!, [bu, bw] = toGrid(grid, s.x, s.z), home = S.window.at;
    if (!this.pushing && !(this.walker.enabled && staffOnly(S.staff, u, w))) {
      this.intruder = 0;
      this.walkTo(s, bu > S.staff[0]!.u[1]! && Math.abs(bw - S.corner[1]!) > 0.1 ? [bu, S.corner[1]!] : home, C.walkSpeed, dt);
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
      this.walkTo(s, bu < S.staff[0]!.u[1]! && u > S.staff[0]!.u[1]! ? S.corner : [u, w], C.chaseSpeed, dt, C.armM);
      return;
    }
    this.pushing += dt;
    this.rooms.swingDoor("staff door", true);
    const next = this.at(wayOut(S.corner, S.outside, u, w)), p = this.walker.pose, out = Math.atan2(next.x - p.x, next.z - p.z);
    if (w < S.outside[1]! + 0.4 || this.pushing > C.giveUp) {
      const o = this.at(S.outside);
      if (this.pushing > C.giveUp) this.walker.placeAt(o.x, this.here.y, o.z, this.yawOf([0, -1]));
      this.walker.drive = this.walker.gaze = null;
      this.pushing = this.intruder = 0;
      this.rooms.swingDoor("staff door", false);
      this.rooms.openHatch(); // whatever they did in there, the cafe stays open
      return;
    }
    this.walker.drive = { vx: Math.sin(out) * C.pushSpeed, vz: Math.cos(out) * C.pushSpeed, face: out + Math.PI }; // stumbling backward, facing the barista
    this.walker.gaze = { yaw: Math.atan2(s.x - p.x, s.z - p.z), pitch: -0.12, rate: C.turnRate };
    const d = this.at([u, Math.max(w, S.staff[1]!.w[0]!)]); // they stop at the door
    this.walkTo(s, toGrid(grid, d.x, d.z), C.chaseSpeed, dt, C.armM);
    s.yaw = Math.atan2(p.x - s.x, p.z - s.z);
  }

  /** Walks a person toward plan point `to`, stopping `gap` meters short. */
  private walkTo(s: Person, to: UW, speed: number, dt: number, gap = 0): void {
    const t = this.at(to), dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz), step = Math.min(speed * dt, Math.max(0, d - gap));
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

  /** While the menu is open no key reaches the game: digits pick an item, E or Esc closes. Browser shortcuts still work. */
  private readonly onKey = (e: KeyboardEvent): void => {
    if (this.order.phase !== "menu") return;
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.code === KEY || e.code === "Escape") { e.preventDefault(); this.act({ kind: "cancel" }); return; }
    const item = this.here.items.findIndex((_, i) => e.code === `Digit${menuKey(i)}`);
    if (item < 0) return; // Tab and Enter still move around the menu
    e.preventDefault();
    this.act({ kind: "pick", drink: this.here.items[item]! });
  };

  private spawn(): void {
    const { y: Y, spots: S, seed } = this.here;
    const add = (spot: UW, yaw: number, own: number, cup: number, bag = 0): void => {
      const rng = mulberry32(own), avatar = new Avatar(this.scene, { ...randomLook(rng), ...faceVariety(own), cup, ...(bag ? {} : { bag: 0 }) });
      const { x, z } = this.at(spot);
      avatar.place(x, Y, z, yaw);
      avatar.setVisible(true);
      this.people.push({ avatar, x, z, yaw, rest: yaw, speed: 0, phase: 0, offset: rng() * 20 });
    };
    add(S.till.at, this.yawOf(S.till.face), seed, 0); // takes the order, makes it and sets it on the counter
    add(S.window.at, this.yawOf(S.window.face), seed + 1, 0);
    S.line.forEach((spot, i) => { const s = this.at(spot), ahead = i ? this.at(S.line[i - 1]!) : this.at(S.orderAt); add(spot, Math.atan2(ahead.x - s.x, ahead.z - s.z), seed + 9 + i, 0, 1); });
  }

  private pose(dt: number, p: { x: number; z: number }): void {
    const maker = this.people[0]!, { y: Y, spots: S } = this.here;
    if (this.order.phase === "making") {
      const { k, walking } = makerBlend(this.order.t, C.makeSec, C.walkSec), out = this.order.t < C.makeSec / 2;
      const a = this.at(out ? S.till.at : S.serveAt), b = this.at(S.machine.at); // out from the till, back to set it down at the pickup end
      maker.x = a.x + (b.x - a.x) * k;
      maker.z = a.z + (b.z - a.z) * k;
      maker.speed = walking ? C.walkSpeed : 0;
      maker.rest = walking ? Math.atan2((b.x - a.x) * (out ? 1 : -1), (b.z - a.z) * (out ? 1 : -1)) : this.yawOf(S.machine.face);
    } else { this.walkTo(maker, S.till.at, C.walkSpeed, dt); maker.rest = this.yawOf(S.till.face); }
    this.people.forEach((s, i) => {
      const watch = i < 2 && s.speed === 0 && this.order.phase !== "making" && Math.hypot(p.x - s.x, p.z - s.z) < C.lookM;
      if (i !== 1 || !s.speed && !this.pushing) s.yaw = smoothYaw(s.yaw, watch ? Math.atan2(p.x - s.x, p.z - s.z) : s.rest, dt * C.turnRate);
      s.phase = advancePhase(s.phase, s.speed, dt, strideLen(s.speed));
      s.avatar.place(s.x, Y, s.z, s.yaw);
      const t = this.time + s.offset;
      const pose = avatarPose({ mode: "walk", speed: s.speed, grounded: true, vy: 0, slide: false, ride: null, phase: s.phase, time: t, climbT: 0, idleT: t,
        stride: strideLen(s.speed), scale: s.avatar.root.scaling.y });
      s.avatar.apply(i === 1 && this.pushing ? { ...pose, armL: 1.35, armR: 1.35, elbowL: 0.2, elbowR: 0.2, lean: pose.lean + 0.15 } : pose, dt);
    });
  }

  private headAt(i: number, out: Head): boolean {
    const s = this.people[i];
    if (!s) return false;
    out.x = s.x; out.y = this.here.y + CONFIG.crowd.barks.head * s.avatar.root.scaling.y; out.z = s.z;
    return true;
  }

  private leave(): void {
    if (!this.people.length && this.order === NO_ORDER) return;
    for (const s of this.people) s.avatar.dispose();
    this.people = [];
    this.order = NO_ORDER; // walking out abandons the order
    this.showMenu(false);
    this.serve(-1);
    this.pending = [];
    this.intruder = 0;
    if (this.pushing) { this.pushing = 0; this.walker.drive = this.walker.gaze = null; }
    this.prompt("");
  }

  dispose(): void {
    this.leave();
    window.removeEventListener("keydown", this.onKey, true);
    this.barks.dispose();
    for (const m of this.menus.values()) m.dispose();
  }
}
