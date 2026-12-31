"""Reads toilets, urinals, sinks and stalls off the drawing, for furniture.py.

Only what is drawn as a clear symbol of the right size, in a restroom, with its back to a wall. Counters need a row of
faucets inside an outline, stalls a partition on each side and a door leaf in front. Sheets that leave the symbols out
(all of Sarratt) give none. Self-check: tools/ready/rooms_selftest.py.
"""
import math

import numpy as np
from scipy.spatial import ConvexHull, QhullError

from furniture import WET_USES, fitted_box, groups, room_at, strokes, turn_of

FIXTURES, FURNITURE = ("EQPM", "FIXT", "PFIX", "PLMB"), ("FURN",)
NEAR_M = 1.0  # strokes this far outside a restroom are still looked at
TOILET_M = (0.33, 0.47), (0.58, 0.86)  # width and depth, from the wall to the front of the bowl
BASIN_M = (0.38, 0.65), (0.28, 0.52)  # urinals and wall sinks: width and depth
SQUARE_FILL = 0.94  # a sink fills this much of its box, a urinal has a rounded front
INK_M = 1.5  # a fixture is drawn with at least this much line
WALL_M, GAP_M = 0.8, (-0.2, 0.2)  # shortest line that can be a wall, and how far behind the symbol it lies
MARK_M, FAUCET_M = 0.15, 0.25  # a faucet is a few marks this small, this close together
PITCH_M = (0.5, 1.3)  # from one basin or stall to the next
COUNTER_M = (0.4, 0.8)  # depth of a counter
PARTITION_M, HALF_STALL_M, STALL_DEEP_M = 1.0, (0.3, 1.1), (1.2, 2.2)
LEAF_M = (0.5, 1.0)
SAME_STALL = 0.2  # neighbors this close in width make one row


class Lines:
    """The straight strokes of any layer as segments in meters."""

    def __init__(self, segments):
        self.a, self.b = segments[:, :2], segments[:, 2:]
        self.size = np.hypot(*(self.b - self.a).T)
        self.along = (self.b - self.a) / np.maximum(self.size, 1e-9)[:, None]

    def ahead(self, at, way, shortest, spare=0.05):
        """Distances from a point to the lines that cross its path `way` square on, on either side of it."""
        side = np.array([-way[1], way[0]])
        p, q = (self.a - at) @ side, (self.b - at) @ side
        square = (np.abs(self.along @ way) < 0.05) & (self.size >= shortest) & (np.minimum(p, q) < spare) & (np.maximum(p, q) > -spare)
        return ((self.a[square] + self.b[square]) / 2 - at) @ way


def hull_share(points, w, d):
    return ConvexHull(points).volume / (w * d)


def backed(lines, middle, ways):
    """The way a fixture faces: away from the wall that is right behind it. `ways` are directions with the half depth."""
    best = None
    for way, half in ways:
        gaps = [g for g in -lines.ahead(middle, way, WALL_M) - half if GAP_M[0] <= g <= GAP_M[1]]
        if gaps and (best is None or min(map(abs, gaps)) < best[0]):
            best = min(map(abs, gaps)), way
    return best and best[1]


def symbols(runs, lines):
    out = []
    for points in groups(runs, 1.0):
        if len(points) * 0.02 < INK_M:
            continue
        try:
            middle, u, w, d = fitted_box(points)
            share = hull_share(points, w, d)
        except (QhullError, ZeroDivisionError):
            continue
        if w > d:
            u, w, d = np.array([-u[1], u[0]]), d, w  # u runs along the shorter side
        v = np.array([-u[1], u[0]])
        if TOILET_M[0][0] <= w <= TOILET_M[0][1] and TOILET_M[1][0] <= d <= TOILET_M[1][1] and share < SQUARE_FILL:
            way = backed(lines, middle, [(v, d / 2), (-v, d / 2)])
            kind, size = "toilet", (w, d)
        elif BASIN_M[1][0] <= w <= BASIN_M[1][1] and BASIN_M[0][0] <= d <= BASIN_M[0][1]:
            way = backed(lines, middle, [(u, w / 2), (-u, w / 2)] + ([(v, d / 2), (-v, d / 2)] if d < 1.2 * w else []))
            kind, size = ("sink" if share >= SQUARE_FILL else "urinal"), (d, w) if way is not None and abs(way @ u) > 0.5 else (w, d)
        else:
            continue
        if way is not None:
            out.append({"kind": kind, "at": middle, "way": way, "size": size})
    return out


def linked(points, reach):
    """Indices of points gathered into sets whose neighbors are within reach."""
    left, out = set(range(len(points))), []
    while left:
        todo, found = [left.pop()], []
        while todo:
            i = todo.pop()
            found.append(i)
            near = {j for j in left if math.dist(points[i], points[j]) <= reach}
            left -= near
            todo += near
        out.append(found)
    return out


