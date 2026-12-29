// Writes shared/secRosters.ts: the 2026 starters of the 16 SEC teams for the football game, with ratings of our own (docs/plans/football.md).
// Run: npm run data:rosters   (delete data/football to download again; edit secStarters.json and run again to change who starts)
//
// Every name, number, height and weight is from ESPN's public roster. Who starts is from tools/fetch/secStarters.json. A slot it does not fill, or a
// name not on the roster, goes to the best guess: most attempts, catches or tackles at the position, then experience, then weight.
//
// Ratings, 1 to 99. Nothing is taken from any other game. z(...) is how many standard deviations a number is above the mean of the 16 teams' starters in
// the same kind of slot (DE and DT, CB and S apart), and a z of several numbers is the z of their weighted sum:
//   a skill the position lives by  = 75 + 7 * z(his 2026 stats), kept within 55 to 96. Which stats: SKILLS below
//   speed and strength             = typical of the position (TYPICAL), then 0.45 off speed and 0.6 onto strength for every kg above the usual weight
//   blocking by linemen            = 75 + 7 * z(team yards a carry, sacks given up per pass, his weight and experience): linemen have no stats of their own
//   anything else                  = typical of the position, with up to 3 either way by weight so that players differ
// Rates count RATE_PRIOR tries of average play as well, so three lucky carries do not make a star.
// Stars, 1 to 5: 3 + 1.3 * z(team overall), overall being the mean skill of the starters with the quarterback counted three times.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { DEFENSE_SLOTS, OFFENSE_SLOTS, type Position, type Ratings, type TeamId } from "../../src/sim/footballTypes";

const RAW = "data/football";
const STARTERS = "tools/fetch/secStarters.json";
const OUT = "shared/secRosters.ts";
const ESPN: Record<TeamId, number> = {
  alabama: 333, arkansas: 8, auburn: 2, florida: 57, georgia: 61, kentucky: 96, lsu: 99, "mississippi-state": 344, missouri: 142, oklahoma: 201,
  "ole-miss": 145, "south-carolina": 2579, tennessee: 2633, texas: 251, "texas-am": 245, vanderbilt: 238,
};
const TEAMS = Object.keys(ESPN) as TeamId[];
const TEAM_URL = "https://site.api.espn.com/apis/site/v2/sports/football/college-football/teams";
const STATS_URL = "https://site.web.api.espn.com/apis/common/v3/sports/football/college-football/statistics/byathlete?season=2026&seasontype=2&conference=8&limit=100&isqualified=false";

// Download

