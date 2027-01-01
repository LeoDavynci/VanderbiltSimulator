# Plan format

See `tests/fixtures/testInterior.ts` for a working example and `shared/interiorPlan.ts` for the types.

## A new building

Resolve the OSM id and existing registration using [preflight](../../building-common/preflight.md). Follow the registry import to edit an existing plan. For a new plan, use a unique slug and the resolved exterior id.

1. Create `shared/interiors/<slug>.ts`. Import any Ready-generated floor modules here and override generated values in this plan.

```ts
import type { InteriorPlan } from "../interiorPlan";

export const EXAMPLE_HALL: InteriorPlan = {
  slug: "exampleHall",              // letters and digits: mesh names, previews, data/reference/<slug>/
  buildingId: "way/000000000",      // OSM id
  grid: 59,                         // exterior bearing or the registered INTERIOR_GRID
  elevation: 1600,                  // world height of the ground floor, see below
  storey: 4.2,                      // height of the top floor
  frame: { px: [120, 640], uw: [-12.5, -30], pxPerM: 13.3, top: "+u" },
  floors: [{ id: "1", y: 0, slabs: [], walls: [], rooms: [] }],
};
```

2. Add it to `INTERIOR_PLANS` in `shared/interiors/index.ts`. That puts it in the game and under the shared tests.

Exterior door checks use `buildingId` for reviewed and Chaffin fits. Set `landmark` to the exact `LANDMARKS` key for the landmark fallback. Set `entranceNames` when only some named exterior entrances lead to the plan. It scopes both in-game entry and door matching. List joined buildings whose doors lead into the same rooms in `shares`.

`elevation`: interiors sit high above the city, 100 m apart. Taken: see the `elevation:` values in `src/core/config.ts` and in `shared/interiors/`.

`spawnStep` (optional): meters inside a door people appear. Set it when the hallway behind a door is narrower than the usual step (`CONFIG.planInterior.spawnStep`), or they end up behind the next wall.

## Frame
It ties plan pixels to the building grid so doors line up with the outside. Use one bearing for the entire interior. If registration outputs `INTERIOR_GRID`, use it for the plan and reuse that target bearing on later floors. Convert exterior points through world coordinates before comparing them to a rotated interior. For Ready data, see the registration workflow in [ready.md](ready.md).
- `px` and `uw`: one pixel and the grid point it is. Use an outside corner you can find in both, taking u and w from a volume in the building's `Massing`.
- `pxPerM`: from the scale bar, or the pixel width of a volume divided by its width in meters.
- `top`: which way the top of the screenshot faces on the grid. `+u` is grid north, `+w` grid east.
- A floor cropped or zoomed differently gets its own `frame`.

Everywhere else, sides are words about the screenshot: `"top"`, `"right"`, `"bottom"`, `"left"`.

## Floors
- `id`: `"1"` to `"9"` or `"B"`. `y`: meters above the ground floor (basement negative). Exactly one floor has `y: 0`.
- `slabs`: rectangles `[x0, x1, y0, y1]` covering the floor outline. Use convex prisms with `walkable: true` for polygon extensions at the floor datum. Straight and switchback stair wells are cut automatically. For atriums and galleries, leave the void out of the upper floor and use `openAbove`, `canopy` and `guards` as needed.
- `rooms`: `{ name, at: [x, y] }`, a point clear of walls inside each room.
- `lights`: `[x, y]` points. Default is one per room; add more in long corridors. `[x, y, h]` hangs one lower than the ceiling, h meters above the floor, for a suspended ceiling or to light the underside of a stair. A floor can have any number: every spot gets the light of all lamps within `lightRange` (14 m), through walls too, so close lamps add up. A room that your lamps leave dark gets one of its own.
- `hideLamps: true` when the fixtures already draw the lamps. A finished ceiling with its own `lights` hides them by itself.

