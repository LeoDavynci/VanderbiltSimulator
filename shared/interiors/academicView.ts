// The game unloads the campus indoors. Small silhouettes at campus coordinates
// keep the foreground trees and neighbouring facades in the right windows.
import { toGrid } from "../grid";
import { toPlanPx, type InteriorPlan, type PlanBackdrop, type PlanBeam, type PlanPoint } from "../interiorPlan";

type Box = PlanBackdrop["boxes"][number];
type Prism = NonNullable<PlanBackdrop["prisms"]>[number];
type Color = Box["color"];

// Rounded samples from public/world/trees.json. East, north, height, crown radius.
const trees: readonly [number, number, number, number][] = [
  [203, 39, 10, 4], [180, 41, 9, 5], [121, 34, 19, 6], [70, 31, 23, 6], [61, 27, 16, 6], [106, 24, 18, 6],
  [66, 22, 17, 5], [119, 21, 19, 6], [199, 18, 10, 4], [114, 13, 17, 5], [177, 9, 14, 2], [171, -2, 9, 3],
  [148, -7, 12, 5], [136, -6, 12, 4], [152, -13, 12, 4], [156, -18, 13, 4], [139, -24, 12, 2], [115, -21, 13, 3],
  [43, -29, 23, 5], [106, -31, 11, 5], [130, -30, 12, 2], [49, -35, 24, 6], [109, -37, 11, 4], [114, -45, 11, 3],
  [76, -51, 21, 5], [44, -63, 20, 6], [76, -66, 20, 5], [170, -66, 18, 5], [149, -72, 30, 6], [171, -77, 18, 6],
  [200, -79, 19, 5], [117, -78, 15, 5], [95, -86, 17, 5], [180, -87, 19, 5], [110, -89, 17, 3], [130, -89, 18, 4],
  [47, -90, 23, 6], [66, -90, 21, 5], [142, -96, 15, 5], [108, -106, 13, 4], [144, -107, 16, 4], [78, -112, 12, 3],
  [182, -114, 21, 5], [57, -115, 20, 4], [81, -118, 12, 3], [131, -118, 14, 3], [138, -119, 14, 3], [107, -118, 15, 4],
  [125, -123, 16, 4], [110, -126, 14, 4], [50, -132, 13, 3], [68, -131, 9, 2], [73, -135, 9, 3], [166, -138, 17, 5],
  [123, -139, 13, 5], [204, -140, 19, 5], [195, -141, 19, 6], [45, -143, 15, 5], [87, -145, 28, 5], [170, -146, 20, 6],
  [184, -147, 21, 6], [163, -148, 19, 6], [194, -155, 20, 5], [117, -154, 12, 4], [101, -158, 14, 4], [124, -159, 15, 4],
  [193, -161, 8, 4], [202, -160, 12, 3], [107, -165, 11, 4], [76, -169, 23, 5], [92, -169, 23, 6], [56, -171, 24, 6],
  [86, -174, 24, 6], [138, -175, 11, 5], [50, -175, 28, 6], [63, -181, 27, 6], [187, -188, 13, 3], [168, -185, 15, 5],
  [118, -187, 11, 4], [137, -188, 18, 5], [104, -189, 10, 4], [57, -191, 26, 6], [190, -197, 12, 3], [120, -200, 10, 4],
  [102, -197, 9, 4], [172, -204, 24, 6], [114, -213, 11, 4], [189, -204, 12, 2], [97, -206, 12, 5], [136, -209, 10, 4],
  [205, -213, 15, 4], [124, -215, 11, 5], [189, -218, 14, 3], [63, -227, 12, 5], [71, -244, 16, 5], [167, -246, 14, 5],
  [157, -244, 9, 4], [175, -252, 13, 4], [156, -258, 10, 3], [151, -146, 19, 5], [110, 18, 15, 5], [149, -35, 8, 4],
  [137, -195, 15, 4], [161, -236, 16, 5], [42, -248, 9, 3], [45, -222, 15, 5], [55, -252, 24, 5], [43, -213, 27, 5],
  [45, -233, 9, 5], [46, -241, 11, 5], [62, -239, 14, 5], [200, -65, 21, 5], [204, -71, 20, 6], [100, -217, 21, 5],
  [91, -205, 9, 3], [79, -208, 10, 3], [77, -215, 24, 6], [71, -231, 21, 6], [79, -243, 21, 5], [88, -233, 15, 6],
  [58, -213, 23, 6], [67, -214, 26, 6], [62, -203, 14, 5], [70, -204, 9, 3], [205, -114, 22, 5], [92, -178, 24, 5],
  [103, -176, 11, 3], [99, -170, 9, 3], [199, -135, 20, 5], [177, -111, 21, 5], [108, -147, 16, 4], [99, -142, 8, 5],
  [123, -151, 10, 5], [191, -113, 20, 5], [135, -161, 12, 4], [156, -218, 19, 5], [145, -133, 22, 5], [168, -118, 21, 6],
  [183, -122, 19, 5], [133, -142, 20, 6], [157, -113, 20, 6], [148, -101, 18, 5], [157, -92, 20, 6], [158, -58, 27, 6],
  [192, -104, 10, 4], [140, -73, 29, 6], [125, -69, 17, 5], [139, -54, 10, 4], [110, -72, 20, 5], [101, -79, 19, 5],
  [92, -116, 15, 5], [86, -153, 15, 5], [78, -151, 16, 5], [67, -160, 23, 6], [66, -141, 15, 4], [102, -96, 11, 4],
  [89, -124, 20, 5], [86, -134, 14, 5], [53, -147, 17, 5], [58, -159, 24, 6], [73, -102, 16, 5], [85, -86, 21, 6],
  [59, -91, 24, 6], [55, -105, 17, 5], [171, -234, 17, 5], [178, -236, 30, 5], [168, -255, 12, 4], [161, -252, 12, 4],
  [143, -233, 8, 3], [52, -118, 21, 5], [43, -115, 22, 6], [149, -216, 18, 4], [43, -171, 18, 6], [168, -199, 24, 6],
  [179, -216, 9, 4], [43, -184, 9, 3], [178, -93, 19, 5], [186, -61, 23, 5], [184, -55, 12, 4], [177, -51, 25, 5],
  [178, -44, 8, 3], [129, -46, 9, 3], [158, -29, 8, 4], [176, -25, 8, 4], [129, -222, 8, 4], [194, 31, 10, 3],
  [83, -8, 16, 5], [73, -17, 30, 6], [205, 29, 14, 4], [70, -24, 30, 6], [71, -38, 8, 3], [53, -8, 9, 2],
  [43, 10, 11, 5], [47, 26, 23, 6], [52, 17, 11, 5], [86, -67, 10, 4], [77, -80, 22, 6], [69, -69, 23, 6],
  [56, -71, 22, 6], [64, -60, 22, 6], [47, -48, 20, 5], [67, -51, 23, 6], [43, 34, 19, 5], [191, -123, 22, 6],
  [93, -195, 21, 4], [100, -111, 18, 5], [135, 6, 17, 5], [52, -79, 10, 4], [101, 28, 20, 5], [55, -48, 10, 3],
  [44, -41, 25, 6], [159, -12, 11, 5], [150, 2, 11, 5], [144, 13, 14, 5], [116, 30, 21, 6], [102, 18, 20, 6],
  [102, 9, 20, 5], [109, -17, 18, 4], [105, -12, 9, 3], [101, -16, 28, 6], [94, -24, 20, 5], [91, 9, 20, 6],
  [84, 36, 19, 5], [79, -30, 10, 3], [163, 36, 9, 5], [156, 31, 11, 4], [81, 12, 10, 4], [79, 24, 15, 5],
  [149, 27, 11, 4], [154, 18, 11, 5], [169, 26, 12, 4], [198, 25, 9, 3], [55, 41, 16, 5], [67, 38, 21, 6],
  [71, 14, 13, 4],
];

