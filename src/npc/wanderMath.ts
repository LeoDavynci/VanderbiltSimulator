// Pure: an NPC that strolls the sidewalks, a short walk at a time with a rest between. No engine imports.
import { nearestNode, nodesWithin, shortestPath, type Graph, type Pt } from "../props/sidewalkGraph";
import { alongPath } from "./myNpcMath";

export interface WanderTuning { speed: number; idleMin: number; idleMax: number; rangeM: number; nodeM: number; turnRate: number }

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class Wanderer {
  private route: readonly Pt[] | null = null;
  private len = 0;
  private walked = 0;
  private rest = 0;
  speed = 0;

  /** rnd: a source of numbers in [0, 1), so a test can fix the stroll. */
  constructor(public x: number, public z: number, public yaw: number, private graph: Graph | null, private K: WanderTuning, private rnd: () => number = Math.random) {
    this.rest = this.nap();
  }

  private nap(): number { return this.K.idleMin + this.rnd() * (this.K.idleMax - this.K.idleMin); }

  /** A route from here to a sidewalk spot within rangeM, or null when no walk is near enough or nothing else is in reach. */
  private plan(): readonly Pt[] | null {
    const g = this.graph;
    if (!g) return null;
    const a = nearestNode(g, this.x, this.z, this.K.nodeM);
    if (a < 0) return null;
    const goals = nodesWithin(g, g.xs[a]!, g.zs[a]!, this.K.rangeM).filter((n) => n !== a);
    if (!goals.length) return null;
    const path = shortestPath(g, a, goals[Math.floor(this.rnd() * goals.length)]!);
    return path && path.length > 1 ? [[this.x, this.z], ...path.map((n): Pt => [g.xs[n]!, g.zs[n]!])] : null;
  }

  /** Move on by dt seconds. Walks the route, rests where it ends, then plans the next one. */
  step(dt: number): void {
    if (!this.route) {
      this.speed = 0;
      if ((this.rest -= dt) > 0) return;
      this.route = this.plan();
      if (!this.route) { this.rest = this.nap(); return; }
      this.len = this.route.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - this.route![i]![0], p[1] - this.route![i]![1]), 0);
      this.walked = 0;
    }
    this.walked = Math.min(this.len, this.walked + this.K.speed * dt);
    const at = alongPath(this.route, this.len > 0 ? this.walked / this.len : 1);
    this.x = at.x; this.z = at.z;
    this.yaw += Math.max(-this.K.turnRate * dt, Math.min(this.K.turnRate * dt, wrap(at.yaw - this.yaw))); // turn at corners rather than snap
    this.speed = this.K.speed;
    if (this.walked >= this.len) { this.route = null; this.rest = this.nap(); this.speed = 0; }
  }
}
