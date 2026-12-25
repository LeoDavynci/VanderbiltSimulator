// One go-kart as drawn under a pose, ours or another player's, and the helmet its driver wears.
import type { Scene, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Avatar } from "../player/avatar";
import { buildHelmet, buildKart, type KartRig, poseKart } from "../world/kartMesh";

export class KartView {
  private readonly rig: KartRig;
  private helmet: TransformNode | null = null;
  private driver: Avatar | null = null;
  private spin = 0;

  constructor(private readonly scene: Scene, private readonly number: number) {
    this.rig = buildKart(scene, number);
  }

  /** Put the helmet on this driver. Safe every frame: a new one is made only when the avatar has been rebuilt. */
  wear(avatar: Avatar): void {
    const head = avatar.bones.head[0]!;
    if (this.helmet?.parent === head && !this.helmet.isDisposed()) return;
    this.helmet?.dispose();
    this.driver = avatar;
    avatar.stow(true);
    const colors = CONFIG.kart.helmets, [r, g, b] = colors[(this.number - 1) % colors.length]!;
    this.helmet = buildHelmet(this.scene, [r, g, b]);
    this.helmet.parent = head;
    this.helmet.position.y = CONFIG.kartModel.helmetUp;
  }

  /** (x, y, z): the physics point on the floor. yaw in radians, steer -1 left to 1 right, speed in m/s along the nose. */
  update(x: number, y: number, z: number, yaw: number, steer: number, speed: number, dt: number): void {
    this.rig.root.position.set(x, y, z);
    this.rig.root.rotation.y = yaw;
    this.spin = (this.spin + speed * dt / CONFIG.kartModel.wheelR) % (Math.PI * 2);
    poseKart(this.rig, steer, this.spin);
  }

  setVisible(on: boolean): void {
    this.rig.root.setEnabled(on);
    this.helmet?.setEnabled(on);
  }

  dispose(): void {
    this.helmet?.dispose();
    this.helmet = null;
    this.driver?.stow(false);
    this.rig.dispose();
  }
}
