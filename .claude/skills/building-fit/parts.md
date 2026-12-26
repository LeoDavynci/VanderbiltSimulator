# Building parts guide (for builders)

Read this instead of reading `shared/buildingSpecs.ts`, `src/world/buildingMassing.ts`, `tests/e2e/views.ts`
or `src/core/config.ts` end to end. Those are very large. When you need exact fields, grep for the one type
or function (`grep -n "interface Stair" -A4 shared/buildingSpecs.ts`) and read only that range.
If this guide is wrong or missing something you had to dig for, fix it in your change.

## Wiring a building
`npx tsx tests/e2e/scaffold.ts <slug> "<Name>" [osmId]` writes a new fit from a LiDAR draft, a landmark entry and standard views. Use [preflight](../../building-common/preflight.md) to find existing work.

### Manual registration

1. Put the massing in its own file, `shared/fit<Name>.ts`, exporting one `Massing`.
2. Point the `LANDMARKS` entry in `shared/buildingSpecs.ts` at it (`grep -n '"Kirkland Hall"'`), with `massing: NAME`
   and `needsPhoto: false`. A name with no entry needs one:
   `"Name": { family: "F3", recipe: "slug", levels: 4, confidence: "medium", needsPhoto: false, massing: NAME }`.
3. `npm run build:specs` regenerates the spec JSON.

For an existing reviewed LiDAR fit, follow the OSM id through `shared/reviewedFits.ts` and edit the existing source.

A building removed from the map is listed in `tools/build/demolished.ts`. Leftover ground areas (gravel, dirt)
can be hidden with a box in `CONFIG.ground.cover.removed`.

## Coordinates
- `grid` is the bearing of the u axis in degrees. w is 90 degrees clockwise from u. Meters.
- `shared/coords.ts` `toLocal({ lat, lon })`; `shared/grid.ts` `gridPoint(grid, u, w)` to world, `toGrid(grid, x, z)` back.
- All heights are above the building base, which is flat while the terrain is not: ground on the high side can
  bury a door or the bottom window row.
- `public/world/lidar-massing.json` (keyed by OSM id) is the first draft. Its grid may differ from the one you
  pick by a degree or two, so convert. Lidar heights beat photo estimates.
- `data/reference/<slug>/plan.png` and `heights.png` are drawn in the grid of the views file, so a position read off them goes straight
  into the massing when both use the same `grid`.

## Massing fields
| Field | Use |
|---|---|
| `volumes` | boxes or outlines: `u`, `w`, `eave`, `roof` flat, gable or hip, `ridge`, `ridgeAlong` |
| `stair`, `stairs` | straight flights (faces +u; `axis: "w"`, `flip`, `turn`, `rails`, `brickCheeks`) |
| `spirals` | round or curved stairs |
| `ramps` | sloped slab with `y: [low, high]`; `turn` rotates it about its centre, so chained legs can follow a curve |
| `slabs` | plain boxes: walls, planters, trim, copings. `tone`, `y0`, `cap`, `onGround`, `rise` |
| `pavements`, `walks` | ground polygons and ribbons; `foundation` for raised decks |
| `fences` | picket fence or roof railing along points; `y` for a raised run, `ornament` panels |
| `groundRails` | rails that follow the terrain |
| `doors` | `FittedDoor`: `arch`, `pointed`, `fanlight`, `glazed`, `iron`, `hood`, `storefront` |
| `featureWindows` | windows the wall tile cannot do: `columns`, `mullions` (uneven bars), `arch`, `depth`, `round`, `wheel`. Reuse a type from `shared/windowTypes.ts` first |
| `modeledWindows`, `windowShades`, `windowsLit` | real windows with their own night light instead of painted ones; shades only where people live; `windowsLit` turns every window on at night. See the `new-windows` skill |
| `sails` | tensile shade sails: corner `points` with heights, masts from `foot` |
| `canted` | ribbon windows that lean out at the top: sill middle `u`, `w`, `facing` angle, `lean`, `panes` |
| `sculptures` | lawn sculptures: round `bars` (`az`, `pitch`, `length`; no length runs to the ground) from a joint, wrapped by a moulded `collar` |
| `tubes` | round stacks, exhaust drums, fans, tanks and pipes: `from`, `to` as [u, w, y], `radius`, `endRadius`, `mouth` for a dark open end |
| `beams` | square bars between two points; drawn up close only, no collision |
| `hoods`, `archDoors` | stone arch hoods over recessed panels, arched openings |
| `porticos`, `loggias`, `arcade`, `passages`, `portal`, `arc` | entrances, covered walks, vaults, curved walls |
| `parapetGables`, `dormers`, `curtainGables`, `roofStrips`, `spires`, `finials`, `dome`, `tower` | roof features |
| `boulders`, `tufts`, `umbrellas`, `patioTables`, `plaza`, `groundPaint`, `signs` | site dressing |
| `baseH`, `baseTone`, `bayWidth`, `closedEaves` | building-wide defaults; `baseH: 0` for brick to grade |

