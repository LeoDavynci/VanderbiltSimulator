import { ARCADE, OFFICE } from "../../shared/broadway/fifthBack";
import { detailOf, emptyMesh } from "./buildingGeometry";
import { mixRgb, type Rgb, type Sculpt } from "./sculptKit";

// Local -x runs toward Fifth, -z toward Commerce Street.
export function office501(s: Sculpt): void {
  const { tower, top, front } = OFFICE;
  const west = ARCADE.u[1] - tower.u[0], east = ARCADE.u[1] - tower.u[1];
  const south = tower.w[0] - front, north = tower.w[1] - front;
  const dark: Rgb = [.075,.13,.17], silver: Rgb = [.63,.68,.68], pale: Rgb = [.86,.84,.78];
  const lamps = s.mesh.lamps ??= emptyMesh();

  // The street faces continue down past the garden to the lobby canopy.
  function curtain(frame: Sculpt, width: number, street: boolean, fins: boolean) {
    const f = frame.part([0,0,0],0,1,detailOf(s.mesh));
    const lit = f.part([0,0,0],0,1,lamps);
    const count = 24, dx = width/count;
    const start = street ? 9.1 : top;
    for (let i=street ? -7 : 0;i<14;i++) {
      const pitch = i<0 ? (top-start)/7 : (tower.top-top)/14;
      const y = top+i*pitch;
      const sky = mixRgb([.105,.215,.26],[.24,.56,.78],(i+7)/21);
      for (let j=0;j<count;j++) {
        const x = j*dx-width/2, seed = (i*13+j*37+i*j*5+j*j*17+i*i*11+900)%71;
        const color = mixRgb(sky,[.72,.83,.88],seed/570 + .055*Math.sin(j*.55));
        f.face([[x,y,.16],[x+dx,y,.16],[x+dx,y+pitch,.16],[x,y+pitch,.16]],[0,y,0],color);
        if (i>=0 && seed<10) lit.face([[x+.13,y+.8,.19],[x+dx-.13,y+.8,.19],
          [x+dx-.13,y+2.9,.19],[x+.13,y+2.9,.19]],[0,y,0],[.65,.61,.46]);
      }
      f.box(0,y,.2,width,.095,.08,dark);
      f.box(0,y+pitch*.77,.19,width,.05,.05,dark);
    }
    for (let j=0;j<=count;j++) {
      f.box(j*dx-width/2,start,.21,.075,tower.top-start,fins ? .52 : .09,dark);
    }
    f.box(0,tower.top-.12,.15,width,.16,.31,silver);
  }
  curtain(s.part([(west+east)/2,0,south]),west-east,false,false);
  curtain(s.part([(west+east)/2,0,north],Math.PI),west-east,true,false);
  curtain(s.part([east,0,(north+south)/2],-Math.PI/2),south-north,true,false);
  curtain(s.part([west,0,(north+south)/2],Math.PI/2),south-north,false,true);

  // Folded vertical metal screens around the garage. The tones step diagonally.
  function screen(frame: Sculpt, width: number, bottom: number) {
    const f = frame.part([0,0,0],0,1,detailOf(s.mesh));
    const cols = Math.ceil(width/.76), step = width/cols;
    for (let j=0;j<cols;j++) {
      const x = -width/2+step*(j+.5);
      const split = bottom+3+(top-bottom-7)*Math.floor(j*6/cols)/6;
      f.box(x,bottom,.19,step+.005,split-bottom,.33,[.4,.36,.31]);
      f.box(x,split,.19,step+.005,top-split,.33,j%2 ? [.73,.71,.65] : [.68,.67,.63]);
      f.box(x, bottom,.4,.065,top-bottom,.19,silver);
    }
    f.box(0,top-.24,.31,width,.32,.75,pale);
  }
  screen(s.part([east/2,0,0]),-east,16.5);
  screen(s.part([0,0,north/2],Math.PI/2),-north,16.5);
  screen(s.part([west/2,0,north],Math.PI),-west,9.1);
  screen(s.part([east,0,south/2],-Math.PI/2),-south,16.5);

  const trim = s.part([0,0,0],0,1,detailOf(s.mesh));
  // The vertical blade on the west edge of the Commerce face.
  for (let i=0;i<15;i++) trim.box(west-.35-i*.68,9.2,north-.45,.13,78,.63,dark);
  for (let i=0;i<11;i++) {
    const z = north+2.4+i*4.45;
    trim.box(east-.18,5.95,z,.23,1.6,4.39,[.13,.26,.31]);
    trim.box(east-.31,5.95,z-2.18,.13,1.6,.09,silver);
  }
  for (const z of [-153,-145,-137,-132,-124,-116,-109]) {
    trim.box(east-.23,0,z-front,.42,7.56,.38,dark);
  }

  // Return the dark corner hood around the Level 11 outdoor lounge.
  const lounge = s.part([east,top, -118-front],-Math.PI/2);
  lounge.box(0,0,1.57,19.9,.33,3.18,dark);
  lounge.box(0,4.62,1.57,19.9,.36,3.18,dark);
  lounge.box(0,4.55,1.58,19.55,.07,2.94,[.69,.45,.24]);
  for (let i=0;i<9;i++) lounge.box(-9.58+i*.69,-19,2.98,.27,23.8,.34,dark);
  for (let i=0;i<12;i++) lounge.box(-9.6+i*1.75,.31,3.07,.065,1.05,.08,silver);
  lounge.box(0,1.35,3.07,19.8,.07,.1,silver);
  for (const x of [-2,3,8]) {
    lounge.box(x,.34,1.3,2.9,.55,1.1,pale);
    lounge.box(x,.89,.89,2.9,.48,.28,pale);
  }

  // Recessed glazed entry under the wraparound canopy on Commerce Street.
  const lobby = s.part([-39.3,0,north],Math.PI);
  const glow = lobby.part([0,0,0],0,1,lamps);
  lobby.box(14.3,7.55,1.12,49.5,1.55,2.28,dark);
  lobby.box(14.3,9.1,1.12,49.6,.21,2.34,silver);
  s.box(east-1.12,7.55,(north+south)/2,2.28,1.55,south-north,dark);
  // Leave the existing central door and its approach clear between two glazed runs.
  for (let i=-5;i<19;i++) {
    if (i===-1 || i===0) continue;
    const x = 2*i+1;
    lobby.box(x,3.35,.29,2,4.2,.16,dark);
    glow.box(x,3.92,.39,1.89,3.48,.035,i%3 ? [.52,.41,.25] : [.37,.37,.33]);
    lobby.box(x,6.55,.45,2,.07,.06,dark);
  }
  for (const x of [-9.6,-4,4,12,20,28,36]) {
    lobby.box(x,3.26,1.62,.53,4.31,.54,pale);
    lobby.box(x,3.39,1.62,.66,.85,.66,dark);
    glow.box(x,7.46,.87,3.6,.08,.13,[1,.84,.58]);
  }
  for (const x of [-8,7,16,25,34]) {
    const grade = 3.7 + (x+8)*.008;
    const tree = lobby.part([x,grade,4.25]);
    tree.box(0,-.17,0,1.6,.32,1.34,dark);
    tree.box(0,.15,0,1.51,.04,1.27,[.23,.22,.17]);
    tree.lathe(0,.19,0,[[.13,0],[.075,3.5]],7,[.27,.2,.13]);
    for (let i=0;i<5;i++) {
      const u = Math.sin(i*2.4)*.65, v = Math.cos(i*2.4)*.6;
      tree.limb([[0,1.8,0,.06],[u,3+i*.19,v,.03]],5,[.27,.2,.13]);
      tree.ball(u,3.34+i*.24,v,.96,1.34,.94,i%2 ? [.29,.44,.17] : [.21,.35,.13],7);
    }
  }
  for(const side of [-1,1]) {
    lobby.box(side*1.64,3.45,.25,.49,3.86,.45,dark);
    glow.box(side*1.66,3.72,.49,.31,3.05,.05,[1,.78,.46]);
  }
  lobby.box(0,6.92,.59,3.35,.17,1.22,silver);
}
