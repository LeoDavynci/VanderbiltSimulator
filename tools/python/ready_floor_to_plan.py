#!/usr/bin/env python3
"""
Convert a Ready floor dump (see tools/ready/dump.js) into a metric floor plan.

    python3 -I tools/python/ready_floor_to_plan.py data/ready/ebi-f2-geom.json data/ready/ebi-f2-plan.json

Input is in the viewer's sheet coordinates. Output is meters in the sheet's own frame
(x east, y north, no world registration) and an overlay PNG next to it. Steps:
1. Rasterize wall layers, label the closed regions, scan scale until region areas match room areas.
2. Identify regions from manual pins, printed room numbers whose area agrees (when tools/ready/image_labels.py has been
   run), Ready objects, label positions or unambiguous areas.
3. Merge doubled wall faces into centrelines, find door swings (arcs) and window gaps.

Pure functions where possible so they can be tested. Only numpy is required.
"""
from __future__ import annotations

import collections
import json
import re
import runpy
import os
import math
import struct
import sys
import zlib
from pathlib import Path

import numpy as np

SHEET_W, SHEET_H = 11.0, 8.5
WALL_LAYERS = (1, 2)  # hatch outlines and interior space boundaries
VOID_LAYER = 11
TEXT_CAD_LAYERS = ("A-SPAC-RMNO", "A-SPAC-LEAD", "A-ANNO-NPLT")
BOUNDARY_CAD_LAYERS = {"A-ANNO-PATT": 1, "A-SPAC-INTR": 2, "A-SPAC-OTBW": VOID_LAYER}
PX_PER_UNIT = 200
SF_TO_M2 = 0.09290304
CAL_TOL = 0.008  # calibration counts a region only when its area is within 0.8 percent of a room
MATCH_TOL = 0.02  # final region to room match, 2 percent
AREA_MIN_BOX_FILL = 0.4  # sparse non-corridor outlines can be stair or fixture fragments
MIN_REGION_PX = 40
DOOR_REACH_M = 1.2  # a door this close to a room's boundary counts as that room's door
DOOR_WIDTH_M = 0.9
FACE_GAP_MIN_M, FACE_GAP_MAX_M = 0.08, 0.6  # two faces this far apart are one thick wall
FACE_MIN_OVERLAP_M = 0.3
THIN_WALL_M = 0.09  # width given to a face with no partner
SINGLE_MIN_M = 0.6  # an unpaired face shorter than this is a jamb, casework or a tick, not a wall
WALL_NAMES = ("A-WALL-INTR", "A-WALL-EXTR")
CASEWORK_NEAR_M = 0.45  # an unpaired face farther than this from every room boundary line stands free in a room
CASEWORK_ON_BOUNDARY = 0.3  # and is casework when under this share of it lies near a boundary
CASEWORK_CLUSTER = (5.0, 16.0)  # a cluster of unpaired faces within this extent (m) and length (m) is a fixture
CRACK_MAX_M = 0.25  # a wall end this close to another wall along its own axis is a crack, not a door (doors are 0.6 m and up)
FILL_NEAR_M = 0.45  # a boundary stretch with no wall within this is a missing wall
FILL_MIN_M = 1.0  # shorter stretches are noise (jambs, line ends); measured after growing both ends to the walls they meet
PAINT_MIN_M = 0.25  # the same when the edges come from the screenshot's paint: shorter ones are column corners
SCRAP_M2 = 0.5  # the smallest closets are a little larger
FILL_CORE_M = 0.35  # a stretch needs this much length that is itself beyond FILL_NEAR_M of any wall
FILL_OPENING_M = 2.5  # a gap this short between two collinear walls is a doorway, not a missing wall
FILL_THICK_M = 0.09  # inferred walls are thin partitions
FILL_MERGE_M = 0.6  # boundary lines of two neighbouring rooms, or both faces of a thick undrawn wall, this close are one wall
ROOM_WALL_M = 0.3  # wall band grown outward from each room face; gaps up to twice this between two rooms fill solid
HALL_STUB_M = 0.12  # hallway wall thinner than this is a stub and is dropped
HALL_MIN_AREA_M2 = 0.15  # hallway wall pieces smaller than this are dropped
COMMUNITY_WORDS = ("LOUNGE", "STUDY SPACE", "KITCHEN", "LIVING ROOM")  # room types built in full, with their windows
HALL_DOOR_MERGE_M = 1.5
HALL_FACE_M = 0.6  # wall within this of a hallway counts as the hallway face
HALL_REACH_PX = 30  # a room with no hallway door looks this far (1.6 m) for a hallway to cut one into
RECT_CARVE_MAX_M2 = 150.0  # a pinned rectangle may cut a toilet out of a region up to this size
PIN_CLOSE_M = (1.2, 1.6, 2.0, 2.4)  # extra wall growth tried for a pinned room whose pocket did not close
PIN_MAX_RATIO = 3.0  # a pinned region more than this many times the room area is background, not the room
LABEL_SEEK_PX = 12  # pixels around a label point searched for its region (12 px is 0.66 m)
LABEL_AREA_RATIO = (0.5, 2.0)
OBJECT_REGION_IOU = 0.85
EXTRA_ROOM_M2 = (1.5, 150.0)  # an unmatched region this size, not touching the sheet edge, still gets walls (stairs, shafts, baths)
DOOR_CUT_M = (0.9, 0.35)  # door opening: width along the wall, then reach to either side across it
SAME_HINGE_M = 0.05
PLACE_M, SAME_WALL_M = (0.45, 0.6), 0.1  # as in planFloor.ts: how far across and along a door looks for its wall, and pieces joined as one
LEAF_NEAR_M = 0.15  # an inferred wall this close to an open door leaf, and no longer, is the leaf
LEAF_M = (0.5, 1.4)  # door leaf length
LEAF_TURN, LEAF_TURN_MAX = 0.5, 1.8  # how far its swing is drawn turning (radians): some are drawn half open
DOOR_FIND_M = 0.6  # a door must lie this close to a room wall to be cut
OPENING_GAP_M = (0.9, 4.5)  # a gap this wide between two collinear drawn wall ends is a cased opening (jamb notch to jamb notch)
OPENING_LANE_M = 0.12  # the two wall ends must lie on the same line within this
OPENING_CORNER_M = 0.3  # an opening end this close to a cross wall counts as at a corner
OPENING_STUB_M = 0.9  # and is pulled back by this much so the frame keeps a stub of wall
SAMPLE_CLEAR_M = 0.6  # a room's point keeps this far from its walls when the room is wide enough
SLANT_PX = 4  # a straight stretch of a room's edge this close to a slanted wall at both ends is a step of its staircase
PARTITION_PX = 2  # a partition shows up in the paint within this many raster pixels of a room's edge
CURVED_WALL_UNITS = 0.25  # boundary arcs with a larger radius (sheet units) are walls, smaller ones are door swings
SHAPED_JOIN_M = 0.25  # the same when room shapes come from the screenshot, which already draws the junctions
FURNITURE_M = 1.2  # strokes and scraps this far across with the same room on both sides are furniture
LABEL_AGREE_UNITS = 0.05  # the stroke and screenshot readers must put a number within this of each other
CORRIDOR_JOIN_M = 3.0  # gaps up to this between two corridor regions are one hallway (a junction, a hairline gap), not a wall
OPENING_MIN_WALL = 0.5  # an opening needs at least this share of its length to be wall in the mask, else there is nothing to open
STRAY_WALL_MIN_M = 0.4  # a drawn wall this long, far from every room wall, is a wall of a room the outlines missed
STRAY_WALL_FAR_M = 0.4
DIAG_WIN_NEAR_M = 1.0  # A-DOOR lines this close to a 45 degree wall face and parallel to it make its window
DIAG_WIN_MARGIN_M = 0.15
WINDOW_WALL_M = 0.5  # a window must sit this close to a wall
POCKET_CORE_M2 = 0.05  # a pocket core (after growing the walls) at least this big counts
POCKET_MIN_M2 = 2.0  # and the pocket, grown back, must be at least this big to be a room
POCKET_FILL_M = 1.2  # notches up to twice this wide in a pocket room are filled
POCKET_CLOSE_M = 0.8  # drawn walls are grown this much to bridge door gaps when looking for closed pockets
STRAY_WALL_THICK_M = 0.12
DOOR_SKY_M = 3.0  # a door whose far side is outside and has no room this close leads outdoors
STRAY_WALL_END_M = 0.7  # and both its ends must touch a room wall within this
OPENING_REACH_M = 0.45  # an opening clears the room wall band this far to either side of its line (the band sits off the drawn line), then walls that meet the opening from the side are put back as far as the line
SNAP_MIN_UNITS = 0.0015  # a line off the 0, 45, 90 degree directions by more than this (sheet units, about 1.6 cm) is replaced by an elbow
RING_TOL_PX = 1.0  # how far traced wall outlines may stray from straight 0, 45, 90 degree runs (pixels, 5.5 cm)
DLW_SMALL_M = (0.2, 0.55)  # narrow window panes drawn on the door layer are this wide
DLW_GROUP_M = (1.2, 3.0)  # and sit inside a door layer frame this wide with no swing
WALL_REACH_M = 0.35  # reach across a wall: thick walls are drawn as a double line about 0.3 m apart
MIN_SHARED_M = 1.0  # shared wall must fit a door plus a little jamb
MAX_NEIGHBOUR_M2 = 400.0  # larger regions are courtyards or the outside, never a door target
SKIP_USES = ("W02",)  # elevators are entered from their lobby, not through a bedroom style door
CORRIDOR_USES = ("940", "W06")
COMMON_USES = ("9004P", "938", "650", "930")  # suite common rooms, living rooms, lounges


def rasterize(lines, layers, px=PX_PER_UNIT, thick=1, bounds=None):
    """Binary wall grid, True where a wall line passes. y is flipped so row 0 is the top."""
    x0, y0, x1, y1 = bounds or (0, 0, int(SHEET_W * px) + 1, int(SHEET_H * px) + 1)
    w, h = x1 - x0, y1 - y0
    g = np.zeros((h, w), dtype=bool)
    for ax, ay, bx, by, layer, *_ in lines:
        if layer not in layers:
            continue
        n = int(max(abs(bx - ax), abs(by - ay)) * px) + 1
        t = np.linspace(0, 1, n + 1)
        xs = np.rint((ax + (bx - ax) * t) * px).astype(int) - x0
        ys = np.rint((SHEET_H - (ay + (by - ay) * t)) * px).astype(int) - y0
        ok = (xs >= 0) & (xs < w) & (ys >= 0) & (ys < h)
        g[ys[ok], xs[ok]] = True
    if thick:
        for _ in range(thick):  # close hairline gaps between segments
            g = g | np.roll(g, 1, 0) | np.roll(g, -1, 0) | np.roll(g, 1, 1) | np.roll(g, -1, 1)
    return g


def boundary_lines(lines, cad):
    """Return boundary geometry tagged by role, independently of the viewer's layer numbering."""
    if not cad:
        return [line for line in lines if line[4] in (*WALL_LAYERS, VOID_LAYER)]
    return [(*line[:4], role, *line[5:]) for line in lines
            if (role := BOUNDARY_CAD_LAYERS.get(cad.get(str(line[6])))) is not None]


def label_regions(walls):
    """Connected open regions (4-connected) via row runs and union find. Returns labels, areas in px."""
    h, w = walls.shape
    free = ~walls
    parent: list[int] = []

    def find(a: int) -> int:
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    labels = np.zeros((h, w), dtype=np.int32)
    prev: list[tuple[int, int, int]] = []
    for y in range(h):
        row = free[y]
        d = np.diff(np.concatenate(([0], row.view(np.int8), [0])))
        starts, ends = np.where(d == 1)[0], np.where(d == -1)[0]
        cur = []
        for s, e in zip(starts, ends):
            parent.append(len(parent))
            rid = len(parent) - 1
            labels[y, s:e] = rid + 1
            for ps, pe, pid in prev:
                if ps < e and s < pe:
                    a, b = find(pid), find(rid)
                    if a != b:
                        parent[a] = b
            cur.append((s, e, rid))
        prev = cur
    roots = np.array([find(i) for i in range(len(parent))], dtype=np.int32)
    labels = np.where(labels > 0, roots[labels - 1] + 1, 0)
    return labels


def region_stats(labels):
    ids, counts = np.unique(labels[labels > 0], return_counts=True)
    return {int(i): int(c) for i, c in zip(ids, counts)}


def _hits(px_counts, areas, mpu, tol, px=PX_PER_UNIT):
    m2 = px_counts * (mpu / px) ** 2
    if not len(areas):
        return 0
    i = np.searchsorted(areas, m2)
    near = np.minimum(np.abs(areas[np.minimum(i, len(areas) - 1)] - m2),
                      np.abs(areas[np.maximum(i - 1, 0)] - m2))
    return int(np.sum(near / np.maximum(m2, 1e-9) < tol))


def calibrate(region_px, room_sf, px=PX_PER_UNIT):
    """Scan meters per sheet unit until many region areas land on a room area.
    Returns (m_per_unit, hits, chance) where chance is the median hit count over the scan."""
    areas = np.array(sorted(room_sf)) * SF_TO_M2
    pxs = np.array([c for c in region_px.values() if c >= MIN_REGION_PX], dtype=float)
    coarse = [(float(m), _hits(pxs, areas, m, CAL_TOL, px)) for m in np.arange(5.0, 40.0, 0.02)]
    chance = float(np.median([h for _, h in coarse]))
    m0 = max(coarse, key=lambda t: t[1])[0]
    fine = [(float(m), _hits(pxs, areas, m, CAL_TOL, px)) for m in np.arange(m0 - 0.1, m0 + 0.1, 0.002)]
    best = max(fine, key=lambda t: t[1])
    return best[0], best[1], chance


def match_rooms(region_px, rooms, mpu, px=PX_PER_UNIT, skip_regions=(), skip_rooms=()):
    """Area alone identifies a room only when both candidates are unique within the tolerance."""
    by_room, by_region = collections.defaultdict(list), collections.defaultdict(list)
    for rid, c in region_px.items():
        if c < MIN_REGION_PX or rid in skip_regions:
            continue
        m2 = c * (mpu / px) ** 2
        for ri, r in enumerate(rooms):
            sf = r.get("polySqft")
            if sf and ri not in skip_rooms:
                err = abs(sf * SF_TO_M2 - m2) / m2
                if err < MATCH_TOL:
                    by_room[ri].append(rid)
                    by_region[rid].append((ri, err))
    out, ambiguous = {}, {}
    for ri, rids in by_room.items():
        rid = rids[0]
        if len(rids) == len(by_region[rid]) == 1:
            out[rid] = by_region[rid][0]
        else:
            ambiguous[ri] = rids
    return out, ambiguous


def handle_key(value):
    if isinstance(value, str) and re.fullmatch(r"[0-9a-fA-F]+", value.strip()):
        return value.strip().upper().lstrip("0") or None
    return None


def valid_point(point):
    return (isinstance(point, (list, tuple)) and len(point) == 2
            and all(isinstance(v, (int, float)) and math.isfinite(v) for v in point))


def point_region(labels, point):
    if not valid_point(point):
        return 0
    x, y = round(point[0] * PX_PER_UNIT), round((SHEET_H - point[1]) * PX_PER_UNIT)
    return int(labels[y, x]) if 0 <= y < labels.shape[0] and 0 <= x < labels.shape[1] else 0


def region_sample(labels, rid, mpu):
    """A point well inside the region, near its middle, and its bounding box. Both in sheet meters."""
    ys, xs = np.nonzero(labels == rid)
    core = np.pad(labels[ys.min():ys.max() + 1, xs.min():xs.max() + 1] == rid, 1)
    for _ in range(round(SAMPLE_CLEAR_M / mpu * PX_PER_UNIT)):  # an L shaped room has its middle on a wall
        smaller = ~_grow(~core, 1)
        if not smaller.any():
            break
        core = smaller
    cy, cx = (v + low - 1 for v, low in zip(np.nonzero(core), (ys.min(), xs.min())))
    k = np.argmin((cy - ys.mean()) ** 2 + (cx - xs.mean()) ** 2)
    inside = [round(cx[k] / PX_PER_UNIT * mpu, 3), round((SHEET_H - cy[k] / PX_PER_UNIT) * mpu, 3)]
    bbox = [xs.min() / PX_PER_UNIT, SHEET_H - ys.max() / PX_PER_UNIT,
            xs.max() / PX_PER_UNIT, SHEET_H - ys.min() / PX_PER_UNIT]
    return inside, [round(v * mpu, 3) for v in bbox]


def outline_regions(lines, labels, stats):
    """An object boundary must enclose the same region in its own geometry and the floor."""
    xs = [line[i] for line in lines for i in (0, 2)]
    ys = [line[i] for line in lines for i in (1, 3)]
    x0, x1 = math.floor(min(xs) * PX_PER_UNIT) - 1, math.ceil(max(xs) * PX_PER_UNIT) + 2
    y0 = math.floor((SHEET_H - max(ys)) * PX_PER_UNIT) - 1
    y1 = math.ceil((SHEET_H - min(ys)) * PX_PER_UNIT) + 2
    local = label_regions(rasterize(lines, WALL_LAYERS, thick=0, bounds=(x0, y0, x1, y1)))
    outside = local[0, 0]
    # Use the same pixel frame even when an object's outline reaches the sheet edge.
    y, x = np.nonzero((local != 0) & (local != outside))
    if not len(x):
        return set()
    y, x = y + y0, x + x0
    inside = (y >= 0) & (x >= 0) & (y < labels.shape[0]) & (x < labels.shape[1])
    ids, counts = np.unique(labels[y[inside], x[inside]], return_counts=True)
    return {int(rid) for rid, n in zip(ids, counts) if rid in stats
            and n / (stats[rid] + len(x) - n) >= OBJECT_REGION_IOU}


