import type { Slab, Tube, Volume, WallBand } from "./buildingSpecs";
import { ESB_FLOOR, ESB_PODIUM, ESB_STONE, spandrels, turnedParts } from "./esbWalls";
import { addOpening, onWall, quad, type Wall, type WindowCuts } from "./garlandKit";
import { box, planVolume, type Plan } from "./wallBands";

// Highland Avenue block: the south wall, the west end on 25th, and the east wall over the wing.
export const ESB_TOP = 44; // parapet, lidar 44.1 around a 43.5 m roof
const BRICK_TOP = 39.3, WEST_FOOT = 3.8;
const EAST = -162.5, SLOT = 0.35;
// The south wall is straight but a degree and a half off the grid, from the 25th Avenue corner to the east end.
const SW: [number, number] = [-636.2, -227.5], SE: [number, number] = [-634.3, -163.5];
const SLOPE = (SE[0] - SW[0]) / (SE[1] - SW[1]), TURN = -Math.atan(SLOPE) * 180 / Math.PI;
const southU = (w: number): number => SW[0] + SLOPE * (w - SW[1]);
const face: Wall = { axis: "u", at: 0, out: -1 };

const PITCH = 3.36, FIRST = -215.9;
const COLUMNS = [...Array.from({ length: 12 }, (_, i) => FIRST + i * PITCH), -173.7];
const ROWS = [13.1, 17.5, 21.9], STRIP = 26.3, STRIP_H = 7.9, WINDOW_H = 3.45, WIDTH = 2;
const WEST_COLUMN = -220.8;

