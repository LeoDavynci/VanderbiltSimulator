# Football: Vanderbilt against the SEC

Status: being built, all steps in one go at the user's request, on `feat/football`.

Walk to midfield at FirstBank Stadium, press E, pick one of the other 15 SEC teams, and play a full game of 11 on 11
football as Vanderbilt. You call the plays, play the quarterback, become whoever has the ball, and play defense too.

This is a new feature that is not in the PRD. Step 1 adds a paragraph to docs/PRD.md.

## 1. Choices

Settled by the user on 2026-12-29:

- Real school names, colors, logos and players are all allowed. This overrides "no real people" (CLAUDE.md, CONTRIBUTING.md, docs/PRD.md) and
  the Vanderbilt-marks-only rule for this mode only. Step 1 records it in docs/decisions.md and adds the exception to those files, so reviewers do not reject it.
- You play defense as well as offense.
- Logos and real names may be public. If a school asks for them to come down, they come down.
- Rosters are the 2026 season's.
- Friends play against each other, one on each team. No teammates on one side for now.
- No mascots except Mr. C, who is already in the game, on Vanderbilt's sideline.
- Playing friends comes later, but the game is built for it from the first line. See "Built for two players" in section 4.
- How hard a team is comes from the final 2026 SEC standings, Georgia first and Vanderbilt last. The starters' ratings only decide who is better inside a team.
- No work on the realistic (Hyper) graphics style. The game is built and tuned for the normal style.

Defaults, unless the user says otherwise:

| Question | Default |
| --- | --- |
| Rosters | The 2026 season's starters: 11 on offense, 11 on defense and a kicker for each of 16 teams, 368 in all, as a fixed list with its date on it, not updated by itself |
| What a player is | Name, number, position, height and build. Skin and hair are varied at random, not taken from the real person. No face likeness and no photos |
| Ratings | Our own, 1 to 99, worked out by one formula from public 2026 stats. Never copied from Madden or EA |
| Jokes | About the game and the made-up announcer, never about a named player |
| Logos | On helmets, opponent cards, midfield for Vanderbilt only, and the videoboard |
| Size and length | 11 on 11, 4 quarters of 2 minutes, about 12 to 15 minutes to play |
| Tone | Big silly tackles, everyone bounces straight back up. No injuries |

## 2. What already exists

| Need | Already there | Use |
| --- | --- | --- |
| Field, lines, posts, stands | `src/world/stadiumBowl.ts`, `CONFIG.stadium.field` | As is. 100 yards goal line to goal line, 53.5 wide, college hash marks |
| Field to world coordinates | `toWorld`, `toLocal`, `turfY` in `src/modes/kick.ts` | Same approach, origin at midfield |
| Field goals and extra points | `src/modes/kick.ts`, `src/props/kickFlight.ts`, `src/ui/kickHud.ts` | Same meter, flight and posts, from the spot of the ball |
| The ball | `src/props/football.ts` | As is, plus a spiral for passes |
| A team sport with AI | `src/sim/volleySim.ts`, `src/systems/lawnGames.ts` | The template: a pure sim, one system that draws it |
| Many people cheaply | `src/systems/peopleRenderer.ts` | One set of 22, posed with one shared rig |
| Hits and falls | `ragdollPose` (used by the walker when knocked down) | Tackles |
| People in the stands | `src/props/instanceSet.ts` | Blobs of color as thin instances. The bowl has no seat positions yet, so it must export them |
| Taking over the camera | `src/systems/helicopter.ts`: walker off, avatar hidden, own camera | Same pattern |
| Bottom bar, how-to-play card, map dot | `src/ui/sportBar.ts`, `sportGuides.ts`, `howToPlayData.ts`, `sportMarks.ts` | Add one entry to each |
| Only one game at a time | `modeStarted` event, `inGame`, `sportGames` in `src/main.ts` | Register, so rides, webs, tag and field goals switch off |
| Matches between players | `src/net/matches.ts`: seats, a host, a shared seed, events passed on by the relay. Volleyball uses it | Same, with a new `football` game |

Missing: football rules, plays, player AI, a broadcast camera, football poses, helmets and uniforms, the scoreboard and
play-call screens, and sounds.

## 3. How a game plays

1. **Start.** A ring at midfield, 30 m clear of both field goal rings. E opens the opponent grid: 15 cards with logo, colors, place
   in the final 2026 SEC standings and your record against them. Pick one, pick Easy, Normal or Hard, go. The how-to-play page can also start you
   at the ring, as it does for other sports.
