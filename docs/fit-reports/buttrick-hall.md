# Buttrick Hall fit report

Branch fit/buttrick-hall. Rubric .claude/skills/building-fit/rubric.md. This is a rubric-only visual score. No renders, tests or build were run for this check.

## Total: 78 / 100 (pass bar 90, not met)

| Item | Max | Score | Verdict | Notes |
|---|---|---|---|---|
| Plan and silhouette | 20 | 18 | CLOSE | Long west wing, flat deck with glazed box, cross gables, north block and south east step match ge-top and the corner views. The stair tower cap reads small and dark. |
| Heights within 10% | 15 | 14 | CLOSE | Eaves, gables, penthouse, four floors and the stone base read correctly. |
| Roof shapes and colors | 10 | 8 | CLOSE | Gables, flat deck, standing seam and dormers present. Dormers are black lumps, the oriel cap is flat and teal. |
| Facade | 15 | 11 | CLOSE | West face, grouped lights and gable hoods are good. Oriel is OFF. South arch, north arched window, entrance and courtyard arches lack their stone detail. |
| Site parts | 25 | 19 | CLOSE | Railing, planter wall, bollards, ramp, stairs, terrace wall, fence, path and racks present. Entrance hedges do not show; lamp posts and south planting are missing. |
| Colors and materials | 10 | 6 | CLOSE | Stone is mid grey where photos show cream. Frames are heavy black, glass is flat. Brick swings from dull maroon to salmon. |
| No visible defects | 5 | 2 | OFF | Speckled patches on courtyard brick, hard edged dark panels on walls, a roof point hanging at the north, a brick sliver through the east base. |

No item was excluded as unjudgeable.

## Ranked fixes

Positions in pixels refer to the 1280 x 720 clean renders.

1. Stone colour (colors +1.5, facade +0.5). Base, sills, hoods, entrance surround and courtyard arches from about sRGB 115,115,105 (shaded) to a cream near 205,193,168. Evidence: x-entrance render against web/east-entrance.jpg, x-north against sv-north.png.
2. South east oriel (facade +1.5, roof +0.5). Replace the square box and its 9 x 6 pane grid with a half octagon bay about 4.2 m wide, 3.3 m tall, projecting 1.4 m: three front lights about 0.85 x 2.4 m plus one on each angled side, cream stone mullions 0.25 m, a moulded cornice, and a pyramidal glass cap rising 0.9 m in pale grey glass (about 170,185,190), not teal. Evidence: x-courtyard render against web/south-courtyard.jpg.
3. Missing site parts (site +3). Make the two entrance hedges show (1.2 m tall, 1.5 m deep, 4 m long each side of the brick path); none are visible in the x-entrance render. Add lamp posts 3.5 m tall with a lantern head on the east path and at the north forecourt (sv-east.png, sv-north.png). Add shrubs 1.2 m tall in a bed about 10 x 2 m against the south gable base and one lamp post 3.5 m at its east end (sv-south.png).
4. Courtyard brick patches (defects +1). Remove the overlapping or coplanar faces that make fine vertical speckling at x 570 to 770, y 55 to 190 and at x 890 to 1060, y 490 to 515. Evidence: fit-buttrick-x-courtyard-clean.png.
5. Dark wall panels and east sliver (defects +1). Hard edged darker rectangles sit on the brick (x-entrance x 140 to 970, y 25 to 360, with a second step over the door at x 595 to 765; also x-north lower floors); the photos show one even wall. A tapered brick wedge about 0.4 m wide and 6 m tall at x 1180 to 1220 cuts down through the stone base. Make both flush or remove them.
6. North roof point (defects +0.5, roof +0.5). The thin roof triangle at x 415 to 505, y 170 to 240 of the x-north render hangs past the re-entrant corner with no wall under it. Trim it back to the wall face. Also check the brown ledge across the forecourt at y 565 to 630; sv-north shows flat paving there.
7. Window frames and glass (colors +1.5). On the non west faces thin the black surround from about 0.15 to 0.06 m, colour dark bronze (about 55,48,42), glass toward blue grey (70,95,130). Evidence: web/south-courtyard.jpg, sv-east.png.
8. Arch stonework (facade +1). South gable arch: add a cream pointed hood 0.3 m wide around the head and a 0.3 x 1.0 m louvre slot above it (sv-south.png). North right hand arched window: add the same 0.3 m hood (sv-north.png). Courtyard arches: stone reveal 0.45 m wide, glazed dark doors filling the arch in place of the brown leaf with a small square light, and a cream inscription band 0.6 m tall with lettering above (web/south-courtyard.jpg).
9. East entrance detail (facade +0.5). Door with two leaves, each with a 3 x 3 light and lower panels; a small lit fixture under the arch; a cornice shelf 0.5 m tall with a lantern under the three upper lights; stone mullions 0.3 m between those lights. Evidence: web/east-entrance.jpg.
10. Dormers and eave band (roof +0.5). Give each round dormer a bronze hood ring 0.25 m wide (about 95,70,55) with a blue grey glass disc, and a 0.3 m white cornice under them, only if the west face author agrees. Evidence: sv-west.png against the photo1 render.
11. Stair tower cap (plan +0.5). Widen or lighten the cap to read as the pale octagon about 6 m across in ge-top.png and ge-nw.png.

