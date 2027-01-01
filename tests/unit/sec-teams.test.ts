import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SEC_ROSTERS } from "../../shared/secRosters";
import { gameRoster, SEC_TEAMS, teamOf } from "../../shared/secTeams";
import { CONFIG } from "../../src/core/config";
import type { RGB, TeamId, Uniform } from "../../src/sim/footballTypes";

const EXPECTED_IDS: readonly TeamId[] = [
  "alabama",
  "arkansas",
  "auburn",
  "florida",
  "georgia",
  "kentucky",
  "lsu",
  "mississippi-state",
  "missouri",
  "oklahoma",
  "ole-miss",
  "south-carolina",
  "tennessee",
  "texas",
  "texas-am",
  "vanderbilt",
];

const MAX_LOGO_BYTES = 30 * 1024;
const MAX_TOTAL_LOGO_BYTES = 300 * 1024;
const MAX_LOGO_DIM = 256;

const rgbDist = (a: RGB, b: RGB): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const luminance = (c: RGB): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

const uniformColors = (u: Uniform): readonly RGB[] => [
  u.helmet,
  u.jersey,
  u.pants,
  u.trim,
  u.digits,
];

function checkRgb(c: RGB, label: string): void {
  expect(c.length, label).toBe(3);
  for (const ch of c) {
    expect(Number.isFinite(ch), label).toBe(true);
    expect(ch, label).toBeGreaterThanOrEqual(0);
    expect(ch, label).toBeLessThanOrEqual(1);
  }
}

