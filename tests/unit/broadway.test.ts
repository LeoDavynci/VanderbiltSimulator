import { placeTower } from "../../src/world/placeTower";
import { appleNashville } from "../../src/world/appleNashville";
import { commerceTower } from "../../src/world/commerceTower";
import { Sculpt } from "../../src/world/sculptKit";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { lotPoint } from "../../shared/broadway/lots";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
// Lower Broadway as somebody out for the night and as an architect: every place has a door you can walk up to, nothing covers a door or a
// window, signs hang clear of heads, the sidewalks are open from end to end and the shuttle runs both ways.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { RoadsJson } from "../../shared/roads";
import { roadTest } from "../../src/props/roadSurface";
import { stopBars } from "../../src/props/signalLayout";
import { BROADWAY_FITS } from "../../shared/broadway/compile";
import { EXTENT, CROSS, curbsAt, downtown, street, toStreet } from "../../shared/broadway/frame";
import { type Op } from "../../shared/broadway/kit";
import { BOLLARDS, BRIDGE, bridgeDeck, broadwayLamps, broadwayTrees, clearOfDoor, LANTERNS, PIECES, place, RIVER_WALL, STOPS } from "../../shared/broadway/street";
import { covered, cut, tidyFace } from "../../shared/broadway/tidy";
import { CONFIG } from "../../src/core/config";
import { stopNear } from "../../src/systems/shuttle";
import { isShuttleMark, mapShuttle, shuttleMarks } from "../../src/ui/shuttleMarks";
import { allSigns, lotSigns, packSigns, sheetSize } from "../../src/world/broadwaySigns";
import { bridgeMesh } from "../../src/world/broadwayStreet";
import { WalkGrid, crossings, type Area } from "../../tools/validate/walkAudit";
import { buildings, chunks, furniture, groundAt, lostWindows, lotAt, LOTS, paths, posts, site, specs } from "../support/broadwayScene";
import { pointInPolygon } from "../../src/props/streetProps";
import { broadwaySurface, campusLookup, layerOf } from "../../src/world/surfaces";

type P = [number, number];
const R = CONFIG.student.radius, WIDE = 0.55;
const onGround = ([x, z]: readonly [number, number]): boolean => chunks.some((c) => c.cx === Math.floor(x / 128) && c.cz === Math.floor(z / 128));
const boxAround = (pts: readonly P[], pad: number): Area => ({ x0: Math.min(...pts.map((p) => p[0])) - pad, x1: Math.max(...pts.map((p) => p[0])) + pad, z0: Math.min(...pts.map((p) => p[1])) - pad, z1: Math.max(...pts.map((p) => p[1])) + pad });

