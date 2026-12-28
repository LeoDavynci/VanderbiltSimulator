import { describe, expect, it } from "vitest";
import { inPlayZone } from "../../shared/playZone";

describe("inPlayZone", () => {
  it("contains Kirkland Hall and the spawn", () => {
    expect(inPlayZone(0, 0)).toBe(true);
    expect(inPlayZone(0, -30)).toBe(true);
  });
  it("excludes far away points", () => {
    expect(inPlayZone(2000, 0)).toBe(false);
    expect(inPlayZone(0, -2000)).toBe(false);
    expect(inPlayZone(-1500, 190)).toBe(false);
  });});
