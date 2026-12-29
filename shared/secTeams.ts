// 2026 SEC football teams: colors from each school's brand guidelines, traditional home and away uniforms,
// served logo paths. The stars come from the starters' ratings, so they say how strong a team really plays here. Pure data.

import { CONFIG } from "../src/core/config";
import type { FootballPlayer, FootballTeam, Position, Ratings, RGB, Roster, TeamId } from "../src/sim/footballTypes";
import { SEC_ROSTERS, SEC_STARS } from "./secRosters";

const WHITE: RGB = [1.0, 1.0, 1.0]; // #FFFFFF
const BLACK: RGB = [0.0, 0.0, 0.0]; // #000000

export const SEC_TEAMS: readonly FootballTeam[] = [
  {
    id: "alabama",
    name: "Alabama Crimson Tide",
    short: "ALA",
    home: {
      helmet: [0.62, 0.106, 0.196], // #9E1B32 Crimson Flame
      jersey: [0.62, 0.106, 0.196], // #9E1B32 Crimson Flame
      pants: WHITE, // #FFFFFF
      trim: [0.51, 0.541, 0.561], // #828A8F Capstone Gray
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.62, 0.106, 0.196], // #9E1B32 Crimson Flame
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.62, 0.106, 0.196], // #9E1B32 Crimson Flame
      digits: [0.62, 0.106, 0.196], // #9E1B32 Crimson Flame
    },
    logo: "/football/logos/alabama.svg",
    stars: SEC_STARS["alabama"], // 2026 record: 9-3
  },
  {
    id: "arkansas",
    name: "Arkansas Razorbacks",
    short: "ARK",
    home: {
      helmet: [0.616, 0.133, 0.208], // #9D2235 Cardinal
      jersey: [0.616, 0.133, 0.208], // #9D2235 Cardinal
      pants: WHITE, // #FFFFFF
      trim: WHITE, // #FFFFFF
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.616, 0.133, 0.208], // #9D2235 Cardinal
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.616, 0.133, 0.208], // #9D2235 Cardinal
      digits: [0.616, 0.133, 0.208], // #9D2235 Cardinal
    },
    logo: "/football/logos/arkansas.png",
    stars: SEC_STARS["arkansas"], // 2026 record: 4-8
  },
  {
    id: "auburn",
    name: "Auburn Tigers",
    short: "AUB",
    home: {
      helmet: WHITE, // #FFFFFF traditional Auburn white helmet
      jersey: [0.043, 0.137, 0.255], // #0B2341 Auburn Blue
      pants: WHITE, // #FFFFFF
      trim: [0.91, 0.38, 0.0], // #E86100 Auburn Orange
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: WHITE, // #FFFFFF
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.91, 0.38, 0.0], // #E86100 Auburn Orange
      digits: [0.043, 0.137, 0.255], // #0B2341 Auburn Blue
    },
    logo: "/football/logos/auburn.svg",
    stars: SEC_STARS["auburn"], // 2026 record: 8-4
  },
  {
    id: "florida",
    name: "Florida Gators",
    short: "FLA",
    home: {
      helmet: [0.98, 0.275, 0.086], // #FA4616 Gator Orange
      jersey: [0.0, 0.129, 0.647], // #0021A5 Gator Blue
      pants: [0.98, 0.275, 0.086], // #FA4616 Gator Orange
      trim: [0.98, 0.275, 0.086], // #FA4616 Gator Orange
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.98, 0.275, 0.086], // #FA4616 Gator Orange
      jersey: WHITE, // #FFFFFF
      pants: [0.0, 0.129, 0.647], // #0021A5 Gator Blue
      trim: [0.98, 0.275, 0.086], // #FA4616 Gator Orange
      digits: [0.0, 0.129, 0.647], // #0021A5 Gator Blue
    },
    logo: "/football/logos/florida.svg",
    stars: SEC_STARS["florida"], // 2026 record: 8-4
  },
  {
    id: "georgia",
    name: "Georgia Bulldogs",
    short: "UGA",
    home: {
      helmet: [0.729, 0.047, 0.184], // #BA0C2F Bulldog Red
      jersey: [0.729, 0.047, 0.184], // #BA0C2F Bulldog Red
      pants: [0.655, 0.663, 0.675], // #A7A9AC Silver
      trim: BLACK, // #000000 Arch Black
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.729, 0.047, 0.184], // #BA0C2F Bulldog Red
      jersey: WHITE, // #FFFFFF
      pants: [0.655, 0.663, 0.675], // #A7A9AC Silver
      trim: [0.729, 0.047, 0.184], // #BA0C2F Bulldog Red
      digits: BLACK, // #000000 Arch Black
    },
    logo: "/football/logos/georgia.svg",
    stars: SEC_STARS["georgia"], // 2026 record: 12-1
  },
  {
    id: "kentucky",
    name: "Kentucky Wildcats",
    short: "UK",
    home: {
      helmet: [0.0, 0.2, 0.627], // #0033A0 Wildcat Blue
      jersey: [0.0, 0.2, 0.627], // #0033A0 Wildcat Blue
      pants: WHITE, // #FFFFFF
      trim: WHITE, // #FFFFFF
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.0, 0.2, 0.627], // #0033A0 Wildcat Blue
      jersey: WHITE, // #FFFFFF
      pants: [0.0, 0.2, 0.627], // #0033A0 Wildcat Blue
      trim: [0.0, 0.2, 0.627], // #0033A0 Wildcat Blue
      digits: [0.0, 0.2, 0.627], // #0033A0 Wildcat Blue
    },
    logo: "/football/logos/kentucky.svg",
    stars: SEC_STARS["kentucky"], // 2026 record: 8-4
  },
  {
    id: "lsu",
    name: "LSU Tigers",
    short: "LSU",
    // Note: LSU often wears white at home in Tiger Stadium; purple is used as home here so every home vs away jersey pairing stays distinct.
    home: {
      helmet: [0.992, 0.816, 0.137], // #FDD023 LSU Gold
      jersey: [0.275, 0.114, 0.486], // #461D7C LSU Purple
      pants: [0.992, 0.816, 0.137], // #FDD023 LSU Gold
      trim: [0.992, 0.816, 0.137], // #FDD023 LSU Gold
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.992, 0.816, 0.137], // #FDD023 LSU Gold
      jersey: WHITE, // #FFFFFF
      pants: [0.992, 0.816, 0.137], // #FDD023 LSU Gold
      trim: [0.992, 0.816, 0.137], // #FDD023 LSU Gold
      digits: [0.275, 0.114, 0.486], // #461D7C LSU Purple
    },
    logo: "/football/logos/lsu.svg",
    stars: SEC_STARS["lsu"], // 2026 record: 7-5
  },
  {
    id: "mississippi-state",
    name: "Mississippi State Bulldogs",
    short: "MSST",
    home: {
      helmet: [0.365, 0.09, 0.145], // #5D1725 MSState Maroon
      jersey: [0.365, 0.09, 0.145], // #5D1725 MSState Maroon
      pants: WHITE, // #FFFFFF
      trim: [0.757, 0.776, 0.784], // #C1C6C8 Supporting Gray
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.365, 0.09, 0.145], // #5D1725 MSState Maroon
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.365, 0.09, 0.145], // #5D1725 MSState Maroon
      digits: [0.365, 0.09, 0.145], // #5D1725 MSState Maroon
    },
    logo: "/football/logos/mississippi-state.svg",
    stars: SEC_STARS["mississippi-state"], // 2026 record: 5-7
  },
  {
    id: "missouri",
    name: "Missouri Tigers",
    short: "MIZ",
    home: {
      helmet: BLACK, // #000000 Tiger Paw Black
      jersey: BLACK, // #000000 Tiger Paw Black
      pants: [0.992, 0.718, 0.098], // #FDB719 Mizzou Gold
      trim: [0.992, 0.718, 0.098], // #FDB719 Mizzou Gold
      digits: [0.992, 0.718, 0.098], // #FDB719 Mizzou Gold
    },
    away: {
      helmet: BLACK, // #000000 Tiger Paw Black
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.992, 0.718, 0.098], // #FDB719 Mizzou Gold
      digits: BLACK, // #000000 Tiger Paw Black
    },
    logo: "/football/logos/missouri.svg",
    stars: SEC_STARS["missouri"], // 2026 record: 7-5
  },
  {
    id: "oklahoma",
    name: "Oklahoma Sooners",
    short: "OU",
    home: {
      helmet: [0.518, 0.086, 0.09], // #841617 Oklahoma Crimson
      jersey: [0.518, 0.086, 0.09], // #841617 Oklahoma Crimson
      pants: WHITE, // #FFFFFF
      trim: [0.992, 0.976, 0.847], // #FDF9D8 Oklahoma Cream
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.518, 0.086, 0.09], // #841617 Oklahoma Crimson
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.518, 0.086, 0.09], // #841617 Oklahoma Crimson
      digits: [0.518, 0.086, 0.09], // #841617 Oklahoma Crimson
    },
    logo: "/football/logos/oklahoma.svg",
    stars: SEC_STARS["oklahoma"], // 2026 record: 8-4
  },
  {
    id: "ole-miss",
    name: "Ole Miss Rebels",
    short: "MISS",
    home: {
      helmet: [0.078, 0.129, 0.239], // #14213D Navy Blue
      jersey: [0.078, 0.129, 0.239], // #14213D Navy Blue
      pants: [0.455, 0.463, 0.475], // #747679 Gray
      trim: [0.808, 0.067, 0.149], // #CE1126 Cardinal Red
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.078, 0.129, 0.239], // #14213D Navy Blue
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.808, 0.067, 0.149], // #CE1126 Cardinal Red
      digits: [0.078, 0.129, 0.239], // #14213D Navy Blue
    },
    logo: "/football/logos/ole-miss.svg",
    stars: SEC_STARS["ole-miss"], // 2026 record: 8-4
  },
  {
    id: "south-carolina",
    name: "South Carolina Gamecocks",
    short: "SC",
    home: {
      helmet: [0.451, 0.0, 0.039], // #73000A Garnet
      jersey: [0.451, 0.0, 0.039], // #73000A Garnet
      pants: WHITE, // #FFFFFF
      trim: BLACK, // #000000
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: WHITE, // #FFFFFF
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.451, 0.0, 0.039], // #73000A Garnet
      digits: [0.451, 0.0, 0.039], // #73000A Garnet
    },
    logo: "/football/logos/south-carolina.svg",
    stars: SEC_STARS["south-carolina"], // 2026 record: 6-6
  },
  {
    id: "tennessee",
    name: "Tennessee Volunteers",
    short: "TENN",
    home: {
      helmet: WHITE, // #FFFFFF
      jersey: [1.0, 0.51, 0.0], // #FF8200 Tennessee Orange
      pants: WHITE, // #FFFFFF
      trim: [0.294, 0.294, 0.294], // #4B4B4B Smokey Gray
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: WHITE, // #FFFFFF
      jersey: WHITE, // #FFFFFF
      pants: [1.0, 0.51, 0.0], // #FF8200 Tennessee Orange
      trim: [1.0, 0.51, 0.0], // #FF8200 Tennessee Orange
      digits: [1.0, 0.51, 0.0], // #FF8200 Tennessee Orange
    },
    logo: "/football/logos/tennessee.svg",
    stars: SEC_STARS["tennessee"], // 2026 record: 10-2
  },
  {
    id: "texas",
    name: "Texas Longhorns",
    short: "TEX",
    home: {
      helmet: WHITE, // #FFFFFF
      jersey: [0.749, 0.341, 0.0], // #BF5700 Burnt Orange
      pants: WHITE, // #FFFFFF
      trim: [0.2, 0.247, 0.282], // #333F48 Charcoal
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: WHITE, // #FFFFFF
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.749, 0.341, 0.0], // #BF5700 Burnt Orange
      digits: [0.749, 0.341, 0.0], // #BF5700 Burnt Orange
    },
    logo: "/football/logos/texas.svg",
    stars: SEC_STARS["texas"], // 2026 record: 10-3
  },
  {
    id: "texas-am",
    name: "Texas A&M Aggies",
    short: "TAMU",
    home: {
      helmet: [0.314, 0.0, 0.0], // #500000 Aggie Maroon
      jersey: [0.314, 0.0, 0.0], // #500000 Aggie Maroon
      pants: WHITE, // #FFFFFF
      trim: WHITE, // #FFFFFF
      digits: WHITE, // #FFFFFF
    },
    away: {
      helmet: [0.314, 0.0, 0.0], // #500000 Aggie Maroon
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.314, 0.0, 0.0], // #500000 Aggie Maroon
      digits: [0.314, 0.0, 0.0], // #500000 Aggie Maroon
    },
    logo: "/football/logos/texas-am.png",
    stars: SEC_STARS["texas-am"], // 2026 record: 4-8
  },
  {
    id: "vanderbilt",
    name: "Vanderbilt Commodores",
    short: "VAN",
    home: {
      helmet: BLACK, // #000000
      jersey: BLACK, // #000000
      pants: BLACK, // #000000
      trim: [0.812, 0.682, 0.439], // #CFAE70 Flat Gold
      digits: [0.812, 0.682, 0.439], // #CFAE70 Flat Gold
    },
    away: {
      helmet: BLACK, // #000000
      jersey: WHITE, // #FFFFFF
      pants: WHITE, // #FFFFFF
      trim: [0.812, 0.682, 0.439], // #CFAE70 Flat Gold
      digits: [0.11, 0.11, 0.11], // #1C1C1C University Black
    },
    logo: "/football/logos/vanderbilt.svg",
    stars: SEC_STARS["vanderbilt"], // 2026 record: 4-8
  },
];

