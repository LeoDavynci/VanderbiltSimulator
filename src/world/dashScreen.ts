import { DynamicTexture, MeshBuilder, StandardMaterial, Color3, type Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { JUMBOTRON } from "../../shared/fitRecFields";
import { TRACK } from "../../shared/track";
import { DASHES, type DashRecords } from "../net/dashBoard";
import { dashTime } from "../systems/trackDash";

const W = 1024, H = 512;

/** The lit face of the jumbotron by the track (its frame and posts are slabs in shared/fitRecFields.ts). Returns how to write the records on it. */
export function addDashScreen(scene: Scene, groundAt: (x: number, z: number) => number): (records: DashRecords) => void {
  const J = JUMBOTRON, [x, z] = gridPoint(TRACK.grid, J.u, J.w), [fx, fz] = gridPoint(TRACK.grid, 0, 1); // it faces east, onto the track
  const mesh = MeshBuilder.CreatePlane("dashScreen", { width: J.width, height: J.height }, scene);
  mesh.position.set(x + fx * J.face, groundAt(x, z) + J.rise + J.height / 2 + J.border, z + fz * J.face);
  mesh.rotation.y = Math.atan2(-fx, -fz);
  mesh.isPickable = false;
  const tex = new DynamicTexture("dashScreen", { width: W, height: H }, scene, true), mat = new StandardMaterial("dashScreen", scene);
  mat.disableLighting = true;
  mat.emissiveTexture = tex;
  mat.diffuseColor = Color3.Black();
  mesh.material = mat;
  return (records) => {
    const g = tex.getContext() as CanvasRenderingContext2D;
    g.fillStyle = "#0b0d11"; g.fillRect(0, 0, W, H);
    g.textBaseline = "middle"; g.textAlign = "center";
    g.fillStyle = "#dccb93"; g.font = "800 64px Barlow, system-ui, sans-serif"; g.fillText("TRACK RECORDS", W / 2, 62);
    g.fillRect(40, 112, W - 80, 4);
    DASHES.forEach((d, i) => {
      const y = 170 + i * 90, top = records[i];
      g.font = "800 56px Barlow, system-ui, sans-serif";
      g.textAlign = "left"; g.fillStyle = "#dccb93"; g.fillText(`${d} M`, 48, y);
      g.fillStyle = "#f4f1e6"; g.fillText(top?.name ?? "---", 270, y, 450);
      g.textAlign = "right"; g.fillText(top ? dashTime(top.sec) : "--", W - 48, y);
    });
    tex.update();
  };
}
