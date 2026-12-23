import type { View } from "./views";

// Sports village and bookstore views. The birds copy the Google Earth cameras in data/reference/sports (35 degree lens, 52.5 across),
// the street views stand where the architect's Hawkins Field renderings do. World meters, x east, z north, y above the ground.
const RAD = Math.PI / 180;
const bird = (name: string, x: number, z: number, heading: number, tilt: number, distance: number): View => {
  const reach = distance * Math.sin(tilt * RAD);
  return { name: `fit-sports-${name}`, pos: [x - reach * Math.sin(heading * RAD), distance * Math.cos(tilt * RAD), z - reach * Math.cos(heading * RAD) - (tilt ? 0 : 0.5)], target: [x, 0, z], hour: 13, hfov: 52.5 };
};
const street = (name: string, pos: [number, number, number], target: [number, number, number], hour = 13): View => ({ name: `fit-sports-${name}`, pos, target, hour, hfov: 72 });

export const SPORTS_VIEWS: View[] = [
  bird("hawkins-top", -405, -530, 0, 0, 330), bird("hawkins-ne", -405, -530, 225, 60, 300), bird("hawkins-sw", -405, -530, 45, 60, 300),
  bird("hawkins-plate", -460, -560, 60, 70, 140), bird("hawkins-se", -405, -530, 315, 60, 300),
  street("hawkins-gate1", [-318, 5.5, -566], [-350, 5, -556]), street("hawkins-jess", [-402, 5.5, -598], [-362, 7, -580], 15),
  street("hawkins-clubhouse", [-526, 3, -580], [-503, 6, -569], 15), street("hawkins-field", [-466, 2.2, -554], [-395, 6, -500]),
  bird("tennis-ne", -400, -735, 225, 60, 240), street("tennis-courts", [-345, 14, -612], [-395, 0, -655]),
  bird("soccer-top", -540, -745, 0, 0, 420), bird("soccer-w", -530, -740, 90, 60, 260), street("soccer-stand", [-470, 3, -745], [-528, 4, -738]),
  bird("books-n", -535, -225, 180, 65, 240), bird("books-close", -515, -200, 200, 72, 130), street("books-street", [-508, 3, -160], [-513, 5, -198], 10),
  bird("books-restaurant", -586, -252, 40, 72, 90), bird("books-top", -492, -172, 0, 0, 103), street("books-corner", [-484, 2.2, -152], [-500, 5, -185]),
  street("books-door", [-508.9, 1.9, -182.3], [-502.9, 2.9, -188.8]), street("books-25", [-581, 2.6, -212], [-572, 6.2, -227.5]), street("books-night", [-505.5, 2.2, -154.1], [-514.9, 5, -192.5], 21.5),
];
