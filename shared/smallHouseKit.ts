import type { FittedBeam, Massing, Pavement, PavementTone, Slab, SlabTone, Tube } from "./buildingSpecs";
import { run } from "./caterpillarPlaza";
import { onWall, pane, quad, type Wall } from "./garlandKit";
import { clockwise, type Plan } from "./wallBands";

// Cheap parts for the small houses on 24th Avenue North: sash windows drawn on the wall, trim, chain-link, kerbs, paint lines, condensers.

export type Span = [number, number];
export type Point = [number, number, number];
export interface Sash { trim?: SlabTone; glass?: SlabTone; behind?: SlabTone; lights?: number; frame?: number; sill?: SlabTone | false; single?: true }

export const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });
/** A painted line, wide metres across. */
export function paint(a: Span, b: Span, wide = 0.13, tone: PavementTone = "white"): Pavement {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / (wide / 2), du = (b[1] - a[1]) / l, dw = (a[0] - b[0]) / l;
  return paved([[a[0] - du, a[1] - dw], [b[0] - du, b[1] - dw], [b[0] + du, b[1] + dw], [a[0] + du, a[1] + dw]], tone);
}

export function houseKit() {
  const slabs: Slab[] = [], tubes: Tube[] = [], beams: FittedBeam[] = [];
  const part = (u: Span, w: Span, y0: number, top: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h: top - y0, tone }); };
  /** Block standing on the terrain, rise metres above it. */
  const ground = (u: number, w: number, du: number, dw: number, h: number, tone: SlabTone, rise?: number, turn = 0): void => {
    slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], onGround: true, h, tone, ...(rise !== undefined && { rise }), ...(turn && { turn }) });
  };
  const proud = (f: Wall, x: Span, depth: Span, y0: number, top: number, tone: SlabTone): void => { slabs.push(onWall(f, x, depth, y0, top - y0, { tone })); };
  const patch = (f: Wall, x: Span, y0: number, top: number, tone: SlabTone, d = 0.02): void => { slabs.push(quad(f, x, d, y0, top - y0, tone)); };
  /** Double hung window centred at x with its sill at y: frame plate, glass, meeting rail, sill. lights splits the upper sash. */
  const sash = (f: Wall, x: number, y: number, width: number, height: number, look: Sash = {}): void => {
    const { trim = "bakerWhite", glass = "commonsPane", behind = "stvGlass", lights = 0, frame = 0.1, sill = trim, single } = look, a = x - width / 2, b = x + width / 2, r = 0.03;
    proud(f, [a - frame, b + frame], [0, 0.05], y - frame / 2, y + height + frame, trim);
    slabs.push(quad(f, [a, b], 0.065, y, height, behind), pane(f, [a, b], 0.08, y, height, glass, 0.7, 0.4));
    if (!single) patch(f, [a, b], y + height / 2 - r, y + height / 2 + r, trim, 0.1);
    for (let i = 1; i < lights; i++) { const at = a + width * i / lights; patch(f, [at - 0.015, at + 0.015], single ? y : y + height / 2, y + height, trim, 0.095); }
    if (lights > 2) { const at = y + height * (single ? 0.5 : 0.75); patch(f, [a, b], at - 0.015, at + 0.015, trim, 0.095); }
    if (sill) proud(f, [a - frame - 0.05, b + frame + 0.05], [0, 0.13], y - frame / 2 - 0.12, y - frame / 2, sill);
  };
  /** Flat arch, a half ellipse drawn in upright strips: half its width, rise its height over y. */
  const arch = (f: Wall, x: number, half: number, y: number, rise: number, tone: SlabTone, d: number): void => {
    for (let i = 0; i < 12; i++) { const a = -1 + i / 6, m = a + 1 / 12; patch(f, [x + a * half, x + (a + 1 / 6) * half], y, y + rise * Math.sqrt(1 - m * m), tone, d); }
  };
  const pipe = (path: Point[], tone: SlabTone, radius = 0.05): void => { for (let i = 1; i < path.length; i++) tubes.push({ from: path[i - 1]!, to: path[i]!, radius, tone }); };
  const kerb = (path: Plan, tone: SlabTone, h = 0.14, thick = 0.18): void => { slabs.push(...run(path, thick, { onGround: true, h, tone }, 3)); };
  /** Posts and rails of a chain-link fence. The mesh itself would only speckle. */
  const chain = (path: Plan, h = 1.2, tone: SlabTone = "zerfossUnit"): void => {
    for (const rise of [h - 0.05, 0.12]) slabs.push(...run(path, 0.05, { onGround: true, h: 0.05, rise, tone }, 2.6));
    path.slice(1).forEach(([u1, w1], i) => {
      const [u0, w0] = path[i]!, n = Math.max(1, Math.round(Math.hypot(u1 - u0, w1 - w0) / 2.6));
      for (let k = i ? 1 : 0; k <= n; k++) ground(u0 + (u1 - u0) * k / n, w0 + (w1 - w0) * k / n, 0.07, 0.07, h, tone);
    });
  };
  /** Condenser with its fan, y the ground height there. */
  const condenser = (u: number, w: number, y: number): void => {
    part([u - 0.4, u + 0.4], [w - 0.4, w + 0.4], y - 0.2, y + 0.8, "zerfossUnit"); tubes.push({ from: [u, w, y + 0.8], to: [u, w, y + 0.85], radius: 0.31, tone: "medSilver", mouth: "catDark" });
  };
  /** Wheeled steel bin on the terrain, h metres tall. */
  const dumpster = (u: number, w: number, turn: number, body: SlabTone, lid: SlabTone): void => { ground(u, w, 1.5, 1.9, 1.25, body, undefined, turn); ground(u, w, 1.55, 1.95, 0.09, lid, 1.25, turn); };
  const parts = (): Pick<Massing, "slabs" | "tubes" | "beams"> => ({ slabs, tubes, beams });
  return { slabs, tubes, beams, part, ground, proud, patch, arch, sash, pipe, kerb, chain, condenser, dumpster, parts };
}