export function esbSouth() {
  const slabs: Slab[] = [], windowCuts: WindowCuts = [], tubes: Tube[] = [], wallBands: WallBand[] = [];

  // One window: a deep pale jamb on its west side, a tall light beside a narrow one, a low transom and a head light.
  const window = (wall: Wall, c: number, y: number, height: number, jambSide: 1 | -1, tall = false): [Slab[], WindowCuts] => {
    const local: Slab[] = [], holes: WindowCuts = [];
    const jamb = jambSide * (WIDTH / 2 - 0.23);
    addOpening(local, holes, wall, {
      c, y, width: WIDTH, height, depth: 0.3, reveal: "bakerWhite", frame: 0.05, bar: 0.07, posts: jambSide < 0 ? [0.8] : [0.2],
      bars: tall ? [0.1, 0.39, 0.66, 0.92] : [0.17, 0.88], glass: "catBlueGlass", clear: 0.84, calm: 0.72,
      sill: { tone: "bakerWhite", over: 0.05, out: 0.08, h: 0.16 },
    });
    local.push(onWall(wall, [c + jamb - 0.22, c + jamb + 0.22], [-0.3, -0.12], y, height, { tone: "bakerWhite" }));
    if (tall) local.push(...spandrels(wall, [c - jamb * 1.2, c + jamb * 0.7].sort((a, b) => a - b) as [number, number], -0.262, y));
    return [local, holes];
  };
  const south = (w: number, parts: Slab[], holes: WindowCuts = []): void => turnedParts(southU(w), w, TURN, parts, holes, slabs, windowCuts);

  for (const w of COLUMNS) {
    for (const y of ROWS) south(w, ...window(face, 0, y, WINDOW_H, -1));
    south(w, ...window(face, 0, STRIP, STRIP_H, -1, true));
  }
  south(WEST_COLUMN, ...window(face, 0, 8.4, 3.3, -1));
  for (const y of ROWS) south(WEST_COLUMN, ...window(face, 0, y, WINDOW_H, -1));
  south(WEST_COLUMN, ...window(face, 0, STRIP, STRIP_H, -1, true));
  // The top light runs over the joint between the brick and the pale storey, so it is cut as two.
  south(WEST_COLUMN, ...window(face, 0, 34.9, BRICK_TOP - 34.95, -1));
  south(WEST_COLUMN, ...window(face, 0, BRICK_TOP + 0.05, 4.05, -1));

  // Pale panels between the brick piers of the top brick storey, one or two bays wide.
  for (const [a, b] of [[-216.9, -214.6], [-213.3, -208.1], [-206.6, -204.5], [-203.1, -198], [-196.6, -194.6], [-193.5, -188.1], [-183.2, -178]] as const) {
    const half = (b - a) / 2;
    south((a + b) / 2, [onWall(face, [-half, half], [-0.1, 0.04], 35.1, BRICK_TOP - 35.1, { tone: "bakerWhite" })]);
  }
  // Stone course under the brick.
  south(-190.05, [onWall(face, [-26.55, 26.55], [-0.1, 0.12], ESB_PODIUM - 0.08, 0.3, { tone: "stone" })]);

  // Podium windows sit under the columns, except where the wall is plain above the service door.
  for (const w of COLUMNS.filter((_, i) => i !== 0 && i !== 7)) {
    const local: Slab[] = [], holes: WindowCuts = [];
    addOpening(local, holes, face, { c: 0, y: 9.1, width: 1.95, height: 2.55, depth: 0.32, reveal: "bakerMetal", frame: 0.05, posts: [0.74], bar: 0.06, glass: "iron", clear: 0.92, calm: 0.88 });
    south(w, local, holes);
  }
  // Doors along Highland: the yard's service door, the doors behind the ducts, a small door, two rolling doors and the glazed corner entry.
  for (const [a, b, y, top, tone] of [[-216, -214.9, 4, 6.4, "cobble2"], [-200.6, -199.2, 3.5, 7, "garlandDim"], [-198.6, -197.3, 3.5, 7.1, "garlandDim"], [-192.1, -191.1, 3.2, 6.1, "bakerMetal"], [-189.4, -186.1, 2.8, 6.4, "limestone"], [-184.9, -178, 2.8, 6.8, "olinShade"]] as const) {
    const half = (b - a) / 2;
    south((a + b) / 2, [quad(face, [-half, half], 0.03, y, top - y, tone)]);
    if (half > 1) south((a + b) / 2, Array.from({ length: 9 }, (_, i) => quad(face, [-half, half], 0.035, y + (i + 1) * (top - y) / 10, 0.03, "cobble")));
  }
  const entry: Slab[] = [], entryHole: WindowCuts = [];
  addOpening(entry, entryHole, face, { c: 0, y: 3.4, width: 2, height: 2.9, depth: 0.2, reveal: "bakerMetal", frame: 0.08, posts: [0.5], bars: [0.76], glass: "bakerGlass", clear: 0.8, calm: 0.5 });
  south(-173.2, entry, entryHole);
  // Two bundles of galvanised duct run down the podium into the yard.
  for (const c of [-200.05, -197.65]) {
    const u = southU(c) - 0.35;
    for (let i = 0; i < 5; i++) tubes.push({ from: [u, c - 0.64 + i * 0.32, 3.3], to: [u, c - 0.64 + i * 0.32, 12.4], radius: 0.12, tone: "bakerMetal" });
    for (const y of [8.35, 12.35]) slabs.push({ u: [u - 0.2, u + 0.2], w: [c - 0.85, c + 0.85], y0: y, h: 0.12, tone: "garlandMetal" });
  }

  // East wall: plain brick to the roof, one recessed glass slot, and a window column at the north end.
  const east: Wall = { axis: "w", at: EAST, out: 1 };
  const eastWindow = (y: number, h: number, tall = false): void => {
    const [local, holes] = window(east, -609, y, h, 1, tall);
    slabs.push(...local.map((s) => s.tone === "garlandBlack" ? { ...s, tone: "bakerMetal" as const } : s));
    windowCuts.push(...holes);
  };
  for (const y of ROWS.slice(1)) eastWindow(y, WINDOW_H);
  eastWindow(13.9, 2.7);
  eastWindow(STRIP, STRIP_H, true);

  const slot: Plan = [[-620.8, EAST], [-620.8, EAST - SLOT], [-622.2, EAST - SLOT], [-622.2, EAST]];
  const westWall: Plan = [[-627.2, -226.5], [-626.4, -226.4], [-626.4, -223.1], [-622.6, -223.1], [-620, -222.6], [-611, -224]];
  const north: Plan = [[-610.5, -224], [-609.5, -166.6], [-605, -166.6], [-605, EAST]];
  const ring: Plan = [SW, ...westWall, ...north, ...slot, [-630.7, EAST], [-630.7, -164.3], [-632.9, -164.3], [-632.9, -163.5], SE];
  // The roof steps back over the south-east corner, so the storeys above 39.8 m have a bite out of it.
  const notched: Plan = [...ring.slice(0, -4), [-630.8, -164.3], [-630.8, -168.2], [southU(-168.2), -168.2]];
  const split = -216.5, at = (w: number, d: number): [number, number] => [southU(w) - d, w];
  const west: Plan = [SW, ...westWall, [-611, split], at(split, 0)], rest: Plan = [at(split, 0), [-611, split], ...north, ...slot, ...ring.slice(-5)];
  const volumes: Volume[] = [
    planVolume(rest, ESB_PODIUM, { solidWall: ESB_STONE }),
    planVolume(ring, BRICK_TOP, { y0: ESB_PODIUM, solidWall: "brick" }),
    planVolume(west, WEST_FOOT, { solidWall: ESB_STONE }),
    planVolume(west, ESB_PODIUM, { y0: WEST_FOOT, solidWall: "brick" }),
    // Pale top storey, but the east wall is brick all the way up.
    planVolume([[-630.8, -168.2], [-630.8, -163.5], [-634.36, -163.45], at(-168.2, 0.05)], BRICK_TOP + 0.5, { y0: BRICK_TOP, solidWall: ESB_STONE }),
    planVolume([[-625.3, -223.15], [-622.55, -223.15], [-620, -222.75], [-611, -224.1], [-611, -222], [-625.3, -222]], BRICK_TOP + 0.05, { y0: 35.6, solidWall: ESB_STONE }),
    planVolume(notched, ESB_TOP, { y0: BRICK_TOP, solidWall: ESB_STONE }),
    ...([[-629.8, -622.2], [-620.8, -606.4]] as const).map(([a, b]) => box([a, b], [EAST - 0.3, EAST + 0.03], ESB_TOP + 0.02, { y0: BRICK_TOP, solidWall: "brick" })),
    // Full height precast at three corners: the deep rounded fin on 25th, the south-east corner and the north-east corner.
    planVolume([[-627.3, -226.7], [-626.3, -226.75], [-625.75, -226.6], [-625.35, -226.15], [-625.2, -225.5], [-625.2, -222.8], [-627.3, -222.8]], ESB_TOP + 0.04, { solidWall: ESB_STONE }),
    planVolume([[-630.9, -164.4], [-630.85, -162.9], [-630.6, -162.5], [-630.1, -162.38], [-629.8, -162.38], [-629.8, -164.4]], ESB_TOP + 0.04, { solidWall: ESB_STONE }),
    planVolume([[-606.4, -162.42], [-605.4, -162.45], [-604.95, -162.9], [-604.9, -166.7], [-606.4, -166.7]], ESB_TOP + 0.04, { solidWall: ESB_STONE }),
  ];
  // Glass runs between the precast and the brick: beside the 25th Avenue fin, in the deep recess, at the east slot and the south-east corner.
  const rows = (from: number, to: number): { y: number[]; h: number } => ({ y: Array.from({ length: Math.round((to - from) / ESB_FLOOR) }, (_, i, all = Math.round((to - from) / ESB_FLOOR)) => from + i * (to - from) / all), h: (to - from) / Math.round((to - from) / ESB_FLOOR) });
  const strip = { glass: ["smoke", "azure", "smoke", "teal", "azure"], calm: 0.85, frame: "silver", rails: [0.8, 3.35] } satisfies Partial<WallBand>;
  wallBands.push(
    { ...strip, path: [[-630.25, -226.87], [-627.3, -226.54]], ...rows(WEST_FOOT, BRICK_TOP), pitch: 0.75 },
    { ...strip, path: [[-625.2, -223.1], [-622.6, -223.1]], ...rows(WEST_FOOT, 35.6), pitch: 0.85 },
    { ...strip, path: [[-620.8, EAST - SLOT], [-622.2, EAST - SLOT]], ...rows(13.4, 43.4), glass: "smoke", pitch: 0.7 },
    { ...strip, path: [[-630.8, -164.3], [-632.9, -164.3]], ...rows(3.6, BRICK_TOP), pitch: 0.7 },
  );
  slabs.push({ u: [-630.4, -630.24], w: [-227.02, -226.8], y0: WEST_FOOT, h: BRICK_TOP - WEST_FOOT, tone: "bakerMetal" });
  return { volumes, slabs, tubes, wallBands, windowCuts };
}

