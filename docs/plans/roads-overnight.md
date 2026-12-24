# Plan: real roads, signs and traffic lights (overnight run)

Hand this file to the implementing agent. It is self-contained. Follow CLAUDE.md (strict TypeScript, no `any`, tunables only
in src/core/config.ts, pure functions for math, no em dashes, no new dependencies).

## Goal

Every road on the map, all 120 km of it and not only the busy corners, matches the real one in the things a player notices: which corners have traffic lights, which have
stop signs, how many lanes there are and which way they run, what the signs say, and how cars and walkers behave at them.

## What is wrong today (measured 24 December 2026)

The game guesses. `findJunctions` in src/props/junctions.ts puts a light wherever two crossing roads are both at least 9 m wide
and a stop sign on every arm of every other junction. `npm run data:osm` never asks for signal or stop nodes.

Traffic lights inside the play zone, against the city signal list and OpenStreetMap merged within 45 m:

| Real signal | Count |
|---|---|
| Game has a light | 8 |
| Game has stop signs instead | 27 |
| Game has nothing | 8 |
| **Total** | **43** |

29 of the 43 are on the city list. The other 14 are only in OpenStreetMap and need an aerial check.

Another 15 real signals sit on the map outside the play zone (13 on the city list), and the game has a light at 1 of them.
That makes 58 in all, 42 on the city list.

Other gaps:

- 103 of the 111 junctions in the zone are stop controlled, with a sign on every arm. OpenStreetMap has 11 stop nodes there. It is incomplete, so most real stop signs must be read off the aerial.
- 39 drivable ways (6.7 km) are one-way. `RoadNet` has no direction, so cars drive the wrong way, and `roadMarkings` paints a yellow center line on them.
- `lanePose` puts every car a quarter of the road width off center, so a five to seven lane road such as West End has one lane each way.
- The fetch query leaves out `unclassified` and `*_link` roads. Patterson Street, Murphy Avenue, Leslie Avenue and some West End and Broadway pieces are missing. (The query also returned four ways under construction: leave those out.)
- Lights are a 3.5 m post on the near right corner. The real ones hang over the lanes on the far side.
- `Signals.time` counts from page load, so two players see different lights at the same corner.
- Every junction uses the same timing: 10 s green, 3 s yellow, 2 s all red.
- There are no street name, speed limit, one-way, turn or walk signals.

## Sources (all public, all tested and returning data for our area)

