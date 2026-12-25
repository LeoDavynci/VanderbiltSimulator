import type { Massing } from "./buildingSpecs";

// Starter massing for way/770791890, not fitted yet: replace with the fitted model.
export const TOWNHOUSES_770791890: Massing = {
  grid: 58,
  volumes: [
    {"u":[-153,-116],"w":[-444,-433],"eave":8.7,"roof":"hip","ridge":1.3,"ridgeAlong":"u"},
    {"u":[-116,-108],"w":[-439,-431],"eave":9.4,"roof":"flat"},
    {"u":[-121,-116],"w":[-433,-428],"eave":9.4,"roof":"flat"},
    {"u":[-146,-141],"w":[-433,-429],"eave":7.6,"roof":"flat"},
  ],
};

// Starter massing for way/770791896, not fitted yet: replace with the fitted model.
export const HOUSE_770791896: Massing = {
  grid: 58.8,
  volumes: [
    {"u":[-84,-72],"w":[-412,-404],"eave":9.4,"roof":"gable","ridge":2.6,"ridgeAlong":"w","smoothRoof":true},
    {"u":[-84,-77],"w":[-415,-412],"eave":10.3,"roof":"gable","ridge":1.9,"ridgeAlong":"w","smoothRoof":true},
  ],
};

// Starter massing for way/770804613, not fitted yet: replace with the fitted model.
export const HOUSE_770804613: Massing = {
  grid: 58.8,
  volumes: [
    {"u":[-133,-118],"w":[-266,-255],"eave":4.3,"roof":"flat"},
  ],
};
