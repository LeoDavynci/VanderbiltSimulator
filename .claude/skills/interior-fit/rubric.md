# Interior rubric

Score one interior out of 100 from pictures. You do not need to know how it was built: do not read the code, the builder's notes or its furniture list.

## What you get
- **Plan previews** `tests/e2e/out/plan-<slug>-<floor>.png`: the real drawing on the left, the game's walls over it on the right. "No real plan saved" means only the game's walls are shown. Blue is a window, light blue is glass, an orange line across a wall is a door, orange boxes are stairs, purple boxes are elevators. The title gives the scale for measuring, and the number before a room name is the `room<n>` of the sheets.
- **In-game sheets** `tests/e2e/out/sheet-int-<slug>-*.png` from a full run with `--empty`: a cut from above for every floor, two views per labelled room, both ends of every stair, every elevator front, and each matched photo beside the same view. Open the full-size picture (`int-<slug>-<name>-clean.png`) when a sheet leaves doubt.
- **Photos and drawings** in `data/reference/<slug>/interior/`. They are private.

If one of these is missing, say so and go on with the rest.

## 1. List the units first
Write the list before judging anything, and keep it for the re-score.

- **Spaces:** every space a photo shows, every lobby, corridor run and open hall of a floor the game has, and of the other labelled rooms on each floor the first, the middle and the last by room number (by picture number when they have no names). A corridor stands for the shut rooms along it. A space open over several floors is one unit per floor. A lobby and what stands in it is one unit.
- **Stairs:** every stair on the drawing or in the game. One stair over several floors is one unit.
- **Elevators:** every bank. One bank over several floors is one unit.

A photo that does not name its room counts for the room it fits best. Say which one you took. A space with a photo is **photographed**. One only the drawing shows is **drawn**. What a drawn space looks like inside is **inferred**.

## 2. Judge each unit
Each item's points are shared equally over its units. **MATCH** earns the full share, **CLOSE** half, **OFF** none. A unit is CLOSE when it misses MATCH and nothing under OFF is true. When two pictures of a unit disagree, the worse one counts. A space that is missing or invented is OFF for layout and doors and is no unit in the other items.

| Item | Points | Units | MATCH: all of this is true | CLOSE | OFF: any of this is true |
|---|---|---|---|---|---|
| Layout | 20 | spaces | Same shape and neighbors as the drawing, walls within 0.5 m | Same neighbors, a wall 0.5 to 1.5 m off or a niche or column row left out | Space missing or invented, a wall more than 1.5 m off, a hole in the floor filled in or left out |
| Doors and openings | 15 | spaces | Every door and wide opening is on the right wall, within 0.5 m measured along it, of the drawn or photographed kind (leaf, pair, glazed, open), and looks like a door. Shut doors along a corridor: number per side within a quarter | All connections are right, but doors are more than 0.5 m off, the wrong kind or number, or bare gaps where a door belongs | A room you cannot get into or out of, a connection missing or invented, or a door you cannot tell from the wall |
| Stairs and elevators | 15 | stairs, elevators | Right place within 0.5 m, right floors, flights, landing and direction. You can count the steps in the view up and the view down. A rail or wall on both sides. Elevator: right wall and number of doors, with a frame and a call button on every floor | Works, but 0.5 to 1.5 m off, other flights than drawn, a rail missing on one side, steps you can count in only one view, or an elevator without frame or button | Missing, more than 1.5 m off, wrong floors, steps you cannot count in either view, an open edge with no rail, or a way on that is blocked |
| Furniture | 15 | spaces a photo shows furnished, and rooms whose use needs furniture | Every kind of piece in the photo is there, in the right place and color family, count within a quarter | The pieces that say what the room is for are there, but a kind is missing, the count is further off or the color is wrong | The main pieces are missing or wrong, the room is empty, or pieces block the way |
| Finishes | 15 | spaces, 5 points each for floor, wall and ceiling | Same material and color family, with the pattern, bands, trim or shape the photo shows | Right material or color, but the pattern, band, trim or shape is missing | Another material and color, or the plain default where the photo shows a finish of its own |
| Lighting | 10 | spaces | The kind and place of lamp or daylight in the photo, and the whole space is easy to read | Easy to read, but the lamps are of another kind or place, or no lamp or window is in sight | Floor edges, doors or furniture lost in the dark or in white, or the light that defines the space (skylight, cove) is missing |
| Visible defects | 10 | whole building | Start at 10. Take 3 off for each serious kind and 1 for each small kind, double when it shows in three or more places. Not below 0 | | |

**Serious:** a hole to the void or a black surface, a missing floor, ceiling or wall, a wall piece that stands alone or ends in the open, something solid through a stair or door. **Small:** a gap, seam, floating or overlapping piece, flicker.

## 3. Where evidence is missing
- **Could not judge** takes a unit out of its item, and an item with no units out of the total. Use it for a missing or unreadable drawing, photo or view, never for something the evidence shows and the game lacks.
- **No drawing:** layout could not be judged. Doors, stairs and elevators are still judged on what needs no drawing: can you get in and out, does it look like a door (a bare gap is CLOSE), can you count the steps.
- **Inferred spaces** are judged for plausibility. Furniture: MATCH when a stranger could name the room's use, CLOSE when it is sparse, OFF when empty or wrong for its name. Finishes: MATCH when they fit the photographed rooms of this building, CLOSE for one plain default, OFF when black or when floor, wall and ceiling look the same. Lighting: MATCH when easy to read with a lamp in sight.
- **Not faults:** blocks of labs and offices behind shut doors. In dorms and residential colleges every private room is a shut door by standing rule. Real people, portraits and brands left out or replaced on purpose. The cut edges and missing ceiling in the views from above.

## 4. Report
Write `docs/fit-reports/<status-slug>-interior.md`, with the name of the building's status file:

1. **Score:** points earned, points judged, and earned / judged x 100, rounded. Then furniture, finishes and lighting once more as two percentages: photographed spaces and inferred spaces.
2. **Coverage**, apart from the score: floors with a drawing, spaces photographed, drawn and inferred, how many of the 100 points could be judged, and what could not be judged with the picture that would settle it.
3. **The table:** per item the units with MATCH, CLOSE or OFF, the points, and the reason for everything that is not MATCH. Name every unit, and mark which spaces are photographed and which are inferred, so the re-score can use the same list.
4. **`## Issues`:** numbered fixes ranked by points, each with the floor, the place (room or plan pixel) and a number to build to, for example "floor 2, north corridor: move the south wall 0.8 m south".
5. **Playability**, never in the score: which routes, stairs and elevators were tried, by whom, and what is still untested. The route tests are the builder's and are quoted, not judged.

Pass mark: 90, and no stair, elevator, door or serious defect left at OFF. Never edit code or run renders, tests or the build. Name private pictures by a short evidence name. Name no real people.

## 5. Re-score
You get new pictures and a list of what changed. Judge the changed units again with the same list, look for anything that got worse near them, keep the rest, and write the new score beside the first. The last score is the one on record.
