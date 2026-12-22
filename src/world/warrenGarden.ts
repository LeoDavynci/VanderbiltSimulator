// Terrain-following details for the three seating gardens in IMG_5722.
// Keep the soft planting in the building's draw-only layer. Solid trunks,
// bench seats and the paths use the normal campus systems.
import { COURT_WALKS, inWarrenCourt } from "../../shared/warrenCourtFit";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { rand01 } from "../props/streetProps";
import type { HeightAt } from "./buildingBase";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addGroundPavement } from "./buildingPaving";
import { pointInRing } from "./buildingParts";
import { addBeam } from "./interiorParts";
import type { Pt } from "./pathsGeometry";

const G = CONFIG.warrenCourtyard.garden;
const up: V = [0, 1, 0];
// Follow the inside of each curve, including the narrow neck beside the glass
// walk. Leave the lawn at the Moore end and the central triangle open.
// prettier-ignore
const beds: Pt[][]=[
 [[188.22,-85.45],[190.38,-85.45],[190.38,-79.88],[196.69,-79.88],[196.69,-74.43],[198.54,-74.38],[198.45,-73.26],[195.91,-73.16],[193.92,-73.59],[191.97,-74.54],[190.06,-75.68],[188.83,-76.62],[188.24,-77.41],[188.07,-78.24],[188.15,-81.62]],
 [[177.53,-73.86],[180.52,-73.88],[182.6,-73.88],[183.45,-73.75],[183.96,-73.32],[184.23,-72.6],[184.12,-71.81],[183.72,-70.16],[182.58,-66.49],[182.11,-64.23],[181.89,-63.61],[181.12,-63.13],[177.56,-63.12]],
 [[177.54,-59.76],[178.41,-60.54],[180.41,-60.58],[181.14,-60.27],[181.27,-59.86],[180.47,-58.98],[179.54,-57.62],[177.62,-55.05],[175.95,-53.51],[174.03,-52.34],[172.27,-51.44],[169.13,-50.63],[167.74,-50.74],[169.25,-54.47],[172.78,-54.47],[173.11,-59.54]],
 [[169.08,-79.4],[177.33,-79.4],[176.74,-80.77],[175.76,-81.52],[173.58,-82.12],[170.64,-82.59],[169.96,-84.98],[169.09,-85.14]],
 [[184.85,-54.61],[195.39,-54.64],[195.39,-46.36],[191.1,-46.36],[191.1,-44.02],[204.79,-44.02],[204.79,-69.11],[203.18,-69.93],[201.93,-70.09],[201.15,-69.89],[200.49,-69.35],[200.17,-68.42],[200.27,-67.17],[200.65,-65.14],[200.69,-62.47],[200.13,-60.75],[199.02,-59.91],[197.49,-58.94],[194.03,-58.28],[191.78,-57.96],[188.57,-58.23],[186.29,-58.82],[183.46,-59.24],[181.64,-57.36],[180.21,-55.18],[179.92,-53.96],[181.16,-52.89],[183.25,-52.21],[185.7,-52.16]],
 [[164.38,-47.41],[168.53,-47.8],[171.68,-48.02],[174.04,-48.99],[176.18,-48.2],[177.37,-47.52],[177.28,-44.11],[164.22,-44.11]]
];

