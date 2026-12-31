// Professor NPCs spawned within render distance of the player.
// Each professor anchors to their department's home building, strolls nearby sidewalks (and occasionally
// visits secondary department buildings), sits on nearby outdoor patio tables and benches, goes inside
// their building (and appears inside when the building has a walkable interior), and displays a floating
// name + department tag overhead.
import type { DynamicTexture, Mesh, Scene } from "@babylonjs/core";
import { PROFESSOR_ROSTER, type ProfessorEntry } from "../../shared/professorRoster";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import {
  chooseLocalNodes, footprintCenter, nearestBuildingSeats, pickActivity,
  pickInitialState, pickSpacedNode, pickSpacedSeat, professorLook, randRange,
  selectVisible, shuffleIndices, stepAlongRoute, type ProfState,
} from "../npc/professorMath";
import { ViewCone } from "../npc/viewCone";
import type { ActorRef } from "../player/actorCue";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, smoothYaw, strideLen, type AvatarState } from "../player/avatarAnim";
import { knockAt, launch, ragdollPose, restFor } from "../player/knock";
import { mulberry32 } from "../props/ambientMath";
import { sameSeat, type FurnitureSeat } from "../props/furnitureSeats";
import { shortestPath, type Graph, type Pt } from "../props/sidewalkGraph";
import { distToFootprint } from "./landmarks";
import { disposeTag, makeSubtitledNameTag, placeTag } from "./nameTag";

const K = CONFIG.professors;
const SIM_RANGE = K.spawnRange * K.simRangeMul;

export interface ProfBuilding {
  readonly id?: string;
  readonly name?: string;
  readonly footprint: readonly Pt[];
}

interface BuildingAnchor {
  readonly id: string;
  readonly cx: number;
  readonly cz: number;
  readonly homeNode: number;
  readonly radius: number;
  readonly localNodes: readonly number[];
  readonly footprint: readonly Pt[];
}

interface ProfSim {
  readonly entry: ProfessorEntry;
  readonly rng: () => number;
  readonly idx: number;
  state: ProfState;
  timer: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  offset: number;
  route: readonly Pt[];
  routeProgress: number;
  currentNode: number;
  targetX: number;
  targetZ: number;
  targetBuildingId: string;
  seat: FurnitureSeat | null;
  indoorSeat: FurnitureSeat | null;
  nextState: ProfState;
  initialized: boolean;
  ko: number;
  rest: number;
  move: number;
  vx: number;
  vz: number;
  startledUntil: number;
  /** Who they turn to while a scene holds them. */
  facing: { x: number; z: number } | null;
}

interface ProfVisual {
  readonly avatar: Avatar;
  tag: Mesh | null; // made a frame after the avatar, so the two uploads never share a frame
}

export class Professors implements System {
  private readonly sims: ProfSim[];
  private readonly buildingOrder = new Map<string, readonly number[]>();
  private readonly relevantBuildings = new Set<string>();
  private wantedVisuals = new Set<number>();
  private seatSource?: readonly FurnitureSeat[];
  private readonly seatsByBuilding = new Map<string, FurnitureSeat[]>();
  private readonly visuals = new Map<number, ProfVisual>();
  private readonly anchors = new Map<string, BuildingAnchor>();
  private readonly altCache = new Map<string, readonly BuildingAnchor[]>();
  private readonly activeSims = new Set<number>();
  private lastBuildingCount = -1;
  private time = 0;
  private refreshLeft = 0;
  private lastInterior: string | null = null;

  /** Moves the spot it is drawn at out of a wall its walk clips. Set from main. */
  aside: (who: object, x: number, z: number, dt: number) => { x: number; z: number } = (_who, x, z) => ({ x, z });

