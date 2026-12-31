// Game-day stands. One flat strip of painted fans per row, all in one mesh with one texture, with jumps and the traveling wave in the vertex shader.
import { MaterialPluginBase, Mesh, RawTexture, Texture, VertexData, type Scene, type StandardMaterial, type UniformBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { personMaterial } from "../player/avatar";
import { mulberry32 } from "../props/ambientMath";
import type { Side, Uniform } from "../sim/footballTypes";
import { stadiumSeatRows, type StadiumSeat } from "../world/stadiumBowl";

const C = CONFIG.football.crowd;
export type CrowdMood = "cheer" | "groan" | "third" | "wave";

/** Positive for a cheer, negative for a groan. Third down stirs both sides. */
export function crowdReaction(mood: CrowdMood, side: Side, age: number): number {
  if (mood === "wave") return 0;
  const duration = mood === "third" ? C.thirdSec : C.cheerSec;
  const strength = Math.max(0, Math.min(1, age / C.fadeSec, (duration - age) / C.fadeSec));
  return strength * (mood === "third" ? C.stir : (mood === "cheer") === (side === 0) ? 1 : -1);
}

type RGB = readonly [number, number, number];
const T = C.sheet, SHEET_W = T.people * T.px, SHEET_ROWS = T.home + T.visitor, SHEET_H = SHEET_ROWS * T.rowPx;
const PX = T.px / C.person; // sheet pixels per meter

/** The sheet of fans, bottom row first: rows of the home crowd, then rows of visitors. Clear above their heads. */
export function* fanSheet(home: Uniform, visitor: Uniform): Generator<void, Uint8Array> {
  const out = new Uint8Array(SHEET_W * SHEET_H * 4), rng = mulberry32(C.seed);
  const pick = <V>(list: readonly V[]): V => list[Math.floor(rng() * list.length)]!;
  for (let row = 0; row < SHEET_ROWS; row++) {
    const team = row < T.home ? home : visitor;
    const dot = (x: number, y: number, c: RGB, light: number): void => {
      if (y < 0 || y >= T.rowPx - T.clearPx) return;
      const o = ((row * T.rowPx + y) * SHEET_W + (x + SHEET_W) % SHEET_W) * 4;
      for (let i = 0; i < 3; i++) out[o + i] = Math.min(255, c[i]! * light * 255);
      out[o + 3] = 255;
    };
    const oval = (cx: number, cy: number, rx: number, ry: number, c: RGB, light: (y: number) => number): void => {
      for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) dot(x, y, c, light(y));
    };
    for (let n = 0; n < T.people; n++) {
      if (rng() < T.empty) continue;
      const roll = rng(), shirt = roll < C.primary ? team.jersey : roll < C.primary + C.secondary ? team.trim : pick(C.neutral), skin = pick(T.skin);
      const tall = 1 + (2 * rng() - 1) * C.size, shade = 1 + (2 * rng() - 1) * C.shade, cx = (n + 0.5 + (2 * rng() - 1) * T.sway) * T.px;
      const neck = T.shoulder * tall * PX, half = T.width / 2 * PX, head = T.head * PX;
      const lit = (y: number): number => shade * (T.foot + (1 - T.foot) * Math.min(1, y / neck)); // darker down between the rows
      for (let y = 0; y < neck - half / 2; y++) for (let x = Math.ceil(cx - half); x <= cx + half; x++) dot(x, y, shirt, lit(y));
      oval(cx, neck - half / 2, half, half / 2, shirt, lit);
      if (rng() < T.armsUp) for (const side of [-1, 1]) oval(cx + side * half * 0.85, neck + head, head * 0.4, head * 2, skin, () => shade);
      oval(cx, neck + head * 1.15, head, head * 1.2, rng() < T.hats ? team.trim : pick(T.hair), () => shade);
      oval(cx, neck + head * 0.85, head * 0.85, head * 0.95, skin, () => shade);
    }
    yield;
  }
  return out;
}

export interface FanStrip { a: StadiumSeat; ends: readonly [readonly [number, number], readonly [number, number]]; back: readonly [number, number]; y: number; people: number }

