// Inferred finishes and fittings in the public corridors. Distances on each sheet
// are in plan pixels, so a repeated panel or picture has the same size upstairs.
import type { FinishArea, RoomFinish } from "../interiorFinishes";
import type { PlanFixture, PlanFloor, PlanPoint, PlanRect, PlanSign } from "../interiorPlan";
import type { AcademicRoom } from "./academic";

type Hall = "garland" | "calhoun" | "furman";
type Color = PlanFixture["color"];
const oak: Color = [0.31, 0.175, 0.09, 1], iron: Color = [0.14, 0.135, 0.12, 1];
const gilt: Color = [0.76, 0.55, 0.26, 1], ivory: Color = [1, 0.91, 0.69, 1];
const titles = {
  calhoun: "Calhoun Hall\nB    Seminar rooms\n1    Lecture hall 109\n2    Economics\n3    Faculty offices\n4    Graduate offices",
  furman: "Furman Hall\nB    Center for Languages\n1    Auditorium 114\n2    Seminar rooms\n3    Faculty offices",
  garland: "Garland Hall\nB    McCormack Lecture Hall\n1    Miller Mixing Bowl\n2    Teaching labs\n3    Research suites",
};

export function academicDecor(floor: PlanFloor, rooms: readonly AcademicRoom[], scale: number, height: number,
  style: Hall, fixtures: PlanFixture[], signs: PlanSign[]): Pick<PlanFloor, "finish" | "areas"> {
  const modern = style === "garland", calhoun = style === "calhoun";
  const { id } = floor;
  const finish: RoomFinish = {
    ceiling: modern || style === "furman" && id === "B" ? { kind: "tile", long: true } : undefined,
    floor: modern ? { kind: "concrete", color: [0.69, 0.66, 0.61, 1] }
      : { kind: "terrazzo", color: calhoun ? [0.74, 0.69, 0.6, 1] : [0.77, 0.71, 0.6, 1] },
  };
  const areas: FinishArea[] = [...(floor.areas ?? [])];
  const rug = (at: PlanPoint, width: number, depth: number) =>
    signs.push({ style: "rug", text: style, faces: "up", at, width, height: depth, y: 0.017 });
  for (const { kind, rect } of rooms) {
    const [l, r, t, b] = rect;
    const common = kind === "lounge" || kind === "hall" || kind === "library";
    const hard = kind === "restroom" || kind === "lab";
    areas.push({
      rect,
      floor: common ? { kind: "wood", color: modern ? [0.72, 0.57, 0.4, 1] : [0.56, 0.37, 0.22, 1] }
        : hard ? { kind: "tile", size: kind === "lab" ? 0.61 : 0.31, color: [0.78, 0.77, 0.71, 1] }
        : { kind: "carpetTile", color: kind === "office" ? [0.41, 0.38, 0.35, 1] :
          calhoun ? [0.24, 0.27, 0.32, 1] : [0.36, 0.36, 0.37, 1] },
      ceiling: common ? undefined : { kind: "tile", long: !calhoun },
    });
    if (common && Math.min(r - l, b - t) > 2.5 * scale)
      rug([(l + r) / 2, (t + b) / 2], Math.min(3.7, (r - l) / scale - 0.7), Math.min(2.6, (b - t) / scale - 0.7));
  }
  if (modern) {
    if (id === "B") areas.push({ rect: [874, 1614, 103, 695], floor: { kind: "carpetTile", color: [0.336, 0.37, 0.39, 1] } });
    if (id === "1") {
      areas.push({ rect: [1740, 2025, 157, 349], floor: { kind: "carpetTile", color: [0.29, 0.46, 0.44, 1] } });
      rug([1882, 248], 6.96, 4.45);
      rug([1058, 899], 3.45, 2.25);
    }
  } else if (calhoun && id === "1") {
    areas.push({ rect: [679, 1320, 555, 819], floor: { kind: "carpetTile", color: [0.24, 0.26, 0.31, 1] },
      ceiling: { kind: "tile", long: true } });
  } else if (style === "furman" && id === "1") {
    rug([1000, 1292], 2.55, 2.15);
  }

  // Only decorate the corridor side. Split at every door and at projecting piers,
  // leaving the leaf, handle, trim and approach to the doorway unobstructed.
  function gallery(near: number, far: number, left: number, right: number, piers: number[]) {
    let pictures = 0;
    const centre = (near + far) / 2;
    const box = (rect: PlanRect, y: number, h: number, color: Color, glow = false) =>
      fixtures.push({ rect, y, h, color, surface: glow ? "glow" : "detail" });
    if (!modern) {
      // Paired inlaid borders follow the cross hall under the ribs.
      for (const side of [-1, 1]) for (const [offset, width, tone] of [[0.21, 0.09, iron], [0.32, 0.028, gilt]] as const) {
        const v = centre + side * ((far - near) / 2 - offset * scale);
        box([left, right, v, v + width * scale], 0.009, 0.003, tone);
      }
    }
    for (const w of floor.walls) {
      if (w.dir !== "x" || (w.at !== near && w.at !== far) || w.style || w.height) continue;
      const d = w.at === near ? 1 : -1, faces = d > 0 ? "bottom" : "top";
      const v = (offset: number) => w.at + d * (w.t / 2 + offset * scale);
      const blocked = [...(w.openings ?? []).map(o => [o.a - scale * 0.115, o.b + scale * 0.115] as const),
        ...piers.map(p => [p - 0.23 * scale, p + 0.23 * scale] as const)].sort((a, b) => a[0] - b[0]);
      const end = Math.min(right, w.to);
      let start = Math.max(left, w.from);
      for (const [a, b] of [...blocked, [end, end] as const]) {
        const lo = start, hi = Math.min(a, end);
        start = Math.max(start, b);
        if (hi <= lo) continue;
        const length = (hi - lo) / scale;
        if (!modern && length > 0.22) {
          const count = Math.max(1, Math.round(length / 0.78));
          for (let j = 0; j < count; j++) signs.push({ at: [lo + (j + 0.5) * (hi - lo) / count, v(0.014)],
            y: 0.1, faces, width: length / count, height: 0.84, style: "panel", text: style });
        }
        if (length < 1.38) continue;
        const middle = (hi + lo) / 2;
        const kind = pictures === 0 ? "directory" : pictures % 3 === 1 ? "notice" : "art";
        const width = kind === "directory" ? 0.92 : Math.min(length - 0.34, kind === "art" ? 1.52 : 1.88);
        const h = kind === "directory" ? 1.15 : width * 0.65;
        const mounting = (x: number, span: number, front: number, back: number, y: number, high: number, color: Color, glow = false) =>
          box([x - span * scale / 2, x + span * scale / 2, Math.min(v(front), v(back)), Math.max(v(front), v(back))], y, high, color, glow);
        mounting(middle, width + 0.06, 0.055, 0, 1.73 - h / 2 - 0.03, h + 0.06, modern ? iron : oak);
        signs.push({ at: [middle, v(0.066)], y: 1.73 - h / 2, faces, width, height: h, style: kind, text: kind === "directory" ? titles[style] : style });
        pictures++;
        if (length < width + 1.18 || height < 2.96) continue;
        for (const side of [-1, 1]) {
          const x = middle + side * (width / 2 + 0.36) * scale;
          mounting(x, 0.135, 0.066, 0, 1.85, 0.45, iron);
          mounting(x, 0.05, 0.19, 0.04, 1.94, 0.055, gilt);
          mounting(x, 0.15, 0.23, 0.086, 2.01, 0.36, ivory, true);
          for (const y of [1.98, 2.37]) mounting(x, 0.18, 0.25, 0.075, y, 0.034, modern ? iron : gilt);
        }
      }
    }
  }
  if (calhoun) gallery(1050, 1156, id === "B" ? 30 : 414, id === "B" ? 750 : 1572, [488, 777, 1220, 1508]);
  else if (modern && id !== "4") {
    const upper = id === "2" || id === "3";
    gallery(upper ? 1024 : 1008, upper ? 1100 : id === "B" ? 1097 : 1121, 341, 1720, [990, 1125, 1393]);
  }
  else if (style === "furman" && id !== "4") {
    const main = id === "1";
    gallery(main ? 1095 : 1014, main ? 1210 : 1156, main ? 500 : 484, main ? 1490 : 1515,
      main ? [690, 838, 1163, 1374] : [627, 816, 1168, 1455]);
  }
  if (modern) {
    const lights: PlanPoint[] = id === "4" ? (floor.lights ?? []).map(([u,v]) => [u,v]) : id === "B" ?
      [[435, 1036], [740, 1051], [1120, 735], [1530, 735], [1740, 395], [460, 715], [800, 701]] :
      [[439, 881], [1694, 897], [1926, 899], [1947, 548]];
    if (id === "1") lights.push([1056, 1161]);
    for (const [u, v] of lights) {
      fixtures.push({ rect: [u-12,u+12,v-9,v+9], y: height-0.231, h: 0.075, color: iron },
        { rect: [u-11,u+11,v-8,v+8], y: height-0.243, h: 0.015, color: ivory, surface: "glow" });
    }
  }
  return { finish, areas };
}
