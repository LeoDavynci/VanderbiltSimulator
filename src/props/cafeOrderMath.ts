// The Alumni Hall cafe order as a small state machine: browse the menu, wait while the barista makes it, then pick it up.
// Pure, so the game system (systems/cafe.ts) only draws what this says.

export interface Drink { name: string; line: string }

/** Generic, made up drinks. line is what the barista says when you order it. */
export const DRINKS: readonly Drink[] = [
  { name: "Oat Milk Existential Latte", line: "Comes with a light foam of dread. On it." },
  { name: "Finals Week Quad Shot", line: "Legally I have to ask if you've slept. Don't answer." },
  { name: "Decaf (Why?)", line: "Bold choice. Wrong, but bold." },
  { name: "Pumpkin Spice Everything", line: "It's not October? The pumpkin doesn't care." },
  { name: "Iced Water, But Fancy", line: "One water. I'll make it look expensive." },
];

/** Names the barista calls out instead of yours. */
export const WRONG_NAMES: readonly string[] = ["Brayden", "Kevin with a Q", "Sharon?", "Chad... Chet?", "Person in the hoodie", "Gr- Greg?", "Toby or Tony", "Mx. Latte"];

export type CafePhase = "idle" | "menu" | "making" | "ready";
export interface CafeOrder { phase: CafePhase; drink: number; t: number }
export type CafeAction =
  | { kind: "open" } | { kind: "cancel" } | { kind: "pick"; drink: number } | { kind: "pickup" } | { kind: "tick"; dt: number };

export const NO_ORDER: CafeOrder = { phase: "idle", drink: -1, t: 0 };

/** The next order state. An action that does not fit the phase leaves it as it was. */
export function stepOrder(s: CafeOrder, a: CafeAction, makeSec: number): CafeOrder {
  switch (a.kind) {
    case "open": return s.phase === "idle" ? { phase: "menu", drink: -1, t: 0 } : s;
    case "cancel": return s.phase === "menu" ? NO_ORDER : s;
    case "pick": return s.phase === "menu" && a.drink >= 0 && a.drink < DRINKS.length ? { phase: "making", drink: a.drink, t: 0 } : s;
    case "pickup": return s.phase === "ready" ? NO_ORDER : s;
    case "tick": {
      if (s.phase !== "making") return s;
      const t = s.t + a.dt;
      return t >= makeSec ? { phase: "ready", drink: s.drink, t: 0 } : { ...s, t };
    }
  }
}

/** How far the barista is from the till (0) toward the machine (1) at t seconds into making, and whether they are walking. */
export function makerBlend(t: number, makeSec: number, walkSec: number): { k: number; walking: boolean } {
  const walk = Math.min(walkSec, makeSec / 2);
  if (t < walk) return { k: t / walk, walking: true };
  if (t > makeSec - walk) return { k: Math.max(0, (makeSec - t) / walk), walking: t < makeSec };
  return { k: 1, walking: false };
}

/** The name on the cup: yours when roll is under rightChance, else a wrong one picked by roll. */
export function cupName(yours: string | null, roll: number, rightChance: number): string {
  if (yours && roll < rightChance) return yours;
  return WRONG_NAMES[Math.floor(roll * WRONG_NAMES.length) % WRONG_NAMES.length]!;
}

/** What the barista says to someone behind the counter. */
export const GET_OUT: readonly string[] = ["Hey, what are you doing? Get out of here!", "Staff only! Out, out, out!", "Do you work here? No. Bye!"];

type Range = readonly number[];
/** Whether plan point (u, w) is somewhere only staff may be. */
export const staffOnly = (areas: readonly { u: Range; w: Range }[], u: number, w: number): boolean =>
  areas.some((a) => u > a.u[0]! && u < a.u[1]! && w > a.w[0]! && w < a.w[1]!);

/** Where to head next to get from (u, w) behind the counter out of the staff door: the corner inside it, then straight out. */
export const wayOut = (corner: Range, outside: Range, u: number, w: number): Range =>
  Math.abs(u - corner[0]!) > 0.2 || w > corner[1]! + 0.3 ? corner : outside;

/** Meters from the customer side of the hatch: 0 along the counter, Infinity for anyone behind it. (u, w) in plan meters. */
export function hatchGap(hatch: { u: readonly number[]; w: readonly number[] }, u: number, w: number): number {
  const out = hatch.w[0]! - w;
  return out < 0 ? Infinity : Math.hypot(Math.max(hatch.u[0]! - u, 0, u - hatch.u[1]!), out);
}