/** One download, kept in data/football. Asks again only when the file is gone. */
async function get<T>(name: string, url: string): Promise<T> {
  const file = `${RAW}/${name}.json`;
  if (!existsSync(file)) {
    mkdirSync(RAW, { recursive: true });
    const res = await fetch(url, { headers: { "User-Agent": "campus-game-dev/0.1" } });
    if (!res.ok) throw new Error(`${res.status} from ${url}`);
    const body = await res.text();
    JSON.parse(body); // never cache an error page
    writeFileSync(file, body);
    await new Promise((r) => setTimeout(r, 1000));
  }
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

interface RawRoster { athletes: { items: { id: string; displayName: string; jersey?: string; height?: number; weight?: number; position: { abbreviation: string }; experience?: { years?: number } }[] }[] }
interface RawTeam { results: { stats: { categories: { name: string; stats: { name: string; value: number | null }[] }[] } } }
interface RawPage {
  pagination: { pages: number };
  categories: { name: string; names: string[] }[];
  athletes: { athlete: { id: string }; categories: { name: string; values: (number | null)[] }[] }[];
}

/** "category.stat" to its value. Missing means none. */
type Stats = Map<string, number>;
const stat = (s: Stats, key: string) => s.get(key) ?? 0;

const statsOf = new Map<string, Stats>();
for (const set of ["offense:passing", "offense:rushing", "offense:receiving", "defense", "specialTeams:kicking"]) { // without a category the numbers come back empty
  for (let p = 1, pages = 1; p <= pages; p++) {
    const page = await get<RawPage>(`stats-${set.replace(":", "-")}-${p}`, `${STATS_URL}&category=${set}&page=${p}`);
    pages = page.pagination.pages;
    const names = new Map(page.categories.map((c) => [c.name, c.names]));
    for (const a of page.athletes) {
      const mine = statsOf.get(a.athlete.id) ?? new Map<string, number>();
      statsOf.set(a.athlete.id, mine);
      for (const c of a.categories) c.values.forEach((v, i) => { if (v !== null) mine.set(`${c.name}.${names.get(c.name)?.[i]}`, v); });
    }
  }
}

// Players

/** What a slot asks for. DE and DT, like CB and S, are told apart so that they are compared with their own kind. */
type Kind = "QB" | "RB" | "WR" | "TE" | "OL" | "DE" | "DT" | "LB" | "CB" | "S" | "K";
interface Person { name: string; number: number; listed: string; cm: number; kg: number; lb: number; years: number; s: Stats }
interface Starter extends Person { team: TeamId; kind: Kind; ratings: Ratings; skill: number }

const LISTED: Record<Kind, readonly string[]> = { // ESPN's position names that fit a slot. Many teams list only DL and DB
  QB: ["QB"], RB: ["RB", "FB"], WR: ["WR"], TE: ["TE"], OL: ["OL", "OT", "OG", "C", "G", "T"], DE: ["DE", "EDGE", "DL"], DT: ["DT", "DL"], LB: ["LB"], CB: ["CB", "DB"], S: ["S", "DB"], K: ["PK", "K"],
};
/** Lists of starters call an edge rusher a linebacker or an end, and a nickel back a linebacker, so names are looked up more widely. */
const NEAR: Partial<Record<Kind, readonly string[]>> = { DE: ["LB", "DT"], DT: ["DE", "EDGE"], LB: ["EDGE", "DE", "S", "DB", "CB", "DL"], CB: ["S"], S: ["CB", "LB"], TE: ["RB", "WR"], WR: ["RB", "TE"], RB: ["WR"] };
const EDGE_MAX_LB = 276; // a DL lighter than this plays end, a heavier one tackle
const CORNER_MAX_LB = 193; // the same for a DB: corner or safety

const kindOf = (slot: string): Kind => (/^[LR][TG]$|^C$/.test(slot) ? "OL" : slot.replace(/\d$/, "")) as Kind;
const posOf = (k: Kind): Position => (k === "DE" || k === "DT" ? "DL" : k);

async function readTeam(t: TeamId): Promise<Person[]> {
  const raw = await get<RawRoster>(`roster-${t}`, `${TEAM_URL}/${ESPN[t]}/roster?limit=300`); // without a limit only the first 100 come
  return raw.athletes.flatMap((g) => g.items).flatMap((a) => (a.jersey === undefined || !a.height || !a.weight ? [] : [{
    name: a.displayName, number: Number(a.jersey), listed: a.position.abbreviation, cm: Math.round(a.height * 2.54), kg: Math.round(a.weight * 0.45359237), lb: a.weight,
    years: a.experience?.years ?? 1, s: statsOf.get(a.id) ?? new Map<string, number>(),
  }]));
}

/** An outside linebacker who really plays on the line: heavy, and a fifth of his tackles are behind it. */
const edgeRusher = (p: Person) => p.listed === "LB" && p.lb >= 235 && stat(p.s, "defensive.tacklesForLoss") >= Math.max(5, stat(p.s, "defensive.totalTackles") / 5);

function fits(p: Person, k: Kind): boolean {
  if (edgeRusher(p)) return k === "DE";
  if (!LISTED[k].includes(p.listed)) return false;
  if (p.listed === "DL") return p.lb < EDGE_MAX_LB === (k === "DE");
  if (p.listed === "DB") return p.lb < CORNER_MAX_LB === (k === "CB");
  return true;
}

/** How much he played, for guessing a starter. */
function played(p: Person, k: Kind): number {
  if (k === "QB") return stat(p.s, "passing.passingAttempts");
  if (k === "RB") return stat(p.s, "rushing.rushingAttempts");
  if (k === "WR" || k === "TE") return stat(p.s, "receiving.receptions");
  if (k === "K") return stat(p.s, "kicking.fieldGoalAttempts") + stat(p.s, "kicking.extraPointAttempts") / 4;
  if (k === "OL") return 0;
  return stat(p.s, "defensive.totalTackles") + stat(p.s, "defensive.tacklesForLoss") + stat(p.s, "defensive.passesDefended");
}

// Starters by name

interface Listed { source: string; asOf: string; offense: string[]; defense: string[]; kicker: string }
const listed: Partial<Record<TeamId, Listed>> = existsSync(STARTERS) ? JSON.parse(readFileSync(STARTERS, "utf8")) as Partial<Record<TeamId, Listed>> : {};

const words = (n: string) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[.'\u2018\u2019]/g, "").replace(/-/g, " ").split(/\s+/).filter((w) => w && !/^(jr|sr|ii|iii|iv|v)$/.test(w));
const last = (n: string) => words(n).at(-1) ?? "";

/** By the whole name, or when loose by last name and first letter, then by last name alone. Only when a single player fits. */
function find(name: string, k: Kind, people: readonly Person[], loose: boolean): Person | undefined {
  const near = people.filter((p) => fits(p, k) || LISTED[k].includes(p.listed) || NEAR[k]?.includes(p.listed));
  const one = (of: readonly Person[], ok: (p: Person) => boolean) => { const hit = of.filter(ok); return hit.length === 1 ? hit[0] : undefined; };
  const key = words(name).join("");
  if (!loose) return one(near, (p) => words(p.name).join("") === key) ?? one(people, (p) => words(p.name).join("") === key);
  return one(near, (p) => last(p.name) === last(name) && words(p.name)[0]?.[0] === words(name)[0]?.[0]) ?? one(near, (p) => last(p.name) === last(name));
}

const notes: string[] = [];
const guessed = new Map<TeamId, number>();
const SLOTS = [...OFFENSE_SLOTS, ...DEFENSE_SLOTS, "K"] as const;
const starters: Starter[] = []; // 23 a team, in SLOTS order
for (const team of TEAMS) {
  const people = await readTeam(team);
  const want = listed[team];
  const names = want ? [...OFFENSE_SLOTS.map((_, i) => want.offense[i]), ...DEFENSE_SLOTS.map((_, i) => want.defense[i]), want.kicker] : [];
  const used = new Set<Person>();
  const picks: (Person | undefined)[] = SLOTS.map(() => undefined);
  for (const loose of [false, true]) SLOTS.forEach((slot, i) => { // whole names first, so that a loose match never takes a man listed elsewhere
    const name = names[i];
    if (!name || picks[i]) return;
    const who = find(name, kindOf(slot), people.filter((p) => !used.has(p)), loose);
    if (who) { picks[i] = who; used.add(who); }
    if (loose) notes.push(`${team} ${slot}: ${name} ${who ? `taken to be ${who.name}` : "not found"}`);
  });
  guessed.set(team, picks.filter((p) => !p).length);
  SLOTS.forEach((slot, i) => {
    const kind = kindOf(slot);
    let p = picks[i];
    if (!p) {
      p = people.filter((q) => fits(q, kind) && !used.has(q)).sort((a, b) => played(b, kind) - played(a, kind) || b.years - a.years || b.kg - a.kg)[0];
      if (!p) throw new Error(`${team} has nobody left for ${slot}`);
      used.add(p);
      if (want) notes.push(`${team} ${slot}: guessed ${p.name}`);
    }
    starters.push({ ...p, team, kind, skill: 0, ratings: { speed: 0, strength: 0, block: 0, rush: 0, cover: 0, catch: 0, throw: 0, carry: 0, tackle: 0, kick: 0 } });
  });
}

// Ratings

const teamStats = new Map<TeamId, Stats>();
for (const t of TEAMS) {
  const raw = await get<RawTeam>(`team-${t}`, `${TEAM_URL}/${ESPN[t]}/statistics`);
  teamStats.set(t, new Map(raw.results.stats.categories.flatMap((c) => c.stats.map((s) => [`${c.name}.${s.name}`, s.value ?? 0] as const))));
}

type Measure = (p: Starter) => number;
const S = (key: string): Measure => (p) => stat(p.s, key);
const T = (key: string, per?: string): Measure => (p) => { const s = teamStats.get(p.team) ?? new Map<string, number>(); return stat(s, key) / (per ? stat(s, per) || 1 : 1); };
const RATE_PRIOR: Record<string, readonly [tries: number, average: number]> = {
  "passing.passingAttempts": [60, 7.5], "rushing.rushingAttempts": [30, 4.7], "receiving.receptions": [10, 12.5], "kicking.fieldGoalAttempts": [5, 0.78],
};
/** A total per try, with some average tries mixed in. */
const rate = (total: Measure, tries: string): Measure => (p) => { const [n, avg] = RATE_PRIOR[tries]!; return (total(p) + n * avg) / (stat(p.s, tries) + n); };
/** Throwing yards with 20 more for a touchdown and 45 off for an interception, the usual adjusted yards. */
const passed: Measure = (p) => stat(p.s, "passing.passingYards") + 20 * stat(p.s, "passing.passingTouchdowns") - 45 * stat(p.s, "passing.interceptions");

type Skill = readonly (readonly [weight: number, m: Measure])[];
const CATCHES: Skill = [[1, S("receiving.receptions")], [1.5, S("receiving.receivingYards")], [0.7, S("receiving.receivingTouchdowns")], [0.5, rate(S("receiving.receivingYards"), "receiving.receptions")]];
const RUNS: Skill = [[1.5, S("rushing.rushingYards")], [1, rate(S("rushing.rushingYards"), "rushing.rushingAttempts")], [0.5, S("rushing.rushingTouchdowns")]];
const RUSHES: Skill = [[1.5, S("defensive.sacks")], [1, S("defensive.tacklesForLoss")]];
const COVERS: Skill = [[1, S("defensive.passesDefended")], [1, S("defensiveinterceptions.interceptions")]];
const TACKLES: Skill = [[1, S("defensive.totalTackles")], [0.4, S("defensive.tacklesForLoss")]];
const LINE_RUSHES: Skill = [...RUSHES, [0.7, T("defensive.sacks", "defensive.teamGamesPlayed")]];
const BLOCKS: Skill = [[1.5, T("rushing.yardsPerRushAttempt")], [-1, T("passing.sacks", "passing.passingAttempts")], [0.5, (p) => p.kg], [0.8, (p) => p.years]];
/** What each position is judged by. The mean of its row is what the player adds to the team overall. */
const SKILLS: Record<Kind, Partial<Record<keyof Ratings, Skill>>> = {
  QB: { throw: [[2, rate(passed, "passing.passingAttempts")], [1, S("passing.passingYards")], [0.7, S("passing.completionPct")]] },
  RB: { carry: RUNS }, WR: { catch: CATCHES }, TE: { catch: CATCHES }, OL: { block: BLOCKS },
  DE: { rush: LINE_RUSHES, tackle: TACKLES }, DT: { rush: LINE_RUSHES, tackle: TACKLES },
  LB: { tackle: TACKLES, rush: RUSHES, cover: COVERS }, CB: { cover: COVERS, tackle: TACKLES }, S: { cover: COVERS, tackle: TACKLES },
  K: { kick: [[1.5, rate(S("kicking.fieldGoalsMade"), "kicking.fieldGoalAttempts")], [1, S("kicking.longFieldGoalMade")], [0.7, S("kicking.fieldGoalsMade50")], [0.4, S("kicking.extraPointPct")]] },
};
const EXTRA: Partial<Record<Kind, Partial<Record<keyof Ratings, Skill>>>> = { // moves a typical rating by 4 a standard deviation: useful, not what he is there for
  QB: { speed: RUNS, carry: RUNS }, RB: { catch: CATCHES, speed: [[1, rate(S("rushing.rushingYards"), "rushing.rushingAttempts")]] },
  WR: { speed: [[1, rate(S("receiving.receivingYards"), "receiving.receptions")]] }, TE: { block: [[1, T("rushing.yardsPerRushAttempt")], [1, (p) => p.kg]] },
};

const RATINGS = ["speed", "strength", "block", "rush", "cover", "catch", "throw", "carry", "tackle", "kick"] as const satisfies readonly (keyof Ratings)[];
/** kg, then the ten ratings in the order above for a man of that weight. A 0 is worked out from SKILLS instead. */
const TYPICAL: Record<Kind, readonly number[]> = {
  QB: [96, 72, 54, 24, 18, 24, 38, 0, 62, 24, 20],
  RB: [96, 86, 66, 46, 24, 30, 62, 16, 0, 30, 10],
  WR: [88, 88, 50, 40, 18, 34, 0, 18, 66, 28, 12],
  TE: [111, 74, 70, 65, 30, 28, 0, 12, 58, 36, 8],
  OL: [142, 48, 84, 0, 30, 12, 24, 8, 20, 34, 6],
  DE: [118, 70, 78, 40, 0, 32, 32, 8, 28, 0, 6],
  DT: [138, 54, 86, 44, 0, 18, 24, 6, 20, 0, 5],
  LB: [105, 78, 72, 38, 0, 0, 46, 10, 36, 0, 8],
  CB: [86, 89, 50, 26, 30, 0, 60, 12, 52, 0, 10],
  S: [92, 86, 58, 30, 38, 0, 58, 12, 50, 0, 10],
  K: [86, 58, 36, 14, 10, 14, 30, 26, 28, 22, 0],
};

/** z of each number among the rest. All 0 when they are all the same. */
function zs(values: readonly number[]): number[] {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  return values.map((v) => (sd > 1e-9 ? (v - mean) / sd : 0));
}
function form(skill: Skill, of: readonly Starter[]): number[] {
  const parts = skill.map(([w, m]) => zs(of.map(m)).map((z) => w * z));
  return zs(of.map((_, i) => parts.reduce((sum, p) => sum + p[i]!, 0)));
}
const clamp = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)));

