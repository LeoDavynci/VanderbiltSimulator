// Football against the SEC at FirstBank Stadium: the ring at midfield, the way into a game and every way out of it. The game itself is in footballPlay.ts.
import type { AbstractMesh, Scene } from "@babylonjs/core";
import { teamOf, SEC_TEAMS } from "../../shared/secTeams";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { FootballLink } from "../net/footballLink";
import type { MatchHost } from "../net/matches";
import { writeSave, type FootballRecords, type SaveData } from "../core/save";
import type { Walker } from "../player/walker";
import type { Difficulty, TeamId } from "../sim/footballTypes";
import { FIELD_YAW } from "../sim/footballView";
import { FootballHud, type Opponent } from "../ui/footballHud";
import { TEXT } from "../ui/footballText";
import { uiRoot } from "../ui/dom";
import { FOOTBALL_RING } from "../ui/sportMarks";
import { FootballSideline } from "../world/footballSideline";
import { FootballAudio } from "./footballAudio";
import { FootballCrowd } from "./footballCrowd";
import type { KeySource } from "./footballKeys";
import { FootballPlay, type GameSetup } from "./footballPlay";
import type { SportAudio } from "./sportAudio";
import type { StadiumOnly } from "./stadiumOnly";

const G = CONFIG.football.game;
const VANDERBILT = teamOf("vanderbilt");
const NO_KEYS: KeySource = { pressed: () => false, held: () => false };
/** On the body from the ring until the player is back beside it: the mouse is free, and its lock being let go does not open the settings. */
const PLAYING = "is-football-game";

export interface FootballHost {
  allowed(): boolean; // on foot in the world, with no other game on
  ready(): boolean; // the stadium has loaded: once a game is on, nothing more does
  talking(): boolean; // a conversation has E
  readonly night: () => number; // how dark it is, 0 to 1
  readonly calm: () => boolean; // "Reduce camera motion"
  readonly floorAt: (x: number, z: number) => number;
  readonly capture: () => void; // take the mouse again
}

/** One more finished game against a team. A game cannot end level. */
export function recordGame(records: FootballRecords | undefined, them: TeamId, won: boolean): FootballRecords {
  const r = records?.[them] ?? { wins: 0, losses: 0 };
  return { ...records, [them]: won ? { ...r, wins: r.wins + 1 } : { ...r, losses: r.losses + 1 } };
}

// off: walking about. pick: choosing a team. in and out: the screen is dark. on: playing.
type Phase = "off" | "pick" | "in" | "on" | "out";

export class FootballGame implements System {
  private phase: Phase = "off";
  private t = 0; // seconds into the phase
  private play: FootballPlay | null = null;
  private next: GameSetup | null = null;
  private hud: FootballHud | null = null;
  private readonly crowd: FootballCrowd;
  private readonly sideline: FootballSideline;
  private readonly audio: FootballAudio;
  private readonly link: FootballLink;
  private lobby = false; // looking for a friend to play
  private difficulty: Difficulty = "normal";
  private leaving = false; // the question is up
  private saved = false;
  private dark = false; // still building behind the fade
  private prompted = false;
  private dx = 0; private dy = 0;

