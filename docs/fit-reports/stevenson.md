# Stevenson Center fit validation, round 3 (final) (complex way/544597163, Mathematics way/544413713)

Method: rubric-only (tools/fit/score.ts does not exist, so no silhouette or edge score). Same scale and weights as rounds 1 and 2.
References: data/reference/stevenson/ only. No grey structure shots.
Renders: all 12 clean images viewed, written 16:59:49 to 17:00:08, all newer than the last source change (16:52:13).

## Score: 89 / 100. Round 2: 83. Round 1: 63. Pass bar 90 not met.
npm test: PASS (379 tests, 65 files). npm run build: PASS (chunk size warning only).
The margin is 1 point, which is within the judgment noise of an eyeball rubric.

| Item | Pts | Result | R3 | R2 | R1 | Basis |
|---|---|---|---|---|---|---|
| Plan and silhouette | 20 | CLOSE | 19 | 18 | 17 | Outline matches ge-top; west plant is now four units. Curved and bevelled walls remain rectangles. |
| Heights | 15 | CLOSE | 13 | 13 | 13 | Unchanged. Lidar meters not checkable from photos; NE stair tower 36 m is an estimate. |
| Roofs | 10 | CLOSE | 8 | 8 | 6 | Hoods are taller and ribbed, but the crown still reads as a plain box with small ribbed caps. Photos show tall tapering housings and canted units under the crown edge that dominate the north and east views. |
| Facade | 15 | CLOSE | 13 | 12 | 7 | Five zones MATCH at 1.5, five CLOSE at 1.1. |
| Site parts | 25 | CLOSE | 22 | 19 | 8 | 8.0 of 9 parts. |
| Colors and materials | 10 | CLOSE | 9 | 8 | 7 | Link glass is lighter blue and gravel is grey. Glass and gravel are still flat, untextured fills. |
| No regressions | 5 | MATCH | 5 | 5 | 5 | Earlier matching features still match. |

## Facade zones
| Zone | Result | Remaining difference |
|---|---|---|
| South tower west face | MATCH | Taller windows in narrow bays with the top row. |
| South tower south face | MATCH | Blank brick with offset horizontal slits and two top panels. |
| Slab and south tower east face | MATCH | |
| Glass stair link | MATCH | |
| Tan stair tower | MATCH | |
| Recessed ground storey | CLOSE | Openings now fill the bays. A dark red strip shows along the foot of the cream wall (door-link, se); pier heads are not chamfered. |
| Chemistry brick | CLOSE | Pale band at every floor and slightly denser windows than the photo. |
| Chemistry pale north face | CLOSE | Window groups now horizontal; little of the face is visible, low confidence. |
| Mathematics upper floors | CLOSE | Loggia reads as flat glazing from the front and lacks the rounded opening heads. |
| Mathematics arcade | CLOSE | Deeper, with band and clear door. More ground windows than the photo and no shaped column heads. |

## Site parts
| Part | Credit | Remaining difference |
|---|---|---|
| Gas tank pad and iron fence | 1 | |
| West entry walk | 1 | |
| West bike rail and racks | 0.75 | Hoop racks overlap the rail line and do not read separately (w). |
| West gravel beds and boulders | 0.75 | Flat grey beds; boulders are stacked pale blocks. |
| Mathematics entry paving | 1 | Now reaches the red door. |
| Mathematics planter wall | 0.75 | Shrubs are green boxes. |
| Mathematics brick forecourt and racks | 1 | |
| South tower paved apron | 1 | |
| South service yard and parking | 0.75 | Now about 31 x 25 m; cars are plain boxes. |

## Remaining mismatches, ranked (points recoverable)
1. Site, up to 3: shaped cars and shrubs, textured gravel, rounded boulders, move the west racks about 1 m clear of the rail.
2. Roofs, up to 2: larger tapering hoods starting nearer the 38 m crown roof and reaching further west; canted units under the crown edge.
3. Facade, up to 2: remove the red strip at the ground storey foot, drop most chemistry floor bands, shaped Mathematics column heads and loggia depth.
4. Heights, up to 2: confirm the NE stair tower height.
5. Plan, up to 1: bevelled and curved wall corners.
6. Colors, up to 1: glass and gravel variation.

## Could not judge
- Absolute heights in meters.
- No grey structure shots or floor plans, so notches and setbacks rest on textured imagery.
- Ground level of the west and north faces and the west half of Mathematics: hidden by trees.
- West and north Street View is from 2013, older than the 10/2025 Google Earth imagery.
- Frame rate, draw calls and walkability: not measured.
- To unblock: leaf-off ground photos of the west and north faces, a close oblique of the chemistry crown from the west, and grey structure shots.

## Refinement, 22 December 2026 (user walkthrough videos)

References: two user videos of 18 December 2026, IMG_5732 (NMR, brick plaza, Chemistry west front and pocket court) and IMG_5734
(walk along Chemistry, library court, spiral stair, Mathematics), filmed on a 0.5x lens. Roof heights come from the lidar grid.
Fixes applied, not re-scored. The construction fence in IMG_5732 is left out at the user's request. Parts live in `shared/fitStevenson.ts`.

Changed:
- Library court: "Ascension" bronze on the stair drum, one turn spiral (it wound one and a half), walled bridge, lawn, hedge,
  iron railings, dark library glass with yellow chairs, library sign.
- Chemistry: west overhang on eight sided brick columns with the Lecture Hall doors, four window storeys (there were eight),
  louvre strip and cornice at 33 m, bowed glass bay over the Chemistry Building doors, rock bed, glazed ground storey along the
  east walk, and the north face set back over its 7 m tan base.
