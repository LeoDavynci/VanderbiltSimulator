# Warren, Moore and Kissam exterior fit

The supplied 12-sheet Vanderbilt floor-plan set locates Smith and Rice halls at Moore and Elliston and Delbruck halls at Warren. Moore levels 1–6 and Warren levels 0–5 establish the wing outlines, jogs, upper setbacks and public court approaches. Warren and Moore now have fitted interiors. The separate Kissam Center interior is unchanged.

The registration uses OSM ways `1050096509` (Moore), `782304968` (Warren), and `1050096510` (Kissam) in a common 58.7° grid. The first axis follows West End. The overall footprint spans roughly 152 m along the street and 80 m toward campus. The baked base elevations relative to the game origin are −10.13 m for Moore, −12.11 m for Warren, and −8.74 m for Kissam. These distinct bases matter at the connected roofs and covered walk. [OpenStreetMap](https://www.openstreetmap.org/way/1050096509) · [Vanderbilt visitor map](https://cpc-fis.vanderbilt.edu/pdf/VisitorCampusMap.pdf)

| Roof component | Approximate ridge or cap above game origin |
| --- | ---: |
| Rice Hall main ridge | 15.7 m |
| Smith Hall main ridge and two flat caps | 22.6 m and 23.6 m |
| Elliston and Delbruck main ridges | 19.1 m |
| Warren's tall corner cap | 23.7 m |
| Kissam's two daylight halls | 8.6 m and 8.5 m |

USGS building returns and the full surface raster establish the main roof elevations. The plan and baked terrain establish site alignment and threshold grades. Chimneys, vents, ornamental stonework and the vault profile are photo-fit estimates. The exterior fabric includes grouped sash windows, stone spandrels, a limestone Moore portal, glazed Kissam gables, two shaded court approaches, a stair and railed ramp at the Kissam terrace, and a walkable pointed arch at Delbruck. [USGS 3DEP](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) · [EOA Architects exterior photography](https://eoa-architects.com/project/warren-moore-colleges-and-the-kissam-center-vanderbilt-university/) · [Vanderbilt opening photo](https://news.vanderbilt.edu/2014/09/26/warren-and-moore-colleges-open-to-upperclass-students/)

## Reference coverage

The private index at `data/reference/warren-moore/INDEX.md` lists the supplied plan scans, Google satellite and three 3D obliques, four Street View captures, architect and university photos, and a frame from Vanderbilt's public YouTube tour. The Google aerial capture was made December 5, 2026. Google did not display the aerial imagery date. West End Street View is dated August 2026, the campus walk is March 2026, and the 21st Avenue view is January 2023. The 2014 video corroborates upper façade details with the current obliques. The photos and video frames are private study references. The shipped model uses procedural geometry and materials. [Google Maps aerial](https://www.google.com/maps/search/Warren+and+Moore+Colleges+Vanderbilt/) · [Vanderbilt Student Centers brochure](https://cdn.vanderbilt.edu/vu-URL/wp-content/uploads/sites/151/2010/07/05153440/Student-Centers-Event-Spaces.pdf#page=11) · [Vanderbilt YouTube tour](https://www.youtube.com/watch?v=RsZE4a4ol_U&t=0s)

## Independent visual reviews

| Round | Judgeable points | Normalized | Corrections |
| --- | ---: | ---: | --- |
| 1 | 75.25/92.86 | 81.04/100 | Rebuilt the shells, roofs, court links and exterior entrances. |
| 2 | 80.75/92.86 | 86.96/100 | Framed Moore's portal, raised the passage paving out of the terrain, added a pitched canopy, and fitted the stair and ramp. |
| 3 | 83.85/92.86 | 90.30/100 | Paved the Kissam seating terrace, lightened its glazing, distinguished its metal roof, and fitted roof vents and wider limestone window frames. |

Round 3 scored 18.75/20 for plan, 14/15 for heights, 9.25/10 for roof, 12.95/15 for façades, 15.75/17.86 for site, 8.4/10 for materials, and 4.75/5 for regressions. The same site items were used in all rounds. The omitted 7.14 points cover the exact Warren courtyard and 21st Avenue door-to-sidewalk joins. The visible part of the passage was scored at the exterior portals. Its vault interior is inferred. West End trees obscure the lowest bays.

The largest remaining differences are the depth of Kissam's timber eaves, fine stonework above Moore's portal, the continuity of Warren's masonry courses, and the coverage of bike racks and planting edges. The photo score is rubric-only.

## Technical checks

The geometry validator passed all 1,117 campus meshes on baked terrain. All 331 unit tests and the production build passed. The matched game views use the `fit-warren-moore` prefix. The clean comparisons and normal gameplay renders are stored in `tests/e2e/out/`.

A fixed-step Chromium walkthrough used world and prop collision with the game's walk and door input. Starting from connected sidewalks, the player reached Moore's court door, both Kissam doors, and Warren's court and 21st Avenue doors. Each **B** prompt named the intended building, each door opened the generic lobby, and all five exits returned the player to the exterior approach. The player also walked the Delbruck passage both ways and reached the Kissam landings through the railed ramp and stair. The overhead view shows both courts open. Laptop frame rate remains to be measured.

The normal renders showed a LiDAR tree on the stair landing and foliage across Moore's approach sightline. The final tree bake moved four local detections into adjacent planting areas and resized their crowns. The campus tree and bench counts stayed the same.

## Kissam front court follow-up

The seven supplied images show the previous game layout, the split campus approach, the benches along the lawn and by the Delbruck arch, and the paving around the glazed porch. The refit joins the lawn walk, porch and arch in one tan forecourt. The campus walk splits around a planting bed into a short stair along the lawn and a curved, terrain-following ramp along Delbruck. A smaller flagstone seating patio sits beside the west glass hall. Three benches follow the curve of the lawn, and two sit beside the arch. All five face the paving. The reference photos establish the relationships and approximate positions. The campus terrain establishes the walking grades. [EOA Architects exterior photography](https://eoa-architects.com/project/warren-moore-colleges-and-the-kissam-center-vanderbilt-university/)

The `fit-kissam-front` views record the result from above, from the campus approach, and from the lawn bench row. The fixed-step walkthrough used world and prop collisions on seven routes. It reached the front door from the ramp, stair, lawn walk and west seating patio, crossed the Delbruck passage in both directions, and exercised the Moore court and Kissam east doors. The door checks verified the entrance prompts, lobby entry and return to the exterior.

### Front porch columns

The close lawn view and the campus approach show 11 columns beneath the L-shaped porch. Five run toward the west glass hall, five run toward Delbruck, and both rows meet at one corner column. The fit uses photo-estimated spacing and records both rows in the `fit-kissam-columns` views. [EOA Architects exterior photography](https://eoa-architects.com/project/warren-moore-colleges-and-the-kissam-center-vanderbilt-university/)

### Bike parking and path railings

The supplied front-court photos and MoveVU parking photos show square black rack posts with locking loops on both sides of the Delbruck walk and two smaller rows by Moore. The fit adds the paved Delbruck connection and the Moore parking pads, with 27 rack posts across the four rows. Row lengths, spacing and counts are estimates from the visible racks and the game terrain. The existing ramp handrails extend toward both landings and use tighter post spacing. The `fit-kissam-racks` views show the result at ground level and from above. [Vanderbilt MoveVU bike rack map](https://www.vanderbilt.edu/movevu/bike-racks/)

The nine collision-enabled routes passed. The player reached the Kissam front entrance through the bike walk, ramp and stair, reached Moore's entrance past the racks, and crossed the Delbruck passage in both directions.

## Warren and Moore residences and court, December 2026

The residence layouts use [Vanderbilt READY](https://ready.app.vanderbilt.edu/ready) plans and five private narrated walkthroughs. The earlier 90.3 score covers the exterior fit only.

- From the arch, follow the fork toward the four tall windows. The red-framed side door beside them opens into Elliston's bulletin-board vestibule. The glass walk reaches the other Elliston door. All three terraces have tables, seating walls and graded approaches.
- Warren has playable levels 0 through 5. The 21st Avenue door leads to the partial lower level with laundry. Elliston and Delbruck meet at a right angle above it. Moore has levels 1 through 6, with Rice ending at 4 and Smith continuing above. Elliston and Rice each have one lift. Delbruck and Smith have paired cars.
- The four lounges share an open stair to level 2, a gallery, lounge seating, bookcase, pendant lights, opposite study bay and a kitchen. Use the elevators for the other floors. Shared studies use different finishes by floor, including teal on 2 and olive on 4.
- To visit B208, take a Delbruck lift to 2 and follow the low-numbered corridor past the B200–07 turn. The corner room beyond B210 has a recessed wardrobe, windows on two walls, a bed, a desk, a pink tree, a shoe rack and the rugs from the walkthrough. The plan lists 135.42 square feet. Wall thicknesses and the furniture fit are approximate.

The model uses the principal corridors, turns, entrance locations, lift banks, room relationships and upper setbacks as anchors. Repeated room spacings, numbering outside the filmed route, suite partitions, kitchens, fixtures and unseen furnishings are estimates. The window views are drawn. Mechanical levels, most service rooms and secondary stairwells are omitted. The code generates all artwork locally and ships no plan scans or video frames.

The geometry tests cover both buildings' entrance mappings, lift stops, room labels, stairs and the courtyard grade. A browser check used the real interaction key at the side entrance and exit, opened and crossed the lounge doors, took the Delbruck elevator to 2, and opened and walked through B208. It repositioned the player between checks.

### Entrance and wall details

In IMG_5722 at 7 to 11 seconds, the Delbruck projection has four tall lights with the entry to one side. The model moves the door into the return beside the projection and extends the path to it. The two white pairs under the gallery roof at 18 and 39 seconds swing clear when approached from either side. The glazed walk connects the Elliston door with the inferred end entrance at Smith. The east terrace door beneath the gable reaches the existing east hall. The matching Rice side entrance is inferred from the twin layout.

The final seconds of IMG_5722 and opening of IMG_5723 establish the narrow red-brown leaf, limestone surround, glass vestibule, board on the right and double doors on the left. The glazing ahead looks into the corridor. The four tall lounge windows have deep returns, and slatted maple panels run under the overlook. The other three recordings inform the paired recesses, maple leaves with room plates, wood corner guards, light on painted plaster, the glass-fronted B234 study and the blind at the end of the B208 hallway. Exact materials and dimensions are estimated.

### Inner courtyard landscaping

The first five seconds of IMG_5722 establish the fork and globe light by the gabled terrace. The view at 0:09 to 0:11 shows Delbruck’s smaller paved seating area, pale branching trunks and a strip of groundcover by the lawn. The sweep from 0:16 to 0:25 establishes the two larger terraces and lights set into the retaining walls. At 0:33 to 0:42, two pairs of benches face across the walks, with the nearer pair angled around the lawn. The planted inner curve encloses a spreading tree and the L-shaped Elliston seating area.

The path fit uses the mapped centerlines with curves fitted through their junctions. The entrances anchor the two covered-walk approaches. Exact bench bearings, the concealed patio edges, table spacing, and the planting beyond the camera are estimates. The simulator keeps its leafy season, with the winter recording used for trunk positions, canopy shapes and sightlines. The additional low flowering plants are an interpretation of those beds.

### Courtyard façades

IMG_5722 shows Delbruck at 0:06 to 0:11 and the opposite Elliston lounge at 0:32 to 0:35. Four tall lights share a projecting limestone sill and two stone transoms below the paired upper sashes. Bronze meeting rails cross the tall panes. The closer view at 0:44 shows the running bond, pipe straps, soldier course and lantern over the side door. The game uses one seeded color and relief tile for the court, with horizontal joints at a fixed world elevation through each return.

At 0:21 to 0:26 the camera sweeps from the peaked east glass wall past the dining windows to Smith. The roof projects over the glass, with a dark fascia and exposed rafter ends. A small glazed gable rises over the paired windows on the opposite wing. The sweep at 0:39 shows the dark edge of the covered walk, a line of warm ceiling lights and red exit signs.

The brick and mortar dimensions, depth of the carved trim and locations of individual lights and blinds are estimates. The exterior glass combines reflections with shaded panels, fixtures and silhouettes. Room lights follow the time of day and do not track occupancy. The existing lobby, entrances and grade remain in place.

### Warren arch and the other elevations

The Warren passage runs between the front walk and the courtyard. Facing the courtyard, the Delbruck door is on the right and the Kissam Center lobby door is opposite. Both recessed entrances use the grade at the center of the vault. The lobby approach accounts for the 3.37 m difference between the two exterior building datums. Each side has its own entrance prompt and exit. The residence door leads to a short vestibule branching from the first-floor corridor. The lobby side uses the existing south portal.

The user identified these entrances and their destinations. The precise bay, dimensions, glazing, hardware, plaques and paving are inferred from adjacent details. The game uses the courtyard running bond across all three buildings, including street elevations, gable ends, brick piers, chimney sides and retaining walls. Outside the recorded views, the standard window layout still checks grade, doors and custom glazing before placing a dressed sash. Close and medium distance views use the fitted surfaces. Distant simplified shells retain their existing appearance.
