import { describe, expect, it } from "vitest";
import { addSitedWalls, facadeGround, terrainStations, terrainSurfaceAt, windowBand } from "../../src/world/buildingFacadeGrade";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { planBuildingEntrances, walkingDoor, type EntranceWall } from "../../src/world/buildingEntrances";
import { addBand } from "../../src/world/buildingParts";
import { appendBuildingGeometry } from "../../src/world/buildings";

const rectangle: [number, number][] = [[0, 0], [12, 0], [12, 8], [0, 8]];
const wall: EntranceWall = { ring: rectangle, foot: 0, top: 12 };

describe("terrain and terrace facades", () => {
  it("continues each storey's material across blank bays without repeating the blocked windows", () => {
    const parts=new Map<string,MeshData>();
    appendBuildingGeometry(emptyMesh(),emptyMesh(),{id:"test",footprint:rectangle,height:12},{
      id:"test",wall:"brick_red",trim:"stone",roof:"flat",floorHeight:4,
      massing:{grid:90,bayWidth:4,baseH:0,
        volumes:[{u:[0,12],w:[-8,0],eave:12,roof:"gable",ridge:3,ridgeAlong:"u",facade:"brick_ebi",groundFacade:"limestone_calhoun"}],
        doors:[{u:6,w:0,axis:"w",y:0,width:1.8,height:3.6}],
        slabs:[{u:[5.2,6.8],w:[0.04,0.07],y0:5,h:1.5,tone:"glass"}]},
    },()=>0,undefined,k=>{
      const key=k.wall+"/"+k.style;
      if(!parts.has(key))parts.set(key,emptyMesh());
      return parts.get(key)!;
    });
    const upper=parts.get("brick_ebi/none")!;
    const lower=parts.get("limestone_calhoun/none")!;
    const heights=(m:MeshData)=>m.positions.filter((_,i)=>i%3===1);
    expect(Math.max(...heights(lower))).toBeCloseTo(4);
    expect(heights(upper)).toContain(8);
    expect(Math.max(...heights(upper))).toBeCloseTo(15);
    for(const skin of [lower,upper]){
      expect(skin.uvs.every(Number.isFinite)).toBe(true);
      expect(new Set(skin.uvs).size).toBeGreaterThan(2);
    }
  });

  it("checks the terrain diagonal where bilinear height can miss the rendered ridge", () => {
    const heightAt = (x: number, z: number) => (x === 2 && z === 0) || (x === 0 && z === 2) ? 2 : 0;
    expect(terrainSurfaceAt(heightAt, 1, 1)).toBe(2);
    expect([...terrainStations([0, 0], [2, 2])]).toContain(0.5);
  });

  it("uses the patio slab instead of the grass height and keeps the higher window rows in place", () => {
    const deck = facadeGround({
      grid: 90, volumes: [], slabs: [
        { u: [0, 6], w: [0, 4], y0: 2, h: 0.24, facadeGrade: true },
        { u: [0, 6], w: [0, 4], y0: 2.24, h: 0.9, tone: "iron" },
      ],
    }, 0, () => 0);
    expect(deck(3, -2)).toBe(2.24);
    expect(deck(7, -2)).toBe(0);
    const covered = windowBand(0, 12, 3, deck(3, -2) + 0.25, 0.16);
    expect(covered).toMatchObject({ floor: 0, raised: true });
    expect(covered.bottom + (4 - covered.bottom) * 0.16).toBeCloseTo(2.49);
    expect(windowBand(0, 12, 3, 3.9, 0.16)).toEqual({ bottom: 4, floor: 1, raised: false });
    expect(windowBand(0, 12, 3, 0.25, 0.16)).toEqual({ bottom: 0, floor: 0, raised: false });
  });

  it("pushes the real textured geometry above a deck and emits solid wall beneath", () => {
    const windows = emptyMesh(), roofs = emptyMesh();
    appendBuildingGeometry(windows, roofs, { id: "test", footprint: rectangle, height: 12 }, {
      id: "test", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_rect",
      massing: { grid: 90, baseH: 0, volumes: [{ u: [0, 12], w: [-8, 0], eave: 12, roof: "flat" }],
        doors: [{ u: 6, w: 0, axis: "w", y: 2.24, width: 1.5, height: 2.6 }],
        slabs: [{ u: [0, 12], w: [0, 4], y0: 2, h: 0.24, facadeGrade: true }] },
    }, () => 0);
    const frontWindowY = [];
    for (let i = 0; i < windows.positions.length; i += 3) {
      if (windows.normals[i + 2]! < -0.99) frontWindowY.push(windows.positions[i + 1]!);
    }
    expect(frontWindowY.length).toBeGreaterThan(0);
    expect(Math.min(...frontWindowY)).toBeGreaterThan(2);
    expect(frontWindowY).toContain(4);
  });

  it("keeps the neighboring window tiles while hiding a stock pane behind a fitted oriel", () => {
    const windows = emptyMesh(), plain = emptyMesh();
    addSitedWalls(windows, plain, rectangle, {
      start: 0, bottom: 0, top: 12, floors: 3, bayWidth: 4, groundAt: () => 0,
      foundation: [0.6, 0.3, 0.2, 1], entrances: [], window: { w: 1.3, h: 1.9, sill: 0.9 },
      panels: [{ x: 6, z: 0, y: 4.5, nx: 0, nz: -1, width: 2, height: 2.5 }],
    });
    const southQuads = (mesh: typeof windows) => Array.from({ length: mesh.positions.length / 12 }, (_, i) => i * 12)
      .filter((i) => mesh.normals[i + 2] === -1).map((i) => [mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 3]]);
    expect(southQuads(plain)).toContainEqual([4, 4, 8]);
    expect(southQuads(windows)).toContainEqual([0, 4, 4]);
    expect(southQuads(windows)).toContainEqual([4, 8, 8]);
    expect(southQuads(windows)).not.toContainEqual([4, 4, 8]);
  });
  it("clears a stock window tile around hand-built glazing in an older fit", () => {
    const windows = emptyMesh();
    appendBuildingGeometry(windows, emptyMesh(), { id: "test", footprint: rectangle, height: 12 }, {
      id: "test", roof: "flat", floorHeight: 4, trim: "stone", wall: "brick_red",
      massing: {
        grid: 90, bayWidth: 4, baseH: 0,
        volumes: [{ u: [0, 12], w: [-8, 0], eave: 12, roof: "flat" }],
        slabs: [{ u: [5.2, 6.8], w: [0.04, 0.07], y0: 5, h: 1.5, tone: "glass" }],
      },
    }, () => 0);
    const texturedAt = (x: number) => Array.from({ length: windows.positions.length / 12 }, (_, i) => i * 12)
      .some((i) => {
        const [a, b] = [windows.positions[i]!, windows.positions[i + 3]!];
        return windows.normals[i + 2]! < -0.99 && Math.min(a, b) < x && Math.max(a, b) > x &&
          windows.positions[i + 1]! <= 5 && windows.positions[i + 7]! >= 6.5;
      });
    expect(texturedAt(2)).toBe(true);
    expect(texturedAt(6)).toBe(false);
  });

  it("cuts the bands at windows, doors and passage mouths on their own face", () => {
    const trim = emptyMesh();
    addBand(trim, rectangle, 2, 2.25, 0.07, [1, 1, 1, 1], [
      { x: 2, z: 0, nx: 0, nz: -1, y: 0, width: 1, height: 3 },
      { x: 6, z: 0, nx: 0, nz: -1, y: 1.5, width: 2, height: 1.2 },
      { x: 10, z: 0, nx: 0, nz: -1, y: 0, width: 2, height: 5 },
      { x: 8, z: 0, nx: 1, nz: 0, y: 0, width: 2, height: 5 },
    ]);
    const stretches = Array.from({ length: trim.positions.length / 12 }, (_, i) => i * 12)
      .filter((i) => trim.normals[i + 2] === -1).map((i) => [trim.positions[i]!, trim.positions[i + 3]!]);
    expect(stretches).toHaveLength(4);
    for (const x of [2, 6, 10]) expect(stretches.some(([a, b]) => a! < x && x < b!)).toBe(false);
    expect(stretches.some(([a, b]) => a! < 8 && 8 < b!)).toBe(true);
  });

});

describe("building entrances", () => {
  it("uses a fitted door's terrace level and facing direction", () => {
    const [door] = planBuildingEntrances({ id: "alumni", massing: {
      grid: 90, volumes: [], doors: [{ u: 0, w: -4, flip: true, y: 2.24, width: 1.4, height: 2.6 }],
    } }, 3, [wall], () => 3);
    expect(door).toMatchObject({ y: 5.24, nx: -1, building: "alumni" });
    expect(walkingDoor([door!], { x: -0.8, y: 5.24, z: 4 })).toBe(door);
    expect(walkingDoor([door!], { x: 0.8, y: 5.24, z: 4 })).toBeUndefined();
    expect(walkingDoor([door!], { x: -0.8, y: 3, z: 4 })).toBeUndefined();
  });

  it("finds an approach clear of an adjacent footprint", () => {
    const [door] = planBuildingEntrances({ id: "test" }, 0, [wall], () => 0, undefined, (_x, z) => z < 0);
    expect(door?.nz).not.toBe(-1);
    expect(door?.y).toBe(0);
  });
});
