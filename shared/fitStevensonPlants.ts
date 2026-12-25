// Stevenson 7, December walk. Grid 5.5, u north and w east. The campus tree instances carry the
// evergreen canopy. The leafless trees here expose the arcades and the sightline across the east court.
import type { GardenPatch, GardenPlant, GardenPlantKind } from "./buildingSpecs";

// The level terrace beds are nearly flush with the paving. Sink the feet through the litter.
const plant = (kind: GardenPlantKind, u: number, w: number, h: number, r: number, seed: number, y = -0.09): GardenPlant =>
  ({ kind, u, w, h, r, seed, y });

export const STV_PLANTS: (GardenPlant | GardenPatch)[] = [
  // IMG_5734. The hedge turns down the edge of the spiral walk. A lower bed sits opposite at the underpass.
  plant("evergreen", -349.05, 177.6, 1.05, 0.78, 810),
  plant("juniper", -349.22, 176.6, 0.64, 0.58, 811),
  plant("evergreen", -348.42, 176.95, 0.92, 0.83, 812),
  plant("juniper", -354.3, 179.9, 0.58, 0.86, 813),
  plant("juniper", -353.3, 180.2, 0.39, 0.65, 814),
  { kind: "groundcover", seed: 815, density: 0.65, y: -0.09,
    points: [[-357, 178], [-355.6, 178.4], [-352.7, 179.6], [-352.7, 180.5], [-357, 180.5]] },
  // IMG_5732 00:10 to 00:30. The bed behind the curved plaza wall: a shagbark trunk in the ivy, the bare dawn redwoods
  // of the tree survey, pink-red shrubs toward Chemistry and the small forked tree in the octagonal planter. Junipers: CONFIG.trees.planted.
  plant("bareTree", -336.8, 94.7, 15.5, 5, 712, 0.03),
  plant("bareTree", -337.8, 101.6, 16.5, 2.9, 713, 0.03),
  plant("bareTree", -340.4, 107.2, 17.5, 3, 714, 0.03),
  plant("bareTree", -335.2, 108.6, 15, 2.8, 745, 0.03),
  plant("paleTree", -346, 111.4, 3.3, 1.7, 715, 0.3),
  ...[[-335.8, 103.6, 2.6], [-337.6, 105.2, 3], [-339.3, 106.6, 2.5]].flatMap(([u, w, h], i) => [0, 1, 2, 3, 4, 5].map((k) =>
    plant("redleafTree", u! + 0.32 * Math.cos(k * 1.7), w! + 0.32 * Math.sin(k * 1.7), h! - 0.2 * k, 1.5, 750 + i * 6 + k))),
  { kind: "groundcover", seed: 794, density: 0.62, y: 0.02,
    points: [[-338.9, 95.4], [-338.3, 98], [-338.6, 100.4], [-339.2, 102.7], [-340.2, 104.9], [-338, 108.1], [-334.2, 109], [-332.8, 104], [-332.6, 96]] },
  { kind: "leaves", seed: 795, density: 0.4, y: 0.03, points: [[-341.6, 93.7], [-334.4, 93.4], [-333.2, 97], [-338.6, 98.4], [-340.8, 97]] },
  // A bare maple and small tufts among the cobbles of the pocket court (IMG_5733 00:00).
  plant("bareTree", -370.6, 129.1, 3.7, 1.42, 720, 0.1),
  // Moss: flat yellow green tufts between the stones, thinner toward the lip.
  { kind: "sedgeLawn", seed: 798, density: 0.14, h: 0.13, y: 0.17,
    points: [[-372.4, 119.2], [-368.2, 119.2], [-367.3, 123], [-367.4, 127], [-368.7, 131], [-369.2, 136.4], [-372.4, 136.4]] },
  plant("fern", -371.6, 130.9, 0.42, 0.4, 721, 0.35),
  plant("liriope", -370.4, 125.6, 0.3, 0.22, 722, 0.4),

  // IMG_5733 00:43 to 00:59, placed from the matched frames. North of the brick: a big pale tree by the walk, a second by the
  // bridge and a third leaning over the benches. The two evergreens behind the railing are CONFIG.trees.planted.
  // Each is several stems from one foot, so two or three trees share a spot.
  plant("paleTree", -357.35, 159.3, 8.4, 3.3, 723), plant("paleTree", -357.62, 159.52, 6.2, 3, 751), plant("bareTree", -357.15, 159.6, 5.2, 2.6, 752),
  plant("paleTree", -354.1, 160.4, 6.2, 2.3, 742), plant("paleTree", -354.33, 160.62, 4.4, 2, 753),
  plant("paleTree", -358.85, 165.55, 7.4, 2.9, 724), plant("paleTree", -359.1, 165.8, 5.2, 2.7, 754),
  { kind: "groundcover", seed: 728, density: 0.65, y: -0.09,
    points: [[-358.6, 157.95], [-353, 157.95], [-353, 161.05], [-358, 161.05], [-358, 171.1], [-360.1, 171.1], [-360.1, 161], [-359, 159.4]] },
  { kind: "leaves", seed: 729, density: 1.5, y: -0.095,
    points: [[-360.3, 157.95], [-353, 157.95], [-353, 161.05], [-358, 161.05], [-358, 171.1], [-360.5, 171.1], [-360.5, 159.2]] },
  // South of the brick: a forked dark trunk at the corner, then low cover and leaves under the pines.
  plant("bareTree", -365.2, 159.1, 8.8, 3.5, 730), plant("bareTree", -365.42, 159.3, 6, 2.9, 755),
  plant("bareTree", -372.8, 158.95, 7.6, 2.5, 731),
  plant("bareTree", -371.7, 172, 5.2, 1.5, 743), plant("bareTree", -371.9, 171.75, 4.6, 1.3, 744),
  { kind: "groundcover", seed: 735, density: 0.32, y: -0.09,
    points: [[-364.6, 159], [-380.2, 158.8], [-380.2, 175.4], [-373.6, 175.4], [-370.9, 172.6], [-369.8, 170.5], [-369.7, 168.2], [-368.9, 164.5], [-366.8, 160.6]] },
  { kind: "leaves", seed: 736, density: 1.15, y: -0.095,
    points: [[-363.9, 157.95], [-380.3, 157.95], [-380.3, 175.5], [-373.5, 175.5], [-370.8, 172.7], [-369.65, 170.6], [-369.55, 168.3], [-368.75, 164.6], [-366.4, 160.6], [-363.9, 159.4]] },
  // Two clumps of red twigged small trees on the lawn before Molecular Biology, and one in the planter by the MRB steps.
  ...[[-365.75, 173.5, 4.4], [-366.05, 173.3, 3.9], [-367.2, 174.35, 4.3], [-367.5, 174.1, 3.8]].map(([u, w, h], i) => plant("bareTree", u!, w!, h!, 1.7, 737 + i)),
  plant("twigShrub", -365.9, 173.4, 2.7, 1.3, 745), plant("twigShrub", -367.35, 174.2, 2.6, 1.3, 746),
  plant("bareTree", -377.2, 183, 3.6, 1.4, 741, 0.4),
];
