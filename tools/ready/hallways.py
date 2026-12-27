"""Hallway walls of a dorm, straight from the Ready captures (dump.js) of all its floors.

Rooms carry a closed outline (their CAD handle), so nothing is traced or guessed from pixels: the scale of each sheet comes from outline
area against listed area, floors are laid over each other by their walls, and the lot is turned onto the exterior fit. Only rooms people walk
(corridors, lobbies, stairs, lounges, kitchens) get walls. Every other room is a shut door with its number.

  uv run --with numpy,pillow python tools/ready/hallways.py <slug> <Ready building> <OSM id> [floor ...] [--walk=102] [--shut=101] [--top=+w]

A building that looks the same after half a turn can come out the wrong way round: find the front porch on the drawing and pass --top.

Writes data/reference/<slug>/interior/floor<N>.json, .png and -big.png (private), and shared/interiors/<slug>Walls.ts. Prints what to check.
Frame: 20 px per meter, the whole building at x and y 20.
"""
import json, math, re, subprocess, sys
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PX = 20
# Ready use codes people can walk. Rooms that belong to an apartment ("310A", with 310 an apartment) stay shut whatever their use.
HALLS = {"W06", "W05", "W07"}
COMMUNITY = {"410", "650", "936", "110", "111", "222", "935"}
SHUT_UP = {"950", "955", "911", "912", "920", "921"}
EXTRA, CLOSED = set(), set()
THIN = 2.5  # px, a wall with only one side in view

def rooms_of(g):
    out = []
    def walk(o):
        if isinstance(o, list):
            for v in o: walk(v)
        elif isinstance(o, dict):
            if o.get("locationCode"): out.append(o)
            else:
                for v in o.values(): walk(v)
    walk(g["locs"])
    return out

def area(p):
    return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2

def inside(p, x, y):
    hit = False
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i - 1], p[i]
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0: hit = not hit
    return hit

def load(bldg, floor):
    g = json.loads(Path(f"data/ready/b{bldg}-f{floor}-geom.json").read_text())
    loops = defaultdict(list)
    for l in g["lines"]: loops[l[-1]].append(l)
    handles = {h.upper(): d for h, d in (g.get("externalIds") or {}).items()}
    rooms, scales = [], []
    for r in rooms_of(g):
        pts = []
        for l in loops.get(handles.get((r.get("objectHandle") or "").upper()), []):
            if not pts or math.dist(pts[-1], l[:2]) > 1e-3: pts.append((l[0], l[1]))
        if len(pts) < 3: continue
        if r.get("polySqft"): scales.append(math.sqrt(r["polySqft"] * 0.09290304 / area(pts)))
        rooms.append({"code": r["locationCode"], "use": r.get("locType") or "", "what": r.get("locDescription") or "", "loop": pts})
    mpu = float(np.median(scales))
    layer = lambda l: g["cad"].get(str(l[-1]), "?")
    pick = lambda pat: [[v * mpu for v in l[:4]] for l in g["lines"] if re.search(pat, layer(l)) and math.dist(l[:2], l[2:4]) * mpu > 0.05]
    for r in rooms: r["loop"] = [(x * mpu, y * mpu) for x, y in r["loop"]]
    arcs = [[a[0] * mpu, a[1] * mpu, a[2], a[3], a[4] * mpu] for a in g["arcs"] if 0.3 < a[4] * mpu < 1.4 and not re.search(r"TPTN|EQPM|FIXT|PLMB|FURN|ANNO", layer(a))]
    return {"floor": floor, "mpu": mpu, "rooms": rooms, "arcs": arcs, "walls": pick(r"A-WALL-(INTR|EXTR)|A-WALL$"), "outer": pick(r"A-WALL-EXTR"),
            "stairs": pick(r"STRS"), "glazing": pick(r"A-GRAPHICS|A-DOOR$|A-FLOR-CASE|A-GLAZ"), "columns": pick(r"COLS"), "fittings": pick(r"TPTN|EQPM")}