2. **Call a play.** Six cards on keys 1 to 6. On 4th down, punt and field goal take two of the slots. The opponent calls one from the same book.
3. **Run it.** Snap, throw or run, whistle, result ("2nd and 4, gain of 6"), next play. No loading or fades between plays.
   On defense, "Skip to our ball" plays the rest of their drive out for you.
4. **Finish.** Final score, a few numbers, your record saved. L at any time asks before leaving. Leaving is not a loss.

### Controls

| When | Keys |
| --- | --- |
| Play call | 1 to 6, or click a card |
| Before the snap | Space snaps. Each receiver's number floats over them |
| Quarterback | WASD moves. 1 to 5 throws to that receiver: tap for a lob, hold for a bullet. Holding a direction leads the throw that way |
| Running with the ball | WASD, Shift sprints (runs out), Space jukes, E stiff arms, X dives |
| Defense | WASD, Shift, Q switches to the defender nearest the ball, E tackles, Space jumps for a pass |
| Kick | E on the needle, the same as field goals |

Once a pass is caught or a handoff is made you control the ball carrier, and the camera glides to them instead of cutting.

### Rules kept

Downs and distance, the clock (stops on incompletions, out of bounds, scores and turnovers, and on first downs in the last two minutes of a half, so all through
the 2nd and 4th quarters), 25 second play clock, touchdowns,
extra points, two point tries, field goals, safeties, interceptions, fumbles, punts, three timeouts a half, ends swapped each quarter, college overtime
from the 25 (two points are a must from the second one, and from the third on it is only tries for two). Where college and NFL rules differ, college wins: a missed
field goal comes back to the line of scrimmage, and touchbacks to the 20.

### Compared with Madden and real football

Asked for by the user on 2026-12-29: three helpers compared the game with Madden 24 to 26, EA College Football 25 and 26, and the college rules. Taken over, with no new keys:

- Offense: the badge names a lob, touch pass or bullet; going up for a catch, securing it or keeping stride; throwing the ball away; runners who wait for their blocks; the called play drawn on the turf before the snap.
- Defense: pushing or slipping out of a block; knocking a pass down or going for the interception; the hard tackle as a gamble; switching toward a held direction; more defenses, dealt by situation; a wide view and your man's job on the turf before the snap.
- Both: the college rules above, the ball's yard line on the scoreboard, and averages near those of the SEC.

Not taken over: hidden boosts for the computer on hard, menus before the snap, star abilities, icons that shake or vanish in a loud stadium.

### Left out on purpose

- Penalties, except that delay of game simply snaps the ball.
- Kickoffs and punt returns: drives start on the 25, and a punt is worked out and shown as a result.
- Audibles, hot routes, custom playbooks, player upgrades, trades, franchise mode, replays, commentary voices.
- Phone controls. The ring is hidden on phones.

## 4. How it is built

Everything that decides the game is pure and seeded, so tests can play thousands of plays without a browser. Yards are used for rules,
meters for movement. Field frame: `x` to the offense's right, `z` toward the goal it attacks.

| File | Job |
| --- | --- |
| `shared/secTeams.ts` | 16 teams: id, name, colors, logo file |
| `shared/secRosters.ts` | Every real player's name, number, position, size and ratings. Real people are only in here and in `tools/fetch/secStarters.json`, which it is made from |
| `public/football/logos/` | The 16 logos. The only folder with other schools' marks in it |
| `src/modes/footballRules.ts` | Pure. Game state and `applyResult(state, playResult)`: downs, clock, score, possession, overtime |
| `src/sim/footballPlays.ts` | Pure data. About 12 offense plays and 6 defense calls: where each of the 11 lines up and what they do |
| `src/sim/footballSim.ts` | Pure. One play from snap to whistle at a fixed 60 steps a second |
| `src/sim/footballAi.ts` | Pure. The opponent's play calls and quarterback |
| `src/sim/footballView.ts` | Pure. Where the camera goes |
| `src/player/footballPose.ts` | Pure. Stances, throw, catch, carry, stiff arm, block, dive |
| `src/world/footballGear.ts` | Helmets, shoulder pads and jersey numbers, as thin instances following the bodies |
| `src/systems/footballGame.ts` | The System: input, sim, drawing, sounds |
| `src/ui/footballHud.ts` | Opponent grid, play cards, score bug, result line |
| `CONFIG.football` | Every tunable number |

### Built for two players

The rule for every step: the sim never knows who is a person. That is what makes online play an addition later instead of a rewrite.

- **Seats, not "the player".** Each side has a controller that is this keyboard, the AI or a friend. A controller hands the sim one small input per step:
  move direction, buttons and the play picked. Keyboard code lives only in `footballGame.ts`.
