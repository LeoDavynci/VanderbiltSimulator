// Pure: what the spikeball player sees: where the camera turns and the words on the bar, which is the volleyball one (src/ui/volleyHud.ts).
// Same frame as spikeballSim.ts. No Babylon imports so Vitest can run it.
import { CONFIG } from "../core/config";
import type { VolleyView } from "./volleyView";

const S = CONFIG.spikeball, C = S.cam;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Looking in over the net from me, a little toward the ball, and aside so that our own back is not in front of the net. hold: how much the camera may turn, 0 right by the net, where the way in spins round. */
export function netwardGaze(ball: { x: number; z: number; h: number }, me: { x: number; z: number }): { yaw: number; pitch: number; hold: number } {
  const r = Math.hypot(me.x, me.z);
  return { yaw: Math.atan2(ball.x * C.ballShare - me.x, ball.z * C.ballShare - me.z) - C.aside, pitch: Math.min(C.pitchMax, C.pitch + Math.max(0, ball.h - 1) * C.pitchPerM), hold: clamp((r - C.nearM) / (C.farM - C.nearM), 0, 1) };
}

export interface SpikeNow {
  phase: "serve" | "toss" | "rally" | "dead" | "back"; touch: boolean; // touch: on a phone, so name its buttons
  mineToServe: boolean; ourServe: boolean; receiving: boolean; back: boolean; second: boolean; charge: number; zone: VolleyView["zone"]; // back: far enough from the net to serve. charge: -1 when not held
  yours: boolean; now: boolean; touchNo: number; near: boolean; // now: a hit would connect. touchNo: 0 when it is theirs. near: the ball is close enough to the net to smash
  you: number; them: number; said: Pick<VolleyView, "title" | "tone" | "hint"> | null; // said: how the last point went
}

/** The one thing to do right now, in as few words as fit. */
export function spikeballView(s: SpikeNow): VolleyView {
  const click = s.touch ? "tap HIT" : "click", Click = s.touch ? "Tap HIT" : "Click", hold = s.touch ? "Hold HIT" : "Hold click";
  const base = { power: null, zone: null, you: s.you, them: s.them, text: `First to ${S.points}, by 2` };
  const say = (title: string, hint: string, tone: VolleyView["tone"] = "", more: Partial<VolleyView> = {}): VolleyView => ({ ...base, title, hint, tone, ...more });
  if (s.said && (s.phase === "dead" || s.phase === "back")) return { ...base, ...s.said };
  if (s.phase === "dead" || s.phase === "back") return say("Point over", "Next serve coming up");
  if (s.phase === "toss") return say(s.mineToServe ? "Serving" : s.ourServe ? "Your team serves" : "Here it comes", s.receiving ? "This one is yours to return" : "");
  if (s.phase === "serve") {
    if (!s.mineToServe) return s.ourServe ? say("Your team serves", "Get ready on the other side") : s.receiving ? say("Their serve, to you", "Stand opposite the server") : say("Their serve", "Your partner takes this one");
    if (!s.back) return say("Your serve", "Step back from the net");
    const more = { power: Math.max(0, s.charge), zone: s.zone, text: s.second ? "Second try" : "Your serve" };
    if (!s.zone) return say("Face the net", "", "bad", more);
    if (s.charge < 0) return say(`${hold} to serve`, "", "", more);
    return s.charge < s.zone.from ? say("Keep holding", "", "", more) : s.charge <= s.zone.to ? say("Let go now!", "", "good", more) : say("Too far", "", "bad", more);
  }
  const text = s.touchNo ? `Touch ${s.touchNo} of 3` : base.text;
  if (s.yours) {
    const smash = s.touchNo === 3 || (s.touchNo === 2 && s.near), todo = s.touchNo === 1 ? "Pop it up to your partner" : smash ? "Smash it onto the net" : "Too far out, set your partner";
    return s.now ? say(`${Click} now!`, todo, "good", { text }) : say(smash ? "Your smash" : "Your ball", `Run to the gold ring, then ${click}`, "", { text });
  }
  return s.touchNo ? say("Partner has it", "Stay close, it is coming to you", "", { text }) : say("Over to them", "Get across from the ball", "", { text });
}
