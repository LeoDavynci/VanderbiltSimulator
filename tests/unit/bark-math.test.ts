import { describe, expect, it } from "vitest";
import { BARK_LINES, LINES, pickLine, type BarkKind } from "../../src/npc/barkLines";
import { atlasCell, atlasRows, barkAlpha, chooseSlot, plateWidth } from "../../src/npc/barkMath";
import { CONFIG } from "../../src/core/config";

describe("bark lines", () => {
  it("every kind has lines, none repeat, and a sheet with a cell per plate fits one texture", () => {
    const kinds = Object.keys(BARK_LINES) as BarkKind[];
    for (const k of kinds) expect(BARK_LINES[k].length).toBeGreaterThan(2);
    expect(new Set(LINES.map((l) => l.text)).size).toBe(LINES.length);
    expect(atlasRows(CONFIG.crowd.barks.pool, CONFIG.crowd.barks.cols) * CONFIG.crowd.barks.cellH).toBeLessThanOrEqual(4096);
  });
  it("keeps to the house style: no em dashes and short lines", () => {
    for (const l of LINES) { expect(l.text).not.toContain("—"); expect(l.text.length).toBeLessThanOrEqual(40); }
  });
  it("picks a line of the right kind and avoids the last one", () => {
    for (const k of Object.keys(BARK_LINES) as BarkKind[]) {
      const first = pickLine(k, () => 0);
      expect(LINES[first]!.kind).toBe(k);
      for (const r of [0, 0.3, 0.6, 0.99]) { const i = pickLine(k, () => r, first); expect(i).not.toBe(first); expect(LINES[i]!.kind).toBe(k); }
    }
  });
});

describe("atlas", () => {
  it("fills left to right then top to bottom, v up from the bottom", () => {
    expect(atlasCell(0, 2, 4)).toEqual({ u0: 0, u1: 0.5, v1: 1, v0: 0.75 });
    expect(atlasCell(1, 2, 4)).toEqual({ u0: 0.5, u1: 1, v1: 1, v0: 0.75 });
    expect(atlasCell(7, 2, 4)).toEqual({ u0: 0.5, u1: 1, v1: 0.25, v0: 0 });
  });
  it("counts rows", () => { expect(atlasRows(5, 2)).toBe(3); expect(atlasRows(0, 2)).toBe(1); });
});

describe("pool slots", () => {
  it("takes a free slot first", () => { expect(chooseSlot([true, false, true], [5, 0, 9], 30)).toBe(1); });
  it("when full, replaces the farthest, but only for a nearer bark", () => {
    expect(chooseSlot([true, true, true], [5, 20, 9], 8)).toBe(1);
    expect(chooseSlot([true, true, true], [5, 20, 9], 25)).toBe(-1);
  });
});

describe("fade and size", () => {
  it("rises, holds and falls", () => {
    expect(barkAlpha(0, 2.8, 0.15, 0.6)).toBe(0);
    expect(barkAlpha(0.075, 2.8, 0.15, 0.6)).toBeCloseTo(0.5);
    expect(barkAlpha(1.5, 2.8, 0.15, 0.6)).toBe(1);
    expect(barkAlpha(2.5, 2.8, 0.15, 0.6)).toBeCloseTo(0.5);
    expect(barkAlpha(3, 2.8, 0.15, 0.6)).toBe(0);
  });
  it("plates widen with distance past the start", () => {
    expect(plateWidth(3, 1.9, 8, 0.06)).toBe(1.9);
    expect(plateWidth(18, 1.9, 8, 0.06)).toBeCloseTo(2.5);
  });
});