- **One computer decides.** The host runs the sim and sends results. The other side sends inputs. Computers are not expected to work out identical plays, since
  browsers can differ in the last digit of their math.
- **Snapshots from the start.** `snapshot()` and `applySnapshot()` are written with the sim in step 2: rules state, 22 positions in centimeters, the ball. It must
  fit the relay's limit of 1,024 bytes an event. Ten a second is well under its 60 messages a second for each player, and the drawing fills in between.
- **Either side is playable.** The camera, controls, play cards and score bug work for the visitors and for both directions. Vanderbilt is not hard coded as "us".
- **Nothing pauses the match but the rules.** The play clock runs on the host and picks a play when it runs out, so a friend who wanders off cannot freeze the game. If the host leaves,
  the other computer carries on from the last snapshot, against the AI.

Step 7 is built: `src/net/footballLink.ts` carries it, `footballGame.ts` has the way in and out, and `footballPlay.ts` draws the friend's screen from the snapshots. The relay has to be deployed before it works in public.

### The play sim

- **Movement.** Every player steers toward a target with a top speed and a limit on acceleration, so cuts cost speed. Linemen about
  6 m/s, receivers and corners about 9. Bodies push apart.
- **Blocking.** Each blocker takes the nearest unblocked rusher in his area. A locked pair drifts by line strength, and a seeded timer
  says when the rusher gets loose. An extra blitzer is simply unblocked. This one number sets how long you have to throw.
- **Coverage.** Man: follow a receiver with a short reaction delay. Zone: guard an area, then break on the ball in the air.
- **Passing.** The throw is aimed at where the receiver will be when it lands. Error grows with distance, pressure and running. The ball is a real arc.
- **Catching.** Decided when the ball arrives, from how close it is and how close the nearest defender is: catch, drop, swat or interception.
- **Tackling.** Within reach at speed is a tackle, less a chance to break it from the move, the angle and strength. A second tackler nearly always ends it. Rare fumbles.
- **Ratings** set speed, blocking, coverage, throwing, catching and tackling for each player.
- **Difficulty** changes the opponent's reaction delay, throwing error and play choice. It never slows your players or changes your odds in secret.

### Drawing

- The walker is switched off and parked by the ball, so world streaming, sounds and the map follow the game. All 22 are drawn by the game, yours
  included. The parked player is what friends online see.
- Team colors: `PeopleRenderer` and `RealCrowd` take shirt colors from the Look palette today. Both get one optional color override, so
  uniforms work in the normal and Hyper styles without touching saved looks.
