import { FIFTH_BACK } from "./fifthBack";
import type { Lot } from "./kit";
import { NORTH } from "./north";
import { SOUTH } from "./south";
import { onSlope } from "./slope";
import { tidy } from "./tidy";
import { WEST } from "./west";

/** Every fitted building on Lower Broadway. */
export const LOTS: readonly Lot[] = [...[...WEST, ...NORTH, ...SOUTH].map((l) => tidy(onSlope(l))), ...FIFTH_BACK.map(tidy)];
/** Front wall, meters from the middle of the street, positive on both sides. */
export const frontOf = (l: Lot): number => Math.abs(l.front ?? 16.1);
export const sideSign = (l: Lot): 1 | -1 => (l.side === "S" ? 1 : -1);
/** Street coordinates of a point in lot coordinates: x along the front from the left edge, back meters behind the front wall. */
export const lotPoint = (l: Lot, x: number, back = 0): [number, number] => [l.side === "N" ? l.u[0] + x : l.u[1] - x, sideSign(l) * (frontOf(l) + back)];

/** Mapped outlines the lots replace, and ones that are gone or merged: they are not built from the map. */
export const SKIPPED_BUILDINGS: ReadonlySet<string> = new Set([...LOTS.map((l) => l.id), "way/267485084", "way/130905914", "way/465276094"]);
