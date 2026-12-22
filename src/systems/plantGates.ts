import { Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { gridPoint, toGrid } from "../../shared/grid";
import { PLANT_GRID, plantFence, plantGates } from "../../shared/plantKit";
import { CONFIG } from "../core/config";
import type { HeightAt } from "../world/buildingBase";
import { emptyMesh } from "../world/buildingGeometry";
import { addPicketFence } from "../world/buildingParts2";

const gate = CONFIG.plantGate;
const interaction = CONFIG.entrances.interaction;

export function plantGateController(scene: Scene, heightAt: HeightAt, onMove: () => void) {
  const material = new StandardMaterial("plantIron", scene);
  const panels = Object.values(plantGates).map(({ u, start, end, slide }) => {
    const mid = (start + end) / 2, half = (end - start) / 2;
    const y = heightAt(...gridPoint(PLANT_GRID, u, mid));
    const data = emptyMesh();
    addPicketFence(data, [[-half, 0], [half, 0]], () => 0, plantFence.height, plantFence.pitch, CONFIG.massing.tones.iron);
    const mesh = new Mesh("plantGate", scene);
    const vertices = new VertexData();
    vertices.positions = data.positions;
    vertices.normals = data.normals;
    vertices.colors = data.colors;
    vertices.indices = data.indices;
    vertices.applyToMesh(mesh);
    mesh.material = material;
    mesh.layerMask = CONFIG.render.outdoorLayerMask;
    mesh.rotation.y = PLANT_GRID * Math.PI / 180;
    mesh.checkCollisions = true;
    function place(progress: number) {
      // The two west leaves retract on opposite tracks behind the same fixed section.
      const [x, z] = gridPoint(PLANT_GRID, u + slide * gate.trackOffset, mid + progress * slide * (end - start + gate.overlap));
      mesh.position.set(x, y, z);
      mesh.computeWorldMatrix(true);
    }
    place(0);
    return { u, start, end, y, mesh, place, progress: 0, open: false };
  });

  return {
    update(pose: { x: number; y: number; z: number }, dt: number, walking: boolean, pressed: () => boolean) {
      const [u, w] = toGrid(PLANT_GRID, pose.x, pose.z);
      let prompt = "";
      for (const panel of panels) {
        const distance = Math.hypot(u - panel.u, Math.max(panel.start - w, 0, w - panel.end));
        if (distance > gate.closeDistance) panel.open = false;
        if (walking && distance <= interaction.reach && Math.abs(pose.y - panel.y) <= interaction.heightReach && !panel.open) {
          if (pressed()) panel.open = true;
          else prompt = "Open gate";
        }
        const next = Math.max(0, Math.min(1, panel.progress + (panel.open ? dt : -dt) / gate.seconds));
        if (next !== panel.progress) {
          panel.progress = next;
          panel.place(next);
          if (distance <= interaction.reach) onMove();
        }
      }
      return prompt;
    },
    dispose() {
      for (const panel of panels) panel.mesh.dispose();
      material.dispose();
    },
  };
}
