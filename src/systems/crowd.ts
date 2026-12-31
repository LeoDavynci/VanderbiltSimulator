import { broadwayLook } from "../player/broadwayLook";
import { downtown, onAsphalt, toStreet } from "../../shared/broadway/frame";
import { inWarrenCourt } from "../../shared/warrenCourtFit";
import { toGrid } from "../../shared/grid";
import { onKsigSteps } from "../../shared/offcampus/kappa-sigma";
import { onPhotoLawn } from "../../shared/offcampus/photoLawns";
import { benchSeats, type FurnitureSeat } from "../props/furnitureSeats";
import type { Circle, Colliders } from "../props/colliders";
import type { Scene, TransformNode } from "@babylonjs/core";
import type { ActorRef } from "../player/actorCue";
import { Avatar } from "../player/avatar";
import { levelAt, PeopleRenderer } from "./peopleRenderer";
import type { Level } from "../player/bodyLod";
import { heightScale, randomLook, type Look } from "../player/character";
import { knockAt, launch, ragdollPose, restFor } from "../player/knock";
import { CONFIG } from "../core/config";
import { speechBeats } from "./voiceMath";
import type { System } from "../core/game";
import { advancePhase, avatarPose, gaitStyle,  smoothYaw, strideLen, type AvatarPose, type GaitStyle, type HandsKind } from "../player/avatarAnim";
import type { RideKind, RideModel } from "../player/rideFit";
import { sidestepTarget } from "../props/crowdMath";
import { glanceToward, planReactions, type Listener, type Planned, type Stimulus, type StimulusKind } from "../npc/attentionMath";
import type { BarkKind } from "../npc/barkLines";
import { gazePitch, pickGaze } from "../npc/gazeMath";
import { facingScale, hurryMul, paceDrift } from "../npc/motionMath";
import { SpatialGrid } from "../npc/grid";
import { ViewCone } from "../npc/viewCone";
import { approach, fleeYaw, isBump } from "../npc/dodgeMath";
import { berthPush, grudgeRadius } from "../npc/memoryMath";
import { circleSpot, crewPace, crewSize, drawOdds, formation, hasSplit, holdOdds, holdSec, noticeOdds, speakerOf } from "../npc/socialMath";
import { areFriends, bondKey, hauntAt, readSocial, type SocialSave } from "../npc/regulars";
import type { Role, StageSpot } from "../props/campusEvents";
import { findChatPairsGrid, keepRightPush, separationPushGrid } from "../npc/flowMath";
import { advance, lanePose, type RoadNet, type Spot } from "../props/roadMath";
import { mulberry32 } from "../props/ambientMath";
import { barPhase, barRush, dayPhase, goalWeights, pickWeighted, type Phase } from "../props/campusSchedule";
import { houseWomen, placeKinds, stripKinds, type PlaceKind } from "../props/campusPlaces";
import { onGameLawn } from "../props/lawnVenues";
import { onCommonsPaving } from "../props/commonsClear";
import { onShopLot } from "../props/shopLot";
import { distToLine, flight, huddleSlots, inPoly, lawnScene, polyArea, polyCenter, seatsAlong, type LawnScene, type Pt as Pt2, type Seat, type SpotKind } from "../props/crowdScenes";
import { buildCrowdProps, RidePool, type Prop } from "./crowdProps";
import { rand01 } from "../props/streetProps";
import { buildGraph, nearestNode, nodesWithin, shortestPath, type Graph } from "../props/sidewalkGraph";
import type { BuildingEntrance } from "../world/buildingEntrances";
import { openingOf } from "../world/doorLeaves";
import { isHyper } from "../world/hyperMaterial";
import { configuredHoles, nearHoleBox } from "../world/terrainHoles";

const HOLES = configuredHoles(); // no walkside bench beside a sunken areaway

const K = CONFIG.crowd, NEAR = CONFIG.hyper.people.crowd;
const ATT = K.attention;
const SO = K.social;
const REG = K.regulars;
const UP = -3; // a lookWho: straight ahead and up at the sky
const MAX_GRADE = Math.tan(CONFIG.student.slopeLimitDeg * Math.PI / 180);
type HeightAt = (x: number, z: number) => number;
const FAR = -1000;
const RESIDENT = -2; // an Act key: someone already sitting in a seat, there before the player came, not counted in the crowd share // dead slots park below the world at zero scale

/** Whether student i would shelter from rain under an umbrella (the rest cover their heads with a hand or get wet). Only these students are built with one. */
const hasUmbrella = (i: number): boolean => rand01(K.seed + 3, i) < K.rain.cover && rand01(K.seed + 9, i) < K.rain.umbrella;

/** A driver's car: where the door is (null once it is taken or gone), and getting back in. */
export interface Home { door: () => { x: number; z: number } | null; enter: () => void }

/** Where a walker is headed: the point outside a door, and the building it belongs to. */
interface Dest { x: number; z: number; building: string; seat: number; act: Act | null; back?: boolean; door?: Door } // seat: bench index to sit on at the end, -1 to go inside; door: the one to go in at
type ActKind = SpotKind | "talk" | "bench" | "protest" | "event";
/** Picnics and lawn chairs are set up on arrival and packed away before leaving; everything else is just "on". */
type Stage = "setup" | "on" | "pack";
/** People doing something together: a talk circle, or a game on a lawn (with the ball or disc in the air between slots from and to). */
interface Group { born: number; t0: number; a0: number; until: number; byes: number; tour?: boolean; kind: ActKind; n: number; cx: number; cz: number; ev: Flight; members: number[]; spread: number }
/** One throw or hit: who has it (from), who gets it (to), when it leaves and how long it flies, where it leaves from and lands, and whether the catcher jumps. */
interface Flight { from: number; to: number; t0: number; dur: number; rx: number; rz: number; cx: number; cz: number; jump: boolean }
/** Standing, sitting or playing in place until `until`. key is the lawn spot held (lawn index * 1000 + spot), -1 otherwise; seat is the bench held. */
interface Act { kind: ActKind; until: number; yaw: number; slot: number; g: Group | null; key: number; seat: number; stage: Stage; at?: { x: number; z: number }; role?: Role; event?: string } // at: where they are making their way to; role and event: their part in something going on
/** Friends walking together, the leader first. Only the leader finds the way; the rest keep their place beside them. id marks them as company, t0 is when they started talking. */
interface Crew { id: number; members: number[]; t0: number; inStep: boolean }
interface LawnRT { poly: readonly Pt2[]; cx: number; cz: number; games: readonly ("volley" | "throw")[]; sc: LawnScene | null; groups: Group[]; owner: number[] }

const ALONE = { crew: null, file: 0, probe: 0, pull: 0, gap: K.chat.gap, met: false, salute: null, byes: 0, away: 0, oops: 0, gest: null, gestT: 0, gossip: false, skySeen: 0, sky: 0, holdTill: 0, hurry: 0, dog: false, way: null };

/** A door students come out of and go into, with the spot just outside it (x, z). at: the middle of the part that opens, on its sill in the wall, width across. */
export interface Door { x: number; z: number; nx: number; nz: number; building: string; name: string; kinds: { kind: PlaceKind; weight: number }[]; at: { x: number; y: number; z: number }; width: number; entrance: BuildingEntrance }
/** Someone on their way through a door, out of it or into it: seconds until they start, and how far to their right of the middle they keep. */
interface Way { door: Door; out: boolean; wait: number; lane: number }
/** A door in use: open until `until`, and when the next person may start through it. */
export interface Doorway { door: Door; until: number; free: number }

/** A reaction waiting out its delay: what happened, where, and what the person will do about it. */
interface Pending extends Planned { x: number; z: number; kind: StimulusKind }

interface Student {
  way: Way | null; crew: Crew | null; file: number; probe: number; pull: number; // file: seconds left single file, probe: until the next look at how wide the way is, pull: the pace that keeps their place
  gap: number; met: boolean; salute: "hug" | "bump" | null; byes: number; away: number; oops: number; // a chat: how close they stand, whether they have reached each other, the greeting, goodbyes to come, seconds left walking off, and until they notice the wave was not for them
  gest: HandsKind | null; gestT: number; gossip: boolean; skySeen: number; sky: number; holdTill: number; hurry: number; dog: boolean; // skySeen: which crowd staring up they have already made up their mind about, sky: when they stop looking, holdTill: 0 not at a door yet
  phone: 0 | 1 | 2 | 3; phoneT: number; watch: number; watchX: number; watchZ: number; wave: number; glance: number;
  react: Pending | null; lookT: number; lookX: number; lookZ: number; // a reaction waiting out its delay, and where the head is turned for lookT seconds
  flee: number; diving: boolean; dodge: number; dodgeYaw: number; scare: number; lane: number; gazeNod: number; grudge: number; grudgeSaid: boolean; lookWho: number; gazeIn: number; again: number; againT: number; // who the head follows (-1 the spot above, -2 the player, 0 and up a person), seconds to the next idle glance, a double-take still owed (its length) and the wait before it // phone (1 looking, 2 on a call, 3 stopped to check), seconds left, watching a fight, waving hello, head turn
  post: { act: Act; x: number; z: number } | null; jumpY: number; jumpVy: number; // where they were sitting or playing when knocked down, to go back to; a catcher's leap
  chant: number; // seconds until a protester chants again
  act: Act | null; ride: RideModel | null; rideIdx: number; rolled: number; // what they are doing in place, the bike or scooter under them and how far it has rolled
  inWall: number; // seconds spent where there is no room to stand
  path: number[]; pi: number; dest: Dest | null; origin: string; fade: number; fadeDir: number; stuck: number; // sidewalk nodes to walk, next one, the goal, building left, 0..1 size while appearing or going in, +1 or -1, seconds blocked
  home: Home | null; homing: boolean; // a carjacked driver, and whether they are on the way back
  live: boolean; heading: number; roam: number; speed: number; run: number; pace: number; yaw: number; phase: number;
  x: number; z: number; offX: number; offZ: number; scale: number;
  spot: Spot | null; chat: number; partner: number; cool: number; moving: number; // chat seconds left, partner index, cooldown, gait speed
  cur: number; acc: number; yawRate: number; idle: number; wait: boolean; chatT: number; ko: number; move: number; vx: number; vz: number; chase: number; swing: number; grab: number; door: number; rest: number; // rest: seconds this knockdown stays on the ground. ko: seconds into a knockdown, -1 on their feet; chase: seconds left getting even
   style: GaitStyle; // eased pace and its change, turn rate, seconds stopped, held at a curb, seconds chatting
}

// Up to K.count students roaming outdoor terrain near the player, drawn with the player's body: each a random look, one draw call per piece shape worn.
// Beyond recycleRange they respawn near the player.
// shortcut: one sidestep per student per frame from a single mover, upgrade to a spatial grid if the count passes a few hundred.
export class Crowd implements System {
  private rng = mulberry32(K.seed);
  private st: Student[];
  private xs: Float32Array;
  private zs: Float32Array;
  private yaws: Float32Array;
  private speeds: Float32Array;
  private grid: SpatialGrid;
  private company: Int32Array; // who is with whom: the same number for a crew or two people talking, 0 alone
  private crewId = 0;
  private reserved = 0; // the first slots are the regulars, who come and go on their own
  private regularAt: number[] = Array.from({ length: REG.count }, () => 0);
  private metAt: number[] = Array.from({ length: REG.count }, () => -Infinity);
  private bondAt = new Map<string, number>();
  private socialT = 0;
  private skyId = 0;
  private skyFrom = -1;
  private stages = new Map<string, number[]>();
  /** 0 is Sunday. */
  weekday: () => number = () => 2;
  /** True while the player stands still and stares up. */
  skyGazing: () => boolean = () => false;
  /** What the regulars remember, kept in the save. */
  social: SocialSave = readSocial(null);
  /** The player ran into regular i for the count-th time. */
  onMet: (i: number, count: number) => void = () => {};
  /** A tour has just gathered here. */
  onTour: (x: number, z: number) => void = () => {};
  private near: number[] = [];
  private push = { x: 0, z: 0 };
  private keep = { x: 0, z: 0 };
  private wary = { x: 0, z: 0 };
  private liveFlags: boolean[];
  private freeFlags: boolean[];
  private readonly campusLooks: Look[];
  private looks: Look[];
  private rig: Avatar;
  private rigNodes: TransformNode[];
  private people: PeopleRenderer;
  /** Students wearing a full body for a scene or a moment with the player, and until when it is kept if nothing is acting it. */
  private hyper = false;
  private promoted = new Map<number, { body: Avatar; until: number }>();
  private scene: Scene;
  private time = 0;
  private starts: Spot[] = [];
  private nearStarts: Spot[] = []; // downtown only: its few sidewalks are a needle in the campus haystack
  private prev: { x: number; z: number } | null = null;
  private vel = { x: 0, z: 0 };
  private graph: Graph | null = null;
  private doorList: Door[] = [];
  /** The doors people are going through right now, for whoever draws them open. */
  readonly doorways = new Map<string, Doorway>();
  private doorTimer = 0;
  private spawnCool = 0;
  private phase: Phase = dayPhase(12);
  private enoughCircles = false; // on a packed night only so many stand around talking
  private packed = 0; // 0..1: how far Lower Broadway is into its night, 0 anywhere else
  private arrived = -Infinity; // when the player last turned up somewhere all at once
  private props: ReturnType<typeof buildCrowdProps>;
  private rides: RidePool;
  private seats: (Seat & { own?: boolean; y?: number })[]; // own: the building draws this seat (a patio chair) on a floor at y, so no bench is drawn for it
  furnitureSeats: FurnitureSeat[] = [];
  playerUsesChair: (x: number, y: number, z: number) => boolean = () => false;

  chairReserved(x: number, y: number, z: number): boolean {
    const F = CONFIG.furniture;
    for (const [l, lawn] of this.lawns.entries()) {
      const k = lawn.sc?.spots.findIndex((spot) => spot.kind === "chair" && Math.hypot(spot.x - x, spot.z - z) < F.occupiedRadius) ?? -1;
      if (k >= 0 && !this.spotFree(l, k) && Math.abs(this.floorAt(x, z) - y) < F.floorTolerance) return true;
    }
    return false;
  }
  private seatOk: (boolean | undefined)[];
  private seatOwner: number[];
  private lawns: LawnRT[];
  private propTimer = 0;
  private writeTick = 0;
  private owed: Float32Array; // seconds each student has not walked yet
  private circles: Circle[]; // each student as the player's collision sees them
  /** Up to this many meters from the camera people wear the nearer shapes. */
  lodNear: number = K.lod.near;
  private view = new ViewCone();
  private cleared: Uint8Array;
  /** How hard it rains, 0..1: the crowd thins, walkers hurry and many cover their heads. */
  rain: () => number = () => 0;
  /** How hard it snows, 0..1: lawn groups pelt each other with snowballs and build snowmen instead of playing volleyball or picnicking. */
  snow: () => number = () => 0;
  /** The real walls and floors around the player, when they are known. */
  footing: { floor(x: number, z: number, y: number): number; blocked(x: number, z: number, y: number): boolean; readonly version: number } | null = null;
  private footed = 0;
  /** Whose Greek house grounds (x, z) is on: true for women, false for men, null for anywhere else. Set from main. */
  houseAt: (x: number, z: number) => boolean | null = () => null;
  private seatWho: (boolean | null | undefined)[] = []; // the same for each seat, looked up once
  private fits(i: number, who: boolean | null): boolean { return who === null || this.looks[i]!.female === who; }
  private seatFits(i: number, k: number): boolean { const q = this.seats[k]!; return this.fits(i, (this.seatWho[k] ??= this.houseAt(q.x, q.z))); }
  /** Share of the crowd to keep, 0..1: other players in a multiplayer room take some of it away. */
  scale = 1;
  /** The same for the night crowd on Lower Broadway, which other players do not thin out: the graphics tier's share alone. */
  nightScale = 1;

  constructor(
    scene: Scene, private heightAt: HeightAt, private player: () => { x: number; z: number },
    private colliders: Colliders, private terrainAt: (x: number, z: number) => boolean,
    private blocked: (x: number, z: number, y: number) => boolean,
    private fittedFloorAt: HeightAt = () => -Infinity,
    private walks: RoadNet | null = null, // sidewalks to follow; without them students roam
    private mayCross: (from: { x: number; z: number }, to: { x: number; z: number }) => boolean = () => true,
    private hour: () => number = () => 12,
    private doors: () => readonly BuildingEntrance[] = () => [],
    lawnPolys: readonly (readonly Pt2[])[] = [],
    private rideBan: { steps: readonly (readonly Pt2[])[]; plazas: readonly (readonly Pt2[])[] } = { steps: [], plazas: [] }, // where bikes and scooters may not go
    blocksBench: (x: number, z: number, yaw?: number) => boolean = () => false,
    poolCount: number = K.count,
  ) {
    const cap = Math.max(1, Math.round(poolCount));
    this.xs = new Float32Array(cap);
    this.zs = new Float32Array(cap);
    this.yaws = new Float32Array(cap);
    this.speeds = new Float32Array(cap);
    this.grid = new SpatialGrid(K.grid.cell, cap);
    this.company = new Int32Array(cap);
    this.liveFlags = new Array<boolean>(cap).fill(false);
    this.freeFlags = new Array<boolean>(cap).fill(false);
    this.cleared = new Uint8Array(cap);
    this.owed = new Float32Array(cap);
    this.circles = Array.from({ length: cap }, () => ({ x: 0, z: 0, r: CONFIG.colliders.personR, y0: 0, h: CONFIG.colliders.personH }));
    if (walks) { this.graph = buildGraph(walks.lines, CONFIG.schedule.bridge); this.reserved = Math.min(REG.count, Math.floor(cap / 4)); }
    this.props = buildCrowdProps(scene);
    this.rides = new RidePool(scene, K.ride.pool);
    this.seats = walks
      ? seatsAlong(walks.lines, K.seats.spacing, K.seats.offset, K.seats.odds, (n) => rand01(K.seed, n))
          .filter(({ x, z, yaw }) => {
            // Keep generated benches clear of the ZTA stair rails and front walk.
            const [u, w] = toGrid(59.5, x, z);
            return !inWarrenCourt(x, z) && !blocksBench(x, z, yaw) && !onCommonsPaving(x, z) && !onShopLot(x, z) && !onKsigSteps(x, z) && !onPhotoLawn(x, z) && !(Math.abs(u + 389.2) < 2.2 && w > 10 && w < 21);
          })
      : [];
    this.seatOk = new Array<boolean | undefined>(this.seats.length).fill(undefined);
    this.seatOwner = new Array<number>(this.seats.length).fill(-1);
    this.lawns = lawnPolys.filter((poly) => polyArea(poly) >= K.lawn.minArea).map((poly) => {
      const c = polyCenter(poly), sport = K.lawn.sports.find((q) => Math.hypot(q.at[0] - c.x, q.at[1] - c.z) < K.lawn.sportAt);
      return { poly, cx: c.x, cz: c.z, games: sport?.games ?? [], sc: null, groups: [], owner: [] };
    });
    walks?.lines.forEach((l, road) => { for (let s = 3; s < l.length; s += 6) this.starts.push({ road, s, dir: 1 }); });
    this.st = Array.from({ length: cap }, () => ({ ...ALONE,
      phone: 0, phoneT: 0, watch: 0, watchX: 0, watchZ: 0, wave: 0, glance: 0, react: null, lookT: 0, lookX: 0, lookZ: 0, flee: 0, diving: false, dodge: 0, dodgeYaw: 0, scare: 0, lane: 0, gazeNod: 0, grudge: 0, grudgeSaid: false, lookWho: -1, gazeIn: 0, again: 0, againT: 0, post: null, jumpY: 0, jumpVy: 0, act: null, ride: null, rideIdx: -1, rolled: 0, inWall: 0, path: [], pi: 0, dest: null, origin: "", fade: 1, fadeDir: 0, stuck: 0,
      home: null, homing: false, live: false, heading: 0, roam: 0, speed: 0, run: 0, pace: 0, yaw: 0, phase: 0, x: 0, z: 0, offX: 0, offZ: 0, scale: 1, chat: 0, partner: -1, cool: 0, moving: 0, spot: null,
      chant: 0, cur: 0, acc: 0, yawRate: 0, idle: 0, wait: false, chatT: 0, ko: -1, move: 0, vx: 0, vz: 0, chase: 0, swing: 0, grab: 0, door: 0, rest: 0, style: gaitStyle(0),
    }));
    this.st.forEach((s, i) => { s.style = gaitStyle(i + 1); });
    const deck = new Map<string, number[]>();
    this.campusLooks = this.looks = Array.from({ length: cap }, () => randomLook(this.rng, deck));
    this.rig = new Avatar(scene, undefined, "crowd"); // one bare rig, posed for each student in turn
    this.rigNodes = this.rig.root.getDescendants(false) as TransformNode[]; // parents come first
    this.scene = scene;
    this.people = new PeopleRenderer(scene, this.looks, hasUmbrella);
    this.hyper = isHyper(scene);
  }

