import type { Massing } from "./buildingSpecs";

// Starter massing for way/770802842, not fitted yet: replace with the fitted model.
export const CATERPILLAR_GARAGE: Massing = {
  grid: 58.8,
  volumes: [
    {"u":[28,35],"w":[-256,-251],"eave":9,"roof":"flat"},
    {"u":[47,127],"w":[-259,-230],"eave":6.1,"roof":"hip","ridge":0.5,"ridgeAlong":"u"},
    {"u":[30,47],"w":[-249,-227],"eave":6.1,"roof":"flat"},
    {"u":[46,113],"w":[-262,-259],"eave":4.3,"roof":"gable","ridge":2.5,"ridgeAlong":"w","smoothRoof":true},
    {"u":[116,124],"w":[-230,-207],"eave":6.7,"roof":"flat"},
    {"u":[85,116],"w":[-230,-226],"eave":6.2,"roof":"gable","ridge":1.5,"ridgeAlong":"w","smoothRoof":true},
    {"u":[50,73],"w":[-230,-226],"eave":6.2,"roof":"flat"},
    {"u":[36,44],"w":[-259,-249],"eave":5.9,"roof":"flat"},
    {"u":[124,129],"w":[-230,-217],"eave":6.6,"roof":"gable","ridge":1.4,"ridgeAlong":"u","smoothRoof":true},
    {"u":[124,129],"w":[-214,-207],"eave":8.6,"roof":"flat"},
    {"u":[32,35],"w":[-262,-259],"eave":7.3,"roof":"flat"},
    {"u":[38,41],"w":[-262,-259],"eave":7.3,"roof":"flat"},
    {"u":[46,49],"w":[-226,-220],"eave":10.4,"roof":"flat"},
    {"u":[74,84],"w":[-230,-226],"eave":11.4,"roof":"flat"},
  ],
};
