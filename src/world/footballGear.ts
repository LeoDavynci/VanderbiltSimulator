import { Matrix, Texture, VertexBuffer, type Mesh, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { geoMesh, paint, personMaterial, type Avatar } from "../player/avatar";
import type { Geo } from "../player/bodyShapes";
import { defaultLook, HAIR_COLORS, HEIGHTS, SKIN_TONES, type Look } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import type { Position, RGB, Uniform } from "../sim/footballTypes";

const G = CONFIG.football.gear, WHITE: RGB = [1, 1, 1];
type Point = readonly [number, number, number];
const geo = (): Geo => ({ positions: [], indices: [] });
function face(g: Geo, a: Point, b: Point, c: Point, d?: Point): void {
  const i = g.positions.length / 3;
  g.positions.push(...a, ...b, ...c);
  g.indices.push(i, i + 1, i + 2);
  if (d) { g.positions.push(...d); g.indices.push(i, i + 2, i + 3); }
}

/** Short cuts stay under the shell in both styles. Use existing build and height ranges so the shared rig still fits. */
export function playerLook(pos: Position, heightCm: number, weightKg: number, seed: number): Look {
  const rand = mulberry32(seed), scale = heightCm / (100 * CONFIG.student.height);
  const height = HEIGHTS.reduce((best, h, i) => Math.abs(h.scale - scale) < Math.abs(HEIGHTS[best]!.scale - scale) ? i : best, 0);
  const big = pos === "OL" || pos === "DL" || weightKg >= G.lineKg;
  return { ...defaultLook(), height, build: big ? 3 : 2, bag: 0, shoes: 1, hairStyle: rand() < G.buzz ? 0 : 6,
    hair: Math.floor(rand() * HAIR_COLORS.length), skin: Math.floor(rand() * SKIN_TONES.length), top: rand() < G.longSleeve ? 2 : 0 };
}

function helmet() {
  const shell = geo(), stripe = geo(), mask = geo(), logo = geo();
  const { rim, dome, cheek, crown, ridge, ear: E, cage: C, decal: D } = G;
  for (const s of [1, -1]) {
    const side = ([x, y, z]: Point): Point => [s * x, y, z];
    const panel = (a: Point, b: Point, c: Point, d?: Point) =>
      s > 0 ? face(shell, a, b, c, d) : face(shell, side(c), side(b), side(a), d && side(d));
    for (let i = 0; i < 5; i++) panel(rim[i]!, dome[i]!, dome[i + 1]!, rim[i + 1]!);
    for (let i = 1; i < 3; i++) panel(cheek[i]!, rim[i + 2]!, rim[i + 3]!, cheek[i + 1]!);
    panel(dome[0], crown[0], ridge[0], dome[1]);
    panel(dome[1], ridge[0], dome[2]);
    panel(ridge[0], crown[0], crown[1], ridge[1]);
    panel(dome[2], ridge[0], ridge[1], dome[3]);
    panel(dome[3], ridge[1], dome[4]);
    panel(dome[4], ridge[1], crown[1], dome[5]);
    panel(cheek[0], rim[1], rim[2]);
    // Six-sided ear opening with dark lining slightly inside it.
    const hole = (i: number, inset = 0): Point => {
      const a = i * Math.PI / 3, y = E.y + E.radius * Math.sin(a);
      const x = cheek[0][0] + (rim[2][0] - cheek[0][0]) * (y - cheek[0][1]) / (rim[2][1] - cheek[0][1]);
      return [x - inset, y, E.z + E.radius * Math.cos(a)];
    };
    panel(cheek[0], rim[2], hole(1), hole(0));
    panel(rim[2], rim[3], hole(2), hole(1));
    panel(rim[3], cheek[1], hole(3), hole(2));
    panel(cheek[1], hole(4), hole(3));
    panel(cheek[1], cheek[0], hole(5), hole(4));
    panel(cheek[0], hole(0), hole(5));
    const lining = (i: number) => side(hole(s * i, E.inset));
    for (let i = 1; i < 5; i++) face(mask, lining(0), lining(i), lining(i + 1));
    const corner = (u: number, v: number): Point => [s * D.x, D.y + v * D.half, D.z + s * u * D.half];
    face(logo, corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1));
  }
  const path = [rim[0], dome[0], ...crown, dome[5], rim[5], cheek[3]];
  const other = ([x, y, z]: Point): Point => [-x, y, z];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!;
    face(stripe, other(a), other(b), b, a);
  }
  // Give the upper rail a top face so it reads from the high camera.
  for (const y of [C.top, C.bottom]) {
    const rail = [[-C.wide, C.hook], [-C.wide, C.corner], [-C.post, C.nose], [C.post, C.nose], [C.wide, C.corner], [C.wide, C.hook]] as const;
    const edge = (i: number, h: number, inset = 0): Point => {
      const [x, z] = rail[i]!;
      return [x * (1 - inset / C.wide), y + h, z - inset];
    };
    for (let i = 1; i < rail.length; i++) {
      face(mask, edge(i - 1, 0), edge(i - 1, C.bar), edge(i, C.bar), edge(i, 0));
      if (y === C.top) face(mask, edge(i - 1, C.bar), edge(i - 1, C.bar, C.bar), edge(i, C.bar, C.bar), edge(i, C.bar));
    }
  }
  for (const x of [-C.post, C.post]) {
    const post = (dx: number, y: number): Point => [x + dx, y, C.nose];
    face(mask, post(-C.bar / 2, C.bottom), post(-C.bar / 2, C.top), post(C.bar / 2, C.top), post(C.bar / 2, C.bottom));
  }
  return { shell, stripe, mask, logo };
}

