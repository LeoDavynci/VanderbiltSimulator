// Pure math for professor NPCs: deterministic appearance, activity selection, route walking, seat filtering, and render-distance selection.
import { defaultLook, faceVariety, HERITAGES, type Look } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import type { FurnitureSeat } from "../props/furnitureSeats";
import type { Graph, Pt } from "../props/sidewalkGraph";
import { PROFESSOR_PORTRAITS } from "./professorPortraits";

export type ProfState = "idle" | "walk" | "sit" | "inside";
export type ProfActivity = "sit" | "inside" | "walkHome" | "walkAlt";

export interface RouteStep {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly progress: number;
  readonly done: boolean;
}

const FACULTY_TOPS = [1, 2] as const; // polo, long sleeve (no hoodie)
const FACULTY_COLORS = [2, 3, 4, 5, 11, 1, 0] as const; // black, grey, navy, green, brown, cream, red/maroon
const FACULTY_BOTTOM_COLORS = [2, 3, 4, 7, 0, 8] as const; // black, grey, khaki, brown, dark denim, maroon
const FACULTY_HAIR_STYLES_M = [1, 6, 7, 8, 2, 0] as const;
const FACULTY_HAIR_STYLES_F = [3, 4, 5, 10, 2, 1] as const;
const FACULTY_SHOES = [0, 2] as const; // sneakers or boots
const FACULTY_SHOE_COLORS = [1, 2, 5, 4] as const; // black, grey, tan, navy
const FACULTY_BAGS = [0, 2, 3, 0] as const; // none or messenger/tote

const pick = <T,>(arr: readonly T[], rng: () => number): T => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))]!;

/** Use a portrait when available, with an ID-seeded appearance for the rest of the roster. */
export function professorLook(id: number): Look {
  const rng = mulberry32((id * 2654435761) >>> 0);
  const l = defaultLook();
  const portrait = PROFESSOR_PORTRAITS[id];
  const heritage = Math.floor(rng() * HERITAGES.length);
  const h = HERITAGES[heritage]!;
  const female = rng() < 0.45;
  l.female = portrait?.female ?? female;
  l.heritage = heritage;
  l.skin = pick(h.tones, rng);
  l.hairStyle = pick(l.female ? FACULTY_HAIR_STYLES_F : FACULTY_HAIR_STYLES_M, rng);
  l.hair = rng() < 0.28 ? 7 : pick(h.hair, rng); // silver hair shows up often among faculty
  l.height = 1 + Math.floor(rng() * 3); // belowAverage..tall
  l.build = Math.floor(rng() * 4);
  l.top = pick(FACULTY_TOPS, rng);
  l.cloth = pick(FACULTY_COLORS, rng);
  l.bottom = l.female && rng() < 0.2 ? 2 : 0; // pants, or occasional skirt for women
  l.bottomColor = pick(FACULTY_BOTTOM_COLORS, rng);
  l.shoes = pick(FACULTY_SHOES, rng);
  l.shoeColor = pick(FACULTY_SHOE_COLORS, rng);
  l.bag = pick(FACULTY_BAGS, rng);
  l.bagColor = rng() < 0.65 ? 6 : 1; // leather or black
  l.glasses = rng() < 0.5 ? (rng() < 0.5 ? 1 : 2) : 0; // round or square glasses
  l.hat = 0;
  l.scarf = rng() < 0.14 ? 1 : 0;
  l.scarfColor = pick(FACULTY_COLORS, rng);
  l.headphones = 0;
  l.cup = rng() < 0.32 ? 1 : 0; // coffee cup
  return Object.assign(l, faceVariety(id), portrait);
}

/** Choose what a professor does next based on configured weights and available targets. */
export function pickActivity(
  rng: () => number,
  weights: { readonly sit: number; readonly inside: number; readonly alt: number },
  hasSeat: boolean,
  hasAlt: boolean,
): ProfActivity {
  const sit = hasSeat ? Math.max(0, weights.sit) : 0;
  const inside = Math.max(0, weights.inside);
  const alt = hasAlt ? Math.max(0, weights.alt) : 0;
  const home = Math.max(0.1, 1 - sit - inside - alt);
  const total = sit + inside + alt + home;
  let roll = rng() * total;
  if ((roll -= sit) < 0) return "sit";
  if ((roll -= inside) < 0) return "inside";
  if ((roll -= alt) < 0) return "walkAlt";
  return "walkHome";
}

/** Advance a point along a polyline route by speed * dt meters. */
export function stepAlongRoute(route: readonly Pt[], progress: number, speed: number, dt: number): RouteStep {
  if (route.length === 0) return { x: 0, z: 0, yaw: 0, progress: 0, done: true };
  if (route.length === 1) return { x: route[0]![0], z: route[0]![1], yaw: 0, progress: 0, done: true };
  const next = Math.max(0, progress + Math.max(0, speed) * Math.max(0, dt));
  let dist = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!, b = route[i]!;
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (seg <= 1e-4) continue;
    if (dist + seg >= next) {
      const t = (next - dist) / seg;
      return {
        x: a[0] + (b[0] - a[0]) * t,
        z: a[1] + (b[1] - a[1]) * t,
        yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
        progress: next,
        done: false,
      };
    }
    dist += seg;
  }
  const prev = route[route.length - 2]!, end = route[route.length - 1]!;
  return {
    x: end[0],
    z: end[1],
    yaw: Math.atan2(end[0] - prev[0], end[1] - prev[1]),
    progress: dist,
    done: true,
  };
}