const BY_ID: ReadonlyMap<TeamId, FootballTeam> = new Map(SEC_TEAMS.map((t) => [t.id, t]));

export function teamOf(id: TeamId): FootballTeam {
  const team = BY_ID.get(id);
  if (!team) throw new Error(`Unknown SEC team id: ${id}`);
  return team;
}

const EVERYONE = Object.values(SEC_ROSTERS).flatMap((r) => [...r.offense, ...r.defense]);
const usual = new Map<Position, Ratings>();
/** The league's average for a position. */
function usualAt(pos: Position): Ratings {
  let r = usual.get(pos);
  if (!r) {
    const mates = EVERYONE.filter((p) => p.pos === pos);
    r = Object.fromEntries((Object.keys(mates[0]!.ratings) as (keyof Ratings)[]).map((k) => [k, mates.reduce((n, p) => n + p.ratings[k], 0) / mates.length])) as unknown as Ratings;
    usual.set(pos, r);
  }
  return r;
}
/** The roster as the play sim wants it: there, par is an average player at his own position, and the position itself already makes a lineman slow. */
export function gameRoster(id: TeamId): Roster {
  const r = SEC_ROSTERS[id], relative = (p: FootballPlayer): FootballPlayer => {
    const avg = usualAt(p.pos), to = (k: keyof Ratings): number => Math.min(99, Math.max(1, Math.round(CONFIG.football.sim.par + p.ratings[k] - avg[k])));
    return { ...p, ratings: Object.fromEntries((Object.keys(p.ratings) as (keyof Ratings)[]).map((k) => [k, to(k)])) as unknown as Ratings };
  };
  return { offense: r.offense.map(relative), defense: r.defense.map(relative), kicker: r.kicker };
}
