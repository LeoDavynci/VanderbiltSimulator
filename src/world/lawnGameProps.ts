// What stands and flies on the lawns: the volleyball court with its lines and net, a roundnet, the balls and the frisbee, and the ring where the ball will land.
// The court is laid over the grass as it is: the lines and the net follow the slope.
import { Color3, Mesh, MeshBuilder, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { SideKind } from "../sim/lawnPlay";

const V = CONFIG.lawnGames.volley, P = CONFIG.lawnGames.props;
type RGB = readonly [number, number, number];
type P3 = readonly [number, number, number];

/** Flat colored quads gathered into one mesh, seen from both sides. */
class Quads {
  private pos: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  add(a: P3, b: P3, c: P3, d: P3, color: RGB): void {
    const n = this.pos.length / 3;
    for (const p of [a, b, c, d]) { this.pos.push(...p); this.col.push(...color, 1); }
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  build(name: string, scene: Scene, mat: StandardMaterial): Mesh {
    const mesh = new Mesh(name, scene), data = new VertexData();
    data.positions = this.pos; data.colors = this.col; data.indices = this.idx;
    data.normals = this.pos.map((_, i) => (i % 3 === 1 ? 1 : 0)); // all lit from above, so lines and net are one brightness
    data.applyToMesh(mesh);
    mesh.material = mat;
    return dress(mesh);
  }
}

function dress(mesh: Mesh): Mesh {
  mesh.isPickable = false;
  mesh.layerMask = CONFIG.render.sharedLayerMask;
  return mesh;
}

/** The court as one mesh. at gives the world place of a point on the court, u along the net and v across it, h above the grass there. */
function buildCourt(scene: Scene, mat: StandardMaterial, at: (u: number, v: number, h: number) => P3): Mesh {
  const q = new Quads(), U = V.width / 2, L = V.length / 2, w = P.lineW / 2, post = U + P.postOut;
  const line = (u0: number, v0: number, u1: number, v1: number): void => {
    const len = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(len / P.lineStep), nu = (-(v1 - v0) / len) * w, nv = ((u1 - u0) / len) * w;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, ua = u0 + (u1 - u0) * a, va = v0 + (v1 - v0) * a, ub = u0 + (u1 - u0) * b, vb = v0 + (v1 - v0) * b;
      q.add(at(ua - nu, va - nv, P.lift), at(ub - nu, vb - nv, P.lift), at(ub + nu, vb + nv, P.lift), at(ua + nu, va + nv, P.lift), P.white);
    }
  };
  line(-U - w, -L, U + w, -L); line(-U - w, L, U + w, L); line(-U, -L, -U, L); line(U, -L, U, L);
  const strip = (u0: number, u1: number, h0: number, h1: number, color: RGB): void => q.add(at(u0, 0, h0), at(u1, 0, h0), at(u1, 0, h1), at(u0, 0, h1), color);
  const top = V.netH, bottom = V.netH - P.netDrop, tape = P.tape, s = P.stringW;
  for (let u = -post; u < post - 1e-6; u += P.netPanel) {
    const b = Math.min(post, u + P.netPanel);
    strip(u, b, top - tape, top, P.white); strip(u, b, bottom, bottom + tape * 0.6, P.white);
    for (let h = bottom + P.mesh; h < top - tape; h += P.mesh) strip(u, b, h, h + s, P.string);
  }
  for (let u = -post + P.mesh; u < post; u += P.mesh) strip(u, u + s, bottom, top, P.string);
  for (const u of [-post, post]) { // posts, and a guy line from each
    const r = P.postR, h = top + 0.08;
    const c = [[-r, -r], [r, -r], [r, r], [-r, r]] as const;
    c.forEach(([a, b], i) => { const [d, e] = c[(i + 1) % 4]!; q.add(at(u + a, b, 0), at(u + d, e, 0), at(u + d, e, h), at(u + a, b, h), P.post); });
    const out = u + Math.sign(u) * P.guyOut;
    q.add(at(u, -0.01, top), at(u, 0.01, top), at(out, 0.01, 0), at(out, -0.01, 0), P.white);
  }
  return q.build("lawnCourt", scene, mat);
}

function colored(mesh: Mesh, color: (x: number, y: number, z: number) => RGB): Mesh {
  const p = mesh.getVerticesData("position")!, out: number[] = [];
  for (let i = 0; i < p.length; i += 3) out.push(...color(p[i]!, p[i + 1]!, p[i + 2]!), 1);
  mesh.setVerticesData("color", out);
  return mesh;
}

export class LawnGameProps {
  readonly volleyball: Mesh;
  readonly football: Mesh; // points along +z
  readonly frisbee: Mesh;
  readonly spikeball: Mesh;
  readonly roundnet: Mesh;
  /** Where the ball will land: gold when it is yours, white otherwise, red when it is going out. */
  readonly ring: Mesh;
  readonly shadow: Mesh;
  private readonly paint: StandardMaterial;
  private readonly flat: StandardMaterial;
  private readonly ringPaint: StandardMaterial;
  private readonly dark: StandardMaterial;
  private court: Mesh | null = null;

  constructor(private scene: Scene) {
    const mat = (name: string): StandardMaterial => { const m = new StandardMaterial(name, scene); m.specularColor = Color3.Black(); return m; };
    this.paint = mat("lawnPaint");
    this.flat = mat("lawnFlat"); this.flat.backFaceCulling = false;
    this.ringPaint = mat("lawnRing"); this.ringPaint.disableLighting = true; this.ringPaint.backFaceCulling = false;
    this.dark = mat("lawnShadow"); this.dark.diffuseColor = Color3.Black(); this.dark.alpha = P.shadowAlpha;
    const ball = (name: string, d: number, color: (x: number, y: number, z: number) => RGB): Mesh => {
      const m = colored(MeshBuilder.CreateSphere(name, { diameter: d, segments: 12 }, scene), color);
      m.material = this.paint;
      return dress(m);
    };
    this.volleyball = ball("lawnVolleyball", V.ballR * 2, (x, y) => (Math.abs(x) < V.ballR * 0.3 ? P.white : y > 0 ? P.gold : P.blue));
    this.football = ball("lawnFootball", 0.17, (_x, _y, z) => (Math.abs(Math.abs(z) - 0.05) < 0.012 ? P.white : P.leather));
    this.football.scaling.z = 1.7;
    this.football.bakeCurrentTransformIntoVertices();
    this.spikeball = ball("lawnSpikeball", 0.13, () => P.gold);
    this.frisbee = colored(MeshBuilder.CreateCylinder("lawnFrisbee", { diameterTop: 0.22, diameterBottom: 0.28, height: 0.03, tessellation: 20 }, scene), () => P.disc);
    this.frisbee.material = this.paint; dress(this.frisbee);
    this.roundnet = this.buildRoundnet();
    this.ring = dress(MeshBuilder.CreateTorus("lawnRing", { diameter: P.ringR * 2, thickness: 0.06, tessellation: 32 }, scene));
    this.ring.scaling.y = 0.3;
    this.ring.material = this.ringPaint;
    this.shadow = dress(MeshBuilder.CreateDisc("lawnShadow", { radius: V.ballR * 1.3, tessellation: 16 }, scene));
    this.shadow.rotation.x = Math.PI / 2;
    this.shadow.material = this.dark;
    this.hide();
  }

  private buildRoundnet(): Mesh {
    const S = CONFIG.lawnGames.spikeball, parts = [colored(MeshBuilder.CreateTorus("rim", { diameter: S.netR * 2, thickness: 0.035, tessellation: 24 }, this.scene), () => P.gold)];
    parts[0]!.position.y = S.netH;
    const net = colored(MeshBuilder.CreateCylinder("net", { diameter: S.netR * 2 - 0.03, height: 0.01, tessellation: 24 }, this.scene), () => P.string);
    net.position.y = S.netH - 0.01;
    parts.push(net);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, leg = colored(MeshBuilder.CreateBox("leg", { width: 0.03, depth: 0.03, height: S.netH }, this.scene), () => P.string);
      leg.position.set(Math.sin(a) * S.netR, S.netH / 2, Math.cos(a) * S.netR);
      parts.push(leg);
    }
    const mesh = Mesh.MergeMeshes(parts, true, true)!;
    mesh.name = "lawnRoundnet"; mesh.material = this.paint;
    return dress(mesh);
  }

  ball(kind: SideKind): Mesh { return kind === "football" ? this.football : kind === "frisbee" ? this.frisbee : this.spikeball; }

  get hasCourt(): boolean { return this.court !== null; }

  /** Lay the court out on the grass at a new spot. */
  layCourt(at: (u: number, v: number, h: number) => P3): void { this.clearCourt(); this.court = buildCourt(this.scene, this.flat, at); }
  clearCourt(): void { this.court?.dispose(); this.court = null; }
  showCourt(on: boolean): void { this.court?.setEnabled(on); }

  ringColor(kind: "yours" | "in" | "out"): void { const c = P.ring[kind]; this.ringPaint.emissiveColor.set(c[0], c[1], c[2]); }

  /** Everything that moves, out of sight. */
  hide(): void { for (const m of [this.volleyball, this.football, this.frisbee, this.spikeball, this.roundnet, this.ring, this.shadow]) m.setEnabled(false); }

  dispose(): void {
    this.clearCourt();
    for (const m of [this.volleyball, this.football, this.frisbee, this.spikeball, this.roundnet, this.ring, this.shadow]) m.dispose();
    for (const m of [this.paint, this.flat, this.ringPaint, this.dark]) m.dispose();
  }
}
