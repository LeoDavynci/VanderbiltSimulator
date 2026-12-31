"""Diagonal and curved walls for ready_floor_to_plan.py.

The rest of the converter works along rows and columns, where a diagonal is a staircase. The drawing itself has clean
lines for these walls, so their shape comes from its strokes, and the painted rooms only tell which strokes are walls:
those with a room along one side and something else along the other. The two faces of a wall become its middle line.
Image points are (x, y) in pixels with y down. Self-check: tools/ready/rooms_selftest.py
"""
import math

import numpy as np

OFF_AXIS = 0.02  # rise over run (about 1 degree) from which a stroke is slanted
JOG_PX = 2  # and it must climb this much
TOUCH_PX = 1.5  # stroke ends this close are one point
SIDE_PX = (1.5, 2.5, 3.5)  # how far beside a stroke its room is looked for
LEAST_M = 0.45  # shorter slanted walls are column corners and fixtures
BEND = math.radians(50)  # a sharper corner than this ends one wall and starts the next
FACES_M = 0.6  # the two faces of a wall are at most this far apart
THIN_M = 0.09  # width of a wall with one face
CHORD_M = 0.4  # an arc is written as straight pieces about this long, and shorter level strokes can be part of a curve
SAME_M = 0.35  # a drawn line this close to a path is that path
SAME_FACE_PX = 4
SCREEN_M = 1.0  # a shorter drawn line inside a room is a toilet stall door or a fixture
DOOR_NEAR_M = 0.5
CORNER_M = 0.5  # wall ends this close to where their lines cross meet there


def arc_line(cx, cy, r, start, end, px_per_m):
    """An arc of the drawing (counter clockwise, y up) as points."""
    sweep = (end - start) % (2 * math.pi) or 2 * math.pi
    t = start + sweep * np.linspace(0, 1, max(2, math.ceil(sweep * r / (CHORD_M * px_per_m))) + 1)
    return np.column_stack((cx + r * np.cos(t), cy - r * np.sin(t)))


def is_slanted(line):
    if len(line) > 2:
        return True  # an arc, even one that ends level with its start
    dx, dy = np.abs(np.asarray(line[-1]) - line[0])
    return min(dx, dy) >= JOG_PX and min(dx, dy) > OFF_AXIS * max(dx, dy)


def clean(line):
    """A line without points that repeat the one before."""
    line = np.asarray(line, dtype=float)
    return line[np.concatenate(([True], np.hypot(*np.diff(line, axis=0).T) > 0.01))]


