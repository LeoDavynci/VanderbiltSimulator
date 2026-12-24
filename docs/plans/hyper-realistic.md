# Hyper graphics style

Status: built on 2026-12-24. The user approved the plan with two answers: Hyper has no frame rate target, and CC0 scans are fine.

## 0. What was built, and where it differs from the plan below

| Technique | Where it lives |
| --- | --- |
| Noise, normals, roughness, occlusion, light, rim light, light through leaves | `src/world/hyperMaterial.ts`, one shader plugin on every `StandardMaterial` |
| Which scan goes where | `src/world/surfaces.ts` (pure), scans loaded by `src/world/surfaceArrays.ts`, made by `tools/build/scans.ts` |
| Sky with real scattering, and the cube map that lights the scene | `src/world/hyperSky.ts`, `src/systems/hyperLight.ts` |
| Tree and shrub models | `src/world/hyperTrees.ts`, made by `tools/build/treeModels.ts` |
| Sprays of photographed leaves, sun through them, dappled shade | `src/world/hyperLeaves.ts`, made by `tools/build/leafSprays.ts` |
| Realistic people: bodies, faces, hair, clothes and crowds | `src/player/realAvatar.ts`, `src/player/realBody.ts`, `src/systems/realCrowd.ts`, `src/world/personLook.ts`, made by `tools/build/people.ts` |
| Weathered buildings: shuffled bricks, stone blocks, rain streaks, damp wall feet, wavy glass, copper patina | `src/world/hyperMaterial.ts`, numbers in `CONFIG.hyper.walls` |
| Pool, lake, planar mirror, caustics | `src/world/water.ts` |
| Sun shafts, puddle and polished floor reflections | `src/systems/volumetricFog.ts` |
| Soft shadows, and shadows from people, cars and statues | `src/systems/lighting.ts`, `src/systems/shadowRules.ts` |
| Bloom and ACES | `src/systems/postProcess.ts`, in floating point so lamps stay brighter than white |

Differences:
- No `PBRMaterial`. The plugin replaces the lighting inside `StandardMaterial`, so weather, snow, lamps and wind work as before.
- The budgets in section 7 and the cuts in phase 8 do not apply. Hyper draws denser grass and more detailed trees.
- Interiors were included: scanned floors, walls and wood, with floors that reflect the room.
- Picking Hyper in Settings, or leaving it, restarts the page by itself and brings the player back to the same spot. It raises Low quality to Medium.
- Compare styles with `./node_modules/.bin/tsx tests/e2e/styleShots.ts hyper` (or storybook, realistic).

Still open: frame rate on the laptop has not been measured.

The rest of this file is the plan as approved.

## 1. Goal

A third choice under Settings, Graphics, Style: **Storybook, Realistic, Hyper**. Storybook and Realistic keep their current look.
Hyper adds photographed surface textures, true roughness, reflections, softer shadows, and light in the air.

## 2. What the current Realistic screenshots show

Listed worst first. This decides the order of work.

| Seen in the shots | Cause in the code | Fixed in |
| --- | --- | --- |
| Shaded trees go almost black | One flat ambient light, and leaf shade filters tuned for Storybook | Phases 2, 5 |
| Walks, stone and steps are one flat color | Paths get a faint speckle. Roof and site detail are vertex colors with little or no texture | Phase 3 |
| Brick reads as drawn, not photographed | 192 px relief guessed from a painted canvas | Phase 3 |
| Glass and metal reflect a made up sky | No environment map anywhere in the scene | Phase 2 |
| Lake and pool are painted patches (from code, no shot covers them yet) | The lake is a polygon in the `paths` mesh. The pool is a 2.8 cm opaque slab | Phase 6 |

Screen effects alone will not fix this. Lighting and materials come first, effects after.

## 3. The twelve techniques

| # | Technique | How | Where it shows | Phase |
| --- | --- | --- | --- | --- |
| 01 | Procedural noise | Shader noise breaks up texture tiling, places puddles and dirt, drives waves and fog density | Everywhere | 3 |
| 02 | Normal mapping | Photo scanned normals replace the guessed relief | Ground, walls, roofs | 3 |
| 03 | Roughness map | `PBRMaterial` with scanned roughness. Rain lowers it | Ground, walls, roofs, vehicles | 3 |
| 04 | Ambient occlusion | Scanned small scale AO, plus the SSAO2 pass that already exists | Everywhere | 3 |
| 05 | Soft shadows | `CascadedShadowGenerator` with PCSS: sharp at the contact, soft far away. Leaf shaped casters for dappled light | Near the player | 4 |
| 06 | Subsurface scattering | Leaves and grass glow when backlit. Babylon's translucency on the player's skin | Trees, lawn, people | 5 |
| 07 | Planar reflection | `MirrorTexture` at half resolution, one body of water at a time | Village pool, Lake Watauga | 6 |
| 08 | Water caustics | Moving light pattern on the bed, plus light thrown up on nearby walls | Village pool first, then lake shore and bridge | 6 |
| 09 | Fresnel rim light | Glass, water and wet ground get it from PBR. Leaves and people get a small sun colored rim | Backlit edges | 5 |
| 10 | Volumetric fog | Half resolution march through the shadow map: low mist and sun shafts between trees | Dawn, dusk, fog weather | 7 |
| 11 | Emissive bloom | Exists. Give lamps, lit windows, screens and headlights real HDR brightness so only they bloom | Night | 7 |
| 12 | ACES tone mapping | Exists. Retune exposure once PBR lighting is in | Whole image | 2, 7 |

