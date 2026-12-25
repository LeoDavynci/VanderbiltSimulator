// Pure: what the volleyball player sees. Where the camera turns to keep the ball in view, where a hit goes when nobody aims it, and the words on the bar.
// Same court frame as volleySim.ts. No Babylon imports so Vitest can run it.
import { CONFIG } from "../core/config";
import { sideSign, type Aim, type Side } from "./volleySim";

const V = CONFIG.lawnGames.volley, C = V.cam, EDGE = V.width / 2;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** The bar over the hotbar (src/ui/volleyHud.ts). power: 0..1 of a serve, null when it is not ours to serve. zone: the powers that land in, null when none do. */
export interface VolleyView {
  title: string; tone: "" | "good" | "bad"; hint: string;
  power: number | null; zone: { from: number; to: number } | null;
  you: number; them: number; text: string;
}

/** Which way to look from me to see the ball: yaw in the court frame, and pitch. Close to the ball it looks past it, over the net, so a ball straight overhead does not spin the view. */
export function ballGaze(ball: { u: number; v: number; h: number }, me: { u: number; v: number; eye: number }, side: Side): { yaw: number; pitch: number } {
  const du = ball.u - me.u, dv = ball.v - me.v, d = Math.hypot(du, dv), lead = C.lead * Math.max(0, 1 - d / C.leadFar);
  return { yaw: Math.atan2(du, dv - sideSign(side) * lead), pitch: clamp(Math.atan2(ball.h - me.eye, Math.max(1, d)) * C.pitchShare, C.pitchMin, C.pitchMax) };
}

/** Looking straight over the net, to serve. */
export const netGaze = (side: Side): { yaw: number; pitch: number } => ({ yaw: side ? Math.PI : 0, pitch: C.pitchRest });

/** How hard the camera turns by itself, 0..1: not at all just after the mouse moved, then back up to full. */
export const camShare = (idleSec: number): number => clamp((idleSec - C.holdSec) / C.blendSec, 0, 1);

/** Where a hit goes while the camera is steering: deep and inside the lines, to the left (-1) or right (1) corner if a side is held. */
export function autoAim(ball: { u: number; v: number }, side: Side, steer: number): Aim {
  const over = -sideSign(side), in_ = EDGE - C.aimInside, u = steer ? over * Math.sign(steer) * in_ : clamp(ball.u, -in_, in_);
  return { du: u - ball.u, dv: over * V.aim.deep - ball.v, down: V.aim.level };
}

export interface VolleyNow {
  phase: "serve" | "rally" | "dead"; touch: boolean; // touch: on a phone, so name its buttons
  mineToServe: boolean; ourServe: boolean; tossed?: boolean; behind: boolean; charge: number; zone: VolleyView["zone"]; // tossed: the ball is up for our serve. behind: at the end line. charge: -1 when not held
  yours: boolean; ours: boolean; now: boolean; touchNo: number; spike: boolean; jumping: boolean; out: boolean; // ours: coming down on our side. now: a hit would connect. out: about to land out off the other team
  you: number; them: number; said: Pick<VolleyView, "title" | "tone" | "hint"> | null; // said: how the last point went
}

/** The one thing to do right now, in as few words as fit. */
export function volleyView(s: VolleyNow): VolleyView {
  const click = s.touch ? "tap HIT" : "click", Click = s.touch ? "Tap HIT" : "Click", hold = s.touch ? "Hold HIT" : "Hold click";
  const base = { power: null, zone: null, you: s.you, them: s.them, text: `First to ${V.points}` };
  const say = (title: string, hint: string, tone: VolleyView["tone"] = "", more: Partial<VolleyView> = {}): VolleyView => ({ ...base, title, hint, tone, ...more });
  if (s.phase === "dead") return s.said ? { ...base, ...s.said } : say("Point over", "Next serve coming up");
  if (s.phase === "serve") {
    if (!s.mineToServe) return s.ourServe ? say("Your team serves", "Get ready near the net") : say("Their serve", "Get ready, stay in the middle");
    if (s.tossed) return say("Your serve", "Up it goes");
    if (!s.behind) return say("Your serve", "Step back to the end line");
    const more = { power: Math.max(0, s.charge), zone: s.zone, text: "Your serve" };
    if (!s.zone) return say("Face the net", "", "bad", more);
    if (s.charge < 0) return say(`${hold} to serve`, "", "", more);
    return s.charge < s.zone.from ? say("Keep holding", "", "", more) : s.charge <= s.zone.to ? say("Let go now!", "", "good", more) : say("Too far", "", "bad", more);
  }
  const text = s.ours && s.touchNo <= 3 ? `Touch ${s.touchNo} of 3` : base.text;
  if (s.yours) {
    if (s.out) return say("Let it go", "It is going out", "good", { text });
    if (s.spike) return s.now && s.jumping ? say(`${Click} now!`, "Spike it", "good", { text }) : say("Your spike", `Jump at the gold ring, then ${click}`, "", { text });
    if (s.now) return say(`${Click} now!`, s.touchNo === 1 ? "Bump it to a teammate" : s.touchNo === 2 ? "Set it up" : "Send it over", "good", { text });
    return say("Your ball", `Run to the gold ring, then ${click}`, "", { text });
  }
  if (s.out) return say("Let it go", "It is going out", "good", { text });
  if (s.ours && s.touchNo > 3) return say("Not over", "It is coming down on your side", "bad");
  return s.ours ? say("Teammate has it", "Get near the net for a spike", "", { text }) : say("Over to them", "Get back in the middle", "", { text });
}
