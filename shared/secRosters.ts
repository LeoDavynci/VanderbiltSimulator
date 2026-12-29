// Written by tools/fetch/secRosters.ts (npm run data:rosters). Do not edit by hand. The ratings formula is explained there.
import type { FootballPlayer, Position, Roster, TeamId } from "../src/sim/footballTypes";

export const SEC_ROSTERS_DATE = "2026-12-29";
export const SEC_ROSTERS_SOURCE = "Names, numbers, sizes and 2026 stats: ESPN public rosters and statistics. Ratings: our own formula.";

const p = (name: string, number: number, pos: Position, heightCm: number, weightKg: number, speed: number, strength: number, block: number, rush: number, cover: number, catch_: number, throw_: number, carry: number, tackle: number, kick: number): FootballPlayer =>
  ({ name, number, pos, heightCm, weightKg, ratings: { speed, strength, block, rush, cover, catch: catch_, throw: throw_, carry, tackle, kick } });

/** From the team's overall, against the other 15. */
export const SEC_STARS: Record<TeamId, number> = { alabama: 3, arkansas: 1, auburn: 2, florida: 3, georgia: 5, kentucky: 4, lsu: 4, "mississippi-state": 3, missouri: 5, oklahoma: 2, "ole-miss": 4, "south-carolina": 3, tennessee: 4, texas: 4, "texas-am": 1, vanderbilt: 1 };