describe("SEC_TEAMS", () => {
  it("contains all 16 SEC teams with unique ids and short codes", () => {
    expect(SEC_TEAMS).toHaveLength(16);
    const ids = SEC_TEAMS.map((t) => t.id);
    const shorts = SEC_TEAMS.map((t) => t.short);
    expect(new Set(ids).size).toBe(16);
    expect(new Set(shorts).size).toBe(16);
    expect([...ids].sort()).toEqual([...EXPECTED_IDS].sort());
    for (const t of SEC_TEAMS) {
      expect(t.short).toMatch(/^[A-Z]{1,4}$/);
      expect(t.name.length).toBeGreaterThan(2);
      expect(teamOf(t.id)).toBe(t);
    }
  });

  it("keeps every uniform color in [0, 1]", () => {
    for (const t of SEC_TEAMS) {
      for (const c of uniformColors(t.home)) checkRgb(c, `${t.id}.home`);
      for (const c of uniformColors(t.away)) checkRgb(c, `${t.id}.away`);
    }
  });

  it("ensures every home jersey differs clearly from every away jersey", () => {
    for (const home of SEC_TEAMS) {
      for (const away of SEC_TEAMS) {
        const dist = rgbDist(home.home.jersey, away.away.jersey);
        const lumDiff = Math.abs(luminance(home.home.jersey) - luminance(away.away.jersey));
        expect(dist, `${home.id} home vs ${away.id} away dist`).toBeGreaterThanOrEqual(0.45);
        expect(lumDiff, `${home.id} home vs ${away.id} away lum`).toBeGreaterThanOrEqual(0.25);
      }
    }
  });

  it("has valid, small, clean logo files for all 16 teams", () => {
    let totalBytes = 0;
    for (const t of SEC_TEAMS) {
      expect(t.logo).toMatch(/^\/football\/logos\/[a-z-]+\.(svg|png)$/);
      const filePath = resolve(process.cwd(), "public", t.logo.slice(1));
      expect(existsSync(filePath), filePath).toBe(true);
      const size = statSync(filePath).size;
      expect(size, `${t.id} logo bytes`).toBeGreaterThan(200);
      expect(size, `${t.id} logo bytes`).toBeLessThanOrEqual(MAX_LOGO_BYTES);
      totalBytes += size;

      if (filePath.endsWith(".svg")) {
        const svg = readFileSync(filePath, "utf8");
        expect(svg, `${t.id} script`).not.toMatch(/<script/i);
        expect(svg, `${t.id} handler`).not.toMatch(/\son[a-z]+\s*=/i);
        expect(svg, `${t.id} http link`).not.toMatch(/href=['"]?https?:/i);
        expect(svg, `${t.id} embedded image`).not.toMatch(/<image|data:image/i);
        expect(svg, `${t.id} foreignObject`).not.toMatch(/<foreignObject/i);
        const w = svg.match(/<svg[^>]*\bwidth="([\d.]+)"/);
        const h = svg.match(/<svg[^>]*\bheight="([\d.]+)"/);
        expect(w, `${t.id} svg width`).not.toBeNull();
        expect(h, `${t.id} svg height`).not.toBeNull();
        expect(Number(w?.[1])).toBeLessThanOrEqual(MAX_LOGO_DIM);
        expect(Number(h?.[1])).toBeLessThanOrEqual(MAX_LOGO_DIM);
        expect(svg, `${t.id} svg viewBox`).toMatch(/\bviewBox="/);
      } else {
        const buf = readFileSync(filePath);
        expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
        const w = buf.readUInt32BE(16);
        const h = buf.readUInt32BE(20);
        expect(w, `${t.id} png width`).toBeLessThanOrEqual(MAX_LOGO_DIM);
        expect(h, `${t.id} png height`).toBeLessThanOrEqual(MAX_LOGO_DIM);
      }
    }
    expect(totalBytes).toBeLessThan(MAX_TOTAL_LOGO_BYTES);
  });
});

interface StarterEntry {
  source: string;
  asOf: string;
  offense: (string | null)[];
  defense: (string | null)[];
  kicker: string | null;
}

describe("secStarters.json", () => {
  it("contains 16 teams with 11 offense, 11 defense, and 1 kicker each", () => {
    const raw = readFileSync(resolve(process.cwd(), "tools/fetch/secStarters.json"), "utf8");
    const data = JSON.parse(raw) as Record<string, StarterEntry>;
    expect(Object.keys(data).sort()).toEqual([...EXPECTED_IDS].sort());
    for (const id of EXPECTED_IDS) {
      const entry = data[id];
      expect(entry, id).toBeDefined();
      if (!entry) continue;
      expect(entry.source).toMatch(/^https:\/\//);
      expect(entry.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.offense).toHaveLength(11);
      expect(entry.defense).toHaveLength(11);
      const nonNull = [...entry.offense, ...entry.defense, entry.kicker].filter(
        (n): n is string => n !== null,
      );
      expect(nonNull.length).toBe(23);
      expect(new Set(nonNull).size, `${id} unique starters`).toBe(23);
    }
  });
});

describe("the standings", () => {
  const mean = (id: TeamId): number => { const all = [...gameRoster(id).offense, ...gameRoster(id).defense].flatMap((p) => Object.values(p.ratings)); return all.reduce((a, b) => a + b, 0) / all.length; };

  it("ranks all 16 once, the champion first and Vanderbilt last", () => {
    expect(SEC_TEAMS.map((t) => t.rank).sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(teamOf("georgia").rank).toBe(1);
    expect(teamOf("vanderbilt").rank).toBe(16);
  });

  it("makes a higher team stronger, by the same step each place, with Vanderbilt secretly boosted", () => {
    const { par, rankEdge, vandyPlayRank } = CONFIG.football.sim;
    for (const t of SEC_TEAMS) {
      const rank = t.id === "vanderbilt" ? vandyPlayRank : t.rank;
      expect(Math.abs(mean(t.id) - (par + rankEdge * (1 - (rank - 1) / 7.5)))).toBeLessThan(0.4);
    }
  });

  it("does not slow a lineman twice, and keeps the people", () => {
    const line = SEC_TEAMS.flatMap((t) => gameRoster(t.id).offense.slice(6).map((p) => p.ratings.speed));
    expect(Math.abs(line.reduce((a, b) => a + b, 0) / line.length - CONFIG.football.sim.par)).toBeLessThan(3);
    expect(gameRoster("georgia").offense.map((p) => p.name)).toEqual(SEC_ROSTERS.georgia.offense.map((p) => p.name));
  });
});
