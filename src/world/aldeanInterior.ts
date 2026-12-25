// Aldean's at 307 Broadway. The street door, lot width and front deck follow the exterior.
// The partitioning, switchback stairs and placement of the furniture are estimates.
import { ALDEAN_STAIRS, ALDEAN_STOOLS } from "../../shared/broadway/south";
import type { BuildingEntrance } from "./buildingEntrances";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { street, toStreet } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import type { Span } from "../../shared/honkyTonkPlan";
import { CONFIG } from "../core/config";
import { appendMesh } from "./buildingGeometry";
import { bottle } from "./casaRosa/bar";
import { cutRect } from "./casaRosa/shell";
import { buildBar, stool } from "./honkyTonk/bar";
import { bench, fourTop, framed, highTable, shadeLamp, stringLights, wagonWheel } from "./honkyTonk/furniture";
import { Kit, R, T, WHITE, range } from "./honkyTonk/kit";
import { ART, paintHonkyTonk, SHEET } from "./honkyTonk/print";
import { rail, stair } from "./honkyTonk/shell";
import { jukebox, kitchen, poolTable } from "./honkyTonk/showpieces";
import { buildStage } from "./honkyTonk/stage";
import { buildStreetView } from "./honkyTonk/streetView";
import type { PlanInteriorBuild } from "./planInterior";

const A = CONFIG.aldean, lot = LOTS.find(l => l.id === A.buildingId)!, door = lot.doors[0]!;
const [u, w] = lotPoint(lot, 0), width = lot.u[1] - lot.u[0], mid = width / 2, depth = 32;
export const aldeanPoint = (x: number, b: number) => street(u - x, w + b);
const local = (x: number, z: number): [number, number] => { const [a, c] = toStreet(x, z); return [u - a, c - w]; };
export const levels = [0, 4.8, 9.3, lot.height];
export const flights = levels.slice(0, -1).map((from, i) => ({
  from, to: levels[i + 1]!, x: (i === 1 ? [11.4, 13.45] : [13.65, 15.7]) as Span,
  foot: i === 1 ? 20 : 12, head: i === 1 ? 12 : 20,
  floor: 1 as const, risers: 28, open: [0, 1] as const,
}));

const top = flights[flights.length - 1]!;
const stairX = (top.x[0] + top.x[1]) / 2;
const [ax, az] = aldeanPoint(stairX, top.head), [bx, bz] = aldeanPoint(stairX, top.head - 1);
const down = Math.atan2(bx - ax, bz - az);

export function atAldeanLanding(p: { x: number; y: number; z: number }): boolean {
  const [x, b] = local(p.x, p.z);
  return p.y >= A.elevation + top.to - 0.2 && x >= top.x[0] && x <= top.x[1] && b >= top.head;
}

export function aldeanSeats(entry: BuildingEntrance): FurnitureSeat[] {
  return ALDEAN_STOOLS.map(a => {
    const [x, z] = aldeanPoint(a, 19.25);
    return { x, z, y: entry.y, yaw: down + Math.PI, kind: "chair", height: 0.74 };
  });
}

function paint(ctx: CanvasRenderingContext2D) {
  paintHonkyTonk(ctx);
  for (const [key, text, sub] of [
    ["central", "JASON ALDEAN’S", "KITCHEN + ROOFTOP BAR"], ["track1", "307 BROADWAY", "NASHVILLE  •  TN"],
    ["track2", "BIG GREEN TRACTOR", "KITCHEN + BAR"], ["track3", "ROOFTOP", "MUSIC CITY"],
    ["steps", "UPSTAIRS ↑", "DINING  /  ROOFTOP"], ["ticket", "THE FOOD BASKET", "ORDER HERE"],
  ] as const) {
    const [x, y, a, h] = ART[key];
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#210f0f"; ctx.fillRect(0, 0, a, h);
    ctx.strokeStyle = "#c79761"; ctx.lineWidth = 7; ctx.strokeRect(11, 11, a - 22, h - 22);
    ctx.textAlign = "center"; ctx.fillStyle = "#ff5442"; ctx.shadowColor = "#ff1600"; ctx.shadowBlur = 22;
    ctx.font = "900 " + h * 0.46 + "px Georgia"; ctx.fillText(text, a / 2, h * 0.55, a * 0.92);
    ctx.fillStyle = "#ffe0ac"; ctx.font = "bold " + h * 0.18 + "px sans-serif"; ctx.fillText(sub, a / 2, h * 0.83, a * 0.9);
    ctx.restore();
  }
}

