"""Reads elevator doors off the drawing: python3 tools/ready/elevators.py <file>-geom.json <file>-plan.json

Adds `elevators` to the plan: the room, and for every side the car opens on the middle of the doorway in sheet meters, the way it
faces in degrees clockwise from the top of the sheet, and its width. A doorway is drawn as two short strokes of the same length
that cross the shaft wall side by side. Rooms the converter could not place are looked for at their printed number
(image_labels.py). Self-check: tools/ready/rooms_selftest.py. Needs numpy.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np

USE = "W02"
TEXT = ("A-SPAC-RMNO", "A-SPAC-LEAD", "A-ANNO-TEXT")
SURE = 0.7  # a printed number read this well is where it says
REACH_M = 2.6  # how far from the middle of the car its doorway can be
JAMB_M = (0.15, 0.6)  # length of the strokes beside the doorway: the shaft wall and its frame
DOOR_M = (0.8, 2.6)  # distance between them
ANGLE = math.radians(2)
SIDE_BY_SIDE = 0.7  # share of their length the two strokes run beside each other
ASIDE_M = 0.8  # how far the doorway may be off the middle of the car
FACE_M = 0.7  # a stroke this long is a face of the shaft or the car
TOUCH_M = 0.08  # the jambs start on a face of the shaft
SAME_M = 0.05  # two measurements of one thing
LAYER_M = 0.36  # the faces of car, doors and shaft follow each other this closely; a wider step is a wall behind the shaft


def strokes(drawing, scale, at):
    """Lines near a point in meters, measured from it, as an array of x, y, x, y."""
    cad = drawing.get("cad", {})
    k = np.array([l[:4] for l in drawing["lines"] if cad.get(str(l[6])) not in TEXT], float).reshape(-1, 4) * scale - np.tile(at, 2)
    lo, hi = np.minimum(k[:, :2], k[:, 2:]), np.maximum(k[:, :2], k[:, 2:])
    return k[((lo < REACH_M) & (hi > -REACH_M)).all(1)]


def doorways(k):
    """Doorways round the origin as (x, y, facing in degrees clockwise from up, width), one for each side the car opens on."""
    d = k[:, 2:] - k[:, :2]
    size = np.hypot(*d.T)
    jambs, faces = k[(size >= JAMB_M[0]) & (size <= JAMB_M[1])], k[size >= FACE_M]
    turn = lambda s: np.arctan2(s[:, 3] - s[:, 1], s[:, 2] - s[:, 0]) % math.pi
    apart = lambda a, b: np.abs((a - b + math.pi / 2) % math.pi - math.pi / 2)
    jamb_turn, face_turn = turn(jambs), turn(faces)
    found = []
    for i, first in enumerate(jambs):
        way = np.array([math.cos(jamb_turn[i]), math.sin(jamb_turn[i])])
        if (first[:2] + first[2:]) @ way < 0:
            way = -way
        side = np.array([way[1], -way[0]])  # to the right, facing out
        inner = lambda s: min(s[:2] @ way, s[2:] @ way)
        outer = lambda s: max(s[:2] @ way, s[2:] @ way)
        for second in jambs[i + 1:][apart(jamb_turn[i + 1:], jamb_turn[i]) < ANGLE]:
            a, b = (first[:2] + first[2:]) @ side / 2, (second[:2] + second[2:]) @ side / 2
            shared = min(outer(first), outer(second)) - max(inner(first), inner(second))
            if not DOOR_M[0] <= abs(a - b) <= DOOR_M[1] or abs(a + b) / 2 > ASIDE_M or min(outer(first) - inner(first), outer(second) - inner(second)) * SIDE_BY_SIDE > shared:
                continue
            start, middle = max(inner(first), inner(second)), (a + b) / 2
            layers = []  # how far out the faces are that cross the way through the doorway
            for s in faces[apart(face_turn, jamb_turn[i] + math.pi / 2) < ANGLE]:
                ends = sorted((s[:2] @ side, s[2:] @ side))
                if ends[0] <= middle <= ends[1] and 0 < s[:2] @ way <= start + TOUCH_M:
                    layers.append(s[:2] @ way)
            layers.sort()
            if not layers or start - layers[-1] > TOUCH_M or max(np.diff(layers), default=0) > LAYER_M:
                continue
            far = (max(outer(first), outer(second)) + min(inner(first), inner(second))) / 2
            x, y = way * far + side * middle
            facing = math.degrees(math.atan2(way[0], way[1])) % 360
            found.append((abs(middle), a, b, round(facing / 15) % 24, (x, y, facing, abs(a - b))))
    # A third jamb between two others means those are not one doorway.
    whole = sorted((f for f in found if not any(f[3] == g[3] and g[4][3] < f[4][3] - SAME_M and min(f[1:3]) - SAME_M <= min(g[1:3]) and max(g[1:3]) <= max(f[1:3]) + SAME_M for g in found)), key=lambda f: f[0])
    out = []
    for *_, side, door in whole:
        # A car that opens on two sides has the same doorway on both. Other pairs of strokes round a shaft are stairs or ducts.
        if side not in [s for s, _ in out] and (not out or abs(door[3] - out[0][1][3]) <= SAME_M):
            out.append((side, door))
    return [door for _, door in out]


def elevators(drawing, plan, labels=None):
    scale = plan["metersPerSheetUnit"]
    places = {r["id"]: ((r["bbox"][0] + r["bbox"][2]) / 2, (r["bbox"][1] + r["bbox"][3]) / 2) for r in plan["rooms"] if r.get("use") == USE and r.get("bbox")}
    lifts = {l["locationCode"] for floor in drawing.get("locs", []) for l in floor["locations"] if l.get("locType") == USE}
    for code in plan.get("unmatchedRooms", []):
        label = (labels or {}).get(code)
        if code in lifts and label and label["score"] >= SURE:
            places[code] = tuple(v * scale for v in label["at"])
    out = []
    for code, at in sorted(places.items()):
        doors = [{"at": [round(at[0] + x, 3), round(at[1] + y, 3)], "facing": round(facing, 1), "width": round(width, 2)} for x, y, facing, width in doorways(strokes(drawing, scale, at))]
        out.append({"room": code, "doors": doors})
    out += [{"room": code, "doors": []} for code in sorted(lifts & set(plan.get("unmatchedRooms", [])) - set(places))]
    return out


def main(argv):
    if len(argv) != 2:
        raise SystemExit(__doc__)
    source, target = map(Path, argv)
    plan, numbers = json.loads(target.read_text()), source.with_name(source.stem.removesuffix("-geom") + "-image-labels.json")
    plan["elevators"] = elevators(json.loads(source.read_text()), plan, json.loads(numbers.read_text()) if numbers.exists() else None)
    target.write_text(json.dumps(plan, separators=(",", ":")))
    for e in plan["elevators"]:
        print(f"elevator {e['room']}:", "; ".join(f"faces {d['facing']} degrees, {d['width']} m wide" for d in e["doors"]) or "no doorway found, place it by hand")


if __name__ == "__main__":
    main(sys.argv[1:])
