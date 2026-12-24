// Original procedural props for the quests: the not very mini fridge, the ID card, a squirrel sized lanyard and the mark over a quest giver.
import { Color3, DynamicTexture, Mesh, MeshBuilder, StandardMaterial, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { paint, vertexColorMaterial } from "../player/avatar";

const F = CONFIG.quest.fridge;
type RGB = readonly [number, number, number];
const WHITE: RGB = [0.93, 0.93, 0.9], SEAM: RGB = [0.2, 0.21, 0.23], STEEL: RGB = [0.62, 0.65, 0.68], GOLD: RGB = [0.85, 0.65, 0.2], BLACK: RGB = [0.1, 0.1, 0.1];

function box(scene: Scene, w: number, h: number, d: number, x: number, y: number, z: number, c: RGB): Mesh {
  return paint(MeshBuilder.CreateBox("questPart", { width: w, height: h, depth: d }, scene), c, x, y, z);
}

function merged(scene: Scene, name: string, parts: Mesh[]): Mesh {
  const m = Mesh.MergeMeshes(parts, true)!;
  m.name = name;
  m.material = vertexColorMaterial(scene, name);
  m.isPickable = false;
  return m;
}

/** Stands on its origin with the door toward +z. It says MINI on both sides, so whoever carries it can read it too. */
export function fridgeMesh(scene: Scene): Mesh {
  const { w, h, d } = F, front = d / 2;
  const m = merged(scene, "questFridge", [
    box(scene, w, h - 0.05, d, 0, h / 2 + 0.025, 0, WHITE),
    box(scene, w - 0.08, 0.05, d - 0.08, 0, 0.025, 0, SEAM),
    box(scene, w + 0.004, 0.015, 0.05, 0, h * 0.7, front, SEAM), // between the doors
    box(scene, 0.035, h * 0.2, 0.04, w * 0.38, h * 0.83, front + 0.03, STEEL), box(scene, 0.035, h * 0.3, 0.04, w * 0.38, h * 0.48, front + 0.03, STEEL),
    box(scene, 0.09, 0.09, 0.01, -w * 0.3, h * 0.86, front + 0.005, GOLD), box(scene, 0.12, 0.08, 0.01, -w * 0.12, h * 0.8, front + 0.005, BLACK), // magnets
    box(scene, w + 0.012, 0.06, d + 0.012, 0, h * 0.2, 0, GOLD), // the strap that is not helping
  ]);
  const tex = new DynamicTexture("questFridgeMini", { width: 256, height: 128 }, scene, true);
  tex.drawText("MINI", null, 98, "900 100px Barlow, sans-serif", "#1c1c1c", "#ededE6", true);
  const mat = new StandardMaterial("questFridgeMini", scene);
  mat.diffuseTexture = tex;
  mat.specularColor = Color3.Black();
  for (const back of [false, true]) {
    const sign = MeshBuilder.CreatePlane("questFridgeMini", { width: w * 0.62, height: w * 0.31 }, scene);
    sign.parent = m;
    sign.position.set(0, h * 0.5, (back ? -1 : 1) * (front + 0.006));
    sign.rotation.y = back ? 0 : Math.PI; // a plane faces -z
    sign.material = mat;
    sign.isPickable = false;
  }
  return m;
}

/** Hangs a lanyard round the squirrel's neck. */
export function wearLanyard(scene: Scene, neck: TransformNode): Mesh {
  const cord = MeshBuilder.CreateTorus("questPart", { diameter: 0.088, thickness: 0.011, tessellation: 14 }, scene);
  cord.rotation.x = 1.15;
  const m = merged(scene, "questLanyard", [paint(cord, GOLD, 0, -0.012, 0.004), box(scene, 0.007, 0.03, 0.004, 0, -0.052, 0.034, GOLD), box(scene, 0.046, 0.034, 0.004, 0, -0.082, 0.036, WHITE), box(scene, 0.046, 0.01, 0.005, 0, -0.07, 0.036, BLACK)]);
  m.parent = neck;
  return m;
}

/** Your ID card, held crosswise in its teeth. */
export function stolenCard(scene: Scene, head: TransformNode): Mesh {
  const m = merged(scene, "questCard", [box(scene, 0.09, 0.054, 0.004, 0, -0.036, 0.09, WHITE), box(scene, 0.09, 0.013, 0.006, 0, -0.018, 0.09, BLACK), box(scene, 0.022, 0.026, 0.006, -0.027, -0.045, 0.09, GOLD)]);
  m.parent = head;
  return m;
}

/** An exclamation mark that glows, its origin at the foot. */
export function questMark(scene: Scene): Mesh {
  const dot = MeshBuilder.CreateSphere("questPart", { diameter: 0.16, segments: 8 }, scene);
  dot.position.y = 0.08;
  const bar = MeshBuilder.CreateCylinder("questPart", { height: 0.42, diameterTop: 0.19, diameterBottom: 0.1, tessellation: 12 }, scene);
  bar.position.y = 0.43;
  const m = Mesh.MergeMeshes([dot, bar], true)!, mat = new StandardMaterial("questMark", scene);
  mat.disableLighting = true;
  mat.emissiveColor = Color3.FromHexString(CONFIG.quest.color);
  m.name = "questMark";
  m.material = mat;
  m.isPickable = false;
  return m;
}
