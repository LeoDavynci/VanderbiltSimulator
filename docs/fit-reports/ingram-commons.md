# Ingram Commons exterior fit

The fit covers the ten first-year houses and the Commons Center. The ten supplied plans establish exterior wall breaks, upper-storey setbacks, portico positions and both covered Wyatt connectors. The Commons Center retains its LiDAR-derived main roof and corner masses and adds a recessed glazed dining elevation, roof lantern, terrace, stair flights, railings and paving.

## Registration

| Building | OSM record | Plan sheets | Modeled high point above the footprint datum |
| --- | --- | ---: | ---: |
| Crawford House | `way/544597175` | 6 | 23.15 m |
| East House | `way/370613542` | 3 | 14.4 m |
| Gillette House | `way/422234455` | 6 | 20.5 m |
| Hank Ingram House | `way/544597172` | 7 | 24.65 m |
| Memorial House | `way/422239142` | 5 | 15.6 m |
| Murray House | `way/544597174` | 6 | 19.4 m |
| North House | `way/307017789` | 6 | 19.6 m |
| Stambaugh House | `way/544597173` | 5 | 21.05 m |
| Sutherland House | `way/544597176` | 5 | 19.7 m |
| West House | `way/307017788` | 4 | 15.4 m |
| Commons Center | `way/370608816` | Exterior photos and terrain | 22.7 m |

Footprints and grid bearings are registered to the baked game world. Main eaves and the roof-height envelope use the 0.5 m USGS building returns. Sills, portico and apron dimensions, arcade columns, trim dimensions, roof finishes and exact façade openings are visual estimates tied to the baked terrain. The playable interiors use the existing generated lobby.

## References

The local, ignored archive is indexed in `data/reference/commons-center/sources.md`. The house folders contain their plan PDFs and Vanderbilt housing photos. Fresh captures include the south and east Google Maps 3D views and a straight-down view. Google supplied no acquisition date for the 3D imagery. The September 2013 terrace panorama corroborates glazing and masonry still visible in the newer imagery. The contractor photo and Vanderbilt's 2023 move-in video supplement the recent map coverage. The 2007 aerial supplies context for hardscape obscured by mature trees. [Vanderbilt housing](https://www.vanderbilt.edu/student-affairs/housing/first-year-housing/), [Hardaway Construction](https://www.hardaway.net/portfolio/vanderbilt-university-the-commons-center), [Vanderbilt Move-In Day 2023](https://www.youtube.com/watch?v=OATdjhcaWkk), [SimmonsSTUDIO](https://www.simmonsstudio.design/vanderbilt-university-martha-rivers-ingram-commons).

Trees and camera coverage limit ground-level comparison on the rear elevations, some flanking entry grades and the street-end service walks. Imagery and PDFs stay out of the build.

## Review

The `fit-commons-` views include principal and rear elevations, two obliques, an overhead and an approach for each building. Clean and normal screenshots are in the ignored `tests/e2e/out` folder. Photo scores follow the building-fit rubric. A normalized score uses the points that had enough reference and render evidence to judge. The first round lacked a prior matched capture for the five regression points.

The first review found the generic arched windows, both missing Wyatt connectors, and the Commons Center's incomplete glazing and terrace. The second round added both covered walks, replaced the arch texture, corrected the roof field colors, added the dining transoms and pilasters, and fitted the dining terrace outline. The third round narrowed the sash windows, added portico lunettes and oculi, fitted the quad aprons and added the terrace rails.

| Building | Round 1 / 100 | Round 2 / 100 | Final points judged | Final / 100 |
| --- | ---: | ---: | ---: | ---: |
| Crawford House | 70.3 | 82.2 | 80.6 / 95 | 84.8 |
| East House | 70.4 | 87.1 | 89.3 / 100 | 89.3 |
| Gillette House | 80.1 | 88.3 | 91.6 / 100 | **91.6** |
| Hank Ingram House | 74.7 | 84.3 | 85.0 / 95 | 89.5 |
| Memorial House | 72.5 | 79.2 | 86.6 / 100 | 86.6 |
| Murray House | 73.4 | 83.2 | 84.6 / 95 | 89.1 |
| North House | 77.1 | 86.8 | 85.25 / 95 | 89.7 |
| Stambaugh House | 73.2 | 81.1 | 86.5 / 100 | 86.5 |
| Sutherland House | 75.8 | 84.0 | 84.5 / 95 | 88.9 |
| West House | 71.3 | 87.8 | 90.8 / 100 | **90.8** |
| Commons Center | 69.8 | 89.4 | 89.3 / 100 | 89.3 |

Gillette and West cleared the 90-point threshold. The other nine retain the photo-fit flag. The largest remaining differences are Crawford's center stone base and door surround, the depth and recessed west wing of the Commons Center terrace, Memorial's capped apron edge, and the thickness of Stambaugh's balcony fascia. The review also noted estimated sash spacing, roof equipment, and the stone base courses at Hank Ingram, Murray and Sutherland. Tree cover prevented scoring one site item each at Crawford, Hank Ingram, Murray, North and Sutherland. Scores are from the visual rubric. After the third review, a targeted trim correction moved the projecting pilasters clear of the sash openings at Crawford, Hank Ingram, Murray and Sutherland.

## Gameplay and build

