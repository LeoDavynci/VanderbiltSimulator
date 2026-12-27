import { gridPoint } from "../grid";
import { dirOf, toUw, type InteriorPlan, type PlanFloor, type PlanFixture, type PlanRoom, type PlanOpening, type PlanWall } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";
import { EBI_RESIDENCE as halls } from "./ebi";

// Ready bedroom inventory. The two 018 living rooms already belong to the hall plan.
const units = new Map<string, string>();
for (const number of [
  1022, 1023, 1025, 1029, 1037, 1041, 1043, 1044, 1102, 1104, 1105, 1106, 1107, 1109, 1111, 1113,
  2007, 2008, 2014, 2016, 2019, 2021, 2023, 2029, 2033, 2035, 2037, 2039, 2041, 2043, 2045, 2057, 2059, 2063, 2065, 2067, 2069, 2071, 2073, 2104, 2105, 2106, 2107, 2111, 2113, 2116, 2118, 2122, 2128, 2129, 2130, 2131, 2133, 2135, 2141, 2143,
  3001, 3003, 3006, 3007, 3009, 3014, 3016, 3017, 3019, 3024, 3027, 3029, 3031, 3032, 3033, 3035, 3038, 3039, 3040, 3042, 3045, 3046, 3055, 3057, 3059, 3063, 3065, 3069, 3071, 3104, 3105, 3106, 3107, 3111, 3113, 3116, 3118, 3121, 3122, 3128, 3129, 3130, 3131, 3133, 3135, 3141, 3143,
  4019, 4029, 4031, 4033, 4104, 4106, 4107, 4111, 4113, 4116, 4118, 4122, 4127, 4128, 4130, 4131, 4133, 4136, 4137, 4138, 4139, 4140, 4141, 4143, 4150,
]) units.set(String(number), "single");
for (const number of [
  1021, 1039, 1108, 1110,
  2005, 2012, 2028, 2108, 2109, 2110, 2125, 2137, 2142,
  3002, 3005, 3008, 3012, 3026, 3034, 3037, 3043, 3044, 3047, 3049, 3073, 3108, 3109, 3110, 3125, 3137, 3139, 3142,
  4009, 4013, 4015, 4108, 4109, 4135, 4142, 4146, 4156,
]) units.set(String(number), "double");
for (const number of [
  1042, 1112,
  2006, 2022, 2032, 2049, 2051, 2119, 2124, 2132, 2140,
  3004, 3022, 3030, 3051, 3112, 3119, 3124, 3132, 3140,
  4016, 4020, 4112, 4119, 4124, 4132, 4154,
]) units.set(String(number), "ABCD");
units.set("1020", "ABDE");
units.set("1114", "ADG");
units.set("1120", "CF");
units.set("1124", "A");
units.set("2112", "ABCDE");
units.set("3000", "ABCDEF");
units.set("4037", "single");
for (const suite of ["2018", "3018"]) {
  for (const letter of "ABCD") units.set(suite + letter, "single");
  units.set(suite + "E", "bath");
}

export const EBI_UNIT_DOORS = halls.floors.flatMap(floor => floor.walls.flatMap(wall =>
  (wall.openings ?? []).flatMap(({ sign, kind, a, b }) => {
    if (kind !== "shut" || !sign || !units.has(sign.text)) return [];
    const mid = (a + b) / 2;
    const [x, z] = gridPoint(halls.grid, ...toUw(halls.frame, wall.dir === "x" ? [mid, wall.at] : [wall.at, mid]));
    const [nx, nz] = gridPoint(halls.grid, ...dirOf(halls.frame, sign.on));
    return [{ building: halls.buildingId, name: "Enter " + sign.text, code: sign.text,
      x, z, y: halls.elevation + floor.y, nx, nz, width: b - a, height: 2.1 }];
  })));

const walnut = [0.35, 0.17, 0.11, 1] as const;
const linen = [0.92, 0.88, 0.8, 1] as const;
const mint = [0.64, 0.8, 0.77, 1] as const;
const navy = [0.12, 0.19, 0.31, 1] as const;
const exit = (at: number): PlanOpening => ({ kind: "exit", a: at - 0.48, b: at + 0.48, name: "Residence hall" });
const pane = (at: number): PlanOpening => ({ kind: "window", a: at - 0.45, b: at + 0.45 });

