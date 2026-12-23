import { DynamicTexture, Mesh, MeshBuilder, StandardMaterial, Color3, type Scene, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";

const B = CONFIG.basketball;
const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

/** The ball, unit of its own radius, painted once: pebbled leather with the eight panel seams. */
export function basketballMesh(scene: Scene): Mesh {
  const T = B.paint, m = MeshBuilder.CreateSphere("basketball", { diameter: B.ball.r * 2, segments: 20 }, scene);
  const tex = new DynamicTexture("basketball", { width: T.w, height: T.h }, scene, true), g = tex.getContext(), base = rgb(B.colors.ball), seam = rgb(B.colors.seam);
  const data = new ImageData(T.w, T.h);
  for (let j = 0, o = 0; j < T.h; j++) for (let i = 0; i < T.w; i++, o += 4) {
    const a = (i / T.w) * Math.PI * 2, t = (j / T.h) * Math.PI, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a);
    const near = Math.min(Math.abs(y), Math.abs(z), Math.abs(Math.abs(x) - T.curveAt) * 1.3), k = Math.min(1, Math.max(0, (near - T.seam) / T.soft)); // two great circles and two curved ribs
    const pebble = 1 + T.pebble * (((Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1 + 1) % 1 - 0.5);
    for (let c = 0; c < 3; c++) data.data[o + c] = seam[c]! + (base[c]! * pebble - seam[c]!) * k;
    data.data[o + 3] = 255;
  }
  (g as unknown as CanvasRenderingContext2D).putImageData(data, 0, 0);
  tex.update();
  const mat = new StandardMaterial("basketball", scene);
  mat.diffuseTexture = tex;
  mat.specularColor = new Color3(0.12, 0.12, 0.12);
  mat.specularPower = 24;
  m.material = mat;
  m.isPickable = false;
  m.layerMask = CONFIG.render.sharedLayerMask;
  m.setEnabled(false);
  return m;
}

/** A soft dark spot under the ball, so its height reads. Lies flat, scale it to size. */
export function ballShadow(scene: Scene): Mesh {
  const m = MeshBuilder.CreateDisc("basketballShadow", { radius: B.ball.r * 1.5, tessellation: 20 }, scene), n = m.getTotalVertices();
  m.rotation.x = Math.PI / 2;
  m.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: n }, (_, i) => [0, 0, 0, i === 0 ? B.shadow : 0]).flat());
  m.hasVertexAlpha = true;
  const mat = new StandardMaterial("basketballShadow", scene);
  mat.disableLighting = true;
  mat.emissiveColor = Color3.Black();
  mat.backFaceCulling = false;
  mat.zOffset = -2;
  m.material = mat;
  m.isPickable = false;
  m.layerMask = CONFIG.render.sharedLayerMask;
  m.setEnabled(false);
  return m;
}
