// Where the walking crowd's idea of walls and floors differs from the real collision meshes: people standing in a wall, sunk in a patio or floating.
// tsx tests/e2e/crowdFit.ts [outDir]. Prints one line per place; with outDir it also saves the points as JSON.
import { writeFileSync } from "node:fs";
import { openGame } from "./openGame";

const PLACES: [string, number, number][] = [["Rand", -40, -235], ["Kirkland", 0, -45], ["Buttrick", 45, -240], ["Sarratt", -110, -200], ["Featheringill", -60, -350], ["Student Life", -255, -400], ["Library", 190, -260], ["Commons", 480, -700], ["Zeppos", -390, -170], ["Kissam", 60, 110], ["Rec Center", -600, -860], ["Greek Row", -330, -300]];
const only = process.env.PLACE, out = process.argv[2];
const t0 = Date.now(), log = (...a: unknown[]): void => console.log(((Date.now() - t0) / 1000).toFixed(0) + "s", ...a);
const g = await openGame(undefined, { port: Number(process.env.FIT_PORT ?? 5199), width: 960, height: 540, args: [] });
log("player loaded");
try {
  const all: unknown[] = [];
  for (const [name, x, z] of PLACES) {
    if (only && !only.split(",").some((q) => name.includes(q))) continue;
    const r = await g.page.evaluate(async ({ x, z, live }) => {
      const load = (p: string): Promise<any> => import(/* @vite-ignore */ p);
      const [{ trianglesIn }, { SolidTris }] = await Promise.all([load("/src/player/solidTris.ts"), load("/src/player/freeSpot.ts")]);
      const w = window as any, scene = w.game.scene, crowd = w.crowd;
      w.time.hour = 11.85;
      w.walker.placeAt(x, w.heightAt(x, z), z, 0);
      const sleep = (ms: number): Promise<void> => new Promise((f) => setTimeout(f, ms));
      await sleep(2500);
      const from = performance.now(); 
      while ((!w.footing.pending && performance.now() - from < 1500 || w.footing.pending) && performance.now() - from < 20000) await sleep(200); // until the walls around here are in
      const waited = performance.now() - from;
      await sleep(2000);
      const Vec = w.walker.body.position.constructor, R = 45, p = w.walker.body.position;
      const meshes = scene.meshes.filter((m: any) => m.metadata?.collidableChunk || m.checkCollisions).filter((m: any) => m !== w.walker.body);
      const t1 = performance.now(), tris = trianglesIn(meshes, new Vec(p.x - R, p.y - 25, p.z - R), new Vec(p.x + R, p.y + 25, p.z + R)), triMs = performance.now() - t1;
      const s = new SolidTris(tris), body = { r: 0.22, h: 0.6, mid: 1.15 }; // chest and hips, over any step
      const check = (px: number, py: number, pz: number): { wall: number; sunk: number; float: number } => {
        const up = s.column(px, pz).filter((c: any) => c.up > 0.6), over = up.filter((c: any) => c.y > py + 0.06 && c.y < py + 1.6).pop(), under = up.filter((c: any) => c.y <= py + 0.06).pop();
        return { wall: Math.max(0, s.depth({ x: px, y: py, z: pz }, body)), sunk: over ? over.y - py : 0, float: under ? py - under.y : 0 };
      };
      const sum = { n: 0, wall: 0, sunk: 0, float: 0 }, bad: any[] = [];
      const note = (into: typeof sum, px: number, py: number, pz: number, who: string): void => {
        const c = check(px, py, pz); into.n++;
        const kind = c.wall > 0.25 ? "wall" : c.sunk > 0.12 ? "sunk" : c.float > 0.2 ? "float" : "";
        if (c.wall > 0.25) into.wall++;
        if (c.sunk > 0.12) into.sunk++;
        if (c.float > 0.2) into.float++;
        if (kind) bad.push({ who, kind, x: +px.toFixed(2), y: +py.toFixed(2), z: +pz.toFixed(2), wall: +c.wall.toFixed(2), sunk: +c.sunk.toFixed(2), float: +c.float.toFixed(2) });
      };
      const people = { ...sum }, ground = { ...sum };
      for (let k = 0; k < live; k++) {
        for (let i = 0; i < crowd.st.length; i++) { const q = crowd.st[i]; if (!q.live || q.ko >= 0 || q.fade < 1 || crowd.seats[q.act?.seat ?? -1]?.own) continue; // a patio chair is meant to be above their feet
          const px = q.x + q.offX, pz = q.z + q.offZ; if (Math.hypot(px - p.x, pz - p.z) < R - 2) note(people, px, crowd.floorAt(px, pz), pz, `${i} ${q.act?.kind ?? (q.dest ? "walk" : "?")}`); }
        await sleep(1000);
      }
      for (let a = -R + 1; a < R; a += 0.75) for (let b = -R + 1; b < R; b += 0.75) { const px = p.x + a, pz = p.z + b, y = crowd.floorAt(px, pz); if (crowd.walkable(px, pz, y)) note(ground, px, y, pz, "ground"); }
      let edge = 0, edgeBad = 0; // do the sidewalks themselves run through anything?
      const net = crowd.graph;
      for (let n = 0; n < net.xs.length; n++) for (const m of net.links?.[n] ?? net.adj?.[n] ?? []) { const q = typeof m === "number" ? m : m.to ?? m[0]; if (!(q > n)) continue; const len = Math.hypot(net.xs[q] - net.xs[n], net.zs[q] - net.zs[n]); for (let d = 0; d < len; d += 0.5) { const px = net.xs[n] + ((net.xs[q] - net.xs[n]) * d) / len, pz = net.zs[n] + ((net.zs[q] - net.zs[n]) * d) / len; if (Math.hypot(px - p.x, pz - p.z) > R - 2) continue; edge++; if (check(px, crowd.floorAt(px, pz), pz).wall > 0.25) edgeBad++; } }
      const doors = crowd.doorList.filter((d: any) => Math.hypot(d.x - p.x, d.z - p.z) < R), shut = doors.filter((d: any) => !crowd.walkable(d.x, d.z, crowd.floorAt(d.x, d.z))).length;
      const ask = performance.now(); for (let k = 0; k < 20000; k++) { const px = p.x + ((k * 37) % 800) / 10 - 40, pz = p.z + ((k * 91) % 800) / 10 - 40; crowd.walkable(px, pz, crowd.floorAt(px, pz)); }
      const askUs = (performance.now() - ask) / 20, step = (): number => { const a = performance.now(); for (let k = 0; k < 240; k++) crowd.update(1 / 60); return (performance.now() - a) / 240; };
      const cost = [0, 0], foot = crowd.footing; // the same people with and without it, taken in turn
      for (let k = 0; k < 4; k++) { crowd.footing = foot; cost[0]! += step() / 4; crowd.footing = null; cost[1]! += step() / 4; }
      crowd.footing = foot;
      return { cost, edge, edgeBad, doors: doors.length, shut, askUs, waited, live: crowd.stats.live, people, ground, bad, triMs, tris: tris.length / 9 };
    }, { x, z, live: 6 });
    const f = (s: { n: number; wall: number; sunk: number; float: number }): string => `n=${s.n} wall=${s.wall} sunk=${s.sunk} float=${s.float}`;
    log(name.padEnd(14), "people", f(r.people), "| ground", f(r.ground), `| sidewalks ${r.edgeBad}/${r.edge} doors shut ${r.shut}/${r.doors} | ask ${r.askUs.toFixed(2)} us, crowd ${r.cost[0]!.toFixed(2)} ms (${r.cost[1]!.toFixed(2)} without), filled in ${(r.waited / 1000).toFixed(1)} s, ${r.live} live`);
    all.push({ name, ...r });
  }
  if (out) writeFileSync(`${out}/crowdFit${process.env.TAG ?? ""}.json`, JSON.stringify(all));
  if (g.errors.length) log("page errors", g.errors.slice(0, 5));
} finally { await g.close(); }
