"""Ground under Lower Broadway: USGS 3DEP 1 m elevation (TN_DavidsonCounty_D22, flown 2022, public domain) -> height grids in the format of
terrain.py, added to public/world/terrain.json. Needs numpy, rasterio, pyproj. Reads only the window it needs from the public bucket.
Run from the repo root: python tools/python/broadway_terrain.py. The street is smoothed along its length so parked cars and curbs in the
scan do not make bumps; the slope across it is kept."""
import json, math
import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy import ndimage

ORIGIN = (36.1482, -86.8028)  # shared/world.ts
CX, CZ = (14, 20), (8, 12)  # chunks, 128 m each
CHUNK, SPACING, N = 128, 2, 64
OUT = "public/world"
FRAME = (2300.86, 1427.49, 61.8)  # shared/broadway/frame.ts: 4th and Broadway, bearing of the street
URL = "/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/TN_DavidsonCounty_D22/TIFF/USGS_1M_16_{}_TN_DavidsonCounty_D22.tif"

tf = Transformer.from_crs(4326, 26916, always_xy=True)
e0, n0 = tf.transform(ORIGIN[1], ORIGIN[0])
pad = 12
x0, x1, z0, z1 = CX[0] * CHUNK - pad, (CX[1] + 1) * CHUNK + pad, CZ[0] * CHUNK - pad, (CZ[1] + 1) * CHUNK + pad
dem = np.full((z1 - z0, x1 - x0), np.nan)
X, Z = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(z0, z1) + 0.5)
for tile in ("x51y401", "x52y401"):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"), rasterio.open(URL.format(tile)) as s:
        b = s.bounds
        w = from_bounds(max(b.left, e0 + x0), max(b.bottom, n0 + z0), min(b.right, e0 + x1), min(b.top, n0 + z1), s.transform).round_offsets().round_lengths()
        a, t = s.read(1, window=w).astype(float), s.window_transform(w)
        col, row = np.floor((X + e0 - t.c) / t.a).astype(int), np.floor((Z + n0 - t.f) / t.e).astype(int)
        ok = (col >= 0) & (row >= 0) & (col < a.shape[1]) & (row < a.shape[0]) & np.isnan(dem)
        dem[ok] = np.where(a[row[ok], col[ok]] < -1000, np.nan, a[row[ok], col[ok]])
hole = np.isnan(dem)
dem[hole] = dem[tuple(i[hole] for i in ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True))]
manifest = json.load(open(f"{OUT}/terrain.json"))
dem -= manifest["originElevation"]
at = lambda x, z: ndimage.map_coordinates(dem, [np.asarray(z) - z0 - 0.5, np.asarray(x) - x0 - 0.5], order=1, mode="nearest")

gx = CX[0] * CHUNK + np.arange((CX[1] - CX[0] + 1) * N + 1) * SPACING
gz = CZ[0] * CHUNK + np.arange((CZ[1] - CZ[0] + 1) * N + 1) * SPACING
GX, GZ = np.meshgrid(gx, gz)
soft = ndimage.gaussian_filter(dem, 1.2)
H = ndimage.map_coordinates(soft, [GZ - z0 - 0.5, GX - x0 - 0.5], order=1, mode="nearest")
# Along Broadway itself: a mean over 14 m of street at the same distance from the middle.
ox, oz, g = FRAME[0], FRAME[1], math.radians(FRAME[2])
U, W = (GX - ox) * math.sin(g) + (GZ - oz) * math.cos(g), (GX - ox) * math.cos(g) - (GZ - oz) * math.sin(g)
street = (np.abs(W) < 19) & (U > -470) & (U < 300)
s = np.arange(-7, 8)
mean = np.mean([at(GX[street] + d * math.sin(g), GZ[street] + d * math.cos(g)) for d in s], axis=0)
edge = np.clip((19 - np.abs(W[street])) / 3, 0, 1)
H[street] = H[street] * (1 - edge) + mean * edge

names = set()
for cz in range(CZ[0], CZ[1] + 1):
    for cx in range(CX[0], CX[1] + 1):
        i, j = (cx - CX[0]) * N, (cz - CZ[0]) * N
        q = np.round(H[j:j + N + 1, i:i + N + 1] * 100).astype(np.int64)
        lo = int(q.min())
        name = f"chunk_{cx}_{cz}.terrain.bin"
        with open(f"{OUT}/{name}", "wb") as f:
            f.write(np.float32(lo / 100).astype("<f4").tobytes()); f.write((q - lo).astype("<u2").tobytes())
        names.add((cx, cz, name))
manifest["chunks"] = [c for c in manifest["chunks"] if (c["cx"], c["cz"]) not in {(a, b) for a, b, _ in names}] + [{"cx": a, "cz": b, "terrain": n} for a, b, n in sorted(names, key=lambda q: (q[1], q[0]))]
json.dump(manifest, open(f"{OUT}/terrain.json", "w"))
print(f"{len(names)} Broadway chunks, {H.min():.2f}..{H.max():.2f} m, {len(manifest['chunks'])} chunks in all")
