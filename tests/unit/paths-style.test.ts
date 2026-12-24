import { describe, expect, it } from "vitest";
import { bufferPolyline } from "../../src/world/pathsGeometry";
import { crossSection, dashSegments, densify, findCrossings, roadMarkings, stopMarks, styledStrip, tintAt, zebraMesh } from "../../src/world/pathsStyle";
import { CONFIG } from "../../src/core/config";

const S = CONFIG.pathStyle;
const len = (s: [number, number][]) => Math.hypot(s[s.length - 1]![0] - s[0]![0], s[s.length - 1]![1] - s[0]![1]);

describe("dashSegments", () => {
  it("makes dashes of the right length and gap", () => {
    const d = dashSegments([[0, 0], [0, 30]], 3, 6);
    expect(d.length).toBe(3);
    expect(len(d[0]!)).toBeCloseTo(3);
    expect(d[1]![0]![1] - d[0]![1]![1]).toBeCloseTo(6);
  });
  it("bends around vertices and handles degenerate input", () => {
    expect(dashSegments([[0, 0], [5, 0], [5, 5]], 8, 1)[0]!.length).toBe(3);
    expect(dashSegments([[1, 1], [1, 1]], 3, 6)).toEqual([]);
  });
  it("gap 0 is contiguous", () => {
    const d = dashSegments([[0, 0], [9, 0]], 3, 0);
    expect(d.length).toBe(3);
    expect(d[1]![0]![0]).toBeCloseTo(d[0]![1]![0]);
  });
});

describe("findCrossings", () => {
  const road = { points: [[-20, 0], [20, 0]] as [number, number][], width: 8 };
  it("finds a perpendicular footway crossing", () => {
    const c = findCrossings([[[5, -10], [5, 10]]], [road], S.cross);
    expect(c.length).toBe(1);
    expect(c[0]!.x).toBeCloseTo(5);
    expect(c[0]!.z).toBeCloseTo(0);
    expect(Math.abs(c[0]!.dx)).toBeCloseTo(1);
  });
  it("finds a footway ending on the centerline, ignores parallel ones, narrow roads and none", () => {
    expect(findCrossings([[[3, 6], [3, 0.3]]], [road], S.cross).length).toBe(1);
    expect(findCrossings([[[-10, 0.5], [10, 0.5]]], [road], S.cross).length).toBe(0);
    expect(findCrossings([[[5, -10], [5, 10]]], [{ ...road, width: 3 }], S.cross).length).toBe(0);
    expect(findCrossings([], [road], S.cross)).toEqual([]);
    expect(findCrossings([[[5, -10], [5, 10]]], [], S.cross)).toEqual([]);
  });
  it("dedupes crossings that are close together", () => {
    expect(findCrossings([[[5, -10], [5, 10]], [[6, -10], [6, 10]]], [road], S.cross).length).toBe(1);
  });
});

describe("zebraMesh", () => {
  it("emits one quad per bar, inside the road width", () => {
    const m = zebraMesh({ x: 0, z: 0, dx: 1, dz: 0, width: 8 }, S.zebra, 0.14);
    const bars = Math.floor((8 - 2 * S.zebra.margin) / S.zebra.pitch) + 1;
    expect(m.indices.length).toBe(bars * 6);
    for (let i = 2; i < m.positions.length; i += 3) expect(Math.abs(m.positions[i]!)).toBeLessThanOrEqual(4);
  });
  it("is empty on a too narrow road", () => {
    expect(zebraMesh({ x: 0, z: 0, dx: 1, dz: 0, width: 1 }, S.zebra, 0).indices.length).toBe(0);
  });
});

describe("roadMarkings", () => {
  const main = { points: [[-60, 0], [60, 0]] as [number, number][], width: 8 };
  it("draws yellow center and white edge lines on a wide road, none on a small one", () => {
    const m = roadMarkings(main, [main], [], S.marks);
    expect(m.yellow.length).toBeGreaterThan(5);
    expect(m.white.length).toBeGreaterThan(m.yellow.length);
    const s = roadMarkings({ points: [[0, 0], [50, 0]], width: 3.5 }, [], [], S.marks);
    expect(s.yellow.length + s.white.length).toBe(0);
  });
  it("skips pieces inside a crossing road and over a crosswalk", () => {
    const side = { points: [[0, -60], [0, 60]] as [number, number][], width: 8 };
    const base = roadMarkings(main, [main], [], S.marks).yellow.length;
    const m = roadMarkings(main, [main, side], [], S.marks);
    expect(m.yellow.length).toBeLessThan(base);
    expect(m.yellow.every((s) => s.every((p) => Math.abs(p[0]) > 4))).toBe(true);
    const c = roadMarkings(main, [main], [{ x: 30, z: 0, dx: 1, dz: 0, width: 8 }], S.marks);
    expect(c.yellow.every((s) => s.every((p) => Math.abs(p[0] - 30) > 1.5))).toBe(true);
  });
});

