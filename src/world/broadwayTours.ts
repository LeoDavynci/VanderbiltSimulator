import { Color3, DynamicTexture, MeshBuilder, type Scene, StandardMaterial, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { tourSeats, type Tour } from "../props/broadwayTours";
import type { CarLamps } from "./carLightMath";
import { Geo, type RGB, type V } from "./meshGeo";
import { buildCarWheelMesh } from "./vehicleMeshes";

const T = CONFIG.broadway.tours;
const ink: RGB = [0.065, 0.045, 0.1], chrome: RGB = [0.72, 0.75, 0.8], glass: RGB = [0.12, 0.25, 0.33];
const pink: RGB = [1, 0.06, 0.42], cyan: RGB = [0.08, 0.96, 1], gold: RGB = [1, 0.63, 0.12];
const oak: RGB = [0.54, 0.24, 0.08], teal: RGB = [0.015, 0.35, 0.34], ivory: RGB = [1, 0.91, 0.67];

const expressScale = { y: T.express.floor / 1.08, z: T.express.length / 11.6 };
/** The lamps each vehicle is built with below, for the glow of systems/carLights.ts. */
export const TOUR_LAMPS = Object.fromEntries((["bus", "tavern", "express"] as const).map((kind) => {
  const { y, z } = expressScale, face = T[kind].length / 2 + 0.09, pair = { x: 0.93, y: T[kind].floor + 0.2, w: 0.34, h: 0.15 };
  return [kind, kind === "express"
    ? { head: { x: 0.91, y: 1.05 * y, z: 5.79 * z, w: 0.23, h: 0.15 * y }, tail: { x: 1.04, y: 1.465 * y, z: -5.83 * z, w: 0.2, h: 0.42 * y } }
    : { head: { ...pair, z: face }, tail: { ...pair, z: -face } }];
})) as Record<Tour, CarLamps>;

function expressBody(g: Geo, lights: Geo) {
  const black: RGB = [0.095, 0.116, 0.13], trim: RGB = [0.21, 0.24, 0.26], amber: RGB = [1, 0.34, 0.02];
  const red: RGB = [0.9, 0.05, 0.02];
  // Raised school bus body, open behind the folding door.
  g.box([0, 0.94, -0.88], 1.94, 0.29, 9.82, black);
  g.box([0, 1.29, 2.96], 2.46, 0.99, 2.16, black);
  g.box([0, 1.45, -5.71], 2.46, 0.97, 0.16, black);
  g.box([0, 2.25, 3], 2.38, 0.95, 2, glass);
  for (const x of [-1.19, 0, 1.19]) g.box([x, 2.25, 4], 0.065, 1, 0.07, black);
  for (const [a,b] of [[1.87,4.07],[-5.8,-5.15]] as const) {
    g.loft([a,b].map((z): V[] => [[-1.25,2.7,z],[-1.24,2.96,z],[-1.08,3.15,z],[-0.8,3.23,z],[0.8,3.23,z],[1.08,3.15,z],[1.24,2.96,z],[1.25,2.7,z]]),black,{caps:true});
  }
  // Chamfered engine hood and inset grille.
  g.loft([3.98,5.74].map((z): V[] => [[-0.77,0.65,z],[-0.77,1.48,z],[-0.61,1.65,z],[0.61,1.65,z],[0.77,1.48,z],[0.77,0.65,z]]),black,{caps:true});
  g.box([0,0.6,5.8],2.48,0.34,0.2,black);
  for (let i=0;i<11;i++) g.box([0,0.83+i*0.064,5.75],1.22,0.025,0.035,trim);
  g.rod([0,1.17,5.77],[0,1.17,5.8],0.325,chrome,24,true);
  g.rod([0,1.17,5.8],[0,1.17,5.81],0.29,black,24,true);
  const tip = (i: number): V => {
    const r = i % 2 ? 0.12 : 0.265;
    return [r*Math.sin(i*Math.PI/5),1.17+r*Math.cos(i*Math.PI/5),5.82];
  };
  for (let i=0;i<10;i++) lights.tri([0,1.17,5.82], tip(i), tip(i+1), gold);
  for (const x of [-0.16,0,0.16]) lights.box([x,3.22,4.07],0.09,0.08,0.09,amber);
  for (const s of [-1,1]) {
    const x = s*1.21;
    g.box([x,1.43,-1.93],0.09,0.82,7.7,black);
    g.box([s*0.88,1.5,-1.92],0.5,0.18,7.27,black);
    for (const h of [1.1,1.16,1.76,1.83]) g.box([x,h,-1.93],0.12,0.028,7.7,trim);
    g.box([x,1.91,-1.93],0.11,0.13,7.7,oak);
    for (const h of [2.15,2.52]) g.rod([x,h,-5.73],[x,h,2],0.029,trim);
    for (const z of [-5.72,-5.17,-3.5,-1.7,0.1,1.92]) g.rod([x,1.94,z],[x,z < -5 || z > 1 ? 2.75 : 2.52,z],0.044,black);
    for (const z of [2.03,2.46,2.89,3.96]) g.box([x,1.68,z],0.09,2.1,0.06,black);
    for (const z of [2.25,2.68]) g.box([x,1.21,z],0.085,1.1,0.36,glass);
    g.box([x,0.65,2.46],0.15,0.09,0.92,trim);
    g.rod([x,2.64,3.91],[1.45*s,2.56,4.19],0.036,trim);
    g.box([1.45*s,2.32,4.19],0.24,0.51,0.13,black);
    for (const z of [-5,5]) {
      // Wrap the wheel openings with curved sheet metal.
      g.loft(Array.from({length:13},(_,i): V[] => {
        const a=i*Math.PI/12;
        return [[0.8,0.59],[1.28,0.59],[1.28,0.68],[0.8,0.68]].map(([w,r]): V => [s*w!,0.55+r!*Math.sin(a),z+r!*Math.cos(a)]);
      }),black,{caps:true});
    }
    g.box([s*0.98,0.97,5.58],0.47,0.47,0.36,black);
    lights.box([s*0.91,1.05,5.77],0.23,0.15,0.04,ivory);
    lights.box([s*1.12,1.05,5.77],0.15,0.15,0.04,amber);
    for (const h of [1.32,1.61]) lights.box([s*1.04,h,-5.81],0.2,0.13,0.04,red);
    for (const u of [0.76,1]) lights.rod([s*u,2.93,4.07],[s*u,2.93,4.12],0.103,u===1?red:amber,10,true);
    // Taper each horn to a fine raised tip.
    g.loft(Array.from({length:13},(_,i) => {
      const t=i/12, r=0.112*(1-t)+0.004;
      return Array.from({length:8},(_,j): V => [s*1.19*t,1.76+0.31*t*t+r*Math.sin(j*Math.PI/4),5.28+0.13*t+r*Math.cos(j*Math.PI/4)]);
    }), (i) => i<2 ? oak : ivory);
    for (let i=0;i<16;i++) lights.box([s*0.5,1.093,-5.3+i*0.45],0.06,0.02,0.38,i%2?gold:pink);
  }
}

function marquee(scene: Scene, root: TransformNode, kind: Tour): void {
  const bus = kind === "bus", express = kind === "express";
  const mat = new StandardMaterial("tourLettering", scene);
  const tex = new DynamicTexture("tourSign", { width: 1024, height: express ? 170 : 96 }, scene, true);
  if (express) {
    tex.drawText("H O N K Y   T O N K", null, 99, "900 100px Georgia", "#ffab30", "#15191b", true);
    tex.drawText("Party Express", null, 155, "italic bold 56px Georgia", "#ffdda2", null, true);
  } else {
    tex.drawText(bus ? "★   N E O N   R O D E O   ★" : "★   P E D A L   T A V E R N   ★", null, 73, "bold 64px sans-serif", bus ? "#ffdeff" : "#ffdd80", bus ? "#6b0c48" : "#073c39", true);
  }
  mat.disableLighting = true;
  mat.emissiveTexture = tex;
  mat.emissiveColor = Color3.Black();
  for (const side of [-1, 1]) {
    const sign = MeshBuilder.CreatePlane("tourSign", { width: express ? 5.9 : bus ? 4.6 : 4.1, height: express ? 0.82 : bus ? 0.43 : 0.38 }, scene);
    sign.material = mat;
    sign.isPickable = false;
    sign.parent = root;
    sign.position.set(side * (bus ? 1.243 : 1.284), bus ? 1.24 : 2.56, bus ? -0.88 : 0);
    if (express) sign.position.set(side * 1.276, 1.45, -1.68);
    sign.rotation.y = -side * Math.PI / 2;
  }
}

/** Local +z is forward, x is across the deck. Only the lights and lettering are self-lit. */
export function buildTour(scene: Scene, kind: Tour) {
  const root = new TransformNode(kind, scene), spec = T[kind], half = spec.length / 2;
  const paint = vertexColorMaterial(scene, kind), glow = vertexColorMaterial(scene, kind + "Lights");
  glow.disableLighting = true;
  glow.emissiveColor = Color3.White();
  const g = new Geo(), lights = new Geo();
  // Scale the coachwork separately so the wheels stay round and riders keep their actual height.
  const body = new TransformNode(kind + "Body", scene);
  body.parent = root;
  if (kind === "express") {
    body.scaling.set(1, expressScale.y, expressScale.z);
    expressBody(g, lights);
  }
  else buildSmallTour(g, lights, kind);
  for (const mesh of [g.toMesh(kind, scene, paint), lights.toMesh(kind + "LED", scene, glow)]) {
    mesh.parent = body;
    mesh.isVisible = true;
  }
  marquee(scene, body, kind);
  const wheel = buildCarWheelMesh(scene, paint, spec.radius);
  wheel.parent = root;
  const wheels = [-1, 1].flatMap((side) => [-1, 1].map((end) => {
    const m = wheel.createInstance("tourWheel");
    m.parent = root;
    m.position.set(side * 1.11, spec.radius, end * (half - 0.8));
    m.rotation.y = side < 0 ? Math.PI : 0;
    return m;
  }));
  const pedal = kind !== "tavern" ? null : MeshBuilder.CreateBox("pedalSource", { width: 0.16, height: 0.025, depth: 0.1 }, scene);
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

function buildSmallTour(g: Geo, lights: Geo, kind: "bus" | "tavern") {
  const bus = kind === "bus", spec = T[kind], half = spec.length / 2, body = bus ? pink : teal, y = spec.floor;
  // The chassis ends under the 6 cm deck so only the finish occupies the floor plane.
  g.box([0, y - 0.14, 0], 2.38, 0.16, spec.length, ink);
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
    // Each stripe spans both sides of the canopy.
    for (let i = 0; i < 18; i++) g.box([0, 2.82, -2.72 + i * 0.32], 2.6, 0.09, 0.32, i % 2 ? teal : ivory);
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
}
