// Collects the measured references for one building, from the render cameras in its views file (fitViews), so each picture lines up
// with its render. Private reference only: never copy the output into assets.
//   ge-<view>.jpg  Google Earth from the four corners and the four walls
//   ge-top.jpg     Metro Nashville aerial over the same ground as the top render, north up
//   plan.png       the same aerial turned to the building's grid, with u/w meters and the map footprints drawn on it
//   heights.png    lidar roof heights in meters above the building base, in the same frame as plan.png
// Run: npx tsx tests/e2e/capture.ts <slug>
// SHOTS=ne,plan retakes only those. AERIAL_YEAR=2022 picks an older aerial (a demolished building). Pictures it replaces move to old/.
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import proj4 from "proj4";
import type { BrowserContext } from "playwright-core";
import { toLatLon } from "../../shared/coords";
import { gridPoint, toGrid } from "../../shared/grid";
import { UTM_16N } from "../../shared/world";
import { gameTerrain } from "../../tools/gameTerrain";
import { launchBrowser } from "./browser";
import type { FitSpot } from "./fitViews";
import { VIEWS, type View } from "./views";

const EARTH = ["ne", "se", "sw", "nw", "u1", "w1", "u0", "w0"];
const DEG = 180 / Math.PI;
interface Box { x: number; z: number; wide: number; tall: number }
interface Pair { camera?: View; ref?: string; view?: string; view2?: string; note?: string }
interface Chm { x0: number; z0: number; w: number; h: number; dm: number[] }

/** Google Earth address for a render camera. ground: meters above sea level under the target. */
export function earthUrl({ pos, target, hfov }: View, ground: number, aspect = 16 / 9): string {
  const dx = target[0] - pos[0], drop = pos[1] - target[1], dz = target[2] - pos[2], flat = Math.hypot(dx, dz);
  const { lat, lon } = toLatLon({ x: target[0], z: target[2] });
  const tall = 2 * Math.atan(Math.tan((hfov ?? 60) / 2 / DEG) / aspect) * DEG;
  return `https://earth.google.com/web/@${lat.toFixed(7)},${lon.toFixed(7)},${(ground + target[1]).toFixed(1)}a,${Math.hypot(flat, drop).toFixed(1)}d,`
    + `${tall.toFixed(2)}y,${((Math.atan2(dx, dz) * DEG + 360) % 360).toFixed(2)}h,${(Math.atan2(flat, drop) * DEG).toFixed(2)}t,0r`;
}

/** The ground a straight-down render shows. */
export function groundBox({ pos, target, hfov }: View, aspect = 16 / 9): Box {
  const wide = 2 * (pos[1] - target[1]) * Math.tan((hfov ?? 60) / 2 / DEG);
  return { x: target[0], z: target[2], wide, tall: wide / aspect };
}

/** Replaces the standard pairs and keeps the photo pairs already there. */
export function mergePairs(old: readonly Pair[], standard: readonly Pair[]): Pair[] {
  const refs = new Set(standard.map((p) => p.ref?.replace(/\.\w+$/, "")));
  return [...standard, ...old.filter((p) => !refs.has(p.ref?.replace(/\.\w+$/, "")))];
}

