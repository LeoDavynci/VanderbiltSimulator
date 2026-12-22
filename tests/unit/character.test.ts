import { describe, expect, it } from "vitest";
import { lookPieces } from "../../src/player/bodyShapes";
import { CLOTH_COLORS, defaultLook, FACE_FIELDS, faceVariety, HAIR_COLORS, HAIR_STYLES, LOOK_FIELDS, LOOK_TOGGLES, normalizeLook, randomLook, type Look } from "../../src/player/character";
import { mulberry32 } from "../../src/props/ambientMath";

describe("normalizeLook", () => {
  it("fills missing fields with defaults", () => { expect(normalizeLook(undefined)).toEqual(defaultLook()); });
  it("rejects out of range and non integer palette indexes", () => {
    const l = normalizeLook({ hair: 99, cloth: -1 });
    expect(l.hair).toBe(defaultLook().hair);
    expect(l.cloth).toBe(defaultLook().cloth);
    expect(normalizeLook({ hair: 1.5 }).hair).toBe(defaultLook().hair);
  });
  it("keeps valid choices", () => {
    expect(normalizeLook({ female: true, hair: HAIR_COLORS.length - 1, cloth: CLOTH_COLORS.length - 1 }))
      .toMatchObject({ female: true, hair: HAIR_COLORS.length - 1, cloth: CLOTH_COLORS.length - 1 });
    const all = randomLook(mulberry32(3));
    expect(normalizeLook(all)).toEqual(all);
  });
  it("loads an old four field save with its old look and clamps new fields", () => {
    const old = normalizeLook({ female: true, hair: 2, cloth: 1 });
    expect(HAIR_STYLES[old.hairStyle]!.id).toBe("long");
    expect(HAIR_STYLES[normalizeLook({ female: false }).hairStyle]!.id).toBe("short");
    expect(old.height).toBe(defaultLook().height);
    expect(normalizeLook({ build: 9, skin: -2, bag: Number.NaN }).build).toBe(defaultLook().build);
  });
  it("face detail defaults to the original face, clamps, and leaves the crowd's looks alone", () => {
    expect(normalizeLook({ female: true, hair: 2 })).toMatchObject({ faceShape: 0, brows: 0, eyeColor: 0 });
    expect(normalizeLook({ faceShape: 2, brows: 9, eyeColor: -1 })).toMatchObject({ faceShape: 2, brows: 0, eyeColor: 0 });
    const keys = (l: Partial<Look>) => lookPieces(normalizeLook(l)).map((p) => p.key);
    expect(keys({})).toEqual(expect.arrayContaining(["head.skin", "head.brows"]));
    expect(keys({ faceShape: 1, brows: 2 })).toEqual(expect.arrayContaining(["head.soft.skin", "head.arched.brows"]));
    for (let i = 0; i < 40; i++) expect(randomLook(mulberry32(i))).toMatchObject({ faceShape: 0, brows: 0, eyeColor: 0 });
    for (const f of FACE_FIELDS) expect(LOOK_FIELDS.map((o) => o.key)).not.toContain(f.key);
  });
  it("gives each person the same face detail every time, and a mix between people", () => {
    expect(faceVariety(7)).toEqual(faceVariety(7));
    const many = Array.from({ length: 60 }, (_, i) => faceVariety(i));
    for (const k of ["faceShape", "brows", "eyeColor"] as const) expect(new Set(many.map((f) => f[k])).size).toBeGreaterThan(2);
  });
  it("labels every option", () => {
    for (const f of LOOK_FIELDS) {
      expect(f.options.length).toBeGreaterThan(1);
      for (const o of f.options) expect(o.length).toBeGreaterThan(0);
      if (f.colors) expect(f.colors).toHaveLength(f.options.length);
    }
    expect(LOOK_TOGGLES.map((t) => t.key)).toEqual(["female"]);
  });
});
