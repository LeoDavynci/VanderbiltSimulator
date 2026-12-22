---
name: new-windows
description: Give a building the new modeled windows - real 3D windows that reflect, light up one by one at night, and have roller shades where people live. Works from the building's own painted window texture or its fitted windows, reuses a premade window type when one matches, and makes and saves a new type when none does. Use when asked to add, update, convert or refine the windows of a building, to list the premade windows, or to say which buildings are ready. For anything but windows use building-refine, and for a building with no hand fit building-fit.
---

# New windows

Input: a building name. Without one, run the report with no name and offer the buildings it lists as ready.

Rules:
- The premade types are in `shared/windowTypes.ts`. That file is the memory of this skill: always look there first, and save every new type there.
- Keep the building's own window sizes, shapes and rows. The painted texture and the photos in `data/reference/<slug>/` say what they are, the photos win.
- Glass, frames and night light come from the shared window atlas, so every building matches. Never give one building its own glass color.
- **Shades only where people live** (residential colleges, halls and houses): `windowShades: true`. Class, office, dining, medical and shop buildings never get it. Not sure if people live there: ask.

## 1. Read the report
```bash
npm run -s windows -- "<Building>"
```
It changes nothing. It lists the painted window styles, the windows placed by hand, windows built from plain boxes, and the triangles before and after.

- "No hand made model yet": stop, use building-fit.
- Tell the user the triangle numbers before converting. A building with only painted windows gets heavier, about five times up close. That is fine for a few landmarks, not for whole streets: the budget is 2M triangles on screen.

## 2. Match every window to a type
| In the report | Do |
|---|---|
| Painted, `reuse` | Nothing, it is used by itself. Compare it with the photos in step 5 |
| Painted, `NO TYPE YET` | Make one, step 3. Without it the building gets plain sash windows of the wrong size |
| Placed by hand | They convert as they are. Close to a premade type: use `{ ...WINDOW_TYPES.name, u, w, y }` and override only what the photo shows differently |
| `STAYS OLD STYLE, this shape has no model` | Use the nearest type that has a model, or add the shape, step 4 |
| Built from plain boxes | Replace each group of glass, frame and bar slabs with one `featureWindows` entry at the same place and size, and delete the slabs. This also saves triangles |
| Already has the new windows | Refine: fix only what differs from the photos |

## 3. Make a new type
Read the painted style: its size in `CONFIG.facadeStyles.window` and how it is drawn in `src/world/facade.ts` (`grep -n '"<style>"' src/world/facade.ts`). Add an entry to `WINDOW_TYPES`:
- **Key:** the painted style's name, then every building with that texture can reuse it. A window placed by hand gets a short name of its own and needs `width` and `height`.
- `columns`: lights side by side. `mullions`: uneven bars. `transomFraction`: a cross bar, as a share of the height from the bottom, or a list for several bars.
- `glazing`: panes in each light. `sash` 1 x 2, `colonial` 2 x 4, `grid` 3 x 6, `slim` 2 x 6, `pane` plain glass.
- `arch`: height of the curved head. Pointed, or round with `roundHead: true`.
- `trimTone`, `trim`: color and width of the surround. `depth`: how far out it stands, over 0.3 m makes a bay window.
- A comment naming the building it was made for.

Leave out `width` and `height` for a painted style, it then keeps the painted size. Ground floors with their own texture are matched separately.

## 4. When no fields can make the shape
- **Other panes:** one more row in `CONFIG.windowModels.atlas.glazing`, and its name in `WindowGlazing` (`shared/buildingSpecs.ts`).
- **Another outline** (round, wheel, shutters): extend `addModeledWindow` in `src/world/windowModels.ts` behind a new optional field, the way `roundHead` is, and update `canModel`. Existing types must not change. Add the shape to the cases in `tests/unit/window-models.test.ts`.

## 5. Switch it on and compare
1. Take "before" pictures: the building's views from `tests/e2e/views.ts`, or a `--views=file.json` list of one straight view per side, at `hour: 13` and `hour: 21.5`:
   `npx tsx tests/e2e/screenshots.ts <view name> --clean`. They land in `tests/e2e/out/`, copy them aside. A picture with the ground missing was taken too early, take it again by itself.
2. Set `modeledWindows: true` in the building's massing, with `windowShades: true` if people live there, and `windowsLit: true` only if the user wants every window on at night. Then `npm run build:specs`.
3. Take the same pictures again and compare every side with the "before" and the photos:
   - **A row or a window is gone:** a cornice or trim slab covers part of it, or a door or fitted window is beside it. Place it by hand with `featureWindows`.
   - **The glass is behind stone or brick:** raise `depth` to the thickness of what covers it plus 0.12.
   - **Too close or overlapping:** use fewer columns, a smaller `trim`, or the volume's `bayWidth`.
   - Shades show only on a building where people live, and some windows are lit at night.

## 6. Finish
- `npx tsc --noEmit`, `npm test`, `npm run build` and `npm run validate:buildings` must pass. The window test checks every converted building for windows that touch.
- Update `docs/building-status/`: the date, and a push line ending in "not re-scored".
- Show the before and after, day and night, the triangle numbers, the types reused, the types added, and what stayed old. Frame rate is the user's check on the laptop.
- One building per commit, no em dashes. Never push unless the user says so.
