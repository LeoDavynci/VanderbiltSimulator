// Pure: where a building's base sits on sloped terrain. The roof is flat at baseY + height, and the walls
// extend `skirt` meters below baseY so the uphill side is buried instead of leaving a gap.
export type HeightAt = (x: number, z: number) => number;

export function buildingBase(footprint: readonly (readonly [number, number])[], heightAt: HeightAt): { baseY: number; rangeY: number } {
  let lo = Infinity, hi = -Infinity;
  for (const [x, z] of footprint) {
    const h = heightAt(x, z);
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  if (!Number.isFinite(lo)) return { baseY: 0, rangeY: 0 };
  return { baseY: lo, rangeY: hi - lo };
}
