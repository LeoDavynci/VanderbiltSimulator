import { describe, expect, it } from "vitest";
import { CHAFFIN_FITS, openRuns } from "../../shared/chaffinFit";

describe("Chaffin Place", () => {
  it("cuts covered stretches out of a wall line", () => {
    expect(openRuns([0, 10], [])).toEqual([[0, 10]]);
    expect(openRuns([0, 10], [[-1, 3], [5, 6]])).toEqual([[3, 5], [6, 10]]);
    expect(openRuns([0, 10], [[-1, 11]])).toEqual([]);
  });

  // The interior exits line up with these thresholds: [u, w, y].
  const doors: Record<string, [number, number, number]> = {
    "way/544413654": [-812.28, -212.14, 1.31], "way/544413652": [-816.37, -166.34, 1.13], "way/544413651": [-816.91, -171.62, 1.49],
    "way/544413653": [-835.96, -187.93, 1.76], "way/544413650": [-843.63, -183.84, 1.87], "way/544413649": [-846.21, -156.75, 2.94],
  };
  it.each(Object.entries(doors))("keeps the entrance of %s in place and clear of screens and piers", (id, [u, w, y]) => {
    const massing = CHAFFIN_FITS[id]!, door = massing.doors![0]!;
    expect([door.u, door.w, door.y].map((n) => +n.toFixed(2))).toEqual([u, w, y]);
    const axis = door.axis!, along = axis === "u" ? "w" : "u";
    // A 1.3 m wide, 1.7 m tall corridor from 2 m outside the door up to its leaf.
    const run = [door[along] - 0.65, door[along] + 0.65] as const, depth = [door[axis] - 2, door[axis] - 0.2] as const;
    const hits = [...massing.volumes.map((v) => ({ ...v, bottom: v.y0 ?? -5, top: v.eave })), ...massing.slabs!.filter((s) => s.y0 !== undefined).map((s) => ({ ...s, bottom: s.y0!, top: s.y0! + s.h }))]
      .filter((b) => b.top > y + 0.1 && b.bottom < y + 1.8 && b[axis][1] > depth[0] && b[axis][0] < depth[1] && b[along][1] > run[0] && b[along][0] < run[1]);
    expect(hits).toEqual([]);
  });
});