def chains(strokes):
    """Joins strokes that continue each other into longer lines. A stroke drawn twice counts once."""
    once = {(*sorted((tuple(np.round(s[0])), tuple(np.round(s[-1])))), tuple(np.round(np.mean(s, axis=0)))): s for s in strokes}
    lines = [line for line in map(clean, once.values()) if len(line) > 1]
    ends = {}
    cell = lambda p: (int(p[0] // TOUCH_PX), int(p[1] // TOUCH_PX))
    for i, line in enumerate(lines):
        for end in (0, 1):
            ends.setdefault(cell(line[-end]), []).append((i, end))
    used = np.zeros(len(lines), dtype=bool)

    def follow(point, way):
        """The unused stroke that goes on from a point most directly, pointing onward."""
        best, least = None, BEND
        cx, cy = cell(point)
        for key in ((cx + a, cy + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
            for i, end in ends.get(key, ()):
                line = lines[i][::-1] if end else lines[i]
                if used[i] or math.dist(line[0], point) > TOUCH_PX:
                    continue
                on = line[1] - line[0]
                turn = abs(math.atan2(way[0] * on[1] - way[1] * on[0], way @ on))
                if turn < least:
                    best, least = (i, line), turn
        return best

    out = []
    for i in sorted(range(len(lines)), key=lambda k: -math.dist(lines[k][0], lines[k][-1])):
        if used[i] or not is_slanted(lines[i]):
            continue
        used[i], line = True, lines[i]
        for _ in range(2):
            while more := follow(line[-1], line[-1] - line[-2]):
                used[more[0]] = True
                line = clean(np.concatenate((line, more[1][1:])))
            line = line[::-1]
        out.append(line)
    return out


def walk(line, step=1.0):
    """Points every `step` pixels along a line with the unit normal pointing left of travel on screen (out of the room)."""
    d = np.diff(line, axis=0)
    size = np.hypot(*d.T)
    ends = np.concatenate(([0], np.cumsum(size)))
    at = np.linspace(0, ends[-1], max(2, round(ends[-1] / step) + 1))
    k = np.clip(np.searchsorted(ends, at, side="right") - 1, 0, len(d) - 1)
    way = d[k] / size[k, None]
    return line[k] + way * (at - ends[k])[:, None], np.column_stack((way[:, 1], -way[:, 0])), at


def piece(line, a, b):
    """The part of a line between two distances along it."""
    ends = np.concatenate(([0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))))
    point = lambda s: np.array([np.interp(s, ends, line[:, 0]), np.interp(s, ends, line[:, 1])])
    return clean([point(a), *line[(ends > a + 1) & (ends < b - 1)], point(b)])


def spans(mask):
    ends = np.flatnonzero(np.diff(np.concatenate(([0], mask.astype(np.int8), [0]))))
    return list(zip(ends[::2], ends[1::2]))


def shift(line, by):
    """Moves a line sideways, `by` pixels out of the room."""
    d = np.diff(line, axis=0)
    n = np.column_stack((d[:, 1], -d[:, 0])) / np.hypot(*d.T)[:, None]
    joint = np.concatenate((n[:1], n[:-1] + n[1:], n[-1:]))
    joint /= np.maximum(np.hypot(*joint.T), 1e-9)[:, None]
    lean = np.concatenate(([1.0], np.maximum((joint[1:-1] * n[1:]).sum(1), 0.5), [1.0]))
    return line + joint * (by / lean)[:, None]


def join_faces(faces, px_per_m, facing=True):
    """Turns wall faces into middle lines: [(line, thickness in pixels)], longest first. `facing` faces point out of
    their rooms and only pair back to back; drawn lines pair with any parallel one."""
    faces = sorted(faces, key=lambda f: -np.hypot(*np.diff(f, axis=0).T).sum())
    walks = [walk(f) for f in faces]
    free = [np.ones(len(w[0]), dtype=bool) for w in walks]
    out = []
    for i, face in enumerate(faces):
        for a, b in spans(free[i]):
            at = walks[i][2]
            if at[b - 1] - at[a] < LEAST_M * px_per_m / 2:
                continue
            p, n = walks[i][0][a:b], walks[i][1][a:b]
            free[i][a:b] = False
            gaps = np.full(len(p), np.inf)
            for j in range(len(faces)):
                if j == i or not free[j].any():
                    continue
                q, m, _ = walks[j]
                step = q[None] - p[:, None]
                away = (step * n[:, None]).sum(2)
                along = np.abs(step[..., 0] * n[:, None, 1] - step[..., 1] * n[:, None, 0])
                across = n @ m.T
                # The same face again, from another layer or a neighbouring stroke.
                free[j] &= ~((along <= 1.5) & (across > 0.8) & (np.abs(away) <= SAME_FACE_PX)).any(0) if facing else True
                pair = free[j][None] & (along <= 1.5) & ((across < -0.8) & (away > -1.5) if facing else np.abs(across) > 0.99) & (np.abs(away) <= FACES_M * px_per_m)
                if not pair.any():
                    continue
                best = np.where(pair, np.abs(away), np.inf).argmin(1)
                mine = pair.any(1)
                gaps[mine] = np.where(np.abs(away[mine, best[mine]]) < np.abs(gaps[mine]), away[mine, best[mine]], gaps[mine])
                free[j] &= ~pair.any(0)
            paired = np.isfinite(gaps)
            gap = float(np.median(gaps[paired])) if paired.mean() > 0.3 else (THIN_M * px_per_m if facing else 0.0)
            out.append((shift(piece(face, at[a], at[b - 1]), gap / 2), max(abs(gap), THIN_M * px_per_m)))
    return out


def nearest(line, points):
    """Distance from each point to a line, and how far along the line that is."""
    p, _, at = walk(np.asarray(line, dtype=float), 0.5)
    d = np.hypot(*(np.asarray(points, dtype=float)[:, None] - p[None]).transpose(2, 0, 1))
    k = d.argmin(1)
    return d[np.arange(len(k)), k], at[k]


def room_faces(strokes, labels, outside, bare, px_per_m):
    """The stretches of the drawn strokes that are an edge of a room, pointing so that the room is on their right.
    labels: one id per room, 0 for none. `bare` marks plain room paint: an edge with nothing else on it is open."""
    out = []
    size = np.array(labels.shape[::-1]) - 1
    at_px = lambda p: tuple(np.clip(np.floor(p).astype(int), 0, size).T[::-1])
    for line in chains(strokes):
        p, n, at = walk(line)
        sides = []
        for way in (-1, 1):
            ids = np.stack([labels[at_px(p + n * way * reach)] for reach in SIDE_PX])
            sides.append(np.where(ids == outside, 0, ids))
        walled = np.any([~bare[at_px(p + n * reach)] for reach in range(-2, 3)], axis=0)
        for flip, (mine, other) in enumerate((sides, sides[::-1])):
            room = np.where(mine[0] > 0, mine[0], np.where(mine[1] > 0, mine[1], mine[2]))
            edge = (room > 0) & ~(other == room).any(0) & walled
            for a, b in spans(~edge):
                if b - a <= 4 and a > 0 and b < len(p):
                    edge[a:b] = True
            for a, b in spans(edge):
                if at[b - 1] - at[a] >= LEAST_M * px_per_m / 2:
                    face = piece(line, at[a], at[b - 1])
                    out.append(face[::-1] if flip else face)
    return out


def bridge(paths, doors, px_per_m):
    """The strokes of a wall stop at its doorways: joins the walls on both sides of each one, or runs one across it."""
    reach = DOOR_NEAR_M * px_per_m
    for door in doors:
        ends = np.array(door, dtype=float).reshape(2, 2)
        way = (ends[1] - ends[0]) / max(math.dist(*ends), 1e-9)
        beside = []
        for jamb, on in zip(ends, (way, -way)):
            near = [(math.dist(line[-1], jamb), k, line) for k, path in enumerate(paths) for line in (path["line"], path["line"][::-1])
                    if math.dist(line[-1], jamb) <= reach and (line[-1] - line[-2]) @ on > 0.9 * math.dist(line[-1], line[-2])]
            beside.append(min(near, key=lambda c: c[0], default=None))
        first, second = beside
        if first and second and first[1] != second[1]:
            _, i, line = first
            _, j, rest = second
            paths[i] = {**paths[i], "line": clean(np.concatenate((line, rest[::-1]))), "t": max(paths[i]["t"], paths[j]["t"])}
            del paths[j]
        elif bool(first) != bool(second):
            _, i, line = first or second
            on = line[-1] - line[-2]
            on = on / np.hypot(*on)
            paths[i] = {**paths[i], "line": clean(np.concatenate((line[:-1], [line[-1] + on * max((ends[1 if first else 0] - line[-1]) @ on, 0)])))}


def close_corners(paths, px_per_m):
    """Runs two wall ends that nearly meet up to the point where their lines cross, or to each other when one wall goes
    on in the direction of the other: a partition behind it leaves a gap in the painted rooms there."""
    reach = CORNER_M * px_per_m
    for i, path in enumerate(paths):
        for other in paths[i + 1:]:
            for a in (0, -1):
                for b in (0, -1):
                    p, q = path["line"][a], other["line"][b]
                    if math.dist(p, q) > reach:
                        continue
                    u, v = p - path["line"][1 if a == 0 else -2], q - other["line"][1 if b == 0 else -2]
                    cross = u[0] * v[1] - u[1] * v[0]
                    if abs(cross) < 0.2 * np.hypot(*u) * np.hypot(*v):
                        if u @ v < 0 and u @ (q - p) > 0.9 * np.hypot(*u) * math.dist(p, q):
                            path["line"] = path["line"].copy()
                            path["line"][a] = q
                        continue
                    s = ((q - p)[0] * v[1] - (q - p)[1] * v[0]) / cross
                    corner = p + u * s
                    if max(math.dist(corner, p), math.dist(corner, q)) <= reach and s > -0.9:
                        path["line"], other["line"] = path["line"].copy(), other["line"].copy()
                        path["line"][a] = other["line"][b] = corner


def add_opening(paths, kind, line, px_per_m):
    """Puts a door or window, drawn as two points, into the path it lies on. False when there is none."""
    ends = np.array(line, dtype=float).reshape(2, 2)
    best = None
    for path in paths:
        away, along = nearest(path["line"], [*ends, ends.mean(0)])
        if away[2] <= DOOR_NEAR_M * px_per_m and (best is None or away[2] < best[0]):
            best = (away[2], path, along[2])
    if not best:
        return False
    _, path, middle = best
    half, size = math.dist(*ends) / 2, np.hypot(*np.diff(path["line"], axis=0).T).sum()
    a, b = max(middle - half, 0), min(middle + half, size)
    if b - a < half or any(a < o["b"] and b > o["a"] for o in path["openings"]):
        return False
    path["openings"].append({"kind": kind, "a": a, "b": b})
    return True


def slanted_walls(faces, drawn, doors, windows, floor, px_per_m):
    """Wall paths from room faces, plus the drawn slanted lines that no room edge follows: screens standing in a room.
    Everything in pixels. floor: where people can stand, which tells a screen from the cross drawn over a shaft.
    Returns [{line, t, openings}] and which doors were placed."""
    paths = [{"line": line, "t": t, "openings": []} for line, t in join_faces(faces, px_per_m)]
    for line, t in join_faces([np.array(k, dtype=float).reshape(2, 2) for k in drawn], px_per_m, facing=False):
        p, n, _ = walk(line)
        beside = [floor[tuple(np.clip((p + n * way * (t / 2 + 3)).astype(int), 0, np.array(floor.shape[::-1]) - 1).T[::-1])] for way in (-1, 1)]
        if math.dist(line[0], line[-1]) >= SCREEN_M * px_per_m and np.logical_and(*beside).mean() > 0.6 and all((nearest(path["line"], p)[0] <= SAME_M * px_per_m + path["t"] / 2).mean() < 0.5 for path in paths):
            paths.append({"line": line, "t": t, "openings": []})
    bridge(paths, doors, px_per_m)
    paths = [path for path in paths if np.hypot(*np.diff(path["line"], axis=0).T).sum() >= LEAST_M * px_per_m]
    close_corners(paths, px_per_m)
    placed = [add_opening(paths, "door", door, px_per_m) for door in doors]
    for window in windows:
        add_opening(paths, "window", window, px_per_m)
    for path in paths:
        path["openings"].sort(key=lambda o: o["a"])
    return paths, placed
