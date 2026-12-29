import type { Mesh, Scene, StandardMaterial } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { Avatar, geoMesh, merge, paint, personMaterial } from "../player/avatar";
import { avatarPose } from "../player/avatarAnim";
import { box, ellipsoid, join, loft, move, rotX, rotZ, type Geo } from "../player/bodyShapes";
import { SKIN_TONES } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import { writeMatrix } from "../props/instanceLod";
import type { RGB, Side, Uniform } from "../sim/footballTypes";
import { crowdReaction, type CrowdMood } from "../systems/footballCrowd";

const C = CONFIG.football.crowd, S = C.sideline, F = CONFIG.stadium.field;
const grid = CONFIG.fieldGoal.grid, middle = (F.goalStart + F.goalEnd) / 2;
const apron = CONFIG.fieldGoal.turfY - F.y0 - F.h + S.apron + CONFIG.massing.slabOver;
const across = grid * Math.PI / 180 + Math.PI / 2;
type Part = [RGB, Geo];
type Spot = [u: number, w: number, yaw: number, size?: number];

function benchPlayer(team: Uniform, variant: number): Part[] {
  const skin = SKIN_TONES[variant === 0 ? 2 : variant === 1 ? 7 : 4]!;
  const parts: Part[] = [
    [team.jersey, loft([{ y: 0.88, rx: 0.2, rz: 0.15 }, { y: 1.37, rx: 0.32, rz: 0.19 }, { y: 1.51, rx: 0.24, rz: 0.15 }], 8)],
    [team.helmet, ellipsoid(0, 1.69, 0, 0.17, 0.23, 0.18, 8)],
    [S.black, box(0.245, 0.1, 0.09, 0, 1.68, 0.148)],
    [team.trim, box(0.25, 0.025, 0.09, 0, 1.61, 0.158)],
    [team.digits, variant === 1 ? box(0.045, 0.23, 0.025, 0.055, 1.23, 0.18) :
      join(move(box(0.045, 0.22, 0.025, 0.035, 1.23, 0.18), rotZ(0.34, 0.035, 1.23)), box(0.13, 0.04, 0.025, 0.03, 1.34, 0.18))],
  ];
  if (variant) parts.push([team.digits, box(0.045, 0.23, 0.025, -0.064, 1.23, 0.18)]);
  for (const sign of [-1, 1]) {
    const x = sign * 0.13, arm = sign * 0.304;
    parts.push(
      [team.pants, loft([{ x, y: 0.39, rx: 0.09, rz: 0.1 }, { x, y: 0.97, rx: 0.127, rz: 0.155 }], 6)],
      [S.white, loft([{ x, y: 0.07, rx: 0.068, rz: 0.08 }, { x, y: 0.42, rx: 0.081, rz: 0.087 }], 5, false, false)],
      [S.black, box(0.15, 0.12, 0.28, x, 0.06, 0.055)],
      [team.jersey, ellipsoid(arm, 1.36, 0, 0.109, 0.19, 0.15)],
      [team.trim, box(0.16, 0.047, 0.19, arm, 1.25, 0)],
      [skin, move(loft([{ x: arm, y: 0.82, rx: 0.066, rz: 0.068, z: 0.11 }, { x: arm, y: 1.24, rx: 0.084, rz: 0.089 }], 5), rotX(variant === 1 || (variant === 2 && sign > 0) ? -0.8 : -0.14, 1.24))],
    );
  }
  return parts;
}

function coach(team: Uniform): Part[] {
  const parts: Part[] = [
    [team.jersey, box(0.46, 0.6, 0.31, 0, 1.16)],
    [SKIN_TONES[4]!, ellipsoid(0, 1.57, 0.02, 0.12, 0.18, 0.14)],
    [team.trim, box(0.27, 0.1, 0.35, 0, 1.71, 0.065)],
    [S.white, move(box(0.25, 0.34, 0.025, 0.23, 1.15, 0.32), rotX(-0.45, 1.15, 0.32))],
  ];
  for (const side of [-1, 1]) parts.push(
    [[0.64, 0.59, 0.45], box(0.185, 0.86, 0.23, side * 0.115, 0.49)],
    [S.black, box(0.17, 0.11, 0.27, side * 0.115, 0.055, 0.035)],
    [team.jersey, box(0.14, 0.28, 0.21, side * 0.25, 1.3)],
    [SKIN_TONES[4]!, box(0.1, 0.11, 0.36, side * 0.25, 1.12, 0.13)],
    [S.black, box(0.06, 0.15, 0.12, side * 0.124, 1.59, 0.02)],
  );
  return parts;
}

export class FootballSideline implements System {
  private building?: Generator<void>;
  private meshes: Mesh[] = [];
  private squads: { mesh: Mesh; side: Side; phase: number }[] = [];
  private material?: StandardMaterial;
  private mascot?: Avatar;
  private markers: Mesh[] = [];
  private mood: CrowdMood = "wave";
  private side: Side = 0;
  private age = Infinity;
  private time = 0;

  constructor(private scene: Scene) {}

  private place(name: string, parts: Part[], spots: Spot[]): Mesh {
    const mesh = merge(parts.map(([rgb, g]) => paint(geoMesh(this.scene, name, g), rgb, 0, 0, 0, true)), name, this.material!);
    mesh.layerMask = CONFIG.render.sharedLayerMask;
    if (spots.length) {
      const matrices = new Float32Array(spots.length * 16);
      spots.forEach(([u, w, yaw, size = 1], i) => {
        const [x, z] = gridPoint(grid, u, w);
        writeMatrix(matrices, i, x, apron, z, yaw, size, size, size);
      });
      mesh.thinInstanceSetBuffer("matrix", matrices, 16);
    } else mesh.isVisible = false;
    this.meshes.push(mesh);
    return mesh;
  }

