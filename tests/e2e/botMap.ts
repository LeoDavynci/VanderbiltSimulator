// Writes server/src/campus.bin: what is solid at body height all over campus, and the sidewalks between, for the relay's fake players
// (src/npc/flatMap.ts). Taken from the running game so it matches what players bump into. Run it again after changing buildings, trees or paths:
//   npm run build:botmap
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { AbstractMesh } from "@babylonjs/core";
import { CONFIG } from "../../src/core/config";
import { CELL, FlatMap, packChunks, walkable, writeFlatMap } from "../../src/npc/flatMap";
import type { Colliders } from "../../src/props/colliders";
import { buildGraph, type Pt } from "../../src/props/sidewalkGraph";
import { openGame } from "./openGame";

const LOW = 0.5, HIGH = 1.7; // meters off the ground that a body takes up: lower is stepped over, higher walked under
const json = <T,>(name: string): T => JSON.parse(readFileSync(new URL(`../../public/world/${name}.json`, import.meta.url), "utf8")) as T;

const { page, close } = await openGame();
let squares: [number, number][];
try {
  await page.waitForTimeout(3000);
  squares = await page.evaluate(({ LOW, HIGH, CELL }) => {
    const w = window as unknown as { game: { scene: { meshes: AbstractMesh[] } }; crowd: { floorAt(x: number, z: number): number }; walker: { colliders: Colliders } };
    const floors = new Map<number, number>(), found = new Set<number>(), key = (i: number, j: number): number => (i + 8192) * 16384 + j + 8192;
    const floor = (i: number, j: number): number => {
      let y = floors.get(key(i, j));
      if (y === undefined) floors.set(key(i, j), (y = w.crowd.floorAt((i + 0.5) * CELL, (j + 0.5) * CELL)));
      return y;
    };
    for (const m of w.game.scene.meshes) {
      if (!m.checkCollisions || m.name === "ground" || m.name.endsWith("_terrain")) continue;
      const pos = m.getVerticesData("position"), idx = m.getIndices();
      if (!pos || !idx) continue;
      const t = m.computeWorldMatrix(true).m, at = (v: number): number[] => [0, 1, 2].map((c) => pos[v * 3]! * t[c]! + pos[v * 3 + 1]! * t[4 + c]! + pos[v * 3 + 2]! * t[8 + c]! + t[12 + c]!);
      for (let f = 0; f < idx.length; f += 3) {
        const [a, b, c] = [at(idx[f]!), at(idx[f + 1]!), at(idx[f + 2]!)] as [number[], number[], number[]];
        const u = b.map((v, k) => v - a[k]!), v = c.map((q, k) => q - a[k]!);
        const n = Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...u.map((q, k) => q - v[k]!))) / (CELL / 2)) || 1;
        for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) {
          const [x, y, z] = [0, 1, 2].map((k) => a[k]! + (u[k]! * p + v[k]! * q) / n) as [number, number, number], i = Math.floor(x / CELL), j = Math.floor(z / CELL);
          if (found.has(key(i, j))) continue;
          const up = y - floor(i, j);
          if (up > LOW && up < HIGH) found.add(key(i, j));
        }
      }
    }
    // Trees, lamps, benches and rails are circles, not meshes.
    for (const c of [...(w.walker.colliders as unknown as { cells: Map<number, { x: number; z: number; r: number; h: number }[]> }).cells.values()].flat()) {
      if (c.h < LOW) continue;
      found.add(key(Math.floor(c.x / CELL), Math.floor(c.z / CELL)));
      const n = Math.ceil(c.r / CELL);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const ci = Math.floor(c.x / CELL) + i, cj = Math.floor(c.z / CELL) + j;
        if (Math.hypot((ci + 0.5) * CELL - c.x, (cj + 0.5) * CELL - c.z) < c.r) found.add(key(ci, cj));
      }
    }
    return [...found].map((k): [number, number] => [Math.floor(k / 16384) - 8192, (k % 16384) - 8192]);
  }, { LOW, HIGH, CELL });
} finally { await close(); }

// Inside a building is solid all the way through, so nobody starts there.
const solid = [...squares];
for (const { footprint } of json<{ footprint: Pt[] }[]>("buildings")) {
  const zs = footprint.map(([, z]) => z);
  for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.max(...zs) / CELL; j++) {
    const z = (j + 0.5) * CELL, cuts: number[] = [];
    footprint.forEach(([ax, az], k) => { const [bx, bz] = footprint[(k + 1) % footprint.length]!; if (az > z !== bz > z) cuts.push(ax + ((z - az) * (bx - ax)) / (bz - az)); });
    cuts.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.ceil(cuts[k]! / CELL - 0.5); (i + 0.5) * CELL <= cuts[k + 1]!; i++) solid.push([i, j]);
  }
}
const chunks = packChunks(solid);
const all = buildGraph(json<{ kind: string; area?: boolean; points: Pt[] }[]>("paths").filter((p) => p.kind === "sidewalk" && !p.area && p.points.length > 1), CONFIG.schedule.bridge);
const walks = walkable(new FlatMap(all, chunks)), out = new Uint8Array(writeFlatMap(walks, chunks));
writeFileSync(new URL("../../server/src/campus.bin", import.meta.url), out);
const links = (g: typeof all): number => g.adj.reduce((n, l) => n + l.length, 0) / 2;
console.log(`campus.bin: ${squares.length} solid squares from the game, ${chunks.size} chunks, ${walks.xs.length} of ${all.xs.length} corners and ${links(walks)} of ${links(all)} links kept, ${Math.round(out.length / 1024)} KB (${Math.round(gzipSync(out).length / 1024)} KB gzipped)`);