def shift(ref, f):
    """Meters that lay a floor on the next one: coarse from the picture of all walls, then to the centimeter along each axis."""
    n, cell = 1024, 0.125
    def raster(g):
        im = Image.new("L", (n, n)); d = ImageDraw.Draw(im)
        for x0, y0, x1, y1 in g["walls"]: d.line([x0 / cell + 200, y0 / cell + 200, x1 / cell + 200, y1 / cell + 200], fill=1, width=3)
        return np.asarray(im, dtype=float)
    a, b = raster(ref), raster(f)
    c = np.fft.irfft2(np.fft.rfft2(a - a.mean()) * np.conj(np.fft.rfft2(b - b.mean())), (n, n)); k = np.unravel_index(np.argmax(c), c.shape)
    share = c[k] / min((a * a).sum(), (b * b).sum()); out = []
    for axis, coarse in ((0, k[1]), (1, k[0])):
        coarse = (coarse if coarse < n / 2 else coarse - n) * cell
        def lines(g):
            return [((x0 + x1) / 2, abs(y1 - y0)) if axis == 0 else ((y0 + y1) / 2, abs(x1 - x0)) for x0, y0, x1, y1 in g["walls"] if abs((x1 - x0) if axis == 0 else (y1 - y0)) < 0.01]
        votes = Counter(); near = sorted(lines(ref))
        at = np.array([v for v, _ in near])
        for v, w in lines(f):
            for i in range(np.searchsorted(at, v + coarse - 0.25), np.searchsorted(at, v + coarse + 0.25)): votes[round((at[i] - v) * 100)] += min(w, near[i][1])
        best = max(votes, key=lambda q: sum(votes[q + e] for e in (-1, 0, 1))) if votes else coarse * 100
        out.append(best / 100)
    return (*out, share)

def move(f, fn):
    for r in f["rooms"]: r["loop"] = [fn(x, y) for x, y in r["loop"]]
    for k in ("walls", "outer", "stairs", "glazing", "columns", "fittings"): f[k] = [[*fn(l[0], l[1]), *fn(l[2], l[3])] for l in f[k]]
    doors = []
    for cx, cy, s, e, r in f["arcs"]: doors.append({"hinge": fn(cx, cy), "ends": [fn(cx + r * math.cos(t), cy + r * math.sin(t)) for t in (s, e)]})
    f["doors"] = doors

def tidy(loop):
    pts = [p for i, p in enumerate(loop) if math.dist(p, loop[i - 1]) > 0.3]
    keep = [p for i, p in enumerate(pts) if abs((p[0] - pts[i - 1][0]) * (pts[(i + 1) % len(pts)][1] - pts[i - 1][1]) - (p[1] - pts[i - 1][1]) * (pts[(i + 1) % len(pts)][0] - pts[i - 1][0])) > 1.5]
    return [(round(x, 1), round(y, 1)) for x, y in keep]

