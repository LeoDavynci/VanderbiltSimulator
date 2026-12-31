"""Room shapes from a labeled Ready floor.

The drawing's boundary strokes also include door swings, stairs and fixtures, so one room is many fragments, and some
rooms have no closed outline at all. The screenshot's fill says which pixels are room and which are wall. Starting from
each room's printed label, fragments are joined until they add up to the area Ready lists for that room.
"""

from __future__ import annotations

import collections

import numpy as np

WALL, INK, ROOM = 0, 1, 2  # screenshot classes: wall, outside or void; dark strokes and text; room fill
MIN_FRAGMENT_PX = 12
SURE, FAINT = 0.8, 0.7  # label scores: certain on its own, and good enough when the area agrees too
CLOSE = 0.02  # two rooms reading within this at one number are a toss up
FAINT_MIN_M2 = 1.5  # a smaller room than this fits too many slivers for a faint number to settle it
ABSORB_M2 = 0.85  # a piece this small with one neighbour is furniture or the sweep of a door, not a room
LEADER_M = 3.5  # how far a leader line may put a number from its room
AREA_TOL = 0.02  # a joined shape matches its room within this share of the area
EDGE_TOL_PX = 0.75  # plus this many pixels along its outline, for the screenshot's coarser pixels
CLOSED = 0.2  # open floor left along a shape's edge, as a share of the square root of its area, that still counts as walled
MAX_STEPS = 4000  # joins tried per room before it is left unresolved
CLEAR_INK = 50  # a doorway shows at most this much stroke (0 to 255): a wall's outline is far darker
BESIDE_PX = 3  # strokes this far past the band's edges still count, because an outline is centered on the edge
JAMB_PX = 1.5  # half a jamb's stroke hides this much of a doorway at each end
WALL_SPAN_M = 0.9  # two rooms farther apart than this have more than a wall between them
DOORWAY_MIN_M = 0.6
DOOR_MAX_M = 1.2  # a gap in a wall up to this wide is a door even with no leaf drawn
CASED_MIN_M = 0.12  # the thinnest wall that carries a doorless opening; thinner bands only mark where two spaces meet
LEAF_SHARES = (0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9)  # where along a leaf the wall under it is looked for, most must agree
SPECK_M2 = 0.3  # a space smaller than this is a gap in the drawing's lettering or symbols
OUTDOORS_M = 3  # how far past an outside door there has to be no room, so a shaft or a thick wall is not the outdoors
OUTSIDE_LEAF_M = 0.7  # the narrowest outside door leaf: chairs are drawn with smaller arcs
STRAIGHT = 0.98  # cosine of the steepest angle that still counts as along the sheet's axes
HINGE_M = 0.3  # a leaf's hinge is this close to the jamb, and its length this close to the gap (or half the gap)


def neighbours(labels):
    """Fragment pairs that touch across a stroke, with the length of each contact in pixels."""
    pairs = []
    for gap in (2, 3):
        for a, b, between in (
            (labels[:, :-gap], labels[:, gap:], [labels[:, k:k - gap] for k in range(1, gap)]),
            (labels[:-gap], labels[gap:], [labels[k:k - gap] for k in range(1, gap)]),
        ):
            hit = (a > 0) & (b > 0) & (a != b) & np.all([m == 0 for m in between], axis=0)
            pairs.append(np.stack((np.minimum(a[hit], b[hit]), np.maximum(a[hit], b[hit]))))
    ids, count = np.unique(np.concatenate(pairs, axis=1), axis=1, return_counts=True)
    links = collections.defaultdict(dict)
    for (a, b), n in zip(ids.T.tolist(), count.tolist()):
        links[a][b] = links[b][a] = n
    return links


def outline_px(labels):
    """Length of each region's outline in pixels."""
    padded = np.pad(labels, 1)
    total = np.zeros(int(labels.max()) + 1)
    for axis in (0, 1):
        a, b = (padded[:-1], padded[1:]) if axis == 0 else (padded[:, :-1], padded[:, 1:])
        edge = a != b
        total += np.bincount(a[edge], minlength=len(total)) + np.bincount(b[edge], minlength=len(total))
    return total