def counters(runs, lines, taken, rooms):
    marks = [np.mean(g, axis=0) for g in groups(runs, MARK_M)]
    marks = [m for m in marks if all(math.dist(m, t["at"]) > 0.55 for t in taken)]
    faucets = [np.mean([marks[i] for i in s], axis=0) for s in linked(marks, FAUCET_M) if len(s) >= 3 and np.ptp([marks[i] for i in s], axis=0).max() < 2 * FAUCET_M]
    homes = [room_at(rooms, f) for f in faucets]
    out = []
    for room, at in [(r, np.array(f)[s]) for r in rooms if (f := [f for f, h in zip(faucets, homes) if h is r]) for s in linked(f, PITCH_M[1])]:
        middle = (at.min(0) + at.max(0)) / 2
        if len(at) < 2:
            continue
        along = np.linalg.svd(at - at.mean(0))[2][0]
        spots, off = np.sort((at - middle) @ along), np.ptp((at - middle) @ np.array([-along[1], along[0]]))
        if off > 0.1 or np.diff(spots).min() < PITCH_M[0]:
            continue
        way = np.array([-along[1], along[0]])
        box = room["bbox"]
        way = way if (np.array([box[0] + box[2], box[1] + box[3]]) / 2 - middle) @ way > 0 else -way  # into the room
        reach = lines.ahead(middle, way, np.ptp(spots), 0)
        front, back = [r for r in reach if r > 0.05], [r for r in reach if r < -0.05]
        if not front or not back or not COUNTER_M[0] <= min(front) - max(back) <= COUNTER_M[1]:
            continue
        depth = min(front) - max(back)
        wide = np.ptp(spots) / (len(at) - 1) * len(at)
        out.append({"kind": "sinkCounter", "at": middle + way * (min(front) + max(back)) / 2, "way": way, "size": (wide, depth), "count": len(at)})
    return out


def stalls(toilets, lines):
    found = []
    for t in toilets:
        way, side = t["way"], np.array([-t["way"][1], t["way"][0]])
        back = t["at"] - way * t["size"][1] / 2
        lateral = lines.ahead(t["at"], side, PARTITION_M)
        left, right = [s for s in lateral if -HALF_STALL_M[1] <= s <= -HALF_STALL_M[0]], [s for s in lateral if HALF_STALL_M[0] <= s <= HALF_STALL_M[1]]
        if not left or not right:
            continue
        low, high = max(left), min(right)
        # The door: a leaf drawn ajar between the partitions, in front of the bowl.
        mid = (lines.a + lines.b) / 2 - back
        off, out = mid @ side, mid @ way
        leaf = (lines.size >= LEAF_M[0]) & (lines.size <= LEAF_M[1]) & (off > low) & (off < high) & (out > STALL_DEEP_M[0]) & (out < STALL_DEEP_M[1]) & (np.abs(lines.along @ way) > 0.1) & (np.abs(lines.along @ way) < 0.6)
        if leaf.any():
            found.append({"at": back + side * (low + high) / 2, "way": way, "side": side, "wide": high - low, "deep": float(np.median(out[leaf]))})
    out = []
    for row in linked([s["at"] for s in found], HALF_STALL_M[1] * 2):
        row = sorted((found[i] for i in row), key=lambda s: tuple(np.round(s["way"], 1)) + (s["at"] @ s["side"],))
        runs = []
        for s in row:
            last = runs[-1][-1] if runs else None
            wide = np.mean([k["wide"] for k in runs[-1]]) if runs else 0
            if last and last["way"] @ s["way"] > 0.99 and abs((s["at"] - last["at"]) @ s["way"]) < 0.2 and math.dist(s["at"], last["at"]) < (last["wide"] + s["wide"]) / 2 + 0.15 and abs(s["wide"] - wide) <= SAME_STALL * wide:
                runs[-1].append(s)
            else:
                runs.append([s])
        for run in runs:
            first, last, deep = run[0], run[-1], float(np.median([s["deep"] for s in run]))
            low, high = first["at"] @ first["side"] - first["wide"] / 2, last["at"] @ first["side"] + last["wide"] / 2
            at = first["at"] + first["side"] * ((low + high) / 2 - first["at"] @ first["side"]) + first["way"] * deep / 2
            out.append({"kind": "stalls", "at": at, "way": first["way"], "size": (high - low, deep), "count": len(run)})
    return out


def fixtures(drawing, plan):
    scale = plan["metersPerSheetUnit"]
    rooms = [r for r in plan["rooms"] if r.get("bbox")]
    wet = [r["bbox"] for r in rooms if str(r["use"]).startswith(WET_USES)]
    near = lambda x, y: any(b[0] - NEAR_M <= x * scale <= b[2] + NEAR_M and b[1] - NEAR_M <= y * scale <= b[3] + NEAR_M for b in wet)
    here = {**drawing, "lines": [s for s in drawing["lines"] if near((s[0] + s[2]) / 2, (s[1] + s[3]) / 2) or near(s[0], s[1])], "arcs": [s for s in drawing["arcs"] if near(s[0], s[1])]}
    if not here["lines"]:
        return []
    lines = Lines(np.array([s[:4] for s in here["lines"]], dtype=float) * scale)
    drawn, furnished = strokes(here, scale, FIXTURES), strokes(here, scale, FURNITURE)
    found = symbols(drawn, lines) + symbols(furnished, lines)
    found += counters(drawn, lines, found, rooms) + stalls([f for f in found if f["kind"] == "toilet"], lines)
    out = []
    for f in found:
        room = room_at(rooms, f["at"] + f["way"] * f["size"][1] / 2)  # by its front: the boxes of two restrooms back to back overlap
        if room and str(room["use"]).startswith(WET_USES):
            out.append({"kind": f["kind"], "at": [round(float(v), 3) for v in f["at"]], "turn": turn_of(f["way"]), "size": [round(float(v), 2) for v in f["size"]], **({"count": f["count"]} if "count" in f else {}), "room": room["id"]})
    return out
