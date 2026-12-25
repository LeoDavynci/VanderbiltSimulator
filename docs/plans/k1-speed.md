# K1 Speed go-karting

Walk to EBI Circle, call a ride, race friends at K1 Speed Nashville.

## What the research says
- EBI Circle is one of Vanderbilt's signed ridehail stops (vanderbilt.edu/movevu/ridehail). On our map it is the turnaround west of EBI, off West End (way/259811262).
- The venue publishes a map of the adult track (k1speed.com/nashville-location/track.html). It is drawn in perspective; `shared/k1Track.ts` holds it with the perspective solved out.
- League laps on YouTube are 25.9 to 26.9 s (videos MSA-ilmCwdE, j0w2VpGWlH8, rH4jHazd8Jk). That sets the scale: 297 m round, 6 m wide.
- The hall (videos 3c0nCRpEU3M, 1xgqPNc_By0): polished grey concrete, white walls and columns, a low white deck roof with round lamps, red and white plastic
  barriers on black strips held by springs, a grey panel rail for spectators, twelve painted grid boxes.
- Formats: Arrive and Drive ranks by fastest lap. Challenge GP and Grid Night line up on a grid and race for position.
- From F1: five red lights one second apart, out after a random hold; a jump start costs 5 s; the grid is set by earlier lap times; once the winner is home
  everyone finishes the lap they are on; blue flag for a kart about to be lapped.

## How it plays
1. A ring at EBI Circle. E calls a ride, a car pulls up, E gets in, fade to the hall.
2. The hall is its own relay room (`k1-speed`) and an interior like any other. You arrive in the lobby, beside the start straight, and watch the race over the rail.
3. E at the desk checks you in for the next race. 1 votes time trial, 2 votes grid race. Most votes wins, a tie is a grid race.
4. The countdown runs, karts appear on the grid, lights, 12 laps, results, back to the lobby. People who came in meanwhile are the next race.
5. Alone or offline you can still drive: the same session code runs in the browser.

## Pieces
| Piece | Files | Built by |
| --- | --- | --- |
| Track data, wire types, rules | `shared/k1Track.ts`, `src/net/kart.ts` | lead |
| Kart and helmet model | `src/world/kartMesh.ts`, `src/world/kartDecals.ts` | Opus |
| Hall, barriers, lobby | `src/world/k1Hall.ts`, `src/world/k1Barriers.ts` | Opus |
| Session, relay | `src/net/kartSession.ts`, `src/net/protocol.ts`, `src/net/lobby.ts`, `server/` | Sonnet |
| Kart physics, driving, remote karts | `src/vehicles/`, `src/player/walker.ts`, `src/systems/remotePlayer.ts`, the kart pose flag | Sonnet |
| Ride hail, race system, HUD, wiring | `src/systems/rideHail.ts`, `src/systems/kartRace.ts`, `src/ui/kartHud.ts`, `src/main.ts` | Sonnet |

## Done when
- A unit test drives a kart round a lap with the real physics in 24 to 30 s without touching a barrier.
- Two browsers on a local relay check in, vote, race and agree on the result.
- npm test and npm run build pass. The frame rate is checked on the laptop.
