import { type Scene, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";

const LOOK = Vector3.Forward();

/** What the camera could have on screen this frame: a cone through the corners of the picture, viewMarginDeg wider. People outside it need no pose. */
export class ViewCone {
  /** The camera's position, or null without a camera (then everything counts as seen). */
  eye: Vector3 | null = null;
  private look = LOOK;
  private cos = -1;

  aim(scene: Scene): void {
    const cam = scene.activeCamera;
    this.eye = cam?.globalPosition ?? null;
    if (!cam) return;
    this.look = cam.getDirection(LOOK);
    const corner = Math.atan(Math.tan(cam.fov / 2) * Math.hypot(1, scene.getEngine().getAspectRatio(cam)));
    this.cos = Math.cos(Math.min(Math.PI, corner + CONFIG.crowd.lod.viewMarginDeg * Math.PI / 180));
  }

  /** Whether someone with their feet at (x, y, z) could be on screen. */
  sees(x: number, y: number, z: number): boolean {
    if (!this.eye) return true;
    const dx = x - this.eye.x, dy = y + 1 - this.eye.y, dz = z - this.eye.z, d = Math.hypot(dx, dy, dz);
    return d < CONFIG.crowd.lod.viewNear || dx * this.look.x + dy * this.look.y + dz * this.look.z >= this.cos * d;
  }
}
