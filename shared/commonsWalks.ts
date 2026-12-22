// Walks of the lower quad retraced from the 2025 and 2026 aerials, world x, z. The mapped lines sit about 1.5 m off the photographed
// walks there, and draw the stairs and the switchback ramp as flat strokes. An empty list drops a way whose surface is fitted
// (shared/commonsGrounds.ts); part names the pieces of a way that the junction plaza splits.
type Point = [number, number];
export const COMMONS_WALK_WIDTH = 2.4;
export const COMMONS_WALKS: Readonly<Record<string, readonly Point[][]>> = {
  "way/724187555": [], // switchback ramp
  "way/207111371": [], // stair by Hank Ingram
  "way/207111368": [], // stair by Memorial
  "way/1069300302": [], // east curved stair
  // West side of the lawn, down to the foot of the west curved stair.
  "way/544662608": [[[481.4, -776], [480.7, -782], [480.5, -787.8], [480.1, -792.8], [480.7, -798.2], [482.2, -803.5], [484.3, -808.3]]],
  // East side of the lawn, to the foot of the east curved stair, with the short spur into the ramp.
  "way/1069300301": [[[525.6, -782.6], [525.3, -787.8], [525.3, -793.6], [524.3, -799], [522, -803.2], [519.2, -806.3], [516.9, -808.9], [516.3, -811]], [[520.6, -805], [518.9, -808.8]]],
  "way/207111361": [[[474, -814.6], [484.6, -816.25]]],
  // Hobbs Hall's side of the lawn, down to the foot of Memorial's stair.
  "way/207111374": [[[464, -705], [470, -728], [482, -743.5], [479, -758], [480.2, -764], [479, -771], [478.4, -779], [477.7, -788], [475.8, -808]]],
  // The oval lawn: a west and an east arc leaving the plaza.
  "way/544662604": [
    [[471, -843.5], [474, -836.5], [477, -831.5], [479, -828.5], [481, -826.5], [484, -823.5], [486, -821.8], [488, -820.7], [492.6, -820.3]],
    [[505, -820.8], [507, -821.9], [510, -823.6], [512, -825.6], [515, -829.5], [518, -834.5], [520, -841.5], [524.6, -852]],
  ],
  // The lawn in front of the Commons Center: an arc down each side from the gaps in its seat wall, and the walk along Hank Ingram's
  // north end to the foot of the main stair.
  "way/207111373": [
    [[494.2, -750.9], [490.5, -752.8], [487, -755.8], [483.4, -761], [481.2, -767], [480.4, -776]],
    [[521.4, -753.6], [525, -756.8], [528.4, -761.4], [531.2, -766.4], [532.7, -771], [533, -780], [532, -787], [530.9, -800], [530.4, -813.6]],
  ],
  "way/207111372": [[[483, -743.6], [486.6, -743.6]], [[528.6, -747.6], [533.5, -746.2], [538.5, -742.5]]],
  // Stambaugh's front walk runs along the edge of the oval lawn, clear of the forward ground storey.
  "way/1070398061": [[[521, -869], [519.4, -864.8], [506, -862.4], [486, -860.4], [470, -863]]],
};