function shoulders() {
  const pads = geo(), trim = geo(), P = G.pads;
  const ring = (y: number, w: number, depth = 1): Point[] => {
    const f = P.front, b = P.back, x = P.panel;
    return [[x, y, f * depth], [w, y, f / 2], [w, y, -b / 2], [x, y, -b * depth],
      [-x, y, -b * depth], [-w, y, -b / 2], [-w, y, f / 2], [-x, y, f * depth]];
  };
  const rows = [ring(P.hem, P.waist), ring(P.seam, P.shoulder), ring(P.edge, P.shoulder), ring(P.top, P.neck, P.neck / P.shoulder)];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    for (let r = 1; r < rows.length; r++) {
      const lo = rows[r - 1]!, hi = rows[r]!;
      face(pads, lo[i]!, hi[i]!, hi[j]!, lo[j]!);
    }
    face(pads, [0, P.top, 0], rows[3]![j]!, rows[3]![i]!);
  }
  for (const s of [-1, 1]) {
    const at = (x: number, z: number): Point => [s * x, P.top + G.number.lift - (x - P.neck) * (P.top - P.edge) / (P.shoulder - P.neck), s * z];
    const end = P.neck + P.band;
    face(trim, at(P.neck, P.front / 2), at(P.neck, -P.back / 2), at(end, -P.back / 2), at(end, P.front / 2));
  }
  return { pads, trim };
}

// Each stroke is an instance of the same quad, including on the opposite face of the jersey.
const DIGITS = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
function lettering(number: number): Matrix[] {
  const N = G.number, digits = String(number), strokes: Matrix[] = [];
  const w = (N.width - N.stroke) / 2, h = (N.height - N.stroke) / 2;
  for (const side of [1, -1]) digits.split("").forEach((digit, i) => {
    const center = (i - (digits.length - 1) / 2) * (N.width + N.gap) - (digit === "1" ? w : 0);
    for (const k of DIGITS[+digit]!) {
      const x = "bc".includes(k) ? w : "ef".includes(k) ? -w : 0;
      const y = k === "a" ? h : k === "d" ? -h : k === "g" ? 0 : "bf".includes(k) ? h / 2 : -h / 2;
      const size = Matrix.Scaling(x ? N.stroke : N.width, x ? h : N.stroke, 1);
      const z = side > 0 ? G.pads.front + N.lift : -G.pads.back - N.lift;
      strokes.push(size.multiply(Matrix.RotationY(side > 0 ? 0 : Math.PI)).multiply(Matrix.Translation(-side * (center + x), N.y + y, z)));
    }
  });
  return strokes;
}

interface Part { mesh: Mesh; material: StandardMaterial; matrices: Float32Array; colors: Float32Array; count: number }
interface Outfit { uniform: Uniform; strokes: Matrix[]; logo?: Part; head: Matrix; torso: Matrix; live: boolean }

export class FootballGear {
  private readonly parts: Part[] = [];
  private readonly outfits: Outfit[] = [];
  private readonly logos = new Map<string, Part>();
  private readonly hat = helmet();
  private readonly shell: Part;
  private readonly stripe: Part;
  private readonly mask: Part;
  private readonly pads: Part;
  private readonly trim: Part;
  private readonly digits: Part;

