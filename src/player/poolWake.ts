import { Color3, MeshBuilder, Vector3, type LinesMesh, type Scene } from "@babylonjs/core";
import { hyperState } from "../world/hyperMaterial";

// Broken wave crests travel out from each shoulder and trail the swimmer.
export class PoolWake {
  private mesh?: LinesMesh;
  private lines = Array.from({ length: 8 }, () => Array.from({ length: 9 }, () => new Vector3()));
  hide() { const hyper = hyperState(); if (hyper) hyper.wake[2] = 0; this.mesh?.setEnabled(false); }

  update(scene: Scene, x: number, z: number, surface: number, yaw: number, depth: number, phase: number, speed: number, shader = true) {
    const hyper = hyperState(); // the Hyper water shader draws the rings itself
    if (hyper && shader) { this.mesh?.setEnabled(false); hyper.wake = [x, z, depth, phase]; return; }
    if (hyper) hyper.wake[2] = 0;
    if (!depth) return this.hide();
    this.lines.forEach((line,i) => {
      const side = i%2 ? 1 : -1;
      const age = (phase/(Math.PI*4) + i/8)%1;
      const radius = (.23 + .52*age)*depth;
      line.forEach((v,j) => {
        const angle = (j/8-.5)*(1-age)*2.3;
        v.set(side*radius*Math.cos(angle),0,radius*Math.sin(angle)-age*speed*.36);
      });
    });
    this.mesh = MeshBuilder.CreateLineSystem("swimWake",{lines:this.lines,updatable:true,instance:this.mesh},scene);
    this.mesh.setEnabled(true);
    this.mesh.isPickable=false;
    this.mesh.color=Color3.FromHexString("#bdf8ff");
    this.mesh.position.set(x,surface+.012,z);
    this.mesh.rotation.y=yaw;
  }
}
