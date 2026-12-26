// Real street furniture and free-standing fences -> public/world/props.json. Run after build:paths and build:walks: npm run build:props
// Needs data/osm/props.json (npm run data:props) and, copied by hand, data/gis/bike-racks.geojson and bike-repair.geojson: the layers behind
// Vanderbilt's public "Bike Racks and Other Bicycle Amenities" map.
import { readFileSync, writeFileSync } from "node:fs";
import { toLocal } from "../../shared/coords";
import { inPlayZone } from "../../shared/playZone";
import type { PropKind, SiteFence, SiteProp, SiteProps } from "../../src/world/sitePropsData";
import type { Pt } from "../../src/world/pathsGeometry";
import type { Walks } from "../../src/world/walkShapes";
import { along, rackHoops } from "../../src/world/siteProps";
import { worldSite } from "./settle";
import { thin } from "./thin";

const P = {
  move: 3.5, // farthest a thing is moved out of a wall, walk or road, m. Farther off it is left out: racks inside garages, mostly.
  step: 0.25, edge: 0.35, // clear distance to walks and roads, m
  hoopsMax: 12, bikesPerHoop: 2,
  pairGap: 3, // a bin is drawn as trash beside recycling, so two mapped this close are one, m
  gate: 9, // a fence opens where a walk or road crosses it, m. A longer stretch only runs along the walk.
};
/** Mapped fences to leave out. */
const SKIP = new Set([
  237603074, // Edgar Rand tennis courts: drawn by shared/fitTennis.ts
  1070398070, // round the Commons building site, on top of the walk. The 2026 aerial shows only temporary fencing there.
]);
/** Lawn chairs seen on the 2026 aerial, in the big courtyard west of Kirkland: 0 white, 1 red. */
const CHAIRS: readonly (readonly [x: number, z: number, color: number])[] = [
  [-76.7, 54.4, 1], [-77.4, 50.5, 1], [-78.5, 48.4, 0], [-81.8, 47.8, 0], [-79.1, 46, 1], [-75.8, 48.4, 0], [-69.8, 52.7, 1], [-70, 55.4, 1],
];

interface El { type: string; id: number; lat?: number; lon?: number; geometry?: { lat: number; lon: number }[]; tags?: Record<string, string> }
interface Point { geometry: { coordinates: [number, number] }; properties: { CAPACITY?: string | null } }
const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const at = ({ lat, lon }: { lat: number; lon: number }): Pt => { const { x, z } = toLocal({ lat, lon }); return [x, z]; };
const { buildings, paths, use } = worldSite(), walks = read<Walks>("public/world/walks.json");

type Edge = readonly [a: Pt, b: Pt];
const edges = (points: readonly Pt[], closed: boolean): Edge[] => points.slice(closed ? 0 : 1).map((p, i): Edge => closed ? [p, points[(i + 1) % points.length]!] : [points[i]!, p]);
const roads = paths.filter((p) => p.kind === "road" && !p.area).flatMap((p) => edges(p.points, false));
const sides = [...walks.shapes.flatMap((s) => s.flatMap((r) => edges(r, true))), ...paths.filter((p) => p.kind === "sidewalk" && !p.area).flatMap((p) => edges(p.points, false)), ...buildings.flatMap((b) => edges(b.footprint, true))];
/** The nearest point of the edges, and the bearing of that edge. */
function nearest(x: number, z: number, list: readonly Edge[]): { x: number; z: number; along: number } {
  let best = Infinity, out = { x, z: z + 1, along: 0 };
  for (const [[ax, az], [bx, bz]] of list) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (l2 < 0.25) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; out = { x: px, z: pz, along: Math.atan2(dx, dz) }; }
  }
  return out;
}

