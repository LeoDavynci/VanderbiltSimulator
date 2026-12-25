import type { Massing } from "./buildingSpecs";

// Starter massing for way/662264300, not fitted yet: replace with the fitted model.
export const TWENTY_FIFTH_TOWER: Massing = {
  grid: 58.7,
  volumes: [
    {"u":[-473,-469],"w":[-295,-289],"eave":6.3,"roof":"flat"},
    {"u":[-424,-395],"w":[-353,-313],"eave":15.2,"roof":"flat"},
    {"u":[-420,-395],"w":[-308,-273],"eave":14.3,"roof":"gable","ridge":0.8,"ridgeAlong":"u","smoothRoof":true},
    {"u":[-469,-462],"w":[-310,-273],"eave":14.8,"roof":"flat"},
    {"u":[-462,-425],"w":[-310,-306],"eave":15.1,"roof":"flat"},
    {"u":[-469,-460],"w":[-315,-310],"eave":7.2,"roof":"flat"},
    {"u":[-462,-453],"w":[-305,-276],"eave":44.2,"roof":"flat"},
    {"u":[-429,-420],"w":[-305,-276],"eave":44.2,"roof":"flat"},
    {"u":[-442,-435],"w":[-284,-275],"eave":44.2,"roof":"flat"},
    {"u":[-459,-444],"w":[-315,-310],"eave":7.2,"roof":"flat"},
    {"u":[-451,-430],"w":[-304,-285],"eave":48.7,"roof":"flat"},
    {"u":[-449,-442],"w":[-285,-279],"eave":48.6,"roof":"flat"},
    {"u":[-424,-418],"w":[-313,-308],"eave":17.8,"roof":"flat"},
  ],
};
