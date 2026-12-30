import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { buildRouteGraph, findRoute, fixOnRoute, shouldReroute, trimRoute, type Pt, type RouteGraph, type RouteWay } from "./routeMath";

const R = CONFIG.ui.route;

/** The route as the map draws it: the part still ahead, starting at the player. */
export interface RouteView {
  pts: readonly Pt[];
  /** False when it is only a straight line, because no way is near an end or the two are not connected. */
  routed: boolean;
}

/**
 * The golden GPS line to the waypoint. It listens to "waypointChanged", searches the road, sidewalk and steps network when a waypoint is set,
 * trims the line to the player as they move and searches again when they stray more than offRouteM from it (never more often than minRerouteSec).
 * The graph is built once, on the first search. Map views read `current`; nothing here is drawn.
 */
export class Route implements System {
  private ways: readonly RouteWay[] | null = null;
  private graph: RouteGraph | null = null;
  private goal: Pt | null = null;
  private full: Pt[] = [];
  private routed = false;
  private view: RouteView | null = null;
  private sinceSec = 0;
  private shownAt: Pt = [Infinity, Infinity];
  /** How long the last graph build and search took, in ms, for the debug overlay and tests. */
  buildMs = 0; searchMs = 0; searches = 0;

  constructor(events: EventBus, private readonly pos: () => { x: number; z: number }, private readonly active: () => boolean = () => true) {
    events.on("waypointChanged", ({ waypoint }) => {
      if (!waypoint) { this.goal = null; this.full = []; this.view = null; return; }
      this.goal = [waypoint.x, waypoint.z];
      this.search();
    });
  }

  /** The ways to route over (paths.json). Safe to call after a waypoint is already set: the line is searched again. */
  setWays(ways: readonly RouteWay[]): void {
    this.ways = ways; this.graph = null;
    if (this.goal) this.search();
  }

  get current(): RouteView | null { return this.view; }

  /** The way between two places over the same ways, or a straight line. For someone who walks it themselves, such as a tour guide. */
  plan(from: Pt, to: Pt): readonly Pt[] {
    if (!this.graph && this.ways) this.graph = buildRouteGraph(this.ways, R.kinds, R.joinM);
    return this.graph ? findRoute(this.graph, from, to, R.snapM).points : [from, to];
  }

  private search(): void {
    const goal = this.goal;
    if (!goal) return;
    const p = this.pos(), from: Pt = [p.x, p.z];
    this.sinceSec = 0;
    if (!this.graph && this.ways) { const t = performance.now(); this.graph = buildRouteGraph(this.ways, R.kinds, R.joinM); this.buildMs = performance.now() - t; }
    const t0 = performance.now();
    const r = this.graph ? findRoute(this.graph, from, goal, R.snapM) : { points: [from, goal] as Pt[], routed: false };
    this.searchMs = performance.now() - t0; this.searches++;
    this.full = r.points; this.routed = r.routed;
    this.refresh(p.x, p.z, true);
  }

  /** Rebuild the shown line from the player's spot on the full route. */
  private refresh(x: number, z: number, force: boolean): number {
    if (!force && Math.hypot(x - this.shownAt[0], z - this.shownAt[1]) < R.trimStepM) return 0;
    const fix = fixOnRoute(this.full, x, z), ahead = trimRoute(this.full, fix);
    this.shownAt = [x, z];
    this.view = { pts: fix.off > 1 ? [[x, z], ...ahead] : ahead, routed: this.routed }; // the line always starts at the player
    return fix.off;
  }

  update(dt: number): void {
    if (!this.goal || !this.active()) return;
    this.sinceSec += dt;
    const p = this.pos(), off = this.refresh(p.x, p.z, false);
    if (shouldReroute(off || fixOnRoute(this.full, p.x, p.z).off, this.sinceSec, R.offRouteM, R.minRerouteSec)) this.search();
  }
}
