# Football on-screen text

Copy for the 11 on 11 football mode at FirstBank Stadium (`docs/plans/football.md`). Keep every line short enough for a small bar. Keys match the plan.

## Ring prompt

| Where | Text |
| --- | --- |
| Midfield ring prompt | `Play football` |
| Midfield ring, stadium not loaded yet | `Loading the stadium...` |
| Map label | `Football` |

## Opponent screen

| Slot | Text |
| --- | --- |
| Title | `CHOOSE YOUR OPPONENT` |
| Subtitle | `Pick an SEC team and a difficulty. Four quarters, two minutes each.` |
| Difficulty labels | `Easy` / `Normal` / `Hard` |
| Record on card | `{wins}-{losses}` |
| Rank in the league | `SEC #{rank}` |
| Start button | `Kick Off` |
| Close button | `Back` |

## How-to-play popup

Heading: `HOW TO PLAY: FOOTBALL`

| Step | Title | Text |
| --- | --- | --- |
| 1 | Call a play | `Press [1] to [6] or click a card. On 4th down, punt and field goal join the row.` |
| 2 | Snap and read | `Press [Space] to snap. Receiver numbers [1] to [5] float above them.` |
| 3 | Play quarterback | `Move with [W] [A] [S] [D]. Tap [1] to [5] to lob, hold for a bullet, hold a direction to lead. [X] throws it away.` |
| 4 | Run with the ball | `Wait for your blockers, then [Shift] to sprint. [Space] to juke, [E] to stiff arm, [X] to dive.` |
| 5 | Play defense | `Run into him to tackle, [E] for a big hit that can miss. Blocked? Time [E] or [Space]. [Q] switches, toward [W] [A] [S] [D] if held.` |
| 6 | Kick and finish | `Press [E] to stop the kick needle. [T] calls a timeout. Press [L] to leave early. Leaving is not a loss.` |

## Moment hints

Shown in the bottom bar while playing.

| Moment | Text |
| --- | --- |
| Call a play | `[1]-[6] Pick a play · Click a card` |
| Before the snap | `[Space] Snap · Numbers [1]-[5] show receivers` |
| Quarterback | `[W] [A] [S] [D] Move · [1]-[5] Throw (tap lob, hold bullet) · [X] Throw it away` |
| Our pass in the air | `[Space] Go up for it · [E] Make sure of it · No key: keep running` |
| Runner | `[W] [A] [S] [D] Move · [Shift] Sprint past the line · [Space] Juke · [E] Stiff arm · [X] Dive` |
| Defense | `[W] [A] [S] [D] Move · [Q] Switch · [E] Big hit · Blocked: [E] Shove, [Space] Spin · Skip to our ball` |
| Their pass in the air | `[Space] Go for the pick · [E] Knock it down · [Q] Switch` |
| Kick | `[E] Stop the needle in the zone` |

## Player you control

A small tag above the sprint bar: `{number}` `{name}` `{position}`. Without a name it shows the number and the position.

## Result lines

One line for every `call` value in `Ruling` (`src/sim/footballTypes.ts`). Slots: `{yards}`, `{down}`, `{toGo}`, `{team}`.

| `call` | Text |
| --- | --- |
| `gain` | `Gain of {yards}. {down} and {toGo}.` |
| `loss` | `Loss of {yards}. {down} and {toGo}.` |
| `firstDown` | `First down, {team}! Gain of {yards}.` |
| `incomplete` | `Incomplete. {down} and {toGo}.` |
| `sack` | `Sacked for a loss of {yards}. {down} and {toGo}.` |
| `touchdown` | `Touchdown, {team}!` |
| `fieldGoal` | `Field goal good, {team}!` |
| `missed` | `Field goal missed.` |
| `extraPoint` | `Extra point good, {team}.` |
| `twoPoint` | `Two-point try good, {team}!` |
| `tryFailed` | `Try no good.` |
| `safety` | `Safety! Two points for {team}.` |
| `interception` | `Intercepted by {team}!` |
| `fumble` | `Fumble! {team} ball.` |
| `downs` | `Turnover on downs. {team} ball.` |
| `punt` | `Punt of {yards} yards. {team} ball.` |
| `touchback` | `Touchback. {team} ball on the 20.` |