`SlabTone` and `RoofTone` are long color lists in `shared/buildingSpecs.ts`; grep the line for the name you want.

The Vanderbilt V is allowed: where the photos show one on a wall, add `veeSign({ u, w, y0, height })` from
`shared/veeMark.ts` to `signs`. For a V on the ground or a roof, take the shape from `VEE_OUTLINE` there.

## Volume extras
`floors` sets the storey count (overrides eave divided by floor height). `bayWidth` sets window spacing.
`facade` gives the volume its own wall kind, `groundFacade` only its lowest storey. `solidWall` draws no windows.
`blankFacade` and `blankGroundFacade` blank walls. `y0` raises a volume (walk-through passage). `turn` rotates it.
`unbrokenBands` keeps stone courses whole across blank walls.
`outline` replaces the box (flat roofs). `parapet`, `coping`, `battlement`, `smoothRoof`, `roofColor`, `gableTone`, `gableTrim` (rake width), `rakeTone`, `eaveOver` (side overhang).

## Which file draws what
- `src/world/buildingMassing.ts`: `addMassing`, volumes, roofs, slabs, window placement.
- `src/world/buildingParts.ts`: boxes, cylinders, domes, parapets, chimneys, clock tower, colonnade.
- `src/world/buildingParts2.ts`: stairs, porch, mansard, towers, portal, arc wall, parapet gable, picket fence.
- `src/world/buildingParts3.ts`: doors, canopies, loading dock, steeple.
- `src/world/buildingEntrances.ts`: door prompts and approaches.
- `src/world/facade.ts`: window and wall tiles (canvas).

## Wall kinds and custom looks
List the existing ones with `grep -o "brick[a-z_]*: {" src/core/config.ts`. Each distinct facade zone in the
photos needs a matching tile, not the nearest existing one. If none fits, add an opt-in wall kind in
`src/world/facade.ts` plus `palette` and `facadeStyles.window` in `src/core/config.ts`. Never change the look of
an existing kind. A new door style is one more opt-in flag on `FittedDoor`, added the way `storefront` was
(spec field, `fittedEntrance`, a branch in `addEntranceDoor` or `addSitedEntranceDoor`, `CONFIG.entrances`).
Redraw patterns yourself; never copy photo pixels.

## Facades
- Lay out openings against the actual wall faces and floor levels. Use repeated sash or mullion profiles where the building repeats them. Author the bay spacing, grouping, shapes, surrounds, and material variation where elevations differ. Replace the underlying stock window tile with plain masonry where an authored feature occupies it.
- Give doors and portal mouths priority over windows and bands. Check the full opening and its surround, including the sill, projecting frame, arch, or hood. When two otherwise viable windows overlap on the same face, keep the larger one and leave the smaller bay as blank masonry. Reject any window whose width or projection crosses a corner, column, or perpendicular return.
- Keep horizontal bands behind windows and doors by interrupting the run at the frame. At a passage mouth stop the exterior band at the jambs, then return it onto the inside walls where the reference shows it. Check exterior corners, courtyard corners, projecting bays, and lower levels at an oblique angle.

## Buildings that share a design
Write one kit file (see `shared/branscombKit.ts`: brick blocks, eave slabs, roof railing, screen wall,
canopy, covered walk) and keep each building's massing short.

## Traps that have cost a round
- A feature window can be dropped at doors, overlaps, wall ends or corners. Check the rejection counts in `npm run windows -- "<Building>"` and inspect the affected glazing.
- `onGround` slabs ignore `y0`; use `rise` to float them.
- Separate walkway or roof runs that overshoot their end points stack into visible double roofs.
- Long rails or fences can cross drives and paths: check against `public/world/paths.json`.
- Entrance rails often duplicate the rails a stair already draws.
- A wall bay that a fitted sash or door covers falls back to the flat foundation colour unless the volume sets `blankFacade`
  (usually the same kind as `facade`): it shows as hard edged olive patches. Stair `bare: true` drops the stepped cheek blocks.

## Views
`tests/e2e/fitViews.ts`: `...fitViews(slug, { grid, u, w, reach, height })` gives nine cameras: four corners (`ne`, `se`, `sw`, `nw`),
four walls straight on (`u1`, `w1`, `u0`, `w0`) and `top`. If a camera change invalidates a pair, recapture that reference with `SHOTS`.
Add eye-level matches with `streetView(slug, 1 to 4, address)`, which reads the camera from
the Street View address, or `photoView(slug, 1 | 2, lat, lon, heading, aimHeight)` for any other photo. Spread them into `VIEWS` (or a
small `tests/e2e/views<Name>.ts` that `views.ts` spreads). `--clean` renders draw full detail at any distance, without fog.
