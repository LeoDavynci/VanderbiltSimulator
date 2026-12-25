// Draws one cafe menu model on a clear background, for render.mjs to save as the menu picture.
import { Color3, Color4, DirectionalLight, Engine, FreeCamera, HemisphericLight, Scene, ShadowGenerator, Vector3 } from "@babylonjs/core";
import { buildFood } from "../../src/props/cafeModels";
import { DRINKS } from "../../src/props/cafeOrderMath";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true });

async function render(index: number): Promise<string> {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);
  const sky = new HemisphericLight("sky", new Vector3(0, 1, 0), scene);
  sky.intensity = 0.5;
  sky.groundColor = new Color3(0.5, 0.42, 0.36);
  const key = new DirectionalLight("key", new Vector3(0.55, -0.85, 0.5), scene);
  key.intensity = 0.62;
  const rim = new DirectionalLight("rim", new Vector3(-0.6, -0.35, -0.8), scene); // from behind, lifts the edge off a dark card
  rim.intensity = 0.25;
  const root = buildFood(scene, index), meshes = root.getChildMeshes();
  const { min, max } = root.getHierarchyBoundingVectors(true);
  const middle = min.add(max).scale(0.5), size = max.subtract(min);
  key.position = middle.subtract(key.direction.scale(1));
  const shadows = new ShadowGenerator(1024, key);
  shadows.usePercentageCloserFiltering = true;
  shadows.bias = 0.004;
  shadows.darkness = 0.35;
  for (const m of meshes) if (!m.hasVertexAlpha) { shadows.addShadowCaster(m); m.receiveShadows = true; }
  // Frame whatever was built: look at tall cups from the front, and further down onto cups and plates.
  const camera = new FreeCamera("eye", Vector3.Zero(), scene), tall = size.y > size.x;
  camera.fov = 0.4;
  camera.minZ = 0.01;
  camera.position = middle.add(new Vector3(0, tall ? 0.4 : 0.85, -1).normalize().scale((size.length() / 2 * (tall ? 0.95 : 0.84)) / Math.sin(camera.fov / 2)));
  camera.setTarget(middle);
  await scene.whenReadyAsync();
  scene.render();
  const url = canvas.toDataURL("image/png");
  scene.dispose();
  return url;
}

Object.assign(window, { render, count: DRINKS.length });
