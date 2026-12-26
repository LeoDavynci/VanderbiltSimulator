import { CONFIG } from "../core/config";

// A closed cubic B-spline. Wide spacing on the streets, closer handles on the lawns to
// clear the trees, benches and lampposts. The handles are in world x, z meters.
const handles = [
  // Grid on 24th, northwest toward Branscomb and Greek Row.
  [-119.39, -384.18], [-171.68, -292.73], [-189.45, -264.1], [-218.28, -281.52], [-329.13, -353.3],
  [-358.87, -370.92], [-377.0, -338.45], [-407.74, -280.39],
  // Kensington, FirstBank Stadium and West End.
  [-425.21, -250.34], [-454.78, -268.25], [-513.0, -307.47], [-549.96, -345.08], [-580.98, -357.87],
  [-590.81, -359.47], [-631.79, -362.78], [-630.48, -318.79], [-630.16, -249.08], [-632.84, -210.1],
  [-600.98, -194.84], [-530.0, -153.98],
  // Kirkland driveway, between the traffic circle and Kissam.
  [-270.0, 1.0], [-143.9, 79.62], [-136.06, 84.36], [-128.29, 89.05], [-120.55, 93.69], [-112.83, 98.31],
  [-105.12, 102.92], [-97.38, 107.52], [-89.63, 112.09], [-81.89, 116.7], [-74.22, 121.41], [-66.69, 126.28],
  [-59.24, 131.07], [-51.72, 135.05], [-43.2, 137.33], [-34.28, 136.08],
  // Across Wilson Lawn, bending south between Furman and the Law School.
  [-26.89, 131.69], [-21.0, 126.11], [-15.21, 120.06], [-8.95, 114.32], [-2.4, 108.95], [4.22, 103.15],
  [10.29, 96.75], [15.86, 89.89], [21.05, 82.72], [25.91, 75.46], [30.68, 68.59], [37.36, 62.08],
  [45.78, 59.4], [53.92, 60.0], [63.24, 57.03], [67.46, 51.16], [71.78, 45.66], [80.4, 41.66], [88.97, 40.88],
  [97.62, 41.22], [106.55, 42.09], [115.43, 42.99],
  // Around Calhoun toward Benson.
  [123.98, 43.4], [132.79, 42.34], [140.88, 37.45], [144.64, 29.54], [147.35, 22.69], [151.65, 15.29],
  [157.0, 8.8], [162.3, 2.48], [167.34, -4.67], [169.66, -13.91], [166.88, -22.12], [162.1, -30.94],
  [163.29, -38.43], [167.88, -46.52], [165.95, -56.69], [161.03, -63.92],
  // Garland and the Library Lawn chicane.
  [157.21, -71.76], [154.3, -80.11], [153.18, -89.06], [153.66, -97.67], [154.23, -105.34], [153.84, -111.43],
  [152.51, -116.78], [149.64, -122.09],
  // Pass east of the Condition of Man sculpture.
  [144.59, -126.29], [138.75, -129.12], [133.67, -130.79], [128.9, -131.93], [124.22, -132.98],
  [119.47, -134.0], [114.67, -134.01], [110.15, -133.29], [105.49, -134.46], [101.23, -138.21],
  [96.63, -139.29], [93.12, -141.98], [91.02, -145.78], [90.61, -150.21], [92.2, -154.7],
  [91.31, -160.63], [88.23, -164.61], [85.2, -168.3], [82.64, -172.26], [80.79, -176.56],
  [79.57, -181.27], [79.03, -186.77], [79.31, -194.07],
  // Across the north side of Central Library to rejoin 21st.
  [80.74, -201.76], [83.19, -208.21], [84.05, -217.08], [89.61, -224.39], [98.81, -226.71], [106.89, -225.45],
  [114.61, -224.22], [122.95, -225.2], [130.57, -229.5], [136.99, -234.33], [144.67, -238.36], [153.58, -240.1],
  [162.05, -240.84], [170.64, -241.64], [178.81, -241.81],
  // Down 21st under the Peabody bridge.
  [187.06, -239.09], [195.25, -232.54], [203.35, -227.86], [211.47, -225.89], [220.09, -224.98],
  [228.82, -225.41], [237.39, -227.59], [245.19, -231.64], [252.23, -236.38], [259.61, -240.67], [266.71, -245.37],
  [273.75, -248.89], [280.53, -252.67], [286.57, -258.75], [289.59, -266.97],
  // Medical Center, Highland and Engineering.
  [289.82, -275.42], [288.69, -284.15], [287.27, -292.94], [286.07, -300.76], [266.99, -457.0],
  [248.0, -601.0], [234.03, -740.01], [217.08, -916.65], [213.31, -952.69], [176.87, -948.92], [-173.78, -905.89],
  [-209.38, -901.33], [-205.82, -867.43], [-193.91, -770.09], [-173.63, -578.47], [-171.8, -546.35],
  [-105.01, -558.41], [-95.84, -547.22], [-82.43, -507.9], [-80.69, -470.02], [-83.0, -444.0],
] as const;

