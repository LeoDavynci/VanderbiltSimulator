// Sutherland House, five floors from the Ready drawings. People walk the halls, the community rooms and every student room and the bathrooms. Offices, storage and the faculty apartment are shut doors.
import type { InteriorPlan } from "../interiorPlan";
import { FLOOR1 } from "./sutherlandFloor1";
import { SUTHERLAND_FRAME, TOP_STOREY } from "./sutherlandFrame";
import { ELEVATORS, FINISH, STAIRS, UPPER_FLOORS } from "./sutherlandUpper";

export const SUTHERLAND_INTERIOR: InteriorPlan = {
  slug: "sutherland",
  buildingId: "way/544597176",
  grid: 6.6,
  elevation: 2100,
  spawnStep: 0.72, // the west door opens onto a stair landing 1 m deep
  storey: TOP_STOREY,
  frame: SUTHERLAND_FRAME,
  floors: [FLOOR1, ...UPPER_FLOORS],
  stairs: STAIRS,
  elevators: ELEVATORS,
  finish: FINISH,
};
