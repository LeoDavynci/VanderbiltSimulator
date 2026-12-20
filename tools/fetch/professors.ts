// Fetches Vanderbilt University professors from RateMyProfessors' public GraphQL API,
// maps each department to a campus building, and writes shared/professorRoster.ts.
// Run: node --import tsx tools/fetch/professors.ts
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEPARTMENT_HOMES, resolveDepartment } from "../../shared/professorDepartments";

const SCHOOL_ID = "U2Nob29sLTQwMDI="; // Vanderbilt University, Nashville TN
const GRAPHQL_URL = "https://www.ratemyprofessors.com/graphql";
const MIN_RATINGS = 40;
const PAGE_SIZE = 100;
const MAX_PAGES = 40;

interface RmpNode {
  legacyId: number;
  firstName: string;
  lastName: string;
  department: string;
  numRatings: number;
  avgRating: number;
}

interface CleanEntry {
  id: number;
  name: string;
  department: string;
  buildingId: string;
  buildingName: string;
  altBuildingIds?: readonly string[];
  numRatings: number;
  avgRating: number;
}

const QUERY = `query TeacherSearchResultsPageQuery($query: TeacherSearchQuery!, $count: Int!, $cursor: String) {
  search: newSearch {
    teachers(query: $query, first: $count, after: $cursor) {
      resultCount
      pageInfo { hasNextPage endCursor }
      edges {
        node {
          legacyId
          firstName
          lastName
          department
          numRatings
          avgRating
        }
      }
    }
  }
}`;

async function fetchAll(): Promise<RmpNode[]> {
  const out: RmpNode[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "VanderbiltCampusGameDev/1.0",
      },
      body: JSON.stringify({
        query: QUERY,
        variables: {
          query: { text: "", schoolID: SCHOOL_ID, fallback: true },
          count: PAGE_SIZE,
          cursor,
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`RateMyProfessors returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      data?: {
        search?: {
          teachers?: {
            pageInfo: { hasNextPage: boolean; endCursor: string | null };
            edges: { node: RmpNode }[];
          };
        };
      };
    };
    const teachers = json.data?.search?.teachers;
    if (!teachers?.edges.length) break;
    for (const e of teachers.edges) out.push(e.node);
    if (!teachers.pageInfo.hasNextPage) break;
    cursor = teachers.pageInfo.endCursor;
  }
  return out;
}

function cleanName(firstRaw: string, lastRaw: string): string | null {
  const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/^(dr\.?|prof\.?|professor)\s+/i, "").trim();
  const isTitleOnly = (s: string) => /^(dr\.?|prof\.?|professor|mr\.?|ms\.?|mrs\.?)$/i.test(s);
  const first = tidy(firstRaw);
  const last = tidy(lastRaw).replace(/^-\s*/, "");
  if (!first || !last || isTitleOnly(first) || isTitleOnly(last)) return null;
  // Drop parenthetical nicknames so floating name tags stay crisp and readable.
  const firstClean = first.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s*"[^"]*"\s*/g, " ").replace(/\s+/g, " ").trim();
  if (!firstClean || firstClean.length < 2 || last.length < 2) return null;
  const full = `${firstClean} ${last}`.replace(/\s+/g, " ").trim();
  if (full.length > 36) return null;
  return full;
}

function buildRoster(nodes: RmpNode[]): CleanEntry[] {
  const byName = new Map<string, { node: RmpNode; name: string; home: ReturnType<typeof resolveDepartment> }>();
  for (const node of nodes) {
    if (!Number.isFinite(node.numRatings) || node.numRatings < MIN_RATINGS) continue;
    const home = resolveDepartment(node.department || "");
    if (!home) continue;
    const name = cleanName(node.firstName || "", node.lastName || "");
    if (!name) continue;
    const key = name.toLowerCase();
    const prev = byName.get(key);
    if (!prev || node.numRatings > prev.node.numRatings) {
      byName.set(key, { node, name, home });
    }
  }

  const byDept = new Map<string, CleanEntry[]>();
  for (const { node, name, home } of byName.values()) {
    if (!home) continue;
    const list = byDept.get(home.department) ?? [];
    list.push({
      id: node.legacyId,
      name,
      department: home.department,
      buildingId: home.buildingId,
      buildingName: home.buildingName,
      ...(home.altBuildingIds ? { altBuildingIds: home.altBuildingIds } : {}),
      numRatings: node.numRatings,
      avgRating: Math.round(node.avgRating * 10) / 10,
    });
    byDept.set(home.department, list);
  }

  const roster: CleanEntry[] = [];
  for (const dept of DEPARTMENT_HOMES) {
    const list = byDept.get(dept.department) ?? [];
    list.sort((a, b) => b.numRatings - a.numRatings || b.avgRating - a.avgRating || a.name.localeCompare(b.name));
    roster.push(...list);
  }
  return roster;
}

function formatTs(roster: CleanEntry[]): string {
  const lines = roster.map((p) => {
    const alts = p.altBuildingIds ? `, altBuildingIds: ${JSON.stringify(p.altBuildingIds)}` : "";
    return `  { id: ${p.id}, name: ${JSON.stringify(p.name)}, department: ${JSON.stringify(p.department)}, buildingId: ${JSON.stringify(p.buildingId)}, buildingName: ${JSON.stringify(p.buildingName)}${alts}, numRatings: ${p.numRatings}, avgRating: ${p.avgRating} },`;
  });
  return `// Generated by tools/fetch/professors.ts from RateMyProfessors public listings for Vanderbilt University.
// Regenerate with: node --import tsx tools/fetch/professors.ts

export interface ProfessorEntry {
  readonly id: number;
  readonly name: string;
  readonly department: string;
  readonly buildingId: string;
  readonly buildingName: string;
  readonly altBuildingIds?: readonly string[];
  readonly numRatings: number;
  readonly avgRating: number;
}

export const PROFESSOR_ROSTER: readonly ProfessorEntry[] = [
${lines.join("\n")}
];
`;
}

async function main(): Promise<void> {
  const raw = await fetchAll();
  const roster = buildRoster(raw);
  const outPath = resolve("shared/professorRoster.ts");
  writeFileSync(outPath, formatTs(roster), "utf8");
  const counts = new Map<string, number>();
  for (const p of roster) counts.set(p.buildingName, (counts.get(p.buildingName) ?? 0) + 1);
  console.log(`Wrote ${roster.length} professors (from ${raw.length} RMP records) to ${outPath}`);
  for (const [b, n] of [...counts.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(n).padStart(3)}  ${b}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