## Walls
`{ dir: "x", at: 90, from: 0, to: 200, t: 3, openings: [...] }`
- `dir: "x"` runs left to right at pixel row `at`; `"y"` runs top to bottom at column `at`. `t` is thickness in pixels.
- Ends within a few pixels of a crossing wall snap onto it.
- `style`: `"half"`, `"glass"` or `"rail"`. Leave out for a full wall.
- `height`: meters, for a divider that stops short of the ceiling.
- A wall that changes along its length (part full, part half) is two entries on the same line.
- Openings, `a` to `b` in pixels along the wall:
  - `{ kind: "door" }` gap with a lintel, `head: 3` for a taller header. Check usable width with the route tests
    - `hinge: "a"`, `"b"` or `"both"` (a pair) with `into: "top"` (the side it swings to) hangs a leaf that opens by itself. Never in anyone's way, and one draw call per floor.
    - `name` instead hangs a door people open with E, one draw call each. It wins over `hinge`.
  - `{ kind: "open" }` gap up to the ceiling
  - `{ kind: "shut" }` a closed door to a room nobody enters; give that room no `rooms` entry
    Any door, shut ones too, takes `sign: { text: "212", on: "bottom" }`: a room number at eye level on that side, beside the latch, or over the door where the wall is too short. Where nothing fits there is no sign.
  - `{ kind: "window" }` sill, glass, lintel
  - `{ kind: "exteriorWindow" }` sill, exterior glazing and lintel. Use `fullGlass` for a continuous glazed opening
  - `{ kind: "exit", name: "Front doors" }` a door that leaves the building. Add `out: "left"` (or another side) if there is floor on both sides.
    Add `glazed: true` for a clear leaf with glass above it. Give that wall a `height` where the glass stops at a header.

### Diagonal and curved walls
On the floor, `paths: [{ points: [[120, 160], [200, 104]], t: 2, openings: [...] }]`
- Two points make a straight diagonal. For a curve give a point every 0.3 to 0.5 m along it.
- Openings, `style` and `height` are the same as above, with `a` and `b` in pixels along the wall from its first point. An exit takes `out` as the nearest side of the plan.
- An end within a few pixels of another wall joins it, and a straight wall that stops at a path joins that. Two paths that meet share the same end point.
- Examples: floor 2 of `tests/fixtures/testInterior.ts`.

## Stairs
How to read them off a drawing and a photo: [stairs.md](stairs.md).

`{ from: "1", to: "2", rect: [150, 190, 10, 70], up: "top", shape: "switchback", firstLane: "left" }`
- `rect` is the whole stair well in the lower floor's pixels, wall to wall, with its landings. `up` is the way you face on the first flight.
- `"straight"` is one flight. `"switchback"` goes up one half, turns on a landing at the far end and comes back; `firstLane` is the half you start in. Both flights have the same number of steps: use a turning stair when they do not.
- Steps are 0.28 m deep, or `tread` meters where the drawing or a photo gives another depth. Flights stand against the landing; what is left of the `rect` is floor at the foot of the stair.
- `core: "rail"` leaves the middle open with railings. Leave it out where the drawing has a wall between the flights.
- Automatic: marked step edges, side boards, a smooth underside, the landing, the hole in the upper floor and its rail, and the closed space under the lowest flight. A side with a wall beside it (within 14 cm) gets a handrail, an open one a railing.
- `openSteel: { cap, post, band }` gives an open stair railings of that finish on every side. Rails round its landings are yours to add with `guards`.
- `runner: { color, riser, inset, thickness }` is carpet or rubber on the steps. `inset` is the share of the width left bare on each side. `handrails: false` leaves the wall handrails out when the plan draws its own.
- Leave about 1 m of floor before the bottom step and after the top one.

### Turning stairs
For flights of different lengths, at an angle, or more than two. Examples: `TURNING_STAIR` in `tests/fixtures/testInterior.ts`, and the Chemistry stair in `shared/interiors/stevenson.ts`.

```ts
{ from: "1", to: "2", rect: [150, 190, 10, 70], shape: "turning",
  runs: [
    { start: [[152, 68], [165, 68]], end: [[152, 30], [165, 30]], steps: 14,
      landing: { outline: [[152, 12], [188, 12], [188, 28], [165, 30], [152, 30]], via: [[158, 20], [176, 20]] } },
    { start: [[188, 28], [170, 30]], end: [[190, 69], [174, 70]], steps: 14 },
  ] }
```
- Each run is one flight. It starts half a step before its first riser and ends half a step after its last. Give both edges in the same order (the same side first), so the flight does not cross itself.
- `steps` counts risers. The floor height is shared out by steps, so the landings land where the drawing puts them.
- Every run but the last needs a `landing`: a convex `outline`, and `via`, the points a walker crosses it by.
- `rect` is the hole in the upper floor. Leave the opening out of the upper `slabs` too where it is not a rectangle, with `openAbove` below it and `canopy` over it. Add the rail round the opening with `guards` (`points`, and `y` above that floor).
- Handrails, railings and the closed space under low flights are automatic, as above. With `openSteel`, add the rails round the landings with `guards` and fill the space under the first flight with a solid fixture.
- `cheek` is how far stone steps show above the stringer, in meters. Use the same number as `drop` on the landing guards.

