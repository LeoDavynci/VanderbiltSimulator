import { passageGrade } from "../../shared/buildingPassage";
import { chunkOf } from "../../shared/coords";
import { gridPoint } from "../../shared/grid";
import { CHUNK_SIZE } from "../../shared/world";
import { CONFIG } from "../core/config";
import { buildingBase, type HeightAt } from "./buildingBase";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import type { Pt } from "./buildingGeometry";
import { stairBase } from "./buildingMassing";
import { pointInRing } from "./buildingParts";
import { stairProfile } from "./buildingParts2";
import { pavementLift, raisedGround } from "./buildingPaving";
import { pathRampHeight } from "./pathRamp";
import type { BuildingJson, SpecJson } from "./buildings";

const S = CONFIG.landmarkParts2.stair;
const EDGE = 1e-6; // slack on the bounding boxes, more than EPS
const EPS = 1e-8; // shared edges can land just outside a fitted rectangle after rotation

/** Finished exterior floors indexed independently of which building meshes are streamed in. */
export function buildingWalkSurfaces(data: readonly BuildingJson[], specs: ReadonlyMap<string, SpecJson>, heightAt: HeightAt): HeightAt {
  const key = (cx: number, cz: number): number => cx * 4096 + cz;
  const chunks = new Map<number, { x0: number; x1: number; z0: number; z1: number; height: HeightAt }[]>();
  function add(ring: readonly Pt[], height: HeightAt): void {
    const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const surface = { x0: x0 - EDGE, x1: x1 + EDGE, z0: z0 - EDGE, z1: z1 + EDGE, height };
    const lo = chunkOf({ x: x0, z: z0 }), hi = chunkOf({ x: x1, z: z1 });
    for (let cx = lo.cx; cx <= hi.cx; cx++) for (let cz = lo.cz; cz <= hi.cz; cz++) {
      const k = key(cx, cz);
      if (!chunks.has(k)) chunks.set(k, []);
      chunks.get(k)!.push(surface);
    }
  }

  function rect(grid: number, u: Pt, w: Pt, height: HeightAt, center: Pt = [0, 0]): void {
    const [ux, uz] = gridPoint(grid, 1, 0);
    const bounds: Pt[] = [[u[0], w[0]], [u[0], w[1]], [u[1], w[1]], [u[1], w[0]]];
    const corners = bounds
      .map(([a, b]): Pt => [a * ux + b * uz + center[0], a * uz - b * ux + center[1]]);
    add(corners, (x, z) => {
      const dx = x - center[0], dz = z - center[1];
      const a = dx * ux + dz * uz, b = dx * uz - dz * ux;
      return a >= u[0] - EPS && a <= u[1] + EPS && b >= w[0] - EPS && b <= w[1] + EPS ? height(a, b) : -Infinity;
    });
  }

  for (const b of data) {
    const mass = specs.get(b.id)?.massing;
    if (!mass) continue;
    const { grid } = mass;
    const { baseY } = buildingBase(b.footprint, heightAt);
    for (const slab of mass.slabs ?? []) {
      if (!slab.facadeGrade || slab.y0 === undefined) continue;
      const y = baseY + slab.y0 + slab.h;
      if (slab.turn) {
        const u = (slab.u[1] - slab.u[0]) / 2, w = (slab.w[1] - slab.w[0]) / 2;
        const center = gridPoint(grid, slab.u[0] + u, slab.w[0] + w);
        rect(grid + slab.turn, [-u, u], [-w, w], () => y, center);
      } else {
        rect(grid, slab.u, slab.w, () => y);
      }
    }
    for (const floor of mass.pavements ?? []) {
      const elevation = floor.y, lift = pavementLift(floor), ground = raisedGround(grid, floor, baseY, heightAt);
      const ring = floor.points.map(([u, w]) => gridPoint(grid, u, w));
      add(ring, (x, z) => {
        if (!pointInRing(x, z, ring)) return -Infinity;
        return lift + (elevation === undefined ? terrainSurfaceAt(ground, x, z) : baseY + elevation);
      });
    }
    for (const ramp of mass.ramps ?? []) {
      if (ramp.canopyThickness !== undefined) continue;
      const alongW = ramp.axis === "w", [start, end] = alongW ? ramp.w : ramp.u;
      const grade = (ramp.y[1] - ramp.y[0]) / (end - start);
      if (ramp.turn) {
        const cu = (ramp.u[0] + ramp.u[1]) / 2, cw = (ramp.w[0] + ramp.w[1]) / 2;
        rect(grid + ramp.turn, [ramp.u[0] - cu, ramp.u[1] - cu], [ramp.w[0] - cw, ramp.w[1] - cw],
          (u, w) => baseY + ramp.y[0] + ((alongW ? w + cw : u + cu) - start) * grade, gridPoint(grid, cu, cw));
      } else rect(grid, ramp.u, ramp.w, (u, w) => baseY + ramp.y[0] + ((alongW ? w : u) - start) * grade);
    }
    for (const ramp of mass.pathRamps ?? []) {
      const height = pathRampHeight(grid, ramp), ribbon = ramp.points.map(([u, w]) => gridPoint(grid, u, w));
      const pad = ramp.width; // the ring only picks chunks; the height test does the exact reach
      const xs = ribbon.map(([x]) => x), zs = ribbon.map(([, z]) => z);
      const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
      add([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], (x, z) => baseY + height(x, z));
    }
    for (const vault of mass.passages ?? []) {
      if (vault.foundation) rect(grid + (vault.bearingOffset ?? 0), vault.u, vault.w, (u) => baseY + passageGrade(vault, u));
    }
    for (const stair of [...(mass.stair ? [mass.stair] : []), ...(mass.stairs ?? [])]) {
      const foot = stairBase(grid, stair, baseY, heightAt);
      const { n, rise, top } = stairProfile(stair.rise ?? CONFIG.landmarkParts.plinthH, stair.y0 !== undefined, stair.risers);
      const tread = stair.tread ?? S.tread;
      const landing = stair.landing ?? S.landing;
      const reach = landing + (n - 1) * tread;
      const half = Math.min(S.maxWidth, Math.max(stair.minW ?? S.minWidth, stair.width)) / 2;
      // A turned flight is laid out in its own frame centred on (u, w).
      const turned = stair.turn !== undefined, center = turned ? gridPoint(grid, stair.u, stair.w) : undefined;
      const alongW = stair.axis === "w", start = turned ? 0 : alongW ? stair.w : stair.u;
      const across = turned ? 0 : alongW ? stair.u : stair.w, sign = stair.flip ? -1 : 1;
      const run: Pt = stair.flip ? [start - reach, start] : [start, start + reach];
      const width: Pt = [across - half, across + half];
      rect(grid + (stair.turn ?? 0), alongW ? width : run, alongW ? run : width, (u, w) => {
        const distance = ((alongW ? w : u) - start) * sign;
        const step = Math.min(n - 1, Math.max(0, 1 + Math.floor((distance - landing) / tread)));
        return foot + top - step * rise;
      }, center);
    }
  }

  return (x, z) => {
    const near = chunks.get(key(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)));
    let highest = -Infinity;
    if (near) for (let i = 0; i < near.length; i++) {
      const s = near[i]!;
      if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) highest = Math.max(highest, s.height(x, z));
    }
    return highest;
  };
}