export function addWarrenGarden(detail: MeshData, grid: number, ground: HeightAt): void {
  let cursor = 0;
  const random = () => rand01(G.seed, cursor++);
  const yAt = (u: number, w: number) => terrainSurfaceAt(ground, ...gridPoint(grid, u, w));
  const emit = (x: number, y: number, z: number, c: readonly number[]) => vert(detail, [x, y, z], up, [0, 0], c);
  for (const ring of beds) {
    const outline = ring.map(([u, w]) => gridPoint(grid, u, w));
    // A continuous dark layer under arching blades prevents bright lawn
    // showing through on the steeper stretches. It sits below the pavement.
    const start = detail.positions.length / 3;
    addGroundPavement(detail, outline, G.lift, G.understory, ground);
    // Vary cover continuously across triangle boundaries so the mounds
    // read as soft drifts rather than a single solid fill.
    for (let i = start; i < detail.positions.length / 3; i++) {
      const x = detail.positions[3 * i]!,
        z = detail.positions[3 * i + 2]!;
      const shade = 1 + 0.12 * Math.sin(1.28 * x + z) * Math.cos(1.9 * z) + 0.064 * Math.sin(x - 2 * z);
      for (let c = 0; c < 3; c++) detail.colors[4 * i + c]! *= shade;
    }
    const us = ring.map((p) => p[0]),
      ws = ring.map((p) => p[1]);
    const u0 = Math.min(...us),
      w0 = Math.min(...ws),
      u1 = Math.max(...us),
      w1 = Math.max(...ws);
    for (let i = 0; i < (u1 - u0) * (w1 - w0) * G.tufts; i++) {
      const u = u0 + random() * (u1 - u0),
        w = w0 + random() * (w1 - w0);
      if (!pointInRing(u, w, ring)) continue;
      const [x, z] = gridPoint(grid, u, w),
        y = yAt(u, w) + G.lift;
      const wave = Math.sin(u * 1.4 + w * 0.7) * Math.cos(w * 1.9);
      const h = G.height * (0.55 + 0.71 * random() + 0.32 * wave);
      const tint = G.greens[Math.floor(random() * G.greens.length)]!;
      // Each spray has one shared, dark heart, a lit shoulder and tapered tips.
      const root = emit(x, y - 0.045, z, G.heart);
      const turn = random() * Math.PI * 2;
      for (let k = 0; k < 5; k++) {
        const a = turn + k * 2.4,
          dx = Math.cos(a),
          dz = Math.sin(a);
        const r = h * (0.68 + random() * 0.87),
          reach = 0.36 * r;
        const left = emit(x + reach * dx - 0.031 * dz, y + h * 0.78, z + reach * dz + 0.031 * dx, tint);
        const right = emit(x + reach * dx + 0.031 * dz, y + h * 0.78, z + reach * dz - 0.031 * dx, tint);
        const tip = emit(x + r * dx, y + h * (0.37 + random() * 0.85), z + r * dz, tint);
        tri(detail, root, left, right, up);
        tri(detail, left, right, tip, up);
      }
    }
  }

  // Small light and dark inclusions in the exposed aggregate, most visible
  // beside the benches at 0:38. Draw only on the centre ribbon of each walk.
  for (const walk of Object.values(COURT_WALKS)) {
    for (let i = 1; i < walk.length; i++) {
      const [u, w] = walk[i - 1]!,
        du = walk[i]![0] - u,
        dw = walk[i]![1] - w;
      const length = Math.hypot(du, dw);
      if (length < 0.001 || u < 166) continue;
      for (let j = 0; j < length * G.chipsPerMeter; j++) {
        const t = random(),
          s = ((random() - 0.5) * 1.94) / length;
        const [x, z] = gridPoint(grid, u + t * du - s * dw, w + t * dw + s * du);
        const y = terrainSurfaceAt(ground, x, z) + CONFIG.paths.heights.sidewalk + 0.006;
        const r = 0.008 + random() * 0.016,
          shade = G.chips[j % G.chips.length]!;
        tri(detail, emit(x - r, y, z - r * 0.36, shade), emit(x + r, y, z - r * 0.6, shade), emit(x, y, z + r, shade), up);
      }
    }
  }

  // Pale multiple leaders under the high, spreading crowns at the far end.
  // Use the actual tree placements to keep bark, roots and foliage together.
  for (const [bearing, u, w, height, radius, genus] of CONFIG.trees.planted) {
    if (bearing !== grid || !inWarrenCourt(...gridPoint(grid, u, w))) continue;
    const y = yAt(u, w);
    const pale = genus === "Lagerstroemia";
    if (pale || genus === "Cornus") {
      const color = pale ? G.paleBark : G.bark;
      const n = pale ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const t = (i * 2 * Math.PI) / n + random() * 0.49,
          dx = Math.cos(t),
          dz = Math.sin(t);
        const at = (r: number, h: number): V => [u + r * dx, w + r * dz, y + h * height];
        const start = at(0.13, -0.015),
          elbow = at(0.38 + random() * 0.14, 0.32),
          end = at(radius * 0.46, 0.87);
        addBeam(detail, grid, start, elbow, 0.098, 0.11, color);
        addBeam(detail, grid, elbow, end, 0.067, 0.072, color);
        addBeam(detail, grid, elbow, at(radius * 0.66, 0.85), 0.039, 0.043, color);
      }
    }
    // A little leaf litter collects in the shade of each crown.
    for (let i = 0; i < G.leaves; i++) {
      const t = random() * Math.PI * 2,
        r = radius * Math.sqrt(random());
      const a = u + Math.cos(t) * r,
        b = w + Math.sin(t) * r;
      if (!beds.some((ring) => pointInRing(a, b, ring))) continue;
      const [x, z] = gridPoint(grid, a, b),
        l = 0.042 + random() * 0.055;
      const angle = random() * Math.PI * 2,
        dx = Math.cos(angle) * l,
        dz = Math.sin(angle) * l;
      const h = yAt(a, b) + G.lift + 0.026;
      const tint = G.leafTones[i % G.leafTones.length]!;
      const one = emit(x + dx, h, z + dz, tint),
        two = emit(x - dx, h, z - dz, tint);
      for (const side of [-0.52, 0.52]) tri(detail, one, two, emit(x + dz * side, h + 0.014, z - dx * side, tint), up);
    }
  }

  // The winter lawn is worn and flecked with leaves behind the paired benches.
  for (let i = 0; i < G.leaves * 2; i++) {
    const u = 187.8 + random() * 3.5,
      w = -70.66 + random() * 1.83;
    if (w > -68.17 - (u - 187.8) * 0.67 || w < -72.95 + (u - 187.8) * 0.59) continue;
    const [x, z] = gridPoint(grid, u, w),
      y = yAt(u, w) + 0.018;
    const r = 0.024 + random() * 0.057,
      c = G.leafTones[i % G.leafTones.length]!;
    tri(detail, emit(x - r, y, z, c), emit(x + 0.4 * r, y + 0.016, z + r * 0.6, c), emit(x + r, y, z - r * 0.3, c), up);
  }
}
