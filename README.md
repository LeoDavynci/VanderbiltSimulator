<div align="center">

<img src="public/favicon.png" alt="Vanderbilt Simulator logo" width="112" />

# Vanderbilt Simulator

**An open-world sandbox on a 1:1 scale of Vanderbilt University campus, built to run on browser and mobile**

Walk, sprint, drive, swing from buildings, feed squirrels, play pickup sports, and explore walkable interiors across Nashville's campus with friends.

[Play](https://vanderbiltsimulator.vercel.app/) · [Building Map](https://vanderbiltsimulator.vercel.app/buildings/) · [Contribute](https://vanderbiltsimulator.vercel.app/contribute/) · [Credits](CREDITS.md)

<img src="public/og.jpg" alt="Aerial view of Zeppos Tower and surrounding Vanderbilt campus in Vanderbilt Simulator" width="100%" />

</div>

---

> Unofficial fan project. Not affiliated with Vanderbilt University. Comedic tone, no weapons or injuries.

## Campus at a Glance

Every number below comes straight from the checked-in world data and test suite in this repository.

| Metric | Count |
| --- | --- |
| Mapped building footprints (`public/world/buildings.json`) | **1,277** (320 named) |
| Automated LiDAR roof fits (`docs/lidar-massing-report.md`) | **1,074** fitted, **781** passing trust gates |
| Hand-fitted reports & status entries (`docs/fit-reports/`, `docs/building-status/`) | **82** reports / **92** status files |
| Baked terrain chunks (`public/world/terrain.json`) | **286** (packed into one gzipped `terrain.bin`) |
| Placed trees (`public/world/trees.json`) | **19,833** |
| Mapped roads and walkways (`public/world/paths.json`) | **3,020** |
| Unit test files (`tests/unit/`) | **290** |

<table>
  <tr>
    <td width="50%"><img src="public/title/tour.jpg" alt="Kirkland Hall at golden hour surrounded by campus trees" /><br /><sub>Golden-hour view of Kirkland Hall (rendered offline at full detail for the title tour)</sub></td>
    <td width="50%"><img src="docs/images/medical-plaza-after.png" alt="Vanderbilt Medical Center plaza with glass facade and brick walkway" /><br /><sub>Medical Center plaza reconstruction with glazed curtain walls and sloped paving</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="public/news/swing.jpg" alt="Player web-swinging across brick campus buildings" /><br /><sub>Web-swinging traversal anchored to campus geometry</sub></td>
    <td width="50%"><img src="public/news/alumni.jpg" alt="Local Java cafe interior inside Alumni Hall" /><br /><sub>Local Java cafe inside the walkable Alumni Hall interior</sub></td>
  </tr>
</table>

---

## How the Simulation Is Built

The world is built without downloading massive static 3D model packs or shipping third-party textures. Almost every building, tree, window, interior, road, and prop is **generated procedurally in TypeScript** from public geospatial data, USGS LiDAR elevation scans, floor plans, and photo-fit specifications.

The architecture splits cleanly into three pipelines: **offline world generation**, **runtime streaming and rendering**, and **shared simulation / multiplayer sync**.

### A. Offline World & Asset Pipeline

```mermaid
flowchart TD
  subgraph Sources["1. Source Data"]
    OSM["OpenStreetMap Overpass<br/>footprints, roads, paths"]
    LIDAR["USGS 3DEP 2022 LiDAR<br/>TN_DavidsonCounty_D22 LAZ"]
    REFS["Floor Plans and Photos<br/>local gitignored data/reference"]
  end

  subgraph Geo["2. Geospatial Processing (Python / PDAL / GDAL)"]
    PY_L["tools/python/lidar.py<br/>DTM, DSM, and canopy rasters"]
    PY_R["tools/python/roofs.py<br/>0.5 m class-6 roof grids"]
    PY_T["tools/python/terrain.py<br/>286 chunk height grids"]
    BUILD_OSM["tools/build/buildings.ts<br/>paths.ts, trees.ts"]
  end

  subgraph Fit["3. Massing & Interior Authoring"]
    AUTO["Automated LiDAR Fitter<br/>shared/lidarMassing.ts"]
    GATE{"Trust Gates<br/>cov >= 0.80, RMSE <= 1.5 m"}
    HAND["Hand Photo-Fit Loop<br/>building-fit + rubric review"]
    INT["Floor-Plan Interiors<br/>shared plans + NullEngine tests"]
  end

  subgraph Snap["4. Checked-In Runtime Snapshot (public/world/)"]
    BJSON["buildings.json<br/>1,277 footprints"]
    SJSON["building-specs.json<br/>merged hand + LiDAR specs"]
    PJSON["paths.json + trees.json<br/>3,020 paths, 19,833 trees"]
    TJSON["terrain.json + 286<br/>chunk_*.terrain.bin files"]
  end

  OSM --> BUILD_OSM --> BJSON
  BUILD_OSM --> PJSON
  LIDAR --> PY_L --> PY_R --> AUTO
  PY_L --> PY_T --> TJSON
  AUTO --> GATE
  GATE -- "781 trusted" --> SJSON
  GATE -- "fallback / manual" --> HAND
  REFS --> HAND --> SJSON
  REFS --> INT --> SJSON
```

### B. Runtime Loading, Streaming & Rendering

```mermaid
flowchart TD
  subgraph Boot["1. Startup and Tier Selection"]
    TOUR["Offline Title Video<br/>public/title/tour.mp4"]
    PACK["Single Gzipped Fetch<br/>vite.config.ts -> terrain.bin"]
    GUARD["OOM Crash Guard<br/>src/core/crashGuard.ts"]
    TIER["Quality Tier Resolver<br/>mobile / low / medium / high"]
  end

  subgraph Stream["2. Streaming and Off-Thread Geometry"]
    CS["ChunkManager (128 m grid)<br/>loadRadius / unloadRadius hysteresis"]
    WW["Building Web Workers<br/>recycle every 2 chunks on mobile"]
    MEM["Memory Reclamation<br/>uploadOnce + dropCpuCopy + packed buffers"]
  end

  subgraph Render["3. Frame Render Path (Babylon.js 9)"]
    INST["InstanceSet Thin Instances<br/>view-cone + fog-end culling"]
    LOD["Shared-Shape Crowd LOD<br/>src/player/bodyLod.ts"]
    SHAD["Shadow Cache (Desktop)<br/>REFRESHRATE_RENDER_ONCE + proxies"]
    LAMP["LampPoolPlugin Ground Shader<br/>contact shadows + night pools"]
    OUT["WebGL Canvas<br/>30 fps cap / 15 fps idle on mobile"]
  end

  TOUR --> TIER
  GUARD --> TIER
  PACK --> CS
  TIER --> CS
  TIER --> WW
  CS --> WW --> MEM
  MEM --> INST
  MEM --> LOD
  MEM --> SHAD
  MEM --> LAMP
  INST --> OUT
  LOD --> OUT
  SHAD --> OUT
  LAMP --> OUT
```

### C. Shared Simulation & Multiplayer Sync

```mermaid
flowchart LR
  subgraph Pure["Engine-Free Core (Node + Browser)"]
    SIM["src/sim/ and shared/<br/>traffic, physics, coords, schedules"]
  end

  subgraph Client["Browser Client"]
    GAME["src/core/game.ts<br/>ordered Systems + event bus"]
    PDF["Client-Side pdf.js<br/>optional schedule import"]
  end

  subgraph Backend["Cloud Services"]
    DO["Cloudflare Durable Object<br/>server/src/worker.ts (10 Hz)"]
    SB["Supabase<br/>optional auth, saves, 30-day chat"]
  end

  SIM --> GAME
  SIM --> DO
  PDF --> GAME
  GAME <--> DO
  GAME <--> SB
  DO --> SB
```

---

## Methods & Techniques

### 1. Geospatial Data & USGS LiDAR Pipeline

The foundation combines two open geospatial datasets:

- **OpenStreetMap Overpass snapshot** (`data/osm/campus.json`) supplies building footprints, roads, sidewalks, courtyards, and naming metadata.
- **USGS 3DEP 2022 LiDAR** (`TN_DavidsonCounty_D22`, processed in `tools/python/lidar.py`, `roofs.py`, and `terrain.py` with `pdal`, `gdalwarp`, `numpy`, `rasterio`, `pyproj`, and `scipy`) generates:
  - A bare-earth digital terrain model (`dtm.tif`) baked into **286** height chunks (`public/world/terrain.json`).
  - Vegetation and canopy height surfaces for **19,833** trees.
  - Class-6 building roof rasters at 0.5 m resolution cut per OSM footprint into `data/lidar/out/building-chm.json`.

All checked-in intermediates are listed in [`docs/campus-data.md`](docs/campus-data.md), so fresh clones can build and run the full campus without installing geospatial tools or downloading raw LAZ point clouds.

### 2. Automated LiDAR Roof Massing

For buildings without a hand-authored architectural fit, [`shared/lidarMassing.ts`](shared/lidarMassing.ts) automatically reconstructs 3D massing straight from the roof-height grid:

1. Rotates a local `(u, w)` coordinate frame to align with the building's dominant OSM footprint edges.
2. Segments roof elevation regions and greedily packs rectangular volumes.
3. Classifies each volume as flat, gable, or hipped by analyzing height profiles.
4. Grades each fit automatically before trusting it (`coverage >= 0.80`, `RMSE <= 1.5 m`, `overshoot <= 0.15`, `footprint cover >= 0.75`).

Across the campus, **1,074 of 1,117** checked footprints were fitted, with **781** trusted automatically (427 under 0.5 m height RMSE and 506 between 0.5 m and 1.0 m). Full metrics are generated into [`docs/lidar-massing-report.md`](docs/lidar-massing-report.md).

Automated LiDAR handles the city background and secondary buildings, while campus icons, **residential colleges**, and **walkable interiors** get custom hand-fitted geometry, masonry, glazing, courtyards, and rooms. The live map of **196** tracked places (**182** finished) is at [vanderbiltsimulator.vercel.app/buildings/](https://vanderbiltsimulator.vercel.app/buildings/).

<table>
  <tr>
    <td width="50%"><img src="public/og.jpg" alt="Zeppos College and West End Tower overlooking campus" /><br /><sub><strong>Zeppos College</strong> (90.8/100) · West End Tower, belfry, and courtyard wings</sub></td>
    <td width="50%"><img src="public/news/roth.jpg" alt="Rothschild College great hall dining interior with arched windows and chandeliers" /><br /><sub><strong>Rothschild College</strong> (87.3/100) · Walkable dining hall interior, arched windows, and chandeliers</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="public/news/alumni.jpg" alt="Local Java cafe counter inside Alumni Hall" /><br /><sub><strong>Alumni Hall &amp; Local Java</strong> (91.6/100) · Walkable basement to level 4 interior and cafe</sub></td>
    <td width="50%"><img src="docs/images/kissam-interior-preview.jpg" alt="Kissam Center dining hall, market, stairs, and classrooms" /><br /><sub><strong>Warren, Moore &amp; Kissam Center</strong> (90.3/100) · Courtyards, covered walk, dining, and classrooms</sub></td>
  </tr>
</table>

| Highlighted Building | Rubric Score | Notable Work |
| --- | --- | --- |
| Blair School of Music | **94.7/100** | Custom facade massing and courtyard layout |
| Central Library | **93/100** | Hand-fitted library shell, plaza, and entrance approach |
| Featheringill / Jacobs Hall | **93/100** | Tower, recessed cafe, transverse roof, and patios |
| Alumni Hall | **91.6/100** | Terraces, stairs, Local Java cafe, and walkable B to L4 interior |
| Branscomb Quad Market | **91.4/100** | Pre-demolition LiDAR + plan reconstruction |
| Zeppos College | **90.8/100** | Six-sheet plan registration, courts, pavilion, and West End Tower |
| Warren, Moore &amp; Kissam Center | **90.3/100** | Connected complex, courts, Delbruck walk, and walkable Kissam L1-L2 |
| Hank Ingram House &amp; Commons Center | **89.5 / 89.3/100** | Ten residence fits, graded quad, terrace, ramps, and statue |
| Stevenson Center &amp; Math | **89/100** | Rebuilt multi-building science complex |
| Carmichael College | **88.5/100** | Custom courtyard residential college fit |
| Rothschild College | **87.3/100** | Collegiate brick/slate exterior and walkable dining hall interior |
| Kirkland Hall | **86/100** | Cross-plan landmark, crenellated tower, and walkable interior |
| Rand Hall | **85.8/100** | Terrace, stairs, and facade refinements |
| E. Bronson Ingram College | **83.5/100** | Four-court plan, octagonal belfry, vaulted passage, and interior |

### 3. Photo-Fit Reconstruction & Rubric Validation Loop

Automated LiDAR captures massing and roof envelopes, but misses doors, stairs, patios, arches, trim, and window rhythms. Key buildings go through a structured **photo-fit workflow** documented in [`docs/photo-fit.md`](docs/photo-fit.md) and automated via the `.claude/skills/building-fit` and `building-refine` skills:

1. **Collect references** locally into gitignored `data/reference/<building>/` (aerial obliques, street views, published floor plans; reference photos are never shipped or used as textures).
2. **Author parametric massing** in `shared/` using a building-local `(u, w)` grid with exact box heights, roof styles, colonnades, stairs, ramps, and courtyards.
3. **Render fixed camera views** headlessly using Playwright Chromium (`tests/e2e/screenshots.ts`) matched to the exact real-world latitude, longitude, and heading of each reference photo.
4. **Independent rubric scoring**: a separate reviewer scores the renders against real photos (target 90/100), flagging mismatches in silhouette, elevation, entrances, materials, and walkability.
5. **Refine and lock**: fixes are applied, re-rendered, and checked with automated geometry tests (`npm run validate:buildings`) and recorded in `docs/fit-reports/` and `docs/building-status/`.

<img src="docs/images/ingram-commons-before-after.jpg" alt="Before and after comparisons of The Ingram Commons quads, statue terrace, ramps, Commons Center, and Gillette Hall" width="100%" />

<sub>The Ingram Commons before and after the photo-fit pass: graded quad terraces, custom seated bronze statue, accessible ramp and stair geometry, Commons Center plaza, and Gillette Hall entrance steps.</sub>

<img src="docs/images/academic-entrances.jpg" alt="Academic building entrances showing gothic arched windows and recessed modern glass entryways" width="100%" />

<sub>Before and after facade and entrance refinement passes adding recessed glazing, door thresholds, stone trim, and matched window rhythms.</sub>

### 4. Floor-Plan-to-3D Walkable Interiors

Major buildings contain multi-floor walkable interiors traced from floor plans (including **Alumni Hall** basement to level 4, **Kirkland Hall**, **Kissam Center** levels 1 and 2, **E. Bronson Ingram College**, **Rothschild College**, **Warren & Moore**, and **Mayfield Place** lodges):

- Room walls, voids, stairs, elevators, cafés, seating, bookshelves, and signage are generated procedurally in `src/world/*Interior.ts` from pure data plans in `shared/`.
- Exterior doors connect smoothly to interior scenes, and elevators move players between levels.
- Every stair, ramp, doorway, and room path is verified by headless **Babylon.js `NullEngine`** unit tests that actually walk the real player controller up and down stairs and through every room (for example `tests/unit/kissam-interior.test.ts` and `tests/unit/interior-plans.test.ts`).

<img src="docs/images/kissam-interior-preview.jpg" alt="Collage of Kissam Center interior rooms including dining hall, market, stairs, classrooms, lounge, and fireplace" width="100%" />

<sub>Kissam Center interior rooms generated procedurally from traced floor plans: dining hall, Kitchen & Market shelves, main stair, classrooms, upper lounge, and fireplace.</sub>

### 5. Campus Extensions & Cartography

Beyond the main academic core, neighboring landmarks and parks are reconstructed from mapped paths, historical imagery, and architectural plans. Below is the rebuilt **Centennial Park** (including the Parthenon, Lake Watauga bridge, Event Pavilion, monuments, gardens, and benches) alongside its generated status map:

<table>
  <tr>
    <td width="52%"><img src="docs/images/centennial-park-after.jpg" alt="Collage of Centennial Park monuments, Parthenon, gardens, benches, and pavilion" /></td>
    <td width="48%"><img src="docs/images/centennial-park-map.png" alt="Cartographic map of Centennial Park showing rebuilt buildings, monuments, gardens, and walkways" /></td>
  </tr>
</table>

### 6. Rendering, Memory & Browser Optimization

Running a 1:1 campus with nearly 20,000 trees and over 1,200 buildings in a browser requires controlling draw calls, GPU bandwidth, JS garbage collection, and shader cost together:

- **Single-request gzipped terrain pack ([`vite.config.ts`](vite.config.ts))**: during dev and build, Vite concatenates all **286** `.terrain.bin` grids into one gzipped `/world/terrain.bin`, cutting startup terrain loading from hundreds of HTTP requests to one.
- **Chebyshev chunk streaming with hysteresis ([`src/world/chunkStreamer.ts`](src/world/chunkStreamer.ts))**: the world is split into a square **128 m** grid (`loadRadius: 3`, `unloadRadius: 4` on desktop). The one-chunk hysteresis gap stops thrashing at chunk borders, loads are sorted nearest-first and capped at `maxLoadsPerFrame: 2`, and main-thread work stays inside `opBudgetMs: 4 ms` per frame during play (`loadingBudgetMs: 40 ms` while loading).
- **Packed vertex attributes ([`src/world/packedMesh.ts`](src/world/packedMesh.ts))**: baked meshes store normals as normalized `Int8Array` (3 bytes, stride 4) and vertex colors as normalized `Uint8Array` (4 bytes) instead of 32-bit floats. On a raycast, `hitNormal()` computes the triangle plane normal directly so Babylon does not unpack the entire mesh's normal buffer just to read one hit.
- **Static shadow-map caching + proxy casters ([`src/systems/lighting.ts`](src/systems/lighting.ts), [`src/systems/shadowRules.ts`](src/systems/shadowRules.ts))**: the sun shadow map uses `REFRESHRATE_RENDER_ONCE` and only re-renders when the camera moves `> 10 m`, the sun steps `> 0.5°`, or a chunk changes (throttled by `minRefreshSec: 0.25 s`, `settleSec: 0.75 s`, `cacheSec: 5 s`). Only simplified static proxies (`buildingShadow_*`, `treeShadow_*`) cast shadows; roofs, decorative trim, and distant props stay out of the shadow pass. Grounded player contact shadows and night lamp pools are injected into the ground shader via `LampPoolPlugin` ([`src/world/lampPoolMap.ts`](src/world/lampPoolMap.ts)).
- **Spatially indexed thin-instance culling ([`src/props/instanceSet.ts`](src/props/instanceSet.ts))**: trees, lamps, benches, fairy lights, shrubs, and repeated props live in `InstanceSet` hosts frozen at the origin (`freezeWorldMatrix()`). A few times a second, `refill()` re-buckets visible instances by camera position and forward cone, pushes only the live slice via `thinInstancePartialBufferUpdate`, and hides empty hosts (`isVisible = false`) so Babylon does not render an uninstanced fallback mesh.
- **Shared-shape crowd LOD ([`src/player/bodyLod.ts`](src/player/bodyLod.ts))**: distant crowd characters (LOD 1 and 2) are assembled from a tiny shared pool of tapered tubes (`lod.tube` 6-sided, `lod.tube4` 4-sided), unit boxes, and simplified heads/torsos scaled per bone, cutting both draw calls and triangle counts.
- **Explicit GPU/CPU memory freeing ([`src/core/gpuMemory.ts`](src/core/gpuMemory.ts))**:
  - `uploadOnce(tex)` uploads procedural `DynamicTexture` canvases once and immediately zeroes `canvas.width = canvas.height = 0` so browsers do not retain a second CPU-side copy (Safari holds backing store memory until dimensions hit zero).
  - Static chunk meshes call `freezeWorldMatrix()` to skip per-frame transform matrix updates.
- **Modeled 3D windows & procedural materials ([`src/world/windowModels.ts`](src/world/windowModels.ts), [`src/world/skyDome.ts`](src/world/skyDome.ts), [`src/world/grass.ts`](src/world/grass.ts))**: brick, glazing, sky dome, clouds, and grass tufts are synthesized procedurally without large photographic texture packs, and the title screen plays a pre-rendered golden-hour tour (`tools/title-video/record.mjs`) so the menu appears instantly while world data preloads.

### 7. Mobile Optimization & Reliability

Mobile browsers face tighter VRAM/RAM ceilings, aggressive tab killing, thermal throttling, and slower JS garbage collectors. Touch devices automatically resolve to the `mobile` tier ([`src/systems/quality.ts`](src/systems/quality.ts), [`src/systems/qualityMath.ts`](src/systems/qualityMath.ts)); desktop hardware is bucketed via `hardwareConcurrency` and `deviceMemory` (`?q=<tier>` overrides both).

| Setting (`src/core/config.ts`) | `mobile` | `low` | `medium` | `high` |
| --- | --- | --- | --- | --- |
| Render distance (chunk radius) | **1** (3x3 = max 9 chunks) | 3 (7x7 = 49) | 3 | 3 |
| Hardware scaling level | **1.5x** (`pixelated`) | 1.5x | 1.15x | 1.0x |
| Shadow pass / dynamic lamp lights | **Off / Off** | On (0.5x) / On | On (1x) / On | On (1x) / On |
| Post-processing / glass | **Off / Simple** | Off / Simple | On / Full | On / Full |
| Clouds / foliage | **Flat / Simple** | Full / Full | Full / Full | Full / Full |
| Procedural texture scale | **0.5x** (25% pixels) | 0.5x | 1.0x | 1.0x |
| Drop CPU mesh copy (`gpuOnly`) | **Yes** | No | No | No |
| Anisotropy / lamp pool texture | **2x / 512 px** | 4x / 1024 px | 8x / 2048 px | 8x / 2048 px |
| Crowd / traffic / weather multipliers | **0.4x / 0.3x / 0.4x** | 0.5x / 0.75x / 0.65x | 0.8x / 1x / 1x | 1x / 1x / 1x |
| Chunks per worker before recycle | **2** | 8 | Unlimited | Unlimited |
| Building cache size (`buildingCache`) | **2** | 8 | 8 | 8 |

Additional mobile-specific techniques:

- **Pixel-crisp downscaling**: at `scaling > 1`, `Quality.apply()` sets `canvas.style.imageRendering = "pixelated"` ([`src/systems/quality.ts`](src/systems/quality.ts)) to avoid soft bilinear blur while cutting fragment shader work by more than half (at `1.5x`, only ~44% as many pixels are shaded).
- **Adaptive frame pacing (`CONFIG.frame`)**: phones default to a **30 fps** active cap (`mobileCapFps: 30`) and drop to **15 fps** after `4 s` of inactivity (`mobileIdleFps: 15`, vs. `5 fps` idle on desktop) to reduce heat and battery drain.
- **No shadow pass, grounded feel**: `shadows: false` skips allocating the shadow map `RenderTargetTexture` and skips registering every chunk mesh as a caster or receiver. `brightness: 1.2` compensates for the missing directional shadow contrast, while `LampPoolPlugin` keeps soft contact shadows under the player.
- **GPU-only visual meshes**: when `gpuOnly: true`, `dropCpuCopy(mesh)` calls `mesh.geometry?.clearCachedData()` on non-colliding, non-pickable meshes (buildings, paths, bridges, statues) so vertex buffers live solely in GPU memory.
- **Aggressive `lite` culling (`CONFIG.lite`)**:
  - Tree LODs jump straight to simplified distances (`treeFar: [45, 140, 300] m`) and buildings halve their LOD distance (`buildingLod: 0.5`).
  - `InstanceSet` tightens the forward view cone (`cosHalf: 0.3`, all-around `nearRadius: 30 m`), scales prop draw distances to `0.45x`, and clamps everything at `scene.fogEnd`.
  - Reduces high-count decorative props (1 bike rack ride in `5`, 1 fairy-light bulb in `8` at `2x` size).
  - Skips brick normal/bump maps on walls where standard derivatives or memory overhead hurt fill rate ([`src/world/facade.ts`](src/world/facade.ts)).
- **Web Worker recycling for GC spikes ([`src/world/buildingWorkerClient.ts`](src/world/buildingWorkerClient.ts))**: building procedural geometry generates large transient JS allocations that mobile browsers reclaim slowly. Mobile runs **1 worker** (`Math.min(2, cores - 2)` on desktop), **recycles it after every 2 chunks** (`chunksPerWorker: 2`) to return memory to the OS immediately, terminates idle workers after **1 second** (`lite.workerIdleMs: 1000`, vs. `8000 ms` on desktop), and falls back to main-thread generation after one restart if iOS/Android silently freezes or kills the worker.
- **OOM crash recovery ([`src/core/crashGuard.ts`](src/core/crashGuard.ts))**: sets a `vandy-running` marker in `localStorage` while visible and clears it on `visibilitychange` (hidden) and `pagehide`. If the marker is still present on the next visit, the mobile browser killed the tab (typically an OOM kill), and `resetGraphics()` automatically clears custom overrides back to safe automatic defaults so the player is not trapped in a crash loop.
- **Sleep-safe watchdogs & WebGL context-loss guard ([`src/core/watchdog.ts`](src/core/watchdog.ts), [`src/core/game.ts`](src/core/game.ts))**: worker timeouts count `setInterval` ticks instead of wall-clock time so backgrounding a phone for 10 seconds wakes with one tick elapsed rather than falsely killing workers. On repeated WebGL context loss within `60 s` (`contextLoss.retryAfterMs: 60000`), the game stops auto-reloading and shows a clean recovery prompt.

### 8. Pure Simulation Core & Multiplayer Architecture

- **Engine-free simulation math (`src/sim/`, `shared/`)**: physics, traffic, ball/disc trajectories, schedules, and coordinate conversions are written as pure TypeScript modules with no Babylon.js imports (enforced by tests) so the same logic runs in Node unit tests and on the multiplayer server.
- **Authoritative 10 Hz relay (`server/src/worker.ts`)**: a Cloudflare Durable Object coordinates live player poses, shared NPC/car budgets, vehicles, drones, tag, daily races, and sports modes.
- **Optional accounts & opt-in NPCs**: guests can play immediately without signing up. Optional `@vanderbilt.edu` accounts (backed by Supabase with emailed verification codes and 30-day chat logging) save character progress and let players import a schedule PDF client-side via `pdf.js` to place an NPC of themselves walking their class route.

### 9. Performance Budgets & Automated Checks

Every change is checked against explicit engineering budgets (`AGENTS.md`):

| Budget | Target |
| --- | --- |
| Draw calls | `< 500` |
| Triangles on screen | `< 2M` |
| Initial download | `< 40 MB` |
| Texture memory | `< 512 MB` |
| Frame rate (laptop) | `60 fps` target, `30 fps` floor |

`npm test` runs **290 Vitest files** covering coordinate math, pure sim physics, multiplayer protocol/limits, LiDAR massing checks, contributor prompt generation, and headless `NullEngine` interior walkability. `npm run validate:buildings` verifies finite vertices, triangle indices, and entrance approaches for every building mesh record.

---

## Repository Layout

```text
src/
  core/       Game loop, event bus, config, engine setup, input, accounts, audio
  world/      Procedural buildings, interiors, terrain, chunk streamer, trees, sky, windows
  systems/    Ordered ECS-like Systems registered in main.ts (traffic, weather, sports, drones)
  sim/        Pure engine-free simulations shared with the multiplayer relay
  player/     Walker physics, camera rig, animations, emotes, web-swinging, vehicles
  npc/        Dialogue, barks, professor logic, schedule walking, bot lobby
  net/        Multiplayer protocol, interpolation, race/tag sync
  ui/         Dark-glass HUD, world map, settings, /buildings and /contribute pages
shared/       Pure coordinate math, building specs, photo-fit massing, status schemas
server/       Cloudflare Durable Object authoritative multiplayer relay
supabase/     Database migrations for optional accounts and chat logs
tools/        OSM fetch, Python LiDAR/roof/terrain scripts, world builders, validators, title video
public/world/ Checked-in runtime campus snapshots (buildings, specs, paths, trees, terrain)
docs/         Architecture decisions, campus data guide, fit reports, building status JSONs
tests/        290 Vitest unit suites + Playwright screenshot and perf harnesses
```

---

## Running Locally

Requires **Node.js 24+**.

```bash
npm ci
npm run dev       # starts Vite at http://localhost:5173
npm test          # runs the Vitest unit suite
npm run build     # TypeScript check + production build
```

> `npm run dev` connects to the live multiplayer lobby when you press Play. To test solo on your own computer, run the local relay (`cd server && npm ci && npm run dev`) and open `http://localhost:5173/?mp=ws://localhost:8788/ws`.

### Useful Pipeline & Validation Commands

```bash
npm run build:world            # rebuild building footprints from data/osm/campus.json
npm run build:lidar-massing    # refit roof massing from data/lidar/out/building-chm.json
npm run build:specs            # merge hand fits + trusted LiDAR fits into building-specs.json
npm run validate:buildings     # verify generated mesh integrity across every building
```

---

## Contributing

You can add a building, an interior, a feature, or a bug fix using Claude Code or Codex, even with zero Git experience. Visit the interactive step-by-step guide at **[vanderbiltsimulator.vercel.app/contribute/](https://vanderbiltsimulator.vercel.app/contribute/)**, browse unclaimed buildings on the **[Building Map](https://vanderbiltsimulator.vercel.app/buildings/)**, or read [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
gh repo fork LeoDavynci/VanderbiltSimulator --clone
cd VanderbiltSimulator
npm ci
claude   # then run: /contribute
# or:
codex    # then run: $contribute
```

---

## Credits, Data & Terms

- Map data: **© OpenStreetMap contributors** ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)).
- Elevation, canopy, and roof heights: **USGS 3DEP (`TN_DavidsonCounty_D22`)** (public domain).
- Audio, typography (`Barlow`, SIL OFL 1.1), and architectural reference attributions are tracked in [CREDITS.md](CREDITS.md).
- This repository is public so people can read it and contribute. It has **no open-source license**, so please ask before reusing the code elsewhere. See [CONTRIBUTING.md#terms](CONTRIBUTING.md#terms) for submission terms.
