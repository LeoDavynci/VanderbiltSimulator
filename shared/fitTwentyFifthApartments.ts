import type { Massing } from "./buildingSpecs";

// Starter massing for way/662264299, not fitted yet: replace with the fitted model.
export const TWENTY_FIFTH_APARTMENTS: Massing = {
  grid: 58.6,
  volumes: [
    {"u":[-440,-391],"w":[-394,-375],"eave":26.7,"roof":"hip","ridge":2,"ridgeAlong":"u"},
    {"u":[-473,-428],"w":[-356,-337],"eave":26.8,"roof":"flat"},
    {"u":[-473,-450],"w":[-393,-371],"eave":27.7,"roof":"hip","ridge":1.6,"ridgeAlong":"u"},
    {"u":[-410,-391],"w":[-375,-364],"eave":26.6,"roof":"gable","ridge":1,"ridgeAlong":"w","smoothRoof":true},
    {"u":[-450,-440],"w":[-394,-384],"eave":27,"roof":"flat"},
    {"u":[-432,-428],"w":[-375,-356],"eave":28,"roof":"flat"},
    {"u":[-450,-440],"w":[-378,-371],"eave":27.7,"roof":"flat"},
    {"u":[-404,-391],"w":[-364,-359],"eave":27,"roof":"flat"},
    {"u":[-473,-461],"w":[-371,-368],"eave":27.8,"roof":"flat"},
    {"u":[-470,-461],"w":[-396,-393],"eave":29.2,"roof":"flat"},
    {"u":[-459,-432],"w":[-370,-359],"eave":22.9,"roof":"flat"},
    {"u":[-473,-461],"w":[-367,-359],"eave":23.3,"roof":"flat"},
    {"u":[-449,-441],"w":[-384,-379],"eave":29.7,"roof":"flat"},
    {"u":[-410,-405],"w":[-364,-360],"eave":29.7,"roof":"flat"},
  ],
};

// Starter massing for way/837512899, not fitted yet: replace with the fitted model.
export const TWENTY_FIFTH_SHOPS: Massing = {
  grid: 58.7,
  volumes: [
    {"u":[-471,-445],"w":[-334,-326],"eave":3.9,"roof":"hip","ridge":1.9,"ridgeAlong":"u"},
  ],
};
