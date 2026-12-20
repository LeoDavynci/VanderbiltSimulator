// Pure department-to-building mapping for campus professors.
// Every buildingId matches a real Vanderbilt building in public/world/buildings.json.

export interface DepartmentHome {
  readonly department: string;
  readonly buildingId: string;
  readonly buildingName: string;
  /** Secondary buildings this department occasionally visits. */
  readonly altBuildingIds?: readonly string[];
  /** Target max professors to pick from RateMyProfessors for this department. */
  readonly cap: number;
}

const B = {
  featheringill: ["way/178414029", "Featheringill / Jacobs Hall"],
  olin: ["way/461630341", "Olin Hall"],
  sciEng: ["way/461630342", "Science and Engineering Building"],
  stevensonMath: ["way/544413713", "Stevenson Center for Mathematics"],
  stevenson: ["way/544597163", "Stevenson Center Complex"],
  biosci: ["way/544597154", "Biological Sciences Building/Medical Research Building III"],
  molBio: ["way/544597263", "Molecular Biology"],
  wilson: ["way/544413702", "Wilson Hall"],
  jesup: ["way/544597181", "Jesup Psychology Building"],
  wyatt: ["way/234871501", "Wyatt Center"],
  mayborn: ["way/370608830", "Mayborn Building"],
  payne: ["way/370608831", "Payne Building"],
  peabodyAdmin: ["way/544597177", "Peabody Administation Building"],
  peabodyLib: ["way/544597178", "Peabody Library"],
  buttrick: ["way/180245096", "Buttrick Hall"],
  benson: ["way/544413708", "Benson Science Hall"],
  calhoun: ["way/261715433", "Calhoun Hall"],
  garland: ["way/261715432", "Garland Hall"],
  furman: ["way/261715434", "Furman Hall"],
  cohen: ["way/486160405", "Cohen Memorial Hall"],
  studioArt: ["relation/10033309", "E. Bronson Ingram Studio Art Center"],
  blair: ["way/256716167", "Blair School of Music"],
  ingramArts: ["way/256716252", "Martha River Ingram Center for the Performing Arts"],
  neely: ["way/261715435", "Neely Auditorium"],
  divinity: ["relation/7779785", "Divinity School"],
  owen: ["way/285022929", "Owen Graduate School of Management"],
  law: ["relation/7779786", "Vanderbilt Law School"],
  nursing: ["way/544413711", "Godchaux Nursing Annex"],
  light: ["way/544597164", "Light Hall"],
  mcn: ["relation/10973063", "Medical Center North"],
  eskind: ["way/510204324", "Eskind Biomedical Library"],
  library: ["way/544413710", "Jean & Alexander Heard Library"],
  alumni: ["way/544397714", "Alumni Hall"],
  kirkland: ["way/544397715", "Kirkland Hall"],
  curb: ["way/544597169", "Curb Center/John Seigenthaler Center"],
} as const;

const home = (
  department: string,
  primary: readonly [string, string],
  cap: number,
  alts: readonly (readonly [string, string])[] = [],
): DepartmentHome => ({
  department,
  buildingId: primary[0],
  buildingName: primary[1],
  altBuildingIds: alts.length ? alts.map(([id]) => id) : undefined,
  cap,
});

