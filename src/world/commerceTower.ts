import { emptyMesh } from "./buildingGeometry";
import { type Rgb, type Sculpt } from "./sculptKit";

// 333 Commerce. The long faces look southwest and northeast, across the grid.
// Keep the silhouette, window piers and spires in the street-distance mesh.
const pearl: Rgb = [.81,.78,.72], silver: Rgb = [.68,.71,.73], glass: Rgb = [.07,.15,.23];
const blue: Rgb = [.12,.32,.52], granite: Rgb = [.52,.29,.23], bronze: Rgb = [.22,.19,.18];

function lighting(s: Sculpt): Sculpt {
  return s.part([0,0,0],0,1,s.mesh.lamps ??= emptyMesh());
}

function crown(s: Sculpt): void {
  const lamps = lighting(s);
  // The reflective apron widens as it tilts back into the limestone header.
  s.face([[-10,117,18],[10,117,18],[22,138,3],[-22,138,3]], [0,117,0], blue);
  for (const sign of [-1,1]) {
    s.face([[sign*10,117,18],[sign*22,138,3],[sign*22,117,3]], [0,117,0], glass);
    lamps.box(sign*23,122,3.03,.52,26,.12,[.84,.85,1]);
  }
  for (let i=1; i<7; i++) {
    const t=i/7;
    s.box(0,117+21*t,18.04-15*t,20+24*t,.14,.18,glass);
  }

  // Shallow arch and the striped blue globe above the sign.
  const arch = Array.from({length:21}, (_,i): [number,number,number] =>
    [13*Math.cos(i*Math.PI/20),138+4.8*Math.sin(i*Math.PI/20),2.97]);
  s.face(arch,[0,138,0],bronze);
  s.ball(0,144,3.12,3.05,3.05,.48,[.08,.57,.92],20);
  for (let j=-2; j<=2; j++) s.box(0,143.85+j,3.61,2*Math.sqrt(8-j*j),.34,.12,[.99,.99,1]);
  lamps.ball(0,144,3.17,3.07,3.07,.49,[.26,.67,1],16);
  for (let j=-2; j<=2; j++) lamps.box(0,143.85+j,3.7,2*Math.sqrt(8-j*j),.34,.12,[1,1,1]);
  const letters = ["010101111101101","111010010010010","010101010101011","111010010010010"];
  letters.forEach((bits,i) => {
    for (let j=0;j<bits.length;j++) if (bits[j]==="1") {
      const x=(1.5-i)*2+(1-j%3)*.52, y=140.44-Math.floor(j/3)*.51;
      s.box(x,y,3.06,.52,.51,.12,pearl);
      lamps.box(x,y,3.14,.52,.51,.06,[1,1,1]);
    }
  });
}

