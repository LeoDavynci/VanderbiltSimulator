// Draws a plan interior as the game will build it, over and beside the real floor plan, and lists the check results.
// Run: npx tsx tests/e2e/planPreview.ts <slug | plan file.ts>
// Real plans are optional screenshots at data/reference/<slug>/interior/floor<id>.png (never commit them).
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { checkInterior } from "../../shared/interiorChecks";
import { layoutInterior, toPlanPx, type InteriorLayout, type PlanFrame, type Uw, type UwRect } from "../../shared/interiorPlan";
import { CONFIG } from "../../src/core/config";
import { PLAN_DIMS } from "../../src/world/planInterior";
import { PX_PER_M } from "../../tools/ready/planFloor";
import { checkRenderer, launchBrowser } from "./browser";
import { findPlan } from "./findPlan";

const { plan } = await findPlan(process.argv[2]);
const OUT = resolve("tests/e2e/out");
mkdirSync(OUT, { recursive: true });
const layout = layoutInterior(plan, PLAN_DIMS);
const C = CONFIG.planInterior.check;
const problems = checkInterior(layout, {
  radius: CONFIG.student.radius, height: CONFIG.student.height, step: C.stepHeight, cell: C.cell,
  maxSlopeDeg: C.maxSlopeDeg, minStorey: C.minStorey, maxDoorGap: C.maxDoorGap,
  slabThickness: CONFIG.planInterior.slab, roomLight: C.roomLight, outside: fittedInteriorDoors(plan),
});

const FILL = { wall: "#222", sill: "#1e6fd9", glass: "#49c6e5", exteriorWindow: "#2468b4", door: "#d9481e", rail: "#8a5a2b" } as const;

function draw(floor: InteriorLayout["floors"][number], n: number, frame: PlanFrame): string {
  const px = (p: Uw): [number, number] => toPlanPx(frame, p);
  const rect = (r: UwRect, style: string): string => {
    const [ax, ay] = px([r.u[0], r.w[0]]), [bx, by] = px([r.u[1], r.w[1]]);
    return `<rect x="${Math.min(ax, bx)}" y="${Math.min(ay, by)}" width="${Math.abs(bx - ax)}" height="${Math.abs(by - ay)}" ${style}/>`;
  };
  const poly = (corners: readonly Uw[], style: string): string => `<polygon points="${corners.map((p) => px(p).join(",")).join(" ")}" ${style}/>`;
  const text = (p: Uw, label: string, color = "#000"): string => {
    const [x, y] = px(p);
    return `<circle cx="${x}" cy="${y}" r="2" fill="${color}"/><text x="${x}" y="${y - 4}" fill="${color}" stroke="#fff" stroke-width="2.5" paint-order="stroke">${label}</text>`;
  };
  const stairs = layout.stairs.filter((s) => s.from === n || s.to === n).map((s) => {
    const points = s.path.map((p) => px(p).join(",")).join(" ");
    const style = 'fill="#e8a33d" fill-opacity="0.25" stroke="#b5761a"';
    const outline = (corners: readonly Uw[]) => poly(corners, style);
    const footprint = s.runs?.map(({ start, end, landing }) =>
      outline([...start, end[1], end[0]]) + (landing ? outline(landing.outline) : "")).join("");
    return (footprint ?? rect(s.well, style))
      + `<polyline points="${points}" fill="none" stroke="#b5761a" stroke-width="1.5" marker-end="url(#arrow)"/>`
      + text(s.from === n ? s.path[0]! : s.path[s.path.length - 1]!, s.from === n ? "UP" : "DN", "#7a4d0b");
  });
  return [
    ...floor.slabs.map((r) => rect(r, `fill="#c9b89c" fill-opacity="0.18"`)),
    ...floor.slabPolygons.map((polygon) => poly(polygon, `fill="#c9b89c" fill-opacity="0.18"`)),
    ...(plan.floors.find((f) => f.id === floor.id)?.prisms ?? []).filter((p) => p.solid || p.glass).map((p) =>
      `<polygon points="${p.points.map((q) => q.join(",")).join(" ")}" fill="#855e3b" opacity="0.45"/>`),
    ...(plan.floors.find((f) => f.id === floor.id)?.guards ?? []).map((p) =>
      `<polyline points="${p.points.map((q) => q.join(",")).join(" ")}" fill="none" stroke="#13646c" stroke-width="1.5"/>`),
    ...floor.furniture.map((p) => poly(p.points, `fill="${p.solid ? "#855e3b" : "#c08a55"}" fill-opacity="0.5"`)),
    ...stairs,
    ...layout.elevators.filter((e) => e.floors.includes(n)).map((e) => poly(e.shaft, `fill="#8e44ad" fill-opacity="0.35"`) + text(e.at, `lift ${e.car}`, "#6c2d85")),
    ...floor.pieces.filter((p) => p.y === 0).map((p) => rect(p, `fill="${FILL[p.kind]}"`)),
    ...floor.slanted.filter((p) => p.y === 0).map((p) => poly(p.points, `fill="${FILL[p.kind]}"`)),
    ...layout.exits.filter((e) => e.floor === n).map((e) => text(e.at, `EXIT ${e.name}`, "#d9481e")),
    ...floor.rooms.map((r, i) => text(r.at, `${i + 1} ${r.name}`, "#14532d")), // the number is the one in the sheets: <floor>-room<n>,
  ].join("");
}