describe("Lower Broadway on the map", () => {
  it("builds every storefront from the current description", () => {
    expect(LOTS.length).toBeGreaterThan(55);
    expect(new Set(LOTS.map((l) => l.id)).size).toBe(LOTS.length);
    for (const l of LOTS) {
      expect(buildings.filter((b) => b.id === l.id), l.name).toHaveLength(1);
      expect(specs.get(l.id)?.massing, `${l.name}: run npm run build:broadway and build:specs`).toEqual(JSON.parse(JSON.stringify(BROADWAY_FITS[l.id]!.massing)));
    }
  });
  it("sets the Customs House wings behind the narrower Broadway front", () => {
    const lot = LOTS.find(l => l.id === "way/130905910")!;
    const [front, rear] = BROADWAY_FITS[lot.id]!.massing!.volumes;
    expect(front!.u[1] - front!.u[0]).toBeCloseTo(48);
    expect(rear!.u[1] - rear!.u[0]).toBeCloseTo(93);
    expect(front!.w[1]).toBeCloseTo(rear!.w[0]);
    expect(rear!.eave).toBeCloseTo(24.6);
    expect(lot.doors[0]!.x).toBe(24);
  });
  it("keeps First Baptist's two street portals and measured sanctuary height", () => {
    const mass = BROADWAY_FITS["way/464659519"]!.massing!;
    expect(mass.volumes[0]!.eave).toBeCloseTo(22.4);
    expect(mass.volumes[0]!.outline).toHaveLength(14);
    expect(mass.doors!.map(d => d.axis)).toEqual(["w", "u"]);
  });
  it("puts the Grand Lodge portico on Seventh and keeps the downhill windows rectangular", () => {
    const lot = LOTS.find(l => l.id === "way/402072582")!;
    expect(lot.doors).toHaveLength(0);
    expect(lot.flank?.at).toBe("left");
    expect(lot.flank?.doors?.map(d => d.x)).toEqual([9, 17, 25]);
    expect(lot.windows.some(w => w.arch)).toBe(false);
    const mass = BROADWAY_FITS[lot.id]!.massing!;
    expect(mass.volumes[0]!.eave).toBeCloseTo(29.1);
    const steps = mass.slabs!;
    expect(steps).toHaveLength(8);
    expect(steps[0]!.y0! + steps[0]!.h).toBeCloseTo(mass.doors![1]!.y! - 0.06);
  });
  it("keeps the Legends rear return on the Fifth Avenue half and both Broadway entrances open", () => {
    const lot = LOTS.find(l => l.id === "way/464661822")!;
    expect(lot.frontDepth).toBe(34);
    expect(lot.blocks).toContainEqual(expect.objectContaining({ x: [0, 10.38], back: [34, 39.2], top: 4.6 }));
    expect(lot.doors.map(d => d.name)).toEqual(["Legends Corner", "Legends Gifts"]);
    expect(lot.signs.find(s => s.art === "legendsBlade")?.y).toBeGreaterThan(2.4);
  });
  it("keeps Posty's paired arched tiers and canopy lettering clear of the 305 entry", () => {
    const lot = LOTS.find(l => l.id === "way/1343832629")!;
    for (const y of [5.06, 9.67]) expect(lot.windows.filter(w => w.round && w.y === y)).toHaveLength(6);
    const signs = lot.signs.filter(s => s.art === "postys");
    expect(signs).toHaveLength(2);
    expect(signs.every(s => s.y > lot.doors[0]!.h && !s.blade)).toBe(true);
    expect(lot.ops).toContainEqual(expect.objectContaining({ k: "deck", tone: "deckWood", umbrellas: { tone: "trimCream", n: 3 } }));
  });
  it("keeps the three Assembly entrances and the long Twelve Thirty balcony bays", () => {
    const block = LOTS.find(l => l.id === "way/828131424")!;
    const hallDoors = site(block.id).doors.filter(d => d.name === "Assembly Food Hall");
    expect(hallDoors).toHaveLength(3);
    for (const [x, back] of [[0, 30], [0, 52], [77.6, 30.8]] as const) {
      const [u, z] = lotAt(block, x, back);
      expect(hallDoors.some(d => Math.hypot(d.x-u,d.z-z) < .25)).toBe(true);
    }
    expect(block.windows.filter(w => w.x > 18 && w.y > 6 && w.w > 8)).toHaveLength(3);
  });
  it("sets The Place tower toward the lane and leaves its pool terrace clear", () => {
    const lot = LOTS.find(l => l.id === "way/828131426")!;
    const tower = lot.blocks!.find(b => b.y0 === lot.height)!;
    expect(tower.x).toEqual([19,44]);
    expect(tower.back[0]).toBeGreaterThan(27);
    expect(Math.max(...lot.blocks!.map(b => b.top))).toBe(113.5);
    const mesh = emptyMesh();
    placeTower(new Sculpt(mesh, [0,0,0]));
    expect(mesh.lamps?.positions.length).toBeGreaterThan(0);
    expect(mesh.positions.every(Number.isFinite)).toBe(true);
  });

  it("keeps the Apple corner transparent on both streets with a single centered entrance", () => {
    const lot = LOTS.find(l => l.id === "way/959201343")!;
    expect(lot.doors).toHaveLength(1);
    expect(lot.doors[0]?.x).toBe(lot.signs?.[0]?.x);
    const mesh = emptyMesh();
    appleNashville(new Sculpt(mesh, [0,0,0]));
    expect(mesh.glass?.indices).toHaveLength(12);
    expect(mesh.lamps?.positions.length).toBeGreaterThan(0);
  });

  it("keeps both 333 Commerce spires above the folded crown and lights the skyline at night", () => {
    const tower = LOTS.find(l => l.id === "way/130910785")!;
    expect(pointInPolygon(...lotAt(tower, 10, 85), buildings.find(b => b.id === tower.id)!.footprint)).toBe(false);
    expect(BROADWAY_FITS[tower.id]!.massing?.volumes[0]?.outline).toHaveLength(5);
    const mesh = emptyMesh();
    commerceTower(new Sculpt(mesh, [0,0,0]));
    const peaks = new Set<number>();
    let high = 0;
    for (let i = 1; i < mesh.positions.length; i += 3) {
      const y = mesh.positions[i]!;
      high = Math.max(high, y);
      if (y > 188) peaks.add(Math.round(mesh.positions[i-1]!));
    }
    expect(high).toBeCloseTo(188.1, 1);
    expect(peaks.size).toBe(2);
    expect(mesh.lamps?.indices.length).toBeGreaterThan(0);
  });
  it("keeps the Ryman's twin historic portals separate from the Fourth Avenue lobby", () => {
    const hall = LOTS.find(l => l.id === "way/130905906")!;
    expect(hall.flank?.at).toBe("left");
    expect(hall.flank?.doors).toHaveLength(2);
    expect(hall.flank?.windows.some(w => w.round && w.y > hall.height)).toBe(true);
    const lobby = LOTS.find(l => l.id === "way/464659484")!;
    expect(BROADWAY_FITS[hall.id]!.massing?.slabs?.filter(s => s.facadeGrade)).toHaveLength(6);
    expect(BROADWAY_FITS[lobby.id]!.massing?.slabs?.filter(s => s.facadeGrade)).toHaveLength(4);
    for (const lot of [hall, lobby]) {
      const walk = buildingWalkSurfaces([buildings.find(b => b.id === lot.id)!], specs, groundAt);
      for (const d of site(lot.id).doors.filter(d => d.name === "Ryman Auditorium").slice(lot === hall ? 1 : 0)) {
        const surface = (out: number) => walk(d.x + d.nx*out, d.z + d.nz*out);
        expect(d.y - surface(.08)).toBeCloseTo(.06, 1);
        for (let i = 1; i < (lot === hall ? 3 : 4); i++) {
          expect(surface(.08 + (i-1)*.4) - surface(.08 + i*.4)).toBeCloseTo(.15, 2);
        }
      }
    }
    expect(lobby.flank?.at).toBe("right");
    expect(lobby.flank?.doors).toHaveLength(3);
    expect(lobby.flank?.signs?.some(s => s.art === "rymanScreen")).toBe(true);
    expect(LOTS.find(l => l.id === "way/683968785")?.wall).toBe("glass");
  });
  it("keeps both end entrances and the full Second Avenue return at Whiskey River", () => {
    const lot = LOTS.find(l => l.id === "way/267480814")!;
    for (const y of [4.75, 8.53]) {
      expect(lot.windows.filter(w => w.y === y)).toHaveLength(5);
      expect(lot.flank?.windows.filter(w => w.y === y)).toHaveLength(7);
    }
    expect(lot.doors[0]!.x).toBeLessThan(5);
    expect(lot.doors[1]!.x).toBeGreaterThan(25);
    expect(lot.ops.filter(o => o.k === "awning")).toHaveLength(1);
    expect(BOLLARDS.filter(b => b.w > 0 && b.u >= lot.u[0] && b.u <= lot.u[1]).length).toBeGreaterThanOrEqual(12);
    const outline = buildings.find(b => b.id === lot.id)!.footprint;
    const lengths = outline.map(([x,z]) => Math.hypot(x - outline[0]![0], z - outline[0]![1]));
    expect(lengths.some(d => Math.abs(d - lot.depth) < .02)).toBe(true);
  });
  it("keeps Bootleggers Inn’s two upstairs windows visible above the recessed left entry", () => {
    const lot = LOTS.find(l => l.id === "way/464661769")!;
    const { windows } = tidyFace(lot.windows, lot.doors, lot.ops, lot.signs);
    const upstairs = windows.filter(w => w.y > 5);
    expect(upstairs).toHaveLength(2);
    expect(lot.signs.filter(s => s.art === "bootleggersNeon").map(s => s.x)).toEqual(upstairs.map(w => w.x));
    expect(lot.doors[0]!.back).toBe(lot.notch!.back);
    expect(lot.doors[0]!.x).toBeLessThan(3.4);
    expect(lot.signs.filter(s => s.art === "bootleggersBlade").map(s => s.only)).toEqual([1, -1]);
  });
  it("frames Goodnight Nashville's center entry with three bays and a river-side blade", () => {
    const lot = LOTS.find(l => l.id === "way/464661807")!;
    for (const y of [5.43, 8.54, 11.65, 14.76]) {
      const bays = lot.windows.filter(w => w.y === y);
      expect(bays).toHaveLength(3);
      expect(bays[1]!.x).toBe(lot.doors[0]!.x);
      expect(bays[1]!.w).toBeGreaterThan(bays[0]!.w);
    }
    const faces = lot.signs.filter(s => s.art === "goodnightBlade");
    expect(faces.map(s => s.only)).toEqual([1, -1]);
    expect(faces.every(s => s.x < lot.doors[0]!.x - lot.doors[0]!.w / 2)).toBe(true);
    expect(lot.flank?.at).toBe("left");
    expect(lot.flank?.windows).toHaveLength(9);
  });
  it("keeps the 219 Broadway entry in the left recess below the display panels", () => {
    const lot = LOTS.find(l => l.id === "way/1343827097")!;
    const door = lot.doors[0]!;
    expect(door.back).toBe(lot.notch!.back);
    expect(door.x + door.w / 2).toBeLessThan(2.84);
    expect(lot.signs).toHaveLength(3);
    const clutter = [...LANTERNS, ...PIECES.filter(p => p.kind === "trash")];
    expect(clutter.some(p => p.w > 0 && p.u > 149 && p.u < 156.2)).toBe(false);
    for (const sign of lot.signs) {
      expect(sign.y).toBeGreaterThan(door.h);
      expect(sign.y + sign.h).toBeLessThan(lot.notch!.h);
      expect(sign.out).toBeLessThan(0);
    }
    for (const y of [5.18, 8.75, 12.18]) expect(lot.windows.filter(w => w.y === y)).toHaveLength(3);
  });
  it("keeps 210 Broadway's entrance west of its star and flag sign", () => {
    const lot = LOTS.find(l => l.id === "way/464661037")!;
    const blade = lot.signs.find(s => s.art === "rivieraFlag")!;
    expect(lot.doors[0]!.x).toBeLessThan(blade.x);
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.windows.filter(w => w.cols === 3)).toHaveLength(2);
    expect(lot.blocks![0]!.back[0]).toBeGreaterThan(3);
  });
  it("supports the east Riviera terrace all the way to the rear bar", () => {
    const lot = LOTS.find(l => l.id === "way/464661052")!;
    const deck = lot.ops.find(o => o.k === "deck")!;
    expect(deck.to).toBe(lot.frontDepth);
    expect(deck.to).toBe(lot.blocks![0]!.back[0]);
    expect(lot.flank?.at).toBe("right");
    expect(lot.flank?.signs?.[0]?.art).toBe("rivieraMural");
  });
  it("keeps the Silver Dollar corner glazing, blade and both fire escape levels", () => {
    const l = LOTS.find(l => l.id === "way/465276080")!;
    expect(l.windows.filter(w => w.round)).toHaveLength(3);
    expect(l.flank?.windows.filter(w => w.y === 8.25)).toHaveLength(3);
    expect(l.signs[0]!.lines.join("")).toBe("HARDROCKCAFE");
    for (const y of [4.05, 8.25]) expect(l.ops.some(o => o.k === "box" && o.y + o.h === y && o.out === 1.32)).toBe(true);
  });
  it("distinguishes Rippy’s narrow annex from the open corner gallery", () => {
    const lot = LOTS.find(l => l.id === "way/464661773")!;
    expect(lot.windows.filter(w => w.y > 5)).toHaveLength(4);
    expect(lot.ops.some(o => o.k === "awning" && o.barrel && o.w >= 5.9)).toBe(true);
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 5.6, 14), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 5.6, 24), footprint)).toBe(false);
    expect(lot.signs[0]?.lines).toEqual(["Rippy's"]);
  });
  it("keeps Mellow Mushroom’s two-sided arrow, six windows and furnished roof", () => {
    const lot = LOTS.find(l => l.id === "way/464661772")!;
    expect(lot.signs.filter(s => s.art === "mellowBlade").map(s => s.only)).toEqual([1, -1]);
    expect(lot.windows.filter(w => w.y > 5)).toHaveLength(6);
    expect(lot.ops.filter(o => o.k === "umbrella")).toHaveLength(2);
    expect(lot.ops.some(o => o.k === "deck" && o.y === lot.height && o.rail === "ink")).toBe(true);
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 2, 34), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 8, 34), footprint)).toBe(false);
  });
  it("uses the renovated Boogie Bar at 419 Broadway with a rooftop and rear addition", () => {
    const lot = LOTS.find(l => l.id === "way/464661827")!;
    expect(lot.name).toContain("Boogie Bar");
    expect(lot.doors[0]?.name).toBe(lot.name);
    expect(lot.signs.some(s => s.art === "boogieBlade")).toBe(true);
    expect(lot.ops.some(o => o.k === "deck" && o.y === lot.height)).toBe(true);
    const { footprint, name } = buildings.find(b => b.id === lot.id)!;
    expect(name).toBe(lot.name);
    expect(pointInPolygon(...lotAt(lot, 3, 32), footprint)).toBe(true);
  });
  it("preserves the record shop’s grouped sash windows behind Adcock’s two-sided blade", () => {
    const lot = LOTS.find(l => l.id === "way/464661779")!;
    expect(lot.signs.filter(s => s.art === "recordShop").map(s => s.only)).toEqual([1, -1]);
    for (const y of [5.04, 9.36]) expect(lot.windows.filter(w => w.y === y && !w.arch)).toHaveLength(4);
    expect(lot.doors[0]!.x).toBeLessThan(2);
    expect(lot.blocks?.[0]?.top).toBe(15.5);
    expect(lot.ops.some(o => o.k === "deck" && o.y === lot.height)).toBe(true);
  });
  it("keeps Merchants’ Fourth Avenue blade, side windows and rear step", () => {
    const lot = LOTS.find(l => l.id === "way/289308914")!;
    expect(lot.signs.find(s => s.art === "merchantsBlade")?.x).toBeLessThan(1);
    expect(lot.flank?.windows.filter(w => w.y > 4)).toHaveLength(16);
    expect(lot.windows.filter(w => w.round)).toHaveLength(12);
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 11, 30), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 3, 30), footprint)).toBe(false);
  });
  it("keeps the Nashville Gifts blade above the playable side entry at 325 Broadway", () => {
    const lot = LOTS.find(l => l.id === "way/464661805")!;
    expect(lot.name).toContain("Nashville Gifts");
    expect(lot.doors[0]?.name).toBe("Honky Tonk Central");
    expect(lot.signs?.find(s => s.art === "nashvilleGiftsBlade")?.y).toBeGreaterThan(4);
    expect(lot.ops?.some(op => op.k === "tank")).toBe(false);
  });
  it("places Music City Showcase at 323 with a recessed shop door and three upper sashes", () => {
    const lot = LOTS.find(l => l.id === "way/464661801")!;
    expect(lot.name).toBe("Music City Showcase");
    expect(lot.doors).toHaveLength(1);
    expect(lot.doors[0]?.back).toBe(lot.notch?.back);
    expect(lot.doors[0]!.x).toBeLessThan(lot.blocks![0]!.x[0]);
    expect(lot.windows.filter(w => w.y > 4)).toHaveLength(3);
    expect(lot.signs.some(s => s.art === "musicCityShowcase")).toBe(true);
  });
  it("keeps the Betty Boots entrance recessed and its two-sided blade next to Showcase", () => {
    const lot = LOTS.find(l => l.id === "way/464661809")!;
    expect(lot.doors[0]!.back).toBeGreaterThan(0.5);
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.windows.filter(w => w.y > 2.7)).toHaveLength(3);
    expect(lot.ops.some(op => op.k === "awning")).toBe(false);
    expect(lot.signs.map(s => s.only).sort()).toEqual([-1, 1]);
    expect(lot.signs.every(s => s.art === "bettyBoots" && lotPoint(lot, s.x)[0] - lot.u[0] < 1)).toBe(true);
  });
  it("hangs the two-sided Brewhouse blade at the shared entry beside the west display", () => {
    const lot = LOTS.find(l => l.id === "way/464661783")!;
    expect(lot.windows.filter(w => w.y > 4)).toHaveLength(6);
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.doors[0]!.x).toBeLessThan(1);
    expect(lot.ops.some(op => op.k === "awning")).toBe(true);
    expect(lot.signs.map(s => s.only).sort()).toEqual([-1, 1]);
    expect(lot.signs.every(s => s.art === "brewBlade" && lot.u[1] - lotPoint(lot, s.x)[0] < 0.5)).toBe(true);
  });
  it("aligns the Brewhouse eaves across the sloped parcels and shares one blade", () => {
    const east = LOTS.find(l => l.id === "way/464661774")!;
    const west = LOTS.find(l => l.id === "way/464661783")!;
    const eave = (id: string) => Math.max(...site(id).meshes[0]!.positions.filter((_, i) => i % 3 === 1));
    expect(Math.abs(eave(east.id) - eave(west.id))).toBeLessThan(0.05);
    expect(east.windows.filter(w => w.y > 4)).toHaveLength(6);
    expect(east.doors[0]!.x).toBeGreaterThan(5.4);
    expect(east.doors[0]!.back).toBe(east.notch?.back);
    expect(east.signs.some(s => s.blade !== undefined)).toBe(false);
  });
  it("keeps the Cane’s corner entrance under the blade and the microphone on Third", () => {
    const lot = LOTS.find(l => l.id === "way/464661046")!;
    expect(lot.extra?.doors?.[0]?.face).toBe("W");
    expect(lot.flank?.at).toBe("left");
    expect(lot.flank?.signs?.some(s => s.art === "canesMic")).toBe(true);
    expect(lot.flank?.signs?.find(s => s.art === "canesBlade")?.y).toBeGreaterThan(lot.notch!.h);
    expect(lot.signs.find(s => s.art === "canesBadge" && s.blade)?.x).toBeCloseTo(7.87);
  });
  it("repeats Boot Country's neon panes above the recessed store entry", () => {
    const lot = LOTS.find(l => l.id === "way/465276088")!;
    expect(lot.doors[0]!.back).toBe(lot.notch!.back);
    expect(lot.signs.filter(s => s.art === "bootOffer")).toHaveLength(2);
    const sashes = lot.windows.filter(w => w.panes === "sash");
    expect(sashes).toHaveLength(6);
    for (const w of sashes) {
      expect(lot.signs.filter(s => s.x === w.x && s.y >= w.y && s.y + s.h <= w.y + w.h)).toHaveLength(2);
    }
  });
  it("keeps two displays beside the west Boot Barn entry and aligns the shared sign", () => {
    const west = LOTS.find(l => l.id === "way/465276089")!;
    const east = LOTS.find(l => l.id === "way/465276083")!;
    const displays = west.windows.filter(w => w.y < 1);
    expect(displays).toHaveLength(2);
    expect(displays.every(w => w.x > west.doors[0]!.x)).toBe(true);
    expect(west.windows.filter(w => w.y > 2.4 && w.y < 3.5).map(w => w.cols)).toEqual([2, 2, 2]);
    expect(west.windows.filter(w => w.panes === "sash")).toHaveLength(6);
    const words = lotSigns([west, east], id => buildings.find(b => b.id === id)?.footprint)
      .filter(p => p.sign.lines.length === 1 && ["BOOT", "BARN"].includes(p.sign.lines[0]!))
      .map(p => p.foot(groundAt) + p.sign.y);
    expect(words).toHaveLength(2);
    expect(Math.abs(words[0]! - words[1]!)).toBeLessThan(0.015);
    const sash = east.windows.filter(w => w.panes === "sash");
    expect(sash).toHaveLength(3);
    expect(sash[1]!.y).toBeGreaterThan(sash[0]!.y);
    const logo = east.signs.find(s => s.art === "barnMonogram")!;
    expect(logo.spin).toBeGreaterThan(0);
    expect(logo.x).toBeLessThan(sash[0]!.x);
  });
  it("keeps the annex blade between the shallow arches and the club door between flat bays", () => {
    const lot = LOTS.find(l => l.id === "way/464661770")!;
    const bays = lot.windows.filter(w => w.y < 1);
    expect(bays).toHaveLength(4);
    expect(bays.every(w => !w.arch)).toBe(true);
    expect(lot.doors[0]!.x).toBeCloseTo((bays[1]!.x + bays[2]!.x) / 2);
    const arches = lot.windows.filter(w => w.arch && w.y < 5);
    expect(arches).toHaveLength(4);
    const blade = lot.signs.find(s => s.art === "luckyAnnex")!;
    expect(blade.x).toBeGreaterThan(arches[0]!.x + arches[0]!.w/2);
    expect(blade.x).toBeLessThan(arches[1]!.x - arches[1]!.w/2);
  });
  it("centers the Big Time Boots entry and hangs its clock between the two right windows", () => {
    const lot = LOTS.find(l => l.id === "way/464661778")!;
    const door = lot.doors[0]!, displays = lot.windows.filter(w => w.y < 1);
    expect(door.x).toBeCloseTo((displays[0]!.x + displays[1]!.x) / 2);
    expect(door.back).toBe(lot.notch!.back);
    const upper = lot.windows.filter(w => w.y > 5);
    expect(upper).toHaveLength(3);
    const clock = lot.signs.find(s => s.art === "bootClock")!;
    expect(clock.x).toBeGreaterThan(upper[1]!.x + upper[1]!.w / 2);
    expect(clock.x).toBeLessThan(upper[2]!.x - upper[2]!.w / 2);
  });
  it("places the closed 416 Broadway entrance under the left arch and the display under the right", () => {
    const lot = LOTS.find(l => l.id === "way/464661765")!;
    expect(lot.name).toBe("Jack's Bar-B-Que (closed)");
    expect(buildings.find(b => b.id === lot.id)?.name).toBe(lot.name);
    expect(lot.doors[0]!.name).toBe(lot.name);
    expect(lot.closed).toBe(true);
    expect(lot.doors).toHaveLength(1);
    const [display, left, right] = lot.windows;
    expect(lot.doors[0]!.x).toBe(left!.x);
    expect(lot.doors[0]!.back).toBe(lot.notch!.back);
    expect(display!.x).toBe(right!.x);
    expect(lot.windows.every(w => w.round && w.arch === w.w / 2)).toBe(true);
  });
  it("keeps the closed Second Fiddle blade clear of the canopy and anchors the rear shade", () => {
    const lot = LOTS.find(l => l.id === "way/464661799")!;
    expect(lot.closed).toBe(true);
    expect(lot.signs.find(s => s.art === "fiddleBlade")?.y).toBeGreaterThan(3.87);
    const shade = lot.ops.find(op => op.k === "awning");
    expect(shade?.out).toBeCloseTo(3.2 - lot.frontDepth!);
    expect(lot.doors[0]!.back).toBe(lot.notch!.back);
  });
  it("keeps the Whiskey Bent entry recessed between the displays and the barrel blade above", () => {
    const lot = LOTS.find(l => l.id === "way/465276108")!;
    const [left, right] = lot.windows.filter(w => w.y < 1);
    expect(lot.doors[0]!.x).toBeCloseTo((left!.x + right!.x) / 2);
    expect(lot.doors[0]!.back).toBe(lot.notch!.back);
    expect(lot.windows.filter(w => w.panes === "sash")).toHaveLength(6);
    expect(lot.signs.find(s => s.art === "bentBlade")?.y).toBeGreaterThan(4.5);
  });
  it("centers the candy shop door between its displays without moving the Casa Rosa entry", () => {
    const lot = LOTS.find(l => l.id === "way/465276098")!;
    const [left, right] = lot.windows.filter(w => w.y < 1);
    expect(lot.doors[0]!.x).toBeCloseTo((left!.x + right!.x) / 2);
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.doors[1]!.x).toBe(7.7);
    expect(lot.signs.find(s => s.art === "candyBlade")).toMatchObject({ shape: "oval", w: 2.25, h: 2.25 });
  });
  it("keeps Kane Brown’s paired sash windows and covered rooftop bar", () => {
    const lot = LOTS.find(l => l.id === "way/465276072")!;
    for (const y of [4.85, 8.58]) {
      expect(lot.windows.filter(w => w.y === y && w.cols === 2 && w.panes === "sash")).toHaveLength(3);
    }
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.blocks![0]!.top).toBe(15.9);
    expect(lot.ops).toContainEqual(expect.objectContaining({ k: "deck", tone: "deckWood", y: lot.height }));
    expect(lot.ops).toContainEqual(expect.objectContaining({ k: "box", out: -8, back: 10, y: 15.42 }));
  });
  it("extends Tin Roof behind 314 and keeps its recessed right-hand entry clear", () => {
    const lot = LOTS.find(l => l.id === "way/465276085")!;
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 17, 38), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 17, 24), footprint)).toBe(false);
    expect(lot.doors[0]!.x).toBeGreaterThan(5.4);
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.windows.filter(w => w.arch)).toHaveLength(3);
    expect(lot.ops.some(o => o.k === "deck" && o.y === lot.height)).toBe(true);
  });
  it("keeps Rippy’s open gallery under one roof and both street signs above the doors", () => {
    const lot = LOTS.find(l => l.id === "way/464661795")!;
    expect(lot.galleryFloor).toBe(4.55);
    expect(lot.blocks).toContainEqual(expect.objectContaining({ y0: 9.78, top: 10.3 }));
    expect(lot.doors[0]!.x).toBeGreaterThan(10);
    for (const face of [lot, lot.flank!]) {
      expect(face.windows.every(w => w.y + w.h < lot.galleryFloor!)).toBe(true);
      expect(face.signs?.find(s => s.art === "rippysBlade")?.y).toBeGreaterThan(3);
    }
  });
  it("preserves Margaritaville’s stepped rear wall and recessed Broadway entry", () => {
    const lot = LOTS.find(l => l.id === "way/267480813")!;
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 12, 40), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 16, 39), footprint)).toBe(false);
    expect(lot.notch?.back).toBe(0.65);
    expect(lot.doors[0]!.back).toBe(lot.notch?.back);
    expect(lot.windows.filter(w => w.arch)).toHaveLength(12);
  });
  it("extends Friends in Low Places to the rear alley and keeps both glass bands", () => {
    const lot = LOTS.find(l => l.id === "way/289308915")!;
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 9, 50.9), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 9, 51.3), footprint)).toBe(false);
    for (const y of [4.55, 7.65]) expect(lot.windows.filter(w => w.y === y)).toHaveLength(8);
    expect(lot.signs.filter(s => s.art === "friendsBlade").map(s => s.only)).toEqual([1,-1]);
  });
  it("keeps the Acme mural clear of First Avenue windows and the side door under its fanlight", () => {
    const lot = LOTS.find(l => l.id === "way/267485084")!, side = lot.flank!;
    const mural = side.signs!.find(s => s.art === "acmeMural")!;
    expect(side.at).toBe("left");
    expect(side.windows.every(w => w.x - w.w/2 > mural.x + mural.w/2)).toBe(true);
    expect(side.windows.some(w => w.x === side.doors![0]!.x && w.arch)).toBe(true);
    expect(lot.windows.filter(w => w.arch)).toHaveLength(6);
  });
  it("puts AJ’s blade on the yellow frontage and keeps the terrace below the rear roof", () => {
    const lot = LOTS.find(l => l.id === "way/464661793")!;
    expect(lot.signs.find(s => s.art === "ajBlade" && s.blade)?.x).toBeLessThan(7);
    expect(lot.blocks).toContainEqual(expect.objectContaining({ top: 17.6, back: [11, 30.5] }));
    expect(lot.ops).toContainEqual(expect.objectContaining({ k: "deck", y: lot.height, to: 11 }));
    expect(lot.doors).toHaveLength(2);
  });
  it("keeps Layla’s entrance left of the counter and reaches the rear lot line", () => {
    const lot = LOTS.find(l => l.id === "way/464661768")!;
    expect(lot.doors[0]!.x).toBeCloseTo(1.14);
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 3, 37), footprint)).toBe(true);
  });
  it("keeps Nudie's paired sashes and steps the rear wall clear of its neighbor", () => {
    const lot = LOTS.find(l => l.id === "way/471355064")!;
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 3.8, 48.5), footprint)).toBe(true);
    expect(pointInPolygon(...lotAt(lot, 0.1, 47), footprint)).toBe(false);
    for (const y of [4.76, 7.86]) expect(lot.windows.filter(w => w.y === y)).toHaveLength(6);
    expect(lot.ops.filter(op => op.k === "umbrella")).toHaveLength(3);
  });
  it("places the stained glass over both middle rows at Chief's", () => {
    const lot = LOTS.find(l => l.id === "way/465276079")!;
    const glass = lot.signs.filter(s => s.art === "chiefRose" || s.art === "chiefGlass");
    expect(glass).toHaveLength(20);
    for (const y of [4.9,8.5,12.4,16.3]) {
      const row = lot.windows.filter(w => w.y === y);
      expect(row).toHaveLength(10);
      for (const w of row) {
        expect(glass.some(g => g.x === w.x && g.y > y && g.y + g.h < y + w.h)).toBe(y === 8.5 || y === 12.4);
      }
    }
  });
  it("preserves the Whiskey Row rear cutout and entries on both streets", () => {
    const lot = LOTS.find(l => l.id === "way/464661811")!;
    const { footprint } = buildings.find(b => b.id === lot.id)!;
    expect(pointInPolygon(...lotAt(lot, 4, 22), footprint)).toBe(false);
    expect(pointInPolygon(...lotAt(lot, 11, 22), footprint)).toBe(true);
    const doors = site(lot.id).doors;
    for (const [x, back] of [[7.4, 0], [14, 0], [15.3, 1.38], [15.3, 16]] as const) {
      const [a, b] = lotAt(lot, x, back);
      expect(doors.some(d => Math.hypot(d.x - a, d.z - b) < 0.2)).toBe(true);
    }
  });
  it("keeps the Lookout entry on Third and the three Ole Red steps on Broadway", () => {
    const lot = LOTS.find(l => l.id === "way/465276096")!;
    const building = buildings.find(b => b.id === lot.id)!;
    const doors = site(lot.id).doors;
    const side = doors.find(d => d.name === "The Lookout at Ole Red")!;
    const [x,z] = lotAt(lot, 18, 26.5);
    expect(Math.hypot(side.x - x, side.z - z)).toBeLessThan(0.2);
    expect(doors.filter(d => d.name === "Ole Red")).toHaveLength(2);
    const walk = buildingWalkSurfaces([building], specs, groundAt);
    const steps = [-0.92, -0.56, -0.2].map(back => walk(...lotAt(lot, 14.42, back)));
    expect(steps[1]! - steps[0]!).toBeCloseTo(0.16, 2);
    expect(steps[2]! - steps[1]!).toBeCloseTo(0.16, 2);
  });
  it("climbs the five treads on the rounded bank corner at Luke's", () => {
    const lot = LOTS.find(l => l.id === "way/464661828")!, r = lot.frontLeftRadius!;
    const building = buildings.find(b => b.id === lot.id)!;
    const walk = buildingWalkSurfaces([building], specs, groundAt);
    const [door] = site(lot.id).doors;
    const top = lotAt(lot, 1.01, 1.01);
    expect(Math.hypot(door!.x - top[0], door!.z - top[1])).toBeLessThan(0.16);
    let last = 0;
    for (let i = 0; i < 5; i++) {
      const d = r - (r + 1.35 - i * 0.29) * Math.SQRT1_2;
      const point = lotAt(lot, d, d), y = walk(...point);
      expect(pointInPolygon(...point, building.footprint)).toBe(false);
      expect(Number.isFinite(y)).toBe(true);
      if (i) expect(y - last).toBeCloseTo(0.15, 2);
      last = y;
    }
  });
  it("keeps Third Avenue glazed on both sides of Kid Rock's door and the blade readable both ways", () => {
    const lot = LOTS.find(l => l.id === "way/1343827098")!, side = lot.flank!;
    const door = side.doors![0]!, displays = side.windows.filter(w => w.y < 2);
    expect(displays.some(w => w.x < door.x)).toBe(true);
    expect(displays.some(w => w.x > door.x)).toBe(true);
    for (const w of displays) expect(Math.abs(w.x - door.x)).toBeGreaterThan((w.w + door.w) / 2);
    const faces = lot.signs.filter(s => s.art === "kidBlade");
    expect(faces.map(s => s.only).sort()).toEqual([-1, 1]);
    expect(faces.filter(s => s.flip)).toHaveLength(1);
  });
  it("keeps The Stage's paired display windows between the two street entrances after sign placement", () => {
    const lot = LOTS.find(l => l.id === "way/464661803")!;
    const { windows } = tidyFace(lot.windows, lot.doors, lot.ops, lot.signs);
    const displays = windows.filter(w => w.y < 2);
    expect(lot.doors).toHaveLength(2);
    expect(displays).toHaveLength(4);
    for (const x of [4, 8]) {
      expect(displays.filter(w => Math.abs(w.x - x) < 2)).toHaveLength(2);
    }
    expect(lot.doors.some(d => d.x < 2)).toBe(true);
    expect(lot.doors.some(d => d.x > 10)).toBe(true);
    const paving = specs.get(lot.id)?.massing?.groundPaint;
    expect(paving?.filter(p => p.tone === "iron" && p.layer > 1)).toHaveLength(2);
  });
  it("keeps neighbours apart", () => {
    for (const a of LOTS) for (const b of LOTS) if (a !== b && a.side === b.side && Math.abs((a.front ?? 0) - (b.front ?? 0)) < 5) expect(a.u[1] <= b.u[0] + 0.02 || b.u[1] <= a.u[0] + 0.02, `${a.name} and ${b.name}`).toBe(true);
  });
  it("falls toward the river the way the real street does", () => {
    const y = (u: number): number => groundAt(...street(u, 0));
    expect(y(-450) - y(280)).toBeGreaterThan(20);
    for (let u = -450; u < 280; u += 10) expect(Math.abs(y(u) - y(u + 10)) / 10, `slope at ${u}`).toBeLessThan(0.09);
  });
});

