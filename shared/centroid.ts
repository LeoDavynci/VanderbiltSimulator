// On its own, with no imports: the relay uses it, and is built without the game's packages.
/** Mean of the footprint vertices, meters. Good enough to pick an owning chunk. */
export function centroid(footprint: [number, number][]): { x: number; z: number } {
  let x = 0, z = 0;
  for (const p of footprint) { x += p[0]; z += p[1]; }
  const n = footprint.length || 1;
  return { x: x / n, z: z / n };
}