def grow(seed, target, area, outline, links, free, steps=MAX_STEPS):
    """The fragments joined to `seed` that make a shape of `target` pixels, or None. Several joins can fit the area, so
    the one that leaves the least open floor along its edge wins: a room ends at walls, not in the middle of a space."""
    tol = AREA_TOL * target + EDGE_TOL_PX * min(outline[seed] / 2 + 4 * np.sqrt(target), 8 * np.sqrt(target)) / 2
    best = None
    # Half of an outline stroke belongs to the shape, and the whole of a stroke between two of its fragments.
    stack = [(frozenset((seed,)), area[seed], outline[seed], sum(links[seed].values()) if seed in links else 0)]
    seen = {stack[0][0]}
    while stack and len(seen) < steps:
        shape, px, edge, open_edge = stack.pop()
        error = abs(px + edge / 2 - target)
        if error <= tol:
            cost = open_edge / np.sqrt(target) + error / tol
            if best is None or cost < best[1]:
                best = (shape, cost, open_edge)
        options = {n for f in shape for n in links.get(f, ()) if n in free and n not in shape}
        # Last in, first tried: the piece with the most open contact is the likeliest to be the same room.
        ranked = sorted((sum(links[n].get(f, 0) for f in shape), n) for n in options)
        for contact, n in ranked:
            joined = shape | {n}
            if joined not in seen and px + area[n] <= target + tol:
                seen.add(joined)
                stack.append((joined, px + area[n] + contact / 2, max(edge + outline[n] - contact, 0),
                              open_edge + sum(links[n].values()) - 2 * contact))
    return best


def spaces(fragments, links):
    """Fragment to walled space: fragments that touch across strokes with no wall between are one space."""
    space = np.arange(int(fragments.max()) + 1)
    for start in range(1, len(space)):
        if space[start] != start:
            continue
        todo = [start]
        while todo:
            for n in links.get(todo.pop(), ()):
                if space[n] > start:
                    space[n] = start
                    todo.append(n)
    return space


def fit_scales(fragments, seeds, square_m, px_per_unit, count=4):
    """Meters per sheet unit at which labeled rooms measure their listed areas, with how many agree. Each room is measured both as the fragment under its label and as the whole walled space around it.
    Rooms cut in pieces or joined to a neighbour land anywhere; the complete ones all land on the same scale."""
    whole = spaces(fragments, neighbours(fragments))
    listed = collections.defaultdict(float)
    for room, f in seeds.items():
        listed[whole[f]] += square_m.get(room) or np.nan
    ratios = {}
    for image, sizes in ((fragments, [(f, square_m.get(r), r) for r, f in seeds.items()]),
                         (whole[fragments], [(f, m2, f) for f, m2 in listed.items()])):
        area, outline = np.bincount(image.ravel()), outline_px(image)
        for f, m2, name in sizes:
            if m2 and m2 > 0 and area[f] >= 400:
                ratios[name, round(m2, 2), int(area[f])] = np.log(m2 / (area[f] + outline[f] / 2)) / 2
    ratio = np.array(list(ratios.values()))
    out = []
    while len(ratio) and len(out) < count:
        middle = ratio[(np.abs(ratio[:, None] - ratio[None]) < 0.0025).sum(1).argmax()]
        agree = ratio[np.abs(ratio - middle) < 0.0025]
        out.append((float(np.exp(np.median(agree)) * px_per_unit), len(agree)))
        ratio = ratio[np.abs(ratio - middle) >= 0.005]
    return out


def split(fragments, seeds, targets, strokes):
    """Cut the fragments that are bigger than the rooms numbered in them with every stroke in the drawing.
    Returns the image and whether it changed."""
    area = np.bincount(fragments.ravel())
    held, count = collections.defaultdict(float), collections.Counter(seeds.values())
    for room, f in seeds.items():
        held[f] += targets.get(room, 0)
    big = [f for f in held if area[f] > 1.1 * held[f] / count[f]]
    return np.where(strokes & np.isin(fragments, big), 0, fragments), bool(big)


