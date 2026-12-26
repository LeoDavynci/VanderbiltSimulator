import { describe, expect, it } from "vitest";
import { checkNames, selectViews } from "../e2e/renderBatch";
import { VIEWS } from "../e2e/views";
import { fitViews } from "../e2e/fitViews";

const views = fitViews("hall", { u: 0, w: 0, grid: 0, height: 16, reach: 40 });

describe("fit render selections", () => {
  it("gives every preset one output path, including overhead cameras", () => {
    checkNames(VIEWS.map(v => v.name));
    expect(VIEWS.find(v => v.name === "fit-parthenon-top")?.fit).toBeDefined();
  });

  it("matches exact camera suffixes and rejects missing or unsafe output", () => {
    expect(selectViews(views, "hall", ["top"], false).map(v => v.name)).toEqual(["fit-hall-top"]);
    expect(() => selectViews(views, "h", [], false)).toThrow(/No matching/);
    expect(() => selectViews(views, "hall", ["ne", "bogus"], false)).toThrow(/bogus/);
    expect(() => checkNames(["a", "a"])).toThrow(/Duplicate/);
    expect(() => checkNames(["../a"])).toThrow(/Invalid/);
  });

  it("pairs identical day and night cameras without modifying the presets", () => {
    const selected = selectViews(views, "hall", [], true);
    expect(selected).toHaveLength(8);
    for (let i = 0; i < selected.length; i += 2) {
      const day = selected[i]!, night = selected[i + 1]!;
      expect(day.hour).toBe(13);
      expect(night).toEqual({ ...day, hour: 21.5, name: day.name.replace(/-day$/, "-night") });
    }
    expect(views.some(v => v.hour === 21.5)).toBe(false);
  });
});