/** The rows of seats cut into short straight strips. Every modeled step is deep enough for two or three real rows. */
export function* fanStrips(): Generator<FanStrip[]> {
  for (const row of stadiumSeatRows()) {
    const strips: FanStrip[] = [];
    const joined = (k: number): boolean => k < row.length && Math.hypot(row[k]!.x - row[k - 1]!.x, row[k]!.z - row[k - 1]!.z) < 1.5 * C.spacing;
    for (let i = 0, j = 0; i < row.length; i = ++j) {
      // j becomes the last seat of this strip. An aisle or the length ends it, and nobody is left over alone.
      while (joined(j + 1) && (j - i + 1 < C.stripSeats || !joined(j + 2))) j++;
      if (j === i) continue; // one seat between two aisles has no direction
      const a = row[i]!, b = row[j]!, near = row[i + 1]!, last = row[j - 1]!;
      const d = Math.hypot(near.x - a.x, near.z - a.z), dx = (near.x - a.x) / d, dz = (near.z - a.z) / d, reach = d / 2;
      const e = Math.hypot(b.x - last.x, b.z - last.z), bx = (b.x - last.x) / e, bz = (b.z - last.z) / e;
      const side = dz * Math.sin(a.yaw) - dx * Math.cos(a.yaw) > 0 ? -1 : 1, back = [side * dz, -side * dx] as const, rows = C.rows[a.stand];
      for (let k = 0; k < rows; k++) {
        const o = (k - (rows - 1) / 2) * C.rowGap, sx = back[0] * o, sz = back[1] * o;
        const ends = [[a.x - dx * reach + sx, a.z - dz * reach + sz], [b.x + bx * reach + sx, b.z + bz * reach + sz]] as const;
        strips.push({ a, ends, back, y: a.y + k * C.rowRise, people: Math.max(1, Math.round(Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]) / C.person)) });
      }
    }
    yield strips;
  }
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
    // Vertex alpha holds the signed distance around the horseshoe. Opposite signs root for opposite teams.
    return {
      CUSTOM_VERTEX_UPDATE_POSITION: `
        #ifdef VERTEXCOLOR
          float around = abs(color.a) - 1.0;
          float phase = dot(positionUpdated.xz, vec2(${C.phase.join(", ")}));
          float beat = sin(phase + fanMotion.x * ${(2 * Math.PI * C.jumpHz).toFixed(3)});
          float response = fanMotion.y * mix(sign(color.a), 1.0, fanMotion.w);
          float wave = 1.0 - smoothstep(0.0, ${C.waveWidth}, abs(around - fanMotion.z));
          float cheer = max(wave, max(0.0, response));
          positionUpdated.y += ${C.slump} * (min(0.0, response) + cheer) + ${C.jump} * cheer * max(0.0, beat);
        #endif`,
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

  constructor(private scene: Scene) {}

  show(home: Uniform, visitor: Uniform): void {
    this.hide();
    this.building = this.build(home, visitor);
  }

  private *build(home: Uniform, visitor: Uniform): Generator<void> {
    const sheet = yield* fanSheet(home, visitor), rng = mulberry32(C.seed), data = new VertexData();
    const positions: number[] = [], normals: number[] = [], uvs: number[] = [], colors: number[] = [], indices: number[] = [];
    for (const strips of fanStrips()) {
      for (const { a: { stand, along, visitor: away }, ends: [p, q], back, y, people } of strips) {
        const around = (stand === "west" ? 1 - along : stand === "south" ? 1 + along : 2 + along) / 3, shade = 1 - rng() * C.shade;
        // A random row of the sheet, from a random fan on, half of them mirrored: no two strips look alike.
        const row = away ? T.home + Math.floor(rng() * T.visitor) : Math.floor(rng() * T.home), from = Math.floor(rng() * T.people), flip = rng() < 0.5;
        const u0 = (from + (flip ? people : 0)) / T.people, u1 = (from + (flip ? 0 : people)) / T.people, v0 = (row * T.rowPx + 1) / SHEET_H, v1 = ((row + 1) * T.rowPx - T.clearPx / 2) / SHEET_H;
        const top = y + (T.rowPx - T.clearPx / 2) / PX, i = positions.length / 3, [bx, bz] = [back[0] * C.lean, back[1] * C.lean];
        positions.push(p[0], y, p[1], q[0], y, q[1], q[0] + bx, top, q[1] + bz, p[0] + bx, top, p[1] + bz);
        uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
        for (let k = 0; k < 4; k++) { normals.push(0, 1, 0); colors.push(shade, shade, shade, (1 + around) * (away ? -1 : 1)); }
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
      yield;
    }
    Object.assign(data, { positions, normals, uvs, colors, indices });
    this.mesh = new Mesh("footballFans", this.scene);
    data.applyToMesh(this.mesh);
    this.mesh.layerMask = CONFIG.render.sharedLayerMask;
    this.mesh.isPickable = false;
    const texture = RawTexture.CreateRGBATexture(sheet, SHEET_W, SHEET_H, this.scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
    texture.wrapU = Texture.WRAP_ADDRESSMODE; // strips run over the end of the sheet and on from its start; raw textures clamp unless told
    texture.hasAlpha = true; // tested, not blended: nothing to sort
    const material = personMaterial(this.scene, "crowd");
    material.diffuseTexture = texture;
    material.backFaceCulling = false;
    this.mesh.material = material;
    this.motion = new FanMotion(material);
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
    this.mesh?.material?.dispose(false, true);
    this.mesh?.dispose();
    this.mesh = this.motion = undefined;
    this.age = 0;
    this.mood = "wave";
  }

  dispose(): void { this.hide(); }
}
