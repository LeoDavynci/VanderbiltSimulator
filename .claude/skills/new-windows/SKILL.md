---
name: new-windows
description: Give a building the new modeled windows - real 3D windows that reflect, light up one by one at night, and have roller shades where people live. Works from the building's own painted window texture or its fitted windows, reuses a premade window type when one matches, and makes and saves a new type when none does. Use when asked to add, update, convert or refine the windows of a building, to list the premade windows, or to say which buildings are ready. For anything but windows use building-refine, and for a building with no hand fit building-fit.
---

# New windows

For a list of candidates and types, run `npm run windows` without an argument. The ready list shows authored and reviewed LiDAR fits that are eligible for conversion. For conversion, resolve a specific building in preflight.

Rules:
- The premade types are in `shared/windowTypes.ts`. That file is the memory of this skill: always look there first, and save every new type there.
- Keep the building's own window sizes, shapes and rows. The painted texture and the photos in `data/reference/<slug>/` say what they are, the photos win.
- Glass, frames and night light come from the shared window atlas, so every building matches. Never give one building its own glass color.
- **Shades only where people live** (residential colleges, halls and houses): `windowShades: true`. Class, office, dining, medical and shop buildings never get it. If occupancy is uncertain, confirm it before enabling shades. During unattended work, preserve the existing setting and record the ambiguity.
- Follow the shared [reference guide](../../building-common/references.md) for local photos and any missing views.

Use the shared [preflight](../../building-common/preflight.md), [validation](../../building-common/validation.md), and [reporting](../../building-common/reporting.md) guides.

## 1. Read the report
```bash
npm run -s windows -- "<building name or OSM id>" --json
```
Use the OSM id when names are ambiguous. Run `npm run windows:catalog` when a day/night sheet would help compare types. It writes `tests/e2e/out/window-catalog.png`.

The read-only JSON report uses generated specs. It lists `painted` styles and types, `placed` feature windows and matches, counts for slab glazing, canted windows and tower-light volumes, and `warnings`. Check `exterior.modeledWindows` in the building preflight output.

- Use `building-fit` if the building needs an exterior fit first.
- Save the [actual geometry snapshot](../../building-common/window-costs.md) and the baseline report before editing. `cost.before` and `cost.after` generate the same spec with modeled windows forced off and on, respectively. Check the near and far triangle and mesh counts, window triangles and rejection warnings. After regenerating specs, compare the saved and new metrics for the states the building actually uses. The scene budget is 2M triangles on screen.

## 2. Classify each facade zone and match its windows

Record the side, floor or bay, count, current source (painted, fitted, box-built or already modeled), target type, reference, and any unsupported openings. Keep doors and storefront glazing distinct from repeated facade windows.
| In the report | Do |
|---|---|
| `painted` with `type` | The type is reused automatically when enabled. Verify against the photos |
| `painted` without `type` | Add the missing type in step 3. The renderer uses the `punched` fallback until then |
| `placed` with `supported: true` | Converts using its current fields. Use `matches` to find reuse candidates and preserve position, size and orientation |
| `placed` with `supported: false` | Uses legacy geometry. Preserve it unless an equivalent modeled type exists or step 4 is in scope |
| `slabGlazing` | Inspect the flagged geometry in the source. Replace only confirmed window assemblies with matching `featureWindows` |
| `canted` or `towerLightVolumes` | Inspect these separately. They have dedicated geometry |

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

Follow the [rendering guide](../../building-common/rendering.md). Use a targeted daylight view while tuning, then compare matched day and night views of all affected sides. Include a close view where profile, depth or overlaps are ambiguous.
1. Save the baseline with `npm run fit:render -- <slug> before [u0 w1 ...] --windows`. The four straight facades are the default. Use `--views=file.json` if custom cameras are needed.
2. Set `modeledWindows: true` in the building's massing, with `windowShades: true` where people live and `windowsLit: true` only if the user wants every window lit at night. Rebuild the generated specs.
3. Repeat with `after` using the same cameras and options. Compare the sheets with the baseline and the relevant photos. Compare the [geometry snapshot](../../building-common/window-costs.md) and review geometry outside the edit area, missing openings and rejections.
   - **A row or a window is gone:** a cornice or trim slab covers part of it, or a door or fitted window is beside it. Place it by hand with `featureWindows`.
   - **The glass is behind stone or brick:** raise `depth` to the thickness of what covers it plus 0.12.
   - **Too close or overlapping:** use fewer columns, a smaller `trim`, or the volume's `bayWidth`.
   - Check the selected shade setting and night lighting in the rendered views.

## 6. Finish
- Use `npx vitest run tests/unit/window-models.test.ts` for focused model checks. Update building status with a push line ending in `not re-scored`, then run shared final validation.
- Show day and night comparisons, the measured triangle and mesh counts, reused and new types, and any openings still using legacy geometry. Frame rate is the user's check on the laptop.
- One building per commit, no em dashes. Never push unless the user says so.