- The real 3D stadium, always seen from a low camera behind the players. While a game is on only the stadium, its field and lights, the sky and the game itself are drawn and
  updated. The rest of campus is off, at most plain blocks where a gap would show (asked for by the user on 2026-12-29, to give the game the computer's power).
- Camera: behind and above the offense, pulling back on deep passes. On defense it stays behind your defender. Reduce camera motion turns off the glide and shake.
- A blue line of scrimmage and a yellow first down line on the turf.

### Budget

Measured from the current models: 741 triangles for a near person, 248 for a far one, about 20,000 for the whole stadium bowl.

| Item | Triangles |
| --- | --- |
| 22 players, all at the near level | 16,000 |
| Helmets, pads, numbers (target 250 each) | 6,000 |
| About 18,600 fans, painted on short flat strips | 6,500 |

The user asked on 2026-12-29 for plain blobs of color, then, as those looked too big, for smaller people on strips that share one texture. A modeled step is as
deep as two or three real rows, so it holds that many strips. Each strip starts at a random fan of a random row of the texture, and half are mirrored. The whole
crowd is one draw call and is the same on every graphics tier. The limit on draw calls stays under 500.

## 5. Steps

One step, one pull request. Each must pass its test before the next starts, and each needs `npm test` and `npm run build`.

| # | Step | Done when |
| --- | --- | --- |
| 1 | **Rules, teams and rosters.** PRD paragraph, the decision and rule exception, `secTeams`, `secRosters`, `footballRules` with tests | Tests cover first downs, turnover on downs, safety, scoring, clock stops, end of half and overtime. Every team has 23 players with a source noted |
| 2 | **Play sim.** Plays, movement, blocking, passing, tackling, AI against AI, no graphics | 2,000 simulated plays land in range: 3 to 6 yards a run, 50 to 70% completions, sacks on 4 to 10% of passes, 1 to 3 turnovers a team per game. No play runs past 15 s. The same seed gives the same play. A snapshot is under 1,024 bytes, and a sim restored from one in the middle of a play carries on to a whistle with nobody jumping. Two scripted controllers can play each other |
| 3 | **Playable offense.** Ring, camera, 22 plain figures in team colors, passing and running, score bug, play cards | You can drive the field and score. The opponent's drives are simulated and reported. |
| 4 | **Full game.** Defense with skip, kicks, punts, extra points, opponent grid, difficulty, overtime, saved record, how-to-play card, map dot | A whole game against any of the 15 teams plays from start to final score, and quitting halfway puts you back on your feet with every other game working |
| 5 | **Looks and sound.** Helmets with logos, pads, numbers, football poses, tackles, whistle, hits, crowd noise made in `sportAudio.ts` | Screenshots of a snap, throw, catch and tackle read as football at game distance |
| 6 | **Game day.** Fans in the stands reacting to plays, score on the videoboard | Your laptop holds 60 fps with 30 as the floor, checked by you, in a snap with the full crowd in view |
| 7 | **Later: play a friend.** Invite and join, a `football` game with seats in the relay, the friend's screen drawn from snapshots | Two browsers on a local relay finish a game and agree on the score. The host closing the tab does not end it for the other |

Steps 1 and 2 have no graphics, so tuning is quick. Steps 1 to 4 are the game. Steps 5 and 6 are what make it look like one.

## 6. Who builds what

Chosen by the user on 2026-12-29. Several subagents work at a time.

| Model | Work | Files |
| --- | --- | --- |
| Astra (`gpt-6.3-astra`) | Modeling and animation | `footballGear.ts`, `footballPose.ts`, tackles and falls, the uniform look, seat positions in the stands, how fans react, Mr. C on the sideline |
| Opus (`claude-opus-5-6`) | Code and logic | Rules, plays, sim, AI, camera, `footballGame.ts`, `footballHud.ts`, sounds, saves, the roster script and ratings formula, relay, tests, code review |
| Helium (`gemini-helium`) | Everything else | Finding rosters, starters, colors and logos with their sources, names and descriptions of plays, on-screen text, PRD, decisions and credits, looking over screenshots |

The lead (the main thread) writes the shared types first, hands out the work, merges it, runs the tests and the build, and is the only one to edit `main.ts` and `config.ts`.

| Step | At the same time |
| --- | --- |
| Before 1 | Lead alone: `src/sim/footballTypes.ts`, the types everyone builds against |
| 1 | Opus: rules and tests. Opus: roster script and ratings. Helium: starters, colors, sources, then the PRD and rule changes. Astra: starts on helmet and pads |
| 2 | Opus: the sim. Opus: plays, AI and the 2,000 play check. Astra: poses. Helium: play names and descriptions |
| 3 | Opus: system and camera. Opus: score bug and play cards. Astra: how the 22 stand, run and carry, so step 3 is not judged on stiff figures |
| 4 | Opus: defense and kicks. Opus: opponent grid, saves, overtime. Helium: logos, how-to-play text |
| 5 | Astra: gear, throws, catches, tackles. Opus: sounds. Helium: checks the screenshots |
| 6 | Astra: seats, fans, Mr. C. Opus: videoboard and keeping within budget |
| 7 | Opus: relay. Opus: the friend's screen |

- One owner per file, each helper in its own worktree. Nobody edits a file another is working on.
- Each step's code is reviewed by a new Opus that did not write it.
- Only Astra's work runs ahead of its step. It is merged in the step it belongs to. The user asked on 2026-12-29 for every step to be built without stopping, so step 3 is not a pause.

## 7. Risks

- **Fun.** AI that looks foolish ruins it faster than plain graphics. That is why step 2 is measured by numbers. Whether it is fun is still for the user to judge by playing.
- **Frame rate.** Cannot be judged in headless Chrome. Steps 3 and 6 need a check on the real laptop.
- **Logos and real names in public.** The repo and vanderbiltsimulator.vercel.app are both public, so "friends only" is not enforced by anything. Other schools' logos are trademarks and the
  players are real students, so a school could ask for them to come down. They sit in one folder and one file, credited in CREDITS.md as the schools' marks, so taking them out is one commit and
  the game falls back to plain colors and numbers.
- **Rosters.** 368 real players looked up by hand will have mistakes. Each team lists its source and date.
  Checked on 2026-12-29: ESPN's public pages have 2026 rosters (name, number, position, height, weight) and player stats. They do not say who starts, and linemen have no
  stats, so starters need a second source such as Ourlads' depth charts, still to be confirmed. Linemen's ratings would come from their team's rushing and sack numbers.
- **Keys.** E, Q, X, Space and 1 to 6 all mean other things on campus. With the walker off its own keys stop, and the hotbar is locked during games, but step 3 needs a test that nothing else reacts.
- **Size of `main.ts`.** It is already 1,376 lines. The game gets one registration there and nothing else.