// Layouts repeat by occupancy. Dimensions and furnishing positions are estimates from the 2018 photos.
function floor(code: string, type: string, upstairs = false): PlanFloor {
  const double = type === "double", bath = type === "bath";
  const suite = !double && !bath && type !== "single";
  const split = code === "3000";
  const width = double ? 4.6 : 3.5, depth = double ? 5.6 : 4.8;
  const labels = suite ? [...type].map(letter => code + letter) : [code];
  const span = width * labels.length;
  const end = suite ? 1.9 : 0;
  const walls: PlanWall[] = [], rooms: PlanRoom[] = [], furniture: PlanFurniture[] = [], fixtures: PlanFixture[] = [];
  const x = (at: number, from: number, to: number, openings?: PlanOpening[]) => walls.push({ dir: "x", at, from, to, t: 0.13, openings });
  const y = (at: number, from: number, to: number, openings?: PlanOpening[]) => walls.push({ dir: "y", at, from, to, t: 0.13, openings });
  const slabs: [number, number, number, number][] = [[0, span, -depth, end]];
  y(0, -depth, end, suite && !upstairs ? [exit(0.95)] : []);
  y(span, -depth, end, code === "4037" ? [{ kind: "door", a: -1.6, b: -0.6, hinge: "a", into: "right", sign: { text: "4037A", on: "left" } }] : []);
  for (const [i, name] of labels.entries()) {
    const left = width * i, right = left + width, mid = left + width / 2;
    if (i) y(left, -depth, 0);
    x(-depth, left, right, double ? [pane(mid - 0.65), pane(mid + 0.65)] : bath ? [] : [pane(mid)]);
    x(0, left, right, [suite ? { kind: "door", a: mid - 0.48, b: mid + 0.48, into: "top", hinge: "a", sign: { text: name, on: "bottom" } } : exit(mid)]);
    rooms.push({ name, at: [mid, -depth / 2] });
    if (bath) continue;
    for (const side of double ? [-1, 1] : [-1]) {
      const bed = mid + side * (width / 2 - 0.65);
      const desk = double ? mid + side * (width / 2 - 0.44) : right - 0.44;
      const pos = double ? -2.1 : -3.45;
      furniture.push(
        { kind: "bed", at: [bed, 1.26 - depth], turn: 180, size: [0.95, 2.06, 0.82], color: name === "2018D" ? linen : navy },
        { kind: "studyDesk", at: [desk, pos], turn: desk < mid ? 90 : -90, size: [1.7, 0.62, 0.76], count: 1, color: walnut },
        { kind: "drawers", at: [bed, 1.4 - depth], turn: side < 0 ? 90 : -90, size: [1.1, 0.69, 0.66], color: walnut });
      fixtures.push({ rect: [bed - 0.36, bed + 0.36, 0.36 - depth, 0.76 - depth], y: 1.01, h: 0.1, color: mint, surface: "detail" });
      const closet = double && side > 0 ? right - 0.65 : left + 0.65;
      furniture.push({ kind: "bin", at: [closet, -0.39], color: navy });
      for (const offset of [-0.47, 0.43]) fixtures.push({ rect: [closet + offset, closet + offset + 0.04, -0.76, -0.08], y: 0, h: 2.17, color: linen, surface: "solid" });
      for (const h of [0.72, 1.92, 2.15]) fixtures.push({ rect: [closet - 0.47, closet + 0.47, -0.75, -0.09], y: h, h: 0.03, color: linen, surface: "solid" });
      fixtures.push({ rect: [closet - 0.46, closet + 0.46, -0.46, -0.43], y: 1.76, h: 0.03, color: mint, surface: "detail" });
    }
    if (name === "2018D") {
      for (let j = 0; j < 32; j++) fixtures.push({ rect: [1.3, 2.2, -4.73, -4.7], y: 0.73 + j * 0.057, h: 0.046, color: linen, surface: "detail" });
      for (let j = 0; j < 18; j++) {
        const at = -4.18 + (j % 6) * 0.26;
        fixtures.push({ rect: [3.42, 3.43, at, at + 0.21], y: 1.14 + Math.floor(j / 6) * 0.28, h: 0.23, color: [mint, walnut, linen, navy, linen][j % 5]!, surface: "detail" });
      }
      fixtures.push(
        { rect: [3.13, 3.16, -4, -3.97], y: 0.74, h: 0.36, color: walnut, surface: "detail" },
        { rect: [3.05, 3.22, -4.07, -3.9], y: 1.1, h: 0.13, color: linen, surface: "glow" });
    }
  }
  function bathroom(left: number, back: number) {
    furniture.push({ kind: "toilet", at: [left + 0.58, back - 0.56] },
      { kind: "sink", at: [left + 1.63, back - 0.37] });
  }
  if (bath) bathroom(0.6, -3.65);
  if (code === "4037") {
    slabs.push([span, span + 2.3, -3, 0]);
    x(-3, span, span + 2.3);
    x(0, span, span + 2.3);
    y(span + 2.3, -3, 0);
    rooms.push({ name: "4037A", at: [span + 1.15, -1.3] });
    bathroom(span, -1.9);
  }
  if (split) {
    slabs.push([0, 3.8, end, 8.3]);
    y(0, end, 8.3);
    y(3.8, end, 8.3);
    x(8.3, 0, 3.8);
    if (upstairs) x(end, 3.8, span);
  }
  if (suite && !upstairs) {
    const left = split ? 3.8 : 0, right = Math.max(span, 7);
    const divider = right - 2.4;
    slabs.push([left, right, end, 6.4]);
    if (!split) y(left, end, 6.4);
    if (right > span) x(end, span, divider);
    y(right, end, 6.4);
    y(divider, end, 6.4, right > span ? [{ kind: "door", a: 2.4, b: 3.4, into: "right", hinge: "a" }] : []);
    x(end, divider, right, right === span ? [{ kind: "door", a: divider + 0.65, b: divider + 1.65, hinge: "a", into: "bottom" }] : []);
    x(6.4, left, right, [pane(left + 1), pane(left + 2.25), pane(left + 3.5)]);
    rooms.push({ name: code + " lounge", at: [left + 2.3, 2.6] }, { name: code + " bath", at: [divider + 1.2, 4] });
    bathroom(divider, 6.4);
    furniture.push({ kind: "sofa", at: [left + 0.65, 4.5], turn: 90, color: walnut },
      { kind: "coffeeTable", at: [left + 2, 4.4], turn: 90 },
      { kind: "armchair", at: [left + 2, 5.8], color: mint },
      { kind: "armchair", at: [left + 3.5, 4.5], turn: -90, color: walnut });
    if (divider - left > 7) furniture.push({ kind: "pedestalTable", at: [divider - 1.7, 4.3], count: 4 });
  }
  return {
    id: String(Number(code[0]) + Number(upstairs)), y: upstairs ? halls.storey : 0, walls, slabs, rooms, furniture, fixtures,
    lights: suite ? [[1, 1], [span - 1, 1]] : [],
    finish: { ...halls.floors[0]!.finish, floor: bath ? { kind: "tile" } : { kind: "wood", color: [0.49, 0.29, 0.19, 1] },
      ceiling: { kind: "plain", height: 2.85, lights: { kind: "can", every: [3, 3] } } },
  };
}

export function ebiRoom(code: string): InteriorPlan {
  const type = units.get(code);
  if (!type) throw new Error("Unknown EBI unit " + code);
  // Stack groups over EBI so the minimap stays on campus and remote players stay in their own rooms.
  const index = [...units.keys()].indexOf(code);
  const split = code === "3000";
  return {
    ...halls, slug: "ebi" + code, spawnStep: 0.85,
    elevation: halls.elevation + 100 + Math.floor(index / 12) * 10,
    frame: { ...halls.frame, uw: toUw(halls.frame, [-40 + index % 4 * 19, Math.floor(index % 12 / 4) * 15]) },
    floors: split ? [floor(code, type.slice(0, 4)), floor(code, type.slice(4), true)] : [floor(code, type)],
    elevators: [], stairs: split ? [{ from: "3", to: "4", rect: [0, 3.8, 1.9, 8.3], up: "bottom", shape: "switchback" }] : [],
  };
}
