import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { onCommonsPaving } from "../../src/props/commonsClear";
import { distToLine, inPoly, type Pt } from "../../src/props/crowdScenes";
import { frameAt, goodWeather, nearestVenue, onGameLawn, pickSides, randomVenue, SIDE_KINDS, toLocal, toWorld, VENUES, VOLLEY_RINGS, type Spot } from "../../src/props/lawnVenues";
import { ringOf } from "../../src/sim/frisbeeCatch";
import { inTreeClearing, plantedTrees } from "../../src/props/treeClearings";

const G = CONFIG.lawnGames, V = G.volley;
const load = <T>(f: string): T => JSON.parse(readFileSync(`public/world/${f}`, "utf8")) as T;
const paths = load<{ kind: string; width: number; area?: boolean; points: Pt[] }[]>("paths.json").filter((p) => p.kind !== "lawn");
const buildings = load<{ name?: string; footprint: Pt[] }[]>("buildings.json");
const trees = [...load<{ trees: { x: number; z: number; crownRadius: number }[] }>("trees.json").trees.filter((t) => !inTreeClearing(t.x, t.z)), ...plantedTrees()];

/** What is in the way of a w by l meter patch of grass, by looking at points a meter apart. */
function inTheWay(spot: Spot, w: number, l: number): string[] {
  const f = frameAt(spot), out = new Set<string>(), near = 40;
  const close = (p: readonly Pt[]): boolean => p.some(([x, z]) => Math.hypot(x - f.x, z - f.z) < near + 120);
  const ways = paths.filter((p) => close(p.points)), walls = buildings.filter((b) => close(b.footprint)), trunks = trees.filter((t) => Math.hypot(t.x - f.x, t.z - f.z) < near);
  for (let u = -w / 2; u <= w / 2; u++) for (let v = -l / 2; v <= l / 2; v++) {
    const { x, z } = toWorld(f, u, v);
    for (const p of ways) if (p.area ? inPoly(x, z, p.points) : distToLine(x, z, p.points) < p.width / 2) out.add(p.kind);
    if (onCommonsPaving(x, z)) out.add("Commons paving");
    for (const b of walls) if (inPoly(x, z, b.footprint)) out.add(b.name ?? "a building");
    for (const t of trunks) if (Math.hypot(t.x - x, t.z - z) < Math.max(0.8, t.crownRadius * 0.9)) out.add("a tree");
  }
  return [...out];
}

describe("the lawns", () => {
  it("cover the ones people play on", () => {
    for (const name of ["Alumni Lawn", "Wilson Lawn", "Wyatt Lawn", "Hank Ingram Lawn"]) expect(VENUES.map((v) => v.name)).toContain(name);
  });
  it("sit in front of the buildings they are named for", () => {
    const from = (venue: string, building: string): number => {
      const v = VENUES.find((q) => q.name === venue)!, b = buildings.find((q) => q.name === building)!;
      return distToLine(v.court[0], v.court[1], b.footprint, true);
    };
    expect(from("Wilson Lawn", "Wilson Hall")).toBeLessThan(45);
    expect(from("Alumni Lawn", "Alumni Hall")).toBeLessThan(60);
    expect(from("Wyatt Lawn", "Wyatt Center")).toBeLessThan(45);
    expect(from("Hank Ingram Lawn", "Hank Ingram House")).toBeLessThan(50);
  });
  it.each(VENUES.map((v) => [v.name, v] as const))("%s has open grass for the court and the other games", (_, v) => {
    expect(inTheWay(v.court, V.width + 4, V.length + 4)).toEqual([]);
    if (v.football) expect(inTheWay(v.football, 4, G.football.radius * 2 + 2)).toEqual([]);
  });
});