describe.each(LOTS.map((l) => ({ name: `${l.name} (${l.id})`, l })))("$name", ({ l }) => {
  const doors = site(l.id).doors;
  it("has a door that opens onto the ground in front of it", () => {
    expect(doors.length).toBe(l.doors.length + (l.flank?.doors?.length ?? 0) + (l.extra?.doors?.length ?? 0));
    const deck = l.ops.find((o): o is Extract<Op, { k: "deck" }> => o.k === "deck");
    const entranceFloor = l.flank?.stairs ? buildingWalkSurfaces([buildings.find(b => b.id === l.id)!], specs, groundAt) : groundAt;
    for (const d of doors) {
      const up = (l.extra?.doors ?? []).find((q) => q.name === d.name && (q.y ?? 0) > 4); // a door onto a roof deck
      if (up) { expect(Math.abs(up.y! - deck!.y), `${d.name} above the deck`).toBeLessThan(0.3); continue; }
      const out: P = [d.x + d.nx * 0.9, d.z + d.nz * 0.9], step = d.y - Math.max(groundAt(...out), entranceFloor(...out));
      expect(step, `${d.name} above the sidewalk`).toBeLessThan(0.45);
      expect(step, `${d.name} under the sidewalk`).toBeGreaterThan(-0.25);
      const n = l.notch, cut = n && [lotAt(l, n.x[0], 0), lotAt(l, n.x[1], 0), lotAt(l, n.x[1], n.back), lotAt(l, n.x[0], n.back)];
      if (cut && pointInPolygon(...out, cut)) continue; // under the floors above, in the piece cut out of the ground floor
      expect(buildings.filter((b) => pointInPolygon(...out, b.footprint)).map((b) => b.name ?? b.id), `${d.name} is walled in`).toEqual([]);
    }
  });
  it("leaves its doors and windows uncovered", () => {
    const faces = [{ doors: l.doors, windows: l.windows, ops: l.ops, signs: l.signs }, ...(l.flank ? [{ doors: l.flank.doors ?? [], windows: l.flank.windows, ops: l.flank.ops ?? [], signs: l.flank.signs ?? [] }] : [])];
    for (const f of faces) {
      const boards = f.ops.filter((o): o is Extract<Op, { k: "box" }> => o.k === "box" && o.out > 0.08).map((o) => ({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y, y1: o.y + o.h, out: o.out }));
      for (const d of f.doors) for (const b of boards) expect(covered({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, y0: d.y ?? 0, y1: (d.y ?? 0) + d.h }, b), `door at ${d.x}`).toBeLessThan(0.1);
      for (const w of f.windows) for (const b of boards) expect(covered({ x0: w.x - w.w / 2, x1: w.x + w.w / 2, y0: w.y, y1: w.y + w.h }, b), `window at ${w.x}, ${w.y}`).toBeLessThan(0.25);
      for (const s of f.signs) if (s.blade === undefined) for (const b of boards) if (b.out >= (s.out ?? 0.14) + CONFIG.broadway.signs.proud) expect(covered({ x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y, y1: s.y + s.h }, b), `sign ${s.lines[0]}`).toBeLessThan(0.1);
    }
    expect(lostWindows(l.id)).toEqual([]);
  });
  it("hangs nothing at head height over the sidewalk", () => {
    for (const s of l.signs) if (s.blade !== undefined) expect(s.y, s.lines.join(" ")).toBeGreaterThan(2.1);
    for (const o of l.ops) if (o.k === "awning" && o.out > 0) expect(o.y).toBeGreaterThan(1.99);
  });
  it("can be walked up to", () => {
    const flank = l.doors.length ? undefined : l.flank;
    const entrances = flank?.doors ?? l.doors;
    expect(entrances.length).toBeGreaterThan(0);
    const approach = (x: number, distance: number) => flank
      ? lotAt(l, flank.at === "left" ? -distance : l.u[1] - l.u[0] + distance, x)
      : lotAt(l, x, -distance);
    const front = entrances.map(d => approach(d.x, 0.75));
    const start = approach(entrances[0]!.x, flank ? 3.8 : 1.9), box = boxAround([...front, start], 3);
    const near = LOTS.filter((q) => q.side === l.side && q.u[1] > l.u[0] - 4 && q.u[0] < l.u[1] + 4), grid = new WalkGrid(box, [...near.flatMap((q) => site(q.id).meshes), ...furniture], groundAt, posts(box)), reached = grid.reach(start, R);
    expect(reached.size, "stands on the sidewalk").toBeGreaterThan(0);
    expect(entrances.filter((_, i) => grid.at(reached, front[i]!, 0.3) === null).map((d) => `door at ${d.x}`)).toEqual([]);
  });
});

