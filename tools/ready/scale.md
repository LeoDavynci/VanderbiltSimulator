# Ready scale diagnostic

Run with Python 3.10+ and the floor converter's NumPy environment. The self-test uses only the standard library.

```sh
python3 -IB tools/ready/scale.py --selftest
python3 -IB tools/ready/scale.py /path/to/floor-geom.json
python3 -IB tools/ready/scale.py /path/to/floor-geom.json --registration /path/to/registration.json
```

- **Swings.** Keep circular arcs with an 80° to 100° forward sweep on known door, wall, and select annotation layers. Require a line on the same CAD object that runs from near the hinge to near either arc endpoint. Deduplicate nearby hinges with similar radii. Report up to three radius clusters spanning at most 2% with at least three distinct hinges, ranked by hinge count and then door-layer count. Convert each median radius to meters per sheet unit using a 36 in leaf assumption, with a 32 to 40 in sensitivity range. The range shows how the width assumption affects scale.
- **Room area.** Reuse the floor converter's closed-region scan, including its wall snapping and raster resolution. The hit count measures regions within 0.8% of any listed room area. Multiple regions can match the same area, so a sharp peak or a high hit count can occur at the wrong scale. Compare the peak with the median count across the scan.
- **Exterior registration.** Optionally pass the JSON from `register.ts` using full-resolution Ready raster anchors. The diagnostic multiplies `metersPerPixel` by the converter's pixels per sheet unit, reports held-out RMS, and shows both the area hits at that scale and the implied leaf width for each cluster.

Wrong layer metadata, missing leaf lines, repeated block geometry, and different nominal leaf widths all affect the swing estimate. Resolve weak or competing clusters and large disagreements with independently measured dimensions or held-out exterior features. The tool prints aggregate diagnostics and leaves the input files and conversion settings alone.
