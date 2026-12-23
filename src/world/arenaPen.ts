// Drawing helpers in the court frame of an arena (shared/arena.ts): X east, Y south, Z up from the court floor.
import type { ArenaSpec, P3 } from "../../shared/arena";
import { gridPoint } from "../../shared/grid";
import { BOARD_SHEET, RIBBON_SHEET } from "./arenaLive";
import { ART, PRINT_SIZE } from "./arenaPrint";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addWorldBeam, uwBox } from "./interiorParts";

export type Rgba = readonly number[];

export class ArenaPen {
  /** Everything printed, on one sheet, and the two sheets of screens that move. */
  readonly print: MeshData = emptyMesh();
  readonly ribbons: MeshData = emptyMesh();
  readonly boards: MeshData = emptyMesh();
  constructor(readonly grid: number, private readonly spec: Pick<ArenaSpec, "centre" | "floor">) {}

  at([x, y, z]: P3): V {
    const [wx, wz] = gridPoint(this.grid, this.spec.centre[0] + x, this.spec.centre[1] + y);
    return [wx, z + this.spec.floor, wz];
  }

  /** Flat convex face seen from the side `toward` points to. */
  face(m: MeshData, pts: readonly P3[], toward: P3, color: Rgba, uvs?: readonly (readonly [number, number])[]): void {
    const w = pts.map((p) => this.at(p));
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < w.length; i++) {
      const a = w[i]!, b = w[(i + 1) % w.length]!;
      x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const [tx, tz] = gridPoint(this.grid, toward[0], toward[1]);
    const k = (x * tx + y * toward[2] + z * tz < 0 ? -1 : 1) / (Math.hypot(x, y, z) || 1);
    const n: V = [x * k, y * k, z * k];
    const ids = w.map((p, i) => vert(m, p, n, uvs ? [uvs[i]![0], uvs[i]![1]] : [0, 0], color));
    for (let i = 1; i < ids.length - 1; i++) tri(m, ids[0]!, ids[i]!, ids[i + 1]!, n);
  }

  /** An upright wall that is solid from both sides, never drawn. */
  barrier(m: MeshData, a: P3, b: P3, topA: number, topB = topA): void {
    // Collisions only stop you on the front of a face, so it needs two, a hand apart.
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    for (const side of [0.04, -0.04]) {
      const x = nx * side, y = ny * side;
      this.face(m, [[a[0] + x, a[1] + y, a[2]], [b[0] + x, b[1] + y, b[2]], [b[0] + x, b[1] + y, topB], [a[0] + x, a[1] + y, topA]], [x, y, 0], [1, 1, 1, 1]);
    }
  }

  box(m: MeshData, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: Rgba): void {
    const [u, w] = this.spec.centre;
    uwBox(m, this.grid, u + x0, u + x1, w + y0, w + y1, z0 + this.spec.floor, z1 - z0, color);
  }

  beam(m: MeshData, a: P3, b: P3, width: number, depth: number, color: Rgba): void {
    addWorldBeam(m, this.at(a), this.at(b), width, depth, color);
  }

  /** Printed art on a flat or slanted quad. Corners as the reader sees them; `part` picks a slice of the art from left to right. */
  art(name: string, tl: P3, tr: P3, br: P3, bl: P3, toward: P3, part: readonly [number, number] = [0, 1], tint = 1): void {
    const sheet = [{ width: PRINT_SIZE, height: PRINT_SIZE, art: ART, mesh: this.print }, { ...RIBBON_SHEET, mesh: this.ribbons }, { ...BOARD_SHEET, mesh: this.boards }].find((s) => name in s.art);
    if (!sheet) throw new Error(`no arena art called ${name}`);
    const [x, y, w, h] = sheet.art[name]!, edge = w === sheet.width ? 0 : 1; // art as wide as its sheet meets itself
    const u0 = (x + edge + (w - 2 * edge) * part[0]) / sheet.width, u1 = (x + edge + (w - 2 * edge) * part[1]) / sheet.width;
    const v0 = 1 - (y + edge) / sheet.height, v1 = 1 - (y + h - edge) / sheet.height;
    this.face(sheet.mesh, [tl, tr, br, bl], toward, [tint, tint, tint, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }

  /** Art on an upright plane, hung from its two top corners. The reader stands so that `tl` is on the left. */
  hang(name: string, tl: P3, tr: P3, height: number, both = false, tint = 1, part?: readonly [number, number]): void {
    // Facing the sign, left to right is (dx, dy). With X east and Y south the reader stands on its right hand side.
    const toward: P3 = [-(tr[1] - tl[1]), tr[0] - tl[0], 0];
    const down = (p: P3): P3 => [p[0], p[1], p[2] - height];
    this.art(name, tl, tr, down(tr), down(tl), toward, part, tint);
    if (!both) return;
    const back: P3 = [-toward[0], -toward[1], 0];
    this.art(name, tr, tl, down(tl), down(tr), back, part, tint * 0.5); // the lights are on the court side
  }
}