def absorb(fragments, keep, limit):
    """Merge pieces under `limit` pixels that touch only one other fragment into it: a desk top belongs to its room.
    Fragments in `keep` hold a room number and stay their own."""
    area = np.bincount(fragments.ravel())
    links = {f: set(near) for f, near in neighbours(fragments).items()}
    owner = np.arange(len(area))
    todo = sorted((f for f in links if len(links[f]) == 1), key=lambda f: area[f])
    while todo:
        f = todo.pop()
        if f in keep or area[f] > limit or len(links[f]) != 1:
            continue
        (into,) = links[f]
        owner[f] = into
        links[f] = set()
        links[into].discard(f)
        if len(links[into]) == 1:
            todo.append(into)
    while (owner[owner] != owner).any():
        owner = owner[owner]
    return owner[fragments]


def shapes_nearby(points, targets, fragments, shapes, reach):
    """Rooms whose number is hard to read, or printed outside them with a leader line. The shape has to be walled in and
    match the area, and be the only one: under the number itself, or failing that within `reach` pixels of it."""
    area = np.bincount(fragments.ravel()).astype(float)
    outline, links = outline_px(fragments), neighbours(fragments)
    free = {int(i) for i in np.nonzero(area >= MIN_FRAGMENT_PX)[0] if i} - {f for shape in shapes.values() for f in shape}
    out = {}
    for distance in (4, reach):
        found = {}
        for room, (x, y) in points.items():
            if room in out:
                continue
            x0, y0 = max(int(x) - distance, 0), max(int(y) - distance, 0)
            fits = set()
            for f in np.unique(fragments[y0:int(y) + distance + 1, x0:int(x) + distance + 1]).tolist():
                if f in free and area[f] >= 0.02 * targets[room]:
                    best = grow(f, targets[room], area, outline, links, free)
                    if best and best[2] <= CLOSED * np.sqrt(targets[room]):
                        fits.add(best[0])
            if len(fits) == 1:
                found[room] = fits.pop()
        used = collections.Counter(f for shape in found.values() for f in shape)
        for room, shape in found.items():
            if all(used[f] == 1 for f in shape):
                out[room] = set(shape)
                free -= shape
    return out


