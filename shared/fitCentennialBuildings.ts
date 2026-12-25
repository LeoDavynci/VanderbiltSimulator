import type { CentennialPart, FittedDoor, Override, Slab, SlabTone } from "./buildingSpecs";
import { EVENT_PAVILION } from "./centennialPark";
import { toGrid } from "./grid";
import { exterior, site } from "./siteFit";

// Centennial Park buildings, refitted Dec 2026 from Google Earth (Oct 2025), the satellite view and visitor photos. Every source is
// listed in docs/centennial-park.md. The open pavilions, the bandshell and the cafe have their own mesh code (Massing.centennial).
const at = (grid: number, x: number, z: number) => { const [u, w] = toGrid(grid, x, z); return { ...site(grid, u, w), u, w }; };

/** A building drawn by src/world/centennialBuildings.ts, with its doors in the part's own frame. */
function part(kind: CentennialPart["kind"], recipe: string, grid: number, x: number, z: number, doors: FittedDoor[]): Override {
  const p = at(grid, x, z);
  return { ...exterior(recipe, "F7", "stone", 1, { grid, volumes: [], baseH: 0, centennial: { kind, u: p.u, w: p.w }, doors: doors.map((d) => ({ ...d, u: p.u + d.u, w: p.w + d.w })) }), confidence: "high", needsPhoto: false };
}
/** Open shelters have no door to draw and nothing to enter: only a doorstep for the map. */
const doorstep = (u: number, w: number, y: number, flip = false): FittedDoor => ({ u, w, y, width: 1.8, height: 2.1, flip, visual: false, openAir: true });

const studios = at(55.6, -942.6, -75.5), art = at(71.4, -897.9, 520.1), store = at(71.4, -922.7, 529.9), police = at(116.2, -1236, 249.15), pump = at(62.6, -876.5, 363.6), shed = at(35, -728.4, 127.2);
const box = (p: ReturnType<typeof at>, a: number, b: number, c: number, d: number, y0: number, h: number, tone: SlabTone): Slab => ({ ...p.bounds(a, b, c, d), y0, h, tone });
const fitted = (o: Override): Override => ({ ...o, confidence: "medium", needsPhoto: false });

const studiosMain = studios.entry("north", [20.4, -1], 0.42, [[31, -1]], 2.8, 2.5, 3), studiosEnd = studios.entry("east", [8, 28], 0.2, [[8, 33]], 2.4, 2.5, 2.6);

