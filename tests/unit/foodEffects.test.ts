import { describe, expect, it } from "vitest";
import { FOODS } from "../../shared/foodDatabase";
import { CONFIG } from "../../src/core/config";
import { consumed, stacked, ticked, type Boosts } from "../../src/props/foodEffectMath";

const eat = (...items: number[]): Boosts => items.reduce(consumed, new Map() as Boosts);

describe("cafe food boosts", () => {
  it("adds different items together, not the same item twice, and wears off", () => {
    const both = eat(3, 6);
    expect(stacked(both).speed).toBeCloseTo(FOODS[3]!.speed + FOODS[6]!.speed - 1);
    expect(stacked(both).jump).toBeCloseTo(FOODS[3]!.jump + FOODS[6]!.jump - 1);
    expect(stacked(eat(3, 3))).toEqual(stacked(eat(3)));
    expect(stacked(ticked(both, 1000))).toEqual({ speed: 1, jump: 1 });
  });

  it("caps the whole menu at once", () => {
    expect(stacked(eat(...FOODS.map((_, i) => i)))).toEqual(CONFIG.foodBoostCap);
  });
});