for (const kind of Object.keys(SKILLS) as Kind[]) {
  const pool = starters.filter((p) => p.kind === kind);
  const [kg, ...typical] = TYPICAL[kind] as [number, ...number[]];
  const skills = Object.entries(SKILLS[kind]) as [keyof Ratings, Skill][];
  RATINGS.forEach((r, i) => {
    const extra = EXTRA[kind]?.[r];
    const move = extra ? form(extra, pool).map((z) => 4 * Math.max(-2, Math.min(2, z))) : null;
    pool.forEach((p, j) => {
      const over = p.kg - kg;
      const byWeight = r === "speed" ? -0.45 * over : r === "strength" ? 0.6 * over : Math.max(-3, Math.min(3, over * (r === "block" || r === "rush" || r === "tackle" ? 0.4 : -0.4)));
      p.ratings[r] = clamp(typical[i]! + byWeight + (move?.[j] ?? 0), 1, 95);
    });
  });
  for (const [r, skill] of skills) form(skill, pool).forEach((z, j) => { pool[j]!.ratings[r] = clamp(75 + 7 * z, 55, 96); });
  for (const p of pool) p.skill = skills.reduce((sum, [r]) => sum + p.ratings[r], 0) / skills.length;
}

const overall = TEAMS.map((t) => {
  const mine = starters.filter((p) => p.team === t);
  return mine.reduce((sum, p) => sum + p.skill * (p.kind === "QB" ? 3 : 1), 0) / (mine.length + 2);
});
const stars = zs(overall).map((z) => clamp(3 + 1.3 * z, 1, 5));

