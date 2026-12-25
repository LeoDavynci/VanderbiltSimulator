// The inside of Assembly Food Hall at Fifth + Broadway: two floors round a tall room, twenty five stalls, two bars, a stage, and the passage out to
// 5th Avenue. The plan is shared/foodHallPlan.ts, the pieces are in src/world/foodHall.
import { EXITS, HALL_LOT, LEVEL, toWorld, type ExitId } from "../../shared/foodHallPlan";
import type { BuildingEntrance } from "./buildingEntrances";
import { furnish } from "./foodHall/furniture";
import { AHEAD, F, Kit } from "./foodHall/kit";
import { paintFoodHall, SHEET } from "./foodHall/print";
import { buildShell } from "./foodHall/shell";
import { buildStage, screens, skydeck } from "./foodHall/stage";
import { buildStalls } from "./foodHall/stalls";
import type { PlanInteriorBuild } from "./planInterior";

export interface FoodHallBuild extends PlanInteriorBuild { blockers: Kit["blockers"] }
type Spot = { x: number; z: number };
/** All three doors carry the same name, so an outside door and an inside one belong together when they stand together. */
const nearest = <T extends Spot>(list: readonly T[], at: Spot): T => list.reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a));

export function buildFoodHall(): FoodHallBuild {
  const kit = new Kit(); buildShell(kit); buildStalls(kit); furnish(kit); buildStage(kit); skydeck(kit); const live = screens(kit);
  for (const [floor, x, b, up, tone, range, intensity] of F.lights) { const [wx, wz] = toWorld(x, b); kit.floors[floor].lights.push({ x: wx, y: F.elevation + up, z: wz, range, intensity, color: F.lightTones[tone] }); }
  const exits = EXITS.map((e): BuildingEntrance & { id: ExitId } => { const [x, z] = toWorld(e.x, e.b), [x2, z2] = toWorld(e.x + AHEAD[e.face][0], e.b + AHEAD[e.face][1]); return { id: e.id, building: HALL_LOT, name: e.name, x, y: F.elevation, z, nx: x2 - x, nz: z2 - z, width: e.width, height: e.height }; });
  const { 1: ground, 2: upper, 3: passage } = kit.floors;
  return {
    ...ground, walk: kit.walk, clear: kit.clear, backdrop: kit.outside, blockers: kit.blockers, exits, screens: live,
    storeys: [{ id: "2", y: LEVEL[2], ...upper }, { id: "Passage", y: 0, ...passage }],
    isolateLights: true, // both floors are seen at once round the well
    decals: { mesh: kit.bright, size: SHEET, paint: paintFoodHall, surfaceFinish: "all" },
    outsideFor: (exit, doors) => (doors.length ? nearest(doors, exit) : undefined),
    spawn: (outside) => { const e = nearest(exits, outside); return { x: e.x + e.nx * F.spawnStep, y: e.y, z: e.z + e.nz * F.spawnStep, yaw: Math.atan2(e.nx, e.nz) }; },
  };
}
export const buildFoodHallInterior = (): PlanInteriorBuild => buildFoodHall();