/** Offense in OFFENSE_SLOTS order, defense in DEFENSE_SLOTS order. */
export const SEC_ROSTERS: Record<TeamId, Roster> = {
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=alabama&id=89923 (2026-12-24)
  alabama: {
    offense: [
      p("Keelon Russell", 12, "QB", 191, 94, 73, 53, 23, 17, 25, 39, 83, 63, 23, 21), // QB
      p("Daniel Hill", 4, "RB", 185, 106, 87, 72, 49, 27, 27, 61, 13, 79, 33, 7), // RB
      p("Derek Meadows", 30, "WR", 196, 96, 81, 55, 43, 21, 31, 64, 15, 63, 31, 9), // WR1
      p("Rico Scott", 7, "WR", 183, 92, 90, 52, 42, 20, 32, 80, 16, 64, 30, 10), // WR2
      p("Lotzeir Brooks", 3, "WR", 175, 89, 91, 51, 40, 18, 34, 78, 18, 66, 28, 12), // WR3
      p("Kaleb Edwards", 81, "TE", 198, 120, 70, 75, 76, 33, 25, 78, 9, 55, 39, 5), // TE
      p("Jackson Lloyd", 77, "OL", 201, 148, 45, 88, 73, 32, 10, 22, 6, 18, 36, 4), // LT
      p("Nick Brooks", 71, "OL", 201, 151, 44, 89, 73, 33, 9, 21, 5, 17, 37, 3), // LG
      p("Mal Waldrep Jr.", 52, "OL", 196, 147, 46, 87, 72, 32, 10, 22, 6, 18, 36, 4), // C
      p("Kaden Strayhorn", 79, "OL", 188, 141, 48, 83, 71, 30, 12, 24, 8, 20, 34, 6), // RG
      p("Tyrell Miller", 65, "OL", 196, 142, 48, 84, 73, 30, 12, 24, 8, 20, 34, 6), // RT
    ],
    defense: [
      p("Fatutoa Henry", 14, "DL", 193, 123, 68, 81, 42, 76, 30, 30, 6, 26, 72, 4), // DE1
      p("Terrance Green", 99, "DL", 196, 142, 52, 88, 46, 80, 16, 22, 4, 18, 74, 3), // DT1
      p("London Simmons", 90, "DL", 191, 136, 55, 85, 43, 76, 19, 25, 7, 21, 74, 6), // DT2
      p("Yhonzae Pierre", 0, "DL", 191, 114, 72, 76, 38, 80, 34, 34, 10, 30, 80, 8), // DE2
      p("Luke Metz", 4, "LB", 191, 107, 77, 73, 39, 68, 83, 45, 9, 35, 78, 7), // LB1
      p("Caleb Woodson", 7, "LB", 191, 109, 76, 74, 40, 73, 81, 44, 8, 34, 77, 6), // LB2
      p("QB Reese", 36, "LB", 183, 104, 78, 71, 38, 71, 72, 46, 10, 36, 71, 8), // LB3
      p("Dijon Lee Jr.", 5, "CB", 193, 92, 86, 54, 28, 32, 79, 58, 10, 50, 76, 8), // CB1
      p("Carmelo O'Neal", 28, "CB", 193, 95, 85, 55, 29, 33, 62, 57, 9, 49, 70, 7), // CB2
      p("Keon Sabb", 3, "S", 185, 93, 86, 59, 30, 38, 71, 58, 12, 50, 67, 10), // S1
      p("Bray Hubbard", 18, "S", 188, 98, 83, 62, 32, 40, 76, 56, 10, 48, 77, 8), // S2
    ],
    kicker: p("Conor Talty", 31, "K", 185, 91, 56, 39, 16, 12, 12, 28, 24, 26, 24, 75), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=arkansas&id=89992 (2026-12-24)
  arkansas: {
    offense: [
      p("KJ Jackson", 7, "QB", 193, 102, 68, 58, 26, 20, 22, 36, 68, 59, 26, 18), // QB
      p("Cam Settles", 27, "RB", 180, 95, 80, 65, 46, 24, 30, 61, 16, 64, 30, 10), // RB
      p("Antonio Jordan", 19, "WR", 198, 103, 82, 59, 43, 21, 31, 71, 15, 63, 31, 9), // WR1
      p("Chris Marshall", 6, "WR", 191, 97, 86, 55, 43, 21, 31, 83, 15, 63, 31, 9), // WR2
      p("Ismael Cisse", 4, "WR", 183, 90, 82, 51, 41, 19, 33, 66, 17, 65, 29, 11), // WR3
      p("Ty Lockwood", 85, "TE", 193, 112, 74, 71, 60, 30, 28, 71, 12, 58, 36, 8), // TE
      p("Kavion Broussard", 75, "OL", 198, 142, 48, 84, 67, 30, 12, 24, 8, 20, 34, 6), // LT
      p("Malachi Breland", 71, "OL", 196, 151, 44, 89, 72, 33, 9, 21, 5, 17, 37, 3), // LG
      p("Kash Courtney", 53, "OL", 193, 137, 50, 81, 63, 28, 14, 26, 10, 22, 32, 8), // C
      p("Kobe Branham", 50, "OL", 196, 152, 44, 90, 69, 33, 9, 21, 5, 17, 37, 3), // RG
      p("Adam Hawkes", 54, "OL", 198, 139, 49, 82, 66, 29, 13, 25, 9, 21, 33, 7), // RT
    ],
    defense: [
      p("Quincy Rhodes Jr.", 97, "DL", 198, 124, 67, 82, 42, 70, 30, 30, 6, 26, 71, 4), // DE1
      p("Carlon Jones", 91, "DL", 188, 148, 50, 92, 47, 70, 15, 21, 3, 17, 71, 2), // DT1
      p("Hunter Osborne", 0, "DL", 193, 142, 52, 88, 46, 67, 16, 22, 4, 18, 70, 3), // DT2
      p("Charlie Collins", 9, "DL", 196, 106, 75, 71, 37, 67, 35, 35, 11, 31, 69, 9), // DE2
      p("Ja'Quavion Smith", 25, "LB", 185, 104, 78, 71, 38, 77, 72, 46, 10, 36, 77, 8), // LB1
      p("Bradley Shaw", 7, "LB", 185, 104, 78, 71, 38, 67, 72, 46, 10, 36, 71, 8), // LB2
      p("Phoenix Jackson", 8, "LB", 183, 100, 80, 69, 36, 67, 68, 48, 12, 38, 67, 10), // LB3
      p("Joker Johnson", 20, "CB", 183, 88, 88, 51, 27, 31, 84, 59, 11, 51, 86, 9), // CB1
      p("Shelton Lewis", 2, "CB", 180, 86, 89, 50, 26, 30, 72, 60, 12, 52, 74, 10), // CB2
      p("Christian Harrison", 1, "S", 183, 92, 86, 58, 30, 38, 74, 58, 12, 50, 70, 10), // S1
      p("Miguel Mitchell", 24, "S", 185, 99, 83, 62, 33, 41, 79, 55, 9, 47, 71, 7), // S2
    ],
    kicker: p("Max Gilbert", 30, "K", 183, 91, 56, 39, 16, 12, 12, 28, 24, 26, 24, 69), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=auburn&id=90061 (2026-12-24)
  auburn: {
    offense: [
      p("Byrum Brown", 17, "QB", 191, 107, 74, 61, 27, 21, 21, 35, 71, 66, 27, 17), // QB
      p("Jeremiah Cobb", 23, "RB", 180, 93, 91, 64, 45, 23, 31, 65, 17, 76, 29, 11), // RB
      p("Chas Nimrod", 5, "WR", 188, 91, 85, 52, 41, 19, 33, 80, 17, 65, 29, 11), // WR1
      p("Keshaun Singleton", 11, "WR", 191, 100, 84, 57, 43, 21, 31, 84, 15, 63, 31, 9), // WR2
      p("Christian Neptune", 8, "WR", 180, 86, 81, 49, 39, 17, 35, 64, 19, 67, 27, 13), // WR3
      p("Jake Johnson", 19, "TE", 198, 111, 74, 70, 64, 30, 28, 67, 12, 58, 36, 8), // TE
      p("Stanton Ramil", 65, "OL", 201, 142, 48, 84, 69, 30, 12, 24, 8, 20, 34, 6), // LT
      p("Kenneth McManus IV", 55, "OL", 188, 143, 48, 85, 67, 30, 12, 24, 8, 20, 34, 6), // LG
      p("Cole Best", 72, "OL", 193, 146, 46, 86, 73, 32, 10, 22, 6, 18, 36, 4), // C
      p("Jacobe' Ward", 74, "OL", 193, 154, 43, 91, 70, 33, 9, 21, 5, 17, 37, 3), // RG
      p("Wilson Zierer", 77, "OL", 198, 143, 48, 85, 65, 30, 12, 24, 8, 20, 34, 6), // RT
    ],
    defense: [
      p("Chris Murray", 13, "DL", 191, 116, 71, 77, 39, 67, 33, 33, 9, 29, 66, 7), // DE1
      p("Dallas Walker IV", 35, "DL", 191, 156, 46, 95, 47, 69, 15, 21, 3, 17, 76, 2), // DT1
      p("Cody Sigler", 94, "DL", 188, 140, 53, 87, 45, 81, 17, 23, 5, 19, 80, 4), // DT2
      p("Da'Shawn Womack", 15, "DL", 196, 120, 69, 79, 41, 74, 31, 31, 7, 27, 75, 5), // DE2
      p("Shadarius Toodle", 24, "LB", 191, 107, 77, 73, 39, 83, 77, 45, 9, 35, 71, 7), // LB1
      p("Elijah Melendez", 9, "LB", 183, 109, 76, 74, 40, 83, 96, 44, 8, 34, 82, 6), // LB2
      p("Coleman Granberry", 42, "LB", 180, 95, 83, 66, 35, 69, 68, 49, 13, 39, 62, 11), // LB3
      p("Rayshawn Pleasant", 4, "CB", 180, 91, 87, 53, 28, 32, 70, 58, 10, 50, 76, 8), // CB1
      p("Andre Jordan Jr.", 22, "CB", 185, 84, 90, 49, 25, 29, 76, 61, 13, 53, 69, 11), // CB2
      p("Kaleb Harris", 8, "S", 185, 93, 86, 59, 30, 38, 64, 58, 12, 50, 74, 10), // S1
      p("Eric Winters", 5, "S", 183, 98, 83, 62, 32, 40, 71, 56, 10, 48, 76, 8), // S2
    ],
    kicker: p("Alex McPherson", 38, "K", 175, 75, 63, 29, 11, 7, 17, 33, 29, 31, 19, 72), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=florida&id=90498 (2026-12-24)
  florida: {
    offense: [
      p("Aaron Philo", 12, "QB", 185, 94, 75, 53, 23, 17, 25, 39, 77, 65, 23, 21), // QB
      p("Jadan Baugh", 13, "RB", 185, 102, 83, 70, 48, 26, 28, 57, 14, 85, 32, 8), // RB
      p("Dallas Wilson", 6, "WR", 191, 96, 82, 55, 43, 21, 31, 75, 15, 63, 31, 9), // WR1
      p("Eric Singleton Jr.", 2, "WR", 178, 83, 88, 47, 38, 16, 36, 68, 20, 68, 26, 14), // WR2
      p("Bailey Stockton", 3, "WR", 178, 83, 85, 47, 38, 16, 36, 72, 20, 68, 26, 14), // WR3
      p("Luke Harpring", 15, "TE", 191, 108, 75, 68, 61, 29, 29, 71, 13, 59, 35, 9), // TE
      p("Bryce Lovett", 53, "OL", 196, 138, 50, 82, 78, 28, 14, 26, 10, 22, 32, 8), // LT
      p("Knijeah Harris", 77, "OL", 191, 140, 49, 83, 78, 29, 13, 25, 9, 21, 33, 7), // LG
      p("Harrison Moore", 52, "OL", 193, 133, 52, 79, 74, 27, 15, 27, 11, 23, 31, 9), // C
      p("TJ Shanahan Jr.", 67, "OL", 193, 140, 49, 83, 78, 29, 13, 25, 9, 21, 33, 7), // RG
      p("Caden Jones", 63, "OL", 203, 145, 47, 86, 80, 31, 11, 23, 7, 19, 35, 5), // RT
    ],
    defense: [
      p("Emmanuel Oyebadejo", 99, "DL", 198, 136, 62, 89, 43, 80, 29, 29, 5, 25, 74, 3), // DE1
      p("Brendan Bett", 90, "DL", 193, 145, 51, 90, 47, 78, 15, 21, 3, 17, 83, 2), // DT1
      p("Jeramiah McCloud", 91, "DL", 191, 133, 56, 83, 42, 73, 20, 26, 8, 22, 79, 7), // DT2
      p("Jayden Woods", 0, "DL", 191, 111, 73, 74, 37, 90, 35, 35, 11, 31, 89, 9), // DE2
      p("Myles Graham", 5, "LB", 185, 103, 79, 71, 37, 80, 68, 47, 11, 37, 82, 9), // LB1
      p("Aaron Chiles", 8, "LB", 191, 108, 77, 74, 39, 68, 72, 45, 9, 35, 76, 7), // LB2
      p("Myles Johnson", 44, "LB", 185, 105, 78, 72, 38, 67, 68, 46, 10, 36, 63, 8), // LB3
      p("Ben Hanks III", 12, "CB", 185, 84, 90, 49, 25, 29, 72, 61, 13, 53, 80, 11), // CB1
      p("Cormani McClain", 25, "CB", 188, 82, 91, 48, 24, 28, 75, 62, 14, 54, 76, 12), // CB2
      p("Alfonzo Allen Jr.", 43, "S", 180, 89, 87, 56, 29, 37, 71, 59, 13, 51, 67, 11), // S1
      p("Bryce Thornton", 1, "S", 178, 96, 84, 60, 32, 40, 74, 56, 10, 48, 63, 8), // S2
    ],
    kicker: p("Patrick Durkin", 91, "K", 180, 86, 58, 36, 14, 10, 14, 30, 26, 28, 22, 80), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=georgia&id=90590 (2026-12-24)
  georgia: {
    offense: [
      p("Gunner Stockton", 14, "QB", 185, 98, 73, 55, 25, 19, 23, 37, 90, 63, 25, 19), // QB
      p("Nate Frazier", 3, "RB", 178, 93, 93, 64, 45, 23, 31, 59, 17, 79, 29, 11), // RB
      p("Isiah Canion", 6, "WR", 193, 93, 87, 53, 42, 20, 32, 67, 16, 64, 30, 10), // WR1
      p("Talyn Taylor", 1, "WR", 183, 86, 95, 49, 39, 17, 35, 81, 19, 67, 27, 13), // WR2
      p("Craig Dandridge", 81, "WR", 185, 84, 94, 48, 38, 16, 36, 76, 20, 68, 26, 14), // WR3
      p("Lawson Luckie", 7, "TE", 193, 109, 75, 69, 68, 29, 29, 76, 13, 59, 35, 9), // TE
      p("Earnest Greene III", 71, "OL", 193, 145, 47, 86, 91, 31, 11, 23, 7, 19, 35, 5), // LT
      p("Dontrell Glover", 63, "OL", 191, 145, 47, 86, 86, 31, 11, 23, 7, 19, 35, 5), // LG
      p("Drew Bobo", 74, "OL", 196, 138, 50, 82, 89, 28, 14, 26, 10, 22, 32, 8), // C
      p("Zykie Helton", 55, "OL", 191, 136, 51, 80, 81, 28, 14, 26, 10, 22, 32, 8), // RG
      p("Juan Gaston", 73, "OL", 201, 163, 39, 95, 91, 33, 9, 21, 5, 17, 37, 3), // RT
    ],
    defense: [
      p("Gabe Harris Jr.", 0, "DL", 193, 118, 70, 78, 40, 73, 32, 32, 8, 28, 69, 6), // DE1
      p("Jordan Hall", 44, "DL", 193, 145, 51, 90, 47, 69, 15, 21, 3, 17, 71, 2), // DT1
      p("Elijah Griffin", 90, "DL", 193, 141, 53, 88, 45, 73, 17, 23, 5, 19, 73, 4), // DT2
      p("Quintavius Johnson", 3, "DL", 193, 116, 71, 77, 39, 70, 33, 33, 9, 29, 71, 7), // DE2
      p("Raylen Wilson", 5, "LB", 185, 107, 77, 73, 39, 80, 74, 45, 9, 35, 78, 7), // LB1
      p("Chris Cole", 9, "LB", 191, 107, 77, 73, 39, 90, 75, 45, 9, 35, 83, 7), // LB2
      p("Justin Williams", 19, "LB", 188, 102, 79, 70, 37, 79, 70, 47, 11, 37, 74, 9), // LB3
      p("Demello Jones", 8, "CB", 185, 84, 90, 49, 25, 29, 84, 61, 13, 53, 74, 11), // CB1
      p("Ellis Robinson IV", 1, "CB", 183, 82, 91, 48, 24, 28, 85, 62, 14, 54, 65, 12), // CB2
      p("KJ Bolden", 4, "S", 183, 88, 88, 56, 28, 36, 79, 60, 14, 52, 73, 12), // S1
      p("Rasean Dinkins", 14, "S", 180, 86, 89, 54, 28, 36, 69, 60, 14, 52, 77, 12), // S2
    ],
    kicker: p("Peyton Woodring", 91, "K", 178, 86, 58, 36, 14, 10, 14, 30, 26, 28, 22, 64), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=kentucky&id=90866 (2026-12-24)
  kentucky: {
    offense: [
      p("Kenny Minchey", 3, "QB", 188, 96, 67, 54, 24, 18, 24, 38, 77, 57, 24, 20), // QB
      p("CJ Baxter", 1, "RB", 185, 104, 86, 71, 49, 27, 27, 58, 13, 77, 33, 7), // RB
      p("DJ Miller", 7, "WR", 191, 94, 83, 54, 42, 20, 32, 70, 16, 64, 30, 10), // WR1
      p("Ja'Kayden Ferguson", 5, "WR", 188, 83, 87, 47, 38, 16, 36, 63, 20, 68, 26, 14), // WR2
      p("Kenny Darby", 19, "WR", 185, 82, 90, 46, 38, 16, 36, 80, 20, 68, 26, 14), // WR3
      p("Willie Rodriguez", 81, "TE", 193, 113, 73, 71, 67, 31, 27, 85, 11, 57, 37, 7), // TE
      p("Lance Heard", 53, "OL", 198, 147, 46, 87, 79, 32, 10, 22, 6, 18, 36, 4), // LT
      p("Olaus Alinen", 73, "OL", 198, 149, 45, 88, 79, 33, 9, 21, 5, 17, 37, 3), // LG
      p("Coleton Price", 72, "OL", 191, 140, 49, 83, 77, 29, 13, 25, 9, 21, 33, 7), // C
      p("Tegra Tshabola", 77, "OL", 191, 149, 45, 88, 79, 33, 9, 21, 5, 17, 37, 3), // RG
      p("Malachi Wood", 71, "OL", 203, 149, 45, 88, 79, 33, 9, 21, 5, 17, 37, 3), // RT
    ],
    defense: [
      p("Mi'Quise Humphrey-Grace", 90, "DL", 193, 123, 68, 81, 42, 79, 30, 30, 6, 26, 84, 4), // DE1
      p("Tavion Gadson", 94, "DL", 196, 137, 54, 85, 44, 77, 18, 24, 6, 20, 87, 5), // DT1
      p("Jamarrion Harkless", 7, "DL", 191, 157, 45, 95, 47, 74, 15, 21, 3, 17, 69, 2), // DT2
      p("Cedric Works", 15, "DL", 196, 112, 73, 74, 38, 68, 34, 34, 10, 30, 65, 8), // DE2
      p("Sam Greene", 2, "LB", 188, 114, 74, 77, 41, 71, 79, 43, 7, 33, 69, 5), // LB1
      p("Elijah Barnes", 0, "LB", 185, 110, 76, 75, 40, 69, 72, 44, 8, 34, 78, 6), // LB2
      p("Grant Godfrey", 22, "LB", 191, 109, 76, 74, 40, 77, 77, 44, 8, 34, 82, 6), // LB3
      p("Hasaan Sykes", 12, "CB", 183, 87, 89, 51, 26, 30, 68, 60, 12, 52, 84, 10), // CB1
      p("Terhyon Nichols", 20, "CB", 180, 88, 88, 51, 27, 31, 77, 59, 11, 51, 80, 9), // CB2
      p("Ty Bryant", 14, "S", 183, 89, 87, 56, 29, 37, 77, 59, 13, 51, 82, 11), // S1
      p("Jordan Castell", 5, "S", 188, 96, 84, 60, 32, 40, 86, 56, 10, 48, 83, 8), // S2
    ],
    kicker: p("Adam Zouagui", 88, "K", 180, 87, 58, 37, 14, 10, 14, 30, 26, 28, 22, 74), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=lsu&id=90981 (2026-12-24)
  lsu: {
    offense: [
      p("Sam Leavitt", 10, "QB", 188, 98, 73, 55, 25, 19, 23, 37, 80, 63, 25, 19), // QB
      p("Dilin Jones", 13, "RB", 180, 96, 85, 66, 46, 24, 30, 70, 16, 82, 30, 10), // RB
      p("Jackson Harris", 4, "WR", 188, 92, 90, 52, 42, 20, 32, 87, 16, 64, 30, 10), // WR1
      p("Malik Elzy", 88, "WR", 188, 97, 83, 55, 43, 21, 31, 66, 15, 63, 31, 9), // WR2
      p("Eugene Wilson III", 3, "WR", 180, 86, 84, 49, 39, 17, 35, 73, 19, 67, 27, 13), // WR3
      p("Trey'Dez Green", 7, "TE", 201, 108, 75, 68, 61, 29, 29, 84, 13, 59, 35, 9), // TE
      p("Jordan Seaton", 77, "OL", 196, 139, 49, 82, 76, 29, 13, 25, 9, 21, 33, 7), // LT
      p("William Satterwhite II", 50, "OL", 191, 133, 52, 79, 72, 27, 15, 27, 11, 23, 31, 9), // LG
      p("Braelin Moore", 61, "OL", 188, 137, 50, 81, 78, 28, 14, 26, 10, 22, 32, 8), // C
      p("Aliou Bah", 55, "OL", 196, 148, 45, 88, 81, 32, 10, 22, 6, 18, 36, 4), // RG
      p("Weston Davis", 75, "OL", 198, 143, 48, 85, 74, 30, 12, 24, 8, 20, 34, 6), // RT
    ],
    defense: [
      p("Princewill Umanmielen", 1, "DL", 193, 111, 73, 74, 37, 91, 35, 35, 11, 31, 87, 9), // DE1
      p("Deuce Geralds", 99, "DL", 185, 127, 59, 79, 41, 86, 21, 27, 9, 23, 82, 8), // DT1
      p("Stephiylan Green", 90, "DL", 191, 134, 56, 84, 42, 76, 20, 26, 8, 22, 68, 7), // DT2
      p("Jordan Ross", 29, "DL", 196, 112, 73, 74, 38, 84, 34, 34, 10, 30, 81, 8), // DE2
      p("Davhon Keys", 42, "LB", 183, 103, 79, 71, 37, 81, 84, 47, 11, 37, 82, 9), // LB1
      p("TJ Dottery", 6, "LB", 188, 102, 79, 70, 37, 71, 79, 47, 11, 37, 79, 9), // LB2
      p("Tylen Singleton", 24, "LB", 185, 103, 79, 71, 37, 68, 68, 47, 11, 37, 65, 9), // LB3
      p("DJ Pickett", 5, "CB", 193, 86, 89, 50, 26, 30, 87, 60, 12, 52, 77, 10), // CB1
      p("PJ Woodland", 11, "CB", 180, 74, 94, 43, 23, 27, 82, 63, 15, 55, 79, 13), // CB2
      p("Tamarcus Cooley", 0, "S", 183, 93, 86, 59, 30, 38, 74, 58, 12, 50, 68, 10), // S1
      p("Jhase Thomas", 28, "S", 185, 79, 92, 50, 27, 35, 67, 61, 15, 53, 67, 13), // S2
    ],
    kicker: p("Scott Starzyk", 80, "K", 175, 79, 61, 32, 11, 7, 17, 33, 29, 31, 19, 67), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=mississippi-state&id=91211 (2026-12-24)
  "mississippi-state": {
    offense: [
      p("Kamario Taylor", 1, "QB", 193, 104, 67, 59, 27, 21, 21, 35, 78, 58, 27, 17), // QB
      p("Fluff Bothwell", 24, "RB", 178, 104, 84, 71, 49, 27, 27, 63, 13, 77, 33, 7), // RB
      p("Marquis Johnson", 2, "WR", 180, 86, 89, 49, 39, 17, 35, 75, 19, 67, 27, 13), // WR1
      p("Sanfrisco Magee", 13, "WR", 188, 91, 95, 52, 41, 19, 33, 80, 17, 65, 29, 11), // WR2
      p("Anthony Evans III", 3, "WR", 180, 86, 87, 49, 39, 17, 35, 86, 19, 67, 27, 13), // WR3
      p("Sam West", 87, "TE", 193, 113, 73, 71, 66, 31, 27, 69, 11, 57, 37, 7), // TE
      p("Miles McVay", 58, "OL", 198, 152, 44, 90, 70, 33, 9, 21, 5, 17, 37, 3), // LT
      p("DJ Chester", 78, "OL", 198, 143, 48, 85, 67, 30, 12, 24, 8, 20, 34, 6), // LG
      p("Canon Boone", 72, "OL", 193, 147, 46, 87, 71, 32, 10, 22, 6, 18, 36, 4), // C
      p("LJ Prudhomme", 50, "OL", 191, 150, 44, 89, 64, 33, 9, 21, 5, 17, 37, 3), // RG
      p("Jakheem Shumpert-Perkins", 55, "OL", 196, 154, 43, 91, 70, 33, 9, 21, 5, 17, 37, 3), // RT
    ],
    defense: [
      p("Will Whitson", 43, "DL", 196, 134, 63, 88, 43, 80, 29, 29, 5, 25, 79, 3), // DE1
      p("Jaray Bledsoe", 9, "DL", 193, 143, 52, 89, 46, 86, 16, 22, 4, 18, 82, 3), // DT1
      p("DJ Reed", 42, "DL", 193, 134, 56, 84, 42, 76, 20, 26, 8, 22, 77, 7), // DT2
      p("Amaree Williams", 4, "DL", 193, 109, 74, 73, 37, 71, 35, 35, 11, 31, 85, 9), // DE2
      p("Zakari Tillman", 7, "LB", 188, 107, 77, 73, 39, 76, 70, 45, 9, 35, 71, 7), // LB1
      p("Jalen Smith", 10, "LB", 188, 104, 78, 71, 38, 67, 77, 46, 10, 36, 67, 8), // LB2
      p("Tyler Lockhart", 11, "LB", 188, 102, 79, 70, 37, 73, 68, 47, 11, 37, 74, 9), // LB3
      p("Jett Jefferson", 20, "CB", 185, 91, 87, 53, 28, 32, 75, 58, 10, 50, 85, 8), // CB1
      p("Kelley Jones", 1, "CB", 193, 93, 86, 54, 29, 33, 72, 57, 9, 49, 82, 7), // CB2
      p("Jardin Gilbert", 5, "S", 185, 88, 88, 56, 28, 36, 72, 60, 14, 52, 83, 12), // S1
      p("Kendel Dolby", 3, "S", 180, 88, 88, 56, 28, 36, 69, 60, 14, 52, 72, 12), // S2
    ],
    kicker: p("Kyle Ferrie", 80, "K", 185, 93, 55, 40, 17, 13, 11, 27, 23, 25, 25, 72), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=missouri&id=91234 (2026-12-24)
  missouri: {
    offense: [
      p("Austin Simmons", 13, "QB", 193, 100, 66, 56, 26, 20, 22, 36, 83, 56, 26, 18), // QB
      p("Jamal Roberts", 20, "RB", 183, 98, 83, 67, 47, 25, 29, 62, 15, 83, 31, 9), // RB
      p("Naeshaun Montgomery", 0, "WR", 185, 86, 95, 49, 39, 17, 35, 76, 19, 67, 27, 13), // WR1
      p("Donovan Olugbode", 1, "WR", 188, 95, 89, 54, 43, 21, 31, 85, 15, 63, 31, 9), // WR2
      p("Cayden Lee", 19, "WR", 180, 82, 91, 46, 38, 16, 36, 87, 20, 68, 26, 14), // WR3
      p("Brett Norfleet", 87, "TE", 198, 116, 72, 73, 70, 32, 26, 71, 10, 56, 38, 6), // TE
      p("Cayden Green", 70, "OL", 196, 147, 46, 87, 83, 32, 10, 22, 6, 18, 36, 4), // LT
      p("Tristan Wilson", 73, "OL", 193, 141, 48, 83, 81, 30, 12, 24, 8, 20, 34, 6), // LG
      p("Dominick Giudice", 56, "OL", 191, 138, 50, 82, 81, 28, 14, 26, 10, 22, 32, 8), // C
      p("Curtis Peagler", 77, "OL", 193, 152, 44, 90, 84, 33, 9, 21, 5, 17, 37, 3), // RG
      p("Luke Work", 51, "OL", 198, 141, 48, 83, 79, 30, 12, 24, 8, 20, 34, 6), // RT
    ],
    defense: [
      p("Daeden Hopkins", 10, "DL", 198, 113, 72, 75, 38, 84, 34, 34, 10, 30, 76, 8), // DE1
      p("Marquis Gracial", 3, "DL", 193, 143, 52, 89, 46, 73, 16, 22, 4, 18, 65, 3), // DT1
      p("Jalen Marshall", 95, "DL", 193, 152, 48, 94, 47, 66, 15, 21, 3, 17, 69, 2), // DT2
      p("Darris Smith", 19, "DL", 196, 120, 69, 79, 41, 68, 31, 31, 7, 27, 63, 5), // DE2
      p("Nicholas Rodriguez", 5, "LB", 183, 102, 79, 70, 37, 82, 68, 47, 11, 37, 87, 9), // LB1
      p("Robert Woodyard Jr.", 0, "LB", 183, 106, 78, 73, 38, 71, 79, 46, 10, 36, 79, 8), // LB2
      p("Dante McClellan", 9, "LB", 185, 103, 79, 71, 37, 67, 70, 47, 11, 37, 67, 9), // LB3
      p("Sione Laulea", 2, "CB", 193, 91, 87, 53, 28, 32, 87, 58, 10, 50, 81, 8), // CB1
      p("Chris Graves Jr.", 1, "CB", 183, 85, 89, 49, 26, 30, 73, 60, 12, 52, 67, 10), // CB2
      p("Santana Banner", 15, "S", 191, 98, 83, 62, 32, 40, 88, 56, 10, 48, 92, 8), // S1
      p("Elijah Dotson", 22, "S", 185, 86, 89, 54, 28, 36, 72, 60, 14, 52, 73, 12), // S2
    ],
    kicker: p("Blake Craig", 19, "K", 180, 91, 56, 39, 16, 12, 12, 28, 24, 26, 24, 69), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=oklahoma&id=91556 (2026-12-24)
  oklahoma: {
    offense: [
      p("John Mateer", 10, "QB", 185, 102, 70, 58, 26, 20, 22, 36, 75, 60, 26, 18), // QB
      p("Lloyd Avant", 9, "RB", 178, 96, 78, 66, 46, 24, 30, 60, 16, 63, 30, 10), // RB
      p("Parker Livingstone", 3, "WR", 191, 91, 82, 52, 41, 19, 33, 66, 17, 65, 29, 11), // WR1
      p("Manny Choice", 0, "WR", 193, 95, 82, 54, 43, 21, 31, 67, 15, 63, 31, 9), // WR2
      p("Isaiah Sategna III", 1, "WR", 178, 84, 88, 48, 38, 16, 36, 81, 20, 68, 26, 14), // WR3
      p("Rocky Beers", 81, "TE", 196, 109, 75, 69, 57, 29, 29, 90, 13, 59, 35, 9), // TE
      p("Michael Fasusi", 56, "OL", 196, 145, 47, 86, 66, 31, 11, 23, 7, 19, 35, 5), // LT
      p("Noah Best", 52, "OL", 193, 144, 47, 85, 63, 31, 11, 23, 7, 19, 35, 5), // LG
      p("Jake Maikkula", 69, "OL", 198, 138, 50, 82, 69, 28, 14, 26, 10, 22, 32, 8), // C
      p("Heath Ozaeta", 77, "OL", 196, 143, 48, 85, 68, 30, 12, 24, 8, 20, 34, 6), // RG
      p("Ryan Fodje", 70, "OL", 196, 148, 45, 88, 66, 32, 10, 22, 6, 18, 36, 4), // RT
    ],
    defense: [
      p("Taylor Wein", 44, "DL", 193, 122, 68, 80, 42, 72, 30, 30, 6, 26, 76, 4), // DE1
      p("David Stone", 0, "DL", 191, 142, 52, 88, 46, 86, 16, 22, 4, 18, 90, 3), // DT1
      p("Jayden Jackson", 65, "DL", 188, 141, 53, 88, 45, 71, 17, 23, 5, 19, 85, 4), // DT2
      p("Danny Okoye", 16, "DL", 191, 118, 70, 78, 40, 71, 32, 32, 8, 28, 71, 6), // DE2
      p("Kip Lewis", 10, "LB", 185, 103, 79, 71, 37, 79, 81, 47, 11, 37, 76, 9), // LB1
      p("Owen Heinecke", 38, "LB", 185, 103, 79, 71, 37, 82, 74, 47, 11, 37, 86, 9), // LB2
      p("Cole Sullivan", 18, "LB", 193, 104, 78, 71, 38, 67, 75, 46, 10, 36, 64, 8), // LB3
      p("Eli Bowen", 23, "CB", 175, 84, 90, 49, 25, 29, 70, 61, 13, 53, 71, 11), // CB1
      p("Courtland Guillory", 4, "CB", 183, 85, 89, 49, 26, 30, 88, 60, 12, 52, 72, 10), // CB2
      p("Peyton Bowen", 22, "S", 183, 91, 86, 57, 30, 38, 84, 58, 12, 50, 75, 10), // S1
      p("Michael Boganowski", 25, "S", 188, 96, 84, 60, 32, 40, 72, 56, 10, 48, 68, 8), // S2
    ],
    kicker: p("Tate Sandell", 29, "K", 175, 81, 60, 33, 12, 8, 16, 32, 28, 30, 20, 69), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=ole-miss&id=91602 (2026-12-24)
  "ole-miss": {
    offense: [
      p("Trinidad Chambliss", 6, "QB", 183, 93, 75, 52, 23, 17, 25, 39, 77, 65, 23, 21), // QB
      p("Makhi Frazier", 25, "RB", 178, 102, 84, 70, 48, 26, 28, 55, 14, 68, 32, 8), // RB
      p("Horatio Fields", 11, "WR", 188, 95, 84, 54, 43, 21, 31, 78, 15, 63, 31, 9), // WR1
      p("Deuce Alexander", 1, "WR", 183, 82, 92, 46, 38, 16, 36, 84, 20, 68, 26, 14), // WR2
      p("Traylon Ray", 7, "WR", 188, 88, 88, 50, 40, 18, 34, 70, 18, 66, 28, 12), // WR3
      p("Caleb Odom", 4, "TE", 196, 109, 75, 69, 63, 29, 29, 85, 13, 59, 35, 9), // TE
      p("Terez Davis", 55, "OL", 193, 136, 51, 80, 78, 28, 14, 26, 10, 22, 32, 8), // LT
      p("Delano Townsend", 51, "OL", 193, 150, 44, 89, 84, 33, 9, 21, 5, 17, 37, 3), // LG
      p("Brycen Sanders", 62, "OL", 196, 143, 48, 85, 82, 30, 12, 24, 8, 20, 34, 6), // C
      p("John Wayne Oliver", 76, "OL", 196, 141, 48, 83, 79, 30, 12, 24, 8, 20, 34, 6), // RG
      p("Connor Howes", 65, "OL", 198, 143, 48, 85, 80, 30, 12, 24, 8, 20, 34, 6), // RT
    ],
    defense: [
      p("Kam Franklin", 5, "DL", 196, 134, 63, 88, 43, 73, 29, 29, 5, 25, 75, 3), // DE1
      p("Jamarious Brown", 96, "DL", 188, 143, 52, 89, 46, 71, 16, 22, 4, 18, 67, 3), // DT1
      p("Will Echoles", 52, "DL", 191, 143, 52, 89, 46, 81, 16, 22, 4, 18, 78, 3), // DT2
      p("Blake Purchase", 3, "DL", 191, 113, 72, 75, 38, 80, 34, 34, 10, 30, 81, 8), // DE2
      p("Suntarine Perkins", 4, "LB", 188, 100, 80, 69, 36, 88, 77, 48, 12, 38, 76, 10), // LB1
      p("Tah'j Butler", 49, "LB", 185, 107, 77, 73, 39, 81, 70, 45, 9, 35, 78, 7), // LB2
      p("Luke Ferrelli", 12, "LB", 191, 104, 78, 71, 38, 78, 70, 46, 10, 36, 77, 8), // LB3
      p("Jalyn Crawford", 0, "CB", 183, 82, 91, 48, 24, 28, 76, 62, 14, 54, 70, 12), // CB1
      p("Antonio Kite", 8, "CB", 183, 86, 89, 50, 26, 30, 66, 60, 12, 52, 79, 10), // CB2
      p("Sharif Denson", 7, "S", 180, 88, 88, 56, 28, 36, 71, 60, 14, 52, 70, 12), // S1
      p("Joenel Aguero", 6, "S", 180, 91, 86, 57, 30, 38, 67, 58, 12, 50, 67, 10), // S2
    ],
    kicker: p("Lucas Carneiro", 17, "K", 180, 88, 57, 37, 15, 11, 13, 29, 25, 27, 23, 77), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=south-carolina&id=91832 (2026-12-24)
  "south-carolina": {
    offense: [
      p("LaNorris Sellers", 16, "QB", 191, 108, 75, 61, 27, 21, 21, 35, 72, 67, 27, 17), // QB
      p("Jabree Coleman", 21, "RB", 185, 98, 86, 67, 47, 25, 29, 60, 15, 71, 31, 9), // RB
      p("DJ Black", 83, "WR", 188, 93, 93, 53, 42, 20, 32, 74, 16, 64, 30, 10), // WR1
      p("Nyck Harbor", 8, "WR", 196, 108, 84, 62, 43, 21, 31, 74, 15, 63, 31, 9), // WR2
      p("Donovan Murph", 6, "WR", 188, 90, 90, 51, 41, 19, 33, 70, 17, 65, 29, 11), // WR3
      p("Brady Hunt", 87, "TE", 196, 114, 73, 72, 73, 31, 27, 72, 11, 57, 37, 7), // TE
      p("Jacarrius Peak", 65, "OL", 193, 138, 50, 82, 84, 28, 14, 26, 10, 22, 32, 8), // LT
      p("Hank Purvis", 52, "OL", 196, 150, 44, 89, 85, 33, 9, 21, 5, 17, 37, 3), // LG
      p("Nolan Hay", 62, "OL", 191, 149, 45, 88, 87, 33, 9, 21, 5, 17, 37, 3), // C
      p("Emmanuel Kojo Poku", 69, "OL", 196, 145, 47, 86, 86, 31, 11, 23, 7, 19, 35, 5), // RG
      p("Darius Gray", 77, "OL", 191, 137, 50, 81, 76, 28, 14, 26, 10, 22, 32, 8), // RT
    ],
    defense: [
      p("Dylan Stewart", 6, "DL", 196, 113, 72, 75, 38, 72, 34, 34, 10, 30, 69, 8), // DE1
      p("Gabriel Brownlow-Dindy", 99, "DL", 191, 141, 53, 88, 45, 67, 17, 23, 5, 19, 61, 4), // DT1
      p("Tomiwa Durojaiye", 13, "DL", 193, 132, 57, 82, 42, 80, 20, 26, 8, 22, 84, 7), // DT2
      p("Caleb Herring", 39, "DL", 196, 111, 73, 74, 37, 70, 35, 35, 11, 31, 67, 9), // DE2
      p("Justin Okoronkwo", 17, "LB", 191, 104, 78, 71, 38, 76, 74, 46, 10, 36, 81, 8), // LB1
      p("Fred Johnson", 0, "LB", 191, 109, 76, 74, 40, 79, 72, 44, 8, 34, 83, 6), // LB2
      p("Jamian Risher Jr.", 34, "LB", 185, 108, 77, 74, 39, 67, 68, 45, 9, 35, 63, 7), // LB3
      p("Vicari Swain", 4, "CB", 183, 88, 88, 51, 27, 31, 74, 59, 11, 51, 75, 9), // CB1
      p("Damarcus Leach", 19, "CB", 191, 91, 87, 53, 28, 32, 64, 58, 10, 50, 65, 8), // CB2
      p("Peyton Williams", 31, "S", 183, 97, 84, 61, 32, 40, 76, 56, 10, 48, 80, 8), // S1
      p("David Bucey", 9, "S", 183, 97, 84, 61, 32, 40, 71, 56, 10, 48, 66, 8), // S2
    ],
    kicker: p("Malik Orsan", 32, "K", 185, 95, 54, 41, 17, 13, 11, 27, 23, 25, 25, 72), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=tennessee&id=91993 (2026-12-24)
  tennessee: {
    offense: [
      p("George MacIntyre", 12, "QB", 198, 94, 67, 53, 23, 17, 25, 39, 66, 57, 23, 21), // QB
      p("DeSean Bishop", 18, "RB", 178, 98, 85, 67, 47, 25, 29, 58, 15, 87, 31, 9), // RB
      p("Radarious Jackson", 3, "WR", 188, 94, 85, 54, 42, 20, 32, 70, 16, 64, 30, 10), // WR1
      p("TK Keys", 5, "WR", 188, 90, 84, 51, 41, 19, 33, 65, 17, 65, 29, 11), // WR2
      p("Braylon Staley", 14, "WR", 183, 86, 81, 49, 39, 17, 35, 75, 19, 67, 27, 13), // WR3
      p("DaSaahn Brame", 7, "TE", 196, 109, 75, 69, 64, 29, 29, 74, 13, 59, 35, 9), // TE
      p("David Sanders Jr.", 70, "OL", 198, 141, 48, 83, 76, 30, 12, 24, 8, 20, 34, 6), // LT
      p("Shamurad Umarov", 74, "OL", 201, 146, 46, 86, 80, 32, 10, 22, 6, 18, 36, 4), // LG
      p("Sam Pendleton", 56, "OL", 193, 143, 48, 85, 79, 30, 12, 24, 8, 20, 34, 6), // C
      p("Donovan Haslam", 69, "OL", 191, 159, 40, 94, 86, 33, 9, 21, 5, 17, 37, 3), // RG
      p("Jesse Perry", 72, "OL", 198, 145, 47, 86, 77, 31, 11, 23, 7, 19, 35, 5), // RT
    ],
    defense: [
      p("Jordan Norman", 33, "DL", 193, 120, 69, 79, 41, 78, 31, 31, 7, 27, 73, 5), // DE1
      p("Xavier Gilliam", 2, "DL", 188, 138, 54, 86, 44, 96, 18, 24, 6, 20, 84, 5), // DT1
      p("Daevin Hobbs", 5, "DL", 193, 132, 57, 82, 42, 73, 20, 26, 8, 22, 69, 7), // DT2
      p("Jeremiah Telander", 22, "DL", 188, 107, 75, 71, 37, 78, 35, 35, 11, 31, 88, 9), // DE2
      p("Arion Carter", 7, "LB", 185, 108, 77, 74, 39, 84, 75, 45, 9, 35, 81, 7), // LB1
      p("Amare Campbell", 0, "LB", 183, 104, 78, 71, 38, 88, 77, 46, 10, 36, 82, 8), // LB2
      p("Edwin Spillman", 13, "LB", 185, 102, 79, 70, 37, 77, 72, 47, 11, 37, 72, 9), // LB3
      p("Kayin Lee", 14, "CB", 180, 86, 89, 50, 26, 30, 77, 60, 12, 52, 66, 10), // CB1
      p("Ty Redmond", 4, "CB", 191, 91, 87, 53, 28, 32, 83, 58, 10, 50, 85, 8), // CB2
      p("Dejuan Lane", 10, "S", 188, 98, 83, 62, 32, 40, 89, 56, 10, 48, 82, 8), // S1
      p("TJ Metcalf", 1, "S", 185, 93, 86, 59, 30, 38, 72, 58, 12, 50, 79, 10), // S2
    ],
    kicker: p("Cooper Ranvier", 28, "K", 188, 90, 56, 38, 16, 12, 12, 28, 24, 26, 24, 78), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=texas&id=92016 (2026-12-24)
  texas: {
    offense: [
      p("Arch Manning", 16, "QB", 193, 101, 68, 57, 26, 20, 22, 36, 76, 58, 26, 18), // QB
      p("Raleek Brown", 0, "RB", 175, 88, 84, 61, 43, 21, 33, 71, 19, 69, 27, 13), // RB
      p("Cam Coleman", 8, "WR", 191, 93, 90, 53, 42, 20, 32, 78, 16, 64, 30, 10), // WR1
      p("Ryan Wingo", 1, "WR", 188, 97, 82, 55, 43, 21, 31, 86, 15, 63, 31, 9), // WR2
      p("Emmett Mosley V", 3, "WR", 188, 90, 90, 51, 41, 19, 33, 79, 17, 65, 29, 11), // WR3
      p("Emaree Winston", 85, "TE", 185, 111, 74, 70, 61, 30, 28, 70, 12, 58, 36, 8), // TE
      p("Melvin Siani", 71, "OL", 198, 144, 47, 85, 71, 31, 11, 23, 7, 19, 35, 5), // LT
      p("Dylan Sikorski", 56, "OL", 193, 152, 44, 90, 71, 33, 9, 21, 5, 17, 37, 3), // LG
      p("Connor Robertson", 62, "OL", 193, 143, 48, 85, 71, 30, 12, 24, 8, 20, 34, 6), // C
      p("Brandon Baker", 73, "OL", 193, 143, 48, 85, 69, 30, 12, 24, 8, 20, 34, 6), // RG
      p("Andre Cojoe", 77, "OL", 198, 154, 43, 91, 74, 33, 9, 21, 5, 17, 37, 3), // RT
    ],
    defense: [
      p("Lance Jackson", 40, "DL", 196, 124, 67, 82, 42, 71, 30, 30, 6, 26, 80, 4), // DE1
      p("Maraad Watson", 88, "DL", 191, 151, 48, 94, 47, 76, 15, 21, 3, 17, 77, 2), // DT1
      p("Alex January", 97, "DL", 196, 140, 53, 87, 45, 69, 17, 23, 5, 19, 68, 4), // DT2
      p("Colin Simmons", 1, "DL", 191, 112, 73, 74, 38, 90, 34, 34, 10, 30, 81, 8), // DE2
      p("Rasheem Biles", 3, "LB", 185, 101, 80, 70, 36, 89, 96, 48, 12, 38, 89, 10), // LB1
      p("Justin Cryer", 28, "LB", 185, 109, 76, 74, 40, 78, 84, 44, 8, 34, 79, 6), // LB2
      p("Rocky Cummings", 30, "LB", 193, 103, 79, 71, 37, 66, 68, 47, 11, 37, 62, 9), // LB3
      p("Bo Mascoe", 5, "CB", 180, 90, 87, 52, 28, 32, 76, 58, 10, 50, 80, 8), // CB1
      p("Kade Phillips", 8, "CB", 183, 87, 89, 51, 26, 30, 72, 60, 12, 52, 85, 10), // CB2
      p("Jelani McDonald", 4, "S", 188, 91, 86, 57, 30, 38, 94, 58, 12, 50, 89, 10), // S1
      p("Derek Williams Jr.", 2, "S", 188, 90, 87, 57, 29, 37, 71, 59, 13, 51, 75, 11), // S2
    ],
    kicker: p("Gianni Spetic", 44, "K", 191, 100, 52, 44, 17, 13, 11, 27, 23, 25, 25, 86), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=texas-am&id=92039 (2026-12-24)
  "texas-am": {
    offense: [
      p("Marcel Reed", 10, "QB", 185, 84, 76, 47, 21, 15, 27, 41, 61, 64, 21, 23), // QB
      p("KJ Edwards", 0, "RB", 178, 89, 92, 62, 43, 21, 33, 59, 19, 73, 27, 13), // RB
      p("Isaiah Horton", 7, "WR", 193, 98, 84, 56, 43, 21, 31, 74, 15, 63, 31, 9), // WR1
      p("Aaron Gregory", 3, "WR", 188, 87, 91, 49, 40, 18, 34, 72, 18, 66, 28, 12), // WR2
      p("Mario Craver", 1, "WR", 175, 82, 84, 46, 38, 16, 36, 74, 20, 68, 26, 14), // WR3
      p("Micah Riley", 88, "TE", 196, 119, 70, 75, 72, 33, 25, 66, 9, 55, 39, 5), // TE
      p("Tyree Adams", 71, "OL", 201, 138, 50, 82, 75, 28, 14, 26, 10, 22, 32, 8), // LT
      p("Sam Roseborough", 64, "OL", 191, 137, 50, 81, 67, 28, 14, 26, 10, 22, 32, 8), // LG
      p("Mark Nabou Jr.", 54, "OL", 193, 139, 49, 82, 75, 29, 13, 25, 9, 21, 33, 7), // C
      p("Wilkin Formby", 75, "OL", 201, 145, 47, 86, 76, 31, 11, 23, 7, 19, 35, 5), // RG
      p("Lamont Rogers", 79, "OL", 198, 154, 43, 91, 74, 33, 9, 21, 5, 17, 37, 3), // RT
    ],
    defense: [
      p("T.J. Searcy", 18, "DL", 196, 118, 70, 78, 40, 67, 32, 32, 8, 28, 76, 6), // DE1
      p("DJ Hicks", 5, "DL", 191, 133, 56, 83, 42, 67, 20, 26, 8, 22, 70, 7), // DT1
      p("Brandon Davis-Swain", 11, "DL", 193, 139, 54, 87, 44, 63, 18, 24, 6, 20, 67, 5), // DT2
      p("Marco Jones", 10, "DL", 196, 118, 70, 78, 40, 68, 32, 32, 8, 28, 73, 6), // DE2
      p("Noah Mikhail", 0, "LB", 188, 104, 78, 71, 38, 70, 77, 46, 10, 36, 72, 8), // LB1
      p("Daymion Sanford", 27, "LB", 188, 103, 79, 71, 37, 72, 77, 47, 11, 37, 73, 9), // LB2
      p("Jordan Lockhart", 54, "LB", 185, 106, 78, 73, 38, 66, 68, 46, 10, 36, 63, 8), // LB3
      p("Dezz Ricks", 2, "CB", 185, 88, 88, 51, 27, 31, 69, 59, 11, 51, 60, 9), // CB1
      p("Julio Humphrey", 6, "CB", 185, 89, 88, 52, 27, 31, 71, 59, 11, 51, 70, 9), // CB2
      p("Dalton Brooks", 7, "S", 183, 92, 86, 58, 30, 38, 74, 58, 12, 50, 75, 10), // S1
      p("Tawfiq Byard", 4, "S", 185, 90, 87, 57, 29, 37, 67, 59, 13, 51, 79, 11), // S2
    ],
    kicker: p("David Olano", 24, "K", 180, 80, 61, 32, 12, 8, 16, 32, 28, 30, 20, 87), // K
  },
  // Starters: https://www.ourlads.com/ncaa-football-depth-charts/depth-chart.aspx?s=vanderbilt&id=92361 (2026-12-24)
  vanderbilt: {
    offense: [
      p("Jared Curtis", 2, "QB", 191, 104, 64, 59, 27, 21, 21, 35, 69, 55, 27, 17), // QB
      p("Sedrick Alexander", 28, "RB", 175, 94, 85, 65, 45, 23, 31, 68, 17, 70, 29, 11), // RB
      p("Junior Sherrill", 0, "WR", 180, 91, 89, 52, 41, 19, 33, 88, 17, 65, 29, 11), // WR1
      p("Ja'Cory Thomas", 6, "WR", 191, 98, 84, 56, 43, 21, 31, 69, 15, 63, 31, 9), // WR2
      p("Tristen Brown", 5, "WR", 178, 84, 88, 48, 38, 16, 36, 68, 20, 68, 26, 14), // WR3
      p("Cole Spence", 16, "TE", 201, 116, 72, 73, 65, 32, 26, 70, 10, 56, 38, 6), // TE
      p("Clinton Azubuike", 51, "OL", 203, 141, 48, 83, 66, 30, 12, 24, 8, 20, 34, 6), // LT
      p("Cade McConnell", 70, "OL", 196, 147, 46, 87, 70, 32, 10, 22, 6, 18, 36, 4), // LG
      p("Lyndon Cooper", 56, "OL", 188, 141, 48, 83, 68, 30, 12, 24, 8, 20, 34, 6), // C
      p("Mitchell Smith", 72, "OL", 198, 145, 47, 86, 62, 31, 11, 23, 7, 19, 35, 5), // RG
      p("CJ Williams", 62, "OL", 198, 150, 44, 89, 68, 33, 9, 21, 5, 17, 37, 3), // RT
    ],
    defense: [
      p("Brian Allen Jr.", 10, "DL", 191, 120, 69, 79, 41, 65, 31, 31, 7, 27, 63, 5), // DE1
      p("Talan Carter", 99, "DL", 185, 127, 59, 79, 41, 68, 21, 27, 9, 23, 76, 8), // DT1
      p("Issa Ouattara", 5, "DL", 201, 143, 52, 89, 46, 78, 16, 22, 4, 18, 72, 3), // DT2
      p("Miles Capers", 29, "DL", 193, 113, 72, 75, 38, 72, 34, 34, 10, 30, 74, 8), // DE2
      p("Nick Rinaldi", 24, "LB", 191, 109, 76, 74, 40, 80, 79, 44, 8, 34, 79, 6), // LB1
      p("Bryan Longwell", 11, "LB", 185, 109, 76, 74, 40, 75, 77, 44, 8, 34, 81, 6), // LB2
      p("Bryce Cowan", 22, "LB", 193, 107, 77, 73, 39, 66, 74, 45, 9, 35, 70, 7), // LB3
      p("Jordan Matthews", 6, "CB", 188, 87, 89, 51, 26, 30, 67, 60, 12, 52, 63, 10), // CB1
      p("Davin Chandler", 21, "CB", 183, 86, 89, 50, 26, 30, 67, 60, 12, 52, 79, 10), // CB2
      p("CJ Heard", 8, "S", 180, 95, 85, 60, 31, 39, 83, 57, 11, 49, 86, 9), // S1
      p("Ricardo Jones", 7, "S", 188, 91, 86, 57, 30, 38, 76, 58, 12, 50, 72, 10), // S2
    ],
    kicker: p("Brock Taylor", 88, "K", 185, 75, 63, 29, 11, 7, 17, 33, 29, 31, 19, 88), // K
  },
};
