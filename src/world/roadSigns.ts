import { Color3, DynamicTexture, Mesh, MeshBuilder, type Scene, StandardMaterial, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { uploadOnce } from "../core/gpuMemory";
import { merge, paint, vertexColorMaterial } from "../player/avatar";
import type { Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import type { SignPlan } from "../props/roadSigns";

const S = CONFIG.roadSigns, N = S.cell;
const RED = "#b01018", GREEN = "#0b6b3a", WHITE = "#f4f4ee", BLACK = "#111", YELLOW = "#f5c211", METAL = "#8d9093";
const DIAMOND = new Set(["crosswalk"]);

/** Draws one sign into a w by h box at the origin. Lettering is generic, drawn here, not a scan. */
function drawSign(c: CanvasRenderingContext2D, art: string, w: number, h: number): void {
  const text = (t: string, x: number, y: number, size: number, color: string, max = w * 0.9): void => { c.fillStyle = color; c.font = `bold ${size}px Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, x, y, max); };
  const plate = (fill: string, edge: string): void => { c.fillStyle = edge; c.fillRect(0, 0, w, h); c.fillStyle = fill; c.fillRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94); };
  const arrow = (points: [number, number][], tip: number, color = BLACK): void => { // points as shares of the sign; tip: heading of its head, 0 is up
    c.strokeStyle = c.fillStyle = color; c.lineWidth = w * 0.1; c.lineJoin = "round"; c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.stroke();
    const [x, y] = points[points.length - 1]!; c.save(); c.translate(x * w, y * h); c.rotate(tip); c.beginPath(); c.moveTo(0, -w * 0.17); c.lineTo(w * 0.15, w * 0.05); c.lineTo(-w * 0.15, w * 0.05); c.fill(); c.restore();
  };
  const [kind, value = ""] = art.split(":");
  switch (kind) {
    case "name": plate(GREEN, WHITE); text(value, w / 2, h * 0.54, h * 0.62, WHITE); break;
    case "stop": text("STOP", w / 2, h * 0.52, h * 0.36, WHITE, w * 0.84); break;
    case "allway": plate(RED, WHITE); text("ALL WAY", w / 2, h * 0.54, h * 0.6, WHITE); break;
    case "limit": plate(WHITE, BLACK); text("SPEED", w / 2, h * 0.17, h * 0.17, BLACK); text("LIMIT", w / 2, h * 0.35, h * 0.17, BLACK); text(value, w / 2, h * 0.7, h * 0.46, BLACK); break;
    case "noentry": plate(WHITE, WHITE); c.fillStyle = RED; c.beginPath(); c.arc(w / 2, h / 2, w * 0.47, 0, 7); c.fill(); text("DO NOT", w / 2, h * 0.27, h * 0.16, WHITE); text("ENTER", w / 2, h * 0.75, h * 0.16, WHITE); c.fillStyle = WHITE; c.fillRect(w * 0.14, h * 0.41, w * 0.72, h * 0.18); break;
    case "oneway-left": case "oneway-right": {
      const d = kind === "oneway-left" ? -1 : 1, x = (k: number): number => w / 2 + d * k * w;
      c.fillStyle = BLACK; c.fillRect(0, 0, w, h); c.fillStyle = WHITE; c.beginPath();
      for (const [k, y] of [[-0.45, 0.2], [0.22, 0.2], [0.22, 0.05], [0.46, 0.5], [0.22, 0.95], [0.22, 0.8], [-0.45, 0.8]] as const) c.lineTo(x(k), y * h);
      c.fill(); text("ONE WAY", x(-0.08), h * 0.52, h * 0.36, BLACK, w * 0.62); break;
    }
    case "crosswalk": c.fillStyle = BLACK; diamond(c, w, 0.5); c.fillStyle = YELLOW; diamond(c, w, 0.465);
      c.fillStyle = c.strokeStyle = BLACK; c.beginPath(); c.arc(w * 0.52, h * 0.25, w * 0.055, 0, 7); c.fill();
      c.lineWidth = w * 0.06; c.lineCap = "round"; c.beginPath(); for (const [x0, y0, x1, y1] of [[0.5, 0.36, 0.49, 0.54], [0.49, 0.54, 0.38, 0.74], [0.49, 0.54, 0.6, 0.74], [0.5, 0.38, 0.38, 0.5], [0.5, 0.38, 0.62, 0.48]] as const) { c.moveTo(x0 * w, y0 * h); c.lineTo(x1 * w, y1 * h); } c.stroke(); break;
    case "bus": plate("#1b4a8f", WHITE); text("BUS", w / 2, h * 0.15, h * 0.2, WHITE); text("STOP", w / 2, h * 0.87, h * 0.2, WHITE);
      c.fillStyle = WHITE; c.fillRect(w * 0.2, h * 0.3, w * 0.6, h * 0.36); c.fillRect(w * 0.26, h * 0.66, w * 0.12, h * 0.06); c.fillRect(w * 0.62, h * 0.66, w * 0.12, h * 0.06); c.fillStyle = "#1b4a8f"; c.fillRect(w * 0.26, h * 0.35, w * 0.48, h * 0.14); break;
    case "back": c.fillStyle = METAL; c.fillRect(0, 0, w, h); break;
    case "backdiamond": c.fillStyle = METAL; diamond(c, w, 0.5); break;
    default: { // a turn rule by its map name
      plate(WHITE, BLACK);
      const only = kind!.startsWith("only"), y = only ? 0.42 : 0.5;
      if (/left/.test(kind!)) arrow([[0.66, y + 0.28], [0.66, y - 0.08], [0.38, y - 0.08]], -Math.PI / 2);
      else if (/right/.test(kind!)) arrow([[0.34, y + 0.28], [0.34, y - 0.08], [0.62, y - 0.08]], Math.PI / 2);
      else if (/u_turn/.test(kind!)) arrow([[0.66, 0.76], [0.66, 0.3], [0.36, 0.3], [0.36, 0.56]], Math.PI);
      else arrow([[0.5, y + 0.28], [0.5, y - 0.16]], 0);
      if (only) text("ONLY", w / 2, h * 0.85, h * 0.2, BLACK);
      else { c.strokeStyle = RED; c.lineWidth = w * 0.08; c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, 7); c.moveTo(w * 0.22, h * 0.22); c.lineTo(w * 0.78, h * 0.78); c.stroke(); }
    }
  }
}
function diamond(c: CanvasRenderingContext2D, w: number, r: number): void {
  c.beginPath(); for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) c.lineTo(w * (0.5 + x * r), w * (0.5 + y * r)); c.fill();
}

// Every road sign: one mesh and one texture for all the faces, and one set of posts.
export class RoadSigns implements System {
  private posts: InstanceSet;

  constructor(scene: Scene, { faces, posts }: SignPlan, heightAt: (x: number, z: number) => number, colliders?: Colliders) {
    // Atlas: street names first, two cells wide and half a cell high, then the square signs.
    const arts = [...new Set([...faces.map((f) => f.art), "back", "backdiamond"])], wide = arts.filter((a) => a.startsWith("name:")), square = arts.filter((a) => !a.startsWith("name:"));
    const cols = 16, W = cols * N, nameRows = Math.ceil(wide.length / 8), squareTop = nameRows * (N / 2), need = squareTop + Math.ceil(square.length / cols) * N, H = 2 ** Math.ceil(Math.log2(Math.max(N, need)));
    const rects = new Map<string, [number, number, number, number]>();
    wide.forEach((a, i) => rects.set(a, [(i % 8) * 2 * N, Math.floor(i / 8) * (N / 2), 2 * N, N / 2]));
    square.forEach((a, i) => rects.set(a, [(i % cols) * N, squareTop + Math.floor(i / cols) * N, N, N]));
    const tex = new DynamicTexture("roadSigns", { width: W, height: H }, scene, true), c = tex.getContext() as unknown as CanvasRenderingContext2D;
    for (const [art, [x, y, w, h]] of rects) { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); drawSign(c, art, w, h); c.restore(); }
    uploadOnce(tex);
    tex.hasAlpha = true;
    tex.anisotropicFilteringLevel = 8;
    const mat = new StandardMaterial("roadSigns", scene);
    mat.diffuseTexture = tex;
    mat.specularColor = Color3.Black();
    mat.emissiveColor = new Color3(0.12, 0.12, 0.12); // signs throw light back, so they stay readable at night

    const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
    const quad = (x: number, y: number, z: number, yaw: number, w: number, h: number, art: string): void => {
      const [rx, ry, rw, rh] = rects.get(art)!, s = Math.sin(yaw), k = Math.cos(yaw), n = positions.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
        positions.push(x + k * (u - 0.5) * w, y + (v - 0.5) * h, z - s * (u - 0.5) * w);
        normals.push(-s, 0, -k);
        uvs.push((rx + 0.5 + u * (rw - 1)) / W, 1 - (ry + rh - 0.5 - v * (rh - 1)) / H);
      }
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    for (const f of faces) {
      const y = heightAt(f.x, f.z) + f.y;
      quad(f.x, y, f.z, f.yaw, f.w, f.h, f.art);
      if (!/^(name|stop|oneway|bus)/.test(f.art)) quad(f.x + Math.sin(f.yaw) * 0.01, y, f.z + Math.cos(f.yaw) * 0.01, f.yaw + Math.PI, f.w, f.h, DIAMOND.has(f.art) ? "backdiamond" : "back");
    }
    const mesh = new Mesh("roadSigns", scene), data = new VertexData();
    Object.assign(data, { positions, normals, uvs, indices });
    if (positions.length) data.applyToMesh(mesh);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();

    const h = S.post + 0.75, post = merge([paint(MeshBuilder.CreateBox("p", { width: 0.05, depth: 0.05, height: h }, scene), [0.55, 0.56, 0.57], 0, h / 2, 0)], "signPost", vertexColorMaterial(scene, "signPost"));
    const matrices = new Float32Array(posts.length * 16), { nearRadius, cosHalf, refillSec } = CONFIG.props;
    posts.forEach(({ x, z }, i) => { const y = heightAt(x, z); writeMatrix(matrices, i, x, y, z, 0, 1, 1, 1); colliders?.add({ x, z, r: CONFIG.colliders.lampR, y0: y, h }); });
    this.posts = new InstanceSet(scene, [post], matrices, new Float32Array(posts.length * 4).fill(1), { farDist: [CONFIG.fog.end], nearRadius, cosHalf, refillSec });
  }

  update(dt: number): void { this.posts.update(dt); }
}