Two additions the list needs:
- **Image based lighting.** Capture the existing sky dome into a small cube map and light the scene with it. Without it,
  roughness and reflections have nothing to reflect.
- **Reflections away from the water.** A planar mirror works for one flat surface at one height, and campus walks slope. Puddles, windows
  and cars use the sky cube map instead. Screen space reflections stay out until Phase 8 shows spare GPU time.

## 4. Constraints found in the code

1. **Texture slots.** WebGL2 only guarantees 16 per shader. A log in `docs/plans/playtester.md` already shows shaders failing for this
   reason. Hyper packs its scans into two texture arrays: one color, one holding normal XY, roughness and AO.
2. **Texture memory.** Realistic is estimated at 496 of 512 MB. Twelve 1024 px surfaces in two uncompressed arrays add about 128 MB.
   Hyper needs its own 768 MB budget.
3. **Triangles.** Sampled views already draw 3.3 to 4.7 million against a 2 million budget. Hyper adds no geometry outside the water.
4. **Materials are shared with other systems.** Weather, snow, lamp pools and wind write to `StandardMaterial` fields or add shader
   code to it. PBR names differ: `CUSTOM_FRAGMENT_UPDATE_ALBEDO` for `..._DIFFUSE`, `surfaceAlbedo` for `baseColor`, `finalColor` for
   `color`, and PBR works in linear color. Each plugin needs a PBR variant.
5. **Merged meshes do not say what they are made of.** Paths, roof detail and site detail carry only vertex colors. Hyper needs one
   surface number per vertex, set where the color is chosen. The building cache key must include it.
6. **Tree shadows come from solid proxies**, so softer filtering alone gives soft blobs, not dappled light.
7. **The lake is not level.** Its terrain spans -8.56 to -7.00 m (median -8.26). The water needs one flat sheet, with the
   ground under it cut below that level using the existing terrain cuts.
8. **The pool has no basin.** The Village pool (14 by 10 m, `shared/villagePool.ts`) is level and swimmable, but there is nothing to see
   under its surface. Hyper needs a tiled floor and walls below it. The swim height in `waterY` must not move.

## 5. Decisions already made

- Reuse `CONFIG.realism` as the base. Hyper overrides only what differs, in `CONFIG.hyper`.
- Replace the unmerged `realistic?: boolean` setting with `style?: "storybook" | "realistic" | "hyper"`. No migration is needed because
  it was never on main. Whoever used this branch picks the style again.
- PBR only for the materials that fill the screen: terrain, four path materials, facades, roofs, roof and site detail, windows, the
  player, the crowd, vehicles, and bronze. Everything else stays `StandardMaterial`. Babylon converts both to linear color before
  tone mapping, so they can share a frame.
- Hyper code and textures load only when Hyper is chosen, by dynamic import. Other styles download nothing extra.
- Hyper is offered on medium and high tiers. Changing to or from it needs a reload.
- Textures: CC0 scans from ambientCG or Poly Haven, stored as WebP, each listed in CREDITS.md. No new dependency.
- Vanderbilt's brick keeps its hue. Scans supply detail and are tinted to the game's existing colors, so buildings stay recognizable.

## 6. Phases

Each phase ends with `npm test`, `npm run build`, the same camera views in all three styles, zero shader errors, and one commit.

### Phase 0: Baseline
- Merge `origin/main` (a trial merge is clean).
- Turn the throwaway screenshot script into `tests/e2e/style-shots.mjs`. Replace the blocked night view. Add the lake, the Village pool, a backlit
  tree at sunset, a face close up, and a wet walk at night.
- User records F3 numbers on the laptop in Realistic. This sets how much GPU time Hyper has.
- Update the "Visual direction" section of `docs/PRD.md`, which currently rules out photoreal detail.

**Gate:** laptop GPU ms known for Realistic at Kirkland, the lake and night.

### Phase 1: One wall and one lawn, end to end
Prove the risky part on two materials before converting the rest.
- Style setting, `?style=` override, menu row, crash reset, and pure rules with tests.
- `src/world/surfaceArray.ts`: load WebP scans into two `RawTexture2DArray`s.
- `src/world/surfacePlugin.ts`: world space sampling, color tint, noise against tiling.
- Convert `terrainMat` and the uniform brick facade. Port snow and lamp pools to PBR.
- Ask for the high performance GPU when Hyper is on. The engine requests "default" today, which can mean the integrated GPU on
  laptops that have two. The setting must be read before the engine is created in `main.ts`.

