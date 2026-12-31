// Draws both football teams: one rig is posed for each man in turn, and the crowd's renderer and the gear draw them all together.
import { Color3, HemisphericLight, StandardMaterial, Vector3, type AbstractMesh, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, gaitStyle, strideLen, type AvatarPose, type AvatarState } from "../player/avatarAnim";
import { heightScale, type Look } from "../player/character";
import { footballBallSpot, footballPose } from "../player/footballPose";
import { BODIES, SQUAD, type Body } from "../sim/footballBodies";
import type { FootballPlayer, FootballTeam, Position, Roster, Side } from "../sim/footballTypes";
import { FIELD_YAW, groundWorld, type Point } from "../sim/footballView";
import { FootballGear, playerLook } from "../world/footballGear";
import { levelAt, PeopleRenderer } from "./peopleRenderer";

const G = CONFIG.football.game, TURF = CONFIG.fieldGoal.turfY;
/** Held against the arm: where the ball is in the world, and the way it points. */
export interface HeldBall { at: Point; along: Point }
/** Who has the ball, who is reaching for it (an index into the bodies, -1 for nobody) and where it is, in the world. */
export interface BallNow { readonly holder: number; readonly at: Point; readonly tee?: Point } // tee: where a ball stands to be kicked

const squad = (r: Roster): FootballPlayer[] => [...r.offense, ...r.defense, r.kicker];

export class FootballPlayers {
  private readonly people: PeopleRenderer;
  private readonly gear: FootballGear;
  private readonly rig: Avatar;
  private readonly nodes: TransformNode[];
  private readonly looks: Look[] = [];
  private readonly pos: Position[] = [];
  private readonly phase = new Float32Array(BODIES);
  private readonly poses: (AvatarPose | undefined)[] = [];
  private readonly styles = Array.from({ length: BODIES }, (_, i) => gaitStyle(i + 1));
  private readonly lamp: HemisphericLight; // the floodlights on helmets and numbers, which they do not reach by themselves
  private readonly cloth: StandardMaterial | null; // skin and cloth, which they do
  private time = 0;
  /** The top of each helmet as drawn last, in the world. */
  readonly tops: Point[] = Array.from({ length: BODIES }, () => ({ x: 0, y: 0, z: 0 }));
  /** Of whoever holds the ball, as drawn last. */
  readonly held: HeldBall = { at: { x: 0, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } };

  constructor(scene: Scene, teams: readonly [FootballTeam, FootballTeam], rosters: readonly [Roster, Roster]) {
    const from = scene.getUniqueId(), men = rosters.map(squad), uniforms = [teams[0].home, teams[1].away] as const;
    men.forEach((list, side) => list.forEach((p, i) => { this.pos.push(p.pos); this.looks.push(playerLook(p.pos, p.heightCm, p.weightKg, 7919 * (i + 1) + p.number * 31 + teams[side as Side].id.length)); }));
    this.people = new PeopleRenderer(scene, this.looks, () => false, this.looks.map((_, i) => { const u = uniforms[i < SQUAD ? 0 : 1]; return { top: u.jersey, bottom: u.pants }; }));
    this.gear = new FootballGear(scene, BODIES);
    men.forEach((list, side) => list.forEach((p, i) => this.gear.dress(side * SQUAD + i, uniforms[side as Side], p.number, teams[side as Side].logo)));
    this.rig = new Avatar(scene, undefined, "crowd");
    this.nodes = this.rig.root.getDescendants(false) as TransformNode[];
    this.lamp = new HemisphericLight("footballFloodlight", new Vector3(0, 1, 0), scene);
    this.lamp.groundColor = Color3.White().scale(G.flood.below);
    const mine = scene.meshes.filter((m) => m.uniqueId > from), worn = (m: AbstractMesh) => m.material?.name === "crowd"; // skin and cloth share one material
    this.lamp.includedOnlyMeshes = mine.filter((m) => !worn(m));
    const mat = mine.find(worn)?.material;
    this.cloth = mat instanceof StandardMaterial ? mat : null;
    this.lamp.intensity = 0;
  }

  /** How dark it is, 0 to 1. */
  light(night: number): void {
    this.lamp.intensity = night * G.flood.power;
    const left = 1 - night * G.flood.dim;
    this.cloth?.diffuseColor.set(left, left, left);
  }

  draw(bodies: readonly Body[], ball: BallNow, eye: { x: number; z: number }, dt: number): void {
    this.time += dt;
    bodies.forEach((b, i) => {
      if (!b.shown) { this.people.hide(i); this.gear.hide(i); this.poses[i] = undefined; return; }
      const rig = this.rig, scale = heightScale(this.looks[i]!), style = this.styles[i]!, speed = b.speed < 0.1 ? 0 : b.speed, stride = strideLen(speed, style.stride), yaw = FIELD_YAW + b.yaw, { x, z } = groundWorld(b);
      this.phase[i] = advancePhase(this.phase[i]!, speed, dt, stride);
      rig.root.scaling.setAll(scale);
      rig.place(x, TURF + b.h, z, yaw);
      const s: AvatarState = { mode: "walk", speed, grounded: b.h < 0.02, vy: 0, slide: false, ride: null, phase: this.phase[i]!, time: this.time + i, climbT: 0, stride, scale, style, seed: i, noStretch: true };
      const to = b.holds && ball.tee ? ball.tee : ball.at, dx = to.x - x, dz = to.z - z, sin = Math.sin(yaw), cos = Math.cos(yaw), near = ball.holder < 0 && Math.hypot(dx, dz) < G.reachM && (!b.holds || !!ball.tee);
      const pose = b.kick >= 0 ? avatarPose({ ...s, emote: { kind: "kick", elapsed: b.kick } })
        : footballPose(s, { act: b.act, actT: b.actT, facing: b.facing - b.yaw, pos: this.pos[i]!, hasBall: ball.holder === i, holds: b.holds, ...(near ? { target: { x: dx * cos - dz * sin, y: to.y - TURF - b.h, z: dx * sin + dz * cos } } : {}) }, this.poses[i], dt || 1 / 60);
      this.poses[i] = pose;
      rig.apply(pose);
      rig.root.computeWorldMatrix(true);
      for (const node of this.nodes) node.computeWorldMatrix(true);
      this.people.write(i, levelAt(Math.hypot(x - eye.x, z - eye.z), this.people.level(i)), rig, { phone: false, umbrella: false });
      this.gear.write(i, rig);
      const head = rig.bones.head[0]!.getWorldMatrix().m, up = CONFIG.football.gear.crown[0]![1];
      this.tops[i] = { x: head[12]! + head[4]! * up, y: head[13]! + head[5]! * up, z: head[14]! + head[6]! * up };
      if (ball.holder === i) {
        const m = rig.bones.forearm[1]!.getWorldMatrix().m, len = Math.hypot(m[4]!, m[5]!, m[6]!) || 1;
        this.held.at = footballBallSpot(rig);
        this.held.along = { x: m[4]! / len, y: m[5]! / len, z: m[6]! / len };
      }
    });
    this.people.flush();
    this.gear.flush();
  }

  get drawCalls(): number { return this.people.drawCalls + this.gear.drawCalls; }
  get triangles(): number { return this.people.triangles + this.gear.triangles; }
  dispose(): void { this.people.dispose(); this.gear.dispose(); this.rig.dispose(); this.lamp.dispose(); }
}
