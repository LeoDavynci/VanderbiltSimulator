import { Color3, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { ELLISTON_ENTRY, COURT_LINK, linkCenter, linkGrade } from "../../shared/warrenCourtFit";
import { gridPoint } from "../../shared/grid";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { CONFIG } from "../core/config";
import { emptyMesh } from "../world/buildingGeometry";
import { addBox } from "../world/buildingParts";

const cfg = CONFIG.warrenCourtyard;
const bearing = ((KISSAM_GRID - 90) * Math.PI) / 180;

// These doors connect two outdoor walk surfaces. They open in place, without
// triggering a level change or replacing the exterior with a fitted interior.
export function courtDoors(scene: Scene, sillY: number) {
  const material = new StandardMaterial("courtDoorAluminium", scene);
  material.emissiveColor = new Color3(...cfg.frameFill);
  material.specularColor = new Color3(0.28, 0.28, 0.26);
  const pairs = COURT_LINK.portals.map((bay) => {
    const u = linkCenter(bay),
      w = COURT_LINK.w[1],
      [x, z] = gridPoint(KISSAM_GRID, u, w);
    const y = sillY - ELLISTON_ENTRY.y + linkGrade(u);
    const half = 1.11;
    const leaves = [-1, 1].map((side) => {
      const data = emptyMesh();
      const part = (p: number, h: number, d: number, width: number, height: number, depth: number, color: readonly number[]) =>
        addBox(data, p * side, h, d, width, height, depth, 0, color);
      const white = CONFIG.massing.tones.white,
        metal = CONFIG.massing.tones.towerConcrete;
      for (const p of [0.05, half - 0.05]) part(p, 0.085, 0, 0.098, 2.402, 0.09, white);
      for (const h of [0.085, 0.96, 2.36]) part(half / 2, h, 0, half, h === 0.085 ? 0.205 : 0.126, 0.093, white);
      part(half / 2, 0.93, 0.092, half - 0.1, 0.065, 0.066, metal);
      part(half - 0.12, 0.86, -0.105, 0.035, 0.38, 0.036, metal);
      for (const h of [0.87, 1.22]) part(half - 0.12, h, -0.07, 0.037, 0.032, 0.084, metal);
      part(half / 2, 1.36, 0, 0.146, 0.119, 0.014, CONFIG.massing.tones.signBlue);
      part(half / 2, 1.455, 0, 0.146, 0.073, 0.016, [1, 0.8, 0.13, 1]);
      const mesh = new Mesh("courtGlazedDoor", scene);
      const v = new VertexData();
      v.positions = data.positions;
      v.colors = data.colors;
      v.indices = data.indices;
      v.normals = data.normals;
      v.applyToMesh(mesh);
      const [hx, hz] = gridPoint(KISSAM_GRID, u - side * half, w);
      mesh.position.set(hx, y, hz);
      mesh.rotation.y = bearing;
      mesh.material = material;
      mesh.checkCollisions = true;
      mesh.layerMask = CONFIG.render.outdoorLayerMask;
      return { mesh, side };
    });
    return { x, y, z, leaves, open: 0 };
  });
  return {
    update(p: { x: number; y: number; z: number }, dt: number) {
      for (const pair of pairs) {
        const near = Math.abs(p.y - pair.y) < cfg.doorHeightReach && Math.hypot(p.x - pair.x, p.z - pair.z) < cfg.openDistance;
        const next = Math.max(0, Math.min(1, pair.open + (near ? dt : -dt) / cfg.swingSeconds));
        if (next === pair.open) continue;
        pair.open = next;
        for (const { mesh, side } of pair.leaves) {
          mesh.rotation.y = bearing - (side * next * next * (3 - 2 * next) * Math.PI) / 2;
          mesh.computeWorldMatrix(true);
        }
      }
    },
    dispose() {
      for (const pair of pairs) for (const { mesh } of pair.leaves) mesh.dispose();
      material.dispose();
    },
  };
}
