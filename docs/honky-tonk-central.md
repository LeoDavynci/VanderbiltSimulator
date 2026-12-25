# Honky Tonk Central, inside

The three floor bar at 329 Broadway, corner of 4th Avenue, open since 2011. Outside: `shared/broadway/south.ts`. Inside: plan in
`shared/honkyTonkPlan.ts`, placement in `src/world/honkyTonkInterior.ts`, pieces in `src/world/honkyTonk/`, tunables in
`CONFIG.honkyTonk`. No likeness and no real brands: every beer, band and menu line is made up.

## What the sources show

Read 25 December 2026. No floor plan and no photo of the inside was found, so the rooms are our own. Nothing is copied into the repo.

| Source | Shows |
| --- | --- |
| One Google Maps photo of the place, May 2016, private reference | The outside at night: red brick, big dark windows with a neon beer sign in nearly every one, balconies packed with people on both upper floors, tall strips of white light either side of the corner. |
| Google Earth, October 2025 | Three tall window bays, black trim, a steel canopy and a narrower brick building beside it with the same name. |
| Search summaries of listings (Visit Music City and others) | Three floors, three stages, three bars, 840 people; one listing says the upper level looks over the main stage. |
| Search summaries of visitor reviews (Tripadvisor) | A band on every floor. The upper floors have balconies over Broadway, the top one with a few tables. Air conditioned but open to the street. The street floor is the loud one, on the second you can talk. |

The pages themselves could not be opened here, so the last two rows rest on search summaries. A second try at Google Maps loaded no photo.

## The footprint

The corner building is 13.8 by 35 m and the narrow one 7.5 by 28 m. Both have a door called Honky Tonk Central, so here they are one bar with
arches through the wall between them.

| Level | Height | Rooms |
| --- | --- | --- |
| 1, Main Line | 0 m | Ticket booth, 13 m bar, dance floor and stage under a two storey well, lost luggage counter, kitchen hatch, two restrooms, and Kevin the mechanical bull in the narrow building |
| 2, Dining Car | 4.8 m | Two balconies, carriage booths at the 4th Avenue windows, rail over the stage below, departures board, 11 m bar, second stage, two restrooms |
| 3, End of the Line | 8.95 m | Two balconies, barn loft with hay bales, painted line dance steps and the third stage, covered wagon, bar, pool table, two cornhole lanes, green room |

## Real, read, invented

- **Matches the outside model:** footprint, both doors, every window on both streets, the four balconies, floor heights (set from the window rows).
- **From text and the photo:** three floors with a stage and a bar each, open balconies with stools, a level that looks down on the main stage,
  neon in the windows, the second floor as the quiet one.
- **Invented:** every room's place and size, the railway station theme (from the word Central), the bull, booth, wagon, games, kitchen, lettering,
  prices, bands and beers.

## How it is built

- Three floors, each one collided mesh (walls and floors), one drawn mesh (furniture) and its own nine lights; one unlit mesh for neon; three moving
  pictures (departures board, toy train round the well, neon boot). About 25 draw calls and 250,000 triangles.
- One 4096 px sheet is painted when you walk in (`print.ts`) and freed when you leave.
- Stools, chairs and benches are seats, so the game's own generic patrons fill some of them and you can sit in the rest.
- It stands right above the real building, 980 m up, so the map and the neighborhood name stay right.
- `tests/unit/honky-tonk-central.test.ts` checks doors, windows and balconies against the outside, closed walls, a way to every room, all three
  stairs both ways and the balconies with the player's physics, and the budgets.
