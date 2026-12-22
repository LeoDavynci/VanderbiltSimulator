// A head and shoulders picture of a character, rendered once from in front of them. It is drawn unlit, in the colors baked into
// their mesh, so it reads the same at midnight as at noon.
import { Color3, Color4, FreeCamera, ImageProcessingConfiguration, Matrix, RenderTargetTexture, StandardMaterial, Vector3, type Scene, type TransformNode } from "@babylonjs/core";
import type { Avatar } from "./avatar";

const SIZE = 192, DISTANCE = 1.5, HEIGHT = 0.62; // pixels, meters away, meters of them in frame
const materials = new WeakMap<Scene, StandardMaterial>();

function flat(scene: Scene): StandardMaterial {
  let mat = materials.get(scene);
  if (!mat) {
    mat = new StandardMaterial("portrait", scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.White();
    mat.fogEnabled = false;
    mat.imageProcessingConfiguration = new ImageProcessingConfiguration(); // not the scene's night grade
    materials.set(scene, mat);
  }
  return mat;
}

/** A data URL, or "" if they are gone before the picture is taken. */
export async function portrait(body: Avatar): Promise<string> {
  const scene = body.root.getScene(), mesh = body.meshes[0]!, mat = flat(scene);
  await mat.forceCompilationAsync(mesh);
  // A body just made has not been put in its place and posed yet: wait for it to be drawn.
  for (let i = 0; i < 2; i++) await new Promise((r) => scene.onAfterRenderObservable.addOnce(r));
  const head = body.root.getDescendants(false, (n) => n.name === "avatarHead")[0] as TransformNode | undefined;
  if (!head || mesh.isDisposed()) return "";
  head.computeWorldMatrix(true);
  const at = head.getAbsolutePosition(), scale = body.root.scaling.y;
  // Straight at the face, wherever it is turned or tipped.
  const ahead = Vector3.TransformNormal(Vector3.Forward(), head.getWorldMatrix());
  ahead.y = 0;
  ahead.normalize();
  const target = new Vector3(at.x, at.y + 0.04 * scale, at.z);
  const cam = new FreeCamera("portrait", target.add(ahead.scale(DISTANCE)), scene, false);
  cam.setTarget(target);
  // A square picture: left to itself the camera takes the screen's shape and squeezes them thin.
  cam.freezeProjectionMatrix(Matrix.PerspectiveFovLH(2 * Math.atan((HEIGHT * scale) / 2 / DISTANCE), 1, 0.1, 10));
  cam.layerMask = mesh.layerMask;
  const rtt = new RenderTargetTexture("portrait", SIZE, scene, false);
  rtt.activeCamera = cam;
  rtt.renderList = [mesh];
  rtt.clearColor = new Color4(0, 0, 0, 0);
  rtt.setMaterialForRendering(mesh, mat);
  rtt.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
  scene.customRenderTargets.push(rtt);
  await new Promise((r) => rtt.onAfterRenderObservable.addOnce(r));
  const pixels = await rtt.readPixels();
  scene.customRenderTargets.splice(scene.customRenderTargets.indexOf(rtt), 1);
  rtt.dispose();
  cam.dispose();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d"), image = ctx?.createImageData(SIZE, SIZE);
  if (!ctx || !image || !pixels) return "";
  const from = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength), row = SIZE * 4;
  for (let y = 0; y < SIZE; y++) image.data.set(from.subarray((SIZE - 1 - y) * row, (SIZE - y) * row), y * row); // GL rows run bottom up
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