// Write

const date = statSync(`${RAW}/roster-vanderbilt.json`).mtime.toISOString().slice(0, 10);
const key = (t: string) => (t.includes("-") ? JSON.stringify(t) : t);
const line = (p: Starter, slot: string) => `p(${JSON.stringify(p.name)}, ${p.number}, "${posOf(p.kind)}", ${p.cm}, ${p.kg}, ${RATINGS.map((r) => p.ratings[r]).join(", ")}), // ${slot}`;
const blocks = TEAMS.map((t, i) => {
  const mine = starters.slice(i * SLOTS.length, (i + 1) * SLOTS.length).map((p, j) => line(p, SLOTS[j]!));
  const n = guessed.get(t) ?? 0;
  const from = listed[t] ? `${listed[t].source} (${listed[t].asOf})${n ? `, ${n} guessed from stats` : ""}` : "guessed from stats";
  return `  // Starters: ${from}
  ${key(t)}: {
    offense: [
${mine.slice(0, 11).map((l) => `      ${l}`).join("\n")}
    ],
    defense: [
${mine.slice(11, 22).map((l) => `      ${l}`).join("\n")}
    ],
    kicker: ${mine[22]}
  },`;
});
writeFileSync(OUT, `// Written by tools/fetch/secRosters.ts (npm run data:rosters). Do not edit by hand. The ratings formula is explained there.
import type { FootballPlayer, Position, Roster, TeamId } from "../src/sim/footballTypes";

export const SEC_ROSTERS_DATE = "${date}";
export const SEC_ROSTERS_SOURCE = "Names, numbers, sizes and 2026 stats: ESPN public rosters and statistics. Ratings: our own formula.";

const p = (name: string, number: number, pos: Position, heightCm: number, weightKg: number, ${RATINGS.map((r) => (r === "catch" || r === "throw" ? `${r}_` : r)).join(": number, ")}: number): FootballPlayer =>
  ({ name, number, pos, heightCm, weightKg, ratings: { ${RATINGS.map((r) => (r === "catch" || r === "throw" ? `${r}: ${r}_` : r)).join(", ")} } });

/** From the team's overall, against the other 15. */
export const SEC_STARS: Record<TeamId, number> = { ${TEAMS.map((t, i) => `${key(t)}: ${stars[i]}`).join(", ")} };

/** Offense in OFFENSE_SLOTS order, defense in DEFENSE_SLOTS order. */
export const SEC_ROSTERS: Record<TeamId, Roster> = {
${blocks.join("\n")}
};
`);

for (const n of notes) console.log(n);
console.log(TEAMS.map((t, i) => `${t}: overall ${overall[i]!.toFixed(1)}, ${stars[i]} stars, ${guessed.get(t)} of ${SLOTS.length} guessed`).join("\n"));