function shell(k: Kit, i: number) {
  const y = levels[i]!, roof = i === 3, height = (levels[i + 1] ?? 18.3) - y;
  const incoming = flights[i - 1], outgoing = flights[i], solid = k.floors[1].solid;
  const holes = incoming ? [{ x: incoming.x, b: [12, 20] as Span }] : [];
  for (const r of cutRect({ x: [0, width], b: [0, depth] }, holes)) {
    const [l, rgt] = r.x, [a, b] = r.b;
    k.at(1, (l+rgt)/2, (a+b)/2, "front", 0, solid).box(0, -0.22, 0, rgt-l, 0.2, b-a, T.walnut);
    k.laid(r, y, roof ? "barn" : "wood", 3.4, roof ? R.floors.barnBoardFloor : R.floors.woodFloor, solid);
  }
  const guard = (x: number, b: number, dx: number, db: number) =>
    rail(k, 1, t => ({ x: x+t*dx, b: b+t*db, y }), Math.hypot(dx,db), 1);
  if (incoming) {
    for (const x of incoming.x) guard(x, 12, 0, 8);
    guard(incoming.x[0], incoming.foot, 2.05, 0);
  }
  if (outgoing) {
    stair(k, outgoing);
    const end = k.at(1, outgoing.x[0]+1.025, outgoing.head, "front");
    k.block(end, [-1.02,1.02], [-0.04,0.04], 0, height-0.04);
    const sign = k.at(1, outgoing.x[0]+1.025, outgoing.foot, outgoing.foot < outgoing.head ? "front" : "back");
    framed(k, sign, i === 2 ? "track3" : "steps", 0, 3.01, 1.95, 0.75, true);
    for (const x of [-0.87,0.87]) sign.box(x,3.76,0,0.02,height-3.76,0.02,T.iron);
  }
  // The final landing is a transition to the outdoor deck. Only the loft ceiling and stair guards remain here.
  if (roof) {
    for (const x of top.x) guard(x, top.head, 0, 2.5);
    guard(top.x[0], top.head + 2.5, top.x[1] - top.x[0], 0);
    return;
  }
  for (const [x, b, face, len] of [[0.12,depth/2,"right",depth],[width-0.12,depth/2,"left",depth],[mid,depth-0.12,"front",width]] as const) {
    const wall = k.at(1,x,b,face,0,solid);
    wall.box(0,0,0,len,height,0.22,T.walnut);
    k.tiled(wall, "brick", [-len/2,len/2], [0,height], 0.12, 3.4, WHITE, solid);
    wall.box(0,0,0.13,len,0.74,0.06,T.walnut);
    wall.box(0,0.74,0.14,len,0.06,0.1,T.brass);
  }
  {
    const front = k.at(1,mid,0.16,"back",0,solid);
    front.box(0,3.25,0,width,height-3.25,0.24,T.walnut);
    for (const x of [-7.9,-5.25,-2.6,-1.2,1.2,2.6,5.25,7.9]) front.box(x,0,0,0.13,3.25,0.23,T.ink);
    for (const x of [-4.6,4.6]) front.box(x,0,0,6.8,0.58,0.21,T.walnut);
    k.block(front,[-mid,mid],[-0.04,0.04],0,3.25);
    k.into(k.clear,front).box(0,0,0,width,3.25,0.03,T.ice);
    if (!i) {
      front.box(0,0,0.05,0.07,2.8,0.14,T.ink);
      for (const s of [-1,1]) front.box(0.18*s,1,0.18,0.035,0.53,0.035,T.brass);
      framed(k,front,"exit",0,2.85,0.76,0.36,true);
    }
  }
  for (const b of [2,6,10,14,18,22,26,30]) {
    const beam = k.at(1,mid,b,"front");
    if (b<12 || b>20) beam.box(0,height-0.46,0,width,0.22,0.23,T.walnut);
    if (b<24) stringLights(k,1,[0.3,b,height-0.5],[b>11 && b<21 ? 11 : width-0.3,b,height-0.5],0.42,[T.bulb,T.hot,T.bulb]);
  }
  for (const [x,b] of [[7,6],[6,15],[9,25],[14,20]] as const)
    k.light(1,x,b,3.4,b === 25 ? [1,0.27,0.17] : [1,0.69,0.43],13,1.3);
}

