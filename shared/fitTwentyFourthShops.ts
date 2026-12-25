import type { Massing } from "./buildingSpecs";

// Starter massing for way/662268998, not fitted yet: replace with the fitted model.
export const TWENTY_FOURTH_SHOPS: Massing = {
  grid: 58.1,
  volumes: [
    {"u":[-374,-371],"w":[-350,-347],"eave":2.8,"roof":"flat"},
    {"u":[-370,-360],"w":[-350,-324],"eave":13.6,"roof":"flat"},
    {"u":[-360,-350],"w":[-332,-323],"eave":13.6,"roof":"flat"},
    {"u":[-367,-356],"w":[-393,-353],"eave":6.5,"roof":"hip","ridge":3.1,"ridgeAlong":"w"},
    {"u":[-356,-351],"w":[-367,-353],"eave":7.4,"roof":"hip","ridge":1.7,"ridgeAlong":"w"},
    {"u":[-356,-349],"w":[-393,-383],"eave":6.3,"roof":"gable","ridge":1.1,"ridgeAlong":"u","smoothRoof":true},
    {"u":[-360,-349],"w":[-350,-334],"eave":16.8,"roof":"flat"},
  ],
};
