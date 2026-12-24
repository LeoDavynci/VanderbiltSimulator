// Pure: which road signs stand where. src/world/roadSigns.ts draws them.
import type { RoadInfo, RoadsJson } from "../../shared/roads";
import { CONFIG } from "../core/config";
import { turnBetween } from "./junctions";
import { buildRoadNet, lanesFor, type Road } from "./roadMath";
import { beside, type Layout } from "./signalLayout";

const S = CONFIG.roadSigns, J = CONFIG.junctions;
/** One face. yaw: the heading of whoever reads it. y: its middle above the ground. art: what is on it, see drawSign. */
export interface Face { x: number; z: number; yaw: number; y: number; w: number; h: number; art: string }
export interface SignPlan { faces: Face[]; posts: { x: number; z: number }[] }
type NamedRoad = Road & Partial<RoadInfo>;

const SHORT: Record<string, string> = { Avenue: "Ave", Street: "St", Boulevard: "Blvd", Drive: "Dr", Place: "Pl", Circle: "Cir", South: "S", North: "N", Lane: "Ln", Road: "Rd", Court: "Ct", Parkway: "Pkwy" };
export const shortName = (name: string): string => name.split(" ").map((w) => SHORT[w] ?? w).join(" ");

export function planRoadSigns(data: RoadsJson, roads: readonly NamedRoad[], at: Layout, taken: (x: number, z: number) => boolean): SignPlan {
  const faces: Face[] = [], posts: { x: number; z: number }[] = [];
  /** A post beside the road, stepped outward and back until the spot is free. Null when there is no room. */
  const stand = (from: { x: number; z: number }, yaw: number, ahead: number, side: number): { x: number; z: number } | null => {
    for (const back of [0, 2, 4]) for (let out = 0; out <= 4; out += 0.5) {
      const p = beside(from, yaw, ahead - back, side + Math.sign(side) * out);
      if (!taken(p.x, p.z) && [...posts, ...at.masts, ...at.walks, ...at.stops].every((q) => Math.hypot(q.x - p.x, q.z - p.z) > S.gap)) { posts.push(p); return p; }
    }
    return null;
  };
  const face = (p: { x: number; z: number }, yaw: number, art: string, w: number, h: number, bottom: number = S.post): void => { faces.push({ ...p, yaw, y: bottom + h / 2, w, h, art }); };

  // Street names: over the road at a light, on the stop sign's post at a smaller corner. Blades have two sides.
  for (const m of at.masts) {
    const right = m.j.arms.find((a) => a.name && a.name !== m.arm.name && Math.abs(turnBetween(a.yaw, m.yaw - Math.PI / 2)) < J.armAngle);
    const name = right?.name ?? m.j.name.split(" / ").find((n) => n !== m.arm.name && n !== "unnamed");
    if (name) face(beside(m, m.yaw, -0.12, -1.15), m.yaw, `name:${shortName(name)}`, 1.9, 0.44, J.pole.armY + 0.1);
  }
  const top = J.sign.post + J.sign.size, done = new Map<RoadsJson["junctions"][number], number>();
  for (const s of at.stops) {
    const front = beside(s, s.yaw, -0.065, 0);
    face(front, s.yaw, "stop", J.sign.size, J.sign.size, J.sign.post);
    if (s.allWay) face(front, s.yaw, "allway", 0.6, 0.2, J.sign.post - 0.24);
    const j = data.junctions.find((q) => q.control !== "signal" && Math.hypot(q.x - s.x, q.z - s.z) < q.radius + 12), own = j?.arms.find((a) => Math.abs(turnBetween(a.yaw, s.yaw)) < 0.01);
    if (!j || (done.get(j) ?? 0) > 1) continue; // two corners are enough
    done.set(j, (done.get(j) ?? 0) + 1);
    const other = j.name.split(" / ").find((n) => n !== own?.name && n !== "unnamed");
    [[own?.name, 1, 0.02], [other, 0, 0.28]].forEach(([name, across, up]) => { // the blade runs along its own street
      if (name) for (const turn of [0, Math.PI]) { const yaw = s.yaw + turn + Number(across) * Math.PI / 2; face(beside(s, yaw, -0.02, 0), yaw, `name:${shortName(String(name))}`, 1.05, 0.24, top + Number(up)); }
    });
  }

  // One-way streets: which way they go where they start, and do not enter where they end.
  for (const r of roads) {
    if (!r.name || !r.lanes || (r.lanes[0] && r.lanes[1])) continue;
    const pts = r.lanes[0] ? r.points : [...r.points].reverse(), a = pts[0]!, b = pts[1]!, y = pts[pts.length - 2]!, z = pts[pts.length - 1]!;
    const near = (p: readonly [number, number]) => data.junctions.find((j) => Math.hypot(j.x - p[0], j.z - p[1]) < j.radius);
    const start = near(a), end = near(z), f = Math.atan2(b[0] - a[0], b[1] - a[1]), g = Math.atan2(z[0] - y[0], z[1] - y[1]);
    // The street carries on both sides of a corner; only one that begins or runs on past it gets the arrow.
    if (start) {
      const p = stand({ x: a[0], z: a[1] }, f, 9, r.width / 2 + S.curb);
      if (p) for (const turn of [1, -1]) face(beside(p, f + turn * Math.PI / 2, -0.04, 0), f + turn * Math.PI / 2, turn > 0 ? "oneway-left" : "oneway-right", 0.92, 0.32);
    }
    const arm = end?.arms.find((q) => Math.abs(turnBetween(q.yaw, g)) < J.armAngle);
    if (end && arm?.oneway) {
      const p = stand(end, g, -arm.line, -(arm.half + S.curb));
      if (p) face(beside(p, g + Math.PI, -0.04, 0), g + Math.PI, "noentry", 0.76, 0.76);
    }
  }

  // Speed limits, only where one is known to be posted.
  const net = buildRoadNet(roads.filter((r) => r.points.length > 1)), limits: { x: number; z: number; key: string }[] = [];
  for (const l of net.lines as (NamedRoad & (typeof net.lines)[number])[]) {
    if (!l.posted || !l.mph || !l.name || l.length < S.minLength) continue;
    let k = 1;
    while (k < l.at.length - 1 && l.at[k]! < l.length / 2) k++;
    const [ax, az] = l.points[k - 1]!, [bx, bz] = l.points[k]!, mid = { x: (ax + bx) / 2, z: (az + bz) / 2 };
    for (const dir of [1, -1] as const) {
      const yaw = Math.atan2((bx - ax) * dir, (bz - az) * dir), key = `${l.name} ${l.mph} ${Math.round(((yaw + 7) % (2 * Math.PI)) / Math.PI)}`;
      if (!lanesFor(l, dir) || limits.some((q) => q.key === key && Math.hypot(q.x - mid.x, q.z - mid.z) < S.every)) continue;
      const p = stand(mid, yaw, 0, l.width / 2 + S.curb);
      if (p) { limits.push({ ...mid, key }); face(beside(p, yaw, -0.04, 0), yaw, `limit:${l.mph}`, 0.61, 0.76); }
    }
  }

  // Turns that are not allowed.
  const seen = new Set<string>();
  for (const t of data.turns) {
    const r = roads.find((q) => q.id === t.from), first = r?.points[0], last = r?.points[r.points.length - 1];
    if (!r || !first || !last || seen.has(`${t.from} ${t.kind}`)) continue;
    const forward = Math.hypot(last[0] - t.x, last[1] - t.z) < 2;
    if (!forward && Math.hypot(first[0] - t.x, first[1] - t.z) > 2) continue;
    seen.add(`${t.from} ${t.kind}`);
    const q = r.points[forward ? r.points.length - 2 : 1]!, yaw = Math.atan2(t.x - q[0], t.z - q[1]);
    const p = stand(t, yaw, -S.back, r.width / 2 + S.curb);
    if (p) face(beside(p, yaw, -0.04, 0), yaw, t.kind, 0.61, 0.61);
  }

  /** The road a point is on or beside. right: it lies to the right of someone heading yaw. */
  const roadAt = (x: number, z: number, reach: number): { l: Road; yaw: number; x: number; z: number; right: boolean } | null => {
    let best: ReturnType<typeof roadAt> = null, bestD = reach;
    for (const l of roads) for (let i = 1; i < l.points.length; i++) {
      const [ax, az] = l.points[i - 1]!, [bx, bz] = l.points[i]!, dx = bx - ax, dz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const px = ax + dx * k, pz = az + dz * k, d = Math.hypot(px - x, pz - z);
      if (l.name && d < bestD) { bestD = d; best = { l, yaw: Math.atan2(dx, dz), x: px, z: pz, right: (x - px) * dz - (z - pz) * dx >= 0 }; }
    }
    return best;
  };
  const warned: [number, number][] = [];
  for (const [x, z] of data.crossings) {
    if (data.junctions.some((j) => j.control !== "none" && Math.hypot(j.x - x, j.z - z) < S.crossFromLight) || warned.some((w) => Math.hypot(w[0] - x, w[1] - z) < 15)) continue;
    const r = roadAt(x, z, 3);
    if (!r || r.l.width < S.crossWidth) continue;
    warned.push([x, z]);
    for (const dir of [1, -1] as const) if (lanesFor(r.l, dir)) {
      const yaw = r.yaw + (dir > 0 ? 0 : Math.PI), p = stand(r, yaw, -3, r.l.width / 2 + S.curb);
      if (p) face(beside(p, yaw, -0.04, 0), yaw, "crosswalk", 0.86, 0.86);
    }
  }
  for (const [x, z] of data.buses) {
    const r = roadAt(x, z, S.busReach);
    if (!r) continue;
    const yaw = r.yaw + (r.right ? 0 : Math.PI), p = stand(r, yaw, 0, r.l.width / 2 + S.curb);
    if (p) for (const turn of [0, Math.PI]) face(beside(p, yaw + turn, -0.04, 0), yaw + turn, "bus", 0.46, 0.7);
  }
  return { faces, posts };
}
