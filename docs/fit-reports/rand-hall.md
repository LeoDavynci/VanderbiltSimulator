# Rand Hall

The refit uses OSM way 1465205768 for the plan and the existing USGS LiDAR fit for major roof heights. Google Maps satellite and globe views captured December 4, 2026 show the pale roof, dark roof sections, two skylights, Fleming Yard terrace and paved service court. Google Maps did not display a capture date for those views. The June 2019 Street View from the service court helps identify the brick and glazing. Its dumpsters and the tree cover in the globe views obscure lower walls and entrances. The private capture index is in `data/reference/rand/index.md`.

The fit adds glazed bands, a raised terrace with two end stairs, an apron and transverse lawn stair, and service-court paving. Landing heights use the baked terrain. The fitted doorway, glass proportions, skylight dimensions, stair dimensions and roof details are estimates. The game camera presets cover the roof plan, two obliques, the Fleming Yard approach and the June 2019 service angle.

## Independent visual review

| Round | Judgeable points | Normalized |
| --- | --- | --- |
| 1 | 70.5/95 | 74.2/100 |
| 2 | 78/95 | 82.1/100 |
| 3 | 81.5/95 | 85.8/100 |

The fitted door placement accounts for five unjudgeable points in each round. Round 2 added continuous glazing, the terrace wall cap and the transverse stair. Round 3 extended the pale gabled connector, reoriented the skylight pair, adjusted the brick tone and filled in the service court and lawn stair approaches.


Round 3 scored 18/20 for plan, 13/15 for heights, 8.5/10 for roofs, 11/15 for facade, 18.5/20 for judgeable site details, 8/10 for materials and 4.5/5 for regressions. The remaining mismatches are the service-side glazing and footing, incomplete paving against the inset wall, simplified roof equipment and a small exposed gable face. The score is rubric-only. Rand remains flagged for photo review after three rounds, below the 90/100 pass bar.

## Technical checks

Spec regeneration, all 273 unit tests, and the production build passed. Campus geometry validation passed for all 1,117 building meshes and found at least one entrance for each. Clean and normal in-game views were regenerated after the final edit.

In Chromium with prop collision enabled, the player walked from the campus sidewalk up both end stairs, reached the terrace, saw the Rand Hall interaction prompt, and completed an enter-and-exit cycle from each approach. The player also walked from the lawn up the transverse stairs onto the lower apron. The overhead view shows the service recess open. Laptop frame rate remains unmeasured.

## Fleming Yard patio follow-up

The March 2026 Google Street View panoramas show the main glazed entrance above the broad south stair, two staggered brick ramp walls, the pale horizontal band below the upper glazing and a separate concrete stair toward Fleming Yard. The update moves the playable door to the south landing, shapes the two ramp walls and steps, and uses a gray aggregate tone for the apron and landings. It clears generated shrubs from the upper deck.

The east oblique and close overhead corroborate the patio outline. The Street View camera presets use the actual panorama positions and approximate eye height and framing. The imagery establishes the arrangement and materials. Ramp slope, exact step dimensions and threshold heights are fitted to the game terrain.

The follow-up passed all 274 unit tests, the production build, and validation of all 1,117 building meshes. With prop collisions enabled, the Chromium walkthrough reached the upper patio via the ramp and the broad apron stair, and reached the apron via the concrete lawn stair. The player used both end stairs, saw the Rand Hall prompt at the relocated entrance, and entered and returned outside from both approaches.

## Concrete around Rand

The June 2019 service panorama shows light concrete beside the loading walls and a darker paved drive. The new terrain-following surface fills the service court to the modeled walls. It also covers the gaps between Rand's dining wing and the campus sidewalks, using the existing path network and satellite view to estimate the limits outside the panorama. Inside the service court, the fitted surface replaces the overlapping render of the short loading spur.

Ground-level and overhead captures show the concrete reaching the service walls and joining the dining-side sidewalks. In Chromium with prop collisions enabled, the player walked from the service access road across the drive and onto the concrete pad, and from the dining-side sidewalk onto the new concrete strip. All 274 unit tests, the production build and validation of all 1,117 building meshes passed.

## North seating terrace and Fleming Yard deck

