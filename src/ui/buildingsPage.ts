/// <reference types="vite/client" />
// The /buildings page: a map and lists of which buildings have been worked on.
// It is its own Vite entry (buildings/index.html) and does not load the game.
import { downtown } from "../../shared/broadway/frame";
import { mergeStatus, parseStatusFile, scoreText, type StatusPlace } from "../../shared/buildingStatus";
import { CONFIG } from "../core/config";

const P = CONFIG.buildingsPage;
const NS = "http://www.w3.org/2000/svg";

interface Building { id: string; name?: string; footprint: [number, number][] }
interface Spec { id: string; zone: string }
interface PathLine { kind: string; points: [number, number][] }
/** minX, minY, maxX, maxY in SVG units: meters, with y pointing south. */
type Box = [number, number, number, number];

// Vite bundles every status file, so a new one shows up on the next build (or at once in dev).
const statusModules = import.meta.glob<unknown>("../../docs/building-status/*.json", { eager: true, import: "default" });
const places = mergeStatus(Object.entries(statusModules).map(([path, data]) =>
  parseStatusFile(path.slice(path.lastIndexOf("/") + 1, -".json".length), data)));

function el<T extends Element>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`missing #${id}`);
  return found as unknown as T;
}

function make<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent.appendChild(node);
  return node;
}

function html(tag: string, textContent: string, parent: Element): HTMLElement {
  const node = document.createElement(tag);
  node.textContent = textContent;
  parent.appendChild(node);
  return node;
}

async function load<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

