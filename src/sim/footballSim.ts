// One play of football from the snap to the whistle. Pure and seeded.
import type { PlaySetup, PlaySim } from "./footballTypes";

export type FootballSimClass = new (setup: PlaySetup) => PlaySim;