**Gate:** both surfaces look right in sun, shade, rain, snow and lamp light. Laptop GPU cost of the two materials is known.
**If it fails:** keep `StandardMaterial` and add scanned color, normal and gloss through the plugin. The look loses true roughness, and
the later phases still work.

### Phase 2: Light from the sky
- `ReflectionProbe` of the sky dome only, 128 px, blurred by roughness with Babylon's `HDRFiltering`. Refresh when the sun or weather
  has moved visibly, never every frame.
- Lower the flat ambient light by what the cube map now supplies. Balance PBR against the remaining `StandardMaterial`s.
- Feed the cube map to `architecturalGlass` and window glass.
- Retune ACES exposure for day, dusk and night.

**Gate:** shaded leaves and walls keep visible color. No jump in brightness as the hour changes.

### Phase 3: Real surfaces everywhere
Twelve scans: red brick, limestone, rough stone, slate, copper, concrete, asphalt, brick pavers, pebble aggregate, grass, soil, bark.
- Pure `surfaceOf()` maps path kinds, wall names and roof types to a scan. Unmatched surfaces get fine plaster grain and keep
  their color.
- Add the per vertex surface number and bump the building cache version.
- Painted facades get a mask from the same layout code that draws their window glow, so brick grain never lands on glass or trim.
- Rain lowers roughness, darkens porous surfaces, and fills noise shaped puddles on flat ground.
- Fade to one cheap sample past about 60 m.

**Gate:** brick courses and slabs match real world size. No visible tiling from the aerial view. Texture estimate under 768 MB.

### Phase 4: Shadows
- PCSS on the near cascades, wider filtering on the far ones.
- Leaf mask on near tree casters for dappled light. Add nearby people as casters with a strict cap.

**Gate:** no shimmer while walking, no floating shadows, under 500 draw calls away from water.

### Phase 5: Leaves, grass and people
- Light through leaves and blades in `WindPlugin` and the grass material, strongest when looking toward the sun.
- Scanned leaf shapes in the existing leaf atlas, same layout. New shade and sun filters for Hyper only.
- Translucent skin on the player. A cheap warm edge for the crowd.
- Rim light tied to sun direction and shadow, so nobody glows in the dark.

**Gate:** a backlit tree glows and a front lit tree looks unchanged.

### Phase 6: Water
Pool first: it is small, level, clear, and players swim in it. Then the same shader goes to the lake.
- Water shader: two scrolling wave normals, depth color, edge fade, rain ripples.
- Village pool: clear surface over a new tiled basin, with caustics on the floor and walls by day. The swim wake stays visible.
- Lake Watauga: move the lake out of the `paths` mesh into its own flat sheet with a sloped bed below it. Caustics only in the
  shallows and under the bridge, since the real lake is murky.
- `MirrorTexture` at half resolution with a short render list: sky, near buildings, trees, bridge, pavilion. Only the nearest
  water on screen gets it, within range. Small ponds and the Adelicia pool use the sky cube map.

**Gate:** swimming works as before, under 650 draw calls at the water, and zero mirror cost elsewhere.

### Phase 7: Air and glow
- `src/systems/volumetricFog.ts`: half resolution, about 16 steps, reads depth and the shadow cascades, then blurs. Strong at dawn, dusk
  and in fog weather, close to nothing at noon.
- Real HDR levels for bulbs, windows, screens and headlights. Raise the bloom threshold so sunlit limestone does not glow.
- Final exposure and contrast pass over every view.

**Gate:** shafts line up with real gaps in the trees. No banding or halos around the player.

### Phase 8: Performance and report
- User runs the same F3 route in all three styles.
- Over budget, cut in this order: fog steps, PCSS to PCF, mirror resolution, shadow map size, SSAO samples.
- With at least 3 ms spare, trial screen space reflections on wet walks. Otherwise leave them out.
- Before and after report, and a leak check across repeated reloads.

## 7. Budgets for Hyper

| Item | Project rule | Realistic (sampled) | Hyper limit |
| --- | --- | --- | --- |
| Frame rate | 60, floor 30 | Not measured on the laptop | 60 wanted, 30 floor |
| Draw calls | 500 | 454 | 500, or 650 at the water |
| Triangles | 2M | 3.3M to 4.7M | No more than Realistic, except the water mirror |
| Texture memory (F3 estimate) | 512 MB | 496 MB | 768 MB |
| Extra download | 40 MB in total | 0 | 15 MB, Hyper players only |

## 8. What Hyper will not do

- Buildings, trees and people keep their current shapes. Hyper people will be well lit game characters, not lifelike humans.
- No ray tracing, no WebGPU port, no new character models, no denser foliage.
- Interiors get the new materials where they share them, with no separate lighting work.

## 9. Open questions (both answered, see section 0)

1. Is a 30 fps floor acceptable in Hyper, with Realistic staying the 60 fps style? This plan assumes yes.
2. CC0 scans now, or the user's own campus photos? This plan assumes CC0 now. Photos can replace a layer later without code changes.
