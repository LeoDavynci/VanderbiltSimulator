// OSM, city and state road data -> public/world/roads.json. Run: npm run build:roads (after data:roads and build:paths)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { toLocal } from "../../shared/coords";
import { JUNCTION_FIXES, ONE_SIGNAL, WAY_FIXES, type JunctionFix } from "../../shared/roadControls";
import type { Arm, Control, Junction, RoadInfo, RoadsJson, TurnRule } from "../../shared/roads";
import { CONFIG } from "../../src/core/config";
import { measuredWidth, widthFor } from "./paths";

const B = CONFIG.roadBuild;
type P = [number, number];
type Tags = Record<string, string>;
interface LL { lat: number; lon: number }
export interface OsmEl { type: string; id: number; tags?: Tags; lat?: number; lon?: number; nodes?: number[]; geometry?: LL[]; members?: { type: string; ref: number; role: string; lat?: number; lon?: number }[] }
interface Feature { properties: Record<string, string | number | null>; geometry: { type: string; coordinates: unknown } | null }
export interface Geo { features: Feature[] }
interface Way { id: string; tags: Tags; pts: P[]; nodes: number[]; width: number; info: RoadInfo; service: boolean; oneway: 0 | 1 | -1 }
interface Out { way: Way; heading: number; inbound: boolean; outbound: boolean; from: P }

const RANK: Record<string, number> = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2, residential: 1, unclassified: 1, living_street: 1, service: 0 };
const rank = (w: Way): number => RANK[(w.tags.highway ?? "").replace("_link", "")] ?? 0;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const turn = (a: number, b: number): number => Math.abs(wrap(a - b));
const lineAngle = (a: number, b: number): number => Math.abs(wrap(2 * (a - b))) / 2;
const dist = (a: Readonly<P>, b: Readonly<P>): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = (v: number, n = 2): number => +v.toFixed(n);

/** Lanes each way from the tags, or from the width when they are not mapped. */
export function lanesOf(tags: Tags, width: number): Pick<RoadInfo, "lanes" | "center"> {
  const num = (k: string): number => parseInt(tags[k] ?? "", 10) || 0;
  const total = num("lanes") || Math.max(1, Math.round(width / CONFIG.paths.laneWidth));
  if (tags.oneway === "yes" || tags.oneway === "-1") return { lanes: tags.oneway === "-1" ? [0, total] : [total, 0] };
  if (total < 2) return { lanes: [1, 1] };
  let f = num("lanes:forward"), b = num("lanes:backward");
  const middle = num("lanes:both_ways") || (!f && !b && total > 2 && total % 2 ? 1 : 0);
  if (f && !b) b = Math.max(1, total - f - middle);
  else if (b && !f) f = Math.max(1, total - b - middle);
  else if (!f) f = b = Math.max(1, Math.floor((total - middle) / 2));
  return { lanes: [f, b], ...(middle ? { center: true as const } : {}) };
}

const leftLanes = (turns: string | undefined): number => (turns ?? "").split("|").filter((t) => /^(slight_)?left$/.test(t)).length;

function speedOf(tags: Tags): Pick<RoadInfo, "mph" | "posted"> {
  const v = parseInt(tags.maxspeed ?? "", 10);
  return v ? { mph: v, posted: true } : { mph: B.mph[(tags.highway ?? "").replace("_link", "")] ?? B.mph.residential! };
}

/** Points where the city or the map says there is a signal, each once. The map's node is kept where both have one, since it sits on the road. */
function signalPoints(osm: readonly OsmEl[], metro: Geo): { p: P; heads: P[]; source: string }[] {
  const local = (lat: number, lon: number): P => { const l = toLocal({ lat, lon }); return [l.x, l.z]; };
  const city = metro.features.filter((f) => f.geometry?.type === "Point").map((f) => { const [lon, lat] = f.geometry!.coordinates as P; return local(lat, lon); });
  const mapped = osm.filter((e) => e.type === "node" && e.tags?.highway === "traffic_signals").map((e) => local(e.lat!, e.lon!));
  const groups: P[][] = [];
  for (const p of mapped) { const g = groups.find((q) => q.some((r) => dist(r, p) < B.signalMerge)); if (g) g.push(p); else groups.push([p]); }
  for (const [a, b] of ONE_SIGNAL) { // far apart, but one light
    const at = (p: Readonly<P>): number => groups.findIndex((g) => g.some((q) => dist(q, p) < B.signalReach)), i = at(a), j = at(b);
    if (i >= 0 && j >= 0 && i !== j) { groups[i]!.push(...groups[j]!); groups.splice(j, 1); }
  }
  const out = groups.map((g) => ({ p: [g.reduce((s, q) => s + q[0], 0) / g.length, g.reduce((s, q) => s + q[1], 0) / g.length] as P, heads: g, source: "osm" }));
  for (const c of city) {
    const near = out.filter((o) => dist(o.p, c) < B.cityMatch).sort((a, b) => dist(a.p, c) - dist(b.p, c));
    const free = near.find((o) => o.source === "osm") ?? near[0];
    if (free) free.source = "city, osm"; else out.push({ p: c, heads: [c], source: "city" });
  }
  return out;
}

