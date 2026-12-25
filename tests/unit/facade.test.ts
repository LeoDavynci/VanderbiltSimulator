import { describe, expect, it } from "vitest";
import { facadeId, facadeKey } from "../../src/world/facade";

describe("facadeKey", () => {
  it("maps the spec vocabulary onto drawn textures", () => {
    expect(facadeKey("brick_red", "white_column")).toEqual({ wall: "brick_red", trim: "white", style: "punched" });
    expect(facadeKey("concrete", "glass")).toEqual({ wall: "concrete", trim: "glass", style: "ribbon" });
    expect(facadeKey("brick_red_dark", "limestone")).toEqual({ wall: "brick_red_dark", trim: "stone", style: "punched" });
  });
  it("picks the window style from the family and normalises trim", () => {
    expect(facadeKey("brick_red_dark", "limestone", "F1").style).toBe("gothic");
    expect(facadeKey("brick_rect", "limestone", "F1")).toEqual({ wall: "brick_rect", trim: "white", style: "rect" });
    expect(facadeKey("brick_red", "white_column", "F2")).toEqual({ wall: "brick_red", trim: "stone", style: "arch" });
    expect(facadeKey("brick_red", "brick_red", "F7")).toEqual({ wall: "brick_red", trim: "white", style: "house" });
    expect(facadeKey("concrete", "white_column", "F6").trim).toBe("stone");
    expect(facadeKey("brick_red", "concrete", "F9").style).toBe("punched");
    expect(facadeId(facadeKey("concrete", "glass", "F4"))).toBe("concrete/glass/ribbon");
  });
  it("falls back to red brick with stone trim for unknown values", () => {
    expect(facadeId(facadeKey("weird", "thing"))).toBe("brick_red/stone");
  });
});

import { bayStyles, isUniformBrick, wallPalette } from "../../src/world/facade";
import { isUniformBrickTone } from "../../src/world/facadeKeys";
import { CONFIG } from "../../src/core/config";

describe("bayStyles", () => {
  it("is deterministic and covers every bay cell", () => {
    expect(bayStyles(5)).toEqual(bayStyles(5));
    expect(bayStyles(5)).toHaveLength(4);
  });
  it("lights only some windows across many tiles", () => {
    const lit = Array.from({ length: 200 }, (_, i) => bayStyles(i)).flat().filter((s) => s.lit).length;
    expect(lit).toBeGreaterThan(200 * 4 * 0.4);
    expect(lit).toBeLessThan(200 * 4 * 0.7);
  });
});

describe("uniform campus brick", () => {
  it("unifies red and brown campus brick walls onto Kirkland palette", () => {
    const kirkland = CONFIG.facade.palette.brick_kirkland;
    for (const wall of [
      "brick_alumni_lawn",
      "brick_alumni_lawn_plain",
      "brick_wilson",
      "brick_wilson_windows",
      "brick_rothschild",
      "brick_mayfield",
      "brick_garland_hall",
      "brick_garland_pavilion",
      "brick_warren",
      "brick_ebi",
      "brick_fgh",
      "brick_benson",
      "brick_divinity",
      "brick_nphc_brown",
      "var_house_brick",
    ] as const) {
      expect(isUniformBrick(wall)).toBe(true);
      expect(wallPalette(wall)).toBe(kirkland);
    }
  });

  it("keeps intentional painted, buff, tan, and non-brick walls separate", () => {
    for (const wall of [
      "brick_paint_pink",
      "brick_garage_paint",
      "brick_garage_tan",
      "brick_nphc_buff",
      "brick_ingram_buff",
      "sportsplex_brick",
      "homewood_brick",
      "brick_infinity",
      "concrete",
      "limestone",
      "stone_garland",
    ] as const) {
      expect(isUniformBrick(wall)).toBe(false);
    }
    expect(wallPalette("brick_paint_pink")).toBe(CONFIG.facade.palette.brick_paint_pink);
    expect(wallPalette("brick_garage_paint")).toBe(CONFIG.facade.palette.brick_garage_paint);
  });

  it("matches brick slab/gable tones while leaving paving and stone untouched", () => {
    for (const tone of ["brick", "alumniBrick", "blairBrick", "divinityBrick", "bensonBrick", "garlandRedBrick", "garlandGableBrick"]) {
      expect(isUniformBrickTone(tone)).toBe(true);
    }
    for (const tone of ["terraceBrick", "yardBrick", "redBrick", "limestone", "stone", "slate", undefined]) {
      expect(isUniformBrickTone(tone)).toBe(false);
    }
  });
});
