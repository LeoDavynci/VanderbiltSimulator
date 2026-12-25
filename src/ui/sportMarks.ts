import { HOOP_SITES } from "../../shared/basketballHoops";
import { TRACK_WIDTH, trackWorld } from "../../shared/track";
import { CONFIG } from "../core/config";
import { ENDS, toWorld } from "../modes/kick";
import { VOLLEY_RINGS } from "../props/lawnVenues";
import { ringOf } from "../sim/frisbeeCatch";

const marks: { name: "Field goals" | "Disc golf" | "Basketball" | "Track dash" | "Volleyball" | "Frisbee catch" | "Spikeball" | "Go karts"; x: number; z: number; color: string }[] = [
  { name: "Go karts" as const, x: CONFIG.rideHail.spot.x, z: CONFIG.rideHail.spot.z, color: CONFIG.ui.sportColors.karts }, // the ride there. First, so its name wins over the frisbee ring beside it
  ...ENDS.map((end) => ({ name: "Field goals" as const, ...toWorld(end, { x: 0, z: -CONFIG.fieldGoal.haloM }), color: CONFIG.ui.sportColors.fieldGoal })),
  { name: "Track dash" as const, ...trackWorld(0, TRACK_WIDTH / 2), color: CONFIG.ui.sportColors.dash },
  ...CONFIG.discGolf.venues.map(({ x, z }) => ({ name: "Disc golf" as const, x, z, color: CONFIG.ui.sportColors.discGolf })),
  ...[...new Set(HOOP_SITES.map((h) => h.place))].map((place) => {
    const at = HOOP_SITES.filter((h) => h.place === place);
    return { name: "Basketball" as const, x: at.reduce((s, h) => s + h.x, 0) / at.length, z: at.reduce((s, h) => s + h.z, 0) / at.length, color: CONFIG.ui.sportColors.basketball };
  }),
  ...VOLLEY_RINGS.map(({ x, z }) => ({ name: "Volleyball" as const, x, z, color: CONFIG.ui.sportColors.volleyball })),
  ...CONFIG.frisbeeCatch.lawns.map((lawn) => ({ name: "Frisbee catch" as const, ...ringOf(lawn), color: CONFIG.ui.sportColors.frisbee })),
  ...CONFIG.sportSpots.spikeball.spots.map(({ x, z }) => ({ name: "Spikeball" as const, x, z, color: CONFIG.ui.sportColors.spikeball })),
];
/** Where the sports are, for the maps: one ring per spot to walk to. The hoops of one place share a ring. */
export const SPORT_MARKS: readonly (typeof marks)[number][] = marks;
/** A tour has no games to walk to. */
export const hideSportMarks = (): void => { marks.length = 0; };
