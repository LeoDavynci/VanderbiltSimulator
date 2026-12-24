// A lit screen on an interior wall that moves: either its picture slides sideways, or it is redrawn a few times a second.
import { Color3, DynamicTexture, StandardMaterial, Texture, type Mesh, type Scene } from "@babylonjs/core";
import type { MeshData } from "./buildingGeometry";

export interface LiveScreen {
  id: string;
  mesh: MeshData;
  width: number;
  height: number;
  paint: (g: CanvasRenderingContext2D, seconds: number) => void;
  /** Redraws a second. Without it the picture is painted once. */
  fps?: number;
  /** Picture widths a second that it slides to the left. */
  scroll?: number;
}

/** Runs until the mesh is disposed. */
export function runLiveScreen(scene: Scene, mesh: Mesh, screen: LiveScreen): void {
  const texture = new DynamicTexture(mesh.name, { width: screen.width, height: screen.height }, scene, true);
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.anisotropicFilteringLevel = 8;
  const g = texture.getContext() as unknown as CanvasRenderingContext2D, material = new StandardMaterial(mesh.name, scene);
  material.diffuseTexture = texture;
  material.disableLighting = true;
  material.emissiveColor = Color3.White();
  material.fogEnabled = false;
  mesh.material = material;
  let time = 0, drawn = 0;
  const draw = (): void => { screen.paint(g, time); texture.update(); drawn = time; };
  draw();
  const tick = scene.onBeforeRenderObservable.add(() => {
    time += scene.getEngine().getDeltaTime() / 1000;
    if (screen.scroll) texture.uOffset = (time * screen.scroll) % 1;
    if (screen.fps && time - drawn >= 1 / screen.fps) draw();
  });
  mesh.onDisposeObservable.addOnce(() => { scene.onBeforeRenderObservable.remove(tick); material.dispose(false, true); });
}
