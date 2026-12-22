import { describe, expect, it } from "vitest";
import { specFor, type Massing } from "../../shared/buildingSpecs";
import { HOSPITAL_UPPER, NORTH_TOWER, SOUTH_TOWER, TERRACES } from "../../shared/fitVanderbiltHospital";
import { CLINIC, EAST_NORTH, EAST_SOUTH, HOSPITAL, hospitalLinks } from "../../shared/fitMedicalDrive";
import { clockwise, inset, type Plan } from "../../shared/wallBands";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addPaverField } from "../../src/world/buildingPaving";
import { addPicketFence } from "../../src/world/buildingParts2";
import { addBoulder } from "../../src/world/boulderGeometry";
import { addWallBands } from "../../src/world/wallBands";

const spec = (id: string, name: string): Massing => specFor({ id, name, area: 900, lat: 36.142, lon: -86.802 }).massing!;
const newer: [string, Massing][] = [["VA", spec("way/544597165", "VA Medical Center")], ["Children's", spec("way/370044426", "Children's Hospital at Vanderbilt")],
  ["Outpatient", spec("way/370044425", "Children's Hospital Outpatient Clinics")], ["Office", spec("way/838040112", "")]];
const inPlan = (plan: Plan, u: number, w: number): boolean => plan.reduce((inside, [a, b], i) => {
  const [c, d] = plan[(i + plan.length - 1) % plan.length]!;
  return (a > u) !== (c > u) && w < (d - b) * (u - a) / (c - a) + b ? !inside : inside;
}, false);
const solid = (mass: Massing, u: number, w: number, y: number): boolean => mass.volumes.some((v) =>
  (v.y0 ?? 0) < y && y < v.eave && (v.outline ? inPlan(v.outline, u, w) : v.u[0] < u && u < v.u[1] && v.w[0] < w && w < v.w[1]));

describe("Medical center rebuild", () => {
  it("insets a plan by the same distance on every wall, whichever way it was drawn", () => {
    for (const plan of [[[0, 0], [10, 0], [10, 6], [0, 6]], [[0, 6], [10, 6], [10, 0], [0, 0]]] as Plan[]) {
      const inner = inset(plan, 1).map(([u, w]) => `${u.toFixed(2)},${w.toFixed(2)}`).sort();
      expect(inner).toEqual(["1.00,1.00", "1.00,5.00", "9.00,1.00", "9.00,5.00"]);
    }
  });

  it("steps both hospital towers back twice and leaves a court between them", () => {
    for (const [lower, middle, top] of [NORTH_TOWER, SOUTH_TOWER]) {
      for (const [u, w] of top) expect(inset(clockwise(lower), -0.6).length > 0 && inPlan(inset(lower, -0.6), u, w)).toBe(true);
      expect(middle.length).toBeGreaterThan(lower.length);
    }
    expect(solid(HOSPITAL, -630, 203, 20)).toBe(true); // first step out to the drive
    expect(solid(HOSPITAL, -630, 203, 28)).toBe(false);
    expect(solid(HOSPITAL, -630, 200, 28)).toBe(true); // second step
    expect(solid(HOSPITAL, -630, 200, 40)).toBe(false);
    expect(solid(HOSPITAL, -656, 185, 40)).toBe(false); // the court
    expect(solid(HOSPITAL, -601, 197, 20)).toBe(false); // the corner above the crossing is open
    expect(Math.max(...HOSPITAL_UPPER.map((v) => v.eave))).toBeCloseTo(66.5);
    expect(TERRACES[2]).toBeCloseTo(47.1);
  });

  it("lands every bridge on a building at both ends", () => {
    for (const [u, bottom, , , east, , top] of hospitalLinks) {
      const y = Math.max(8.4, (bottom + top) / 2);
      expect([200, 201, 202, 203].some((w) => solid(HOSPITAL, u, w, y)), `west end at ${u}`).toBe(true);
      const far = u > -666 ? EAST_NORTH : EAST_SOUTH;
      expect([east - 3, east - 1, east].some((w) => solid(far, u, w, (bottom + top) / 2)), `east end at ${u}`).toBe(true);
    }
  });

  it("keeps the clinic's light court and unloading lane open", () => {
    expect(solid(CLINIC, -813, 163, 10)).toBe(false);
    expect(solid(CLINIC, -864, 185, 3)).toBe(false);
    expect(solid(CLINIC, -845, 192, 3)).toBe(false);
  });

  it("puts the glazed research floors on top of the brick at Light Hall", () => {
    const light = spec("way/544597164", "Light Hall");
    expect(light.volumes.some((v) => v.solidWall === "medTeal" && (v.y0 ?? 0) > 30 && v.eave > 47)).toBe(true);
    expect(light.doors).toHaveLength(1);
  });

  it("draws finite glazing on the outside of every fitted wall", () => {
    const all = [HOSPITAL, CLINIC, EAST_NORTH, EAST_SOUTH, spec("way/544597164", "Light Hall"), spec("way/370611113", "Robinson Research Building"),
      spec("way/370611114", "Preston Cancer Research Building"), spec("way/370611108", "Medical Arts"), ...newer.map(([, m]) => m)];
    const loose: string[] = [];
    for (const mass of all) {
      expect(mass.wallBands!.length).toBeGreaterThan(0);
      const mesh = emptyMesh();
      addWallBands(mesh, mass.grid, mass.wallBands!, 0);
      for (const layer of [mesh.detail!, mesh.glass!]) {
        expect(layer.positions.length).toBeGreaterThan(0);
        expect(layer.positions.every(Number.isFinite)).toBe(true);
        expect(layer.positions.length).toBe(layer.normals.length);
      }
      for (const band of mass.wallBands!) {
        const last = band.closed ? band.path.length : band.path.length - 1;
        for (let i = 0; i < last; i++) {
          const [a, b] = band.path[i]!, [c, d] = band.path[(i + 1) % band.path.length]!, len = Math.hypot(c - a, d - b);
          const at = (out: number): boolean => solid(mass, (a + c) / 2 + (d - b) / len * out, (b + d) / 2 - (c - a) / len * out, band.y[0]! + band.h / 2);
          if (len > 2 && !at(-0.3)) loose.push(`grid ${mass.grid}: ${a},${b} to ${c},${d}`);
        }
      }
    }
    expect(loose).toEqual([]); // every row of glass has a wall behind it
  });
});

