// The football game on the two video boards of the stadium: the score, the clock and the down, and a full board card for a few seconds after a big moment. All of it is read from the match, so a guest online sees the same.
import { Color3, DynamicTexture, Mesh, MeshBuilder, StandardMaterial, VertexBuffer, type Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { FootballMatch } from "../sim/footballMatch";
import { other, type GameState, type Ruling, type Side } from "../sim/footballTypes";
import type { Teams } from "../ui/footballHud";
import { clockText, contrast, css, downShort, gamePaints, quarterShort, quarterText, spotText, type Paint } from "../ui/footballText";
import { label, type Region } from "../world/arenaPrint";

const B = CONFIG.football.board, L = B.layout, R = CONFIG.football.rules, F = CONFIG.stadium.field;
const RAD = Math.PI / 180;
type Ctx = CanvasRenderingContext2D;
type Pair<T> = readonly [T, T];

// What it says. Pure.

/** side: whose colors it is in. */
export interface BoardCard { readonly kind: "card"; readonly lines: Pair<string>; readonly side: Side | null }
export interface BoardScore { readonly kind: "score"; readonly names: Pair<string>; readonly score: Pair<number>; readonly quarter: string; readonly clock: string; readonly down: string; readonly spot: string; readonly offense: Side }
export type BoardMatch = Pick<FootballMatch, "state" | "ruling" | "skipping"> & { readonly play: { readonly phase: string; readonly t: number; readonly setup: { readonly offense: Side } } | null };

const BIG: Partial<Record<Ruling["call"], string>> = { touchdown: "TOUCHDOWN", fieldGoal: "FIELD GOAL", interception: "INTERCEPTION", fumble: "FUMBLE", sack: "SACK" };
/** An overtime nobody has played a down of yet. */
const freshOvertime = (s: GameState): boolean => s.overtime?.possession === 0 && s.down === 1 && (s.quarter - 4 >= R.onlyTriesFrom ? s.stage === "try" : s.stage === "scrimmage" && s.on === R.overtimeOn);

/** What there is to shout about now. A result comes first, then what the state it led to is. */
export function cardOf(m: BoardMatch, teams: Teams): BoardCard | null {
  const s = m.state, r = m.ruling, big = r && BIG[r.call];
  const card = (a: string, b: string, side: Side | null): BoardCard => ({ kind: "card", lines: [a, b], side });
  if (big) { // the state is already the next play's, so who took the ball comes from the play
    const side = r.points?.side ?? other(m.play?.setup.offense ?? other(s.offense));
    return card(big, teams[side].name.toUpperCase(), side);
  }
  const score = `${teams[0].short} ${s.score[0]}  ${teams[1].short} ${s.score[1]}`;
  if (s.stage === "over") return card("FINAL", score, s.score[0] >= s.score[1] ? 0 : 1);
  if (s.quarter === 3 && s.clock === R.quarterSec) return card("HALFTIME", score, null);
  if (freshOvertime(s)) return card(quarterText(s.quarter).toUpperCase(), score, null);
  if (!r && s.stage === "scrimmage" && s.down === 3) return s.offense === 1 ? card("MAKE SOME", "NOISE", 0) : card("SHHH.", "THINKING.", 0); // the home stands, whoever is playing
  return null;
}

export function scoreOf(m: BoardMatch, teams: Teams): BoardScore {
  const s = m.state, gone = m.play?.phase === "live" && s.stage === "scrimmage" ? m.play.t : 0; // a play's time comes off the clock at the whistle
  return { kind: "score", names: [teams[0].short, teams[1].short], score: s.score, quarter: quarterShort(s.quarter), clock: s.overtime ? "" : clockText(s.clock - gone), down: downShort(s), spot: spotText(s, teams), offense: s.offense };
}

/** Which of the two is up: a card for a few seconds from when it comes up, the final score for good. */
export class BoardShow {
  private seen = "";
  private left = 0;
  private card: BoardCard | null = null;

  constructor(private readonly teams: Teams) {}

  next(m: BoardMatch, dt: number): BoardCard | BoardScore {
    this.left -= dt;
    const now = m.skipping ? null : cardOf(m, this.teams), key = now ? now.lines.join() : "";
    if (now && key !== this.seen) { this.card = now; this.left = B.cardSec; }
    this.seen = key;
    return this.card && (this.left > 0 || (now && m.state.stage === "over")) ? this.card : scoreOf(m, this.teams);
  }
}

// Where it is. Pure.

const PX = B.width / (Math.max(...B.screens.map((s) => s.width)) - 2 * B.bezel);
/** Where the picture of each board is on the sheet, one scale for both. */
export const BOARD_ART: readonly Region[] = B.screens.map((s, i) => {
  const high = Math.round((s.height - 2 * B.bezel) * PX);
  return [0, i * (high + B.gutter), Math.round((s.width - 2 * B.bezel) * PX), high];
});
export const BOARD_HEIGHT = BOARD_ART.reduce((h, r) => Math.max(h, r[1] + r[3]), 0);

// How it is drawn.

const ink = (p: Paint): string => css(p.ink), second = (p: Paint): string => css(contrast(p.trim, p.main) >= B.minContrast ? p.trim : p.ink);

/** Words around a middle line, a share of the height tall. */
const words = (g: Ctx, h: number, text: string, x: number, y: number, size: number, wide: number, color: string): void => label(g, text, x, h * (y + size * L.drop), h * size, wide, color);

function paintCard(g: Ctx, w: number, h: number, v: BoardCard, paints: Pair<Paint>): void {
  const p = v.side === null ? null : paints[v.side], band = h * L.band, edge = p ? second(p) : B.clock;
  g.fillStyle = p ? css(p.main) : B.back; g.fillRect(0, 0, w, h);
  g.fillStyle = edge; g.fillRect(0, 0, w, band); g.fillRect(0, h - band, w, band);
  v.lines.forEach((line, i) => words(g, h, line, w / 2, L.cardY[i]!, L.card, w - 2 * h * L.pad, i ? edge : p ? ink(p) : B.white));
}

function paintScore(g: Ctx, w: number, h: number, v: BoardScore, paints: Pair<Paint>, logos: readonly (HTMLImageElement | null)[]): void {
  const pad = h * L.pad, mid = w * L.middle, panel = (w - mid) / 2, top = h * L.top, who = panel * L.who;
  g.fillStyle = B.back; g.fillRect(0, 0, w, h);
  v.names.forEach((name, i) => {
    const p = paints[i]!, logo = logos[i], left = i ? w - panel : 0, x = i ? w - who / 2 - pad / 2 : who / 2 + pad / 2, r = h * L.crest / 2;
    g.fillStyle = css(p.main); g.fillRect(left, 0, panel, top);
    if (logo) {
      g.fillStyle = B.white; g.beginPath(); g.arc(x, h * L.crestY, r, 0, Math.PI * 2); g.fill();
      const k = 2 * r * L.logo / Math.hypot(logo.width, logo.height); // corner to corner inside the disc
      g.drawImage(logo, x - logo.width * k / 2, h * L.crestY - logo.height * k / 2, logo.width * k, logo.height * k);
    }
    words(g, h, name, x, logo ? L.nameY : L.top / 2, logo ? L.name : L.nameAlone, who - pad, ink(p));
    words(g, h, String(v.score[i]), i ? left + (panel - who) / 2 : who + (panel - who) / 2, L.top / 2, L.score, panel - who - pad, ink(p));
  });
  words(g, h, v.quarter, w / 2, v.clock ? L.quarterY : L.top / 2, v.clock ? L.quarter : L.clock, mid - 2 * pad, B.white);
  words(g, h, v.clock, w / 2, L.clockY, L.clock, mid - 2 * pad, B.clock);
  // The lower row is in the colors of the team with the ball, with the ball at its end.
  const p = paints[v.offense], y = (1 + L.top + L.gap) / 2, ball = h * L.ball / 2, way = v.offense ? -1 : 1, from = v.offense ? w : 0, at = 2 * pad + ball;
  g.fillStyle = css(p.main); g.fillRect(0, h * (L.top + L.gap), w, h);
  g.save();
  g.translate(from + way * at, h * y); g.rotate(L.ballTilt);
  g.fillStyle = ink(p); g.beginPath(); g.ellipse(0, 0, ball, ball * L.ballSlim, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = css(p.main); g.fillRect(-ball / 2, -pad / 4, ball, pad / 2);
  g.restore();
  const start = v.offense ? 0 : at + ball, room = w - at - ball, down = w * L.downWide, spot = w * L.spotWide, space = v.spot ? (room - down - spot) / 3 : (room - down) / 2;
  words(g, h, v.down.toUpperCase(), start + space + down / 2, y, L.down, down, ink(p));
  words(g, h, v.spot, start + room - space - spot / 2, y, L.down, spot, second(p));
}

export class FootballBoard {
  private readonly mesh: Mesh;
  private readonly texture: DynamicTexture;
  private readonly material: StandardMaterial;
  private readonly show: BoardShow;
  private readonly paints: Pair<Paint>;
  private readonly logos: (HTMLImageElement | null)[] = [null, null];
  private drawn = "";

  constructor(scene: Scene, teams: Teams) {
    this.show = new BoardShow(teams);
    this.paints = gamePaints(teams);
    teams.forEach((team, i) => {
      if (!team.logo) return;
      const img = new Image(); // one that does not load leaves the short name
      img.onload = () => { this.logos[i] = img; this.drawn = ""; };
      img.src = team.logo;
    });
    const name = "footballBoard", base = CONFIG.fieldGoal.turfY - F.y0 - F.h, grid = CONFIG.fieldGoal.grid;
    this.texture = new DynamicTexture(name, { width: B.width, height: BOARD_HEIGHT }, scene, true);
    this.texture.anisotropicFilteringLevel = B.anisotropy;
    this.material = new StandardMaterial(name, scene);
    this.material.diffuseTexture = this.texture;
    this.material.disableLighting = true;
    this.material.emissiveColor = Color3.White();
    this.material.fogEnabled = false;
    const quads = B.screens.map((s, i) => {
      const quad = MeshBuilder.CreatePlane(name, { width: s.width - 2 * B.bezel, height: s.height - 2 * B.bezel }, scene), [x, y, w, h] = BOARD_ART[i]!;
      const [cx, cz] = gridPoint(grid, s.u, s.w), [nx, nz] = gridPoint(grid + s.bearing, B.proud, 0);
      quad.position.set(cx + nx, base + s.y + s.height / 2, cz + nz);
      quad.rotation.y = (grid + s.bearing + 180) * RAD; // a plane is seen from behind its own forward
      const [u0, u1, v0, v1] = [x / B.width, (x + w) / B.width, 1 - (y + h) / BOARD_HEIGHT, 1 - y / BOARD_HEIGHT];
      quad.setVerticesData(VertexBuffer.UVKind, [u0, v0, u1, v0, u1, v1, u0, v1]);
      return quad;
    });
    this.mesh = Mesh.MergeMeshes(quads, true)!; // both in one draw call
    this.mesh.name = name;
    this.mesh.material = this.material;
    this.mesh.isPickable = false;
  }

  /** One frame. It is only drawn again when it says something else. */
  update(m: BoardMatch, dt: number): void {
    const view = this.show.next(m, dt), key = JSON.stringify(view);
    if (key === this.drawn) return;
    this.drawn = key;
    const g = this.texture.getContext() as unknown as Ctx;
    g.fillStyle = B.back; g.fillRect(0, 0, B.width, BOARD_HEIGHT);
    for (const [x, y, w, h] of BOARD_ART) {
      g.save();
      g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.translate(x, y);
      if (view.kind === "card") paintCard(g, w, h, view, this.paints); else paintScore(g, w, h, view, this.paints, this.logos);
      g.restore();
    }
    this.texture.update();
  }

  dispose(): void { this.mesh.dispose(); this.material.dispose(); this.texture.dispose(); }
}
