import { professorDepartmentHome } from "./professorDepartments";
import { RATED_PROFILES } from "./professorProfiles";

export interface ProfessorEntry {
  readonly id: number;
  readonly name: string;
  readonly displayName: string;
  readonly department: string;
  readonly dialogueDepartment: string;
  readonly buildingId: string;
  readonly altBuildingIds?: readonly string[];
}

export const PROFESSOR_ROSTER: readonly ProfessorEntry[] = Object.entries(RATED_PROFILES).flatMap(([sourceDepartment, profiles]) => {
  const home = professorDepartmentHome(sourceDepartment);
  if (!home) throw new Error(`No campus and dialogue mapping for Rate My Professors department "${sourceDepartment}"`);
  const hasSubject = home.department !== "Faculty";
  const department = hasSubject ? sourceDepartment.replace(/\s+/g, " ") : "Vanderbilt University";
  return profiles.map(([id, name]) => ({
    id,
    name,
    displayName: hasSubject && !/^(?:dr\.?|prof\.?|professor)\s/i.test(name) ? `Prof. ${name}` : name,
    department,
    dialogueDepartment: home.department,
    buildingId: home.buildingId,
    altBuildingIds: home.altBuildingIds,
  }));
});