export function buildRoads(osm: readonly OsmEl[], metro: Geo, traffic: Geo, ids: ReadonlySet<string> | null = null, fixes: readonly JunctionFix[] = JUNCTION_FIXES): RoadsJson {
  const counts = traffic.features.flatMap((f) => {
    const cars = Number(f.properties.AADT) || 0, g = f.geometry;
    if (!cars || !g) return [];
    const lines = (g.type === "MultiLineString" ? g.coordinates : [g.coordinates]) as P[][];
    return lines.map((l) => ({ cars, pts: l.map(([lon, lat]): P => { const q = toLocal({ lat, lon }); return [q.x, q.z]; }) }));
  });
  const carsOn = (pts: readonly P[]): number | undefined => {
    const i = Math.max(1, Math.floor(pts.length / 2)), a = pts[i - 1]!, b = pts[i]!, m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    let best: number | undefined, bestD: number = B.countReach;
    for (const { cars, pts: q } of counts) for (let k = 1; k < q.length; k++) {
      const [ax, az] = q[k - 1]!, dx = q[k]![0] - ax, dz = q[k]![1] - az, l2 = dx * dx + dz * dz;
      if (!l2 || lineAngle(Math.atan2(dx, dz), yaw) > B.countAngle) continue;
      const t = Math.min(1, Math.max(0, ((m[0] - ax) * dx + (m[1] - az) * dz) / l2)), d = Math.hypot(ax + dx * t - m[0], az + dz * t - m[1]);
      if (d < bestD) { best = cars; bestD = d; }
    }
    return best;
  };
  const ways: Way[] = osm.filter((e) => e.type === "way" && e.tags?.highway && (e.geometry?.length ?? 0) > 1 && !(e.tags.tunnel && e.tags.tunnel !== "no") && (!ids || ids.has(`way/${e.id}`))).map((e) => {
    const id = `way/${e.id}`, tags = { ...e.tags!, ...WAY_FIXES[id] }, width = widthFor(tags), pts = e.geometry!.map((g): P => { const l = toLocal(g); return [l.x, l.z]; });
    const service = tags.highway === "service", cars = service ? undefined : carsOn(pts);
    return { id, tags, pts, nodes: e.nodes!, width: measuredWidth(e.id, tags), service, // lanes come from the tags, corners from the real width
      oneway: tags.oneway === "yes" ? 1 : tags.oneway === "-1" ? -1 : 0,
      info: { ...(tags.name ? { name: tags.name } : {}), ...lanesOf(tags, width), ...speedOf(tags), ...(cars ? { cars } : {}) } };
  });

  // The road graph: every node and the ways through it.
  const at = new Map<number, { p: P; on: { way: Way; i: number }[] }>();
  for (const way of ways) way.nodes.forEach((n, i) => { const v = at.get(n) ?? { p: way.pts[i]!, on: [] }; v.on.push({ way, i }); at.set(n, v); });
  const armsAt = (on: { way: Way; i: number }[], service: boolean): number => on.reduce((s, { way, i }) => s + (way.service && !service ? 0 : +(i > 0) + +(i < way.pts.length - 1)), 0);
  const all = [...at.entries()].map(([n, v]) => ({ n, ...v, streets: armsAt(v.on, false), any: armsAt(v.on, true) }));

  /** The roads leaving a group of nodes, seen a little way out so a bend at the mouth does not turn the arm. */
  const leaving = (group: ReadonlySet<number>, c: P, service: boolean): Out[] => {
    const out: Out[] = [];
    for (const n of group) for (const { way, i } of at.get(n)!.on) {
      if (way.service && !service) continue;
      for (const step of [1, -1] as const) {
        let k = i + step;
        if (k < 0 || k >= way.pts.length || group.has(way.nodes[k]!)) continue;
        let len = dist(way.pts[i]!, way.pts[k]!);
        while (len < B.armLook && !group.has(way.nodes[k]!) && k + step >= 0 && k + step < way.pts.length) { len += dist(way.pts[k]!, way.pts[k + step]!); k += step; }
        if (group.has(way.nodes[k]!)) continue; // the piece between two halves of the same junction
        if (group.size > 1 && dist(way.pts[k]!, c) < dist(way.pts[i]!, c)) continue; // runs back through the middle
        if (len < B.armMin && !at.get(way.nodes[k]!)!.on.some((o) => o.way !== way)) continue; // a stub, not a road
        const e = way.pts[k]!, s = way.pts[i]!, along = way.oneway * step;
        out.push({ way, heading: Math.atan2(e[0] - s[0], e[1] - s[1]), inbound: along <= 0, outbound: along >= 0, from: s });
      }
    }
    return out;
  };

  const make = (group: ReadonlySet<number>, c: P, service: boolean, control: Control | null, source: string): Junction | null => {
    const out = leaving(group, c, service).sort((a, b) => rank(b.way) - rank(a.way) || b.way.width - a.way.width);
    const legs: Out[][] = []; // the two halves of a divided road leave as one leg
    for (const o of out) { const g = legs.find((l) => turn(l[0]!.heading, o.heading) < B.legAngle); if (g) g.push(o); else legs.push([o]); }
    if (legs.length < (control === "signal" ? 2 : 3)) return null;
    const half = (l: Out[]): number => l.reduce((s, o) => s + o.way.width, 0) / 2;
    const main = legs[0]!, axis = main[0]!.heading;
    const opposite = (l: Out[]): Out[] | undefined => legs.find((m) => m !== l && turn(m[0]!.heading, l[0]!.heading + Math.PI) < B.legAngle);
    const ranks = legs.map((l) => Math.max(...l.map((o) => rank(o.way)))), top = Math.max(...ranks);
    const arms: Arm[] = [];
    legs.forEach((l, i) => {
      if (!l.some((o) => o.inbound)) return;
      const heading = l[0]!.heading, inn = l.filter((o) => o.inbound), way = inn[0]!.way;
      // Back to clear the widest road it meets, plus the crosswalk.
      const cross = legs.filter((m) => m !== l && lineAngle(m[0]!.heading, heading) > B.legAngle).map((m) => half(m) / Math.sin(lineAngle(m[0]!.heading, heading)));
      const spread = Math.max(0, ...l.map((o) => (o.from[0] - c[0]) * Math.sin(heading) + (o.from[1] - c[1]) * Math.cos(heading)));
      const line = Math.min(B.maxLine, spread + Math.max(B.minHalf, ...cross) + B.setback);
      const forward = way.nodes.indexOf([...group].find((n) => way.nodes.includes(n))!) > way.nodes.length / 2; // drives along the way's own direction to get here
      const dirTurns = way.oneway ? way.tags["turn:lanes"] : way.tags[forward ? "turn:lanes:forward" : "turn:lanes:backward"];
      const lanes = inn.reduce((s, o) => s + (o.way.oneway ? o.way.info.lanes[0] + o.way.info.lanes[1] : o.way.info.lanes[forward ? 0 : 1]), 0);
      const middleLane = +(!!way.info.center && !dirTurns); // the turn lane in the middle becomes the left lane at the corner
      const minor = ranks[i]! < top || (legs.length === 3 && !opposite(l) && ranks.every((r) => r === top));
      arms.push({ yaw: round(wrap(heading + Math.PI), 3), line: round(line), half: round(half(l)), lanes: Math.max(1, lanes) + middleLane, left: Math.min(leftLanes(dirTurns) + middleLane, Math.max(1, lanes) + middleLane),
        ...(l.some((o) => o.outbound) ? {} : { oneway: true as const }), ...(minor ? { stops: true as const } : {}), mph: way.info.mph, ...(way.info.name ? { name: way.info.name } : {}) });
    });
    const kind: Control = control ?? (arms.every((a) => a.stops) ? "allWay" : arms.some((a) => a.stops) ? "stop" : legs.length > 3 ? "allWay" : "none"); // equal streets that cross: all stop. A one-way street leaving: nobody does
    for (const a of arms) { if (kind === "allWay") a.stops = true; if (kind === "signal" || kind === "none") delete a.stops; }
    const names = [...new Set(legs.map((l) => l.find((o) => o.way.info.name)?.way.info.name).filter((n): n is string => !!n))];
    return { x: round(c[0]), z: round(c[1]), radius: Math.max(...arms.map((a) => a.line), 0), control: kind, axis: round(axis, 3), arms, name: names.join(" / ") || "unnamed", source };
  };
  const middle = (g: readonly { p: P }[]): P => [g.reduce((s, q) => s + q.p[0], 0) / g.length, g.reduce((s, q) => s + q.p[1], 0) / g.length];

  const junctions: Junction[] = [], used = new Set<number>();
  const add = (group: (typeof all), service: boolean, control: Control | null, source: string): void => {
    for (const g of group) used.add(g.n);
    const j = make(new Set(group.map((g) => g.n)), middle(group), service, control, source);
    if (j) junctions.push(j);
  };
  const signals = signalPoints(osm, metro);
  const reach = (s: { heads: P[] }, n: { p: P }): number => Math.min(...s.heads.map((h) => dist(h, n.p)));
  const mine = (s: { heads: P[] }, n: { p: P }): boolean => reach(s, n) < B.signalReach && signals.every((o) => o === s || reach(o, n) >= reach(s, n));
  for (const s of signals) {
    const near = all.filter((n) => mine(s, n)), streets = near.filter((n) => n.streets >= 3), any = near.filter((n) => n.any >= 3 && n.streets >= 2);
    const group = streets.length ? streets : any.length ? [any.sort((a, b) => dist(a.p, s.p) - dist(b.p, s.p))[0]!] : near.filter((n) => n.streets >= 2).sort((a, b) => dist(a.p, s.p) - dist(b.p, s.p)).slice(0, 1);
    if (group.length) add(group, !streets.length, "signal", s.source);
  }
  const rest = all.filter((n) => n.streets >= 3 && !used.has(n.n));
  while (rest.length) {
    const group = [rest.pop()!];
    for (let i = 0; i < rest.length;) if (group.some((g) => dist(g.p, rest[i]!.p) < B.merge)) { group.push(rest.splice(i, 1)[0]!); i = 0; } else i++;
    const c = middle(group), stop = osm.filter((e) => e.type === "node" && e.tags?.highway === "stop").find((e) => { const l = toLocal({ lat: e.lat!, lon: e.lon! }); return dist([l.x, l.z], c) < B.merge; });
    add(group, false, stop?.tags?.stop === "all" ? "allWay" : null, stop ? "osm, rule" : "rule");
  }
  for (const f of fixes) if (!applyFix(junctions, f) && !ids) throw new Error(`No junction at ${f.at.join(", ")} for the fix "${f.why}"`); // on the game's map a corner may be missing with its streets

  const turns = osm.filter((e) => e.type === "relation" && e.tags?.type === "restriction").flatMap((e): TurnRule[] => {
    const get = (role: string) => e.members?.find((m) => m.role === role), from = get("from"), to = get("to"), via = get("via");
    if (!from || !to || via?.type !== "node" || via.lat === undefined || !e.tags?.restriction) return [];
    const l = toLocal({ lat: via.lat, lon: via.lon! }), kind = e.tags.restriction;
    return [{ from: `way/${from.ref}`, to: `way/${to.ref}`, x: round(l.x), z: round(l.z), ...(kind.startsWith("only") ? { only: true as const } : {}), kind }];
  });
  junctions.sort((a, b) => a.x - b.x || a.z - b.z);
  const spots = (want: (t: Tags) => boolean): P[] => osm.filter((e) => e.type === "node" && e.tags && want(e.tags)).map((e): P => { const l = toLocal({ lat: e.lat!, lon: e.lon! }); return [round(l.x), round(l.z)]; });
  const crossings = spots((t) => t.highway === "crossing" && /marked|zebra|uncontrolled/.test(t.crossing ?? "") && t.crossing !== "unmarked" && t["crossing:markings"] !== "no");
  return { ways: Object.fromEntries(ways.filter((w) => !w.service || w.oneway || w.info.name || w.info.posted).map((w) => [w.id, w.info])), junctions: junctions.filter((j) => j.arms.length > 1), turns, crossings, unpainted: spots((t) => t.highway === "crossing" && (t.crossing === "unmarked" || t["crossing:markings"] === "no")), buses: spots((t) => t.highway === "bus_stop") };
}

