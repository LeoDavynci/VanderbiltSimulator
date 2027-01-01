import { CONFIG } from "../core/config";
import type { Difficulty, FootballTeam, GameState, RGB, Ruling, Side, TeamStats } from "../sim/footballTypes";
import { FIELD_YARDS, other } from "../sim/footballTypes";

// Words, numbers and colors of the football screens. Pure. The copy is docs/ui/football-text.md, plus the few lines it has no entry for (marked).

export const TEXT = {
  chooseTitle: "CHOOSE YOUR OPPONENT", chooseSub: "Pick an SEC team and a difficulty. Four quarters, two minutes each.",
  kickOff: "Kick Off", back: "Back", timeout: "Timeout", skip: "Skip to our ball", again: "Play Again", done: "Done",
  leaveTitle: "Leave the game?", leaveBody: "Leaving is not a loss.", leave: "Leave", stay: "Keep Playing",
  waiting: "Waiting for your friend...", friendLeft: "Your friend left. Playing on vs the AI.", hostLeft: "Host left. Taking over vs the AI.", dropped: "Connection lost. Playing on vs the AI.",
  // Not in the text file.
  friend: "Play a Friend", friendTitle: "PLAY A FRIEND", friendPick: "PICK YOUR TEAM", friendPickSub: "Your friend is Vanderbilt. Pick who you bring to Nashville.",
  friendPicking: "Your friend is picking a team.", pickTeam: "Pick Team",
  waitingCall: "Waiting for the other sideline...",
  offline: "Cannot reach other players right now. Go back and try again.", full: "Two friends are already playing. Try again after their game.",
} as const;
export const DIFFICULTIES: readonly (readonly [Difficulty, string])[] = [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]];

/** [K] is a keycap, split by splitKeys of howToPlayData.ts. */
export const HINTS = {
  call: "[1]-[6] Pick a play · Click a card",
  firstCall: "4 tries to reach the {yellow line}. Pick a play to start.",
  firstSnap: "Press [Space] to snap, then [1], [2], or [3] to throw.",
  set: "[Space] Snap · Numbers [1]-[3] show receivers",
  quarterback: "[W] [A] [S] [D] Move · [1]-[3] Throw · [X] Throw it away",
  runner: "[W] [A] [S] [D] Move · [Shift] Sprint past the line · [Space] Juke · [E] Stiff arm · [X] Dive",
  defense: "[W] [A] [S] [D] Move · [Q] Switch · [E] Big hit",
  air: "[Space] Go for the pick · [E] Knock it down · [Q] Switch",
  catch: "[Space] Go up for it · [E] Make sure of it · No key: keep running",
  kick: "[E] Stop the needle in the zone",
} as const;
export type HintId = keyof typeof HINTS;
export const BLOCKED = "[E] Shove · [Space] Spin";
export const HOW_TO_PLAY = {
  title: "How to Play", prev: "Prev", next: "Next", live: "Playing a friend · The clock keeps running",
  skip: "Skip tutorial", start: "Start playing", replay: "Play tutorial", skipTips: "Skip tips",
  paused: "Paused · Read & look around",
  tabs: [
    { title: "The Goal", rows: [
      ["Your goal", "With the ball, run or pass toward the other team’s end zone. When they have it, stop them from scoring."],
      ["4 tries", "Start at the {blue line}. Reach the {yellow line} in 4 plays to earn 4 more. Fall short and they get the ball."],
      ["Touchdown", "Run or catch the ball in the end zone for {6 points}. Then kick for 1 extra point or reach the end zone again for 2."],
      ["Field goal", "Kick the ball between the yellow posts for {3 points}."],
      ["Game clock", "Four 2-minute quarters. Most points wins. Press [T] for a timeout."],
    ] },
    { title: "Plays & Terms", rows: [
      ["Down · 2nd & 7", "A down is a try. This is try #2, with 7 yards left to reach the yellow line."],
      ["First Down", "Cross the yellow line and you get 4 fresh tries to move another 10 yards."],
      ["Snap", "The center tosses the ball back to the quarterback (QB) to start the play."],
      ["Run vs. Pass", "Run? Take the handoff and dodge defenders. Pass? Throw to [1], [2] or [3]."],
      ["Sack", "The defense tackles the QB behind the blue line before the QB can throw."],
      ["Interception / Fumble", "They catch your pass (interception) or you drop the ball (fumble) and they can grab it."],
      ["Punt", "Too far to score on 4th down? Kick the ball far away so they start farther back."],
      ["Onside Kick", "Behind late in the 4th? After scoring, try a risky short kick to get the ball back."],
    ] },
    { title: "Offense", rows: [
      ["1. Pick a play", "Click a card or press [1]–[4]. On the grass, white lines show where receivers will run. A {yellow arrow} shows the run path."],
      ["2. Snap", "Press [Space] to start. On a run, the QB hands off automatically. Steer the runner through a gap."],
      ["3. Pass", "On a pass, check the {gold badge} first. Tap an open receiver’s number [1], [2] or [3] to throw instantly."],
      ["4. Catch", "Your receiver tracks the ball. Hold [W] [A] [S] [D] {while the ball is in the air} to burst that way after the catch."],
      ["Catch options", "[Space] Jump for it · [E] Secure the catch · No key to keep running"],
      ["5. Run", "[W] [A] [S] [D] Move · [Shift] Sprint · [Space] Dodge · [E] Stiff arm · [X] Dive. Behind the blue line, the QB uses [X] to throw the ball away."],
    ] },
    { title: "Defense & Kicks", rows: [
      ["Cover", "Pick a defense with [1]–[4]. Follow your yellow arrow on the turf. In {zone}, guard an area. In {man}, follow one receiver."],
      ["Tackle", "[W] [A] [S] [D] Move · [Q] Switch players. Bump into the runner to tackle or press [E] for a big hit."],
      ["Stop a pass", "[Space] Pick it off (catch it yourself) · [E] Swat it away"],
      ["Blocked?", `${BLOCKED} · Break free of the blocker.`],
      ["4th down", "Too far to score? {Punt} to push them back. Close enough? Try a {Field Goal} for 3 points."],
      ["Kick meter", "Press [E] when the moving bar is inside the green zone."],
      ["Take a break", "[T] Timeout · In solo games, {Skip to our ball} lets the computer play defense for you."],
    ] },
  ],
} as const;
export const COACH_TIPS = {
  call: "Your turn to score! Pick a play card (Run is safe, Short Pass is quick).",
  set: "Blue line = start. Cross the yellow line in 4 tries! Press [Space] to snap.",
  qb: "Press [1], [2], or [3] right away to throw. Gold badge = best read!",
  air: "Hold [W] [A] [S] [D] now to pick your direction after catching!",
  fourth: "4th down (last try)! Go for the yellow line, Punt it away, or kick a 3-pt Field Goal.",
  kick: "Press [E] when the moving bar lands inside the green zone!",
} as const;
export type CoachTip = keyof typeof COACH_TIPS | "defense";
export const DEFENSE_TUTORIAL = {
  title: "Defense Controls", dismiss: "Got it",
  lines: ["[W] [A] [S] [D] Move · [Q] Switch", "Run into the carrier to tackle · [E] Big hit", `Blocked? ${BLOCKED}`],
} as const;

