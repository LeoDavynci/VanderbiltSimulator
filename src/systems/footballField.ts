// What is on the turf besides the players: the line of scrimmage and the first down line, and the ball in a hand, in the air, on the ground and off a foot.
import { Color3, MeshBuilder, StandardMaterial, type AbstractMesh, type Mesh, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { goalYaw, toWorld, type Spot } from "../modes/kick";
import { Football } from "../props/football";
import { KickFlight } from "../props/kickFlight";
import { FIELD_YAW, groundWorld, type Ground, type Heading, type Point } from "../sim/footballView";

const G = CONFIG.football.game, F = CONFIG.stadium.field, TURF = CONFIG.fieldGoal.turfY, R = CONFIG.fieldGoal.ball.radius;

/** A punt on its way: from the foot to where it comes down, u from 0 to 1. y from the turf. */
export function puntAt(from: Ground, to: Ground, u: number): { at: Ground; y: number } {
  return { at: { e: from.e + (to.e - from.e) * u, n: from.n + (to.n - from.n) * u }, y: 4 * G.punt.peak * u * (1 - u) + (1 - u) * 0.9 + u * R };
}

export class FootballField {
  private readonly lines: Mesh[];
  private readonly ball: Football;
  private readonly drawn = { x: 0, y: 0, z: 0 };
  private readonly off = { x: 0, y: 0, z: 0 }; // from where the ball really is, for a moment after it changes hands
  private how = "";
  private spin = 0;
  private flight: { kick: KickFlight; struck: number } | null = null;
  private teed = false;

  constructor(private readonly scene: Scene, private readonly floorAt: (x: number, z: number) => number, private readonly through: AbstractMesh) {
    this.lines = [G.marks.scrimmage, G.marks.first].map(([r, g, b], i) => {
      const mesh = MeshBuilder.CreateGround(i ? "football_first" : "football_scrimmage", { width: F.wEast - F.wWest, height: G.marks.width }, scene), mat = new StandardMaterial(mesh.name, scene);
      mat.disableLighting = true;
      mat.emissiveColor = new Color3(r, g, b);
      mat.alpha = G.marks.alpha;
      mesh.material = mat;
      mesh.rotation.y = FIELD_YAW;
      mesh.isPickable = false;
      return mesh;
    });
    this.ball = new Football(scene);
  }

  /** Both in meters north of the south goal line, null hides one. */
  mark(scrimmage: number | null, first: number | null): void {
    [scrimmage, first].forEach((n, i) => {
      const mesh = this.lines[i]!;
      mesh.setEnabled(n !== null);
      if (n === null) return;
      const { x, z } = groundWorld({ e: 0, n });
      mesh.position.set(x, TURF + G.marks.lift, z);
    });
  }

  /** The ball at a place in the world. how: a word for what it is doing, so that it glides when that changes. along: the way its point goes. */
  put(at: Point, along: Point, how: "hand" | "pass" | "ground" | "loose" | "punt", who: number, dt: number): void {
    this.teed = false;
    const key = `${how} ${who}`, d = this.drawn, o = this.off;
    if (key !== this.how) {
      const jump = Math.hypot(d.x - at.x, d.y - at.y, d.z - at.z);
      if (this.how && jump < G.ballGlideM) { o.x = d.x - at.x; o.y = d.y - at.y; o.z = d.z - at.z; } else o.x = o.y = o.z = 0;
      this.how = key;
    }
    const k = Math.exp(-G.ballEase * dt);
    o.x *= k; o.y *= k; o.z *= k;
    d.x = at.x + o.x; d.y = Math.max(TURF + R, at.y + o.y); d.z = at.z + o.z;
    this.spin = how === "pass" ? (this.spin + G.spiral * dt) % (Math.PI * 2) : how === "ground" ? 0 : this.spin;
    this.ball.put(d, along, this.spin, TURF, how === "pass" || how === "punt");
  }

  /** On the tee for a kick of side heading. spot as in src/modes/kick.ts. */
  tee(h: Heading, spot: Spot): void {
    const end = h > 0 ? 1 : -1;
    if (this.flight || this.teed) return;
    const post = toWorld(end, { x: 0, z: 0 });
    this.ball.frame(post.x, TURF, post.z, goalYaw(end));
    this.ball.place(spot);
    this.teed = true;
  }
  kick(h: Heading, spot: Spot, needle: number, seed: number): void {
    this.flight = { kick: new KickFlight(this.scene, { end: h > 0 ? 1 : -1, x: spot.x, z: spot.z, needle }, seed, TURF, this.floorAt, this.through), struck: 0 };
  }
  /** One frame of a kick in the air. Says what it hit. */
  fly(dt: number): { hit: "post" | "bar" | null; speed: number; at: Point; y: number } | null {
    const f = this.flight;
    if (!f) return null;
    f.kick.advance(dt);
    this.ball.show(f.kick.drawn, f.kick.floor);
    const now = f.kick.f, hit = now.hits > f.struck ? (now.doink === "bar" ? "bar" : "post") : null;
    f.struck = now.hits;
    return { hit, speed: now.hitSpeed, at: f.kick.at, y: now.p.y };
  }
  /** The kick is over: the ball is wherever it is told to be next. */
  endKick(): void {
    if (!this.flight && !this.teed) return;
    this.flight = null; this.teed = false; this.how = "";
    this.ball.frame(0, 0, 0, 0);
  }
  /** The next place is a jump, not a glide. */
  jump(): void { this.how = ""; }

  dispose(): void { this.ball.dispose(); for (const m of this.lines) m.dispose(false, true); }
}
