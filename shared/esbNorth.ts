import type { Slab } from "./buildingSpecs";
import { addOpening, quad, type WindowCuts } from "./garlandKit";
import { gridPoint } from "./grid";
import { planVolume, type Plan } from "./wallBands";

// Garland end of the Science and Engineering Building. The brick header continues around the corner over the glass.
export const ESB_GLASS_TOP = 36.5;
export const ESB_CORNER: Plan = [
  [-613.5, -226.5], [-605.6, -226.5], [-604.95, -223.5], [-604.28, -219.5], [-603.703, -216.3],
  [-611, -216.3], [-611, -221], [-613.5, -221],
];

// IMG_5375, 0 and 4.8 s. Eleven stacks with a larger gap either side of the middle stack.
// Each cut stays within one chord of the bow. Continue the layout behind the lower pavilion.
const stations = [-213.1, -209.8, -205.8, -202.2, -198.4, -192.7, -186.9, -183, -178.9, -175, -171.7];
const wall = { axis: "u", at: 0, out: 1 } as const;
const mm = (v: number): number => Math.round(v * 1000) / 1000;

// Turn the recessed window kit about a slot's centre to follow its wall chord.
function slot(u: number, w: number, turn: number, podium: number, slabs: Slab[], cuts: WindowCuts): void {
  const local: Slab[] = [], holes: WindowCuts = [];
  for (let row = 0; row < 4; row++) {
    const tall = row === 3;
    const y = podium + 1.24 + row * 4.95, height = tall ? 9.1 : 4.03;
    addOpening(local, holes, wall, {
      c: 0, y, width: 1.85, height, depth: 0.32, reveal: "towerConcrete",
      frame: 0.075, bar: 0.055, bars: tall ? [0.07, 0.32, 0.39, 0.46, 0.55, 0.63, 0.88, 0.94] : [0.15, 0.84],
      glass: row === 0 ? "bakerGlass" : row === 1 ? "catBlueGlass" : "garlandGlass", clear: 0.86, calm: row === 0 ? 0.82 : 0.37,
      sill: { tone: "limestone", over: 0.045, out: 0.07, h: 0.09 },
    });
    local.push(quad(wall, [-0.68, -0.63], -0.26, y, height, "bakerMetal"));
  }
  for (const hole of holes) cuts.push({ ...hole, u, w });
  for (const part of local) {
    const [dw, du] = gridPoint(turn, (part.u[0] + part.u[1]) / 2, (part.w[0] + part.w[1]) / 2);
    const hu = (part.u[1] - part.u[0]) / 2, hw = (part.w[1] - part.w[0]) / 2;
    slabs.push({ ...part, turn, u: [mm(u + du - hu), mm(u + du + hu)], w: [mm(w + dw - hw), mm(w + dw + hw)],
      tone: part.tone === "garlandBlack" ? "bakerMetal" : part.tone });
  }
}

export function esbNorth(outline: Plan, podium: number, top: number) {
  const slabs: Slab[] = [], windowCuts: WindowCuts = [];
  // The front runs west to east between the two short returns.
  const front = outline.slice(1, -1);
  for (const w of stations) {
    const i = front.findIndex(([, east]) => east > w);
    const [u0, w0] = front[i - 1]!, [u1, w1] = front[i]!;
    const slope = (u1 - u0) / (w1 - w0);
    slot(u0 + slope * (w - w0), w, mm(-Math.atan(slope) * 180 / Math.PI), podium, slabs, windowCuts);
  }

  // Pale precast plant screen set in from the parapet, with a narrow shadow joint along its foot.
  const line: Plan = [...ESB_CORNER.slice(2, 4), ...front];
  const screen: Plan = [...line.map(([u, w]): [number, number] => [u - 1.1, w]),
    ...line.reverse().map(([u, w]): [number, number] => [u - 1.45, w])];
  const volumes = [
    planVolume(outline, top, { y0: podium, solidWall: "brick" }),
    planVolume(ESB_CORNER, top, { y0: ESB_GLASS_TOP, solidWall: "brick" }),
    planVolume(screen, top + 0.36, { y0: top, solidWall: "libraryDarkGlass" }),
    planVolume(screen, top + 5.25, { y0: top + 0.36, solidWall: "towerConcrete" }),
  ];
  return { volumes, slabs, windowCuts };
}
