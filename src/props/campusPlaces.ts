// Pure: which named buildings are classrooms, dining and residences, and how popular each is. Names match the OSM names on the doors.
import type { GoalKind } from "./campusSchedule";

export type PlaceKind = Exclude<GoalKind, "hang">;

const SORORITIES = ["Delta Delta Delta", "Kappa Alpha Theta", "Pi Beta Phi", "Kappa Kappa Gamma", "Alpha Delta Pi", "Alpha Chi Omega", "Chi Omega", "Kappa Delta", "Zeta Tau Alpha"].map((n) => `${n} House`);
const FRATERNITIES = ["Beta Theta Pi", "Sigma Nu", "Alpha Tau Omega", "Phi Delta Theta", "Zeta Beta Tau", "Kappa Alpha", "Alpha Epsilon Pi", "Sigma Chi", "Kappa Sigma", "Lambda Chi Alpha", "Sigma Alpha Epsilon"].map((n) => `${n} House`).concat("2400E Vanderbilt Place"); // the last is Phi Kappa Psi, which the map only knows by its address
export const GREEK_HOUSES: readonly string[] = [...SORORITIES, ...FRATERNITIES];
/** Who is at a Greek house: true for women, false for men, null anywhere else, and at the NPHC House, which is shared. */
export const houseWomen = (name: string | undefined): boolean | null => (!name ? null : SORORITIES.includes(name) ? true : FRATERNITIES.includes(name) ? false : null);

const WEIGHTS: Record<PlaceKind, Record<string, number>> = {
  class: {
    "Buttrick Hall": 3, "Calhoun Hall": 2.5, "Furman Hall": 2.5, "Garland Hall": 2, "Wilson Hall": 2, "Benson Science Hall": 2, "Featheringill / Jacobs Hall": 2.5,
    "Stevenson Center Complex": 3, "Stevenson Center for Mathematics": 1.5, "Olin Hall": 1.5, "Science and Engineering Building": 2.5, "Kirkland Hall": 1,
    "Alumni Hall": 1.5, "Neely Auditorium": 1, "Old Central": 1, "Divinity School": 1, "Vanderbilt Law School": 1.5, "Owen Graduate School of Management": 1.5,
    "Jean & Alexander Heard Library": 2, "Blair School of Music": 1, "Tibbot Art Center": 1, "Kennedy Center": 1, "Peabody Library": 1, "Sarratt Student Center": 1,
    "Molecular Biology": 1.5, "Biological Sciences Building/Medical Research Building III": 1.5, "Cole Hall": 0.5, "McGill Hall": 0.5, "Tolman Hall": 0.5,
  },
  dine: {
    "Rand Hall": 6, "Commons Center": 3, "Sarratt Student Center": 2, "Nicolas S. Zeppos College": 2, "Rothschild College": 2, "Oliver C. Carmichael College": 2,
    "E. Bronson Ingram College": 2, "Warren College": 1.5, "Moore College": 1.5, "Kissam Center": 1.5, "Branscomb Quad Market": 1, "Starbucks": 0.8, "Panera Bread": 0.8,
  },
  home: {
    "Cole Hall": 2, "McGill Hall": 2, "Tolman Hall": 2, "E. Bronson Ingram College": 2, "Warren College": 2, "Moore College": 2, "Kissam Center": 1.5,
    "Nicolas S. Zeppos College": 2.5, "Rothschild College": 2.5, "Oliver C. Carmichael College": 2, "Lewis House": 1, "Morgan House": 1, "Lupton House": 1,
  },
  late: { // food, the library giving people back, and Greek Row
    "Jean & Alexander Heard Library": 4, "Rand Hall": 2, "Branscomb Quad Market": 4, "Commons Center": 1.5, "Kissam Center": 1.5,
    ...Object.fromEntries(GREEK_HOUSES.map((name) => [name, 0.8])),
  },
};

/** How much this named building draws people of the given kind (0 if it is not one). Matches exact OSM names. */
export function placeWeight(kind: PlaceKind, name: string | undefined): number {
  return (name && WEIGHTS[kind][name]) || 0;
}

/** On Lower Broadway every named place is somewhere to go at any hour, but for the police post and those that say they are shut, like "Merchants (closed for now)". */
export function stripKinds(name: string | undefined): { kind: PlaceKind; weight: number }[] {
  return !name || /\(|police/i.test(name) ? [] : (["class", "dine", "home", "late"] as const).map((kind) => ({ kind, weight: 1 }));
}

/** Every kind a named building serves, with weights, so a door can be both a lunch spot and a classroom. */
export function placeKinds(name: string | undefined): { kind: PlaceKind; weight: number }[] {
  return (["class", "dine", "home", "late"] as const).map((kind) => ({ kind, weight: placeWeight(kind, name) })).filter((k) => k.weight > 0);
}
