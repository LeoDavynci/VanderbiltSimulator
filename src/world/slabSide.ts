import { gridPoint } from "../../shared/grid";
import type { SlabSeat } from "../../shared/buildingSpecs";
import { tri, vert, type MeshData } from "./buildingGeometry";

/** One side of a slab as a single quad (opt-in Slab.only). Centre x, z, size across w (sx) and along u (sz), bearing in degrees.
 *  calm goes into the reflective glass layer as a negative u coordinate (see architecturalGlass.ts). */
export function addSlabSide(mesh: MeshData, x: number, y: number, z: number, sx: number, h: number, sz: number, bearing: number,
  side: SlabSeat["face"], color: readonly number[], calm = 0): void {
  const sign = side[0] === "+" ? 1 : -1, alongU = side[1] === "w"; // a +w side runs along u
  const [nx, nz] = gridPoint(bearing, alongU ? 0 : sign, alongU ? sign : 0);
  const half = (alongU ? sz : sx) / 2, out = sign * (alongU ? sx : sz) / 2;
  const corner = (t: number, top: number): number => {
    const [dx, dz] = gridPoint(bearing, alongU ? t * half : out, alongU ? out : t * half);
    return vert(mesh, [x + dx, y + top * h, z + dz], [nx, 0, nz], [-calm, 0], color);
  };
  const ids = [corner(-1, 0), corner(1, 0), corner(1, 1), corner(-1, 1)] as const;
  tri(mesh, ids[0], ids[1], ids[2], [nx, 0, nz]);
  tri(mesh, ids[0], ids[2], ids[3], [nx, 0, nz]);
}