describe("the sidewalks", () => {
  const blocks = CROSS.slice(1, -1).map((c, i) => [c.u + c.half + 2.5, CROSS[i + 2]!.u - CROSS[i + 2]!.half - 2.5] as const);
  it.each(blocks.flatMap(([a, b]) => ([["N", -1], ["S", 1]] as const).map(([side, s]) => ({ name: `${side} side from ${Math.round(a)} to ${Math.round(b)}`, a, b, side, s }))))("are open two abreast on the $name", ({ a, b, side, s }) => {
    const wall = (u: number): number => Math.min(16, ...LOTS.filter((l) => l.side === side && l.u[0] <= u + 1 && l.u[1] >= u - 1).map((l) => Math.abs(l.front ?? 16.1))), c = (u: number): number => Math.abs(curbsAt(u)[side === "N" ? 0 : 1]);
    const w = (u: number): number => s * (c(u) + (wall(u) - c(u)) * 0.6), from = street(a, w(a)), to = street(b, w(b)), box = boxAround([from, to], 3.5);
    const near = LOTS.filter((q) => q.side === side && q.u[1] > a - 4 && q.u[0] < b + 4), grid = new WalkGrid(box, [...near.flatMap((q) => site(q.id).meshes), ...furniture], groundAt, posts(box));
    expect(grid.at(grid.reach(from, WIDE), to, 0.6)).not.toBeNull();
  });
});

