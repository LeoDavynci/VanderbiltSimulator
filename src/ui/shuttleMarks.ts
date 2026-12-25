import { downtown } from "../../shared/broadway/frame";
import { STOPS } from "../../shared/broadway/street";
import { WAGONS } from "../../shared/broadway/testLot";

export interface ShuttleMark { id: string; name: string; x: number; z: number }

/** Pure: the shuttle stops on one district's map (campus, or Lower Broadway when far). They are not buildings, so nobody can discover them: always named. */
export const shuttleMarks = (far: boolean): readonly ShuttleMark[] =>
  STOPS.filter((s) => downtown(s.at.x) === far).map((s) => ({ id: `shuttle:${s.id}`, name: s.name, x: s.at.x, z: s.at.z }));

/** The wagon to the demolition lot, and the lot. */
export const wagonMarks = (far: boolean): readonly ShuttleMark[] => (far ? WAGONS.map((s) => ({ id: `wagon:${s.id}`, name: s.name, x: s.at.x, z: s.at.z })) : []);

export const isShuttleMark = (name: string): boolean => [...STOPS, ...WAGONS].some((s) => s.name === name);
