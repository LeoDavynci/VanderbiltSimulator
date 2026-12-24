// Pure: where people stand in a talk circle, where benches go along the walks, and what a lawn looks like after 4pm. No Babylon imports so Vitest can run it.
export type Pt = readonly [number, number];
export type Game = "volley" | "throw";
export type SpotKind = "ground" | "chair" | Game;

export function inPoly(x: number, z: number, poly: readonly Pt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]!, [xj, zj] = poly[j]!;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function polyArea(poly: readonly Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i]!, [x2, z2] = poly[(i + 1) % poly.length]!; a += x1 * z2 - x2 * z1; }
  return Math.abs(a) / 2;
}

export function polyCenter(poly: readonly Pt[]): { x: number; z: number } {
  return { x: poly.reduce((a, p) => a + p[0], 0) / poly.length, z: poly.reduce((a, p) => a + p[1], 0) / poly.length };
}

/** n spots on a circle around (cx, cz), each facing the middle. 2 stand 1.2 m apart; every extra person widens the ring by 0.2 m. */
export function huddleSlots(n: number, cx: number, cz: number, a0: number, r0 = 0.6, perExtra = 0.2): { x: number; z: number }[] {
  const r = r0 + perExtra * (n - 2);
  return Array.from({ length: n }, (_, k) => { const a = a0 + (k * 2 * Math.PI) / n; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r }; });
}

export interface Seat { x: number; z: number; yaw: number }
/** Benches beside the walks every `spacing` meters, on alternating sides, facing the walk. rnd is a per-bench 0..1 hash; odds is the share kept. */
export function seatsAlong(lines: readonly { points: readonly Pt[] }[], spacing: number, offset: number, odds: number, rnd: (n: number) => number): Seat[] {
  const out: Seat[] = [];
  let n = 0;
  for (const l of lines) {
    let next = spacing / 2;
    for (let i = 1, run = 0; i < l.points.length; i++) {
      const [ax, az] = l.points[i - 1]!, [bx, bz] = l.points[i]!, len = Math.hypot(bx - ax, bz - az);
      for (; next <= run + len; next += spacing) {
        const t = (next - run) / Math.max(len, 1e-6), px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
        const dx = (bx - ax) / Math.max(len, 1e-6), dz = (bz - az) / Math.max(len, 1e-6), side = n % 2 ? 1 : -1;
        if (rnd(n++) < odds) { const x = px + dz * offset * side, z = pz - dx * offset * side; out.push({ x, z, yaw: Math.atan2(px - x, pz - z) }); }
      }
      run += len;
    }
  }
  return out;
}

export interface LawnSpot { kind: SpotKind; x: number; z: number; yaw: number; group: number; slot: number }
export interface LawnGroup { kind: SpotKind; n: number; cx: number; cz: number }
export interface LawnScene {
  spots: LawnSpot[]; groups: LawnGroup[];
  blankets: { x: number; z: number; yaw: number; color: number }[]; chairs: { x: number; z: number; yaw: number }[]; nets: { x: number; z: number; yaw: number }[];
}

/** Everything that happens on one lawn: blankets with 1 to 4 people, lawn chairs, and the games it hosts. clear(x, z) says a spot is open grass. */
export function lawnScene(poly: readonly Pt[], games: readonly Game[], court: number, blanketArea: number, chairArea: number, clear: (x: number, z: number) => boolean, rnd: () => number, gameClear = clear): LawnScene {
  const area = polyArea(poly), xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const taken: { x: number; z: number; r: number }[] = [];
  const open = (x: number, z: number, r: number, ok = clear): boolean =>
    [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => inPoly(x + dx!, z + dz!, poly) && ok(x + dx!, z + dz!)) && taken.every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r);
  const find = (r: number, ok = clear): { x: number; z: number } | null => {
    for (let i = 0; i < 60; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (open(x, z, r, ok)) { taken.push({ x, z, r }); return { x, z }; } }
    return null;
  };
  const scene: LawnScene = { spots: [], groups: [], blankets: [], chairs: [], nets: [] };
  games.forEach((game) => {
    const c = find(court + 1.5, gameClear);
    if (!c) return;
    const group = scene.groups.length, a = rnd() * Math.PI;
    if (game === "volley") {
      scene.groups.push({ kind: game, n: 6, cx: c.x, cz: c.z });
      scene.nets.push({ x: c.x, z: c.z, yaw: a });
      const t = [Math.cos(a), Math.sin(a)], nrm = [-Math.sin(a), Math.cos(a)];
      for (const side of [-1, 1]) for (const u of [-2.2, 0, 2.2]) {
        const x = c.x + t[0]! * u + nrm[0]! * 3.2 * side, z = c.z + t[1]! * u + nrm[1]! * 3.2 * side;
        scene.spots.push({ kind: game, x, z, yaw: Math.atan2(c.x - x, c.z - z), group, slot: scene.spots.filter((s) => s.group === group).length });
      }
    } else {
      scene.groups.push({ kind: game, n: 4, cx: c.x, cz: c.z });
      for (let k = 0; k < 4; k++) {
        const b = a + (k * Math.PI) / 2, x = c.x + Math.sin(b) * court * 0.8, z = c.z + Math.cos(b) * court * 0.8;
        scene.spots.push({ kind: game, x, z, yaw: Math.atan2(c.x - x, c.z - z), group, slot: k });
      }
    }
  });
  const blankets = Math.min(6, Math.max(2, Math.round(area / blanketArea)));
  for (let b = 0; b < blankets; b++) {
    const c = find(2.4);
    if (!c) break;
    const people = 1 + Math.floor(rnd() * 4), group = scene.groups.length, a0 = rnd() * Math.PI * 2;
    scene.groups.push({ kind: "ground", n: people, cx: c.x, cz: c.z });
    scene.blankets.push({ x: c.x, z: c.z, yaw: a0, color: Math.floor(rnd() * 6) });
    huddleSlots(people, c.x, c.z, a0, 0.7, 0.1).forEach((s, slot) => scene.spots.push({ kind: "ground", x: s.x, z: s.z, yaw: Math.atan2(c.x - s.x, c.z - s.z), group, slot }));
  }
  const chairs = Math.min(3, Math.max(1, Math.round(area / chairArea)));
  for (let k = 0; k < chairs; k++) {
    const c = find(1.5);
    if (!c) break;
    const yaw = rnd() * Math.PI * 2, group = scene.groups.length;
    scene.groups.push({ kind: "chair", n: 1, cx: c.x, cz: c.z });
    scene.chairs.push({ x: c.x, z: c.z, yaw });
    scene.spots.push({ kind: "chair", x: c.x, z: c.z, yaw, group, slot: 0 });
  }
  return scene;
}

/** A thrown ball or disc from a to b, u 0..1 along the flight: straight on the ground plane, an arc in height peaking `peak` above the release height h. */
export function flight(a: { x: number; z: number }, b: { x: number; z: number }, u: number, h: number, peak: number): { x: number; y: number; z: number } {
  return { x: a.x + (b.x - a.x) * u, y: h + peak * 4 * u * (1 - u), z: a.z + (b.z - a.z) * u };
}

/** Distance from (x, z) to a polyline (closed makes it a ring). */
export function distToLine(x: number, z: number, pts: readonly Pt[], closed = false): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[(i + 1) % pts.length]!, dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
    const t = l === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}