  constructor(
    private readonly scene: Scene,
    private readonly heightAt: (x: number, z: number) => number,
    private readonly player: () => { x: number; y: number; z: number },
    private readonly graph: Graph,
    private readonly buildings: () => readonly ProfBuilding[],
    private readonly outdoorSeats: () => readonly FurnitureSeat[],
    private readonly currentBuilding: () => string | null,
    private readonly interiorSeats: () => readonly FurnitureSeat[],
    private readonly indoorSeatTaken: (x: number, y: number, z: number) => boolean,
    private readonly outdoorSeatTaken: (x: number, y: number, z: number) => boolean = () => false,
    sessionSeed: number = Math.floor(Math.random() * 0xffffffff),
  ) {
    this.sims = PROFESSOR_ROSTER.map((entry, idx) => {
      const rng = mulberry32((entry.id * 1597334677 + idx * 3812015801) >>> 0);
      return {
        entry,
        rng,
        idx,
        state: "idle",
        timer: 2 + rng() * 14,
        x: 0,
        z: 0,
        yaw: rng() * Math.PI * 2,
        speed: 0,
        phase: rng() * 6,
        offset: rng() * 20,
        route: [],
        routeProgress: 0,
        currentNode: -1,
        targetX: 0,
        targetZ: 0,
        targetBuildingId: entry.buildingId,
        seat: null,
        indoorSeat: null,
        nextState: "idle",
        initialized: false,
        ko: -1,
        rest: 0,
        move: 0,
        vx: 0,
        vz: 0,
        startledUntil: -Infinity,
        facing: null,
      };
    });
    // Shuffle each building's roster once per session so every professor can spawn randomly.
    const groups = new Map<string, number[]>();
    for (const sim of this.sims) {
      this.relevantBuildings.add(sim.entry.buildingId);
      for (const altId of sim.entry.altBuildingIds ?? []) this.relevantBuildings.add(altId);
      const list = groups.get(sim.entry.buildingId) ?? [];
      list.push(sim.idx);
      groups.set(sim.entry.buildingId, list);
    }
    const orderRng = mulberry32(sessionSeed >>> 0);
    for (const [buildingId, list] of groups) {
      const perm = shuffleIndices(list.length, orderRng);
      this.buildingOrder.set(buildingId, perm.map((i) => list[i]!));
    }
  }

  /** Number of professor avatars currently spawned and rendered. */
  get activeCount(): number { return this.visuals.size; }

  /** Total professors in the campus roster. */
  get rosterCount(): number { return this.sims.length; }

  /** True when a spawned professor occupies the seat at (x, y, z). */
  occupies(x: number, y: number, z: number): boolean {
    for (const idx of this.visuals.keys()) {
      const s = this.sims[idx]!;
      const seat = this.currentBuilding() ? s.indoorSeat : s.seat;
      if (seat && sameSeat(seat, { x, y, z })) return true;
    }
    return false;
  }

  private seatOf(sim: ProfSim): FurnitureSeat | null {
    return this.currentBuilding() ? sim.indoorSeat : (sim.state === "sit" ? sim.seat : null);
  }

  private profY(sim: ProfSim): number {
    return this.seatOf(sim)?.y ?? this.heightAt(sim.x, sim.z);
  }

  private nearest(
    x: number,
    z: number,
    allow: (dx: number, dz: number, d: number, sim: ProfSim) => boolean,
    reach: number = CONFIG.avatar.punch.reach,
  ): ProfSim | null {
    let best: ProfSim | null = null, near = reach;
    for (const idx of this.visuals.keys()) {
      const sim = this.sims[idx]!;
      if (sim.ko >= 0) continue;
      const at = this.seatOf(sim) ?? sim; // indoors they are drawn on a chair, not where they left the path
      const dx = at.x - x, dz = at.z - z, d = Math.hypot(dx, dz);
      if (d < near && allow(dx, dz, d, sim)) { best = sim; near = d; }
    }
    return best;
  }

  /** Nearest standing professor in punch reach of feet at (x, y, z), if any. */
  inReach(x: number, y: number, z: number): { x: number; y: number; z: number } | null {
    const sim = this.nearest(x, z, (_dx, _dz, _d, s) => Math.abs(this.profY(s) - y) < CONFIG.colliders.personH);
    if (!sim) return null;
    const at = this.seatOf(sim) ?? sim;
    return { x: at.x, y: this.profY(sim), z: at.z };
  }

  /** Bops the nearest visible professor in front of a punch from (x, z) facing yaw. */
  punch(x: number, y: number, z: number, yaw: number, move: number): boolean {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const sim = this.nearest(x, z, (dx, dz, d, s) => dx * sin + dz * cos >= d * CONFIG.avatar.punch.coneCos
      && Math.abs(this.profY(s) - y) < CONFIG.colliders.personH);
    if (!sim) return false;
    this.fall(sim, move, yaw, 1);
    return true;
  }