describe("markings from known lanes", () => {
  const paint = (more: object) => roadMarkings({ points: [[0, 0], [0, 60]], width: 15, ...more }, [], [], S.marks);
  const xs = (segs: [number, number][][]): number[] => [...new Set(segs.flat().map((p) => +p[0].toFixed(2)))].sort((a, b) => a - b);
  it("parts the directions with a double yellow line and the lanes with white dashes", () => {
    const m = paint({ lanes: [3, 2], major: true }); // five 3 m lanes, three of them northbound on the east side
    expect(xs(m.white)).toEqual([-4.5, 1.5, 4.5]);
    expect(xs(m.yellow)).toEqual([-1.64, -1.36]);
  });
  it("marks both sides of a middle turn lane", () => expect(xs(paint({ lanes: [2, 2], center: true, major: true }).yellow)).toEqual([-1.64, -1.36, 1.36, 1.64]));
  it("puts no yellow line on a one-way street, and nothing on small streets and alleys", () => {
    const one = paint({ lanes: [3, 0] });
    expect(one.yellow).toEqual([]);
    expect(xs(one.white)).toEqual([-2.5, 2.5]);
    for (const quiet of [paint({ lanes: [1, 1] }), paint({ plain: true })]) expect(quiet).toEqual({ white: [], yellow: [] });
  });
  it("moves a stop bar back behind a crosswalk, with the arrow in the left lane", () => {
    const mark = { x: 3, z: -10, dx: 0, dz: 1, half: 3, left: [-1.5] }, at = (cross: Parameters<typeof stopMarks>[1]) => stopMarks([mark], cross, S.stopBar);
    const [bar, arrow] = at([]) as [[number, number][], [number, number][]];
    expect(Math.max(...bar.map((p) => p[1]))).toBeCloseTo(-9.75);
    expect(arrow.every((p) => p[0] > 0 && p[0] < 3 && p[1] < -12)).toBe(true);
    expect(Math.min(...arrow.map((p) => p[0]))).toBeCloseTo(0.5); // the head points left
    expect(Math.max(...at([{ x: 0, z: -10, dx: 0, dz: 1, width: 12 }])[0]!.map((p) => p[1]))).toBeLessThan(-12);
  });
});

describe("strips", () => {
  it("crossSection is monotonic and symmetric", () => {
    const c = crossSection(8, 0.5, 0.8, 0.9, 1.15);
    for (let i = 1; i < c.length; i++) expect(c[i]!.t).toBeGreaterThan(c[i - 1]!.t);
    expect(c[0]!.t).toBe(-1);
    expect(c[c.length - 1]!.t).toBe(1);
    expect(c.length).toBe(7);
  });
  it("crossSection splits wide strips so they follow the ground", () => {
    const c = crossSection(16, 0.5, 0.8, 0, 1, 2);
    for (let i = 1; i < c.length; i++) expect((c[i]!.t - c[i - 1]!.t) * 8).toBeLessThanOrEqual(2 + 1e-9);
  });
  it("densify adds joint rings with dark centers", () => {
    const d = densify([[0, 0], [0, 10]], { step: 0, joint: 2, jointHalf: 0.03, jointMul: 0.7 });
    expect(d.pts.length).toBe(2 + 4 * 3);
    expect(d.mul.filter((m) => m === 0.7).length).toBe(4);
  });
  it("styledStrip has consistent vertex, color and index counts and darker joints", () => {
    const st = styledStrip([[0, 0], [0, 10]], 2, 3, { cols: crossSection(2, 0.1, 0.86), step: 0, joint: 2, jointHalf: 0.03, jointMul: 0.7, tint: 0 }, [0.8, 0.8, 0.8], 0.12)!;
    const verts = st.mesh.positions.length / 3;
    expect(st.colors.length).toBe(verts * 4);
    expect(st.mesh.indices.length).toBe((verts / 4 - 1) * 3 * 6);
    expect(Math.max(...st.mesh.indices)).toBe(verts - 1);
    expect(Math.min(...st.colors.filter((_, i) => i % 4 === 0))).toBeLessThan(0.8 * 0.8);
    expect(styledStrip([[1, 1], [1, 1]], 2, 3, { cols: [], step: 0, joint: 0, jointHalf: 0, jointMul: 1, tint: 0 }, [1, 1, 1], 0)).toBeNull();
  });
  it("tintAt is deterministic and bounded", () => {
    expect(tintAt(3.14, 9, 0.1)).toBe(tintAt(3.14, 9, 0.1));
    for (let i = 0; i < 50; i++) expect(Math.abs(tintAt(i * 1.7, i * 0.3, 0.1) - 1)).toBeLessThanOrEqual(0.1);
    expect(bufferPolyline([[0, 0], [0, 1]], 1)).not.toBeNull();
  });
});
