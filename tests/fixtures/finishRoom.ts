// A showroom of the shared floors, ceilings, wall finishes and columns, one kind to a bay. It is never registered in the game.
// Run: npx tsx tests/e2e/interiorShots.ts tests/fixtures/finishRoom.ts   (the "b" views look into the bays)
import type { FinishArea } from "../../shared/interiorFinishes";
import type { InteriorPlan } from "../../shared/interiorPlan";

type Color = readonly [number, number, number, number];
const OAK: Color = [0.6, 0.33, 0.17, 1], GREEN: Color = [0.46, 0.54, 0.51, 1], DARK: Color = [0.16, 0.17, 0.19, 1], WHITE: Color = [0.9, 0.9, 0.88, 1];
const LOOKS: Omit<FinishArea, "rect">[] = [
  { floor: { kind: "carpetTile" }, ceiling: { kind: "tile", height: 2.7, lights: { kind: "panel", every: [2.44, 2.44] } }, wall: { kind: "paint" }, base: { color: DARK } },
  { floor: { kind: "tile", size: 0.46, color: [0.5, 0.37, 0.23, 1] }, ceiling: { kind: "tile", height: 2.7, lights: { kind: "can", every: [1.83, 1.83] } }, base: { color: OAK, height: 0.15 }, bands: [{ color: GREEN, to: 0.85 }, { color: OAK, from: 0.85, to: 1 }] },
  { floor: { kind: "terrazzo" }, ceiling: { kind: "tile", height: 2.7, long: true, lights: { kind: "panel", every: [2.44, 3.66] } }, wall: { kind: "block" }, base: { color: DARK } },
  { floor: { kind: "wood" }, ceiling: { kind: "plain", height: 3 }, wall: { kind: "brick" } },
  { floor: { kind: "tile", size: 0.2, color: [0.6, 0.6, 0.58, 1] }, ceiling: { kind: "plain", height: 2.6, lights: { kind: "can", every: [1.5, 1.5] } }, wall: { kind: "tile", size: 0.15 } },
  { floor: { kind: "concrete" }, base: { color: DARK } },
  { floor: { kind: "carpet", color: [0.2, 0.25, 0.35, 1] }, wall: { kind: "paint", color: [0.35, 0.42, 0.5, 1] }, base: { color: WHITE } },
  { floor: { kind: "scallop" }, wall: { kind: "subway" }, bands: [{ color: WHITE, from: 1.95, to: 2.07 }] },
  { floor: { kind: "carpetFleck" }, wall: { kind: "paint" } },
];
const PX = 50, BAY = 5 * PX, DEPTH = 6 * PX, HALL = 3 * PX, width = LOOKS.length * BAY, depth = DEPTH + HALL;

export const FINISH_SHOWROOM: InteriorPlan = {
  slug: "finishShowroom", buildingId: "test/finishes", grid: 0, elevation: 1700, storey: 3.6, frame: { px: [0, depth], uw: [0, 0], pxPerM: PX, top: "+u" },
  floors: [{
    id: "1", y: 0, slabs: [[0, width, 0, depth]], areas: LOOKS.map((look, i) => ({ rect: [i * BAY, (i + 1) * BAY, 0, DEPTH], ...look })),
    walls: [
      { dir: "x", at: 0, from: 0, to: width, t: 6 }, { dir: "x", at: depth, from: 0, to: width, t: 6, openings: [{ kind: "exit", name: "Door", a: 100, b: 160 }] },
      { dir: "x", at: DEPTH, from: 0, to: width, t: 6, openings: LOOKS.map((_, i) => ({ kind: "open" as const, a: i * BAY + 15, b: (i + 1) * BAY - 15 })) },
      ...LOOKS.map((_, i) => ({ dir: "y" as const, at: i * BAY, from: 0, to: i ? DEPTH : depth, t: 6 })), { dir: "y", at: width, from: 0, to: depth, t: 6 },
    ],
    columns: [{ at: [BAY / 2, 60], size: 0.45, color: WHITE, base: DARK }, { at: [1.5 * BAY, 60], size: 0.5, round: true, color: WHITE, base: OAK }],
    rooms: LOOKS.map((look, i) => ({ name: look.floor ? look.floor.kind : "bay", at: [(i + 0.5) * BAY, DEPTH - 30] })),
  }],
};
