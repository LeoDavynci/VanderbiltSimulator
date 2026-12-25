# Centennial Park: what is there, where it goes, and the reference for it

Collected 2026-12-22. Reference images were looked at, not copied: none are in the repo. Positions are local meters (`shared/coords.ts`).
Layout data: `shared/centennialPark.ts`. Shapes: `src/world/centennialMonuments.ts`, `centennialBuildings.ts`, `centennialFigures.ts` on the
small solid kit `sculptKit.ts`. Beds: `src/props/parkPlanting.ts`.

How positions were set: the Google Maps pin for each place, checked against the satellite view overlaid on the game's own paths (they line up to
about a meter) and against live OpenStreetMap.

## Monuments and art

| Landmark | x, z | Position from | Photo used |
|---|---|---|---|
| John W. Thomas Statue and terrace | -968.5, 69.4 | OSM outline 544658962, Maps pin | Maps photos Aug 2023, May 2021 |
| Tennessee Woman Suffrage Monument | -868.3, 137 | OSM outline 957963031, Maps pin | Maps photo May 2022 |
| James Robertson Monument | -776.9, 184.5 | OSM outline 633809092, Maps pin | Maps photo Aug 2023 |
| Gunboat Tennessee Monument | -652.8, 15.2 | OSM outline 628221725, Maps pin | Maps photo Jul 2025 |
| World War I Gold Star Monument | -546.9, -128.6 | Maps pin | Maps photo May 2023 |
| Civil War Memorial | -881, -36.8 | Maps pin | Maps photo Jan 2019 |
| Woman's Department Monument | -950.7, -17.8 | Maps pin | Maps photo Mar 2025 |
| 1897 Exposition Monument | -839, 245.3 | Maps pin | Maps photo Jun 2023 (reader panel only) |
| Tree Art | -864.6, 172.8 | Maps pin | Maps photo Jul 2023 |
| Children's Memory Garden | -1041.5, 5.5 | Satellite outline, Maps pin | Maps photo Apr 2025 |

## Benches and gardens

| Landmark | x, z | Position from | Photo used |
|---|---|---|---|
| Taylor Swift Bench | -1064, 290.6 | Maps pin, moved 3.7 m to the garden side of the walk | Maps photo Aug 2025 |
| Dolly Parton Bench (added August 2026) | -1094.1, 352.2 | Maps pin | Maps photo Sep 2026 |
| Convenient Conversation, and one more of the park's conversation benches | -775.5, 106.8 and -742, 74 | Maps pin; the second is a guess | None found: same casting as the Dolly Parton Bench assumed |
| Sunken Garden | -1104, 335 | OSM garden outlines (2021 survey) | Maps photo Jun 2021, satellite |
| Lake jets | three | Satellite | Maps photo Jun 2023 |
| Lake Watauga Bridge (1906) | -1057, 302 | OSM outline 957699062 | Satellite only: parapet design is a guess |

## Buildings

| Building | Was | Now | Reference |
|---|---|---|---|
| Parthenon | square prisms for columns, blank pediments | 46 fluted Doric columns and 12 inner ones, triglyphs and metopes, carved pediments, tiled roof | Maps photos Sep 2024, Aug 2025; Google Earth Oct 2025 |
| Event Pavilion (opened 2026) | missing | cedar-lined hipped roof on paired steel posts, sandstone walls | Maps photo Sep 2026; pad seen in Earth Oct 2025 |
| Croquet Cafe | blank 10.5 m block | one-story 1963 clubhouse with glazed prow, patio and umbrellas | Maps photo Aug 2026 |
| Bandshell | small box | pointed white roof over a raised stage, brick wings | Maps photo Jul 2025; Earth |
| Picnic pavilion | stone house with a gable | open oval shelter on stone piers | Maps photo Jun 2024 |
| Performing Arts Studios | hipped house | flat brown roof, taller gym with a metal gable | Earth Oct 2025 |
| Art Center | flat box | loggia under clay tile, brick ends, walled garden | Maps photo Nov 2018; Earth |
| Park Police Station | brick house | long rust brown gable over green siding | Earth Oct 2025 |
| Gunboat Tennessee "house", 13.6 m | OSM tags the monument as a building | the monument | Maps photo Jul 2025 |
| Centennial Event Shelter | stone house | removed, the site is cleared in Earth Oct 2025 | Earth |
| Gazebo, pump house, bandshell store, art center store | 10.5 to 18 m tall | 2.8 to 4.2 m | Satellite; designs are guesses |

## Walks and drives

- Added: both Great Lawn promenades at their real 16 m width with planters, trees and benches (they were bare ribbons), the 2026 park drive
  past the cafe to Park Plaza (OSM way 1487906354), the walk on the west side of 27th, links to the pavilion, cafe, Memory Garden and benches.
- Retired: the pre-2021 center lines and fountain circle on the Great Lawn, and the car parks under the pavilion and the cafe lawn.
- Widths of the lake loop, the lawn drive and the Parthenon walks now match the satellite view.

## Lake Watauga

The baked ground ran across the lake as lawn (the lidar has a gap over the east shore, filled with flat stripes), so the game levels a basin into it at
load (`src/world/lake.ts`): one water level, graded banks, two islands. `src/world/lakeWater.ts` draws the surface with a small shader: moving ripples,
a made-up skyline for the reflection, darker water away from the shore. Walk in and you wade, then swim as in the Village pool. Cars and bikes sink to
the axles, slow down and throw spray. The spring creek uses the same water, laid over its slope. The water level and depth are guesses.

## Walked as a visitor, checked as an architect

`tests/unit/centennial-walk.test.ts` floods the real collision geometry with the avatar's size and step height (`tools/validate/walkAudit.ts`)
and fails when a door or landmark cannot be reached, a way through is too narrow for two abreast, a door is buried, blocked or missing, rails
cross, patio furniture leaves its paving, or a park walk ends in the grass. Open shelters carry an `openAir` doorstep, so they never prompt.
The cafe rail has straight cables: the real one is X-braced, the owner asked for no crossed fences.

## Not certain

- The north side was rebuilt in 2026 and the satellite view predates the finish. The pavilion's length and the exact line of the walks round it and
  the cafe are fitted from the construction pad, the Maps pins and two photos.
- Sizes of the statues are read off photos against people, benches and steps.
- The volleyball, playground, Musicians Corner and Cockrill Spring pieces are in the right place, but their designs are generic.