export const CENTENNIAL_BUILDINGS: Record<string, Override> = {
  [EVENT_PAVILION.id]: part("eventPavilion", "centennial-event-pavilion", EVENT_PAVILION.grid, EVENT_PAVILION.x, EVENT_PAVILION.z, [doorstep(-19.4, 0, 1.2, true), { ...doorstep(-4.4, -9, 1.2, true), axis: "w" }]),
  "way/633664647": part("picnicPavilion", "centennial-pavilion", 90, -932.9, -159.3, [doorstep(13, 0, 0.24)]),
  "way/490448840": part("croquetCafe", "croquet-cafe", 161, -1161.9, 331.2, [
    { u: 1.3, w: -5.25, axis: "w", flip: true, y: 0.08, width: 1.5, height: 2.2, glazed: true, storefront: true }, // counter side, by the prow as in the 2026 photo
    { u: -2.6, w: 5.25, axis: "w", y: 0.08, width: 1.9, height: 2.2, glazed: true, storefront: true }, // out to the patio
  ]),
  "way/469868216": part("bandshell", "amphitheatre", 329, -709.7, 98.3, [
    doorstep(6.4, 0, 0), { u: -10.05, w: 2.4, y: 0.35, flip: true, width: 1.1, height: 2.1, paint: "black", name: "Bandshell dressing rooms" },
  ]),
  "way/633663546": part("gazebo", "lake-gazebo", 0, -839.5, 361.2, [doorstep(2.9, 0, 0.16)]),

  // Brick dance studios: a long flat brown roof on 27th and the taller gym behind under a shallow grey metal gable.
  "way/544658963": fitted(exterior("centennial-performing-arts", "F8", "brick_red", 1, {
    baseH: 0,
    // Main doors face the paved forecourt on 27th Avenue; the south end has a second pair by the car park.
    ...studiosMain, doors: [...studiosMain.doors!, ...studiosEnd.doors!], walks: studiosEnd.walks!,
    pavements: [{ points: ([[20.5, -5.4], [28.6, -5.4], [28.6, 3.4], [20.5, 3.4]] as [number, number][]).map(studios.point), tone: "patio" }],
    volumes: [
      studios.flat(0.8, 20.4, -21.8, 28, 4.5, { roofColor: "recBrown", solidWall: "brick" }),
      { ...studios.flat(-23.7, 0.8, -14.3, 8.1, 5.9), roof: "gable", ridge: 1.7, ridgeAlong: "u", roofColor: "ingramMetal", solidWall: "brick", smoothRoof: true },
      studios.plant(6, 9, 10, 13, 4.5, 5.6), studios.plant(11, 13, 14, 16.5, 4.5, 5.4),
      studios.flat(-1.2, 0.8, 8.1, 9.6, 7.6, { solidWall: "brickDeep" }),
    ],
    slabs: [
      ...studiosMain.slabs!, ...studiosEnd.slabs!,
      // White fascia, a limestone sill course and the ribbon windows on the 27th Avenue side; piers down the gym wall.
      box(studios, 0.7, 20.5, 27.95, 28.12, 4.1, 0.42, "white"), box(studios, 20.35, 20.55, -21.9, 28.1, 4.1, 0.42, "white"), box(studios, 0.7, 20.5, -21.95, -21.75, 4.1, 0.42, "white"),
      ...[-19, -14, -9, 7, 11.6, 16.2, 20.8, 25.4].map((w) => box(studios, 20.38, 20.52, w - 1.5, w + 1.5, 1.5, 1.5, "glass")),
      ...[3.4, 13, 17.4].map((u) => box(studios, u - 1.3, u + 1.3, 27.98, 28.12, 1.5, 1.5, "glass")),
      ...[-22, -17.4, -12.8, -8.2, -3.6].flatMap((u) => [box(studios, u - 0.35, u + 0.35, -14.75, -14.2, -0.5, 6, "brick"), box(studios, u + 1.2, u + 3.2, -14.4, -14.26, 3.2, 1.3, "glass")]),
    ],
  })),

  // Former bathhouse of the park pool: brick ends, a white-posted loggia under a clay tile roof, the walled garden behind.
  "way/544658964": fitted(exterior("centennial-arts-center", "F8", "brick_red", 1, {
    baseH: 0,
    ...art.entry("east", [0, 1.6], 0.32, [[0, 8.4]], 2.4, 2.5, 0),
    volumes: [
      art.flat(-15.1, 15.1, -5.9, 1.6, 4.4, { solidWall: "brick", roofColor: "membrane" }),
      art.flat(-15.1, -10.2, 1.6, 5.9, 4.4, { solidWall: "brick", roofColor: "membrane" }),
      art.flat(11, 15.1, 1.6, 5.9, 4.4, { solidWall: "brick", roofColor: "membrane" }),
      { ...art.flat(-10.2, 11, 0.4, 6.6, 3.1), y0: 2.9, roof: "gable", ridge: 1.5, ridgeAlong: "u", roofColor: "terracotta", solidWall: "white", gableTone: "white" },
    ],
    slabs: [
      ...[-10, -5.8, -1.7, 2.5, 6.7, 10.8].map((u) => box(art, u - 0.16, u + 0.16, 5.7, 6.02, 0, 2.95, "white")),
      box(art, -10.2, 11, 1.6, 7.4, -0.3, 0.61, "patio"),
      // Warm galleries behind the loggia, a small window in each brick end, stone copings.
      ...[-7.9, -3.7, 4.6, 8.8].map((u) => box(art, u - 1.4, u + 1.4, 1.62, 1.72, 0.3, 2.3, "glass")),
      ...[-12.6, 13].flatMap((u) => [box(art, u - 0.55, u + 0.55, 5.86, 5.98, 1.2, 1.5, "glass"), box(art, u - 0.75, u + 0.75, 5.84, 6.02, 1.02, 0.16, "limestone")]),
      box(art, -15.25, -10.1, 1.5, 6.05, 4.4, 0.18, "limestone"), box(art, 10.9, 15.25, 1.5, 6.05, 4.4, 0.18, "limestone"),
      // Garden walls round the old pool court.
      box(art, -14.6, -14.2, -33.6, -5.9, -0.8, 2.6, "brick"), box(art, 14.2, 14.6, -33.6, -5.9, -0.8, 2.6, "brick"), box(art, -14.6, 14.6, -34, -33.6, -0.8, 2.6, "brick"),
      box(art, -9, -7.6, -12.5, -11.1, 0, 1.5, "terracotta"), box(art, 6, 7.2, -16, -14.8, 0, 1.9, "teal"),
    ],
  })),
  "way/544658965": fitted(exterior("art-center-store", "F7", "brick_red", 1, {
    ...store.entry("east", [0, 3.95], 0.1, [[0, 6]], 1.2, 2.1, 0), volumes: [store.flat(-4, 4, -3.95, 3.95, 3, { parapet: true, roofColor: "terracotta" })],
  })),

  // Low ranger station: rust brown metal gable over dark green siding. It is cut into the bank, so the floor sits level with the car park
  // on the south side and the brick base is a storey deep on the north.
  "way/490448839": fitted(exterior("park-police-station", "F7", "brick_red", 1, {
    ...police.entry("east", [2, 11.4], 2.45, [[2, 17]], 1.8, 2.3, 1.8),
    volumes: [{ ...police.flat(-15.6, 15.6, -11.4, 11.4, 5.7), roof: "gable", ridge: 2.5, ridgeAlong: "u", roofColor: "recBrown", solidWall: "teal", gableTone: "teal", smoothRoof: true }],
    slabs: [
      box(police, -15.75, 15.75, 11.3, 11.5, -0.5, 3.5, "brick"), box(police, -15.75, 15.75, -11.5, -11.3, -0.5, 3.5, "brick"),
      box(police, 15.5, 15.7, -11.5, 11.5, -0.5, 3.5, "brick"), box(police, -15.7, -15.5, -11.5, 11.5, -0.5, 3.5, "brick"),
      ...[-7.5, -2.5, 2.5, 7.5].flatMap((w) => [box(police, 15.55, 15.72, w - 0.9, w + 0.9, 3.75, 1.3, "glass"), box(police, -15.72, -15.55, w - 0.9, w + 0.9, 3.75, 1.3, "glass")]),
      ...[-13, -9.5, -6, 6.5, 10, 13.2].flatMap((u) => [box(police, u - 0.8, u + 0.8, 11.35, 11.52, 3.75, 1.2, "glass"), box(police, u - 0.8, u + 0.8, -11.52, -11.35, 3.75, 1.2, "glass")]),
    ],
  })),
  "way/780393147": fitted(exterior("lake-pump-house", "F7", "stone", 1, { ...pump.entry("east", [0, 1.4], 0.05, [[0, 3]], 1, 2, 0), volumes: [pump.roof(-1.9, 1.9, -1.4, 1.4, 2.5, 1)] })),
  "way/633809107": fitted(exterior("bandshell-store", "F7", "brick_red", 1, { ...shed.entry("north", [2.6, 0], 0.05, [[5, 0]], 1.1, 2, 0), volumes: [shed.flat(-2.6, 2.6, -1.9, 1.9, 2.8, { roofColor: "recBrown" })] })),
};
