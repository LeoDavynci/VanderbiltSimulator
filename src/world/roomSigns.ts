// Pure: the room number plaques of one interior, all on one sheet and in one mesh, so any number of them is one draw call.
import { gridPoint } from "../../shared/grid";
import type { InteriorPlan, LayoutFloor } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { label } from "./arenaPrint";
import { emptyMesh, tri, vert, type V } from "./buildingGeometry";
import type { InteriorBuild } from "./interiorParts";

const S = CONFIG.planInterior.sign, [CW, CH] = S.cell;

export function roomSigns(floors: readonly Pick<LayoutFloor, "y" | "signs">[], grid: number, plaque?: InteriorPlan["plaque"]): InteriorBuild["signs"] {
  const texts = [...new Set(floors.flatMap((f) => f.signs.map((s) => s.text)))];
  if (!texts.length) return undefined;
  let size: number = S.sheet[0];
  while (size < S.sheet[1] && Math.floor(size / CW) * Math.floor(size / CH) < texts.length) size *= 2;
  const across = Math.floor(size / CW), room = across * Math.floor(size / CH);
  // shortcut: numbers past the first 512 different ones get no plaque, share cells between floors or use a second sheet when a building needs more.
  if (texts.length > room) console.warn(`${texts.length - room} room numbers do not fit on the sign sheet`);
  const cells = new Map(texts.slice(0, room).map((text, i) => [text, [(i % across) * CW, Math.floor(i / across) * CH] as const]));
  const mesh = emptyMesh();
  for (const f of floors) for (const { text, at, facing, y } of f.signs) {
    const cell = cells.get(text);
    if (!cell) continue;
    const [nx, nz] = gridPoint(grid, ...facing), [px, pz] = gridPoint(grid, ...at), n: V = [nx, 0, nz];
    // Seen from in front, left to right runs along (-nz, nx).
    const corner = (a: number, b: number): number => vert(mesh, [px + nx * S.offset - nz * (a - 0.5) * S.width, f.y + y + (b - 0.5) * S.height, pz + nz * S.offset + nx * (a - 0.5) * S.width], n,
      [(cell[0] + a * CW) / size, 1 - (cell[1] + (1 - b) * CH) / size], [1, 1, 1, 1]);
    const [p, q, r, t] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
    tri(mesh, p, q, r, n);
    tri(mesh, p, r, t, n);
  }
  const paint = (g: CanvasRenderingContext2D): void => {
    for (const [text, [x, y]] of cells) {
      const palette = plaque ?? S;
      g.fillStyle = palette.edge;
      g.fillRect(x, y, CW, CH);
      g.fillStyle = palette.back;
      g.fillRect(x + 3, y + 3, CW - 6, CH - 6);
      const stripe = plaque ? CW / 10 : 0;
      if (plaque) {
        g.fillStyle = plaque.stripe;
        g.fillRect(x + CW - stripe - 3, y + 3, stripe, CH - 6);
      }
      label(g, text, x + (CW - stripe) / 2, y + CH / 2 + 2, S.font, CW - stripe - 16, palette.ink);
    }
  };
  return { mesh, size, paint };
}
