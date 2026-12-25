import { toLocal } from "../../shared/coords";
import { gridPoint } from "../../shared/grid";
import type { View } from "./views";

// The standard building-fit cameras. capture.ts reads them back to photograph the real building from the same spots with the same
// lens, so a reference and its render line up. See .claude/skills/building-fit/SKILL.md.

/** Building centre in a grid frame, longest side (at least 30) and eave height, all in meters. */
export interface FitSpot { grid: number; u: number; w: number; reach: number; height: number }

const RAD = Math.PI / 180;
const LENS = 45, ASPECT = 16 / 9; // vertical degrees, and the shape of every render
/** Degrees across a 16:9 picture whose lens is `tall` degrees high. */
const across = (tall: number): number => 2 * Math.atan(Math.tan((tall / 2) * RAD) * ASPECT) / RAD;
const TOP = { up: 900, tall: 1.6 }; // meters above the ground, and meters of ground shown per meter of reach: high and narrow, so walls hardly lean and it matches a flat aerial
const CORNER = { distance: 1.7, down: 27 }, FACE = { distance: 1.7, down: 15 }; // times reach, degrees below level

/** Four corners (ne, se, sw, nw: 45 degrees off the walls), four walls straight on (u1 is the wall at the high u end) and the top, north up. */
export function fitViews(slug: string, spot: FitSpot): View[] {
  const { grid, u, w, reach, height } = spot;
  const [x, z] = gridPoint(grid, u, w), hfov = across(LENS), y = height / 2;
  const from = (name: string, bearing: number, { distance, down }: typeof CORNER): View => {
    const flat = distance * reach * Math.cos(down * RAD), b = bearing * RAD;
    return { name: `fit-${slug}-${name}`, pos: [x + flat * Math.sin(b), y + distance * reach * Math.sin(down * RAD), z + flat * Math.cos(b)], target: [x, y, z], hour: 13, hfov, level: true };
  };
  const corners = [45, 135, 225, 315].map((turn) => {
    const bearing = (grid + turn) % 360;
    return from(["ne", "se", "sw", "nw"][Math.floor(bearing / 90)]!, bearing, CORNER);
  });
  const faces = ["u1", "w1", "u0", "w0"].map((name, i) => from(name, grid + i * 90, FACE));
  // The small z offset keeps the camera's up vector defined.
  return [...corners, ...faces, { name: `fit-${slug}-top`, pos: [x, TOP.up, z - 0.5], target: [x, 0, z], hour: 12, hfov: across(2 * Math.atan(TOP.tall * reach / 2 / TOP.up) / RAD), level: true, fit: spot }];
}

/** Eye-level match of a reference photo taken at (lat, lon) looking along a compass heading. */
export function photoView(slug: string, which: 1 | 2, lat: number, lon: number, heading: number, aim: number, reach = 40): View {
  const { x, z } = toLocal({ lat, lon });
  const h = heading * Math.PI / 180;
  return { name: `fit-${slug}-photo${which}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), aim, z + reach * Math.cos(h)], hour: 13 };
}

/** The camera of a Street View picture, read from the address bar: `.../@36.146,-86.8028,3a,75y,120h,100t/...` (90t is level). */
export function streetView(slug: string, which: 1 | 2 | 3 | 4, url: string): View {
  const m = /@(-?[\d.]+),(-?[\d.]+),[\d.]+a,([\d.]+)y,(?:([\d.]+)h,)?([\d.]+)t/.exec(url);
  if (!m) throw new Error(`no Street View camera in "${url}": copy the address after the picture has loaded`);
  const [lat, lon, tall, heading, tilt] = m.slice(1).map((n) => Number(n ?? 0)) as [number, number, number, number, number];
  const { x, z } = toLocal({ lat, lon }), h = heading * RAD, reach = 40;
  return { name: `fit-${slug}-photo${which}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), 2.5 + reach * Math.tan((tilt - 90) * RAD), z + reach * Math.cos(h)], hour: 13, hfov: across(tall), level: "camera" };
}