The collision-enabled Chromium probe started on loaded sidewalks with street props enabled. It reached all ten house doors and both dining terrace doors, displayed the correct **B** prompt, and returned to the exterior approach after entering and exiting each lobby. The approach walks also reached both Commons Center terrace stair landings.

The first connector probe found 1.25 to 1.96 m of underside clearance against baked grade. Raising the canopies to a common 17.9 m campus elevation provides at least 2.8 m of headroom on their sampled centerlines. The corrected routes passed along both curved runs, through each waypoint to the Wyatt end, with the same collision settings. The grass exclusion now follows each covered walk, with a unit check for ground inside and beside the paving.

- `npm run validate:buildings` passed for all 1,117 meshes and all 1,134 modeled entrances on the baked terrain.
- `npm test` passed all 332 tests.
- `npm run build` passed with the existing Vite chunk size warning.
- The generated data changed exactly eleven building specs. The PDFs and study imagery are ignored by Git and excluded from the shipped game.

The project FPS check remains a laptop measurement.

## 2026-12-22: grounds, stone trim and the Commons Center front

Worked from fresh references: one front photo per house from the university's housing page (uploaded November 2025), Google Earth obliques dated 12 October 2025, 2026 Google Maps plans with and without leaves, move-in photos from August 2025, and an August 2026 photo of the bronze. The archive is `data/reference/commons-2026/`, one folder per house plus `commons-center` and `grounds`. The imagery predates the residence hall construction that started in December 2025, and none of it is modelled.

- **Lower quad** (`shared/commonsGrounds.ts`): the bank between the drive and the oval lawn now has a curved stair on each side, a three leg switchback ramp with rails, the straight stair in two flights by Hank Ingram, and Memorial's stair. They meet on a level junction plaza. The ramp stays under 1 in 12.
- **Statue terrace**: the seated bronze (`src/world/ingramStatue.ts`, stylized, no likeness) on a granite plinth, facing south with its back to the Commons Center, on a round herringbone brick terrace with granite edging and seat blocks.
- **Hank Ingram**: brick patio behind a low capped wall with red umbrellas, two pale stone storeys under four of brick, pilasters on the end pavilions.
- **Walks** (`shared/commonsWalks.ts`): the lower quad and Commons Center lawn walks are retraced. The mapped lines were about 1.5 m off the photographs.
- **Gillette**: the front door is a storey above the garden. A stair bridge between brick piers crosses the lower walk to the porch.
- **All ten houses**: warmer brick, white six over six sashes with stone sills and keystones, pale cornices, pedimented white doors, thicker porch columns, patinated porch roofs, and brick patios behind curved seat walls where the aerials show them.
- **Stambaugh**: the stone ground storey stands forward under the columns, with the door in it.
- **Commons Center**: concave stone dining front with five glass bays, hipped pavilion roofs, a flat west wing with skylights, and a level terrace behind a curved seat wall. The raised deck, its stairs and railings are gone.

`npx tsx tests/e2e/commonsWalk.ts` walks the player along the routes with collisions on. `tests/unit/commons-grounds.test.ts` ties the fixed heights to the terrain. Views: `site-commons-*`.

This pass was not scored. The scores above are for the earlier model.

### Walkthrough check, same day

Checked the district as an architect (geometry) and as a student (walking it), then fixed what failed:

- Patio walls crossed the walk along every house. The patios now reach out as far as the aerials show (9 to 13 m), with open sides for the walk and the wall only round the lawn end.
- Porch steps at East and West stood in that walk. Crawford's landing, and two new back doors, had hidden ledges of 0.6 to 0.8 m.
- The ramp's inner rails met at its turns. The landings are longer and the ramp is 1.8 m wide.
- Hank Ingram's two blank recesses are arched doors. Stambaugh's garden patio has a door. West, East, Memorial, Gillette, Murray, Crawford, Sutherland and Hank Ingram have a second way out. Memorial's and Gillette's follow the aerials, the others are assumed. (Sutherland's was wrong, see 2026-12-27.)
- `public/world/paths.json` carries the retraced walks, so students, routes, lamps and the map follow them. 149 lidar trees moved up to 4 m, off walks, roads and patios (`tools/build/commonsTrees.ts`).

`tests/unit/commons-logic.test.ts` keeps these rules: a way in for every building, no crossing rails or walls, no walk through a wall, clear widths for the avatar, no ledges at doors, no tree in a walk. `tests/e2e/commonsWalk.ts` walks to every door and along every house.

## 2026-12-27: Sutherland's stair doors

The floor plans show three ways into Sutherland House, and no door in the rear wall. The assumed rear door is gone, with its stoop, steps and walk. Each stair now has a single metal door in the end wall: west on floor 1 (u -879.87, sill 1 m) and east on floor 2 (u -878.7, sill 3.92 m, one storey above the front door). Sills are above the footprint datum. The west sill is 0.7 m above floor 1, so that the baked ground stays below it. The plans give the positions; the door finish, stoops and canopies are assumed. This correction was not re-scored.

## Still open

- Only Sutherland House has an interior ([report](sutherland-house-interior.md)). The other doors say "Interior coming soon".
- Stair riser counts, wall heights and planting are estimates from the aerials.
- Hank Ingram's projecting bay window is left out.
- North House's side stairs and the stairs between the upper and lower quads keep their mapped shape.

