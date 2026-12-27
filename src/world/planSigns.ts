// Pack repeated signs into one sheet per visit. Room codes, exit plates and
// teaching boards share a single mesh, independent of how many rooms are visible.
import { gridPoint } from "../../shared/grid";
import { dirOf, toUw, type InteriorPlan, type PlanSign } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { emptyMesh, tri, vert, type V } from "./buildingGeometry";
import type { InteriorBuild } from "./interiorParts";

interface Tile { x: number; y: number; w: number; h: number; sign: PlanSign }

function paintTile(ctx: CanvasRenderingContext2D, { x, y, w, h, sign }: Tile): void {
  const { style, text } = sign;
  const plate = style === "number" || style === "exit";
  const bg = { number: "#272320", exit: "#392326", chalk: "#34464b", marker: "#deded7", screen: "#182a3c" };
  const ink = { number: "#f7edd5", exit: "#ff9381", chalk: "#eff0dc", marker: "#173c56", screen: "#eee9d2" };
  ctx.fillStyle = bg[style];
  ctx.fillRect(x, y, w, h);
  if (plate) {
    ctx.fillStyle = style === "exit" ? ink.exit : "#bba36d";
    ctx.fillRect(x + 5, y + 5, w - 10, 2);
    ctx.fillRect(x + 5, y + h - 7, w - 10, 2);
    ctx.fillStyle = ink[style];
    ctx.textAlign = "center";
    ctx.font = "bold 29px Georgia, serif";
    ctx.fillText(text, x + w / 2, y + 34, w - 18);
    return;
  }
  ctx.textAlign = "left";
  ctx.fillStyle = ink[style];
  const [title, ...lines] = text.split("\n");
  ctx.font = "italic 26px Georgia, serif";
  ctx.fillText(title!, x + 25, y + 38, w - 50);
  ctx.fillRect(x + 24, y + 48, w - 48, 2);
  ctx.font = "21px Georgia, serif";
  lines.forEach((s, i) => ctx.fillText(s, x + 25, y + 81 + i * 32, w - 50));
}

export function planSigns(plan: InteriorPlan): InteriorBuild["decals"] {
  const tiles = new Map<string, Tile>();
  const { minSheet, plaqueWidth, plaqueHeight, boardWidth, boardHeight } = CONFIG.planInterior.signs;
  const signs = plan.floors.flatMap(f => (f.signs ?? []).map(sign => ({ sign, floor: f, key: sign.style + "/" + sign.text })));
  if (!signs.length) return;
  // Pack the larger, multi-line panels first. Grow by powers of two if needed.
  let size = minSheet;
  for (const { key, sign } of signs) {
    const small = sign.style === "exit" || sign.style === "number";
    tiles.set(key, { sign, x: 0, y: 0, w: small ? plaqueWidth : boardWidth, h: small ? plaqueHeight : boardHeight });
  }
  const rows = [...tiles.values()].sort((a, b) => b.h - a.h);
  for (;;) {
    let x = 0, y = 0, next = 0;
    for (const t of rows) {
      if (x + t.w > size) { x = 0; y = next; }
      t.x = x;
      t.y = y;
      x += t.w;
      next = Math.max(next, y + t.h);
    }
    if (next <= size) break;
    size *= 2;
  }

  const mesh = emptyMesh();
  for (const { sign, floor, key } of signs) {
    const t = tiles.get(key)!;
    const frame = floor.frame ?? plan.frame;
    const [x, z] = gridPoint(plan.grid, ...toUw(frame, sign.at));
    const [nx, nz] = gridPoint(plan.grid, ...dirOf(frame, sign.faces));
    const n: V = [nx, 0, nz];
    const point = (s: number, v: number) => {
      const dx = (s - 0.5) * sign.width;
      return vert(mesh, [x - nz * dx, floor.y + sign.y + v * sign.height, z + nx * dx], n,
        [(t.x + 3 + s * (t.w - 6)) / size, 1 - (t.y + 3 + (1 - v) * (t.h - 6)) / size], [1, 1, 1, 1]);
    };
    const a = point(0, 0), b = point(1, 0), c = point(1, 1), d = point(0, 1);
    tri(mesh, a, b, c, n);
    tri(mesh, a, c, d, n);
  }
  return { mesh, size, paint(ctx) { for (const tile of rows) paintTile(ctx, tile); } };
}