/** Walled service yard on Highland: a low precast wall with a louvre screen on it, open to the sky, and the white tank inside. */
export function esbYard() {
  const [w0, w1] = [-214, -195.6], front = (w: number): number => -641.1 + (w - w0) * 0.8 / (w1 - w0);
  const mid = (w0 + w1) / 2, turn = -Math.atan(0.8 / (w1 - w0)) * 180 / Math.PI, half = (w1 - w0) / 2;
  const volumes = [
    planVolume([[-635.8, w0], [front(w0), w0], [front(w1), w1], [-635.1, w1]], 3.3, { solidWall: ESB_STONE }),
    planVolume([[front(w0), w0], [front(w1), w1], [front(w1) + 0.3, w1], [front(w0) + 0.3, w0]], 3.9, { solidWall: ESB_STONE }),
    box([front(w0), -635.8], [w0, w0 + 0.3], 3.9, { solidWall: ESB_STONE }),
    box([front(w1), -635.1], [w1 - 0.3, w1], 3.9, { solidWall: ESB_STONE }),
  ];
  // The louvres overlap so far that the screen reads solid: a dark back with a pale lip per blade.
  const u = front(mid) + 0.12, slabs: Slab[] = [];
  const side = (y0: number, h: number, proud: number, tone: Slab["tone"]): Slab[] => [
    { u: [u - proud, u + 0.02], w: [mid - half, mid + half], turn, y0, h, tone },
    ...([[w0, -635.9, -1], [w1 - 0.1, -635.2, 1]] as const).map(([w, back, out]): Slab => ({ u: [front(w), back], w: [w + Math.min(0, out * proud) + 0.05, w + Math.max(0, out * proud) + 0.05], y0, h, tone })),
  ];
  slabs.push(...side(4.05, 2.2, 0.02, "olinShade"));
  for (let i = 0; i < 12; i++) slabs.push(...side(4.05 + i * 0.19, 0.07, 0.14, "cobble2"));
  for (const w of [w0 + 0.2, -207.8, -201.7, w1 - 0.2]) slabs.push({ u: [front(w) + 0.16, front(w) + 0.3], w: [w - 0.07, w + 0.07], y0: 3.9, h: 2.4, tone: "bakerMetal" });
  for (const w of [-199.2, -197.4]) slabs.push({ u: [-638.8, -637.6], w: [w - 0.6, w + 0.6], y0: 3.3, h: 1.1, tone: "garlandMetal" });
  const tubes: Tube[] = [{ from: [-638.2, -212.6, 4.55], to: [-638.2, -204, 4.55], radius: 1.1, tone: "white" }];
  return { volumes, slabs, tubes };
}
