<div align="center">

# Vanderbilt Simulator

**An open-world comedy sandbox on a 1:1 scale Vanderbilt University campus, built for the browser.**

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

```mermaid
flowchart LR
  OSM["OpenStreetMap<br/>(footprints, roads, paths)"] --> DATA["data/osm/campus.json"]
  LIDAR["USGS 3DEP 2022 LiDAR<br/>(TN_DavidsonCounty_D22)"] --> PY["PDAL / GDAL / Python<br/>tools/python/lidar.py, roofs.py"]
  PY --> TERRAIN["286 Terrain Chunks<br/>+ building-chm.json"]
  DATA --> FIT["Automated Roof Fitter<br/>shared/lidarMassing.ts"]
  TERRAIN --> FIT
  FIT --> SPECS["public/world/<br/>building-specs.json"]
  HAND["Hand Photo-Fits &<br/>Floor-Plan Interiors"] --> SPECS
  SPECS --> BUILD["Vite Build<br/>packs gzipped terrain.bin"]
  TERRAIN --> BUILD
  BUILD --> ENGINE["Babylon.js 9<br/>Chunk Streamer & Thin Instances"]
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

<img src="docs/images/landmark-meshes.jpg" alt="Four procedurally modeled campus landmark meshes on a clean studio background" width="100%" />

<sub>Standalone procedural landmark meshes generated from footprints, LiDAR envelopes, and photo-fit specs before terrain placement.</sub>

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

### 6. Rendering & Browser Performance Techniques

To keep a full 1:1 campus smooth on laptops inside a browser, the renderer combines several targeted techniques:

- **Chunk streaming (`src/world/chunkStreamer.ts`)**: streams terrain and buildings dynamically around the player rather than mounting the whole world at once.
- **Single-request terrain pack ([`vite.config.ts`](vite.config.ts))**: during dev and build, Vite concatenates all 286 `.terrain.bin` grids into a single gzipped `/world/terrain.bin` so the loading screen makes one fetch instead of hundreds.
- **Thin instances everywhere**: trees, foliage tufts, streetlamps, benches, fairy lights, crowds, and repeated props render via GPU thin instances to keep draw calls low.
- **Modeled 3D windows (`src/world/windowModels.ts`)**: recessed window types reflect the sky, light up individually at night, and render roller shades in residential buildings.
- **Procedural materials & atmosphere**: canvas-generated brick patterns, sky dome (`src/world/skyDome.ts`), procedural grass (`src/world/grass.ts`), and time-of-day/weather transitions run without bundling large photographic textures.
- **Offline full-detail title tour (`tools/title-video/record.mjs`)**: the title screen plays a pre-rendered golden-hour flyover so the menu opens instantaneously while world data preloads in parallel.

### 7. Pure Simulation Core & Multiplayer Architecture

- **Engine-free simulation math (`src/sim/`, `shared/`)**: physics, traffic, ball/disc trajectories, schedules, and coordinate conversions are written as pure TypeScript modules with no Babylon.js imports (enforced by tests) so the same logic runs in Node unit tests and on the multiplayer server.
- **Authoritative 10 Hz relay (`server/src/worker.ts`)**: a Cloudflare Durable Object coordinates live player poses, shared NPC/car budgets, vehicles, drones, tag, daily races, and sports modes.
- **Optional accounts & opt-in NPCs**: guests can play immediately without signing up. Optional `@vanderbilt.edu` accounts (backed by Supabase with emailed verification codes and 30-day chat logging) save character progress and let players import a schedule PDF client-side via `pdf.js` to place an NPC of themselves walking their class route.

### 8. Performance Budgets & Automated Checks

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