/** Canonical department homes keyed by normalized lowercase department name. */
export const DEPARTMENT_HOMES: readonly DepartmentHome[] = [
  home("Computer Science", B.featheringill, 12, [B.sciEng, B.stevensonMath]),
  home("Engineering", B.featheringill, 10, [B.olin, B.sciEng]),
  home("Mechanical Engineering", B.olin, 4, [B.featheringill]),
  home("Biomedical", B.sciEng, 4, [B.featheringill, B.eskind]),
  home("Mathematics", B.stevensonMath, 10, [B.stevenson]),
  home("Physics", B.stevenson, 8, [B.stevensonMath]),
  home("Astronomy", B.stevenson, 4, [B.stevensonMath]),
  home("Chemistry", B.stevenson, 8, [B.sciEng]),
  home("Geology", B.stevenson, 5, [B.biosci]),
  home("Biology", B.biosci, 8, [B.molBio, B.stevenson]),
  home("Microbiology", B.molBio, 2, [B.biosci]),
  home("Psychology", B.wilson, 8, [B.jesup]),
  home("Neuroscience", B.wilson, 5, [B.biosci, B.eskind]),
  home("Human Development", B.jesup, 6, [B.wyatt, B.mayborn]),
  home("Education", B.wyatt, 6, [B.mayborn, B.peabodyLib]),
  home("Economics", B.calhoun, 8, [B.library]),
  home("Political Science", B.calhoun, 6, [B.alumni, B.library]),
  home("Sociology", B.garland, 6, [B.buttrick]),
  home("Anthropology", B.garland, 5, [B.buttrick]),
  home("Communication", B.garland, 5, [B.curb]),
  home("English", B.benson, 8, [B.buttrick, B.library]),
  home("History", B.benson, 8, [B.buttrick, B.library]),
  home("Philosophy", B.furman, 6, [B.buttrick, B.alumni]),
  home("Languages", B.furman, 8, [B.buttrick]),
  home("Classics", B.cohen, 4, [B.buttrick]),
  home("Art History", B.cohen, 4, [B.studioArt]),
  home("Fine Arts", B.studioArt, 4, [B.cohen]),
  home("Film", B.buttrick, 4, [B.neely]),
  home("Theater", B.neely, 4, [B.ingramArts]),
  home("Women's Studies", B.buttrick, 3, [B.garland]),
  home("African-American Studies", B.buttrick, 3, [B.alumni]),
  home("Asian Studies", B.buttrick, 3, [B.furman]),
  home("Jewish Studies", B.buttrick, 2, [B.alumni]),
  home("American Studies", B.benson, 2, [B.buttrick]),
  home("Religion", B.divinity, 5, [B.alumni]),
  home("Music", B.blair, 7, [B.ingramArts]),
  home("Business", B.owen, 6, [B.library]),
  home("Management", B.owen, 5, [B.kirkland]),
  home("Finance", B.owen, 4, [B.calhoun]),
  home("Accounting", B.owen, 3),
  home("Marketing", B.owen, 3),
  home("Law", B.law, 4, [B.library]),
  home("Nursing", B.nursing, 4, [B.eskind, B.light]),
  home("Medicine", B.light, 5, [B.mcn, B.eskind]),
  home("Health Science", B.eskind, 4, [B.light, B.biosci]),
];

/** Aliases from RateMyProfessors department tags to canonical department names. */
const ALIASES: Readonly<Record<string, string>> = {
  "electrical engineering & computer science": "Computer Science",
  "electrical engineering amp computer science": "Computer Science",
  "physics & astronomy": "Physics",
  "geomorphology & geochronology": "Geology",
  "geomorphology  geochronology": "Geology",
  "science": "Chemistry",
  "spanish": "Languages",
  "french": "Languages",
  "writing": "English",
  "literature": "English",
  "humanities": "Philosophy",
  "art": "Fine Arts",
  "music performance": "Music",
  "music technology": "Music",
  "music education": "Music",
  "religious studies": "Religion",
  "theology": "Religion",
  "divinity": "Religion",
  "clinical sciences": "Medicine",
  "ethnic studies": "African-American Studies",
  "international studies": "Political Science",
  "social science": "Sociology",
};

const BY_NAME = new Map(DEPARTMENT_HOMES.map((d) => [d.department.toLowerCase(), d]));

/** Map a raw RateMyProfessors department string to a campus DepartmentHome, or null if skipped. */
export function resolveDepartment(raw: string): DepartmentHome | null {
  const key = raw.trim().toLowerCase();
  if (!key || key === "not specified" || key === "select department" || key === "ta") return null;
  const direct = BY_NAME.get(key);
  if (direct) return direct;
  const alias = ALIASES[key];
  return alias ? (BY_NAME.get(alias.toLowerCase()) ?? null) : null;
}

/** Unique academic building IDs referenced by any department home. */
export function allAcademicBuildingIds(): readonly string[] {
  const ids = new Set<string>();
  for (const d of DEPARTMENT_HOMES) {
    ids.add(d.buildingId);
    for (const alt of d.altBuildingIds ?? []) ids.add(alt);
  }
  return [...ids];
}
