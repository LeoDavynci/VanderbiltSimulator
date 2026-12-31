# Wyatt Center and the Commons perimeter

Wyatt’s footprint and bearing come from OpenStreetMap. The USGS building returns put the dome summit at 28.9 m above the footprint datum, centered at approximately u −862.07 m, w 442.36 m in Wyatt’s fit grid. The facade dimensions, window stations and trim are estimated from photographs. The main sidewalk connection and stair elevations are registered to the baked game terrain.

The fit adds Wyatt’s white dome and dark cap, recessed ten-column portico, fanlit doors, broad two-flight stair, arched end pavilions and circular annex windows. The adjoining East and West House covered walks retain their baked grades and incorporate dark rails. The current tree cover and imagery dates leave the exact locations and depths of the brick arcade supports uncertain.

Commons Center’s west dining elevation has six tall glazed bays, pale mullions, a walkable brick-sided terrace, a staircase with handrails and teal patio umbrellas. The west stair joins a mapped sidewalk. The existing south terrace and its two stairs remain part of the checked routes.

The ten houses received entry and masonry corrections against their original floor plan and exterior photo comparisons. West, East, North, Gillette and Memorial have more defined cornices and stone door surrounds. Crawford, Hank Ingram, Murray and Sutherland have pale base courses at their primary entrances. Stambaugh’s balcony has a deeper stone fascia. Memorial’s apron has capped edges beside the approach.

The perimeter pass includes Hobbs Laboratory’s mostly blind upper façade and lower glazing, Jesup’s recessed colonnade, Cohen Memorial Hall’s low portico, and the Peabody Library and Administration entries. It also revises the Hill Center roof and façades, the Dean’s Residence exterior, the Payne entrance pilasters and the glazed Mayborn link next to 6 Magnolia Circle. The latter retains a sash finish on its historic brick walls. Hill’s service elevations and parts of the modern glazed link are estimates from aerial and published oblique views.

The reference archive at `data/reference/peabody-commons-followup/` lists imagery dates, viewpoints and credits. The 2025 Wyatt annex view, earlier mall and dining terrace panoramas, Vanderbilt and contractor photographs, and Flickr references were used for visual comparison. The brick and glazed surfaces use procedural textures from project source. [Google Maps south 3D](https://www.google.com/maps/@36.1368212,-86.7986819,485a,35y,39.28t/data=!3m1!1e3), [Vanderbilt Wyatt Center history](https://newsonline.library.vanderbilt.edu/2021/08/vanderbilts-historic-buildings-the-faye-and-joe-wyatt-center/), [Hardaway Commons Center photographs](https://www.hardaway.net/portfolio/vanderbilt-university-the-commons-center), [Centric’s Mayborn connector photographs](https://www.centricarchitecture.com/work/peabody-home-ec-mayborn-renovations).

## Visual review

Clean game screenshots use the `fit-peabody-` views in the screenshot harness, with matched baselines in the ignored reference archive. The first independent review scored Wyatt 79.0 of 100 judgeable points and identified the annex base, dome crown, fanlight count, pavilion pediments and covered-walk rails. The follow-up implemented those corrections before the second capture.


| Category | First review | Second review | Final review |
| --- | ---: | ---: | ---: |
| Plan and silhouette | 18.5/20 | 18.7/20 | 18.7/20 |
| Heights | 14.0/15 | 14.5/15 | 14.5/15 |
| Roofs | 7.5/10 | 8.6/10 | 9.2/10 |
| Façade | 11.0/15 | 13.5/15 | 14.2/15 |
| Site | 16.5/25 | 20.1/25 | 20.5/25 |
| Materials | 7.0/10 | 8.8/10 | 8.9/10 |
| Regressions | 4.5/5 | 4.5/5 | 5.0/5 |
| **Total** | **79.0/100** | **88.7/100** | **91.0/100** |

The final review confirms the projecting pediments, roof lip and stair cheek walls. Correcting the outward-facing normals at the cylinder seam closed the visible gap beneath the dome. The current extent and grades of the old brick arcade supports remain uncertain. The annex window hoods, ashlar joints, carved capitals and dome crown finish are visual estimates.

## Gameplay checks

Collision-enabled Chromium checks started on the baked sidewalks. Across both runs, the player entered and exited at 28 distinct doors, including all seven Wyatt doors, all three Commons Center doors, every residence house, and the updated academic and perimeter entrances. The probe also climbed all three Commons Center terrace stairs and walked both covered Wyatt connectors.

## Build and mesh validation

The mesh validator checked 1,117 building meshes and 1,141 doors against the baked terrain. The production build completed with the existing Vite chunk size warning. All 333 unit tests passed, including a regression check for the cylinder seam. Frame rate is a manual laptop check.

## Wyatt Center interior, 2026-12-31

The seven Peabody Mall doors enter level 2. The rotunda has a closed plaster dome, stage and upper gallery. The east stair serves the four levels of the adjoining skylit atrium. Automated checks matched the seven entrances, reached every named room and walked the stage and all three stair connections both ways. In-game views covered all four levels.

### Still open

1. The virtual tour and room photos show finishes and proportions. The dome heights, gallery depth, connecting passages, parlor layout, stair landings and furniture placement are estimates without a measured plan.
2. The annex doors stay closed. No elevator was visible. An independent interior score and a laptop performance check are pending.
