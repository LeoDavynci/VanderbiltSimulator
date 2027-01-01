// Pure math for ambient life: squirrel state machine, bird orbits, falling leaves. Axes: +x east, +z north, yaw 0 faces north.
import { barkPoint, barkSide, type Trunk } from "../world/treeWood";

export type Rng = () => number;

/** Small seeded generator so tests and spawns are deterministic. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TreeLite { x: number; z: number; height: number; crownRadius: number; genus?: string; color?: readonly [number, number, number]; trunk?: Trunk }
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const hash = (i: number, k: number): number => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export const nearbyTrees = (trees: readonly TreeLite[], x: number, z: number, r: number): TreeLite[] =>
  trees.filter((t) => Math.hypot(t.x - x, t.z - z) <= r);

export function nearestTree(trees: readonly TreeLite[], x: number, z: number, maxDist: number): TreeLite | null {
  let best: TreeLite | null = null, bd = maxDist;
  for (const t of trees) { const d = Math.hypot(t.x - x, t.z - z); if (d <= bd) { bd = d; best = t; } }
  return best;
}

export function ringPoint(cx: number, cz: number, min: number, max: number, rng: Rng): { x: number; z: number } {
  const a = rng() * Math.PI * 2, r = lerp(min, max, rng());
  return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r };
}

export type SquirrelState = "idle" | "forage" | "flee" | "climb" | "gone";
/** What a squirrel does while idle, and how it moves. */
export type SquirrelAct = "look" | "flick" | "sit" | "dig";
export type SquirrelGait = "run" | "hop";
export interface Squirrel {
  state: SquirrelState; t: number; x: number; z: number; heading: number;
  act: SquirrelAct; gait: SquirrelGait; gaitT: number; curve: number; // curve: rad/s of turning on the ground, m/s of drift around a trunk
  tree: TreeLite | null; // the tree it is heading for or on
  calm: boolean; climbY: number; climbTo: number; foot: number; around: number; spin: number; // on a trunk: meters up from the ground, where to, how far that ground lies above the trunk's base, turns about it, and which way it faces (0 up, pi down)
}
export interface SquirrelParams {
  speed: number; fleeSpeed: number; freezeDist: number; boltDist: number;
  climbSpeed: number; calmClimbSpeed: number; spiralSpeed: number; spinRate: number; mountR: number; climbTop: number; climbChance: number; calmTreeDist: number;
  respawnMin: number; respawnMax: number; spawnMin: number; spawnMax: number; gaitMin: number; gaitMax: number; wanderTurn: number; wanderCurve: number;
  leash: number; idleMin: number; idleMax: number; forageMin: number; forageMax: number; noTreeFleeSec: number;
}
/** blocked marks ground squirrels cannot enter. groundAt is needed where trees stand on a slope. */
export interface SquirrelCtx { px: number; pz: number; findTree: (x: number, z: number) => TreeLite | null; rng: Rng; blocked?: (x: number, z: number) => boolean; groundAt?: (x: number, z: number) => number }

export const newSquirrel = (rng: Rng): Squirrel => ({
  state: "gone", t: rng() * 2, x: 0, z: 0, heading: 0, act: "look", gait: "run", gaitT: 0, curve: 0,
  tree: null, calm: true, climbY: 0, climbTo: 0, foot: 0, around: 0, spin: 0,
});

const ACTS: readonly SquirrelAct[] = ["dig", "sit", "dig", "look", "sit", "flick"]; // digging and nibbling twice as often
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const p0 = { x: 0, y: 0, z: 0 }, p1 = { x: 0, y: 0, z: 0 }, p2 = { x: 0, y: 0, z: 0 }, axis = { x: 0, y: 0, z: 0 };

/** Climb distance over the quarter circle of radius R that leads from the ground onto the bark, and the height reached after climbing y. */
const mountLen = (R: number): number => (R * Math.PI) / 2;
export const climbHeight = (y: number, R: number): number => y < mountLen(R) ? R * (1 - Math.cos(y / R)) : y - mountLen(R) + R;

/** Where the feet are after climbing y from ground that lies foot above the trunk's base. axis is left at the middle of the trunk beside them. */
function climberAt(trunk: Trunk, foot: number, y: number, around: number, R: number, out: typeof p0): void {
  barkPoint(trunk, foot + climbHeight(y, R), around, out, axis);
  const ox = out.x - axis.x, oz = out.z - axis.z, off = (R * (1 - Math.sin(Math.min(Math.PI / 2, y / R)))) / (Math.hypot(ox, oz) || 1);
  out.x += ox * off; out.z += oz * off;
}

