import { drop } from "../../shared/broadway/slope";
import { emptyMesh, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { type Rgb, type Sculpt } from "./sculptKit";

// The museum return covers the first 4.7 m of the Broadway frontage.
// Local -x runs toward Fifth Avenue, -z into the store, y above the sill.
export function appleNashville(s: Sculpt): void {
  const glass = s.mesh.glass ??= emptyMesh();
  const light = s.part([0,0,0],0,1,s.mesh.lamps ??= emptyMesh());
  const wall: Rgb = [.92,.91,.87], oak: Rgb = [.82,.61,.39], metal: Rgb = [.57,.58,.57];
  const ink: Rgb = [.085,.09,.11], white: Rgb = [1,.99,.94];
  const pane = (points: V[], normal: V) => {
    const n = s.point(normal);
    face(glass, points.map(p => s.point(p)), [n[0]-s.at[0], n[1]-s.at[1], n[2]-s.at[2]],
      [.64,.79,.87,.18], () => [-.52,0]);
  };

  // One level floor behind a plinth that meets the falling sidewalk.
  s.box(-14.1,-1,-9.5,18.8,1,19,wall);
  light.box(-14.1,0,-9.5,18.7,.02,18.9,[.58,.55,.49]);
  s.box(-4.73,0,-9.5,.27,8.6,19,wall);
  s.box(-14.1,0,-18.91,18.8,8.6,.18,wall);
  s.box(-12.9,8.6,-8.42,25.9,.26,23.9,metal);
  s.box(-12.9,8.86,-9,21.2,.2,17,[.32,.44,.21]);
  for (let i=0;i<43;i++) {
    const x=-.3-i*.6;
    s.box(x,8.49,-8.4,.596,.11,23.72,i%3===0 ? [.75,.55,.36] : oak);
  }
  for (let i=0;i<6;i++) {
    const x=-6.35-i*3.1;
    s.box(x,8.44,-8,.095,.06,22.4,metal);
    for(let j=0;j<10;j++) light.box(x,8.405,2-j*2.12,.115,.043,.17,white);
  }
  pane([[-4.8,0,0],[-23.5,0,0],[-23.5,8.49,0],[-4.8,8.49,0]], [0,0,1]);
  pane([[-23.5,0,0],[-23.5,0,-18.85],[-23.5,8.49,-18.85],[-23.5,8.49,0]], [-1,0,0]);
  for(let i=0;i<=6;i++) {
    s.box(-4.8-i*18.7/6,0,0,.046,8.49,.105,metal);
    s.box(-23.5,0,-i*18.85/6,.105,8.49,.046,metal);
  }
  for(const side of [-1,1]) {
    s.box(-14.1+side*1.56,0,.04,.105,3.28,.19,metal);
    s.box(-14.1+side*.135,.76,.14,.051,1.03,.09,metal);
  }
  s.box(-14.1,3.23,.04,3.2,.095,.19,metal);
  s.box(-14.1,0,.04,.026,3.23,.095,metal);

  // The museum lobby sits forward of the glass beside the street trees.
  s.box(-1.95,-.35,1.45,3.7,3.29,.08,ink);
  for (const dx of [-1.26,-.42,.42,1.26]) {
    s.box(-1.95+dx,-.25,1.51,.77,3,.04,[.24,.28,.31]);
    if (Math.abs(dx)<1) s.box(-1.95+dx*.35,.95,1.55,.036,.62,.06,metal);
  }
  for (const x of [5.4,7,10.2,11.8,16.4,18,21.2,22.8]) {
    s.lathe(-x,drop("way/959201343",x),3.85,[[.085,-.5],[.085,.85],[.072,.89],[0,.89]],8,metal);
  }
  const bark: Rgb = [.29,.22,.16];
  for (const x of [8.6,19.6]) {
    const y = drop("way/959201343",x);
    s.lathe(-x,y,3.85,[[.095,-.5],[.067,2.45],[.02,4.9]],7,bark);
    for(let i=0;i<7;i++) {
      const dx=Math.sin(i*2.4), dz=Math.cos(i*2.4), base=y+2.1+i*.28;
      s.limb([[-x,base,3.85,.04],[-x+dx*.7,base+.85,3.85+dz*.48,.025],[-x+dx,base+1.44,3.85+dz*.63,.008]],5,bark);
      s.ball(-x+dx*.73,base+1.31,3.85+dz*.55,.62,.86,.58,i%2 ? [.24,.38,.17] : [.32,.46,.2],6);
    }
  }

  // Backlit Avenue displays, central video wall and oak demonstration tables.
  s.box(-14.1,2.12,-18.7,6.2,3.57,.24,ink);
  light.box(-14.1,2.22,-18.54,6,3.37,.09,white);
  const colors: Rgb[] = [[.16,.36,.77],[.95,.5,.13],[.71,.2,.41],[.23,.63,.48]];
  for(let i=0;i<4;i++) {
    s.ball(-14.96+i*.55,3.9+Math.sin(i*1.5)*.42,-18.42,.58,.85,.045,colors[i]!,10);
    const z=-3.45-i*3.94;
    s.box(-5.06,1.14,z,.42,2.45,3.75,oak);
    light.box(-5.3,1.25,z,.1,2.22,3.47,white);
    for(let j=0;j<5;j++) s.box(-5.4,1.56,z-1.24+.62*j,.09,1.36,.46,colors[(i+j)%4]!);
  }
  for(const x of [-10.55,-17.65]) for(const z of [-4,-8.45,-12.9]) {
    s.box(x,.85,z,3.96,.13,1.48,oak);
    for(const dx of [-1.8,1.8]) s.box(x+dx,0,z,.13,.85,1.38,oak);
    for(const dx of [-1.32,-.44,.44,1.32]) {
      s.box(x+dx,.99,z,.46,.034,.32,metal);
      s.box(x+dx,1,z-.14,.46,.29,.032,ink);
      s.box(x+dx,1.02,z-.12,.42,.25,.021,colors[Math.round((dx+1.32)/.88)]!);
    }
  }
  for (const x of [-7.32,-20.94]) for (const z of [-5.8,-11.4,-16]) {
    s.lathe(x,0,z,[[.86,0],[.93,.56],[0,.56]],12,oak);
    s.box(x,.5,z,.16,2.84,.16,[.31,.23,.14]);
    for(let i=0;i<5;i++) s.ball(x+.57*Math.sin(i*2.4),3.4+i*.21,z+.58*Math.cos(i*2.4),.96,1.13,.92,
      i%2 ? [.22,.41,.16] : [.29,.48,.19],7);
  }
}
