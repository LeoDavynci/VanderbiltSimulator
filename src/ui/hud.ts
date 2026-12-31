import "./ui.css";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { SaveData } from "../core/save";
import { el, uiRoot } from "./dom";
import { formatClock, formatDate } from "./format";
import { campusTime } from "../net/campusTime";
import { keyLabel } from "../core/input";
import { addQuestFound } from "./questHud";
import { hintId, hintsFor, type Hint, type HintCtx } from "./hintMath";
import { Minimap, type MapPose } from "./mapView";

export interface HudOptions { settings: SaveData["settings"]; pose: () => MapPose; weather: () => string; zoom?: () => number; hintCtx?: () => HintCtx; noToasts?: boolean /* a tour: nothing pops up but the guide's card */; online?: () => number | null; notice?: () => string }

// Bottom right key hints follow the situation (on foot, indoors, riding, flying, fun mode): see hintMath.ts. Always shown in the world.

// In-game HUD: minimap and place name top left, clock, weather and player count top center, fps and settings button top right, door prompt screen center.
// Reactive: it listens to the event bus and only polls the small getters it is handed.
export class Hud implements System {
  readonly runWhenPaused = true;
  private readonly root = el("div", "u-hud", "", uiRoot());
  readonly minimap: Minimap;
  private readonly clock = el("div", "u-clock");
  private readonly weather = el("div", "u-clock-sub");
  private readonly online = el("div", "u-clock-sub u-online-count");
  private readonly status = el("div", "u-pill-note");
  private readonly cash = el("div", "u-clock-sub");
  private cashLeft = 0; // seconds the "+$" stays up
  private balance = 0;
  private readonly ring = el("div", "u-ring");
  private readonly toast = el("div", "u-panel u-abs u-toast out");
  private readonly discover = el("div", "u-discover"); // a newly found place's name, top center
  private discoverAnim: Animation | null = null;
  private readonly fps = el("div", "u-fps");
  private readonly prompt = el("div", "u-prompt out");
  private readonly br = el("div", "u-br"); // bottom right column: a tip on top, the key hints below
  private readonly tip = el("div", "u-keyrow u-tip");
  private readonly keys = el("div", "u-keys");
  private readonly scope = el("div", "u-scope"); // binocular vignette, faded in by the hold-C zoom
  private toastLeft = 0;
  private fpsAvg = 60;
  private lastFrameAt = performance.now();
  private weatherT = 0;
  private hintT = 0;
  private hintShown = "";
  private showHints: (list: readonly Hint[]) => void = () => {};
  private offs: Array<() => void> = [];

  constructor(events: EventBus, private opts: HudOptions) {
    this.root.prepend(this.scope);
    this.minimap = new Minimap(this.root, opts.pose);
    addQuestFound(events, this.root);
    const top = el("div", "u-top", "", this.root);
    this.online.hidden = true;
    this.online.setAttribute("role", "status");
    this.cash.hidden = true;
    this.cash.setAttribute("role", "status");
    top.append(this.clock, this.weather, this.cash, this.online);
    this.status.hidden = true;
    this.root.appendChild(this.status);
    const right = el("div", "u-topright", "", this.root);
    right.appendChild(this.fps);
    const gear = el("button", "u-gear", "", right);
    gear.setAttribute("aria-label", "Settings");
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); // built by hand, the repo never uses innerHTML
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("width", "20"); svg.setAttribute("height", "20");
    svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor"); svg.setAttribute("stroke-width", "1.5"); svg.setAttribute("stroke-linecap", "round");
    const hub = document.createElementNS(NS, "circle"), rim = document.createElementNS(NS, "path");
    hub.setAttribute("cx", "12"); hub.setAttribute("cy", "12"); hub.setAttribute("r", "3");
    rim.setAttribute("d", "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z");
    svg.append(hub, rim); gear.appendChild(svg);
    gear.onclick = () => events.emit("openScreen", { screen: "settings" });

