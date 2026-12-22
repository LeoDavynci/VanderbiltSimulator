import type { Rng, Squirrel } from "./ambientMath";
import { CONFIG } from "../core/config";

// Pure: a wild squirrel being fed. Either the food is tossed and it runs over to it, or it creeps up to an open hand,
// then eats right there or carries the food a little way off first.

const F = CONFIG.ambient.feed;
type Spot = { x: number; z: number };
export interface Feed {
  kind: "toss" | "hand";
  phase: "wait" | "fetch" | "take" | "eat" | "leave";
  t: number; // seconds into the phase
  nut: "hand" | "air" | "ground" | "mouth" | "paws" | "gone";
  spot: Spot; // where the food lands, or the open hand
  carry: boolean; // it takes the food away before eating it
  goal: Spot; // where it is off to with it
}
/** clear: nothing stands between two places, nor on the second. attending: the player still holds the pose. */
export interface FeedCtx { px: number; pz: number; rng: Rng; attending: boolean; clear: (from: Spot, to: Spot) => boolean }

/** A clear place dist from `from`, as near to the heading as there is one. */
function spotToward(from: Spot, heading: number, dist: number, clear: FeedCtx["clear"]): Spot | null {
  for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const to = { x: from.x + Math.sin(heading + turn) * dist, z: from.z + Math.cos(heading + turn) * dist };
    if (clear(from, to)) return to;
  }
  return null;
}

export function startFeed(s: Squirrel, c: Omit<FeedCtx, "attending">): Feed {
  const away = Math.atan2(s.x - c.px, s.z - c.pz), sn = Math.sin(away), cs = Math.cos(away), hand = c.rng() < 0.5;
  const side = (c.rng() < 0.5 ? -1 : 1) * (0.9 + 0.6 * c.rng()); // beside it, never closer to the player
  const spot = hand ? { x: c.px + sn * F.handAhead + cs * F.handRight, z: c.pz + cs * F.handAhead - sn * F.handRight }
    : spotToward(s, away + side, F.tossM[0] + (F.tossM[1] - F.tossM[0]) * c.rng(), c.clear) ?? { x: s.x, z: s.z };
  return { kind: hand ? "hand" : "toss", phase: "wait", t: 0, nut: "hand", spot, carry: hand && c.rng() < 0.5, goal: spot };
}

/** One tick. feed is null once it is over, and the squirrel goes back to its own business (running from someone too near, for one). */
export function stepFeed(f: Feed, s: Squirrel, dt: number, c: FeedCtx): { feed: Feed | null; squirrel: Squirrel } {
  const t = f.t + dt, dP = Math.hypot(s.x - c.px, s.z - c.pz), hand = f.kind === "hand", toPlayer = Math.atan2(c.px - s.x, c.pz - s.z);
  const still = (act: Squirrel["act"], heading = s.heading): Squirrel => ({ ...s, state: "idle", tree: null, act, heading, t: F.afterSec });
  const over = { feed: null, squirrel: still("look") };
  const go = (phase: Feed["phase"], nut: Feed["nut"]): Feed => ({ ...f, phase, nut, t: 0 });
  /** Toward a place until its nose is there. Null when it has arrived. */
  const walk = (to: Spot, speed: number, gait: Squirrel["gait"]): Squirrel | null => {
    const dx = to.x - s.x, dz = to.z - s.z, d = Math.hypot(dx, dz), step = Math.min(speed * dt, d - F.noseM);
    return step <= 1e-4 ? null : { ...s, state: "forage", tree: null, gait, heading: Math.atan2(dx, dz), x: s.x + (dx / d) * step, z: s.z + (dz / d) * step };
  };
  const leave = (nut: "mouth" | "gone"): { feed: Feed | null; squirrel: Squirrel } => {
    const goal = spotToward(s, toPlayer + Math.PI + (c.rng() - 0.5), F.leaveM, c.clear);
    return goal ? { feed: { ...go("leave", nut), goal }, squirrel: s } : over;
  };

  if (dP > F.giveUpM || (f.nut === "hand" && !c.attending)) return over;
  if (f.phase === "wait") {
    if (hand) return { feed: t < F.trustSec ? { ...f, t } : go("fetch", "hand"), squirrel: still("look", toPlayer) };
    if (t >= F.releaseSec + F.flySec) return { feed: go("fetch", "ground"), squirrel: s };
    return { feed: { ...f, t, nut: t < F.releaseSec ? "hand" : "air" }, squirrel: still("look", t < F.releaseSec ? toPlayer : Math.atan2(f.spot.x - s.x, f.spot.z - s.z)) };
  }
  if (!hand && dP < CONFIG.ambient.boltDist) return over; // walked up on
  if (f.phase === "fetch") {
    if (hand && t % F.creepSec > F.creepSec * F.creepShare) return { feed: { ...f, t }, squirrel: still("look", toPlayer) }; // stops to make sure of you
    const moved = walk(f.spot, hand ? F.creepSpeed : F.dashSpeed, hand ? "run" : "hop");
    return moved ? { feed: { ...f, t }, squirrel: moved } : { feed: go("take", f.nut), squirrel: s };
  }
  if (f.phase === "take") {
    if (t < F.takeSec) return { feed: { ...f, t }, squirrel: still(hand ? "look" : "dig") };
    return f.carry ? leave("mouth") : { feed: go("eat", "paws"), squirrel: still("sit") };
  }
  if (f.phase === "eat") {
    if (hand && !f.carry && !c.attending) return leave("mouth"); // you got up: it finishes elsewhere
    if (f.carry && dP < CONFIG.ambient.boltDist) return over;
    if (t < F.eatSec) return { feed: { ...f, t }, squirrel: still("sit") };
    return hand && !f.carry ? leave("gone") : over;
  }
  const moved = walk(f.goal, F.dashSpeed, t % 1.2 < 0.7 ? "hop" : "run");
  if (moved) return { feed: { ...f, t }, squirrel: moved };
  return f.nut === "gone" ? over : { feed: { ...go("eat", "paws"), carry: true }, squirrel: still("sit", toPlayer) };
}
