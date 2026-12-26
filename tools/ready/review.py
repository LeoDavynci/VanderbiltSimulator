"""Private, offline review of converted walls against the original Ready vectors."""
import json
import math
import sys
from html import escape
from pathlib import Path


def along(points, distance):
    """The point some meters along a line."""
    for a, b in zip(points, points[1:]):
        length = math.dist(a, b)
        if distance <= length and length:
            return [p + (q-p)*distance/length for p, q in zip(a, b)]
        distance -= length
    return points[-1]


def review(drawing, plan):
    scale = plan["metersPerSheetUnit"]
    bbox = drawing["bbox"]["max"]
    width, height = bbox["x"] * scale, bbox["y"] * scale
    if not all(math.isfinite(v) and v > 0 for v in (scale, width, height)):
        raise ValueError("Expected positive scale and sheet dimensions")
    raster = plan.get("rasterPixelsPerSheetUnit", 200) / scale
    if not math.isfinite(raster) or raster <= 0:
        raise ValueError("Invalid raster scale")
    paths = {"drawing": [], "walls": [], "inferred": [], "doors": [], "windows": []}
    issues = []
    cad = drawing.get("cad") or {}

    def line(group, x, y, u, v):
        paths[group].append(f"M{x:.3f} {height-y:.3f}L{u:.3f} {height-v:.3f}")

    label_layers = {"A-SPAC-RMNO", "A-SPAC-LEAD"}
    if label_layers.isdisjoint(cad.values()):
        label_layers = {"A-ANNO-NPLT"}
    for segment in drawing["lines"]:
        x, y, u, v = segment[:4]
        group = "labels" if len(segment) > 4 and cad.get(str(segment[-1])) in label_layers else "drawing"
        if group == "labels":
            paths.setdefault(group, [])
        line(group, x*scale, y*scale, u*scale, v*scale)
    # Keep the original door arcs visible, even when a cut landed on a different wall.
    for x, y, start, end, r, *_ in drawing.get("arcs", []):
        if 0.5 <= r*scale <= 2:
            angle = (end-start) % math.tau
            for i in range(16):
                a, b = start + angle*i/16, start + angle*(i+1)/16
                line("drawing", (x+r*math.cos(a))*scale, (y+r*math.sin(a))*scale,
                     (x+r*math.cos(b))*scale, (y+r*math.sin(b))*scale)
    for room in plan["rooms"]:
        if room["use"] in ("W02", "W07"):
            issues.append((*room["inside"], "Check shaft or stair and landing " + str(room["id"])))
    for axis, at, a, b, *_ in plan.get("openings", []):
        mid = (a+b)/2
        issues.append((mid, at, "Check opening and header") if axis == "h" else (at, mid, "Check opening and header"))
    for door in plan.get("exteriorDoors", []):
        axis, at, a, b = door["line"]
        issues.append((*(((a+b)/2, at) if axis == "h" else (at, (a+b)/2)), f"Check outside door of {door['room']}"))
    links = {d["i"]: d for d in plan["doorLinks"]}
    for i, (axis, at, a, b) in enumerate(plan["doorLines"]):
        x, y, u, v = (a, at, b, at) if axis == "h" else (at, a, at, b)
        line("doors", x, y, u, v)
        link = links[i]
        if link["added"] or not link["a"] or not link["b"] or link["a"] == link["b"]:
            label = f"Check inferred door (export ID {i})" if link["added"] else "Check exit or unresolved door"
            issues.append(((x+u)/2, (y+v)/2, label))
    for x, y, u, v, _, paired in plan["walls"]:
        line("inferred" if paired == 2 else "walls", x, y, u, v)
        if paired == 2 or ("paths" not in plan and min(abs(x-u), abs(y-v)) >= 0.01):
            issues.append(((x+u)/2, (y+v)/2, "Verify inferred partition" if paired == 2 else "Diagonal wall omitted in plan"))
    for path in plan.get("paths", []):
        for (x, y), (u, v) in zip(path["points"], path["points"][1:]):
            line("walls", x, y, u, v)
        for o in path["openings"]:
            line("doors" if o["kind"] == "door" else "windows", *along(path["points"], o["a"]), *along(path["points"], o["b"]))
    for window in plan["windows"]:
        if window["axis"] == "d":
            x, y, u, v = window["line"]
            issues.append(((x+u)/2, (y+v)/2, "Check diagonal window" if "paths" in plan else "Diagonal window omitted in plan"))
        else:
            at, a, b = window["at"], window["a"], window["b"]
            x, y, u, v = (a, at, b, at) if window["axis"] == "x" else (at, a, at, b)
        line("windows", x, y, u, v)
    tags, buttons = [], []
    for n, (x, y, label) in enumerate(issues, 1):
        tags.append(f'<g transform="translate({x:.3f} {height-y:.3f})"><circle r=".48"/><text y=".14">{n}</text></g>')
        buttons.append(f'<button data-x="{x:.3f}" data-y="{height-y:.3f}">{n}. {escape(label)} ({x:.2f}, {y:.2f} m)</button>')
    controls, layers = [], []
    for name, color in zip(paths, ("#64748b", "#0056b3", "#b94000", "#00733d", "#812aa0", "#141414")):
        controls.append(f'<label style="color:{color}"><input type="checkbox" checked value="{name}">{name}</label>')
        layers.append(f'<path id="{name}" stroke="{color}" stroke-width="{0.009 if name == "labels" else 0.035 if name == "drawing" else 0.11}" d="{"".join(paths[name])}"/>')
    def room_title(record):
        building = record.get("building")
        return escape(str(record["id"]) + (f" · building {building}" if building else ""))

    def label_button(record, detail=""):
        x, y = record["labelPoint"]
        crop = ""
        if "labels" in paths:
            crop = (f'<svg aria-hidden="true" viewBox="{x-1.5:.3f} {height-y-.3:.3f} 3 .6" fill="none">'
                    '<use href="#labels"/></svg>')
        return f'<button data-x="{x:.3f}" data-y="{height-y:.3f}">{room_title(record)} · original label{detail}{crop}</button>'

    unresolved = []
    for issue in plan.get("roomMatchIssues", []):
        title = room_title(issue) + " · " + escape(issue["reason"])
        points = issue["candidatePoints"]
        if issue.get("labelPoint"):
            unresolved.append(label_button(issue, " · " + escape(issue["reason"])))
        elif not points:
            unresolved.append(f'<p data-check>{title} · no point</p>')
        for n, (x, y) in enumerate(points, 1):
            unresolved.append(f'<button data-x="{x:.3f}" data-y="{height-y:.3f}">{title} · candidate {n}/{len(points)}</button>')
    rooms = []
    for room in sorted(plan["rooms"], key=lambda r: str(r["id"])):
        x, y = room["inside"]
        source = room.get("matchSource", "unknown")
        if source in ("area", "unknown"):
            source += " (provisional)"
        error = room.get("areaErr")
        detail = "" if error is None else f" · area difference {abs(error):.1%}"
        title = room_title(room) + " · " + escape(room.get("desc") or "")
        bounds = ""
        if room.get("bbox"):
            west, south, east, north = room["bbox"]
            bounds = f' data-bounds="{west:.3f} {height-north:.3f} {east-west:.3f} {north-south:.3f}"'
        rooms.append(f'<button{bounds} data-x="{x:.3f}" data-y="{height-y:.3f}">{title}<br>{escape(source)}{detail}</button>')
        if room.get("labelPoint"):
            rooms.append(label_button(room))
    missing = escape(", ".join(map(str, plan["unmatchedRooms"]))) or "none"
    return f"""<!doctype html><meta charset="utf-8"><title>Ready floor review</title>
<style>
body {{font:16px system-ui;margin:0;display:grid;grid-template-columns:1fr 21rem;height:100vh}}
main {{padding:1rem;display:grid;grid-template-rows:auto 1fr auto;min-height:0}}
svg {{width:100%;height:100%;min-height:0;cursor:crosshair}}
aside svg {{display:block;width:12rem;height:2.4rem;pointer-events:none}}
label {{margin-right:.75rem}}output {{font:14px monospace;background:#eef2f6;padding:.75rem}}
header {{position:sticky;top:0;padding:.5rem;background:#f1f5f9}}
header button {{display:inline-block;margin-right:.5rem}}aside button[aria-current] {{background:#dff5e9}}
#keys {{pointer-events:none}}svg.zoom #keys {{visibility:hidden}}aside {{overflow:auto;padding:1rem;background:#f1f5f9}}
button {{display:block;text-align:left;background:white;border:1px solid #cbd5e1;padding:.6rem;cursor:pointer}}
button:focus {{outline:3px solid #00733d}}circle {{fill:#962045}}text {{text-anchor:middle;fill:white;font:bold .39px sans-serif}}
</style>
<main><div>{''.join(controls)}<label><input type="checkbox" checked value="keys">numbers on overview</label></div>
<svg viewBox="0 0 {width} {height}" fill="none" aria-label="Original drawing and converted floor in sheet meters">
{''.join(layers)}<g id="keys">{''.join(tags)}</g><rect id="bounds" stroke="#b94000" stroke-dasharray=".18 .12" stroke-width=".04" visibility="hidden"/><circle id="focus" r=".7" visibility="hidden" style="fill:none;stroke:#111;stroke-width:.07"/></svg>
<output>Click a point for anchor coordinates. Use ready-raster for registration.</output></main>
<aside><header><button id="reset">Full floor</button>{len(issues)} checks
<input id="filter" type="search" placeholder="Filter checks and rooms…" aria-label="Filter checks and rooms"></header>
<h3>Rooms ({len(plan["rooms"])})</h3>{''.join(rooms)}<h3>Room conflicts</h3>{''.join(unresolved)}<h3>Geometry</h3>{''.join(buttons)}<p>Unplaced rooms: {missing}</p></aside>
<script>
const svg = document.querySelector('svg'), all = svg.getAttribute('viewBox'), ring = document.querySelector('#focus');
for (const box of document.querySelectorAll('input[type=checkbox]')) box.onchange = () => document.getElementById(box.value).style.display = box.checked ? '' : 'none';
function focusPoint(x,y,bounds) {{
  const rect = document.querySelector('#bounds');
  rect.setAttribute('visibility', bounds ? 'visible' : 'hidden');
  if (bounds) bounds.split(' ').forEach((v,i) => rect.setAttribute(['x','y','width','height'][i],v));
  svg.classList.add('zoom');
  svg.setAttribute('viewBox', [x-6,y-6,12,12].join(' '));
  ring.setAttribute('cx',x); ring.setAttribute('cy',y); ring.setAttribute('visibility','visible');
  document.querySelector('output').textContent = 'Sheet m [' + x.toFixed(3) + ', ' + ({height}-y).toFixed(3) +
    '] · ready-raster [' + ({raster}*x).toFixed(2) + ', ' + ({raster}*y).toFixed(2) +
    '] · Plan px [' + (20*x).toFixed(1) + ', ' + (20*y).toFixed(1) + ']';
}}
const checks = document.querySelectorAll('[data-x]');
document.querySelector('#filter').oninput = e => {{
  for (const b of document.querySelectorAll('[data-x],[data-check]')) b.style.display = b.textContent.toLowerCase().includes(e.target.value.toLowerCase()) ? '' : 'none';
}};
for (const b of checks) b.onclick = () => {{
  document.querySelector('[aria-current]')?.removeAttribute('aria-current');
  b.setAttribute('aria-current','true');
  focusPoint(+b.dataset.x, +b.dataset.y, b.dataset.bounds);
}};
svg.onclick = event => {{
  const pt = new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if (pt.x >= 0 && pt.y >= 0 && pt.x <= {width} && pt.y <= {height}) focusPoint(pt.x,pt.y);
}};
document.querySelector('#reset').onclick = () => {{document.querySelector('#bounds').setAttribute('visibility','hidden'); svg.classList.remove('zoom'); svg.setAttribute('viewBox',all); ring.setAttribute('visibility','hidden')}};
</script>"""


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        sample = {"metersPerSheetUnit": 10, "walls": [[1, 10, 2, 10, .1, 2]], "rooms": [
                      {"id": "2<3", "use": "", "inside": [4, 6], "matchSource": "area", "areaErr": .024}],
                  "doorLines": [["v", 2, 3, 5]], "doorLinks": [{"i": 0, "added": True}],
                  "roomMatchIssues": [{"id": "305", "building": "<A>", "reason": "ambiguous-area",
                                       "candidatePoints": [[5, 8], [9, 4]], "labelPoint": [5, 12]}],
                  "windows": [], "unmatchedRooms": ["<script>"]}
        html = review({"bbox": {"max": {"x": 17, "y": 11}}, "lines": [[1, 10, 2, 10]]}, sample)
        assert 'viewBox="0 0 170 110"' in html and "M10.000 10.000L20.000 10.000" in html
        assert 'data-x="4.000" data-y="104.000">2&lt;3' in html and "area difference 2.4%" in html
        assert 'data-y="102.000">305 · building &lt;A&gt;' in html and "candidate 2/2" in html and "original label" in html
        assert "export ID 0" in html and "ready-raster [" in html
        assert 'data-x="2.000" data-y="106.000"' in html and "2 checks" in html and "&lt;script&gt;" in html
    else:
        source, plan_file, output = map(Path, sys.argv[1:])
        plan = json.loads(plan_file.read_text())
        if source.name != plan["source"] or output.suffix != ".html":
            raise ValueError("Pass the original geometry file, its converted plan and a new .html path")
        report = review(json.loads(source.read_text()), plan)
        with output.open("x") as file:
            file.write(report)
