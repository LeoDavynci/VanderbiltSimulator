// Streets round campus built with the storefront kit of Lower Broadway (shared/broadway/kit.ts). Each strip is one street with its lots;
// tools/build/strips.ts puts their outlines on the map and reads their door levels off the ground.
import { onFrame, type StreetFrame } from "../broadway/frame";
import type { Lot } from "../broadway/kit";
import { lotPoint } from "../broadway/lots";
import { onSlope } from "../broadway/slope";
import { tidy } from "../broadway/tidy";
import { ADELICIA_STREET } from "./adelicia";
import { BELCOURT_EAST } from "./belcourtEast";
import { CAMPUS_EAST } from "./campusEast";
import { CAPERS_STREETS } from "./capers";
import { COMMONS_EDGE } from "./commonsEdge";
import { ELLISTON } from "./elliston";
import { MIDTOWN } from "./midtown";
import { MUSIC_ROW } from "./musicRow";
import { BURCH } from "./burch";
import { NORTH_WEST } from "./northWest";
import { PARK_PLAZA } from "./parkPlaza";
import { REC_EDGE } from "./recEdge";
import { TERRACE_SOUTH } from "./terracePlace";
import { TWENTY_EIGHTH } from "./twentyEighth";
import { PEABODY_EDGE } from "./peabodyEdge";
import { SEVENTEENTH_EAST } from "./seventeenthEast";
import { PATTERSON, SPORTSPLEX, TWENTY_FIFTH } from "./twentyFifthNorth";
import { BELCOURT, VILLAGE } from "./village";
import { CATHEDRAL, CORNER_21ST, TERRACE_NORTH } from "./cathedral";
import { WEST_END } from "./westEnd";
import { WEST_END_WEST } from "./westEndWest";

/** A stretch of ground beside the street, corners as [u, w]. */
export interface Ground { id: string; kind: "road" | "plaza" | "lawn" | "gravel" | /* pale concrete that lies over a car park, where a plaza would lose to it */ "slab" | "pool"; ring: readonly (readonly [number, number])[] }
/** Rows of cars in a lot. from and to are [u, w] of the first and last place, every is the spacing, turn 0 parks along the street and 90 across it, skip leaves places empty. */
export interface CarRow { from: readonly [number, number]; to: readonly [number, number]; every?: number; turn: number; skip?: readonly number[] }
/** replaces: mapped outlines that several lots stand on, or that are gone. */
export interface Strip { id: string; name: string; frame: StreetFrame; lots: readonly Lot[]; replaces: readonly string[]; atlas?: number; ground?: readonly Ground[]; cars?: readonly CarRow[]; /** Rows of stalls with nobody in them: marked like the ones under cars. */ stalls?: readonly CarRow[] }
export const STRIPS: readonly Strip[] = [VILLAGE, BELCOURT, WEST_END, ...COMMONS_EDGE, ...ELLISTON, ...MIDTOWN, ...WEST_END_WEST, ...BELCOURT_EAST, ...MUSIC_ROW, ...CAPERS_STREETS, ...CAMPUS_EAST, ...SEVENTEENTH_EAST, ...PEABODY_EDGE, ...ADELICIA_STREET, SPORTSPLEX, PARK_PLAZA, ...BURCH, TWENTY_FIFTH, PATTERSON, TWENTY_EIGHTH, CATHEDRAL, TERRACE_NORTH, CORNER_21ST, TERRACE_SOUTH, ...NORTH_WEST, ...REC_EDGE].map((s) => ({ ...s, lots: s.lots.map((l) => tidy(onSlope({ ...l, frame: s.frame }))) }));

const KINDS = ["sedan", "suv", "sedan", "pickup", "suv", "sedan", "van"] as const;
/** Every parked car of a strip in world meters. */
export function stripCars(s: Strip): { x: number; z: number; yaw: number; kind: (typeof KINDS)[number]; paint: number }[] {
  return (s.cars ?? []).flatMap((r, k) => {
    const du = r.to[0] - r.from[0], dw = r.to[1] - r.from[1], n = Math.floor(Math.hypot(du, dw) / (r.every ?? 2.9) + 0.01), len = Math.hypot(du, dw) || 1;
    return Array.from({ length: n + 1 }, (_, i) => i).filter((i) => !(r.skip ?? []).includes(i)).map((i) => {
      const q = (i * (r.every ?? 2.9)) / len, [x, z] = onFrame(s.frame, r.from[0] + du * q, r.from[1] + dw * q);
      return { x, z, yaw: ((s.frame.grid + r.turn + ((i * 7 + k) % 3 === 0 ? 180 : 0)) * Math.PI) / 180, kind: KINDS[(i * 5 + k * 3) % KINDS.length]!, paint: i * 3 + k * 2 };
    });
  });
}
/** The white lines between the parking places of a strip, in world meters: one beside every car and empty place. Cars parked along the row have none. */
export function stripStalls(s: Strip, length: number): [number, number, number, number][] {
  return [...(s.cars ?? []), ...(s.stalls ?? [])].flatMap((r) => {
    const du = r.to[0] - r.from[0], dw = r.to[1] - r.from[1], len = Math.hypot(du, dw), every = r.every ?? 2.9, n = Math.floor(len / every + 0.01), a = (r.turn * Math.PI) / 180, axis = [Math.cos(a), Math.sin(a)] as const;
    if (len < every || Math.abs((axis[0] * dw - axis[1] * du) / len) < 0.4) return [];
    return Array.from({ length: n + 2 }, (_, i): [number, number, number, number] => {
      const q = ((i - 0.5) * every) / len, u = r.from[0] + du * q, w = r.from[1] + dw * q, h = length / 2, [ax, az] = onFrame(s.frame, u - axis[0] * h, w - axis[1] * h), [bx, bz] = onFrame(s.frame, u + axis[0] * h, w + axis[1] * h);
      return [ax, az, bx, bz];
    });
  });
}
/** Whether any lot of a strip lies within reach of a point. */
export const nearStrip = (s: Strip, p: { x: number; z: number }, reach: number): boolean => s.lots.some((l) => { const [x, z] = onFrame(s.frame, ...lotPoint(l, (l.u[1] - l.u[0]) / 2)); return Math.hypot(x - p.x, z - p.z) < reach; });