def room_shapes(fragments, seeds, targets, steps=MAX_STEPS):
    """fragments: label image, 0 on strokes and walls. seeds: room to fragment. targets: room to area in pixels.
    Returns room to its fragments, for the rooms that match their area."""
    area = np.bincount(fragments.ravel()).astype(float)
    outline, links = outline_px(fragments), neighbours(fragments)
    shared = collections.Counter(seeds.values())
    free = {int(i) for i in np.nonzero(area >= MIN_FRAGMENT_PX)[0] if i} - set(seeds.values())
    shapes, open_ = {}, {room for room in seeds if shared[seeds[room]] == 1 and targets.get(room)}
    tried, taken = {}, set()
    while open_:
        # Settle the clearest room first: it takes its pieces out of the running for its neighbours.
        tried = {room: tried[room] if room in tried and not (tried[room] and tried[room][0] & taken) else
                 grow(seeds[room], targets[room], area, outline, links, free, steps) for room in open_}
        good = sorted((room for room in open_ if tried[room]), key=lambda r: tried[r][1])
        if not good:
            break
        taken = set()
        for room in good[:max(1, len(good) // 3)]:
            if not tried[room][0] & taken:
                shapes[room] = set(tried[room][0])
                taken |= tried[room][0]
                open_.discard(room)
        free -= taken
    return shapes


def number(open_, label):
    """Connected areas of a mask, numbered from 1 without gaps."""
    ids = label(~open_)
    return np.unique(ids, return_inverse=True)[1].reshape(ids.shape) if (ids == 0).any() else ids


def under(points, fragments):
    """The fragment most of the space under each number belongs to."""
    out = {}
    for room, (x, y) in points.items():
        x, y = round(x), round(y)
        ids = fragments[max(y - 8, 0):y + 9, max(x - 20, 0):x + 21]
        if (ids > 0).any():
            out[room] = int(np.bincount(ids[ids > 0]).argmax())
    return out


def identify(outlines, strokes, fill, labels, square_m, px_per_unit, label, scale=None):
    """Match rooms to shapes where the printed number and the listed area agree.

    outlines: raster of boundary strokes. strokes: raster of every stroke but text. fill: screenshot classes on the same
    grid. labels: room to {at: raster point, score, rivals}. square_m: room to listed area. label: connected component
    function. Returns (fragments, room to fragment ids, meters per unit, room to why it has no shape)."""
    base = number(~outlines & (fill != WALL), label)
    points = {room: v["at"] for room, v in labels.items() if v["score"] >= FAINT and square_m.get(room)}
    clear = {room for room in points if labels[room]["score"] >= SURE}
    seeds = under(points, base)
    pixels = lambda mpu: {room: m2 / (mpu / px_per_unit) ** 2 for room, m2 in square_m.items() if m2}

    def cut(mpu):
        parts, touched = split(base, seeds, pixels(mpu), strokes)
        parts = number(parts > 0, label) if touched else base
        return absorb(parts, set(under(points, parts).values()), ABSORB_M2 / (mpu / px_per_unit) ** 2)

    def fit(mpu):
        parts, targets = cut(mpu), pixels(mpu)
        shapes = room_shapes(parts, {r: f for r, f in under(points, parts).items() if r in clear}, targets, 200)
        size = np.bincount(parts.ravel()) + outline_px(parts) / 2
        return sum(1 - min(1, abs(sum(size[f] for f in s) / targets[r] - 1) / 0.01) for r, s in shapes.items())

    if scale is None:
        choices = fit_scales(base, {r: f for r, f in seeds.items() if r in clear}, square_m, px_per_unit)
        if not choices:
            raise ValueError("No labeled room is whole enough to set the scale: pass it with --mpu")
        scale = max(choices, key=lambda choice: fit(choice[0]) + 2 * choice[1])[0]
    parts, targets = cut(scale), pixels(scale)
    seeds = under(points, parts)
    shapes = room_shapes(parts, {r: f for r, f in seeds.items() if r in clear}, targets)
    faint = {r: f for r, f in seeds.items() if r not in clear and square_m[r] >= FAINT_MIN_M2}
    used = {f for shape in shapes.values() for f in shape}
    held = np.where(np.isin(parts, list(used)), 0, parts)
    shapes.update(room_shapes(held, {r: f for r, f in faint.items() if f not in used}, targets))

    # A number that reads as well for another room only counts if that room does not fit better here.
    area, outline, links = np.bincount(parts.ravel()).astype(float), outline_px(parts), neighbours(parts)
    why = {}
    loose = {int(f) for f in np.nonzero(area >= MIN_FRAGMENT_PX)[0] if f} - {f for shape in shapes.values() for f in shape}
    for room, shape in list(shapes.items()):
        near = CLOSE if room in clear else 2 * CLOSE
        fit_here = lambda r: grow(seeds[room], targets[r], area, outline, links, loose | set(shape))
        for rival, score in labels[room].get("rivals", {}).items():
            if score > labels[room]["score"] - near and targets.get(rival) and rival not in shapes:
                own, other = fit_here(room), fit_here(rival)
                if other and (not own or other[1] < own[1]):
                    why[room] = f"number could also be {rival}"
    for room in why:
        del shapes[room]
    points = {r: p for r, p in points.items() if r in clear and r not in shapes and r not in why}
    shapes.update(shapes_nearby(points, targets, parts, shapes, int(LEADER_M / scale * px_per_unit)))
    for room in square_m:
        if room not in shapes:
            why.setdefault(room, "number not found" if room not in labels or labels[room]["score"] < FAINT else
                           "number hard to read" if room not in clear else "no shape of its area at the number")
    return parts, shapes, scale, why


def close_across(image, open_, span, up):
    """Give each open pixel the region found on both sides of it along its row (or column), at most `span` apart."""
    image, open_ = (image.T, open_.T) if up else (image, open_)
    x = np.broadcast_to(np.arange(image.shape[1]), image.shape)
    left = np.maximum.accumulate(np.where(open_, 0, x), axis=1)
    right = np.minimum.accumulate(np.where(open_, image.shape[1] - 1, x)[:, ::-1], axis=1)[:, ::-1]
    a, b = np.take_along_axis(image, left, 1), np.take_along_axis(image, right, 1)
    out = np.where(open_ & (a == b) & (right - left <= span), a, image)
    return out.T if up else out


def floor_raster(fragments, shapes, fill, span):
    """One region per room, one per unnamed room-colored space, and everything else as a single outside region. Furniture
    up to `span` pixels across is filled in. Returns (label image, room to region, outside region)."""
    size = int(fragments.max()) + 1
    area = np.bincount(fragments.ravel(), minlength=size)
    painted = np.bincount(fragments.ravel(), fill.ravel() == ROOM, size) > 0.3 * area
    named = {f: min(shape) for shape in shapes.values() for f in shape}
    links = neighbours(fragments)
    rest = {f: {n: c for n, c in near.items() if painted[n] and n not in named} for f, near in links.items() if painted[f] and f not in named}
    owner = spaces(fragments, rest)
    outside = size
    for f in range(1, size):
        owner[f] = named[f] if f in named else owner[f] if painted[f] else outside
    out = owner[fragments]
    for up in (False, True, False):
        whole = np.bincount(out.ravel(), minlength=size + 1)
        # Strokes and scraps are open, painted wall never is.
        out = close_across(out, ((out == 0) | (whole[out] < span ** 2 / 4)) & ~np.isin(out, list(named.values())) & (fill != WALL), span, up)
    # Furniture standing against a wall has the room on one side only: let each room run on to the painted wall.
    whole = np.bincount(out.ravel(), minlength=size + 1)
    open_ = ((out == 0) | (whole[out] < span ** 2 / 4)) & ~np.isin(out, list(named.values())) & (fill != WALL)
    rooms = np.where(np.isin(out, list(named.values())), out, 0)
    for _ in range(span // 2):
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(rooms, step, axis)
            take = open_ & (rooms == 0) & (near > 0)
            rooms[take] = near[take]
    out = np.where(rooms > 0, rooms, out)
    out[(out == 0) & (fill == WALL)] = outside
    return out.astype(np.int32), {room: min(shape) for room, shape in shapes.items()}, outside


def crossings(image, ink, solid, span, cabs):
    """Bands at most `span` pixels wide between two solid regions along each row: row, start, end, region, region."""
    for y in range(image.shape[0]):
        edges = np.flatnonzero(np.diff(image[y])) + 1
        starts, ends = np.append(0, edges), np.append(edges, image.shape[1])
        runs = np.flatnonzero(solid[y, starts] & (ends - starts > BESIDE_PX))
        for i, j in zip(runs, runs[1:]):
            x0, x1, a, b = int(ends[i]), int(starts[j]), int(image[y, starts[i]]), int(image[y, starts[j]])
            left, right = x0 if a in cabs else max(x0 - BESIDE_PX, 0), x1 if b in cabs else x1 + BESIDE_PX
            if a != b and x1 - x0 <= span and ink[y, left:right].max(initial=0) < CLEAR_INK:
                yield y, x0, x1, a, b


def doorways(image, ink, bare, outside, px_per_m, leaves=(), cabs=()):
    """Where the wall between two regions stops. A wall has its outline drawn along both faces, and a doorway is a
    stretch with neither, whether or not the drawing also shows a door leaf in it.

    image: one region per room, `outside` for everything else. ink: how dark each pixel is drawn. bare: plain room paint.
    leaves: door swings as (hinge x, hinge y, radius, start, end) in pixels and radians. cabs: elevators, whose car is
    drawn right behind the doors. Returns a list of dicts: axis "v" or "h" (the way the wall
    runs), at, lo, hi and sides (a point in each region, as y, x) in pixels, and kind: "door", "cased" for a doorless
    opening in a wall, or "open" where the two spaces simply meet. slanted doorways lie in a diagonal wall, along `line` (x, y, x, y)."""
    solid = (image != 0) & (image != outside)
    out = []
    for axis, turn in (("v", lambda a: a), ("h", np.transpose)):
        grid, clear = turn(image), turn(bare)
        live, done = [], []
        for y, x0, x1, a, b in crossings(grid, turn(ink), turn(solid), int(WALL_SPAN_M * px_per_m), cabs):
            done += [run for run in live if y - run[-1][0] > BESIDE_PX + 1]
            live = [run for run in live if y - run[-1][0] <= BESIDE_PX + 1]
            for run in live:
                _, u0, u1, *pair = run[-1]
                if pair == [a, b] and abs(u0 + u1 - x0 - x1) <= 2 * (BESIDE_PX + 1):
                    run.append((y, x0, x1, a, b))
                    break
            else:
                live.append([(y, x0, x1, a, b)])
        for run in done + live:
            rows, x0, x1 = (np.array(v) for v in list(zip(*run))[:3])
            lo, hi = rows[0] - JAMB_PX, rows[-1] + 1 + JAMB_PX
            width, middle, thick = (hi - lo) / px_per_m, (x0 + x1) / 2, float((x1 - x0).mean())
            if width < DOORWAY_MIN_M:
                continue
            at, half = float(middle.mean()), max(BESIDE_PX, int(thick / 2) + 1)
            walled = (~clear[rows, int(at) - half:int(at) + half + 1]).any(1).mean() > 0.5
            k = len(run) // 2
            sides = [(int(rows[k]), int(x0[k]) - BESIDE_PX), (int(rows[k]), int(x1[k]) + BESIDE_PX)]
            near = [r / px_per_m for x, y, r in (leaf[:3] if axis == "v" else (leaf[1], leaf[0], leaf[2]) for leaf in leaves)
                    if min(np.hypot(x - at, y - lo), np.hypot(x - at, y - hi)) <= HINGE_M * px_per_m + thick / 2]
            leaf = any(min(abs(r - width), abs(2 * r - width)) <= HINGE_M for r in near)
            out.append({
                "axis": axis, "at": at, "lo": float(lo), "hi": float(hi),
                "sides": sides if axis == "v" else [(x, y) for y, x in sides],
                "kind": "door" if leaf or (walled and width <= DOOR_MAX_M) else
                        "cased" if walled and thick >= CASED_MIN_M * px_per_m else "open",
                "slanted": bool(abs(middle[-1] - middle[0]) > 0.3 * len(run)),
                "leaf": leaf,
                "line": [float(v) for v in ((middle[0], lo, middle[-1], hi) if axis == "v" else (lo, middle[0], hi, middle[-1]))],
            })
    # A doorway in a diagonal wall is seen along rows and along columns.
    place = lambda d: (d["at"], (d["lo"] + d["hi"]) / 2) if d["axis"] == "v" else ((d["lo"] + d["hi"]) / 2, d["at"])
    kept = []
    for d in out:
        if not d["slanted"] or all(np.hypot(*np.subtract(place(d), place(k))) > DOORWAY_MIN_M * px_per_m for k in kept if k["slanted"]):
            kept.append(d)
    return kept


def leaf_doors(image, outside, px_per_m, leaves, gaps):
    """Doors for the drawn leaves that no measured doorway explains: a number or a sign printed over the gap hides it, and
    a door to the outdoors has a room on one side only. A leaf's swing starts or ends in the wall it closes, so of its two
    ends the door is the one with a wall under it and different spaces across it. Same dicts as `doorways`, plus
    exterior: one side is not a room."""
    reach, slack = int(WALL_SPAN_M * px_per_m), HINGE_M * px_per_m
    blank_ids = np.bincount(image.ravel(), minlength=outside + 1) < SPECK_M2 * px_per_m ** 2  # the holes in letters and signs
    blank_ids[[0, outside]] = True
    out = []
    for x, y, radius, start, end in leaves:
        hinge, found = np.array([x, y]), []
        for turn in (start, end):
            along = np.array([np.cos(turn), -np.sin(turn)])
            u = int(abs(along[1]) > abs(along[0]))  # the coordinate that runs along the wall: 0 for x, 1 for y
            across = np.array([-along[1], along[0]]) * (1 if (u == 0) == (along[u] > 0) else -1)  # toward higher y, or higher x
            middle = hinge + along * radius / 2
            if any(g["axis"] == "hv"[u] and g["lo"] <= middle[u] <= g["hi"] and abs(middle[1 - u] - g["at"]) <= 2 * slack for g in gaps):
                found = []
                break
            hits = collections.defaultdict(list)
            for share in LEAF_SHARES:
                px, py = (hinge + along * radius * share + across * np.arange(-reach, reach + 1)[:, None]).astype(int).T
                inside = (px >= 0) & (px < image.shape[1]) & (py >= 0) & (py < image.shape[0])
                ids = np.where(inside, image[py * inside, px * inside], outside)
                cuts = np.flatnonzero(np.diff(ids)) + 1
                size = np.diff(cuts, prepend=0, append=len(ids))
                blank = np.pad(blank_ids[ids] | np.repeat(size <= BESIDE_PX, size), 1)  # a drawn leaf leaves slivers of floor
                edges = np.flatnonzero(np.diff(blank.astype(np.int8)))  # bands that are not room, as start, end pairs
                for lo, hi in zip(edges[::2], edges[1::2]):
                    a, b = (int(ids[k]) if 0 <= k < len(ids) else outside for k in (lo - 1, hi))
                    # From the leaf to the wall, or to the edge of the room when the other side is the outdoors.
                    off = abs(hi - reach) if a == outside else abs(lo - reach) if b == outside else max(lo - reach, reach - hi, 0)
                    if a != b and off <= slack * (1 + (outside in (a, b))):
                        ends = [(int(py[k]), int(px[k])) for k in (max(lo - 1, 0), min(hi, len(ids) - 1))]
                        hits[a, b].append((off, (lo + hi) / 2 - reach, ends))
            for pair, seen in hits.items():
                if outside in pair:  # past a door to the outdoors there is no room for some way
                    way = -across if pair[0] == outside else across
                    px, py = (middle + way * np.arange(reach, OUTDOORS_M * px_per_m)[:, None]).astype(int).T
                    inside = (px >= 0) & (px < image.shape[1]) & (py >= 0) & (py < image.shape[0])
                    if radius < OUTSIDE_LEAF_M * px_per_m or not blank_ids[image[py[inside], px[inside]]].all():
                        continue
                if len(seen) > len(LEAF_SHARES) / 2:
                    found.append((np.median([hit[0] for hit in seen]), outside in pair, seen[len(seen) // 2], u, along, across))
        if found:
            _, exterior, (_, shift, sides), u, along, across = min(found, key=lambda f: f[0])
            tip = hinge + along * radius
            at, ends = (hinge + tip)[1 - u] / 2 + (0 if exterior else shift * across[1 - u]), sorted((hinge[u], tip[u]))
            out.append({"axis": "hv"[u], "at": float(at), "lo": float(ends[0]), "hi": float(ends[1]), "sides": sides,
                        "kind": "door", "slanted": bool(abs(along[u]) < STRAIGHT), "leaf": True, "exterior": exterior,
                        "line": [float(v) for v in (*hinge, *tip)]})
    return out
