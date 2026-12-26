# Stairs

People notice a wrong stair before a wrong wall. Get the step count, step depth, landings and railings from evidence.

## 1. Read the drawing
```bash
python3 tools/ready/stairs.py data/ready/<file>-geom.json data/ready/<file>-plan.json   # needs numpy
npx tsx tools/ready/toPlanFloor.ts ...   # adds FLIGHTS to the generated floor file
```

It finds rows of evenly spaced step lines in every stairway room, at any angle, and prints how many lines, how far apart and how wide. `FLIGHTS` has the same flights in plan pixels, ready for the `runs` of a turning stair. On six floors of Rand and Sarratt it found flights in 25 of 26 stairway rooms, and the last has no steps drawn.
- **Step spacing also checks the scale.** Real steps are nearly always 0.254 m (10 in) or 0.279 m (11 in), and 0.229 m (9 in) on some old back stairs. Rand and Sarratt came out at 0.253 to 0.259, 0.280 to 0.282 and 0.229. Another number means the scale is off by that much, or the lines are not steps.
- **A drawing cuts the floor at eye level.** A flight that ends in a zigzag line goes on above or below it: count it on the next floor's drawing too. The steps of all flights must share out the floor height at 0.15 to 0.18 m each.
- `UP` and `DN` with an arrow say which way it climbs from the floor being drawn. The reader does not know which end is up: swap `start` and `end` where needed.
- Four or five lines can be window mullions or shelves. Check them in the drawing.
- A thin box between two flights is a wall. Nothing, or a pair of close lines, is a railing (`core: "rail"`).

## 2. Read the photo
Note for each stair: wall or railing on each side, what the railing is made of (cap, posts, infill), step color and edge strip, open or closed risers, and what is under the lowest flight. With no photo, use the plain stair in the building's own colors and say so.

## 3. Choose
| The stair | Use |
|---|---|
| Two equal flights, or one | `switchback` or `straight` |
| Unequal flights, three or more, an angle | `turning`, with `FLIGHTS` |
| A showpiece in an open hall | `turning` or `switchback` with `openSteel` |

Fields are in [format.md](format.md#stairs). Trace `rect` to the faces of the walls: a gap of 20 cm or more between stair and wall gets a railing and looks wrong. If a stair sits too far from the wall behind the landing, check the exterior doors before stretching it: some buildings have an exit under the landing.

## 4. Check
```bash
npx tsx tests/e2e/planPreview.ts <slug>
INTERIOR=<slug> npx vitest run tests/unit/interior-plans.test.ts
npx tsx tests/e2e/interiorShots.ts <slug> --empty --shots=1-stair,2-stair
```
The tests walk every stair both ways, and report steps of an impossible size, narrow flights, shallow landings and low headroom. In the pictures look for:
- the first and last step as high as the others, and steps you can tell apart
- a railing or handrail on both sides that carries on round the landing, and none floating in front of a wall
- nothing poking through the steps or the underside: bins and benches under a stair have to fit
- a floor to step onto at the top, and a rail round the rest of the hole
