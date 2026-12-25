import { expect, it } from "vitest";
import { broadwayLook } from "../../src/player/broadwayLook";
import { normalizeLook, randomLook } from "../../src/player/character";
import { lodPieces } from "../../src/player/bodyLod";
import { lookPieces } from "../../src/player/bodyShapes";
import { mulberry32 } from "../../src/props/ambientMath";

it("keeps Broadway visitors recognizable and leaves their campus looks alone", () => {
  const rng = mulberry32(42);
  const cuts = new Set<string>();
  let chapters = 0, western = 0;
  for (let i = 0; i < 400; i++) {
    const base = Object.freeze(randomLook(rng)), look = broadwayLook(base, i);
    expect(broadwayLook(base, i)).toEqual(look);
    expect(look).toMatchObject(normalizeLook(look));
    expect(look).toMatchObject({ skin: base.skin, height: base.height, hairStyle: base.hairStyle, bag: 0, headphones: 0, scarf: 0, cup: 0 });
    const keys = [...(look.western ? ["head.western", "head.band"] : []), ...(look.chapter ? ["torso." + look.chapter] : []), ...(look.tallBoots ? ["shin.boot"] : [])];
    for (const pieces of [lookPieces(look), lodPieces(look, 1)]) {
      expect(pieces.map((p) => p.key)).toEqual(expect.arrayContaining(keys));
      if (look.nightOut) {
        cuts.add(look.nightOut);
        expect(pieces.some((p) => p.key === "torso." + look.nightOut)).toBe(true);
        expect(pieces.some((p) => p.bone === "thigh" && p.slot !== "skin")).toBe(true);
      }
      if (look.sleeveless) expect(pieces.some((p) => p.bone === "upperArm" && p.slot === "top")).toBe(false);
    }
    if (look.chapter) chapters++;
    if (look.western) western++;
  }
  expect(cuts).toEqual(new Set(["crop", "mini"]));
  expect(chapters).toBeGreaterThan(20);
  expect(chapters).toBeLessThan(80);
  expect(western).toBeGreaterThan(60);
  expect(western).toBeLessThan(180);
});