The September 2013 Street View at the north corner shows brick steps, dark handrails, a raised tree planter and the concrete terrace by Rand. The current fit uses those ground-level views for the terrace approach and Vanderbilt's 2019 renovation photographs for the dark board decking, planting break and colorful café seating. The [Vanderbilt engineering photo story](https://engineering.vanderbilt.edu/2019/09/11/engineering-professor-students-dive-into-fleming-yard-renovation/) records the change to recycled decking and accessible routes. The [university event-space brochure](https://cdn.vanderbilt.edu/vu-URL/wp-content/uploads/sites/151/2023/05/19201538/EAV-Event-Spaces.pdf#page=16) provides a wider view of the seating area against the building.

The deck retains a break around the existing tree recorded in the game terrain data. Its footprint, ramp slope and furniture locations are inferred from the photos and fitted to the model's terrain and sidewalk. The reconstruction uses original geometry for all site parts and furniture.

With prop collisions enabled in Chromium, the player reached the terrace from the campus sidewalk via the brick stair and crossed onto the deck. The player also reached the deck directly via the ramp. All 274 unit tests, the production build and validation of all 1,117 building meshes passed.

## Fleming Yard facades, Sarratt roof and cinema approach

The university’s 2019 photographs show grouped glass panes between narrow brick piers on the Fleming Yard terrace. The model now uses those window groups and the pale horizontal panels that separate its two rows of glazing. The Sarratt return uses related brick, glass and projecting concrete. The cinema's large western wall uses plain masonry. Window spacing, pier widths and band depths are photo estimates. Better face-on photographs would help refine the returns. [Fleming Yard photographs](https://engineering.vanderbilt.edu/2019/09/11/engineering-professor-students-dive-into-fleming-yard-renovation/) · [Student Centers brochure, PDF page 16](https://cdn.vanderbilt.edu/vu-URL/wp-content/uploads/sites/151/2010/07/05153440/Student-Centers-Event-Spaces.pdf#page=16)

The leaf-off county aerial shows a broad hipped glass roof between the two buildings and two narrow glazed runs at right angles farther back. Their plan was matched to the aerial and fitted to the half-meter roof scan. The subdivisions and curbs are estimates. The two small roof lights on Rand were moved to the part of the white roof visible in the aerial. [Metro Nashville 2026 aerial](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer)

