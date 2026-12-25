import type { Slab } from "./buildingSpecs";
import { addOpening, quad, type WindowCuts } from "./garlandKit";
import { ESB_STONE, strip, turnedParts } from "./esbWalls";
import { planVolume, type Plan } from "./wallBands";

// Garland end of the Science and Engineering Building. The brick bows out toward the pavilion and swings back to the
// sharp corner on 25th, where a curtain wall hangs a metre in front of it.
export const ESB_GLASS_TOP = 35.3, ESB_GLASS_FOOT = 11.45;
export const ESB_BRICK_TOP = 40.2;
/** Brick line from the 25th Avenue corner to the east end. */
export const ESB_BOW: Plan = [
  [-601.2, -227.3], [-602.9, -223.6], [-603.5, -219.6], [-603.55, -216.6], [-602.9, -211.9], [-601.25, -201.4], [-599.6, -196.5], [-598.3, -189], [-597.9, -183], [-598.2, -178.7], [-599.3, -172.9],
];
/** Outer face of the hanging glass: its west side on 25th, then the curved Garland side. */
export const ESB_CORNER: Plan = [
  [-609.2, -229.85], [-600, -228.35], [-600.7, -227], [-601.6, -225.4], [-602.4, -223.2], [-602.95, -220.6], [-603.25, -218.2], [-603.35, -216.65],
];

// IMG_5375, 0 and 4.8 s. Eleven stacks with a larger gap either side of the middle stack.
// Each cut stays within one chord of the bow. Continue the layout behind the lower pavilion.
const stations = [-212.9, -210, -206.3, -203.1, -199.6, -195, -190.4, -187.2, -184, -180.2, -177.2];
const wall = { axis: "u", at: 0, out: 1 } as const;
// Turn the recessed window kit about a slot's centre to follow its wall chord.
function slot(u: number, w: number, turn: number, slabs: Slab[], cuts: WindowCuts): void {
  const local: Slab[] = [], holes: WindowCuts = [];
  for (let row = 0; row < 4; row++) {
    const tall = row === 3;
    const y = 11.74 + row * 4.95, height = tall ? 9.1 : 4.03;
    addOpening(local, holes, wall, {
      c: 0, y, width: 1.85, height, depth: 0.32, reveal: ESB_STONE,
      frame: 0.075, bar: 0.055, bars: tall ? [0.07, 0.32, 0.39, 0.46, 0.55, 0.63, 0.88, 0.94] : [0.15, 0.84],
      glass: row === 0 ? "bakerGlass" : "catBlueGlass", clear: 0.86, calm: row === 0 ? 0.82 : 0.6,
      sill: { tone: "limestone", over: 0.045, out: 0.07, h: 0.09 },
    });
    local.push(quad(wall, [-0.68, -0.63], -0.26, y, height, "bakerMetal"));
  }
  turnedParts(u, w, turn, local, holes, slabs, cuts);
}

export function esbNorth() {
  const slabs: Slab[] = [], windowCuts: WindowCuts = [];
  for (const w of stations) {
    const i = ESB_BOW.findIndex(([, east]) => east > w);
    const [u0, w0] = ESB_BOW[i - 1]!, [u1, w1] = ESB_BOW[i]!;
    const slope = (u1 - u0) / (w1 - w0);
    slot(u0 + slope * (w - w0), w, -Math.atan(slope) * 180 / Math.PI, slabs, windowCuts);
  }

  // Pale precast plant screen set in from the parapet. It turns the corner on 25th, where
  // it runs on over the fin tower, and steps back at the east end.
  const screen: Plan = [[-623, -213.5], [-622.95, -219], [-622.2, -221.3], [-620, -222.7], [-611, -224.1], [-604.2, -225.1],
    ...ESB_BOW.slice(2).map(([u, w]): [number, number] => [u - 1.2, w]), [-601.6, -172.9], [-603, -165.2], [-609.6, -164.9]];
  // Brick down to the glass foot on 25th, with a rounded precast pier at its south edge.
  const brick: Plan = [[-611.2, -229.15], ...ESB_BOW, [-611, -172.9], [-611, -224]];
  const volumes = [
    planVolume(brick, ESB_BRICK_TOP, { y0: ESB_GLASS_FOOT, solidWall: "brick" }),
    planVolume([[-611.2, -229.35], [-612.1, -229.3], [-612.7, -228.85], [-613, -228], [-613, -222.5], [-611.2, -222.5]], ESB_BRICK_TOP + 0.05, { y0: ESB_GLASS_FOOT, solidWall: ESB_STONE }),
    planVolume([[-601.6, -174.5], [-603, -165.2], [-611, -164.9], [-611, -174.5]], ESB_BRICK_TOP, { solidWall: ESB_STONE }),
    planVolume(strip(screen, 0.35), ESB_BRICK_TOP + 5.4, { y0: ESB_BRICK_TOP, solidWall: ESB_STONE }),
    planVolume(strip(screen.slice(0, 6), 0.35), ESB_BRICK_TOP, { y0: 34.9, solidWall: ESB_STONE }),
  ];
  return { volumes, slabs, windowCuts };
}