- Slab and Molecular Biology: low window strips between thin concrete lines, dark glazing between the ground piers.
- Mathematics: south arcade with its recessed entry, panels and top loggia.
- One aggregate walk from Chemistry round to the west end of Mathematics and on past the NMR building.
- NMR: brick with slit windows on the south and west, service door with landing. Plaza: tables, string lights, longer seat wall.

Checked by walking with collision on: the spiral both ways, the through walk, and up to the Lecture Hall, Chemistry, Mathematics,
slab and NMR doors.

## Second build, 22 December 2026 (video plus online search)

The build above follows the videos alone (commit 452a52b). This one adds what dated online sources confirm:
- The south tower, Stevenson Center 6 (physics and astronomy, with the observatory dome), is gone. Vanderbilt reports above grade
  demolition complete and foundation work under way ([27 August 2026](https://news.vanderbilt.edu/2026/08/27/what-you-may-have-missed-summer-construction-updates/),
  [construction notices](https://www.vanderbilt.edu/refd/news/)). The search summaries were read, the pages themselves were blocked.
- Which tower it was is an inference: no source gives a footprint. It housed physics and astronomy, its work affects Garland Avenue
  and Stevenson Center Lane, and every other Stevenson building is standing in the 18 December video.
- The spot is open lawn. The user asked for no construction on campus, so the foundations, fence and machines are left out.
  The mapped gravel round the tower and its outline on the map are gone too (`TRIMMED` in tools/build/demolished.ts).
- The replacement building opens in 2028 or 2029 and is not drawn.
- Kept because no source covers them: the glass stair at the slab, the low connectors and the gas tank.

## Refinement, 23 December 2026 (Chemistry entrance, courtyard and lobby)

References: the user's IMG_5732 and IMG_5733 (18 December 2026) and the SC7 level 3 and level 5 drawings. Fixes applied, not re-scored.
The west doors and the east pair line up through one 12.2 m bay, about 16.3 m deep, on the Stevenson grid.

[West entrance comparison](../images/stevenson-west.png) · [Lobby and stair hall](../images/stevenson-lobby.png) · [East courtyard comparison](../images/stevenson-east.png)

- West front: recessed windows behind projecting jambs, lighter soffits, cast column heads, Lecture Hall front with a lit lobby behind the
  glass, limestone coping on the plaza wall running into the octagonal planter, ivy, junipers and bare trees. `shared/fitStevensonWest.ts`.
- Pocket court: smooth bowed bay, mossy river cobbles, rounded ground storey frames with brown blinds, aggregate walk with brick bands.
- East courtyard: glazed Chemistry lobby between brick piers with leaf medallions, brick terrace, slatted benches, bins, lamps, railing,
  beds and trees. Eight frames were matched against Molecular Biology's 3.05 m column spacing. Allow about 0.5 m of uncertainty
  in the placement of courtyard features.
  `shared/fitStevensonCourt.ts`, `shared/fitStevensonPlants.ts`.
- Backdrop: Molecular Biology lowered about 5 m (lidar and frames agree) with its open rafter bay, banded glass, canopy and steps on the
  Medical Research Building. The library court's south wall moved 4.4 m to where the frames put it.
- Interior: `shared/interiors/stevenson.ts`, entry level 3 and the gallery on level 5, with the open turning stair and two lifts.
  The view through the glass is painted scenery (`shared/interiors/stevensonOutside.ts`).
- The three lobby exits match the fitted outdoor thresholds within 0.1 m. This measures agreement between the two models.
  Run `npx tsx tests/e2e/stevensonWalk.ts` to check the route, stairs, rails, elevators and courtyard with the game controls.
- The walkthrough reached all three exits, climbed and descended the stair, rode both elevators in both directions
  and crossed the courtyard to the Medical Research Building steps. All 36 walking and sprinting barrier checks passed.
- The final garden, pocket court and plaza samples drew 293, 278 and 411 draw calls and 3.63, 4.03 and 4.66 million
  triangles respectively. Trees alone accounted for 2.50 to 3.03 million. The 2 million budget was already exceeded
  in the original scene. The plaza previously drew 4.54 million. Counts vary as the campus streams in.

## Library court, 24 December 2026

The two IMG_5734 clips show a walled bridge, a black rail around the drum and a straight walk under Molecular Biology.
The new flight keeps the bridge and statue, restores the open space under the upper turn and adds 180° to the 289° descent.
The final steps are out of frame. The landing is inferred from the path in the second clip at 00:05 and the requested half turn.
The eight yellow chairs sit in a recessed reading bay behind the north glass. Their spacing and the depth of the bay are estimates.

| Library court | Before | After |
| --- | --- | --- |
| From the underpass | ![Solid stair wall](../images/stevenson-stair-before.png) | ![Open stair facing the path](../images/stevenson-stair-after.png) |
| Along the north windows | ![Seats projecting into the court](../images/stevenson-glass-before.png) | ![Seats behind glass](../images/stevenson-glass-after.png) |

Run `STAGES=spiral node --import tsx tests/e2e/stevensonWalk.ts` to walk from the bridge to the underpass and back.
The previous score is unchanged.

## Still open
- Chemistry storey heights are estimates from door heights in the video and the lidar roof.
- Not seen in either video, so kept or inferred: Chemistry upper north face, the east block south of the library court, the south
  faces of the slab and the east face of Molecular Biology (its strips are copied from the court side).
- Parked carts, bikes and the construction fence are left out.
- The videos show bare trees. The game keeps foliage on campus trees. Broad crowns stand in for the east court pines because Hyper omits conifers.
- The level 5 ceiling height, lift lobby finishes, clear guard over the corridor sill and shut gallery doors are inferred.
  Corridors off the lobby are closed.
- The drop beside Medical Center North is drawn level, and the far edge of the south bed is a guess.
- Frame rate on the laptop is not measured.