/** The cards that are not plays. The kick after a touchdown is the same card as a field goal. */
export const KICK_CARDS = {
  punt: { name: "Punt", blurb: "Give it up, but far away." },
  fieldGoal: { name: "Field Goal", blurb: "Three points through the forks." },
  onePoint: { name: "One Point Kick", blurb: "The sensible one." },
  kickoff: { name: "Kickoff", blurb: "Send it downfield. They start at the 25." },
  onside: { name: "Onside Kick", blurb: "Hit the zone for a chance to steal it back." },
} as const;

/** What the stadium announcer says, once for each thing that can happen. */
export const ANNOUNCER: Readonly<Record<Ruling["call"] | "welcome" | "turf" | "hit" | "timeout" | "playClock" | "quarter" | "halftime" | "overtime" | "over", string>> = {
  welcome: "Welcome to FirstBank Stadium. Please keep your expectations at field level.",
  turf: "The turf looks great. Somebody definitely watered it.",
  firstDown: "That is a first down. The chain crew is very proud of themselves.",
  gain: "Short gain. Technically forward, so we are calling it progress.",
  loss: "Loss on the play. That yardage will be missed.",
  incomplete: "Pass falls incomplete. The grass caught it cleanly.",
  sack: "Sack. The pocket collapsed like a folding chair.",
  touchdown: "Touchdown. Somebody cue the horn.",
  extraPoint: "And the extra point is up, good, and mildly stressful.",
  twoPoint: "Two-point try converted. Bold choice, tidy result.",
  tryFailed: "The try is no good. The scoreboard shrugs.",
  fieldGoal: "Field goal is good. Straight through the big yellow forks.",
  missed: "Kick missed. We will pretend that was a practice swing.",
  safety: "Safety. Football's rarest math problem.",
  interception: "Intercepted. The ball has switched friends.",
  fumble: "Fumble. Possession is now a suggestion.",
  downs: "Turnover on downs. The sticks stayed put.",
  punt: "Nice punt. Nobody had to run back for it, either.",
  onsideRecovered: "The kicking team got it back! That ball made a U-turn on West End.",
  onsideFailed: "The receiving team has it. So much for the element of surprise.",
  touchback: "Touchback. Take it to the 20, like a polite board game.",
  hit: "Big hit on the turf. Everyone popped right back up, as promised.",
  timeout: "Timeout called. A good moment to check your posture.",
  playClock: "Play clock hit zero, so we snapped it anyway. No flags here.",
  quarter: "Quarter over. Trade sides and pretend the wind matters.",
  halftime: "Halftime. The scoreboard is resting its eyes.",
  overtime: "Overtime. Nobody gets to go home yet.",
  over: "Ballgame. Please leave the stadium better than you found it.",
};

