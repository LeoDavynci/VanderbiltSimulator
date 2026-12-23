# Medical Center Drive and the Garland walk

December 17, 2026. Exterior work on `fit/medical-center-drive`. The reference route runs between the Garland approach and Pierce Avenue. Private walking videos supply the close views. Street View supplies the road sequence, sightlines and opposite sides of the buildings. The existing campus survey provides plan coordinates and most roof levels.

## In-game comparisons

Each pair uses the same camera position with the HUD and foreground trees hidden. Traffic and sunlight vary between runs.

| Before | After |
|---|---|
| ![Original Medical Center Drive](../images/medical-drive-before.png) | ![Hospital and East tower with the stepped bridges](../images/medical-drive-after.png) |
| ![Original approach to the plaza](../images/medical-plaza-before.png) | ![Langford and Eskind from the sloping walk](../images/medical-plaza-after.png) |

## What to look for

| Stretch | Details to check in the game | Reference |
|---|---|---|
| Drive entrance | Splayed hospital corner, three links stepping down toward the valet court, bronze ribbons and the curved East tower over open parking slots | [Garland turn](https://www.google.com/maps/@?api=1&map_action=pano&pano=u2HF9EU5m24XtUvdK3XnwA&heading=122.67&pitch=2) and [reverse view](https://www.google.com/maps/@?api=1&map_action=pano&pano=MQ8HoEnYC2xSLLsztoXW7g&heading=261.19) |
| Hospital and Clinic | Sheltered drive with piers, reception setback, emergency awnings, fourth link, two-level truss, angled clinic entrance and dark garage bridge | January 2025 drive, earlier emergency frontage and [VUMC tower description](https://news.vumc.org/2024/10/22/vumc-tower-2024/) |
| Pierce Avenue | Parking garage on the east, Children's Hospital window pairs and curved upper glazing on the west, enclosed link over Pierce | [South end](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=36.1398008,-86.8016222&heading=235&pitch=32) |
| Medical Center North | Stone and bronze marker, sloped brick walk, low planted walls, fence, canopy and a loop sculpture | IMG_5715 near 17 s, IMG_5716 near 5 s and [the south court](https://www.google.com/maps/@?api=1&map_action=pano&pano=sGXB_YIfTEMHYePNu6MK4w&heading=313.49&pitch=-16.73) |
| Langford and MRB IV | Recessed entrance, mint glass canopy, north steps, laboratory glazing and the bronze on the lawn | IMG_5715 near 40 s, IMG_5716 at 1 to 12 s and [VUMC on Herb Alpert's Guardian Spirit](https://news.vumc.org/2018/07/30/wait-minute-sculpture-outside-medical-center-north-created-guy-theme-dating-game/) |
| Eskind | Red steel sculpture, inscription, book return, 1994 stone and transparent lobby. Three projecting bays on the bowed Garland wall | IMG_5716 at 13 to 31 s and [Garland Avenue](https://www.google.com/maps/@?api=1&map_action=pano&pano=aygMwOI72dcgGBTfN507hA&heading=146.78&pitch=-10.2) |
| McTyeire | Stepped brick gables, copper roofs, stair and ramp landings, arch and courtyard | IMG_5718 and [campus map](https://publicsafety.vanderbilt.edu/wp-content/uploads/sites/288/2024/06/Evacuation_McTyeire2020.pdf) |
| Center for Student Wellbeing | Residence 7, 1211 Stevenson Center Lane. Cross gables, pointed tower, arched windows, porch and iron fence | IMG_5718, [campus directory](https://printingservices.vanderbilt.edu/campusprint_locations/) and [Vanderbilt campus GIS photograph](https://boc-gis.app.vanderbilt.edu/portal/sharing/rest/content/items/dbb66049d2e5436d952ddda70193a3a1/data) |

## Still open

The panoramas have different dates. The Jim Ayers Tower and two-level link follow the later [VUMC lobby update](https://news.vumc.org/2026/10/12/ayers-tower-lobby-open-to-patients-and-employees/) where older images show construction. The tower is part of the East Garage record because the campus snapshot predates it. The newer tower height, crossing heights, width of the drive, sidewalk and planter boundaries, signs and sculpture profiles are estimates. The loop near the entrance was partly obscured. The street-facing portion of Children's Hospital was the limit of the southern comparison. Rear service faces and hidden roofs retain simplified geometry.

The library has transparent panels, lighting strips, floor edges and furniture visible behind the glass. The shader blends the view through the pane with reflections from simplified nearby building envelopes, the sky and sunlight. It does not capture moving objects. Bridge decks and façades have collision geometry. This pass adds exterior views and preserves the game's entrance behavior. It does not add hospital interiors or accessible bridge routes.

## Medical center rebuilt, 22 December 2026

Fixes applied, not scored. The buildings below were compared with the game from the same camera positions. No construction is drawn.

![Labelled map of the medical center](../images/medical-center-map.png)

| Building | What the sources say | What was wrong in the game | Parts |
|---|---|---|---|
| Vanderbilt University Hospital | Opened 1980. Two brick towers with cut, projecting corners, stepping back at 22 and 31 m, roofs at 47 m. Critical Care Tower, 11 storeys, opened Nov 2009 | One long slab reaching too far north. Four bridges up to 19 m out of place, the fifth (three glazed floors) missing | `shared/fitVanderbiltHospital.ts` |
| The Vanderbilt Clinic | Opened Feb 1988. Cut corners, light court, two roof levels, brown gravel roofs | Square corners, grey roofs, blank ground floor | `shared/fitVanderbiltClinic.ts` |
| Light Hall | 1977 brick block. Three research floors of Medical Research Building IV on top, 2008 | No glass floors, no metal stair shaft | `shared/fitLightHall.ts` |
| Langford Auditorium and MRB IV | Five research and two animal-care floors over the auditorium, 2008 | The pale precast lift slab was dark glass | `src/world/langfordExterior.ts` |
| Robinson Research Building | 1989, eight storeys, first Medical Research Building | Plain tan block | `shared/fitMedicalResearch.ts` |
| Preston Research Building | Dedicated 1993, eight storeys | Plain tan block without the bowed glass end, cream base, plant floor and six stacks | `shared/fitMedicalResearch.ts` |
| Medical Center East, South Tower | 2004, Bill Wilkerson Center | Stacked boxes. Rounded corners, planted terrace and cream podium were missing | `shared/fitEastSouthTower.ts` |
| Medical Center East, North Tower | Opening year not found | Stair tower about 10 m off, southeast corner square | `shared/fitMedicalDrive.ts` |
| Medical Arts | 1955 | Tan. It is red brick with eleven cream piers | `shared/fitMedicalSites.ts` |
| Children's Hospital | Sources differ on 2003 or 2004 | Rooftop helipad was missing. Rebuilt later the same day, see below | `shared/fitChildrensHospital.ts` |

| Source | Date | Used for |
|---|---|---|
| Google Earth 3D view | stamped 12 Oct 2025 in most frames | shapes, colours, window rhythm |
| USGS laser roof heights, 0.5 m | as in the repo | plans, roof levels, bridge positions |
| [Chronology of major buildings at VUMC](https://houseorgan.newsarchive.vumc.org/archive/HO1208/buildings.htm) and [growth photos](https://news.vumc.org/reporter-archive/photos-growth-track-at-vanderbilt-medical-center/) | 2009 and earlier | years, photos of the Wilkerson Center, care tower, Preston and MRB IV |
| [Opening of MRB IV and Langford](https://news.vumc.org/2008/06/12/celebrations-mark-opening-of-vanderbilt-research-building-langford-auditorium-56757/) | 12 Jun 2008 | floors added over Light Hall and Langford |
| [Critical Care Tower update](https://news.vumc.org/reporter-archive/critical-care-tower-on-track-for-november-debut/) | 2009 | storeys, opening |
| [Preston building renaming](https://news.vumc.org/reporter-archive/research-building-renamed-to-honor-frances-prestons-efforts-in-cancer-fight/) | archive | history of the two research buildings |

Street View did not load during this pass, so ground floors that were not in the earlier walking videos are estimates: window sizes, the
Light Hall and Wilkerson Center doors, and the drop-off canopy on 21st Avenue. The west side of Medical Arts is assumed to match the east.

Rows of glazing on these buildings come from `Massing.wallBands`, drawn by `src/world/wallBands.ts`.

## VA hospital, Children's Hospital and the door positions, 22 December 2026

Fixes applied, not scored. No construction is drawn.

| Place | Before | Now | Parts |
|---|---|---|---|
| VA Medical Center | Grey boxes | Cream wards in their H plan, the front of rising rings on 24th Avenue, brick research wing with its dark glass wall, both bridges, blue awning, front door at the forecourt steps | `shared/fitVaMedicalCenter.ts` |
| Children's Hospital | Stepped boxes with a plain roof | Three curved wings, round lobby under a blue canopy, roof plant, ducts and helipad | `shared/fitChildrensHospital.ts` |
| Children's outpatient tower | Plain box | Blue strips on the street, dark glass on the garage side, cooling yard on the roof | `shared/fitChildrensHospital.ts` |
| Bridge over Pierce Avenue | About 30 m too far east and a storey too high | On the line OpenStreetMap maps and at the height the laser survey measured | `shared/fitChildrensHospital.ts` |
| Brick office, way/838040112 | A 20 m block with no reachable door | Two storeys, 7.8 m, street door. The old height came from the trees around it | `shared/fitMedicalSites.ts` |

How sure each door is, now that Google refuses Street View pictures to this session (403 for a panorama that is known to exist):

| Door | Evidence |
|---|---|
| Preston, east | OpenStreetMap: the covered walk from the clinic ends here |
| Preston, Pierce Avenue | VUMC Reporter photo, 2001: building name over the entrance in the bow |
| VA, 24th Avenue | OpenStreetMap: both forecourt steps lead to it |
| Children's lobby | Google Earth, October 2025: canopy and forecourt |
| Medical Arts, Medical Center East drop-off | Google Earth, October 2025: hood and canopy |
| Light Hall, Robinson garden side, Molecular Biology underpass, Medical Center East podium, VA research wing, both garage stair towers, the brick office | Estimates beside a mapped walk or drive |

OpenStreetMap also has all five hospital bridges within two metres of the places measured from the roof heights.

Drawing cost, counted in headless Chrome once streaming had settled, at eye level. Budget: under 500 draw calls and 2M triangles.

| View | Triangles before | Now | Draw calls before | Now |
|---|---|---|---|---|
| North end, looking south | 2.29M | 2.07M | 245 | 243 |
| 21st Avenue, looking west | 2.38M | 2.18M | 253 | 259 |
| Emergency, looking north | 1.73M | 1.54M | 278 | 287 |
| Valet court | 1.92M | 1.70M | 271 | 267 |

Window bars are flat strips. Railing pickets, single paving stones and full boulders are close-up detail and stay solid. Bushes
drop their leaf cards at 45 m, and their flower heads have fewer facets. The two views still over budget are mostly trees and ground (1.1M and
1.7M). Frame rate has not been measured: it needs the real laptop.

## Walking it as a student, checking it as an architect, 22 December 2026

Every door, passage and fence in the medical center and Stevenson was tested with the real collision shapes and the size of the avatar
(0.7 m wide, 1.75 m tall, 0.35 m steps), then looked at from eye height. The door test also ran over the rest of the campus.

| Found | Fixed |
|---|---|
| Medical Arts: a cream pier stood in the middle of the front door | Door and hood moved to the middle of a bay |
| Drop-off road behind Medical Center East ran into a small brick building, the canopy stood on grass beside it | The survey's tall box there is the canopy. It is now an open roof over the road, in front of a lobby door |
| Preston and Robinson only had an automatic door in the back alley | Front door under Preston's name on Pierce Avenue, garden door at Robinson with a walk |
| The clinic's glass strip crossed its own door, its sign ran behind two piers | Strip parted round the door, sign fitted between the piers |
| Stevenson: a pier left 0.4 m at the mouth of the covered walk by Chemistry, which led nowhere and had grass for a floor | Pier removed, floor paved, door at the end |
| Molecular Biology's door was behind brick | Door in the underpass, position estimated |
| The Central Garage road from 21st Avenue ended at a wall | Marked opening with a clearance bar |
| Windows below ground at the hospital's plaza block, windows facing another wall at Preston, Robinson and the hospital | Removed |
| Slits of daylight and a closed pocket between buildings | Closed |
| Automatic doors could be placed in a closed court. 22 buildings on the map had one, such as Baker and the VA hospital | `planBuildingEntrances` prefers walls that look out past their own building |
| Kensington Garage and the VA garage had no reachable door | Doors in their stair towers, positions estimated |

No two fences cross in an X among the 1,088 pieces on campus, and `tests/unit/fence-crossings.test.ts` keeps it that way. Other new tests
keep doors clear of piers and window rows, and the Stevenson walk wide enough.

## Jim Ayers Tower rebuilt, 22 December 2026

Fixes applied, not re-scored. Parts live in `shared/fitAyersTower.ts`.

| Source | Date | Used for |
|---|---|---|
| Google Maps satellite view | read 22 Dec 2026, capture date not shown | L plan, garage up to the south side, the old block gone |
| [VUMC on the tower's first floor](https://news.vumc.org/2025/09/07/first-floor-of-new-jim-ayers-tower-set-to-open-oct-1-at-vanderbilt-university-medical-center/) | 7 Sep 2025 | design view from 21st Avenue, photo from over the lobby roof, 15 storeys and a penthouse |
| [VUMC on the lobby](https://news.vumc.org/2026/10/12/ayers-tower-lobby-open-to-patients-and-employees/) | 12 Oct 2026 | design view of the entrance, lobby open |

- The tower was a solid block about 20 m too long. It is now the L in the satellite view, with white stone ends, a white grid over the
  glass, the lobby and its roof garden in the corner, the canopy, name wall and planted drop-off on 21st Avenue.
- The grey block in front of it (way/370608817) was an older building on that spot. It is removed (tools/build/demolished.ts).
- Central Garage now reaches the tower, and Medical Center East has its dark glass corner over 21st Avenue.

The two design views are drawings, not photos of the finished tower. No dated photo of its finished outside was found, so the stone
piers, sign size, floor pitch and drop-off layout are estimates. Street View near it is old and was not used. No construction is drawn.

First independent comparison before corrections, out of the 65 points that could be judged without floor plans or calibrated height checks.

| Building | Roof | Façade | Site | Materials | Defects | Total |
|---|---:|---:|---:|---:|---:|---:|
| Eskind | 9 | 13 | 22 | 8 | 5 | 57 |
| McTyeire | 8 | 13 | 16 | 8 | 5 | 50 |
| Student Wellbeing | 8 | 12 | 22 | 8 | 5 | 55 |

The follow-up revised the library thresholds and plaza, McTyeire brick steps and curb, and the wellbeing porch, tower and trim. These changes have no second score. The new drive and Langford work also have no independent score.

## Reproduce the checks

Run `npm run build:specs` after changing the shared fits. Run `npm test` and `npm run build`. The unit tests cover the road crossings, open bays, curved geometry, glass layers, bronze mesh, and walking heights at the entrances.

Run `node --import tsx tests/e2e/screenshots.ts fit-drive- --clean`. Other view prefixes are `fit-eskind-photo`, `fit-langford-photo`, `fit-mctyeire-photo` and `fit-student-wellbeing-photo`. The clean preset removes foreground trees and the HUD. A long jump can require extra streaming time before the first capture.

The separate `npm run validate:buildings` check flags an entrance conflict at Branscomb Quad Market, way/544597206. The same finding occurs on unchanged upstream 0de52cb.
