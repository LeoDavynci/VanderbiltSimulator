// Pure geometry of the shared interior finishes (shared/interiorFinishes.ts). Everything goes into the floor's own meshes.
import { gridPoint } from "../../shared/grid";
import { finishAt, type CeilingFinish, type FloorFinish, type RoomFinish, type WallFinish } from "../../shared/interiorFinishes";
import { dirOf, inRect, nearPolygon, rectUw, toPlanPx, type InteriorPlan, type LayoutFloor, type PlanFloor, type Uw, type UwRect } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { rectMinus } from "./alumniFloors";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";
import { FINISH_PATTERNS, finishSheet, finishUv, type FinishSheet, type PatternName } from "./finishSheet";
import { clipHalfPlane } from "./interiorParts";

const P = CONFIG.planInterior, F = P.finish;
type Color = readonly number[];
type Flat = readonly Uw[];

const floorPattern = (f: FloorFinish): PatternName => f.kind;
const ceilingPattern = (c: CeilingFinish): PatternName | undefined => (c.kind === "plain" ? undefined : c.long ? "ceilingLong" : "ceiling");
const wallPattern = (w: WallFinish): PatternName | undefined => (w.kind === "paint" ? undefined : w.kind);

/** The sheet with every pattern a plan asks for. Undefined when it asks for none. */
export function planFinishSheet(plan: InteriorPlan): FinishSheet | undefined {
  const used = plan.floors.flatMap((f) => [f.finish, ...(f.areas ?? [])].flatMap((r) => [r?.floor && floorPattern(r.floor), r?.ceiling && ceilingPattern(r.ceiling), r?.wall && wallPattern(r.wall)]))
    .filter((p): p is PatternName => typeof p === "string");
  if (plan.floors.some(f => f.fixtures?.some(p => p.brickFace))) used.push("brick");
  return used.length || plan.floors.some((f) => f.finish || f.areas) ? finishSheet(["paint", "trim", ...used]) : undefined;
}

/** A pattern on a surface: what it covers per repeat, and the spot one repeat starts. */
interface Print { pattern: PatternName; repeat: readonly [number, number]; from: readonly [number, number]; turned?: boolean }

/** A flat convex shape drawn from one side. It is cut where its pattern starts over, since a sheet of patterns cannot wrap. */
export function surface(m: MeshData, sheet: FinishSheet, shape: readonly (readonly [number, number])[], at: (a: number, b: number) => V, normal: V, color: Color, print: Print | "paint" | "trim" = "paint"): void {
  const put = (points: readonly (readonly [number, number])[], uv: (p: readonly [number, number]) => [number, number], c: Color): void => {
    if (points.length < 3) return;
    const ids = points.map((p) => vert(m, at(p[0], p[1]), normal, uv(p), c));
    for (let i = 1; i < ids.length - 1; i++) tri(m, ids[0]!, ids[i]!, ids[i + 1]!, normal);
  };
  if (typeof print === "string") return put(shape, () => finishUv(sheet, print, 0.5, 0.5), color);
  const { pattern, repeat: [w, h], from: [a0, b0], turned } = print, { mean } = FINISH_PATTERNS[pattern];
  const tint = [color[0]! / mean[0], color[1]! / mean[1], color[2]! / mean[2], 1], as = shape.map((p) => p[0]), bs = shape.map((p) => p[1]);
  const first = (low: number, start: number, size: number): number => Math.floor((low - start) / size + 1e-6), last = (high: number, start: number, size: number): number => Math.ceil((high - start) / size - 1e-6);
  for (let i = first(Math.min(...as), a0, w); i < last(Math.max(...as), a0, w); i++) {
    const a = a0 + i * w, strip = clipHalfPlane(clipHalfPlane(shape, -1, 0, -a), 1, 0, a + w);
    for (let j = first(Math.min(...bs), b0, h); j < last(Math.max(...bs), b0, h); j++) {
      const b = b0 + j * h;
      put(clipHalfPlane(clipHalfPlane(strip, 0, -1, -b), 0, 1, b + h), (p) => { const x = (p[0] - a) / w, y = (p[1] - b) / h; return turned ? finishUv(sheet, pattern, y, x) : finishUv(sheet, pattern, x, y); }, tint);
    }
  }
}

