# Window geometry and triangle costs

Run these commands from the repository root.

| Command | Result |
|---|---|
| `npm run -s windows` | Premade types with nominal triangle costs, conversion candidates, and missing painted styles ranked by affected buildings. |
| `npm run -s windows -- "Buttrick Hall"` | Painted, hand-placed and slab windows, plus an estimate with modeled windows forced off and on in the current generated spec. |
| Add `--json` to either report | Structured data, including the trim, pane and reflection triangles per type in the catalog. |
| `npm run -s windows -- --snapshot "Buttrick Hall"` | Snapshot of the current generated specs, terrain and mesh code. Writes JSON to stdout. A building name or OSM ID works. |
| `npm run -s windows -- --compare before.json` | Compares the saved baseline with the latest generated geometry for the same building. |
| `npm run -s windows -- --compare before.json after.json` | Compares two saved snapshots, including after the working tree changes again. |
| `npm run -s windows -- --help` | Prints command usage. |

The ready list covers named buildings with authored massing or a reviewed LiDAR fit, generated footprints and a supported conversion. Automatic LiDAR fits go through building-fit first. The per-type sample uses the type's nominal dimensions, or its painted dimensions from the facade config, and builds the same trim, panes and reflection mesh as the renderer. Use the building report for costs at actual fitted dimensions. Near and far mesh counts are for the selected building's contribution at the detail LOD cutoff. The distant shadow-shell LOD has a separate geometry fingerprint.

## Compare a scoped edit

Save the baseline before editing. After changing a source fit, regenerate the specs before capturing or comparing. Use `--area=minX,minY,minZ,maxX,maxY,maxZ` on the baseline to check a scoped edit. The six values are campus world coordinates in meters. X points east, Y is elevation and Z points north. Use the same area when saving a second snapshot. When comparing to the current world, the baseline's area is reused automatically.

```bash
npm run -s windows -- --snapshot "Buttrick Hall" > /tmp/buttrick-before.json
npm run -s windows -- --compare /tmp/buttrick-before.json
```

Compare reports triangle and mesh `delta`, `changedLayers`, and the positions of `missingWindows` and `missingDoors` with no overlapping opening in the updated geometry. Window checks cover regular painted bays, modeled and hand-placed windows, tower lights, dormers and canted windows. Check glazing built from slabs, custom facade geometry, door visibility, and opening dimensions in the paired renders. Without an area, the report tracks changes across the whole building. With an area, `changedOutsideArea` lists affected layers and includes triangles crossing the boundary. Review flagged layers when a wall is retessellated along that boundary. The report covers the selected building's meshes, and warnings are diagnostic. Invalid commands and snapshots exit nonzero.

For browser comparisons, see [matched rendering](rendering.md).
