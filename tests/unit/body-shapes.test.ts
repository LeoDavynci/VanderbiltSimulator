import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { box, loft, lookPieces, PIECE_KEYS, pieceGeo, SIDED, type Geo } from "../../src/player/bodyShapes";
import { defaultLook, LOOK_FIELDS, randomLook, SKIN_TONES, type Look } from "../../src/player/character";
import { mulberry32 } from "../../src/props/ambientMath";
import { lodGeo, lodPieces } from "../../src/player/bodyLod";
import { levelAt, PeopleRenderer } from "../../src/systems/peopleRenderer";

/** Babylon is left handed: with e1 = b - a and e2 = c - a, the plain cross product e1 x e2 points into a front face. */
function inwardShare(g: Geo, center: (p: number[]) => number[]): number {
  let inward = 0;
  for (let t = 0; t < g.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => g.positions[g.indices[t + k]! * 3 + j]!)) as [number[], number[], number[]];
    const e1 = b.map((v, j) => v - a[j]!), e2 = c.map((v, j) => v - a[j]!);
    const n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const mid = [0, 1, 2].map((j) => (a[j]! + b[j]! + c[j]!) / 3), o = center(mid), out = mid.map((v, j) => v - o[j]!);
    if (n[0]! * out[0]! + n[1]! * out[1]! + n[2]! * out[2]! < 0) inward++;
  }
  return inward / (g.indices.length / 3);
}
const tris = (g: Geo) => g.indices.length / 3;
const perPerson = (l: Look) => lookPieces(l).reduce((n, p) => n + tris(pieceGeo(p.key)) * (SIDED.has(p.bone) && p.side === undefined ? 2 : 1), 0);

describe("body shapes", () => {
  it("lofts and boxes face outward", () => {
    expect(inwardShare(loft([{ y: 0, rx: 1, rz: 0.5 }, { y: 1, rx: 0.8, rz: 0.6 }, { y: 2, rx: 0.3, rz: 0.3 }], 8), () => [0, 1, 0])).toBe(1);
    expect(inwardShare(box(0.3, 0.2, 0.1, 1, 2, 3), () => [1, 2, 3])).toBe(1);
  });
  it("hair caps face outward from the head", () => {
    // inwardShare counts faces seen from outside; only the lip folding under the edge faces down and misses above the center
    for (const k of ["buzz", "short", "curly", "fade", "sidepart", "afro"]) expect(inwardShare(pieceGeo(`head.hair.${k}`), () => [0, 0.19, -0.01]), k).toBeGreaterThan(0.7);
  });
  it("every piece builds", () => { for (const k of PIECE_KEYS) expect(tris(pieceGeo(k))).toBeGreaterThan(0); });
  it("keeps every person under 2600 triangles, accessories and all", () => {
    const rng = mulberry32(9);
    let most = 0;
    for (let i = 0; i < 400; i++) most = Math.max(most, perPerson(randomLook(rng)));
    expect(most).toBeLessThan(2600);
  });
  it("feet stand on the ground at the ankle height of the rider fit", () => {
    const p = pieceGeo("foot.sole").positions;
    let low = Infinity;
    for (let i = 1; i < p.length; i += 3) low = Math.min(low, p[i]!);
    expect(low).toBeCloseTo(-CONFIG.riderBody.ankle, 2);
  });
});

describe("crowd looks and draw calls", () => {
  const rng = mulberry32(CONFIG.crowd.seed), deck = new Map<string, number[]>();
  const looks = Array.from({ length: CONFIG.crowd.count }, () => randomLook(rng, deck));
  it("shows every option of every field", () => {
    for (const f of LOOK_FIELDS) {
      if (f.colors && f.key !== "bottomColor" && f.key !== "shoeColor" && f.key !== "bagColor" && f.key !== "cloth") continue; // skin and hair lean on heritage
      expect(new Set(looks.map((l) => l[f.key])).size, f.key).toBe(f.options.length);
    }
    expect(new Set(looks.map((l) => l.female)).size).toBe(2);
    expect(new Set(looks.map((l) => l.skin)).size).toBeGreaterThan(6);
  });
});

describe("crowd levels", () => {
  const rng = mulberry32(CONFIG.crowd.seed), deck = new Map<string, number[]>();
  const looks = Array.from({ length: CONFIG.crowd.count }, () => randomLook(rng, deck));
  const size = (l: Look, level: 1 | 2) => lodPieces(l, level).filter((p) => p.slot !== "umbrella" && p.slot !== "phone")
    .reduce((n, p) => n + tris(lodGeo(p.key)) * (SIDED.has(p.bone) && p.side === undefined ? 2 : 1), 0);
  it("stay inside their triangle and draw call ceilings", () => {
    const all = [...looks, ...Array.from({ length: 2000 }, () => randomLook(rng))];
    for (const [level, cap, hosts] of [[1, 1050, 32], [2, 350, 10]] as const) {
      expect(Math.max(...all.map((l) => size(l, level))), `level ${level}`).toBeLessThanOrEqual(cap);
      const keys = new Set(all.flatMap((l) => lodPieces(l, level).map((p) => p.key)));
      expect(keys.size, `level ${level} hosts`).toBeLessThanOrEqual(hosts);
    }
  });
  for (const count of [0, 1, 50, 280]) {
    it(`packs exactly the ${count} people who are live, each shape in its own color`, () => {
      const scene = new Scene(new NullEngine()), rig = new Avatar(scene, defaultLook(), false), people = new PeopleRenderer(scene, looks, () => true);
      const nothing = { phone: false, umbrella: false };
      for (let i = 0; i < count; i++) people.write(i, 1, rig, nothing);
      people.flush();
      const drawn = () => people.parts.reduce((n, p) => n + p.mesh.thinInstanceCount, 0);
      const worn = (i: number) => lodPieces(looks[i]!, 1).filter((p) => p.slot !== "umbrella" && p.slot !== "phone")
        .reduce((n, p) => n + (SIDED.has(p.bone) && p.side === undefined ? 2 : 1), 0);
      expect(drawn()).toBe(Array.from({ length: count }, (_, i) => worn(i)).reduce((a, b) => a + b, 0));
      for (const p of people.parts) expect(p.mesh.isVisible).toBe(p.count > 0);
      if (count === 0) return;
      const head = people.parts.find((p) => p.mesh.name === "crowd_lod.head")!; // one head each, packed in slot order
      for (let i = 0; i < count; i++) expect(head.colors[i * 4]).toBeCloseTo(SKIN_TONES[looks[i]!.skin]![0], 6);
      people.write(0, 1, rig, { phone: false, umbrella: true });
      people.flush();
      expect(drawn()).toBe(Array.from({ length: count }, (_, i) => worn(i)).reduce((a, b) => a + b, 0) + 1); // the umbrella came out
      for (let i = 0; i < count; i++) people.hide(i); // recycled: nothing left behind, not even at the origin
      people.flush();
      expect(drawn()).toBe(0);
      expect(people.parts.every((p) => !p.mesh.isVisible)).toBe(true);
    });
  }
  it("switches level with slack on both sides", () => {
    const { near, band } = CONFIG.crowd.lod;
    expect(levelAt(near + 1, 1)).toBe(1);
    expect(levelAt(near + band + 1, 1)).toBe(2);
    expect(levelAt(near - 1, 2)).toBe(2);
    expect(levelAt(near - band - 1, 2)).toBe(1);
  });
});
