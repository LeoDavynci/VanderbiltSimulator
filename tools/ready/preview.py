"""Usage: python3 -I preview.py geom.json out_prefix
Prints a per-layer census and writes <out_prefix>_walls.png and <out_prefix>_other.png (no deps).
Red hatch, blue space boundaries, magenta voids, grey interior and black exterior walls.
Use original sheet bounds and 200 px per sheet unit."""
import collections
import json
import struct
import sys
import zlib

d = json.load(open(sys.argv[1]))
pre = sys.argv[2]
cnt, ln = collections.Counter(), collections.defaultdict(float)
for x1, y1, x2, y2, l, c, _ in d["lines"]:
    cnt[(l, c)] += 1
    ln[(l, c)] += ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
for k, v in sorted(cnt.items(), key=lambda t: -t[1]):
    print("layer,color", k, "lines", v, "length", round(ln[k], 1))

SC = 200
sheet = d["bbox"]["max"]
if not (0 < sheet["x"] <= 32 and 0 < sheet["y"] <= 32):
    raise ValueError("Check the sheet bounds before rendering this size")
W, H = round(sheet["x"] * SC) + 1, round(sheet["y"] * SC) + 1
names = {"A-ANNO-PATT": 1, "A-SPAC-INTR": 2, "A-WALL-INTR": 3, "A-WALL-EXTR": 4, "A-SPAC-OTBW": 11}
pal = {1: (224, 0, 0), 2: (0, 64, 255), 3: (128, 128, 128), 4: (0, 0, 0), 11: (255, 0, 255)}


def render(walls, name):
    px = bytearray([255]) * (W * H * 3)
    for x1, y1, x2, y2, l, _, db in d["lines"]:
        if d.get("cad"):
            l = names.get(d["cad"].get(str(db)))
        if (l in pal) != walls:
            continue
        a = (int(x1 * SC), int((sheet["y"] - y1) * SC))
        b = (int(x2 * SC), int((sheet["y"] - y2) * SC))
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1)
        for k in range(n + 1):
            x, y = a[0] + (b[0] - a[0]) * k // n, a[1] + (b[1] - a[1]) * k // n
            if 0 <= x < W and 0 <= y < H:
                i = (y * W + x) * 3
                px[i:i + 3] = bytes(pal.get(l, (0, 140, 140)))
    raw = b"".join(b"\x00" + bytes(px[y * W * 3:(y + 1) * W * 3]) for y in range(H))

    def ch(t, dt):
        return struct.pack(">I", len(dt)) + t + dt + struct.pack(">I", zlib.crc32(t + dt))

    png = (b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0))
           + ch(b"IDAT", zlib.compress(raw, 6)) + ch(b"IEND", b""))
    open(f"{pre}_{name}.png", "wb").write(png)


render(True, "walls")
render(False, "other")
