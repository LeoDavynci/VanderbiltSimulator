// Guards the /buildings page: finished building work must be recorded in docs/building-status.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mergeStatus, parseStatusFile, scoreText, type StatusFile } from "../../shared/buildingStatus";
import { specFor } from "../../shared/buildingSpecs";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { CONFIG } from "../../src/core/config";
import { withAdditions } from "../../tools/build/additions";
import { broadwayInputs, osmToInputs, roadInputs } from "../../tools/build/specs";

const slugs = (dir: string, ext: string): string[] =>
  readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length));

const files: StatusFile[] = slugs("docs/building-status", ".json").map((slug) =>
  parseStatusFile(slug, JSON.parse(readFileSync(`docs/building-status/${slug}.json`, "utf8"))));
const recorded = new Set(files.flatMap((f) => f.places.flatMap((p) => p.buildings)));
const inputs = [...osmToInputs(withAdditions(JSON.parse(readFileSync("data/osm/campus.json", "utf8")).elements)), ...broadwayInputs().filter((b) => b.id.startsWith("way/")), ...roadInputs()]; // lots the map lacks have no id to list

const HOW = "Add it to docs/building-status (see the README there) so the /buildings page turns it green.";

describe("building status", () => {
  it("lets a later file update a place and keep its earlier pushes", () => {
    const place = (score: number | null, push: string) => ({ name: "Hall", buildings: ["way/1"], score, pushes: [push] });
    const rows = mergeStatus([
      parseStatusFile("b", { date: "2026-12-09", places: [place(92, "Dec 9: refit")] }),
      parseStatusFile("a", { date: "2026-12-05", places: [place(67, "Dec 5: first fit")] }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.pushes).toEqual(["Dec 5: first fit", "Dec 9: refit"]);
    expect(scoreText(rows[0]!)).toBe("92/100");
  });

  it("carries optional findings into the generated row and clears them when the latest entry omits them", () => {
    const place = { name: "Hall", buildings: ["way/1"], score: null };
    const findings = { evidenceCoverage: "Exterior reviewed", playability: "Lobby accessible" };
    const reviewed = parseStatusFile("a", { date: "2026-12-08", places: [{ ...place, ...findings }] });
    const later = parseStatusFile("b", { date: "2026-12-09", places: [place] });

    expect(mergeStatus([reviewed])[0]).toMatchObject(findings);
    expect(mergeStatus([reviewed, later])[0]).not.toHaveProperty("evidenceCoverage");
    expect(mergeStatus([reviewed, later])[0]).not.toHaveProperty("playability");
  });

  it.each(["evidenceCoverage", "playability"])("requires nonblank text for %s when present", (field) => {
    for (const value of [null, 42, " "]) {
      const place = { name: "Hall", buildings: ["way/1"], score: null, [field]: value };
      expect(() => parseStatusFile("x", { date: "2026-12-09", places: [place] })).toThrow(`${field}: expected text`);
    }
  });

  it("keeps the interior score apart from the exterior one, and until a later review replaces it", () => {
    const file = (slug: string, date: string, score: number | null, interiorScore?: number) =>
      parseStatusFile(slug, { date, places: [{ name: "Hall", buildings: ["way/1"], score, interiorScore }] });
    const first = file("a", "2026-12-08", 93, 71);
    expect(mergeStatus([first, file("b", "2026-12-09", 95)])[0]).toMatchObject({ score: 95, interiorScore: 71 });
    expect(mergeStatus([first, file("b", "2026-12-09", null, 84)])[0]).toMatchObject({ score: 93, interiorScore: 84 });
    expect(() => file("a", "2026-12-08", null, 101)).toThrow("interiorScore");
  });

  it("rejects a bad file with the reason", () => {
    expect(() => parseStatusFile("x", { date: "Dec 9", places: [] })).toThrow("YYYY-MM-DD");
    expect(() => parseStatusFile("x", { date: "2026-12-09", places: [{ name: "Hall", buildings: ["Hall"], score: null }] }))
      .toThrow("not an OSM id");
    expect(() => parseStatusFile("x", { date: "2026-12-09", places: [{ name: "Hall", buildings: ["way/1"], score: 120 }] }))
      .toThrow("score");
    expect(() => parseStatusFile("x", { date: "2026-12-09", places: [{ name: "Hall", buildings: ["way/1"], score: 50, done: "no" }] }))
      .toThrow("boolean");
  });

  it("defaults done to true and lets a later file mark a place done", () => {
    const rows = mergeStatus([
      parseStatusFile("a", { date: "2026-12-08", places: [{ name: "House", buildings: ["way/1"], score: 60, done: false }] }),
      parseStatusFile("b", { date: "2026-12-15", places: [{ name: "House", buildings: ["way/1"], score: null }] }),
    ]);
    expect(rows[0]!.done).toBe(true);
    const wip = parseStatusFile("c", { date: "2026-12-08", places: [{ name: "House", buildings: ["way/1"], score: 60, done: false }] });
    expect(wip.places[0]!.done).toBe(false);
  });

  it("only lists buildings that exist", () => {
    const known = new Set(inputs.map((i) => i.id));
    expect([...recorded].filter((id) => !known.has(id))).toEqual([]);
  });

  it("has a status file for every fit report", () => {
    const have = new Set(files.map((f) => f.slug));
    expect(slugs("docs/fit-reports", ".md").filter((s) => !have.has(s.replace(/-interior$/, ""))), HOW).toEqual([]);
  });

  it("records the score of every interior report", () => {
    const scored = new Set(files.filter((f) => f.places.some((p) => p.interiorScore !== undefined)).map((f) => `${f.slug}-interior`));
    const reports = slugs("docs/fit-reports", ".md").filter((s) => s.endsWith("-interior"));
    expect(reports.filter((s) => !scored.has(s)), "Set interiorScore in docs/building-status/<slug>.json.").toEqual([]);
  });

  it("records every building with hand-written massing", () => {
    const missing = inputs.filter((i) => specFor(i).massing && !recorded.has(i.id)).map((i) => `${i.id} ${i.name ?? ""}`);
    expect(missing, HOW).toEqual([]);
  });

  it("records every building with an interior", () => {
    const ids = Object.entries(CONFIG).filter(([key]) => key.endsWith("Interior")).flatMap(([, v]) => {
      const c = v as { buildingId?: string; blocks?: readonly string[] };
      return c.buildingId ? [c.buildingId] : [...(c.blocks ?? [])];
    }).concat(INTERIOR_PLANS.map((p) => p.buildingId));
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => !recorded.has(id)), HOW).toEqual([]);
  });
});
