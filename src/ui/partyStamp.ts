// A big stamp across the screen with paper flying off it, for the best thing that can happen in a game: a perfect kick, eight seconds on the bull.
import { el, uiRoot } from "./dom";

const PARTY = 36; // pieces of confetti
/** calm: no paper and no bounce, for "Reduce camera motion". */
export function partyStamp(title: string, calm: boolean): void {
  const party = el("div", calm ? "u-kick-party calm" : "u-kick-party", "", uiRoot());
  party.setAttribute("aria-hidden", "true"); // the call is read out from the title
  el("b", "", title, party);
  if (!calm) for (let i = 0; i < PARTY; i++) {
    const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 30, s = el("i", "", "", party).style;
    s.setProperty("--x", `${(Math.cos(a) * r).toFixed(1)}vw`);
    s.setProperty("--y", `${(Math.sin(a) * r * 0.6 - 8).toFixed(1)}vh`);
    s.setProperty("--spin", `${Math.round(Math.random() * 900 - 450)}deg`);
    s.setProperty("--hue", String(Math.floor(Math.random() * 6) * 55));
  }
  setTimeout(() => party.remove(), 2200);
}
