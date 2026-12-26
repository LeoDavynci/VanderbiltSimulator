"""Reads furniture off the drawing: python3 tools/ready/furniture.py <file>-geom.json <file>-plan.json

Adds `furniture` to the plan: kind (a name from shared/interiorFurniture.ts), at and size in sheet meters, turn in degrees
clockwise from the top of the sheet, and room. They are proposals: a drawing shows where pieces stand, not what they look
like, and it can be older than the photos. Self-check: tools/ready/rooms_selftest.py. Needs numpy and scipy.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import find_objects
from scipy.ndimage import label as components
from scipy.spatial import ConvexHull, QhullError, cKDTree

PX = 40  # pixels per meter of the raster that finds closed outlines
STEP_M = 0.02  # spacing of the points strokes are turned into
EDGE_M = 0.41  # the sides of a table top are drawn with strokes at least this long
JOIN_M = 0.045  # strokes of one chair are at most this far apart
CHAIR_M, LOUNGE_M = (0.36, 0.8), 1.1  # shortest and longest side of a chair, and the longest of a lounge chair
SQUARE = 1.4  # longest over shortest side of anything with one seat
CHAIR_INK_M = 2.5  # a chair is drawn with at least this much line, a waste bin or a column with less
TOP_M, TOP_DEEP_M = (0.6, 3.2), (0.4, 1.3)  # sides of a table or desk top
FULL = 0.93  # share of its box a table top fills
REACH_M = 0.55  # a chair this close to a table faces it
SOFA_DEEP_M, SOFA_WIDE_M = (0.7, 1.05), (1.3, 2.7)
SOFA_INK = 1.5  # a sofa has cushions and arms drawn in it: this many times the length of its outline
ROUND_MISS_M = 0.015
SEAT_STROKE_M = 0.9  # chairs are drawn with strokes narrower than this
SWING_M = 0.65  # a quarter circle this wide is a door
WET_USES = ("X", "919")  # restrooms, and toilets inside dorm suites: restrooms.py reads their fixtures


def strokes(drawing, scale, words=("FURN", "CASE")):
    """The furniture strokes as point runs in meters, with their length. Equipment layers are left alone: a kitchen's
    sinks and racks look like chairs and desks."""
    names = {k: v for k, v in (drawing.get("cad") or {}).items()}
    lines, arcs = ([s for s in drawing[key] if any(word in names.get(str(s[-1]), "") for word in words)] for key in ("lines", "arcs"))
    out = []
    for x, y, u, v, *_ in lines:
        size = math.hypot(u - x, v - y) * scale
        if size > 1e-6:
            t = np.linspace(0, 1, max(2, math.ceil(size / STEP_M)))[:, None]
            out.append((np.array([[x, y]]) * scale * (1 - t) + np.array([[u, v]]) * scale * t, size))
    for x, y, start, end, r, *_ in arcs:
        sweep = (end - start) % (2 * math.pi) or 2 * math.pi
        if r * scale >= SWING_M and 1.2 < sweep < 2:
            continue
        t = np.linspace(start, start + sweep, max(3, math.ceil(sweep * r * scale / STEP_M)))
        out.append((np.column_stack((x + r * np.cos(t), y + r * np.sin(t))) * scale, sweep * r * scale))
    return out


def fitted_box(points):
    """The smallest rectangle round points: middle, unit direction of its first side, both sides."""
    hull = points[ConvexHull(points).vertices]
    best = None
    for a, b in zip(hull, np.roll(hull, -1, 0)):
        u = (b - a) / np.hypot(*(b - a))
        # A chair's box should follow its straight sides, so level ones win a near tie.
        v = np.array([-u[1], u[0]])
        p, q = points @ u, points @ v
        w, d = np.ptp(p), np.ptp(q)
        cost = w * d * (1 if min(abs(u)) < 0.02 else 1.03)
        if best is None or cost < best[0]:
            best = (cost, u * (p.min() + p.max()) / 2 + v * (q.min() + q.max()) / 2, u, w, d)
    return best[1:]


def turn_of(way):
    return round(math.degrees(math.atan2(way[0], way[1])) % 360, 1)


def table_tops(runs):
    """Closed rectangles between the longer strokes: desks and tables, also side by side ones that share an edge."""
    long = [p for p, size in runs if size >= EDGE_M]
    if not long:
        return []
    points = np.concatenate(long)
    low = points.min(0) - 0.2
    shape = np.ceil((points.max(0) + 0.2 - low) * PX).astype(int)
    grid = np.ones(shape, dtype=bool)
    grid[tuple(((points - low) * PX).astype(int).T)] = False
    ids, _ = components(grid)
    out = []
    for k, where in enumerate(find_objects(ids), 1):
        if max(s.stop - s.start for s in where) > (TOP_M[1] * 1.5) * PX:
            continue
        cells = np.argwhere(ids[where] == k)
        if len(cells) < TOP_M[0] * TOP_DEEP_M[0] * PX ** 2 * 0.8:
            continue
        at = (cells + [s.start for s in where] + 0.5) / PX + low
        middle, u, w, d = fitted_box(at)
        w, d = w + 1 / PX, d + 1 / PX
        if len(cells) / PX ** 2 < FULL * w * d:
            continue
        if w < d:
            u, w, d = np.array([-u[1], u[0]]), d, w
        if TOP_M[0] <= w <= TOP_M[1] and TOP_DEEP_M[0] <= d <= TOP_DEEP_M[1]:
            out.append({"at": middle, "along": u, "w": w + 1 / PX, "d": d + 1 / PX})
    return out


def round_box(points):
    """Middle and radius when the outermost points lie on one circle, all the way round."""
    x, y = points[ConvexHull(points).vertices].T
    a, b, c = np.linalg.lstsq(np.column_stack((x, y, np.ones(len(x)))), x * x + y * y, rcond=None)[0]
    radius = math.sqrt(max(c + (a * a + b * b) / 4, 0))
    turns = np.sort(np.arctan2(y - b / 2, x - a / 2))
    if len(x) < 12 or np.abs(np.hypot(x - a / 2, y - b / 2) - radius).max() > ROUND_MISS_M or np.diff(turns, append=turns[0] + 2 * math.pi).max() > 0.7:
        return None
    return a / 2, b / 2, radius


def groups(runs, longest):
    """Strokes no wider than `longest` gathered into pieces."""
    small = [p for p, _ in runs if np.ptp(p, axis=0).max() < longest]
    if not small:
        return []
    owner = np.concatenate([np.full(len(p), i) for i, p in enumerate(small)])
    points = np.concatenate(small)
    parent = np.arange(len(small))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    pairs = owner[cKDTree(points).query_pairs(JOIN_M, output_type="ndarray")]
    for key in np.unique(pairs.min(1).astype(np.int64) * len(small) + pairs.max(1)):
        parent[root(key // len(small))] = root(key % len(small))
    out = {}
    for i, p in enumerate(small):
        out.setdefault(root(i), []).append(p)
    return [np.concatenate(g) for g in out.values()]


def open_side(points, middle, u, w, d):
    """Which way a seat faces by its own drawing: its back is drawn with more lines than its front, so the ink leans that
    way. Agrees with the desk in front of 60 of the 61 desk chairs on Rand floor 2."""
    v = np.array([-u[1], u[0]])
    p, q = ((points - middle) @ u / w).mean(), ((points - middle) @ v / d).mean()
    return -u * np.sign(p) if abs(p) > abs(q) else -v * np.sign(q)


def faced(top, at):
    """The direction from a seat to the nearest edge of a table top, and how far that edge is."""
    u, v = top["along"], np.array([-top["along"][1], top["along"][0]])
    p, q = (at - top["at"]) @ u, (at - top["at"]) @ v
    over, ahead = abs(p) - top["w"] / 2, abs(q) - top["d"] / 2
    if over <= ahead:
        return -v * np.sign(q), max(ahead, 0) if over <= 0.1 else math.inf
    return -u * np.sign(p), max(over, 0) if ahead <= 0.1 else math.inf


def on_edge(points, tops):
    """Whether a stroke is part of the outline of a table top, which would tie the chairs at it together."""
    for t in tops:
        v = np.array([-t["along"][1], t["along"][0]])
        p, q = np.abs((points - t["at"]) @ t["along"]) - t["w"] / 2, np.abs((points - t["at"]) @ v) - t["d"] / 2
        if (np.abs(np.maximum(p, q)) < 0.04).all():
            return True
    return False


def room_at(rooms, at):
    """The smallest room whose box a point is in."""
    around = [r for r in rooms if r["bbox"][0] <= at[0] <= r["bbox"][2] and r["bbox"][1] <= at[1] <= r["bbox"][3]]
    return min(around, key=lambda r: (r["bbox"][2] - r["bbox"][0]) * (r["bbox"][3] - r["bbox"][1]), default=None)


def pieces(drawing, plan):
    scale = plan["metersPerSheetUnit"]
    runs = strokes(drawing, scale)
    if not runs:
        return []
    tops = table_tops(runs)
    out, seats = [], []
    everything = cKDTree(np.concatenate([p for p, _ in runs]))
    furnished = lambda at: everything.query(at)[0] < 1
    add = lambda kind, at, turn, size: out.append({"kind": kind, "at": [round(float(v), 3) for v in at], "turn": turn, "size": [round(float(v), 2) for v in size]})
    circles = {}
    for x, y, start, end, radius, *_ in drawing["arcs"]:
        if 0.15 <= radius * scale <= 1:
            key = tuple(round(k * scale, 2) for k in (x, y, radius))
            circles[key] = circles.get(key, 0) + ((end - start) % (2 * math.pi) or 2 * math.pi)
    rounds = []
    for x, y, radius in sorted((c for c, sweep in circles.items() if sweep > 6), key=lambda c: -c[2]):
        if furnished((x, y)) and all(math.dist((x, y), c[:2]) > c[2] for c in rounds):
            rounds.append((x, y, radius))
    for points in groups([k for k in runs if not on_edge(k[0], tops)], SEAT_STROKE_M):
        size = np.ptp(points, axis=0).max()
        if not CHAIR_M[0] * 0.8 <= size <= 2:
            continue
        try:
            whole, (middle, u, w, d) = round_box(points), fitted_box(points)
        except QhullError:
            continue
        if whole and len(points) * STEP_M > SOFA_INK * 2 * math.pi * whole[2]:
            seats.append(("loungeChair", points, middle, u, w, d))
        elif whole:
            rounds.append(whole)
        elif len(points) * STEP_M >= CHAIR_INK_M and min(w, d) >= CHAIR_M[0] and max(w, d) <= min(LOUNGE_M, SQUARE * min(w, d)):
            seats.append(("chair" if max(w, d) <= CHAIR_M[1] else "armchair", points, middle, u, w, d))
    for points in groups(runs, SOFA_WIDE_M[1]):
        if np.ptp(points, axis=0).max() > SOFA_WIDE_M[1] * 1.2 or np.ptp(points, axis=0).max() < SOFA_DEEP_M[0]:
            continue
        try:
            middle, u, w, d = fitted_box(points)
        except QhullError:
            continue
        inside = [t for t in tops if math.dist(t["at"], middle) < 0.4 * max(w, d)]
        if SOFA_DEEP_M[0] <= min(w, d) <= SOFA_DEEP_M[1] and SOFA_WIDE_M[0] <= max(w, d) <= SOFA_WIDE_M[1] and not inside and len(points) * STEP_M >= SOFA_INK * 2 * (w + d):
            seats.append(("sofa", points, middle, u, w, d))
    # Chairs round a table look like one big piece.
    seats = [s for s in seats if s[0] != "sofa" or not any(t is not s and math.dist(t[2], s[2]) < 0.9 for t in seats)
             and not any(math.dist(c[:2], s[2]) < 0.6 for c in rounds)]
    for x, y, radius in rounds:
        if not any(math.dist((x, y), s[2]) < 0.3 for s in seats):
            add("stool" if radius < 0.23 else "roundTable", (x, y), 0, (2 * radius,))
    # A closed outline with a seat's drawing over it is the seat itself, or a sofa when it is long.
    tops = [t for t in tops if not any(math.dist(t["at"], s[2]) < 0.15 for s in seats)]
    for kind, points, middle, u, w, d in seats:
        way = open_side(points, middle, u, w, d)
        near = min((faced(t, middle) for t in tops), key=lambda f: f[1], default=(None, math.inf))
        if near[1] <= REACH_M and kind == "chair":
            way = near[0]
        across = (w, d) if abs(way @ u) < 0.5 else (d, w)
        add(kind, middle, turn_of(way), across)
    for t in tops:
        v = np.array([-t["along"][1], t["along"][0]])
        users = [s for s in seats if s[0] == "chair" and faced(t, s[2])[1] <= REACH_M]
        side = sum(np.sign((s[2] - t["at"]) @ v) for s in users)
        add("table", t["at"], turn_of(v * (1 if side >= 0 else -1)), (t["w"], t["d"]))
    kept = []
    rooms = [r for r in plan["rooms"] if r.get("bbox")]
    for piece in out:
        room = room_at(rooms, piece["at"])
        if room and not str(room["use"]).startswith(WET_USES):
            kept.append({**piece, "room": room["id"]})
    return kept


def main(argv):
    if len(argv) != 2:
        raise SystemExit(__doc__)
    from restrooms import fixtures  # it builds on this module

    source, target = map(Path, argv)
    plan, drawing = json.loads(target.read_text()), json.loads(source.read_text())
    plan["furniture"] = pieces(drawing, plan) + fixtures(drawing, plan)
    target.write_text(json.dumps(plan, separators=(",", ":")))
    kinds = {}
    for piece in plan["furniture"]:
        kinds[piece["kind"]] = kinds.get(piece["kind"], 0) + 1
    print(f"furniture drawn: {kinds or 'none, the drawing has no furniture layer or restroom symbols'}")


if __name__ == "__main__":
    main(sys.argv[1:])