def register(floors, osm):
    """Quarter turn and shift that lay the plan on the exterior fit, from the two footprints. The front door settles the rest by hand."""
    fit = json.loads(subprocess.run(["./node_modules/.bin/tsx", "-e", f"import {{ CAMPUS_FITS_COMMONS as F }} from './shared/campusFitsCommons'; const m = F['{osm}']; console.log(JSON.stringify({{ o: m.volumes[0].outline ?? null, u: m.volumes[0].u, w: m.volumes[0].w, grid: m.grid, doors: m.doors }}))"], capture_output=True, text=True, check=True).stdout)
    outline = fit["o"] or [[u, w] for u, w in ((fit["u"][0], fit["w"][0]), (fit["u"][1], fit["w"][0]), (fit["u"][1], fit["w"][1]), (fit["u"][0], fit["w"][1]))]
    n = 400; cell = 0.25
    def raster(polys):
        im = Image.new("1", (n, n)); d = ImageDraw.Draw(im)
        for p in polys: d.polygon([(x / cell + n / 2, y / cell + n / 2) for x, y in p], fill=1, outline=1)
        return np.asarray(im, dtype=float)
    us, ws = [p[0] for p in outline], [p[1] for p in outline]; cu, cw = (min(us) + max(us)) / 2, (min(ws) + max(ws)) / 2
    target = raster([[(w - cw, -(u - cu)) for u, w in outline]])  # east right, north up
    mid = floors[min(2, len(floors) - 1)]; pts = [p for r in mid["rooms"] for p in r["loop"]]
    cx, cy = (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2, (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
    best = []
    for top, turn in (("+u", lambda x, y: (x, y)), ("+w", lambda x, y: (-y, x)), ("-u", lambda x, y: (-x, -y)), ("-w", lambda x, y: (y, -x))):
        # Drawing up is y down here. `top` is the grid way the top of the drawing faces.
        have = raster([[turn((x - cx) / PX, (y - cy) / PX) for x, y in r["loop"]] for r in mid["rooms"]])
        c = np.fft.irfft2(np.fft.rfft2(target) * np.conj(np.fft.rfft2(have)), (n, n)); k = np.unravel_index(np.argmax(c), c.shape)
        dy, dx = [(v if v < n / 2 else v - n) * cell for v in k]; both = c.max(); best.append((both / (target.sum() + have.sum() - both), top, cu - dy, cw + dx))
    best.sort(reverse=True)
    return best, (cx, cy), fit

def main():
    slug, bldg, osm, *rest = sys.argv[1:]
    # --walk=102,611 opens rooms the use code does not tell, --shut=101 closes some.
    for flag, into in (("--walk=", EXTRA), ("--shut=", CLOSED)): into.update(c for a in rest if a.startswith(flag) for c in a[len(flag):].split(","))
    ids = [a for a in rest if not a.startswith("--")] or sorted(re.search(r"-f(\w+)-", p.name)[1] for p in Path("data/ready").glob(f"b{bldg}-f*-geom.json"))
    floors = [load(bldg, f) for f in ids]
    mid = min(2, len(floors) - 1); floors[mid]["to"] = (0, 0); print(f"floor {floors[mid]['floor']}: {floors[mid]['mpu']:.4f} m per unit, the floor the others are laid on")
    for i in [*range(mid - 1, -1, -1), *range(mid + 1, len(floors))]:  # each on its neighbor
        f, on = floors[i], floors[i + 1 if i < mid else i - 1]; dx, dy, share = shift(on, f); f["to"] = (dx + on["to"][0], dy + on["to"][1])
        print(f"floor {f['floor']}: {f['mpu']:.4f} m per unit, {len(f['rooms'])} rooms, shift {f['to'][0]:.2f} {f['to'][1]:.2f}, {share:.0%} of its walls on those of floor {on['floor']}")
    ink = lambda f: [(x + f["to"][0], y + f["to"][1]) for l in f["outer"] for x, y in (l[:2], l[2:])] or [(x + f["to"][0], y + f["to"][1]) for r in f["rooms"] for x, y in r["loop"]]
    pts = [p for f in floors for p in ink(f)]; x0, y1 = min(p[0] for p in pts), max(p[1] for p in pts); W, H = max(p[0] for p in pts) - x0, y1 - min(p[1] for p in pts)
    for f in floors:
        dx, dy = f["to"]; move(f, lambda x, y: (round(20 + PX * (x + dx - x0), 1), round(20 + PX * (y1 - y - dy), 1)))
        for r in f["rooms"]: r["loop"] = tidy(r["loop"])
        f["rooms"] = [r for r in f["rooms"] if len(r["loop"]) > 2]
    print(f"building {W:.1f} x {H:.1f} m, {round(W * PX + 40)} x {round(H * PX + 40)} px")
    for a, b in zip(floors, floors[1:]):
        mids = lambda f: {r["code"]: (sum(p[0] for p in r["loop"]) / len(r["loop"]), sum(p[1] for p in r["loop"]) / len(r["loop"])) for r in f["rooms"] if r["use"] in ("W07", "W02")}
        print(f"  floor {a['floor']} to {b['floor']}:", ", ".join(f"{c} {min(math.dist(m, o) for o in mids(b).values()) / PX:.1f} m from {min(mids(b), key=lambda k: math.dist(m, mids(b)[k]))}" for c, m in mids(a).items() if mids(b)))
    for f in floors: f["hall"], f["notes"], f["ways out"] = hall_walls(f)
    ways_out = [p for f in floors for p in f["ways out"]]
    best, (cx, cy), fit = register(floors, osm)
    away = lambda turn, d, top, u, w: min((math.dist((cx + turn(d["u"] - u, d["w"] - w)[0] * PX, cy + turn(d["u"] - u, d["w"] - w)[1] * PX), p) / PX for p in ways_out), default=9)
    best = [(o, sum(min(4, away(TO_PX[top], d, top, u, w)) for d in fit["doors"]), top, u, w) for o, top, u, w in best]
    print("exterior:", " | ".join(f"top {t} overlap {o:.3f}, doors off by {m:.1f} m in all" for o, m, t, *_ in best)); _, _, top, u, w = next((b for b in best if f"--top={b[2]}" in rest), None) or min((b for b in best if b[0] > 0.9 * best[0][0]), key=lambda b: b[1])
    print(f'frame: {{ px: [{cx:.1f}, {cy:.1f}], uw: [{u:.2f}, {w:.2f}], pxPerM: {PX}, top: "{top}" }}, exterior grid {fit["grid"]}')
    to_px = TO_PX[top]
    for d in fit["doors"]:
        a, b = to_px(d["u"] - u, d["w"] - w); d["px"] = (round(float(cx + a * PX), 1), round(float(cy + b * PX), 1)); print(f"  outside door at px {d['px']}, sill {d['y']}, width {d['width']}, nearest way out on the plan {away(to_px, d, top, u, w):.1f} m")
    out = Path(f"data/reference/{slug}/interior"); out.mkdir(parents=True, exist_ok=True)
    code = [f"// Generated by tools/ready/hallways.py from the Ready drawings of building {bldg}. Do not edit: change a floor in the plan file.",
            "// Frame: 20 px per meter, all floors laid over each other. Walls of the rooms people walk; every other room is a shut door.", 'import type { PlanWall } from "../interiorPlan";', "", f"export const WALLS: Readonly<Record<{' | '.join(json.dumps(f['floor']) for f in floors)}, readonly PlanWall[]>> = {{"]
    for f in floors:
        walls, notes = f["hall"], f["notes"]
        data = {"floor": f["floor"], "pxPerM": PX, **{k: f[k] for k in ("rooms", "doors", "stairs", "columns", "walls", "glazing", "fittings")}, "walk": sorted(f["walk"]), "hallWalls": walls}
        (out / f"floor{f['floor']}.json").write_text(json.dumps(data))
        draw(f, walls, fit["doors"], round(W * PX + 40), round(H * PX + 40), out)
        code.append(f"  {json.dumps(f['floor'])}: ["); code += ["    " + ts(w) + "," for w in walls]; code.append("  ],")
        print(f"floor {f['floor']}: walk {' '.join(sorted(f['walk']))}; {len(walls)} walls, {sum(o['kind'] == 'shut' for w in walls for o in w['openings'])} shut, {sum(o['kind'] == 'door' for w in walls for o in w['openings'])} doors")
        for k, v in notes.items():
            if v: print(f"    {k}: {'; '.join(v)}")
    code.append("};"); Path(f"shared/interiors/{slug}Walls.ts").write_text("\n".join(code) + "\n")

# Meters along u and w to right and down on a drawing whose top faces that way.
TO_PX = {"+u": lambda a, b: (b, -a), "+w": lambda a, b: (-a, -b), "-u": lambda a, b: (-b, a), "-w": lambda a, b: (a, b)}

def ts(v):
    if isinstance(v, dict): return "{ " + ", ".join(f"{k}: {ts(x)}" for k, x in v.items()) + " }"
    if isinstance(v, list): return "[" + ", ".join(ts(x) for x in v) + "]"
    return f"{v:g}" if isinstance(v, float) else json.dumps(v)

def walkable(rooms):
    use = {r["code"]: r["use"] for r in rooms}; out = set()
    for r in rooms:
        parent = re.match(r"\w*?\d+", r["code"])[0] if re.match(r"\w*?\d+", r["code"]) else r["code"]
        if r["code"] in CLOSED: continue
        if r["code"] in EXTRA or r["use"] in HALLS or r["use"] in COMMUNITY and not (parent != r["code"] and use.get(parent) in SHUT_UP): out.add(r["code"])
    return out

def hall_walls(f):
    rooms = {r["code"]: r for r in f["rooms"] if r["code"] != "VPEN"}; f["walk"] = walkable(list(rooms.values())); walk = f["walk"]
    notes = {"exits": [], "openings between rooms (no wall drawn)": [], "doors onto nothing": [], "rooms on a hall with no door": [], "slanted": []}
    boxes = {c: (min(p[0] for p in r["loop"]), min(p[1] for p in r["loop"]), max(p[0] for p in r["loop"]), max(p[1] for p in r["loop"])) for c, r in rooms.items()}
    def at(x, y, skip=None):
        hits = [c for c, b in boxes.items() if c != skip and b[0] <= x <= b[2] and b[1] <= y <= b[3] and inside(rooms[c]["loop"], x, y)]
        return min(hits, key=lambda c: area(rooms[c]["loop"])) if hits else None
    faces = []  # dir, line, way out of the room, from, to, room
    for c in sorted(walk):
        p = rooms[c]["loop"]; ccw = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) > 0
        for i in range(len(p)):
            (ax, ay), (bx, by) = p[i - 1], p[i]
            if math.hypot(bx - ax, by - ay) < 1: continue
            if abs(ay - by) < 0.6: faces.append(["x", (ay + by) / 2, (-1 if bx > ax else 1) * (1 if ccw else -1), min(ax, bx), max(ax, bx), c])
            elif abs(ax - bx) < 0.6: faces.append(["y", (ax + bx) / 2, (1 if by > ay else -1) * (1 if ccw else -1), min(ay, by), max(ay, by), c])
            else: notes["slanted"].append(f"{c} ({ax:.0f},{ay:.0f}) to ({bx:.0f},{by:.0f})")
    # Swings along each direction: [line, a, b, hinge at a, way it opens]
    swings = {"x": [], "y": []}
    for d in f["doors"]:
        hx, hy = d["hinge"]
        for i in (0, 1):
            (ex, ey), (ox, oy) = d["ends"][i], d["ends"][1 - i]
            if abs(ey - hy) < 1.5 and abs(ex - hx) > 5: swings["x"].append((hy, min(hx, ex), max(hx, ex), hx < ex, 1 if oy > hy else -1))
            elif abs(ex - hx) < 1.5 and abs(ey - hy) > 5: swings["y"].append((hx, min(hy, ey), max(hy, ey), hy < ey, 1 if ox > hx else -1))
    lines = {"x": [((l[1] + l[3]) / 2, min(l[0], l[2]), max(l[0], l[2])) for l in f["walls"] if abs(l[1] - l[3]) < 0.4], "y": [((l[0] + l[2]) / 2, min(l[1], l[3]), max(l[1], l[3])) for l in f["walls"] if abs(l[0] - l[2]) < 0.4]}
    panes = {"x": [((l[1] + l[3]) / 2, min(l[0], l[2]), max(l[0], l[2])) for l in f["glazing"] if abs(l[1] - l[3]) < 0.4], "y": [((l[0] + l[2]) / 2, min(l[1], l[3]), max(l[1], l[3])) for l in f["glazing"] if abs(l[0] - l[2]) < 0.4]}
    P = lambda d, line, along: (along, line) if d == "x" else (line, along)
    side = lambda d, way: {("x", -1): "top", ("x", 1): "bottom", ("y", -1): "left", ("y", 1): "right"}[d, way]
    walls, done, served, ways_out = [], [], set(), []
    for d, line, way, a, b, c in faces:
        # Cut the face where what lies behind it changes.
        cuts = [(a, b, None, 0)]
        for e, l2, w2, a2, b2, c2 in faces:
            gap = (l2 - line) * way
            if e != d or w2 != -way or c2 == c or gap < -0.6 or gap > 18 or min(b, b2) - max(a, a2) < 1: continue
            new = []
            for s, t, o, g in cuts:
                lo, hi = max(s, a2), min(t, b2)
                if hi - lo < 1 or (o and g <= gap): new.append((s, t, o, g)); continue
                new += [x for x in ((s, lo, o, g), (lo, hi, c2, gap), (hi, t, o, g)) if x[1] - x[0] > 0.5]
            cuts = new
        for s, t, other, gap in cuts:
            if other and gap < 1.2:  # one space in two outlines, unless a wall is drawn on the line
                drawn = sum(max(0, min(t, q) - max(s, p)) for l, p, q in lines[d] if abs(l - line) < 1.5)
                if drawn < 0.5 * (t - s): notes["openings between rooms (no wall drawn)"].append(f"{c}|{other} {d}@{line:.0f} {s:.0f}-{t:.0f}"); continue
            key = (d, round((line + way * gap / 2) if other else line), round(s), round(t))
            if other and any(k[0] == d and abs(k[1] - key[1]) < 3 and abs(k[2] - key[2]) < 3 for k in done): continue
            if other: done.append(key)
            thick = max(gap, THIN) if other else THIN
            wall = {"dir": d, "at": round(line + way * thick / 2, 2), "from": round(s, 1), "to": round(t, 1), "t": round(thick, 2), "openings": []}
            ops = []
            for l, p, q, at_a, opens in swings[d]:
                if not (-3 < (l - line) * way < max(gap, 13) + 3) or min(q, t) - max(p, s) < 0.75 * (q - p): continue
                p, q = max(p, s), min(q, t); mid = (p + q) / 2
                beyond = next((h for k in np.arange(max(gap, 1) + 2, 24, 2) if (h := at(*P(d, line + way * k, mid), skip=c))), None)
                ops.append([p, q, at_a, opens, beyond])
            ops.sort(key=lambda o: o[0]); pairs = []
            for o in ops:
                if pairs and o[0] - pairs[-1][1] < 2.5 and o[4] == pairs[-1][4]:
                    if o[1] - pairs[-1][1] > 3: pairs[-1] = [pairs[-1][0], o[1], None, o[3], o[4]]  # a second leaf
                else: pairs.append(o)
            for p, q, at_a, opens, beyond in pairs:
                op = {"a": round(p, 1), "b": round(q, 1)}; sign = beyond and rooms[beyond]["use"] not in HALLS | {"915", "W02"} and beyond
                if beyond in walk:
                    op = {"kind": "door", **op, "hinge": "both" if at_a is None else "a" if at_a else "b", "into": side(d, opens)}
                    # The number belongs to the room, on the hall's side of its door.
                    inner = beyond if rooms[beyond]["use"] in COMMUNITY else c if rooms[c]["use"] in COMMUNITY else None
                    if inner: op["sign"] = {"text": inner, "on": side(d, -way) if inner == beyond else side(d, way)}
                elif beyond is None:
                    notes["exits"].append(f"{c} {side(d, way)} side, {d}@{line:.0f} {p:.0f}-{q:.0f}"); op = {"kind": "shut", **op}; ways_out.append(P(d, line, (p + q) / 2))
                else:
                    op = {"kind": "shut", **op}
                    if sign: op["sign"] = {"text": sign, "on": side(d, -way)}
                served.add(beyond); wall["openings"].append(op)
            free = lambda p, q: all(q <= o["a"] or p >= o["b"] for o in wall["openings"])
            if other:  # a way through with no leaf: neither face is drawn
                n = max(2, int(t - s)); cover = np.zeros(n, bool)
                for l, p, q in lines[d]:
                    if -2 < (l - line) * way < gap + 2: cover[max(0, int(p - s)):max(0, int(math.ceil(q - s)))] = True
                run = None
                for i, v in enumerate([*cover, True]):
                    if not v and run is None: run = i
                    if v and run is not None:
                        if i - run >= 14 and free(s + run, s + i): wall["openings"].append({"kind": "door", "a": round(s + run, 1), "b": round(s + i, 1)}); notes["openings between rooms (no wall drawn)"].append(f"{c}|{other} {d}@{line:.0f} {s + run:.0f}-{s + i:.0f} cut as a doorway")
                        run = None
            else:
                for p, q in windows([*panes[d], *lines[d]], lines["y" if d == "x" else "x"], line, way, s, t):
                    if free(p, q): wall["openings"].append({"kind": "exteriorWindow" if at(*P(d, line + way * 25, (p + q) / 2)) is None else "window", "a": round(p, 1), "b": round(q, 1)})
            wall["openings"].sort(key=lambda o: o["a"]); walls.append(wall)
    for c, r in rooms.items():
        if c in walk or c in served or r["use"] in {"915", "929", "W02", "XXX"} or re.search(r"\d[A-Z]", c): continue
        x0, y0, x1, y1 = boxes[c]
        if any(at(x, y) in walk for x in np.linspace(x0 - 9, x1 + 9, 24) for y in (y0 - 9, y1 + 9)) or any(at(x, y) in walk for y in np.linspace(y0 - 9, y1 + 9, 24) for x in (x0 - 9, x1 + 9)): notes["rooms on a hall with no door"].append(f"{c} {r['what'].lower()}")
    return walls, notes, ways_out

def windows(panes, jambs, line, way, s, t):
    """Lines in the thickness of an outside wall, with a jamb across the wall at both ends."""
    jamb = lambda x: any(abs(l - x) < 1.5 and p < line + way * 5 and q > line + way * 2 if way > 0 else abs(l - x) < 1.5 and q > line - 5 and p < line - 2 for l, p, q in jambs)
    out = []
    for p, q in sorted((p, q) for l, p, q in panes if 1.5 < (l - line) * way < 9 and 10 < q - p < 90 and p > s - 1 and q < t + 1 and jamb(p) and jamb(q)):
        if out and p < out[-1][1] + 1: out[-1][1] = max(out[-1][1], q)
        else: out.append([p, q])
    return out

def draw(f, walls, doors, w, h, out):
    tint = {"W06": (214, 232, 255), "W05": (190, 216, 255), "W07": (255, 226, 190), "W02": (226, 206, 255)}
    for k, name in ((1, f"floor{f['floor']}.png"), (3, f"floor{f['floor']}-big.png")):
        im = Image.new("RGB", (w * k, h * k), "white"); g = ImageDraw.Draw(im); font = ImageFont.truetype("LiberationSans-Regular.ttf", 9 if k == 1 else 20)
        for r in sorted(f["rooms"], key=lambda r: -area(r["loop"])): g.polygon([(x * k, y * k) for x, y in r["loop"]], fill=tint.get(r["use"], (208, 245, 208) if r["code"] in f["walk"] else (238, 238, 238)))
        for key, c in (("walls", "black"), ("columns", (200, 0, 0)), ("glazing", (0, 120, 220)), ("stairs", (120, 60, 0)), ("fittings", (160, 160, 160))):
            for a, b, c2, e in f[key]: g.line([(a * k, b * k), (c2 * k, e * k)], fill=c)
        for d in f["doors"]:
            for e in d["ends"]: g.line([(d["hinge"][0] * k, d["hinge"][1] * k), (e[0] * k, e[1] * k)], fill=(220, 0, 160))
        if k == 3:  # what the generator made of it
            for v in walls:
                R = lambda a, b: ([a * k, (v["at"] - v["t"] / 2) * k, b * k, (v["at"] + v["t"] / 2) * k] if v["dir"] == "x" else [(v["at"] - v["t"] / 2) * k, a * k, (v["at"] + v["t"] / 2) * k, b * k])
                g.rectangle(R(v["from"], v["to"]), outline=(255, 120, 0), width=2)
                for o in v["openings"]: g.rectangle(R(o["a"], o["b"]), fill={"shut": (150, 70, 20), "door": (0, 170, 60), "window": (0, 200, 255), "exteriorWindow": (0, 120, 255)}[o["kind"]])
            for d in doors: x, y = d["px"]; g.ellipse([x * k - 12, y * k - 12, x * k + 12, y * k + 12], outline=(255, 0, 0), width=4)
        for r in f["rooms"]:
            if area(r["loop"]) > 900 and r["code"] != "VPEN":
                xs, ys = [p[0] for p in r["loop"]], [p[1] for p in r["loop"]]; g.text(((min(xs) + max(xs)) / 2 * k, (min(ys) + max(ys)) / 2 * k), r["code"], fill="black", font=font, anchor="mm")
        im.save(out / name)

if __name__ == "__main__": main()
