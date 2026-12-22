// Walks of the lower quad and the Commons Center lawn, retraced from the 2025 and 2026 aerials, world x, z. The mapped lines sit about
// 1.5 m off the photographed walks there. tools/build/paths.ts writes these over the mapped ones, so the drawn walks, the terrain
// grading, the lamps, the map, the routes and the students all share them. Lines meet at shared points (students change walks there).
import { RAMP } from "./commonsGrounds";

type Point = [number, number];
interface CommonsWay { kind: "sidewalk" | "steps"; lines: Point[][] }
export const COMMONS_WALK_WIDTH = 2.4;

const PLAZA: Point = [500, -818], EAST_PLAZA: Point = [527.6, -820.8], TERRACE: Point = [508, -746];
const WEST_FOOT: Point = [484, -807.9], EAST_FOOT: Point = [516.4, -810.8], MAIN_FOOT: Point = [530.4, -813.6], MEMORIAL_FOOT: Point = [475.8, -808];
const walk = (...lines: Point[][]): CommonsWay => ({ kind: "sidewalk", lines });
const steps = (...lines: Point[][]): CommonsWay => ({ kind: "steps", lines });

/** Ways whose surface is fitted (stairs and the ramp): walkers follow them, but no path is drawn there. */
export const COMMONS_FITTED: ReadonlySet<string> = new Set(["way/724187555", "way/207111371", "way/207111368", "way/1069300302", "commons/west-stair"]);

export const COMMONS_WALKS: Readonly<Record<string, CommonsWay>> = {
  "way/724187555": walk([[519.2, -806.3], ...RAMP.map(([x, z]): Point => [x, z]), EAST_PLAZA]), // switchback ramp
  "way/207111371": steps([MAIN_FOOT, [529.3, -819.6], [529.5, -821.3], [529, -823]]), // stair by Hank Ingram
  "way/207111368": steps([MEMORIAL_FOOT, [475.25, -812.7], [474, -814.6]]), // stair by Memorial
  "way/1069300302": steps([EAST_FOOT, [512.74, -814.79], [508.5, -816.5], PLAZA]), // east curved stair
  "commons/west-stair": steps([WEST_FOOT, [487.94, -812.02], [489.9, -814], [495, -816.6], PLAZA]),
  // West side of the lawn, down to the foot of the west curved stair.
  "way/544662608": walk([[482, -776], [480.9, -782], [480.5, -787.8], [480.1, -792.8], [480.7, -798.2], [482.2, -803.5], WEST_FOOT]),
  // East side of the lawn, to the foot of the east curved stair. It passes the mouth of the ramp.
  "way/1069300301": walk([[526.7, -782], [525.3, -787.8], [525.3, -793.6], [524.3, -799], [522, -803.2], [519.2, -806.3], [516.9, -808.9], EAST_FOOT]),
  "way/207111361": walk([[474, -814.6], [484.6, -816.25], [492, -817.4], PLAZA, [509, -819.2], [517, -820.1], EAST_PLAZA, [529.5, -821.3]]),
  // The oval lawn: a west and an east arc leaving the plaza.
  "way/544662604": walk(
    [[472, -845], [473.4, -841.2], [476.2, -836.6], [479.6, -831.5], [481.5, -828.4], [482.9, -826.2], [485, -823.5], [486.8, -821.8], [488.6, -820.7], [492.6, -819.8], PLAZA],
    [PLAZA, [505, -820.8], [507, -821.9], [510, -823.6], [512, -825.6], [515, -829.5], [518, -834.5], [520, -841.5], [525, -852]]),
  // Hobbs Hall's side of the lawn, down to the foot of Memorial's stair.
  "way/207111374": walk([[464, -705], [470, -728], [482.6, -744], [479, -758], [480.2, -764], [479, -771], [478.4, -779], [477.7, -788], MEMORIAL_FOOT]),
  // The lawn in front of the Commons Center: an arc down each side from the gaps in its seat wall, and the walk along Hank Ingram's
  // north end to the foot of the main stair.
  "way/207111373": walk(
    [TERRACE, [500, -747.5], [494.2, -750.3], [490.5, -752.8], [487, -755.8], [483.4, -761], [481.2, -767], [480.6, -771.5], [482, -776]],
    [TERRACE, [516, -749.5], [521.6, -753], [525, -756.8], [528.4, -761.4], [531.2, -766.4], [532.7, -771], [533, -780], [532, -787], [530.9, -800], MAIN_FOOT]),
  "way/207111372": walk([[482.6, -744], [486.8, -741.2], [492, -741.2], [497, -743.5], TERRACE], [TERRACE, [521, -746.8], [528.6, -747.6], [533.5, -746.2], [536.2, -743.2], [537.4, -737.5]]),
  // Stambaugh's front walk runs between its forward ground storey and the trees on the oval lawn.
  "way/1070398061": walk([[521, -869], [518.5, -867], [511, -866.1], [490, -863.9], [484.5, -864.9], [477, -864.6], [470, -863]]),
};
