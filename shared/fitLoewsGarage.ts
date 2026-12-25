import type { Massing } from "./buildingSpecs";

// Starter massing for way/544658977, not fitted yet: replace with the fitted model.
export const LOEWS_GARAGE: Massing = {
  grid: 58.9,
  volumes: [
    {"u":[138,146],"w":[-262,-257],"eave":18.6,"roof":"flat"},
    {"u":[139,184],"w":[-257,-244],"eave":15,"roof":"flat"},
    {"u":[147,176],"w":[-262,-257],"eave":15.2,"roof":"flat"},
    {"u":[184,196],"w":[-250,-243],"eave":14.1,"roof":"flat"},
    {"u":[184,191],"w":[-253,-250],"eave":14.2,"roof":"flat"},
    {"u":[196,201],"w":[-247,-243],"eave":13.9,"roof":"flat"},
    {"u":[188,216],"w":[-238,-218],"eave":15.2,"roof":"gable","ridge":0.8,"ridgeAlong":"u","smoothRoof":true},
    {"u":[216,234],"w":[-227,-218],"eave":15.2,"roof":"gable","ridge":0.9,"ridgeAlong":"u","smoothRoof":true},
    {"u":[180,207],"w":[-243,-238],"eave":15.7,"roof":"flat"},
    {"u":[179,188],"w":[-238,-230],"eave":15.4,"roof":"flat"},
    {"u":[216,224],"w":[-233,-227],"eave":15.4,"roof":"flat"},
    {"u":[234,241],"w":[-222,-218],"eave":14.4,"roof":"flat"},
    {"u":[183,188],"w":[-221,-218],"eave":14.4,"roof":"flat"},
    {"u":[224,229],"w":[-230,-227],"eave":15.4,"roof":"flat"},
  ],
};
