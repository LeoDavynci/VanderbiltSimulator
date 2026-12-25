# Fit report: Science and Engineering Building with The Wond'ry (way/461630342)

Last score **79 / 100** from the December 10 review. The December 24 changes have not been re-scored.

## December 24, 2026

Matched the opening and closing views of IMG_5375 from Garland and 25th. The bowed brick face now has eleven stacks of recessed windows with three short rows and one double-height row. The brick header wraps over the glass corner above a recessed lobby and round columns. The Wond'ry pavilion has a thin fascia, two levels of glass with closely spaced transoms, and a paneled concrete stair wall at its west end.

Kept the 18.6 m lidar roof height. The footage shows glazing much closer to the roof than the old fit. The street wall and temporary fencing hide most of the base, so the entrance and lower podium still follow the earlier fit. The video informed the frame spacing and materials. Rain streaks and the foreground construction are excluded.

Both camera views were checked in clear weather and rain. All 2,434 tests passed, and the production build succeeded.

## Still open

- A closer unobstructed view would help verify the entrance, the underside of the pavilion and the lobby setback. The west stair return and the screened roof equipment are estimates.
- The south wing windows, loading dock, west terrace planting and rooftop equipment detail remain as described in the original review below.

## December 10, 2026 review

- tools/fit/score.ts does not exist: score is rubric-only, no silhouette or edge numbers.
- npm test and npm run build: NOT run here (another validator is running them for Olin at the same time). Pass bar is unverified until they are.
- Renders: all `fit-esb-wondry-*-clean.png` are 13:06 on Dec 10, newer than the last edits to shared/campusFitsAcademic.ts, src/core/config.ts, src/world/facade.ts (10:30 to 10:34). Not stale.
- No structure/ folder exists (Google Earth web has no untextured layer). Heights and footprint were judged from textured photos only.

### Items

| Item | Pts | Result | Fix |
|---|---|---|---|
| Plan and silhouette | 16/20 | CLOSE | Overall outline, bowed north band, east drum and east wing all match ge-top and the bird view. Plant mass on the roof is a few flat boxes where ge-top shows a long fan and pipe strip along the north edge. Add a 2 m wide, 1.5 m tall equipment strip along the north parapet (u -611 to -604, w -222 to -178). |
| Heights within 10 percent | 13/15 | CLOSE | Body 43.8 m, north band 40.2 m, drum 20.6 m, pavilion 18.6 m look right against h180 and h135. Pavilion roof and fascia read slightly tall versus ge-wondry-pavilion-low-h180 (glass top meets the brick sill about 1 m lower): try 18.6 to 17.8 m. Plant tops (46 to 48 m) cannot be confirmed without lidar rereads. |
| Roof shapes and colors | 7/10 | CLOSE | Flat membrane roofs and dark pavilion roof with four skylights match. Missing: the circular fans and pipe runs seen in ge-top and ge-roof-close-h090; the large rooftop plant looks like grey boxes. Add 6 to 8 fan cylinders (1.8 m dia, 1 m tall) on the north plant strip and a white pipe run 20 m long at 1 m. |
| Facade | 10/15 | CLOSE | Per zone: **south brick wing** OFF (render has wide square windows in 3 rows; sv-south-h000 and ge-obl-h000 show narrow tall paired windows, about 1.1 m wide by 2.6 m, grouped in 6 bays with cream panels above): change tile to paired 0.9 m x 2.4 m windows, spacing 3 m. **North brick face** CLOSE (tall narrow windows match, but photo shows two short storeys of small windows at the base of the brick and tall ones above; render has 6 uniform tall rows): make the lower 2 rows 1.4 m tall, upper rows 2.8 m. **West glass fin tower** MATCH. **Wond'ry glass wall** CLOSE (mullion grid right, photo grid is denser with a taller transom row at the top; add a 0.6 m transom band). **Podium** CLOSE (photo has long ribbon windows over the roller doors, render has small punched windows): widen podium windows to 2.5 m. |
| Site parts | 20/25 | CLOSE | Present: west retaining wall, stair, ramp, west terrace, pilotis, loading dock with two roller doors, Wond'ry entry, arched east entry, round drum with dome, east wing. Missing or weak: the planted bed in front of the west wall (sv-west-25th-h090 shows a planting strip about 1.5 m wide, 30 m long) and the second short stair/rail at the south end of the retaining wall; garage-door roller doors are flat grey slabs with no slat lines. Scaffold stair in sv-south-h060 is temporary and was ignored. Add the planter strip and a 12 m rail. |
| Colors and materials | 8/10 | CLOSE | Brick red is a bit saturated versus the muted tan-brown brick in ge-obl-h180 and sv-south-h000 (shift toward #8a5a45 from the current red). Glass is dark teal where Earth shows pale blue-grey on the pavilion and west fins. Concrete fins and cream top match. |
| No regressions | 5/5 | MATCH | Fresh round 1, no earlier matched view to regress. Not independently verifiable. |

### Ranked fixes at the original review

1. South wing window tile: paired tall windows, 0.9 x 2.4 m, 3 m bays (about 3 pts).
2. North brick face: 2 short rows then tall rows (about 2 pts).
3. Roof plant: fan cylinders and pipe run on the north strip (about 2 pts).
4. Site: planter strip and second rail on the west retaining wall, roller door slats (about 2 pts).
5. Glass tint lighter blue-grey, brick less saturated (about 1.5 pts).
6. Wond'ry transom band and 0.8 m lower roof (about 1 pt).
7. Podium ribbon windows 2.5 m wide (about 1 pt).

### Could not judge

- **ge-obl-h270 versus earth-h270**: the render camera sits inside the Olin roof geometry, so the view shows only roof slabs. Earth shows the east face from Olin's side. Not scored. Unblock by moving the h270 camera about 40 m north and 25 m higher.
- **earth-h000 (south)**: the view is blocked by the 25th Ave garage deck in the render (Earth shows the garage too but with the brick wing clearly visible). South wing window judgement came from south-podium and sv-south-h060 instead.
- Interior west end of the pavilion, plant roof detail beyond ge-top: no reference.
- Heights of the roof plant: only photo-based, no structure layer.
- Photo-versus-render alignment is by eye; no numerical silhouette or edge score.
