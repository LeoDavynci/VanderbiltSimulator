import { describe, expect, it } from "vitest";
import { defaultSave, loadSave, writeSave } from "../../src/core/save";

const store = (v: string | null) => ({ getItem: () => v });

describe("save", () => {
  it("starts fresh on missing, corrupt, or wrong-version data", () => {
    expect(loadSave(store(null))).toEqual(defaultSave());
    expect(loadSave(store("{not json"))).toEqual(defaultSave());
    expect(loadSave(store(JSON.stringify({ version: 99 })))).toEqual(defaultSave());
  });

  it("round trips and survives a failing store", () => {
    let saved = "";
    const s = { ...defaultSave(), mode: "scooter" };
    writeSave(s, { setItem: (_k, v) => { saved = v; } });
    expect(loadSave(store(saved)).mode).toBe("scooter");
    expect(() => writeSave(s, { setItem: () => { throw new Error("quota"); } })).not.toThrow();
  });

  it("removes a legacy saved guest name on load and writes the cleaned save back", () => {
    let written: string | null = null;
    const old = JSON.stringify({ ...defaultSave(), mode: "scooter", name: "OldGuest" });
    const loaded = loadSave({ getItem: () => old, setItem: (_k, v) => { written = v; } });
    expect("name" in loaded).toBe(false);
    expect(loaded.mode).toBe("scooter");
    expect(written).not.toBeNull();
    expect("name" in JSON.parse(written!)).toBe(false);
  });

  it("does not rewrite a save that has no legacy name", () => {
    let writes = 0;
    const clean = JSON.stringify(defaultSave());
    loadSave({ getItem: () => clean, setItem: () => { writes += 1; } });
    expect(writes).toBe(0);
  });
});