async function main(): Promise<void> {
  const [buildings, specs, paths] = await Promise.all([
    load<Building[]>("/world/buildings.json"),
    load<Spec[]>("/world/building-specs.json"),
    load<Record<string, PathLine>>("/world/paths.json"),
  ]);
  const svg = el<SVGSVGElement>("map");
  const tip = el<HTMLDivElement>("tip");
  const byBuilding = new Map<string, StatusPlace>();
  for (const place of places) for (const id of place.buildings) byBuilding.set(id, place);

  const shapes = new Map<string, SVGPolygonElement>();
  const boxes = new Map<string, Box>();
  const names = new Map<string, string>();
  for (const b of buildings) {
    const pts = b.footprint.map(([x, z]): [number, number] => [x, -z]);
    const shape = make("polygon", { points: pts.join(" "), "data-id": b.id }, el("shapes"));
    const place = byBuilding.get(b.id);
    if (place) shape.classList.add(place.done ? "w" : "p");
    shapes.set(b.id, shape);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    boxes.set(b.id, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
    names.set(b.id, b.name ?? byBuilding.get(b.id)?.name ?? "Unnamed building");
  }
  el("roads").setAttribute("d", Object.values(paths).filter((p) => p.kind === "road")
    .map((p) => "M" + p.points.map(([x, z]) => `${x} ${-z}`).join("L")).join(""));

  const union = (ids: readonly string[]): Box => ids.reduce<Box>((a, id) => {
    const b = boxes.get(id);
    return b ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : a;
  }, [Infinity, Infinity, -Infinity, -Infinity]);

  const tags = places.flatMap((place, i) => {
    const first = place.buildings.find((id) => boxes.has(id));
    if (!first) return [];
    const [x0, y0, x1, y1] = union([first]);
    const x = (x0 + x1) / 2;
    const y = (y0 + y1) / 2;
    const g = make("g", { class: "tag" }, el("tags"));
    const circle = make("circle", { cx: x, cy: y }, g);
    const label = make("text", { x, y }, g);
    label.textContent = String(i + 1);
    return [{ circle, label }];
  });

  let view: Box = [0, 0, 1, 1]; // x, y, width, height
  const set = (x: number, y: number, w: number, h: number): void => {
    view = [x, y, w, h];
    svg.setAttribute("viewBox", view.join(" "));
    const unit = Math.max(w / svg.clientWidth, h / svg.clientHeight); // meters per screen pixel
    el<SVGGElement>("tags").style.display = unit < P.tagMaxMPerPx ? "" : "none";
    for (const t of tags) {
      t.circle.setAttribute("r", String(unit * P.tagRadiusPx));
      t.circle.setAttribute("stroke-width", String(unit));
      t.label.setAttribute("font-size", String(unit * P.tagFontPx));
    }
  };
  const fit = (b: Box, pad: number): void => set(b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad);
  const green = [...byBuilding.keys()].filter((id) => !downtown(boxes.get(id)?.[0] ?? 0)); // opens on campus: Lower Broadway is 2 km off
  const home = (): void => fit(union(green), P.fitPadM);
  const at = (e: MouseEvent): DOMPoint => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()?.inverse());
  const zoom = (f: number, c = { x: view[0] + view[2] / 2, y: view[1] + view[3] / 2 }): void =>
    set(c.x - (c.x - view[0]) * f, c.y - (c.y - view[1]) * f, view[2] * f, view[3] * f);

  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom(e.deltaY > 0 ? P.wheelStep : 1 / P.wheelStep, at(e));
  }, { passive: false });
  let drag: DOMPoint | null = null;
  svg.onpointerdown = (e) => { drag = at(e); svg.setPointerCapture(e.pointerId); };
  svg.onpointerup = svg.onpointercancel = () => { drag = null; };
  svg.onpointerleave = () => { tip.style.display = "none"; };
  svg.onpointermove = (e) => {
    if (drag) {
      const p = at(e);
      set(view[0] + drag.x - p.x, view[1] + drag.y - p.y, view[2], view[3]);
      tip.style.display = "none";
      return;
    }
    const id = e.target instanceof SVGPolygonElement ? e.target.dataset.id : undefined;
    if (!id) {
      tip.style.display = "none";
      return;
    }
    const place = byBuilding.get(id);
    tip.replaceChildren();
    html("b", names.get(id) ?? "", tip);
    const label = place ? (place.done ? "Worked on" : "First pass (unfinished)") : "Not really worked on";
    const status = html("span", label, tip);
    if (place) html("em", scoreText(place), status);
    tip.classList.toggle("w", place?.done === true);
    tip.classList.toggle("p", place?.done === false);
    tip.style.display = "block";
    const r = svg.getBoundingClientRect();
    tip.style.left = `${Math.min(e.clientX - r.left + P.tipOffsetPx, r.width - tip.offsetWidth)}px`;
    tip.style.top = `${e.clientY - r.top + P.tipOffsetPx}px`;
  };

  const actions: Record<string, () => void> = {
    home,
    all: () => fit(union([...boxes.keys()]), P.fitPadM),
    in: () => zoom(1 / P.zoomStep),
    out: () => zoom(P.zoomStep),
  };
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-v]")) button.onclick = actions[button.dataset.v ?? ""] ?? null;

  let selected: SVGPolygonElement[] = [];
  const clickable = (row: HTMLElement, ids: readonly string[]): void => {
    row.dataset.row = "";
    row.onclick = () => {
      for (const s of selected) s.classList.remove("sel");
      selected = ids.flatMap((id) => shapes.get(id) ?? []);
      for (const s of selected) s.classList.add("sel");
      fit(union(ids), P.focusPadM);
      svg.scrollIntoView({ block: "center" });
    };
  };

  places.forEach((place, i) => {
    const row = html("tr", "", el("worked"));
    html("td", String(i + 1), row);
    const nameCell = html("td", "", row);
    const sw = html("span", "", nameCell);
    sw.className = `sw ${place.done ? "green" : "wip"}`;
    nameCell.append(place.name);
    const record = html("td", place.pushes.join("; "), row);
    if (place.evidenceCoverage) html("div", "Evidence: " + place.evidenceCoverage, record);
    if (place.playability) html("div", "Playability: " + place.playability, record);
    if (place.interiorScore !== undefined) html("div", `Interior: ${place.interiorScore}/100`, record);
    html("td", scoreText(place), row);
    clickable(row, place.buildings);
  });

  // Still to do: named buildings on campus (not the city blocks around it) with no status entry.
  const onCampus = new Set(specs.filter((s) => s.zone !== "city").map((s) => s.id));
  const todo = new Map<string, string[]>();
  for (const b of buildings) {
    if (!b.name || !onCampus.has(b.id) || byBuilding.has(b.id)) continue;
    todo.set(b.name, [...(todo.get(b.name) ?? []), b.id]);
  }
  for (const [name, ids] of [...todo].sort((a, b) => a[0].localeCompare(b[0]))) clickable(html("li", name, el("other")), ids);

  const greenCount = buildings.filter((b) => byBuilding.get(b.id)?.done === true).length;
  const wipCount = buildings.filter((b) => byBuilding.get(b.id)?.done === false).length;
  el("count-green").textContent = `${greenCount} buildings.`;
  el("count-wip").textContent = `${wipCount} buildings.`;
  el("count-red").textContent = `${buildings.length - greenCount - wipCount} buildings.`;
  el("todo-note").textContent = `${todo.size} named campus buildings. Unnamed and off-campus buildings are not listed.`;

  const search = el<HTMLInputElement>("q");
  search.oninput = () => {
    const q = search.value.toLowerCase();
    for (const row of document.querySelectorAll<HTMLElement>("[data-row]")) {
      row.style.display = row.textContent?.toLowerCase().includes(q) ? "" : "none";
    }
  };
  home();
}

main().catch((err: unknown) => {
  el("wrap").textContent = `The map could not load: ${err instanceof Error ? err.message : String(err)}`;
});
