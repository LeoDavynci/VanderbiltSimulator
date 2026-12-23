import { HOOP_SITES } from "../../shared/basketballHoops";
import { CONFIG } from "../core/config";
import { ENDS, toWorld } from "../modes/kick";

/** Where the sports are, for the maps: one ring per spot to walk to. The hoops of one place share a ring. */
export const SPORT_MARKS: readonly { name: "Field goals" | "Disc golf" | "Basketball"; x: number; z: number; color: string }[] = [
  ...ENDS.map((end) => ({ name: "Field goals" as const, ...toWorld(end, { x: 0, z: -CONFIG.fieldGoal.haloM }), color: CONFIG.ui.sportColors.fieldGoal })),
  ...CONFIG.discGolf.venues.map(({ x, z }) => ({ name: "Disc golf" as const, x, z, color: CONFIG.ui.sportColors.discGolf })),
  ...[...new Set(HOOP_SITES.map((h) => h.place))].map((place) => {
    const at = HOOP_SITES.filter((h) => h.place === place);
    return { name: "Basketball" as const, x: at.reduce((s, h) => s + h.x, 0) / at.length, z: at.reduce((s, h) => s + h.z, 0) / at.length, color: CONFIG.ui.sportColors.basketball };
  }),
];