describe("street furniture", () => {
  const all = [...LANTERNS, ...BOLLARDS, ...PIECES];
  it("stands on mapped ground, off the roadway and out of the buildings", () => {
    for (const p of all) {
      const { x, z } = place(p), [n, s] = curbsAt(p.u);
      expect(onGround([x, z]), `${p.u}, ${p.w}`).toBe(true);
      if (p.u < 290) expect(p.w < n || p.w > s, `${"kind" in p ? p.kind : "post"} at ${p.u} is in the street`).toBe(true);
      expect(buildings.some((b) => pointInPolygon(x, z, b.footprint)), `${"kind" in p ? p.kind : "post"} at ${p.u}, ${p.w}`).toBe(false);
    }
    for (const t of broadwayTrees()) expect(buildings.some((b) => pointInPolygon(t.x, t.z, b.footprint))).toBe(false);
    expect(broadwayLamps()).toHaveLength(LANTERNS.length);
  });
  it("keeps carts, boxes and lanterns away from the doors", () => {
    for (const l of LANTERNS) expect(clearOfDoor(l.u, l.side, 0.8), `lantern at ${l.u}`).toBe(true);
    for (const p of PIECES) if (Math.abs(p.w) < 16 && p.u < 280 && p.u > -270) expect(clearOfDoor(p.u, p.w < 0 ? "N" : "S", 0.5), `${p.kind} at ${p.u}`).toBe(true);
  });
  it("runs the river railing as one line on mapped ground", () => {
    for (const [u, w] of RIVER_WALL) expect(onGround(street(u, w)), `${u}, ${w}`).toBe(true);
    expect(crossings([RIVER_WALL.map(([u, w]) => street(u, w))])).toEqual([]);
  });
});