## Elevators
`{ car: "K1", at: [120, 40], faces: "left", floors: ["1", "2"] }`. For Ready floors, [read them off the drawing](ready.md#elevators).
- `at` is the middle of the doors, on a traced wall, in the first listed floor's pixels. `faces` is the side you call it from.
- The doorway is cut for you. The car reaches 1.7 m behind the wall, so trace the shaft walls around it.
- For doors in a diagonal wall add `turn`, in degrees clockwise from `faces`. It must be square to the wall within about 6 degrees.
- One entry per car; a car lists every floor it serves. `width` is optional, in meters.

## Furniture and fixtures
Ready-made tables, seats, desks, beds and shelves go in `furniture`, by name and at any angle: see [furniture.md](furniture.md). The rest of this section is for everything else.

Use floor `fixtures` for rectangular pieces and `prisms` for convex footprints. Rectangle and polygon coordinates are plan pixels. `y` and `h` are meters above the floor and in height, respectively. Give blocking pieces `surface: "solid"` or `solid: true` on prisms. The route checks count both. Mark a prism that people step up onto, such as a lecture hall tier, `tier: true`. A fixture can add `seat: { faces, rise }`, with an optional `table: { ahead, top }`. Check circulation around solid pieces in the focused interior tests.

## Glass, braces and the view out
- A fixture with `surface: "glass"`, or a prism with `glass: true`, is a clear pane that collides. Use it where the framing is drawn by hand.
- `beams` on a floor: `{ from: [x, y, h], to: [x, y, h], size: [width, depth], color }`, for braces and carved lines. They do not collide.
- `tubes` on a floor: `{ from, to, radius, endRadius, color }`, for round ducts, cups and lamp shades. `glow: true` on a tube or a beam makes it shine, for neon. Example: `shared/interiors/cookOut.ts`.
- `panels` on a floor: `{ points: [[x, y, h], ...], color }`, flat convex polygons at any slope, for vaults and arch heads. Seen from both sides, and they stop the camera. Example: `shared/interiors/zepposDining.ts`.
- `backdrop` on the plan is painted scenery outside clear glass: `boxes`, `prisms` and `beams` on the plan's frame, with heights from the ground floor. It is one unlit mesh that goes dark at night. `sun` and `shade` set its painted light. The campus is not loaded indoors, so keep this to flat fronts, ground and a few trees, and put a `sky` box behind them.

## Matching photos
`data/reference/<slug>/interior/photos.json` (gitignored), one entry per photo worth comparing:

```json
[{ "file": "photos/entrance.jpg", "floor": "1", "at": [101, 140], "look": [100, 40], "tilt": 0 }]
```
`at` is where the photographer stood and `look` a point they faced, both in that floor's plan pixels. `rise` offsets the standing height and `tilt` raises the aim, both in meters. `fov` is the vertical field of view in degrees. Use JPG or PNG. Run `interiorShots.ts` with `--shots=photo --empty` for only these views, without people in the way.

## Finishes
Optional `finish: { floor, ceiling, wall, door, stair, rail }` colors as `[r, g, b, 1]`, and `lightColor: [r, g, b]`. `glass: { tint: [r, g, b], alpha }` replaces the default blue pane, for clear modern storefronts. `lightRange` (meters) sets how far the lamps reach, for a building that needs more than the shared value. Sizes shared by all plan interiors are in `CONFIG.planInterior`.

`closedStairs: true` is for a building with walls round every stair. Furniture, trim and door leaves are then drawn only for the player's floor, and only the heaviest floor counts toward the triangle limit. Leave it out where one floor can be seen from another.

On a floor, `finish` and `areas` ask for ready-made surfaces, and `columns` for columns. When to use which, with sizes: [finishes.md](finishes.md). Types: `shared/interiorFinishes.ts`.
- `finish: { floor, ceiling, wall, base, bands }`, every field optional. What is left out looks as it did before.
  - `floor: { kind, color, size }`. Kinds: `carpet`, `carpetTile`, `carpetFleck`, `tile`, `wood`, `concrete`, `terrazzo`, `scallop`. `size` is the side of a `tile` in meters.
  - `ceiling: { kind, height, color, long, lights }`. Kinds: `tile`, `plain`. `height` is meters above the floor. `lights: { kind: "can" | "panel", every: [across, down] }` in meters.
  - `wall: { kind, color, size }`. Kinds: `paint`, `brick`, `block`, `tile`, `subway`.
  - `base: { color, height }` and `bands: [{ color, from, to }]`, in meters above the floor.
- `areas: [{ rect, ...the same fields }]` changes a room or part of one. `false` takes a part away.
- `columns: [{ at, size, round, turn, color, base }]`. `size` is meters, one number or `[across, down]`. They block the way and the checks know them.
- Finishes cover `slabs` and `walkable` prisms, and the walls, not `prisms`, stairs or fixtures.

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