def ready_object_regions(dump, rooms, boundaries, labels, stats, mpu):
    """Resolve CAD handles only through the viewer's external ID map."""
    external = collections.defaultdict(set)
    for ext, db in dump.get("externalIds", {}).items():
        if (key := handle_key(ext)) and isinstance(db, int) and db > 0:
            external[key].add(db)
    if not external:
        return {}
    fields = ("objectHandle", "hatchObjectHandle", "roomTextHandle")
    owners = collections.defaultdict(set)
    for ri, room in enumerate(rooms):
        for field in fields:
            key = handle_key(room.get(field))
            if len(external.get(key, ())) == 1:
                owners[next(iter(external[key]))].add(ri)
    outlines, strokes = collections.defaultdict(list), collections.defaultdict(list)
    for line in boundaries:
        if line[6] in owners and line[4] in WALL_LAYERS:
            outlines[line[6]].append(line)
    for line in dump["lines"]:
        if line[6] in owners:
            strokes[line[6]].append(line)
    candidates = collections.defaultdict(set)
    for ri, room in enumerate(rooms):
        for field in fields:
            dbs = external.get(handle_key(room.get(field)), ())
            if len(dbs) != 1:
                continue
            db = next(iter(dbs))
            if field == "roomTextHandle" and db in strokes:
                xs = [line[i] for line in strokes[db] for i in (0, 2)]
                ys = [line[i] for line in strokes[db] for i in (1, 3)]
                rid = point_region(labels, [(min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2])
                area = (room.get("polySqft") or 0) * SF_TO_M2
                if rid in stats and (not area or LABEL_AREA_RATIO[0] <= stats[rid] * (mpu / PX_PER_UNIT) ** 2 / area <= LABEL_AREA_RATIO[1]):
                    candidates[ri].add(rid)
            elif db in outlines:
                candidates[ri].update(outline_regions(outlines[db], labels, stats))
    return candidates


def merge_collinear(segs, tol=0.02):
    """Merge axis aligned segments (meters) lying on the same line and touching or overlapping.
    Other angles pass through unchanged. segs: (x1, y1, x2, y2, layer)."""
    keep, hor, ver = [], {}, {}
    for x1, y1, x2, y2, l in segs:
        if abs(y1 - y2) < tol * 0.5 and abs(x1 - x2) > tol:
            hor.setdefault((round(y1 / tol), l), []).append(sorted((x1, x2)))
        elif abs(x1 - x2) < tol * 0.5 and abs(y1 - y2) > tol:
            ver.setdefault((round(x1 / tol), l), []).append(sorted((y1, y2)))
        elif math.hypot(x2 - x1, y2 - y1) > tol:
            keep.append((x1, y1, x2, y2, l))

    def runs(spans):
        spans.sort()
        out = [list(spans[0])]
        for a, b in spans[1:]:
            if a <= out[-1][1] + tol:
                out[-1][1] = max(out[-1][1], b)
            else:
                out.append([a, b])
        return out

    for (k, l), spans in hor.items():
        for a, b in runs(spans):
            keep.append((a, k * tol, b, k * tol, l))
    for (k, l), spans in ver.items():
        for a, b in runs(spans):
            keep.append((k * tol, a, k * tol, b, l))
    return keep


def find_doors(arcs, mpu, lo=0.65, hi=1.25, turn=(1.4, 1.75)):
    """Door swings are quarter circles of door width radius (layer 4 on EBI, shared with text, but text
    arcs are far smaller). Returns hinge, radius, span in meters."""
    out = []
    for cx, cy, a0, a1, rad, layer, *_ in arcs:
        r = rad * mpu
        span = (a1 - a0) % (2 * math.pi)  # a swing can cross the zero angle
        if lo <= r <= hi and turn[0] <= span <= turn[1]:
            out.append({"hinge": [round(cx * mpu, 3), round(cy * mpu, 3)], "radius": round(r, 3),
                        "from": round(a0, 4), "to": round(a1, 4), "layer": layer})
    return out


def drop_curved_seats(doors):
    """Three or more quarter arcs around one point are curved seating or a stair, not a door leaf."""
    return [d for d in doors if len({o["radius"] for o in doors if math.dist(o["hinge"], d["hinge"]) < SAME_HINGE_M}) < 3]


def cut_inferred(walls, gaps):
    """Take measured doorless gaps, (axis, at, a, b), out of inferred walls. Drawn walls already stop there."""
    out = []
    for w in walls:
        axis = "h" if w[1] == w[3] else "v"
        pieces = [(w[0], w[2]) if axis == "h" else (w[1], w[3])] if w[5] == 2 else []
        for ax, at, a, b, *_ in gaps if pieces else ():
            if ax == axis and abs(at - (w[1] if axis == "h" else w[0])) <= FILL_NEAR_M:
                pieces = [q for lo, hi in pieces for q in ((lo, min(hi, a)), (max(lo, b), hi)) if q[1] - q[0] > 0.01]
        out += [[lo, w[1], hi, w[1], *w[4:]] if axis == "h" else [w[0], lo, w[0], hi, *w[4:]] for lo, hi in pieces] if w[5] == 2 else [w]
    return out


def open_far_faces(walls, doors):
    """Open the other face of a thick wall behind each door, (axis, at, a, b). The nearest wall line is left whole: the
    door itself is placed in that one."""
    for axis, at, a, b in doors:
        side = 1 if axis == "h" else 0
        near = [w[side] for w in walls if w[side] == w[side + 2] and abs(w[side] - at) <= PLACE_M[0]
                and min(w[1 - side], w[3 - side]) <= b + PLACE_M[1] and max(w[1 - side], w[3 - side]) >= a - PLACE_M[1]]
        line = min(near, key=lambda v: abs(v - at), default=at)
        far = [w for w in walls if w[5] == 2 and w[side] == w[side + 2] and SAME_WALL_M < abs(w[side] - line) and abs(w[side] - at) <= DOOR_FIND_M]
        walls = [w for w in walls if w not in far] + [w for f in far for w in cut_inferred([f], [(axis, f[side], a, b)])]
    return walls


def drop_open_leaves(walls, leaves, doors):
    """Remove inferred walls that are only a door leaf drawn standing open. leaves: hinge x, y, length, and the angles its
    swing starts and ends at. doors: (axis, at, a, b). A real wall beside an open door is longer than the leaf."""
    spans = []
    for x, y, length, *turns in leaves:
        for turn in turns:
            dx, dy = length * math.cos(turn), length * math.sin(turn)
            axis = "h" if abs(dx) > abs(dy) else "v"
            at, along, end = (y, x, x + dx) if axis == "h" else (x, y, y + dy)
            shut = any(ax == axis and abs(at - d) <= DOOR_FIND_M and a <= (along + end) / 2 <= b for ax, d, a, b in doors)
            if min(abs(dx), abs(dy)) < LEAF_NEAR_M and not shut:
                spans.append((axis, at, min(along, end) - LEAF_NEAR_M, max(along, end) + LEAF_NEAR_M))
    return [w for w in walls if w[5] != 2 or not any(
        (abs(w[1] - w[3]) < 1e-6 and abs(w[1] - at) <= LEAF_NEAR_M and lo <= min(w[0], w[2]) and max(w[0], w[2]) <= hi) if axis == "h" else
        (abs(w[0] - w[2]) < 1e-6 and abs(w[0] - at) <= LEAF_NEAR_M and lo <= min(w[1], w[3]) and max(w[1], w[3]) <= hi) for axis, at, lo, hi in spans)]


def find_windows(lines, mpu, wall_layers=(1, 2, 4), glaze_layers=(7,), lo=0.5, hi=3.5, reach=0.8):
    """Windows are long thin sash lines (A-FLOR-EQPM, viewer layer 7 on EBI) lying along a wall.
    Parallel sash lines of one window are clustered into one box. Returns dicts in meters:
    axis 'x' runs along x (a, b are x, at is y), axis 'y' the other way."""
    def axis_of(x1, y1, x2, y2, tol=1e-4):
        if abs(y1 - y2) < tol and abs(x1 - x2) > tol:
            return "x", y1, min(x1, x2), max(x1, x2)
        if abs(x1 - x2) < tol and abs(y1 - y2) > tol:
            return "y", x1, min(y1, y2), max(y1, y2)
        return None
    walls = {"x": [], "y": []}
    cands = {"x": [], "y": []}
    for x1, y1, x2, y2, layer, *_ in lines:
        a = axis_of(x1, y1, x2, y2)
        if not a:
            continue
        ax, at, lo_, hi_ = a
        at, lo_, hi_ = at * mpu, lo_ * mpu, hi_ * mpu
        if layer in wall_layers:
            walls[ax].append((at, lo_, hi_))
        elif layer in glaze_layers and lo <= hi_ - lo_ <= hi:
            cands[ax].append((at, lo_, hi_))
    out = []
    for ax in ("x", "y"):
        ws = np.array(walls[ax]) if walls[ax] else np.zeros((0, 3))
        on_wall = []
        for at, a, b in cands[ax]:
            if len(ws):
                near = (np.abs(ws[:, 0] - at) <= reach) & (np.minimum(ws[:, 2], b) - np.maximum(ws[:, 1], a) >= 0.5 * (b - a))
                if near.any():
                    on_wall.append((a, b, at))
        on_wall.sort()
        clusters = []  # each: [a, b, [ats]]
        for a, b, at in on_wall:
            for c in clusters:
                if abs(np.mean(c[2]) - at) <= 0.5 and min(b, c[1]) - max(a, c[0]) >= 0.3 * (b - a):
                    c[0], c[1] = min(c[0], a), max(c[1], b)
                    c[2].append(at)
                    break
            else:
                clusters.append([a, b, [at]])
        for a, b, ats in clusters:
            out.append({"axis": ax, "at": round(float(np.mean(ats)), 3), "a": round(a, 3), "b": round(b, 3), "lines": len(ats)})
    return out


def find_door_symbols(lines, arcs, cad, mpu, lo=0.6, hi=2.4, pad=0.08):
    """Cluster A-DOOR geometry (CAD layer name from `cad`, dbId to layer) into door symbols.
    Returns dicts in meters: centre, size (longest side) and swing (has a quarter circle arc).
    Fragments under `lo` are hardware and jamb details and are dropped."""
    prims = []
    for x1, y1, x2, y2, _, _, db in lines:
        if cad.get(str(db)) == "A-DOOR":
            prims.append(("L", (min(x1, x2) * mpu, min(y1, y2) * mpu, max(x1, x2) * mpu, max(y1, y2) * mpu), 0.0, 0.0))
    for cx, cy, a0, a1, r, _, _, db in arcs:
        if cad.get(str(db)) == "A-DOOR":
            rr = r * mpu
            prims.append(("A", (cx * mpu - rr, cy * mpu - rr, cx * mpu + rr, cy * mpu + rr), abs(a1 - a0), rr))
    parent = list(range(len(prims)))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    grid: dict[tuple[int, int], list[int]] = {}
    for i, (_, b, _, _) in enumerate(prims):
        seen = set()
        for gx in range(int((b[0] - pad) // 0.5), int((b[2] + pad) // 0.5) + 1):
            for gy in range(int((b[1] - pad) // 0.5), int((b[3] + pad) // 0.5) + 1):
                for j in grid.get((gx, gy), []):
                    if j not in seen:
                        seen.add(j)
                        o = prims[j][1]
                        if o[0] <= b[2] + pad and b[0] <= o[2] + pad and o[1] <= b[3] + pad and b[1] <= o[3] + pad:
                            parent[find(i)] = find(j)
                grid.setdefault((gx, gy), []).append(i)
    groups: dict[int, list[int]] = {}
    for i in range(len(prims)):
        groups.setdefault(find(i), []).append(i)
    out = []
    for g in groups.values():
        bx = (min(prims[i][1][0] for i in g), min(prims[i][1][1] for i in g), max(prims[i][1][2] for i in g), max(prims[i][1][3] for i in g))
        size = max(bx[2] - bx[0], bx[3] - bx[1])
        if lo <= size <= hi:
            swing = any(prims[i][0] == "A" and prims[i][3] >= 0.5 and 1.3 < prims[i][2] < 1.8 for i in g)
            out.append({"centre": [round((bx[0] + bx[2]) / 2, 3), round((bx[1] + bx[3]) / 2, 3)], "size": round(size, 2), "swing": swing})
    return out


def rooms_with_doors(labels, door_px, mpu, px=PX_PER_UNIT):
    """Region ids that have a known door within DOOR_REACH_M of their boundary."""
    reach = int(round(DOOR_REACH_M * px / mpu))
    has = set()
    for ix, iy in door_px:
        win = labels[max(0, iy - reach):iy + reach + 1, max(0, ix - reach):ix + reach + 1]
        has.update(int(v) for v in np.unique(win) if v > 0)
    return has


def plan_missing_doors(labels, region_room, door_px, mpu, px=PX_PER_UNIT):
    """Add a door to every matched room that has none within DOOR_REACH_M of its boundary.
    region_room: region id -> room dict (needs locType). door_px: (ix, iy) pixels of known doors.
    The door goes on the wall shared with the best neighbour: a corridor, then a suite common room,
    then any other region, at the middle of the shared stretch. A door serves both rooms it joins.
    Returns (added, ids that have a door after the rule)."""
    ppm = px / mpu  # pixels per meter
    h, w = labels.shape
    has = rooms_with_doors(labels, door_px, mpu, px)
    sizes = region_stats(labels)
    added = []
    for rid, room in region_room.items():
        if rid in has or room.get("locType") in SKIP_USES + CORRIDOR_USES:
            continue
        ys, xs = np.nonzero(labels == rid)
        y0, y1, x0, x1 = max(0, ys.min() - 4), min(h, ys.max() + 5), max(0, xs.min() - 4), min(w, xs.max() + 5)
        crop = labels[y0:y1, x0:x1]
        mask = crop == rid
        ring = mask.copy()
        for _ in range(max(3, int(round(WALL_REACH_M * ppm)))):  # reach the room on the other side of the wall
            ring = ring | np.roll(ring, 1, 0) | np.roll(ring, -1, 0) | np.roll(ring, 1, 1) | np.roll(ring, -1, 1)
        ring &= ~mask
        best = None
        for nid in np.unique(crop[ring]):
            nid = int(nid)
            if nid <= 0 or nid == rid or sizes.get(nid, 0) * (mpu / px) ** 2 > MAX_NEIGHBOUR_M2:
                continue
            ny, nx = np.nonzero(ring & (crop == nid))
            span = max(np.ptp(nx), np.ptp(ny)) / ppm
            if span < MIN_SHARED_M:
                continue
            use = (region_room.get(nid) or {}).get("locType")
            score = 3 if use in CORRIDOR_USES else 2 if use in COMMON_USES else 1
            if best is None or (score, span) > (best[0], best[1]):
                best = (score, span, nid, ny, nx)
        if best is None:
            continue
        _, span, nid, ny, nx = best
        has.update((rid, nid))  # a door serves both rooms it joins
        k = int(np.argsort(nx if np.ptp(nx) >= np.ptp(ny) else ny)[len(nx) // 2])  # middle of the shared stretch
        ix, iy = int(nx[k]) + x0, int(ny[k]) + y0
        added.append({"room": room.get("locationCode"), "to": (region_room.get(nid) or {}).get("locationCode"),
                      "at": [round(float(ix / px * mpu), 3), round(float((SHEET_H - iy / px) * mpu), 3)],
                      "axis": "x" if np.ptp(nx) >= np.ptp(ny) else "y", "width": DOOR_WIDTH_M, "sharedM": round(float(span), 2)})
    return added, has


def collapse_walls(lines, cad, mpu, layers=(3, 4)):
    """Collapse drawn wall faces (double lines) into centrelines with a thickness.
    Uses CAD layer names (WALL_NAMES) when `cad` is given, else viewer layers `layers`.
    Returns [x1, y1, x2, y2, thickness, paired] in meters; unpaired faces get THIN_WALL_M and paired 0.
    Axis aligned faces are paired; other angles pass through unpaired."""
    keep = (lambda l, db: cad.get(str(db)) in WALL_NAMES) if cad else (lambda l, db: l in layers)
    segs = [(x1 * mpu, y1 * mpu, x2 * mpu, y2 * mpu, 0) for x1, y1, x2, y2, l, _, db in lines if keep(l, db)]
    out = []
    faces = {"x": [], "y": []}
    for x1, y1, x2, y2, _ in merge_collinear(segs):
        if abs(y1 - y2) < 1e-6:
            faces["x"].append((y1, min(x1, x2), max(x1, x2)))
        elif abs(x1 - x2) < 1e-6:
            faces["y"].append((x1, min(y1, y2), max(y1, y2)))
        elif math.hypot(x2 - x1, y2 - y1) >= SINGLE_MIN_M:
            out.append([round(x1, 3), round(y1, 3), round(x2, 3), round(y2, 3), THIN_WALL_M, 0])
    for ax, fs in faces.items():
        fs.sort()
        cands = []
        for i, (at_i, a_i, b_i) in enumerate(fs):
            for j in range(i + 1, len(fs)):
                at_j, a_j, b_j = fs[j]
                if at_j - at_i > FACE_GAP_MAX_M:
                    break
                lo, hi = max(a_i, a_j), min(b_i, b_j)
                if at_j - at_i >= FACE_GAP_MIN_M and hi - lo >= FACE_MIN_OVERLAP_M:
                    cands.append((hi - lo, i, j, lo, hi))
        used: list[list[tuple[float, float]]] = [[] for _ in fs]
        clear = lambda k, lo, hi: all(hi <= u0 + 0.05 or lo >= u1 - 0.05 for u0, u1 in used[k])
        for _, i, j, lo, hi in sorted(cands, reverse=True):
            if clear(i, lo, hi) and clear(j, lo, hi):
                used[i].append((lo, hi))
                used[j].append((lo, hi))
                at, t = (fs[i][0] + fs[j][0]) / 2, fs[j][0] - fs[i][0]
                out.append([round(v, 3) for v in ((lo, at, hi, at) if ax == "x" else (at, lo, at, hi))] + [round(t, 3), 1])
        for k, (at, a, b) in enumerate(fs):
            cur = a
            for u0, u1 in sorted(used[k]) + [(b, b)]:
                if u0 - cur >= SINGLE_MIN_M:
                    out.append([round(v, 3) for v in ((cur, at, u0, at) if ax == "x" else (at, cur, at, u0))] + [THIN_WALL_M, 0])
                cur = max(cur, u1)
    return out


def drop_casework(walls, boundary_mask, mpu, px=PX_PER_UNIT):
    """Split axis aligned unpaired walls into (walls, casework). Casework is either free standing
    (under CASEWORK_ON_BOUNDARY of its length near a room boundary line) or part of a small cluster made
    only of unpaired faces (counters, sink boxes). Paired (thick) walls and diagonals always stay."""
    ppm = px / mpu
    near = boundary_mask.copy()
    for _ in range(int(round(CASEWORK_NEAR_M * ppm))):
        near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
    h, w = near.shape

    def on_boundary(wl):
        n = max(int(math.hypot(wl[2] - wl[0], wl[3] - wl[1]) * ppm), 2)
        t = np.linspace(0, 1, n)
        xs = ((wl[0] + (wl[2] - wl[0]) * t) / mpu * px).astype(int)
        ys = ((SHEET_H - (wl[1] + (wl[3] - wl[1]) * t) / mpu) * px).astype(int)
        ok = (xs >= 0) & (xs < w) & (ys >= 0) & (ys < h)
        return float(near[ys[ok], xs[ok]].mean()) if ok.any() else 0.0

    cand = [i for i, wl in enumerate(walls)
            if not wl[5] and (abs(wl[0] - wl[2]) < 1e-6 or abs(wl[1] - wl[3]) < 1e-6)]
    drop = {i for i in cand if on_boundary(walls[i]) < CASEWORK_ON_BOUNDARY}
    parent = {i: i for i in cand}

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    box = lambda wl: (min(wl[0], wl[2]) - 0.1, min(wl[1], wl[3]) - 0.1, max(wl[0], wl[2]) + 0.1, max(wl[1], wl[3]) + 0.1)
    grid: dict[tuple[int, int], list[int]] = {}
    for i in cand:
        b = box(walls[i])
        seen = set()
        for gx in range(int(b[0] // 1), int(b[2] // 1) + 1):
            for gy in range(int(b[1] // 1), int(b[3] // 1) + 1):
                for j in grid.get((gx, gy), []):
                    if j not in seen:
                        seen.add(j)
                        o = box(walls[j])
                        if o[0] <= b[2] and b[0] <= o[2] and o[1] <= b[3] and b[1] <= o[3]:
                            parent[find(i)] = find(j)
                grid.setdefault((gx, gy), []).append(i)
    groups: dict[int, list[int]] = {}
    for i in cand:
        groups.setdefault(find(i), []).append(i)
    for g in groups.values():
        xs = [walls[i][k] for i in g for k in (0, 2)]
        ys = [walls[i][k] for i in g for k in (1, 3)]
        length = sum(math.hypot(walls[i][2] - walls[i][0], walls[i][3] - walls[i][1]) for i in g)
        if len(g) >= 2 and max(max(xs) - min(xs), max(ys) - min(ys)) <= CASEWORK_CLUSTER[0] and length <= CASEWORK_CLUSTER[1]:
            drop.update(g)
    return [wl for i, wl in enumerate(walls) if i not in drop], [wl for i, wl in enumerate(walls) if i in drop]


def resolve_overlaps(walls, eps=0.01):
    """Make parallel walls disjoint so nothing is counted twice. Per axis:
    1. an unpaired face lying inside a paired wall's footprint is a leftover face of it: cut away where they overlap;
    2. overlapping walls merge into one band over each stretch, spanning the union of their footprints.
    Footprint = centreline plus or minus half the thickness. Diagonals pass through. Returns new walls."""
    out = [w for w in walls if abs(w[0] - w[2]) >= 1e-6 and abs(w[1] - w[3]) >= 1e-6]
    for ax in ("h", "v"):
        items = []  # at, a, b, t, paired
        for w in walls:
            if ax == "h" and abs(w[1] - w[3]) < 1e-6 and abs(w[0] - w[2]) >= 1e-6:
                items.append((w[1], min(w[0], w[2]), max(w[0], w[2]), w[4], w[5]))
            elif ax == "v" and abs(w[0] - w[2]) < 1e-6 and abs(w[1] - w[3]) >= 1e-6:
                items.append((w[0], min(w[1], w[3]), max(w[1], w[3]), w[4], w[5]))
        paired = [i for i in items if i[4]]
        step1 = list(paired)
        for at, a, b, t, _ in (i for i in items if not i[4]):
            cuts = sorted((max(a, pa), min(b, pb)) for pat, pa, pb, pt, _ in paired
                          if abs(pat - at) < (pt + t) / 2 - eps and min(b, pb) - max(a, pa) > 0)
            cur = a
            for c0, c1 in cuts + [(b, b)]:
                if c0 - cur >= SINGLE_MIN_M:
                    step1.append((at, cur, c0, t, 0))
                cur = max(cur, c1)
        step1.sort()
        parent = list(range(len(step1)))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for i, (at, a, b, t, _) in enumerate(step1):
            for j in range(i + 1, len(step1)):
                at2, a2, b2, t2, _ = step1[j]
                if at2 - at > 1.2:
                    break
                if at2 - at < (t + t2) / 2 - eps and min(b, b2) - max(a, a2) > 0.05:
                    parent[find(i)] = find(j)
        groups: dict[int, list[tuple]] = {}
        for i, it in enumerate(step1):
            groups.setdefault(find(i), []).append(it)
        for g in groups.values():
            cuts = sorted({v for it in g for v in (it[1], it[2])})
            runs: list[list[float]] = []  # lo, hi, a, b, paired
            for x0, x1 in zip(cuts, cuts[1:]):
                act = [it for it in g if it[1] <= x0 + 1e-9 and it[2] >= x1 - 1e-9]
                if not act:
                    continue
                lo, hi = min(it[0] - it[3] / 2 for it in act), max(it[0] + it[3] / 2 for it in act)
                pr = int(any(it[4] for it in act))
                if runs and abs(runs[-1][0] - lo) < eps and abs(runs[-1][1] - hi) < eps and abs(runs[-1][3] - x0) < 1e-9 and runs[-1][4] == pr:
                    runs[-1][3] = x1
                else:
                    runs.append([lo, hi, x0, x1, pr])
            for lo, hi, x0, x1, pr in runs:
                at = (lo + hi) / 2
                out.append([round(v, 3) for v in ((x0, at, x1, at) if ax == "h" else (at, x0, at, x1))] + [round(hi - lo, 3), pr])
    return out


def close_cracks(walls, max_gap=CRACK_MAX_M, embed=0.01):
    """Extend each axis aligned wall end along its own axis to the nearest wall footprint within max_gap, so
    corners and T junctions close. Only the end moves, never sideways; ends with nothing ahead stay free.
    Walls are [x1, y1, x2, y2, thickness, paired]. Returns (walls, number of ends extended)."""
    rects, kind = [], []
    for w in walls:
        t = w[4] / 2
        if abs(w[1] - w[3]) < 1e-6 and abs(w[0] - w[2]) >= 1e-6:
            rects.append((min(w[0], w[2]), w[1] - t, max(w[0], w[2]), w[1] + t))
            kind.append("h")
        elif abs(w[0] - w[2]) < 1e-6 and abs(w[1] - w[3]) >= 1e-6:
            rects.append((w[0] - t, min(w[1], w[3]), w[0] + t, max(w[1], w[3])))
            kind.append("v")
        else:
            rects.append((w[0], w[1], w[0], w[1]))
            kind.append("d")
    grid: dict[tuple[int, int], list[int]] = {}
    for k, r in enumerate(rects):
        for gx in range(int((r[0] - 0.6) // 1), int((r[2] + 0.6) // 1) + 1):
            for gy in range(int((r[1] - 0.6) // 1), int((r[3] + 0.6) // 1) + 1):
                grid.setdefault((gx, gy), []).append(k)
    out, n = [], 0
    for k, w in enumerate(walls):
        w = list(w)
        horiz = abs(w[1] - w[3]) < 1e-6 and abs(w[0] - w[2]) >= 1e-6
        vert = abs(w[0] - w[2]) < 1e-6 and abs(w[1] - w[3]) >= 1e-6
        if not (horiz or vert):
            out.append(w)
            continue
        t = w[4] / 2
        for mi, oi in ((0, 2), (2, 0)) if horiz else ((1, 3), (3, 1)):  # coordinate index of this end, of the other end
            sign = 1 if w[mi] > w[oi] else -1
            ex, ey = (w[mi], w[1]) if horiz else (w[0], w[mi])
            best, hit, touching = None, -1, False
            for j in grid.get((int(ex // 1), int(ey // 1)), []):
                if j == k:
                    continue
                r = rects[j]
                if horiz:
                    if not (r[1] < ey + t and r[3] > ey - t):
                        continue  # not in the wall's lane
                    gap = (r[0] - ex) if sign > 0 else (ex - r[2])
                else:
                    if not (r[0] < ex + t and r[2] > ex - t):
                        continue
                    gap = (r[1] - ey) if sign > 0 else (ey - r[3])
                if -0.5 < gap <= 1e-6:
                    touching = True  # already in contact, so this end is closed: never push it through
                elif 1e-6 < gap <= max_gap and (best is None or gap < best):
                    best, hit = gap, j
            if best is not None and not touching:
                # two collinear walls facing each other both extend, so each takes half the gap
                step = best / 2 if kind[hit] == kind[k] else best
                w[mi] = round(w[mi] + sign * (step + embed), 3)
                n += 1
        out.append(w)
    return out, n


def fill_boundary_gaps(walls, boundaries, layers=WALL_LAYERS, painted=False):
    """Add a thin wall (paired = 2, inferred) along axis aligned room boundary stretches on `layers` that have
    no wall within FILL_NEAR_M. Two rooms draw the same wall as two boundary lines; they become one wall.
    Returns (walls + inferred, number added). Boundaries are [x1, y1, x2, y2, layer] in meters.
    painted: the boundaries are painted room edges and doorways are measured separately, so a short piece beside a door is a
    wall, a gap between two walls is not taken for a doorway, and a cross wall does not stand in for one along the edge.
    They run with their room on the right, so two of them are one wall only when the rooms face each other across it."""
    least, core = (PAINT_MIN_M, PAINT_MIN_M) if painted else (FILL_MIN_M, FILL_CORE_M)
    foot = []
    for w in walls:
        t = w[4] / 2 + FILL_NEAR_M
        foot.append((min(w[0], w[2]) - t, min(w[1], w[3]) - t, max(w[0], w[2]) + t, max(w[1], w[3]) + t, w))
    grid: dict[tuple[int, int], list[int]] = {}
    for i, f in enumerate(foot):
        for gx in range(int(f[0] // 1), int(f[2] // 1) + 1):
            for gy in range(int(f[1] // 1), int(f[3] // 1) + 1):
                grid.setdefault((gx, gy), []).append(i)

    def near_wall(x, y, ax):
        for i in grid.get((int(x // 1), int(y // 1)), []):
            f = foot[i]
            if not (f[0] <= x <= f[2] and f[1] <= y <= f[3]):
                continue
            w = f[4]
            if abs(w[0] - w[2]) < 1e-6 or abs(w[1] - w[3]) < 1e-6:
                if painted and (ax == "h") != (abs(w[1] - w[3]) < 1e-6):
                    continue
                return True
            vx, vy = w[2] - w[0], w[3] - w[1]  # diagonal: the box is loose, so test distance to the segment
            u = max(0.0, min(1.0, ((x - w[0]) * vx + (y - w[1]) * vy) / (vx * vx + vy * vy)))
            if math.hypot(x - w[0] - u * vx, y - w[1] - u * vy) <= w[4] / 2 + FILL_NEAR_M:
                return True
        return False

    runs = []  # (axis, at, a, b, which way along the other axis the room's outside is)
    for b in boundaries:
        if b[4] not in layers:
            continue
        horiz, vert = abs(b[1] - b[3]) < 1e-3, abs(b[0] - b[2]) < 1e-3
        if horiz == vert:
            continue
        at = (b[1] + b[3]) / 2 if horiz else (b[0] + b[2]) / 2
        lo, hi = sorted((b[0], b[2]) if horiz else (b[1], b[3]))
        out = (1 if b[2] > b[0] else -1) if horiz else (-1 if b[3] > b[1] else 1)
        n = max(int((hi - lo) / 0.1), 1)
        start = None
        for i in range(n + 1):
            c = lo + (hi - lo) * min(i, n - 0.5) / n if i < n else None
            gap = c is not None and not near_wall(*((c, at) if horiz else (at, c)), "h" if horiz else "v")
            if gap and start is None:
                start = c
            if (not gap) and start is not None:
                end = c if c is not None else hi
                if end - start >= core:
                    runs.append(("h" if horiz else "v", at, start, end, out))
                start = None
            elif gap and i == n - 1 and start is not None:
                if hi - start >= core:
                    runs.append(("h" if horiz else "v", at, start, hi, out))
                start = None
    def collinear_at(ax, at, x):  # a wall in the same lane with an end within reach of x
        for w in walls:
            if ax == "h" and abs(w[1] - w[3]) < 1e-6 and abs(w[1] - at) < max(w[4] / 2, 0.1):
                if min(abs(w[0] - x), abs(w[2] - x)) <= FILL_NEAR_M + 0.1 and min(w[0], w[2]) - 0.2 <= x <= max(w[0], w[2]) + 0.2 + FILL_NEAR_M:
                    return True
            if ax == "v" and abs(w[0] - w[2]) < 1e-6 and abs(w[0] - at) < max(w[4] / 2, 0.1):
                if min(abs(w[1] - x), abs(w[3] - x)) <= FILL_NEAR_M + 0.1 and min(w[1], w[3]) - 0.2 <= x <= max(w[1], w[3]) + 0.2 + FILL_NEAR_M:
                    return True
        return False

    grown = []
    for ax, at, a, b, out in runs:
        pt = lambda c: (c, at, ax) if ax == "h" else (at, c, ax)
        if near_wall(*pt(a - 0.1)):
            a -= FILL_NEAR_M  # the stretch stopped because a wall came within reach: close the corner
        if near_wall(*pt(b + 0.1)):
            b += FILL_NEAR_M
        if b - a < least:
            continue
        if not painted and b - a <= FILL_OPENING_M and collinear_at(ax, at, a) and collinear_at(ax, at, b):
            continue
        grown.append((ax, at, a, b, out))
    runs = sorted(grown, key=lambda r: r[3] - r[2], reverse=True)
    kept: list[tuple] = []
    for ax, at, a, b, out in runs:  # longest first; cut the parts a neighbour parallel line already covers
        segs = [(a, b)]
        for ax2, at2, a2, b2, out2 in kept:
            if ax2 == ax and abs(at2 - at) <= FILL_MERGE_M and (not painted or abs(at2 - at) <= FILL_THICK_M or out == -out2 == np.sign(at2 - at)):
                segs = [q for lo, hi in segs for q in ((lo, min(hi, a2)), (max(lo, b2), hi)) if q[1] - q[0] > 0.01]
        kept += [(ax, at, lo, hi, out) for lo, hi in segs if hi - lo >= least]
    add = [[lo, at, hi, at, FILL_THICK_M, 2] if ax == "h" else [at, lo, at, hi, FILL_THICK_M, 2] for ax, at, lo, hi, _ in kept]
    return list(walls) + [[round(v, 3) for v in w] for w in add], len(add)


def straight_runs(ring, slack=1):
    """Horizontal and vertical stretches of a pixel ring as (x0, y0, x1, y1) in its direction of travel. A stretch may
    wander `slack` pixels sideways, so the notch at each doorway of a wall starts a new one instead of moving the wall."""
    ring = np.array(ring + ring[:1])
    step = np.sign(np.diff(ring, axis=0))
    cut = np.flatnonzero(np.any(np.diff(step, axis=0), axis=1)) + 1
    corners = ring[np.concatenate(([0], cut, [len(ring) - 1]))]
    out = []
    for axis in (0, 1):
        run = None  # direction, side coordinate, start, end, longest piece, its side coordinate
        for a, b in [*zip(corners, corners[1:]), (None, None)]:
            if a is not None and a[axis] != b[axis]:
                way, side, size = np.sign(b[axis] - a[axis]), a[1 - axis], abs(b[axis] - a[axis])
                if run and run[0] == way and abs(side - run[1]) <= slack:
                    run[3] = b[axis]
                    if size > run[4]:
                        run[4:] = size, side
                    continue
                following = [way, side, a[axis], b[axis], size, side]
            elif a is not None and abs(b[1 - axis] - a[1 - axis]) <= slack:
                continue
            else:
                following = None
            if run:
                out.append((run[2], run[5], run[3], run[5]) if axis == 0 else (run[5], run[2], run[5], run[3]))
            run = following
    return [tuple(int(v) for v in r) for r in out]


def shape_edges(labels, regions, bare, mpu, px=PX_PER_UNIT, slanted=None):
    """Axis aligned edges of the given regions that have a wall behind them, as boundary segments in meters.
    `bare` marks plain room paint: two rooms with nothing but paint across their edge are open to each other.
    slanted: (functions of slanted.py, the faces of diagonal and curved walls in pixels), which are left out."""
    out = []
    for rid in regions:
        ys, xs = np.nonzero(labels == rid)
        x0, y0 = xs.min(), ys.min()
        shape = labels[y0:ys.max() + 1, x0:xs.max() + 1] == rid
        rings, leaning = trace_rings(shape), []
        if slanted:
            box = np.array([(x0, y0), (xs.max(), ys.max())]) + ((-SLANT_PX,) * 2, (SLANT_PX,) * 2)
            leaning = [line for line in slanted[1] if (line.max(0) >= box[0]).all() and (line.min(0) <= box[1]).all()]
        outer = max((abs(ring_area(ring)) for ring in rings), default=0)
        for ring in rings:
            # A hole in a room is a column or furniture (another room has edges of its own), and so is a scrap of floor.
            least = PAINT_MIN_M if abs(ring_area(ring)) == outer and len(ys) * (mpu / px) ** 2 >= SCRAP_M2 else FILL_MIN_M
            for ax, ay, bx, by in straight_runs(ring):
                length = max(abs(bx - ax), abs(by - ay))
                if length < least / mpu * px or any(slanted[0]["nearest"](line, [(x0 + ax, y0 + ay), (x0 + bx, y0 + by)])[0].max() <= SLANT_PX for line in leaning):
                    continue
                t = (np.arange(length) + 0.5) / length
                nx, ny = np.sign(by - ay), -np.sign(bx - ax)  # the room is on the right of travel, so this points out of it
                walled = np.zeros(len(t), dtype=bool)
                for reach in np.arange(0.5 - PARTITION_PX, PARTITION_PX):
                    y, x = (np.clip(np.floor(v).astype(int), 0, n - 1) for v, n in (
                        (y0 + ay + (by - ay) * t + ny * reach, labels.shape[0]), (x0 + ax + (bx - ax) * t + nx * reach, labels.shape[1])))
                    walled |= ~bare[y, x]
                ends = np.flatnonzero(np.diff(np.concatenate(([0], walled.astype(np.int8), [0]))))
                for a, b in zip(ends[::2], ends[1::2]):
                    x = [(x0 + ax + (bx - ax) * k / length) / px * mpu for k in (a, b)]
                    y = [(SHEET_H - (y0 + ay + (by - ay) * k / length) / px) * mpu for k in (a, b)]
                    out.append((x[0], y[0], x[1], y[1], WALL_LAYERS[1]))
    return out


def _grow(mask, n):
    """Dilate n pixels, alternating 4 and 8 neighbours so the reach is roughly round."""
    m = mask.copy()
    for i in range(n):
        g = m.copy()
        g[1:] |= m[:-1]
        g[:-1] |= m[1:]
        g[:, 1:] |= m[:, :-1]
        g[:, :-1] |= m[:, 1:]
        if i % 2:
            g[1:, 1:] |= m[:-1, :-1]
            g[1:, :-1] |= m[:-1, 1:]
            g[:-1, 1:] |= m[1:, :-1]
            g[:-1, :-1] |= m[1:, 1:]
        m = g
    return m


def mask_to_boxes(mask):
    """Exact cover of a boolean mask by rectangles (row runs merged downward). Boxes are (x0, y0, x1, y1) in px, ends exclusive."""
    boxes, open_ = [], {}
    h = mask.shape[0]
    for y in range(h + 1):
        row = mask[y] if y < h else np.zeros(mask.shape[1], dtype=bool)
        d = np.diff(np.concatenate(([0], row.view(np.int8), [0])))
        runs = set(zip(np.where(d == 1)[0].tolist(), np.where(d == -1)[0].tolist()))
        for key in [k for k in open_ if k not in runs]:
            boxes.append((key[0], open_.pop(key), key[1], y))
        for key in runs:
            open_.setdefault(key, y)
    return boxes


def room_walls(labels, keep, mpu, px=PX_PER_UNIT):
    """Walls from room outlines. Rooms in `keep` (region ids) are closed shapes; the wall is the band within ROOM_WALL_M
    outside them, so rooms cannot leak and a wall between two rooms is exactly the strip between their faces.
    Returns (wall mask, number of leaking room pixels). A leak is a room pixel with a free non-room neighbour
    (never wall), which is 0 by construction."""
    rooms = np.isin(labels, list(keep))
    band = _grow(rooms, max(1, int(round(ROOM_WALL_M / (mpu / px))))) & ~rooms
    # two kept regions that touch with no pixel between them (a room whose outline shares a line with its neighbour) get a wall along the contact
    touch = np.zeros(rooms.shape, bool)
    kept = np.isin(labels, list(keep))
    for sl_a, sl_b in (((slice(None), slice(0, -1)), (slice(None), slice(1, None))), ((slice(0, -1), slice(None)), (slice(1, None), slice(None)))):
        a_, b_ = labels[sl_a], labels[sl_b]
        m_ = (a_ != b_) & kept[sl_a] & kept[sl_b]
        touch[sl_a] |= m_
        touch[sl_b] |= m_
    band = band | _grow(touch, max(1, int(round(ROOM_WALL_M / (mpu / px) / 2))))
    free = ~band & ~rooms
    leak = 0
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb = np.roll(free, (dy, dx), (0, 1))
        leak += int(np.sum(rooms & nb))
    return band, leak


def outside_mask(wall, step=3):
    """Pixels reachable from the sheet edge without crossing a wall pixel (flood fill on a coarse grid)."""
    h, w = wall.shape
    coarse = ~wall[::step, ::step]
    ch, cw = coarse.shape
    seen = np.zeros_like(coarse)
    stack = [(y, x) for y in range(ch) for x in (0, cw - 1)] + [(y, x) for x in range(cw) for y in (0, ch - 1)]
    stack = [(y, x) for y, x in stack if coarse[y, x]]
    for y, x in stack:
        seen[y, x] = True
    while stack:
        y, x = stack.pop()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < ch and 0 <= nx < cw and coarse[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                stack.append((ny, nx))
    return np.kron(seen, np.ones((step, step), bool))[:h, :w]


def cut_doors(wall, centres, mpu, px=PX_PER_UNIT, log=None, outside=None, spaces=None):
    """Clear a door opening at each (cx, cy) in px. The wall direction is read from the wall pixels around the
    point. Returns the number of doors cut (and appends (horizontal, wall x px, wall y px) to log); doors with no wall within DOOR_FIND_M are skipped."""
    ppm = px / mpu
    along, across = int(DOOR_CUT_M[0] * ppm / 2), int(DOOR_CUT_M[1] * ppm)  # half width, reach across
    reach = int(DOOR_FIND_M * ppm)
    h, w = wall.shape
    cut = 0
    for cx, cy in centres:
        y0, y1, x0, x1 = max(cy - reach, 0), min(cy + reach + 1, h), max(cx - reach, 0), min(cx + reach + 1, w)
        ys, xs = np.nonzero(wall[y0:y1, x0:x1])
        if len(ys) == 0:
            continue
        k = np.argmin((ys + y0 - cy) ** 2 + (xs + x0 - cx) ** 2)
        wx, wy = int(xs[k] + x0), int(ys[k] + y0)  # nearest wall pixel
        r = along
        horiz = wall[max(wy - 2, 0):wy + 3, max(wx - r, 0):wx + r + 1].sum() >= wall[max(wy - r, 0):wy + r + 1, max(wx - 2, 0):wx + 3].sum()
        if outside is not None:  # a door joins two spaces: skip it when one side is the outdoors, open sky with no room within DOOR_SKY_M
            off = across + int(0.3 * ppm)
            far = int(DOOR_SKY_M * ppm)
            sides = ((-1, 0), (1, 0)) if horiz else ((0, -1), (0, 1))
            skip = False
            for sy_, sx_ in sides:
                py_, px_ = wy + sy_ * off, wx + sx_ * off
                if not (0 <= py_ < h and 0 <= px_ < w and outside[py_, px_]):
                    continue
                ys_ = [min(max(wy + sy_ * k, 0), h - 1) for k in range(off, far, 4)]
                xs_ = [min(max(wx + sx_ * k, 0), w - 1) for k in range(off, far, 4)]
                if not spaces[ys_, xs_].any():
                    skip = True
            if skip:
                continue
        if horiz:
            wall[max(wy - across, 0):wy + across + 1, max(wx - along, 0):wx + along + 1] = False
        else:
            wall[max(wy - along, 0):wy + along + 1, max(wx - across, 0):wx + across + 1] = False
        cut += 1
        if log is not None:
            log.append((horiz, wx, wy))
    return cut


def find_openings(walls, lo=OPENING_GAP_M[0], hi=OPENING_GAP_M[1], lane=OPENING_LANE_M):
    """Cased openings: two collinear drawn walls whose facing ends are lo to hi apart, with no drawn wall crossing the gap.
    The drawing marks them with small jamb notches at both ends and draws no wall between. Walls are
    [x1, y1, x2, y2, thickness, paired]; paired == 2 (inferred) is ignored. Returns (axis, at, a, b, thickness)."""
    ax_walls, diag = [], []
    for w in walls:
        if w[5] == 2:
            continue
        if abs(w[1] - w[3]) < 1e-6 and abs(w[0] - w[2]) >= 1e-6:
            ax_walls.append(("h", w[1], min(w[0], w[2]), max(w[0], w[2]), w[4]))
        elif abs(w[0] - w[2]) < 1e-6 and abs(w[1] - w[3]) >= 1e-6:
            ax_walls.append(("v", w[0], min(w[1], w[3]), max(w[1], w[3]), w[4]))
        else:
            diag.append((min(w[0], w[2]), min(w[1], w[3]), max(w[0], w[2]), max(w[1], w[3])))
    out = []
    for ax in ("h", "v"):
        L = sorted((a for a in ax_walls if a[0] == ax), key=lambda a: a[1])
        for i, (_, at, a0, a1, t) in enumerate(L):
            for j in range(i + 1, len(L)):
                _, at2, b0, b1, t2 = L[j]
                if at2 - at > lane:
                    break
                for first, second in (((a0, a1, t), (b0, b1, t2)), ((b0, b1, t2), (a0, a1, t))):
                    g0, g1 = first[1], second[0]
                    if not lo <= g1 - g0 <= hi:
                        continue
                    lane_at, th = (at + at2) / 2, max(t, t2)
                    crossed = any(o[0] != ax and g0 < o[1] < g1 and o[2] - 0.05 <= lane_at <= o[3] + 0.05 for o in ax_walls) or any(
                        o[0] == ax and abs(o[1] - lane_at) < th / 2 + 0.05 and o[2] < g1 and o[3] > g0 for o in ax_walls)
                    bay = any((d_[0] < g1 and d_[2] > g0 and d_[1] < lane_at + 1.5 and d_[3] > lane_at - 1.5) if ax == "h" else (d_[1] < g1 and d_[3] > g0 and d_[0] < lane_at + 1.5 and d_[2] > lane_at - 1.5) for d_ in diag)  # a bay or chamfer closes the gap
                    for o in ax_walls:  # an end that runs into a cross wall keeps a jamb stub of wall beside it
                        if o[0] != ax and o[2] - OPENING_CORNER_M <= lane_at <= o[3] + OPENING_CORNER_M:
                            if abs(o[1] - g1) < OPENING_CORNER_M and g1 - OPENING_STUB_M - g0 >= lo:
                                g1 -= OPENING_STUB_M
                            elif abs(o[1] - g0) < OPENING_CORNER_M and g1 - g0 - OPENING_STUB_M >= lo:
                                g0 += OPENING_STUB_M
                    if not crossed and not bay:
                        out.append((ax, round(lane_at, 3), round(g0, 3), round(g1, 3), round(th, 3)))
    return sorted(set(out))


_OCT = ((1, 0), (0, 1), (1, 1), (1, -1))


def snap_lines(lines, tol=SNAP_MIN_UNITS):
    """Keep endpoints (so rooms stay closed) but force every line onto 0, 45 or 90 degrees: a line off those
    directions becomes a 45 degree piece plus an axis piece. Lines are [x1, y1, x2, y2, layer, ...]."""
    out = []
    for ln in lines:
        x1, y1, x2, y2 = ln[:4]
        dx, dy = x2 - x1, y2 - y1
        a, b = abs(dx), abs(dy)
        dev = min(a, b, abs(a - b))  # distance from the nearest of the four directions, in the units of the larger side
        if dev <= tol:
            out.append(ln)
            continue
        m = min(a, b)  # 45 degree piece, then the rest along the axis
        mx, my = x1 + math.copysign(m, dx), y1 + math.copysign(m, dy)
        out.append([x1, y1, mx, my] + list(ln[4:]))
        out.append([mx, my, x2, y2] + list(ln[4:]))
    return out


def trace_rings(mask):
    """Boundary rings of a boolean mask as lists of integer pixel corners (x, y), pixel (x, y) spanning
    [x, x+1] by [y, y+1]. Interior lies on the right of travel, so outer rings run clockwise on screen."""
    h, w = mask.shape
    pad = np.zeros((h + 2, w + 2), dtype=bool)
    pad[1:-1, 1:-1] = mask
    edges: dict[tuple[int, int], list[tuple[int, int]]] = {}
    for dy, dx, sx, sy, ex, ey in ((-1, 0, 0, 0, 1, 0), (0, 1, 1, 0, 1, 1), (1, 0, 1, 1, 0, 1), (0, -1, 0, 1, 0, 0)):
        m = pad[1:-1, 1:-1] & ~np.roll(np.roll(pad, -dy, 0), -dx, 1)[1:-1, 1:-1]
        ys, xs = np.nonzero(m)
        for x, y in zip(xs.tolist(), ys.tolist()):
            edges.setdefault((x + sx, y + sy), []).append((x + ex, y + ey))
    rings = []
    while edges:
        start = next(iter(edges))
        ring, cur, prev_dir = [start], start, None
        while True:
            outs = edges[cur]
            if len(outs) > 1 and prev_dir is not None:  # a pinch: take the right turn so touching parts stay separate
                outs.sort(key=lambda o: ((o[0] - cur[0]) * -prev_dir[1] + (o[1] - cur[1]) * prev_dir[0]) * -1)
            nxt = outs.pop(0)
            if not outs:
                del edges[cur]
            prev_dir = (nxt[0] - cur[0], nxt[1] - cur[1])
            cur = nxt
            if cur == start and cur not in edges:
                break
            if cur == start:
                break
            ring.append(cur)
        rings.append(ring)
    return rings


def octilinear_ring(ring, tol=RING_TOL_PX):
    """Fit a closed pixel ring with straight runs at 0, 45 or 90 degrees. Each run is the longest stretch of ring points
    within `tol` of an octilinear line through its first point; corners are where consecutive run lines cross."""
    pts = [ring[i] for i in range(len(ring)) if True]
    # drop collinear points
    keep = [p for i, p in enumerate(pts) if (pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) != (pts[(i + 1) % len(pts)][0] - pts[i][0], pts[(i + 1) % len(pts)][1] - pts[i][1])]
    pts = keep if len(keep) >= 3 else pts
    n = len(pts)
    i0 = min(range(n), key=lambda i: (pts[i][0], pts[i][1]))
    pts = pts[i0:] + pts[:i0]
    runs, i = [], 0  # (point on line, direction index)
    while i < n:
        best = None
        for di, (ux, uy) in enumerate(_OCT):
            norm = math.hypot(ux, uy)
            j = i + 1
            while j <= n:
                px, py = pts[j % n]
                if abs((px - pts[i][0]) * uy - (py - pts[i][1]) * ux) / norm > tol:
                    break
                j += 1
            if best is None or j > best[0]:
                best = (j, di)
        j, di = best
        runs.append((pts[i], di))
        i = max(j - 1, i + 1)
    merged = [r for k, r in enumerate(runs) if r[1] != runs[k - 1][1]]  # same direction twice in a row is one run (the first line wins)
    if len(merged) < 3:
        return []  # a sliver one pixel wide, not a wall
    runs = merged
    out = []
    for k in range(len(runs)):
        (p1, d1), (p0, d0) = runs[k], runs[k - 1]
        u0, u1 = _OCT[d0], _OCT[d1]
        det = u0[0] * -u1[1] + u1[0] * u0[1]
        t = ((p1[0] - p0[0]) * -u1[1] + u1[0] * (p1[1] - p0[1])) / det
        out.append((p0[0] + t * u0[0], p0[1] + t * u0[1]))
    return out


def ring_area(r):
    return sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r))) / 2


def fill_rings(rings, shape):
    """Even odd raster fill of rings (pixel corner coordinates), to check a traced outline against its mask."""
    h, w = shape
    tog = np.zeros((h, w + 1), dtype=np.int8)
    for r in rings:
        for i in range(len(r)):
            (x0, y0), (x1, y1) = r[i - 1], r[i]
            if y0 == y1:
                continue
            ya, yb = (y0, y1) if y0 < y1 else (y1, y0)
            rows = np.arange(int(math.ceil(ya - 0.5)), int(math.ceil(yb - 0.5)))  # row centres inside the edge span
            if len(rows) == 0:
                continue
            xs = x0 + (x1 - x0) * ((rows + 0.5) - y0) / (y1 - y0)
            cols = np.clip(np.ceil(xs - 0.5).astype(int), 0, w)  # pixels whose centre lies right of the crossing
            ok = (rows >= 0) & (rows < h)
            np.add.at(tog, (rows[ok], cols[ok]), 1)
    return (np.cumsum(tog[:, :w], axis=1) % 2).astype(bool)


def diag_windows(edges, door_lines, near=DIAG_WIN_NEAR_M, margin=DIAG_WIN_MARGIN_M, min_len=0.2):
    """Windows on 45 degree wall faces (bay sides). edges and door_lines are (x1, y1, x2, y2) in meters. A face gets one
    window spanning the A-DOOR lines that run parallel to it within `near`, trimmed by `margin` at each end.
    Returns dicts with axis "d" and the window as line [x1, y1, x2, y2]."""
    out = []
    for x1, y1, x2, y2 in edges:
        ln = math.hypot(x2 - x1, y2 - y1)
        if ln < min_len + 2 * margin:
            continue
        ux, uy = (x2 - x1) / ln, (y2 - y1) / ln
        lo, hi, cnt = ln, 0.0, 0
        for a_, b_, c_, e_ in door_lines:
            sl = math.hypot(c_ - a_, e_ - b_)
            if sl < 0.15 or abs(ux * (e_ - b_) - uy * (c_ - a_)) > 0.08 * sl:
                continue
            if abs(-uy * ((a_ + c_) / 2 - x1) + ux * ((b_ + e_) / 2 - y1)) > near:
                continue
            t1, t2 = (a_ - x1) * ux + (b_ - y1) * uy, (c_ - x1) * ux + (e_ - y1) * uy
            lo, hi, cnt = min(lo, t1, t2), max(hi, t1, t2), cnt + 1
        lo, hi = max(lo, margin), min(hi, ln - margin)
        if cnt and hi - lo >= min_len:
            out.append({"axis": "d", "line": [round(x1 + ux * lo, 3), round(y1 + uy * lo, 3), round(x1 + ux * hi, 3), round(y1 + uy * hi, 3)], "lines": cnt, "source": "A-DOOR"})
    return out


def door_layer_windows(small, door_symbols):
    """Bay and tall narrow windows are drawn on A-DOOR as a frame (1.2 to 3 m, no swing) holding two or more narrow
    panes. Returns (windows, frames): windows in the layout of find_windows, frames the door symbols that are really these windows."""
    wins, frames = [], []
    for g in door_symbols:
        if g.get("swing") or not DLW_GROUP_M[0] <= g["size"] <= DLW_GROUP_M[1]:
            continue
        inside = [c for c in small if not c.get("swing") and DLW_SMALL_M[0] <= c["size"] <= DLW_SMALL_M[1]
                  and abs(c["centre"][0] - g["centre"][0]) <= g["size"] / 2 + 0.2 and abs(c["centre"][1] - g["centre"][1]) <= g["size"] / 2 + 0.2]
        if len(inside) < 2:
            continue
        xs, ys = [c["centre"][0] for c in inside], [c["centre"][1] for c in inside]
        horiz = max(xs) - min(xs) >= max(ys) - min(ys)
        frames.append(g)
        for c in inside:
            at, mid = (sum(ys) / len(ys), c["centre"][0]) if horiz else (sum(xs) / len(xs), c["centre"][1])
            wins.append({"axis": "x" if horiz else "y", "at": round(at, 3), "a": round(mid - c["size"] / 2, 3), "b": round(mid + c["size"] / 2, 3), "lines": 0, "source": "A-DOOR"})
    return wins, frames


def write_png(path, w, h, px):
    raw = b"".join(b"\x00" + bytes(px[y * w * 3:(y + 1) * w * 3]) for y in range(h))

    def ch(t, dt):
        return struct.pack(">I", len(dt)) + t + dt + struct.pack(">I", zlib.crc32(t + dt))

    png = (b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
           + ch(b"IDAT", zlib.compress(raw, 6)) + ch(b"IEND", b""))
    Path(path).write_bytes(png)


def match_evidence(labels, stats, rooms, mpu, pins, objects, recognized, label_key, edge_ids,
                   skip_area=(), label_bounds=None, shaped=None):
    matched, sources, issues = {}, {}, []
    claimed_rooms, claimed_regions, area_conflicts = set(), set(edge_ids), set()
    viable = {rid for rid, count in stats.items() if count >= MIN_REGION_PX and rid not in edge_ids}
    pixel_area = (mpu / PX_PER_UNIT) ** 2

    def apply(source, candidates):
        assigned = {ri: rid for rid, (ri, _) in matched.items()}
        competition = collections.Counter(rid for ri, rids in candidates.items() if ri not in claimed_rooms for rid in rids)
        for ri, rids in candidates.items():
            if ri in claimed_rooms:
                if rids and rids != {assigned.get(ri)}:
                    issues.append((ri, source, "conflicting-evidence", rids))
                    area_conflicts.update(rids)
                continue
            if len(rids) == 1:
                rid = next(iter(rids))
                if rid not in claimed_regions and competition[rid] == 1:
                    area = (rooms[ri].get("polySqft") or 0) * SF_TO_M2
                    matched[rid] = (ri, abs(area / (stats[rid] * pixel_area) - 1) if area else None)
                    sources[rid] = source
                    continue
            issues.append((ri, source, "conflicting-evidence" if rids else "no-credible-region", rids))
        claimed_rooms.update(candidates)
        claimed_regions.update(competition)

    manual, missing_pin_regions = {}, set()
    for ri, point in pins.items():
        if ri in (shaped or {}):  # its shape was already grown from this pin
            manual[ri] = {shaped[ri]}
            continue
        x, y = (v / mpu for v in point)
        rid = point_region(labels, [x, y])
        if not rid:
            ix, iy = round(x * PX_PER_UNIT), round((SHEET_H - y) * PX_PER_UNIT)
            win = labels[max(iy - LABEL_SEEK_PX, 0):max(iy + LABEL_SEEK_PX + 1, 0),
                         max(ix - LABEL_SEEK_PX, 0):max(ix + LABEL_SEEK_PX + 1, 0)]
            ids, counts = np.unique(win, return_counts=True)
            nearby = sorted((int(count), int(i)) for i, count in zip(ids, counts) if i in viable)
            if nearby and (len(nearby) == 1 or nearby[-1][0] > nearby[-2][0]):
                rid = nearby[-1][1]
        area = (rooms[ri].get("polySqft") or 1) * SF_TO_M2
        manual[ri] = {rid} if rid in viable and stats[rid] * pixel_area <= PIN_MAX_RATIO * area else set()
        if rid in viable and not manual[ri]:
            missing_pin_regions.add(rid)
    apply("manual-pin", manual)
    apply("number-and-area", {ri: {rid} for ri, rid in (shaped or {}).items()})
    apply("ready-object", objects)

    # Two buildings on one sheet can share a room number: the building asked for owns it.
    own = {str(r.get(label_key)) for ri, r in enumerate(rooms) if ri not in skip_area}
    skip_label = {ri for ri in skip_area if str(rooms[ri].get(label_key)) in own}
    ids = collections.Counter(str(r.get(label_key)) for ri, r in enumerate(rooms) if ri not in skip_label)
    labels_by_room = {}
    unresolved_label_regions = set()
    for ri, room in enumerate(rooms):
        key = str(room.get(label_key))
        if key not in recognized or ri in skip_label:
            continue
        rid = point_region(labels, recognized[key])
        if ids[key] != 1:
            issues.append((ri, "recognized-label", "ambiguous-label-key", {rid} & viable))
            claimed_rooms.add(ri)
            unresolved_label_regions.update({rid} & viable)
            continue
        area = (room.get("polySqft") or 0) * SF_TO_M2
        if rid in viable and (not area or LABEL_AREA_RATIO[0] <= stats[rid] * pixel_area / area <= LABEL_AREA_RATIO[1]):
            labels_by_room[ri] = {rid}
            continue
        nearby = {rid} & viable
        if area and label_bounds and key in label_bounds:
            left, bottom, right, top = label_bounds[key]
            x0, x1 = math.floor(left * PX_PER_UNIT), math.ceil(right * PX_PER_UNIT)
            y0, y1 = math.floor((SHEET_H - top) * PX_PER_UNIT), math.ceil((SHEET_H - bottom) * PX_PER_UNIT)
            footprint = labels[max(0, y0):max(0, y1 + 1), max(0, x0):max(0, x1 + 1)]
            nearby.update(viable.intersection(np.unique(footprint)))
        labels_by_room[ri] = {i for i in nearby if abs(area / (stats[i] * pixel_area) - 1) < MATCH_TOL}
        if not labels_by_room[ri]:
            unresolved_label_regions.update(nearby)
    apply("recognized-label", labels_by_room)

    area_matches, ambiguous = match_rooms(
        stats, rooms, mpu, skip_rooms=claimed_rooms.union(skip_area),
        skip_regions=claimed_regions | area_conflicts | missing_pin_regions | unresolved_label_regions,
    )
    for rid, (ri, error) in area_matches.items():
        room = rooms[ri]
        description = str(room.get("locDescription", "")).upper()
        if str(room.get("locType")) not in CORRIDOR_USES and "CORRIDOR" not in description and "CIRCULATION" not in description:
            y, x = np.nonzero(labels == rid)
            if len(x) < AREA_MIN_BOX_FILL * (np.ptp(x) + 1) * (np.ptp(y) + 1):
                issues.append((ri, "area", "sparse-area-region", {rid}))
                continue
        matched[rid] = (ri, error)
        sources[rid] = "area"
    issues.extend((ri, "area", "ambiguous-area", rids) for ri, rids in ambiguous.items())
    return matched, sources, issues


def arc_strokes(arcs, least=0.0):
    """Arcs of at least this radius as short straight strokes: [x, y, u, v, 1]."""
    out = []
    for cx, cy, start, end, radius, *_ in arcs:
        if radius >= least:
            t = np.linspace(start, end if end > start else end + 2 * math.pi, 49)
            x, y = cx + radius * np.cos(t), cy + radius * np.sin(t)
            out += [[*p, 1] for p in zip(x, y, x[1:], y[1:])]
    return out


def shape_rooms(src, drawing, boundaries, cad, rooms, scope, pins, mpu):
    """Room shapes from the screenshot's printed numbers and paint, or None when image_labels.py has not been run.
    Returns (label image, room index to region, outside region, meters per unit, room index to why it was left out,
    room code to a clear number's sheet point, where the paint is plain room color, doorways and open edges between
    rooms, door leaves in raster pixels)."""
    base = src.with_name(src.stem.removesuffix("-geom"))
    numbers, paint = base.with_name(base.name + "-image-labels.json"), base.with_name(base.name + "-fill.npz")
    if not numbers.exists() or not paint.exists():
        return None
    if pins and not mpu:
        raise ValueError("Pins are in meters: pass the --mpu they were measured at")
    ready = Path(__file__).resolve().parents[1] / "ready"
    regions = runpy.run_path(str(ready / "regions.py"))
    index = {rooms[i]["locationCode"]: i for i in scope}
    labels = {code: {**v, "at": v["at"]} for code, v in json.loads(numbers.read_text()).items() if code in index}
    for code, pin in pins.items():
        labels.pop(code, None)
        if len(pin) == 2 and code in index:
            labels[code] = {"at": [v / mpu for v in pin], "score": 1.0}
    clear = {code: v["at"] for code, v in labels.items() if v["score"] >= regions["SURE"]}
    for v in labels.values():
        v["at"] = (v["at"][0] * PX_PER_UNIT, (SHEET_H - v["at"][1]) * PX_PER_UNIT)
    curves = [a for a in drawing["arcs"] if cad.get(str(a[7])) in BOUNDARY_CAD_LAYERS]
    drawn = lambda strokes: [k for k in strokes if cad.get(str(k[-1])) not in TEXT_CAD_LAYERS]
    outlines = rasterize([b[:5] for b in boundaries] + arc_strokes(curves, CURVED_WALL_UNITS), (*WALL_LAYERS, VOID_LAYER), thick=0)
    strokes = rasterize([[*line[:4], 1] for line in drawn(drawing["lines"])] + arc_strokes(drawn(drawing["arcs"])), (1,), thick=0)
    paint = np.load(paint)
    fill = paint["fill"]
    if fill.shape != outlines.shape or "ink" not in paint:
        raise ValueError("The screenshot labels belong to another capture: run image_labels.py again")
    square_m = {code: (rooms[i].get("polySqft") or 0) * SF_TO_M2 for code, i in index.items()}
    fragments, shapes, scale, why = regions["identify"](outlines, strokes, fill, labels, square_m, PX_PER_UNIT, label_regions, mpu)
    image, region, outside = regions["floor_raster"](fragments, shapes, fill, round(FURNITURE_M / scale * PX_PER_UNIT))
    unsure = {code for code, reason in why.items() if reason.startswith("number could")}
    swings = drop_curved_seats([{"hinge": (a[0] * scale, a[1] * scale), "radius": a[4] * scale, "arc": a} for a in drawing["arcs"]
                                if LEAF_M[0] <= a[4] * scale <= LEAF_M[1] and LEAF_TURN <= (a[3] - a[2]) % (2 * math.pi) <= LEAF_TURN_MAX])
    leaves = [(a[0] * PX_PER_UNIT, (SHEET_H - a[1]) * PX_PER_UNIT, a[4] * PX_PER_UNIT, a[2], a[3]) for a in (s["arc"] for s in swings)]
    cabs = {region[code] for code in region if rooms[index[code]]["locType"] in SKIP_USES}
    gaps = regions["doorways"](image, paint["ink"], fill == regions["ROOM"], outside, PX_PER_UNIT / scale, leaves, cabs)
    gaps += regions["leaf_doors"](image, outside, PX_PER_UNIT / scale, leaves, gaps)
    return (image, {index[c]: rid for c, rid in region.items()}, outside, scale, {index[c]: v for c, v in why.items()},
            {c: p for c, p in clear.items() if c not in unsure}, fill == regions["ROOM"], gaps, leaves)


def main(argv):
    src, dst = Path(argv[1]), Path(argv[2])
    global SHEET_W, SHEET_H
    d = json.loads(src.read_text())
    label_script = Path(__file__).resolve().parents[1] / "ready" / "labels.py"
    recognized, label_key = {}, "locationCode"
    label_bounds = {}
    if label_script.is_file():
        recognizers = runpy.run_path(str(label_script))
        if "recognize_label_bounds" in recognizers:
            label_bounds = recognizers["recognize_label_bounds"](d)
            recognized = {code: [(left + right) / 2, (bottom + top) / 2]
                          for code, (left, bottom, right, top) in label_bounds.items()}
        elif "recognize_label_codes" in recognizers:
            recognized = recognizers["recognize_label_codes"](d)
        else:
            recognized, label_key = recognizers["recognize_labels"](d), "locId"
    bbox = d.get("bbox")
    if bbox is not None:
        SHEET_W, SHEET_H = (bbox["max"][axis] for axis in ("x", "y"))
        if any(bbox["min"][axis] != 0 for axis in ("x", "y")) or not all(
            math.isfinite(size) and size > 0 for size in (SHEET_W, SHEET_H)
        ):
            raise ValueError("Expected a positive, zero-origin Ready sheet")
    off = {int(n) for a in argv[3:] if a.startswith("--off=") for n in a[6:].split(",")}  # viewer layers to hide, e.g. --off=1
    drawing = d
    d = {**drawing, "lines": [ln for ln in drawing["lines"] if ln[4] not in off and ln[4] != 0],
         "arcs": [ar for ar in drawing["arcs"] if ar[5] not in off]}
    n_lines_raw = len(d["lines"])
    true_lines = d["lines"]
    d["lines"] = snap_lines(d["lines"])  # only 0, 45 and 90 degree lines from here on
    rooms = [r for g in d["locs"] for r in g["locations"]]
    location_query = drawing.get("locationQuery", {})
    building = next((a[11:] for a in argv[3:] if a.startswith("--building=")), location_query.get("bldg"))
    buildings = {str(r["bldg"]) for r in rooms if r.get("bldg") is not None}
    scope = {i for i, r in enumerate(rooms) if building is None or str(r.get("bldg")) == str(building)}
    if building is not None and not scope:
        raise ValueError(f"No Ready locations for building {building}")
    skip_area = set(range(len(rooms))) - scope
    if building is None and len(buildings) > 1:
        skip_area = set(range(len(rooms)))
        print("Mixed Ready inventory: supply --building=<Ready ID> to enable area matching")
    cadp = src.with_name(src.stem.removesuffix("-geom") + "-cadlayers.json")
    cad = d.get("cad") or (json.loads(cadp.read_text()) if cadp.exists() else {})
    boundaries = boundary_lines(d["lines"], cad)
    walls = rasterize(boundaries, WALL_LAYERS + (VOID_LAYER,), thick=0)
    fixed = [float(a[6:]) for a in argv[3:] if a.startswith("--mpu=")]
    if fixed and not (math.isfinite(fixed[0]) and fixed[0] > 0):
        raise ValueError("--mpu must be positive and finite")
    labp = src.with_name(src.stem.removesuffix("-geom") + "-labels.json")
    pins_ = json.loads(labp.read_text()) if labp.exists() else {}
    for code, pin in pins_.items():
        if not isinstance(pin, list) or len(pin) not in (2, 4) or not all(
            isinstance(v, (int, float)) and math.isfinite(v) for v in pin
        ):
            raise ValueError(f"Invalid Ready pin for {code}")
    codes = collections.Counter(rooms[i]["locationCode"] for i in scope)
    by_code = {rooms[i]["locationCode"]: i for i in scope if codes[rooms[i]["locationCode"]] == 1}
    shaped = None
    if len(by_code) == len(scope):
        shaped = shape_rooms(src, drawing, boundaries, cad, rooms, scope, pins_, fixed[0] if fixed else None)
    if shaped:
        labels, region_of, outside, *_ = shaped
        for code, at in shaped[5].items():  # numbers read from the screenshot fill in for ones the strokes did not give
            key = str(rooms[by_code[code]].get(label_key))
            if key in recognized and math.dist(recognized[key], at) > LABEL_AGREE_UNITS:
                del recognized[key]
            else:
                recognized.setdefault(key, at)
    else:
        labels, region_of = label_regions(walls), {}
    stats = region_stats(labels)
    edge_ids = set(np.unique(np.concatenate((labels[0], labels[-1], labels[:, 0], labels[:, -1]))))
    closed_stats = {rid: count for rid, count in stats.items() if rid not in edge_ids}
    room_areas = [rooms[i]["polySqft"] for i in scope if rooms[i].get("polySqft")]
    if shaped:
        edge_ids = (edge_ids - set(region_of.values())) | {outside}  # a named room may run to the edge of the sheet
        fixed = fixed or [shaped[3]]
        closed_stats.pop(outside, None)
    mpu, hits, chance = calibrate(closed_stats, room_areas)
    if fixed:
        mpu = fixed[0]
        hits = _hits(np.array([n for n in closed_stats.values() if n >= MIN_REGION_PX]),
                     np.sort(room_areas) * SF_TO_M2, mpu, CAL_TOL)
    # A value of four numbers is a rectangle [x0, y0, x1, y1] in meters for a room the outline layer never closed (elevator cabs):
    # it becomes a region of its own, painted only over open background.
    bg_ = np.bincount(labels.ravel()).argmax()
    for code_, v_ in pins_.items():
        if code_ not in by_code or len(v_) != 4:
            continue
        x0_, x1_ = sorted((int(v_[0] / mpu * PX_PER_UNIT), int(v_[2] / mpu * PX_PER_UNIT)))
        y0_, y1_ = sorted((int((SHEET_H - v_[3] / mpu) * PX_PER_UNIT), int((SHEET_H - v_[1] / mpu) * PX_PER_UNIT)))
        box_ = labels[max(0, y0_):max(0, y1_ + 1), max(0, x0_):max(0, x1_ + 1)]
        # open background, or a region 2x the rectangle up to a suite sized one (a toilet inside a suite): never hallways or other small rooms
        ids_b_ = np.unique(box_)
        carve_ = np.isin(box_, [i_ for i_ in ids_b_ if i_ > 0 and
                               (i_ == bg_ or 2 * box_.size <= stats.get(i_, 0) <= RECT_CARVE_MAX_M2 / (mpu / PX_PER_UNIT) ** 2)])
        box_[carve_] = labels.max() + 1
        pins_[code_] = [(v_[0] + v_[2]) / 2, (v_[1] + v_[3]) / 2]
    stats = region_stats(labels)
    objects = ready_object_regions(drawing, rooms, boundaries, labels,
                                   {rid: n for rid, n in stats.items() if rid not in edge_ids and n >= MIN_REGION_PX}, mpu)
    matched, match_sources, issues = match_evidence(
        labels, stats, rooms, mpu, {by_code[code]: pin for code, pin in pins_.items() if code in by_code},
        objects, recognized, label_key, edge_ids, skip_area, label_bounds, region_of,
    )
    if shaped:
        found = {ri for ri, _ in matched.values()} | {issue[0] for issue in issues}
        issues.extend((ri, "printed-number", reason, set()) for ri, reason in shaped[4].items() if ri not in found)
    issues.extend((i, "manual-pin", "ambiguous-room-code", set()) for i, room in enumerate(rooms)
                  if i in scope and codes[room["locationCode"]] > 1 and room["locationCode"] in pins_)
    pocket_pins = {rooms[ri]["locationCode"]: pins_[rooms[ri]["locationCode"]]
                   for ri, source, reason, _ in issues if source == "manual-pin" and reason == "no-credible-region"}
    candidate_points = {rid: region_sample(labels, rid, mpu)[0] for rid in {r for _, _, _, ids in issues for r in ids}}
    print(f"regions {len(stats)}  rooms {len(rooms)}  m/unit {mpu:.3f}  calibration hits {hits} (chance {chance:.0f})")
    print(f"matched rooms {len(matched)} of {len(rooms)}")
    if not fixed and (not hits or hits < 2 * chance):
        print("WARNING: calibration peak is weak, verify the scale against exterior anchors")
    if fixed:
        print("Using supplied scale; area hits measure agreement at that scale.")

    out_rooms = []
    taken = set()

    def label_point(ri):
        point = recognized.get(str(rooms[ri].get(label_key)))
        return {"labelPoint": [round(v * mpu, 3) for v in point]} if valid_point(point) else {}

    def add_room(rid, ri, err, source):
        r = rooms[ri]
        inside, bbox = region_sample(labels, rid, mpu)
        taken.add(ri)
        room = {
            "id": r["locationCode"], "use": r["locType"], "desc": r["locDescription"],
            "type": r.get("spaceType"), "sf": r.get("polySqft"), "matchSource": source,
            "locId": r.get("locId"), "building": r.get("bldg"), "inside": inside, "bbox": bbox,
        }
        if err is not None:
            room["areaErr"] = round(err, 4)
        if source == "recognized-label":
            room.update(label_point(ri))
        out_rooms.append(room)

    for rid, (ri, err) in matched.items():
        add_room(rid, ri, err, match_sources[rid])

    segs = [(x1 * mpu, y1 * mpu, x2 * mpu, y2 * mpu, l) for x1, y1, x2, y2, l, *_ in boundaries]
    merged = merge_collinear(segs)
    walls_out, casework = drop_casework(collapse_walls(true_lines if shaped else d["lines"], cad, mpu), walls, mpu)
    n_before = len(walls_out)
    walls_out = resolve_overlaps(walls_out)
    walls_out, n_closed = close_cracks(walls_out)
    walls_out = resolve_overlaps(walls_out)  # extending ends can create small overlaps; merging never moves an end
    # Boundary strokes also run through rooms (stair treads, hatch splits) and around planters. The paint shows real edges.
    painted = [rid for rid, n in stats.items() if rid != outside and n >= MIN_REGION_PX] if shaped else []
    slanted_kit = runpy.run_path(str(Path(__file__).resolve().parents[1] / "ready" / "slanted.py"))
    faces, slant_doors = [], []
    px_m_ = PX_PER_UNIT / mpu
    if shaped:
        flip_ = lambda x_, y_: (x_ * PX_PER_UNIT, (SHEET_H - y_) * PX_PER_UNIT)
        edges_ = [[flip_(*l_[:2]), flip_(*l_[2:4])] for l_ in true_lines if cad.get(str(l_[6])) in BOUNDARY_CAD_LAYERS]
        edges_ = [e_ for e_ in edges_ if slanted_kit["is_slanted"](e_) or 0 < math.dist(*e_) < slanted_kit["CHORD_M"] * px_m_]
        edges_ += [slanted_kit["arc_line"](*flip_(*a_[:2]), a_[4] * PX_PER_UNIT, a_[2], a_[3], px_m_) for a_ in d["arcs"]
                   if cad.get(str(a_[7])) in BOUNDARY_CAD_LAYERS and a_[4] >= CURVED_WALL_UNITS / 2]
        shown_ = np.where(np.isin(labels, painted), labels, 0)
        faces = slanted_kit["room_faces"](edges_, shown_, outside, shaped[6], px_m_)
        slant_doors = [g_["line"] for g_ in shaped[7] if g_["slanted"] and g_["kind"] == "door" and not g_.get("exterior")]
    walls_out, n_filled = fill_boundary_gaps(walls_out, shape_edges(labels, painted, shaped[6], mpu, slanted=(slanted_kit, faces)) if shaped else [s_[:5] for s_ in merged], painted=bool(shaped))
    gaps = [g_ for g_ in shaped[7] if not g_.get("exterior")] if shaped else []
    y_m = lambda y_: SHEET_H * mpu - y_ * mpu / PX_PER_UNIT
    gap_line = lambda g_: (("v", round(g_["at"] * mpu / PX_PER_UNIT, 3), round(y_m(g_["hi"]), 3), round(y_m(g_["lo"]), 3)) if g_["axis"] == "v" else
                           ("h", round(y_m(g_["at"]), 3), round(g_["lo"] * mpu / PX_PER_UNIT, 3), round(g_["hi"] * mpu / PX_PER_UNIT, 3)))
    doorless = [(*gap_line(g_), 0.0) for g_ in gaps if g_["kind"] != "door" and not g_["slanted"]]
    walls_out = cut_inferred(walls_out, doorless)
    if shaped:
        k_ = mpu / PX_PER_UNIT
        walls_out = drop_open_leaves(walls_out, [(x_ * k_, y_m(y_), r_ * k_, *turns_) for x_, y_, r_, *turns_ in shaped[8]],
                                     [gap_line(g_) for g_ in shaped[7] if g_["kind"] == "door"])
        walls_out = open_far_faces(walls_out, [gap_line(g_) for g_ in shaped[7] if g_["kind"] == "door" and not g_["slanted"]])
    doors = drop_curved_seats(find_doors(d["arcs"], mpu))
    if cad:
        window_layers = {
            "A-SPAC-INTR": 2, "A-WALL-INTR": 4, "A-WALL-EXTR": 4, "A-FLOR-EQPM": 7,
        }
        window_lines = [(*line[:4], window_layers[name]) for line in d["lines"]
                        if (name := cad.get(str(line[6]))) in window_layers]
        windows = find_windows(window_lines, mpu)
    else:
        windows = find_windows(d["lines"], mpu)
    door_symbols = find_door_symbols(d["lines"], d["arcs"], cad, mpu) if cad else []
    dl_wins, dl_frames = door_layer_windows(find_door_symbols(d["lines"], d["arcs"], cad, mpu, lo=DLW_SMALL_M[0], hi=DLW_SMALL_M[1]), door_symbols) if cad else ([], [])
    windows = windows + dl_wins
    door_symbols = [g_ for g_ in door_symbols if g_ not in dl_frames]
    door_like = [g_ for g_ in door_symbols if g_["swing"]]  # A-DOOR boxes with no swing arc are window blocks and fittings, not doors
    region_room = {rid: rooms[ri] for rid, (ri, _) in matched.items()}
    door_px = [(int(c[0] / mpu * PX_PER_UNIT), int((SHEET_H - c[1] / mpu) * PX_PER_UNIT)) for c in
               [s_["centre"] for s_ in door_like] + [s_["hinge"] for s_ in doors]]
    door_px = [(x, y) for x, y in door_px if 0 <= x < labels.shape[1] and 0 <= y < labels.shape[0]]
    door_regions = rooms_with_doors(labels, door_px, mpu)
    added_doors, has_door = plan_missing_doors(labels, region_room, door_px, mpu)
    need = [rid for rid, r in region_room.items() if r.get("locType") not in SKIP_USES + CORRIDOR_USES]
    n_need_total = len(need)
    n_had = sum(1 for rid in need if rid in door_regions)
    n_left = sum(1 for rid in need if rid not in has_door)
    print(f"rooms needing a door {n_need_total}  already had one {n_had}  doors added {len(added_doors)}  still without {n_left}")
    keep = set(matched)
    extra = [rid for rid, c in stats.items() if rid not in matched and EXTRA_ROOM_M2[0] <= c * (mpu / PX_PER_UNIT) ** 2 <= EXTRA_ROOM_M2[1]
             and not ((labels == rid)[[0, -1], :].any() or (labels == rid)[:, [0, -1]].any())]
    keep |= set(extra)
    corr_ids = [rid for rid, rm_ in region_room.items() if str(rm_.get("locType")) == "940" or "CORRIDOR" in str(rm_.get("locDescription", ""))]
    if corr_ids:  # hallways are one space: close the hairline gaps between corridor pieces so no wall is built across them
        corr = np.isin(labels, corr_ids)
        rj = max(1, int(round((SHAPED_JOIN_M if shaped else CORRIDOR_JOIN_M) / (mpu / PX_PER_UNIT) / 2)))
        closed = ~_grow(~_grow(corr, rj), rj)
        gap_px = closed & ~corr & ~np.isin(labels, [k_ for k_ in keep if k_ not in corr_ids])
        labels = labels.copy()
        labels[gap_px] = corr_ids[0]
        print(f"corridor pieces {len(corr_ids)}, gap pixels joined {int(gap_px.sum())}")
    # rooms with no closed outline: pockets that the drawn walls close once door gaps are bridged (not touching the sheet edge)
    wl_ = [l_ for l_ in d["lines"] if cad and cad.get(str(l_[6])) in ("A-WALL-EXTR", "A-WALL-INTR")]
    rr_ = max(1, int(round(POCKET_CLOSE_M * PX_PER_UNIT / mpu)))
    wr_ = rasterize(wl_, set(range(64)), thick=0)
    barrier_ = _grow(wr_, rr_) | np.isin(labels, list(keep))
    reg_ = label_regions(barrier_)
    edge_ids_ = set(np.unique(np.concatenate([reg_[0], reg_[-1], reg_[:, 0], reg_[:, -1]])).tolist())
    reg_ids_, reg_n_ = np.unique(reg_[reg_ > 0], return_counts=True)
    keepmask_ = np.isin(labels, list(keep))
    n_pocket_ = 0
    new_id_ = int(labels.max()) + 1
    labels = labels.copy()
    # The screenshot's paint already shows every room: what is left over is the inside of walls and bays outside them.
    for rid_, n_ in [] if shaped else zip(reg_ids_.tolist(), reg_n_.tolist()):
        if rid_ in edge_ids_ or n_ * (mpu / PX_PER_UNIT) ** 2 < POCKET_CORE_M2:
            continue
        pk_ = _grow(reg_ == rid_, rr_ + 4) & ~np.isin(labels, list(keep)) & ~_grow(wr_, 1)
        ys_, xs_ = np.nonzero(pk_)  # fixtures and notches drawn inside the room leave islands: fill them
        if not ys_.size:
            continue
        box_ = (slice(max(ys_.min() - 2, 0), ys_.max() + 3), slice(max(xs_.min() - 2, 0), xs_.max() + 3))
        sub_ = pk_[box_]
        holes_ = ~outside_mask(sub_) & ~sub_ & ~keepmask_[box_]
        sub_ |= holes_
        cl_ = int(round(POCKET_FILL_M * PX_PER_UNIT / mpu))  # and fixtures attached to a wall leave notches: close them
        sub_ |= ~_grow(~_grow(sub_, cl_), cl_) & ~keepmask_[box_]
        pk_[box_] = sub_
        a_m2_ = int(pk_.sum()) * (mpu / PX_PER_UNIT) ** 2
        if POCKET_MIN_M2 <= a_m2_ <= EXTRA_ROOM_M2[1]:
            labels[pk_] = new_id_
            keep.add(new_id_)
            extra.append(new_id_)
            stats[new_id_] = int(pk_.sum())
            new_id_ += 1
            n_pocket_ += 1
    if os.environ.get("DBG"):
        cx_, cy_ = int(25.5 / mpu * PX_PER_UNIT), int((SHEET_H - 77.4 / mpu) * PX_PER_UNIT)
        rid_ = int(reg_[cy_, cx_])
        print("DBG point region", rid_, "edge", rid_ in edge_ids_, "px", int((reg_ == rid_).sum()), "label", int(labels[cy_, cx_]), "kept", int(labels[cy_, cx_]) in keep, "barrier", bool(barrier_[cy_, cx_]))
    print(f"rooms found by the drawn walls where the outline was open: {n_pocket_}")
    # pinned rooms the pocket pass missed: grow the drawn walls a little more each time until the label's pocket closes at the room's size
    for code_, (lx_, ly_) in pocket_pins.items():
        ri_ = by_code[code_]
        ix_, iy_ = int(lx_ / mpu * PX_PER_UNIT), int((SHEET_H - ly_ / mpu) * PX_PER_UNIT)
        if not (0 <= ix_ < labels.shape[1] and 0 <= iy_ < labels.shape[0]):
            continue
        want_ = (rooms[ri_].get("polySqft") or 0) * SF_TO_M2
        done_ = False
        for close_m_ in PIN_CLOSE_M:
            rr2_ = max(1, int(round(close_m_ * PX_PER_UNIT / mpu)))
            kmask_ = np.isin(labels, list(keep))
            reg2_ = label_regions(_grow(wr_, rr2_) | kmask_)
            win_ = reg2_[max(iy_ - LABEL_SEEK_PX, 0):iy_ + LABEL_SEEK_PX + 1, max(ix_ - LABEL_SEEK_PX, 0):ix_ + LABEL_SEEK_PX + 1]
            ids2_ = [i_ for i_ in np.unique(win_[win_ > 0]).tolist() if not kmask_[reg2_ == i_].any()]
            for i_ in ids2_:
                core_ = reg2_ == i_
                if core_[0].any() or core_[-1].any() or core_[:, 0].any() or core_[:, -1].any():
                    continue
                pk_ = _grow(core_, rr2_ + 4) & ~kmask_ & ~_grow(wr_, 1)
                ys_, xs_ = np.nonzero(pk_)
                if not ys_.size:
                    continue
                box_ = (slice(max(ys_.min() - 2, 0), ys_.max() + 3), slice(max(xs_.min() - 2, 0), xs_.max() + 3))
                sub_ = pk_[box_]
                sub_ |= ~outside_mask(sub_) & ~sub_ & ~kmask_[box_]
                cl_ = int(round(POCKET_FILL_M * PX_PER_UNIT / mpu))
                sub_ |= ~_grow(~_grow(sub_, cl_), cl_) & ~kmask_[box_]
                pk_[box_] = sub_
                a_m2_ = int(pk_.sum()) * (mpu / PX_PER_UNIT) ** 2
                if 0.6 * want_ <= a_m2_ <= 1.6 * want_:
                    labels[pk_ & ~kmask_] = new_id_
                    keep.add(new_id_)
                    extra.append(new_id_)
                    stats[new_id_] = int((labels == new_id_).sum())
                    new_id_ += 1
                    print(f"pin {code_}: grew walls {close_m_} m, pocket {a_m2_:.1f} m2 vs room {want_:.1f} m2")
                    done_ = True
                    break
            if done_:
                break
    # pinned rooms still without a space: take the pocket region under the label when its area agrees with the room
    n_pin2_ = 0
    pocket_candidates = {}
    for code_, (lx_, ly_) in pocket_pins.items():
        ri_ = by_code[code_]
        if ri_ in taken:
            continue
        ix_, iy_ = int(lx_ / mpu * PX_PER_UNIT), int((SHEET_H - ly_ / mpu) * PX_PER_UNIT)
        if not (0 <= ix_ < labels.shape[1] and 0 <= iy_ < labels.shape[0]):
            continue
        win_ = labels[max(iy_ - LABEL_SEEK_PX, 0):iy_ + LABEL_SEEK_PX + 1, max(ix_ - LABEL_SEEK_PX, 0):ix_ + LABEL_SEEK_PX + 1]
        sf_ = rooms[ri_].get("polySqft") or 0
        cand_ = [(int((win_ == e_).sum()), e_) for e_ in extra if (win_ == e_).any()
                 and 0.5 < stats[e_] * (mpu / PX_PER_UNIT) ** 2 / max(sf_ * SF_TO_M2, 1e-9) < 2.0]
        if cand_:
            pocket_candidates[ri_] = [rid for count, rid in cand_ if count == max(c for c, _ in cand_)]
    pocket_claims = collections.Counter(rid for rids in pocket_candidates.values() for rid in rids)
    for ri_, rids in pocket_candidates.items():
        rid_ = rids[0]
        if len(rids) != 1 or pocket_claims[rid_] != 1:
            issues.append((ri_, "manual-pin", "conflicting-evidence", rids))
            for candidate in rids:
                candidate_points[candidate] = region_sample(labels, candidate, mpu)[0]
            continue
        r_ = rooms[ri_]
        m2_ = stats[rid_] * (mpu / PX_PER_UNIT) ** 2
        err_ = abs((r_.get("polySqft") or 0) * SF_TO_M2 / m2_ - 1)
        matched[rid_] = (ri_, err_)
        region_room[rid_] = r_
        extra.remove(rid_)
        add_room(rid_, ri_, err_, "manual-pin")
        n_pin2_ += 1
    unmatched = sorted(rooms[i]["locationCode"] for i in scope - taken)
    print(f"pinned rooms taken from pocket regions: {n_pin2_}")
    # stage 1 picture: spaces only (hallways blue, matched rooms green, extra regions yellow), from the room outline layer
    sp_ = np.full(labels.shape + (3,), 255, np.uint8)
    sp_[np.isin(labels, list(extra))] = (255, 235, 140)
    sp_[np.isin(labels, [r_ for r_ in matched if r_ not in corr_ids])] = (170, 225, 170)
    sp_[np.isin(labels, corr_ids)] = (110, 140, 255)
    sp_ = sp_[::2, ::2]
    write_png(dst.with_name(dst.stem + "-stage1-spaces.png"), sp_.shape[1], sp_.shape[0], sp_.tobytes())
    ov_ = np.full(labels.shape + (3,), 255, np.uint8)  # overlay: drawn lines (grey) under the spaces, regions left out in red
    for ln_ in d["lines"]:
        if ln_[4] in (1,) or (cad and cad.get(str(ln_[6])) in ("A-WALL-EXTR", "A-WALL-INTR")):
            n_ = int(max(abs(ln_[2] - ln_[0]), abs(ln_[3] - ln_[1])) * PX_PER_UNIT) + 1
            xs_ = np.linspace(ln_[0], ln_[2], n_) * PX_PER_UNIT
            ys_ = (SHEET_H - np.linspace(ln_[1], ln_[3], n_)) * PX_PER_UNIT
            ok_ = (xs_ >= 0) & (xs_ < ov_.shape[1]) & (ys_ >= 0) & (ys_ < ov_.shape[0])
            ov_[ys_[ok_].astype(int), xs_[ok_].astype(int)] = (90, 90, 90)
    lost_ = [r_ for r_, c_ in stats.items() if r_ not in keep and r_ != int(np.bincount(labels.ravel()).argmax()) and c_ * (mpu / PX_PER_UNIT) ** 2 >= 0.3]
    for ids_, col_ in ((extra, (255, 235, 140)), ([r_ for r_ in matched if r_ not in corr_ids], (170, 225, 170)), (corr_ids, (140, 165, 255)), (lost_, (255, 60, 60))):
        m_ = np.isin(labels, ids_)
        ov_[m_] = (0.45 * ov_[m_] + 0.55 * np.array(col_)).astype(np.uint8)
    ov_ = ov_[::2, ::2]
    write_png(dst.with_name(dst.stem + "-stage1-overlay.png"), ov_.shape[1], ov_.shape[0], ov_.tobytes())
    print(f"left-out regions over 0.3 m2 shown in red: {len(lost_)}")
    print("unmatched rooms:", [(r_["locationCode"], r_.get("locDescription"), r_.get("polySqft") or r_.get("sqft")) for i_, r_ in enumerate(rooms) if i_ in scope - taken][:40])
    n_unkept_ = sum(1 for r_, c_ in stats.items() if r_ not in keep and c_ * (mpu / PX_PER_UNIT) ** 2 >= 1.5)
    print(f"stage 1 spaces: {len(corr_ids)} hallway pieces, {len(matched) - len(corr_ids)} matched rooms, {len(extra)} extra regions, {n_unkept_} left-out regions over 1.5 m2")
    rwall, leak = room_walls(labels, keep, mpu)
    to_px = lambda x_, y_: (int(x_ / mpu * PX_PER_UNIT), int((SHEET_H - y_ / mpu) * PX_PER_UNIT))
    ppm = PX_PER_UNIT / mpu

    def wall_dist(cx_, cy_):
        r_ = int(DOOR_FIND_M * ppm)
        yy_, xx_ = np.nonzero(rwall[max(cy_ - r_, 0):cy_ + r_ + 1, max(cx_ - r_, 0):cx_ + r_ + 1])
        return float(np.min((yy_ + max(cy_ - r_, 0) - cy_) ** 2 + (xx_ + max(cx_ - r_, 0) - cx_) ** 2)) if len(yy_) else 1e18

    def on_window(c_):  # bay windows are drawn on the door layer too; a symbol sitting on a found window is not a door
        return any((w_["a"] - 0.5 <= (c_[0] if w_["axis"] == "x" else c_[1]) <= w_["b"] + 0.5) and abs((c_[1] if w_["axis"] == "x" else c_[0]) - w_["at"]) <= 0.8 for w_ in windows)

    centres = [to_px(*s_["centre"]) for s_ in door_like if not on_window(s_["centre"])]
    for dr_ in doors:  # a swing door lies along the wall: take the leaf direction whose middle is nearer a wall
        c0 = [to_px(dr_["hinge"][0] + dr_["radius"] / 2 * math.cos(a_), dr_["hinge"][1] + dr_["radius"] / 2 * math.sin(a_)) for a_ in (dr_["from"], dr_["to"])]
        centres.append(min(c0, key=lambda c_: wall_dist(*c_)))
    centres = [c_ for c_ in centres if 0 <= c_[0] < labels.shape[1] and 0 <= c_[1] < labels.shape[0]]
    if shaped:
        # Only a doorway in a diagonal wall still has to be cut like a swing, at its middle: it has no line in the plan's terms.
        centres = [tuple(int(v_) for v_ in np.mean(g_["sides"], 0)[::-1]) for g_ in gaps if g_["slanted"] and g_["kind"] == "door"]
        added_doors = []  # measured doorways show which rooms really lack a door: the reachability step below adds those
    inferred_centres = [to_px(*a_["at"]) for a_ in added_doors]
    inferred_centres = [c_ for c_ in inferred_centres if 0 <= c_[0] < labels.shape[1] and 0 <= c_[1] < labels.shape[0]]
    door_pts = [d_["hinge"] for d_ in doors] + [s_["centre"] for s_ in door_like] + [a_["at"] for a_ in added_doors]
    n_open_raw = len(find_openings(walls_out))
    openings = [o_ for o_ in find_openings(walls_out)  # a gap holding a drawn door is that door, not a wide opening
                if not any(o_[2] - 0.3 <= (x_ if o_[0] == "h" else y_) <= o_[3] + 0.3 and abs((y_ if o_[0] == "h" else x_) - o_[1]) <= 0.7 for x_, y_ in door_pts)]
    def wall_share(o_):  # how much of the opening line has room wall within OPENING_REACH_M of it
        ax_, at_, a_, b_, _ = o_
        r_ = int(OPENING_REACH_M * ppm)
        xa_, ya_ = to_px(a_, at_) if ax_ == "h" else to_px(at_, a_)
        xb_, yb_ = to_px(b_, at_) if ax_ == "h" else to_px(at_, b_)
        if ax_ == "h":
            seg_ = rwall[max(ya_ - r_, 0):ya_ + r_ + 1, max(min(xa_, xb_), 0):max(xa_, xb_) + 1].any(axis=0)
        else:
            seg_ = rwall[max(min(ya_, yb_), 0):max(ya_, yb_) + 1, max(xa_ - r_, 0):xa_ + r_ + 1].any(axis=1)
        return float(seg_.mean()) if seg_.size else 0.0
    n_open_raw2 = len(openings)
    openings = [o_ for o_ in openings if wall_share(o_) >= OPENING_MIN_WALL]  # a niche in a hallway has no wall to open
    spaces0_ = np.isin(labels, list(keep))
    out0_ = outside_mask(rwall) & ~spaces0_

    def to_outdoors(o_):  # an opening whose far side is open sky leads nowhere on an upper floor
        ax_, at_, a_, b_, _ = o_
        mx_, my_ = to_px((a_ + b_) / 2, at_) if ax_ == "h" else to_px(at_, (a_ + b_) / 2)
        off_, far_ = int(0.6 * ppm), int(DOOR_SKY_M * ppm)
        for sy_, sx_ in (((-1, 0), (1, 0)) if ax_ == "h" else ((0, -1), (0, 1))):
            py_, px_ = my_ + sy_ * off_, mx_ + sx_ * off_
            if 0 <= py_ < out0_.shape[0] and 0 <= px_ < out0_.shape[1] and out0_[py_, px_]:
                ys_ = [min(max(my_ + sy_ * k_, 0), out0_.shape[0] - 1) for k_ in range(off_, far_, 4)]
                xs_ = [min(max(mx_ + sx_ * k_, 0), out0_.shape[1] - 1) for k_ in range(off_, far_, 4)]
                if not spaces0_[ys_, xs_].any():
                    return True
        return False
    n_before_out_ = len(openings)
    openings = [o_ for o_ in openings if not to_outdoors(o_)]
    print(f"openings dropped for leading outdoors: {n_before_out_ - len(openings)}")
    print(f"openings dropped for having no wall there: {n_open_raw2 - len(openings)}")
    if shaped:
        openings = doorless
    # drawn walls of rooms whose outline was not closed: add long drawn walls that sit far from every room wall
    band_only = rwall.copy()
    near_ = _grow(rwall, max(1, int(round(STRAY_WALL_FAR_M * ppm))))
    ends_ = _grow(rwall, max(1, int(round(STRAY_WALL_END_M * ppm))))
    n_stray = 0
    for w_ in walls_out:
        if w_[5] != 1 or w_[4] < STRAY_WALL_THICK_M:  # only a paired double line is a wall; a single thin line is a rail, edge or fitting
            continue
        dx_, dy_ = w_[2] - w_[0], w_[3] - w_[1]
        ln_ = math.hypot(dx_, dy_)
        if ln_ < STRAY_WALL_MIN_M or not (abs(dx_) < 1e-6 or abs(dy_) < 1e-6 or abs(abs(dx_) - abs(dy_)) < 1e-3):
            continue
        pts_ = [to_px(w_[0] + dx_ * t_, w_[1] + dy_ * t_) for t_ in (0.0, 0.5, 1.0)]
        if any(not (0 <= x_ < rwall.shape[1] and 0 <= y_ < rwall.shape[0]) for x_, y_ in pts_):
            continue
        if near_[pts_[1][1], pts_[1][0]] or not (ends_[pts_[0][1], pts_[0][0]] and ends_[pts_[2][1], pts_[2][0]]):
            continue  # must bridge two existing walls and sit away from any other wall
        ux_, uy_ = dx_ / ln_, dy_ / ln_
        t0_, t1_ = 0.0, ln_
        for sgn_, base_ in ((-1, 0.0), (1, ln_)):  # run each end on until it meets a room wall
            for k_ in range(1, int(STRAY_WALL_END_M * ppm) + 1):
                tt_ = base_ + sgn_ * k_ / ppm
                px2_, py2_ = to_px(w_[0] + ux_ * tt_, w_[1] + uy_ * tt_)
                if 0 <= px2_ < rwall.shape[1] and 0 <= py2_ < rwall.shape[0] and rwall[py2_, px2_]:
                    if sgn_ < 0:
                        t0_ = tt_
                    else:
                        t1_ = tt_
                    break
        th_ = int(max(0.1, min(w_[4], 0.4)) * ppm / 2)
        for k_ in range(int((t1_ - t0_) * ppm) + 1):
            x_, y_ = to_px(w_[0] + ux_ * (t0_ + k_ / ppm), w_[1] + uy_ * (t0_ + k_ / ppm))
            rwall[max(y_ - th_, 0):y_ + th_ + 1, max(x_ - th_, 0):x_ + th_ + 1] = True
        n_stray += 1
    print(f"drawn walls added where no room outline gave one: {n_stray}")
    st2_ = np.full(labels.shape + (3,), 255, np.uint8)  # stage 2 picture: walls only, before any door or opening is cut
    st2_[np.isin(labels, list(keep))] = (235, 235, 235)
    st2_[band_only] = (0, 0, 0)
    st2_[rwall & ~band_only] = (220, 0, 0)
    st2_ = st2_[::2, ::2]
    write_png(dst.with_name(dst.stem + "-stage2-walls.png"), st2_.shape[1], st2_.shape[0], st2_.tobytes())
    print(f"stage 2 walls: {int(band_only.sum() * (mpu / PX_PER_UNIT) ** 2 / ROOM_WALL_M)} m of room face walls (approx), {n_stray} drawn walls added in red")
    # stage 3 picture: doors from the swing arcs only, cut into the stage 2 walls (no door symbols, no added doors, no openings)
    sw_centres = []
    for dr_ in doors:
        c0_ = [to_px(dr_["hinge"][0] + dr_["radius"] / 2 * math.cos(a_), dr_["hinge"][1] + dr_["radius"] / 2 * math.sin(a_)) for a_ in (dr_["from"], dr_["to"])]
        sw_centres.append(min(c0_, key=lambda c_: wall_dist(*c_)))
    sw_centres = [c_ for c_ in sw_centres if 0 <= c_[0] < labels.shape[1] and 0 <= c_[1] < labels.shape[0]]
    rw3_ = rwall.copy()
    log3_ = []
    n3_ = cut_doors(rw3_, sw_centres, mpu, log=log3_, outside=outside_mask(rwall) & ~np.isin(labels, list(keep)), spaces=np.isin(labels, list(keep)))
    has3_ = rooms_with_doors(labels, sw_centres, mpu)
    none3_ = [region_room[r_].get("locationCode") for r_ in matched if r_ not in corr_ids and r_ not in has3_]
    st3_ = np.full(labels.shape + (3,), 255, np.uint8)
    st3_[np.isin(labels, list(keep))] = (235, 235, 235)
    st3_[np.isin(labels, [r_ for r_ in matched if r_ not in corr_ids and r_ not in has3_])] = (255, 200, 200)
    st3_[rw3_] = (0, 0, 0)
    for h3_, wx3_, wy3_ in log3_:
        r3_ = int(DOOR_CUT_M[0] * ppm / 2)
        if h3_:
            st3_[max(wy3_ - 2, 0):wy3_ + 3, max(wx3_ - r3_, 0):wx3_ + r3_ + 1] = (220, 0, 0)
        else:
            st3_[max(wy3_ - r3_, 0):wy3_ + r3_ + 1, max(wx3_ - 2, 0):wx3_ + 3] = (220, 0, 0)
    st3_ = st3_[::2, ::2]
    write_png(dst.with_name(dst.stem + "-stage3-doors.png"), st3_.shape[1], st3_.shape[0], st3_.tobytes())
    print(f"stage 3 doors: {len(doors)} swing arcs, {n3_} cut, matched rooms with no swing door beside them {len(none3_)} (pink): {none3_[:30]}")
    orig = rwall.copy()
    door_log, measured_ = [], {}
    for g_ in gaps:
        if not g_["slanted"]:
            (y0_, x0_), (y1_, x1_) = g_["sides"]
            a_, b_ = max(int(g_["lo"]), 0), int(g_["hi"]) + 1
            rwall[(slice(a_, b_), slice(x0_, x1_ + 1)) if g_["axis"] == "v" else (slice(y0_, y1_ + 1), slice(a_, b_))] = False
            if g_["kind"] == "door":
                mid_, at_ = round((g_["lo"] + g_["hi"]) / 2), round(g_["at"])
                door_log.append((False, at_, mid_) if g_["axis"] == "v" else (True, mid_, at_))
                measured_[door_log[-1]] = g_

    def door_sides(h_, wx_, wy_, off_):  # a point in the space on either side of a door, as (y, x)
        if (h_, wx_, wy_) in measured_:
            return measured_[h_, wx_, wy_]["sides"]
        return ((wy_ - off_, wx_), (wy_ + off_, wx_)) if h_ else ((wy_, wx_ - off_), (wy_, wx_ + off_))

    for ax_, at_, a_, b_, th_ in ([] if shaped else openings):
        (xa_, ya_), (xb_, yb_) = (to_px(a_, at_), to_px(b_, at_)) if ax_ == "h" else (to_px(at_, a_), to_px(at_, b_))
        r_ = int(OPENING_REACH_M * ppm)
        if ax_ == "h":
            c0, c1, r0, r1, lane = min(xa_, xb_), max(xa_, xb_) + 1, ya_ - r_, ya_ + r_ + 1, ya_
        else:
            c0, c1, r0, r1, lane = xa_ - r_, xa_ + r_ + 1, min(ya_, yb_), max(ya_, yb_) + 1, xa_
        c0, r0 = max(c0, 1), max(r0, 1)
        rwall[r0:r1, c0:c1] = False
        # a wall meeting the opening from the side is cut with it; put it back up to the line so it keeps its end
        if ax_ == "h":
            for x_ in range(c0, min(c1, rwall.shape[1])):
                if orig[r0 - 1, x_]:
                    rwall[r0:lane + 1, x_] = orig[r0:lane + 1, x_]
                if r1 < rwall.shape[0] and orig[r1, x_]:
                    rwall[lane:r1, x_] = orig[lane:r1, x_]
        else:
            for y_ in range(r0, min(r1, rwall.shape[0])):
                if orig[y_, c0 - 1]:
                    rwall[y_, c0:lane + 1] = orig[y_, c0:lane + 1]
                if c1 < rwall.shape[1] and orig[y_, c1]:
                    rwall[y_, lane:c1] = orig[y_, lane:c1]
    out_mask = outside_mask(rwall) & ~np.isin(labels, list(keep))  # reachable from the sheet edge and not a room or hallway
    n_cut = len(door_log) + cut_doors(rwall, centres, mpu, log=door_log, outside=out_mask, spaces=np.isin(labels, list(keep)))
    n_drawn_ = len(door_log)
    n_cut += cut_doors(rwall, inferred_centres, mpu, log=door_log, outside=out_mask, spaces=np.isin(labels, list(keep)))
    # every room must be reachable from a hallway through doors and openings: build the room graph, add doors where it is not
    if corr_ids:
        corr_set_, corr0_ = set(corr_ids), corr_ids[0]
        off_ = int(0.6 * ppm)

        def node_(py_, px_):
            if not (0 <= py_ < labels.shape[0] and 0 <= px_ < labels.shape[1]):
                return None
            v_ = int(labels[py_, px_])
            if shaped and v_ not in (0, outside) and v_ not in keep:
                return v_  # a small space with no number still leads from one room to the next
            return corr0_ if v_ in corr_set_ else (v_ if v_ in keep else None)
        adj_ = collections.defaultdict(set)

        def link_(p_, q_):
            u_, v_ = node_(*p_), node_(*q_)
            if u_ is not None and v_ is not None and u_ != v_:
                adj_[u_].add(v_)
                adj_[v_].add(u_)
        for entry_ in door_log:
            link_(*door_sides(*entry_, off_))
        for g_ in gaps:
            link_(*g_["sides"])
        for ax_, at_, a_, b_, _t in ([] if shaped else openings):
            mx_, my_ = to_px((a_ + b_) / 2, at_) if ax_ == "h" else to_px(at_, (a_ + b_) / 2)
            link_((my_ - off_, mx_), (my_ + off_, mx_)) if ax_ == "h" else link_((my_, mx_ - off_), (my_, mx_ + off_))

        def reach_(from_=(corr0_,)):
            seen_, todo_ = set(from_), list(from_)
            while todo_:
                for n_ in adj_[todo_.pop()]:
                    if n_ not in seen_:
                        seen_.add(n_)
                        todo_.append(n_)
            return seen_
        # A room whose only drawn door is to the outdoors, such as a plant room or an outside stair, gets no invented one.
        entered_ = {node_(*p_) for g_ in (shaped[7] if shaped else []) if g_.get("exterior") for p_ in g_["sides"]} - {None}
        outdoors_ = reach_(entered_) - reach_()
        rooms_ = [r_ for r_ in keep if r_ not in corr_set_ and r_ not in outdoors_]
        name_ = lambda r_: region_room[r_].get("locationCode") if r_ in region_room else f"extra{r_}"
        reach0_ = reach_()
        blocked0_ = [r_ for r_ in rooms_ if r_ not in reach0_]
        print(f"entered only from outdoors: {[name_(r_) for r_ in outdoors_ if r_ in keep]}")
        print(f"no drawn way in: {[name_(r_) for r_ in blocked0_]}")
        added_links_ = 0
        for _pass in range(6):
            reach1_ = reach_()
            todo_rooms_ = [r_ for r_ in rooms_ if r_ not in reach1_]
            progress_ = False
            for r_ in todo_rooms_:
                if r_ in reach_():
                    continue
                ys_, xs_ = np.nonzero(labels == r_)
                if len(ys_) == 0:
                    continue
                y0_, y1_, x0_, x1_ = max(ys_.min() - 20, 0), ys_.max() + 21, max(xs_.min() - 20, 0), xs_.max() + 21
                m_ = labels[y0_:y1_, x0_:x1_] == r_
                ring_ = _grow(m_, 14) & ~m_
                lab_c_ = labels[y0_:y1_, x0_:x1_]
                cands_ = collections.Counter(int(v_) for v_ in lab_c_[ring_] if int(v_) in keep and int(v_) != r_)
                reach_now_ = reach_()
                for q_, cnt_ in cands_.most_common():
                    qn_ = corr0_ if q_ in corr_set_ else q_
                    if qn_ not in reach_now_ or cnt_ < int(DOOR_CUT_M[0] * ppm):
                        continue
                    py_, px_ = np.nonzero(_grow(m_, 9) & ~m_ & (lab_c_ == q_))
                    if len(py_) == 0:
                        continue
                    order_ = np.lexsort((px_, py_))
                    done_ = False
                    for frac_ in (0.5, 0.25, 0.75, 0.1, 0.9, 0.4, 0.6, 0.0, 1.0):
                        k_ = min(int(len(py_) * frac_), len(py_) - 1)
                        cy_, cx_ = int(py_[order_[k_]]) + y0_, int(px_[order_[k_]]) + x0_
                        back_ = rwall.copy()
                        if cut_doors(rwall, [(cx_, cy_)], mpu, log=door_log):
                            if shaped and {node_(*p_) for p_ in door_sides(*door_log[-1], off_)} != {r_, qn_}:
                                rwall[:] = back_  # it opened some other wall
                                door_log.pop()
                                continue
                            done_ = True
                            break
                    if done_:
                        wy2_, wx2_ = door_log[-1][2], door_log[-1][1]
                        horiz2_ = door_log[-1][0]
                        a_n_ = node_(wy2_ - off_, wx2_) if horiz2_ else node_(wy2_, wx2_ - off_)
                        b_n_ = node_(wy2_ + off_, wx2_) if horiz2_ else node_(wy2_, wx2_ + off_)
                        if a_n_ is not None and b_n_ is not None and a_n_ != b_n_:
                            adj_[a_n_].add(b_n_)
                            adj_[b_n_].add(a_n_)
                        else:  # the cut missed the shared wall: still count the intended pair
                            adj_[r_].add(qn_)
                            adj_[qn_].add(r_)
                        added_links_ += 1
                        progress_ = True
                        break
            if not progress_:
                break
        reach2_ = reach_()
        blocked2_ = [name_(r_) for r_ in rooms_ if r_ not in reach2_]
        others_ = _grow(np.isin(labels, [k_ for k_ in keep if k_ in reach2_ or k_ in corr_set_]), int(0.4 * ppm))
        n_drop_ = 0
        for r_ in rooms_:
            if r_ not in reach2_ and r_ not in region_room:  # an unmatched pocket nothing leads to is not a room: drop its walls
                rwall[_grow(labels == r_, int(0.5 * ppm)) & rwall & ~others_] = False
                n_drop_ += 1
        print(f"unreachable unmatched pockets dropped: {n_drop_}")
        print(f"rooms not reachable by a door from a hallway: {len(blocked0_)} before, doors added to fix: {added_links_}, still blocked: {len([r_ for r_ in rooms_ if r_ not in reach2_ and r_ in region_room])} matched rooms, {len(blocked2_)} in all")
    # hallway only interiors: every room that is not a suite bedroom or bath needs its own door or opening onto a hallway
    fixed_ = []
    gap_door_ = {}  # door index -> room code, for doors cut in a hallway wall that open into a gap strip in front of the room
    o_h_ = int(0.6 * ppm)
    corr_px_ = set(corr_ids)

    def hall_side_(py_, px_):
        return 0 <= py_ < labels.shape[0] and 0 <= px_ < labels.shape[1] and int(labels[py_, px_]) in corr_px_

    if corr_ids:
        def room_side_(py_, px_):
            return int(labels[py_, px_]) if 0 <= py_ < labels.shape[0] and 0 <= px_ < labels.shape[1] and int(labels[py_, px_]) in region_room and int(labels[py_, px_]) not in corr_px_ else None

        def hall_rooms_(doors_=None, with_open_=True):
            got_ = set()
            marks_ = [(h_, wx_, wy_) for h_, wx_, wy_ in (door_log if doors_ is None else doors_)]
            for ax_, at_, a_, b_, _t in (openings if with_open_ else []):
                (xa_, ya_), (xb_, yb_) = (to_px(a_, at_), to_px(b_, at_)) if ax_ == "h" else (to_px(at_, a_), to_px(at_, b_))
                for t_ in (0.2, 0.5, 0.8):  # a wide opening can serve more than one room
                    marks_.append((ax_ == "h", int(xa_ + (xb_ - xa_) * t_), int(ya_ + (yb_ - ya_) * t_)))
            for h_, wx_, wy_ in marks_:
                p1_, p2_ = door_sides(h_, wx_, wy_, o_h_)
                for q_, r_ in ((p1_, p2_), (p2_, p1_)):
                    if hall_side_(*q_) and room_side_(*r_) is not None:
                        got_.add(room_side_(*r_))
            return got_
        have_ = hall_rooms_()
        fixed_, none_ = [], []
        for rid_, rm_ in ({} if shaped else region_room).items():  # with measured doorways, a room off another room is a fact
            code_ = rm_.get("locationCode") or ""
            if rid_ in corr_px_ or rid_ in have_ or re.fullmatch(r"\d+[A-Z]", code_):
                continue
            ok_ = False
            for reach_ in (HALL_REACH_PX, 2 * HALL_REACH_PX):  # the second pass bridges a gap strip between the room and the hallway wall
                band_ = _grow(labels == rid_, reach_) & _grow(np.isin(labels, corr_ids), reach_) & rwall  # wall between this room and a hallway
                py_, px_ = np.nonzero(band_)
                if len(py_) < DOOR_CUT_M[0] * ppm:
                    continue
                order_ = np.lexsort((px_, py_))
                for frac_ in (0.5, 0.25, 0.75, 0.1, 0.9, 0.4, 0.6, 0.0, 1.0):
                    k_ = min(int(len(py_) * frac_), len(py_) - 1)
                    back_, n_log_ = rwall.copy(), len(door_log)
                    if cut_doors(rwall, [(int(px_[order_[k_]]), int(py_[order_[k_]]))], mpu, log=door_log):
                        h2_, x2_, y2_ = door_log[-1]
                        sd_ = ((y2_ - o_h_, x2_), (y2_ + o_h_, x2_)) if h2_ else ((y2_, x2_ - o_h_), (y2_, x2_ + o_h_))
                        far_ = room_side_(*sd_[1]) if hall_side_(*sd_[0]) else room_side_(*sd_[0]) if hall_side_(*sd_[1]) else -1
                        if far_ == rid_ or (reach_ > HALL_REACH_PX and far_ != -1 and (hall_side_(*sd_[0]) != hall_side_(*sd_[1]))):
                            ok_ = True
                            if far_ != rid_:
                                gap_door_[len(door_log) - 1] = code_
                            break
                        rwall[:] = back_  # the cut opened some other wall: undo it and try another spot
                        del door_log[n_log_:]
                if ok_:
                    break
            (fixed_ if ok_ else none_).append(code_)
        print(f"hallway doors: {len(fixed_)} added {fixed_}, still without {len(none_)} {none_}")
    half_ = DOOR_CUT_M[0] / 2
    def side_name_(py_, px_):
        v_ = int(labels[py_, px_]) if (0 <= py_ < labels.shape[0] and 0 <= px_ < labels.shape[1]) else 0
        if v_ in corr_ids:
            return "HALL"
        return region_room[v_].get("locationCode") if v_ in region_room else (f"extra{v_}" if v_ in keep else None)
    flat_ = lambda w_: min(abs(w_[0] - w_[2]), abs(w_[1] - w_[3])) < 0.01
    slant_px = lambda w_: [w_[0] * px_m_, SHEET_H * PX_PER_UNIT - w_[1] * px_m_, w_[2] * px_m_, SHEET_H * PX_PER_UNIT - w_[3] * px_m_]
    slants, placed_ = slanted_kit["slanted_walls"](faces, [slant_px(w_) for w_ in walls_out if not flat_(w_)], slant_doors,
                                                   [slant_px(w_["line"]) for w_ in windows if w_["axis"] == "d"],
                                                   shaped[6] if shaped else ~out_mask, px_m_)
    paths = [{"points": [[round(x_ / px_m_, 3), round(SHEET_H * mpu - y_ / px_m_, 3)] for x_, y_ in p_["line"]], "t": round(p_["t"] / px_m_, 3),
              "openings": [{**o_, "a": round(o_["a"] / px_m_, 3), "b": round(o_["b"] / px_m_, 3)} for o_ in p_["openings"]]} for p_ in slants]
    on_path_ = [((x0_ + x1_) / 2, (y0_ + y1_) / 2) for (x0_, y0_, x1_, y1_), ok_ in zip(slant_doors, placed_) if ok_]
    print(f"slanted and curved walls: {len(paths)}, {sum(len(p_['points']) > 2 for p_ in paths)} of them bent, {sum(len(p_['openings']) for p_ in paths)} openings, doorways placed {sum(placed_)} of {len(placed_)}")
    door_links = []
    hall_doors = []
    for i_, (h_, wx_, wy_) in enumerate(door_log):
        o_ = int(0.6 * ppm)
        a_, b_ = (side_name_(*p_) for p_ in door_sides(h_, wx_, wy_, o_))
        link = {"i": i_, "a": a_, "b": b_, "added": i_ >= n_drawn_}
        if i_ >= len(measured_) and any(math.hypot(wx_ - x_, wy_ - y_) <= ppm for x_, y_ in on_path_):
            link["slanted"] = True  # its opening is in `paths`; the line here only approximates it
        door_links.append(link)
        if i_ in gap_door_:
            hall_b_ = hall_side_(wy_ + o_, wx_) if h_ else hall_side_(wy_, wx_ + o_)
            a_, b_ = (gap_door_[i_], "HALL") if hall_b_ else ("HALL", gap_door_[i_])
        if "HALL" in (a_, b_) and a_ != b_ and (a_ if b_ == "HALL" else b_) and not str(a_ if b_ == "HALL" else b_).startswith("extra"):
            code_ = a_ if b_ == "HALL" else b_
            into_a_ = b_ == "HALL"  # room is on side a (north or west)
            nx_, ny_ = ((0, 1 if into_a_ else -1) if h_ else (-1 if into_a_ else 1, 0))
            rm_ = next((r_ for r_ in region_room.values() if r_.get("locationCode") == code_), {})
            kind_ = "stair" if "STAIR" in str(rm_.get("locDescription", "")) else "elevator" if "ELEVATOR" in str(rm_.get("locDescription", "")) else "room"
            hall_doors.append({"code": code_, "kind": kind_, "at": [round(wx_ / ppm, 3), round(SHEET_H * mpu - wy_ / ppm, 3)], "into": [nx_, ny_], "added": i_ >= n_drawn_})
    door_lines = [gap_line(measured_[h_, wx_, wy_]) if (h_, wx_, wy_) in measured_ else
                  ("h", round(y_m(wy_), 3), round(wx_ / ppm - half_, 3), round(wx_ / ppm + half_, 3)) if h_ else
                  ("v", round(wx_ / ppm, 3), round(y_m(wy_) - half_, 3), round(y_m(wy_) + half_, 3)) for h_, wx_, wy_ in door_log]
    if shaped:
        print(f"doorways measured {len(measured_)}, open edges {len(doorless)}, other drawn doors {n_drawn_ - len(measured_)}, guessed {len(door_log) - n_drawn_}")
    # stage 4: windows only where a wall is (a window with no wall within WINDOW_WALL_M floats in the air), openings already limited to real walls
    ring_edges_ = []
    for r_ in (octilinear_ring(r) for r in trace_rings(rwall)):
        for i_ in range(len(r_)):
            (ax_, ay_), (bx_, by_) = r_[i_ - 1], r_[i_]
            ax_, ay_, bx_, by_ = ax_ / ppm, SHEET_H * mpu - ay_ / ppm, bx_ / ppm, SHEET_H * mpu - by_ / ppm
            if abs(abs(bx_ - ax_) - abs(by_ - ay_)) < 0.02 and abs(bx_ - ax_) > 0.2:
                ring_edges_.append((ax_, ay_, bx_, by_))
    adoor_ = [tuple(v_ * mpu for v_ in l_[:4]) for l_ in d["lines"] if cad and cad.get(str(l_[6])) in ("A-DOOR", "A-FLOR-EQPM")]  # some bay panes are drawn on the equipment layer
    windows = windows + diag_windows(ring_edges_, adoor_)
    print(f"windows on 45 degree faces: {sum(1 for w_ in windows if w_['axis'] == 'd')}")
    near_w_ = _grow(orig, max(1, int(round(WINDOW_WALL_M * ppm))))
    n_win_all_ = len(windows)
    windows = [w_ for w_ in windows
               if (lambda p_: 0 <= p_[0] < near_w_.shape[1] and 0 <= p_[1] < near_w_.shape[0] and near_w_[p_[1], p_[0]])(
                   to_px((w_["line"][0] + w_["line"][2]) / 2, (w_["line"][1] + w_["line"][3]) / 2) if w_["axis"] == "d" else
                   to_px((w_["a"] + w_["b"]) / 2, w_["at"]) if w_["axis"] == "x" else to_px(w_["at"], (w_["a"] + w_["b"]) / 2))]
    print(f"stage 4: windows on a wall {len(windows)} of {n_win_all_} (the rest floated with no wall), cased openings {len(openings)}")
    # phase 1 picture for a hallway only interior: which rooms have a door onto a hallway (green drawn, orange only added, red none,
    # grey = a bedroom or bath with a letter suffix, reached through its suite)
    by_arc_ = hall_rooms_(door_log[:n_drawn_], False) if corr_ids else set()
    by_open_ = hall_rooms_([], True) if corr_ids else set()
    by_add_ = hall_rooms_(door_log[n_drawn_:], False) if corr_ids else set()
    ph1_ = np.full(labels.shape + (3,), 255, np.uint8)
    n_ph_ = collections.Counter()
    red_ = []
    for rid_, rm_ in region_room.items():
        code_ = rm_.get("locationCode") or ""
        if rid_ in corr_ids:
            ph1_[labels == rid_] = (200, 215, 255)
            continue
        if rid_ in by_arc_:
            col_, k_ = (150, 220, 150), "drawn door"
        elif rid_ in by_open_:
            col_, k_ = (120, 200, 230), "opening"
        elif rid_ in by_add_ or code_ in fixed_:
            col_, k_ = (255, 190, 90), "added door"
        elif re.fullmatch(r"\d+[A-Z]", code_):
            col_, k_ = (225, 225, 225), "suite sub-room"
        else:
            col_, k_ = (255, 110, 110), "none"
            red_.append(code_)
        n_ph_[k_] += 1
        ph1_[labels == rid_] = col_
    ph1_[rwall] = (0, 0, 0)
    write_png(dst.with_name(dst.stem + "-phase1-hall-doors.png"), ph1_.shape[1], ph1_.shape[0], ph1_.tobytes())
    print("phase 1 hallway doors:", dict(n_ph_), "red:", sorted(red_))
    st4_ = np.full(labels.shape + (3,), 255, np.uint8)
    st4_[np.isin(labels, list(keep))] = (235, 235, 235)
    st4_[rwall] = (0, 0, 0)
    def paint_(x0_, x1_, y0_, y1_, col_):
        st4_[max(y0_, 0):max(y1_, 0), max(x0_, 0):max(x1_, 0)] = col_
    for h4_, wx4_, wy4_ in door_log:
        r4_ = int(DOOR_CUT_M[0] * ppm / 2)
        paint_(wx4_ - r4_, wx4_ + r4_ + 1, wy4_ - 2, wy4_ + 3, (220, 0, 0)) if h4_ else paint_(wx4_ - 2, wx4_ + 3, wy4_ - r4_, wy4_ + r4_ + 1, (220, 0, 0))
    for ax_, at_, a_, b_, _t in openings:
        (xa_, ya_), (xb_, yb_) = (to_px(a_, at_), to_px(b_, at_)) if ax_ == "h" else (to_px(at_, a_), to_px(at_, b_))
        paint_(min(xa_, xb_), max(xa_, xb_) + 1, min(ya_, yb_) - 2, max(ya_, yb_) + 3, (0, 90, 255)) if ax_ == "h" else paint_(min(xa_, xb_) - 2, max(xa_, xb_) + 3, min(ya_, yb_), max(ya_, yb_) + 1, (0, 90, 255))
    for w_ in windows:
        if w_["axis"] == "d":
            for t_ in np.linspace(0, 1, 60):
                px4_, py4_ = to_px(w_["line"][0] + (w_["line"][2] - w_["line"][0]) * t_, w_["line"][1] + (w_["line"][3] - w_["line"][1]) * t_)
                paint_(px4_ - 3, px4_ + 4, py4_ - 3, py4_ + 4, (255, 140, 0))
            continue
        (xa_, ya_), (xb_, yb_) = (to_px(w_["a"], w_["at"]), to_px(w_["b"], w_["at"])) if w_["axis"] == "x" else (to_px(w_["at"], w_["a"]), to_px(w_["at"], w_["b"]))
        paint_(min(xa_, xb_) - 3, max(xa_, xb_) + 4, min(ya_, yb_) - 3, max(ya_, yb_) + 4, (255, 140, 0))
    st4_ = st4_[::2, ::2]
    write_png(dst.with_name(dst.stem + "-stage4-openings.png"), st4_.shape[1], st4_.shape[0], st4_.tobytes())
    rings = [r_ for r_ in (octilinear_ring(r) for r in trace_rings(rwall)) if len(r_) >= 3]
    fill = fill_rings(rings, rwall.shape)
    off_px, tot_px = int((fill ^ rwall).sum()), int(rwall.sum())
    bad = 0
    for r in rings:
        for i in range(len(r)):
            ex_, ey_ = r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]
            bad += not (abs(ex_) < 1e-6 or abs(ey_) < 1e-6 or abs(abs(ex_) - abs(ey_)) < 1e-6)
    k_ = mpu / PX_PER_UNIT
    room_wall_polys = [[[round(x_ * k_, 3), round((SHEET_H - y_ / PX_PER_UNIT) * mpu, 3)] for x_, y_ in r] for r in rings]
    print(f"room walls: {len(keep)} rooms ({len(extra)} unmatched regions added), leaking room pixels {leak}, doors cut {n_cut} of {len(centres)}, cased openings cut {len(openings)} of {n_open_raw} (the rest hold a door)")
    print(f"wall outlines: {len(rings)} rings, {sum(len(r) for r in rings)} vertices, edges not at 0/45/90 degrees {bad}, pixels differing from the wall mask {off_px} of {tot_px} ({100 * off_px / max(tot_px, 1):.2f}%); lines snapped {n_lines_raw} to {len(d['lines'])}")
    for ax_, at_, a0_, b0_, _t in openings:
        (xa_, ya_), (xb_, yb_) = (to_px(a0_, at_), to_px(b0_, at_)) if ax_ == "h" else (to_px(at_, a0_), to_px(at_, b0_))
        seen_ = set()
        for t_ in (0.2, 0.5, 0.8):  # a wide opening can serve more than one room
            mx_, my_ = int(xa_ + (xb_ - xa_) * t_), int(ya_ + (yb_ - ya_) * t_)
            sa_, sb_ = (side_name_(my_ - o_, mx_), side_name_(my_ + o_, mx_)) if ax_ == "h" else (side_name_(my_, mx_ - o_), side_name_(my_, mx_ + o_))
            code_ = sa_ if sb_ == "HALL" else sb_
            if "HALL" in (sa_, sb_) and sa_ != sb_ and code_ and not str(code_).startswith("extra") and code_ not in seen_:
                seen_.add(code_)
                into_a_ = sb_ == "HALL"
                nx_, ny_ = ((0, 1 if into_a_ else -1) if ax_ == "h" else (-1 if into_a_ else 1, 0))
                dsc_ = str(next((r_ for r_ in region_room.values() if r_.get("locationCode") == code_), {}).get("locDescription", ""))
                hall_doors.append({"code": code_, "kind": "stair" if "STAIR" in dsc_ else "elevator" if "ELEVATOR" in dsc_ else "room", "opening": True, "at": [round(mx_ / ppm, 3), round(SHEET_H * mpu - my_ / ppm, 3)], "into": [nx_, ny_], "added": False})
    # one entry per door: a room's doors closer than HALL_DOOR_MERGE_M are the same door (a double leaf or a door cut twice)
    merged_ = []
    for h_ in hall_doors:
        if not any(m_["code"] == h_["code"] and math.dist(m_["at"], h_["at"]) < HALL_DOOR_MERGE_M for m_ in merged_):
            merged_.append(h_)
    hall_doors[:] = merged_
    # phase 2: only the wall that faces a hallway (the strip within a wall thickness of it), doors and openings already cut out
    hall_m_ = np.isin(labels, corr_ids)
    hw_ = rwall & _grow(hall_m_, int(round(HALL_FACE_M * ppm)))
    # clean up: an opening removes stubs thinner than HALL_STUB_M, then pieces under HALL_MIN_AREA_M2 go
    n_st_ = max(1, int(round(HALL_STUB_M * ppm / 2)))
    hw_ = _grow(~_grow(~hw_, n_st_), n_st_) & hw_
    def ring_m2_(r_):
        return abs(sum(r_[i_ - 1][0] * r_[i_][1] - r_[i_][0] * r_[i_ - 1][1] for i_ in range(len(r_)))) / 2 * (mpu / PX_PER_UNIT) ** 2
    hw_rings = [r_ for r_ in (octilinear_ring(r) for r in trace_rings(hw_)) if len(r_) >= 3 and ring_m2_(r_) >= HALL_MIN_AREA_M2]
    hw_ = fill_rings(hw_rings, hw_.shape)
    hall_wall_polys = [[[round(x_ * k_, 3), round((SHEET_H - y_ / PX_PER_UNIT) * mpu, 3)] for x_, y_ in r] for r in hw_rings]
    # close any stretch of hallway edge that has no wall and no door or opening onto the hallway
    edge_ = _grow(hall_m_, 1) & ~hall_m_
    dm_ = np.zeros(labels.shape, bool)
    for h_, wx_, wy_ in door_log:
        pa_, pb_ = ((wy_ - o_h_, wx_), (wy_ + o_h_, wx_)) if h_ else ((wy_, wx_ - o_h_), (wy_, wx_ + o_h_))
        if hall_side_(*pa_) or hall_side_(*pb_):
            dm_[max(wy_ - 12, 0):wy_ + 13, max(wx_ - 12, 0):wx_ + 13] = True
    for ax_, at_, a_, b_, _t in openings:
        (xa_, ya_), (xb_, yb_) = (to_px(a_, at_), to_px(b_, at_)) if ax_ == "h" else (to_px(at_, a_), to_px(at_, b_))
        mx_, my_ = (xa_ + xb_) // 2, (ya_ + yb_) // 2
        pa_, pb_ = ((my_ - o_h_, mx_), (my_ + o_h_, mx_)) if ax_ == "h" else ((my_, mx_ - o_h_), (my_, mx_ + o_h_))
        if hall_side_(*pa_) or hall_side_(*pb_):
            dm_[max(min(ya_, yb_) - 12, 0):max(ya_, yb_) + 13, max(min(xa_, xb_) - 12, 0):max(xa_, xb_) + 13] = True
    gap_ = edge_ & ~_grow(hw_, 3) & ~dm_
    hw_ = hw_ | (_grow(gap_, 2) & ~hall_m_)
    print(f"hallway edge gaps closed: {int(gap_.sum())} px")
    hw_rings = [r_ for r_ in (octilinear_ring(r) for r in trace_rings(hw_)) if len(r_) >= 3 and ring_m2_(r_) >= HALL_MIN_AREA_M2]
    hall_wall_polys = [[[round(x_ * k_, 3), round((SHEET_H - y_ / PX_PER_UNIT) * mpu, 3)] for x_, y_ in r] for r in hw_rings]
    ph2_ = np.full(labels.shape + (3,), 255, np.uint8)
    ph2_[hall_m_] = (200, 215, 255)
    ph2_[hw_] = (0, 0, 0)
    for h4_, wx4_, wy4_ in door_log:
        r4_ = int(DOOR_CUT_M[0] * ppm / 2)
        if hw_[max(wy4_ - 6, 0):wy4_ + 7, max(wx4_ - 6, 0):wx4_ + 7].any() or hall_m_[max(wy4_ - 6, 0):wy4_ + 7, max(wx4_ - 6, 0):wx4_ + 7].any():
            ph2_[max(wy4_ - 2, 0):wy4_ + 3, max(wx4_ - r4_, 0):wx4_ + r4_ + 1] = (220, 0, 0) if h4_ else ph2_[max(wy4_ - 2, 0):wy4_ + 3, max(wx4_ - r4_, 0):wx4_ + r4_ + 1]
            if not h4_:
                ph2_[max(wy4_ - r4_, 0):wy4_ + r4_ + 1, max(wx4_ - 2, 0):wx4_ + 3] = (220, 0, 0)
    write_png(dst.with_name(dst.stem + "-phase2-hall-walls.png"), ph2_.shape[1], ph2_.shape[0], ph2_.tobytes())
    ph3_ = ph2_.copy()
    kc_ = {"room": (0, 150, 0), "stair": (200, 0, 200), "elevator": (0, 170, 200), "opening": (0, 90, 255)}
    for hd_ in hall_doors:
        cx3_, cy3_ = int(hd_["at"][0] / mpu * PX_PER_UNIT), int((SHEET_H - hd_["at"][1] / mpu) * PX_PER_UNIT)
        ph3_[max(cy3_ - 5, 0):cy3_ + 6, max(cx3_ - 5, 0):cx3_ + 6] = kc_[hd_["kind"]]
        ex_, ey_ = cx3_ + hd_["into"][0] * 14, cy3_ - hd_["into"][1] * 14
        ph3_[max(min(cy3_, ey_) - 1, 0):max(cy3_, ey_) + 2, max(min(cx3_, ex_) - 1, 0):max(cx3_, ex_) + 2] = kc_[hd_["kind"]]
    write_png(dst.with_name(dst.stem + "-phase3-hall-doors-labeled.png"), ph3_.shape[1], ph3_.shape[0], ph3_.tobytes())
    _by_ = collections.Counter(h_["kind"] for h_ in hall_doors)
    _multi_ = sorted(c_ for c_, n_ in collections.Counter(h_["code"] for h_ in hall_doors).items() if n_ > 1)
    print(f"phase 3 hallway doors with a label: {len(hall_doors)} {dict(_by_)}, rooms with more than one: {_multi_}")
    # community rooms (lounges, study spaces, kitchens, living rooms) get their full walls and windows, hallways their outline
    def rings_m_(mask_):
        return [[[round(x_ * k_, 3), round((SHEET_H - y_ / PX_PER_UNIT) * mpu, 3)] for x_, y_ in r_] for r_ in (octilinear_ring(r) for r in trace_rings(mask_)) if len(r_) >= 3]
    comm_ids_ = [rid_ for rid_, rm_ in region_room.items() if any(w_ in str(rm_.get("locDescription", "")) for w_ in COMMUNITY_WORDS)]
    comm_m_ = np.isin(labels, comm_ids_)
    cw_ = rwall & _grow(comm_m_, int(round(HALL_FACE_M * ppm)))
    cw_ = _grow(~_grow(~cw_, n_st_), n_st_) & cw_
    community_wall_polys = rings_m_(cw_)
    community_rooms = [{"code": region_room[rid_].get("locationCode"), "desc": str(region_room[rid_].get("locDescription")), "polys": rings_m_(labels == rid_)} for rid_ in comm_ids_]
    hall_polys = rings_m_(hall_m_)
    near_c_ = _grow(comm_m_, int(round(0.8 * ppm)))
    def win_mid_(w_):
        if w_["axis"] == "d":
            return (w_["line"][0] + w_["line"][2]) / 2, (w_["line"][1] + w_["line"][3]) / 2
        m_ = (w_["a"] + w_["b"]) / 2
        return (w_["at"], m_) if w_["axis"] == "x" else (m_, w_["at"])
    community_windows = [w_ for w_ in windows if near_c_[min(max(to_px(*win_mid_(w_))[1], 0), labels.shape[0] - 1), min(max(to_px(*win_mid_(w_))[0], 0), labels.shape[1] - 1)]]
    print(f"community rooms {len(community_rooms)}: {[c_['code'] for c_ in community_rooms]}, windows on them {len(community_windows)} of {len(windows)}")
    print(f"phase 2 hallway walls: {len(hall_wall_polys)} rings, {sum(len(r_) for r_ in hall_wall_polys)} vertices")
    match_issues = [
        {"id": rooms[ri]["locationCode"], "locId": rooms[ri].get("locId"), "building": rooms[ri].get("bldg"),
         "source": source, "reason": reason, "candidatePoints": [candidate_points[rid] for rid in sorted(rids)],
         **(label_point(ri) if source == "recognized-label" else {})}
        for ri, source, reason, rids in issues if not (source == "manual-pin" and reason == "no-credible-region" and ri in taken)
    ]
    plan = {
        "hallWallPolys": hall_wall_polys,
        "hallPolys": hall_polys, "communityRooms": community_rooms, "communityWallPolys": community_wall_polys, "communityWindows": community_windows,
        "source": str(src.name), "frame": "sheet meters, x east, y north, not registered to the world",
        "sheetWidth": SHEET_W, "sheetHeight": SHEET_H, "rasterPixelsPerSheetUnit": PX_PER_UNIT,
        "metersPerSheetUnit": round(mpu, 4),
        "calibration": {"hits": hits, "chance": chance, "method": "fixed" if fixed else "area-scan"},
        "rooms": out_rooms, "unmatchedRooms": unmatched, "roomMatchIssues": match_issues, "roomAreaBuilding": building,
        "casework": casework,  # unpaired faces that stand free in a room or form small fixtures, same layout as walls
        "walls": walls_out,  # x1, y1, x2, y2, thickness, paired (1 = two faces collapsed)
        "paths": paths,  # diagonal and curved walls: middle line, thickness, openings as meters along it from the first point
        "openings": [list(o_) for o_ in openings],  # cased openings found between collinear wall ends: axis, line, from, to, thickness
        "roomWallPolys": room_wall_polys,  # outlines of all wall, meters, every edge at 0, 45 or 90 degrees; outer rings counter clockwise, holes clockwise; doors and openings cut out; rooms closed by construction
        "boundaries": [[round(v, 3) for v in s[:4]] + [s[4]] for s in merged],  # room boundary lines, viewer layers 1, 2, 11
        "doorSwings": drop_curved_seats(find_doors(d["arcs"], mpu, *LEAF_M, turn=(LEAF_TURN, LEAF_TURN_MAX))),  # every leaf, also those drawn half open
        "windows": windows,
        "doorSymbols": door_like,
        "doorLines": door_lines,
        "doorLinks": door_links,
        "exteriorDoors": [{"room": side_name_(*next(p_ for p_ in g_["sides"] if side_name_(*p_))), "line": list(gap_line(g_))} for g_ in (shaped[7] if shaped else [])
                          if g_.get("exterior") and any(side_name_(*p_) for p_ in g_["sides"])],
        "hallDoors": hall_doors,  # one per door between a hallway and a room: code, kind (room, stair, elevator), meters, unit step into the room, added = not from a drawn swing
        "addedDoors": added_doors,
    }
    dst.write_text(json.dumps(plan, separators=(",", ":")))
    print(f"walls {len(walls_out)} ({sum(1 for w_ in walls_out if w_[5] == 1)} paired, median thickness {float(np.median([w_[4] for w_ in walls_out if w_[5] == 1] or [0])):.2f} m)  casework dropped {len(casework)}  overlap merge {n_before} to {len(walls_out) - n_filled}  crack ends closed {n_closed}  inferred walls {n_filled}  boundaries {len(merged)}  door swings {len(doors)}  door symbols {len(door_symbols)}  windows {len(windows)}  unmatched rooms {len(unmatched)}")

    # overlay: walls, door swings (green), matched room points (blue)
    w, h = walls.shape[1], walls.shape[0]
    px = bytearray([255]) * (w * h * 3)
    pal = {1: (224, 0, 0), 2: (0, 64, 255), 11: (255, 0, 255)}
    g = [rasterize(boundaries, (n,), thick=0) for n in (*WALL_LAYERS, VOID_LAYER)]
    for layer, grid in zip((1, 2, 11), g):
        yy, xx = np.nonzero(grid)
        for y, x in zip(yy, xx):
            px[(y * w + x) * 3:(y * w + x) * 3 + 3] = bytes(pal[layer])
    def dot(x, y, c, r=3):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if 0 <= x + dx < w and 0 <= y + dy < h:
                    px[((y + dy) * w + x + dx) * 3:((y + dy) * w + x + dx) * 3 + 3] = bytes(c)
    for r in out_rooms:
        dot(int(r["inside"][0] / mpu * PX_PER_UNIT), int((SHEET_H - r["inside"][1] / mpu) * PX_PER_UNIT), (0, 90, 255), 4)
    for dr in doors:
        dot(int(dr["hinge"][0] / mpu * PX_PER_UNIT), int((SHEET_H - dr["hinge"][1] / mpu) * PX_PER_UNIT), (0, 170, 0), 3)
    for ad in added_doors:
        dot(int(ad["at"][0] / mpu * PX_PER_UNIT), int((SHEET_H - ad["at"][1] / mpu) * PX_PER_UNIT), (160, 0, 160), 5)
    for win in windows:
        for t in np.linspace(0, 1, 40):
            if win["axis"] == "d":
                x, y = win["line"][0] + (win["line"][2] - win["line"][0]) * t, win["line"][1] + (win["line"][3] - win["line"][1]) * t
            else:
                tt = win["a"] + (win["b"] - win["a"]) * t
                x, y = (tt, win["at"]) if win["axis"] == "x" else (win["at"], tt)
            dot(int(x / mpu * PX_PER_UNIT), int((SHEET_H - y / mpu) * PX_PER_UNIT), (255, 140, 0), 1)
    write_png(dst.with_suffix(".png"), w, h, px)
    rp = bytearray([255]) * (w * h * 3)
    yy, xx = np.nonzero(fill)  # drawn from the traced outlines, not the mask
    for y, x in zip(yy.tolist(), xx.tolist()):
        rp[(y * w + x) * 3:(y * w + x) * 3 + 3] = b"\x00\x00\x00"
    px, dot_src = rp, None
    for c_ in centres:
        dot(c_[0], c_[1], (0, 90, 255), 5)
    for win in windows:
        for t in np.linspace(0, 1, 40):
            if win["axis"] == "d":
                x, y = win["line"][0] + (win["line"][2] - win["line"][0]) * t, win["line"][1] + (win["line"][3] - win["line"][1]) * t
            else:
                tt = win["a"] + (win["b"] - win["a"]) * t
                x, y = (tt, win["at"]) if win["axis"] == "x" else (win["at"], tt)
            dot(int(x / mpu * PX_PER_UNIT), int((SHEET_H - y / mpu) * PX_PER_UNIT), (255, 140, 0), 3)
    write_png(dst.with_name(dst.stem + "-roomwalls.png"), w, h, px)


def argv_is_test(argv):
    return len(argv) > 1 and argv[1] == "--selftest"


def selftest():
    """Two boxes of known size: regions are found, match their room areas, and collinear walls merge."""
    mpu = 10.0
    mislabeled = [[0, 0, 1, 0, 11, 0, 42], [0, 1, 1, 1, 15, 0, 43]]
    assert boundary_lines(mislabeled, {"42": "A-FLOR-EQPM", "43": "A-SPAC-INTR"}) == [(0, 1, 1, 1, 2, 0, 43)]
    assert _hits(np.array([100]), np.array([1.0]), 20, CAL_TOL) == 1
    box = lambda x0, y0, x1, y1: [[x0, y0, x1, y0, 1], [x1, y0, x1, y1, 1], [x1, y1, x0, y1, 1], [x0, y1, x0, y0, 1]]
    lines = box(1.0, 1.0, 1.8, 2.0) + box(3.0, 1.0, 3.6, 1.7)  # 8 x 10 m and 6 x 7 m, so the wall pixel costs under 2 percent
    st = region_stats(label_regions(rasterize(lines, (1,), thick=0)))
    rooms = [{"polySqft": 80 / SF_TO_M2}, {"polySqft": 42 / SF_TO_M2}]
    got, ambiguous = match_rooms({k: v for k, v in st.items() if v >= MIN_REGION_PX and v < 50000}, rooms, mpu)
    assert len(got) == 2 and not ambiguous, (got, ambiguous)
    got, ambiguous = match_rooms({1: 4000, 2: 4000}, [{"polySqft": 10 / SF_TO_M2}] * 2, mpu)
    assert not got and ambiguous == {0: [1, 2], 1: [1, 2]}, (got, ambiguous)

    # The DB IDs are unrelated to the hex handles. Prove all three links on the actual raster.
    tagged = [(*line, 0, 101) for line in lines[:4]] + [(*line, 0, 202) for line in lines[4:]]
    text_stroke = [3.2, 1.3, 3.3, 1.4, 0, 0, 303]
    room_labels = label_regions(rasterize(tagged, (1,), thick=0))
    a, b = [1.4, 1.5], [3.25, 1.35]
    aid, bid = (point_region(room_labels, point) for point in (a, b))
    closed = {rid: st[rid] for rid in (aid, bid)}
    rooms = [{"locationCode": "A", "polySqft": 80 / SF_TO_M2, "objectHandle": "000af"},
             {"locationCode": "B", "polySqft": 42 / SF_TO_M2, "hatchObjectHandle": "BE", "roomTextHandle": "C1"}]
    capture = {"lines": tagged + [text_stroke], "externalIds": {"AF": 101, "be": 202, "C1": 303}}
    assert ready_object_regions(capture, rooms, tagged, room_labels, closed, mpu) == {0: {aid}, 1: {bid}}
    capture["externalIds"] = {"C1": 303}
    assert ready_object_regions(capture, rooms, tagged, room_labels, closed, mpu) == {1: {bid}}
    capture["externalIds"] = {"AF": 101, "00af": 202}
    assert not ready_object_regions(capture, rooms, tagged, room_labels, closed, mpu)

    no_edges = set()
    matched, sources, issues = match_evidence(
        room_labels, closed, rooms, mpu, {0: [v * mpu for v in a]}, {0: {bid}}, {"B": b},
        "locationCode", no_edges,
    )
    assert matched[aid][0] == 0 and sources == {aid: "manual-pin", bid: "recognized-label"} and len(issues) == 1
    matched, sources, issues = match_evidence(
        room_labels, closed, rooms, mpu, {}, {}, {"A": b, "B": b}, "locationCode", no_edges,
    )
    assert not matched and not sources and len(issues) == 2
    matched, sources, issues = match_evidence(
        room_labels, closed, rooms, mpu, {}, {0: {aid}}, {"B": b}, "locationCode", no_edges,
    )
    assert sources == {aid: "ready-object", bid: "recognized-label"} and not issues
    matched, sources, issues = match_evidence(
        room_labels, closed, rooms, mpu, {}, {}, {"A": [1.8, 1.5]}, "locationCode", no_edges,
        skip_area={1}, label_bounds={"A": [1.77, 1.48, 1.83, 1.52]},
    )
    assert sources == {aid: "recognized-label"} and not issues
    sparse = np.zeros((100, 100), dtype=np.int32)
    sparse[10:70, 10:12] = 5
    sparse[68:70, 10:80] = 5
    sparse_stats = region_stats(sparse)
    room = {"locationCode": "A", "polySqft": sparse_stats[5] * (mpu / PX_PER_UNIT) ** 2 / SF_TO_M2}
    matched, _, issues = match_evidence(sparse, sparse_stats, [room], mpu, {}, {}, {}, "locationCode", no_edges)
    assert not matched and issues == [(0, "area", "sparse-area-region", {5})]
    matched, sources, issues = match_evidence(sparse, sparse_stats, [room], mpu, {}, {0: {5}}, {}, "locationCode", no_edges)
    assert sources == {5: "ready-object"} and not issues
    merged = merge_collinear([(0, 0, 1, 0, 1), (1, 0, 2, 0, 1), (5, 0, 6, 0, 1)])
    assert len(merged) == 2, merged
    wl = [[0, 0, 5 / mpu, 0, 2], [0, 0.1 / mpu, 2 / mpu, 0.1 / mpu, 7], [0.2 / mpu, 0.2 / mpu, 2 / mpu, 0.2 / mpu, 7],
          [0, 9 / mpu, 2 / mpu, 9 / mpu, 7]]  # two sash lines on the wall, one stray far away
    win = find_windows(wl, mpu)
    assert len(win) == 1 and win[0]["lines"] == 2, win
    two = [[0, 0, 4 / mpu, 0, 3, 0, 1], [0, 0.3 / mpu, 4 / mpu, 0.3 / mpu, 3, 0, 2], [0, 5 / mpu, 4 / mpu, 5 / mpu, 3, 0, 3]]
    ws = collapse_walls(two, {}, mpu)
    paired = [w_ for w_ in ws if w_[5]]
    assert len(paired) == 1 and abs(paired[0][4] - 0.3) < 1e-6 and abs(paired[0][1] - 0.15) < 1e-6, ws
    assert len(ws) == 2, ws  # plus the lone face 5 m away, thin
    ov = resolve_overlaps([[0, 0, 4, 0, 0.2, 1], [1, 0.1, 5, 0.1, 0.2, 1], [0.5, 0.05, 3, 0.05, 0.09, 0]])  # two overlapping thick walls and a leftover face inside
    foot = lambda w_: (min(w_[1], w_[3]) - w_[4] / 2, max(w_[1], w_[3]) + w_[4] / 2)
    for i_ in range(len(ov)):
        for j_ in range(i_ + 1, len(ov)):
            a_, b_ = ov[i_], ov[j_]
            sx = min(max(a_[0], a_[2]), max(b_[0], b_[2])) - max(min(a_[0], a_[2]), min(b_[0], b_[2]))
            sy = abs((a_[1] + a_[3]) / 2 - (b_[1] + b_[3]) / 2) < (a_[4] + b_[4]) / 2 - 0.01
            assert not (sx > 0.05 and sy), ov
    assert abs(sum(w_[2] - w_[0] for w_ in ov) - 5.0) < 1e-6 and len(ov) == 3, ov  # union covers x 0 to 5; bands 0.2, 0.3, 0.2
    cc, nc = close_cracks([[0, 0, 3.8, 0, 0.2, 1], [4.0, -2, 4.0, 2, 0.2, 1], [8, 0, 8.7, 0, 0.2, 1], [9.6, 0, 11, 0, 0.2, 1], [20, 0, 20.9, 0, 0.2, 1], [21.0, 0, 22, 0, 0.2, 1]])  # last two: collinear, 0.1 m apart  # 0.1 m short of a wall; a 0.9 m door gap
    assert nc == 3 and abs(cc[0][2] - 3.91) < 1e-9 and abs(cc[2][2] - 8.7) < 1e-9 and abs(cc[3][0] - 9.6) < 1e-9, (nc, cc)
    assert cc[4][2] < cc[5][0] + 0.03 and cc[4][2] - cc[5][0] < 0.03, cc  # they meet in the middle, overlapping only by the embeds
    fw, nf = fill_boundary_gaps([[0, 0, 4, 0, 0.2, 1], [4.0, -3, 4.0, 3, 0.2, 1], [9, -3, 9, 3, 0.2, 1], [0, 8, 3, 8, 0.2, 1], [5, 8, 7, 8, 0.2, 1]], [(0, 0, 4, 0, 1), (4.2, 0, 8.8, 0, 1), (4.2, 0.2, 8.8, 0.2, 1), (0, 3, 0.5, 3, 1), (10, 0, 12, 0, 11), (3, 8, 5, 8, 1)])  # 3 m x 4.6 m gap between two crosswalls, a 2 m doorway, a stub, a layer 11 line
    assert nf == 1 and fw[-1][5] == 2 and 4.4 < fw[-1][2] - fw[-1][0] < 5.0, (nf, fw)  # the 4.6 m stretch once (two room lines merge); doorway, stub and layer 11 skipped
    lab = np.zeros((60, 100), dtype=np.int32)
    lab[10:40, 10:40], lab[10:40, 44:80] = 1, 2  # two rooms with a 4 px line between them
    rw, lk = room_walls(lab, {1, 2}, 10.0)  # 0.05 m per px, band 6 px
    assert lk == 0 and rw[20, 41:44].all() and rw[20, 4:10].all() and not rw[20, 10:40].any(), lk  # closed, gap filled, outer band
    assert sum((x1 - x0) * (y1 - y0) for x0, y0, x1, y1 in mask_to_boxes(rw)) == int(rw.sum())
    op = find_openings([[0, 0, 3, 0, 0.2, 1], [6.5, 0, 9, 0, 0.2, 1], [12, 0, 12.5, 0, 0.2, 1], [0, 5, 3, 5, 0.2, 1], [4, 4, 4, 6, 0.2, 1], [6.5, 5, 9, 5, 0.2, 1], [20, 0, 21, 0, 0.2, 2], [22.5, 0, 24, 0, 0.2, 1], [30, 0, 31, 0, 0.2, 1], [34.5, 0, 36, 0, 0.2, 1], [32, 0.2, 33.5, 1.2, 0.2, 1]])
    assert op == [("h", 0.0, 3.0, 6.5, 0.2), ("h", 0.0, 9.0, 12.0, 0.2)], op  # 3.5 m and 3 m gaps yes; the y = 5 gap is crossed by a wall; the inferred wall and the 5 m gap at x 12.5 to 22.5 are not; a diagonal bay wall inside the gap at x 31 to 34.5 closes it
    nd = cut_doors(rw, [(42, 20), (200, 200)], 10.0)  # one door on the shared wall, one far from any wall
    assert nd == 1 and not rw[20, 41:44].any() and rw[5, 20], nd
    bm = np.zeros((300, 300), dtype=bool)
    bm[100, 20:280] = True  # one room boundary line, y = 100 px
    mp = 10.0
    ytop = (SHEET_H - 100 / 200) * mp  # its y in meters
    free = [[10, 5, 11, 5, 0.09, 0], [11, 5, 11, 5.6, 0.09, 0], [11, 5.6, 10, 5.6, 0.09, 0], [10, 5.6, 10, 5, 0.09, 0]]  # a 1 x 0.6 m box, no boundary near
    onwall = [[1.0, ytop, 6.0, ytop, 0.09, 0]]
    thick = [[10, 5, 12, 5, 0.3, 1]]
    kept, gone = drop_casework(free + onwall + thick, bm, mp)
    assert len(gone) == 4 and len(kept) == 2, (kept, gone)
    # door rule: a 940 corridor above a bedroom with no door; the bedroom gets a door on the shared wall
    lab = np.zeros((220, 220), dtype=np.int32)
    lab[10:80, 10:210] = 1  # corridor
    lab[82:210, 10:100] = 2  # bedroom (wall rows 80 and 81, as thin as the real ones)
    got, has_ = plan_missing_doors(lab, {1: {"locType": "940", "locationCode": "C"}, 2: {"locType": "910", "locationCode": "B"}}, [], 10.0, px=200)
    assert [(a["room"], a["to"]) for a in got] == [("B", "C")], got
    got2, _ = plan_missing_doors(lab, {1: {"locType": "940"}, 2: {"locType": "910"}}, [(50, 81)], 10.0, px=200)
    assert got2 == [], got2
    # Two rooms with a wall between them and a third open to the second across one stroke: only the wall is an edge.
    lab = np.full((60, 160), 9, dtype=np.int32)
    lab[10:50, 10:50], lab[10:50, 56:100], lab[10:50, 101:150] = 1, 2, 3
    lab[10:50, 100] = 0
    at_x = sorted(round((e[0] / mpu) * PX_PER_UNIT) for e in shape_edges(lab, {1, 2, 3}, lab != 9, mpu) if abs(e[0] - e[2]) < 1e-6)
    assert at_x == [10, 50, 56, 150], at_x
    # A doorway notch deeper than a pixel splits a wall's edge in three and leaves its two sides where they were.
    room = np.zeros((30, 60), dtype=bool)
    room[5:20, 5:55] = True
    room[20:23, 20:35] = True
    assert {(35, 20, 55, 20), (20, 23, 35, 23), (5, 20, 20, 20)} == {(min(a, c), b, max(a, c), d) for a, b, c, d in straight_runs(trace_rings(room)[0]) if b == d and b >= 20}
    # Paint edges: the short piece beside a doorway is kept, a measured opening is cut out, and an open leaf is not a wall.
    edge = [[0, 2, 0.5, 2, 2], [1.4, 2, 4, 2, 2]]
    assert fill_boundary_gaps([], edge)[1] == 1 and fill_boundary_gaps([], edge, painted=True)[1] == 2
    assert cut_inferred([[0, 2, 4, 2, 0.09, 2], [0, 2, 4, 2, 0.2, 1]], [("h", 2.1, 1, 3, 0)]) == [[0, 2, 1, 2, 0.09, 2], [3, 2, 4, 2, 0.09, 2], [0, 2, 4, 2, 0.2, 1]]
    faces = [[0, 2, 4, 2, 0.09, 2], [0, 2.3, 4, 2.3, 0.09, 2]]
    assert open_far_faces(faces, [("h", 2.1, 1, 2)]) == [faces[0], [0, 2.3, 1, 2.3, 0.09, 2], [2, 2.3, 4, 2.3, 0.09, 2]]
    # A hall 0.4 m deep keeps both its walls (outsides away from each other); the two faces of a 0.4 m wall are one.
    assert fill_boundary_gaps([], [[0, 1, 4, 1, 2], [4, 0.6, 0, 0.6, 2]], painted=True)[1] == 2
    assert fill_boundary_gaps([], [[4, 1, 0, 1, 2], [0, 0.6, 4, 0.6, 2]], painted=True)[1] == 1
    leaf, beside = [0.5, 2, 0.5, 2.9, 0.09, 2], [0.4, 2, 0.4, 5, 0.09, 2]
    assert drop_open_leaves([leaf, beside], [(0.5, 2, 0.9, 0, math.pi / 2)], [("h", 2, 0.5, 1.4)]) == [beside]
    swing = lambda r, start=0.0: [1, 1, start, (start + math.pi / 2) % (2 * math.pi), r, 0]
    assert len(find_doors([swing(0.9, 6.0)], 1)) == 1, "a swing across the zero angle"
    half = [(0, 0, 1, 1.8, 0.9, 4)]
    assert not find_doors(half, 1) and len(find_doors(half, 1, *LEAF_M, turn=(LEAF_TURN, LEAF_TURN_MAX))) == 1, "a leaf drawn half open"
    assert len(drop_curved_seats(find_doors([swing(0.7), swing(0.8), swing(0.9)], 1))) == 0
    print("selftest ok")


if __name__ == "__main__":
    selftest() if argv_is_test(sys.argv) else main(sys.argv)