const corners = (r: UwRect): Flat => [[r.u[0], r.w[0]], [r.u[1], r.w[0]], [r.u[1], r.w[1]], [r.u[0], r.w[1]]];
const boundsOf = (points: Flat): UwRect => ({ u: [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))], w: [Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[1]))] });
const clipped = (shape: Flat, r: UwRect): Flat => clipHalfPlane(clipHalfPlane(clipHalfPlane(clipHalfPlane(shape, -1, 0, -r.u[0]), 1, 0, r.u[1]), 0, -1, -r.w[0]), 0, 1, r.w[1]);
const middle = (r: UwRect): Uw => [(r.u[0] + r.u[1]) / 2, (r.w[0] + r.w[1]) / 2];

/** Where a pattern starts so that it lies even in a room: a whole tile in the middle when an odd number fits, else a joint. */
const evenly = (r: UwRect, tile: readonly [number, number]): Uw => {
  const at = middle(r), odd = (k: "u" | "w", size: number): number => (Math.round((r[k][1] - r[k][0]) / size) % 2 ? size / 2 : 0);
  return [at[0] + odd("u", tile[0]), at[1] + odd("w", tile[1])];
};

/** Draws what a floor's `finish` and `areas` ask for, with plain copies of the hung ceilings in `ceilings`. `wells` are the stair openings in this floor, `above` those in its ceiling. */
export function drawFinishes(m: { detail: MeshData; glow: MeshData; ceilings: MeshData }, spec: PlanFloor, floor: LayoutFloor, grid: number, sheet: FinishSheet | undefined, wells: readonly UwRect[], above: readonly UwRect[]): void {
  if (!sheet) return;
  // These faces have their own extents. In particular they can run through
  // the open side of a gallery where there is no floor for a room finish.
  for (const p of floor.trim) {
    if (!p.brickFace) continue;
    const [du, dw] = dirOf(floor.frame, p.brickFace);
    const [a, b] = du ? p.w : p.u;
    const face = (du ? p.u : p.w)[du + dw > 0 ? 1 : 0] + (du + dw) * F.skin;
    const [nx, nz] = gridPoint(grid, du, dw);
    const low = floor.y + p.y, high = low + p.h;
    surface(m.detail, sheet, [[a, low], [b, low], [b, high], [a, high]], (s, y) => {
      const [x, z] = gridPoint(grid, du ? face : s, du ? s : face);
      return [x, y, z];
    }, [nx, 0, nz], p.color, { pattern: "brick", repeat: FINISH_PATTERNS.brick.repeat, from: [0, 0] });
  }
  if (!spec.finish && !spec.areas) return;
  const areas = (spec.areas ?? []).map((a) => ({ ...a, on: rectUw(floor.frame, a.rect) }));
  const shapes: Flat[] = [...floor.slabs.map(corners), ...floor.slabPolygons], everything = boundsOf(shapes.flat()), top = floor.height - P.slab;
  const flat = (y: number) => (u: number, w: number): V => { const [x, z] = gridPoint(grid, u, w); return [x, y, z]; };
  const overFloor = (at: Uw): boolean => shapes.some((s) => nearPolygon(s, at)), inWall = (at: Uw, pad: number): boolean =>
    floor.pieces.some((p) => p.y + p.h > 2 && p.kind !== "rail" && inRect(p, at, pad)) || floor.slanted.some((p) => p.y + p.h > 2 && nearPolygon(p.points, at, pad));
  const ceilingY = (c: CeilingFinish): number => Math.min(c.height ?? Infinity, top - F.layer);
  const across = dirOf(floor.frame, "right")[0] ? "u" : "w";

  /** Every finish asked for on the floor or ceiling, with the shapes it covers: clear of the holes and of later areas that change the same part. */
  function parts<K extends "floor" | "ceiling">(part: K, holes: readonly UwRect[]): { finish: Exclude<RoomFinish[K], false | undefined>; whole: UwRect; covers: Flat[] }[] {
    const asked = [{ ...spec.finish, on: everything }, ...areas.filter((a) => a[part] !== undefined)];
    return asked.flatMap((a, n) => {
      const finish = a[part];
      if (!finish) return [];
      const over = [...asked.slice(n + 1).map((b) => b.on), ...holes];
      const covers = shapes.flatMap((shape) => rectMinus(n ? a.on : boundsOf(shape), over).map((r) => clipped(shape, { u: [...r.u], w: [...r.w] })).filter((p) => p.length > 2));
      return [{ finish: finish as Exclude<RoomFinish[K], false | undefined>, whole: a.on, covers }];
    });
  }
  for (const { finish: f, whole, covers } of parts("floor", wells)) {
    const pattern = floorPattern(f), size = f.kind === "tile" ? f.size ?? F.tile : 1, [a, b] = FINISH_PATTERNS[pattern].repeat;
    const turned = f.kind === "wood" && whole.w[1] - whole.w[0] > whole.u[1] - whole.u[0]; // boards run the long way of the room
    const from = f.kind === "tile" ? evenly(whole, [size, size]) : middle(whole);
    for (const shape of covers) surface(m.detail, sheet, shape, flat(floor.y + (f.rise ?? 0) + F.layer), [0, 1, 0], f.color ?? F.colors[f.kind], { pattern, repeat: turned ? [b * size, a * size] : [a * size, b * size], from, turned });
  }
  for (const { finish: c, whole, covers } of parts("ceiling", [...above, ...floor.openAbove])) {
    const y = ceilingY(c), color = c.color ?? F.colors.ceiling, pattern = ceilingPattern(c), at = flat(floor.y + y);
    const edge = [color[0]! * F.edge, color[1]! * F.edge, color[2]! * F.edge, 1], tile = [c.long && across === "w" ? 2 : 1, c.long && across === "u" ? 2 : 1].map((n) => n * F.ceilingTile) as Uw, from = evenly(whole, tile);
    for (const shape of covers) {
      const hung = top - y > 2 * F.layer;
      if (hung) surface(m.ceilings, sheet, shape, at, [0, -1, 0], color);
      surface(m.detail, sheet, shape, at, [0, -1, 0], color, pattern && { pattern, repeat: FINISH_PATTERNS[pattern].repeat, from, turned: across === "w" });
      // Its edge shows where the ceiling beside it is higher or missing.
      if (hung) shape.forEach(([u, w], i) => {
        const [v, z] = shape[(i + 1) % shape.length]!, length = Math.hypot(v - u, z - w), inside = shape.reduce((s, p) => s + ((p[0] - u) * (z - w) - (p[1] - w) * (v - u)), 0) > 0 ? 1 : -1;
        if (length < 1e-6) return;
        const [nx, nz] = gridPoint(grid, -inside * (z - w) / length, inside * (v - u) / length);
        for (const to of [m.detail, m.ceilings]) surface(to, sheet, [[0, y], [length, y], [length, top], [0, top]], (d, h) => flat(floor.y + h)(u + (v - u) * d / length, w + (z - w) * d / length), [nx, 0, nz], edge);
      });
    }
    if (!c.lights) continue;
    const { kind, every } = c.lights, centre = middle(whole), L = F.light;
    const spots = ([["u", 0], ["w", 1]] as const).map(([k, i]) => {
      const step = every[(k === across) ? 0 : 1], count = Math.max(1, Math.floor((whole[k][1] - whole[k][0]) / step));
      return Array.from({ length: count }, (_, j) => {
        const spot = centre[i]! + (j - (count - 1) / 2) * step;
        return pattern ? from[i]! + (Math.round((spot - from[i]!) / tile[i]! - 0.5) + 0.5) * tile[i]! : spot; // in the middle of a tile
      });
    });
    for (const u of spots[0]!) for (const w of spots[1]!) {
      if (!covers.some((s) => nearPolygon(s, [u, w])) || inWall([u, w], L.clear)) continue;
      const half = tile.map((t) => t / 2 - L.frame), outline = (out: number): Flat => kind === "can"
        ? Array.from({ length: L.sides }, (_, i): Uw => { const a = i / L.sides * 2 * Math.PI, r = L.can + out; return [u + r * Math.cos(a), w + r * Math.sin(a)]; })
        : corners({ u: [u - half[0]! - out, u + half[0]! + out], w: [w - half[1]! - out, w + half[1]! + out] });
      surface(m.detail, sheet, outline(L.rim), flat(floor.y + y - F.layer / 2), [0, -1, 0], F.colors.rim);
      surface(m.glow, sheet, outline(0), flat(floor.y + y - F.layer), [0, -1, 0], F.colors.lamp);
    }
  }

  // Walls. Each side of each piece is cut where the area in front of it changes.
  if (![spec.finish, ...areas].some((f) => f?.wall || f?.base || f?.bands?.length)) return;
  const looks = new Map<string, RoomFinish>(); // one object for each mix of areas, to join stretches that look the same
  const walls = [
    ...floor.pieces.filter((p) => (p.kind === "wall" || p.kind === "sill") && !p.color).map((p) => {
      const [u, w] = middle(p), long = p.u[1] - p.u[0] > p.w[1] - p.w[0];
      return { y: p.y, h: p.h, run: (long ? [[p.u[0], w], [p.u[1], w]] : [[u, p.w[0]], [u, p.w[1]]]) as [Uw, Uw], depth: long ? p.w[1] - p.w[0] : p.u[1] - p.u[0] };
    }),
    ...floor.slanted.filter((p) => p.kind === "wall" || p.kind === "sill"),
  ];
  const edges = [...areas.map((a) => a.on), ...floor.slabs];
  for (const { y, h, run: [a, b], depth } of walls) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 0.02) continue;
    const along: Uw = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    for (const side of [1, -1]) {
      const out: Uw = [-along[1] * side, along[0] * side], at = (d: number, away: number): Uw => [a[0] + along[0] * d + out[0] * away, a[1] + along[1] * d + out[1] * away];
      const front = at(0, depth / 2 + F.reach), cuts = [0, length];
      for (const r of edges) for (const [i, k] of [[0, "u"], [1, "w"]] as const) if (Math.abs(along[i]!) > 1e-6) for (const edge of r[k]) {
        const d = (edge - front[i]!) / along[i]!;
        if (d > 0.01 && d < length - 0.01) cuts.push(d);
      }
      cuts.sort((p, q) => p - q);
      const stretches: { from: number; to: number; finish: RoomFinish | undefined }[] = [];
      for (let i = 1; i < cuts.length; i++) {
        const spot = at((cuts[i - 1]! + cuts[i]!) / 2, depth / 2 + F.reach), key = areas.map((a) => Number(inRect(a.on, spot))).join("");
        if (!looks.has(key)) looks.set(key, finishAt(spec, toPlanPx(floor.frame, spot)));
        const finish = overFloor(spot) ? looks.get(key) : undefined, before = stretches[stretches.length - 1];
        if (before && before.finish === finish) before.to = cuts[i]!;
        else stretches.push({ from: cuts[i - 1]!, to: cuts[i]!, finish });
      }
      const world = (d: number, away: number, z: number): V => { const [u, w] = at(d, away); return flat(floor.y + z)(u, w); };
      const toward = (n: Uw): V => { const [x, z] = gridPoint(grid, n[0], n[1]); return [x, 0, z]; };
      const facing = toward(out), back = toward([-along[0], -along[1]]), ahead = toward(along);
      for (const { from, to, finish } of stretches) {
        if (!finish) continue;
        const high = Math.min(y + h, finish.ceiling ? ceilingY(finish.ceiling) + F.layer : Infinity);
        /** A skin over the face and round the free ends of the wall, `thick` meters off it. */
        const skin = (low: number, up: number, thick: number, color: Color, print: Print | "paint" | "trim"): void => {
          const z0 = Math.max(low, y), z1 = Math.min(up, high), first = from < 0.01, last = to > length - 0.01;
          if (z1 - z0 < 0.01) return;
          const d0 = first ? from - thick : from, d1 = last ? to + thick : to, face = depth / 2 + thick;
          surface(m.detail, sheet, [[d0, z0], [d1, z0], [d1, z1], [d0, z1]], (d, z) => world(d, face, z), facing, color, print);
          for (const [there, d, n] of [[first, d0, back], [last, d1, ahead]] as const) if (there) surface(m.detail, sheet, [[0, z0], [face, z0], [face, z1], [0, z1]], (e, z) => world(d, e, z), n, color, print);
          if (typeof print !== "string") return;
          for (const [z, n] of [[z1, 1], [z0, -1]] as const) if (z > 0.01 && z < high - 0.01) surface(m.detail, sheet, [[d0, depth / 2], [d1, depth / 2], [d1, face], [d0, face]], (d, e) => world(d, e, z), [0, n, 0], color, print);
        };
        if (finish.wall) {
          const { kind, color = F.colors[`${finish.wall.kind}Wall`], size = F.tile } = finish.wall, pattern = wallPattern(finish.wall), k = kind === "tile" ? size : 1;
          const [rw, rh] = pattern ? FINISH_PATTERNS[pattern].repeat : [1, 1]; // measured along the grid, so courses run on over doors
          skin(0, Infinity, F.skin, color, !pattern ? "paint" : { pattern, repeat: [rw * k, rh * k], from: [-(a[0] * along[0] + a[1] * along[1]), 0] });
        }
        if (finish.base) skin(0, finish.base.height ?? F.baseHeight, F.base, finish.base.color, "trim");
        for (const { from: low = 0, to: up, color } of finish.bands ?? []) skin(low, up, up - low > F.railHeight ? F.paint : F.rail, color, "trim");
      }
    }
  }
}