// Numbers

const H = CONFIG.football.hud;
const ORDINAL = ["1st", "2nd", "3rd", "4th"] as const;
type Spot = Pick<GameState, "down" | "toGo" | "on" | "stage">;
const toGo = (s: Spot): string => (s.on + s.toGo > 99.5 ? "goal" : String(Math.max(1, Math.round(s.toGo))));
/** "2nd and 4", "1st and goal". */
export const downLine = (s: Spot): string => `${ORDINAL[s.down - 1]!} and ${toGo(s)}`;
/** The same for the score bug: "2nd & 4", "1st & Goal", and what to call the try after a touchdown. */
export const downShort = (s: Spot): string => (s.stage === "over" ? "Final" : s.stage === "try" ? "Try" : s.stage === "onside" ? "Kickoff" : `${ORDINAL[s.down - 1]!} & ${toGo(s).replace("g", "G")}`);
/** Where the ball is: "VAN 25", "UGA 35", "50". Nothing for a try or at the end. */
export const spotText = (s: Pick<GameState, "on" | "offense" | "stage">, teams: readonly { readonly short: string }[]): string => {
  const on = Math.round(s.on);
  return s.stage !== "scrimmage" ? "" : on === 50 ? "50" : on < 50 ? `${teams[s.offense]!.short} ${Math.max(1, on)}` : `${teams[other(s.offense)]!.short} ${Math.max(1, FIELD_YARDS - on)}`;
};
/** The name of a pass at this power. */
export const passName = (power: number): "Lob" | "Touch" | "Bullet" => (power < H.touchFrom ? "Lob" : power < H.bulletFrom ? "Touch" : "Bullet");
/** Seconds left as "1:05", never 0:00 while any are left. */
export const clockText = (sec: number): string => { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
export const quarterText = (q: number): string => (q <= 4 ? `${ORDINAL[q - 1]!} Quarter` : q === 5 ? "Overtime" : `Overtime ${q - 4}`);
export const quarterShort = (q: number): string => (q <= 4 ? ORDINAL[q - 1]! : q === 5 ? "OT" : `OT${q - 4}`);
export const timeoutLine = (team: Named): string => `Timeout, ${team.name}.`;
export const overtimeLine = (team: Named, on: number): string => `${team.name} ball from the ${FIELD_YARDS - on}.`;

type Named = Pick<FootballTeam, "name">;
type Pair<T> = readonly [T, T];
export const scoreLine = (teams: Pair<Named>, score: Pair<number>): string => `${teams[0].name} ${score[0]}, ${teams[1].name} ${score[1]}`;
/** friend: two people played, so nobody is told they lost. */
export function finalLine(teams: Pair<Named>, score: Pair<number>, friend = false): string {
  return friend || score[0] === score[1] ? "Final" : score[0] > score[1] ? `Final: ${teams[0].name} wins!` : `Final: ${teams[1].name} wins.`;
}

/** How a play is called on screen. offense: who snapped it. The state in a ruling is already the next play's, on the other side of a half even with the ball the other way. */
export function resultLine(r: Ruling, teams: Pair<Named>, offense: Side): string {
  const yards = Math.round(Math.abs(r.gained)), us = teams[offense].name, them = teams[other(offense)].name, scorer = teams[r.points?.side ?? offense].name;
  const goesOn = r.state.stage !== "over" && !(r.quarterEnded && (r.state.quarter === 3 || r.state.quarter > 4)); // no down or ball to name at the half, in a new overtime or at the end
  const next = goesOn ? ` ${downLine(r.state)}.` : "", ball = goesOn ? ` ${them} ball.` : "";
  switch (r.call) {
    case "gain": return (yards ? `Gain of ${yards}.` : "No gain.") + next;
    case "loss": return (yards ? `Loss of ${yards}.` : "No gain.") + next;
    case "firstDown": return `First down, ${us}! Gain of ${yards}.`;
    case "incomplete": return `Incomplete.${next}`;
    case "sack": return (yards ? `Sacked for a loss of ${yards}.` : "Sacked for no gain.") + next;
    case "touchdown": return `Touchdown, ${scorer}!`;
    case "fieldGoal": return `Field goal good, ${scorer}!`;
    case "missed": return "Field goal missed.";
    case "extraPoint": return `Extra point good, ${scorer}.`;
    case "twoPoint": return `Two-point try good, ${scorer}!`;
    case "tryFailed": return "Try no good.";
    case "safety": return `Safety! Two points for ${scorer}.`;
    case "interception": return `Intercepted by ${them}!`;
    case "fumble": return `Fumble!${ball}`;
    case "downs": return `Turnover on downs.${ball}`;
    case "punt": return `Punt of ${yards} yards.${ball}`;
    case "onsideRecovered": return `Onside kick recovered by ${us}!`;
    case "onsideFailed": return `Onside kick recovered by ${them}.`;
    case "touchback": {
      const { driveOn, touchbackOn } = CONFIG.football.rules;
      return goesOn ? `Touchback. ${them} ball on the ${r.state.on === driveOn ? driveOn : touchbackOn}.` : "Touchback.";
    }
  }
}

export interface ResultView { readonly text: string; readonly size: "big" | "mid" | "small"; readonly side: Side | null; readonly cheer: boolean } // side: whose colors it is in. cheer: with confetti
const MID: readonly Ruling["call"][] = ["fieldGoal", "twoPoint", "safety", "interception", "fumble", "downs"];
/** The line under the score bug for a ruling: huge for a touchdown, in color for a score or a turnover, plain for the rest. you: the side of this screen, which gets the confetti. */
export function resultView(r: Ruling, teams: Pair<Named>, offense: Side, you: Side): ResultView {
  const size = r.call === "touchdown" ? "big" : MID.includes(r.call) ? "mid" : "small";
  const side = size === "small" ? null : r.points?.side ?? other(offense);
  return { text: resultLine(r, teams, offense), size, side, cheer: size === "big" && side === you };
}

/** The rows of the final screen: Vanderbilt's number, what it is, the visitors'. */
export function statRows([a, b]: Pair<TeamStats>): readonly (readonly [string, string, string])[] {
  const row = (label: string, of: (s: TeamStats) => string | number): readonly [string, string, string] => [String(of(a)), label, String(of(b))];
  return [
    row("Total yards", (s) => Math.round(s.runYards + s.passYards)), row("Rushing", (s) => Math.round(s.runYards)), row("Passing", (s) => Math.round(s.passYards)),
    row("Completions", (s) => `${s.completions}/${s.attempts}`), row("First downs", (s) => s.firstDowns), row("Sacks", (s) => s.sacks), row("Turnovers", (s) => s.turnovers), row("Plays", (s) => s.plays),
  ];
}

// Colors

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]: RGB): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
/** WCAG contrast, 1 to 21. */
export const contrast = (a: RGB, b: RGB): number => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const BLACK: RGB = [0, 0, 0], WHITE: RGB = [1, 1, 1];
/** Pure black or pure white, the one that reads better. Whatever the color, the better of the two is never under 4.58 to 1, so small text passes on any team. */
export const inkOn = (c: RGB): RGB => (contrast(c, WHITE) >= contrast(c, BLACK) ? WHITE : BLACK);
export const css = (c: RGB): string => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;