// Tractor display with yellow hubs, tall exhaust stack and two bottle shelves.
function tractor(k: Kit) {
  const s = k.at(1,7.15,10,"front"), green = [0.13,0.48,0.13] as const, yellow = [1,0.72,0.04] as const;
  s.box(0,0,0,5.7,1.05,3.2,T.walnut);
  s.box(0,1.05,0,5.94,0.12,3.42,T.oak);
  k.block(s,[-2.97,2.97],[-1.71,1.71],0,3.3);
  for (const sign of [-1,1]) {
    for (const x of [-2.3,-1.15,0,1.15,2.3]) {
      stool(s,x,sign*2.08,0.76,T.red);
      k.seat(1,s,x,sign*2.08,0.76,"chair",sign>0 ? Math.PI : 0);
    }
    for (const [x,r] of [[-1.24,0.88],[1.53,0.54]] as const) {
      const wheel = s.part([x,1.17+r,sign*0.78],sign>0 ? 0 : Math.PI);
      for (const [z,a,c] of [[-0.21,r,T.ink],[0.22,r*0.65,yellow],[0.25,r*0.29,green]] as const) {
        const ring = (d:number) => range(20).map(i => [a*Math.cos(i*Math.PI/10),a*Math.sin(i*Math.PI/10),d] as [number,number,number]);
        wheel.prism(ring(z),ring(z+(z<0?0.43:0.04)),c);
      }
      for (const i of range(20)) {
        const angle = i*Math.PI/10;
        const lug = wheel.part([Math.cos(angle)*r,Math.sin(angle)*r,0],i%2 ? 0.32 : -0.32);
        lug.box(0,-0.04,0,0.095,0.08,0.43,T.iron);
        if (i%2 === 0) wheel.box(0.43*r*Math.cos(angle),0.43*r*Math.sin(angle)-0.025,0.275,0.046,0.05,0.03,T.steel);
      }
    }
    for (const j of range(21)) bottle(s,-2.35+j*0.235,1.17,sign*1.25,j);
  }
  s.box(0,1.93,0,3.96,0.4,1.02,green);
  s.box(0.85,2.33,0,2.46,0.64,1.13,green);
  s.box(0.85,2.72,0,2.48,0.07,1.15,yellow);
  for (const side of [-1,1]) {
    for (const j of range(10)) s.box(1.24+j*0.078,2.39,side*0.572,0.039,0.27,0.025,T.ink);
    for (const j of range(3)) s.box(0.58+j*0.15,2.77,side*0.576,0.12,0.1,0.025,T.cream);
    s.box(-1.24,2.99,side*0.78,1.37,0.08,0.56,green);
    s.box(2.08,2.68,side*0.41,0.08,0.18,0.2,T.cream);
    for (const j of range(4)) s.box(0.3,0.18+j*0.2,side*1.605,5.66,0.028,0.04,T.oak);
    s.box(0,0.97,side*1.61,5.7,0.04,0.05,T.brass);
  }
  s.limb([[-0.3,2.35,0,0.045],[-0.64,2.96,0,0.04]],8,T.steel);
  s.lathe(-0.64,2.96,0,[[0.29,0],[0.29,0.04],[0.25,0.04],[0.25,0],[0.29,0]],14,T.ink);
  s.box(-0.64,2.96,0,0.55,0.03,0.04,T.steel);
  s.box(-1.2,2.48,0,0.72,0.15,0.8,T.ink);
  s.box(-1.52,2.58,0,0.13,0.56,0.8,T.ink);
  s.lathe(0.52,2.97,0,[[0.08,0],[0.08,0.9],[0,0.91]],10,T.iron);
  for (const side of [-1,1]) {
    const sign = s.part([0,0,side*0.69],side>0 ? 0 : Math.PI);
    framed(k,sign,"track2",0,3.33,3.65,0.93,true);
    for (const x of [-1.6,1.6]) sign.box(x,4.26,0,0.02,0.32,0.02,T.brass);
  }
}