describe("Medical center for someone on foot", () => {
  const doorsOf = (mass: Massing) => mass.doors ?? [];
  const inWay = (mass: Massing, u: number, w: number, y: number): boolean => solid(mass, u, w, y) || (mass.slabs ?? []).some((s) =>
    !s.turn && s.u[0] < u && u < s.u[1] && s.w[0] < w && w < s.w[1] && (s.y0 ?? 0) < y && y < (s.y0 ?? 0) + s.h);
  const all: [string, Massing][] = [["Hospital", HOSPITAL], ["Clinic", CLINIC], ["East North", EAST_NORTH], ["East South", EAST_SOUTH],
    ["Light Hall", spec("way/544597164", "Light Hall")], ["Robinson", spec("way/370611113", "Robinson Research Building")],
    ["Preston", spec("way/370611114", "Preston Cancer Research Building")], ["Medical Arts", spec("way/370611108", "Medical Arts")], ...newer];

  it("gives every building a front door on an outside wall, with room for a person in front", () => {
    const wrong: string[] = [];
    for (const [name, mass] of all) {
      expect(doorsOf(mass).length, name).toBeGreaterThan(0);
      for (const d of doorsOf(mass)) {
        const a = ((d.axis === "w" ? 90 : 0) + (d.flip ? 180 : 0) + (d.turn ?? 0)) * Math.PI / 180;
        const at = (out: number, side: number): [number, number] => [d.u + Math.cos(a) * out - Math.sin(a) * side, d.w + Math.sin(a) * out + Math.cos(a) * side];
        for (const y of [0.6, 1.6]) for (const out of [0.4, 0.8, 1.4]) for (const side of [-0.35, 0, 0.35])
          if (inWay(mass, ...at(out, side), d.y + y)) wrong.push(`${name}: something stands ${out} m in front of the door at ${d.u}, ${d.w}`);
        if (!solid(mass, ...at(-0.4, 0), d.y + 1.5)) wrong.push(`${name}: no wall behind the door at ${d.u}, ${d.w}`);
      }
    }
    expect([...new Set(wrong)]).toEqual([]);
  });

  it("never draws a row of windows across a door", () => {
    for (const [name, mass] of all) for (const d of doorsOf(mass)) for (const band of mass.wallBands ?? []) {
      if (!band.y.some((y) => y < d.y + d.height && y + band.h > d.y)) continue;
      const last = band.closed ? band.path.length : band.path.length - 1;
      for (let i = 0; i < last; i++) {
        const [a, b] = band.path[i]!, [c, e] = band.path[(i + 1) % band.path.length]!, len = Math.hypot(c - a, e - b);
        const s = ((d.u - a) * (c - a) + (d.w - b) * (e - b)) / len, off = Math.abs((d.u - a) * (e - b) - (d.w - b) * (c - a)) / len;
        expect(off < 0.4 && s > 0 && s < len, `${name}: row at ${band.y[0]} crosses the door at ${d.u}, ${d.w}`).toBe(false);
      }
    }
  });
});

it("keeps single paving stones out of the mesh that is always drawn", () => {
  const mesh = emptyMesh();
  addPaverField(mesh, [[0, 0], [20, 0], [20, 20], [0, 20]], 0.17, [0.6, 0.3, 0.2, 1], () => 0, { length: 0.8, width: 0.4, variation: [0.9, 1.1] });
  expect(mesh.detail!.indices.length).toBeGreaterThan(mesh.indices.length * 5);
  const top = (m: { positions: number[] }) => Math.max(...m.positions.filter((_, i) => i % 3 === 1));
  expect(top(mesh.detail!)).toBeGreaterThan(top(mesh));
});

it("draws railing pickets and full boulders close up only, and keeps them solid", () => {
  const mesh = emptyMesh(), thin = emptyMesh();
  addPicketFence(mesh, [[0, 0], [10, 0]], () => 0, 1.1, 0.12, [0, 0, 0, 1], undefined, false, thin);
  expect(thin.indices.length).toBeGreaterThan(mesh.indices.length * 5);
  const rock = { x: 0, y: 0, z: 0, size: [1, 0.6, 0.8] as const, yaw: 0, kind: "granite" as const, seed: 3 };
  const full = emptyMesh(), light = emptyMesh();
  addBoulder(full, rock);
  addBoulder(light, { ...rock, coarse: true });
  expect(light.indices.length * 4).toBe(full.indices.length);
});
