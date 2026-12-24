# University Club of Nashville: fit report

Modeled as it stood before its 2025 demolition, by user request. It was judged against pre-demolition photos only, not the Google Earth shots of the cleared site.

**Score: 76 / 100** (pass bar 90, not passed). Rubric-only score, round 1. Denominator 100: no whole item was dropped, but some facades could not be judged (see Unverified sides). There are no floor plans.

## Evidence dates

- Street View January 2025: south front, west front, north back.
- Street View January 2021: east service yard.
- Metro Nashville aerials 2022 and 2023: top view.
- Not used for scoring: ge-top.png and ge-se.png (cleared site, imagery 10/12/2025).

## Items

| Item | Points | Result | Notes |
|---|---|---|---|
| Plan and silhouette | 18 / 20 | CLOSE | Wings, courtyard, north notch, low link, kitchen step-out, light slots and canopy all match the aerials. |
| Heights | 14 / 15 | CLOSE | Flat roofs and the raised copper fascia read in the right proportion in the south, west and north photos. The hip apex shows in no ground photo; the fit file takes it from lidar. |
| Roof | 8 / 10 | CLOSE | Flat brown roofs, vents and copper hip present. The four hip creases barely read, and the seams make a moire pattern. |
| Facade | 11 / 15 | CLOSE | West: slit count, spacing and square ornaments MATCH. North: MATCH in layout. East kitchen: CLOSE, wall lights and pipe bend simplified. Ballroom front: CLOSE, middle bay is wrong and the bars are nearly invisible. |
| Site parts | 13 / 25 | CLOSE | Present: canopy, landing and steps, terrace wall, gate, north walks, screen walls, well railing, condenser, west beds and evergreens. Missing: west drive, garden and its path, service drive to Garland Ave, lamp posts. Partial: service yard, well stairs, terrace beds, court beds. |
| Colors and materials | 8 / 10 | CLOSE | Brick blend and copper are close. Door glass is bright blue against near-black glass in the photos, and the brick courses read as blurred patches. |
| Visible defects | 4 / 5 | CLOSE | No floating or clipping building parts seen. The court planting bed in the fit file does not show in any render. |

## Fixes, ranked by points recovered

Coordinates are the building's own u (north) and w (east) in meters, as in the fit file. Sizes read from the 2023 aerial at 5 cm per pixel are approximate.

1. **West drive (missing, grass now).** Add an asphalt drive about 5.7 m wide, w -89.2 to -83.5 at the canopy (u -518 to -512), running the full length of the west side about 7 m from the wall, with 0.15 m curbs. The canopy should meet its east edge (aerials).
2. **North-east garden and path (missing).** Add a gravel pad about 13 x 7 m centered near u -492.5, w -45, with 6 raised planter boxes, each about 2.5 x 1.2 m and an estimated 0.5 m tall, in two rows of 3. Add a gravel path about 2.5 m wide through it, from the north lot to the south-east (aerials).
3. **Service yard and its drive, east side (partial).** Widen the yard from the present 2 to 6 m to about 10.7 m, w -33.7 to -23, u -541 to -518. Add a concrete drive about 4 m wide and 12 m long from its south-west end to Garland Ave (aerials). The game road crosses the east half, so without moving that road, pave up to its edge and add the drive only.
4. **Ballroom middle bay, south front.** Remove the brick band between the door and the upper glass (about y 2.6 to 3.1). Glaze the bay from 0.1 to 5.95 m like the other four, and use the dark glass of the other bays for the doors (sv-south-front).
5. **Ballroom window bars.** Lighten the frame tone to a mid grey-bronze, about RGB 110, 105, 95, and keep the bars at least 0.06 m wide so the three-light grid reads from Garland Ave (sv-south-front).
6. **Terrace planting, south.** Replace the all-paved terrace with a shrub bed about 3 m deep inside the south wall, w -66 to -46.5, and a mulch bed about 7 x 5 m at the west end, w -77 to -70 (aerials).
7. **Court beds.** Make the mulch bed on the east side visible above the paving, about 3 to 4 m wide, w -50 to -46.9, u -522 to -508, with 2 large shrubs at its north and south ends (aerials).
8. **Service well stairs, east side.** Replace the south 1.5 m of the flat dark slab (u -537.2 to -535.7) with 4 concrete steps going down north, with a sloped handrail (sv-east-service).
9. **Copper hip roof.** Add 4 raised hip caps, about 0.12 m wide, in a darker green from the corners to the apex, and soften the seam contrast by about half to stop the moire (aerials).
10. **West lamp posts.** Add 3 brown posts with wide mushroom caps along the drive, about 5 m tall (estimate), cap about 1 m across (sv-west-front).
11. **East wall fixtures.** Add a third wall light near the south corner, about u -539, y 4.0, and turn the large grey pipe into the wall with a bend at its top (sv-east-service).
12. **Brick texture.** Sharpen the long thin courses so that they read as rows instead of blurred patches (sv-east-service, sv-south-front).

