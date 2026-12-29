# Building references

## Access and storage

- Inventory the local evidence first. Confirm the building, side or floor, date and camera match. Capture only missing or unusable evidence needed for the task. Append `--missing` to `npx tsx tests/e2e/capture.ts <slug>` to fill only missing standard shots. To replace specific outdated views use the capture script's `SHOTS=plan,heights` filter (substitute the needed names). It archives replaced images under `old/`.
- Preserve originals and pair metadata in the gitignored `data/reference/<slug>/` tree. It may contain irreplaceable views of altered or demolished buildings. Keep Ready dumps, drawings and review HTML in ignored `data/ready/` or authorized private storage.
- Use authorized local drawings or the Ready viewer with the user signed in. Record missing access or calibration when it blocks the work. Keep private imagery, drawings and URLs out of commits, public reports and shipped textures.
- Record provenance and camera or floor details locally. Use measured plan and LiDAR evidence for dimensions, confirmed drawings for layout, and dated photos for appearance and changes since the survey.

## Measurements

Run `npm run measure -- data/reference/<slug>` from the repository root.
The read-only CLI emits a JSON array to stdout. Input errors exit nonzero.

`measurements.json` contains a `measurements` array. Each job has a unique
`id`, a `kind`, and optionally a `referenceId` from the inventory.
For example:

```json
{
  "measurements": [
    { "id": "west-door", "kind": "entrance", "referenceId": "survey", "reference": [10, 20], "model": [11, 20] }
  ]
}
```

Optional `references.json` maps IDs to metadata. Each entry requires a
nonempty `source` string. Extra metadata can record dates, files or uncertainty.

```json
{
  "survey": { "source": "Manual survey", "date": "2026-12-01", "notes": "Door center measured in plan" }
}
```

Points are campus `[x, z]` in meters or geographic `{"lat": 36.1482, "lon": -86.8028}`
in degrees. Polygons are simple exterior rings with optional repeated closing
vertex. Supply coordinates for the rendered model and the manually measured
reference in the same frame.

| Kind | Fields | Output |
| --- | --- | --- |
| `roof` | `building` grid ID such as `way/178414029`, `region` polygon | Valid samples, total grid cells inside the region, their coverage fraction, base elevation, min, max, mean, median, p05 and p95. Height statistics are meters above the LiDAR building base. |
| `distance` | `from`, `to` points | Horizontal distance in meters. |
| `terrain` | `point` | Absolute elevation in meters from the LiDAR-derived game terrain, including game grading and cuts. |
| `terrainDelta` | `from`, `to` points | Signed terrain rise in meters from start to end. |
| `floorSpacing` | `lower`, `upper` elevations in a common datum, positive integer `intervals` | Mean spacing in meters. Count the gaps between levels. |
| `outline` | `reference`, `model` polygons | Sampled areas in square meters, intersection over union, and model centroid offset and displacement in meters. Uses a 0.25 m grid. |
| `entrance` | `reference`, `model` points | Signed model offsets `dx`, `dz` and horizontal error in meters. |
| `height` | `reference`, `model` heights in meters on a common datum | Signed model-minus-reference delta and absolute error in meters. |

Roof jobs require `data/lidar/out/building-chm.json` from `npm run data:roofs`.
Roof coverage describes cells within the selected grid. Check that the region
lies inside that grid before interpreting coverage. Terrain jobs require the
local world terrain and paths. The checks report metrics for review.
