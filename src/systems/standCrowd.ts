// The people in the stands of an arena: thousands of simple seated figures drawn as thin instances, so nobody vanishes when you walk up to
// them. Up close each figure gets a face and rounder limbs. Local only: the same seats are taken for everyone, every visit.
import { Matrix, Mesh, type Scene, type StandardMaterial, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { Avatar, geoMesh, merge, paint, personMaterial } from "../player/avatar";
import { avatarPose, strideLen, type AvatarPose, type AvatarState } from "../player/avatarAnim";
import { lodGeo, lodPieces, type Level } from "../player/bodyLod";
import { move, SIDED, slotColor, type Slot } from "../player/bodyShapes";
import { HAIR_STYLES, randomLook, type Look } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import { isHyper } from "../world/hyperMaterial";
import { realPeople, type PersonMesh } from "../player/realBody";
import { BODY_JOINTS } from "../player/realBodyData";
import { lodMesh, lodWear } from "../player/realLod";
import { crowdMaterial, joined, personMesh, posed } from "./realCrowd";
import { hash01, seatKey, taken } from "../props/roomPeopleMath";

const C = CONFIG.arena.crowd;
type RGB = readonly [number, number, number];
/** The slots whose color differs from person to person. The rest is painted on. */
const TINTED = ["skin", "hair", "top", "bottom"] as const;
type Tinted = (typeof TINTED)[number];
const ALIKE: Partial<Record<Slot, Tinted>> = { nose: "skin", lip: "skin", brow: "hair", stubble: "hair" };

/** The figures: how the hair is cut, what they wear and how they sit. Everything else about a person is a color. */
const FIGURES: readonly { /** Out of all of them. */ share: number; female: boolean; hair: string; top: number; pose: Partial<AvatarPose> }[] = [
  { share: 0.34, female: false, hair: "short", top: 0, pose: {} },
  { share: 0.34, female: true, hair: "long", top: 0, pose: { armL: 0.75, armR: 0.35, look: 0.3 } },
  { share: 0.22, female: false, hair: "curly", top: 3, pose: { lean: 0.32, armL: 0.75, armR: 0.75, nod: -0.15 } }, // elbows on knees
  { share: 0.1, female: true, hair: "ponytail", top: 2, pose: { armL: 2.7, armR: 2.9, armOut: 0.25, elbowL: 0.35, elbowR: 0.25, lean: -0.05 } }, // cheering
];

const seated = (pose: Partial<AvatarPose>): AvatarPose => {
  const state: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0, seat: "chair", seatHeight: CONFIG.arena.seatHeight, stride: strideLen(0), scale: 1, idleT: 0 };
  return { ...avatarPose(state), ...pose };
};

const figureLook = (f: (typeof FIGURES)[number]): Look => ({ ...randomLook(mulberry32(7)), female: f.female, hairStyle: Math.max(0, HAIR_STYLES.findIndex((h) => h.id === f.hair)), top: f.top, bottom: 0, hat: 0, bag: 0, glasses: 0, headphones: 0, scarf: 0, cup: 0 });

export class StandCrowd implements System {
  private seats: readonly FurnitureSeat[] | null = null;
  private sets: InstanceSet[] = [];
  private filled = new Set<string>();

  constructor(private scene: Scene, private source: () => readonly FurnitureSeat[]) {}

  /** Whether one of them is in the seat at (x, y, z), so nobody can sit on their lap. */
  occupies(x: number, y: number, z: number): boolean { return this.filled.has(seatKey({ x, y, z })); }

  get count(): number { return this.filled.size; }

  update(dt: number): void {
    const seats = this.source();
    if (seats !== this.seats) { this.clear(); this.seats = seats; this.fill(seats.filter((s) => s.crowd && taken(s))); }
    for (const s of this.sets) s.update(dt);
  }

