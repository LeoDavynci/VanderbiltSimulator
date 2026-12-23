import { CONFIG } from "../core/config";
import { goalYaw, kickDistance, ringOf, toWorld, zoneHalf } from "../modes/kick";
import type { KickEvent } from "../net/sports";
import { Football } from "../props/football";
import { KickFlight } from "../props/kickFlight";
import type { RemotePlayer } from "./remotePlayer";
import type { SportWorld } from "./remoteSports";

const K = CONFIG.fieldGoal;
type Fly = Extract<KickEvent, { a: "fly" }>;

/** Another player's football: on its tee, then the same flight they see. The run up and the swing come with their pose. */
export class RemoteKick {
  private readonly football: Football;
  private teed: Extract<KickEvent, { a: "tee" }> | null = null;
  private kick: Fly | null = null;
  private flight: KickFlight | null = null;
  private placed = false; // drawn on its tee

  constructor(private readonly w: SportWorld, like: Football) { this.football = new Football(w.scene, like); }

  receive(e: KickEvent, late: number): void {
    this.teed = e.a === "tee" ? e : null;
    this.placed = false;
    this.flight = this.kick = null;
    if (e.a === "walk") this.football.hide();
    if (e.a !== "fly") return;
    this.place(e);
    this.kick = e;
    this.flight = new KickFlight(this.w.scene, e, e.seed, K.turfY, this.w.floorAt, this.w.walker.body);
    const { v } = this.flight.f;
    if (!late) this.hear("kick", Math.hypot(v.x, v.y, v.z));
    for (let left = Math.min(late, CONFIG.remoteSports.catchUpSec); left > 0; left -= 0.1) this.flight.advance(Math.min(0.1, left));
  }

  private place(e: Extract<KickEvent, { x: number }>): void {
    const post = toWorld(e.end, { x: 0, z: 0 });
    this.football.frame(post.x, K.turfY, post.z, goalYaw(e.end));
    this.football.place(e);
  }

  away(): void { this.football.hide(); this.placed = false; this.flight = null; }

  update(dt: number, who: RemotePlayer): void {
    who.sport = null; // the kick is an emote
    if (this.teed && !this.placed) { this.place(this.teed); this.placed = true; }
    const b = this.flight, was = b?.f;
    if (!b || !was || !b.advance(dt)) return;
    this.football.show(b.drawn, b.floor);
    if (b.f.hits > was.hits) this.hear(b.f.doink === "bar" ? "bar" : "post", b.f.hitSpeed);
    if (!b.f.result || was.result) return;
    const k = this.kick!, perfect = ringOf(k.needle, zoneHalf(kickDistance(k), k.upright)) === "perfect";
    this.hear(b.f.result !== "good" ? "noGood" : perfect ? "perfect" : "good", 0);
  }

  private hear(what: "kick" | "bar" | "post" | "good" | "perfect" | "noGood", speed: number): void {
    const at = this.flight!.at, ear = this.w.walker.pose;
    this.w.audio.from(Math.hypot(at.x - ear.x, at.z - ear.z), () => this.w.audio.fieldGoal({ what, speed }));
  }

  dispose(): void { this.football.dispose(); }
}
