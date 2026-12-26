#!/usr/bin/env python3
"""Compare Ready swing-arc and room-area scale hypotheses without writing a plan."""

import argparse
from bisect import bisect_right
from collections import defaultdict
import importlib.util
from itertools import islice
import json
import math
from pathlib import Path
from statistics import median
from typing import NamedTuple


DOOR_LAYERS = {"A-DOOR", "A-DOOR-ID"}
SWING_LAYERS = DOOR_LAYERS | {
    "A-ANNO-PATT", "A-ANNO-NPLT", "A-SPAC-RMNO", "A-WALL-INTR", "A-WALL-EXTR",
}
SWEEP_TOL = math.radians(10)
RADIUS_RATIO = 1.02
DOOR_WIDTH_M = 36 * 0.0254
WIDTH_SENSITIVITY_M = (32 * 0.0254, 40 * 0.0254)


class Swing(NamedTuple):
    radius: float
    hinge: tuple[float, float]
    on_door_layer: bool


def swings(drawing, cad):
    lines = defaultdict(list)
    for x, y, u, v, _, _, obj in drawing["lines"]:
        if cad.get(str(obj)) in SWING_LAYERS:
            lines[obj].append(((x, y), (u, v)))

    found = []
    for x, y, start, end, radius, _, _, obj in drawing["arcs"]:
        layer = cad.get(str(obj))
        if layer not in SWING_LAYERS or radius <= 0:
            continue
        if not all(map(math.isfinite, (x, y, start, end, radius))):
            continue
        if abs((end - start) % math.tau - math.pi / 2) > SWEEP_TOL:
            continue
        hinge = (x, y)
        ends = [(x + radius * math.cos(a), y + radius * math.sin(a)) for a in (start, end)]
        # shortcut: misses split or separately grouped leaf lines, check wall and jamb context for those doors.
        if any(math.dist(hinge, a) <= 0.06 * radius
               and min(math.dist(b, tip) for tip in ends) <= 0.10 * radius
               for line in lines[obj] for a, b in (line, line[::-1])):
            found.append(Swing(radius, hinge, layer in DOOR_LAYERS))

    distinct = []
    for swing in sorted(found, key=lambda s: (not s.on_door_layer, s.radius, s.hinge)):
        if not any(max(swing.radius, prev.radius) <= RADIUS_RATIO * min(swing.radius, prev.radius)
                   and math.dist(swing.hinge, prev.hinge) <= 0.05 * swing.radius
                   for prev in distinct):
            distinct.append(swing)
    return distinct


def radius_clusters(candidates):
    """Rank disjoint 2%-wide radius clusters by distinct hinge count, then door-layer count."""
    remaining = sorted(candidates)
    while len(remaining) >= 3:
        radii = [s.radius for s in remaining]
        ends = [bisect_right(radii, r * RADIUS_RATIO) for r in radii]
        door_counts = [0]
        for s in remaining:
            door_counts.append(door_counts[-1] + s.on_door_layer)
        i = max(range(len(radii)), key=lambda j: (ends[j] - j, door_counts[ends[j]] - door_counts[j]))
        j = ends[i]
        if j - i < 3:
            break
        yield remaining[i:j]
        del remaining[i:j]


def area_evidence(drawing, cad, converter, reference):
    bbox = drawing.get("bbox")
    if bbox is not None:
        dimensions = [bbox["max"][axis] for axis in ("x", "y")]
        if any(bbox["min"][axis] != 0 for axis in ("x", "y")) or not all(
            math.isfinite(size) and size > 0 for size in dimensions
        ):
            raise ValueError("Expected a positive, zero-origin Ready sheet")
        converter.SHEET_W, converter.SHEET_H = dimensions

    areas = [r["polySqft"] for g in drawing.get("locs", []) for r in g["locations"]
             if (r.get("polySqft") or 0) > 0 and math.isfinite(r["polySqft"])]
    boundaries = converter.boundary_lines(converter.snap_lines(drawing["lines"]), cad)
    if not areas or not boundaries:
        return None
    walls = converter.rasterize(boundaries, (*converter.WALL_LAYERS, converter.VOID_LAYER), thick=0)
    labels = converter.label_regions(walls)
    edge = set(converter.np.concatenate((labels[0], labels[-1], labels[:, 0], labels[:, -1])))
    closed = {rid: n for rid, n in converter.region_stats(labels).items()
              if rid not in edge and n >= converter.MIN_REGION_PX}
    if not closed:
        return None
    scale, hits, chance = converter.calibrate(closed, areas)
    reference_hits = None
    if reference is not None:
        px_counts = converter.np.array(list(closed.values()))
        areas_m2 = converter.np.sort(areas) * converter.SF_TO_M2
        reference_hits = converter._hits(px_counts, areas_m2, reference, converter.CAL_TOL)
    return scale, hits, chance, reference_hits