  constructor(private readonly scene: Scene, private readonly count: number) {
    const { pads, trim } = shoulders(), stroke = geo();
    face(stroke, [-0.5, -0.5, 0], [-0.5, 0.5, 0], [0.5, 0.5, 0], [0.5, -0.5, 0]);
    this.shell = this.part("shell", this.hat.shell);
    this.stripe = this.part("stripe", this.hat.stripe);
    this.mask = this.part("mask", this.hat.mask);
    this.pads = this.part("pads", pads);
    this.trim = this.part("trim", trim);
    this.digits = this.part("digits", stroke, 2 * 2 * DIGITS[8]!.length);
  }

  private part(name: string, g: Geo, copies = 1): Part {
    const mesh = paint(geoMesh(this.scene, "football_" + name, g), WHITE, 0, 0, 0, true);
    const material = personMaterial(this.scene, mesh.name);
    mesh.material = material;
    material.backFaceCulling = false;
    mesh.layerMask = CONFIG.render.sharedLayerMask;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.isVisible = mesh.isPickable = false;
    const part = { mesh, material, matrices: new Float32Array(this.count * copies * 16), colors: new Float32Array(this.count * copies * 4), count: 0 };
    mesh.thinInstanceSetBuffer("matrix", part.matrices, 16, false);
    mesh.thinInstanceSetBuffer("color", part.colors, 4, false);
    mesh.thinInstanceCount = 0;
    this.parts.push(part);
    return part;
  }

  private decal(path: string): Part {
    const old = this.logos.get(path);
    if (old) return old;
    const part = this.part("logo", this.hat.logo), mesh = part.mesh;
    mesh.setVerticesData(VertexBuffer.UVKind, Array(2).fill([0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0]).flat());

    const texture = new Texture(path, this.scene, false, true, Texture.TRILINEAR_SAMPLINGMODE, () => {
      if (!mesh.isDisposed()) part.material.diffuseTexture = texture;
    });
    texture.hasAlpha = true;
    mesh.onDisposeObservable.addOnce(() => texture.dispose());
    this.logos.set(path, part);
    return part;
  }

  dress(i: number, uniform: Uniform, number: number, logo: string): void {
    this.outfits[i] = { uniform, strokes: lettering(number), logo: logo ? this.decal(logo) : undefined,
      head: Matrix.Identity(), torso: Matrix.Identity(), live: false };
  }

  /** Copy both joints before the shared rig moves on to the next player. */
  write(i: number, rig: Avatar): void {
    const o = this.outfits[i]!;
    o.head.copyFrom(rig.bones.head[0]!.getWorldMatrix());
    o.torso.copyFrom(rig.bones.torso[0]!.getWorldMatrix());
    o.live = true;
  }

  hide(i: number): void { const o = this.outfits[i]; if (o) o.live = false; }

  flush(): void {
    const add = (part: Part, joint: Matrix, color: RGB, local?: Matrix) => {
      const i = part.count++;
      if (local) local.multiplyToArray(joint, part.matrices, i * 16);
      else joint.copyToArray(part.matrices, i * 16);
      part.colors.set(color, i * 4);
      part.colors[i * 4 + 3] = 1;
    };
    for (const part of this.parts) part.count = 0;
    for (const o of this.outfits) {
      if (!o?.live) continue;
      const u = o.uniform;
      add(this.shell, o.head, u.helmet);
      add(this.stripe, o.head, u.trim);
      add(this.mask, o.head, G.cage.color);
      if (o.logo?.material.diffuseTexture) add(o.logo, o.head, WHITE);
      add(this.pads, o.torso, u.jersey);
      add(this.trim, o.torso, u.trim);
      for (const stroke of o.strokes) add(this.digits, o.torso, u.digits, stroke);
    }
    for (const { mesh, count } of this.parts) {
      mesh.isVisible = count > 0;
      mesh.thinInstanceCount = count;
      if (!count) continue;
      mesh.thinInstanceBufferUpdated("matrix");
      mesh.thinInstanceBufferUpdated("color");
    }
  }

  get triangles(): number { return this.parts.reduce((n, p) => n + p.mesh.getTotalIndices() * p.count / 3, 0); }
  get drawCalls(): number { return this.parts.filter((p) => p.count > 0).length; }
  dispose(): void { for (const { mesh, material } of this.parts) { mesh.dispose(); material.dispose(); } }
}