  /** A rider's swing can hit a visible professor on that side at the same level. */
  mountedHit(x: number, y: number, z: number, yaw: number, move: number): boolean {
    const M = CONFIG.avatar.mountedStrike;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const sim = this.nearest(x, z, (dx, dz, d, s) => dx * sin + dz * cos >= d * M.coneCos
      && Math.abs(this.profY(s) - y) < M.floorTolerance, M.reach);
    if (!sim) return false;
    this.fall(sim, move, yaw, 1);
    return true;
  }

  /** A car at (x, z) travelling toward yaw sends visible professors at its nose flying. */
  ram(x: number, z: number, yaw: number, speed: number): number {
    if (this.currentBuilding() !== null) return 0;
    const R = CONFIG.avatar.ram, power = Math.min(1, Math.max(R.minPower, speed / R.fullSpeed));
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    let hits = 0;
    for (const idx of this.visuals.keys()) {
      const sim = this.sims[idx]!;
      const dx = sim.x - x, dz = sim.z - z;
      if (sim.ko >= 0 || Math.hypot(dx, dz) > R.reach || dx * sin + dz * cos < 0) continue;
      this.fall(sim, R.launch, yaw, power);
      hits++;
    }
    return hits;
  }

  /** A squirrel ankle bite makes a visible professor hop in surprise. */
  bite(x: number, y: number, z: number): boolean {
    const q = CONFIG.squirrelActions;
    const sim = this.nearest(x, z, (_dx, _dz, d, s) => d <= q.biteReach
      && Math.abs(this.profY(s) - y) <= q.heightTolerance);
    if (!sim) return false;
    sim.startledUntil = this.time + q.startleSec;
    return true;
  }

  /** Meteor impact knocks back visible outdoor professors inside radius. */
  meteorBlast(x: number, y: number, z: number, radius: number): void {
    if (this.currentBuilding() !== null) return;
    for (const idx of this.visuals.keys()) {
      const sim = this.sims[idx]!;
      if (sim.ko >= 0) continue;
      const py = this.profY(sim);
      const distance = Math.hypot(sim.x - x, py - y, sim.z - z);
      if (distance > radius) continue;
      this.fall(sim, CONFIG.avatar.ram.launch, Math.atan2(sim.x - x, sim.z - z), CONFIG.meteor.npcPower * (1 - distance / (2 * radius)));
    }
  }

  private fall(sim: ProfSim, move: number, yaw: number, power: number): void {
    const v = launch(move, yaw);
    sim.ko = 0;
    sim.rest = restFor(0.5);
    sim.move = move;
    sim.vx = v.x * power;
    sim.vz = v.z * power;
    sim.speed = 0;
    sim.route = [];
    sim.yaw = yaw + Math.PI; // face the hit so the tumble falls away
    if (this.currentBuilding() === null) {
      sim.seat = null;
      sim.state = "idle";
      sim.timer = 1;
    }
  }

  private ensureAnchors(): void {
    const list = this.buildings();
    if (list.length === this.lastBuildingCount && this.anchors.size > 0) return;
    this.lastBuildingCount = list.length;
    const g = this.graph;
    for (const b of list) {
      if (!b.id || !this.relevantBuildings.has(b.id) || this.anchors.has(b.id) || b.footprint.length < 3) continue;
      const center = footprintCenter(b.footprint);
      let radius = 0;
      for (const [fx, fz] of b.footprint) {
        const d = Math.hypot(fx - center.x, fz - center.z);
        if (d > radius) radius = d;
      }
      const nodeLimit = radius + K.nodeMax;
      const localLimit = radius + K.homeWanderRadius;
      let best = -1, bd: number = K.nodeMax;
      for (let i = 0; i < g.xs.length; i++) {
        if (Math.hypot(g.xs[i]! - center.x, g.zs[i]! - center.z) > nodeLimit) continue;
        const d = distToFootprint(g.xs[i]!, g.zs[i]!, b.footprint);
        if (d < bd) { bd = d; best = i; }
      }
      if (best < 0) continue;
      const localNodes = chooseLocalNodes(g, center.x, center.z, K.homeWanderRadius, (x, z) => {
        if (Math.hypot(x - center.x, z - center.z) > localLimit) return Infinity;
        return distToFootprint(x, z, b.footprint);
      });
      this.anchors.set(b.id, {
        id: b.id,
        cx: center.x,
        cz: center.z,
        homeNode: best,
        radius,
        localNodes: localNodes.length ? localNodes : [best],
        footprint: b.footprint,
      });
      this.altCache.clear();
    }
  }

