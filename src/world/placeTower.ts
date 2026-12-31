import { emptyMesh } from "./buildingGeometry";
import { mixRgb, type Rgb, type Sculpt } from "./sculptKit";

// Broadway is +z. The residential slab sits against the lane, above the eighth-floor terrace.
export function placeTower(s: Sculpt): void {
  const dark: Rgb = [.105,.15,.2], steel: Rgb = [.43,.51,.55], stone: Rgb = [.84,.81,.72];
  const pale: Rgb = [.92,.9,.84], leaf: Rgb = [.29,.44,.16], oak: Rgb = [.48,.31,.18];
  const base = 26.8, pitch = (110-base)/26;
  const lamps = s.mesh.lamps ??= emptyMesh();
  function wall(f: Sculpt, width: number, bays: number, east = false) {
    const lit = f.part([0,0,0],0,1,lamps);
    const dx = width/bays;
    for (let i=0; i<26; i++) {
      const y = base+i*pitch;
      const glass = mixRgb([.18,.26,.32],[.32,.57,.78],i/25);
      for (let j=0; j<bays; j++) {
        const x = -width/2+j*dx;
        const k = (j*17+i*37+i*j*11)%53;
        const panel = east && (j===6 || j===7);
        const color = panel ? dark : mixRgb(glass,[.81,.85,.87],k/260);
        f.face([[x,y,.09],[x+dx,y,.09],[x+dx,y+pitch,.09],[x,y+pitch,.09]], [0,y,0], color);
        if (!panel && k<5) lit.face([[x+.14,y+.5,.15],[x+dx-.14,y+.5,.15],[x+dx-.14,y+2.7,.15],[x+.14,y+2.7,.15]], [0,y,0], [.66,.53,.34]);
      }
      f.box(0,y,.13,width,.21,.15,i%2 ? steel : dark);
      if (east && i%3===1) {
        f.box(0,y,.92,7.9,.3,1.84,steel);
        f.box(0,y+.3,1.8,7.9,1,.1,dark);
      }
    }
    for (let j=0; j<=bays*2; j++) {
      f.box(-width/2+j*dx/2,base,.16,j===bays ? .32 : j%2 ? .055 : .105,83.2,.09,j%2 ? steel : dark);
    }
    f.box(0,109.85,.11,width,.25,.24,dark);
  }
  wall(s.part([-31.5,0,-30]),25,8);
  wall(s.part([-31.5,0,-84],Math.PI),25,8);
  wall(s.part([-19,0,-57],Math.PI/2),54,14);
  wall(s.part([-44,0,-57],-Math.PI/2),54,14,true);
  for (const side of [-1,1]) for (let i=1;i<26;i++) {
    const x = -31.5+side*13.34, y = base+i*pitch;
    s.box(x,y,-32.3,1.76,.2,4.5,dark);
    s.box(x+side*.8,y+.2,-32.3,.07,.95,4.5,steel);
    for(const z of [-30.1,-34.5]) s.box(x,y+.2,z,1.72,.95,.055,steel);
  }

  // Industrial sash on the blank Sixth Avenue return of the podium.
  for (const z of [-14,-41,-69]) {
    s.box(.06,9.7,z,.16,15.9,25,dark);
    for (let j=0;j<16;j++) s.box(.18,9.7,z-12+j*1.6,.09,15.9,.07,steel);
    for (let j=0;j<10;j++) s.box(.19,9.7+j*1.6,z,.1,j%2 ? .06 : .19,25,steel);
  }
  // Limestone frontage, tall restaurant windows and sidewalk planters.
  for(const x of [-21.2,-38.4]) {
    s.box(x,-1.5,.42,9.95,5.75,.14,dark);
    s.box(x,-1.5,.54,10,1.4,.12,stone);
    for(let i=-3;i<=3;i++) s.box(x+1.26*i,-.08,.54,1.18,4.26,.06,[.26,.32,.35]);
    s.box(x,3.36,.6,8.9,.07,.08,dark);
    for(const dx of [-3.7,3.7]) {
      s.box(x+dx,-1.62,1.1,1.18,2.24,.85,oak);
      s.ball(x+dx,.8,1.1,.65,.44,.45,leaf,7);
    }
  }
  for (const x of [-15.1,-25.9,-32.9,-44.4]) s.box(x,-1.65,.48,.58,10.85,.52,stone);
  for (const x of [-30.12,-28.68]) {
    s.box(x,-.86,.24,1.39,3.55,.16,dark);
    s.box(x,-.52,.334,1.21,3.06,.09,[.25,.31,.34]);
    s.box(x+(x < -29.4 ? .51 : -.51),.24,.405,.065,1.06,.1,stone);
  }
  s.box(-29.4,2.72,1.1,5.86,.25,1.7,oak);
  // Pool, paired loungers, two planted islands and the shaded club terrace.
  const deck = s.part([0,26.92,0]);
  deck.box(-25,0,-7,25,.15,7.4,pale);
  deck.box(-25,.15,-7,24.3,.045,6.8,[.1,.65,.78]);
  for(const x of [-17,-21,-29,-33]) for (const d of [-.66,.66]) {
    deck.box(x+d,0,-13,1,.33,2.8,dark);
    deck.box(x+d,.33,-13,1,.14,2.74,pale);
    deck.box(x+d,.47,-14,1,.36,.72,pale);
  }
  for(const x of [-11,-25,-39]) {
    deck.box(x,0,-17,3.6,.62,7,stone);
    deck.box(x,.62,-17,3.5,.52,6.9,leaf);
    for(const z of [-15,-19]) {
      deck.box(x,1,z,.22,2.25,.22,oak);
      deck.ball(x,3.7,z,1.72,1.54,1.62,leaf,8);
    }
  }
  for (const z of [-6,-11,-16,-21]) {
    deck.box(-5,0,z,5.4,.45,3.8,oak);
    deck.box(-5,.45,z,5.2,.18,3.7,pale);
    deck.box(-7.35,.63,z,.46,.52,3.72,stone);
    for (const x of [-2.45,-7.55]) for(const dz of [-1.82,1.82]) deck.box(x,.45,z+dz,.12,2.3,.12,dark);
    deck.box(-5,2.75,z,5.4,.21,3.9,dark);
  }
  for (let i=0;i<9;i++) deck.box(-3-i*5,0,-24,.22,3.48,.22,dark);
  deck.box(-23,3.42,-26.6,41,.26,5.8,steel);
  for(let i=0;i<53;i++) deck.box(-3-i*.77,3.42,-22.65,.13,.21,2.2,dark);
}
