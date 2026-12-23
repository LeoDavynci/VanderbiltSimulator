import { describe, expect, it } from "vitest";
import { guestNameFrom } from "../../src/core/guestName";

describe("guest name cookie", () => {
  it("reuses a saved name and replaces a missing or edited one", () => {
    expect(guestNameFrom("a=1; vandy_guest=Commodore0042; b=2", () => 0.5)).toBe("Commodore0042");
    for (const bad of ["", "vandy_guest=Admin", "vandy_guest=Commodore00420", "x_vandy_guest=Commodore0042"])
      expect(guestNameFrom(bad, () => 0.5)).toBe("Commodore5000");
  });
});