## Unusable or weak angles

- ge-ne, ge-sw, ge-nw and ge-se hide most of the ground floor behind trees.
- The south, north, courtyard and entrance renders are only approximate camera matches.
- The photo1 render stands much closer than sv-west (GPS offset), so dormers and the tower top are cut off. A camera about 15 m further west would help.
- sv-east has strong sun glare on the north pavilion. A morning or overcast capture would fix it.
- The south east courtyard has one dated web photo only. A current straight on photo would confirm the oriel, wall and inscription.

## History

- Smaller reference set (branch fit/buttrick): 59, 64, 77. Not directly comparable.
- 2026-12-16 full redo from fresh references: 73 on the first check, then a fix round.
- 2026-12-16 this check, after the fix round: 78.
- 2026-12-16 extra fix round on the 78 check (not re-scored): defects, stone, frames, glass, oriel, entrance hedges, arch stonework.

2026-12-16: refine round on the user's requests, laid out from the official ground floor plan (data/reference/buttrick-hall/plans.md), not re-scored. West stair tower is now a three sided half octagon carried up through the lantern, with the same sashes, sills, bands and lantern lights on all three faces; areaway wall and railing follow the plan extent and step out round the tower (the estimated planter in front of the tower is gone). South east courtyard rebuilt from the plan: angled patio walls, open east side, stone piers and two pairs of pointed arched double doors on the west, plan sized three sided bay window, paving at the lawn grade following the outline. East entrance moved to u -251.3 in a real recess under a stepped stone arch, with splayed stone wing walls, and a brick walk east to a new statue plaza (grey slabs, brick bands, granite pedestal with the gilt name, an original stylized bronze robed figure, iron fences and hedges). North side door moved to the pavilion's north face with one curved railed ramp from the north walk; the old landing stair and straight ramp are gone. Every door now uses an opt-in Buttrick door look (entrance, court, side, service); a south door with a stair down south was added.

2026-12-16: extra round on request. A second independent check scored 78, then its defect and detail fixes were applied and not re-scored. The table and ranked fixes above describe the model before those fixes.

2026-12-16: refine round on the user's night photos of the back (west) and the north ramp, not re-scored. The west areaway is now a real sunken well: the terrain mesh has an opt-in hole (CONFIG.terrain.holes, src/world/terrainHoles.ts) cut to the plan outline, with brick retaining walls and a stone coping, an ornamental iron fence with open scroll panels, a floor 2.1 m under the base (2.1 to 2.5 m under the walk), one straight 12 riser exposed aggregate stair down north from the walk with black rails both sides (1.24 m clear, the plan width, not widened), a glazed lower door with sidelight and three light transom in the tower's south west face, two tall narrow lights by the landing and lower lights north of the tower. The fenced north end returns to the wall. The OSM west walk was rerouted (tools/build/pathCorrections.ts, public/world/paths.json regenerated; only that way changed) to run against the wall south of the areaway and curve west round the fence; building base, baseY and every placed part are unchanged. Pale recesses under the pilasters are now white stone panels with pointed lancet slits. The north west service door is one flush brown metal leaf beside a cream ashlar corner pier with an FDC sign, with a short curved walk and a bollard. The north ramp is one smooth curve (24 segments, curbs and railings both sides, level landing at the door, no steps); the four turned legs and the stone landing block that read as a step are gone. The north door is a glazed pair under a dark spandrel and a tall glazed grid. Walking was checked with the real player in headless Chrome (tests/e2e/buttrickWalk.ts): down the stair and back up, into the fence and walls from both sides, and up and down the ramp.

