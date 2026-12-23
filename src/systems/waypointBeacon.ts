import { Color3, Constants, Mesh, MeshBuilder, StandardMaterial, VertexBuffer, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Waypoints } from "./waypoint";

const W = CONFIG.ui.waypoint;
export interface BeaconStyle { color: readonly number[]; height: number; radius: number; farWidth: number; sink: number }
const AMBER: BeaconStyle = { color: W.beaconColor, height: W.beaconHeightM, radius: W.beaconRadiusM, farWidth: W.beaconFarWidth, sink: 2 };

/** One open cylinder of light, bright at the foot. Its origin is halfway up. */
export function beaconMesh(scene: Scene, style: BeaconStyle): Mesh {
  const m = MeshBuilder.CreateCylinder("waypointBeacon", { height: style.height, diameter: style.radius * 2, tessellation: 20, subdivisions: 12, cap: Mesh.NO_CAP, updatable: false }, scene);
  const count = m.getTotalVertices(), pos = m.getVerticesData("position")!, colors = new Float32Array(count * 4), [r, g, b] = style.color as [number, number, number];
  for (let i = 0; i < count; i++) {
    const t = pos[i * 3 + 1]! / style.height + 0.5; // 0 at the foot, 1 at the top
    colors.set([r, g, b, 0.78 * (1 - t) ** 2 + 0.05], i * 4);
  }
  m.setVerticesData(VertexBuffer.ColorKind, colors);
  m.hasVertexAlpha = true;
  m.useVertexColors = true;
  const mat = new StandardMaterial("waypointBeaconMat", scene);
  mat.disableLighting = true;
  mat.emissiveColor = new Color3(1, 1, 1); // the vertex color tints it
  mat.alphaMode = Constants.ALPHA_COMBINE;
  mat.backFaceCulling = false;
  mat.fogEnabled = false;
  mat.disableDepthWrite = true;
  m.material = mat;
  m.isPickable = false;
  m.checkCollisions = false;
  m.alwaysSelectAsActiveMesh = true; // tall and thin: never cull it by its box
  m.receiveShadows = false;
  return m;
}

/** A tall translucent light pillar at the waypoint: one open cylinder, unlit, amber, bright at the base and fading out toward the top. One draw call, fog does not touch it, so it shows from across the campus. Alpha blended, not additive: additive washes out to white against the sky. */
export class WaypointBeacon implements System {
  private readonly mesh: Mesh;

  constructor(scene: Scene, private readonly waypoints: Pick<Waypoints, "current">, private readonly groundAt: (x: number, z: number) => number, private readonly visible: () => boolean = () => true, private readonly style: BeaconStyle = AMBER) {
    this.mesh = beaconMesh(scene, style);
    this.mesh.setEnabled(false);
  }

  update(): void {
    const w = this.waypoints.current, show = !!w && this.visible();
    if (this.mesh.isEnabled() !== show) this.mesh.setEnabled(show);
    if (!w || !show) return;
    this.mesh.position.set(w.x, this.groundAt(w.x, w.z) + this.style.height / 2 - this.style.sink, w.z); // the foot sits a little under the ground
    const cam = this.mesh.getScene().activeCamera;
    const far = cam ? Math.hypot(cam.globalPosition.x - w.x, cam.globalPosition.z - w.z) : 0;
    const widen = Math.max(1, (far * this.style.farWidth) / this.style.radius); // thin things vanish at a distance
    this.mesh.scaling.set(widen, 1, widen);
  }

  dispose(): void { this.mesh.dispose(false, true); }
}