## Game flow texts

| Moment | Text |
| --- | --- |
| Quarter 1 | `1st Quarter` |
| Quarter 2 | `2nd Quarter` |
| Halftime | `Halftime` |
| Quarter 3 | `3rd Quarter` |
| Quarter 4 | `4th Quarter` |
| End of regulation (tied) | `End of regulation. Overtime!` |
| Overtime | `Overtime` |
| Overtime round N | `Overtime {n}` |
| Overtime drive prompt | `{team} ball from the {25 or 3}.` |
| Final (win) | `Final: Vanderbilt wins!` |
| Final (loss) | `Final: {team} wins.` |
| Final (friend match) | `Final` |
| Rematch button | `Play Again` |
| Done button | `Done` |

## Leaving and friend match states

| State | Text |
| --- | --- |
| Leave prompt title | `Leave the game?` |
| Leave prompt body | `Leaving is not a loss.` |
| Leave confirm | `Leave` |
| Leave cancel | `Keep Playing` |
| Waiting for a friend | `Waiting for your friend...` |
| Friend joined | `Friend connected. Ready to snap.` |
| Friend left | `Your friend left. Playing on vs the AI.` |
| Host left | `Host left. Taking over vs the AI.` |
| Your own connection dropped | `Connection lost. Playing on vs the AI.` |
| No connection to others | `Cannot reach other players right now. Go back and try again.` |
| A match is already on | `Two friends are already playing. Try again after their game.` |
| Timeout called | `Timeout, {team}.` |
| Delay auto-snap | `Play clock expired. Ball snapped.` |
| Skip defense button | `Skip to our ball` |

## Stadium announcer lines

Short, dry and funny. Never mention a player's name, an injury, or insult a school.

| # | Line |
| --- | --- |
| 1 | `Welcome to FirstBank Stadium. Please keep your expectations at field level.` |
| 2 | `The turf looks great. Somebody definitely watered it.` |
| 3 | `That is a first down. The chain crew is very proud of themselves.` |
| 4 | `Short gain. Technically forward, so we are calling it progress.` |
| 5 | `Loss on the play. That yardage will be missed.` |
| 6 | `Pass falls incomplete. The grass caught it cleanly.` |
| 7 | `Sack. The pocket collapsed like a folding chair.` |
| 8 | `Touchdown. Somebody cue the horn.` |
| 9 | `And the extra point is up, good, and mildly stressful.` |
| 10 | `Two-point try converted. Bold choice, tidy result.` |
| 11 | `The try is no good. The scoreboard shrugs.` |
| 12 | `Field goal is good. Straight through the big yellow forks.` |
| 13 | `Kick missed. We will pretend that was a practice swing.` |
| 14 | `Safety. Football's rarest math problem.` |
| 15 | `Intercepted. The ball has switched friends.` |
| 16 | `Fumble. Possession is now a suggestion.` |
| 17 | `Turnover on downs. The sticks stayed put.` |
| 18 | `Nice punt. Nobody had to run back for it, either.` |
| 19 | `Touchback. Take it to the 20, like a polite board game.` |
| 20 | `Big hit on the turf. Everyone popped right back up, as promised.` |
| 21 | `Timeout called. A good moment to check your posture.` |
| 22 | `Play clock hit zero, so we snapped it anyway. No flags here.` |
| 23 | `Quarter over. Trade sides and pretend the wind matters.` |
| 24 | `Halftime. The scoreboard is resting its eyes.` |
| 25 | `Overtime. Nobody gets to go home yet.` |
| 26 | `Ballgame. Please leave the stadium better than you found it.` |
