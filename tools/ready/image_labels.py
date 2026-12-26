#!/usr/bin/env python3
"""Find each listed room's printed label in the Ready screenshot saved beside a floor capture.

    uv run --with numpy,scipy,pillow python tools/ready/image_labels.py data/ready/<name>-geom.json --building=<Ready ID>

Reads data/ready/<name>.png and writes data/ready/<name>-image-labels.json: locationCode to a point in sheet
units with its scores, and data/ready/<name>-fill.npz: which pixels the viewer painted as room and how dark each is
drawn, on the converter's grid. It only looks for rooms on the Ready list, and compares the code and area rows of every
listed room at every label found, so it never reads free text. Drawn lines come from the capture and are masked,
which is what lets it read a number printed over a desk.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.fft import irfft2, rfft2
from scipy.ndimage import uniform_filter
from scipy.optimize import linear_sum_assignment

TEXT_LAYERS = {"A-SPAC-RMNO", "A-SPAC-LEAD", "A-ANNO-NPLT"}
FIT = 0.9  # the viewer fits the drawing's height to this share of the screenshot
Q = 8  # templates are drawn at this many times the screenshot's resolution
CAP = 0.688  # capital height of the font as a share of its size
FONTS = ("LiberationSans-Regular.ttf", "LiberationSans-Italic.ttf")
HEIGHTS = np.arange(4.5, 7.3, 0.15)  # capital height of the room code, in screenshot pixels
OTHER_SIZES = (1, 0.88, 1.12, 1.22)  # one drawing can print some of its labels smaller or larger than the rest
STROKE = 0.35  # the viewer outlines its text, so letters are this much fatter on each side
RULE_HALF, RULE_DROP, AREA_DROP, AREA_SIZE = 2.05, 0.31, 1.36, 0.75  # label layout in code heights
CODE_SHARE = 0.6  # weight of the code row, the area row has the rest
MIN_VISIBLE = 0.45  # a row with less than this unobstructed scores lower
SITE_MIN = 0.4
SURE = 0.8
RIVAL = 0.05  # other rooms reading this close at a label are listed with it
SAMPLE = 14  # rooms used to find the text size and style
SHIFTS = [(dy, dx) for dy in (-1, 0, 1) for dx in (-2, -1, 0, 1, 2)]
OUTLINE_RED = 184  # the red channel of the room outlines
PHASES = [(0, 0), (0, 4), (4, 0), (4, 4)]


def row(draw, text, cx, base, height, font):
    face = ImageFont.truetype(font, round(height * Q / CAP))
    draw.text((cx * Q - draw.textlength(text, font=face) / 2, base * Q), text, font=face, fill=255,
              anchor="ls", stroke_width=round(STROKE * Q), stroke_fill=255)


def wall_ink(rgb):
    """How dark each pixel is drawn, 0 to 255. Some drawings outline rooms in red, which shows only where no wall is
    drawn over it, so red counts as blank."""
    rgb = rgb.astype(float)
    red = np.clip((rgb[..., 0] - rgb[..., 2]) / OUTLINE_RED, 0, 1)
    blank = rgb + red[..., None] * 255 - red[..., None] * np.array([OUTLINE_RED, 0, 0])
    return np.clip(255 - blank.max(2), 0, 255).astype(np.uint8)


def room_fill(rgb, frame, size, px_per_unit=200):
    """The screenshot on the converter's raster. Paint: 0 wall, void or outside, 1 dark strokes and text, 2 room. And the
    drawn ink."""
    scale, dx, dy, top = frame
    rgb = rgb.astype(int)
    green = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2]) > 60
    paint = np.where(green, 2, np.where(rgb.max(2) <= 105, 1, 0)).astype(np.uint8)
    at = lambda n, offset, limit: np.clip((np.arange(int(n * px_per_unit) + 1) / px_per_unit * scale + offset + 0.5).astype(int), 0, limit - 1)
    grid = np.ix_(at(top, dy, paint.shape[0]), at(size, dx, paint.shape[1]))
    return paint[grid], wall_ink(rgb)[grid]


def template(code, area, height, font, phase=(0, 0)):
    """The label as the viewer prints it: code, rule, area. The code row is centered 1 + height / 2 px down."""
    w, h = math.ceil(5.2 * height) | 1, math.ceil(2.6 * height) + 2
    image = Image.new("L", (w * Q, h * Q))
    draw = ImageDraw.Draw(image)
    cx, base = w / 2 + phase[0] / Q, 1 + height + phase[1] / Q
    row(draw, code, cx, base, height, font)
    rule = base + RULE_DROP * height
    draw.rectangle([(cx - RULE_HALF * height) * Q, (rule - 0.5) * Q, (cx + RULE_HALF * height) * Q, (rule + 0.5) * Q], fill=255)
    if area:
        row(draw, area, cx, base + AREA_DROP * height, AREA_SIZE * height, font)
    return (np.asarray(image, dtype=np.float32) / 255).reshape(h, Q, w, Q).mean((1, 3))


def area_text(room, decimals):
    return f"{room['polySqft']:,.{decimals}f} SF" if room.get("polySqft") else None


class Matcher:
    """Normalized correlation of templates with one image."""

    def __init__(self, image):
        self.image, self.fft, self.spread = image, rfft2(image, workers=-1), {}

    def __call__(self, t):
        if t.shape not in self.spread:
            mean = lambda a: uniform_filter(a.astype(np.float64), t.shape, mode="constant", origin=[-(n // 2) for n in t.shape])
            var = mean(self.image ** 2) - mean(self.image) ** 2
            self.spread[t.shape] = np.maximum(np.sqrt(np.maximum(var * t.size, 0)), 1).astype(np.float32)
        t = t - t.mean()
        hit = irfft2(self.fft * np.conj(rfft2(t, self.image.shape, workers=-1)), self.image.shape, workers=-1)
        return hit / (np.linalg.norm(t) * self.spread[t.shape])


def align(dump, ink):
    """Scale and offset that lay the capture's sheet coordinates over the screenshot."""
    lines = np.array([line[:4] for line in dump["lines"]])
    top = dump["bbox"]["max"]["y"]
    scale = FIT * ink.shape[0] / (lines[:, [1, 3]].max() - lines[:, [1, 3]].min())
    drawn = Image.new("L", ink.shape[::-1])
    draw = ImageDraw.Draw(drawn)
    for x, y, u, v in lines:
        draw.line([(x * scale, (top - y) * scale), (u * scale, (top - v) * scale)], fill=255)
    drawn = np.asarray(drawn, dtype=np.float32) / 255
    a, b = ink - ink.mean(), drawn - drawn.mean()
    score = irfft2(rfft2(a) * np.conj(rfft2(b)), ink.shape) / (np.linalg.norm(a) * np.linalg.norm(b))
    peak = np.unravel_index(score.argmax(), score.shape)
    dy, dx = (int(v if v < n / 2 else v - n) for v, n in zip(peak, score.shape))
    if score[peak] < 0.5:
        raise ValueError(f"The screenshot does not line up with the capture (correlation {score[peak]:.2f})")
    return scale, dx, dy, top