export function commerceTower(site: Sculpt): void {
  const tower = site.part([-31,0,-49],Math.PI/4);
  tower.box(0,16.9,0,49,100.1,34,glass);
  tower.box(0,117,0,44,21,6,glass);
  tower.box(0,138,0,46,8,5.8,pearl);
  tower.box(0,146,0,43,4,4,silver);
  for (const turn of [0,Math.PI]) {
    const s = tower.part([0,0,0],turn);
    for (const side of [-1,1]) {
      const x=side*17.5;
      s.box(x,17,17,14,100,1.7,glass);
      for (let i=-2;i<=2;i++) s.box(x+3.42*i,17,18,1.05,100,1,pearl);
      for (let i=0;i<5;i++) s.box(side*(2+2*i),17,17.2,.29,100,.5,silver);
      s.box(side*22,117,13,6,9,9,glass);
      for (const dx of [-2.8,0,2.8]) s.box(side*22+dx,117,17.6,.65,9,.7,pearl);
      s.box(side*22,126,13,6.6,.85,9.7,pearl);
    }
    const flank=tower.part([0,0,0],turn+Math.PI/2);
    for (let i=-5;i<=5;i++) flank.box(i*3.4,17,24.6,1.08,100,1.1,pearl);
    for (let i=0;i<=25;i++) {
      const y=17+i*4, band=i%5===0;
      flank.box(0,y,24.65,35,band?1:.38,.64,band?pearl:bronze);
      for (const side of [-1,1]) s.box(side*17.5,y,17.96,14,band?1:.4,.48,band?pearl:bronze);
      s.box(0,y,17.12,21,.25,.24,blue);
    }
    const lights=lighting(s), edge=lighting(flank);
    for (let row=0;row<25;row++) {
      const y=18.2+4*row;
      for (let col=0;col<10;col++) {
        if ((row*13+col*7+row*col)%17<5) edge.box((col-4.5)*3.4,y,24.57,2.18,2.46,.04,[.86,.75,.53]);
        if ((row*7+col*13+row*col)%19<5) lights.box((col-4.5)*2,y,17.08,1.58,2.44,.04,[.86,.79,.67]);
      }
      for (const side of [-1,1]) for (let i=0;i<4;i++) {
        if ((row*7+i*3+side*row)%13<4) lights.box(side*(12.37+i*3.42),y,17.89,2.26,2.45,.04,[1,.84,.56]);
      }
    }
    crown(s);
  }
  for (const x of [-23,23]) {
    tower.box(x,117,0,4,31,6,pearl);
    lighting(tower).lathe(x,147,0,[[2.06,1],[2.06,7],[1.58,7],[1.58,14],[1.02,14],[1.02,28],[.56,28],[.25,41.1]],12,[.77,.81,1]);
    tower.lathe(x,147,0,[[2,0],[2,7],[1.5,7],[1.5,14],[.93,14],[.93,28],[.47,28],[.18,41.1],[0,41.1]],12,silver);
    for (const h of [154,161,175]) tower.box(x,h,0,h===175?1.8:3,.55,h===175?1.8:3,pearl);
  }
  courtyard(site.part([-20,9,-75],3*Math.PI/4));
  // Commerce Street auxiliary wing and glazed winter garden.
  site.box(-82,17,-63,47,6,55,granite);
  for (let i=0;i<11;i++) site.box(-62-i*4,18,-90.6,2.55,3.8,.26,glass);
  site.taper(-54,17,-40,[30,27],[30,2],7,blue,Math.PI/4);
  for (let i=0;i<10;i++) site.taper(-54+(i-4.5)*2.16,17,-40-(i-4.5)*2.16,[.24,27.2],[.24,2.2],7.1,silver,Math.PI/4);
  for (const face of [site.part([-54,0,-95],Math.PI), site.part([0,0,-47.5],Math.PI/2), site.part([-108,0,-47.5],-Math.PI/2)]) {
    // Clip the two returns at the diagonal court.
    const rear = face.yaw === site.yaw + Math.PI;
    const west = face.yaw === site.yaw + Math.PI/2;
    const first = rear ? -2 : -10, last = west ? 1 : 10;
    for (let i=first;i<=last;i++) {
      face.box(i*4.4,2,.1,3.46,11,.38,granite);
      face.box(i*4.4,4,.35,2.54,8,.16,glass);
      face.box(i*4.4,8,.46,2.6,.3,.19,silver);
    }
    face.box((first+last)*2.2,13,.3,(last-first+1)*4.4,.6,.9,granite);
  }
}

// The Commerce corner sits nine metres above the alley on the graded block.
// Paths run between the beds and meet the winter garden on the diagonal.
function courtyard(s: Sculpt): void {
  const paving: Rgb = [.81,.74,.63], leaves: Rgb = [.22,.42,.16];
  s.plinth([[-28,0],[28,0],[0,28]],-1.6,1.65,paving);
  s.box(0,0,.3,24,7.95,.7,glass);
  for(let i=-6;i<=6;i++) s.box(2*i,0,.72,.14,8,.16,silver);
  for(const y of [3.2,5.6,7.88]) s.box(0,y,.72,24,.15,.16,silver);
  s.box(0,3.65,1.64,9,.48,3.4,bronze);
  s.box(0,4.12,1.56,9,.1,3.24,pearl);
  for(const x of [-3.7,3.7]) s.box(x,0,2.9,.4,3.65,.4,pearl);
  for(const x of [-1.6,1.6]) {
    s.box(x,.08,.94,2.95,3,.2,blue);
    for (const dx of [-.16,.16]) s.box(x+dx,.86,1.1,.06,1.15,.09,silver);
  }
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const x=side*(14+3.8*i);
      s.box(x,1,.17,2.45,5.7,.44,glass);
      s.box(x,3.8,.46,2.45,.15,.18,pearl);
    }
    for (const z of [7,15]) {
      s.box(side*5.7,0,z,7.5,.22,5.7,pearl);
      s.box(side*5.7,.22,z,7.1,.12,5.3,leaves);
    }
    for(const [offset,z] of [[15,6],[10,12],[4,20]] as const) {
      const x=side*offset;
      s.box(x,0,z,3,.54,3,granite);
      s.box(x,.54,z,2.76,.32,2.76,leaves);
      s.box(x,.86,z,.3,3.1,.3,bronze);
      s.ball(x,4.4,z,2.05,2.6,2.05,leaves,8);
      s.ball(x+.84,4,z,1.5,1.8,1.6,[.36,.53,.17],8);
    }
    for(const z of [6,14]) {
      s.box(side*1.72,.46,z,.62,.13,3.12,bronze);
      for(const dz of [-1,1]) s.box(side*1.72,.05,z+dz,.49,.41,.19,silver);
    }
  }
}
