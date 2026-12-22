// Lamp post of the Garland rock garden: a fluted bronze post on a turned base with an eight-sided lantern. Pure, no Babylon imports.
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { addLathe, addPipe } from "./gardenFurniture";

const L = CONFIG.lamps.lantern;
type Ring = readonly [radius: number, height: number];

// Turned profiles in meters for a post of L.height.
const BASE: Ring[] = [[0.17, -0.25], [0.17, 0.05], [0.135, 0.1], [0.16, 0.2], [0.15, 0.29], [0.115, 0.35], [0.14, 0.38], [0.14, 0.42], [0.095, 0.47]];
const RING: Ring[] = [[0.082, 1], [0.11, 1.03], [0.11, 1.06], [0.088, 1.09], [0.105, 1.12], [0.072, 1.16]];
const NECK: Ring[] = [[0.064, 3.5], [0.09, 3.52], [0.09, 3.55], [0.07, 3.58], [0.07, 3.65], [0.095, 3.67]];
const URN: Ring[] = [[0.095, 3.67], [0.1, 3.76], [0.135, 3.9]];
const URN_RIM: Ring[] = [[0.145, 3.9], [0.145, 3.94], [0.1, 3.98], [0, 3.98]];
const ROOF: Ring[] = [[0, 4.225], [0.255, 4.225], [0.265, 4.26], [0.245, 4.275], [0.245, 4.3], [0.225, 4.31], [0.05, 4.4], [0.03, 4.43], [0.05, 4.46], [0.045, 4.49], [0.015, 4.51], [0, 4.6]];
const LENS: Ring[] = [[0, 4.16], [0.17, 4.19], [0.215, 4.222]];

/** Unit-height mesh of the metal ("post") or of the part that glows after dark ("lens"). Coarse drops the flutes and turnings. */
export function lanternMesh(part: "post" | "lens", coarse: boolean): MeshData {
  const m = emptyMesh(), o: V = [0, 0, 0], sides = 8;
  if (part === "lens") addLathe(m, o, LENS, sides, L.lens, 1, 0.5);
  else {
    const simple = (r: Ring[]): Ring[] => (coarse ? [r[0]!, r[r.length - 1]!] : r);
    addLathe(m, o, coarse ? [[0.15, 0], [0.13, 0.42]] : BASE, coarse ? 5 : 12, L.bronze);
    addLathe(m, o, [[0.088, 0.47], [0.082, 1]], coarse ? 5 : 20, L.bronze, coarse ? 1 : 0.86);
    if (!coarse) addLathe(m, o, RING, 12, L.bronze);
    addLathe(m, o, [[0.075, 1.16], [0.064, 3.5]], coarse ? 5 : 20, L.bronze, coarse ? 1 : 0.86);
    addLathe(m, o, simple(NECK), coarse ? 5 : 12, L.bronze);
    addLathe(m, o, simple(URN), coarse ? 5 : 20, L.bronze, coarse ? 1 : 0.88);
    addLathe(m, o, coarse ? [[0.145, 3.94], [0, 3.94]] : URN_RIM, sides, L.bronze);
    addLathe(m, o, coarse ? [[0, 4.225], [0.255, 4.225], [0.245, 4.3], [0, 4.6]] : ROOF, sides, L.roof, 1, 0.5);
    for (let i = 0; i < sides; i += coarse ? 2 : 1) { // bars from the urn out to the roof
      const a = ((i + 0.5) / sides) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      addPipe(m, [[s * 0.125, 3.93, c * 0.125], [s * 0.235, 4.23, c * 0.235]], 0.011, 4, L.roof);
    }
  }
  m.positions = m.positions.map((v) => v / L.height);
  return m;
}