def report(source, registration_path):
    drawing = json.loads(source.read_text())
    sidecar = source.with_name(source.stem.removesuffix("-geom") + "-cadlayers.json")
    cad = drawing.get("cad") or (json.loads(sidecar.read_text()) if sidecar.exists() else {})
    candidates = swings(drawing, cad)

    spec = importlib.util.spec_from_file_location(
        "ready_floor_to_plan", Path(__file__).resolve().parents[1] / "python" / "ready_floor_to_plan.py",
    )
    converter = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(converter)
    reference = None
    if registration_path:
        registration = json.loads(registration_path.read_text())
        reference = registration["metersPerPixel"] * converter.PX_PER_UNIT
        if not math.isfinite(reference) or reference <= 0:
            raise ValueError("Registration scale must be positive and finite")
        held_out_rms = registration["heldOut"]["rms"]
        if not math.isfinite(held_out_rms) or held_out_rms < 0:
            raise ValueError("Held-out RMS must be nonnegative and finite")
    area = area_evidence(drawing, cad, converter, reference)

    print(f"{source.name} (scales in m/sheet unit)")
    if reference is not None:
        print(f"  Registration {reference:.4f}, held-out RMS {held_out_rms:.3f} m")
    if area is None:
        print("  Room area: insufficient closed regions or room areas")
    else:
        area_scale, hits, chance, reference_hits = area
        comparison = ""
        if reference is not None:
            comparison = f", {reference_hits} hits at registration ({area_scale / reference - 1:+.1%} scale difference)"
        print(f"  Room area {area_scale:.4f}, {hits} hits vs {chance:g} median scan hits{comparison}")

    print(f"  Swing candidates: {len(candidates)} distinct arcs with a matching radial line")
    clusters = list(islice(radius_clusters(candidates), 3))
    if not clusters:
        print("  No swing hypothesis (need three nearby radii at distinct hinges)")
    for group in clusters:
        radius = median(s.radius for s in group)
        scale = DOOR_WIDTH_M / radius
        lo, hi = (width / radius for width in WIDTH_SENSITIVITY_M)
        delta = f", {scale / area_scale - 1:+.1%} vs room area" if area else ""
        if reference is not None:
            delta += f", {scale / reference - 1:+.1%} vs registration ({radius * reference:.3f} m leaf)"
        print(f"  Swing {scale:.4f} ({lo:.4f} to {hi:.4f} for 32 to 40 in), "
              f"{len(group)} hinges, {sum(s.on_door_layer for s in group)} on door layers{delta}")
    print("  Review only. Confirm scale with exterior anchors or known dimensions.")


def selftest():
    quarter = math.pi / 2
    drawing = {"lines": [], "arcs": []}
    for obj, x, start, end in [(1, 0, 0, quarter), (2, 2, 3 * quarter, 0), (2, 4, 0, quarter),
                               (2, 0, 0, quarter), (2, 6, 0, 3 * quarter), (3, 8, 0, quarter)]:
        drawing["lines"].append([x, 0, x + 0.1, 0, 1, 0, obj])
        drawing["arcs"].append([x, 0, start, end, 0.1, 1, 0, obj])
    drawing["arcs"].append([10, 0, 0, quarter, 0.1, 1, 0, 2])
    cad = {"1": "A-DOOR", "2": "A-ANNO-PATT", "3": "A-FLOR-FURN"}
    groups = list(radius_clusters(swings(drawing, cad)))
    assert len(groups) == 1
    group, = groups
    assert [s.hinge for s in group] == [(0, 0), (2, 0), (4, 0)]
    assert sum(s.on_door_layer for s in group) == 1
    assert math.isclose(DOOR_WIDTH_M / median(s.radius for s in group), 9.144)
    assert not list(radius_clusters(group[:2]))
    print("selftest ok")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("geom", nargs="?", type=Path, help="Ready geometry JSON")
    mode.add_argument("--selftest", action="store_true", help="check swing filtering and clustering")
    parser.add_argument("--registration", type=Path, help="register.ts JSON from full Ready raster pixels")
    args = parser.parse_args()
    if args.selftest:
        if args.registration:
            parser.error("--registration needs a geometry file")
        selftest()
        return
    try:
        report(args.geom, args.registration)
    except ModuleNotFoundError as exc:
        if exc.name != "numpy":
            raise
        parser.exit(1, "Room-area comparison requires NumPy in the converter's Python environment.\n")
    except (OSError, KeyError, TypeError, ValueError):
        parser.exit(1, "Could not read the Ready geometry, CAD sidecar, or registration in the expected format.\n")


if __name__ == "__main__":
    main()