  private occupiedOutdoor(selfIdx: number): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = [];
    for (const idx of this.activeSims) {
      if (idx === selfIdx) continue;
      const s = this.sims[idx]!;
      if (!s.initialized || s.state === "inside") continue;
      out.push({ x: s.x, z: s.z });
      // Also reserve each walking professor's destination so two don't converge on the exact same node.
      if (s.state === "walk") out.push({ x: s.targetX, z: s.targetZ });
    }
    return out;
  }

  private initSim(sim: ProfSim): boolean {
    const home = this.anchors.get(sim.entry.buildingId);
    if (!home) return false;
    sim.initialized = true;
    const occupied = this.occupiedOutdoor(sim.idx);
    const startNode = pickSpacedNode(this.graph, home.localNodes, occupied, K.minSpacingM, sim.rng);
    const chosenNode = startNode >= 0 ? startNode : home.homeNode;
    sim.currentNode = chosenNode;
    sim.x = this.graph.xs[chosenNode]!;
    sim.z = this.graph.zs[chosenNode]!;
    sim.targetX = sim.x;
    sim.targetZ = sim.z;
    sim.yaw = Math.atan2(home.cx - sim.x, home.cz - sim.z);
    // Randomly spawn across inside buildings, outdoor patio seats, walking, and idling.
    const seat = this.findFreeOutdoorSeat(home, sim.idx);
    const start = pickInitialState(sim.rng, seat !== null);
    if (start === "inside") {
      sim.state = "inside";
      sim.targetBuildingId = home.id;
      sim.timer = randRange(sim.rng, K.insideSec);
    } else if (start === "sit" && seat) {
      sim.seat = seat;
      sim.x = seat.x;
      sim.z = seat.z;
      sim.targetX = seat.x;
      sim.targetZ = seat.z;
      sim.yaw = seat.yaw;
      sim.state = "sit";
      sim.timer = randRange(sim.rng, K.sitSec);
    } else if (start === "walk") {
      this.startWalk(sim, home, "idle");
    } else {
      sim.state = "idle";
      sim.timer = randRange(sim.rng, K.standSec);
    }
    return true;
  }

  private altAnchors(entry: ProfessorEntry): readonly BuildingAnchor[] {
    const cached = this.altCache.get(entry.department);
    if (cached) return cached;
    const out: BuildingAnchor[] = [];
    for (const id of entry.altBuildingIds ?? []) {
      const a = this.anchors.get(id);
      if (a) out.push(a);
    }
    this.altCache.set(entry.department, out);
    return out;
  }

  private findFreeOutdoorSeat(home: BuildingAnchor, selfIdx: number): FurnitureSeat | null {
    const seats = this.outdoorSeats();
    if (this.seatSource !== seats) {
      this.seatSource = seats;
      this.seatsByBuilding.clear();
    }
    let candidates = this.seatsByBuilding.get(home.id);
    if (!candidates) {
      candidates = nearestBuildingSeats(seats, home.cx, home.cz, K.seatRadius, (x, z) =>
        Math.hypot(x - home.cx, z - home.cz) > home.radius + K.seatRadius
          ? Infinity : distToFootprint(x, z, home.footprint));
      this.seatsByBuilding.set(home.id, candidates);
    }
    if (!candidates.length) return null;
    const occupied = this.occupiedOutdoor(selfIdx);
    const p = this.player();
    occupied.push({ x: p.x, z: p.z });
    return pickSpacedSeat(
      candidates,
      (s) => {
        if (this.outdoorSeatTaken(s.x, s.y, s.z)) return true;
        for (const idx of this.activeSims) {
          if (idx === selfIdx) continue;
          const other = this.sims[idx]!;
          if (other.seat && sameSeat(other.seat, s)) return true;
        }
        return false;
      },
      occupied,
      K.minSpacingM,
      this.sims[selfIdx]!.rng,
    );
  }

  private routeBetween(fromNode: number, toNode: number, fallbackFrom: Pt, fallbackTo: Pt): Pt[] {
    if (fromNode >= 0 && toNode >= 0 && fromNode !== toNode) {
      const path = shortestPath(this.graph, fromNode, toNode);
      if (path && path.length > 1) return path.map((n): Pt => [this.graph.xs[n]!, this.graph.zs[n]!]);
    }
    return [fallbackFrom, fallbackTo];
  }

  private startWalk(sim: ProfSim, anchor: BuildingAnchor, after: ProfState, seat: FurnitureSeat | null = null): void {
    const spaced = pickSpacedNode(this.graph, anchor.localNodes, this.occupiedOutdoor(sim.idx), K.minSpacingM, sim.rng);
    const targetNode = after === "inside" ? anchor.homeNode : (spaced >= 0 ? spaced : anchor.homeNode);
    const tx = seat ? seat.x : this.graph.xs[targetNode]!;
    const tz = seat ? seat.z : this.graph.zs[targetNode]!;
    const route = this.routeBetween(sim.currentNode, targetNode, [sim.x, sim.z], [tx, tz]);
    if (seat) route.push([seat.x, seat.z]);
    sim.route = route;
    sim.routeProgress = 0;
    sim.currentNode = targetNode;
    sim.targetX = tx;
    sim.targetZ = tz;
    sim.targetBuildingId = anchor.id;
    sim.seat = seat;
    sim.nextState = after;
    sim.state = "walk";
    sim.speed = K.walkSpeed;
  }

  private advanceSim(sim: ProfSim, dt: number): void {
    if (sim.ko >= 0) {
      const flying = knockAt(sim.move, sim.ko, sim.rest).q < 1;
      sim.ko += dt;
      if (flying && this.currentBuilding() === null) {
        sim.x += sim.vx * dt;
        sim.z += sim.vz * dt;
      }
      if (knockAt(sim.move, sim.ko, sim.rest).done) {
        sim.ko = -1;
        if (this.currentBuilding() === null) {
          sim.state = "idle";
          sim.timer = 1;
        }
      }
      return;
    }
    if (!sim.initialized && !this.initSim(sim)) return;
    const home = this.anchors.get(sim.entry.buildingId);
    if (!home) return;

    if (sim.state === "walk") {
      const step = stepAlongRoute(sim.route, sim.routeProgress, K.walkSpeed, dt);
      sim.x = step.x;
      sim.z = step.z;
      sim.yaw = step.yaw;
      sim.routeProgress = step.progress;
      sim.speed = K.walkSpeed;
      sim.phase = advancePhase(sim.phase, sim.speed, dt, strideLen(sim.speed));
      if (!step.done) return;
      sim.speed = 0;
      sim.state = sim.nextState;
      if (sim.state === "sit" && sim.seat) {
        sim.x = sim.seat.x;
        sim.z = sim.seat.z;
        sim.yaw = sim.seat.yaw;
        sim.timer = randRange(sim.rng, K.sitSec);
      } else if (sim.state === "inside") {
        sim.seat = null;
        sim.timer = randRange(sim.rng, K.insideSec);
      } else {
        sim.seat = null;
        sim.timer = randRange(sim.rng, K.standSec);
      }
      return;
    }

    sim.speed = 0;
    sim.timer -= dt;
    if (sim.timer > 0) return;

    // Leave the current seat before choosing the next activity.
    const wasInside = sim.state === "inside";
    sim.seat = null;
    sim.indoorSeat = null;
    if (wasInside) {
      const anchor = this.anchors.get(sim.targetBuildingId) ?? home;
      const exitNode = pickSpacedNode(this.graph, anchor.localNodes, this.occupiedOutdoor(sim.idx), K.minSpacingM, sim.rng);
      const chosen = exitNode >= 0 ? exitNode : anchor.homeNode;
      sim.currentNode = chosen;
      sim.x = this.graph.xs[chosen]!;
      sim.z = this.graph.zs[chosen]!;
      sim.targetX = sim.x;
      sim.targetZ = sim.z;
      sim.yaw = Math.atan2(sim.x - anchor.cx, sim.z - anchor.cz);
    }

    const alts = this.altAnchors(sim.entry);
    const seat = this.findFreeOutdoorSeat(home, sim.idx);
    const act = pickActivity(
      sim.rng,
      { sit: K.sitChance, inside: K.insideChance, alt: K.altTripChance },
      seat !== null,
      alts.length > 0,
    );
    if (act === "sit" && seat) {
      this.startWalk(sim, home, "sit", seat);
    } else if (act === "inside") {
      this.startWalk(sim, home, "inside");
    } else if (act === "walkAlt" && alts.length) {
      const target = alts[Math.floor(sim.rng() * alts.length)]!;
      this.startWalk(sim, target, "idle");
    } else {
      this.startWalk(sim, home, "idle");
    }
  }

  /** For scene cues, by roster id. The professor waits where they are while performing. */
  actor(id: number): ActorRef {
    const idx = this.sims.findIndex((s) => s.entry.id === id), sim = this.sims[idx];
    return { avatar: () => this.visuals.get(idx)?.avatar ?? null, busy: () => (sim?.ko ?? -1) >= 0, seated: () => sim?.state === "sit" || (sim?.state === "inside" && !!sim.indoorSeat) };
  }

  /** The nearest professor someone at (x, y, z) could talk to by roster id, or -1. */
  talkTarget(x: number, y: number, z: number, range: number, view?: { yaw: number; cos: number }, skip = -1): number {
    return this.nearest(x, z, (dx, dz, d, s) => s.entry.id !== skip && Math.abs(this.profY(s) - y) < CONFIG.colliders.personH
      && (!view || dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw) >= view.cos * d), range)?.entry.id ?? -1;
  }

  /** Where professor id's head is. False when they are not drawn. */
  headAt(id: number, out: { x: number; y: number; z: number }): boolean {
    const idx = this.sims.findIndex((s) => s.entry.id === id), v = this.visuals.get(idx);
    if (!v || this.sims[idx]!.ko >= 0) return false;
    const sim = this.sims[idx]!, seat = this.seatOf(sim), at = seat ?? sim;
    out.x = at.x; out.z = at.z;
    out.y = this.profY(sim) + CONFIG.student.height * v.avatar.restScale * (seat ? K.seatedHead : 1);
    return true;
  }

  /** Professor id turns to (x, z) for as long as a scene holds them. One who is sitting only turns their head. */
  faceTo(id: number, x: number, z: number): void {
    const sim = this.sims.find((s) => s.entry.id === id);
    if (sim) sim.facing = { x, z };
  }

  private view = new ViewCone();
  closedRoad?: (x: number, z: number) => boolean;
  /** The most professors drawn at once. */
  maxVisible: number = K.maxVisible;
  /** Nobody comes, outdoors or in. Set before the first update: a tour shows no real names. */
  off = false;

  private createVisual(sim: ProfSim): ProfVisual {
    const avatar = new Avatar(this.scene, professorLook(sim.entry.id));
    avatar.setVisible(true);
    return { avatar, tag: null };
  }

  /** Name plates keep their texture after a professor drops out of range, so walking back repaints and uploads nothing. */
  private tagTextures = new Map<string, DynamicTexture>();
  private makeTag(sim: ProfSim): Mesh {
    return makeSubtitledNameTag(this.scene, `prof_${sim.entry.id}`, sim.entry.displayName, sim.entry.department, K.tagWidth, K.tagFont, K.tagSubFont, this.tagTextures);
  }

  private dropVisual(idx: number): void {
    const v = this.visuals.get(idx);
    if (!v) return;
    v.avatar.dispose();
    if (v.tag) disposeTag(v.tag, true);
    this.visuals.delete(idx);
    this.sims[idx]!.indoorSeat = null;
  }

  private refreshOutdoor(p: { x: number; z: number }): void {
    const candidates: { idx: number; dist: number }[] = [];
    for (const idx of this.activeSims) {
      const sim = this.sims[idx]!;
      if (!sim.initialized || sim.state === "inside") continue;
      const dist = Math.hypot(sim.x - p.x, sim.z - p.z);
      const limit = this.visuals.has(sim.idx) ? K.despawnRange : K.spawnRange;
      if (dist <= limit) candidates.push({ idx: sim.idx, dist });
    }
    const want = new Set(selectVisible(candidates, this.maxVisible));
    this.wantedVisuals = want;
    for (const idx of this.visuals.keys()) if (!want.has(idx)) this.dropVisual(idx);
  }

  private refreshActiveSims(p: { x: number; z: number }, insideBuilding: string | null): void {
    this.activeSims.clear();
    if (this.closedRoad) {
      // Keep existing actors moving. Avoid finding routes for new, invisible actors as the car passes.
      for (const idx of this.visuals.keys()) this.activeSims.add(idx);
      return;
    }
    // Iterate each building's session-shuffled list so every professor can spawn across sessions.
    for (const [buildingId, order] of this.buildingOrder) {
      const anchor = this.anchors.get(buildingId);
      if (!anchor) continue;
      const nearHome = Math.hypot(anchor.cx - p.x, anchor.cz - p.z) <= SIM_RANGE;
      const isCurrent = insideBuilding !== null && buildingId === insideBuilding;
      let taken = 0;
      for (const idx of order) {
        const sim = this.sims[idx]!;
        const visitingCurrent = insideBuilding !== null && sim.state === "inside" && sim.targetBuildingId === insideBuilding;
        if (!nearHome && !isCurrent && !visitingCurrent && !this.visuals.has(idx)) continue;
        if (!visitingCurrent && taken >= K.maxSimPerBuilding && !this.visuals.has(idx)) continue;
        taken++;
        this.activeSims.add(idx);
      }
    }
  }

  private refreshIndoor(buildingId: string, p: { x: number; y: number; z: number }): void {
    const seats = this.interiorSeats();
    const candidates: ProfSim[] = [];
    for (const idx of this.activeSims) {
      const sim = this.sims[idx]!;
      if (!sim.initialized) continue;
      const homeHere = sim.entry.buildingId === buildingId;
      const visitingHere = sim.state === "inside" && sim.targetBuildingId === buildingId;
      if ((homeHere && sim.state === "inside") || visitingHere) candidates.push(sim);
    }
    // Keep up to 4 faculty visible inside a building at once, spaced across real interior chairs.
    const chosen = candidates.slice(0, Math.min(4, seats.length || 0));
    const want = new Set<number>();
    const claimed: FurnitureSeat[] = [];
    const occupied: { x: number; z: number }[] = [{ x: p.x, z: p.z }];
    for (const sim of chosen) {
      let seat = sim.indoorSeat;
      if (!seat || !seats.some((s) => sameSeat(s, seat!))) {
        seat = pickSpacedSeat(
          seats,
          (s) =>
            Math.hypot(s.x - p.x, s.z - p.z) < K.indoorClearM ||
            this.indoorSeatTaken(s.x, s.y, s.z) ||
            claimed.some((c) => sameSeat(c, s)),
          occupied,
          K.minSpacingM,
          sim.rng,
        );
      }
      if (!seat) continue;
      sim.indoorSeat = seat;
      claimed.push(seat);
      occupied.push({ x: seat.x, z: seat.z });
      want.add(sim.idx);
    }
    this.wantedVisuals = want;
    for (const idx of this.visuals.keys()) if (!want.has(idx)) this.dropVisual(idx);
  }

  update(dt: number): void {
    if (this.off) return;
    this.time += dt;
    this.ensureAnchors();
    const p = this.player();
    const insideBuilding = this.currentBuilding();
    if (insideBuilding !== this.lastInterior) {
      this.lastInterior = insideBuilding;
      this.wantedVisuals.clear();
      this.refreshLeft = 0;
      for (const idx of [...this.visuals.keys()]) this.dropVisual(idx);
    }

    if ((this.refreshLeft -= dt) <= 0) {
      this.refreshLeft = K.refreshSec;
      this.refreshActiveSims(p, insideBuilding);
    }
    for (const idx of this.activeSims) if (!this.visuals.get(idx)?.avatar.acting) this.advanceSim(this.sims[idx]!, dt);
    if (this.refreshLeft === K.refreshSec) {
      if (insideBuilding) this.refreshIndoor(insideBuilding, p);
      else this.refreshOutdoor(p);
    }

    // Avatar buffers and name textures are expensive to upload in a single frame: one avatar or one plate a frame.
    let busy = false;
    if (!this.closedRoad) for (const [idx, v] of this.visuals) {
      if (v.tag) continue;
      v.tag = this.makeTag(this.sims[idx]!);
      busy = true;
      break;
    }
    // While racing, keep nearby faculty but defer new avatar and nameplate uploads.
    if (!busy && !this.closedRoad) for (const idx of this.wantedVisuals) {
      if (this.visuals.has(idx)) continue;
      const sim = this.sims[idx]!;
      if (!insideBuilding && (sim.state === "inside" || Math.hypot(sim.x - p.x, sim.z - p.z) > K.spawnRange)) continue;
      this.visuals.set(idx, this.createVisual(sim));
      break;
    }

    this.view.aim(this.scene);
    for (const [idx, v] of this.visuals) {
      const sim = this.sims[idx]!;
      const seen = !!v.avatar.acting || !!insideBuilding || (!this.closedRoad?.(sim.x, sim.z) && this.view.sees(sim.x, this.heightAt(sim.x, sim.z), sim.z));
      v.avatar.setVisible(seen);
      if (!seen) { v.tag?.setEnabled(false); continue; }
      const seat = this.seatOf(sim);
      if (!v.avatar.acting) sim.facing = null;
      else if (!seat && sim.facing) sim.yaw = smoothYaw(sim.yaw, Math.atan2(sim.facing.x - sim.x, sim.facing.z - sim.z), dt);
      const remaining = sim.startledUntil - this.time;
      const hop = remaining > 0 ? CONFIG.squirrelActions.startleHeight * Math.sin(Math.PI * remaining / CONFIG.squirrelActions.startleSec) : 0;
      if (sim.ko >= 0) {
        const y = seat ? seat.y : this.heightAt(sim.x, sim.z);
        const ky = knockAt(sim.move, sim.ko, sim.rest).y;
        v.avatar.apply(ragdollPose(sim.move, sim.ko, sim.rest), dt);
        v.avatar.place(sim.x, y + ky, sim.z, sim.yaw);
        if (v.tag) placeTag(this.scene, v.tag, sim.x, y + ky + CONFIG.student.height * v.avatar.restScale + K.tagLift, sim.z, false, K.tagFadeStart, K.tagFadeEnd);
      } else if (seat) {
        const state: AvatarState = {
          mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null,
          phase: 0, time: this.time + sim.offset, climbT: 0,
          seat: "chair", seatHeight: seat.height, stride: strideLen(0),
          scale: v.avatar.restScale, idleT: this.time + sim.offset,
        };
        v.avatar.apply(avatarPose(state), dt);
        v.avatar.place(seat.x, seat.y + hop, seat.z, seat.yaw);
        if (v.tag) placeTag(this.scene, v.tag, seat.x, seat.y + hop + CONFIG.student.height * v.avatar.restScale * K.seatedHead + K.tagLift, seat.z, false, K.tagFadeStart, K.tagFadeEnd);
      } else {
        const at = insideBuilding ? sim : this.aside(sim, sim.x, sim.z, dt), y = this.heightAt(at.x, at.z);
        v.avatar.apply(
          avatarPose({
            mode: "walk", speed: v.avatar.acting ? 0 : sim.speed, grounded: true, vy: 0, slide: false, ride: null,
            phase: sim.phase, time: this.time + sim.offset, climbT: 0,
            stride: strideLen(sim.speed), scale: v.avatar.restScale, idleT: this.time + sim.offset,
          }),
          sim.speed > 0.1 ? 0 : dt,
        );
        v.avatar.place(at.x, y + hop, at.z, sim.yaw);
        if (v.tag) placeTag(this.scene, v.tag, at.x, y + hop + CONFIG.student.height * v.avatar.restScale + K.tagLift, at.z, false, K.tagFadeStart, K.tagFadeEnd);
      }
    }
  }

  dispose(): void {
    for (const idx of [...this.visuals.keys()]) this.dropVisual(idx);
    this.tagTextures.forEach((t) => t.dispose());
    this.tagTextures.clear();
  }
}