describe("the sport rings", () => {
  const { volleyball, frisbee, spikeball } = CONFIG.sportSpots, F = CONFIG.frisbeeCatch;
  const spots: [string, { x: number; z: number; ring: { radius: number } }, number][] = [["volleyball", volleyball, V.length + 4], ...spikeball.spots.map((s, i): [string, { x: number; z: number; ring: { radius: number } }, number] => [`spikeball ${i + 1}`, { ...s, ring: spikeball.ring }, 11]), ...F.lawns.map((l): [string, { x: number; z: number; ring: { radius: number } }, number] => [`frisbee, ${l.name}`, { ...ringOf(l), ...frisbee }, 5])];
  it.each(F.lawns.map((l) => [l.name, l] as const))("%s has open grass for the whole circle, clear of the other games", (_, l) => {
    expect(inTheWay([l.x, l.z, 0], 13, 13)).toEqual([]); expect(inTheWay([l.x, l.z, 45], 13, 13)).toEqual([]);
    for (const v of VENUES) for (const k of ["court", ...SIDE_KINDS] as const) { const s = v[k]; if (s) expect(Math.hypot(s[0] - l.x, s[1] - l.z)).toBeGreaterThan(G.clear[k] + 5); }
    for (const o of F.lawns) if (o !== l) expect(Math.hypot(o.x - l.x, o.z - l.z)).toBeGreaterThan(F.leaveM * 2);
  });
  it("are in Centennial Park too", () => { expect(F.lawns.filter((l) => l.x < -800).length).toBeGreaterThan(2); });
  it.each(spots)("%s has open grass, clear of the other games", (_, s, size) => {
    expect(inTheWay([s.x, s.z, 0], size, size)).toEqual([]);
    const taken = [
      ...VENUES.flatMap((v) => [["court", v.court] as const, ...SIDE_KINDS.flatMap((k) => (v[k] ? [[k, v[k]] as const] : []))]).map(([k, at]) => ({ x: at[0], z: at[1], r: G.clear[k] })),
      ...CONFIG.discGolf.venues.map((d) => ({ x: d.x, z: d.z, r: CONFIG.discGolf.ringR })),
      ...spots.filter((q) => q[1] !== s).map((q) => ({ x: q[1].x, z: q[1].z, r: 10 })),
    ];
    for (const t of taken) expect(Math.hypot(t.x - s.x, t.z - s.z)).toBeGreaterThan(t.r + s.ring.radius);
  });
  it("has a volleyball ring on every lawn with disc golf", () => {
    expect(VOLLEY_RINGS.map((r) => r.venue.name).sort()).toEqual(CONFIG.discGolf.venues.map((d) => d.lawn).sort());
    expect(VOLLEY_RINGS[0]!.x).toBeCloseTo(volleyball.x); expect(VOLLEY_RINGS[0]!.z).toBeCloseTo(volleyball.z);
  });
  it.each(VOLLEY_RINGS.map((r) => [r.venue.name, r] as const))("%s: the ring and its court are on open grass, clear of the tee and the other games", (_, { x, z, venue }) => {
    const f = frameAt(venue.court), at = toLocal(f, x, z), { radius } = volleyball.ring;
    expect(inTheWay(venue.court, V.width + 4, V.length + 4)).toEqual([]);
    expect(inTheWay([x, z, venue.court[2]], radius * 2, radius * 2)).toEqual([]);
    expect(at.u).toBeCloseTo(0); expect(at.v).toBeCloseTo(-(V.length / 2 + G.ringBack));
    const taken: (readonly [string, number, number, number])[] = [
      ...[...F.lawns.map((l) => ({ ...ringOf(l), ...frisbee })), ...spikeball.spots.map((p) => ({ ...p, ring: spikeball.ring }))].map((s) => ["ring", s.x, s.z, s.ring.radius] as const),
      ...CONFIG.discGolf.venues.map((d) => ["tee", d.x, d.z, CONFIG.discGolf.halo.radius] as const),
      ...VENUES.flatMap((v) => SIDE_KINDS.flatMap((k) => { const s = v[k]; return s ? [[`${v.name} ${k}`, s[0], s[1], G.clear[k]] as const] : []; })),
    ];
    for (const [name, tx, tz, r] of taken) {
      const p = toLocal(f, tx, tz);
      expect(Math.hypot(Math.max(0, Math.abs(p.u) - V.width / 2), Math.max(0, Math.abs(p.v) - V.length / 2)), name).toBeGreaterThan(r);
      if (name === "tee") expect(Math.hypot(tx - x, tz - z)).toBeGreaterThan(r + radius);
    }
  });
});