function furnish(k: Kit, i: number) {
  const dining = i === 1, loft = i === 2;
  if (dining) tractor(k);
  if (!i) {
    buildStage(k,{ floor:1, x:[4,12], b:[27.5,31.6], h:0.58, face:"front", ceiling:4.1,
      glow:T.hot, drum:T.red, front:"planks", lamps:[T.hot,T.amber,T.ice,T.hot] });
    framed(k,k.at(1,8,31.66,"front"),"central",0,2,4.7,1.82,true);
    for (const x of [3,13]) highTable(k,1,x,24,1,3,T.red);
  } else {
    for (const x of [2.5,6.1,9.8,13.45]) for (const b of [23,26]) fourTop(k,1,x,b,Math.round(x+b));
    if (dining) {
      kitchen(k,1,{x:[0.4,15.7],b:[28,31.7]});
      const counter = k.at(1,8,28.6,"front");
      counter.box(0,0,0,12,1,0.7,T.walnut);
      k.block(counter,[-6,6],[-0.35,0.35],0,1);
      framed(k,counter,"ticket",0,2.5,4,1.3,true);
    } else {
      for (const x of [4,12]) poolTable(k,1,x,29.2,"front");
      jukebox(k,1,8,31.6,"front");
    }
  }
  buildBar(k,{ floor:1,x:0.26,b:16,face:"right",length:9.7,front:"planks",sign:dining?"track2":"track1",
    signSize:[3.1,1],signUp:2.99,neons:["cold","howdy","banjo","open"],tone:T.oxblood,glow:T.hot,top:T.oak,seat:T.red },4.2);
  for (const b of [15,18.5]) {
    highTable(k,1,6.1,b,i,3,T.red);
    wagonWheel(k,1,6.1,b,3.05,4.2,0.73);
  }
  {
    for (const b of [2.5,6,9.5]) {
      for (const side of [-1,1]) {
        const s = k.at(1,side<0?0.35:15.75,b,side<0?"right":"left");
        bench(k,1,s,2.6,T.red);
        framed(k,s,b===6?"moon":"quilt",0,1.44,1.84,1.41);
        s.box(0,0.75,1.25,1.73,0.09,0.74,T.oak);
        s.box(0,0,1.25,0.16,0.75,0.16,T.iron);
        k.block(s,[-0.86,0.86],[0.88,1.62],0,0.84);
        shadeLamp(k,s,0,2.2,1.25,4.24,T.red);
      }
      if (!dining || b<6) for (const x of [4.5,11.6]) highTable(k,1,x,b,i,3,T.leather);
    }
    if (loft) jukebox(k,1,8,0.55,"back");
  }
}

export function buildAldean(): PlanInteriorBuild {
  const kits = levels.map((y,i) => {
    const k = new Kit(aldeanPoint,local,{1:y,2:y,3:y},A.elevation);
    shell(k,i);
    if (i < flights.length) furnish(k,i);
    return k;
  });
  const ground = kits[0]!;
  buildStreetView(ground);
  for (const k of kits.slice(1)) {
    appendMesh(ground.walk,k.walk);
    appendMesh(ground.bright,k.bright);
    appendMesh(ground.clear,k.clear);
  }
  const [x,z] = aldeanPoint(door.x,0.3), [sx,sz] = aldeanPoint(door.x,1.3);
  return { ...ground.floors[1], walk:ground.walk, clear:ground.clear, backdrop:ground.street,
    storeys:kits.slice(1).map((k,i)=>({ ...k.floors[1], id:String(i+2), y:levels[i+1]! })),
    decals:{ mesh:ground.bright, size:SHEET, paint, surfaceFinish:"all" },
    exits:[
      { building:A.buildingId, name:"Step out to Broadway", x,y:A.elevation,z,nx:sx-x,nz:sz-z,width:door.w,height:door.h },
      { building:A.buildingId, name:"Step onto the rooftop", x:ax, y:A.elevation+top.to, z:az, nx:ax-bx, nz:az-bz, width:2, height:2.5 },
    ],
    outsideFor: (exit, doors) => doors.find(d => (d.name === ALDEAN_STAIRS) === (exit.y > A.elevation)),
    spawn:entry => entry.name === ALDEAN_STAIRS
      ? { x:bx, y:A.elevation + top.to - (top.to-top.from)/(top.head-top.foot) + 0.1, z:bz, yaw:down }
      : ({ x:sx,y:A.elevation,z:sz,yaw:Math.atan2(sx-x,sz-z) }) };
}
