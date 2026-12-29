// A showroom with every piece of the shared furniture, to look at after changing one. It is never registered in the game.
// Run: npx tsx tests/e2e/interiorShots.ts tests/fixtures/furnitureRoom.ts
import { FURNITURE_KINDS, type PlanFurniture } from "../../shared/interiorFurniture";
import type { InteriorPlan } from "../../shared/interiorPlan";

const COLUMNS = 6, PITCH = 260, PX = 100;
const pieces: PlanFurniture[] = FURNITURE_KINDS.map((kind, i) => ({
  kind, at: [150 + (i % COLUMNS) * PITCH, 150 + Math.floor(i / COLUMNS) * PITCH], turn: 180 + (i % 3 - 1) * 30, count: kind === "roundTable" || kind === "table" ? 4 : kind === "studyDesk" ? 1 : kind === "stalls" || kind === "sinkCounter" || kind === "showers" ? 2 : undefined,
}));
const width = 300 + (COLUMNS - 1) * PITCH, depth = 300 + Math.ceil(pieces.length / COLUMNS) * PITCH;

export const FURNITURE_ROOM: InteriorPlan = {
  slug: "furnitureRoom", buildingId: "test/furniture", grid: 0, elevation: 1700, storey: 3.2,
  frame: { px: [0, depth], uw: [0, 0], pxPerM: PX, top: "+u" },
  finish: { floor: [0.62, 0.6, 0.56, 1] },
  floors: [{
    id: "1", y: 0, slabs: [[0, width, 0, depth]], furniture: pieces,
    walls: [
      { dir: "x", at: 0, from: 0, to: width, t: 12 }, { dir: "x", at: depth, from: 0, to: width, t: 12, openings: [{ kind: "exit", name: "Door", a: 700, b: 820 }] },
      { dir: "y", at: 0, from: 0, to: depth, t: 12 }, { dir: "y", at: width, from: 0, to: depth, t: 12 },
    ],
    rooms: [{ name: "front", at: [760, depth - 90] }],
    lights: [[300, 250], [800, 250], [1300, 250], [300, 800], [800, 800], [1300, 800]],
  }],
};
