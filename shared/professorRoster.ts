// The professors on campus. All made up: no real person's name, looks or ratings belong here (docs/decisions.md, 2026-12-22).
import { DEPARTMENT_HOMES } from "./professorDepartments";

export interface ProfessorEntry {
  readonly id: number;
  readonly name: string;
  readonly department: string;
  readonly buildingId: string;
  readonly altBuildingIds?: readonly string[];
}

export const PROFESSOR_NAMES = [
  "Syllabus", "Midterm", "Curveball", "Footnote", "Rubric", "Tenure", "Sabbatical", "Chalkdust", "Prerequisite", "Officehours",
  "Bibliography", "Popquiz", "Lectern", "Appendix", "Tweed", "Emeritus", "Coffeemug", "Ampersand", "Plagiaro", "Slidedeck",
  "Gradebook", "Pointer", "Thesis", "Peerreview", "Hypothesis", "Elbowpatch", "Citation", "Overhead", "Extracredit", "Bluebook",
  "Attendance", "Handout", "Abstract", "Seminar", "Colloquium", "Latework", "Whiteboard",
] as const;

export const PROFESSOR_ROSTER: readonly ProfessorEntry[] = DEPARTMENT_HOMES.flatMap((d) => Array<typeof d>(d.count).fill(d)).map((d, i) => ({
  id: i + 1,
  name: PROFESSOR_NAMES[i % PROFESSOR_NAMES.length]!,
  department: d.department,
  buildingId: d.buildingId,
  altBuildingIds: d.altBuildingIds,
}));
