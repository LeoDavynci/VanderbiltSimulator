"""Terrain baker: dtm.tif + OSM paths -> public/world/chunk_{cx}_{cz}.terrain.bin + terrain.json.
Run from repo root: npm run data:terrain. Deps in tools/python/.venv.
Bin layout: float32 min (meters above origin ground), then 65*65 uint16 (1 cm steps above min), row-major,
index = iz*65 + ix, ix east, iz north from the chunk's south-west corner. Edge vertices are shared bit-exact
because every chunk is cut from one global 2 m grid.
shortcut: nearest path wins at junctions, no road/footway priority; revisit if junctions look lumpy."""
import json, math, os
import numpy as np
import rasterio
from pyproj import Transformer
from scipy import ndimage
from scipy.spatial import cKDTree

ORIGIN = (36.1482, -86.8028)  # keep in sync with shared/world.ts
CHUNK, SPACING = 128, 2
N = CHUNK // SPACING          # 64 cells, 65 vertices
SRC, OUT = "data/lidar/out", "public/world"
# Per highway class: half width of the fully flattened strip (m). Blend falls off over BLEND_M beyond it.
HALF = {"footway": 1.25, "path": 0.75, "pedestrian": 2.0, "cycleway": 1.25, "service": 2.0, "residential": 3.0,
        "tertiary": 3.5, "secondary": 3.5, "primary": 3.5, "unclassified": 3.0, "living_street": 3.0}
BLEND_M, SMOOTH_M, STEP_M = 3.0, 9.0, 1.0

tf = Transformer.from_crs(4326, 32616, always_xy=True)
e0, n0 = tf.transform(ORIGIN[1], ORIGIN[0])

def origin_elevation():
    for f in ("report.json", "building-heights.json"):
        p = f"{SRC}/{f}"
        if os.path.exists(p):
            v = json.load(open(p)).get("originElevation")
            if v is not None: return float(v)
    raise SystemExit("no originElevation in report.json or building-heights.json")

def main():
    elev0 = origin_elevation()
    with rasterio.open(f"{SRC}/dtm.tif") as r:
        dtm = r.read(1).astype(np.float64); T = r.transform; nod = r.nodata
    dtm[dtm == nod] = np.nan
    # local meters of the raster edges, to pick the chunk range that has data
    xmin, xmax = T.c - e0, T.c + T.a * dtm.shape[1] - e0
    zmax, zmin = T.f - n0, T.f + T.e * dtm.shape[0] - n0
    def sample(x, z):  # bilinear, local meters -> meters above origin ground; edge-clamped
        col = (x + e0 - T.c) / T.a - 0.5
        row = (z + n0 - T.f) / T.e - 0.5
        return ndimage.map_coordinates(dtm, [row, col], order=1, mode="nearest") - elev0
    cx0, cx1 = math.floor(xmin / CHUNK), math.floor(xmax / CHUNK)
    cz0, cz1 = math.floor(zmin / CHUNK), math.floor(zmax / CHUNK)
    nx, nz = (cx1 - cx0 + 1) * N + 1, (cz1 - cz0 + 1) * N + 1
    gx = (cx0 * N + np.arange(nx)) * SPACING
    gz = (cz0 * N + np.arange(nz)) * SPACING
    X, Z = np.meshgrid(gx, gz)                     # shape (nz, nx)
    H = sample(X.ravel().astype(float), Z.ravel().astype(float)).reshape(X.shape)
    H = np.nan_to_num(H, nan=0.0)

    # path centerlines -> dense samples with smoothed height
    pts, tgt, half = [], [], []
    for el in json.load(open("data/osm/campus.json"))["elements"]:
        hw = el.get("tags", {}).get("highway")
        if el.get("type") != "way" or hw not in HALF or "geometry" not in el: continue
        ll = np.array([tf.transform(g["lon"], g["lat"]) for g in el["geometry"]]) - (e0, n0)
        if len(ll) < 2: continue
        seg = np.hypot(*np.diff(ll, axis=0).T)
        s = np.concatenate([[0], np.cumsum(seg)])
        if s[-1] < 0.1: continue
        d = np.arange(0, s[-1], STEP_M)
        p = np.stack([np.interp(d, s, ll[:, 0]), np.interp(d, s, ll[:, 1])], 1)
        h = ndimage.uniform_filter1d(sample(p[:, 0], p[:, 1]), size=max(1, int(SMOOTH_M / STEP_M)), mode="nearest")
        pts.append(p); tgt.append(h); half.append(np.full(len(p), HALF[hw]))
    if pts:
        pts, tgt, half = np.vstack(pts), np.concatenate(tgt), np.concatenate(half)
        dist, idx = cKDTree(pts).query(np.stack([X.ravel(), Z.ravel()], 1), distance_upper_bound=4.0 + BLEND_M)
        ok = np.isfinite(dist)
        t = np.clip((dist[ok] - half[idx[ok]]) / BLEND_M, 0, 1)
        w = 1 - t * t * (3 - 2 * t)                # smoothstep: 1 on the strip, 0 at the blend edge
        flat = H.ravel().copy()
        flat[ok] = flat[ok] * (1 - w) + tgt[idx[ok]] * w
        H = flat.reshape(H.shape)

    os.makedirs(OUT, exist_ok=True)
    chunks = []
    for cz in range(cz0, cz1 + 1):
        for cx in range(cx0, cx1 + 1):
            i, j = (cx - cx0) * N, (cz - cz0) * N
            g = np.round(H[j:j + N + 1, i:i + N + 1] * 100).astype(np.int64)  # whole cm on one global scale, so shared edges agree
            lo = int(g.min())
            q = np.clip(g - lo, 0, 65535).astype("<u2")
            lo = lo / 100
            name = f"chunk_{cx}_{cz}.terrain.bin"
            with open(f"{OUT}/{name}", "wb") as f:
                f.write(np.float32(lo).astype("<f4").tobytes()); f.write(q.tobytes())
            chunks.append({"cx": cx, "cz": cz, "terrain": name})
    json.dump({"chunkSize": CHUNK, "terrainSpacing": SPACING, "originElevation": elev0, "chunks": chunks},
              open(f"{OUT}/terrain.json", "w"))
    print("Now run tools/python/broadway_terrain.py: Lower Broadway's chunks have their own source and are added to terrain.json by it")
    print(f"{len(chunks)} chunks, cx {cx0}..{cx1}, cz {cz0}..{cz1}, height {H.min():.2f}..{H.max():.2f} m, "
          f"{len(pts)} path samples")

main()
