import { Mesh, MeshBuilder, Vector3, VertexData, type Scene } from "@babylonjs/core";
import { courtFloor, HOOP_SITES } from "../../shared/basketballHoops";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { merge, paint, vertexColorMaterial } from "../player/avatar";
import type { Colliders } from "../props/colliders";
import { HOOP_BARS, type Hoop } from "../sim/ballPhysics";
import { HoopNet, netCords, netKnots } from "../sim/hoopNet";
import { PropSet } from "../systems/crowdProps";
import { beaconMesh } from "../systems/waypointBeacon";

const B = CONFIG.basketball, H = B.hoop, C = B.colors;
const INDOOR = [...new Set(HOOP_SITES.flatMap((s) => s.indoor ?? []))];
type RGB = readonly [number, number, number];

/** The whole hoop but the net, as one mesh. Origin mid ring, +z into play, built from the same shapes the ball bounces off. */
function hoopMesh(scene: Scene): Mesh {
  const bars = HOOP_BARS.map(([a, b, r], i) => paint(MeshBuilder.CreateTube("bar", { path: [new Vector3(a.x, a.y, a.z), new Vector3(b.x, b.y, b.z)], radius: r, tessellation: i ? 8 : 12, cap: Mesh.CAP_ALL }, scene), i === 3 ? C.ring : C.pole));
  const back = -H.ringR - H.boardGap, mid = H.boardH / 2 - H.boardDrop;
  const box = (w: number, h: number, d: number, c: RGB, x: number, y: number, z: number): Mesh => paint(MeshBuilder.CreateBox("part", { width: w, height: h, depth: d }, scene), c, x, y, z);
  /** A painted outline on the face of the board. */
  const frame = (w: number, h: number, line: number, y: number): Mesh[] => [1, -1].flatMap((s) => [
    box(w, line, H.paint, C.line, 0, y + s * (h - line) / 2, back + H.paint / 2), box(line, h - line * 2, H.paint, C.line, s * (w - line) / 2, y, back + H.paint / 2)]);
  const ring = MeshBuilder.CreateTorus("ring", { diameter: H.ringR * 2, thickness: H.tube * 2, tessellation: H.ringSides }, scene);
  return merge([...bars,
    box(H.boardW, H.boardH, H.boardT, C.board, 0, mid, back - H.boardT / 2),
    ...frame(H.boardW, H.boardH, H.line, mid), ...frame(H.squareW, H.squareH, H.line, H.squareH / 2),
    box(0.16, 0.14, 0.02, C.ring, 0, -0.02, back + 0.01), // the plate the ring is bolted to
    box(0.3, 0.7, 0.03, C.pole, 0, mid, back - H.boardT - 0.015), // what the arms hold the board by
    paint(ring, C.ring),
  ], "basketballHoop", vertexColorMaterial(scene, "basketballHoop"));
}

/** Every cord as a thin three sided stick: six corners each, into out. */
function cordCorners(knots: Float32Array, cords: readonly number[], out: Float32Array): void {
  const r = B.net.cord;
  for (let i = 0, o = 0; i < cords.length; i += 2) {
    const a = cords[i]! * 3, b = cords[i + 1]! * 3;
    // Two directions across the cord: level and round the ring, and the rest of the way.
    const ux = knots[b]! - knots[a]!, uy = knots[b + 1]! - knots[a + 1]!, uz = knots[b + 2]! - knots[a + 2]!, flat = Math.hypot(ux, uz) || 1, len = Math.hypot(flat, uy) || 1;
    const sx = uz / flat, sz = -ux / flat, tx = -uy * sz / len, ty = (ux * sz - uz * sx) / -len, tz = uy * sx / len;
    for (const e of [a, b]) for (let k = 0; k < 3; k++) {
      const c = Math.cos(k * 2.0944) * r, s = Math.sin(k * 2.0944) * r;
      out[o++] = knots[e]! + sx * c + tx * s; out[o++] = knots[e + 1]! + ty * s; out[o++] = knots[e + 2]! + sz * c + tz * s;
    }
  }
}

function netMesh(scene: Scene, name: string, updatable: boolean): Mesh {
  const cords = netCords(), n = cords.length / 2, corners = new Float32Array(n * 18), vd = new VertexData(), m = new Mesh(name, scene);
  cordCorners(netKnots(), cords, corners);
  vd.positions = corners;
  vd.normals = Array.from({ length: n * 18 }, (_, i) => (i % 3 === 1 ? 1 : 0)); // lit from above all round, so white cord never goes black
  vd.colors = Array.from({ length: n * 6 }, () => [...C.net, 1]).flat();
  vd.indices = Array.from({ length: n }, (_, c) => [0, 1, 2].flatMap((k) => { const j = (k + 1) % 3, o = c * 6; return [o + k, o + j, o + k + 3, o + j, o + j + 3, o + k + 3]; })).flat();
  vd.applyToMesh(m, updatable);
  const mat = vertexColorMaterial(scene, name);
  mat.backFaceCulling = false;
  m.material = mat;
  m.isPickable = false;
  m.layerMask = CONFIG.render.sharedLayerMask;
  return m;
}

interface LiveNet { readonly mesh: Mesh; readonly net: HoopNet; at: number; moved: boolean } // at: which hoop it hangs on, or -1. moved: a ball was at it this frame