## Unverified sides

- **Courtyard walls:** no photo looks in. All windows and doors there are estimates.
- **East wall of the north-east range (u -515.5 to -503.1):** no ground photo. Its five slit windows come only from marks on the roof edge.
- **North end of the east kitchen wall:** outside the 2021 photo. The kitchen door is an estimate.
- **West entrance under the canopy and the four northern west windows:** mostly hidden by trees in sv-west-front.
- **South-west wing windows and the foot of the ballroom bays:** partly hidden by trees and shrubs in sv-south-front.
- **North-west wing, lower half of the north wall:** hidden by a dumpster in sv-north-back.

## Reference limits

- The north and west photos were taken from inside or beside a construction site, so the fences, dumpster and equipment were ignored.
- sv-west-front uses a narrower lens than its render, so sizes there were compared by proportion only.
- The site is cleared, so only older material can settle the gaps: earlier Street View dates on Garland Ave and the west drive, or club photos of the entrance and courtyard.

## Round 2

2026-12-24: fixes applied, not re-scored. Positions were checked against a wider crop of the same 2023 city aerial, paths.json, ground.json and trees.json.

- Fix 1: west drive with its curb line, and, because the drive only makes sense as part of it, the lot west of the island, the north lane and the brick walk across from the entrance. All of it stops at the edge of the lot road.
- Fix 2: gravel garden, six raised planter boxes, and the path from the north lane to the west edge of the road.
- Fix 3: service yard paved out to the road edge, with its north screen wall lengthened to match. Only a thin wedge of the drive to Garland Avenue remains beside the road.
- Fix 4: no brick band over the terrace doors, dark glass in those doors and in the west entrance.
- Fix 5: ballroom bars in grey-bronze, 0.105 m wide, three lights across and three rows high.
- Fix 6: terrace shrub bed with eight shrubs, and the west mulch bed.
- Fix 7: court bed now lies above the paving, with two evergreens and three shrubs. The beds against the ballroom front were hidden the same way and now show.
- Fix 9: four dark hip caps, seam contrast halved.
- Fix 10: three lamp posts on the island.
- Fix 11: third wall light, and the large pipe with a bend. Where the pipe ends is an estimate.
- Fix 12: longer, thinner bricks on a sharper texture, with a little shade shared along each course.
- Ground box in `CONFIG.ground.cover.removed`: it hid the demolition gravel and also nine mulch tree rings along Garland Avenue. It is now u -555 to -481, w -121 to -21, and hides only the gravel.

## Still open

- **Service well stairs (fix 8), skipped.** The terrain at the wall rises from 0.6 m to 1.4 m above the base, so steps going down would be buried. It needs a terrain cut, which is a shared change.
- **East half of the service yard and most of its drive (fix 3).** The game road runs over them and stays as it is.
- **Curbs (fix 1) are flat pale lines,** not raised 0.15 m.
- **Lot details:** no concrete divider strip, no second row of lamps, no parking lines or speed bumps. The north lane stops at the garden instead of running on to the road, because game trees stand in it.
- **Brick (fix 12)** still reads soft from Garland Avenue. The courses are clear only from closer up.
- **Court door glass** is still the default blue. No photo shows that door.
- **Lamp posts and planter boxes:** heights are estimates.
- **East wall** has no render that matches sv-east-service.png, so the pipe and the third light were only seen from the south-east corner view.
- The unverified sides listed above are unchanged.
