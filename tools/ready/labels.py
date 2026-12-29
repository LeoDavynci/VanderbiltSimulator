#!/usr/bin/env python3
"""Read room numbers from Ready CAD vectors and return label centers in sheet units."""

from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from dataclasses import dataclass
import json
import math
from pathlib import Path
import re

ROOM_LAYERS = {"A-SPAC-RMNO", "A-SPAC-LEAD"}
ANNOTATION_LAYER = {"A-ANNO-NPLT"}
CODE = re.compile(r"[0-9]{3}[A-Z0-9]*")
SCAN_LEVELS = (0.11, 0.23, 0.37, 0.51, 0.63, 0.77, 0.89)
SIGNATURE_SCALE = 128
# Each sample encodes the width and the left/right edges at SCAN_LEVELS as hex bytes.
# Coordinates are in 1/128 of the glyph height for both CAD room-label faces.
GLYPHS = {
    "0": "520c46054e015100520151044d0c46 57083f02490051035507560e55184f",
    "1": "2f1f2f1f2f1f2f1f2f1f2f042f1a2f 3b132317261a2a1e2e00310c352438",
    "2": "5404540e2321373549405205530c4c 5a054f0f232238384d45570e591653",
    "3": "52094802503f511f443547034b0a46 58094701505050274442540f581751",
    "4": "593847384702470e47194726473047 59304034430347134b204e31523e55",
    "5": "55094901524354034f06410a190c4f 5a08460150455409530d4a13221757",
    "6": "530c4804510152004c013a05500e49",
    "7": "54132416271b2c22342a3b35470053 5608190d1e14251d2e263733450053",
    "8": "530949025102510f430949064d0b46 560744014d024f104510500e561450",
    "9": "520945034d185105520152024e0945",
    "A": "7805720b6c1264195d1f57264f2c49",
    "B": "610058005f005e004e0056005a0054 6d035f06680a690e581169156d1868",
    "C": "6d135f08690213001101130768145e 6f0d5604620011011104150d6c1a63",
    "D": "6a005800620068006a006900630058 77035c06690a730e7711771574186a",
    "E": "60006000110011005800110011005d 77036506170a1b0e68112215261874",
    "F": "56001100110011004d001100110056 6e031406170a1b0e6211221526186b",
    "G": "72156b0872027200110213096e1565 740e640468006c010105050e711c69",
    "H": "640064006400640064006400640064 7f0368066b0a6e0e7211751579187c",
    "K": "6a005f00540047003a003600490059 7d0365065c0a520e471147155b186d",
    "L": "500050001100110011001100110011 57035706170a1b0e1f112215261829",
    "S": "630b5803614d601a500921065d0d56 680955025e485d254b132a10671760",
}
GLYPH_SAMPLES = [(char, bytes.fromhex(sample))
                 for char, samples in GLYPHS.items() for sample in samples.split()]


@dataclass(frozen=True)
class Glyph:
    left: float
    bottom: float
    right: float
    top: float
    strokes: list[tuple[tuple[float, float], tuple[float, float]]]

    @property
    def height(self):
        return self.top - self.bottom


def outlines(lines, cad, layers):
    edges = defaultdict(set)
    for x, y, u, v, _, _, db_id in lines:
        if cad.get(str(db_id)) not in layers or (x, y) == (u, v):
            continue
        if not all(map(math.isfinite, (x, y, u, v))):
            continue
        edges[x, y].add((u, v))
        edges[u, v].add((x, y))

    glyphs = []
    while edges:
        pending = [next(iter(edges))]
        strokes = []
        for point in pending:
            for end in edges.pop(point, ()):
                if end in edges:
                    pending.append(end)
                if point < end:
                    strokes.append((point, end))
        xs, ys = zip(*pending)
        width, height = max(xs) - min(xs), max(ys) - min(ys)
        # shortcut: Ready sheet text sizes only, revisit for differently scaled captures
        if 0 < width <= 1.55 * height and 0.009 <= height <= 0.12:
            glyphs.append(Glyph(min(xs), min(ys), max(xs), max(ys), strokes))

    # Counters (the enclosed outlines in 0, A, etc.) are part of the outer glyph.
    active = []
    outer = []
    for glyph in sorted(glyphs, key=lambda g: (g.left, -g.right)):
        active = [g for g in active if g.right > glyph.left]
        if any(g.right >= glyph.right and g.bottom < glyph.bottom < glyph.top < g.top for g in active):
            continue
        active.append(glyph)
        outer.append(glyph)
    return outer


