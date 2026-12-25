# Assembly Food Hall, inside

The food hall at Fifth + Broadway. Outside: `shared/broadway/west.ts` and `src/world/broadwayLandmarks.ts`. Inside: plan in
`shared/foodHallPlan.ts`, assembly in `src/world/foodHallInterior.ts`, pieces in `src/world/foodHall/`, tunables in `CONFIG.foodHall`.
Three doors lead in, all named "Assembly Food Hall": two on the brick lane and one on 5th Avenue. You leave by the door you walk up to.

## What the sources show

Read 25 December 2026. No floor plan and no photo of the inside could be opened, so the layout is ours. No photo is in the repo.

| Source | Shows |
| --- | --- |
| One Google Maps photo of the place, June 2022, private reference | The outside from the pedestrian bridge: dark bronze steel, grey brick piers, folding glass, yellow and bare steel stools, planters along every rail, tall outlined blue letters, warm wood inside |
| Search summaries of Gensler and Alvine (architect and engineer), press releases and listings | Two buildings joined by a bridge, about 100,000 square feet with the roof, 55,000 to 66,000 without it. About 30 eateries and bars, stalls of 300 to 400 square feet, three stages, the Skydeck on the roof |
| Search summaries of reviews (Wanderlog, Nashville Guru, Wavy Nashville) | A warehouse feel, high ceilings with a web of exposed pipes, long communal tables, leather chairs, plants, a patio over the lane |

## Real, read, invented

- **From the photo:** steel, brick, stools, planters on the rails, the blue letters.
- **From text:** two big levels, stalls in rows, the pipes, communal tables, stage and screen, the separate way out to 5th Avenue.
- **Matches the outside model:** the footprint, all three doors, the lane's windows, floor and roof heights.
- **Invented:** the plan, all twenty five stalls and their food, both bars, every sign, the seats beside the stairs, the fork.
- **Not here:** the Skydeck and the terrace. The model has no door onto the terrace, so its stair is roped off inside.

## Sizes

| Part | Size |
| --- | --- |
| Hall | 49.7 by 42 m, 4.85 m high under the upper floor, 12.7 m in the well |
| Main aisle from the lane doors to 5th Avenue, in one straight line | 5.5 m clear or more, 3.6 m in the passage |
| Food aisle at the back | 4.4 m clear or more |
| Upstairs food aisles | 2.8 m and 3 m clear or more |
| Between the benches of the long tables | 1.7 m |
| Stairs | 2 m wide (2.2 m at the side), steps 17 cm high and 30 cm deep |
| Stalls | 5 by 3.6 m, about 190 square feet, counters 1.02 m high |

`tests/unit/food-hall.test.ts` measures every aisle against the furniture, walks to all the stalls, climbs the three stairs and checks the doors.
The words on the stage screen change slowly and nothing flashes.
