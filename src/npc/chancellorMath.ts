// Pure: spawn roll, nearby sidewalk spawn selection, and comedic lines for the roaming Chancellor NPC. No Babylon imports.
import { nearestNode, nodesWithin, type Graph } from "../props/sidewalkGraph";

export const CHANCELLOR_LINES: readonly string[] = [
  "Hello there! Enjoying the brick?",
  "Just out for a stroll from Kirkland.",
  "Careful, the squirrels really run this place.",
  "Have you tried walking instead of hijacking a scooter?",
  "Wonderful weather for a strategic initiative.",
  "Bold choice of route. Very ambitious.",
  "If you see a golden squirrel, tell no one.",
  "Keep up the great work, Commodore.",
];

export const CHANCELLOR_HINT_TITLE = "Spotted nearby";
export const CHANCELLOR_HINT_BODY = "The Chancellor is strolling around campus nearby. Can you find him?";

/** True when the once-per-session spawn roll succeeds. */
export function rollChancellorSpawn(chance: number, rnd: () => number): boolean {
  return rnd() < chance;
}

/** Picks a sidewalk node between minM and maxM from (x, z). Falls back to nearest node inside maxM, or null if the graph has no node nearby. */
export function pickChancellorSpawnNode(
  graph: Graph | null,
  x: number,
  z: number,
  minM: number,
  maxM: number,
  rnd: () => number,
): number | null {
  if (!graph || !graph.xs.length) return null;
  const near = nodesWithin(graph, x, z, maxM);
  const ring = near.filter((n) => Math.hypot(graph.xs[n]! - x, graph.zs[n]! - z) >= minM);
  if (ring.length) return ring[Math.min(ring.length - 1, Math.floor(rnd() * ring.length))]!;
  if (near.length) return near[Math.min(near.length - 1, Math.floor(rnd() * near.length))]!;
  const fallback = nearestNode(graph, x, z, maxM * 2);
  return fallback >= 0 ? fallback : null;
}

/** Picks a greeting line index, avoiding the line shown last when there is another option. */
export function pickChancellorLine(rnd: () => number, avoid = -1): number {
  const indices = CHANCELLOR_LINES.map((_, i) => i);
  const pool = indices.length > 1 ? indices.filter((i) => i !== avoid) : indices;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!;
}
