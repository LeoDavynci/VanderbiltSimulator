import { Color3, DynamicTexture, MeshBuilder, type Scene, StandardMaterial, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { tourSeats, type Tour } from "../props/broadwayTours";
import { Geo, type RGB } from "./meshGeo";
import { buildCarWheelMesh } from "./vehicleMeshes";

const T = CONFIG.broadway.tours;
const ink: RGB = [0.065, 0.045, 0.1], chrome: RGB = [0.72, 0.75, 0.8], glass: RGB = [0.12, 0.25, 0.33];
const pink: RGB = [1, 0.06, 0.42], cyan: RGB = [0.08, 0.96, 1], gold: RGB = [1, 0.63, 0.12];
const oak: RGB = [0.54, 0.24, 0.08], teal: RGB = [0.015, 0.35, 0.34], ivory: RGB = [1, 0.91, 0.67];

function marquee(scene: Scene, root: TransformNode, bus: boolean): void {
  const mat = new StandardMaterial("tourLettering", scene);
  const tex = new DynamicTexture("tourSign", { width: 1024, height: 96 }, scene, true);
  tex.drawText(bus ? "★   N E O N   R O D E O   ★" : "★   P E D A L   T A V E R N   ★", null, 73, "bold 64px sans-serif", bus ? "#ffdeff" : "#ffdd80", bus ? "#6b0c48" : "#073c39", true);
  mat.disableLighting = true;
  mat.emissiveTexture = tex;
  mat.emissiveColor = Color3.Black();
  for (const side of [-1, 1]) {
    const sign = MeshBuilder.CreatePlane("tourSign", { width: bus ? 4.6 : 4.1, height: bus ? 0.43 : 0.38 }, scene);
    sign.material = mat;
    sign.isPickable = false;
    sign.parent = root;
    sign.position.set(side * (bus ? 1.243 : 1.284), bus ? 1.24 : 2.56, bus ? -0.88 : 0);
    sign.rotation.y = -side * Math.PI / 2;
  }
}

/** Local +z is forward, x is across the deck. Only the lights and lettering are self-lit. */
export function buildTour(scene: Scene, kind: Tour) {
  const root = new TransformNode(kind, scene), bus = kind === "bus", spec = T[kind], half = spec.length / 2;
  const paint = vertexColorMaterial(scene, kind), glow = vertexColorMaterial(scene, kind + "Lights");
  glow.disableLighting = true;
  glow.emissiveColor = Color3.White();
  const g = new Geo(), lights = new Geo(), body = bus ? pink : teal, y = spec.floor;
  g.box([0, y - 0.11, 0], 2.38, 0.22, spec.length, ink);
  g.box([0, y - 0.03, 0], 2.4, 0.06, spec.length, bus ? ink : oak);
  for (const side of [-1, 1]) {
    g.box([0, y + 0.18, side * half], 2.36, 0.38, 0.1, body);
    g.box([0, y - 0.1, side * (half + 0.06)], 2.45, 0.12, 0.16, chrome);
    for (const x of [-0.93, 0.93]) lights.box([x, y + 0.2, side * (half + 0.065)], 0.34, 0.15, 0.05, side > 0 ? ivory : [1, 0.02, 0.02]);
    const x = side * 1.18;
    lights.box([x, y + 0.015, 0], 0.07, 0.055, spec.length, bus ? cyan : gold);
    for (const z of [-half + 0.1, bus ? 1.63 : half - 0.1]) {
      g.rod([x, y, z], [x, 2.77, z], 0.052, ink, 8);
      lights.rod([x + side * 0.045, 1.6, z], [x + side * 0.045, 2.75, z], 0.022, bus ? pink : gold, 6);
    }
    if (bus) {
      g.box([side * 0.9, y + 0.41, -0.9], 0.5, 0.2, 5.05, ink);
      g.box([x, y + 0.4, -0.9], 0.12, 0.8, 5.3, pink);
      g.box([x, y + 0.85, -0.9], 0.13, 0.12, 5.3, ink);
      g.box([x, 2.77, -1], 0.09, 0.1, 5.5, ink);
      for (let i = 0; i < 18; i++) lights.box([x, 2.72, -3.54 + i * 0.29], 0.1, 0.1, 0.16, i % 2 ? pink : cyan);
    } else {
      g.box([x, 2.57, 0], 0.2, 0.42, 5.72, teal);
      for (let i = 0; i < 18; i++) {
        const z = -2.72 + i * 0.32;
        g.box([0, 2.82, z], 2.6, 0.09, 0.32, i % 2 ? teal : ivory);
        lights.box([x, 2.32, z], 0.085, 0.1, 0.085, gold);
      }
    }
  }
  if (bus) {
    // Short cab, chrome grille, speaker stacks, and a checkerboard dance floor.
    g.box([0, 1.08, 2.7], 2.43, 0.77, 2.2, pink);
    g.box([0, 1.96, 2.62], 2.32, 1.04, 1.95, glass);
    g.box([0, 2.55, 2.6], 2.46, 0.16, 2.18, pink);
    for (const x of [-1.15, 0, 1.15]) g.box([x, 2, 3.6], 0.075, 1.06, 0.07, ink);
    for (let i = 0; i < 5; i++) g.box([0, 0.91 + i * 0.09, 3.86], 1.28, 0.05, 0.05, chrome);
    for (const x of [-0.84, 0.84]) {
      g.box([x, 1.98, 1.54], 0.54, 0.91, 0.24, ink);
      for (const h of [1.76, 2.17]) g.rod([x, h, 1.42], [x, h, 1.38], 0.175, chrome, 12, true);
    }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) lights.box([(j - 1) * 0.38, y + 0.008, -3.36 + i * 0.41], 0.36, 0.016, 0.39, (i + j) % 2 ? [0.45, 0.07, 0.85] : pink);
  } else {
    g.box([0, 0.83, -0.5], 0.32, 0.91, 4.22, teal);
    g.box([0, 1.34, -0.5], 0.85, 0.12, 4.35, oak);
    for (const { x, z } of tourSeats(kind)) {
      g.rod([x, y, z], [x, 1.04, z], 0.043, chrome);
      g.rod([x, 1.01, z], [x, 1.09, z], 0.19, ink, 10, true);
      g.rod([x * 0.31, 1.4, z], [x * 0.31, 1.54, z], 0.05, ivory, 8, true);
    }
    g.box([0, 0.63, 2], 0.52, 0.48, 0.45, ink);
    g.box([0, 1.09, 2.54], 0.72, 0.09, 0.18, chrome);
  }
  for (const mesh of [g.toMesh(kind, scene, paint), lights.toMesh(kind + "LED", scene, glow)]) {
    mesh.parent = root;
    mesh.isVisible = true;
  }
  marquee(scene, root, bus);
  const wheel = buildCarWheelMesh(scene, paint, spec.radius);
  wheel.parent = root;
  const wheels = [-1, 1].flatMap((side) => [-1, 1].map((end) => {
    const m = wheel.createInstance("tourWheel");
    m.parent = root;
    m.position.set(side * 1.11, spec.radius, end * (half - 0.8));
    m.rotation.y = side < 0 ? Math.PI : 0;
    return m;
  }));
  const pedal = bus ? null : MeshBuilder.CreateBox("pedalSource", { width: 0.16, height: 0.025, depth: 0.1 }, scene);
  if (pedal) {
    pedal.parent = root;
    pedal.material = paint;
    pedal.isVisible = false;
  }
  const pedals = !pedal ? [] : tourSeats(kind).flatMap(({ x, z }) => [-1, 1].map((leg) => {
    const side = Math.sign(x), mesh = pedal.createInstance("pedal");
    mesh.parent = root;
    mesh.isPickable = false;
    mesh.position.z = z + side * leg * 0.1;
    return { mesh, side, leg };
  }));
  return { root, wheels, glow, pedals };
}
