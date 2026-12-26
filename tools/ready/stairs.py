"""Reads flights of stairs off the drawing: python3 tools/ready/stairs.py <file>-geom.json <file>-plan.json

Adds `flights` to the plan: the room, the first and last step line as pairs of sheet meters, how many step lines are drawn,
their spacing and the width. A drawing cuts a floor at eye level, so it may show only part of a flight, and it does not say
which end is up. Self-check: tools/ready/rooms_selftest.py. Needs numpy.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np

STAIR_USE = "W07"
PAD_M = 0.3  # step lines may stand this far outside the room outline
WIDTH_M = (0.6, 5)  # length of a step line
TREAD_M = (0.22, 0.4)  # distance between step lines
EVEN_M = 0.025  # how much that distance may vary within a flight
ANGLE = math.radians(1.5)
OVERLAP = 0.5  # neighboring step lines run side by side for at least this share of the shorter one
SAME_M = 0.02  # lines this close are one line drawn twice
LEAST = 4  # step lines in a flight; fewer could be shelves or hatching


def step_lines(drawing, scale, box):
    """Lines of a stair's width inside a box, as (angle, offset, from, to), offset across the line and from and to along it."""
    x0, y0, x1, y1 = box[0] - PAD_M, box[1] - PAD_M, box[2] + PAD_M, box[3] + PAD_M
    out = []
    for x, y, u, v in np.array([k[:4] for k in drawing["lines"]], float) * scale:
        size = math.hypot(u - x, v - y)
        if not WIDTH_M[0] <= size <= WIDTH_M[1] or not (x0 <= min(x, u) and max(x, u) <= x1 and y0 <= min(y, v) and max(y, v) <= y1):
            continue
        out.append((math.atan2(v - y, u - x) % math.pi, x, y, u, v))
    return out


def flights_in(lines):
    """The longest evenly spaced rows of parallel lines, each line used once."""
    found, left = [], list(lines)
    for angle in sorted({round(k[0], 3) for k in lines}):
        way, side = np.array([math.cos(angle), math.sin(angle)]), np.array([-math.sin(angle), math.cos(angle)])
        rows = []
        for k in left:
            if min(abs(k[0] - angle), math.pi - abs(k[0] - angle)) > ANGLE:
                continue
            a, b = np.array(k[1:3]), np.array(k[3:5])
            rows.append((float((a + b) @ side / 2), *sorted((float(a @ way), float(b @ way))), k))
        rows.sort(key=lambda r: r[0])
        while True:
            best = []
            for i, first in enumerate(rows):
                for second in rows[i + 1:]:
                    step = second[0] - first[0]
                    if step > TREAD_M[1]:
                        break
                    if step < TREAD_M[0] or not beside(first, second):
                        continue
                    chain = [first, second]
                    for r in rows:
                        gap = r[0] - chain[-1][0]
                        if abs(gap - (chain[-1][0] - first[0]) / (len(chain) - 1)) <= EVEN_M and beside(chain[-1], r):
                            chain.append(r)
                    if len(chain) > len(best):
                        best = chain
            if len(best) < LEAST:
                break
            used = [r for r in rows if any(abs(r[0] - b[0]) <= SAME_M and beside(r, b) for b in best)]
            rows = [r for r in rows if r not in used]
            left = [k for k in left if all(k is not r[3] for r in used)]
            lo, hi = (float(np.median([b[n] for b in best])) for n in (1, 2))
            edge = lambda off: [[round(float(v), 3) for v in way * along + side * off] for along in (lo, hi)]
            found.append({"start": edge(best[0][0]), "end": edge(best[-1][0]), "lines": len(best),
                          "tread": round((best[-1][0] - best[0][0]) / (len(best) - 1), 3), "width": round(hi - lo, 2)})
    return sorted(found, key=lambda f: -f["lines"])


def beside(a, b):
    return min(a[2], b[2]) - max(a[1], b[1]) >= OVERLAP * min(a[2] - a[1], b[2] - b[1])


def flights(drawing, plan):
    scale, out = plan["metersPerSheetUnit"], []
    stairs = [r for r in plan["rooms"] if r.get("use") == STAIR_USE and r.get("bbox")]
    # Stair halls overlap on paper: the smallest one round a flight has it.
    for room in sorted(stairs, key=lambda r: (r["bbox"][2] - r["bbox"][0]) * (r["bbox"][3] - r["bbox"][1])):
        for flight in flights_in(step_lines(drawing, scale, room["bbox"])):
            x, y = middle(flight)
            inside = room["bbox"][0] <= x <= room["bbox"][2] and room["bbox"][1] <= y <= room["bbox"][3]
            if inside and all(math.dist(middle(f), (x, y)) > flight["tread"] for f in out):
                out.append({"room": room["id"], **flight})
    return out


def middle(flight):
    return np.mean(flight["start"] + flight["end"], axis=0).tolist()


def main(argv):
    if len(argv) != 2:
        raise SystemExit(__doc__)
    source, target = map(Path, argv)
    plan = json.loads(target.read_text())
    plan["flights"] = flights(json.loads(source.read_text()), plan)
    target.write_text(json.dumps(plan, separators=(",", ":")))
    stairs = [r["id"] for r in plan["rooms"] if r.get("use") == STAIR_USE]
    for f in plan["flights"]:
        print(f"stair {f['room']}: {f['lines']} step lines {f['tread']} m apart, {f['width']} m wide")
    print("no flights found in:", ", ".join(sorted(set(stairs) - {f["room"] for f in plan["flights"]})) or "none")


if __name__ == "__main__":
    main(sys.argv[1:])