const ready = new Map<string, string>();
for (const arg of process.argv.slice(3)) {
  const match = /^--ready=([^:]+):(.+\.json)$/.exec(arg);
  if (!match || !layout.floors.some(f => f.id === match[1])) throw new Error("Expected --ready=<floorId>:<converter-plan.json>");
  ready.set(match[1]!, match[2]!);
}
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await checkRenderer(page);
  for (const [n, floor] of layout.floors.entries()) {
    const frame = floor.frame;
    const input = ready.get(floor.id);
    const ref = input ? input.slice(0, -5) + ".png" : resolve(`data/reference/${plan.slug}/interior/floor${floor.id}.png`);
    let image = "", width: number, height: number, left = 0, top = 0;
    if (input || existsSync(ref)) {
      const data = readFileSync(ref);
      [width, height] = [data.readUInt32BE(16), data.readUInt32BE(20)]; // PNG header
      if (input) {
        const source = JSON.parse(readFileSync(input, "utf8"));
        const density = source.rasterPixelsPerSheetUnit;
        const ratio = PX_PER_M * source.metersPerSheetUnit / density;
        if (!(Number.isFinite(ratio) && ratio > 0 && width === Math.round(source.sheetWidth * density) + 1
          && height === Math.round(source.sheetHeight * density) + 1)) throw new Error("Ready raster does not match converter metadata");
        width *= ratio;
        height *= ratio;
      }
      image = `data:image/png;base64,${data.toString("base64")}`;
    } else {
      const corners = floor.slabs.flatMap((r) => [toPlanPx(frame, [r.u[0], r.w[0]]), toPlanPx(frame, [r.u[1], r.w[1]])]);
      for (const p of plan.floors.find((f) => f.id === floor.id)?.prisms ?? []) {
        for (const [x, y] of p.points) corners.push([x, y]);
      }
      left = Math.min(0, ...corners.map(([x]) => x));
      top = Math.min(0, ...corners.map(([, y]) => y));
      width = Math.max(...corners.map(([x]) => x)) - left + 40;
      height = Math.max(...corners.map(([, y]) => y)) - top + 40;
    }
    // Small plans are enlarged so the drawing stays readable.
    const zoom = Math.max(1, 700 / Math.max(width, height));
    const svg = (body: string): string => `<svg width="${width * zoom}" height="${height * zoom}" viewBox="${left - 20} ${top - 20} ${width + 40} ${height + 40}" font-size="${11 / zoom}">
      <defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0L6,3L0,6z" fill="#b5761a"/></marker></defs>${body}</svg>`;
    const real = `<image href="${image}" width="${width}" height="${height}"`;
    const panels = image
      ? svg(`${real}/>`) + svg(`${real} opacity="0.3"/>${draw(floor, n, frame)}`)
      : svg(draw(floor, n, frame));
    await page.setContent(`<style>body{margin:0;background:#fff;font-family:sans-serif;display:inline-flex;flex-direction:column}
      div{display:flex;gap:8px}h1{font-size:14px;margin:4px}</style><h1>${plan.slug} floor ${floor.id}${input ? ": Ready conversion and game layout" : image ? ": real plan, then the trace over it" : " (no real plan saved)"}, 1 m = ${(frame.pxPerM * zoom * width / (width + 40)).toFixed(1)} px</h1><div>${panels}</div>`);
    const file = `${OUT}/plan-${plan.slug}-${floor.id}.png`;
    await page.locator("body").screenshot({ path: file });
    console.log("wrote", file);
  }
} finally {
  await browser.close();
}
console.log(problems.length ? `${problems.length} problems:\n- ${problems.join("\n- ")}` : "checks: no problems");
process.exit(problems.length ? 1 : 0);