/** Every hoop on the map: one mesh and one net, drawn as many times as there are hoops near, plus a live net for each hoop being shot at. */
export class BasketballHoops implements System {
  /** Middle of the ring and facing of each hoop, for the ball and for whoever shoots. */
  readonly hoops: readonly Hoop[];
  /** The gold halo in front of each hoop, where a game starts, on the floor. */
  readonly starts: readonly { x: number; y: number; z: number; yaw: number }[];
  halos = true; // drawn while a game could be started
  private readonly frames: PropSet;
  private readonly nets: PropSet;
  private readonly rings: PropSet;
  private readonly live: LiveNet[] = []; // made as they are needed
  private readonly corners = new Float32Array(netCords().length * 9);
  private wait = 0;

  /** floorAt: the ground, paving included. baseOf: the base height of a building by id, or null when it is not there. */
  constructor(private readonly scene: Scene, private readonly floorAt: (x: number, z: number) => number, baseOf: (id: string) => number | null, colliders: Colliders, private readonly at: () => { x: number; y: number; z: number }) {
    this.hoops = HOOP_SITES.map(({ x, z, yaw, court, indoor }) => {
      const rx = x + Math.sin(yaw) * H.overhang, rz = z + Math.cos(yaw) * H.overhang, base = court ? baseOf(court.building) : null;
      if (indoor) return { x: rx, y: indoor.y + H.height, z: rz, yaw, hung: true };
      const floor = court && base !== null ? base + court.y : floorAt(rx, rz);
      colliders.add({ x, z, r: H.poleR, y0: floor - H.sunk, h: H.height + H.sunk + H.armHigh });
      return { x: rx, y: floor + H.height, z: rz, yaw };
    });
    this.starts = this.hoops.map((h) => { const x = h.x + Math.sin(h.yaw) * B.haloM, z = h.z + Math.cos(h.yaw) * B.haloM; return { x, y: this.floorUnder({ x, y: h.y, z }), z, yaw: 0 }; });
    this.rings = new PropSet(beaconMesh(scene, B.halo), this.starts.length);
    this.frames = new PropSet(hoopMesh(scene), this.hoops.length);
    this.nets = new PropSet(netMesh(scene, "basketballNet", false), this.hoops.length);
    this.refresh();
  }

  /** The floor under a ball: of the indoor court it is in, or the ground outside. */
  floorUnder(p: { x: number; y: number; z: number }): number {
    const c = INDOOR.find((i) => Math.abs(p.y - i.y) < H.indoorUp);
    return c ? courtFloor(c, p.x, p.z) : this.floorAt(p.x, p.z);
  }

  update(dt: number): void {
    this.wait -= dt;
    if (this.wait <= 0) this.refresh();
    this.settle(dt);
    this.rings.mesh.setEnabled(this.halos && this.rings.mesh.thinInstanceCount > 0);
  }

  private refresh(): void {
    this.wait = H.pollSec;
    const p = this.at(), seen = (h: { x: number; y: number; z: number }): boolean => Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) < H.drawM, near = this.hoops.filter(seen);
    this.frames.set(near.filter((h) => !h.hung));
    this.rings.set(this.starts.filter(seen).map((s) => ({ ...s, y: s.y + B.halo.height / 2 - B.halo.sink })));
    this.nets.set(near.filter((h) => !this.live.some((l) => this.hoops[l.at] === h)));
    for (const s of [this.frames, this.nets]) s.mesh.setEnabled(s.mesh.thinInstanceCount > 0);
  }

  /** Moves the net of the hoop a ball is at, if it is at one. Called for every ball in play, after update. */
  swing(dt: number, ball: { x: number; y: number; z: number }): void {
    const at = this.hoops.findIndex((h) => Math.hypot(h.x - ball.x, h.z - ball.z) < H.overhang && Math.abs(h.y - ball.y) < 2), h = this.hoops[at];
    if (!h) return;
    let l = this.live.find((n) => n.at === at) ?? this.live.find((n) => n.at < 0);
    if (!l) {
      if (this.live.length >= B.net.live) return;
      this.live.push(l = { mesh: netMesh(this.scene, `basketballNetLive${this.live.length}`, true), net: new HoopNet(), at: -1, moved: false });
      l.mesh.setEnabled(false);
    }
    if (l.moved) return; // shortcut: of two balls in one net only the first pushes it, sum them up if players shoot at one hoop together a lot
    const dx = ball.x - h.x, dz = ball.z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw);
    l.moved = true;
    l.net.update(dt, { x: dx * c - dz * s, y: ball.y - h.y, z: dx * s + dz * c });
    if (l.net.still) return;
    if (l.at < 0) {
      l.at = at;
      l.mesh.position.set(h.x, h.y, h.z);
      l.mesh.rotation.y = h.yaw;
      l.mesh.setEnabled(true);
      this.refresh();
    }
    this.draw(l);
  }

  private draw(l: LiveNet): void {
    cordCorners(l.net.knots, l.net.cords, this.corners);
    l.mesh.updateVerticesData("position", this.corners);
  }

  /** The nets no ball was at in the last frame swing out, and then hang with the others again. */
  private settle(dt: number): void {
    for (const l of this.live) {
      const moved = l.moved;
      l.moved = false;
      if (moved || l.at < 0) continue;
      l.net.update(dt, null);
      this.draw(l);
      if (!l.net.still) continue;
      l.at = -1;
      l.mesh.setEnabled(false);
      this.refresh();
    }
  }

  dispose(): void { this.frames.dispose(); this.nets.dispose(); this.rings.dispose(); for (const l of this.live) l.mesh.dispose(); }
}
