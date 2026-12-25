import type { Massing } from "./buildingSpecs";

// Starter massing for way/662268991, not fitted yet: replace with the fitted model.
export const HOUSE_662268991: Massing = {
  grid: 58.1,
  volumes: [
    {"u":[-333,-315],"w":[-399,-378],"eave":10.2,"roof":"hip","ridge":2.7,"ridgeAlong":"w"},
  ],
};

// Starter massing for way/662269001, not fitted yet: replace with the fitted model.
export const HOUSE_662269001: Massing = {
  grid: 58.4,
  volumes: [
    {"u":[-329,-318],"w":[-316,-306],"eave":9.8,"roof":"hip","ridge":0.8,"ridgeAlong":"u"},
  ],
};

// Starter massing for way/662268971, not fitted yet: replace with the fitted model.
export const HOUSE_662268971: Massing = {
  grid: 58.1,
  volumes: [
    {"u":[-329,-315],"w":[-336,-325],"eave":5.2,"roof":"hip","ridge":2.4,"ridgeAlong":"u"},
    {"u":[-315,-311],"w":[-332,-325],"eave":6.6,"roof":"gable","ridge":1.3,"ridgeAlong":"u","smoothRoof":true},
  ],
};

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
