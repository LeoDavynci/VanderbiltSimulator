# Handover: a club inside Jason Aldean's Kitchen + Rooftop Bar

State on 25 December 2026: built and walkable, **not finished and not on the door**. The inside you walk
into is another one: `src/world/aldeanInterior.ts`, four levels with a rooftop.

## The idea

A barn that ate a nightclub, so that it looks nothing like the club at the Lucky Bastard Saloon (`docs/lucky-club.md`). The light rig is
"Tractula", a tractor on eight legs of irrigation pipe over the crowd, after what is written about Arcadia's Spider at Glastonbury. The room is
invented: no picture of the real inside was seen, only search summaries (four floors, six bars, two big video walls). Keep it that way in words
and signs: no likeness of the singer, no maker's name on the tractor.

## Outside facts

- Lot `way/464661784` in `shared/broadway/south.ts`, 307 Broadway, south side, u 75.5 to 91.6, front at 15.5: 16.1 m wide, 42 m deep.
- Heights: 13.8 m at the front, 18.3 m behind it, 19.3 m at the back.
- One door, "Jason Aldean's Kitchen + Rooftop Bar", at x 8.05, 2.4 m wide, 2.8 m high.
- The roof deck outside is at 13.8 m, x 0.4 to 15.7, 0.8 to 10.6 m back. It has no door. To reach it, add one under `extra.doors` of the lot, as
  the candy shop does for Casa Rosa.

## Plan and sizes

Scale 1:1 on the real footprint, all numbers in `shared/barnClubPlan.ts`. x runs along the front, b back from it, y up from the sidewalk floor.

| Place | Where | Size |
| --- | --- | --- |
| Mudroom and The Dipstick | b 0 to 5 | ceiling 3.9 m |
| Corn maze | b 5.4 to 12.8 | one path 2.1 m wide |
| Barn | b 13.2 to 41.7 | eaves 10.6 m, ridge 15.2 m |
| Lit field | b 17.6 to 31.4 | 9.3 by 13.8 m |
| Stage with the silo and bale walls | b 35.4 to 41.7 | 1 m high, silo 7.2 m |
| Hayloft | at 4.2 m, round three sides | stairs on the right, 26 risers |

## Built

- Every room above, three bars, stairs, rails, collision, seats, signs, ten lamps, the moving line of words.
- The show: Tractula with walking legs and lamps at its feet, the lit field, 72 lit bales, swaying corn, the lid of the silo, fog, paper, 46
  dancers, and a song of its own (`DIESEL`).
- The grain chute: E in the hayloft, down into a bin of corn. Ridden from top to bottom in the game.
- `tests/unit/barn-club.test.ts`: 14 tests for doors, reach, stairs, stage, chute, feet over heads, gentle light.
- Before the door was shut, walking in from the street with E and out again worked.

## Missing

- **The DJ cannot be seen** in the window of the silo. Not understood yet. Look at `crowd()` in `src/systems/barnShow.ts` and the window in
  `hall()` in `src/world/barnClubInterior.ts`.
- Never looked at in the game: the last round of changes. Boards, lanterns, shelf and milk cans in the front rooms, two wind pumps on the walls,
  lighter GRAIN letters, the Tractula sign moved up.
- The music has never been listened to, and the frame rate was not judged on a real laptop. Measured headless before the last round: 144 to 177
  thousand active triangles, 36 to 55 active submeshes.
- The way to the roof deck, restrooms, and more to do on the loft.
- When it is done: `docs/broadway.md`, `docs/building-status/broadway.json`.

## Files

| Part | File |
| --- | --- |
| Plan | `shared/barnClubPlan.ts` |
| What stands still | `src/world/barnClubInterior.ts`, signs in `src/world/barnClub/print.ts` |
| Shapes that move, and where they go | `src/world/barnClub/moving.ts`, `src/world/barnClub/show.ts` |
| The show in the game | `src/systems/barnShow.ts` (`BARN_VENUE`, already in the list in `src/main.ts`) |
| Numbers | `CONFIG.barnClub` in `src/core/config.ts` |

Shared with Lucky Bastard, so a change shows up in both: `src/systems/clubRoom.ts` (base of a show, crowd, fog, paper), `src/systems/clubMusic.ts`
(songs and the clock), `src/world/luckyClub/show.ts` (parts of the song), `src/world/luckyClub/kit.ts` and `signSheet` in
`src/world/luckyClub/print.ts`, and `bar` and `wheel` in `src/world/luckyClubInterior.ts`. The seat that carries a ride is in
`src/systems/furniture.ts`.

Rules that hold for both: at most ten lamps, nothing flashes the whole view, the quickest change is once a beat, and "Reduce camera motion" has to
calm whatever is added.

## Looking at it

Open the door by putting this next to the line for `LUCKY_LOTS` in `src/systems/buildingAccess.ts`, with its imports (`BARN` and `BARN_DOOR` from
`shared/barnClubPlan`, `buildBarnClubInterior` from `src/world/barnClubInterior`):

```ts
INTERIORS[BARN] = { name: "barnClubInterior", elevation: CONFIG.barnClub.elevation, build: buildBarnClubInterior, lightColor: CONFIG.barnClub.lightColor, entranceNames: [BARN_DOOR] };
```

Then `npm run dev` and in the browser console `buildingAccess.visit("way/464661784")`. `clubShow.skipTo(beat)` jumps in the song when used right
after going in: 0 groove, 48 break, 64 build, 80 drop. `walker.setFixedView({ pos: [x, y, z], target: [x, y, z] })` holds the camera, null lets go.
The room is at height 1000.