/** Sidewalk graph nodes within radius meters of a building footprint edge (or center if fp is omitted). */
export function chooseLocalNodes(graph: Graph, cx: number, cz: number, radius: number, distFn?: (x: number, z: number) => number): number[] {
  const r2 = radius * radius, out: number[] = [];
  for (let i = 0; i < graph.xs.length; i++) {
    const x = graph.xs[i]!, z = graph.zs[i]!;
    if (distFn) {
      if (distFn(x, z) <= radius) out.push(i);
    } else {
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz <= r2) out.push(i);
    }
  }
  return out;
}

/** Fisher-Yates shuffle returning a new array of indices [0..length-1]. */
export function shuffleIndices(length: number, rng: () => number): number[] {
  const out = Array.from({ length }, (_, i) => i);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Pick an initial spawn state randomly balanced across inside, outdoor seating, walking, and idling. */
export function pickInitialState(rng: () => number, hasSeat: boolean): "inside" | "sit" | "walk" | "idle" {
  const roll = rng();
  if (roll < 0.28) return "inside";
  if (roll < 0.56) return hasSeat ? "sit" : "walk";
  if (roll < 0.8) return "walk";
  return "idle";
}

/** Pick a seat that is not taken and prefers staying separated from other professors' seats. */
export function pickSpacedSeat(
  candidates: readonly FurnitureSeat[],
  isTaken: (s: FurnitureSeat) => boolean,
  occupied: readonly { x: number; z: number }[],
  minSpacingM: number,
  rng: () => number,
): FurnitureSeat | null {
  const free = candidates.filter((s) => !s.playerOnly && !isTaken(s));
  if (!free.length) return null;
  const order = shuffleIndices(free.length, rng);
  const r2 = minSpacingM * minSpacingM;
  for (const i of order) {
    const s = free[i]!;
    if (occupied.every((o) => (o.x - s.x) * (o.x - s.x) + (o.z - s.z) * (o.z - s.z) >= r2)) return s;
  }
  // If all free seats are close to others, pick the one farthest from the nearest occupied spot.
  let best = free[order[0]!]!, bestD2 = -1;
  for (const i of order) {
    const s = free[i]!;
    let minD2 = Infinity;
    for (const o of occupied) {
      const d2 = (o.x - s.x) * (o.x - s.x) + (o.z - s.z) * (o.z - s.z);
      if (d2 < minD2) minD2 = d2;
    }
    if (minD2 > bestD2) { bestD2 = minD2; best = s; }
  }
  return best;
}

/** Pick a node from candidates that keeps at least minSpacingM away from occupied spots, falling back to the farthest candidate. */
export function pickSpacedNode(
  graph: Graph,
  candidates: readonly number[],
  occupied: readonly { x: number; z: number }[],
  minSpacingM: number,
  rng: () => number,
): number {
  if (!candidates.length) return -1;
  const r2 = minSpacingM * minSpacingM;
  const start = Math.floor(rng() * candidates.length);
  for (let k = 0; k < candidates.length; k++) {
    const idx = candidates[(start + k) % candidates.length]!;
    const x = graph.xs[idx]!, z = graph.zs[idx]!;
    if (occupied.every((o) => (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z) >= r2)) return idx;
  }
  // If every sidewalk node is crowded, pick the candidate farthest from the nearest professor.
  let best = candidates[start]!, bestD2 = -1;
  for (const idx of candidates) {
    const x = graph.xs[idx]!, z = graph.zs[idx]!;
    let minD2 = Infinity;
    for (const o of occupied) {
      const d2 = (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z);
      if (d2 < minD2) minD2 = d2;
    }
    if (minD2 > bestD2) { bestD2 = minD2; best = idx; }
  }
  return best;
}

/** Outdoor seats within radius meters of a building footprint edge (or center if distFn is omitted). */
export function nearestBuildingSeats(seats: readonly FurnitureSeat[], cx: number, cz: number, radius: number, distFn?: (x: number, z: number) => number): FurnitureSeat[] {
  const r2 = radius * radius;
  return seats.filter((s) => {
    if (distFn) return distFn(s.x, s.z) <= radius;
    const dx = s.x - cx, dz = s.z - cz;
    return dx * dx + dz * dz <= r2;
  });
}

/** Keep at most maxVisible nearest entries, sorted by ascending distance. */
export function selectVisible(candidates: readonly { idx: number; dist: number }[], maxVisible: number): number[] {
  return [...candidates]
    .sort((a, b) => a.dist - b.dist || a.idx - b.idx)
    .slice(0, Math.max(0, maxVisible))
    .map((c) => c.idx);
}

/** Uniform random duration within [min, max]. */
export function randRange(rng: () => number, range: readonly [number, number]): number {
  return range[0] + rng() * (range[1] - range[0]);
}

/** Footprint centroid (x, z). */
export function footprintCenter(fp: readonly Pt[]): { x: number; z: number } {
  if (!fp.length) return { x: 0, z: 0 };
  let sx = 0, sz = 0;
  for (const p of fp) { sx += p[0]; sz += p[1]; }
  return { x: sx / fp.length, z: sz / fp.length };
}
