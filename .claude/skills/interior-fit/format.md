# Plan format

A complete working example with every feature is `tests/fixtures/testInterior.ts`. Types are in `shared/interiorPlan.ts`.

## A new building
1. Create `shared/interiors/<slug>.ts`:

```ts
import type { InteriorPlan } from "../interiorPlan";

export const EXAMPLE_HALL: InteriorPlan = {
  slug: "exampleHall",              // letters and digits: mesh names, previews, data/reference/<slug>/
  buildingId: "way/000000000",      // OSM id
  landmark: "Example Hall",         // LANDMARKS name, so exits are checked against its outside doors
  grid: 59,                         // the same grid as the massing
  elevation: 1600,                  // world height of the ground floor, see below
  storey: 4.2,                      // height of the top floor
  frame: { px: [120, 640], uw: [-12.5, -30], pxPerM: 13.3, top: "+u" },
  floors: [{ id: "1", y: 0, slabs: [], walls: [], rooms: [] }],
};
```

2. Add it to `INTERIOR_PLANS` in `shared/interiors/index.ts`. That puts it in the game and under the shared tests.

`elevation`: interiors sit high above the city, 100 m apart. Taken: see the `elevation:` values in `src/core/config.ts` and in `shared/interiors/`.

Two more, when needed:
- `joined: ["way/..."]`: other buildings on the same grid that this interior also covers. Their outside doors lead in here too.
- `doorReach: 4`: while floors are missing, outside doors farther than this many meters from every exit stay shut ("Interior coming soon"). Remove it when all floors are built.

## Frame
It ties screenshot pixels to the building grid so doors line up with the outside.
- `px` and `uw`: one pixel and the grid point it is. Use an outside corner you can find in both, taking u and w from a volume in the building's `Massing`.
- `pxPerM`: from the scale bar, or the pixel width of a volume divided by its width in meters.
- `top`: which way the top of the screenshot faces on the grid. `+u` is grid north, `+w` grid east.
- A floor cropped or zoomed differently gets its own `frame`.

Everywhere else, sides are words about the screenshot: `"top"`, `"right"`, `"bottom"`, `"left"`.

## Floors
- `id`: `"1"` to `"9"` or `"B"`. `y`: meters above the ground floor (basement negative). Exactly one floor has `y: 0`.
- `slabs`: rectangles `[x0, x1, y0, y1]` covering the floor outline. Stair holes and ceilings are cut automatically.
- `rooms`: `{ name, at: [x, y] }`, a point clear of walls inside each room.
- `lights`: `[x, y]` points. Default is one per room; add more in long corridors.

## Walls
`{ dir: "x", at: 90, from: 0, to: 200, t: 3, openings: [...] }`
- `dir: "x"` runs left to right at pixel row `at`; `"y"` runs top to bottom at column `at`. `t` is thickness in pixels.
- Ends within a few pixels of a crossing wall snap onto it.
- `style`: `"half"`, `"glass"` or `"rail"`. Leave out for a full wall.
- `height`: meters, for a divider that stops short of the ceiling.
- `color`: `[r, g, b, 1]`, for a wall painted differently from `finish.wall`.
- A wall that changes along its length (part full, part half) is two entries on the same line.
- Openings, `a` to `b` in pixels along the wall:
  - `{ kind: "door" }` gap with a lintel. Any width; add `head: 3` for a taller header over a wide entrance
  - `{ kind: "open" }` gap up to the ceiling
  - `{ kind: "shut" }` a closed door to a room nobody enters; give that room no `rooms` entry
  - `{ kind: "blocked" }` walled up, with "This area is under construction" signs on both sides, for anything unbuilt or not known for sure. Not shown in a plan with an `arena`
  - `{ kind: "window" }` sill, glass, lintel
  - `{ kind: "exit", name: "Front doors" }` a door that leaves the building. Add `out: "left"` (or another side) if there is floor on both sides.