| Source | Gives | Notes |
|---|---|---|
| [City signal list](https://services2.arcgis.com/HdTo6HJqh92wn4D8/arcgis/rest/services/Choose_How_You_Move_Data_Public_View/FeatureServer/1) | 42 signals in the fetch box, with street names | Best authority on where lights are |
| [OpenStreetMap](https://overpass-api.de/api/interpreter) | 59 signal nodes, 16 stops, 1146 crossings, lanes, one-way, speed, turn lanes, 55 turn restrictions, 84 bus stops | ODbL, already credited |
| [City street centerlines](https://services2.arcgis.com/HdTo6HJqh92wn4D8/arcgis/rest/services/Street_Centerlines_view/FeatureServer/0) | 880 segments: official name, one-way, class | Cross check on OpenStreetMap |
| [City 2026 aerial](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer) | Lane lines, arrows, stop bars, crosswalks, mast arms and their shadows | `/export` with a bbox returns a PNG. Reference only, never shipped |
| [City signal timing policy, 2010](https://filetransfer.nashville.gov/portals/0/sitecontent/pw/docs/drawings/pw_timing_phasing.pdf) | Yellow and red formula, minimum greens, walk times | See stage 3 |
| [State traffic counts](https://services2.arcgis.com/nf3p7v7Zy4fTOh6M/arcgis/rest/services/Traffic_Lines/FeatureServer) | Cars per day by road | For how busy each road is |
| [25 mph local streets](https://services2.arcgis.com/HdTo6HJqh92wn4D8/arcgis/rest/services/DRAFT_Locals_To25_USD/FeatureServer) | Local streets proposed for 25 mph | The layer is named a draft, so use it only where OpenStreetMap has no speed |

Not public, as far as a search found: the actual timing plan of each signal. Timings will follow the city's rules but are not
the real ones. Say so in the report and do not present them as measured.

Where sources disagree: the 2026 aerial decides, then the city, then OpenStreetMap. Record each conflict.

## Decisions already made, so the run does not stop

1. New data goes in its own file, `public/world/roads.json`. Do not refetch `data/osm/campus.json`: that would also move buildings and paths.
2. Hand corrections from the aerial live in `shared/roadControls.ts`, each with a one-line reason.
3. Scope is the entire map: every road in `paths.json` plus the missing ones, inside and outside the play zone. That includes
   side streets, campus drives, hospital roads, car park lanes and alleys. Work in this order: named streets in the play zone,
   campus and hospital drives, alleys and car park lanes, then roads outside the play zone. Every road gets checked. A road
   that has no signs in real life gets none, and the report says it was checked.
4. Cars run lights only when the player is driving. No tickets or penalties.
5. If a corner cannot be read (shade, trees), keep the city or OpenStreetMap answer, mark it `unverified`, and move on.
6. Street lamps are not in scope. The map data has none to place them by.
7. Do not merge. Finish with one draft pull request, one commit per stage.

## Stages

Each stage ends with `npm test` and `npm run build` passing and a commit. If a stage fails its check after two honest tries,
commit what works, write down what does not, and continue only if later stages do not depend on it.

### 0. Set up

- `git fetch origin main` and merge it. `npm ci` (this worktree has no `node_modules`).
- Read the task board. This needs `gh auth refresh -s read:project` from the user first. If it is not done, note it and continue.
- Check open pull requests. #247 changes `public/world/paths.json` and `tools/build/paths.ts`; #245, #247 and #229 change `src/core/config.ts`. Keep edits there small. If #247 is still open, stage 5 waits.

### 1. Road data and audit

- `tools/fetch/roads.ts`: fetch the sources above into `data/roads/` once and cache them, like `tools/fetch/osm.ts`. Use a generic User-Agent.
- `tools/build/roads.ts`: pure join into `public/world/roads.json`. Per road way: name, lanes each way, one-way, speed, turn lanes, daily cars. Per junction: position, control (`signal`, `allWay`, `stop`, `none`), the control on each arm, crosswalks, turn bans, source and `verified`.
- Cover the whole map with a grid of aerial tiles, not only the junctions. Look at every tile that has a road in it, and write corrections to `shared/roadControls.ts`.
- Audit in `docs/road-report.md`: one row per junction (old control, new control, source) and one row per road way (checked, changed or left alone, why). Keep it as the checklist, so an interrupted run resumes where it stopped.

Check: a unit test asserts all 42 city signals are signals in `roads.json`, that no two junctions sit within 15 m, and that every
road way on the map has a row in the audit. No way may be missing.

### 2. Traffic lights and stop signs in the right places

- `findJunctions` still supplies arms and geometry. Its guessed `signal` is replaced by the data, and signals it misses are added. Same `Junction[]` to Signals, TrafficSim and the crowd, so all three agree.
- Stop signs only on the arms that stop.
- Light model after the aerial: mast arm on the far side, one head per through lane, three lamps with dark lenses when off, backplate, signal posts for walkers. Thin instances throughout, extending src/world/signals.ts.
- No pole in a road, on a walk or inside a building.

Check: 58 of 58 real signals present (or listed with the reason they were rejected), 0 extra. Unit test for pole clearance. Draw calls rise by no more than 10.

### 3. How the lights work

- Clock: drive `Signals.time` from the shared wall clock, as src/net/clock.ts does for the sky, so every player sees the same light.
- Timing per junction, a pure function using the city policy:
  - Yellow = 1 s + speed / 20 (feet per second), kept between 3 and 6 s. All red = (width + 20 ft) / speed, kept between 1 and 6 s. The sum rounds up to the next half second.
  - Minimum green: 10 s main street, 7 s side street, 4 s left turn.
  - Walk at least 7 s, then flashing hand for the crossing width at 3.5 ft/s, ending as yellow starts. Lengthen the green to fit.
- Left turn phase only where the aerial shows a left turn lane. A double left turn lane is always arrow only.
- West End, Broadway and 21st: offset each light by distance over the speed limit so greens run in a wave. This is an estimate.

Check: unit tests that conflicting movements are never green together, that the minimums hold at every junction, that two clocks agree, and that a walker who starts on walk finishes before cross traffic gets green.

### 4. Cars and walkers obey the road

- `RoadNet` gets one-way and lanes. `advance` never picks a banned turn or a wrong way exit. `lanePose` picks a lane.
- Cruise at the posted speed, scaled by one config value so the game still feels right.
- Drivers stop at the painted line, turn right on red after stopping where allowed, yield on left turns, and take turns at all-way stops.
- Walkers use the walk signal (the callback is in src/main.ts near `findJunctions`).
- Spawn more cars on busier roads by daily count. The total stays at `CONFIG.traffic.count`.

Check: a headless TrafficSim run of 30 simulated minutes at 10 spots: no wrong-way cars, no red light entries, no car stuck over 90 s. Existing traffic tests still pass.

### 5. Road surface

- Add the missing road types and correct widths, then run `npm run build:paths`. Compare before and after: only the intended ways may change.
- Markings from data: double yellow on two-way roads, none on one-way, center turn lanes, lane arrows, stop bars, crosswalks only where the aerial shows one (120 crossings are tagged unmarked).
- Buildings, walks and trees must not end up in a widened road. Where they would, keep the old width and list it.

Check: `npm run data:validate`, plus an aerial and in-game top-down side by side for the 10 busiest junctions, and a
full-map top-down in tiles to catch gaps, overlaps and roads that were skipped.

### 6. Signs

In this order, so the run can stop at any point: street name blades at named corners, one-way and do not enter, speed limits,
turn bans, no turn on red (only where seen), crosswalk warnings, bus stops.

- Shapes and colors from the federal sign manual (public domain). One texture atlas, drawn in code, thin instances.
- Real street names. No logos and no business names.

Check: a unit test that every sign faces its traffic, stands clear of road, walks and buildings, and names the street it is on.

### 7. Finish

- Screenshots at 8 corners, day and night, before and after: West End at 21st, 23rd, 24th and 25th; Broadway at 21st; 21st at Edgehill, Medical Center Drive and Blakemore. Use the GPU launch settings in the user's CLAUDE.md and check that WebGL reports RADV.
- Full e2e once. Draw calls under 500, triangles under 2M.
- Update CREDITS.md (Metro Nashville, TDOT, new OpenStreetMap layers). No license text was found on the city layers, so say that.
- Draft pull request with the report, the list of unverified corners, and anything skipped.

## If time runs short

The job is not done until every stage has covered the entire map. If the night ends first, finish the stage in hand for the
whole map before starting another, commit, and list what is left. Never report a partly covered map as complete.

## Model

Use Opus for the whole run. Stages 1 to 5 need judgment on aerial photos and careful traffic logic. Stage 6 repeats a set
pattern, so Sonnet is fine there if usage limits matter.

## Morning checklist for the user

1. Read the unverified list in `docs/road-report.md`. You know these corners.
2. Stand at West End and 21st for two full light cycles, then drive 21st to Blakemore.
3. Run the perf check on the laptop. Frame rate cannot be judged on the server.
