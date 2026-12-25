// A finished bar for BuildingAccess: the shell round what has been put in it, and which inside door belongs to which outside one.
import type { BarPlan } from "../../../shared/barPlan";
import type { BuildingEntrance } from "../buildingEntrances";
import { AHEAD, type Kit } from "../casaRosa/kit";
import type { PlanInteriorBuild } from "../planInterior";
import type { Sheet } from "./print";
import { B, buildShell, type Look } from "./shell";

export function barBuild(kit: Kit, plan: BarPlan, look: Look, sheet: Sheet, exitFor: (door: BuildingEntrance) => string): PlanInteriorBuild & { blockers: Kit["blockers"] } {
  buildShell(kit, plan, look);
  const { toWorld, elevation } = kit.place, exits = plan.exits.map((e): BuildingEntrance => {
    const [x, z] = toWorld(e.x, e.b), [x2, z2] = toWorld(e.x + AHEAD[e.face][0], e.b + AHEAD[e.face][1]);
    return { building: plan.lot, name: e.name, x, y: elevation + plan.level[e.floor], z, nx: x2 - x, nz: z2 - z, width: e.width, height: e.height };
  });
  const inside = (door: BuildingEntrance): BuildingEntrance => exits[plan.exits.findIndex((e) => e.id === exitFor(door))] ?? exits[0]!;
  return {
    ...kit.floors[1], walk: kit.walk, clear: kit.clear, backdrop: kit.street, blockers: kit.blockers, exits,
    storeys: plan.floors.filter((f) => f > 1).map((f) => ({ id: String(f), y: plan.level[f], ...kit.floors[f] })), isolateLights: true,
    decals: { mesh: kit.bright, size: sheet.size, paint: sheet.paint, surfaceFinish: "all" },
    outsideFor: (exit, doors) => { const id = plan.exits[exits.indexOf(exit)]?.id; return doors.find((d) => exitFor(d) === id); },
    spawn: (outside) => { const e = inside(outside); return { x: e.x + e.nx * B.spawnStep, y: e.y, z: e.z + e.nz * B.spawnStep, yaw: Math.atan2(e.nx, e.nz) }; },
  };
}