export interface Paint { readonly main: RGB; readonly trim: RGB; readonly ink: RGB } // ink: text on main
/** A team's card on the screens. A black team's card is dark gray, so its edge, a darker shade of the team's color like everyone's, still shows. */
export const cardColors = ({ main: [r, g, b], ink }: Paint): { readonly main: RGB; readonly edge: RGB; readonly ink: RGB } =>
  ({ main: Math.max(r, g, b) < H.card.black ? H.card.lifted : [r, g, b], edge: [r * H.card.edge, g * H.card.edge, b * H.card.edge], ink });
const apart = (a: RGB, b: RGB): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** A school's color and its second one. A team that wears white at home shows the color it wears away. */
export function teamPaint({ home, away }: Pick<FootballTeam, "home" | "away">): Paint {
  const all = [home.jersey, away.jersey, home.helmet, home.trim, home.pants, home.digits], main = all.find((c) => Math.min(...c) < 0.8) ?? home.jersey;
  return { main, trim: [home.trim, home.helmet, home.pants, home.digits].find((c) => apart(c, main) > 0.35) ?? inkOn(main), ink: inkOn(main) };
}
/** Both teams of a game. Two in nearly the same color (black Vanderbilt and black Missouri) are told apart by turning the visitors' colors round. */
export function gamePaints(teams: Pair<Pick<FootballTeam, "home" | "away">>): Pair<Paint> {
  const [a, b] = [teamPaint(teams[0]), teamPaint(teams[1])];
  return [a, apart(a.main, b.main) > 0.3 ? b : { main: b.trim, trim: b.main, ink: inkOn(b.trim) }];
}
