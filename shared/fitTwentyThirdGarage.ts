import type { Massing } from "./buildingSpecs";

// Starter massing for way/730886700, not fitted yet: replace with the fitted model.
export const TWENTY_THIRD_GARAGE: Massing = {
  grid: 57.4,
  volumes: [
    {"u":[-206,-170],"w":[-342,-316],"eave":22.2,"roof":"gable","ridge":1.3,"ridgeAlong":"w","smoothRoof":true},
    {"u":[-206,-169],"w":[-361,-348],"eave":21.7,"roof":"flat"},
    {"u":[-187,-170],"w":[-348,-342],"eave":21.4,"roof":"flat"},
    {"u":[-206,-191],"w":[-348,-342],"eave":22.3,"roof":"flat"},
    {"u":[-191,-175],"w":[-366,-361],"eave":22.2,"roof":"flat"},
    {"u":[-187,-172],"w":[-316,-313],"eave":20.8,"roof":"flat"},
    {"u":[-204,-196],"w":[-366,-361],"eave":22,"roof":"flat"},
    {"u":[-207,-198],"w":[-313,-310],"eave":27.2,"roof":"flat"},
    {"u":[-196,-191],"w":[-364,-361],"eave":25.1,"roof":"flat"},
    {"u":[-193,-188],"w":[-313,-310],"eave":27.1,"roof":"flat"},
    {"u":[-174,-169],"w":[-366,-361],"eave":24.6,"roof":"flat"},
  ],
};

// Starter massing for way/730886703, not fitted yet: replace with the fitted model.
export const TWENTY_THIRD_CORNER: Massing = {
  grid: 55.3,
  volumes: [
    {"u":[-102,-95],"w":[-329,-322],"eave":23.6,"roof":"flat"},
  ],
};