  show(home: Uniform, visitor: Uniform): void {
    this.hide();
    this.material = personMaterial(this.scene, "crowd");
    for (const first of [false, true]) {
      const disk = (r: number, z: number) => move(loft([{ y: -0.05, rx: r, rz: r }, { y: 0.05, rx: r, rz: r }], 12), ([x, y, v]) => [x, 2 - v, y + z] as const);
      this.markers.push(this.place(first ? "footballFirst" : "footballScrimmage", [
        [S.orange, join(box(0.09, 2, 0.09, 0, 1), first ? disk(0.28, 0) : box(0.46, 0.54, 0.1, 0, 2))],
        [S.black, join(box(0.11, 0.82, 0.11, 0, 0.96), first ? disk(0.15, 0.015) : box(0.26, 0.34, 0.12, 0, 2))],
      ], []));
    }
    this.building = this.build(home, visitor);
  }

  private *build(home: Uniform, visitor: Uniform): Generator<void> {
    const rng = mulberry32(C.seed), benches: Spot[] = [], coolers: Spot[] = [], pylons: Spot[] = [];
    for (const side of [0, 1] as const) {
      const team = side ? visitor : home, yaw = across - side * Math.PI;
      const edge = (out: number) => side ? F.wEast + out : F.wWest - out;
      const squads: Spot[][] = [[], [], []];
      for (const group of S.groups) {
        const u = middle + group;
        benches.push([u, edge(S.benchOut), yaw]);
        coolers.push([u + S.coolerOffset, edge(S.coolerOut), yaw]);
        for (let j = 0; j < S.playersPerGroup; j++) {
          const offset = (j - (S.playersPerGroup - 1) / 2) * S.spacing;
          squads[Math.floor(rng() * squads.length)]!.push([u + offset, edge(S.playerOut + (rng() - 0.5) * S.stagger), yaw + (rng() * 2 - 1) * S.turn, 1 + S.size * (rng() - 0.5)]);
        }
      }
      for (const [variant, spots] of squads.entries()) {
        this.squads.push({ mesh: this.place("footballBenchPlayer", benchPlayer(team, variant), spots), side, phase: variant * 2 * Math.PI / squads.length });
        yield;
      }
      this.place("footballCoach", coach(team), S.coachAt.map((offset) => [middle + offset, edge(S.coachOut), yaw]));
      for (const u of [F.goalStart, F.goalEnd]) pylons.push([u, edge(S.pylonOut), yaw]);
      yield;
    }
    this.place("footballBench", [
      [[0.66, 0.68, 0.7], join(box(4.5, 0.08, 0.48, 0, 0.48), box(4.5, 0.29, 0.075, 0, 0.82, -0.22))],
      [S.black, join(...[-1.8, 0, 1.8].map((x) => box(0.09, 0.78, 0.08, x, 0.39, -0.22)))],
    ], benches);
    this.place("footballCooler", [
      [S.orange, loft([{ y: 0, rx: 0.25, rz: 0.25 }, { y: 0.66, rx: 0.28, rz: 0.28 }], 10)],
      [S.white, join(loft([{ y: 0.65, rx: 0.3, rz: 0.3 }, { y: 0.74, rx: 0.3, rz: 0.3 }], 10), box(0.08, 0.07, 0.12, 0, 0.15, 0.28))],
    ], coolers);
    this.place("footballPylon", [[S.orange, box(0.17, 0.52, 0.17, 0, 0.26)]], pylons);
    yield;
    this.mascot = new Avatar(this.scene, undefined, true, "mrC");
    const [x, z] = gridPoint(grid, middle + S.mascotAt, F.wWest - S.mascotOut);
    this.mascot.place(x, apron, z, across);
  }

  /** Both in meters north of the south goal line, regardless of possession. */
  setMarkers(z1: number, z2: number): void {
    this.markers.forEach((mesh, i) => {
      const [x, z] = gridPoint(grid, F.goalStart + (i ? z2 : z1), F.wEast + S.markerOut);
      mesh.position.set(x, apron, z);
      mesh.rotation.y = across - Math.PI;
      mesh.isVisible = true;
    });
  }

  react(mood: CrowdMood, side: Side): void {
    this.mood = mood; this.side = side; this.age = 0;
  }

  update(dt: number): void {
    if (this.building?.next().done) this.building = undefined;
    if (!this.mascot) return;
    this.time += dt;
    this.age += dt;
    const response = crowdReaction(this.mood, this.side, this.age), beat = this.time * C.jumpHz * 2 * Math.PI;
    for (const { mesh, side, phase } of this.squads) {
      const cheer = Math.max(0, side && this.mood !== "third" ? -response : response);
      mesh.position.y = cheer * C.jump * Math.max(0, Math.sin(beat + phase));
    }
    const pose = avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: this.time, climbT: 0 });
    const cheer = Math.max(0, response), slump = Math.max(0, -response);
    pose.armL += cheer * S.cheerArm;
    pose.armR += cheer * S.cheerArm;
    pose.armOut += cheer * C.stir;
    pose.drop += cheer * C.jump * Math.max(0, Math.sin(beat));
    pose.lean += slump * S.slumpLean;
    pose.nod += slump * S.slumpNod;
    this.mascot.apply(pose);
  }

  hide(): void {
    this.building = undefined;
    this.mascot?.dispose();
    this.mascot = undefined;
    for (const mesh of this.meshes) mesh.dispose();
    this.meshes = []; this.markers = []; this.squads = [];
    this.material?.dispose();
    this.material = undefined;
    this.age = Infinity;
    this.time = 0;
  }

  dispose(): void { this.hide(); }
}