/** The squirrel at the foot of the trunk on this side, about to climb it or just down. One already up there keeps its height. */
function atFoot(s: Squirrel, trunk: Trunk, around: number, c: SquirrelCtx, R: number): Squirrel {
  let foot = 0;
  for (let k = 0; k < 2; k++) { // the root narrows as the ground rises, so ask twice
    climberAt(trunk, foot, 0, around, R, p0);
    foot = c.groundAt ? c.groundAt(p0.x, p0.z) - trunk.m[13]! : 0;
  }
  climberAt(trunk, foot, 0, around, R, p0);
  const lower = s.foot - foot;
  return { ...s, around, foot, x: p0.x, z: p0.z, climbY: s.climbY + lower, climbTo: s.climbTo && s.climbTo + lower };
}

/** One tick. On the ground it digs, sits, looks about and potters, sometimes up a tree and back. It freezes when the player is near, bolts for the nearest tree when very near, goes up into the crown and respawns out of sight. */
export function stepSquirrel(s: Squirrel, dt: number, c: SquirrelCtx, P: SquirrelParams): Squirrel {
  const range = (a: number, b: number): number => lerp(a, b, c.rng());
  const dP = Math.hypot(s.x - c.px, s.z - c.pz);
  const rest = (from: Squirrel): Squirrel => ({ ...from, state: "idle", tree: null, act: ACTS[Math.floor(c.rng() * ACTS.length)]!, t: range(P.idleMin, P.idleMax) });
  const vanish = (from: Squirrel): Squirrel => ({ ...from, state: "gone", tree: null, t: range(P.respawnMin, P.respawnMax) });
  const respawn = (): Squirrel => {
    let p = ringPoint(c.px, c.pz, P.spawnMin, P.spawnMax, c.rng);
    for (let k = 0; k < 8 && c.blocked?.(p.x, p.z); k++) p = ringPoint(c.px, c.pz, P.spawnMin, P.spawnMax, c.rng);
    if (c.blocked?.(p.x, p.z)) return vanish(s);
    return rest({ ...s, x: p.x, z: p.z, heading: c.rng() * Math.PI * 2 });
  };
  const topOf = (trunk: Trunk, foot: number): number => trunk.height * P.climbTop - foot + mountLen(P.mountR) - P.mountR;
  /** A step toward s.tree, onto its trunk once in reach. Null at a wall. */
  const toTree = (from: Squirrel, step: number): Squirrel | null => {
    const tree = from.tree!, trunk = tree.trunk!, ox = from.x - tree.x, oz = from.z - tree.z, calm = from.state === "forage";
    const at = Math.hypot(ox, oz) < trunk.reach + 1 ? atFoot(from, trunk, barkSide(trunk, ox, oz), c, P.mountR) : null;
    const dx = (at ?? tree).x - from.x, dz = (at ?? tree).z - from.z, d = Math.hypot(dx, dz);
    if (at && Math.abs(Math.hypot(ox, oz) - Math.hypot(at.x - tree.x, at.z - tree.z)) <= step) { // as far out as the foot, whose side is only known roughly
      const top = topOf(trunk, at.foot);
      return { ...at, state: "climb", calm, climbY: 0, spin: 0, heading: Math.atan2(-ox, -oz), t: calm ? range(P.idleMin, P.idleMax) : 0, climbTo: calm ? top * range(0.4, 1) : top, curve: range(-0.15, 0.15) };
    }
    const x = from.x + (dx / d) * step, z = from.z + (dz / d) * step;
    return c.blocked?.(x, z) ? null : { ...from, x, z, heading: Math.atan2(dx, dz) };
  };

  if (s.state === "gone") return s.t - dt <= 0 ? respawn() : { ...s, t: s.t - dt };
  if (dP > P.leash) return respawn();
  if (s.state === "climb") return climb();
  // Runs and hops take turns, so every longer trip has both.
  const g: Squirrel = s.state === "idle" ? s : s.gaitT > dt ? { ...s, gaitT: s.gaitT - dt } : { ...s, gait: s.gait === "run" ? "hop" : "run", gaitT: range(P.gaitMin, P.gaitMax) };
  if (s.state === "flee") {
    const away = { ...g, tree: null, heading: Math.atan2(s.x - c.px, s.z - c.pz), t: P.noTreeFleeSec };
    if (s.tree) return toTree(g, P.fleeSpeed * dt) ?? away;
    const t = s.t - dt, x = s.x + Math.sin(s.heading) * P.fleeSpeed * dt, z = s.z + Math.cos(s.heading) * P.fleeSpeed * dt;
    if (c.blocked?.(x, z)) return vanish(s); // ducks out of sight at a wall
    return t <= 0 ? vanish(g) : { ...g, t, x, z };
  }
  if (dP < P.boltDist) {
    const found = c.findTree(s.x, s.z), tree = found?.trunk ? found : null;
    return { ...s, state: "flee", tree, heading: tree ? Math.atan2(tree.x - s.x, tree.z - s.z) : Math.atan2(s.x - c.px, s.z - c.pz), t: P.noTreeFleeSec };
  }
  if (dP < P.freezeDist) return s; // freeze, staring at the player
  const t = s.t - dt;
  if (s.state === "idle") {
    if (t > 0) return { ...s, t };
    const near = c.rng() < P.climbChance ? c.findTree(s.x, s.z) : null;
    const tree = near?.trunk && Math.hypot(near.x - s.x, near.z - s.z) < P.calmTreeDist ? near : null;
    return { ...s, state: "forage", tree, t: range(P.forageMin, P.forageMax), heading: s.heading + range(-1, 1) * P.wanderTurn, curve: range(-1, 1) * P.wanderCurve };
  }
  if (s.tree) return toTree(g, P.speed * dt) ?? rest(s);
  const heading = s.heading + s.curve * dt, x = s.x + Math.sin(heading) * P.speed * dt, z = s.z + Math.cos(heading) * P.speed * dt;
  if (c.blocked?.(x, z)) return rest({ ...s, heading: heading + Math.PI / 2 }); // stop at a wall
  return t <= 0 ? rest({ ...g, x, z, heading }) : { ...g, t, x, z, heading };

  function climb(): Squirrel {
    const trunk = s.tree!.trunk!, top = topOf(trunk, s.foot), bend = mountLen(P.mountR);
    if (s.calm && dP < P.boltDist) return { ...s, calm: false, climbTo: top, t: 0 };
    if (s.calm && dP < P.freezeDist) return s; // clings still
    const left = s.climbTo - s.climbY;
    if (Math.abs(left) < 1e-6) {
      if (s.climbTo === 0) return { ...rest(s), heading: Math.atan2(s.x - s.tree!.x, s.z - s.tree!.z) };
      if (s.calm && s.t > dt) return { ...s, t: s.t - dt };
      if (s.climbTo > top - 0.01 && trunk.leafy && (!s.calm || c.rng() < 0.5)) return vanish(s);
      if (s.calm || dP > P.freezeDist * 2) return { ...s, calm: true, climbTo: s.climbTo <= top - 0.01 && c.rng() < 0.4 ? top : 0, t: range(P.idleMin, P.idleMax) };
    }
    // Off the ground a scared one also slips round to the far side of the trunk.
    const speed = s.calm ? P.calmClimbSpeed : P.climbSpeed, girth = trunk.reach * Math.PI * 2;
    const hide = s.calm ? 0 : wrap((barkSide(trunk, s.tree!.x - c.px, s.tree!.z - c.pz) - s.around) * Math.PI * 2) * trunk.reach;
    const across = s.climbY < bend || (s.climbTo === 0 && s.climbY < bend * 2) || (s.calm && left === 0) ? 0 : s.calm ? s.curve : Math.max(-P.spiralSpeed, Math.min(P.spiralSpeed, hide * 4));
    const want = left === 0 && Math.abs(across) < 0.1 ? s.spin : Math.atan2(across, Math.sign(left) * speed), turn = wrap(want - s.spin);
    const spin = wrap(s.spin + Math.max(-P.spinRate * dt, Math.min(P.spinRate * dt, turn))), go = Math.max(0, Math.cos(wrap(want - spin))) * dt; // turns first, then goes
    climberAt(trunk, s.foot, s.climbY, s.around, P.mountR, p1);
    climberAt(trunk, s.foot, s.climbY + 0.02, s.around, P.mountR, p2);
    const longer = Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y, p2.z - p1.z) / 0.02); // the way over the flared root is longer than it is high
    const climbY = s.climbY + Math.sign(left) * Math.min(Math.abs(left), (speed * go) / longer), around = s.around + (across * go) / girth;
    const next = { ...s, spin, climbY: Math.abs(s.climbTo - climbY) < 1e-6 ? s.climbTo : climbY, around };
    return around === s.around ? next : atFoot(next, trunk, around, c, P.mountR);
  }
}

