import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import type { Quality } from "../../src/systems/quality";
import { QualityGovernorSystem } from "../../src/systems/qualityGovernor";
import { governorLadder, QualityGovernor } from "../../src/systems/qualityGovernorMath";

const G = CONFIG.quality.governor;

function feedWindow(gov: QualityGovernor, ms: number, count = Math.ceil(G.windowMs / ms) + 1): void {
  for (let i = 0; i < count; i++) gov.frame(ms);
}

describe("governorLadder", () => {
  it("starts at baseline and steps resolution up cleanly", () => {
    const ladder = governorLadder(1, true);
    expect(ladder[0]).toEqual({ scaling: 1, post: true });
    expect(ladder.length).toBe(G.scalingMultipliers.length);
    for (let i = 1; i < ladder.length; i++) {
      expect(ladder[i]!.scaling).toBeGreaterThanOrEqual(ladder[i - 1]!.scaling);
    }
    expect(ladder[ladder.length - 1]!.post).toBe(false);
  });

  it("deduplicates rungs when baseline is already near maxScaling", () => {
    const ladder = governorLadder(2.4, false);
    expect(ladder[0]!.scaling).toBe(2.4);
    expect(ladder[ladder.length - 1]!.scaling).toBe(G.maxScaling);
    expect(ladder.every((r) => !r.post)).toBe(true);
    expect(ladder.length).toBeLessThan(G.scalingMultipliers.length);
  });
  it("never sharpens resolution when baseline exceeds maxScaling", () => {
    const ladder = governorLadder(3.5, false);
    expect(ladder).toEqual([{ scaling: 3.5, post: false }]);
  });

  it("deduplicates rungs for default Storybook pixel scaling 2", () => {
    const low = governorLadder(2, false);
    expect(low.map((r) => r.scaling)).toEqual([2, 2.3, 2.5]);
    const med = governorLadder(2, true);
    expect(med.length).toBeGreaterThanOrEqual(4);
    expect(med[0]).toEqual({ scaling: 2, post: true });
    expect(med[med.length - 1]!.post).toBe(false);
  });
});

describe("QualityGovernor", () => {
  it("ignores startup blind window, invalid frames, and isolated stalls", () => {
    const applied: number[] = [];
    const gov = new QualityGovernor({ rungs: 6, apply: (l) => applied.push(l) });
    gov.frame(0);
    gov.frame(-5);
    gov.frame(Number.NaN);
    gov.frame(Number.POSITIVE_INFINITY);
    gov.frame(300); // isolated stall
    expect(applied).toEqual([]);
    gov.frame(G.startBlindMs + 10); // still isolated
    expect(applied).toEqual([]);
    // Pass blind window with fast 16ms frames
    feedWindow(gov, 16, 120);
    expect(applied).toEqual([]);
    expect(gov.level).toBe(0);
  });

  it("drops 1, 2, or 3 rungs depending on severity", () => {
    const make = () => {
      const applied: number[] = [];
      const gov = new QualityGovernor({ rungs: 6, apply: (l) => applied.push(l) });
      gov.pause(0);
      return { gov, applied };
    };

    const mild = make();
    mild.gov.judge(G.goalMs * 1.1, 0.5);
    expect(mild.gov.level).toBe(0); // first mild miss only warns
    mild.gov.judge(G.goalMs * 1.1, 0.5);
    expect(mild.gov.level).toBe(1);

    const med = make();
    med.gov.judge(G.goalMs * 1.6, 0.5);
    expect(med.gov.level).toBe(2);

    const bad = make();
    bad.gov.judge(G.goalMs * 2.5, 0.5);
    expect(bad.gov.level).toBe(3);
  });

  it("detects a display/power cap plateau and restores the starting rung", () => {
    const gov = new QualityGovernor({ rungs: 6, apply: () => {} });
    gov.pause(0);
    // Drop 3 rungs on a steady 33ms (30Hz capped) display
    gov.judge(33.3, 0.4); // 0 -> 2
    gov.judge(33.3, 0.4); // 2 -> 4
    expect(gov.level).toBe(4);
    // Same tight pace after dropping >=3 rungs triggers plateau restore
    gov.judge(33.3, 0.4);
    expect(gov.level).toBe(0);
    expect(gov.goal).toBeGreaterThan(33.3);
  });

  it("backs off a rung that fails after climbing back up", () => {
    const gov = new QualityGovernor({ rungs: 6, start: 2, apply: () => {} });
    // Feed real frames so `now` advances past 0 and backoff timestamps apply.
    feedWindow(gov, 10, 400); // ~4s of fast frames -> climbs 2 -> 1
    expect(gov.level).toBe(1);
    // Rung 1 turns out slow (one settle + one window) -> drops back to 2 with backoff on rung 1
    feedWindow(gov, G.goalMs * 1.6, 65);
    expect(gov.level).toBe(2);
    // Another quiet stretch within backoff window must NOT retry rung 1 yet
    feedWindow(gov, 10, 500);
    expect(gov.level).toBe(2);
  });

  it("triggers plateau detection on short 3-rung ladders", () => {
    const gov = new QualityGovernor({ rungs: 3, apply: () => {} });
    gov.pause(0);
    gov.judge(33.3, 0.4); // 0 -> 2
    expect(gov.level).toBe(2);
    gov.judge(33.3, 0.4); // plateau span = 2 -> restores 0
    expect(gov.level).toBe(0);
    expect(gov.goal).toBeGreaterThan(33.3);
  });

  it("triggers measurement after repeated consecutive stalls", () => {
    const gov = new QualityGovernor({ rungs: 6, apply: () => {} });
    gov.pause(0);
    for (let i = 0; i < G.maxHitches + 10; i++) gov.frame(200);
    expect(gov.level).toBeGreaterThan(0);
  });

  it("resets hitches when paused explicitly", () => {
    const gov = new QualityGovernor({ rungs: 6, apply: () => {} });
    for (let i = 0; i < G.maxHitches - 1; i++) gov.frame(250);
    gov.pause(G.hitchPauseMs, true);
    gov.frame(250);
    expect(gov.level).toBe(0);
  });
});

describe("QualityGovernorSystem", () => {
  it("disables via ?govern=0 and pauses while resting or capped below target", () => {
    const calls: { level: number; post: boolean; pixelated?: boolean }[] = [];
    const fakeQuality = {
      applyScale: (level: number, post: boolean, _style: string, pixelated?: boolean) => {
        calls.push({ level, post, pixelated });
      },
    } as unknown as Quality;

    const disabled = new QualityGovernorSystem(
      { frameMs: 50, paused: false, idle: false, preparing: () => false, covered: () => false },
      fakeQuality,
      "?govern=0",
    );
    expect(disabled.enabled).toBe(false);
    disabled.setBase(1, true, "storybook");
    for (let i = 0; i < 200; i++) disabled.update(0.05);
    expect(calls).toEqual([]);

    const host = { frameMs: 66.7, paused: false, idle: false, resting: true, effectiveFpsCap: 15, preparing: () => false, covered: () => false };
    const sys = new QualityGovernorSystem(host, fakeQuality, "");
    expect(sys.runWhenPaused).toBe(true);
    expect(sys.runWhilePreparing).toBe(true);
    sys.setBase(1, true, "storybook");
    for (let i = 0; i < 200; i++) sys.update(0.066);
    expect(sys.level).toBe(0);
    expect(calls).toEqual([]);
  });
});