2026-12-22: statue rebuilt on request, not re-scored. Reference: the Google Maps place photo "Harold Sterling Vanderbilt Statue" (front view, April 2024), with the camera solved from the photo. The figure is now 2.74 m (was about 2.2 m) with a gavel in the right hand, loose left hand, rolled cowl, gathered sleeves, pleated gown parted over the forward left leg, collar and tie, combed hair and a generic face. The pedestal is a tapered speckled granite block (0.88 m at the top, 0.93 m at the foot, 2.23 m tall) under a 0.1 m plinth, with the name in its own texture, 5.07 m in all. The dark paving square is 1.76 m.

## Still open

- Lamp posts (fix 3): skipped. Campus street lamps come from the shared lamp system along the paths and are hidden in clean renders, so fitted lamp slabs would double them. Check on the real laptop whether the east path and north forecourt have lamps.
- Courtyard inscription lettering (fix 8): the band is modelled, but the text in web/south-courtyard.jpg is not readable, so no lettering was invented.
- East entrance: the lantern on the cornice shelf and the light under the arch are left out to keep geometry lean. The recess sides behind the stone jambs are brick; the photo reads stone deeper in.
- Plan against OSM: the plan's east face (w 61.4) and courtyard door line (w 48) sit 1 m and 1.3 m west of the OSM faces the massing uses, so the recess back is at w 59.3 and the courtyard piers stand out from w 49.3. The wing walls splay at about 30 degrees, not 45, to keep the plan's 5 m tip spacing from the recess mouth.
- Areaway: the coping is a flat stone box, not rounded; the fence scroll panels are a simple stem with alternating leaves; the lower windows and door are not lit at night as in the photos. The player can hop onto the coping lip (about 0.5 m) but the fence stops them.
- West walk: the planting bed between the walk and the fence is plain lawn, and the walk beside the tower sits a little further west than user-areaway-fence-night suggests.
- North ramp: the handrail fixed to the wing wall's stone base, the two small wall lamps and the downpipe (user-north-ramp-night) are not modelled; the tall glazed grid is four stacked lights, not one continuous frame.
- Statue: front matched to one photo (April 2024). Its sides and back are inferred, since Street View would not load for this round; check them on site or from Street View screenshots. The 9 ft figure height comes from a web search summary of the sculptor's family site; the pedestal sizes are solved from the photo with that height. The face is generic on purpose. The plaza (12.7 by 9.4 m) is wider than the photo suggests; narrow it if the photo is checked on site.
- South door look is inferred (no photo shows it). The west service door sits at u -233.95 beside the corner pier (user-areaway-north-end-night); the plan puts a door at about u -236.6.
- South door: centred at w 45.1 (the plan has about 44.85) so the stone base of the wall beside it does not cover its left side.
- Courtyard bay: three lights on the front, one on each 45 degree corner and on each straight return; patio wall height (1.05 m over the floor) is estimated.
- Dormer hood rings and eave cornice (fix 10): skipped, part of the kept west face design.
- West face colour: the upper sashes keep the grey towerGlass of the design; sv-west reads blue there too, so they could follow if the author agrees.
- South east corner flight: removed earlier (sv-south 2013 shows one, but the terrain is flat there). The new south door stair is from the plan.
- Stone in shade still reads darker than the photos (the lighting halves shaded faces).
- The brown sunken strip across the north forecourt in the x-north render belongs to Sarratt Rand's ground, not this building.
- Bike rack and bollard positions are estimates from GPS-offset Street View.
- Brick colour in direct sun should be checked against sv-west on the real laptop.
- photo1 stands much closer than sv-west, so it cuts off the dormers and tower top.