Vanderbilt’s accessibility drawing places the public cinema entrance on the southern parking approach. The game now has a double glazed door there, alongside the existing Sarratt entrance and Rand dining entrance. The short concrete apron joins the campus sidewalk at the service lane. The precise door width and concrete edges are fitted to game scale. The remaining public entrances and the broad original stair await a separate fit. [Campus entrance plan](https://www.vanderbilt.edu/student-access/wp-content/uploads/sites/95/2025/09/AccessibleEntrancestoSarrattRand.pdf)

The diagonal paving visible in the 2026 aerial now connects the existing Alumni Lawn sidewalk to the space under the projecting glass roof. The entrance drawing also locates a short masonry return at the canopy and a projecting pier. Ground cover hides portions of the courtyard edges, so the paving narrows to a conservative estimate there. [County aerial and source extent](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer/export?bbox=-86.804384%2C36.145904%2C-86.802402%2C36.147289&bboxSR=4326&imageSR=3857&size=1000%2C866&format=jpg&f=image)

In the final browser walk-through, the player followed the diagonal path from Alumni Lawn under the projecting roof, climbed the Fleming Yard deck steps, and entered and exited all three modeled doors with collisions enabled. All 377 automated tests, the production build, and validation of the meshes and entrances for all 1,117 buildings passed.

## Courtyard glazing and entrance

In the Fleming Yard photograph, slender horizontal frames divide the upper quarter of the dining-room windows from the large panes beneath. Small hooded lights project from the brick piers between bays. The model now uses those proportions on the yard wall. The frame heights and fixture positions are estimated from the photo. [Fleming Yard renovation photographs](https://engineering.vanderbilt.edu/2019/09/11/engineering-professor-students-dive-into-fleming-yard-renovation/)

The university's entrance plan identifies an accessible entrance on Sarratt's northeast side near the elevator. The model now places a working glazed entrance and fixed sidelights in the recessed wall under the courtyard canopy, on the existing approach from Alumni Lawn. The plan locates the entrance relative to the courtyard, and photographs show glazed doors under cover. The individual leaf position, sidelights and threshold dimensions are fitted estimates. [Vanderbilt entrance diagram](https://www.vanderbilt.edu/student-access/wp-content/uploads/sites/95/2025/09/AccessibleEntrancestoSarrattRand.pdf) · [Association of College Unions International, 2001 exterior photograph, page 54](https://acui.org/wp-content/uploads/2024/03/ACUI-Bulletin-2001-01.pdf#page=54) · [University orientation slides, page 12](https://cdn.vanderbilt.edu/t2-main/medschool-prd/wp-content/uploads/sites/110/2026/05/VSSA-orientation-2026-posting.pdf#page=12)

A collision-enabled game check followed the diagonal walk from Alumni Lawn, passed between the canopy supports, reached the Sarratt interaction prompt, and entered and exited the new courtyard door.

## Patio photo refinement, Dec 15, 2026

Fifty-six geotagged iPhone photos taken on a walk around Rand and Sarratt on December 15, 2026 are the new reference set. Their GPS fixes and compass headings are in `data/reference/rand/photo-index.json` (private, gitignored). Fourteen of them cover the Fleming Yard patio, and `tests/e2e/viewsRandPatio.ts` has a matching view for each. The photos show a red brick paved terrace beside the building and mid gray deck boards. The model had gray paving and near black decking, so the terrace slab now uses the red brown `alumniBrick` tone and the deck slabs and the deck ramp use `cobble`. The shared `deck` tone is unchanged because eight other buildings use it.

The phone GPS did not place the cameras on the patio. The fixes sit 10 to 25 m north of the true spot and the error changes along the walk, so a single offset did not line up the photos with the renders. The patio views are starting points and the photos still need hand placement. `tests/e2e/screenshots.ts` can now render views from a JSON file (`--views=`), match a photo's field of view (`hfov`), and stand at eye height above whatever surface is underneath (`eye`) for that.

## Fleming Yard and exterior walk, Dec 15, 2026

Photos 0610 through 0620 and 0662 through 0665 informed the brick forecourt, tree beds, staggered pavers, stepped seating platform, curved boardwalk, aggregate apron, channel drain, railings and café furniture. The platform follows three nested curves. The plan and sightlines are estimates anchored to the dining windows, stairs, terrain and surveyed trees. The camera file now uses individual landmarks in the building grid instead of shifting every GPS fix by the same amount.

Photos 0621 through 0638 informed the east storefronts and brick stairs, lower lobby, post office, dining wing windows and service court. The terrain cuts follow the stairs into the two recessed entrances. A regression test checks the finished surfaces at all five Rand doors and all 46 seats. It walks the boardwalk, stair and ramp route and both recessed stairways against the building collision geometry.

## Sarratt exterior walk, Dec 15, 2026

Photos 0634 through 0661 informed the service tower louvers and window bands, west stair and center rail, storefronts, north canopy, lights and courtyard benches. The new doors use the existing entrance system. The photo walk ends at the shared boardwalk. The west stair widths, tower cladding and overhang depths are estimates.

## Fleming Yard alignment check, Dec 15, 2026

The previous fit put the brick court across the through path and made the east flight serve as the north stair. The [plaza panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=3z5-8QkOGMHbK1F42Kem2Q&heading=198&pitch=-6), [path panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=LoFrTLJTfq4TXg1tRstLQA&heading=150&pitch=-6) and [east stair panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=btTUkFmZm-fqrVlDdv3miw&heading=245&pitch=-6) are September 2013 images. They establish the two distinct approaches and tree beds. They predate the boardwalk. [March 2026 Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=8PimWFrD1fYzi3c2xCXsVg&heading=306&pitch=-6) shows the east wall and the path continuing past it.

The [2026 Metro Nashville orthophoto](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer/export?bbox=-86.80388,36.14652,-86.80276,36.14725&bboxSR=4326&imageSR=3857&size=980,790&format=jpg&f=image) places the foot of the north stair near (-109.65, 93.25) in the 58.8 degree grid. It climbs toward increasing w. The brick plaza is on the lawn side, west of the path at u about -98. The east flight faces increasing u. The apron now connects the two. The deck, drain, ramp and two rows of café tables follow the December photos where foliage or shadows hide the surface. The new fit has 52 chair positions. Tests cover both approaches, the turn onto the ramp, the through path, the boardwalk and the lower doors.

A second pass compared each bay with the photos. The end of the dining wing is now a solid brick wall with the building name, a tall corner window, three high windows and a metal sunshade (0611, 0616). The main glass doors sit beside it. The east face has a notice board, a full-height glass bay and a wide window behind a concrete pier and fascia (0619, 0620, March 2026 Street View). The seating deck has two broad platforms that split into short steps only beside the brick stair (0610, 0662, 0664). Leaf litter and ivy fill the beds. Window widths and deck step heights are estimates.

## Building position and floor plan, Dec 15, 2026

Overlaying the fit on the orthophoto showed that the yard, its stairs and the OSM paths agree with the ground. The OSM outlines of Rand and Sarratt sat 3.9 m too far east. `shared/footprintShift.ts` now moves both outlines, their massing and their entrances 3.4 m along u and 2 m along w. `npm run build:world` applies the same correction to the footprints.

The level 2 floor plan supplied by the user sets the dining terrace. It was scaled from room 225 (111 sq ft, 23.2 mm per pixel) and pinned at the outer corner of the dining wing. The east stair on the plan then lands within about 0.2 m of the stair in the orthophoto, which supports both the scale and the move. `shared/randPlan.ts` holds the mapping. From the plan:

- The west steps face the yard and fill the 6.1 m gap between two planters. They used to face the Sarratt end.
- The ramp planter is 12.3 m long with a 0.7 m back wall. It was 16 m.
- A five-sided planter stands beside the lobby, and triple doors close the west end of the terrace.
- Five dining bays stand a meter in front of the upper floor, with the double doors east of them and a glazed recess before the brick end wall.
- A planter and thick brick walls flank the east stair. The walkway ramp runs between them, with the service door on the return of the corner block.
- The flight that joined the yard to the east walkway is gone. The terrace continues level around the corner, as in 0619.

Tests walk the west steps to the lobby doors, and the east stair around the corner and down the walkway ramp to the path.

## East side floor plan, Dec 15, 2026

A second sheet of the level 2 plan covers the side facing the Neely path. It shares the wing corner and east stair with the yard sheet, which sets its scale at 61.4 mm per pixel. The stated area of room 237 (2,588 sq ft) agrees within about 1 percent. `shared/randEast.ts` holds the result and replaces the earlier estimates from the photos.

- The dining terrace continues level around the corner to the north entrance, now set back 2.8 m under the upper floor (0622, 0623).
- L-shaped corner steps lead down to the path junction, between the ramp's end wall and a brick pier.
- The one storey glass room projects 4.9 m, with four bays, a roof terrace and a railing.
- The lobby sits behind a porch with a brick column, three steps and a planter (0624, 0625).
- An ivy bed, a side door on two steps and the sunken stair at the south corner follow (0626, 0628).
- A long planter wall lines the far side of the walkway (0627).

OSM puts a path junction on the corner steps. `tools/build/pathCorrections.ts` moves it 2.7 m onto the paving below them and runs the walk up the steps beside the building.

Tests walk from the dining terrace to the north entrance and on to the south corner, and up the corner steps, the porch, the side door and the sunken stair.

## Trees around the patio and walkway, Dec 16, 2026

Trunks were compared with the 2026 county orthophoto and the December photos. Where the two disagree, the photos win because they are newer. `CONFIG.trees` holds the changes.

- The old tree that grows through the upper deck was missing. It now stands there (0610, 0614, 0662, 0664). The inventory's maple in the raised bed is gone, since the aerial shows no such tree.
- The three generic trees inside the boardwalk bends are now magnolias, which gives the single evergreen canopy seen from above. A fourth, over the boardwalk itself, is removed. A sapling stands near that spot (0613, 0665).
- The generic tree in the ramp planter is gone (0617). The holly moved to the planter beside the east stair (0615, 0620).
- The tree on the Sarratt brick moved 5.3 m to its place by the planter (0658).
- The magnolia by the lobby steps is evergreen, and the crape myrtle stands alone in the ivy bed (0625, 0626).
- Seven lidar peaks with no trunk below them are cleared. Four hung over the Neely path and the walkway, beside surveyed trees.

Species of the deck tree, the sapling and the stair evergreen are estimates, as are all heights. The game draws the trees in leaf, while the photos show them bare. `tests/unit/rand-trees.test.ts` checks the positions and keeps trunks off the ramps, the north flight and the walkway.

## Sarratt sides, post office and mail room, Dec 16, 2026

Each side was compared with the December photos, Street View and the 2026 county orthophoto. `shared/sarrattExterior.ts` holds all of Sarratt and `shared/randSouth.ts` holds the two sunken entrances of Rand.

- West court: the stepped flights, brick and paver terraces, planters, the lower doors under their aggregate hood and the upper lobby doors are rebuilt (0644, 0646, 0647).
- North bay and yard front: the long balcony, bronze glass under the overhang, the glass lobby and its canopy are in place (0652 to 0658). The yard in front is brick.
- Drive side: the recessed door sits between brick walls at the foot of its steps (0629).
- Post office: fanned steps and a ramp with a landing lead down to the basement doors. Brick walls, picket fences and a bed of river stones surround them (0632).
- Mail room: ten steps lead down beside a brick wall to a concrete floor.
- Ground: the terrain is cut to the level of each court, ramp and stair, so the concrete and brick meet the ground instead of lying over grass. The cuts are in `CONFIG`.
- Handrails on these flights are sloped bars, which follow the steps.

Tests walk the post office steps and ramp, the mail room stair and the Sarratt entrances. They also keep tree trunks off the decks.

## Modeled windows, Dec 22, 2026

Every Rand window now uses the shared modeled windows (`bronzeGlass` in `shared/windowTypes.ts`): plain panes in thin dark bronze frames, which reflect the sky. Every window is lit at night (`windowsLit`). There are no roller shades, since nobody lives in Rand.

- Yard front: the upper glass is two rows with a concrete ledge between them, as in the photos, instead of one tall grid.
- Pane counts and cross bars on the dining bays, corner, east side and dock follow the December photos (0636 and 0638 for the dock).
- Doors keep their earlier glass.

Sarratt uses the same bronze glass, and a new `lobbyGlass` type for the grey metal grid of its lobby. Every window is lit at night here too.

- Lobby: two rows of glass with a metal band between them (0658).
- Service tower: narrow, wide, wide, narrow windows on the upper floor with metal panels above, four office windows below and a tall stair window (0634, 0636, 0637). Sizes are measured from the photos, so they are estimates.
- Lower court entrance: the glass has wide and narrow lights and stands on the door head (0646).
- North wall: one wide and one narrow light between brick piers (0656).
- The strip over the upper court doors and the one over the drive door were in the model but never drawn, because they were a little too wide for their recesses. They show now.

## Still open

- The two sheets cover level 2 along the yard and the east side. Sarratt, the post office and the mail room are fitted from photos, Street View and the orthophoto, with no plan. Ramp grades and the size of the lower hood are partly estimated. The service court moved without being remeasured. The recess beside the dining doors is drawn as a window.
- The walkway slopes down 0.47 m from the terrace to the lobby. That grade is estimated from the step counts in 0624 and 0626. The plan does not give it.
- The porch has four single doors on the plan. The model uses two double doors in the same wall.
- Heights are not on the plan. Step counts, wall heights and the ramp grade come from photos and terrain.
- Camera positions and dimensions are approximate. The views sample the walk and do not reproduce every lens angle.
- The boardwalk bends, furnishings, planting and two sculptures are simplified. Pavers and boards use procedural colors. The tree canopy hides the exact boardwalk radius and support spacing. The deck and planter grades are fitted estimates.
- Service glazing, rooftop equipment and brick courses remain approximate. People, parked vehicles, temporary equipment and neighboring buildings are outside this exterior fit.
- The leaning pine by the Sarratt steps is drawn as a broadleaf evergreen, since the game has no pine model.