function applyFix(list: Junction[], f: JunctionFix): boolean {
  const j = list.reduce<Junction | null>((best, q) => (!best || dist([q.x, q.z], f.at) < dist([best.x, best.z], f.at) ? q : best), null);
  if (!j || dist([j.x, j.z], f.at) > B.merge) return false;
  j.source = "aerial";
  j.control = f.control;
  for (const a of j.arms) {
    delete a.stops;
    if (f.control === "allWay" || (f.control === "stop" && f.stops!.some((deg) => turn(a.yaw, deg * Math.PI / 180) < B.legAngle))) a.stops = true;
  }
  return true;
}

const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
export const loadSources = (): [OsmEl[], Geo, Geo] => [read<{ elements: OsmEl[] }>("data/roads/osm.json").elements, read<Geo>("data/roads/metro-signals.json"), read<Geo>("data/roads/tdot-traffic.json")];

if (process.argv[1]?.endsWith("build/roads.ts")) {
  if (!existsSync("data/roads/osm.json")) throw new Error("No road data yet, run npm run data:roads");
  const ids = new Set(read<{ id: string }[]>("public/world/paths.json").map((p) => p.id));
  const roads = buildRoads(...loadSources(), ids);
  writeFileSync("public/world/roads.json", JSON.stringify(roads));
  const tally: Record<string, number> = {};
  for (const j of roads.junctions) tally[j.control] = (tally[j.control] ?? 0) + 1;
  console.log(`${Object.keys(roads.ways).length} ways, ${roads.junctions.length} junctions`, tally, `${roads.turns.length} turn rules`);
}
