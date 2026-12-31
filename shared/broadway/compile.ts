// Turns a storefront description into a building fit: walls, windows with night light, doors and paving. The trim is drawn by
// src/world/broadwayTrim.ts from the same description (Massing.broadway holds the lot's id).
import type { FeatureWindow, FittedDoor, GroundPaint, Massing, Override, Volume } from "../buildingSpecs";
import { curbsAt, frameGrid, frameOffset } from "./frame";
import { clippedPlan, width, type Lot, type Wall, type Win } from "./kit";
import { frontOf, lotPoint, LOTS, sideSign } from "./lots";
import { drop, levelOf } from "./slope";
import { STRIPS } from "../strips";

export const wallKind = (w: Wall): string => (w === "tower" ? "stadium_glass" : ["slate", "wood", "stone", "concrete", "glass", "indigo", "ash", "chalk", "latte", "frost", "charcoal", "silver", "blush", "sedum", "black", "mural", "purple", "white", "pink", "cream", "redPaint", "sky"].includes(w) ? `plain_bw_${w}` : `brick_bw_${w}`);
const round = (v: number): number => +v.toFixed(3);
type P = [number, number];

export function compileLot(lot: Lot): Override {
  const W = width(lot), s = sideSign(lot), front = frontOf(lot), floor = levelOf(lot.id)?.floor ?? 0, [GRID_U, GRID_W] = frameOffset(lot.frame);
  const at = (x: number, back = 0): P => { const [u, w] = lotPoint(lot, x, back); return [round(u + GRID_U), round(w + GRID_W)]; };
  const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
  const finish = (w: Wall) => {
    if (lot.brickFinish && w === lot.wall) return lot.brickFinish;
    return lot.paintedBrick && w === "pink" ? "brick_paint_pink" : wallKind(w);
  };
  const block = (x: readonly [number, number], back: readonly [number, number], y0: number, top: number, wall: Wall, roof?: string): Volume => {
    const [u0, w0] = at(x[0], back[0]), [u1, w1] = at(x[1], back[1]);
    return { u: span(u0, u1), w: span(w0, w1), y0, eave: round(floor + top), floors: wall === "tower" ? Math.round((top - (y0 - (y0 ? floor : 0))) / 4) : 1, facade: finish(wall), roofColor: "membrane", ...(roof === "gable" ? { roof: "gable", ridge: 1.6, ridgeAlong: "u" as const } : { roof: "flat" }) };
  };
  const onFront = { axis: "w" as const, ...(s > 0 ? { flip: true } : {}) };
  const flankFace = (side: "left" | "right"): { axis: "u"; flip?: boolean } => ({ axis: "u", ...((side === "right") === (lot.side === "S") ? { flip: true } : {}) });
  const glass = (w: Win, u: number, z: number, y: number, face: Pick<FeatureWindow, "axis" | "flip">): FeatureWindow => ({
    u, w: z, y: round(floor + y), width: w.w, height: w.h, ...face, columns: w.cols ?? 1, depth: w.deep !== undefined && w.deep > 0 ? w.deep : 0.1, trim: w.trim ?? 0.12, trimTone: w.frame ?? "white",
    ...(w.panes ? { glazing: w.panes } : {}), ...(w.glass ? { paneTone: w.glass } : {}), ...(w.arch ? { arch: w.arch } : {}), ...(w.round ? { roundHead: true as const } : {}), ...(w.bar ? { transomFraction: w.bar } : {}),
  });
  const windows = lot.windows.map((w) => { const [u, z] = at(w.x, w.deep !== undefined && w.deep < 0 ? -w.deep : 0); return glass(w, u, z, w.y, onFront); });
  const doors = lot.doors.map((d): FittedDoor => { const [u, w] = at(d.x, (d.back ?? 0) - 0.12); return { name: d.name ?? lot.name, ...(d.walkIn ? { walkIn: true as const } : {}), u, w, y: round(floor + (d.y ?? 0) + 0.06), width: d.w, height: d.h, ...onFront, glazed: true, storefront: "slim", ...(d.unseen ? { visual: false as const } : {}) }; });
  if (lot.flank) {
    const { at: side, windows: more, doors: ways = [] } = lot.flank, x = side === "left" ? 0 : W, face = flankFace(side);
    windows.push(...more.map((w) => { const [u, z] = at(x, w.x); return glass(w, u, z, w.y, face); }));
    doors.push(...ways.map((d): FittedDoor => { const [u, w] = at(x + (side === "left" ? -0.12 : 0.12), d.x); return { name: d.name ?? lot.name, u, w, y: round(floor + (d.y ?? 0) + 0.06), width: d.w, height: d.h, ...face, glazed: true, storefront: "slim" }; }));
  }
  const wallOf = { E: { axis: "u" }, W: { axis: "u", flip: true }, S: { axis: "w" }, N: { axis: "w", flip: true } } as const, out = { E: [0.12, 0], W: [-0.12, 0], S: [0, 0.12], N: [0, -0.12] } as const;
  for (const w of lot.extra?.windows ?? []) windows.push(glass(w, round(w.u + GRID_U), round(w.at + GRID_W), w.y, wallOf[w.face]));
  for (const d of lot.extra?.doors ?? []) doors.push({ name: d.name ?? lot.name, u: round(d.u + out[d.face][0] + GRID_U), w: round(d.at + out[d.face][1] + GRID_W), y: round(floor + (d.y ?? 0) + 0.06), width: d.w, height: d.h, ...wallOf[d.face], glazed: true, storefront: "slim", ...(d.unseen ? { visual: false as const } : {}) });
  // The former bank faces diagonally into the intersection. Use the same rotated
  // slabs for rendering and foot contact, with equal 15 cm rises.
  const radius = lot.frontLeftRadius;
  if (radius && doors[0]) doors[0].turn = 45;
  const mass: Massing = {
    ...(radius ? { slabs: Array.from({length: 5}, (_, i) => {
      const offset = radius - (radius + 0.19 + 0.29 * i) * Math.SQRT1_2;
      const [u, w] = at(offset, offset);
      return { u: span(u - 1.51, u + 1.51), w: span(w - 0.145, w + 0.145), turn: 45,
        y0: floor - 0.11, h: round(0.11 + (5 - i) * 0.15), tone: "shopPale" as const, facadeGrade: true };
    }) } : {}),
    grid: frameGrid(lot.frame), baseH: 0, broadway: lot.id, ...(windows.length ? { modeledWindows: true as const } : {}), ...(lot.closed ? {} : { windowsLit: true as const }),
    volumes: [...main(), ...(lot.blocks ?? []).map((b) => block(b.x, b.back, b.y0 === undefined ? 0 : round(floor + b.y0), b.top, b.wall, b.roof))],
    featureWindows: windows, doors, groundPaint: paving(lot),
  };
  if (lot.flank?.stairs) {
    const side = lot.flank.at;
    const edge = (out: number) => side === "left" ? -out : W + out;
    mass.slabs = [...(mass.slabs ?? []), ...lot.flank.stairs.flatMap(({ x, w, count }) => {
      const grade = floor + drop(lot.id, x, side);
      return Array.from({ length: count }, (_, i) => {
        const [u0, w0] = at(edge(i * .4), x - w/2);
        const [u1, w1] = at(edge((i+1) * .4), x + w/2);
        return { u: span(u0,u1), w: span(w0,w1), y0: round(grade - .35),
          h: round(.35 + (count-i)*.15), tone: "shopPale" as const, facadeGrade: true };
      });
    })];
  }
  if (lot.id === "way/465276096") {
    // Ole Red's Broadway entrance rises three treads above the kerb.
    mass.slabs = Array.from({ length: 3 }, (_, i) => {
      const [u,w] = at(14.42, -0.2 - 0.36 * i);
      return { u: span(u - 1.28, u + 1.28), w: span(w - 0.18, w + 0.18),
        y0: floor - 0.1, h: round(0.1 + (3 - i) * 0.16), tone: "shopTan", facadeGrade: true };
    });
  }
  return { family: "F9", recipe: `broadway-${lot.id.replace(/\W+/g, "-")}`, wall: finish(lot.wall), levels: Math.max(1, Math.round(lot.height / 4)), floorHeight: 4, roof: "flat", parapet: false, parts: [], confidence: "high", needsPhoto: false, massing: mass };

  /** The front block, in pieces when something is cut out of its ground floor. */
  function main(): Volume[] {
    const deep = lot.frontDepth ?? lot.depth, n = lot.notch;
    // The church has projecting transepts on both streets. Keep the wall
    // and the walkable recesses on the same outline as the mapped footprint.
    if (lot.id === "way/464659519" && lot.outline) return [{
      ...block([0, W], [0, deep], 0, lot.height, lot.wall),
      outline: lot.outline.map(([u, w]) => [round(u + GRID_U), round(w + GRID_W)]),
    }];
    if (lot.backLeftCut || lot.frontRightCut || lot.frontLeftRadius) return [{ ...block([0, W], [0, deep], 0, lot.height, lot.wall), outline: clippedPlan(lot).map(([x, b]) => at(x, b)) }];
    return n ? [...(n.x[0] > 0 ? [block([0, n.x[0]], [0, n.back], 0, n.h, lot.wall)] : []), block([n.x[1], W], [0, n.back], 0, n.h, lot.wall), block([0, W], [n.back, deep], 0, n.h, lot.wall), block([0, W], [0, deep], round(floor + n.h), lot.height, lot.wall)] : [block([0, W], [0, deep], 0, lot.galleryFloor ?? lot.height, lot.wall)];
  }
  /** Concrete from the curb to the wall with the brick panels of the sidewalk. */
  function paving(l: Lot): GroundPaint[] {
    if (front > 24 || l.frame?.paved === false) return [];
    const mid = (l.u[0] + l.u[1]) / 2, curb = (l.frame ? l.frame.curb(mid, l.side) : Math.abs(curbsAt(mid)[s > 0 ? 1 : 0])) + 0.35, out = front - curb;
    const rect = (x0: number, x1: number, a: number, b: number): P[] => [at(x0, -b), at(x1, -b), at(x1, -a), at(x0, -a)];
    // Stop the sidewalk at the lawn curb except along the recessed tower approach.
    if (l.id === "way/464659519") return [
      { tone: "rowConcrete", layer: 0, points: rect(0, 35.5, 4.56, out) },
      { tone: "rowConcrete", layer: 0, points: rect(35.5, W, -2.2, out) },
    ];
    const panels: GroundPaint[] = [];
    // Seventh Avenue sidewalk and landing below the Grand Lodge steps.
    if (l.id === "way/402072582") panels.push({ tone: "rowConcrete", layer: 0, points: rect(-6, 0, -l.depth, out) });
    if (!l.frame && l.id !== "way/959201343") for (let x = 1.1; x < W - 1; x += 4.6) panels.push({ tone: "brick", layer: 1, points: rect(x, Math.min(W - 0.5, x + 2.9), out - 2.3, out - 0.75) });
    if (l.frontLeftRadius) panels.push({ tone: "rowConcrete", layer: 0, points: rect(0, l.frontLeftRadius, -l.frontLeftRadius, 0) });
    if (l.frontRightCut) {
      const [dx, b] = l.frontRightCut;
      panels.push({ tone: "rowConcrete", layer: 0, points: [at(W - dx, 0), at(W, 0), at(W, b)] });
    }
    for (const d of l.doors) {
      if (d.matDepth) panels.push({ tone: d.matTone ?? "iron", layer: 2, points: rect(d.x - d.w / 2, d.x + d.w / 2, 0, d.matDepth) });
    }
    return [{ tone: "rowConcrete", layer: 0, points: rect(-0.02, W + 0.02, -0.1, out) }, ...(l.notch ? [{ tone: "rowConcrete" as const, layer: 0 as const, points: rect(l.notch.x[0] - 0.3, l.notch.x[1] + 0.1, -l.notch.back - 0.1, 0) }] : []), ...panels];
  }
}
export const BROADWAY_FITS: Record<string, Override> = Object.fromEntries([...LOTS, ...STRIPS.flatMap((q) => q.lots)].map((l) => [l.id, compileLot(l)]));