describe("picking", () => {
  it("never crowds a lawn: one of each other game, no more beside the court than fit, one to any other lawn", () => {
    for (const venue of VENUES) for (let seed = 1; seed <= 12; seed++) {
      const picks = pickSides(venue, mulberry32(seed)), count = new Map<string, number>();
      expect(picks.map((p) => p.kind).sort()).toEqual([...SIDE_KINDS].sort());
      for (const p of picks) count.set(p.venue, (count.get(p.venue) ?? 0) + 1);
      for (const [name, n] of count) expect(n).toBeLessThanOrEqual(name === venue.name ? venue.sides : 1);
      const spots = [venue.court, ...picks.map((p) => p.spot)];
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(13)));
    }
  });
  it("starts one by itself in reach but not on top of the player, and by key on the closest lawn", () => {
    for (let i = 0; i < 40; i++) {
      const v = randomVenue(-98, -72, mulberry32(i))!, d = Math.hypot(v.court[0] + 98, v.court[1] + 72);
      expect(d).toBeGreaterThanOrEqual(G.spawnM[0]); expect(d).toBeLessThanOrEqual(G.spawnM[1]);
    }
    expect(randomVenue(5000, 5000, () => 0.5)).toBeNull();
    expect(nearestVenue(140, 60).name).toBe("Wilson Lawn");
    expect(nearestVenue(545, -831).name).toBe("Hank Ingram Lawn");
  });
  it("moves to another lawn each time", () => {
    // By Alumni Lawn only Wilson and Library are in reach; by the Commons there are four.
    for (const [x, z, least] of [[-98, -72, 2], [420, -780, 3]] as const) {
      const seen = new Set<string>();
      for (let i = 0; i < 60; i++) {
        const v = randomVenue(x, z, mulberry32(i))!;
        seen.add(v.name);
        expect(randomVenue(x, z, mulberry32(i), null, v.name)!.name).not.toBe(v.name);
      }
      expect(seen.size).toBeGreaterThanOrEqual(least);
    }
  });
  it("leaves the lawn to disc golf while a round is on", () => {
    const busy = CONFIG.discGolf.venues[0]!.lawn;
    expect(VENUES.map((v) => v.name)).toContain(busy);
    expect(nearestVenue(-98, -72).name).toBe(busy);
    expect(nearestVenue(-98, -72, busy).name).not.toBe(busy);
    for (let i = 0; i < 40; i++) {
      expect(randomVenue(-98, -20, mulberry32(i), busy)?.name).not.toBe(busy);
      for (const v of VENUES) if (v.name !== busy) for (const p of pickSides(v, mulberry32(i), busy)) expect(p.venue).not.toBe(busy);
    }
  });
  it("keeps the court and the games off the disc golf tee", () => {
    const { halo } = CONFIG.discGolf, tee = CONFIG.discGolf.venues[0]!, v = VENUES.find((q) => q.name === tee.lawn)!, at = toLocal(frameAt(v.court), tee.x, tee.z);
    const off = Math.max(Math.abs(at.u) - V.width / 2, Math.abs(at.v) - V.length / 2);
    expect(off).toBeGreaterThan(halo.radius);
    for (const k of SIDE_KINDS) { const s = v[k]!; expect(Math.hypot(s[0] - tee.x, s[1] - tee.z)).toBeGreaterThan(G.clear[k]); }
  });
  it("only plays in good weather", () => {
    const dry = { rain: 0, snow: 0, cover: 0 };
    expect(goodWeather({ kind: "clear", ...dry })).toBe(true); expect(goodWeather({ kind: "cloudy", ...dry })).toBe(true);
    for (const kind of ["rain", "fog", "snow"]) expect(goodWeather({ kind, ...dry })).toBe(false);
    expect(goodWeather({ kind: "clear", rain: 0, snow: 0, cover: 0.6 })).toBe(false); // snow still on the grass
    expect(goodWeather({ kind: "clear", rain: 0.7, snow: 0, cover: 0 })).toBe(false); // the rain has not let up yet
  });
  it("turns court meters into world meters and back, and keeps picnics off", () => {
    const f = frameAt([10, -20, 75]), p = toWorld(f, 3, -5), q = toLocal(f, p.x, p.z);
    expect(q.u).toBeCloseTo(3); expect(q.v).toBeCloseTo(-5);
    expect(onGameLawn(-98, -72)).toBe(true); expect(onGameLawn(-98, -120)).toBe(false);
    for (const s of CONFIG.sportSpots.spikeball.spots) expect(onGameLawn(s.x, s.z)).toBe(true);
  });
});