  /** Feeds the live students to the player collision as moving circles. */
  colliderSource = (visit: (c: Circle) => void): void => {
    for (let i = 0; i < this.st.length; i++) {
      const q = this.st[i]!;
      if (!q.live || q.ko >= 0) continue;
      const c = this.circles[i]!;
      c.x = q.x + q.offX; c.z = q.z + q.offZ; // y0 is kept up by update
      visit(c);
    }
  };

  /** Counts for the report and the debug overlay. */
  get stats(): { live: number; triangles: number; drawCalls: number; reacting: number } {
    let triangles = this.people.triangles, drawCalls = this.people.drawCalls;
    for (const { body } of this.promoted.values()) { triangles += body.meshes[0]!.getTotalIndices() / 3; drawCalls++; }
    return { live: this.liveFlags.filter(Boolean).length, reacting: this.st.filter((q) => q.live && (q.lookT > 0 || q.watch > 0 || q.react)).length, triangles, drawCalls };
  }

  /** Gives student i the full articulated body for at least sec seconds (longer while a scene is playing on it), or null when they
   * are not there or every spare body is taken. It is dropped again on its own. */
  promote(i: number, sec: number = K.lod.holdSec): Avatar | null {
    if (!this.st[i]?.live) return null;
    let p = this.promoted.get(i);
    if (!p) {
      if (this.promoted.size >= (this.hyper ? NEAR.bodies : K.lod.fullBodies)) return null;
      this.promoted.set(i, p = { body: new Avatar(this.scene, this.looks[i]!), until: 0 });
      p.until = this.time + sec;
      this.write(this.st[i]!, i); // posed where the student stands now, or it would show at the origin if drawn before the next update
      this.people.flush();
    }
    p.until = Math.max(p.until, this.time + sec);
    return p.body;
  }

  /** Student i for scene cues. They stand still while performing. */
  actor(i: number): ActorRef | null {
    const body = this.promote(i);
    if (!body) return null;
    const q = this.st[i]!;
    return { avatar: () => (this.promoted.get(i)?.body === body ? body : null), busy: () => !q.live || q.ko >= 0 || q.chase > 0,
      seated: () => q.act?.kind === "bench" || q.act?.kind === "chair" || q.act?.kind === "ground" };
  }