describe("the shuttle", () => {
  it("offers the other district on the map and lands at its shuttle exit in both directions", () => {
    for (const from of STOPS) {
      const to = mapShuttle(from.at.x);
      expect(to.id).toBe(from.to);
      expect(mapShuttle(to.arrive.x)).toBe(from);
    }
  });
  it("has each stop on its own district's map, by name and where it stands", () => {
    for (const s of STOPS) {
      expect(shuttleMarks(s.id === "broadway")).toEqual([{ id: `shuttle:${s.id}`, name: s.name, x: s.at.x, z: s.at.z }]);
      expect(isShuttleMark(s.name)).toBe(true);
    }
    expect(isShuttleMark("Kirkland Hall")).toBe(false);
  });
  it("joins campus and Broadway both ways, and sets you down in the open", () => {
    expect(STOPS.map((s) => s.to)).toEqual(["broadway", "campus"]);
    for (const s of STOPS) {
      expect(STOPS.find((q) => q.id === s.to)!.id).not.toBe(s.id);
      expect(downtown(s.at.x)).toBe(s.id === "broadway");
      expect(stopNear(s.at.x + 1, s.at.z)).toBe(s);
      const { x, z, yaw } = s.bus!, door = [x + Math.cos(yaw) * 2 + Math.sin(yaw) * 2.2, z - Math.sin(yaw) * 2 + Math.cos(yaw) * 2.2] as const;
      expect(stopNear(...door), "beside the waiting bus, at its door").toBe(s);
      expect(stopNear(s.arrive.x, s.arrive.z), "you step off clear of the prompt").toBeUndefined();
      expect(Math.hypot(s.arrive.x - s.at.x, s.arrive.z - s.at.z)).toBeLessThan(12);
    }
    expect(Math.hypot(STOPS[0]!.at.x, STOPS[0]!.at.z), "on campus, by Kirkland Hall").toBeLessThan(100);
    const { x, z } = STOPS[1]!.arrive;
    expect(onGround([x, z])).toBe(true);
    expect(buildings.some((b) => pointInPolygon(x, z, b.footprint))).toBe(false);
  });
});

