/**
 * A push that a wall stopped. Babylon lets a steady push creep through a thin wall, and pays for every try, so the blocked step is
 * undone and the same push from the same spot is not tried again until the player turns, moves or jumps.
 */
export class WallStop {
  private at: { x: number; y: number; z: number; dx: number; dz: number } | null = null;

  clear(): void { this.at = null; }

  /** True when this flat push (dx, dz) from p is the one already blocked. */
  holds(p: { x: number; y: number; z: number }, dx: number, dz: number): boolean {
    const a = this.at, len = Math.hypot(dx, dz);
    return !!a && len > 0 && Math.hypot(p.x - a.x, p.z - a.z) < 0.05 && Math.abs(p.y - a.y) < 0.05 && (dx * a.dx + dz * a.dz) / len > 0.97;
  }

  /**
   * After a collision move that wanted (dx, dz) from `from`: if it got under half of that and did not ride up over anything, put p
   * back where it was across the ground and remember the push. `wallAhead` rules out catching on the ground, which also blocks.
   */
  check(p: { x: number; y: number; z: number }, from: { x: number; y: number; z: number }, dx: number, dz: number, collided: boolean, wallAhead: () => boolean): void {
    const want = Math.hypot(dx, dz);
    if (want < 0.005) return; // too small to tell, and not a push worth remembering
    if (!collided || p.y - from.y > 0.01 || Math.hypot(p.x - from.x, p.z - from.z) >= want * 0.5 || !wallAhead()) { this.at = null; return; }
    p.x = from.x;
    p.z = from.z;
    this.at = { x: p.x, y: p.y, z: p.z, dx: dx / want, dz: dz / want };
  }
}