// Simplified quadrangles from the same campus footprints, with estimated cornices.
const neighbours: readonly [string, number, PlanPoint[]][] = [
  ["Garland Hall", 18, [[103, -154], [97, -213], [136, -213], [141, -167]]],
  ["Calhoun Hall", 19, [[111, -81], [107, -125], [125, -127], [129, -83]]],
  ["Furman Hall", 17, [[105, -29], [120, -52], [158, -28], [144, -5]]],
  ["Divinity School", 9, [[148, -168], [144, -213], [190, -217], [194, -167]]],
  ["Benson Science Hall", 18, [[49, -123], [54, -134], [84, -128], [72, -104]]],
  ["Law School", 12, [[171, -2], [208, -67], [246, -44], [210, 21]]],
  ["Wilson Hall", 19, [[196, 40], [222, 56], [180, 126], [154, 110]]],
];

export function academicView(plan: InteriorPlan): PlanBackdrop {
  const boxes: Box[] = [], prisms: Prism[] = [], beams: PlanBeam[] = [];
  const ground = -4.55, scale = plan.frame.pxPerM;
  const point = (x: number, z: number) => toPlanPx(plan.frame, toGrid(plan.grid, x, z));
  const [cx, cy] = plan.frame.px;
  const lawn: Color = [0.48, 0.61, 0.32, 1], bark: Color = [0.34, 0.25, 0.17, 1];
  boxes.push({ rect: [cx - 150 * scale, cx + 150 * scale, cy - 150 * scale, cy + 150 * scale], y: ground - 0.25, h: 0.25, color: lawn });
  for (const [name, h, corners] of neighbours) {
    if (name === plan.landmark) continue;
    const points = corners.map(([x, z]) => point(x, z));
    if (points.every(([x, y]) => Math.hypot(x - cx, y - cy) > 115 * scale)) continue;
    const color: Color = name === "Furman Hall" ? [0.77, 0.72, 0.62, 1] : [0.6, 0.34, 0.25, 1];
    prisms.push({ points, y: ground, h, color }, { points, y: ground + h, h: 0.4, color: [0.71, 0.65, 0.55, 1] });
    points.forEach(([x, y], i) => {
      const [bx, by] = points[(i + 1) % points.length]!;
      // Skip window rows on the hidden side of each neighbouring building.
      const side = ([u, v]: PlanPoint) => (bx - x) * (v - y) - (by - y) * (u - x);
      if (side([cx, cy]) * side(points[(i + 2) % points.length]!) > 0) return;
      const bays = Math.round(Math.hypot(bx - x, by - y) / (4.3 * scale));
      const along = (t: number): PlanPoint => [x + (bx - x) * t, y + (by - y) * t];
      for (let j = 0; j < bays; j++) {
        for (let base = ground + 2.6; base < ground + h - 1.2; base += 4.1) {
          beams.push({ from: [...along((j + 0.26) / bays), base], to: [...along((j + 0.74) / bays), base],
            size: [0.16, 2.2], color: [0.25, 0.33, 0.36, 1] });
        }
      }
    });
  }
  for (const [east, north, height, radius] of trees) {
    const [x, y] = point(east, north);
    const distance = Math.hypot(x - cx, y - cy) / scale;
    if (distance > 86) continue;
    if (plan.floors.some(f => {
      const [a, b] = toPlanPx(f.frame ?? plan.frame, toGrid(plan.grid, east, north));
      return f.slabs.some(([l, r, t, d]) => Math.hypot(Math.max(l - a, a - r, 0), Math.max(t - b, b - d, 0)) < (radius + 1) * (f.frame ?? plan.frame).pxPerM);
    })) continue;
    const fork = ground + height * 0.42;
    beams.push({ from: [x, y, ground], to: [x, y, fork], size: [0.34, 0.34], color: bark });
    // Nearby crowns have distinct branches. Distant ones need only a silhouette.
    const layers = distance < 48 ? 6 : 2;
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1), a = east + i * 2.4;
      const spread = radius * scale * (layers === 2 ? 0.13 : t < 0.7 ? 0.54 : 0.24);
      const u = x + spread * Math.cos(a), v = y + spread * Math.sin(a);
      const depth = layers === 2 ? 0.32 : 0.21;
      const base = fork + height * (0.54 - depth) * t;
      const points = Array.from({ length: 6 }, (_, j): PlanPoint => {
        const theta = a + j * Math.PI / 3, r = radius * scale * ((layers === 2 ? 0.83 : 0.58) + (j % 3) * 0.05);
        return [u + r * Math.cos(theta), v + r * Math.sin(theta)];
      });
      if (layers > 2 && i < 3) beams.push({ from: [x, y, fork], to: [u, v, base + 0.4], size: [0.17, 0.16], color: bark });
      prisms.push({ points, y: base, h: height * depth, color: [0.23 + t * 0.19, 0.41 + t * 0.19, 0.22, 1] });
    }
  }
  return { boxes, beams, prisms, sun: [0.4, -0.6, 1], shade: 0.66 };
}