  private fill(seats: readonly FurnitureSeat[]): void {
    if (!seats.length) return;
    const rows = FIGURES.map((): { seat: FurnitureSeat; look: Look; fan: RGB | null; rng: () => number }[] => []);
    for (const seat of seats) {
      const key = seatKey(seat), rng = mulberry32(Math.floor(hash01(`who${key}`) * 4294967295));
      this.filled.add(key);
      let roll = rng();
      const which = FIGURES.findIndex((f) => (roll -= f.share) < 0);
      (rows[which] ?? rows[0]!).push({ seat, look: randomLook(rng), fan: rng() < C.fans ? C.fanColors[Math.floor(rng() * C.fanColors.length)]! : null, rng });
    }
    const real = !!realPeople() && isHyper(this.scene), material = real ? crowdMaterial(this.scene) : personMaterial(this.scene, "standCrowd");
    FIGURES.forEach((figure, f) => {
      const people = rows[f]!;
      if (!people.length) return;
      const matrices = new Float32Array(people.length * 16);
      people.forEach(({ seat, rng }, i) => { const k = 1 + (rng() - 0.5) * 2 * C.size; writeMatrix(matrices, i, seat.x, seat.y, seat.z, seat.yaw + (rng() - 0.5) * 2 * C.turn, k, k, k); });
      const near = real ? this.realBody(figure, 1, material) : this.body(figure, 1, material), far = real ? this.realBody(figure, 2, material) : this.body(figure, 2, material);
      for (const slot of [...TINTED, "rest"] as const) {
        const levels = [near.get(slot)!, far.get(slot)!]; // every figure wears all five at both levels
        const colors = new Float32Array(people.length * 4);
        people.forEach(({ look, fan }, i) => colors.set([...(slot === "rest" ? [1, 1, 1] : (slot === "top" && fan) || slotColor(look, slot)).map((v) => v * C.shade), 1], i * 4));
        for (const m of levels) m.layerMask = CONFIG.render.sharedLayerMask;
        this.sets.push(new InstanceSet(this.scene, levels, matrices, colors, { farDist: C.far, nearRadius: C.far[0], cosHalf: CONFIG.props.cosHalf, refillSec: CONFIG.props.refillSec }));
      }
    });
    this.sets[0]!.levels[0]!.onDisposeObservable.addOnce(() => material.dispose());
  }

  /** body() with the realistic parts of the Hyper style. */
  private realBody(figure: (typeof FIGURES)[number], level: Level, material: StandardMaterial): Map<Tinted | "rest", Mesh> {
    const look = figureLook(figure), rig = new Avatar(this.scene, look, "crowd"), palette = new Float32Array(BODY_JOINTS.length * 16), parts = new Map<Tinted | "rest", { mesh: PersonMesh; color: readonly number[] }[]>();
    rig.apply(seated(figure.pose));
    rig.root.computeWorldMatrix(true);
    for (const n of rig.root.getDescendants(false) as TransformNode[]) n.computeWorldMatrix(true);
    rig.palette(palette, 0);
    rig.dispose();
    for (const { key, color, slot } of lodWear(look, level)) parts.set(slot, [...(parts.get(slot) ?? []), { mesh: posed(lodMesh(key, level), palette), color: slot === "rest" ? color : [1, 1, 1] }]);
    return new Map([...parts].map(([slot, list]) => [slot, personMesh(this.scene, `standCrowd_${figure.hair}_${slot}_${level}`, joined(list), material, false)]));
  }

  /** One seated body per color, posed once and merged. */
  private body(figure: (typeof FIGURES)[number], level: Level, material: StandardMaterial): Map<Tinted | "rest", Mesh> {
    const look = figureLook(figure);
    const rig = new Avatar(this.scene, look);
    rig.apply(seated(figure.pose));
    const parts = new Map<Tinted | "rest", Mesh[]>();
    for (const p of lodPieces(look, level)) {
      if (p.slot === "phone" || p.slot === "umbrella" || p.slot === "cup") continue;
      const slot = (TINTED as readonly string[]).includes(p.slot) ? (p.slot as Tinted) : (ALIKE[p.slot] ?? "rest"), own = slotColor(look, p.slot);
      // Lips and brows are shades of the skin and hair they sit on.
      const base = slot === "rest" ? null : slotColor(look, slot), color = own.map((v, i) => (base ? v / Math.max(0.01, base[i]!) : v)) as unknown as RGB;
      for (const side of p.side !== undefined ? [p.side] : SIDED.has(p.bone) ? [0, 1] : [0]) {
        const joint = rig.bones[p.bone][side] as TransformNode;
        const to = Matrix.Scaling(...p.scale).multiply(Matrix.Translation(...p.offset)).multiply(joint.computeWorldMatrix(true)).asArray();
        const geo = move(lodGeo(p.key), ([x, y, z]) => [x * to[0]! + y * to[4]! + z * to[8]! + to[12]!, x * to[1]! + y * to[5]! + z * to[9]! + to[13]!, x * to[2]! + y * to[6]! + z * to[10]! + to[14]!]);
        const list = parts.get(slot) ?? [];
        list.push(paint(geoMesh(this.scene, "standCrowd", geo), color, 0, 0, 0, true));
        parts.set(slot, list);
      }
    }
    rig.dispose();
    return new Map([...parts].map(([slot, meshes]) => [slot, merge(meshes, `standCrowd_${figure.hair}_${slot}_${level}`, material)]));
  }

  private clear(): void {
    for (const s of this.sets) s.dispose();
    this.sets = [];
    this.filled.clear();
  }

  dispose(): void { this.clear(); }
}