## Furniture
- `fixtures`: boxes, `{ rect, y, h, color, surface }` (`rect` in pixels, `y` and `h` in meters). `"solid"` stops people, `"detail"` does not. Use them for tables, counters, benches and square columns, and as 1 cm sheets for a floor or ceiling of another color. `seat: { faces: "right", rise: 0 }` on a detail box makes its top a place to sit.
- `chairs`: `{ at: [x, y], faces: "left", style: "wood", color }`, styles `"wood"`, `"stool"` and `"shell"` (sizes in `CONFIG.planInterior.chairs`). Thin instances, so hundreds are fine. People can sit on them and walk through them.
- `murals`: `{ from, to, layers }`, flat colored shapes on a wall face from its left end to its right as you look at it. Each layer lies in front of the one before; outlines are convex, in meters along and up. Example: `shared/interiors/randMural.ts`.
- `prisms` with `h: 0` are flat patterns on a floor, such as streaks in a carpet.
- Booths, table rows and patterned carpet in use: `shared/interiors/randSarratt.ts`.

## Stairs
`{ from: "1", to: "2", rect: [150, 190, 10, 70], up: "top", shape: "switchback", firstLane: "left" }`
- `rect` is the whole stair well in the lower floor's pixels. `up` is the way you face on the first flight.
- `"straight"` is one flight across the whole rect. `"switchback"` goes up one half, turns on a landing and comes back; `firstLane` is the half you start in.
- Leave about 1 m of floor before the bottom step and after the top one.
- Steeper than 40 degrees fails the checks: lengthen the rect.
- Handrails, the rail round the hole, the wall between flights and the block under the lowest flight are automatic.

## Elevators
`{ car: "K1", at: [120, 40], faces: "left", floors: ["1", "2"] }`
- `at` is the middle of the doors, on a traced wall, in the first listed floor's pixels. `faces` is the side you call it from.
- The doorway is cut for you. The car reaches 1.7 m behind the wall, so trace the shaft walls around it.
- One entry per car; a car lists every floor it serves. `width` is optional, in meters.

## Matching photos
`data/reference/<slug>/interior/photos.json` (gitignored), one entry per photo worth comparing:

```json
[{ "file": "photos/entrance.jpg", "floor": "1", "at": [101, 140], "look": [100, 40], "tilt": 0 }]
```
`at` is where the photographer stood and `look` a point they faced, both in that floor's plan pixels. `tilt` raises the aim in meters. jpg or png.

## Finishes
Optional `finish: { floor, ceiling, wall, door, stair }` colors as `[r, g, b, 1]`, and `lightColor: [r, g, b]`. `lightRange` (meters) sets how far the lamps reach, for a building that needs more than the shared value. Sizes shared by all plan interiors are in `CONFIG.planInterior`.

## Raked stands (`arena`)
For a gym, theater or stadium bowl. `arena` on the plan is an `ArenaSpec` (`shared/arena.ts`); `shared/interiors/memorialArena.ts` is the full example and the test house has a small one.
- Court meters: X along the grid's u, Y along its w, Z up from the court floor. `centre` is the middle of the court on the grid, `floor` the court's height above the plan's ground floor.
- `tiers`: blocks of rows with `rows`, `front`, `tread`, `z0`, `rise`, `half` width, `bow` (how far the ends curve in), `aisles`, and a level floor out to `back`. `hang` makes one a balcony. `cut` leaves out rows for a tunnel. `backWall` has the doorways: line the plan's slab up with `back` and give its wall there an `"open"` gap.
- `hall` (optional): court, goals, towers, scoreboard, roof steel, spotlights, banners and press gallery.
- Ribbons, video boards and clocks move. Their art is in `src/world/arenaLive.ts`, the generic screen in `src/world/liveScreen.ts`, settings in `CONFIG.arena.live`.
- People in arena seats are drawn by `src/systems/standCrowd.ts` (`CONFIG.arena.crowd`), not one by one like other room people.
- Faces that lie one over another need at least `CONFIG.arena.layer` (3 cm) between them, or they flicker from across the hall.
- A flat black box is drawn round the whole plan (`shellMargin`), so a gap shows black and never the sky. Close gaps beside the rows with `past` on the tier.
- To make a hoop playable, add it at the end of `HOOP_SITES` (`shared/basketballHoops.ts`) with `indoor`. That also hangs its net and puts it on the map.
- People walk on smooth slopes under the steps. Seats have no collision. The shared checks only cover the flat floors, so add walking routes for the stands to `tests/unit/interior-plans.test.ts`.

With no drawing to trace, `outlineWalls` (`shared/planOutline.ts`) builds the walls round a set of slab rectangles.
