import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomLook } from "../../src/player/character";
import { composePerson, setRealPeople, tuck } from "../../src/player/realBody";
import { BODY_JOINTS, packPeople, parsePeople, type PeopleData } from "../../src/player/realBodyData";
import { lodMesh, lodWear } from "../../src/player/realLod";
import { mulberry32 } from "../../src/props/ambientMath";
import { posed } from "../../src/systems/realCrowd";

const buffer = (b: Uint8Array): ArrayBuffer => b.slice().buffer as ArrayBuffer;
let data: PeopleData;
beforeAll(() => { data = parsePeople(buffer(gunzipSync(readFileSync("public/assets/people/people.bin")))); setRealPeople(data); });
afterAll(() => setRealPeople(null));

describe("realistic people", () => {
  it("survives packing and parsing", () => {
    const again = parsePeople(buffer(packPeople(data)));
    expect(again.male.joints).toEqual(data.male.joints);
    expect(again.female.pieces["tee"]!.a["pos"]).toEqual(data.female.pieces["tee"]!.a["pos"]);
  });
  it("has points in every piece", () => {
    for (const set of [data.male, data.female]) for (const [name, p] of Object.entries(set.pieces)) expect(p.a["pos"]!.some((v) => v !== 0), name).toBe(true);
  });
  it("dresses any look, at every level, without broken numbers", () => {
    const rng = mulberry32(5), keys = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const look = randomLook(rng), m = composePerson(look), count = m.positions.length / 3;
      expect(m.positions.every(Number.isFinite) && m.normals.every(Number.isFinite)).toBe(true);
      expect(m.indices.every((v) => v < count) && m.joints.every((j) => j < BODY_JOINTS.length)).toBe(true);
      for (const level of [1, 2] as const) for (const w of lodWear(look, level)) keys.add(`${w.key}/${level}`);
    }
    for (const k of keys) { const m = lodMesh(k.slice(0, -2), Number(k.slice(-1)) as 1 | 2); expect(m.indices.length, k).toBeGreaterThan(0); expect(m.positions.every(Number.isFinite), k).toBe(true); }
  });
  it("leaves a body as it is when no joint has moved", () => {
    const m = lodMesh("m|body|average|core", 2), still = new Float32Array(BODY_JOINTS.length * 16).map((_, i) => (i % 16 % 5 === 0 ? 1 : 0)), same = posed(m, still);
    m.positions.forEach((v, i) => expect(same.positions[i]).toBeCloseTo(v, 3));
  });
  it("tucks hair under a hat and leaves what the hat does not cover", () => {
    const shell = new Int16Array(20 * 32).fill(1000), out = Float32Array.from([0, 0.2, 0]);
    tuck(out, shell, [0, 0, 0]);
    expect(out[1]).toBeCloseTo(0.096, 4);
    const free = Float32Array.from([0, 0.2, 0]);
    tuck(free, new Int16Array(20 * 32), [0, 0, 0]);
    expect(free[1]).toBeCloseTo(0.2, 5);
  });
});
