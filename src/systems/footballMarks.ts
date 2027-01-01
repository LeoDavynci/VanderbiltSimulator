// Painted on the turf for whoever holds the keys: a ring under their man, and before the snap the called play on offense, or his job on defense.
import { Color3, Mesh, StandardMaterial, VertexData, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { routeOf } from "../sim/footballAi";
import { TEAM_SIZE, YARD, type PlaySim } from "../sim/footballTypes";
import { FIELD_YAW, groundWorld, toGround, type Flat, type Ground, type Heading } from "../sim/footballView";

const G = CONFIG.football.game, M = G.job, TURF = CONFIG.fieldGoal.turfY;
/** Flat triangles on the ground, as e and n of each corner in turn. */
export type Corners = number[];

const quad = (out: Corners, a: Ground, b: Ground, c: Ground, d: Ground): void => { out.push(a.e, a.n, b.e, b.n, c.e, c.n, a.e, a.n, c.e, c.n, d.e, d.n); };
export function ringAt(at: Ground, inner: number, outer: number): Corners {
  const out: Corners = [], on = (k: number, r: number): Ground => { const a = (k / M.sides) * Math.PI * 2; return { e: at.e + Math.sin(a) * r, n: at.n + Math.cos(a) * r }; };
  for (let k = 0; k < M.sides; k++) quad(out, on(k, inner), on(k, outer), on(k + 1, outer), on(k + 1, inner));
  return out;
}
/** A way along the ground, starting and stopping short of whoever is there. dashed, or whole with a point at the end. */
export function pathOf(points: readonly Ground[], width: number, dashed: boolean, before: number): Corners {
  const out: Corners = [], w = width / 2;
  for (let k = 1; k < points.length; k++) {
    const from = points[k - 1]!, to = points[k]!, de = to.e - from.e, dn = to.n - from.n, len = Math.hypot(de, dn) || 1, last = k === points.length - 1, start = k > 1 ? -w : M.gap, end = last ? len - before : len;
    const at = (along: number, side: number): Ground => ({ e: from.e + (de * along + dn * side) / len, n: from.n + (dn * along - de * side) / len });
    const bar = (a: number, b: number): void => { if (b > a) quad(out, at(a, -w), at(b, -w), at(b, w), at(a, w)); };
    if (dashed) for (let a = start; a < end; a += M.dash * 2) bar(a, Math.min(end, a + M.dash));
    else bar(start, last ? end - M.head : end);
    if (dashed || !last) continue;
    const [tip, l, r] = [at(end, 0), at(end - M.head, -M.head * 0.6), at(end - M.head, M.head * 0.6)];
    out.push(l.e, l.n, tip.e, tip.n, r.e, r.n);
  }
  return out;
}
/** From one man to another, nothing when they stand face to face. */
export const lineTo = (from: Ground, to: Ground, dashed: boolean): Corners => (Math.hypot(to.e - from.e, to.n - from.n) < 2 * M.gap + M.head ? [] : pathOf([from, to], M.width, dashed, M.gap));
const strong = (c: Corners): Corners => [...c, ...c, ...c]; // laid down three times, so something this thin shows through the same faint paint

/** The called play of an offense that is lined up: the way of everyone who can catch it, and of the runner. */
export function playShape(p: PlaySim, h: Heading): { readonly routes: Corners; readonly carry: Corners } {
  const { offensePlay: { jobs, line }, on, hashX } = p.setup, routes: Corners = [], carry: Corners = [];
  jobs.forEach((job, i) => {
    const { x, z } = p.players[i]!, way = (points: readonly Flat[]): Ground[] => [{ x, z }, ...points].map((q) => toGround(h, q)), at = (dx: number, dz: number): Flat => ({ x: hashX + dx * YARD, z: (on + dz) * YARD });
    if (job.kind === "route") routes.push(...pathOf(way(routeOf(x, z, Math.sign(line[i]![0]) || 1, job.steps)), M.route.width, false, 0));
    if (job.kind === "carry") carry.push(...strong(pathOf(way([...(Math.abs(line[i]![0]) > M.run.wideYd ? [at(0, M.run.behindYd)] : []), at(job.dx, -0.5), at(job.dx * M.run.bend, M.run.pastYd)]), M.width, false, 0))); // as on the card: a receiver comes round behind the line
  });
  return { routes, carry };
}

/** The job of defender i (an index into the players) of a play that is lined up: the zone he keeps, the man he covers, or the way to the passer. */
export function jobShape(p: PlaySim, h: Heading, i: number, place: (i: number) => Ground): Corners {
  const { defensePlay, on, hashX } = p.setup, job = defensePlay.jobs[i - TEAM_SIZE],Z = CONFIG.football.ai.zone;
  if (!job) return [];
  if (job.kind !== "zone") return strong(lineTo(place(i), place(job.kind === "man" ? job.slot : 0), job.kind === "man"));
  const at: Flat = { x: job.x * YARD + (job.z >= Z.deepYd ? 0 : hashX * Z.shift), z: (on + job.z) * YARD }, r = job.r * YARD; // as guard() in footballAi.ts: short areas move over with the ball
  return [...ringAt(toGround(h, at), 0, r), ...ringAt(toGround(h, at), r - M.width, r)]; // the rim twice, so it shows
}

export class FootballMarks {
  private readonly ring: Mesh;
  private readonly job: Mesh; // yellow: your defender's job, or the runner's way
  private readonly routes: Mesh;
  private readonly shapes = new Map<Mesh, string>();

  constructor(scene: Scene) {
    const make = (name: string, color: readonly [number, number, number], alpha: number): Mesh => {
      const mesh = new Mesh(name, scene), mat = new StandardMaterial(name, scene), { x, z } = groundWorld({ e: 0, n: 0 });
      mat.disableLighting = true; mat.backFaceCulling = false;
      mat.emissiveColor = new Color3(...color); mat.alpha = alpha;
      mesh.material = mat;
      mesh.position.set(x, TURF + G.marks.lift + 0.01, z);
      mesh.rotation.y = FIELD_YAW;
      mesh.isPickable = false;
      mesh.alwaysSelectAsActiveMesh = true;
      mesh.setEnabled(false);
      return mesh;
    };
    this.ring = make("football_you", M.ring.color, M.ring.alpha);
    this.job = make("football_job", M.color, M.alpha);
    this.routes = make("football_routes", M.route.color, M.route.alpha);
    fill(this.ring, ringAt({ e: 0, n: 0 }, M.ring.inner, M.ring.outer));
  }

  /** under: where your man stands, null for none. job and routes: what jobShape and playShape said, empty for nothing. */
  show(under: Ground | null, job: Corners, routes: Corners): void {
    this.ring.setEnabled(!!under);
    if (under) { const { x, z } = groundWorld(under); this.ring.position.x = x; this.ring.position.z = z; }
    this.draw(this.job, job); this.draw(this.routes, routes);
  }
  private draw(mesh: Mesh, corners: Corners): void {
    mesh.setEnabled(corners.length > 0);
    const shape = corners.map((v) => v.toFixed(1)).join();
    if (!corners.length || shape === this.shapes.get(mesh)) return;
    this.shapes.set(mesh, shape);
    fill(mesh, corners);
  }

  dispose(): void { for (const m of [this.ring, this.job, this.routes]) m.dispose(false, true); }
}

function fill(mesh: Mesh, corners: Corners): void {
  const data = new VertexData(), n = corners.length / 2;
  data.positions = Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 0 : corners[Math.floor(i / 3) * 2 + (i % 3 ? 1 : 0)]!));
  data.indices = Array.from({ length: n }, (_, i) => i);
  data.applyToMesh(mesh, true);
}
