// The rules of cafe food boosts: which are running, how long each has left and what they add up to. Pure.
import { FOODS } from "../../shared/foodDatabase";
import { CONFIG } from "../core/config";

export type Boosts = ReadonlyMap<number, number>; // menu item -> seconds left

export const consumed = (left: Boosts, item: number): Boosts => {
  const f = FOODS[item];
  return f ? new Map(left).set(item, f.sec) : left;
};

export const ticked = (left: Boosts, dt: number): Boosts => new Map([...left].flatMap(([item, sec]) => (sec > dt ? [[item, sec - dt] as const] : [])));

/** Different items add their bonuses together, up to the cap. More of the same item only tops up its time. */
export function stacked(left: Boosts): { speed: number; jump: number } {
  const sum = (k: "speed" | "jump"): number => Math.min(CONFIG.foodBoostCap[k], [...left.keys()].reduce((total, item) => total + FOODS[item]![k] - 1, 1));
  return { speed: sum("speed"), jump: sum("jump") };
}

export const boostText = (b: { speed: number; jump: number }): string =>
  (["speed", "jump"] as const).flatMap((k) => (b[k] > 1 ? [`${k} +${Math.round((b[k] - 1) * 100)}%`] : [])).join(", ");