/** Where a climbing squirrel is drawn: belly on the bark at its height, body along the bark, eased round a quarter circle from the ground. Writes instance i. */
export function writeClimber(out: Float32Array, i: number, s: Squirrel, R: number, scale: number): void {
  const trunk = s.tree!.trunk!, a = Math.min(Math.PI / 2, s.climbY / R), h = s.foot + climbHeight(s.climbY, R), o = i * 16, ca = Math.cos(a), sa = Math.sin(a);
  barkPoint(trunk, h + 0.12, s.around, p1);
  barkPoint(trunk, h - 0.12, s.around, p2);
  climberAt(trunk, s.foot, s.climbY, s.around, R, p0);
  let ox = p0.x - axis.x, oz = p0.z - axis.z, l = Math.hypot(ox, oz) || 1; // level direction away from the trunk
  ox /= l; oz /= l;
  let tx = p1.x - p2.x, ty = p1.y - p2.y, tz = p1.z - p2.z; l = Math.hypot(tx, ty, tz);
  tx = (tx / l) * sa - ox * ca; ty = (ty / l) * sa; tz = (tz / l) * sa - oz * ca; l = Math.hypot(tx, ty, tz); // the way up: toward the trunk at the ground, along the bark above
  tx /= l; ty /= l; tz /= l;
  let ux = ox * sa, uy = ca, uz = oz * sa; // the squirrel's back
  const k = ux * tx + uy * ty + uz * tz;
  ux -= k * tx; uy -= k * ty; uz -= k * tz; l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
  const rx = uy * tz - uz * ty, ry = uz * tx - ux * tz, rz = ux * ty - uy * tx; // right of the way up, seen from its back
  const spin = -s.spin * trunk.hand, cs = Math.cos(spin), sn = Math.sin(spin);
  out[o] = (rx * cs - tx * sn) * scale; out[o + 1] = (ry * cs - ty * sn) * scale; out[o + 2] = (rz * cs - tz * sn) * scale; out[o + 3] = 0;
  out[o + 4] = ux * scale; out[o + 5] = uy * scale; out[o + 6] = uz * scale; out[o + 7] = 0;
  out[o + 8] = (tx * cs + rx * sn) * scale; out[o + 9] = (ty * cs + ry * sn) * scale; out[o + 10] = (tz * cs + rz * sn) * scale; out[o + 11] = 0;
  out[o + 12] = p0.x; out[o + 13] = p0.y; out[o + 14] = p0.z; out[o + 15] = 1;
}