type Point = { x: number; z: number };

/** In driving order. Sample at most half a meter apart, omitting the duplicate finish point.
 * The derivative is a weighted average of the three handle differences. */
export const grandPrixCourse: readonly Point[] = handles.flatMap((b, i) => {
  const at = (j: number) => handles[(j + handles.length) % handles.length]!;
  const a = at(i - 1), c = at(i + 1), d = at(i + 2);
  const span = (j: number) => Math.hypot(at(j)[0] - at(j - 1)[0], at(j)[1] - at(j - 1)[1]);
  const steps = Math.ceil(2 * Math.max(span(i), span(i + 1), span(i + 2)));
  return Array.from({ length: steps }, (_, j) => {
    const t = j / steps, u = 1 - t;
    const axis = (k: 0 | 1) => (u ** 3 * a[k] + (4 - 6 * t * t + 3 * t ** 3) * b[k]
      + (4 - 6 * u * u + 3 * u ** 3) * c[k] + t ** 3 * d[k]) / 6;
    return { x: axis(0), z: axis(1) };
  });
});

export const grandPrixLandmarks = [
  { name: "Branscomb", x: -294, z: -330 },
  { name: "FirstBank Stadium", x: -582, z: -358 },
  { name: "West End", x: -500, z: -136 },
  { name: "Kirkland", x: -30, z: 133 },
  { name: "Kissam", x: 36, z: 65 },
  { name: "Wilson Lawn", x: 128, z: 42 },
  { name: "Furman Hall", x: 163, z: -30 },
  { name: "Benson", x: 99, z: -133 },
  { name: "Garland Hall", x: 80, z: -179 },
  { name: "Library Lawn", x: 141, z: -236 },
  { name: "Central Library", x: 240, z: -230 },
  { name: "Peabody Bridge", x: 267, z: -468 },
  { name: "The Commons", x: 226, z: -820 },
  { name: "Medical Center", x: 8, z: -926 },
  { name: "Highland", x: -197, z: -800 },
  { name: "Engineering", x: -163, z: -551 },
  { name: "Featheringill", x: -87, z: -446 },
] as const;

/** The course crosses two low garden walls. Ease into a level deck at each crest.
 * The steeper east approach also spans the driveway cut below Central Library. */
export function grandPrixGround(x: number, z: number, terrainY: number): number {
  const { decks, deckEaseM: ease } = CONFIG.grandPrix;
  for (const r of decks) {
    if (Math.abs(z - r.z) > r.halfM) continue;
    const dx = Math.max(0, r.west - x, x - r.east);
    const grade = x < r.west ? r.climb : r.descent;
    const drop = grade * (dx < ease ? dx * dx / (2 * ease) : dx - ease / 2);
    terrainY = Math.max(terrainY, r.top - drop);
  }
  return terrainY;
}
