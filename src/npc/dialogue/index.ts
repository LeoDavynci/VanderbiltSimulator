// Written conversations are loaded with the talk system.
import type { Turn } from "./types";
import { PREMED } from "./personas/premed";
import { ENGINEER } from "./personas/engineer";
import { CODER } from "./personas/coder";
import { ECON } from "./personas/econ";
import { GREEK } from "./personas/greek";
import { ATHLETE } from "./personas/athlete";
import { GAMER } from "./personas/gamer";
import { MUSICIAN } from "./personas/musician";
import { THEATER } from "./personas/theater";
import { FIRST_YEAR } from "./personas/firstYear";
import { SENIOR } from "./personas/senior";
import { GRAD } from "./personas/grad";
import { PEABODY } from "./personas/peabody";
import { NIGHT_OWL } from "./personas/nightOwl";
import { CLUB_PRESIDENT } from "./personas/clubPresident";
import { FAR_FROM_HOME } from "./personas/farFromHome";
import { STEM_LINES } from "./professors/stem";
import { ENGINEERING_LINES } from "./professors/engineering";
import { LIFE_LINES } from "./professors/life";
import { SOCIETY_LINES } from "./professors/society";
import { LETTERS_LINES } from "./professors/letters";
import { ARTS_LINES } from "./professors/arts";
import { CULTURE_LINES } from "./professors/culture";
import { OWEN_LINES } from "./professors/owen";
import { PROGRAM_LINES } from "./professors/programs";

/** What kind of student someone is. Each has their own things to talk about. */
export const PERSONAS: readonly { readonly label: string; readonly lines: readonly Turn[] }[] = [
  { label: "Pre-med", lines: PREMED },
  { label: "Engineer", lines: ENGINEER },
  { label: "CS major", lines: CODER },
  { label: "Econ major", lines: ECON },
  { label: "Greek life", lines: GREEK },
  { label: "Club athlete", lines: ATHLETE },
  { label: "Gamer", lines: GAMER },
  { label: "Blair musician", lines: MUSICIAN },
  { label: "Theater kid", lines: THEATER },
  { label: "First-year", lines: FIRST_YEAR },
  { label: "Senior", lines: SENIOR },
  { label: "Grad student", lines: GRAD },
  { label: "Peabody student", lines: PEABODY },
  { label: "Night owl", lines: NIGHT_OWL },
  { label: "Club president", lines: CLUB_PRESIDENT },
  { label: "Far from home", lines: FAR_FROM_HOME },
];

/** By department name, as in shared/professorDepartments.ts. */
export const DEPARTMENT_LINES: Readonly<Record<string, readonly Turn[]>> = {
  ...STEM_LINES, ...ENGINEERING_LINES, ...LIFE_LINES, ...SOCIETY_LINES, ...LETTERS_LINES, ...ARTS_LINES, ...CULTURE_LINES, ...OWEN_LINES,
  ...PROGRAM_LINES,
};

export { ACTIVITY_LINES, WEATHER_LINES } from "./moment";
export { HOUR_LINES } from "./hours";
export { SCHOOL_TOPICS } from "./school";
export { LIFE_TOPICS } from "./campusLife";
export { SALTY_LINES } from "./salty";