async function aerial(box: Box, px: [number, number], year: string): Promise<Buffer> {
  const { lat, lon } = toLatLon(box), [e, n] = proj4(UTM_16N).forward([lon, lat]) as [number, number];
  const bbox = [e - box.wide / 2, n - box.tall / 2, e + box.wide / 2, n + box.tall / 2].join(",");
  const res = await fetch(`https://maps.nashville.gov/arcgis/rest/services/Imagery/${year}Imagery_WGS84/MapServer/export?bbox=${bbox}&bboxSR=32616&imageSR=32616&size=${px.join(",")}&format=jpg&f=image`, { signal: AbortSignal.timeout(40_000) });
  if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) throw new Error(`${year} aerial: ${res.status} ${res.headers.get("content-type")}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Google Earth's 3D canvas alone, once its map tiles stop arriving. Its menus and popups are other layers of the page. */
async function earthShot(context: BrowserContext, url: string): Promise<Buffer> {
  const page = await context.newPage();
  try {
    let requests = 0;
    page.on("request", () => { requests++; });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.locator("#earth-canvas").waitFor({ timeout: 30_000 });
    await page.addStyleTag({ content: "body * { visibility: hidden !important } #earth-canvas { visibility: visible !important }" });
    await page.waitForTimeout(5000);
    for (let i = 0, before = -1; requests - before > 4; i++) { // a few stragglers never stop
      if (i > 15) throw new Error("still loading after 50 s");
      before = requests;
      await page.waitForTimeout(3000);
    }
    const shot = await page.screenshot({ type: "jpeg", quality: 90, timeout: 30_000 });
    if (shot.length < 400_000) throw new Error("the picture is nearly empty");
    return shot;
  } finally {
    await page.close();
  }
}

const PLAN_PX = 1932; // the largest square Claude reads without shrinking it

/** A square in the building's grid, u up and w right, with a line every 5 m and a number every 10 m over `under` (SVG or an image). */
function planHtml({ grid, u, w }: FitSpot, size: number, under: string, footprints: readonly [number, number][][]): string {
  const s = PLAN_PX / size, X = (at: number): number => (at - w + size / 2) * s, Y = (at: number): number => (u - at + size / 2) * s;
  const steps = (mid: number): number[] => Array.from({ length: Math.floor(size / 5) + 1 }, (_, i) => (Math.ceil((mid - size / 2) / 5) + i) * 5).filter((v) => v <= mid + size / 2);
  const line = (v: number, d: string): string => `<path d="${d}" stroke="#fff" stroke-opacity="${v % 10 ? 0.22 : 0.5}"/>`;
  const label = (x: number, y: number, t: string): string => `<text x="${x}" y="${y}">${t}</text>`;
  const north = `<g transform="translate(${PLAN_PX - 70} 90) rotate(${-grid})"><path d="M0 -44 L14 20 L0 8 L-14 20 Z" fill="#ff0"/><text x="-7" y="44">N</text></g>`;
  return `<style>body{margin:0;background:#222}svg{display:block}text{font:bold 20px sans-serif;fill:#ff0;stroke:#000;stroke-width:4px;paint-order:stroke}</style>
    <svg width="${PLAN_PX}" height="${PLAN_PX}" fill="none">${under}
    ${steps(w).map((v) => line(v, `M${X(v)} 0V${PLAN_PX}`)).join("")}${steps(u).map((v) => line(v, `M0 ${Y(v)}H${PLAN_PX}`)).join("")}
    ${footprints.map((ring) => `<path d="M${ring.map(([a, b]) => `${X(b).toFixed(1)} ${Y(a).toFixed(1)}`).join("L")}Z" stroke="#0ff" stroke-width="2"/>`).join("")}
    ${steps(w).filter((v) => !(v % 10)).map((v) => label(X(v) + 4, 22, `w ${v}`)).join("")}${steps(u).filter((v) => !(v % 10)).map((v) => label(4, Y(v) - 5, `u ${v}`)).join("")}${north}</svg>`;
}

/** Lidar cells as colored squares, with the height written every 4 m. */
function heightsSvg({ grid, u, w }: FitSpot, size: number, chms: readonly Chm[], cell: number): string {
  const s = PLAN_PX / size, half = size / 2 + 1, cells: { du: number; dw: number; h: number }[] = [];
  for (const c of chms) c.dm.forEach((dm, i) => {
    if (dm < -900) return;
    const [cu, cw] = toGrid(grid, c.x0 + (i % c.w + 0.5) * cell, c.z0 - (Math.floor(i / c.w) + 0.5) * cell);
    if (Math.abs(cu - u) < half && Math.abs(cw - w) < half) cells.push({ du: cu - u, dw: cw - w, h: dm / 10 });
  });
  if (!cells.length) return "";
  const top = cells.reduce((m, c) => Math.max(m, c.h), 1), side = cell * s * 1.45, spots = new Map<string, (typeof cells)[number]>();
  for (const c of cells) spots.set(`${Math.round(c.du / 4)},${Math.round(c.dw / 4)}`, c);
  const at = (c: { du: number; dw: number }): [number, number] => [(c.dw + size / 2) * s, (size / 2 - c.du) * s];
  return cells.map((c) => { const [x, y] = at(c); return `<rect x="${(x - side / 2).toFixed(1)}" y="${(y - side / 2).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" fill="hsl(${Math.round(250 - 250 * Math.max(0, c.h) / top)} 75% 42%)"/>`; }).join("")
    + [...spots.values()].map((c) => { const [x, y] = at(c); return `<text x="${(x - 14).toFixed(0)}" y="${(y + 5).toFixed(0)}" style="font-size:15px;fill:#fff;stroke-width:3px">${c.h.toFixed(1)}</text>`; }).join("");
}

async function main(): Promise<void> {
  const slug = process.argv[2], views = VIEWS.filter((v) => v.name.startsWith(`fit-${slug}-`));
  const view = (name: string): View | undefined => views.find((v) => v.name === `fit-${slug}-${name}`);
  const top = view("top"), spot = top?.fit;
  if (!slug || !top || !spot) throw new Error(`usage: capture.ts <slug>, for a building whose views use fitViews (run scaffold.ts first)${slug ? `. None found for "${slug}"` : ""}`);
  const out = resolve(`data/reference/${slug}`), year = process.env.AERIAL_YEAR ?? "2026", only = process.env.SHOTS?.split(",");
  const missing = process.argv.includes("--missing");
  const wanted = (name: string): boolean => {
    if (only && !only.includes(name)) return false;
    if (!missing) return true;
    const files = name === "plan" || name === "heights" ? [name + ".png"] : [`ge-${name}.jpg`, `ge-${name}.png`];
    return !files.some(f => existsSync(`${out}/${f}`));
  };
  const captured = new Set<string>();
  mkdirSync(out, { recursive: true });
  const save = (file: string, data: Buffer, what: string): void => {
    for (const old of new Set([file, file.replace(/\.\w+$/, ".png")])) if (existsSync(`${out}/${old}`)) {
      mkdirSync(`${out}/old`, { recursive: true });
      renameSync(`${out}/${old}`, `${out}/old/${statSync(`${out}/${old}`).mtime.toISOString().slice(0, 19).replace(/:/g, "")}-${basename(old)}`);
    }
    writeFileSync(`${out}/${file}`, data);
    const readme = `${out}/README.md`, lines = existsSync(readme) ? readFileSync(readme, "utf8").split("\n").filter((l) => l && !l.startsWith(`${file} |`)) : [];
    writeFileSync(readme, [...lines, `${file} | ${what} | captured ${new Date().toISOString().slice(0, 10)}`, ""].join("\n"));
    console.log("wrote", `${out}/${file}`);
  };
  const failed: string[] = [];
  const attempt = async (name: string, job: () => Promise<void>): Promise<void> => {
    if (!wanted(name)) return;
    await job().then(() => captured.add(name)).catch((e: unknown) => { failed.push(name); console.error(`${name}: ${e instanceof Error ? e.message : String(e)}`); });
  };
  const origin = (JSON.parse(readFileSync("public/world/terrain.json", "utf8")) as { originElevation: number }).originElevation;
  const ground = origin + gameTerrain().heightAt(top.target[0], top.target[2]);

  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } }); // shared, so later shots reuse the tiles
    const queue = EARTH.filter((name) => view(name));
    const earth = Array.from({ length: 3 }, async () => {
      for (let name = queue.shift(); name; name = queue.shift()) {
        const url = earthUrl(view(name)!, ground), what = name;
        await attempt(name, async () => {
          const shot = await earthShot(context, url).catch(() => earthShot(context, url)); // one retry
          save(`ge-${what}.jpg`, shot, `${what} view, Google Earth web, ${url}`);
        });
      }
    });
    const size = spot.reach * 1.6;
    const plan = async (file: string, under: string, what: string): Promise<void> => {
      const [cx, cz] = gridPoint(spot.grid, spot.u, spot.w);
      const rings = (JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { footprint: [number, number][] }[]).map((b) => b.footprint)
        .filter((ring) => ring.some(([x, z]) => Math.hypot(x - cx, z - cz) < size)).map((ring) => ring.map(([x, z]) => toGrid(spot.grid, x, z)));
      const page = await browser.newPage({ viewport: { width: PLAN_PX, height: PLAN_PX } });
      try {
        await page.setContent(planHtml(spot, size, under, rings), { waitUntil: "load" });
        save(file, await page.screenshot(), what);
      } finally {
        await page.close();
      }
    };
    await Promise.all([
      ...earth,
      attempt("top", async () => save("ge-top.jpg", await aerial(groundBox(top), [2560, 1440], year), `top view, Metro Nashville ${year} aerial, north up`)),
      attempt("plan", async () => {
        const [x, z] = gridPoint(spot.grid, spot.u, spot.w), wide = size * Math.SQRT2, px = Math.round(PLAN_PX * Math.SQRT2), off = (PLAN_PX - px) / 2;
        const image = (await aerial({ x, z, wide, tall: wide }, [px, px], year)).toString("base64");
        await plan("plan.png", `<image href="data:image/jpeg;base64,${image}" x="${off}" y="${off}" width="${px}" height="${px}" transform="rotate(${-spot.grid} ${PLAN_PX / 2} ${PLAN_PX / 2})"/>`,
          `plan in the building grid (u up, w right, meters), Metro Nashville ${year} aerial, map footprints in cyan`);
      }),
      attempt("heights", async () => {
        const file = "data/lidar/out/building-chm.json";
        if (!existsSync(file)) throw new Error(`${file} is missing: run npm run data:roofs, or use lidar-massing.json alone`);
        const { cell, grids } = JSON.parse(readFileSync(file, "utf8")) as { cell: number; grids: Record<string, Chm> };
        const [cx, cz] = gridPoint(spot.grid, spot.u, spot.w);
        const near = Object.values(grids).filter((c) => Math.abs(c.x0 + c.w * cell / 2 - cx) < size && Math.abs(c.z0 - c.h * cell / 2 - cz) < size);
        const svg = heightsSvg(spot, size, near, cell);
        if (!svg) throw new Error("no lidar roof here (built after the 2022 survey?)");
        await plan("heights.png", svg, "lidar roof heights, meters above each building's own base, same frame as plan.png");
      }),
    ]);
  } finally {
    await browser.close();
  }
  const pairs = `${out}/pairs.json`;
  const old: Pair[] = existsSync(pairs) ? JSON.parse(readFileSync(pairs, "utf8")) : [];
  const standard = [...EARTH, "top"].flatMap((name): Pair[] => {
    const ref = [`ge-${name}.jpg`, `ge-${name}.png`].find(f => existsSync(`${out}/${f}`));
    if (!ref || (!captured.has(name) && old.some(p => p.ref === ref))) return [];
    return [{ ref, view: `fit-${slug}-${name}`, camera: captured.has(name) ? view(name) : undefined }];
  });
  writeFileSync(pairs, JSON.stringify(mergePairs(old, standard), null, 2) + "\n");
  if (failed.length) { console.error(`retake with SHOTS=${failed.join(",")}`); process.exitCode = 1; }
}

if (process.argv[1]?.endsWith("capture.ts")) await main();