export interface BirdParams {
  radiusMin: number; radiusMax: number; speedMin: number; speedMax: number; altMin: number; altMax: number; flapHz: number; minElevDeg: number;
}
export interface BirdPose { x: number; y: number; z: number; yaw: number; flap: number }

/** Bird i of n circling (cx, cz) at time t. flap is a wing height scale from -0.6 (down) to 1 (up). */
export function birdPose(i: number, t: number, cx: number, cz: number, P: BirdParams): BirdPose {
  const r = lerp(P.radiusMin, P.radiusMax, hash(i, 1)), w = lerp(P.speedMin, P.speedMax, hash(i, 2));
  const a = hash(i, 3) * Math.PI * 2 + w * t;
  const wing = Math.sin(t * P.flapHz * Math.PI * 2 + hash(i, 4) * 6.28);
  return {
    x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r,
    y: lerp(P.altMin, P.altMax, hash(i, 5)) + Math.sin(t * 0.3 + i) * 2,
    yaw: Math.atan2(-Math.sin(a), Math.cos(a)), // heading along the counter-clockwise tangent
    flap: 0.2 + 0.8 * wing,
  };
}

/** Birds fly only in daylight. */
export const birdsAbroad = (elevationDeg: number, P: BirdParams): boolean => elevationDeg > P.minElevDeg;

export interface Leaf { x: number; y: number; z: number; phase: number; color?: TreeLite["color"] }
export interface LeafParams { fallSpeed: number; sway: number }

/** New leaf in a tree's crown. startFrac 1 is the crown top, smaller starts lower (used to stagger the first batch). */
export function spawnLeaf(tree: TreeLite, baseY: number, rng: Rng, startFrac = 1): Leaf {
  const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * tree.crownRadius;
  return { x: tree.x + Math.cos(a) * r, z: tree.z + Math.sin(a) * r, y: baseY + tree.height * 0.8 * startFrac, phase: rng() * 6.28, color: tree.color };
}

/** Drift and fall. landed is true once the leaf reaches groundY. */
export function stepLeaf(l: Leaf, dt: number, groundY: number, P: LeafParams): { leaf: Leaf; landed: boolean } {
  const phase = l.phase + dt * 2.5, y = l.y - P.fallSpeed * dt;
  return {
    leaf: { ...l, x: l.x + Math.cos(phase) * P.sway * dt, z: l.z + Math.sin(phase * 1.3) * P.sway * dt, y, phase },
    landed: y <= groundY,
  };
}