  /** The nearest student someone at (x, y, z) could talk to, or -1. */
  talkTarget(x: number, y: number, z: number, range: number, view?: { yaw: number; cos: number }, skip = -1): number {
    return this.nearest(x, z, (dx, dz, d, i) => i !== skip && this.st[i]!.chase <= 0 && Math.abs(this.floorAt(x + dx, z + dz) - y) < CONFIG.colliders.personH
      && (!view || dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw) >= view.cos * d), range);
  }

  /** Student i turns to face (x, z) over the next sec while a scene holds them. One who is sitting or riding only turns their head. */
  faceTo(i: number, x: number, z: number, sec: number): void {
    const s = this.st[i];
    if (s?.live && !s.ride && s.act?.kind !== "bench" && s.act?.kind !== "chair" && s.act?.kind !== "ground") { s.watch = sec; s.watchX = x; s.watchZ = z; }
  }

  /** Student i has just said a line. One who is reacting to the player gets a face to say it with. */
  spoke(i: number, text: string): void {
    const s = this.st[i];
    if (!s || s.lookWho !== -2 || s.lookT <= 0) return;
    const body = this.promote(i);
    if (!body || body.acting) return;
    body.face.express("annoyed", K.lod.moodWeight, K.lod.holdSec);
    body.face.talk(speechBeats(text, i + 100));
  }

  private release(i: number): void {
    const p = this.promoted.get(i);
    if (!p) return;
    p.body.dispose();
    this.promoted.delete(i);
    this.cleared[i] = 0; // back into the shared batches at once
    if (this.st[i]!.live) this.write(this.st[i]!, i);
    else this.people.hide(i);
  }

  private nearest(x: number, z: number, allow: (dx: number, dz: number, d: number, i: number) => boolean, reach: number = CONFIG.avatar.punch.reach): number {
    let best = -1, near = reach;
    this.st.forEach((s, i) => {
      const dx = s.x + s.offX - x, dz = s.z + s.offZ - z, d = Math.hypot(dx, dz);
      if (s.live && s.ko < 0 && d < near && allow(dx, dz, d, i)) { best = i; near = d; }
    });
    return best;
  }

  /** The standing student within reach of feet at (x, y, z), if any (not one far above or below a swinging player). */
  inReach(x: number, y: number, z: number): { x: number; y: number; z: number } | null {
    const i = this.nearest(x, z, (dx, dz) => Math.abs(this.floorAt(x + dx, z + dz) - y) < CONFIG.colliders.personH);
    const s = this.st[i];
    return s ? { x: s.x + s.offX, y: this.feetOf(s), z: s.z + s.offZ } : null;
  }

  private startledUntil = new Map<number, number>();
  private lastStim = new Map<string, number>();
  /** True while the player is doing something worth staring at, like playing a squirrel or flying: people look longer and do a double-take. */
  playerOdd: () => boolean = () => false;
  /** Height of the player's eyes (or, as a squirrel, their back) above sea level, so heads can tip down at a squirrel and up at someone in a tree. -Infinity when unknown. */
  playerEye: () => number = () => -Infinity;

  /** Something happened at (x, z): people nearby look, or stop and watch, and neighbors copy anyone who stopped. skip is someone who is not a bystander (the one who was hit). */
  stimulate(stim: Stimulus, skip = -1): void {
    if (this.time - (this.lastStim.get(stim.kind) ?? -Infinity) < ATT.kinds[stim.kind].cooldown) return;
    this.lastStim.set(stim.kind, this.time);
    const who: Listener[] = [];
    this.st.forEach((q, k) => { if (k !== skip && q.live && q.fade > 0 && !q.act && !q.ride && q.ko < 0 && q.chase <= 0 && q.watch <= 0 && q.lookT <= 0 && !q.react && ((stim.kind !== "clown" && stim.kind !== "bite") || this.rng() < noticeOdds(this.busy(k)))) who.push({ i: k, x: q.x, z: q.z }); });
    for (const p of planReactions(stim, who, ATT, this.rng)) this.st[p.i]!.react = { ...p, x: stim.x, z: stim.z, kind: stim.kind };
  }

  /** What person i is taken up with, which decides how much passes them by. */
  private busy(i: number): "phone" | "music" | "group" | "alone" {
    const s = this.st[i]!;
    return s.phone ? "phone" : s.crew ? "group" : this.looks[i]!.headphones ? "music" : "alone";
  }

  /** The delay is up: turn the head toward the spot, or stop and face it, if they are still free to. */
  private beginReaction(i: number, s: Student, r: Pending): void {
    s.react = null;
    if (!s.live || s.ko >= 0 || s.chase > 0 || s.act || s.ride) return;
    if (r.reaction === "stop") { s.watch = r.sec; s.watchX = r.x; s.watchZ = r.z; s.gossip = r.kind === "bop" || r.kind === "crash" || r.kind === "clown"; }
    s.lookT = r.sec; s.lookX = r.x; s.lookZ = r.z; s.lookWho = -1; s.again = s.againT = 0;
    if (this.rng() < K.barks.odds[r.reaction]) this.onSpeak(i, r.kind);
  }

  /** Person i says something fitting kind. The barks system draws it. */
  onSpeak: (i: number, kind: BarkKind) => void = () => {};
  /** Someone was run over by the player's bike or scooter. */
  onRideHit: (i: number) => void = () => {};

  /** The pose with the head tipped nod radians (positive down). */
  private nodded(p: AvatarPose, nod: number): AvatarPose { if (nod) p.nod += nod; return p; }

  /** Puts person i's head in out and says whether they are on the map. */
  headAt = (i: number, out: { x: number; y: number; z: number }): boolean => {
    const s = this.st[i];
    if (!s?.live) return false;
    const x = s.x + s.offX, z = s.z + s.offZ;
    out.x = x; out.z = z; out.y = this.floorAt(x, z) + K.barks.head * s.scale;
    return true;
  };

  bite(x: number, y: number, z: number): boolean {
    const q = CONFIG.squirrelActions;
    const i = this.nearest(x, z, (dx, dz, d, j) => {
      const s = this.st[j]!;
      return d <= q.biteReach && !s.ride && s.fade > 0 && !s.door &&
        Math.abs(this.floorAt(x + dx, z + dz) - y) <= q.heightTolerance;
    });
    if (i < 0) return false;
    this.startledUntil.set(i, this.time + q.startleSec);
    this.stimulate({ kind: "bite", x, z, strength: 0.5 }, i);
    return true;
  }


  /** A chaser landed their swing, facing yaw. */
  onHitBack: (yaw: number, move: number) => void = () => {};
  /** While the player is on the ground chasers wait for them to get up, and their patience does not run out. */
  playerDown: () => boolean = () => false;
  /** While the player is stepping into a punch, people in reach stand still instead of dodging out of it. */
  playerPunching: () => boolean = () => false;
  closedRoad?: (x: number, z: number) => boolean;
  /** A chaser who reaches the player's car drags them out of it. */
  playerInCar: () => boolean = () => false;
  /** True while the player is on a bike or scooter, so people dive out of their way. */
  playerOnWheels: () => boolean = () => false;
  pullOut: (x: number, z: number) => void = () => {};
  carSpeed: () => number = () => 0;

  /** Bops the nearest student in front of a punch from (x, z) facing yaw. */
  punch(x: number, y: number, z: number, yaw: number, move: number): boolean {
    const best = this.nearest(x, z, (dx, dz, d) => dx * Math.sin(yaw) + dz * Math.cos(yaw) >= d * CONFIG.avatar.punch.coneCos
      && Math.abs(this.floorAt(x + dx, z + dz) - y) < CONFIG.colliders.personH);
    if (best < 0) return false;
    this.knockDown(best, move, yaw, 1);
    return true;
  }

  /** A rider's swing can reach someone on that side and at the same level. */
  mountedHit(x: number, y: number, z: number, yaw: number, move: number): boolean {
    const M = CONFIG.avatar.mountedStrike;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const best = this.nearest(x, z, (dx, dz, d, i) => {
      const student = this.st[i]!;
      return student.fade > 0 && !student.door && dx * sin + dz * cos >= d * M.coneCos
        && Math.abs(this.floorAt(x + dx, z + dz) - y) < M.floorTolerance;
    }, M.reach);
    if (best < 0) return false;
    this.knockDown(best, move, yaw, 1);
    return true;
  }

  /** A car at (x, z) travelling toward yaw sends everyone at its nose flying. Returns how many. */
  ram(x: number, z: number, yaw: number, speed: number): number {
    const R = CONFIG.avatar.ram, power = Math.min(1, Math.max(R.minPower, speed / R.fullSpeed));
    let hits = 0;
    this.st.forEach((s, i) => {
      const dx = s.x + s.offX - x, dz = s.z + s.offZ - z;
      if (!s.live || s.ko >= 0 || Math.hypot(dx, dz) > R.reach || dx * Math.sin(yaw) + dz * Math.cos(yaw) < 0) return;
      this.knockDown(i, R.launch, yaw, power);
      hits++;
    });
    return hits;
  }

  meteorBlast(x: number, y: number, z: number, radius: number): void {
    this.st.forEach((s, i) => {
      if (!s.live || s.ko >= 0) return;
      const px = s.x + s.offX, pz = s.z + s.offZ;
      const distance = Math.hypot(px - x, this.floorAt(px, pz) - y, pz - z);
      if (distance > radius) return;
      this.fall(i, CONFIG.avatar.ram.launch, Math.atan2(px - x, pz - z), CONFIG.meteor.npcPower * (1 - distance / (2 * radius)));
      s.diving = true; // recover without blaming the player
    });
  }

  private knockDown(i: number, move: number, yaw: number, power: number): void {
    const s = this.st[i]!;
    s.grudge = K.memory.sec; s.grudgeSaid = false; // they will remember this
    if (s.partner >= 0) this.endChat(i);
    this.stimulate({ kind: "bop", x: s.x, z: s.z, strength: 1 }, i); // bystanders look, or stop to watch
    this.fall(i, move, yaw, power);
  }

  /** The tumble itself: launched along yaw, then the ground, then up again. */
  private fall(i: number, move: number, yaw: number, power: number): void {
    const s = this.st[i]!, v = launch(move, yaw);
    if (s.way) return; // halfway through a door
    this.leaveCrew(i);
    if (s.partner >= 0) this.endChat(i);
    if (s.act && s.act.kind !== "talk") { s.post = { act: s.act, x: s.x, z: s.z }; s.act = null; s.jumpY = 0; } else this.breakAct(s); // a sitter or player gets up to chase, then goes back
    Object.assign(s, { homing: false, flee: 0, dodge: 0, ko: 0, rest: restFor(s.pace), move, vx: v.x * power, vz: v.z * power, chase: 0, swing: 0, grab: 0, cur: 0, moving: 0, wait: false, yaw: yaw + Math.PI }); // faces the hit, so falls away
  }

  /** Puts a student at (x, z) who is out to get the player: the farthest unbusy one is borrowed. They take a moment to find their feet. */
  recruit(x: number, z: number, home: Home): void {
    const p = this.player(), C = CONFIG.avatar.chase;
    let best = -1, far = -1;
    this.st.forEach((s, i) => {
      const d = s.live ? Math.hypot(s.x - p.x, s.z - p.z) : Infinity;
      if (s.ko < 0 && s.chase <= 0 && d > far) { best = i; far = d; }
    });
    const s = this.st[best];
    if (!s) return;
    if (s.partner >= 0) this.endChat(best);
    this.leaveCrew(best);
    this.breakAct(s);
    if (!s.live) Object.assign(s, { live: true, scale: heightScale(this.looks[best]!), pace: 0.5, speed: (K.speedMin + K.speedMax) / 2, run: (C.speedMin + C.speedMax) / 2 });
    Object.assign(s, { post: null, act: null, ride: null, path: [], pi: 0, dest: null, way: null, fade: 1, fadeDir: 0, stuck: 0, home, homing: false, x, z, offX: 0, offZ: 0, spot: null, cur: 0, ko: -1, swing: 0, grab: 0, door: 0, chase: C.sec, yaw: Math.atan2(p.x - x, p.z - z) });
  }

  /** The nearest NPC on a bike or scooter within range of (x, z), for hijacking. */
  riderNear(x: number, z: number, range: number, y?: number): { i: number; model: RideModel; x: number; z: number; yaw: number } | null {
    let best: { i: number; model: RideModel; x: number; z: number; yaw: number } | null = null, near = range;
    this.st.forEach((s, i) => {
      const sx = s.x + s.offX, sz = s.z + s.offZ, d = Math.hypot(sx - x, sz - z);
      if (!s.live || !s.ride || s.ko >= 0 || d >= near) return;
      if (y !== undefined && Math.abs(this.floorAt(sx, sz) - y) > CONFIG.rides.verticalReach) return;
      near = d; best = { i, model: s.ride, x: sx, z: sz, yaw: s.yaw };
    });
    return best;
  }

  /** The rider is thrown off their ride and comes after whoever took it. */
  unseat(i: number): void {
    const s = this.st[i]!, p = this.player(), C = CONFIG.avatar.chase, x = s.x + s.offX, z = s.z + s.offZ;
    if (s.partner >= 0) this.endChat(i);
    if (s.rideIdx >= 0) this.rides.hide(s.rideIdx);
    Object.assign(s, { post: null, act: null, ride: null, rideIdx: -1, speed: K.speedMin + s.pace * (K.speedMax - K.speedMin), path: [], pi: 0, dest: null, fade: 1, fadeDir: 0, stuck: 0, home: null, homing: false, x, z, offX: 0, offZ: 0, spot: null, cur: 0, swing: 0, grab: 0, door: 0, chase: C.sec, yaw: Math.atan2(p.x - x, p.z - z) });
  }

  /** Brings slot i to life at (x, z). A door means they start behind it and walk out, with a place to be next. */
  private place(i: number, x: number, z: number, spot: Spot | null, door: Door | null, ph: Phase | null): void {
    const student = this.st[i]!;
    if (door) { x = door.at.x - door.nx * SO.door.deep; z = door.at.z - door.nz * SO.door.deep; }
    this.leaveCrew(i);
    this.turn(student);
    const pace = this.rng(), C = CONFIG.avatar.chase; // one number sets how fast they walk, run and get up
    Object.assign(student, ALONE, {
      live: true, home: null, homing: false, pace, speed: K.speedMin + pace * (K.speedMax - K.speedMin), run: C.speedMin + pace * (C.speedMax - C.speedMin), yaw: student.heading, phase: this.rng() * 2 * Math.PI,
      x, z, spot, offX: 0, offZ: 0, cur: 0, idle: 0, wait: false, ko: -1, chase: 0, swing: 0, grab: 0, scale: heightScale(this.looks[i]!) * (1 + (this.rng() * 2 - 1) * K.heightVar), chat: 0, partner: -1, cool: this.rng() * K.chat.cooldownSec,
      phone: 0, phoneT: 0, watch: 0, wave: 0, glance: 0, react: null, lookT: 0, flee: 0, diving: false, dodge: 0, dodgeYaw: 0, scare: 0, lane: -0.4 + this.rng() * 1.4, gazeNod: 0, grudge: 0, grudgeSaid: false, lookWho: -1, gazeIn: K.gaze.every[0] + this.rng() * (K.gaze.every[1] - K.gaze.every[0]), again: 0, againT: 0, post: null, jumpY: 0, jumpVy: 0, act: null, ride: null, rideIdx: -1, rolled: 0, inWall: 0, path: [], pi: 0, dest: null, origin: door?.building ?? "", fade: 1, fadeDir: 0, stuck: 0,
    });
    if (door) { this.enterWay(student, door, true); student.yaw = Math.atan2(door.nx, door.nz); }
    if (ph && this.graph && (!this.packed || this.rng() < CONFIG.broadway.night.goers)) this.assign(i);
    if (door && !student.dest) student.spot = this.strollFrom(door);
  }

  /** The start of a stroll near (x, z), or null when no sidewalk is close. */
  private strollFrom(at: { x: number; z: number }): Spot | null {
    let best: Spot | null = null, near = 20;
    if (this.walks) for (const s of this.nearStarts) { const q = lanePose(this.walks, s), d = Math.hypot(q.x - at.x, q.z - at.z); if (d < near) { near = d; best = s; } }
    return best && { ...best, dir: this.rng() < 0.5 ? 1 : -1 };
  }

  /** Whether people already waiting to come out of this door would keep the next one too long. */
  private jammed(door: Door): boolean {
    const k = `${door.at.x.toFixed(1)},${door.at.z.toFixed(1)}`, D = SO.door;
    return (this.doorways.get(door.width >= D.wide ? `${k}o` : k)?.free ?? 0) > this.time + D.queue;
  }

  /** Sends someone through a door. A busy one lets them through one after another, a wide one both ways at once. */
  private enterWay(s: Student, door: Door, out: boolean): void {
    const D = SO.door, wide = door.width >= D.wide, key = `${door.at.x.toFixed(1)},${door.at.z.toFixed(1)}${wide && out ? "o" : ""}`, was = this.doorways.get(key);
    const from = Math.max(this.time + (out ? D.swing : 0), was?.free ?? 0);
    this.doorways.set(key, { door, until: from + D.open, free: from + D.every });
    Object.assign(s, { x: s.x + s.offX, z: s.z + s.offZ, offX: 0, offZ: 0, phone: 0, phoneT: 0, wait: false, stuck: 0, way: { door, out, wait: from - this.time, lane: wide ? D.lane : 0 } });
  }

  /** Walks someone over the sill, out of the dark behind it or into it. Walls do not stop them here. */
  private crossDoor(s: Student, dt: number): void {
    const { door: d, out, lane } = s.way!, D = SO.door, side = out ? lane : -lane;
    s.moving = 0;
    if ((s.way!.wait -= dt) > 0) { s.cur = 0; s.idle += dt; return; }
    const front = (s.x - d.at.x) * d.nx + (s.z - d.at.z) * d.nz, to = out ? D.step : front > D.square + 0.1 ? D.square : -D.deep; // square up to it first
    const dx = d.at.x + d.nx * to + d.nz * side - s.x, dz = d.at.z + d.nz * to - d.nx * side - s.z, far = Math.hypot(dx, dz);
    s.cur = Math.min(s.speed, D.pace, s.cur + K.accel * dt);
    const go = Math.min(far, s.cur * dt);
    if (far > 1e-3) { s.x += (dx / far) * go; s.z += (dz / far) * go; s.yaw = smoothYaw(s.yaw, Math.atan2(dx, dz), dt); }
    s.moving = s.cur; s.idle = 0; s.phase = advancePhase(s.phase, s.cur, dt, strideLen(s.cur, s.style.stride));
    if (far - go > 0.05 || (!out && to > 0)) return;
    s.way = null;
    if (!out) s.live = false;
    else s.heading = s.yaw;
  }

  /** Picks where student i is going at this hour (class, a meal, home, or a bench) and the sidewalk route there. False means no route: they just stroll. */
  private assign(i: number): boolean {
    const s = this.st[i]!, w = goalWeights(this.hour(), this.weekday()), kinds = ["class", "dine", "home", "hang", "late"] as const;
    const kind = kinds[pickWeighted(kinds.map((k) => w[k]), this.rng())], g = this.graph;
    if (!kind || !g) return false;
    let dest: Dest | null = null;
    if (kind === "hang") {
      const free = this.seats.map((_q, k) => k).filter((k) => this.seatOk[k] && this.seatFree(k) && this.seatFits(i, k) && !this.playerSits(this.seats[k]!) && Math.hypot(this.seats[k]!.x - s.x, this.seats[k]!.z - s.z) < K.seats.hangRange);
      const k = free[Math.floor(this.rng() * free.length)];
      if (k !== undefined) dest = { x: this.seats[k]!.x, z: this.seats[k]!.z, building: "", seat: k, act: null };
    } else {
      const cands = this.doorList.filter((d) => d.building !== s.origin && this.fits(i, houseWomen(d.name)) && d.kinds.some((q) => q.kind === kind));
      const pick = cands[pickWeighted(cands.map((d) => d.kinds.find((q) => q.kind === kind)!.weight / (1 + (this.packed ? (Math.hypot(d.x - s.x, d.z - s.z) / CONFIG.broadway.night.goM) ** 2 : Math.hypot(d.x - s.x, d.z - s.z) / 60))), this.rng())];
      if (pick) dest = { x: pick.x, z: pick.z, building: pick.building, seat: -1, act: null, door: pick };
    }
    if (!dest) return false;
    const a = nearestNode(g, s.x, s.z, 40), b = nearestNode(g, dest.x, dest.z, 40);
    const path = a < 0 || b < 0 ? null : shortestPath(g, a, b);
    if (!path) return false;
    Object.assign(s, { path, pi: 0, dest, spot: null, holdTill: 0 });
    if (dest.seat >= 0) this.seatOwner[dest.seat] = i;
    let len = 0;
    for (let k = 1; k < path.length; k++) len += Math.hypot(g.xs[path[k]!]! - g.xs[path[k - 1]!]!, g.zs[path[k]!]! - g.zs[path[k - 1]!]!);
    if (dest.seat < 0 && this.phase.rush > 0.5 && this.rng() < K.notice.joggers) s.speed = K.notice.jog[0] + this.rng() * (K.notice.jog[1] - K.notice.jog[0]); // late for class
    const R = K.ride;
    if (dest.seat < 0 && len >= R.minRoute && this.rideable(path) && this.rng() < R.chance * (1 + 2 * this.phase.rush)) { // a long way: bike or scooter
      const kindR: RideKind = this.rng() < R.bikeShare ? "bike" : "scooter", r = this.rides.take(kindR, i, (o, k) => !(this.st[o]!.live && this.st[o]!.rideIdx === k && this.st[o]!.ride));
      if (r >= 0) { const [lo, hi] = R[kindR]; Object.assign(s, { ride: this.rides.rides[r]!.model, rideIdx: r, speed: lo + this.rng() * (hi - lo) }); }
    }
    return true;
  }

  /** The lawn spot or bench a student is at, on the way to, or will go back to after a fight. */
  private heldKey(q: Student): number { return (q.act ?? q.post?.act ?? q.dest?.act)?.key ?? -1; }

  /** Bikes and scooters stay on open walks: not on or beside patios and steps, and not over a rise. Checked every 2 m along the route. */
  private rideable(path: readonly number[]): boolean {
    const g = this.graph!, R = K.ride;
    const bad = (x: number, z: number): boolean => this.rideBan.plazas.some((poly) => inPoly(x, z, poly) || distToLine(x, z, poly, true) < R.banNear) || this.rideBan.steps.some((line) => distToLine(x, z, line) < R.banNear);
    for (let k = 1; k < path.length; k++) {
      const ax = g.xs[path[k - 1]!]!, az = g.zs[path[k - 1]!]!, bx = g.xs[path[k]!]!, bz = g.zs[path[k]!]!, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      let prev = this.floorAt(ax, az);
      if (bad(ax, az)) return false;
      for (let j = 1; j <= n; j++) {
        const x = ax + ((bx - ax) * j) / n, z = az + ((bz - az) * j) / n, y = this.floorAt(x, z);
        if (Math.abs(y - prev) > R.maxStep || bad(x, z)) return false;
        prev = y;
      }
    }
    return true;
  }

  private seatFree(k: number): boolean {
    const o = this.seatOwner[k]!;
    if (o < 0) return true;
    const q = this.st[o]!;
    return !(q.live && (q.dest?.seat === k || q.act?.seat === k || q.post?.act.seat === k));
  }

  /** Lets go of a seated, talking or playing student's place (and their bench) without sending them anywhere. */
  private breakAct(s: Student): void {
    if (s.act) {
      if (s.act.seat >= 0) this.seatOwner[s.act.seat] = -1;
      const g = s.act.kind === "talk" && !s.act.g?.tour ? s.act.g : null;
      if (g) { // the others close the circle
        g.members.splice(s.act.slot, 1); g.n = g.members.length;
        g.members.forEach((m, slot) => { const a = this.st[m]!.act; if (a?.g === g) a.slot = slot; });
        if (g.n < 2) { g.until = this.time; g.byes = 0; }
      }
      s.act = null;
    }
    if (s.post) { if (s.post.act.seat >= 0) this.seatOwner[s.post.act.seat] = -1; s.post = null; }
    s.jumpY = 0;
    if (s.dest && s.dest.seat >= 0) this.seatOwner[s.dest.seat] = -1;
    s.ride = null;
  }

  /** Done sitting, talking or playing: head somewhere else, or drift off. */
  private leaveAct(s: Student, i: number): void {
    if (this.seats[s.act?.seat ?? -1]?.own) s.inWall = SO.tickSec;
    this.breakAct(s);
    s.cool = K.chat.cooldownSec;
    if (!this.assign(i) && !(s.spot = this.strollFrom(s))) s.fadeDir = -1;
  }

  /** Doors within range that serve a purpose, each with a walkable spot a step outside. Refreshed about once a second as chunks stream in. */
  private refreshDoors(p: { x: number; z: number }): void {
    const out: Door[] = [], R = CONFIG.schedule.doorRange;
    for (const d of this.doors()) {
      if (d.visual === false || Math.hypot(d.x - p.x, d.z - p.z) > R) continue;
      const kinds = downtown(d.x) ? stripKinds(d.name) : placeKinds(d.name);
      if (!kinds.length) continue;
      const { x0, x1 } = openingOf(d), mid = (x0 + x1) / 2, ax = d.x - d.nz * mid, az = d.z + d.nx * mid;
      for (const sign of [1, -1]) {
        const x = ax + d.nx * SO.door.step * sign, z = az + d.nz * SO.door.step * sign;
        if (this.walkable(x, z, this.floorAt(x, z))) { out.push({ x, z, nx: d.nx * sign, nz: d.nz * sign, building: d.building, name: d.name ?? "", kinds, at: { x: ax, y: d.y, z: az }, width: x1 - x0, entrance: d }); break; }
      }
    }
    this.doorList = out;
  }

  /** Seats near the player already have someone in them: each has a fixed chance of it (K.seats.fill), so a bench is always taken or always free. They appear 25 to 80 m away, never in front of the player. */
  private seatResidents(p: { x: number; z: number }): void {
    let made = 0, sitting = this.st.reduce((n, q) => n + (q.live && q.act?.key === RESIDENT ? 1 : 0), 0);
    for (let k = 0; k < this.seats.length && made < K.seats.perTick && sitting < K.seats.residentMax; k++) {
      const q = this.seats[k]!, d = Math.hypot(q.x - p.x, q.z - p.z);
      if (!this.seatOk[k] || d < K.spawnMin || d > K.range || rand01(K.seed + 9, k) >= K.seats.fill || !this.seatFree(k) || this.playerSits(q)) continue;
      const i = this.st.findIndex((m, n) => n >= this.reserved && !m.live && this.seatFits(n, k));
      if (i < 0) continue;
      this.place(i, q.x, q.z, null, null, null);
      const m = this.st[i]!;
      Object.assign(m, { path: [], pi: 0, dest: null, spot: null, yaw: q.yaw });
      m.act = { kind: "bench", until: Infinity, yaw: q.yaw, slot: 0, g: null, key: RESIDENT, seat: k, stage: "on" };
      this.seatOwner[k] = i;
      made++; sitting++;
    }
  }

  /** Where the player is sitting, if they are, so a student does not take the same seat. Set from main. */
  playerSeat: () => { x: number; z: number } | null = () => null;
  private playerSits(q: { x: number; z: number }): boolean { const p = this.playerSeat(); return !!p && Math.hypot(p.x - q.x, p.z - q.z) < CONFIG.furniture.occupiedRadius * 2; }

  /** Whether a student holds the patio seat at (x, z), for the player's sit prompt. */
  seatTaken(x: number, z: number): boolean {
    return this.seats.some((q, k) => q.own && Math.hypot(q.x - x, q.z - z) < CONFIG.furniture.occupiedRadius && !this.seatFree(k));
  }

  /** Patio chairs and benches the buildings draw, at ground level: students sit in them too (the building draws the furniture, so no bench prop is added). */
  addSeats(seats: readonly FurnitureSeat[]): void {
    const F = CONFIG.furniture, ok = seats.filter((q) => !q.playerOnly && (q.kind === "chair" || q.kind === "bench") && Math.abs(q.height - F.chairHeight) <= 0.12 && Math.abs(q.y - Math.max(this.heightAt(q.x, q.z), this.fittedFloorAt(q.x, q.z))) <= K.seats.groundTol);
    for (const q of ok) { this.seats.push({ x: q.x, z: q.z, yaw: q.yaw, own: true, y: q.y }); this.seatOk.push(undefined); this.seatOwner.push(-1); }
  }

  /** A circle of 2 to 5 friends talking, by a door or beside a walk. Slot i and free slots are used. False when there is no room. */
  private spawnHuddle(i: number, p: { x: number; z: number }, tour = false): boolean {
    let dead = this.spare(i);
    const n = Math.min(tour ? K.tour.min + Math.floor(this.rng() * (K.tour.max - K.tour.min + 1)) : 2 + pickWeighted(K.huddle.sizes, this.rng()), dead.length + 1);
    if (n < (tour ? K.tour.min : 2)) return false;
    let c: { x: number; z: number } | null = null;
    const door = this.doorList.length && this.rng() < 0.5 ? this.doorList[Math.floor(this.rng() * this.doorList.length)]! : null;
    if (door) { const a = this.rng() * 2 * Math.PI; c = { x: door.x + Math.sin(a) * (tour ? 4 : 2.2), z: door.z + Math.cos(a) * (tour ? 4 : 2.2) }; }
    else if (this.walks && this.starts.length) {
      const pool = this.nearStarts.length ? this.nearStarts : this.starts, q = lanePose(this.walks, { ...pool[Math.floor(this.rng() * pool.length)]!, dir: 1 }), d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d >= K.spawnMin && d <= K.range) c = { x: q.x + Math.cos(q.yaw) * 1.8, z: q.z - Math.sin(q.yaw) * 1.8 };
    }
    if (!c || Math.hypot(c.x - p.x, c.z - p.z) < K.huddle.clearOfPlayer || (downtown(c.x) && onAsphalt(c.x, c.z))) return false;
    const who = tour ? null : this.houseAt(c.x, c.z);
    dead = dead.filter((k) => this.fits(k, who));
    if (!this.fits(i, who) || dead.length < n - 1) return false;
    // A tour is the guide in the middle with everyone else crowded around in two rings; some places will not fit all of them.
    const a0 = this.rng() * 2 * Math.PI, ring = (m: number, r: number, off: number) => huddleSlots(m, c!.x, c!.z, a0 + off, r, 0);
    const inner = Math.min(n - 1, 6), around = tour ? [{ x: c.x, z: c.z }, ...ring(inner, 1.9, 0), ...(n - 1 > inner ? ring(n - 1 - inner, 3.1, 0.4) : [])] : huddleSlots(n, c.x, c.z, a0, K.huddle.radius, K.huddle.radiusPerExtra);
    const slots = tour ? around.filter((q, k) => k === 0 || this.walkable(q.x, q.z, this.floorAt(q.x, q.z))) : around;
    if (tour ? slots.length < K.tour.min || slots[0] !== around[0] || !this.walkable(c.x, c.z, this.floorAt(c.x, c.z)) : !slots.every((q) => this.walkable(q.x, q.z, this.floorAt(q.x, q.z)))) return false;
    const until = this.time + (tour ? K.tour.minSec + this.rng() * (K.tour.maxSec - K.tour.minSec) : K.huddle.minSec + this.rng() * (K.huddle.maxSec - K.huddle.minSec));
    const g: Group = { born: this.time, t0: this.time - this.rng() * 3, a0, until, byes: tour || this.rng() > SO.bye.odds ? 0 : 1 + Math.floor(this.rng() * SO.bye.most), tour, kind: "talk", n: slots.length, cx: c.x, cz: c.z, ev: { from: 0, to: 0, t0: 0, dur: 1, rx: 0, rz: 0, cx: 0, cz: 0, jump: false }, members: [], spread: 0 };
    if (tour) this.onTour(c.x, c.z);
    slots.forEach((q, slot) => {
      const k = slot === 0 ? i : dead[slot - 1]!, m = this.st[k]!;
      this.place(k, q.x, q.z, null, null, null);
      m.yaw = Math.atan2(c!.x - q.x, c!.z - q.z); m.chant = K.protest.chantEvery[0] * this.rng();
      g.members.push(k);
      m.act = { kind: "talk", until, yaw: m.yaw, slot, g, key: -1, seat: -1, stage: "on" };
    });
    return true;
  }

  /** A protest: 5 to 9 students with signs in two rows across from a door of one of the protest buildings, facing it and chanting. False when none of those doors is near or there is no room. */
  private spawnProtest(i: number, p: { x: number; z: number }): boolean {
    const P = K.protest;
    if (this.st.filter((q) => q.live && q.act?.g?.kind === "protest" && q.act.slot === 0).length >= P.maxGroups) return false;
    const doors = this.doorList.filter((d) => P.at.includes(d.name) && Math.hypot(d.x - p.x, d.z - p.z) >= K.spawnMin && !this.crowded(d.x, d.z, 8, i));
    const door = doors[Math.floor(this.rng() * doors.length)];
    const dead = this.spare(i);
    const n = Math.min(P.min + Math.floor(this.rng() * (P.max - P.min + 1)), dead.length + 1);
    if (!door || n < P.min) return false;
    const face = Math.atan2(-door.nx, -door.nz), tx = door.nz, tz = -door.nx; // facing the door; t runs along the line of people
    const front = Math.ceil(n / 2), slots: { x: number; z: number }[] = [];
    for (let k = 0; k < n; k++) {
      const row = k < front ? 0 : 1, count = row ? n - front : front, col = (row ? k - front : k) - (count - 1) / 2, back = P.back + row * P.rowGap;
      slots.push({ x: door.x + door.nx * back + tx * (col + row * 0.5) * P.spacing, z: door.z + door.nz * back + tz * (col + row * 0.5) * P.spacing });
    }
    const ok = slots.filter((q) => this.walkable(q.x, q.z, this.floorAt(q.x, q.z)));
    if (ok.length < P.min) return false;
    const g: Group = { born: this.time, t0: this.time, a0: 0, until: 0, byes: 0, kind: "protest", n: ok.length, cx: door.x, cz: door.z, ev: { from: 0, to: 0, t0: 0, dur: 1, rx: 0, rz: 0, cx: 0, cz: 0, jump: false }, members: [], spread: 0 };
    const until = this.time + P.minSec + this.rng() * (P.maxSec - P.minSec);
    ok.forEach((q, slot) => {
      const k = slot === 0 ? i : dead[slot - 1]!, m = this.st[k]!;
      this.place(k, q.x, q.z, null, null, null);
      m.yaw = face; m.chatT = this.rng() * 3; m.chant = P.chantEvery[0] + this.rng() * (P.chantEvery[1] - P.chantEvery[0]);
      m.act = { kind: "protest", until: until + this.rng() * 20, yaw: face, slot, g, key: -1, seat: -1, stage: "on" };
      g.members.push(k);
    });
    return true;
  }

  /** Student i heads for a free spot on a lawn that has its after-school scene running: they come in along the walks, and picnickers lay the blanket down when they get there. False when no lawn has room. */
  private spawnLawn(i: number, p: { x: number; z: number }): boolean {
    const g = this.graph;
    if (!g) return false;
    const picks: { l: number; k: number; w: number }[] = [], snowing = this.snow() > K.snow.from;
    this.lawns.forEach((lawn, l) => lawn.sc?.spots.forEach((sp, k) => { if (this.spotFree(l, k) && (sp.kind !== "chair" || !this.playerUsesChair(sp.x, this.floorAt(sp.x, sp.z), sp.z))) picks.push({ l, k, w: snowing ? (sp.kind === "throw" ? K.snow.fightWeight : sp.kind === "volley" ? 0 : K.snow.buildWeight) : sp.kind === "volley" ? 3 : sp.kind === "throw" ? 0 : 1 }); }));
    const at = picks[pickWeighted(picks.map((q) => q.w), this.rng())];
    if (!at) return false;
    const lawn = this.lawns[at.l]!, sp = lawn.sc!.spots[at.k]!;
    if (!this.walkable(sp.x, sp.z, this.floorAt(sp.x, sp.z))) return false;
    const around = nodesWithin(g, sp.x, sp.z, K.lawn.arriveRange), out = around.filter((n) => Math.hypot(g.xs[n]! - p.x, g.zs[n]! - p.z) >= K.spawnMin), from = out[Math.floor(this.rng() * out.length)];
    const b = nearestNode(g, sp.x, sp.z, 60);
    if (from === undefined || b < 0) return false;
    const x = g.xs[from]!, z = g.zs[from]!;
    if (!this.walkable(x, z, this.floorAt(x, z))) return false;
    this.place(i, x, z, null, null, null);
    const m = this.st[i]!, picnic = sp.kind === "ground" || sp.kind === "chair";
    const act: Act = { kind: sp.kind, until: 0, yaw: sp.yaw, slot: sp.slot, g: lawn.groups[sp.group]!, key: at.l * 1000 + at.k, seat: -1, stage: picnic ? "setup" : "on" };
    Object.assign(m, { path: shortestPath(g, from, b) ?? [], pi: 0, dest: { x: sp.x, z: sp.z, building: "", seat: -1, act }, spot: null });
    lawn.owner[at.k] = i;
    return true;
  }

  private spotFree(l: number, k: number): boolean {
    const o = this.lawns[l]!.owner[k]!;
    return o === undefined || o < 0 || !(this.st[o]!.live && this.heldKey(this.st[o]!) === l * 1000 + k);
  }

  /** Free slots other than i, leaving the regulars' alone. */
  private spare(i: number): number[] {
    const out: number[] = [];
    for (let k = this.reserved; k < this.st.length; k++) if (k !== i && !this.st[k]!.live) out.push(k);
    return out;
  }

  /** Two to four friends set out together for the same place, from a door or walking in from out of sight. False when there is no room or nowhere to go. */
  private spawnParty(i: number, p: { x: number; z: number }, ph: Phase): boolean {
    const dead = this.spare(i), n = Math.min(crewSize(this.rng()), dead.length + 1), w = goalWeights(this.hour(), this.weekday());
    if (n < 2) return false;
    const doors = this.doorList.filter((d) => this.fits(i, houseWomen(d.name))), door = this.rng() < 0.6 ? doors[pickWeighted(doors.map((d) => d.kinds.reduce((a, k) => a + k.weight * w[k.kind], 0)), this.rng())] : undefined;
    if (door) {
      if (this.isBad(door.x, door.z) || this.jammed(door) || (!this.packed && this.crowded(door.x, door.z, K.doorGap, i))) return false;
      this.place(i, door.x, door.z, null, door, ph);
    } else {
      const at = this.walkIn(i, p);
      if (!at) return false;
      this.place(i, at.x, at.z, at.spot, null, ph);
    }
    const to = this.st[i]!.dest, there = this.doorList.find((d) => d.building === to?.building), who = houseWomen(door?.name) ?? houseWomen(there?.name);
    this.bring(i, dead.filter((k) => this.fits(k, who)).slice(0, n - 1), door ?? null);
    return true;
  }

  /** Friends appear beside student i, who is on the way somewhere, and go along. One heading for a bench goes alone. */
  private bring(i: number, friends: readonly number[], door: Door | null): void {
    const lead = this.st[i]!;
    if (!lead.dest || lead.dest.seat >= 0 || !friends.length) return;
    if (lead.ride) { if (lead.rideIdx >= 0) this.rides.hide(lead.rideIdx); lead.ride = null; lead.rideIdx = -1; lead.speed = K.speedMin + lead.pace * (K.speedMax - K.speedMin); } // friends walk together
    const members = [i], n = friends.length + 1;
    lead.speed *= crewPace(n);
    friends.forEach((k, at) => {
      const side = (at % 2 ? -1 : 1) * (1 + Math.floor(at / 2)) * SO.crew.gap, x = lead.x + Math.cos(lead.yaw) * side, z = lead.z - Math.sin(lead.yaw) * side, open = this.walkable(x, z, this.floorAt(x, z));
      this.place(k, open ? x : lead.x, open ? z : lead.z, null, door, null);
      Object.assign(this.st[k]!, { path: [...lead.path], pi: 0, dest: lead.dest, speed: lead.speed, spot: null, yaw: lead.yaw });
      members.push(k);
    });
    const crew: Crew = { id: ++this.crewId, members, t0: this.time - this.rng() * 3, inStep: this.rng() < SO.crew.inStep };
    for (const k of members) this.st[k]!.crew = crew;
  }

  /** Student i goes their own way. */
  private leaveCrew(i: number): void {
    const c = this.st[i]!.crew;
    if (!c) return;
    this.st[i]!.crew = null;
    c.members = c.members.filter((k) => k !== i);
    if (c.members.length === 1) this.st[c.members[0]!]!.crew = null;
  }

  /** Who student i follows, or null when they lead or are alone. A leader who went in, fell or ran off is replaced by the next in line. */
  private leadOf(s: Student, i: number): Student | null {
    while (s.crew) {
      const at = s.crew.members[0]!, q = this.st[at]!;
      if (at === i) return null;
      if (q.live && q.ko < 0 && q.chase <= 0 && q.flee <= 0 && q.dest && q.fadeDir >= 0 && (!q.way || q.way.out)) return q;
      this.leaveCrew(at);
    }
    return null;
  }

  /** Keeps a follower at their place beside the leader: sets where they head and how fast. No route finding, and one look at the ground every probeSec. True to stand still. */
  private keepUp(s: Student, i: number, lead: Student, dt: number): boolean {
    const C = SO.crew, c = s.crew!, k = c.members.indexOf(i), x = s.x + s.offX, z = s.z + s.offZ, fx = Math.sin(lead.yaw), fz = Math.cos(lead.yaw);
    s.pi = lead.pi; s.file -= dt; s.probe -= dt;
    const at = s.file > 0 ? { lat: 0, back: k * C.fileGap } : formation(c.members.length, k);
    const dx = lead.x + lead.offX + fz * at.lat - fx * at.back - x, dz = lead.z + lead.offZ - fx * at.lat - fz * at.back - z;
    if (s.probe <= 0) {
      s.probe = C.probeSec;
      if (s.file <= 0 && !this.walkable(x + dx, z + dz, this.floorAt(x + dx, z + dz))) s.file = C.fileSec;
      if (Math.hypot(dx, dz) > C.lostM) this.leaveCrew(i);
    }
    const ahead = dx * fx + dz * fz;
    s.heading = Math.atan2(dx + fx * C.look, dz + fz * C.look);
    s.pull = Math.min(lead.cur + C.rush, Math.max(0, lead.cur + ahead * C.pull));
    return s.pull < 0.12;
  }

  private bad: { x: number; z: number }[] = [];
  /** Remembers a place where a walker could not move, so arrivals are not put there again. */
  private markBad(x: number, z: number): void {
    if (this.bad.some((b) => Math.hypot(b.x - x, b.z - z) < K.badSpot.radius / 2)) return;
    this.bad.push({ x, z });
    if (this.bad.length > K.badSpot.max) this.bad.shift();
  }
  private isBad(x: number, z: number): boolean { return this.bad.some((b) => Math.hypot(b.x - x, b.z - z) < K.badSpot.radius); }

  /** Whether anyone but person skip is standing within r of (x, z). */
  private crowded(x: number, z: number, r: number, skip: number): boolean {
    return this.st.some((q, k) => k !== skip && q.live && Math.hypot(q.x + q.offX - x, q.z + q.offZ - z) < r);
  }

  /** Regular i steps out of their haunt when the player is around to see it, with a friend if one is free. */
  private spawnRegular(i: number, ph: Phase): void {
    if (this.time < this.regularAt[i]! || ph.target < 0.1) return;
    const name = hauntAt(i, this.hour()), door = this.doorList.find((d) => d.name === name && !this.isBad(d.x, d.z) && !this.crowded(d.x, d.z, K.doorGap, i));
    this.regularAt[i] = this.time + 3 + this.rng() * 5;
    if (!door) return;
    this.place(i, door.x, door.z, null, door, ph);
    const again = (): number => this.time + REG.respawnSec[0] + this.rng() * (REG.respawnSec[1] - REG.respawnSec[0]), pals: number[] = [];
    this.regularAt[i] = again();
    for (let j = 0; j < this.reserved && pals.length < 2; j++) if (j !== i && !this.st[j]!.live && areFriends(i, j, this.social.bonds)) { pals.push(j); this.regularAt[j] = again(); }
    if (pals.length) this.bring(i, pals, door);
  }

  private spawn(i: number, p: { x: number; z: number }, ph: Phase | null = null): void {
    if (ph && i < this.reserved) return this.spawnRegular(i, ph);
    if (ph && this.graph && this.doorList.length) {
      const h = this.hour(), night = h < 6 || h > 22 ? K.party.nightMul : 1;
      if (this.rng() < K.party.chance * night && this.spawnParty(i, p, ph)) return;
    }
    if (ph && this.graph) {
      if (ph.lawn > 0.05 && this.rng() < 0.6 && this.spawnLawn(i, p)) return;
      const h = this.hour();
      if (h > K.tour.from && h < K.tour.to && this.rng() < K.tour.chance && !this.st.some((q) => q.live && q.act?.g?.tour) && this.spawnHuddle(i, p, true)) return;
      if (this.rng() < K.huddle.chance && !this.enoughCircles && this.spawnHuddle(i, p)) return;
      if (h > K.protest.from && h < K.protest.to && this.rng() < K.protest.chance && this.spawnProtest(i, p)) return;
    }
    if (ph && this.doorList.length && this.rng() < CONFIG.schedule.doorShare.base + CONFIG.schedule.doorShare.rush * ph.rush + CONFIG.schedule.doorShare.meal * ph.meal) {
      const w = goalWeights(this.hour(), this.weekday());
      const doors = this.doorList.filter((d) => this.fits(i, houseWomen(d.name))), door = doors[pickWeighted(doors.map((d) => d.kinds.reduce((a, k) => a + k.weight * w[k.kind], 0)), this.rng())];
      if (door && !this.jammed(door) && (this.packed > 0 || !this.crowded(door.x, door.z, K.doorGap, i)) && !this.isBad(door.x, door.z)) return this.place(i, door.x, door.z, null, door, ph); // a busy doorway waits: they walk in from out of sight instead of stacking up
    }
    const at = this.walkIn(i, p);
    if (at) this.place(i, at.x, at.z, at.spot, null, ph);
  }

  /** Whether the player would miss something turning up at (x, z): it is behind them, or they have only just got here. */
  outOfSight(x: number, z: number): boolean { return this.time - this.arrived < CONFIG.broadway.night.arriveSec || !this.view.sees(x, this.floorAt(x, z), z); }

  /** Whether someone may turn up at (x, z): far enough off, or on a packed night anywhere behind the player's back. */
  private unseen(x: number, z: number, p: { x: number; z: number }): boolean {
    const d = Math.hypot(x - p.x, z - p.z);
    return d >= K.spawnMin || (this.packed > 0 && d >= CONFIG.broadway.night.spawnMin && this.outOfSight(x, z));
  }

  /** An open spot on the walks out of sight of the player, or null when a few tries find none. */
  private walkIn(i: number, p: { x: number; z: number }): { x: number; z: number; spot: Spot | null } | null {
    for (let tries = 0; tries < K.spawnAttempts; tries++) {
      const angle = this.rng() * 2 * Math.PI;
      const radius = K.spawnMin + this.rng() * (K.range - K.spawnMin);
      let x = p.x + Math.sin(angle) * radius, z = p.z + Math.cos(angle) * radius, spot: Spot | null = null;
      if (this.walks) {
        const pool = this.nearStarts.length ? this.nearStarts : this.starts, start = pool[Math.floor(this.rng() * pool.length)];
        if (!start) return null;
        spot = { ...start, dir: this.rng() < 0.5 ? 1 : -1 };
        const q = lanePose(this.walks, spot), d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d > K.range || !this.unseen(q.x, q.z, p)) continue;
        x = q.x; z = q.z;
      }
      if (Math.hypot(x - p.x, z - p.z) < K.range * (tries < K.spawnAttempts / 2 ? 1 : 0.7) && !this.outOfSight(x, z)) continue; // turn up where nobody is looking, or failing that far down the street
      if (!this.walkable(x, z, this.floorAt(x, z)) || this.crowded(x, z, this.packed ? CONFIG.broadway.night.gap : K.spawnGap, i) || this.isBad(x, z)) continue;
      return { x, z, spot };
    }
    return null;
  }

  private refreshStarts(p: { x: number; z: number }): void {
    const walks = this.walks;
    this.nearStarts = walks && downtown(p.x) ? this.starts.filter((s) => { const q = lanePose(walks, s); return Math.hypot(q.x - p.x, q.z - p.z) < K.range && (!this.packed || Math.abs(toStreet(q.x, q.z)[1]) < 18 || this.rng() < CONFIG.broadway.night.aside); }).map((s) => ({ ...s, s: s.s - this.rng() * 3 })) : []; // not always the same few spots
  }

  private turn(s: Student): void {
    s.heading = this.rng() * 2 * Math.PI;
    s.roam = K.roamMinSec + this.rng() * (K.roamMaxSec - K.roamMinSec);
  }

  private floorAt(x: number, z: number): number {
    const y = Math.max(this.heightAt(x, z), this.fittedFloorAt(x, z));
    return this.footing ? this.footing.floor(x, z, y) : y;
  }

  private canCross(from: Student, x: number, z: number, y0: number, y: number, distance: number): boolean {
    const rise = y - y0, limit = distance * MAX_GRADE;
    if (Math.abs(rise) <= limit) return true;
    if (Math.abs(rise) > CONFIG.student.stepHeight) return false;
    const terrainRise = this.heightAt(x, z) - this.heightAt(from.x, from.z);
    return Math.abs(rise - terrainRise) > limit;
  }

  /** Room for a bench: open, and the same height at both ends and under the feet. */
  private level(x: number, z: number, yaw: number): boolean {
    const y = this.floorAt(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
    return this.walkable(x, z, y) && [[c, -s], [-c, s], [s, c]].every(([dx, dz]) => Math.abs(this.floorAt(x + dx! * 0.7, z + dz! * 0.7) - y) < CONFIG.student.stepHeight / 2);
  }

  /** Where someone's feet are: the floor under a patio chair is under the chair, not on it. */
  private feetOf(s: Student): number {
    if (s.way) { // on the sill, then down to the walk
      const d = s.way.door, t = Math.min(1, Math.max(0, ((s.x - d.at.x) * d.nx + (s.z - d.at.z) * d.nz) / SO.door.step));
      return d.at.y + (this.floorAt(d.x, d.z) - d.at.y) * t;
    }
    const seat = s.act && s.act.seat >= 0 ? this.seats[s.act.seat] : undefined;
    return seat?.y ?? this.floorAt(s.x + s.offX, s.z + s.offZ);
  }

  private walkable(x: number, z: number, y: number): boolean { return !this.footing?.blocked(x, z, y) && this.open(x, z, y); }

  /** Clear of the buildings' outer walls and of trees, lamps and props. */
  private open(x: number, z: number, y: number): boolean {
    if (!this.terrainAt(x, z)) return false;
    const r = CONFIG.colliders.personR;
    if (this.blocked(x, z, y) || this.blocked(x + r, z, y) || this.blocked(x - r, z, y)
      || this.blocked(x, z + r, y) || this.blocked(x, z - r, y)) return false;
    return this.colliders.clear(x, z, r, y);
  }

  private endChat(i: number): void {
    const s = this.st[i]!, j = s.partner;
    s.chat = 0; s.partner = -1; s.cool = K.chat.cooldownSec; s.away = s.byes = 0; s.salute = null;
    if (j >= 0 && this.st[j]!.partner === i) this.endChat(j);
  }

  /** a and b stop to talk, standing gap apart. */
  private startChat(a: number, b: number, sec: number, salute: Student["salute"] = null, gap: number = K.chat.gap): void {
    const byes = this.rng() < SO.bye.odds ? 1 + Math.floor(this.rng() * SO.bye.most) : 0;
    for (const [i, j] of [[a, b], [b, a]] as const) {
      const s = this.st[i]!;
      if (s.partner >= 0) this.endChat(i);
      Object.assign(s, { chat: sec, chatT: 0, partner: j, met: false, salute, gap, byes, away: 0, phone: 0, watch: 0, gossip: false });
    }
  }

  /** The talk is over, or so they say: with goodbyes left both walk a few steps off, turn back and carry on. */
  private wrapUp(i: number): void {
    const s = this.st[i]!, o = this.st[s.partner], B = SO.bye;
    if (!o?.live || s.byes <= 0) return this.endChat(i);
    const more = B.awaySec * 2 + B.moreSec[0] + this.rng() * (B.moreSec[1] - B.moreSec[0]);
    o.byes = --s.byes;
    for (const q of [s, o]) { q.away = B.awaySec; q.chat = more; q.chatT = 0; }
    this.onSpeak(this.rng() < 0.5 ? i : s.partner, "bye");
  }

  /** Whether student i is just walking along on their own, free to be drawn into something. */
  private isFree(i: number): boolean {
    const s = this.st[i]!;
    return s.live && !s.way && !s.act && !s.ride && !s.crew && !s.dog && !s.homing && s.partner < 0 && s.ko < 0 && s.chase <= 0 && s.flee <= 0 && s.dodge <= 0 && s.watch <= 0 && s.fadeDir === 0 && s.holdTill === 0 && !(s.dest && (s.dest.act || s.dest.seat >= 0));
  }

  /** The nearest free walker to (x, z) within range, at least from meters off, or -1. */
  private freeNear(x: number, z: number, range: number, from = 0, skip = -1, who: boolean | null = null): number {
    const n = this.grid.query(x, z, range, this.near);
    let best = -1, bd = Infinity;
    for (let k = 0; k < n; k++) {
      const j = this.near[k]!, d = Math.hypot(this.xs[j]! - x, this.zs[j]! - z);
      if (j !== skip && d >= from && d < bd && this.fits(j, who) && this.isFree(j)) { best = j; bd = d; }
    }
    return best;
  }

  /** Gives a free walker something to do in place, starting from where they stand. */
  private take(i: number, act: Act): void {
    const s = this.st[i]!;
    this.breakAct(s);
    Object.assign(s, { x: s.x + s.offX, z: s.z + s.offZ, offX: 0, offZ: 0, path: [], pi: 0, dest: null, spot: null, phone: 0, phoneT: 0, act });
  }

  /** Keeps people at the spots of something going on, called every so often while it lasts; they drift off a few seconds after the calls stop.
   * Out of the player's sight new ones are simply there, close by they are drawn from whoever is passing. */
  stage(id: string, spots: readonly StageSpot[], walkInM: number): void {
    const p = this.player(), dead = this.spare(-1), own = this.stages.get(id) ?? [];
    this.stages.set(id, own);
    let added = 0;
    spots.forEach((q, slot) => {
      const o = own[slot], holder = o === undefined ? null : this.st[o]!;
      if (holder?.live && (holder.post?.act.event ?? holder.act?.event) === id) { if (holder.act && holder.act.until > this.time) holder.act.until = this.time + 4; return; }
      if (added >= 2) return;
      const act: Act = { kind: "event", until: this.time + 4, yaw: q.yaw, slot, g: null, key: -1, seat: -1, stage: "on", at: { x: q.x, z: q.z }, role: q.role, event: id };
      const far = this.unseen(q.x, q.z, p), who = this.houseAt(q.x, q.z), at = far ? dead.findIndex((d) => this.fits(d, who)) : -1, k = far ? (at < 0 ? -1 : dead.splice(at, 1)[0]!) : this.freeNear(q.x, q.z, walkInM, 0, -1, who);
      if (k < 0 || !this.walkable(q.x, q.z, this.floorAt(q.x, q.z))) return;
      if (far) { this.place(k, q.x, q.z, null, null, null); this.st[k]!.yaw = q.yaw; this.st[k]!.act = act; } else this.take(k, act);
      own[slot] = k; added++;
    });
  }
  /** The first in the line staged as id goes in at the door, and everyone behind steps up a spot. */
  admit(id: string, spots: readonly StageSpot[], door: { x: number; z: number }): void {
    const own = this.stages.get(id), first = own?.shift(), s = first === undefined ? undefined : this.st[first];
    const found = this.doorList.find((d) => Math.hypot(d.x - door.x, d.z - door.z) < SO.door.near);
    if (s?.live && s.act?.event === id) { this.breakAct(s); Object.assign(s, { path: [], pi: 0, spot: null, holdTill: -1, dest: { x: found?.x ?? door.x, z: found?.z ?? door.z, building: "", seat: -1, act: null, door: found } }); }
    own?.forEach((k, slot) => { const a = this.st[k]!.act; if (a?.event === id) Object.assign(a, { slot, yaw: spots[slot]!.yaw, at: spots[slot]! }); });
  }
  /** Who is at an event now, by spot. */
  castOf(id: string): readonly number[] { return (this.stages.get(id) ?? []).filter((k) => this.st[k]!.live && this.st[k]!.act?.event === id); }
  /** Where person i stands and which way they face, or null when they are gone. */
  poseAt(i: number): { x: number; y: number; z: number; yaw: number } | null {
    const s = this.st[i];
    return s?.live && s.ko < 0 ? { x: s.x + s.offX, y: this.circles[i]!.y0, z: s.z + s.offZ, yaw: s.yaw } : null;
  }
  /** Whether r meters around (x, z) is open ground, for setting something up. */
  openGround(x: number, z: number, r: number): boolean {
    for (let k = 0; k < 8; k++) for (const m of [r, r * 0.5]) { const qx = x + Math.sin((k * Math.PI) / 4) * m, qz = z + Math.cos((k * Math.PI) / 4) * m; if (!this.walkable(qx, qz, this.floorAt(qx, qz))) return false; }
    return this.walkable(x, z, this.floorAt(x, z));
  }
  /** The door of a named building near the player, or null. */
  doorOf(name: string): { x: number; z: number; nx: number; nz: number } | null { return this.doorList.find((d) => d.name === name) ?? null; }

  /** Up to n people near a stopped shuttle walk to its door at (x, z) and get on. */
  board(x: number, z: number, n: number, range: number): void {
    for (; n > 0; n--) {
      const i = this.freeNear(x, z, range);
      if (i < 0) return;
      Object.assign(this.st[i]!, { path: [], pi: 0, spot: null, holdTill: -1, dest: { x, z, building: "shuttle", seat: -1, act: null } });
    }
  }
  /** Someone gets off at (x, z). */
  alight(x: number, z: number): void {
    const i = this.spare(-1)[0];
    if (i !== undefined && this.graph && this.walkable(x, z, this.floorAt(x, z))) this.place(i, x, z, null, null, this.phase);
  }
  /** The shuttle leaves as somebody runs for it. */
  missed(x: number, z: number, range: number, sec: number): void {
    const i = this.freeNear(x, z, range, 7), s = this.st[i];
    if (!s) return;
    s.dodge = sec; s.dodgeYaw = Math.atan2(x - s.x, z - s.z); s.cool = K.chat.cooldownSec;
    this.onSpeak(i, "missed");
  }

  /** Someone out of the way who could be walking a dog, and is from now on; -1 when nobody is. */
  dogWalker(): number {
    const p = this.player(), from = Math.floor(this.rng() * this.st.length);
    for (let q = 0; q < this.st.length; q++) {
      const i = (from + q) % this.st.length, s = this.st[i]!;
      if (i < this.reserved || !this.isFree(i) || !s.dest || s.path.length - s.pi < 4 || Math.hypot(s.x - p.x, s.z - p.z) < K.spawnMin) continue;
      s.dog = true;
      return i;
    }
    return -1;
  }
  /** Where dog walker i is, or null once they are gone. */
  walkerAt(i: number): { x: number; z: number; yaw: number; speed: number; busy: boolean } | null {
    const s = this.st[i];
    return s?.live && s.dog ? { x: s.x + s.offX, z: s.z + s.offZ, yaw: s.yaw, speed: s.moving, busy: s.partner >= 0 } : null;
  }
  /** Someone passing dog walker i stops to say hello to the dog. */
  pet(i: number): boolean {
    const s = this.st[i]!;
    if (s.partner >= 0 || s.cool > 0 || s.ko >= 0 || s.chase > 0 || s.fadeDir) return false;
    const j = this.freeNear(s.x, s.z, CONFIG.dogs.petM, 0, i);
    if (j < 0) return false;
    this.startChat(i, j, K.chat.minSec + this.rng() * K.chat.maxSec);
    this.onSpeak(j, "dog");
    return true;
  }

  /** Every group of people talking within range of (x, z), in speaking order. */
  talkers(x: number, z: number, range: number): number[][] {
    const n = this.grid.query(x, z, range, this.near), out: number[][] = [];
    for (let k = 0; k < n; k++) {
      const i = this.near[k]!, s = this.st[i]!;
      if (s.crew?.members[0] === i) out.push([...s.crew.members]);
      else if (s.act?.kind === "talk" && s.act.slot === 0 && s.act.g && !s.act.g.tour) out.push(s.act.g.members.slice(0, SO.circle.most));
      else if (s.partner > i && s.met && s.away <= 0) out.push([i, s.partner]);
    }
    return out;
  }
  /** Person `who` of a talking group has the floor now, so hands and heads match the words. False when the group has broken up. */
  cue(group: readonly number[], who: number): boolean {
    const i = group[who]!, s = this.st[i]!, back = this.time - CONFIG.avatar.chat.turnSec * who;
    if (!s.live || s.ko >= 0) return false;
    if (s.crew) { if (group.some((k) => this.st[k]!.crew !== s.crew)) return false; s.crew.t0 = back; return true; }
    if (s.act?.kind === "talk" && s.act.g) { s.act.g.t0 = back; return s.act.g.members[who] === i; }
    const o = this.st[s.partner];
    if (!o || !group.includes(s.partner)) return false;
    s.chatT = o.chatT = CONFIG.avatar.chat.turnSec * (i < s.partner ? 0 : 1);
    s.chat = Math.max(s.chat, SO.overheard.lineSec + 0.5); o.chat = Math.max(o.chat, s.chat);
    return true;
  }

  /** Twice a second: circles gain a passer by, a crowd gathers around someone staring up, and regulars notice each other and the player. */
  private socialTick(p: { x: number; z: number }): void {
    const C = SO.circle;
    for (let i = 0; i < this.st.length; i++) {
      const s = this.st[i]!, g = s.act?.kind === "talk" && s.act.slot === 0 && !s.act.g?.tour ? s.act.g : null;
      if (!s.live) continue;
      s.inWall = s.way || (s.act && s.act.kind !== "talk") || s.ko >= 0 || !this.footing?.blocked(s.x + s.offX, s.z + s.offZ, this.floorAt(s.x + s.offX, s.z + s.offZ)) ? 0 : s.inWall + SO.tickSec;
      if (s.inWall > K.footing.outSec && !s.fadeDir) s.fadeDir = -1; // getting up from a patio chair takes a moment; anyone still in there was standing where a wall has come in
      if (g && !this.packed && g.n < C.max && this.time < g.until - 6 && this.rng() < C.joinOdds) {
        const j = this.freeNear(g.cx, g.cz, C.joinM, 0, -1, this.houseAt(g.cx, g.cz));
        if (j >= 0) { this.take(j, { kind: "talk", until: Infinity, yaw: 0, slot: g.n, g, key: -1, seat: -1, stage: "on" }); g.members.push(j); g.n++; }
      }
      if (s.act?.g?.tour && s.act.slot === 0 && (s.chant -= SO.tickSec) <= 0) { s.chant = K.protest.chantEvery[0] + this.rng() * 8; this.onSpeak(i, "tour"); }
      if (s.act?.event && s.act.role === "mingle" && s.act.event.startsWith("party") && this.rng() < 0.03) this.onSpeak(i, "party");
    }
    this.skyTick(p);
    this.regularTick(p);
  }

  private skyTick(p: { x: number; z: number }): void {
    const Y = SO.sky;
    if (!this.skyGazing()) { this.skyFrom = -1; return; }
    if (this.skyFrom < 0) { this.skyFrom = this.time; this.skyId++; }
    const t = this.time - this.skyFrom;
    if (t < Y.after || t > Y.maxSec) return;
    let staring = 1;
    for (const q of this.st) if (q.live && q.sky > this.time && q.skySeen === this.skyId) staring++;
    const n = this.grid.query(p.x, p.z, Y.range, this.near), odds = drawOdds(staring);
    for (let k = 0; k < n; k++) {
      const i = this.near[k]!, s = this.st[i]!;
      if (s.skySeen === this.skyId || s.act || s.ride || s.ko >= 0 || s.chase > 0 || s.flee > 0 || s.partner >= 0) continue;
      s.skySeen = this.skyId;
      if (this.rng() > odds.look * noticeOdds(s.phone ? "phone" : "group")) continue;
      const sec = Y.sec[0] + this.rng() * (Y.sec[1] - Y.sec[0]);
      s.lookWho = UP; s.lookT = sec; s.again = s.againT = 0; s.sky = this.time + sec; s.phone = 0;
      if (this.rng() < odds.stop / odds.look) { s.watch = sec; s.watchX = s.x + Math.sin(s.yaw) * 50; s.watchZ = s.z + Math.cos(s.yaw) * 50; }
      if (this.rng() < Y.bark) this.onSpeak(i, "sky");
    }
  }

  private regularTick(p: { x: number; z: number }): void {
    for (let i = 0; i < this.reserved; i++) {
      const s = this.st[i]!;
      if (!s.live || s.ko >= 0 || s.chase > 0 || s.flee > 0) continue;
      if (Math.hypot(this.xs[i]! - p.x, this.zs[i]! - p.z) < REG.meetM && s.grudge <= 0 && this.view.sees(this.xs[i]!, this.circles[i]!.y0, this.zs[i]!)) {
        const again = this.time - this.metAt[i]! > REG.meetSec;
        this.metAt[i] = this.time; // the clock starts when they part
        if (again) {
          const count = (this.social.met[i] = (this.social.met[i] ?? 0) + 1);
          if (count >= REG.nodAt && !s.act) { s.gest = "wave"; s.gestT = K.notice.waveSec; s.lookWho = -2; s.lookT = 2; s.phone = 0; }
          if (count >= REG.helloAt) this.onSpeak(i, "regular");
          this.onMet(i, count);
        }
      }
      for (let j = i + 1; j < this.reserved; j++) { // two who keep ending up side by side become friends
        const q = this.st[j]!, still = (r: Student): boolean => !!r.act || r.partner >= 0;
        if (!q.live || !still(s) || !still(q) || Math.hypot(s.x - q.x, s.z - q.z) > REG.bondM) continue;
        const key = bondKey(i, j);
        if (this.time - (this.bondAt.get(key) ?? -Infinity) > REG.bondSec) { this.social.bonds[key] = (this.social.bonds[key] ?? 0) + 1; }
        this.bondAt.set(key, this.time);
      }
    }
  }

  update(dt: number): void {
    dt = Math.min(dt, 0.1);
    if (dt <= 0) return;
    const p = this.player();
    if (!this.prev || Math.hypot(p.x - this.prev.x, p.z - this.prev.z) > K.spawnMin) this.arrived = this.time;
    if (this.prev) { // player (or ridden scooter) velocity from position change
      const k = Math.min(1, dt * 10);
      this.vel.x += ((p.x - this.prev.x) / dt - this.vel.x) * k;
      this.vel.z += ((p.z - this.prev.z) / dt - this.vel.z) * k;
    }
    this.prev = { x: p.x, z: p.z };

    // Clothing is baked into the thin instance batches. Refit only on the trip between islands.
    const onBroadway = downtown(p.x), wearingCampus = this.looks === this.campusLooks;
    if (onBroadway === wearingCampus) {
      for (const { body } of this.promoted.values()) body.dispose();
      this.promoted.clear();
      this.people.dispose();
      this.looks = onBroadway ? this.campusLooks.map((l, i) => broadwayLook(l, K.seed + i)) : this.campusLooks;
      this.people = new PeopleRenderer(this.scene, this.looks, hasUmbrella);
      this.cleared.fill(0);
      this.doorTimer = 0;
    }
    const SC = CONFIG.schedule, wet = Math.min(1, this.rain()), base = onBroadway ? barPhase(this.hour()) : dayPhase(this.hour(), this.weekday());
    const ph = (this.phase = { ...base, lawn: base.lawn * (1 - wet), target: base.target * (1 - K.rain.quiet * wet) });
    this.doorTimer -= dt; this.spawnCool -= dt;
    if (this.doorTimer <= 0) { this.doorTimer = 1; this.refreshDoors(p); this.refreshStarts(p); }
    this.propTimer -= dt;
    if (this.propTimer <= 0) { this.propTimer = 0.5; this.refreshScenes(p); }
    const nearDining = this.doorList.some((d) => d.kinds.some((k) => k.kind === "dine") && Math.hypot(d.x - p.x, d.z - p.z) < SC.mealBoostRange);
    const usual = (this.graph ? K.count * Math.min(1, ph.target + (nearDining ? 0.25 * ph.meal : 0)) : K.count) * this.scale, N = CONFIG.broadway.night, packed = (this.packed = onBroadway ? barRush(this.hour()) : 0);
    const target = Math.round(usual + packed * Math.max(0, N.walkers * this.nightScale * (1 - K.rain.quiet * wet) - usual));
    const walking = (q: Student): boolean => q.live && q.act?.key !== RESIDENT && !q.act?.event;
    let alive = this.st.reduce((n, q) => n + (walking(q) ? 1 : 0), 0), tries: number = N.tries;
    this.enoughCircles = packed > 0 && this.st.reduce((n, q) => n + (q.live && q.act?.kind === "talk" ? 1 : 0), 0) >= N.circles;
    this.st.forEach((s, i) => {
      if (s.live && Math.hypot(s.x - p.x, s.z - p.z) > K.recycleRange) { if (s.partner >= 0) this.endChat(i); if (walking(s)) alive--; s.live = false; }
      if (!s.live && (!this.graph || (alive < target && this.spawnCool <= 0 && (!packed || (i >= this.reserved && tries-- > 0))))) {
        this.spawn(i, p, this.graph ? ph : null);
        if (s.live && this.graph) { alive = this.st.reduce((n, q) => n + (walking(q) ? 1 : 0), 0); this.spawnCool = packed ? Math.max(this.spawnCool, -dt) + N.spawnEvery : this.nearStarts.length && alive < target * 0.7 ? SC.rushEvery : SC.spawnEvery + (SC.rushEvery - SC.spawnEvery) * ph.rush; }
      } else if (this.graph && walking(s) && alive > target + 2 && s.fadeDir === 0 && s.ko < 0 && s.chase <= 0 && !s.way && Math.hypot(s.x - p.x, s.z - p.z) > K.spawnMin && this.outOfSight(s.x, s.z)) { s.fadeDir = -1; alive--; } // too many: the farthest strollers drift off, once nobody is looking
      this.xs[i] = s.x + s.offX; this.zs[i] = s.z + s.offZ; this.liveFlags[i] = s.live; this.yaws[i] = s.yaw; this.speeds[i] = s.moving;
      this.company[i] = s.crew ? s.crew.id : s.partner >= 0 ? -1 - Math.min(i, s.partner) : 0;
      this.freeFlags[i] = s.live && !s.way && !s.crew && !s.dog && s.holdTill === 0 && s.chat <= 0 && s.cool <= 0 && !s.act && !s.ride && !s.phone && s.watch <= 0 && s.wave <= 0 && !(s.dest && ph.rush > 0.3);
    });

    this.grid.rebuild(this.xs, this.zs, this.liveFlags);
    findChatPairsGrid(this.xs, this.zs, this.freeFlags, this.grid, K.chat.dist, K.chat.chancePerSec * dt * (packed ? N.chat : 1), this.rng, this.near).forEach(([a, b]) => {
      this.startChat(a, b, K.chat.minSec + this.rng() * (K.chat.maxSec - K.chat.minSec));
    });

    this.time += dt;
    this.writeTick++;
    if ((this.socialT -= dt) <= 0) { this.socialT = SO.tickSec; this.socialTick(p); }
    for (const [key, w] of this.doorways) if (w.until < this.time) this.doorways.delete(key);
    for (const [i, end] of this.startledUntil) if (end <= this.time) this.startledUntil.delete(i);
    this.view.aim(this.scene);
    const eye = this.view.eye ?? p;
    let made = false;
    this.st.forEach((s, i) => {
      if (!s.live) {
        if (!this.cleared[i]) { this.write(s, i, this.people.level(i)); this.cleared[i] = 1; }
        this.owed[i] = 0;
        return;
      }
      const x = s.x + s.offX, z = s.z + s.offZ, d = Math.hypot(x - eye.x, z - eye.z);
      let held = this.promoted.has(i);
      const closed = this.closedRoad?.(x, z);
      if (held && closed) { this.release(i); held = false; }
      const seen = !closed && (held || this.view.sees(x, this.circles[i]!.y0, z));
      if (this.hyper && d < NEAR.near + (held ? NEAR.band : 0) && (held || (seen && !made && this.promoted.size < NEAR.bodies - NEAR.spare))) { made ||= !held; held = !!this.promote(i, NEAR.holdSec); } // a full body, one new one a frame
      const was = this.people.level(i), level = levelAt(d, was, this.lodNear);
      const isMobileLod = this.lodNear < K.lod.near;
      const every = held || d < K.lod.fullRate ? 1 : s.act?.role === "queue" && !s.moving ? 3 : seen && level === 1 ? (packed ? 2 : 1) : seen && d < this.lodNear ? 2 : packed ? (seen ? 4 : 6) : isMobileLod ? 4 : 3; // someone standing in line hardly moves
      this.owed[i]! += dt;
      if (!seen && !this.cleared[i]) { this.people.hide(i); if (s.rideIdx >= 0) this.rides.unseen(s.rideIdx); this.cleared[i] = 1; }
      if ((i + this.writeTick) % every !== 0 && !(seen && this.cleared[i])) return; // not their turn, unless they just came into view
      const step = Math.min(this.owed[i]!, K.lod.maxStep);
      this.owed[i] = 0;
      if (this.promoted.get(i)?.body.acting) { // held for the scene, still turning to whoever is talking to them
        s.moving = s.cur = 0;
        if (s.watch > 0) { s.watch -= step; s.yaw = smoothYaw(s.yaw, Math.atan2(s.watchX - s.x - s.offX, s.watchZ - s.z - s.offZ), step); }
      } else this.step(s, i, step, p);
      this.circles[i]!.y0 = this.feetOf(s);
      if (!seen) return;
      this.write(s, i, level);
      this.cleared[i] = 0;
    });
    this.tickGames(dt);
    this.rides.owner.forEach((o, k) => { const q = this.st[o]; if (o >= 0 && !(q?.live && q.ride && q.rideIdx === k)) this.rides.hide(k); });
    for (const [i, q] of this.promoted) if (!this.st[i]!.live || (!q.body.acting && this.time > q.until)) this.release(i);
    this.people.flush();
  }

  private step(s: Student, i: number, dt: number, p: { x: number; z: number }): void {
    s.cool = Math.max(0, s.cool - dt);
    if (s.react && (s.react.delay -= dt) <= 0) this.beginReaction(i, s, s.react);
    if (s.lookT > 0 && (s.lookT -= dt) <= 0 && s.again > 0) s.againT = K.gaze.againDelay; // a double-take comes back to the same thing
    if (s.againT > 0 && (s.againT -= dt) <= 0) { s.lookT = s.again; s.again = 0; }
    if (s.ko >= 0) { // flying, then lying there, then getting up angry
      const flying = knockAt(s.move, s.ko, s.rest).q < 1;
      s.ko += dt;
      if (flying) {
        const x = s.x + s.vx * dt, z = s.z + s.vz * dt;
        if (this.walkable(x + s.offX, z + s.offZ, this.floorAt(x + s.offX, z + s.offZ))) { s.x = x; s.z = z; } // a wall stops the flight
      }
      if (knockAt(s.move, s.ko, s.rest).done) {
        s.ko = -1;
        if (s.diving) { s.diving = false; s.cool = K.chat.cooldownSec; } // only ducked: brush off and carry on
        else if (!s.home && this.rng() < K.flee.share) { s.flee = K.flee.sec; s.lookWho = -2; s.lookT = K.flee.look; this.onSpeak(i, "flee"); } // some run for it
        else s.chase = CONFIG.avatar.chase.sec; // the rest get angry
      }
      return;
    }
    if (s.fadeDir) {
      s.fade = Math.min(1, Math.max(0, s.fade + s.fadeDir * dt / CONFIG.schedule.fadeSec));
      if (s.fadeDir > 0 && s.fade >= 1) s.fadeDir = 0;
      if (s.fadeDir < 0 && s.fade <= 0) { if (s.partner >= 0) this.endChat(i); s.live = false; s.fadeDir = 0; return; }
    }
    if (s.way) return this.crossDoor(s, dt);
    if (s.chase > 0) return this.chase(s, dt, p);
    if (s.flee > 0) return this.flee(s, i, dt, p);
    if (s.act) return this.stepAct(s, i, dt);
    if (s.homing) return this.goHome(s, dt);
    if (this.playerPunching() && Math.hypot(s.x + s.offX - p.x, s.z + s.offZ - p.z) < CONFIG.avatar.punch.reach) { s.moving = s.cur = 0; return; }
    s.gazeIn -= dt;
    if (s.gazeIn <= 0) { // an idle glance: not while busy with a phone, a chat, a game or a ride
      const oddNear = this.playerOdd() && Math.hypot(p.x - s.x, p.z - s.z) < K.gaze.range;
      s.gazeIn = (K.gaze.every[0] + this.rng() * (K.gaze.every[1] - K.gaze.every[0])) * (oddNear ? K.gaze.oddEvery : 1);
      if (s.lookT <= 0 && s.againT <= 0 && s.watch <= 0 && s.chat <= 0 && !s.phone && !s.ride && !s.act && !s.homing) {
        const crew = s.crew?.members, mate = crew ? crew[(crew.indexOf(i) + 1) % crew.length]! : -1, n = this.grid.query(this.xs[i]!, this.zs[i]!, K.gaze.passRange, this.near);
        const g = pickGaze(i, this.xs, this.zs, this.liveFlags, s.yaw, p, this.playerOdd(), mate, K.gaze, this.rng, this.near, n);
        if (g) { s.lookWho = g.who; s.lookT = g.sec; s.again = g.again ? g.sec * 0.7 : 0; }
      }
    }
    if (s.grudge > 0) { // still wary of the player who knocked them down: a stare and a line when they come close
      s.grudge -= dt;
      const d = Math.hypot(s.x - p.x, s.z - p.z), r = grudgeRadius(s.grudge, K.memory.sec, K.memory.range);
      if (d < r) {
        if (!s.grudgeSaid) { s.grudgeSaid = true; this.onSpeak(i, "grudge"); }
        if (s.lookT <= 0 || s.lookWho === -2) { s.lookWho = -2; s.lookT = Math.max(s.lookT, 0.6); }
      } else if (d > r * 1.5) s.grudgeSaid = false;
    }
    if (this.scare(s, i, dt, p)) return;
    let moving = 0, hold = false;
    let y0 = this.floorAt(s.x, s.z);
    const yaw0 = s.yaw, cur0 = s.cur;
    s.gestT = Math.max(0, s.gestT - dt); s.hurry = Math.max(0, s.hurry - dt);
    if (s.oops > 0 && (s.oops -= dt) <= 0) { s.phone = 1; s.phoneT = K.phone.minSec; this.onSpeak(i, "mistake"); } // the wave was for someone else: study the phone
    const lead = s.chat <= 0 && s.watch <= 0 ? this.leadOf(s, i) : null;
    if (s.chat > 0) {
      const o = this.st[s.partner], d = o ? Math.hypot(o.x - s.x, o.z - s.z) : 0, apart = d > s.gap + 0.1;
      let step = false;
      if (s.met || s.away > 0 || s.chatT > 8 || !apart) s.chat -= dt; // the talk starts once they have reached each other
      s.chatT += dt;
      if (o && s.away > 0) { // off they go, for a moment
        s.away -= dt; s.heading = Math.atan2(s.x - o.x, s.z - o.z) + SO.bye.turn; s.yaw = smoothYaw(s.yaw, s.heading, dt); step = true;
      } else if (o) {
        s.yaw = smoothYaw(s.yaw, Math.atan2(o.x - s.x, o.z - s.z), dt);
        if (apart) { s.heading = Math.atan2(o.x - s.x, o.z - s.z); step = true; } // too far apart to talk: both step in
        else if (!s.met) { s.met = true; s.chatT = 0; if (s.salute) { s.gest = s.salute; s.gestT = SO.greet.sec; } }
      }
      if (s.chat <= 0) { if (!o || i < s.partner) this.wrapUp(i); else s.chat = 0.01; } // the first of the two decides when it is over
      hold = !step; // otherwise brake to a stop beside the partner
    } else {
      s.roam -= dt;
      if (s.watch > 0) { s.watch -= dt; s.yaw = smoothYaw(s.yaw, Math.atan2(s.watchX - s.x, s.watchZ - s.z), dt); hold = true; if (s.watch <= 0 && s.gossip) this.gossip(i, s); } // stopped to watch a fight
      else if (lead) hold = this.keepUp(s, i, lead, dt);
      else if (s.dest && this.graph) hold = this.follow(s, i, dt);
      else if (this.walks && s.spot) { // head for the next point on the sidewalk, waiting at the curb for the light
        let q = lanePose(this.walks, s.spot);
        if (Math.hypot(q.x - s.x, q.z - s.z) < 0.8) { s.spot = advance(this.walks, s.spot, 1.2, this.rng); q = lanePose(this.walks, s.spot); }
        s.heading = Math.atan2(q.x - s.x, q.z - s.z);
        hold = !this.mayCross(s, q);
      } else if (s.roam <= 0) this.turn(s);
    }
    if (s.dodge > 0) { s.dodge -= dt; s.heading = s.dodgeYaw; s.yaw = smoothYaw(s.yaw, s.dodgeYaw, dt * 4); hold = false; s.phone = 0; } // out of the way, fast
    if (s.phoneT > 0) s.phoneT -= dt; else s.phone = 0;
    if (!s.phone && !s.ride && s.chat <= 0 && s.watch <= 0 && this.rng() < K.phone.perSec * dt) { const r = this.rng(); s.phone = r < 0.5 || s.crew ? 1 : r < 0.8 ? 2 : 3; s.phoneT = K.phone.minSec + this.rng() * (K.phone.maxSec - K.phone.minSec); }
    if (s.phone === 3) hold = true; // stopped to check it
    s.wave = Math.max(0, s.wave - dt);
    if (s.crew && s.lookT <= 0 && !s.phone && s.crew.members.length > 1) { // friends look at whoever is talking, who looks around at them
      const c = s.crew.members, t = this.time - s.crew.t0, talker = c[Math.floor(t / CONFIG.avatar.chat.turnSec) % c.length]!;
      if ((Math.floor(t * 0.7) + i) % 3 !== 0) { s.lookWho = talker === i ? c[(c.indexOf(i) + 1) % c.length]! : talker; s.lookT = 0.5; }
    }
    const fast = Math.hypot(this.vel.x, this.vel.z) > K.notice.speed && Math.hypot(p.x - s.x, p.z - s.z) < K.notice.range;
    let gx = p.x, gz = p.z, gaze = fast; // what the head follows: a player tearing past, else whatever they are looking at
    if (!fast && s.lookT > 0) {
      if (s.lookWho === -2) gaze = true;
      else if (s.lookWho >= 0) { const q = this.st[s.lookWho]; if (q?.live) { gx = q.x + q.offX; gz = q.z + q.offZ; gaze = true; } else s.lookT = 0; }
      else if (s.lookWho === UP) { gx = s.x + Math.sin(s.yaw) * 9; gz = s.z + Math.cos(s.yaw) * 9; gaze = true; }
      else { gx = s.lookX; gz = s.lookZ; gaze = true; }
    }
    s.glance += ((gaze ? glanceToward(s.yaw, s.x, s.z, gx, gz, K.notice.turn) * 0.8 : 0) - s.glance) * Math.min(1, dt * 5); // heads turn to a player or ride tearing past, or to where something just happened
    let nodTo = 0; // and tip the head down at something low (a squirrel) or up at something high
    if (gaze) {
      const tgtY = fast || s.lookWho === -2 ? this.playerEye() : s.lookWho === -1 ? this.floorAt(gx, gz) + 0.9 : -Infinity;
      if (!fast && s.lookWho === UP) nodTo = -K.gaze.maxUp;
      else if (Number.isFinite(tgtY)) nodTo = gazePitch(this.floorAt(s.x, s.z) + K.gaze.head * s.scale, tgtY, Math.hypot(gx - s.x, gz - s.z), K.gaze.maxDown, K.gaze.maxUp);
    }
    s.gazeNod += (nodTo - s.gazeNod) * Math.min(1, dt * 5);
    s.wait = hold && s.chat <= 0;
    // Ease into the pace and brake at a curb or a chat; the gait follows the eased pace, so the feet stay planted through both.
    const face = facingScale(s.heading - s.yaw, K.motion.facing); // facing off their way: slow down, or stand and turn first
    const want = s.dodge > 0 ? K.dodge.speed : hold ? 0 : lead ? s.pull * face : s.speed * (s.chat > 0 ? (s.away > 0 || s.salute ? SO.greet.approach : K.chat.approach) : s.hurry > 0 ? SO.door.hurry : 1) * (1 + K.rain.slow * Math.min(1, this.rain())) * (1 - K.snow.slow * Math.min(1, this.snow())) * face
      * (s.ride ? 1 : paceDrift(this.time, s.dest ? s.dest.x * 0.173 + s.dest.z * 0.311 : i * 1.7, K.motion.drift.amp, K.motion.drift.hz)) // walkers sharing a goal share a wobble, so friends keep step
      * (s.dest && !s.ride ? hurryMul(this.phase.rush, K.motion.hurry, 0.5 + 0.5 * s.pace) : 1);
    s.cur = s.cur > want ? Math.max(want, s.cur - K.decel * dt) : Math.min(want, s.cur + K.accel * dt);
    if (!hold && s.cur < 0.05 && s.chat <= 0 && face < 1) s.yaw = smoothYaw(s.yaw, s.heading, dt); // pivot on the spot
    if (s.cur > 0) {
      const distance = s.cur * dt, hd = s.dest && s.chat <= 0 && s.dodge <= 0 && !lead ? this.around(s) : s.heading;
      const x = s.x + Math.sin(hd) * distance, z = s.z + Math.cos(hd) * distance;
      const y = this.floorAt(x, z);
      if (s.inWall > 0 ? this.open(x, z, y) : this.canCross(s, x, z, y0, y, distance) && this.walkable(x, z, y)) {
        s.x = x; s.z = z;
        y0 = y;
        s.stuck = Math.max(0, s.stuck - dt * 2); // moving again: the blockage was brief
        if (s.chat <= 0) s.yaw = smoothYaw(s.yaw, hd, dt);
        moving = s.cur;
      } else if (s.dodge > 0) {
        s.dodge = 0; // a wall where they were going: stop trying
      } else if (s.chat > 0) {
        s.cur = 0; // blocked on the way to their partner: talk from here
      } else if (lead) {
        s.cur = 0; s.file = SO.crew.fileSec; // something in the way: fall in behind, or go alone
        if ((s.stuck += dt) > SO.crew.stuckSec) { s.stuck = 0; this.leaveCrew(i); }
      } else if (s.dest) {
        s.cur = 0;
        s.stuck += dt;
        if (s.stuck > CONFIG.schedule.stuckSec && s.dest.door && Math.hypot(s.dest.x - s.x, s.dest.z - s.z) < SO.door.near) this.enterWay(s, s.dest.door, false); // a step from the door: squeeze in
        else if (s.stuck > CONFIG.schedule.stuckSec && !s.fadeDir && (this.outOfSight(s.x, s.z) || s.stuck > CONFIG.schedule.stuckSec * 4)) { s.fadeDir = -1; this.markBad(s.x, s.z); } // boxed in: gone once nobody is looking, and nobody starts from here again
      } else if (s.spot) {
        s.cur = 0;
        s.spot = { ...s.spot, dir: s.spot.dir > 0 ? -1 : 1 }; // something in the way: go back
      } else {
        s.cur = 0;
        this.turn(s);
      }
    }
    s.idle = moving < CONFIG.avatar.idleBelow ? s.idle + dt : 0;
    const ease = 1 - Math.exp(-CONFIG.avatar.inputRate * dt); // smoothed, so a dead stop or a sharp corner does not jerk the lean for a frame
    s.acc += ((s.cur - cur0) / dt - s.acc) * ease;
    s.yawRate += (Math.atan2(Math.sin(s.yaw - yaw0), Math.cos(s.yaw - yaw0)) / dt - s.yawRate) * ease;
    // Keep the separation and sidestep offsets on walkable terrain.
    const sep = this.push;
    separationPushGrid(i, this.xs, this.zs, this.grid, K.sepRadius, this.near, sep, this.company);
    keepRightPush(i, this.xs, this.zs, this.yaws, this.speeds, this.grid, K.flow, this.near, this.keep);
    if (s.grudge > 0) { berthPush(s.x + s.offX, s.z + s.offZ, p.x, p.z, grudgeRadius(s.grudge, K.memory.sec, K.memory.range), K.memory.berth, this.wary); this.keep.x += this.wary.x; this.keep.z += this.wary.z; } // wary of the player: give them room
    const side = sidestepTarget(s.x + s.offX, s.z + s.offZ, p.x, p.z, this.vel.x, this.vel.z, K.sidestep.radius, K.sidestep.minSpeed, K.sidestep.offset);
    let tx = sep.x * K.sepStrength + side.x + this.keep.x, tz = sep.z * K.sepStrength + side.z + this.keep.z;
    if (moving > 0.5 && s.chat <= 0 && !lead) { tx += Math.cos(s.yaw) * s.lane * K.lane; tz -= Math.sin(s.yaw) * s.lane * K.lane; } // each walker keeps their own side of the walk, so a crowd spreads across it instead of single file
    const m = Math.hypot(tx, tz);
    if (m > K.offsetMax) { tx *= K.offsetMax / m; tz *= K.offsetMax / m; }
    const k = Math.min(1, dt * K.offsetRate);
    let ox = (tx - s.offX) * k, oz = (tz - s.offZ) * k;
    const om = Math.hypot(ox, oz), slide = K.slide * dt;
    if (om > slide) { ox *= slide / om; oz *= slide / om; } // drift sideways at a walking pace at most, so no one skates
    const offX = s.offX + ox, offZ = s.offZ + oz;
    const x = s.x + offX, z = s.z + offZ;
    const y = offX || offZ ? this.floorAt(x, z) : y0;
    const safe = this.canCross(s, x, z, y0, y, Math.hypot(offX, offZ)) && this.walkable(x, z, y);
    if (safe) { s.offX = offX; s.offZ = offZ; } else { // a wall or a curb: ease back toward the route if that spot is open, else snap to it
      const f = 1 - Math.min(1, dt * 8), bx = s.offX * f, bz = s.offZ * f, by = this.floorAt(s.x + bx, s.z + bz);
      const ok = (bx || bz) && this.canCross(s, s.x + bx, s.z + bz, y0, by, Math.hypot(bx, bz)) && this.walkable(s.x + bx, s.z + bz, by);
      s.offX = ok ? bx : 0; s.offZ = ok ? bz : 0;
    }
    s.phase = advancePhase(s.phase, moving, dt, s.ride ? CONFIG.rideModel.bike.metersPerCrank : strideLen(moving, s.style.stride)); // a rider's phase is the crank angle
    if (lead && s.crew?.inStep && moving > 0.5) s.phase += Math.atan2(Math.sin(lead.phase - s.phase), Math.cos(lead.phase - s.phase)) * Math.min(1, dt * SO.crew.sync); // friends fall into step
    s.rolled += moving * dt;
    s.moving = moving;
  }

  private buildLawn(lawn: LawnRT, index: number): void {
    let sample = 0;
    const random = (): number => rand01(K.seed + index, sample++);
    const offWalks = (x: number, z: number): boolean => !this.graph || nearestNode(this.graph, x, z, 4) < 0;
    const sc = (lawn.sc = lawnScene(lawn.poly, lawn.games, K.lawn.court, K.lawn.blanketArea, K.lawn.chairArea, (x, z) => offWalks(x, z) && !onGameLawn(x, z), random, offWalks)); // a snowball fight never meets the fair weather games
    lawn.groups = sc.groups.map((g) => ({ born: 0, t0: 0, a0: 0, until: 0, byes: 0, ...g, ev: { from: 0, to: 1, t0: 0, dur: 0.01, rx: 0, rz: 0, cx: 0, cz: 0, jump: false }, members: new Array<number>(g.n).fill(-1), spread: 0 }));
    lawn.owner = new Array<number>(sc.spots.length).fill(-1);
  }

  /** Someone who stopped to watch turns to another who did, and they go over it. */
  private gossip(i: number, s: Student): void {
    s.gossip = false;
    if (this.rng() > SO.gossip.odds || s.partner >= 0) return;
    const n = this.grid.query(this.xs[i]!, this.zs[i]!, SO.gossip.range, this.near);
    for (let k = 0; k < n; k++) {
      const j = this.near[k]!, q = this.st[j]!;
      if (j === i || !q.gossip || !q.live || q.act || q.ride || q.partner >= 0 || q.ko >= 0 || q.chase > 0 || q.flee > 0) continue;
      this.leaveCrew(i); this.leaveCrew(j);
      this.startChat(i, j, K.chat.minSec + this.rng() * (K.chat.maxSec - K.chat.minSec));
      this.onSpeak(i, "gossip");
      return;
    }
  }

  /** People who know each other, coming the other way: some just wave in passing. Others see each other from far off, wave, and walk up for a proper hello, and now and then the wave was for somebody else. */
  private greet(): void {
    const N = K.notice, G = SO.greet;
    for (let a = 0; a < this.st.length; a++) {
      const A = this.st[a]!;
      if (!A.live || A.act || A.ride || A.wave > 0 || A.moving < 0.8 || A.phone === 2 || A.partner >= 0) continue;
      const near = this.grid.query(this.xs[a]!, this.zs[a]!, G.range, this.near), sin = Math.sin(A.yaw), cos = Math.cos(A.yaw);
      for (let k = 0; k < near; k++) {
        const b = this.near[k]!;
        if (b <= a) continue;
        const B = this.st[b]!, dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
        if (!B.live || B.act || B.ride || B.wave > 0 || B.moving < 0.8 || B.phone === 2 || B.partner >= 0) continue;
        if (sin * Math.sin(B.yaw) + cos * Math.cos(B.yaw) > -0.3) continue; // only people heading toward each other
        if (d <= N.waveRange) { if (this.rng() > N.waveChance) continue; A.wave = B.wave = N.waveSec; break; }
        if (dx * sin + dz * cos < d * 0.7 || !this.freeFlags[a] || !this.freeFlags[b] || this.rng() > G.odds) continue;
        A.wave = B.wave = N.waveSec;
        if (this.rng() < G.mistake) B.oops = G.mistakeSec;
        else {
          this.onSpeak(a, "hail");
          if (this.rng() < G.stop) { const salute = this.rng() < G.hug ? "hug" as const : "bump" as const; this.startChat(a, b, K.chat.minSec + this.rng() * (K.chat.maxSec - K.chat.minSec), salute, G.gap[salute]); }
        }
        break;
      }
    }
  }

  /** Twice a second: benches and lawn props near the player, and the lawn scenes that wake up after 4pm. */
  private refreshScenes(p: { x: number; z: number }): void {
    this.greet();
    if (this.footing && this.footing.version !== this.footed) { this.footed = this.footing.version; this.seatOk.fill(undefined); } // more is known about the ground: look at the bench spots again
    const benches: Prop[] = [];
    this.seats.forEach((q, k) => {
      if (Math.hypot(q.x - p.x, q.z - p.z) > K.seats.range) return;
      if (this.seatOk[k] === undefined && this.terrainAt(q.x, q.z)) this.seatOk[k] = !nearHoleBox(HOLES, q.x, q.z, CONFIG.terrain.holeBenchClear) && (q.own ? this.open(q.x, q.z, q.y ?? 0) : this.level(q.x, q.z, q.yaw));
      if (this.seatOk[k] && !q.own && !this.closedRoad?.(q.x, q.z)) benches.push({ x: q.x, y: this.floorAt(q.x, q.z), z: q.z, yaw: q.yaw });
    });
    this.props.benches.set(benches);
    this.seatResidents(p);
    const blankets: Prop[] = [], chairs: Prop[] = [], nets: Prop[] = [], snowmen: Prop[] = [], snowing = this.snow() > K.snow.from;
    this.lawns.forEach((lawn, index) => {
      const near = Math.hypot(lawn.cx - p.x, lawn.cz - p.z) < K.lawn.range;
      if (!near) return;
      if (!lawn.sc) this.buildLawn(lawn, index);
      const sc = lawn.sc!;
      let bi = 0, ci = 0, ni = 0;
      sc.groups.forEach((g, gi) => {
        const spread = lawn.groups[gi]!.spread, there = spread > 0.03;
        const b = g.kind === "ground" ? sc.blankets[bi++] : undefined, c = g.kind === "chair" ? sc.chairs[ci++] : undefined, n = g.kind === "volley" ? sc.nets[ni++] : undefined;
        const item = b ?? c ?? n;
        if (!item || (!c && !there) || this.closedRoad?.(item.x, item.z)) return;
        const out = { x: item.x, y: this.floorAt(item.x, item.z), z: item.z, yaw: item.yaw };
        if (b) (snowing ? snowmen : blankets).push({ ...out, y: out.y + 0.02, scale: spread, tint: b.color }); // a picnic spot builds a snowman instead
        else if (c) chairs.push(out);
        else if (!snowing) nets.push({ ...out, scale: spread });
      });
    });
    this.furnitureSeats = benches.slice(0, this.props.benches.max).flatMap((b) => benchSeats(b, CONFIG.furniture.crowdBenchHeight));
    for (const chair of chairs.slice(0, this.props.chairs.max)) this.furnitureSeats.push({ ...chair, kind: "chair", height: CONFIG.furniture.lawnChairHeight });
    const signs: Prop[] = [];
    this.st.forEach((q) => { if (q.live && q.act?.kind === "protest" && q.act.stage === "on" && q.fade > 0 && q.ko < 0) signs.push({ x: q.x + Math.sin(q.yaw) * 0.45, y: this.floorAt(q.x, q.z), z: q.z + Math.cos(q.yaw) * 0.45, yaw: q.yaw, tint: q.act.slot % this.props.signs.length }); });
    this.props.signs.forEach((set, k) => set.set(signs.filter((q) => q.tint === k)));
    this.props.blankets.forEach((set, k) => set.set(blankets.filter((q) => q.tint === k))); this.props.chairs.set(chairs); this.props.nets.set(nets); this.props.snowmen.set(snowmen);
  }

  /** Every frame: who is in each lawn group, how far its blanket or net is spread, and the ball or disc: whose hands it is in, or where it is flying. */
  private tickGames(dt: number): void {
    const balls: Prop[] = [], discs: Prop[] = [], H = K.lawn.holdSec, snowing = this.snow() > K.snow.from, thrown = snowing ? balls : discs; // in snow the thrown thing is a snowball
    this.lawns.forEach((lawn, l) => {
      if (!lawn.sc) return;
      lawn.groups.forEach((g) => g.members.fill(-1));
      lawn.sc.spots.forEach((sp, k) => { const o = lawn.owner[k]!; if (o >= 0 && this.st[o]!.live && this.st[o]!.act?.key === l * 1000 + k) lawn.groups[sp.group]!.members[sp.slot] = o; });
      for (const g of lawn.groups) {
        const here = g.members.some((m) => m >= 0 && this.st[m]!.act?.stage !== "pack");
        g.spread += ((here ? 1 : 0) - g.spread) * Math.min(1, dt * 2.5);
        if (g.kind !== "volley" && g.kind !== "throw") continue;
        const live = g.members.map((m, slot) => (m >= 0 && this.st[m]!.fade >= 1 && this.st[m]!.act?.stage === "on" ? slot : -1)).filter((slot) => slot >= 0);
        if (live.length < 2) continue;
        const e = g.ev, at = (slot: number) => this.st[g.members[slot]!]!;
        if (g.kind === "volley") {
          if (this.time >= e.t0 + e.dur || !live.includes(e.from) || !live.includes(e.to)) {
            const from = live.includes(e.to) ? e.to : live[Math.floor(this.rng() * live.length)]!;
            const pool = live.filter((slot) => slot !== from && (slot < 3) !== (from < 3)); // over the net
            const to = pool.length ? pool[Math.floor(this.rng() * pool.length)]! : live.find((slot) => slot !== from)!;
            g.ev = { ...e, from, to, t0: this.time, dur: K.lawn.volleySec };
          }
          const a = at(g.ev.from), b = at(g.ev.to), pos = flight({ x: a.x, z: a.z }, { x: b.x, z: b.z }, Math.min(1, Math.max(0, (this.time - g.ev.t0) / g.ev.dur)), 1, 2.2);
          balls.push({ x: pos.x, y: this.floorAt(pos.x, pos.z) + pos.y, z: pos.z, yaw: this.time * 8 });
          continue;
        }
        // Frisbee: the holder keeps it a moment, throws to a spot just ahead of someone, who runs to it and catches (some leap), and holds it next.
        const fresh = e.cx === 0 && e.cz === 0;
        if (fresh || !live.includes(e.from) || !live.includes(e.to) || this.time >= e.t0 + e.dur) {
          const from = !fresh && live.includes(e.to) ? e.to : live[Math.floor(this.rng() * live.length)]!;
          g.ev = this.nextThrow(lawn, g, live, from, this.time + H[0] + this.rng() * (H[1] - H[0]));
        }
        const f = g.ev, h = at(f.from);
        if (this.time < f.t0) thrown.push({ x: h.x + Math.sin(h.yaw) * 0.35, y: this.floorAt(h.x, h.z) + 1.0, z: h.z + Math.cos(h.yaw) * 0.35, yaw: h.yaw }); // held
        else { const pos = flight({ x: f.rx, z: f.rz }, { x: f.cx, z: f.cz }, Math.min(1, (this.time - f.t0) / f.dur), 1.3, 0.7); thrown.push({ x: pos.x, y: this.floorAt(pos.x, pos.z) + pos.y, z: pos.z, yaw: this.time * 14 }); }
      }
    });
    this.props.balls.set(balls); this.props.discs.set(discs);
  }

  /** The next frisbee throw: to someone other than `from`, aimed 2.5 to 4.5 m beyond where they stand, on the lawn, so they must run (or leap) for it. */
  private nextThrow(lawn: LawnRT, g: Group, live: number[], from: number, t0: number): Flight {
    const pool = live.filter((slot) => slot !== from), to = pool[Math.floor(this.rng() * pool.length)]!, h = this.st[g.members[from]!]!, r = this.st[g.members[to]!]!;
    let cx = r.x, cz = r.z;
    for (let tries = 0; tries < 10; tries++) {
      const ang = this.rng() * 2 * Math.PI, len = 2.5 + this.rng() * 2, x = r.x + Math.sin(ang) * len, z = r.z + Math.cos(ang) * len;
      if (inPoly(x, z, lawn.poly) && Math.hypot(x - g.cx, z - g.cz) < K.lawn.court * 1.6 && this.walkable(x, z, this.floorAt(x, z))) { cx = x; cz = z; break; }
    }
    return { from, to, t0, dur: Math.max(K.lawn.throwSec, Math.hypot(cx - h.x, cz - h.z) / 9), rx: h.x, rz: h.z, cx, cz, jump: this.rng() < K.lawn.leapOdds };
  }

  /** Sits, talks or plays where they are. Picnickers lay the blanket down first and pack it up at the end. Frisbee players run to the catch. */
  private stepAct(s: Student, i: number, dt: number): void {
    const a = s.act!, g = a.g;
    s.cur = s.moving = s.acc = s.yawRate = 0; s.wait = false; s.idle += dt; s.chatT += dt; s.jumpY = s.jumpVy = 0;
    const split = !!g && hasSplit(g.n, this.time - g.born), ring = a.kind === "talk" && g && !g.tour ? circleSpot(a.slot, g.n, split, g.cx, g.cz, g.a0) : null, to = a.at ?? ring;
    s.gestT = Math.max(0, s.gestT - dt); s.wave = Math.max(0, s.wave - dt);
    let face = g && (a.kind === "talk" || a.kind === "volley" || a.kind === "throw") ? Math.atan2(g.cx - s.x, g.cz - s.z) : a.yaw;
    if (a.role === "queue") face += (rand01(K.seed + 6, i) - 0.5) * K.queue.turn;
    if (a.role === "work") face = a.yaw + Math.sin(this.time * 1.1) * CONFIG.campusEvents.blower.sweep; // side to side, moving no leaves in particular
    if (ring) face = Math.atan2(ring.fx - s.x, ring.fz - s.z);
    if (to) face = this.shuffle(s, to, dt, face);
    if (a.kind === "talk" && g && !g.tour) { // eyes on whoever is talking
      const who = this.st[g.members[speakerOf(a.slot, g.n, Math.floor((this.time - g.t0) / CONFIG.avatar.chat.turnSec), split)] ?? -1];
      s.glance += ((who && who !== s ? glanceToward(s.yaw, s.x, s.z, who.x, who.z, K.notice.turn) * 0.8 : 0) - s.glance) * Math.min(1, dt * 5);
    }
    if (g?.tour && a.slot === 0) face = a.yaw + Math.sin(this.time * 0.4 + i) * 1.3; // the guide looks around the crowd
    if (a.kind === "throw" && g && a.stage === "on") face = this.stepThrow(s, dt, a, g, face);
    if (a.kind === "protest" && (s.chant -= dt) <= 0) { s.chant = K.protest.chantEvery[0] + this.rng() * (K.protest.chantEvery[1] - K.protest.chantEvery[0]); this.onSpeak(i, "chant"); }
    s.yaw = smoothYaw(s.yaw, face, dt);
    s.phase = advancePhase(s.phase, s.moving, dt, strideLen(s.moving, s.style.stride));
    s.cur = s.moving;
    const picnic = a.kind === "ground" || a.kind === "chair", over = this.time >= (a.kind === "talk" && g ? g.until : a.until) || (a.key >= 0 && this.phase.lawn < 0.04);
    if (over && a.kind === "talk" && g && g.byes > 0) { if (a.slot === 0) { g.byes--; g.until = this.time + SO.bye.circleSec; this.onSpeak(i, "bye"); } return; } // nobody ever just leaves
    if (a.stage === "setup" && this.time >= a.until) { a.stage = "on"; a.until = this.time + K.lawn.sitSec[0] + this.rng() * (K.lawn.sitSec[1] - K.lawn.sitSec[0]); }
    else if (a.stage === "on" && over) { if (picnic) { a.stage = "pack"; a.until = this.time + K.lawn.packSec; } else this.leaveAct(s, i); }
    else if (a.stage === "pack" && this.time >= a.until) this.leaveAct(s, i);
  }

  /** Walks someone standing around the last few steps to their place. Returns the yaw to face. */
  private shuffle(s: Student, to: { x: number; z: number }, dt: number, face: number): number {
    const dx = to.x - s.x, dz = to.z - s.z, d = Math.hypot(dx, dz);
    if (d < 0.1) return face;
    const speed = Math.min(d > 3 ? CONFIG.campusEvents.walkInSpeed : SO.circle.speed, d / dt), x = s.x + (dx / d) * speed * dt, z = s.z + (dz / d) * speed * dt;
    const y = this.floorAt(x, z);
    if (!this.walkable(x, z, y) || !this.canCross(s, x, z, this.floorAt(s.x, s.z), y, speed * dt)) { // stands where the way ends; if that is not at the event, gives up on it
      if (s.act?.event && (s.stuck += dt) > CONFIG.campusEvents.giveUpSec) { s.stuck = 0; s.act.until = 0; }
      return face;
    }
    s.x = x; s.z = z; s.moving = speed; s.idle = 0;
    return d > 0.7 ? Math.atan2(dx, dz) : face;
  }

  /** A frisbee player: the catcher runs to the landing point (and some leap), the thrower turns to it. Returns the yaw to face. */
  private stepThrow(s: Student, dt: number, a: Act, g: Group, face: number): number {
    const e = g.ev, flying = this.time >= e.t0 && this.time < e.t0 + e.dur;
    if (a.slot === e.from) return Math.atan2(e.cx - s.x, e.cz - s.z);
    if (a.slot !== e.to || !flying) return face;
    const remain = e.t0 + e.dur - this.time, d = Math.hypot(e.cx - s.x, e.cz - s.z);
    if (d > 0.15) {
      const speed = Math.min(K.lawn.runMax, d / Math.max(0.15, remain - 0.1)), step = Math.min(d, speed * dt), x = s.x + ((e.cx - s.x) / d) * step, z = s.z + ((e.cz - s.z) / d) * step;
      if (this.walkable(x, z, this.floorAt(x, z))) { s.x = x; s.z = z; s.moving = speed; }
      face = d > 0.4 ? Math.atan2(e.cx - s.x, e.cz - s.z) : Math.atan2(e.rx - s.x, e.rz - s.z);
    } else face = Math.atan2(e.rx - s.x, e.rz - s.z);
    const u = (this.time - (e.t0 + e.dur - K.lawn.leapSec)) / K.lawn.leapSec;
    if (e.jump && u > 0 && u < 1) { s.jumpY = K.lawn.leapHeight * 4 * u * (1 - u); s.jumpVy = 3 * (1 - 2 * u); }
    return face;
  }

  /** After a knockdown and a chase: walk back to the bench, blanket, chair or game spot they were at. */
  private returnPost(s: Student): void {
    const { act, x, z } = s.post!, g = this.graph;
    s.post = null;
    let path: number[] = [];
    if (g) { const a = nearestNode(g, s.x, s.z, 60), b = nearestNode(g, x, z, 60); path = a >= 0 && b >= 0 ? shortestPath(g, a, b) ?? [] : []; }
    Object.assign(s, { path, pi: 0, spot: null, dest: { x, z, building: "", seat: act.seat, act: act.key >= 0 ? act : null, back: true } });
  }

  /** The heading to walk so a trash can, tree or lamp post ahead is gone around instead of walked into: the wanted heading if the next step is open, else the nearest open one to the side (each person has a favorite side, so a crowd splits). */
  private around(s: Student): number {
    const open = (h: number): boolean => { const x = s.x + Math.sin(h) * K.avoid.look, z = s.z + Math.cos(h) * K.avoid.look; return this.walkable(x, z, this.floorAt(x, z)); };
    if (open(s.heading)) return s.heading;
    const side = s.pace > 0.5 ? 1 : -1;
    for (const off of K.avoid.turns) for (const sign of [side, -side]) if (open(s.heading + off * sign)) return s.heading + off * sign;
    return s.heading;
  }

  /** Walks the route node by node, then to the door. Returns true to hold still (at a curb, or while stepping inside). */
  private follow(s: Student, i: number, dt: number): boolean {
    const g = this.graph!;
    while (s.pi < s.path.length && Math.hypot(g.xs[s.path[s.pi]!]! - s.x, g.zs[s.path[s.pi]!]! - s.z) < 1) s.pi++;
    if (s.ride && s.pi >= s.path.length) { s.ride = null; s.speed = K.speedMin + s.pace * (K.speedMax - K.speedMin); } // park the bike before the last stretch to the door
    const last = s.pi >= s.path.length, tx = last ? s.dest!.x : g.xs[s.path[s.pi]!]!, tz = last ? s.dest!.z : g.zs[s.path[s.pi]!]!;
    if (last && Math.hypot(tx - s.x, tz - s.z) < CONFIG.schedule.enterReach) {
      const d = s.dest!, seat = d.seat >= 0 ? this.seats[d.seat] : null;
      if (d.act) { // at the lawn spot, or back at it after a fight
        const a = d.act, picnic = a.kind === "ground" || a.kind === "chair", dur = K.lawn.sitSec[0] + this.rng() * (K.lawn.sitSec[1] - K.lawn.sitSec[0]);
        Object.assign(s, { x: d.x, z: d.z, offX: 0, offZ: 0, yaw: a.yaw, cur: 0, ride: null, path: [] });
        s.act = d.back ? { ...a, stage: "on", until: Math.max(a.until, this.time + 20) } : { ...a, stage: picnic ? "setup" : "on", until: this.time + (picnic ? K.lawn.setupSec : dur) };
        s.dest = null; s.phone = 0; s.phoneT = 0;
      } else if (seat) { // at the bench: sit down facing the walk
        Object.assign(s, { x: seat.x, z: seat.z, offX: 0, offZ: 0, yaw: seat.yaw, cur: 0, ride: null, path: [] });
        s.act = { kind: "bench", until: this.time + K.seats.sitMinSec + this.rng() * (K.seats.sitMaxSec - K.seats.sitMinSec), yaw: seat.yaw, slot: 0, g: null, key: -1, seat: d.seat, stage: "on" };
        s.dest = null;
      } else if (!this.holdDoor(s, i, dt)) { if (d.door) this.enterWay(s, d.door, false); else s.fadeDir = -1; } // at the door: in they go
      return true;
    }
    if (s.fadeDir < 0) return true;
    s.heading = Math.atan2(tx - s.x, tz - s.z);
    return !this.mayCross(s, { x: tx, z: tz });
  }

  /** At the door, about to go in: true while holding it for whoever is behind, who hurries up. The farther off they are, the less likely, and the longer it takes. */
  private holdDoor(s: Student, i: number, dt: number): boolean {
    const d = s.dest!, D = SO.door, waiting = (q: Student): boolean => q.live && q.dest !== null && q.dest !== d && !q.way && q.fadeDir === 0 && q.ko < 0 && !q.ride && q.dest.x === d.x && q.dest.z === d.z && q.pi >= q.path.length;
    if (s.holdTill === 0) {
      s.holdTill = -1;
      const n = this.grid.query(s.x, s.z, D.far, this.near);
      let who = -1, near = Infinity, count = 0;
      for (let k = 0; k < n; k++) { const j = this.near[k]!, m = Math.hypot(this.xs[j]! - s.x, this.zs[j]! - s.z); if (j === i || !waiting(this.st[j]!)) continue; count++; if (m < near) { near = m; who = j; } }
      if (who < 0 || this.rng() > holdOdds(near, count)) return false;
      s.holdTill = this.time + holdSec(near, count); s.lookWho = who;
      this.st[who]!.hurry = holdSec(near, count);
      if (near > D.near) { this.onSpeak(i, "holdDoor"); }
    }
    const q = this.st[s.lookWho];
    if (this.time > s.holdTill || !q || !waiting(q)) { if (q?.live && s.holdTill > 0) this.onSpeak(s.lookWho, "thanks"); s.holdTill = -1; return false; }
    if (d.door) this.doorways.set(`${d.door.at.x.toFixed(1)},${d.door.at.z.toFixed(1)}`, { door: d.door, until: this.time + D.open, free: this.time });
    s.lookT = 0.5; s.gest = "door"; s.gestT = 0.2; s.phone = 0;
    s.yaw = smoothYaw(s.yaw, Math.atan2(q.x - s.x, q.z - s.z), dt);
    return true;
  }

  private chase(s: Student, dt: number, p: { x: number; z: number }): void {
    const C = CONFIG.avatar.chase, P = CONFIG.avatar.punch, x0 = s.x + s.offX, z0 = s.z + s.offZ;
    const d = Math.hypot(p.x - x0, p.z - z0), yaw = Math.atan2(p.x - x0, p.z - z0);
    s.yaw = smoothYaw(s.yaw, yaw, dt);
    const waiting = s.swing === 0 && this.playerDown();
    if (!waiting) s.chase -= dt;
    s.moving = 0;
    if (s.grab > 0) { s.grab = Math.max(0, s.grab - dt); return; } // a beat after yanking the door, then they come for us
    if (this.playerInCar() && d < C.carReach) {
      // They fumble with the door for carGraceSec; a car that gets moving shakes them off and starts the count over.
      s.door = this.carSpeed() < C.carShakeSpeed ? s.door + dt : 0;
      s.chase = Math.max(s.chase, C.afterPullSec);
      if (s.door < C.carGraceSec) return;
      this.pullOut(x0, z0);
      s.door = 0;
      s.grab = C.grabSec;
      return;
    }
    s.door = 0;
    if (s.swing > 0) { // follow through of a swing that already landed
      s.swing = Math.max(0, s.swing - dt);
      if (s.swing === 0) { s.chase = 0; s.homing = s.home !== null; } // got even
    } else if (d < C.reach) {
      if (waiting) return; // standing over them
      // The hit lands on contact: waiting for a windup would let a running player slip away. The swing starts at its strike.
      s.move = Math.floor(this.rng() * P.moves.length);
      s.swing = s.chase = P.sec * (1 - P.windup);
      this.onHitBack(yaw, s.move);
    } else {
      const step = s.run * dt, x = s.x + Math.sin(yaw) * step, z = s.z + Math.cos(yaw) * step;
      if (this.walkable(x + s.offX, z + s.offZ, this.floorAt(x + s.offX, z + s.offZ))) { s.x = x; s.z = z; s.moving = s.run; }
    }
    s.phase = advancePhase(s.phase, s.moving, dt, strideLen(s.moving, s.style.stride));
    if (s.chase <= 0) this.settle(s); // done
  }

  /** Done chasing or fleeing: back to the closest stretch of sidewalk, or the seat they left. */
  private settle(s: Student): void {
    s.chase = 0; s.flee = 0; s.swing = 0; s.cur = 0; s.cool = K.chat.cooldownSec;
    if (s.post) this.returnPost(s);
    else if (this.walks) {
      let best = Infinity;
      for (const start of this.starts) {
        const q = lanePose(this.walks, start), far = Math.hypot(q.x - s.x, q.z - s.z);
        if (far < best) { best = far; s.spot = { ...start }; }
      }
    }
  }

  /** Hit and not keen to do it again: run from the player, around whatever is in the way, until far enough off or out of breath. */
  private flee(s: Student, i: number, dt: number, p: { x: number; z: number }): void {
    const F = K.flee, x0 = s.x + s.offX, z0 = s.z + s.offZ, step = s.run * F.speedMul * dt, y0 = this.floorAt(s.x, s.z);
    s.flee -= dt; s.moving = 0;
    if (s.flee <= 0 || Math.hypot(x0 - p.x, z0 - p.z) > F.far) return this.settle(s);
    const side = i % 2 === 0 ? 1 : -1;
    const open = (h: number): boolean => { const x = x0 + Math.sin(h) * K.avoid.look, z = z0 + Math.cos(h) * K.avoid.look; return this.walkable(x, z, this.floorAt(x, z)); };
    const h = fleeYaw(x0, z0, p.x, p.z, [0, 0.5 * side, -0.5 * side, 1 * side, -1 * side, 1.6 * side, -1.6 * side], open);
    if (h !== null) {
      s.yaw = smoothYaw(s.yaw, h, dt * 2);
      const x = s.x + Math.sin(h) * step, z = s.z + Math.cos(h) * step, y = this.floorAt(x + s.offX, z + s.offZ);
      if (this.canCross(s, x, z, y0, y, step) && this.walkable(x + s.offX, z + s.offZ, y)) { s.x = x; s.z = z; s.moving = s.run * F.speedMul; }
    }
    s.phase = advancePhase(s.phase, s.moving, dt, strideLen(s.moving, s.style.stride));
  }

  /**
   * The player coming at a walker: a bike or scooter makes them run sideways, or dive when it is nearly on them; anyone on foot shoving into them gets a line and a look.
   * Returns true when the person has gone down in a dive, so the rest of their step is skipped.
   */
  private scare(s: Student, i: number, dt: number, p: { x: number; z: number }): boolean {
    s.scare = Math.max(0, s.scare - dt);
    const D = K.dodge, B = K.bump, H = K.hit, x = s.x + s.offX, z = s.z + s.offZ, vx = this.vel.x, vz = this.vel.z;
    if (this.playerOnWheels() && s.ko < 0 && !s.ride && !s.diving && isBump(p.x, p.z, vx, vz, x, z, H.reach, H.minSpeed, H.closing)) { // run over: the ones who did not dodge in time
      this.knockDown(i, H.launch, Math.atan2(vx, vz), Math.min(1, Math.max(H.minPower, Math.hypot(vx, vz) / H.fullSpeed)));
      this.onRideHit(i);
      return true;
    }
    if (s.scare > 0 || s.act || s.ride) return false;
    if (this.playerOnWheels() && s.dodge <= 0) {
      const a = approach(p.x, p.z, vx, vz, x, z, D.minSpeed, D.ahead, D.lat, i % 2 === 0 ? 1 : -1);
      if (a) {
        if (rand01(K.seed + 11, i) >= D.nimble) { // too slow on the uptake: they gasp and look, and the bike gets them
          s.scare = D.cooldown; s.lookWho = -2; s.lookT = 0.8;
          this.onSpeak(i, "dodge");
          return false;
        }
        const dive = a.t < D.diveSec && a.lat < D.diveLat;
        const yaw = Math.atan2(a.dx, a.dz), ox = x + a.dx * 1.2, oz = z + a.dz * 1.2;
        const open = this.walkable(ox, oz, this.floorAt(ox, oz));
        if (open) {
          if (s.partner >= 0) this.endChat(i);
          s.scare = D.cooldown; s.watch = 0; s.phone = 0; s.wait = false;
          this.onSpeak(i, "dodge");
          if (dive) { s.diving = true; this.fall(i, D.move, yaw, 1); s.rest *= D.restMul; return true; }
          s.dodge = D.sec; s.dodgeYaw = yaw;
          return false;
        }
      }
    }
    if (s.moving > 0.3 && s.dodge <= 0 && isBump(p.x, p.z, vx, vz, x, z, B.reach, B.minSpeed, B.closing)) {
      s.scare = B.cooldown; s.watch = B.stopSec; s.watchX = p.x; s.watchZ = p.z; s.lookWho = -2; s.lookT = B.stopSec + 0.4;
      this.onSpeak(i, "bump");
    }
    return false;
  }

  private goHome(s: Student, dt: number): void {
    const door = s.home!.door();
    if (!door) { s.home = null; s.homing = false; return; } // somebody has the car again: walk it off
    const dx = door.x - s.x, dz = door.z - s.z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    s.yaw = smoothYaw(s.yaw, yaw, dt);
    s.moving = Math.min(s.run, CONFIG.avatar.chase.returnSpeed);
    const step = s.moving * dt, x = s.x + Math.sin(yaw) * step, z = s.z + Math.cos(yaw) * step;
    const open = d > CONFIG.avatar.chase.reach && this.walkable(x, z, this.floorAt(x, z));
    if (open) { s.x = x; s.z = z; s.offX = s.offZ = 0; } else { // at the door, or as close as the way allows
      s.home!.enter();
      s.home = null; s.homing = false; s.live = false;
    }
    s.phase = advancePhase(s.phase, s.moving, dt, strideLen(s.moving, s.style.stride));
  }

  private write(s: Student, i: number, level: Level = this.people.level(i)): void {
    const full = s.live ? this.promoted.get(i)?.body : undefined, rig = full ?? this.rig, x = s.x + s.offX, z = s.z + s.offZ;
    let hands: HandsKind | null = null;
    if (s.live) {
      rig.root.scaling.setAll(s.scale * (s.fade > 0 ? 1 : 0.001)); // pop in and out, no growing or shrinking
      const remaining = (this.startledUntil.get(i) ?? this.time) - this.time;
      const hop = CONFIG.squirrelActions.startleHeight * Math.sin(Math.PI * remaining / CONFIG.squirrelActions.startleSec);
      rig.place(x, hop + this.feetOf(s) + (s.ko >= 0 ? knockAt(s.move, s.ko, s.rest).y : 0) + s.jumpY, z, s.yaw);
      const turn = Math.floor(s.chatT / CONFIG.avatar.chat.turnSec), a = s.act, g = a?.g ?? null;
      const gT = this.time - (g?.t0 ?? s.crew?.t0 ?? 0), gTurn = Math.floor(gT / CONFIG.avatar.chat.turnSec); // the group's clock: seconds talking, and whose turn
      const seat = a && a.stage === "on" && (a.kind === "bench" || a.kind === "ground" || a.kind === "chair") ? a.kind : null;
      const sport = a && g && a.stage === "on" && (a.kind === "volley" || a.kind === "throw") ? a.kind : null;
      const ev = g?.ev, hit = K.lawn.hitSec;
      const wet = Math.min(1, this.rain()), caught = wet > K.rain.from && s.moving > 0.5 && rand01(K.seed + 3, i) < K.rain.cover;
      const brolly = caught && hasUmbrella(i), covered = caught && !brolly; // some have an umbrella, the rest hold a hand over their head, the others just get wet
      const phone = s.phone === 2 ? "call" : s.phone ? "look" : rand01(K.seed + 5, i) < (seat === "bench" ? K.phone.seated : a?.role === "queue" && s.moving < 0.1 ? K.queue.phone : 0) ? "look" : null; // some sitters and people in line are on a phone
      hands = s.gestT > 0 && s.gest ? s.gest : s.wave > 0 ? "wave" : a?.role === "work" ? "blower" : brolly ? "umbrella" : covered ? "cover" : phone;
      const k = sport && ev ? (a!.slot === ev.from && a!.kind === "throw" && this.time < ev.t0 ? 0.25 : a!.slot === ev.from ? Math.sin(Math.PI * Math.min(1, Math.max(0, (this.time - ev.t0) / hit))) : a!.slot === ev.to ? Math.min(1, Math.max(0, 1 - (ev.t0 + ev.dur - this.time) / hit)) : 0) : 0;
      rig.apply(s.ko >= 0 ? ragdollPose(s.move, s.ko, s.rest) : this.nodded(avatarPose({ mode: "walk", speed: s.moving, grounded: s.jumpY <= 0.01, vy: s.jumpVy, slide: false, ride: s.ride, seat, hands, glance: s.glance, cup: this.looks[i]!.cup > 0 && !covered, sip: this.looks[i]!.cup && !covered && s.moving < 2.5 ? Math.max(0, Math.sin(Math.PI * (((this.time + i * 3.1) % (9 + (i % 5))) / 1.6))) * (((this.time + i * 3.1) % (9 + (i % 5))) < 1.6 ? 1 : 0) : 0, play: sport ? { kind: sport, k } : null, phase: s.phase, time: this.time + i, climbT: 0,
        stride: strideLen(s.moving, s.style.stride), scale: s.scale, style: s.style, accel: s.acc, yawRate: s.yawRate, idleT: s.idle, wait: s.wait, seed: i,
        punchP: s.swing > 0 ? 1 - s.swing / CONFIG.avatar.punch.sec : null, punchMove: s.move,
        chat: a?.kind === "protest" ? { talk: (a.slot + Math.floor(this.time * 0.9)) % 3 !== 0, t: s.chatT % CONFIG.avatar.chat.turnSec } : a?.kind === "talk" && g ? { talk: g.tour ? a.slot === 0 : speakerOf(a.slot, g.n, gTurn, hasSplit(g.n, this.time - g.born)) === a.slot, t: gT - gTurn * CONFIG.avatar.chat.turnSec }
          : a?.role === "perform" ? { talk: true, t: gT % CONFIG.avatar.chat.turnSec } : a?.role === "mingle" || (a?.role === "queue" && !phone) ? { talk: (Math.floor(this.time / CONFIG.avatar.chat.turnSec) + a.slot) % 3 === 0, t: this.time % CONFIG.avatar.chat.turnSec }
          : s.crew ? { talk: s.crew.members[gTurn % s.crew.members.length] === i, t: gT - gTurn * CONFIG.avatar.chat.turnSec, walk: SO.crew.gesture } : s.chat > 0 ? { talk: (turn + (i < s.partner ? 0 : 1)) % 2 === 0, t: s.chatT - turn * CONFIG.avatar.chat.turnSec } : null }), s.gazeNod));
    } else {
      rig.root.scaling.setAll(0);
      rig.root.position.y = FAR;
    }
    if (s.live && s.ride && s.rideIdx >= 0) this.rides.place(s.rideIdx, x, this.floorAt(x, z), z, s.yaw, s.rolled, s.phase);
    if (!s.live) { this.people.hide(i); return; }
    // Parents first and once each: a forced computeWorldMatrix works out every joint above it again.
    rig.root.markAsDirty().computeWorldMatrix();
    for (const node of full ? (full.root.getDescendants(false) as TransformNode[]) : this.rigNodes) node.markAsDirty().computeWorldMatrix();
    const holding = hands === "look" || hands === "call";
    this.people.write(i, level, rig, { phone: holding, umbrella: hands === "umbrella" }, !!full);
  }

  dispose(): void { this.rides.dispose(); Object.values(this.props).flat().forEach((q) => q.dispose()); this.rig.dispose(); this.people.dispose(); this.promoted.forEach(({ body }) => body.dispose()); }
}
