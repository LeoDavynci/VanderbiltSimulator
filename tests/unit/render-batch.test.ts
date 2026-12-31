import { mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("batches of pictures", () => {
  const home = process.cwd();
  let folder: string, batch: typeof import("../e2e/renderBatch");
  const out = (file: string): string => join(folder, "tests/e2e/out", file);
  const shoot = (name: string, at = 1000): void => { writeFileSync(out(`${name}-clean.png`), name); utimesSync(out(`${name}-clean.png`), at, at); };
  const capture = (key: string, names: string[]): void => { batch.beginBatch(key, names); for (const name of names) shoot(name); batch.finishBatch(key, names); };
  /** A run in another process: this test's own parent is alive, and no process has the largest pid. */
  const other = (key: string, pid: number, names: string[]): void => writeFileSync(out(`batch-${key}.json`), JSON.stringify({ pid, pictures: Object.fromEntries(names.map(n => [n, null])) }));

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), "batch-"));
    mkdirSync(join(folder, "tests/e2e/out"), { recursive: true });
    process.chdir(folder); // the output folder is resolved from here when the module loads
    vi.resetModules();
    batch = await import("../e2e/renderBatch");
  });
  afterEach(() => { process.chdir(home); rmSync(folder, { recursive: true }); });

  it("keeps two buildings apart when their runs overlap", () => {
    batch.beginBatch("int-hall");
    batch.beginBatch("east-views", ["fit-east-ne"]);
    shoot("int-hall-1-top");
    batch.finishBatch("int-hall", ["int-hall-1-top"]);
    expect(() => batch.requireCurrent(["fit-east-ne"])).toThrow(/Stale render: fit-east-ne/);
    shoot("fit-east-ne");
    batch.finishBatch("east-views", ["fit-east-ne"]);
    batch.requireCurrent(["int-hall-1-top"]);
    batch.requireCurrent(["fit-east-ne"]);
    expect(readdirSync(join(folder, "tests/e2e/out")).filter(f => f.startsWith("batch-")).sort()).toEqual(["batch-east-views.json", "batch-int-hall.json"]);
  });

  it("refuses missing, changed and never captured pictures", () => {
    capture("int-hall", ["int-hall-a", "int-hall-b"]);
    batch.requireCurrent(["int-hall-a"]);
    expect(() => batch.requireCurrent(["int-hall-a", "int-hall-c"])).toThrow(/int-hall-c/);
    expect(() => batch.requireCurrent(["toString"])).toThrow(/Stale/);
    shoot("int-hall-b", 2000);
    expect(() => batch.requireCurrent(["int-hall-a", "int-hall-b"])).toThrow(/int-hall-b/);
    rmSync(out("int-hall-a-clean.png"));
    expect(() => batch.requireCurrent(["int-hall-a"])).toThrow(/int-hall-a/);
  });

  it("refuses a sheet of pictures from different runs", () => {
    capture("int-hall", ["int-hall-a"]);
    capture("int-east", ["int-east-a"]);
    expect(() => batch.requireCurrent(["int-hall-a", "int-east-a"])).toThrow(/together/);
  });

  it("leaves nothing current after a failed retry, also under another batch name", () => {
    capture("int-hall", ["int-hall-a"]);
    batch.beginBatch("int-hall");
    expect(() => batch.requireCurrent(["int-hall-a"])).toThrow(/Stale/);
    capture("fit-hall", ["fit-hall-ne", "fit-hall-sw"]);
    batch.beginBatch("hall-views", ["fit-hall-ne"]);
    expect(() => batch.requireCurrent(["fit-hall-ne"])).toThrow(/Stale/);
    expect(() => batch.requireCurrent(["fit-hall-sw"])).toThrow(/Stale/);
  });

  it("does not capture the same pictures twice at once, but takes over from a crashed run", () => {
    other("hall-views", process.ppid, ["fit-hall-ne"]);
    expect(() => batch.beginBatch("hall-views")).toThrow(/already capturing hall-views/);
    expect(() => batch.beginBatch("fit-hall", ["fit-hall-ne"])).toThrow(/already capturing hall-views/);
    batch.beginBatch("east-views", ["fit-east-ne"]);
    other("hall-views", 2 ** 31 - 1, ["fit-hall-ne"]);
    capture("hall-views", ["fit-hall-ne"]);
    batch.requireCurrent(["fit-hall-ne"]);
  });

  it("does not finish a batch that another run replaced", () => {
    batch.beginBatch("int-hall");
    shoot("int-hall-a");
    other("int-hall", process.ppid, []);
    expect(() => batch.finishBatch("int-hall", ["int-hall-a"])).toThrow(/Another run/);
  });
});
