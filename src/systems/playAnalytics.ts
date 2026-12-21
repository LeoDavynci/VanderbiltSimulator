import { uuid } from "../../shared/admin";

// Created only after opt-in. Storage-denied browsers still contribute sessions.
function guestBrowser(): string | undefined {
  try {
    const key = "vandy.analytics.guest.v1";
    const saved = localStorage.getItem(key);
    if (saved && uuid.test(saved)) return saved;
    const fresh = crypto.randomUUID();
    localStorage.setItem(key, fresh);
    return fresh;
  } catch {
    return undefined;
  }
}

type Span = [number, number, "active" | "idle" | "paused"];
type State = { playing: boolean; paused: boolean; indoors: boolean; ride: number; swing: boolean; fps: number };
export class PlayAnalytics {
  private start = 0;
  private sid = "";
  private seq = 0;
  private lastInput = 0;
  private lastBeat = 0;
  private spans: Span[] = [];
  private samples: Record<string, number> = {};
  private visits = new Map<string, number>();
  private ride = -1;
  private swing = false;
  private ready = false;
  private consent?: boolean;
  private cursor = 0;
  private state: Span[2] = "active";
  constructor(
    private read: () => State,
    private send: (data: object) => void,
    private nearby: () => string[],
  ) {
    const input = () => {
      if (!document.hidden) {
        if (Date.now() - this.lastInput >= 60000) this.tick();
        this.lastInput = Date.now();
      }
    };
    for (const name of ["keydown", "pointerdown", "pointermove", "touchstart"])
      window.addEventListener(name, input, { passive: true });
    document.addEventListener("visibilitychange", () => this.tick());
    window.addEventListener("pagehide", () => this.finish());
    setInterval(() => this.tick(), 1000);
  }
  private guest = false;
  private browser?: string;
  connect(guest = false) {
    if (guest !== this.guest) {
      this.finish();
      this.browser = undefined;
      this.guest = guest;
    }
    this.ready = true;
    this.tick();
  }
  disconnect() {
    this.ready = false;
  }
  count(label: string) {
    if (this.sid) this.samples[label] = Math.min(100, (this.samples[label] || 0) + 1);
  }
  private advance(now: number) {
    const end = now - this.start;
    const append = (until: number, kind: Span[2]) => {
      if (until <= this.cursor) return;
      const tail = this.spans.at(-1);
      if (tail && tail[2] === kind) tail[1] = until;
      else this.spans.push([this.cursor, until, kind]);
      this.cursor = until;
    };
    if (this.state === "paused") append(end, "paused");
    else {
      append(Math.min(end, this.lastInput + 60000 - this.start), "active");
      append(end, "idle");
    }
  }
  tick() {
    if (!this.ready || this.consent === false) return;
    const s = this.read();
    if (!s.playing) {
      this.finish();
      return;
    }
    if (this.consent === undefined) {
      this.consent = window.confirm(
        "Share multiplayer session time (active, idle and paused) and aggregate building visits, abilities and performance? Time is linked to your account when signed in. Guest visits use a random ID saved in this browser to count return visits. It is kept separate from your account. Cancel to play without analytics.",
      );
      if (!this.consent) return;
    }
    const now = Date.now();
    if (!this.sid || now - this.lastBeat >= 60000) {
      this.browser = this.guest ? guestBrowser() : undefined;
      this.sid = crypto.randomUUID();
      this.start = this.lastInput = now;
      this.seq = this.cursor = 0;
      this.spans = [];
      this.samples = {};
      this.visits.clear();
      this.ride = -1;
      this.swing = false;
      const ua = navigator.userAgent;
      this.count(
        "Browser · " +
          (/Firefox/.test(ua) ? "Firefox" : /Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Other"),
      );
      this.count("Device · " + (matchMedia("(pointer: coarse)").matches ? "Mobile" : "Desktop"));
      this.flush(false);
    }
    this.advance(now);
    this.state = s.paused || document.hidden ? "paused" : "active";
    if (this.state === "active") {
      if (s.ride !== this.ride) this.count("Transport · " + ["Walk", "Scooter", "Bike", "Car"][s.ride]);
      if (s.swing && !this.swing) this.count("Ability · Web swing");
      this.ride = s.ride;
      this.swing = s.swing;
    }
    if (now - this.lastBeat >= 15000) {
      if (this.state === "active" && now - this.lastInput < 60000) {
        if (s.fps > 0) this.count("FPS:" + Math.min(999, Math.round(s.fps)));
        if (!s.indoors)
          for (const name of this.nearby()) {
            if (now - (this.visits.get(name) ?? 0) >= 60000) this.count("Visit · " + name);
            this.visits.set(name, now);
          }
      }
      this.flush(false);
    }
  }
  flush(finished: boolean) {
    if (!this.sid || !this.ready) return;
    this.lastBeat = Date.now();
    this.advance(this.lastBeat);
    this.send({
      t: "beat",
      sid: this.sid,
      seq: this.seq++,
      spans: this.spans,
      finished,
      ...(this.browser ? { browser: this.browser } : {}),
    });
    if (Object.keys(this.samples).length) this.send({ t: "metrics", samples: this.samples });
    this.samples = {};
    this.spans = [];
  }
  finish() {
    if (!this.sid) return;
    this.count("Exit · " + (this.read().indoors ? "Indoors" : "Outdoors"));
    this.flush(true);
    this.sid = "";
  }
}
