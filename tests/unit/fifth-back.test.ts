// The walkways behind Fifth + Broadway: open on foot from the lane to Commerce Street and to 5th Avenue, past tubs, benches and gates.
import { describe, expect, it } from "vitest";
import { ARCADE, BACK_WALL, bayAt, FIFTH_BACK, GATES, HALL_ID, OFFICE, OFFICE_ID, PASSAGE, STRINGS, TUBS } from "../../shared/broadway/fifthBack";
import { street, toStreet } from "../../shared/broadway/frame";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { ARCADE_SLABS, fifthBackMesh, PASSAGE_SLABS } from "../../src/world/fifthBackMesh";
import { WalkGrid } from "../../tools/validate/walkAudit";
import { furniture, groundAt, posts, site } from "../support/broadwayScene";

type P = [number, number];
const lit = emptyMesh(), flat = emptyMesh(), mesh = fifthBackMesh(groundAt, lit, flat), TWO_ABREAST = 0.55;
const tubs = TUBS.flatMap((t) => [-1, 0, 1].map((e) => { const d = Math.max(t.a, t.b) - 0.5, [x, z] = street(t.u + (t.a > t.b ? e * d : 0), t.w + (t.b > t.a ? e * d : 0)); return { x, z, r: 0.6 }; }));
const walk = (from: P, to: P): unknown => {
  const a = street(...from), b = street(...to), box = { x0: Math.min(a[0], b[0]) - 9, x1: Math.max(a[0], b[0]) + 9, z0: Math.min(a[1], b[1]) - 9, z1: Math.max(a[1], b[1]) + 9 };
  const grid = new WalkGrid(box, [...[HALL_ID, OFFICE_ID, "way/828131424", "way/828131426"].flatMap((id) => site(id).meshes), ...furniture, mesh], groundAt, [...posts(box), ...tubs] as never);
  return grid.at(grid.reach(a, TWO_ABREAST), b, 0.6);
};

describe("behind Fifth + Broadway", () => {
  it("brings the office glass to Commerce and Fifth without crossing the roof garden", () => {
    const lot = FIFTH_BACK.find(l => l.id === OFFICE_ID)!;
    expect(OFFICE.tower.w[1]).toBeCloseTo(OFFICE.front-lot.depth);
    expect(OFFICE.tower.u[1]).toBe(lot.u[1]);
    expect(OFFICE.tower.u[0]).toBeGreaterThan(OFFICE.garden.u[1]);
    expect(lot.blocks![0]!.y0).toBe(OFFICE.top);
    expect(lot.blocks![0]!.top).toBe(91);
  });
  it("places one Nike mural at the lane turn and removes the duplicate Shake Shack", () => {
    const shops = FIFTH_BACK.find(l => l.id === HALL_ID)!.flank!;
    expect(shops.signs?.filter(s => s.art === "athleticMural")).toHaveLength(1);
    expect(shops.doors?.some(d => d.name === "Nike")).toBe(true);
    expect(shops.doors?.some(d => d.name === "Shake Shack")).toBe(false);
  });
  it("leaves the Commerce lobby accessible between the street trees and columns", () => {
    expect(walk([-175.8,-163], [-175.8,-158.2])).not.toBeNull();
  });
  it("lets two people walk side by side from the lane up to Commerce Street", () => { expect(walk([-223, -82], [-223, -160.5])).not.toBeNull(); });
  it("lets two people walk side by side from the lane to 5th Avenue", () => { expect(walk([-223, -95], [-134.4, -95.5])).not.toBeNull(); });
  it("keeps gates and lamps well over people", () => {
    for (const q of GATES) for (const u of [ARCADE.u[0] + 1, -223, ARCADE.u[1] - 1]) expect(q.low - groundAt(...street(u, q.w))).toBeGreaterThan(3.5);
    for (const t of STRINGS) expect(t.h).toBeGreaterThan(5);
  });
  it("leaves no bay of the food hall's back wall bare", () => {
    expect(BACK_WALL.fills.length * BACK_WALL.bay).toBeCloseTo(BACK_WALL.u[1] - BACK_WALL.u[0], 0);
    BACK_WALL.fills.forEach((_, i) => {
      let seen = 0;
      for (let k = 0; k < mesh.positions.length; k += 3) { const [u, w] = toStreet(mesh.positions[k]!, mesh.positions[k + 2]!), up = mesh.positions[k + 1]! - groundAt(...street(bayAt(i), -93)); if (Math.abs(u - bayAt(i)) < 4.2 && w < -92.1 && w > -93.4 && up > 0 && up < 5) seen++; }
      expect(seen, `bay ${i}`).toBeGreaterThan(3); // a poster is one board
    });
  });
  it("paves both walkways end to end", () => {
    expect(ARCADE_SLABS.length).toBeGreaterThan(5); expect(PASSAGE_SLABS.length).toBeGreaterThan(8);
    for (const s of ARCADE_SLABS) for (const w of s) expect(w).toBeGreaterThanOrEqual(ARCADE.w[1]);
    for (const s of PASSAGE_SLABS) for (const u of s) expect(u).toBeLessThanOrEqual(PASSAGE.u[1]);
    expect(flat.positions.length).toBeGreaterThan(0);
  });
});
