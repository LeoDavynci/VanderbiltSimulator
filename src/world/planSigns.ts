// Repeated signs, artwork and rugs share one mesh and one printed sheet per visit.
import { gridPoint } from "../../shared/grid";
import { dirOf, toUw, type InteriorPlan, type PlanSign } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { campusPrint, directory, noticeBoard, woodPanel, wovenRug } from "./academicPrint";
import { emptyMesh, tri, vert, type V } from "./buildingGeometry";
import type { InteriorBuild } from "./interiorParts";

interface Tile { x: number; y: number; w: number; h: number; variant: number; sign: PlanSign }

function dimensions(style: PlanSign["style"]): [number, number] {
  const { plaqueWidth, plaqueHeight, boardWidth, boardHeight } = CONFIG.planInterior.signs;
  switch (style) {
    case "directory": return [384, 480];
    case "panel": return [256, 256];
    case "notice": case "art": case "rug": return [512, 320];
    case "number": case "exit": return [plaqueWidth, plaqueHeight];
    default: return [boardWidth, boardHeight];
  }
}

function paintTile(ctx: CanvasRenderingContext2D, { w, h, sign, variant }: Tile): void {
  const { style, text } = sign;
  switch (style) {
    case "notice": return noticeBoard(ctx, text, variant);
    case "art": return campusPrint(ctx, text, variant);
    case "directory": return directory(ctx, text);
    case "rug": return wovenRug(ctx, text);
    case "panel": return woodPanel(ctx, text);
  }
  const bg = { number: "#272320", exit: "#392326", chalk: "#34464b", marker: "#deded7", screen: "#182a3c" };
  const ink = { number: "#f7edd5", exit: "#ff9381", chalk: "#eff0dc", marker: "#173c56", screen: "#eee9d2" };
  ctx.fillStyle = bg[style];
  ctx.fillRect(0, 0, w, h);
  if (style === "number" || style === "exit") {
    ctx.fillStyle = style === "exit" ? ink.exit : "#bba36d";
    ctx.fillRect(5, 5, w - 10, 2);
    ctx.fillRect(5, h - 7, w - 10, 2);
    ctx.fillStyle = ink[style];
    ctx.textAlign = "center";
    ctx.font = "bold 29px Georgia, serif";
    ctx.fillText(text, w / 2, 34, w - 18);
    return;
  }
  ctx.textAlign = "left";
  const screen = style === "screen";
  const [title, ...lines] = text.split("\n");
  const accent = screen ? "#d9b66b" : style === "chalk" ? "#e1d199" : "#186f7b";
  ctx.strokeStyle = screen ? "#101c28" : "#9b9990";
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.font = "italic bold 26px Georgia, serif";
  ctx.fillText(title!, 22, 38, w - 128);
  ctx.fillRect(22, 48, w - 128, 2);
  ctx.fillStyle = ink[style];
  ctx.font = "21px Georgia, serif";
  lines.forEach((s, i) => ctx.fillText(s, 22, 81 + i * 32, w - 128));
  if (screen) {
    ctx.fillStyle = "#254159";
    ctx.fillRect(w - 91, 6, 84, h - 12);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(w - 49, h / 2, 31, i * Math.PI / 3, i * Math.PI / 3 + 0.8);
      ctx.lineTo(w - 49, h / 2);
      ctx.fillStyle = i % 2 ? accent : "#87abae";
      ctx.fill();
    }
  } else {
    ctx.lineWidth = 2;
    ctx.strokeStyle = ink[style];
    ctx.beginPath();
    ctx.moveTo(w - 86, 28);
    ctx.lineTo(w - 86, 112);
    ctx.lineTo(w - 17, 112);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.moveTo(w - 80, 98);
    ctx.quadraticCurveTo(w - 58, 53, w - 21, 35);
    ctx.stroke();
    if (style === "chalk") {
      ctx.strokeStyle = "#a9d3d7";
      ctx.beginPath();
      ctx.moveTo(w - 80, 36);
      ctx.lineTo(w - 22, 100);
      ctx.stroke();
    }
  }
}

export function planSigns(plan: InteriorPlan): InteriorBuild["decals"] {
  const tiles = new Map<string, Tile>();
  const variants = { art: 0, notice: 0 };
  const signs = plan.floors.flatMap(floor => (floor.signs ?? []).map(sign => {
    const style = sign.style;
    const variant = style === "art" || style === "notice" ? variants[style]++ % 3 : 0;
    return { sign, floor, variant, key: style + variant + "/" + sign.text };
  }));
  if (!signs.length) return;
  let size = CONFIG.planInterior.signs.minSheet;
  for (const { key, sign, variant } of signs) {
    const [w, h] = dimensions(sign.style);
    tiles.set(key, { sign, variant, x: 0, y: 0, w, h });
  }
  // Pack larger panels first. Scale down only if the whole building exceeds two sheet widths.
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
    const [nx, nz] = gridPoint(plan.grid, ...dirOf(frame, sign.faces === "up" ? "top" : sign.faces));
    const [rx, rz] = gridPoint(plan.grid, ...dirOf(frame, "right"));
    const n: V = sign.faces === "up" ? [0, 1, 0] : [nx, 0, nz];
    const point = (s: number, v: number) => {
      const dx = (s - 0.5) * sign.width, dz = (v - 0.5) * sign.height;
      const pos: V = sign.faces === "up"
        ? [x + rx * dx + nx * dz, floor.y + sign.y, z + rz * dx + nz * dz]
        : [x - nz * dx, floor.y + sign.y + v * sign.height, z + nx * dx];
      return vert(mesh, pos, n,
        [(t.x + 3 + s * (t.w - 6)) / size, 1 - (t.y + 3 + (1 - v) * (t.h - 6)) / size], [1, 1, 1, 1]);
    };
    const a = point(0, 0), b = point(1, 0), c = point(1, 1), d = point(0, 1);
    tri(mesh, a, b, c, n);
    tri(mesh, a, c, d, n);
  }
  const pixels = Math.min(size, CONFIG.planInterior.sign.sheet[1]);
  return { mesh, size: pixels, paint(ctx) {
    for (const tile of rows) {
      ctx.save();
      ctx.scale(pixels / size, pixels / size);
      ctx.translate(tile.x, tile.y);
      ctx.beginPath();
      ctx.rect(0, 0, tile.w, tile.h);
      ctx.clip();
      paintTile(ctx, tile);
      ctx.restore();
    }
  } };
}
