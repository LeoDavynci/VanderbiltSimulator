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

### East House review, December 19

[Housing photo 01](https://www.vanderbilt.edu/student-affairs/housing/first-year-housing/) shows a broad stair, glazed double doors, a central upper sash and a low brick edge. The fitted porch now continues into six walkable full-width treads. The terrain under the brick apron eases back to the measured lawn. The existing north path stays open through the low walls.

[Peabody tour photo 02](https://storymaps.arcgis.com/stories/9a401ddc585d475596885035282e5c26) shows an East Hall inscription under an upper balcony, white pediment and ground-level railings. Placement on the lower east end facing the curved path is inferred from grade and the satellite layout in 34. Rail lengths, planting, exact riser count and window positions are estimates. The rear and the Wyatt connector have game-only views. The older score above predates this revision.

### Remaining Commons review, December 19

The gallery uses the [Housing collection](https://www.vanderbilt.edu/student-affairs/housing/first-year-housing/), [Peabody tour](https://storymaps.arcgis.com/stories/9a401ddc585d475596885035282e5c26) and the selected site photos. The archive includes the individual source URLs. Excluded 06 (uncertain), 31 and 32. Prior scores predate these edits.

| References | Local changes |
| --- | --- |
| 03, 04 Memorial | Open stair, glazed entrance, terrace seating and lawn edges |
| 05, 21, 22 Gillette | Two main flights, rounded balcony and short drive stair. End assignments inferred from grade. |
| 07, 08 Stambaugh | Separate doors to the lower and upper quads, raised colonnade and upper pediment |
| 09, 10 North | Broad entrance flight and graded approach |
| 11, 12 West | Recessed entry, full-width flight, terrace walls and seating |
| 13, 14 Crawford | Regraded landing, stone base, new window bays |
| 15, 16 Hank Ingram | Curved path connection, street end entrance and window details. Door placement estimated. |
| 17, 18 Murray | Divided central glazing and landing at the lawn crossing |
| 19, 20 Sutherland | Entrance centered on the lawn walk and low terrace walls |
| 23, 24 | Esplanade context only. Wyatt unchanged. |
| 25 to 27 Commons Center | Glazed entries, dining terrace and side stair |
| 28 Dean's Residence | Porch, steps and approach |
| 29, 30, 33 to 36 | Site alignment and relative placement. Local entrance grades estimated from the terrain. |

The extra game views document the sides and backs without matched photos. Treat those elevations, terrace depths, planting, rail spacing, stair counts and absolute heights as estimates. Samples at 5 cm intervals along the first 10 m outward from 19 doors showed no height jump above 18 cm on the centerlines. The threshold tests cover the center and both sides of each residential doorway. Building validation still flags the unrelated Branscomb Quad Market entrance.