describe("signs", () => {
  const signs = allSigns((id) => buildings.find((b) => b.id === id)?.footprint), designs = [...new Set(signs.map((s) => s.sign))], slots = packSigns(designs);
  it("fit on at most three sheets without overlapping", () => {
    expect(Math.max(...slots.map((s) => s.sheet))).toBeLessThan(3);
    for (const [i, a] of slots.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(CONFIG.broadway.signs.atlas); expect(a.y + a.h).toBeLessThanOrEqual(CONFIG.broadway.signs.atlas);
      for (const b of slots.slice(i + 1)) expect(a.sheet !== b.sheet || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    }
  });
  it("use a texture no bigger than the signs on it", () => {
    for (const k of new Set(slots.map((s) => s.sheet))) {
      const [w, h] = sheetSize(slots, k), on = slots.filter((s) => s.sheet === k);
      expect(on.every((s) => s.x + s.w <= w && s.y + s.h <= h)).toBe(true);
      expect(w - Math.max(...on.map((s) => s.x + s.w)) + h - Math.max(...on.map((s) => s.y + s.h))).toBeLessThan(4);
    }
    expect(sheetSize([{ x: 0, y: 0, w: 101, h: 33, sheet: 0 }], 0)).toEqual([102, 34]);
  });
  it("name every open place on its own front", () => {
    for (const l of LOTS) if (!l.closed && Math.abs(l.front ?? 16) < 24) expect(l.signs.length + (l.flank?.signs?.length ?? 0), l.name).toBeGreaterThan(0);
  });
});

describe("tidyFace", () => {
  const board = { k: "box", x: 5, y: 0, w: 10, h: 4, out: 0.3, tone: "cream" } as const, door = { x: 5, w: 2, h: 2.6 };
  it("cuts a door out of the board in front of it", () => {
    const { ops } = tidyFace([], [door], [board], []);
    expect(ops.length).toBeGreaterThan(1);
    const area = ops.reduce((s, o) => s + (o.k === "box" ? o.w * o.h : 0), 0);
    expect(area).toBeLessThan(40 - 5);
    expect(area).toBeGreaterThan(40 - 8);
  });
  it("leaves a board alone when the opening is elsewhere", () => expect(cut({ ...board }, { x0: 20, x1: 22, y0: 0, y1: 2 })).toHaveLength(1));
  it("narrows a window beside a door instead of losing it", () => {
    const { windows } = tidyFace([{ x: 3.4, y: 0.5, w: 2, h: 2 }], [door], [], []);
    expect(windows).toHaveLength(1);
    expect(windows[0]!.x + windows[0]!.w / 2).toBeLessThan(4);
  });
});

describe("materials in the detailed graphics style", () => {
  it("knows what the trim is made of", () => {
    expect(["red", "white", "deckWood", "steel", "ink", "awningRed", "turf"].map(broadwaySurface)).toEqual(["brick", "brick", "wood", "metal", "plaster", "plaster", "grass"]);
    const at = campusLookup(), [r, g, b] = CONFIG.broadway.tones.plank!;
    expect(at(r, g, b)).toBe(layerOf("wood"));
  });
});

describe("the pedestrian bridge", () => {
  const w = (BRIDGE.w[0] + BRIDGE.w[1]) / 2;
  it("rises gently enough to walk and clears the streets under it", () => {
    for (let u = 132; u < 344; u += 2) expect(Math.abs(bridgeDeck(u + 1)! - bridgeDeck(u)!)).toBeLessThan(0.14);
    for (const u of [204.5, 288]) expect(bridgeDeck(u)! - groundAt(...street(u, w))).toBeGreaterThan(5);
    expect(bridgeDeck(100)).toBeNull();
    expect(Math.abs(bridgeDeck(131)! - groundAt(...street(130, w)))).toBeLessThan(0.35);
    for (const u of BRIDGE.piers) for (const c of CROSS) expect(Math.abs(u - c.u), `pier at ${u} in ${c.name}`).toBeGreaterThan(c.half + 1);
  });
  it("can be walked from the ground out to the barrier and no farther", () => {
    const deck = bridgeMesh(groundAt), from = street(126, w), stops = [150, 185, 230, 280, 339].map((u) => street(u, w)), box = boxAround([from, ...stops, street(346, w)], 2), reached = new WalkGrid(box, [deck], groundAt).reach(from, WIDE, 0.3), grid = new WalkGrid(box, [], groundAt);
    for (const [i, p] of stops.entries()) expect(grid.at(reached, p), `deck stop ${i}`).toBeCloseTo(bridgeDeck([150, 185, 230, 280, 339][i]!)!, 0);
    expect(grid.at(reached, street(344.5, w)) ?? -99, "past the barrier there is only the bank below").toBeLessThan(bridgeDeck(344)! - 5);
    expect(buildings.filter((b) => b.footprint.some(([x, z]) => { const [u, v] = toStreet(x, z); return u > 128 && u < 346 && v > BRIDGE.w[0] - 1 && v < BRIDGE.w[1] + 1; })).map((b) => b.id)).toEqual([]);
  });
});

describe("the corners", () => {
  const roads = JSON.parse(readFileSync("public/world/roads.json", "utf8")) as RoadsJson, here = roads.junctions.filter((j) => downtown(j.x));
  it("paint every stop line on Broadway between the middle line and the curb", () => {
    let seen = 0;
    for (const j of here) for (const a of j.arms) if (a.name === "Broadway" && toStreet(j.x, j.z)[0] > EXTENT.u[0]) { // the curb scan starts there, the corner before it is in road-buildings.test.ts
      const bar = stopBars([{ ...j, arms: [a] } as never])[0];
      if (!bar) continue;
      const ends = [-1, 1].map((k) => toStreet(bar.x + bar.dz * bar.half * k, bar.z - bar.dx * bar.half * k)[1]), [n, s] = curbsAt(toStreet(bar.x, bar.z)[0]);
      seen++;
      expect(Math.min(...ends), `${j.name}`).toBeGreaterThan(n - 0.3); expect(Math.max(...ends), `${j.name}`).toBeLessThan(s + 0.3);
      expect(Math.max(...ends) - Math.min(...ends), "one direction only").toBeLessThan((s - n) / 2 + 0.8);
    }
    expect(seen).toBeGreaterThan(10);
  });
  it("keep the avenues' stop lines on the avenues", () => {
    const on = roadTest(paths.filter((p) => p.kind === "road" && !p.area) as never);
    for (const j of here) if (/^Broadway \//.test(j.name)) for (const bar of stopBars([j as never])) expect(on(bar.x, bar.z), `${j.name} at ${toStreet(bar.x, bar.z).map(Math.round).join()}`).toBe(true);
  });
});
