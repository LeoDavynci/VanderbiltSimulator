import { passageGrade } from "../../shared/buildingPassage";
import { WARREN_ARCH } from "../../shared/warrenMooreFit";
import { passageDoor } from "../../shared/buildingPassage";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { detailOf, emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { face, gothicArch } from "./buildingMasonry";
import { addBeam, uwBox } from "./interiorParts";
import { addLight, addReflection, INTERIOR, rect, type WallFrame } from "./windowModels";

const C = CONFIG.warrenCourtyard,
  T = C.trim;
type Color = readonly number[];

// Both reveals are cut by addCoveredVault. The same door stations drive the
// trigger, sill, transom and plaque, even though the approaches slope.
export function addArchDoors(mesh: MeshData, grid: number, base: number) {
  const detail = detailOf(mesh),
    lamps = (mesh.lamps ??= emptyMesh());
  // Stone paving laid to the same fall as the collision surface.
  const arch = WARREN_ARCH,
    [a, b] = arch.u,
    mid = (arch.w[0] + arch.w[1]) / 2;
  const edge = arch.mouth.width / 2;
  const paving = (u: number, w: number): V => {
    const [x, z] = gridPoint(grid, u, mid + w);
    return [x, base + passageGrade(arch, u) + 0.008, z];
  };
  const [gx, gz] = gridPoint(grid, 1, 0);
  const fall = (arch.floor[0] - arch.floor[1]) / (b - a);
  const norm: V = [gx * fall, 1, gz * fall];
  for (let i = 0; i < 12; i++) {
    const l = a + ((b - a) * i) / 12 + 0.009,
      h = a + ((b - a) * (i + 1)) / 12 - 0.009;
    for (let j = -2; j < 2; j++) {
      const left = (edge * j) / 2 + 0.009,
        right = (edge * (j + 1)) / 2 - 0.009;
      const tone = 0.617 + 0.013 * ((i * 3 + j * 7 + 15) % 5);
      face(detail, [paving(l, left), paving(h, left), paving(h, right), paving(l, right)], norm, [tone, tone * 0.931, tone * 0.81, 1]);
    }
  }
  for (const r of arch.recesses) {
    const door = passageDoor(WARREN_ARCH, r);
    const out = -r.side,
      half = r.width / 2,
      spring = r.height - r.rise;
    const u = (x: number) => door.u + x * r.side,
      w = (d: number) => door.w + out * d,
      y = base + door.y;
    const [nx, nz] = gridPoint(grid, 0, out);
    const n: V = [nx, 0, nz];
    const point = (x: number, h: number, d: number): V => {
      const [px, pz] = gridPoint(grid, u(x), w(d));
      return [px, y + h, pz];
    };
    const box = (x: number, h: number, d: number, span: number, rise: number, depth: number, color: Color, m = detail) =>
      uwBox(m, grid, u(x) - span / 2, u(x) + span / 2, w(d) - depth / 2, w(d) + depth / 2, y + h, rise, color);
    const wood = r.side === 1 ? C.sash : T.bronze;
    const f: WallFrame = { pt: point, normal: n };
    box(0, -0.068, 0.18, r.width, 0.123, 0.41, T.face);
    box(0, 0, 0.016, r.width, spring, 0.032, wood);
    for (const s of [-1, 1]) {
      const x = (s * half) / 2;
      addLight(mesh, f, rect(x - half / 2 + 0.062, x + half / 2 - 0.062, 0.125, spring - 0.086), 0.057, "pane", INTERIOR);
      box(x, 0.343, 0.062, half - 0.15, 0.19, 0.02, T.shade);
      box(x + 0.11, 1.89, 0.064, 0.283, 0.042, 0.026, C.bulb, lamps);
      addReflection(mesh, f, rect(x - 0.39, x + 0.39, 0.154, 2.081), 0.092, INTERIOR);
      for (const h of [0.056, 0.942, 2.07]) box(x, h, 0.103, half, 0.084, 0.059, wood);
      box(x, 0.066, 0.144, half - 0.09, 0.16, 0.025, T.shade);
      for (const j of [-1, 1]) box(x + j * (half / 2 - 0.038), 0.038, 0.097, 0.08, spring, 0.079, wood);
      box(s * 0.126, 0.864, 0.21, 0.037, 0.468, 0.039, T.light);
      for (const h of [0.883, 1.291]) box(s * 0.126, h, 0.168, 0.04, 0.039, 0.108, T.face);
      for (let j = 0; j < 6; j++) {
        box(s * (half + 0.132), j * 0.36, 0.379, 0.231, 0.351, 0.154, j % 2 ? T.face : T.light);
      }
    }
    // Fanlight behind a segmented stone hood, with a slightly deeper key.
    const fan = Array.from({ length: 17 }, (_, i): [number, number] => [(1 - i / 8) * half, spring + r.rise * gothicArch(1 - i / 8)]);
    addLight(mesh, f, fan, 0.045, "pane", INTERIOR);
    for (let i = 0; i < 16; i++) {
      const a = i / 8 - 1,
        b = (i + 1) / 8 - 1;
      const head = (t: number) => spring + r.rise * gothicArch(t);
      const d = 0.454;
      face(
        detail,
        [
          point(a * half, head(a), d),
          point(b * half, head(b), d),
          point(b * (half + 0.242), head(b) + 0.148, d),
          point(a * (half + 0.242), head(a) + 0.148, d),
        ],
        n,
        i % 2 ? T.face : T.light,
      );
      if (i % 4 === 0 && i > 0)
        addBeam(detail, grid, [u(a * half), w(0.067), y + spring], [u(a * half), w(0.067), y + head(a)], 0.048, 0.051, wood);
    }
    box(0, spring - 0.041, 0.098, r.width, 0.082, 0.084, wood);
    box(0, r.height - 0.036, 0.423, 0.19, 0.201, 0.094, T.light);
    box(1.492, 1.041, 0.369, 0.137, 0.236, 0.104, T.iron);
    box(1.492, 1.216, 0.426, 0.08, 0.018, 0.016, C.exit, lamps);
    box(1.73, 1.44, 0.34, 0.82, 0.327, 0.044, T.bronze);
    box(-1.52, 1.86, 0.39, 0.24, 0.49, 0.155, T.dark);
    box(-1.52, 1.924, 0.524, 0.169, 0.363, 0.184, C.bulb, lamps);
    for (const h of [1.865, 2.277]) box(-1.52, h, 0.512, 0.248, 0.062, 0.26, T.iron);
    for (const x of [-1.61, -1.43]) box(x, 1.922, 0.619, 0.016, 0.359, 0.015, T.bronze);
  }
}
