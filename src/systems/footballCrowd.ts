// Game-day stands. Static instance buffers, with jumps and the traveling wave in the vertex shader.
import { MaterialPluginBase, type Mesh, type Scene, type StandardMaterial, type UniformBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { geoMesh, paint, personMaterial } from "../player/avatar";
import { loft, move } from "../player/bodyShapes";
import { mulberry32 } from "../props/ambientMath";
import { writeMatrix } from "../props/instanceLod";
import type { Side, Uniform } from "../sim/footballTypes";
import { stadiumSeatRows, type StadiumSeat } from "../world/stadiumBowl";

const C = CONFIG.football.crowd, B = CONFIG.stadium.bowl;
export type CrowdMood = "cheer" | "groan" | "third" | "wave";

/** Positive for a cheer, negative for a groan. Third down stirs both sides. */
export function crowdReaction(mood: CrowdMood, side: Side, age: number): number {
  if (mood === "wave") return 0;
  const duration = mood === "third" ? C.thirdSec : C.cheerSec;
  const strength = Math.max(0, Math.min(1, age / C.fadeSec, (duration - age) / C.fadeSec));
  return strength * (mood === "third" ? C.stir : (mood === "cheer") === (side === 0) ? 1 : -1);
}

/** Keep the same spectators when changing tier. Some friends turn up early for the nosebleeds. */
export function* footballSeats(crowdMul: number): Generator<void, StadiumSeat[]> {
  const random = mulberry32(C.seed), ranked: { seat: StadiumSeat; score: number }[] = [];
  let batch = 0;
  for (const row of stadiumSeatRows()) {
    for (const seat of row) {
      const rise = seat.tier / (seat.stand === "south" ? B.southTiers : B.tiers);
      const center = seat.visitor ? 0 : Math.abs(seat.along * 2 - 1);
      ranked.push({ seat, score: rise + C.middleBias * center + C.scatter * random() });
    }
    batch += row.length;
    if (batch >= C.batch) { batch = 0; yield; }
  }
  ranked.sort((a, b) => a.score - b.score);
  return ranked.slice(0, Math.round(C.count * crowdMul)).map(({ seat }) => seat);
}

// Stagger the three rings by half a facet to round the silhouette with just 15 triangles.
function fanBlob(scene: Scene): Mesh {
  const r = C.radius, h = C.height;
  const shape = move(loft([
    { y: 0, rx: r, rz: r }, { y: h * 0.68, rx: r, rz: r }, { y: h, rx: r * 0.5, rz: r * 0.5 },
  ], 3, false), ([x, y, z]) => {
    const angle = (y === 0 ? 0 : y < h ? 1 : 2) * Math.PI / 3, c = Math.cos(angle), s = Math.sin(angle);
    return [x * c + z * s, y, z * c - x * s];
  });
  const mesh = paint(geoMesh(scene, "footballFans", shape), [1, 1, 1], 0, 0, 0, true);
  mesh.layerMask = CONFIG.render.sharedLayerMask;
  mesh.isPickable = false;
  return mesh;
}

class FanMotion extends MaterialPluginBase {
  time = 0;
  response = 0;
  wave = -1;
  third = false;
  constructor(mat: StandardMaterial) { super(mat, "FanMotion", 201); this._enable(true); }
  getClassName() { return "FanMotion"; }
  getUniforms() { return { ubo: [{ name: "fanMotion", size: 4, type: "vec4" }], vertex: "uniform vec4 fanMotion;" }; }
  bindForSubMesh(ub: UniformBuffer) { ub.updateFloat4("fanMotion", this.time, this.response, this.wave, Number(this.third)); }
  getCustomCode(type: string) {
    if (type !== "vertex") return null;
    // Instance alpha holds the signed distance around the horseshoe. Opposite signs root for opposite teams.
    return {
      CUSTOM_VERTEX_UPDATE_POSITION: `
        #ifdef INSTANCESCOLOR
          float around = abs(instanceColor.a) - 1.0;
          float phase = dot(world3.xz, vec2(${C.phase.join(", ")}));
          float beat = sin(phase + fanMotion.x * ${(2 * Math.PI * C.jumpHz).toFixed(3)});
          float response = fanMotion.y * mix(sign(instanceColor.a), 1.0, fanMotion.w);
          float wave = 1.0 - smoothstep(0.0, ${C.waveWidth}, abs(around - fanMotion.z));
          float cheer = max(wave, max(0.0, response));
          positionUpdated.y *= 1.0 + ${C.slump} * (min(0.0, response) + cheer);
          positionUpdated.y += ${C.jump} * cheer * max(0.0, beat);
        #endif`,
      CUSTOM_VERTEX_MAIN_END: "vColor.a = 1.0;",
    };
  }
}

export class FootballCrowd implements System {
  private mesh?: Mesh;
  private motion?: FanMotion;
  private building?: Generator<void>;
  private mood: CrowdMood = "wave";
  private side: Side = 0;
  private age = 0;

  constructor(private scene: Scene, private crowdMul: number = CONFIG.quality.tiers.high.crowdMul) {}

  show(home: Uniform, visitor: Uniform): void {
    this.hide();
    this.building = this.build(home, visitor);
  }

  private *build(home: Uniform, visitor: Uniform): Generator<void> {
    const seats = yield* footballSeats(this.crowdMul), rng = mulberry32(C.seed);
    const matrices = new Float32Array(seats.length * 16), colors = new Float32Array(seats.length * 4);
    if (!seats.length) return;
    yield;
    for (const [i, seat] of seats.entries()) {
      const { x, y, z, yaw, along, stand } = seat, team = seat.visitor ? visitor : home;
      const roll = rng(), color = roll < C.primary ? team.jersey : roll < C.primary + C.secondary ? team.trim : C.neutral[Math.floor(rng() * C.neutral.length)]!;
      const shade = 1 + (rng() * 2 - 1) * C.shade;
      const around = (stand === "west" ? 1 - along : stand === "south" ? 1 + along : 2 + along) / 3;
      colors.set([color[0] * shade, color[1] * shade, color[2] * shade, (1 + around) * (seat.visitor ? -1 : 1)], i * 4);
      writeMatrix(matrices, i, x, y, z, yaw + rng() * Math.PI * 2, 1, 1 + C.size * (2 * rng() - 1), 1);
      if ((i + 1) % C.batch === 0) yield;
    }
    this.mesh = fanBlob(this.scene);
    const material = personMaterial(this.scene, "crowd");
    this.mesh.material = material;
    this.motion = new FanMotion(material);
    this.mesh.thinInstanceSetBuffer("matrix", matrices, 16);
    this.mesh.thinInstanceSetBuffer("color", colors, 4);
  }

  react(mood: CrowdMood, side: Side): void {
    this.mood = mood; this.side = side; this.age = 0;
  }

  update(dt: number): void {
    if (this.building?.next().done) this.building = undefined;
    const m = this.motion;
    if (!m) return;
    m.time += dt;
    this.age += dt;
    if (m.time >= C.waveEvery && this.age > C.cheerSec) { m.time = 0; this.react("wave", 0); }
    m.third = this.mood === "third";
    m.response = crowdReaction(this.mood, this.side, this.age);
    m.wave = this.mood === "wave" && this.age < C.waveSec ? this.age / C.waveSec * (1 + 2 * C.waveWidth) - C.waveWidth : -1;
  }

  hide(): void {
    this.building = undefined;
    this.mesh?.material?.dispose();
    this.mesh?.dispose();
    this.mesh = this.motion = undefined;
    this.age = 0;
    this.mood = "wave";
  }

  dispose(): void { this.hide(); }
}
