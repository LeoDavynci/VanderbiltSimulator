import { describe, expect, it } from "vitest";
import earcut from "earcut";
import { Ray, Vector3 } from "@babylonjs/core";
import { CARMICHAEL } from "../../shared/carmichaelFit";
import { WEST_END_TOWER as T } from "../../shared/westEndTower";
import { ZEPPOS } from "../../shared/zepposFit";
import type { CoveredPassage, Massing } from "../../shared/buildingSpecs";
import { appendBuildingGeometry } from "../../src/world/buildings";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { facadeGround } from "../../src/world/buildingFacadeGrade";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addPassage } from "../../src/world/buildingMasonry";
import { addCoveredVault } from "../../src/world/buildingVault";
import { stairProfile } from "../../src/world/buildingParts2";
import { addHipRoof, addMassing, addSeamGableRoof, gridPoint, plazaRing, seamPanels, slabSpan, volumePlan, volumeRing } from "../../src/world/buildingMassing";
import { CONFIG } from "../../src/core/config";
import { CAMPUS_FITS_CORE } from "../../shared/campusFitsCore";

it("uses the same finished courtyard grade for footing and wall clearance", () => {
  const massing: Massing = {
    grid: 58.9, volumes: [],
    pavements: [
      { points: [[0, 0], [8, 0], [8, 8], [0, 8]], y: 2, tone: "lawn", foundation: true },
      { points: [[0, 3], [8, 3], [8, 5], [0, 5]], y: 2.05, tone: "patio", foundation: true },
    ],
  };
  const baseY = -4;
  const specs = new Map([["court", { id: "court", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_red", massing }]]);
  const floorAt = buildingWalkSurfaces([{ id: "court", footprint: [[0, 0]], height: 12 }], specs, () => baseY);
  const wallGrade = facadeGround(massing, baseY, () => baseY);
  for (const [w, y] of [[1, 2], [4, 2.05]] as const) {
    const point = gridPoint(massing.grid, 4, w);
    expect(floorAt(...point)).toBeCloseTo(baseY + y);
    expect(wallGrade(...point)).toBeCloseTo(baseY + y);
  }
  expect(floorAt(...gridPoint(massing.grid, 9, 4))).toBe(-Infinity);
});

it("finds Carmichael’s finished courtyard, vault, ramp and stair surfaces in the rotated grid", () => {
  const fields = { id: "carmichael", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_red" };
  const baseY = -8;
  const heightAt = buildingWalkSurfaces([{ id: fields.id, footprint: [[0, 0]], height: 20 }],
    new Map([[fields.id, { ...fields, massing: CARMICHAEL }]]), () => baseY);
  const at = (u: number, w: number) => heightAt(...gridPoint(CARMICHAEL.grid, u, w));
  const [west, east] = CARMICHAEL.passages!;
  const deck = CARMICHAEL.slabs![0]!;
  const courtU = (deck.u[0] + deck.u[1]) / 2;
  const courtW = (deck.w[0] + deck.w[1]) / 2;
  expect(at(courtU, courtW)).toBeCloseTo(baseY + deck.y0! + deck.h + CONFIG.massing.checkerH, 5);
  expect(at((east!.u[0] + east!.u[1]) / 2, (east!.w[0] + east!.w[1]) / 2))
    .toBeCloseTo(baseY + (east!.floor[0] + east!.floor[1]) / 2);
  const ramp = CARMICHAEL.ramps![0]!;
  expect(at((ramp.u[0] + ramp.u[1]) / 2, (west!.w[0] + west!.w[1]) / 2))
    .toBeCloseTo(baseY + (ramp.y[0] + ramp.y[1]) / 2);
  const stair = CARMICHAEL.stairs![1]!;
  const { landing } = CONFIG.landmarkParts2.stair;
  const { top, rise } = stairProfile(stair.rise!, true);
  expect(at(stair.u - landing / 2, stair.w)).toBeCloseTo(baseY + stair.y0! + top);
  expect(at(stair.u - landing - stair.tread! / 2, stair.w)).toBeCloseTo(baseY + stair.y0! + top - rise);
  expect(heightAt(0, 0)).toBe(-Infinity);
});

it("lays a turned stair out in its own frame: landing at the head, the lowest step at the far end, nothing beside it", () => {
  const turn = -36.6, st = { u: 10, w: 20, width: 3, turn, y0: 1, rise: 0.8 };
  const massing: Massing = { grid: 96.5, volumes: [], stairs: [st] };
  const spec = { id: "turned", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_red", massing };
  const heightAt = buildingWalkSurfaces([{ id: spec.id, footprint: [[0, 0]], height: 10 }], new Map([[spec.id, spec]]), () => 0);
  const { landing, tread } = CONFIG.landmarkParts2.stair;
  const { n, top, rise } = stairProfile(st.rise, true);
  const [cx, cz] = gridPoint(96.5, st.u, st.w);
  const along = (d: number, o = 0) => { const [ax, az] = gridPoint(96.5 + turn, d, o); return heightAt(cx + ax, cz + az); };
  expect(along(landing / 2)).toBeCloseTo(st.y0 + top);
  expect(along(landing + (n - 1.5) * tread)).toBeCloseTo(st.y0 + rise);
  expect(along(landing / 2, 2)).toBe(-Infinity);
  expect(along(-0.5)).toBe(-Infinity);
});

it("textures sloped stair cheeks and risers and shades the white coping underneath", () => {
  const roofs = emptyMesh(), brick = emptyMesh();
  const building = { id: "stair", height: 4, footprint: [[0, 0], [15, 0], [15, 12], [0, 12]] as [number, number][] };
  const massing: Massing = { grid: 28, volumes: [], stairs: [
    { u: 2, w: 2, y0: 0.5, width: 3, rise: 1.2, brickCheeks: true, slopedCheeks: true, cheekTone: "libraryBrick", tone: "alumniBrick" },
  ] };
  appendBuildingGeometry(emptyMesh(), roofs, building, { id: building.id, wall: "concrete", roof: "flat", floorHeight: 4, trim: "stone", massing }, () => 0,
    undefined, (key) => key.wall === "brick_kirkland" && key.style === "none" ? brick : emptyMesh());
  expect(brick.indices.length).toBeGreaterThan(100);
  expect(brick.colors).toEqual([]);
  expect(new Set(brick.uvs).size).toBeGreaterThan(20);
  expect(brick.normals.filter((_, i) => i % 3 === 1).every((n) => n === 0)).toBe(true);

  const stone = CONFIG.massing.tones.stone;
  const underside = stone[0] * CONFIG.landmarkParts.trimUnderside.shade;
  const reds = (normalY: (y: number) => boolean) =>
    roofs.colors.filter((_, i) => i % 4 === 0 && normalY(roofs.normals[i * 3 / 4 + 1]!));
  expect(reds((y) => y < -0.5)).toContain(underside);
  expect(reds((y) => y === 0)).toContain(stone[0]);
  expect(reds((y) => y === 0)).not.toContain(CONFIG.massing.tones.libraryBrick[0]);
});

it("indexes a perpendicular gallery passage and keeps the dining canopy out of ground routing", () => {
  const massing: Massing = {
    grid: 37, volumes: [],
    passages: [{ bearingOffset: 90, u: [30, 40], w: [-12, -8], floor: [1, 2], top: 6, foundation: true,
      mouth: { width: 2.5, height: 3, spring: 2 }, vault: { width: 3, height: 3.5, spring: 2.5 }, bands: [], recesses: [] }],
    ramps: [{ u: [8, 12], w: [30, 40], y: [5, 6], axis: "w", canopyThickness: 0.18 }],
  };
  const spec = { id: "gallery", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_red", massing };
  const heightAt = buildingWalkSurfaces([{ id: spec.id, footprint: [[0, 0]], height: 20 }], new Map([[spec.id, spec]]), () => -8);
  expect(heightAt(...gridPoint(massing.grid, 10, 35))).toBeCloseTo(-6.5);
  expect(heightAt(...gridPoint(massing.grid, 35, -10))).toBe(-Infinity);
});

it("leaves the Zeppos short crown open above its recessed deck and keeps the four corner caps", () => {
  const roofs = emptyMesh();
  const building = { id: "zeppos", height: 30, footprint: [[0, 0], [20, 0], [20, 12], [0, 12]] as [number, number][] };
  appendBuildingGeometry(emptyMesh(), roofs, building,
    { id: building.id, roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_rothschild", massing: ZEPPOS }, () => 0);
  const roofAt = (u: number, w: number): number => {
    const [x, z] = gridPoint(ZEPPOS.grid, u, w);
    const ray = new Ray(new Vector3(x, 45, z), Vector3.Down());
    let top = -Infinity;
    for (let i = 0; i < roofs.indices.length; i += 3) {
      const [a, b, c] = roofs.indices.slice(i, i + 3).map((index) => Vector3.FromArray(roofs.positions, index * 3));
      const hit = ray.intersectsTriangle(a!, b!, c!);
      if (hit) top = Math.max(top, 45 - hit.distance);
    }
    return top;
  };
  for (const u of [-483, -481, -479]) for (const w of [-117.5, -116.0, -113.8]) {
    expect(roofAt(u, w)).toBeCloseTo(24.42);
  }
  expect(roofAt(-484.62, -119.44)).toBeCloseTo(36.47);
  for (const [u, w] of [[-477.66, -119.44], [-484.62, -112.38], [-477.66, -112.38]] as const) {
    expect(roofAt(u, w)).toBeCloseTo(31.92);
  }
  expect(roofAt(-473, -85)).toBeCloseTo(22.15);
  expect(roofAt(-463, -111.9)).toBeCloseTo(26.32);
  expect(roofAt(-463, -110.25)).toBeCloseTo(26.32);
});


it("cuts paired lancets and four balcony slots into every West End Tower face", () => {
  const roofs = emptyMesh();
  const building = { id: "zeppos", height: 30, footprint: [[0, 0], [20, 0], [20, 12], [0, 12]] as [number, number][] };
  const doors = appendBuildingGeometry(emptyMesh(), roofs, building,
    { id: building.id, roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_rothschild", massing: ZEPPOS }, () => 0);
  const crownTriangles = roofs.indices.reduce<Vector3[][]>((triangles, index, i, indices) => {
    if (i % 3) return triangles;
    const points = [index, indices[i + 1]!, indices[i + 2]!].map((v) => Vector3.FromArray(roofs.positions, v * 3));
    if (points.some((p) => p.y >= T.chamber)) triangles.push(points);
    return triangles;
  }, []);
  const hitAt = (ray: Ray): number => {
    let closest = Infinity;
    for (const [a, b, c] of crownTriangles) {
      const hit = ray.intersectsTriangle(a!, b!, c!);
      if (hit) closest = Math.min(closest, hit.distance);
    }
    return closest;
  };
  const [x, z] = gridPoint(ZEPPOS.grid, ...T.center);
  for (let side = 0; side < 8; side++) {
    const angle = side * Math.PI / 4;
    const [nx, nz] = gridPoint(ZEPPOS.grid, Math.cos(angle), Math.sin(angle));
    const direction = new Vector3(-nx, 0, -nz);
    const at = (along: number, y: number) => hitAt(new Ray(
      new Vector3(x + 7.3 * nx - along * nz, y, z + 7.3 * nz + along * nx), direction, 1.49,
    ));
    for (const along of [-0.89, 0.89]) expect(at(along, 84)).toBe(Infinity);
    expect(at(0, 84)).toBeLessThan(1);
    for (const along of [-1.55, -0.52, 0.52, 1.55]) expect(at(along, 92.2)).toBe(Infinity);
    expect(at(0, 92.2)).toBeLessThan(1);
  }
  const [deckX, deckZ] = gridPoint(ZEPPOS.grid, T.center[0] + 3.8, T.center[1] + 1.6);
  expect(100 - hitAt(new Ray(new Vector3(deckX, 100, deckZ), Vector3.Down()))).toBeCloseTo(T.deck);
  expect(T.deck - 0.5 - hitAt(new Ray(new Vector3(x, T.deck - 0.5, z), Vector3.Down()))).toBeCloseTo(88.76);
  expect(doors.filter((door) => door.travel).map((door) => [door.y, door.travel?.y])).toEqual([
    [T.groundDoor.y, T.chamber], [T.chamber, T.groundDoor.y - 0.05], [T.chamber, T.deck], [T.deck, T.chamber],
  ]);
});

it("steps the West End Tower inward three times from the shaft to the crown", () => {
  const tiers = ZEPPOS.volumes.filter(({ y0, eave }) => y0 !== undefined && y0 >= 62 && eave <= T.chamber);
  expect(tiers.map(({ y0 }) => y0)).toEqual([62, 70.5, 74.65]);
  const walls = emptyMesh(), roofs = emptyMesh();
  const building = { id: "zeppos", height: 30, footprint: [[0, 0], [20, 0], [20, 12], [0, 12]] as [number, number][] };
  appendBuildingGeometry(walls, roofs, building,
    { id: building.id, roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_rothschild", massing: ZEPPOS }, () => 0);
  const [x, z] = gridPoint(ZEPPOS.grid, ...T.center);
  const hitAt = (ray: Ray): number => {
    let depth = Infinity;
    for (const mesh of [walls, roofs]) for (let i = 0; i < mesh.indices.length; i += 3) {
      const [a, b, c] = mesh.indices.slice(i, i + 3).map((index) => Vector3.FromArray(mesh.positions, index * 3));
      const hit = ray.intersectsTriangle(a!, b!, c!);
      if (hit) depth = Math.min(depth, hit.distance);
    }
    return depth;
  };
  for (const [u, w] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
    const [nx, nz] = gridPoint(ZEPPOS.grid, u, w);
    const faceRadius = (y: number) => 12 - hitAt(new Ray(
      new Vector3(x + 12 * nx, y, z + 12 * nz), new Vector3(-nx, 0, -nz), 9,
    ));
    const radii = [61.35, 62.35, 70.88, 74.96].map(faceRadius);
    for (let i = 1; i < radii.length; i++) {
      const step = radii[i - 1]! - radii[i]!;
      expect(step).toBeGreaterThan(0.3);
      expect(step).toBeLessThan(0.7);
    }
  }
  for (let side = 0; side < 8; side++) {
    const a = side * Math.PI / 4;
    const [nx, nz] = gridPoint(ZEPPOS.grid, Math.cos(a), Math.sin(a));
    const shoulderAt = (r: number) => 83 - hitAt(new Ray(
      new Vector3(x + r * nx, 83, z + r * nz), Vector3.Down(), 15,
    ));
    expect(shoulderAt(T.apothem + 0.9)).toBeCloseTo(T.chamber);
    expect(shoulderAt(T.apothem + 1.3)).toBeLessThan(T.chamber - 1);
  }
});

describe("building massing grid", () => {
  it("maps u to the grid bearing and w 90 degrees clockwise", () => {
    const [ex, ez] = gridPoint(90, 1, 0); // bearing 90 is east
    expect(ex).toBeCloseTo(1); expect(ez).toBeCloseTo(0);
    const [sx, sz] = gridPoint(90, 0, 1); // clockwise from east is south
    expect(sx).toBeCloseTo(0); expect(sz).toBeCloseTo(-1);
  });
  it("builds a rectangle with the right side lengths", () => {
    const r = volumeRing(59, { u: [0, 10], w: [0, 4], eave: 10, roof: "flat" });
    expect(Math.hypot(r[1]![0] - r[0]![0], r[1]![1] - r[0]![1])).toBeCloseTo(10);
    expect(Math.hypot(r[2]![0] - r[1]![0], r[2]![1] - r[1]![1])).toBeCloseTo(4);
  });
  it("turns a volume about its centre and its ridge with it", () => {
    const v = { u: [0, 10], w: [0, 4], eave: 10, roof: "gable", ridgeAlong: "u", turn: 90 } as const;
    const r = volumeRing(0, { ...v, u: [0, 10], w: [0, 4] }), [cx, cz] = gridPoint(0, 5, 2);
    expect(r[1]![0] - r[0]![0]).toBeCloseTo(10); // grid 0 runs u north; a 90 degree turn sends it east
    expect(r[1]![1] - r[0]![1]).toBeCloseTo(0);
    expect(r.reduce((s, p) => s + p[0], 0) / 4).toBeCloseTo(cx);
    expect(r.reduce((s, p) => s + p[1], 0) / 4).toBeCloseTo(cz);
    const p = volumePlan(0, { ...v, u: [0, 10], w: [0, 4] });
    expect(p.ax).toBeCloseTo(1); expect(p.az).toBeCloseTo(0);
  });
  it("cuts the four corners of a chamfered volume", () => {
    const r = volumeRing(90, { u: [0, 10], w: [0, 8], eave: 12, roof: "flat", chamfer: 2 });
    expect(r).toHaveLength(8);
    expect(r[0]![0]).toBeCloseTo(2);
    expect(r[1]![0]).toBeCloseTo(8);
    expect(r[2]![0]).toBeCloseTo(10);
    expect(r[2]![1]).toBeCloseTo(-2);
  });
  it("puts the ridge along the chosen axis", () => {
    const p = volumePlan(0, { u: [0, 4], w: [0, 20], eave: 10, roof: "gable", ridgeAlong: "w" });
    expect(p.half).toBeCloseTo(10); expect(p.halfAcross).toBeCloseTo(2);
  });
});

describe("hip roofs", () => {
  it("uses four triangles and an underside when a square roof converges to one apex", () => {
    const roof = emptyMesh();
    const plan = volumePlan(90, { u: [0, 6], w: [0, 6], eave: 12, roof: "hip" });
    addHipRoof(roof, plan, 12, 3, [1, 1, 1, 1]);
    expect(roof.indices).toHaveLength(18);
  });
});

describe("flat-topped gable roofs", () => {
  it("joins the sloped faces with a level crest of the specified width", () => {
    const roof = emptyMesh();
    const plan = volumePlan(90, { u: [0, 14], w: [-4, 4], eave: 12, roof: "gable", ridgeAlong: "u" });
    addSeamGableRoof(roof, plan, 12, 4.5, [1, 1, 1, 1], false, false, false, 2.4);
    const castDown = (z: number) => {
      const ray = new Ray(new Vector3(7, 20, z), new Vector3(0, -1, 0));
      const hits: number[] = [];
      for (let i = 0; i < roof.indices.length; i += 3) {
        const vertices = roof.indices.slice(i, i + 3).map((index) => Vector3.FromArray(roof.positions, index * 3));
        const hit = ray.intersectsTriangle(vertices[0]!, vertices[1]!, vertices[2]!);
        if (hit) hits.push(20 - hit.distance);
      }
      return Math.max(...hits);
    };
    expect(castDown(1.18)).toBeCloseTo(16.5);
    expect(castDown(-1.18)).toBeCloseTo(16.5);
    expect(castDown(1.75)).toBeLessThan(16.5);
  });
});

describe("massing stair", () => {
  it("meets a specified landing height with equal fitted risers", () => {
    const { n, rise, top } = stairProfile(0.9, true);
    expect(n).toBe(6);
    expect(rise).toBeCloseTo(0.15);
    expect(top).toBeCloseTo(0.9);
  });

  it("keeps the full rise of a fitted stair above the default height cap", () => {
    expect(stairProfile(3.12, true).top).toBeCloseTo(3.12);
    expect(stairProfile(3.12, false).top).toBeLessThan(3.12);
  });

  it("faces the plan's explicit front, not south", async () => {
    const { frontOf } = await import("../../src/world/buildingParts");
    const f = frontOf({ cx: 0, cz: 0, ax: 0, az: 1, half: 5, halfAcross: 0, rectangularity: 1, front: [0.86, 0.51] });
    expect(f.nx).toBeCloseTo(0.86); expect(f.nz).toBeCloseTo(0.51);
  });
});

describe("slabSpan", () => {
  it("keeps a wall above sloped ground", () => {
    expect(slabSpan(10, 12, 1.3).top).toBeCloseTo(13.3);
    expect(slabSpan(10, 8, 1.3)).toEqual({ bottom: 7.7, top: 11.3 });
  });
});

describe("plazaRing", () => {
  it("is a half disc bulging toward +u with its straight edge on the u line", () => {
    const r = plazaRing(90, { u: 5, w: 2, radius: 3 }); // grid 90: u is +x, w is -z
    expect(r[0]![0]).toBeCloseTo(5); expect(r[r.length - 1]![0]).toBeCloseTo(5);
    expect(Math.max(...r.map((p) => p[0]))).toBeCloseTo(8);
  });
  it("a border ring keeps the same flat edge and reaches the extra radius", () => {
    const r = plazaRing(90, { u: 5, w: 2, radius: 3 + 1.5 });
    expect(r[0]![0]).toBeCloseTo(5); expect(Math.max(...r.map((p) => p[0]))).toBeCloseTo(9.5);
  });
});

describe("seamPanels", () => {
  it("tiles the slope with ribs at each panel end", () => {
    const p = seamPanels(18, 0.6, 0.07);
    expect(p).toHaveLength(30);
    expect(p[0]![0]).toBe(0); expect(p[29]![2]).toBeCloseTo(18);
    expect(p[3]![2] - p[3]![1]).toBeCloseTo(0.07);
  });
});

import { stairBase as stairBaseFn } from "../../src/world/buildingMassing";
describe("stairBase", () => {
  it("follows the higher terrain plus lift, never below the base", () => {
    expect(stairBaseFn(59, { u: 0, w: 0, width: 2, lift: 0.2, follow: [1, 1] }, 5, () => 6)).toBeCloseTo(6.2);
    expect(stairBaseFn(59, { u: 0, w: 0, width: 2, follow: [1, 1] }, 5, () => 4)).toBe(5);
    expect(stairBaseFn(59, { u: 0, w: 0, width: 2, lift: 0.1 }, 5, () => 9)).toBeCloseTo(5.1);
  });
});


describe("arched passage", () => {
  it("keeps the center open below the springline", () => {
    const m = emptyMesh();
    addPassage(m, 90, [-7, 7], [0, 8], 0, 7);
    let archFaces = 0;
    for (let i = 0; i < m.indices.length; i += 3) {
      const triangle = m.indices.slice(i, i + 3).map((index) => m.positions.slice(index * 3, index * 3 + 3));
      const xs = triangle.map(([x]) => x!);
      const ys = triangle.map(([, y]) => y!);
      if (Math.min(...xs) < 0.5 && Math.max(...xs) > 0.5) {
        archFaces++;
        expect(Math.min(...ys)).toBeGreaterThan(2);
      }
    }
    expect(archFaces).toBeGreaterThan(0);
  });
});

describe("massing facade openings", () => {
  it("keeps the large window and rejects a smaller overlap, a door overlap, and a window cut by a pier", () => {
    const mass: Massing = {
      grid: 90, baseH: 0, volumes: [
        { u: [0, 12], w: [0, 8], eave: 12, roof: "flat" },
        { u: [10, 12], w: [-1.5, 1], eave: 8, roof: "flat" },
      ],
      doors: [{ u: 7, w: 0, y: 0, axis: "w", flip: true, width: 1.5, height: 3 }],
    };
    const feature = (u: number, y: number, width: number, height: number) =>
      ({ u, w: 0, y, width, height, axis: "w" as const, flip: true, columns: 1 });
    const large = feature(3, 2, 3, 4);
    const small = feature(3, 3, 1, 2);
    const overDoor = feature(7, 1, 1.3, 1.8);
    const throughPier = feature(9.5, 2, 2.2, 4);
    const beyondCorner = feature(0.1, 7, 1.2, 2);
    const mesh = (featureWindows: Massing["featureWindows"]) => {
      const roofs = emptyMesh();
      appendBuildingGeometry(emptyMesh(), roofs, { id: "fit", height: 12, footprint: [[0, 0], [12, 0], [12, -8], [0, -8]] },
        { id: "fit", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_rothschild", massing: { ...mass, featureWindows } }, () => 0);
      return roofs;
    };
    expect(mesh([small, large, overDoor, throughPier, beyondCorner])).toEqual(mesh([large]));
    expect(mesh([large]).positions.length).toBeGreaterThan(mesh([]).positions.length);
  });

  it("caps a raised wing from below and discards bands below its walls", () => {
    const roof = emptyMesh();
    const mass: Massing = { grid: 90, volumes: [{ u: [0, 12], w: [0, 8], y0: 5, eave: 12, roof: "flat", bands: [2] }] };
    const variant = emptyMesh();
    const facade = { groundAt: () => 0, foundation: [0.5, 0.4, 0.3, 1], entrances: [], window: { w: 1.3, h: 1.9, sill: 0.9 } };
    addMassing(emptyMesh(), roof, mass, 0, 4, earcut, () => 0, facade);
    addMassing(emptyMesh(), variant, { ...mass, volumes: [{ ...mass.volumes[0]!, bands: [] }] }, 0, 4, earcut, () => 0, facade);
    expect(roof).toEqual(variant);
    const ceiling = roof.positions.filter((_, i) => i % 3 === 1 && roof.normals[i] === -1);
    expect(ceiling).toEqual([5, 5, 5, 5]);
  });
});

describe("covered passages", () => {
  it("matches the stair treads and landings to the finished walk surface", () => {
    const passage: CoveredPassage = {
      u: [0, 12], w: [-1.8, 1.8], floor: [5.15, 4.76], top: 9.2, foundation: true,
      mouth: { width: 2.7, spring: 2.43, height: 3.25 }, vault: { width: 3.05, spring: 2.47, height: 3.4 },
      steps: { start: 9, tread: 0.32, risers: 3 }, bands: [], recesses: [],
    };
    const mesh = emptyMesh();
    addCoveredVault(emptyMesh(), mesh, 90, passage, 0);
    const massing: Massing = { grid: 90, volumes: [], passages: [passage] };
    const specs = new Map([["vault", { id: "vault", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_red", massing }]]);
    const floorAt = buildingWalkSurfaces([{ id: "vault", footprint: [[0, 0]], height: 12 }], specs, () => 0);
    for (const [x, y] of [[8.5, 5.15], [9.16, 5.02], [9.48, 4.89], [10.25, 4.76]] as const) {
      const ray = new Ray(new Vector3(x, 6, 0), Vector3.Down());
      let closest = Infinity;
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const [a, b, c] = mesh.indices.slice(i, i + 3).map((j) => Vector3.FromArray(mesh.positions, j * 3));
        const hit = ray.intersectsTriangle(a!, b!, c!);
        if (hit) closest = Math.min(closest, hit.distance);
      }
      expect(6 - closest).toBeCloseTo(y);
      expect(floorAt(x, 0)).toBeCloseTo(y);
    }
  });

  it("has a larger clear section between both mouths and opens each side wall to its recessed door", () => {
    const p: CoveredPassage = {
      u: [0, 12], w: [-3.5, 3.5], floor: [0, 0], top: 6,
      mouth: { width: 4.2, spring: 3.1, height: 4.8 }, vault: { width: 4.9, spring: 3.5, height: 5.5 }, bands: [1],
      recesses: [
        { u: 4, side: -1, depth: 0.64, width: 1.7, height: 2.7, rise: 0.64 },
        { u: 8, side: 1, depth: 0.64, width: 1.7, height: 2.7, rise: 0.64 },
      ],
    };
    const mesh = emptyMesh();
    addCoveredVault(mesh, mesh, 90, p, 0, { width: 3, height: 2 });
    const distance = (x: number, y: number, direction: Vector3): number => {
      const ray = new Ray(new Vector3(x, y, 0), direction);
      let closest = Infinity;
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const [a, b, c] = mesh.indices.slice(i, i + 3).map((index) => Vector3.FromArray(mesh.positions, index * 3));
        const hit = ray.intersectsTriangle(a!, b!, c!);
        if (hit) closest = Math.min(hit.distance, closest);
      }
      return closest;
    };
    for (const mouth of [0.2, 11.8]) {
      expect(distance(mouth, 1.5, Vector3.Forward())).toBeCloseTo(2.1);
      expect(distance(mouth, 0, Vector3.Up())).toBeCloseTo(4.8);
    }
    expect(distance(2.8, 1.5, Vector3.Forward())).toBeCloseTo(2.45);
    expect(distance(2.8, 0, Vector3.Up())).toBeCloseTo(5.5);
    expect(distance(4, 1.5, Vector3.Forward())).toBeCloseTo(3.09);
    expect(distance(8, 1.5, Vector3.Backward())).toBeCloseTo(3.09);
    expect(distance(4, 1.5, Vector3.Backward())).toBeCloseTo(2.45);
    expect(distance(8, 1.5, Vector3.Forward())).toBeCloseTo(2.45);
  });

  it("closes the raised foundation and outside faces without blocking the tunnel or recess", () => {
    const p: CoveredPassage = {
      u: [0, 12], w: [-3.5, 3.5], floor: [2.4, 3.6], top: 9.5, foundation: true,
      mouth: { width: 4.2, spring: 3.1, height: 4.8 }, vault: { width: 4.9, spring: 3.5, height: 5.5 },
      bands: [], recesses: [{ u: 4, side: -1, depth: 0.64, width: 1.7, height: 2.7, rise: 0.64 }],
    };
    const mesh = emptyMesh();
    addCoveredVault(mesh, mesh, 90, p, 0);
    const distance = (origin: Vector3, direction: Vector3): number => {
      const ray = new Ray(origin, direction);
      let closest = Infinity;
      for (let i = 0; i < mesh.indices.length; i += 3) {
        const [a, b, c] = mesh.indices.slice(i, i + 3).map((index) => Vector3.FromArray(mesh.positions, index * 3));
        const hit = ray.intersectsTriangle(a!, b!, c!);
        if (hit) closest = Math.min(closest, hit.distance);
      }
      return closest;
    };
    expect(distance(new Vector3(6, 7, 0), Vector3.Down())).toBeCloseTo(4);
    expect(distance(new Vector3(4, 4, 2.9), Vector3.Down())).toBeCloseTo(1.2);
    expect(distance(new Vector3(6, 4, 5), Vector3.Backward())).toBeCloseTo(1.5);
    expect(distance(new Vector3(6, 4, -5), Vector3.Forward())).toBeCloseTo(1.5);
    expect(distance(new Vector3(-1, 1, 0), Vector3.Right())).toBeCloseTo(1);
    expect(distance(new Vector3(-1, 4.2, 0), Vector3.Right())).toBe(Infinity);
  });
});

describe("Owen court", () => {
  it("leaves the court open to the sky across the patio and the glass ring", () => {
    const owen = CAMPUS_FITS_CORE["way/285022929"]!;
    const inside = ([x, z]: readonly [number, number], ring: readonly (readonly [number, number])[]) => ring.reduce((odd, [ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length]!;
      return (az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az) ? !odd : odd;
    }, false);
    // Circle centre, patio, the path by the glass to the south and east, and the court mouth (grid 96.5).
    for (const [u, w] of [[252.15, 79.37], [255.4, 83.8], [252.15, 93.2], [265.9, 79.37], [240, 80]] as const) {
      const p = gridPoint(owen.grid, u, w);
      expect(owen.volumes.filter((v) => inside(p, volumeRing(owen.grid, v)))).toEqual([]);
    }
  });
});

it("keeps masonry at its physical scale on thin facade panels", () => {
  const data = emptyMesh(), window = { w: 1, h: 2, sill: 1 };
  const mass: Massing = { grid: 0, bayWidth: 3, volumes: [{ u: [0, 12], w: [0, 8], eave: 10, roof: "flat" }],
    slabs: [{ u: [0, 12], w: [8, 8.2], y0: 1, h: 6, facade: "brick_alumni_lawn_plain" }] };
  addMassing(emptyMesh(), emptyMesh(), mass, 0, 4, earcut, () => 0, {
    groundAt: () => 0, foundation: [1, 1, 1, 1], entrances: [], window,
    wallsFor: () => ({ data, window, textureMeters: { width: 24, height: 8 } }),
  });
  expect(Math.abs(data.uvs[2]! - data.uvs[0]!)).toBeCloseTo(12 / 24);
  expect(Math.abs(data.uvs[5]! - data.uvs[1]!)).toBeCloseTo(6 / 8);
});