def clear_pixels(dump, frame, shape):
    """1 where no drawn line crosses the pixel, 0 where one does. Text is left out of the drawing."""
    scale, dx, dy, top = frame
    q, cad = 4, dump.get("cad", {})
    image = Image.new("L", (shape[1] * q, shape[0] * q))
    draw = ImageDraw.Draw(image)
    at = lambda x, y: ((x * scale + dx + 0.5) * q, ((top - y) * scale + dy + 0.5) * q)
    for x, y, u, v, _, _, db in dump["lines"]:
        if cad.get(str(db)) not in TEXT_LAYERS:
            draw.line([at(x, y), at(u, v)], fill=1, width=q)
    for cx, cy, start, end, r, _, _, db in dump["arcs"]:
        if cad.get(str(db)) not in TEXT_LAYERS:
            turn = np.linspace(start, end if end > start else end + 2 * np.pi, 24)
            draw.line([at(cx + r * math.cos(t), cy + r * math.sin(t)) for t in turn], fill=1, width=q)
    return (np.asarray(image).reshape(shape[0], q, shape[1], q).mean((1, 3)) < 0.25).astype(np.float32)


def compare(t, patch, weight):
    """Correlation of templates (room, phase, pixel) with patches (shift, pixel), counting only weighted pixels."""
    n = weight.sum(-1) + 1e-6
    p = patch * weight
    p = p - (p.sum(-1) / n)[:, None] * weight
    mean = np.einsum("cvp,sp->cvs", t, weight) / n
    spread = np.einsum("cvp,sp->cvs", t * t, weight) - mean ** 2 * n
    score = np.einsum("cvp,sp->cvs", t, p) / (np.sqrt(np.maximum(spread, 1e-6)) * np.maximum(np.linalg.norm(p, axis=-1), 0.3))
    return score * np.minimum(1, np.sqrt(n / weight.shape[-1] / MIN_VISIBLE))


