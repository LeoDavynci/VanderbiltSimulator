import { gridPoint } from "../../shared/grid";
import { toUw } from "../../shared/interiorPlan";
import { describe, expect, it } from "vitest";
import { readyInteriorGrid, readyPlanFrame, registerReady, registeredUw, type ReadyAnchor } from "../../tools/ready/registration";

const fit: ReadyAnchor[] = [
  { px: [0, 0], uw: [100, 200] },
  { px: [20, 0], uw: [106, 208] },
  { px: [0, 20], uw: [92, 206] },
];
const check: ReadyAnchor[] = [{ px: [20, 20], uw: [99, 214] }];

describe("Ready registration", () => {
  it("fits a rotated similarity and reports an independent check in meters", () => {
    const result = registerReady(fit, check);
    expect(result.metersPerPixel).toBeCloseTo(0.5);
    expect(registeredUw(result.transform, [20, 20])[0]).toBeCloseTo(98);
    expect(result.fit.max).toBeCloseTo(0);
    expect(result.heldOut.rms).toBeCloseTo(1);
  });

  it("uses a cardinal frame only if fit and held-out anchors pass its error budget", () => {
    const cardinal: ReadyAnchor[] = [
      { px: [0, 0], uw: [10, 20] },
      { px: [20, 0], uw: [10, 30] },
      { px: [0, 20], uw: [0, 20] },
    ];
    expect(readyPlanFrame(cardinal, [{ px: [20, 20], uw: [0, 30] }], 0.1).frame).toMatchObject({ top: "+u", pxPerM: 2 });
    expect(() => readyPlanFrame(cardinal, [{ px: [20, 20], uw: [0.2, 30] }], 0.1)).toThrow(/Grid-aligned/);
    expect(() => readyPlanFrame(fit, check, 0.2)).toThrow(/Grid-aligned/);
  });

  it("rejects angular drift beyond a tight anchor cluster", () => {
    const transform = { px: [0, 0], uw: [0, 0], a: 0.05, b: 0.0015 } as const;
    const anchor = (px: ReadyAnchor["px"]): ReadyAnchor => ({ px, uw: registeredUw(transform, px) });
    const near = [anchor([0, 0]), anchor([20, 0]), anchor([0, 20])];
    const heldOut = [anchor([20, 20])];
    expect(readyPlanFrame(near, heldOut, 0.25).maxAnchorErrorM).toBeLessThan(0.05);
    expect(() => readyPlanFrame(near, heldOut, 0.25, [[400, 0]])).toThrow(/max wall drift 0.590 m/);
  });

  it("preserves world coordinates on a shared noncardinal interior grid", () => {
    const exteriorGrid = 28;
    const { transform } = registerReady(fit, check);
    const { grid, reproject } = readyInteriorGrid(transform, exteriorGrid);
    expect(grid).not.toBe(exteriorGrid);
    expect(readyInteriorGrid(transform, exteriorGrid, grid).grid).toBe(grid);
    const exactCheck = { px: check[0]!.px, uw: registeredUw(transform, check[0]!.px) };
    const { frame } = readyPlanFrame(fit.map(reproject), [reproject(exactCheck)], 0.01, [[400, 300]]);
    const world = gridPoint(grid, ...toUw(frame, exactCheck.px));
    const expected = gridPoint(exteriorGrid, ...exactCheck.uw);
    expect(world[0]).toBeCloseTo(expected[0]);
    expect(world[1]).toBeCloseTo(expected[1]);
  });

  it("rejects reflected correspondence", () => {
    const reflected = fit.map(({ px, uw }): ReadyAnchor => ({ px, uw: [-uw[0], uw[1]] }));
    expect(() => registerReady(reflected, check)).toThrow(/reflected/);
  });

  it("rejects collinear anchors and points reused for verification", () => {
    expect(() => registerReady([...fit.slice(0, 2), { px: [5, 0], uw: [101, 201] }], check)).toThrow(/collinear/);
    expect(() => registerReady(fit, [fit[0]!])).toThrow(/Duplicate/);
    expect(() => registerReady(fit, [])).toThrow(/held-out/);
  });
});
