// Pure department-to-building mapping for campus professors.
// Every buildingId matches a real Vanderbilt building in public/world/buildings.json.

export interface DepartmentHome {
  readonly department: string;
  readonly buildingId: string;
  readonly buildingName: string;
  /** Secondary buildings this department occasionally visits. */
  readonly altBuildingIds?: readonly string[];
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
  alts: readonly (readonly [string, string])[] = [],
): DepartmentHome => ({
  department,
  buildingId: primary[0],
  buildingName: primary[1],
  altBuildingIds: alts.length ? alts.map(([id]) => id) : undefined,
});

/** Every department and the buildings it uses. */
export const DEPARTMENT_HOMES: readonly DepartmentHome[] = [
  home("Computer Science", B.featheringill, [B.sciEng, B.stevensonMath]),
  home("Engineering", B.featheringill, [B.olin, B.sciEng]),
  home("Mechanical Engineering", B.olin, [B.featheringill]),
  home("Biomedical", B.sciEng, [B.featheringill, B.eskind]),
  home("Mathematics", B.stevensonMath, [B.stevenson]),
  home("Physics", B.stevenson, [B.stevensonMath]),
  home("Astronomy", B.stevenson, [B.stevensonMath]),
  home("Chemistry", B.stevenson, [B.sciEng]),
  home("Geology", B.stevenson, [B.biosci]),
  home("Biology", B.biosci, [B.molBio, B.stevenson]),
  home("Microbiology", B.molBio, [B.biosci]),
  home("Psychology", B.wilson, [B.jesup]),
  home("Neuroscience", B.wilson, [B.biosci, B.eskind]),
  home("Human Development", B.jesup, [B.wyatt, B.mayborn]),
  home("Education", B.wyatt, [B.mayborn, B.peabodyLib]),
  home("Economics", B.calhoun, [B.library]),
  home("Political Science", B.calhoun, [B.alumni, B.library]),
  home("Sociology", B.garland, [B.buttrick]),
  home("Anthropology", B.garland, [B.buttrick]),
  home("Communication", B.garland, [B.curb]),
  home("English", B.benson, [B.buttrick, B.library]),
  home("History", B.benson, [B.buttrick, B.library]),
  home("Philosophy", B.furman, [B.buttrick, B.alumni]),
  home("Languages", B.furman, [B.buttrick]),
  home("Classics", B.cohen, [B.buttrick]),
  home("Art History", B.cohen, [B.studioArt]),
  home("Fine Arts", B.studioArt, [B.cohen]),
  home("Film", B.buttrick, [B.neely]),
  home("Theater", B.neely, [B.ingramArts]),
  home("Women's Studies", B.buttrick, [B.garland]),
  home("African-American Studies", B.buttrick, [B.alumni]),
  home("Asian Studies", B.buttrick, [B.furman]),
  home("Jewish Studies", B.buttrick, [B.alumni]),
  home("American Studies", B.benson, [B.buttrick]),
  home("Religion", B.divinity, [B.alumni]),
  home("Music", B.blair, [B.ingramArts]),
  home("Business", B.owen, [B.library]),
  home("Management", B.owen, [B.kirkland]),
  home("Finance", B.owen, [B.calhoun]),
  home("Accounting", B.owen),
  home("Marketing", B.owen),
  home("Law", B.law, [B.library]),
  home("Nursing", B.nursing, [B.eskind, B.light]),
  home("Medicine", B.light, [B.mcn, B.eskind]),
  home("Health Science", B.eskind, [B.light, B.biosci]),
  home("Architecture", B.cohen),
  home("Electrical and Computer Engineering", B.featheringill, [B.olin, B.sciEng]),
  home("Geography", B.stevenson),
  home("Humanities", B.benson, [B.buttrick]),
  home("Science", B.stevenson, [B.sciEng]),
  home("Social Work", B.wyatt, [B.mayborn]),
  home("Spanish", B.furman, [B.buttrick]),
  home("Faculty", B.library),
];

const HOMES_BY_DEPARTMENT = new Map(DEPARTMENT_HOMES.map((entry) => [entry.department.toLowerCase(), entry]));

// Rate My Professors uses older or broader labels for some fields. These keys select dialogue and in-game buildings.
const DEPARTMENT_ALIASES = new Map<string, string>([
  ["art", "Fine Arts"],
  ["biological sciences", "Biology"],
  ["biomedical engineering", "Biomedical"],
  ["cinema and media arts", "Film"],
  ["clinical sciences", "Medicine"],
  ["divinity", "Religion"],
  ["earth and environmental sciences", "Geology"],
  ["electrical engineering & computer science", "Electrical and Computer Engineering"],
  ["electrical engineering amp computer science", "Electrical and Computer Engineering"],
  ["ethnic studies", "Sociology"],
  ["french", "Languages"],
  ["gender and sexuality studies", "Women's Studies"],
  ["geomorphology geochronology", "Geology"],
  ["geomorphology & geochronology", "Geology"],
  ["international studies", "Political Science"],
  ["literature", "English"],
  ["music education", "Music"],
  ["music performance", "Music"],
  ["music technology", "Music"],
  ["physics & astronomy", "Physics"],
  ["political studies", "Political Science"],
  ["psychological sciences", "Psychology"],
  ["religious studies", "Religion"],
  ["social science", "Sociology"],
  ["theatre", "Theater"],
  ["theology", "Religion"],
  ["writing", "English"],
  ["not specified", "Faculty"],
  ["select department", "Faculty"],
  ["ta", "Faculty"],
]);

export function professorDepartmentHome(label: string): DepartmentHome | undefined {
  const key = label.toLowerCase().replace(/\s+/g, " ").trim();
  const alias = DEPARTMENT_ALIASES.get(key);
  return HOMES_BY_DEPARTMENT.get(alias?.toLowerCase() ?? key);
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