def text_style(match, rooms):
    """The (font, decimals, heights) this drawing's labels are printed with, judged on a few rooms."""
    some = [r for r in rooms if r.get("polySqft")]
    some = some[::max(1, len(some) // SAMPLE)][:SAMPLE]
    score = lambda h, font, decimals: np.mean([match(template(r["locationCode"], area_text(r, decimals), h, font)).max() for r in some])
    styles = [(font, decimals) for font in FONTS for decimals in (0, 2)]
    coarse = {(h, *s): score(h, *s) for s in styles for h in HEIGHTS[1::3]}
    _, font, decimals = max(coarse, key=coarse.get)
    fine = {h: score(h, font, decimals) for h in HEIGHTS if abs(h - max(coarse, key=coarse.get)[0]) < 0.4}
    best = max(fine, key=fine.get)
    return font, decimals, [best * k for k in OTHER_SIZES]


def find_labels(dump, ink, frame, building=None):
    rooms = [r for group in dump["locs"] for r in group["locations"] if building is None or str(r["bldg"]) == str(building)]
    codes = [r["locationCode"] for r in rooms]
    if not rooms or len(set(codes)) != len(codes):
        raise ValueError("Room codes must be unique: choose a building with --building=<Ready ID>")
    scale, dx, dy, top = frame
    clear = clear_pixels(dump, frame, ink.shape)
    matchers = Matcher(ink * clear), Matcher(ink)
    font, decimals, heights = text_style(matchers[1], rooms)
    pad = 32  # more than a template, so one found at the edge still cuts a full patch
    image, open_ = np.pad(ink, pad), np.pad(clear, pad)

    sites, tables = [], []
    for height in heights:
        # Every room is looked for at the usual size, then only the ones it did not find at the others.
        seek = [i for i in range(len(rooms)) if not tables or max(t[i] for t in tables) < SURE]
        best = np.full(ink.shape, -1, np.float32)
        for i in seek:
            t = template(codes[i], area_text(rooms[i], decimals), height, font)
            for match in matchers:
                np.maximum(best, match(t), out=best)
        found, r = [], int(height)
        while len(found) < 2 * len(seek):
            y, x = np.unravel_index(best.argmax(), best.shape)
            if best[y, x] < SITE_MIN:
                break
            found.append((int(y), int(x)))
            best[max(0, y - r):y + r + 1, max(0, x - 2 * r):x + 2 * r + 1] = -1

        t = np.array([[template(c, area_text(room, decimals), height, font, p) for p in PHASES] for room, c in zip(rooms, codes)])
        h, w = t.shape[2:]
        side, split = (w - int(4.2 * height)) // 2, int(1 + 1.12 * height)
        parts = np.s_[..., :split, side:w - side], np.s_[..., int(2 + 1.31 * height):, :]
        flat = [t[part].reshape(*t.shape[:2], -1) for part in parts]
        for y, x in found:
            cut = lambda a: np.array([a[y + pad + j:y + pad + j + h, x + pad + i:x + pad + i + w] for j, i in SHIFTS])
            patch, weight = cut(image), cut(open_)
            score = np.full(len(rooms), -1.0)
            for mask in (weight, np.ones_like(weight)):
                code, area = (compare(f, patch[part].reshape(len(patch), -1), mask[part].reshape(len(patch), -1)) for f, part in zip(flat, parts))
                score = np.maximum(score, (CODE_SHARE * code + (1 - CODE_SHARE) * area).reshape(len(rooms), -1).max(1))
            sites.append((x + w / 2, y + 1 + height / 2, height))
            tables.append(score)

    # The same label can be found at two heights: keep the better reading of it.
    order = sorted(range(len(sites)), key=lambda i: -tables[i].max())
    keep = []
    for i in order:
        if all(abs(sites[i][0] - sites[k][0]) > sites[i][2] or abs(sites[i][1] - sites[k][1]) > sites[i][2] for k in keep):
            keep.append(i)
    table = np.array([tables[i] for i in keep])
    out = {}
    for i, j in zip(*linear_sum_assignment(-table)):
        x, y, _ = sites[keep[i]]
        here, there = np.delete(table[i], j), np.delete(table[:, j], i)
        out[codes[j]] = {
            "at": [round((x - dx) / scale, 5), round(top - (y - dy) / scale, 5)],
            "score": round(float(table[i, j]), 3),
            # How far this beats the next room at this label, and this room's next best label.
            "margin": round(float(table[i, j] - max(here.max(initial=-1), there.max(initial=-1))), 3),
            "rivals": {codes[k]: round(float(table[i, k]), 3) for k in np.argsort(-table[i]) if k != j and table[i, k] > table[i, j] - RIVAL},
        }
    return out, {"font": font, "decimals": decimals, "heights": [round(float(v), 1) for v in heights]}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("dump", type=Path)
    parser.add_argument("--building")
    args = parser.parse_args()
    dump = json.loads(args.dump.read_bytes())
    base = args.dump.with_name(args.dump.stem.removesuffix("-geom"))
    building = args.building or dump.get("locationQuery", {}).get("bldg")
    rgb = np.asarray(Image.open(base.with_name(base.name + ".png")).convert("RGB"))
    ink = (1 - rgb.max(2) / 255).astype(np.float32)
    frame = align(dump, ink)
    fill, drawn = room_fill(rgb, frame, dump["bbox"]["max"]["x"])
    np.savez_compressed(base.with_name(base.name + "-fill.npz"), fill=fill, ink=drawn)
    labels, style = find_labels(dump, ink, frame, building)
    target = base.with_name(base.name + "-image-labels.json")
    target.write_text(json.dumps(labels, indent=0, sort_keys=True))
    print(f"{target}: {len(labels)} rooms located, {sum(v['score'] >= SURE for v in labels.values())} scoring {SURE} or more, {style}")


if __name__ == "__main__":
    main()