    const tapKey = (code: string): void => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code }));
    };
    const promptText = el("span", "");
    const promptKey = el("kbd", "", "E", this.prompt);
    this.prompt.appendChild(promptText);
    this.root.appendChild(this.prompt);
    let door = "", ride = "", seat = "", talk = "", race = "", activity = "", quest = "", feed = "", cafe = "", talking = false, info = false, kicking = false, discs = false;
    const showPrompt = (): void => {
      const sit = talking ? "" : talk || cafe || seat; // someone to talk to wins E over the cafe and a free seat
      // In the order E is read: the race ring, a door in reach (unless it has nothing to press), a sports activity, the quest, then seats and rides.
      const text = race || (kicking || discs ? activity : (info ? activity || quest || sit || ride || door : door || activity || quest || sit || ride) || feed);
      this.prompt.classList.toggle("low", kicking); // over the field goal bar, whose Pick button has the key
      promptKey.hidden = kicking || info && !!door && !sit && !ride && !race && !activity && !quest;
      if (text) promptText.textContent = text;
      this.prompt.classList.toggle("out", !text);
      this.prompt.classList.toggle("tappable", !!text && !promptKey.hidden);
    };
    this.prompt.onpointerdown = (e) => { if (this.prompt.classList.contains("tappable")) e.stopPropagation(); };
    this.prompt.onclick = () => { if (this.prompt.classList.contains("tappable")) tapKey("KeyE"); };
    const menu = el("div", "u-prompt u-elevator out", "", this.root);
    const liftStatus = el("div", "", "", menu);
    liftStatus.setAttribute("role", "status");
    const liftFloors = el("div", "u-elev-floors", "", menu);
    const fade = el("div", "u-fade out", "", this.root);
    this.showHints = (list) => {
      this.hintShown = hintId(list);
      this.keys.replaceChildren();
      for (const [k, name] of list) { const r = el("div", "u-keyrow", "", this.keys); el("kbd", "", k, r); el("span", "", name, r); }
    };
    this.tip.hidden = true;
    this.br.append(this.tip, this.keys);
    this.root.appendChild(this.br);
    el("div", "u-credit", "© OpenStreetMap contributors · Not affiliated with Vanderbilt University", this.root);

    const ringBox = el("div", "u-abs", "", this.root);
    ringBox.style.cssText = "left:50%;top:46%;transform:translate(-50%,-50%);text-align:center";
    el("b", "", "E", this.ring);
    ringBox.append(this.ring, el("div", "u-lbl", "Hijacking"));
    ringBox.hidden = true;
    this.toast.style.cssText = "top:64px;right:16px;max-width:300px";
    this.root.appendChild(this.toast);
    this.discover.hidden = true;
    this.root.appendChild(this.discover);

    this.clock.textContent = formatClock(CONFIG.time.startHour);
    this.offs.push(
      events.on("timeChanged", ({ hour }) => { this.clock.textContent = formatClock(hour); }),
      events.on("hijackProgress", ({ t }) => { ringBox.hidden = !(t > 0); this.ring.style.setProperty("--t", String(Math.min(1, t))); }),
      events.on("landmarkFound", ({ name }) => this.showDiscovery(name)),
      events.on("toast", ({ title, body }) => { if (!this.opts.noToasts) this.showToast(title, body, ""); }),
      events.on("cash", ({ balance, gained }) => { if (!this.opts.noToasts) this.showCash(balance, gained); }),
      events.on("modeStatus", ({ text }) => { this.status.textContent = text; this.status.hidden = text === ""; }),
      events.on("doorPrompt", ({ text, info: only }) => { door = text; info = only === true; showPrompt(); }),
      events.on("aboardTip", ({ text }) => { this.tip.replaceChildren(); this.tip.hidden = !text; if (text) { el("kbd", "", "E", this.tip); el("span", "", text, this.tip); } }),
      events.on("furniturePrompt", ({ text }) => { seat = text; showPrompt(); }),
      events.on("talkPrompt", ({ text, talking: on }) => { talk = text; talking = !!on; showPrompt(); }),
      events.on("racePrompt", ({ text }) => { race = text; showPrompt(); }),
      events.on("questPrompt", ({ text }) => { quest = text; showPrompt(); }),
      events.on("activityPrompt", ({ text }) => { activity = text; showPrompt(); }),
      events.on("kickView", ({ view }) => { if (kicking !== !!view) { kicking = !!view; showPrompt(); } }), // the kicker has E
      events.on("discView", ({ view }) => { if (discs !== !!view) { discs = !!view; showPrompt(); } }), // and so does whoever has the disc
      events.on("feedPrompt", ({ text }) => { feed = text; showPrompt(); }),
      events.on("cafePrompt", ({ text }) => { cafe = text; showPrompt(); }),
      events.on("ridePrompt", ({ text }) => { ride = text; showPrompt(); }),
      events.on("elevatorMenu", ({ floors, current, destination }) => {
        if (current !== undefined) {
          liftStatus.textContent = destination ? `Floor ${current} · To ${destination}` : `Floor ${current}`;
          liftFloors.replaceChildren();
          for (const f of floors) {
            const b = el("button", "u-elev-btn", f, liftFloors);
            b.type = "button";
            b.disabled = f === current || destination !== undefined;
            b.setAttribute("aria-label", `Floor ${f}`);
            if (f === current) b.setAttribute("aria-current", "true");
            b.onpointerdown = (e) => e.stopPropagation();
            b.onclick = () => events.emit("elevatorSelect", { floor: f });
          }
        }
        menu.classList.toggle("out", !floors.length);
      }),
      events.on("fade", ({ on }) => fade.classList.toggle("out", !on)),
      events.on("screenChanged", ({ screen }) => { this.br.hidden = screen !== "none"; }), // key hints never show through a menu
    );
  }

  /** Rebuild the key hint rows only when the list for the current situation changed. */
  private refreshHints(): void {
    const ctx = this.opts.hintCtx?.();
    if (!ctx) return;
    const list = hintsFor(ctx, keyLabel);
    if (hintId(list) !== this.hintShown) this.showHints(list);
  }

  /** Fade the place name in at the top center, hold it, and fade it out. A new find restarts it. */
  private showDiscovery(name: string): void {
    const b = CONFIG.ui.discoverBanner, d = this.discover;
    d.replaceChildren(el("div", "u-discover-lbl", "Discovered"), el("div", "u-discover-name", name));
    const total = b.inSec + b.holdSec + b.outSec;
    this.discoverAnim?.cancel();
    d.hidden = false;
    this.discoverAnim = d.animate([
      { opacity: 0, transform: "translateX(-50%) translateY(-8px)", offset: 0 },
      { opacity: 1, transform: "translateX(-50%) translateY(0)", offset: b.inSec / total },
      { opacity: 1, transform: "translateX(-50%) translateY(0)", offset: (b.inSec + b.holdSec) / total },
      { opacity: 0, transform: "translateX(-50%) translateY(0)", offset: 1 },
    ], { duration: total * 1000, easing: "ease-in-out", fill: "forwards" });
    this.discoverAnim.onfinish = () => { d.hidden = true; };
  }

  private showCash(balance: number, gained: number): void {
    this.balance = balance;
    this.cashLeft = gained ? CONFIG.ui.toastSec : 0;
    this.cash.hidden = false;
    this.cash.textContent = `COMMODORE CASH $${balance}${gained ? `  ${gained > 0 ? "+" : "-"}$${Math.abs(gained)}` : ""}`;
  }

  private showToast(title: string, body: string, hint: string): void {
    this.toast.replaceChildren(el("div", "u-lbl", title), el("div", "u-val", body), el("div", "u-sub", hint));
    this.toast.classList.remove("out");
    this.toastLeft = CONFIG.ui.toastSec;
  }

  update(dt: number): void {
    this.minimap.update();
    this.scope.style.opacity = String(this.opts.zoom?.() ?? 0);
    const now = performance.now(), ms = now - this.lastFrameAt; // real time between drawn frames: the game's dt is smoothed
    this.lastFrameAt = now;
    if (ms > 0 && ms < 1000) { this.fpsAvg += (1000 / ms - this.fpsAvg) * 0.05; if (!this.fps.hidden) this.fps.textContent = `${Math.round(this.fpsAvg)} fps`; }
    if ((this.hintT -= dt) <= 0) { this.hintT = 0.25; this.refreshHints(); }
    if ((this.weatherT -= dt) <= 0) {
      this.weatherT = 1;
      this.weather.textContent = `${this.opts.weather().toUpperCase()} · ${formatDate(campusTime(Date.now(), CONFIG.time.zone))}`;
      const count = this.opts.online?.() ?? null; // null when not in a room, so no count to show
      const notice = this.opts.notice?.() ?? "";
      this.online.hidden = count === null && !notice;
      this.online.classList.toggle("warn", !!notice);
      const text = notice || `${count} ONLINE`;
      if (this.online.textContent !== text) this.online.textContent = text; // it is read out when it changes
    }
    if (this.toastLeft > 0 && (this.toastLeft -= dt) <= 0) this.toast.classList.add("out");
    if (this.cashLeft > 0 && (this.cashLeft -= dt) <= 0) this.showCash(this.balance, 0);
  }

  dispose(): void { this.offs.forEach((f) => f()); this.root.remove(); }
}