  constructor(private readonly scene: Scene, private readonly events: EventBus, private readonly input: Input, private readonly walker: Walker, private readonly stadium: StadiumOnly, sport: SportAudio, private readonly save: SaveData, private readonly net: MatchHost, private readonly host: FootballHost) {
    this.link = new FootballLink(net);
    this.crowd = new FootballCrowd(scene);
    this.sideline = new FootballSideline(scene);
    this.audio = new FootballAudio(sport);
    events.on("modeStarted", ({ kind }) => { if (kind !== "football") this.quit(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.quit(false); });
    window.addEventListener("mousemove", (e) => { if (this.phase === "on") { this.dx += e.movementX; this.dy += e.movementY; } }); // the mouse is free for the cards, so Input does not count it
  }

  get playing(): boolean { return this.phase !== "off"; }
  /** The menu stops a game against the computer, but not one against a friend. */
  get runWhenPaused(): boolean { return this.lobby || !!this.next?.link; }
  /** The game on the field, for tests and screenshots. */
  get current(): FootballPlay | null { return this.play; }

  update(dt: number): void {
    this.t += dt;
    if (this.phase === "off") return this.ring();
    this.link.update(dt);
    if (this.lobby) this.meet();
    else if (this.next?.link && this.phase !== "out" && !this.link.setup) this.backToLobby(); // they left before the first snap
    if (this.phase === "in") { if (this.t * 1000 >= G.fadeMs) this.kickOff(); }
    else if (this.phase === "out") { if (this.t * 1000 >= G.fadeMs) this.quit(); }
    else if (this.phase === "on") this.stadium.make(() => this.run(dt));
    this.input.clearTaps(); // whatever was pressed was for this game
  }

  private ring(): void {
    const p = this.walker.pose, here = Math.hypot(p.x - FOOTBALL_RING.x, p.z - FOOTBALL_RING.z) <= G.ring.radius && this.host.allowed() && !this.host.talking() && this.walker.canSit;
    const ready = this.host.ready();
    this.prompt(!here ? "" : ready ? "Play football" : "Loading the stadium...");
    if (!here || !ready || !this.input.pressed("KeyE")) return;
    this.prompt("");
    document.body.classList.add(PLAYING); // before the lock goes
    this.events.emit("modeStarted", { kind: "football" }); // stops whatever else is on, and shows the guide the first time
    this.walker.enabled = false;
    if (document.pointerLockElement) document.exitPointerLock();
    this.hud = new FootballHud(uiRoot(), {
      opponent: (team, difficulty) => this.start(team, difficulty), friend: () => this.findFriend(), back: () => this.quit(),
      friendTeam: (team) => this.link.choose(team, true), friendBack: () => { this.lobby = false; this.link.leave(); this.choose(); },
      card: (i) => { this.play?.keys.card(i); this.audio.tick(); letGo(); }, timeout: () => { this.play?.keys.timeout(); letGo(); }, skip: () => { this.play?.keys.skip(); letGo(); },
      askLeave: () => this.ask(true), leave: () => this.leave(), stay: () => this.ask(false),
      again: () => { if (this.next?.link) { this.backToLobby(); this.findFriend(); } else if (this.next) this.start(this.next.teams[1].id, this.next.difficulty); }, done: () => this.leave(),
    }, this.host.calm);
    this.to("pick");
    this.choose();
  }

  private get opponents(): Opponent[] { return SEC_TEAMS.filter((t) => t.id !== "vanderbilt").map((t) => ({ ...t, record: this.save.football?.[t.id] ?? { wins: 0, losses: 0 } })); }
  private choose(): void { this.hud!.showFriend(null); this.hud!.showOpponents({ teams: this.opponents, difficulty: this.difficulty, friend: this.net.matchesReady }); }

  // Playing a friend: whoever asks first is Vanderbilt and runs the match, the other one picks a team, and that starts it

  private findFriend(): void { this.link.join(); this.lobby = true; this.hud!.showOpponents(null); this.meet(); } // one screen at a time: the one below would take the mouse
  /** From the field back to the friend screen. The last picture of the game stays behind them. */
  private backToLobby(): void {
    this.ask(false);
    this.hud!.showFinal(null);
    this.next = null;
    this.lobby = true;
    if (this.phase === "in" || this.dark) this.events.emit("fade", { on: false });
    this.dark = false;
    this.to("pick");
  }
  private meet(): void {
    const { state, side, team, setup } = this.link, there = team ? teamOf(team) : null;
    const note = state === "offline" ? TEXT.offline : state === "full" ? TEXT.full : "";
    this.hud!.showFriend({ phase: state === "choosing" ? "picking" : "waiting", you: side, teams: [VANDERBILT, there], choices: side ? this.opponents : [], note });
    if (!setup) return;
    this.lobby = false;
    this.begin({ teams: [VANDERBILT, teamOf(setup.team)], you: side, difficulty: "normal", seed: setup.seed, link: this.link });
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("activityPrompt", { text });
  }
  private to(phase: Phase): void { this.phase = phase; this.t = 0; }

  private start(them: TeamId, difficulty: Difficulty): void {
    if (this.phase !== "pick" && this.phase !== "on") return;
    this.difficulty = difficulty;
    this.begin({ teams: [VANDERBILT, teamOf(them)], you: 0, difficulty, seed: Math.floor(Math.random() * 2 ** 31) });
  }
  private begin(next: GameSetup): void {
    this.next = next;
    this.events.emit("fade", { on: true });
    this.to("in");
  }

  /** In the dark: build the game, and leave the rest of the world alone. */
  private kickOff(): void {
    this.play?.dispose();
    this.hud!.showOpponents(null); this.hud!.showFriend(null); this.hud!.showFinal(null); this.ask(false);
    this.hud!.friendly(!!this.next!.link);
    this.saved = false;
    this.walker.resetChaseView();
    this.walker.hideAvatar();
    this.stadium.tidy();
    this.play = this.stadium.make(() => new FootballPlay({
      scene: this.scene, events: this.events, camera: this.walker.camera, hud: this.hud!, crowd: this.crowd, sideline: this.sideline, audio: this.audio, floorAt: this.host.floorAt, calm: this.host.calm, night: this.host.night,
    }, this.next!, this.walker.body as AbstractMesh));
    this.stadium.start();
    this.to("on");
    this.dx = this.dy = 0;
    this.dark = true;
    this.stadium.make(() => this.run(1 / G.stepHz));
  }

  private run(dt: number): void {
    const play = this.play!, ask = this.input.pressed("KeyL");
    this.crowd.update(dt); this.sideline.update(dt);
    if (this.dark) { // they are built a little in each update: more of them now, and nobody sees them fill up
      for (const end = performance.now() + G.buildMs; performance.now() < end;) { this.crowd.update(0); this.sideline.update(0); }
      if (this.t > G.darkSec) { this.dark = false; this.events.emit("fade", { on: false }); }
    }
    const busy = this.hud!.blocking || !this.input.active; // a question or a menu is up: the game waits, unless a friend is playing it too
    const tipPaused = play.tipPaused;
    if (busy) {
      this.dx = this.dy = 0;
      play.keys.clear();
      if (this.t > G.settleSec && !play.online) return;
    } else {
      if (ask) this.ask(true);
      if (tipPaused) play.keys.clear();
    }
    if (this.dx || this.dy) play.look(this.dx, this.dy);
    this.dx = this.dy = 0;
    const cards = play.match.picked[play.setup.you];
    play.update(dt, busy || tipPaused ? NO_KEYS : this.input);
    if (!cards && play.match.phase === "call" && play.match.picked[play.setup.you]) this.audio.tick();
    if (play.overFor > 0) this.over(play);
  }

  private over(play: FootballPlay): void {
    const { state, stats, setup } = play.match, you = play.setup.you;
    if (!this.saved) {
      this.saved = true;
      if (!play.setup.link) { // the cards keep score against the computer only
        this.save.football = recordGame(this.save.football, setup.teams[you ? 0 : 1], state.score[you] > state.score[you ? 0 : 1]);
        writeSave(this.save);
      }
    }
    if (play.overFor > G.finalSec) this.hud!.showFinal({ teams: play.setup.teams, score: state.score, stats, friend: !!play.setup.link });
  }

  private ask(open: boolean): void {
    this.leaving = open && this.phase === "on" && !(this.play && this.play.overFor > 0);
    this.hud?.showLeave(this.leaving);
  }
  private leave(): void {
    if (this.phase !== "on") return;
    this.ask(false);
    this.events.emit("fade", { on: true });
    this.to("out");
  }

  /** Puts everything back at once, however the game ends. back: on their feet beside the ring, and in control. Not when a menu or another place takes over. */
  quit(back = true): void {
    if (this.phase === "off") return;
    const { phase } = this;
    this.to("off");
    this.link.leave();
    this.lobby = false;
    this.stadium.stop();
    this.play?.dispose();
    this.hud?.dispose();
    this.play = this.hud = this.next = null;
    this.leaving = false;
    document.body.classList.remove(PLAYING);
    this.input.clearTaps();
    const { x, z } = FOOTBALL_RING, away = G.ring.radius + 1.5, yaw = FIELD_YAW + Math.PI / 2; // to the west of it, looking at it
    this.walker.placeAt(x - Math.sin(yaw) * away, CONFIG.fieldGoal.turfY + 0.05, z - Math.cos(yaw) * away, yaw);
    if (back) this.walker.enabled = true;
    if (phase === "in" || phase === "out" || this.dark) this.events.emit("fade", { on: false });
    this.dark = false;
    if (back && this.input.active) this.host.capture(); // with the map open the mouse stays free
  }

  dispose(): void { this.quit(); this.crowd.dispose(); this.sideline.dispose(); this.audio.dispose(); }
}

/** A button that was clicked keeps the keyboard, and the next Space would press it again. */
function letGo(): void { (document.activeElement as HTMLElement | null)?.blur(); }