def signature(glyph):
    values = [round(SIGNATURE_SCALE * (glyph.right - glyph.left) / glyph.height)]
    for level in SCAN_LEVELS:
        y = glyph.bottom + level * glyph.height
        xs = [a + (b - a) * (y - u) / (v - u)
              for (a, u), (b, v) in glyph.strokes if min(u, v) < y < max(u, v)]
        if not xs:
            return ()
        values.extend(round(SIGNATURE_SCALE * (x - glyph.left) / glyph.height)
                      for x in (min(xs), max(xs)))
    return tuple(values)


def read_glyph(glyph):
    observed = signature(glyph)
    if not observed:
        return "?"
    matched = set()
    for char, sample in GLYPH_SAMPLES:
        differences = [abs(a - b) for a, b in zip(observed, sample)]
        if max(differences) <= 3 and sum(differences) <= 18:
            matched.add(char)
    return matched.pop() if len(matched) == 1 else "?"


def words(glyphs):
    """Build complete horizontal tokens, including glyphs the classifier cannot read."""
    groups = []
    active = []
    ambiguous = set()
    for glyph in glyphs:
        active = [group for group in active if group[-1].right + .48 * group[-1].height >= glyph.left]
        neighbors = []
        for group in active:
            first, last = group[0], group[-1]
            height = min(first.height, glyph.height)
            if (abs(glyph.bottom - first.bottom) <= .12 * height
                    and abs(glyph.height - first.height) <= .16 * height
                    and glyph.left - last.right >= -.20 * height):
                neighbors.append(group)
        if len(neighbors) == 1:
            neighbors[0].append(glyph)
        else:
            group = [glyph]
            groups.append(group)
            active.append(group)
            for neighbor in neighbors:
                ambiguous.update((id(group), id(neighbor)))
                active.remove(neighbor)
    return [group for group in groups if id(group) not in ambiguous]


def candidates(dump, layers):
    glyphs = outlines(dump.get("lines", ()), dump.get("cad", {}), layers)
    for group in words(glyphs):
        if len(group) < 3:
            continue
        code = "".join(read_glyph(glyph) for glyph in group)
        if not CODE.fullmatch(code):
            continue
        left, right = group[0].left, max(g.right for g in group)
        x = (left + right) / 2
        bottom, top = min(g.bottom for g in group), max(g.top for g in group)
        height = top - bottom
        # Broken contours can leave a readable prefix next to smaller glyph fragments.
        if any((-.1 * height < left - g.right < .5 * height
                or -.1 * height < g.left - right < .5 * height)
               and .28 * height < g.height <= 1.15 * height
               and g.bottom < bottom + .65 * height and g.top > bottom + .35 * height
               for g in glyphs):
            continue
        # Ready prints a smaller area row directly below the room number.
        companions = [g for g in glyphs if abs(x - g.left) < 2.5 * height
                      and .9 * height < bottom - g.bottom < 1.65 * height
                      and .65 * height < g.height < .88 * height]
        if any(sum(abs(a.bottom - b.bottom) < .1 * height for b in companions) >= 4
               for a in companions):
            yield code, [left, bottom, right, top]


def recognize_label_bounds(dump: dict) -> dict[str, list[float]]:
    """Return unique locationCode → [left, bottom, right, top] stroke bounds."""
    rooms = [room for group in dump.get("locs", ()) for room in group["locations"]]
    codes = Counter(room["locationCode"] for room in rooms)
    points = defaultdict(list)
    cad_layers = set(dump.get("cad", {}).values())
    layers = ROOM_LAYERS if cad_layers & ROOM_LAYERS else ANNOTATION_LAYER
    for code, bounds in candidates(dump, layers):
        if codes[code] == 1:
            points[code].append(bounds)
    return {code: hits[0] for code, hits in points.items() if len(hits) == 1}


def recognize_label_codes(dump: dict) -> dict[str, list[float]]:
    """Return unique locationCode → [x, y] candidates in raw viewer sheet coordinates."""
    return {code: [round((left + right) / 2, 5), round((bottom + top) / 2, 5)]
            for code, (left, bottom, right, top) in recognize_label_bounds(dump).items()}


def recognize_labels(dump: dict) -> dict[str, list[float]]:
    """Return candidates keyed by locId where the room inventory has unique IDs."""
    rooms = [room for group in dump.get("locs", ()) for room in group["locations"]]
    ids = Counter(room["locId"] for room in rooms)
    points = recognize_label_codes(dump)
    return {room["locId"]: points[room["locationCode"]] for room in rooms
            if ids[room["locId"]] == 1 and room["locationCode"] in points}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dump", type=Path)
    args = parser.parse_args()
    print(json.dumps(recognize_label_codes(json.loads(args.dump.read_bytes())), sort_keys=True))


if __name__ == "__main__":
    main()