const props: SiteProp[] = [], left = new Map<string, number>();
// Require open grass (not road, sidewalk, plaza, concrete, building, wall or water) for the spot and its clearance.
const open = (x: number, z: number): boolean => use(x, z, P.edge) === null && use(x, z) === null;
function put(kind: PropKind, [x, z]: Pt, face: "road" | "edge" | number, n?: number): void {
  if (!inPlayZone(x, z)) return;
  if (kind === "bin" && props.some((q) => q.kind === "bin" && Math.hypot(q.x - x, q.z - z) < P.pairGap)) return;
  for (let d = 0; d <= P.move; d += P.step) for (let i = 0; i < (d ? 16 : 1); i++) {
    const px = x + Math.cos(i * Math.PI / 8) * d, pz = z + Math.sin(i * Math.PI / 8) * d;
    if (!open(px, pz) || props.some((q) => q.kind === kind && Math.hypot(q.x - px, q.z - pz) < 0.8)) continue;
    const near = typeof face === "number" ? null : nearest(px, pz, face === "road" ? roads : sides);
    // A rack's row runs along the walk or wall. Its own x is its row, so it looks across it.
    const baseYaw = near ? (kind === "rack" ? near.along + Math.PI / 2 : Math.atan2(near.x - px, near.z - pz)) : face as number;
    const yaws = kind === "rack" ? [baseYaw, baseYaw + Math.PI / 2] : [baseYaw];
    for (const yaw of yaws) {
      const cand: SiteProp = { kind, x: +px.toFixed(2), z: +pz.toFixed(2), yaw: +yaw.toFixed(3), ...(n !== undefined && { n }) };
      if (kind === "rack" && !rackHoops(cand).every((h) => open(h.x, h.z))) continue;
      props.push(cand);
      return;
    }
  }
  left.set(kind, (left.get(kind) ?? 0) + 1);
}

for (const { geometry: g, properties } of read<{ features: Point[] }>("data/gis/bike-racks.geojson").features)
  put("rack", at({ lon: g.coordinates[0], lat: g.coordinates[1] }), "edge", Math.max(1, Math.min(P.hoopsMax, Math.round(Number(properties.CAPACITY ?? 8) / P.bikesPerHoop) || 4)));
for (const { geometry: g } of read<{ features: Point[] }>("data/gis/bike-repair.geojson").features) put("repair", at({ lon: g.coordinates[0], lat: g.coordinates[1] }), "edge");

/** The parts of a fence between the walks and roads that cross it. Fences never run on roads. */
function openings(points: readonly Pt[]): (readonly Pt[])[] {
  const line = along(points, P.step), onRoad = line.map(({ x, z }) => use(x, z) === "road");
  const blocked = line.map(({ x, z }) => ["path", "road"].includes(use(x, z) ?? ""));
  for (let i = 0, j = 0; i < line.length; i = j + 1) {
    for (j = i; blocked[j];) j++;
    if ((j - i) * P.step > P.gate) for (let k = i; k < j; k++) if (!onRoad[k]) blocked[k] = false;
  }
  const parts: Pt[][] = [[]];
  line.forEach(({ x, z }, i) => { if (blocked[i]) parts.push([]); else parts.at(-1)!.push([+x.toFixed(2), +z.toFixed(2)]); });
  return parts.filter((p) => p.length * P.step > 1).map((p) => thin(p, 0.03));
}

const fences: SiteFence[] = [];
for (const e of read<{ elements: El[] }>("data/osm/props.json").elements) {
  const t = e.tags ?? {};
  if (e.type === "node" && e.lat !== undefined && e.lon !== undefined) {
    const p = at({ lat: e.lat, lon: e.lon });
    if (t.amenity === "waste_basket" || t.amenity === "recycling") put("bin", p, "edge");
    else if (t.leisure === "picnic_table") put("table", p, "edge");
    else if (t.emergency === "fire_hydrant") put("hydrant", p, "road");
    else if (t.emergency === "phone") put("phone", p, "edge");
    else if (t.highway === "bus_stop") put("stop", p, "road");
    else if (t.power === "pole") put("pole", p, "road");
    else if (t.man_made === "flagpole") put("flagpole", p, "edge");
  } else if (e.geometry && !SKIP.has(e.id)) {
    const kind: SiteFence["kind"] | null = t.barrier === "fence" ? (t.fence_type === "chain_link" || t.leisure ? "chain" : "iron") : t.barrier === "wall" || t.barrier === "retaining_wall" ? "stone" : t.barrier === "hedge" ? "hedge" : null;
    const points = e.geometry.map(at).map(([x, z]): Pt => [+x.toFixed(2), +z.toFixed(2)]);
    if (kind && points.some(([x, z]) => inPlayZone(x, z))) fences.push(...openings(points).map((part) => ({ kind, points: part })));
  }
}
const middle = CHAIRS.reduce((m, [x, z]) => [m[0]! + x / CHAIRS.length, m[1]! + z / CHAIRS.length], [0, 0]);
for (const [x, z, color] of CHAIRS) put("chair", [x, z], Math.atan2(middle[0]! - x, middle[1]! - z), color);

writeFileSync("public/world/props.json", JSON.stringify({ props, fences } satisfies SiteProps));
const count = new Map<string, number>();
for (const p of props) count.set(p.kind, (count.get(p.kind) ?? 0) + 1);
console.log("placed", Object.fromEntries(count), "no open spot near", Object.fromEntries(left), "fences", fences.map((f) => f.kind).join(" "));
