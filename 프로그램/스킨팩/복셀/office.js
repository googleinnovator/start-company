// 회사설정.js 에 외모를 적지 않은 직원은 이름에 따라 저절로 정해진다(열 때마다 같은 모습).
const autoLook=name=>{
 let h=7;for(const ch of String(name))h=(h*31+ch.codePointAt(0))>>>0;
 const at=list=>{const v=list[h%list.length];h=Math.floor(h/list.length)+h%7919;return v};
 const gender=at(['남','여']);
 return [gender,at(gender==='남'?['가르마','스포츠','파마','짧은']:['단발','올림','긴','묶은']),
  at(['#353145','#4b3026','#693e33','#2e2531','#914c37','#4a2b39','#684634','#542c40','#895133','#a46241']),
  at([null,null,'#326480','#a33855','#28716e','#7049a0'])]
};
// 볼 너비, 턱 너비, 턱끝 너비, 턱끝 높이. 눈과 안경은 같은 기준면에 둔다.
const faceProfiles={
 둥근형:[.76,.65,.46,1.105],
 달걀형:[.68,.55,.37,1.065],
 긴형:[.635,.54,.42,1.015],
 하트형:[.71,.49,.29,1.07],
 넓은형:[.755,.69,.56,1.055]
};
const faceTypes=Object.keys(faceProfiles);
function buildOffice(output){
 const obstacles=[],fixtures=[];
 let building=true,gesture=0,performer=null,ground=0;
 function emit(x,y,z,w,h,d,c,k=0,yaw=0,pitch=0,q=0){
  if(building&&y+h>.37&&y<1.95&&w<12&&d<12)obstacles.push([x,z,w,d]);
  output(x,y,z,w,h,d,c,k,yaw,pitch,q)
 }
 let placement=null;
 const walkers=[[],[]],stationary=[];
 let personId=0;
 const staff=[];
 // One employee gets a stretch slot every eight seconds, in shuffled seat order.
 const order=Array.from({length:total},(_,i)=>i);
 for(let j=order.length-1;j>0;j--){
  const i=Math.floor(Math.random()*(j+1));[order[j],order[i]]=[order[i],order[j]]
 }
 let yaw=0,pitch=0,pivot=.6;
 function pose(turn=0,bend=0,origin=.6){yaw=turn;pitch=bend;pivot=origin}
 function box(x,y,z,w,h,d,c,k=0,limbYaw,limbPitch){
  if(!placement)return emit(x,y,z,w,h,d,c,k);
  if(yaw||pitch){
   const dy=y+h/2-pivot,forward=dy*Math.sin(pitch)+z*Math.cos(pitch);
   y=pivot+dy*Math.cos(pitch)-z*Math.sin(pitch)-h/2;
   z=forward*Math.cos(yaw)-x*Math.sin(yaw);
   x=x*Math.cos(yaw)+forward*Math.sin(yaw)
  }
  y+=ground;
  const [ax,az,q]=placement,dx=[x,z,-x,-z][q],dz=[z,-x,-z,x][q];
  if(limbYaw!==undefined)return emit(ax+dx,y,az+dz,w,h,d,c,k,yaw+q*Math.PI/2+limbYaw,limbPitch,0);
  emit(ax+dx,y,az+dz,q%2?d:w,h,q%2?w:d,c,k,yaw,pitch,q)
 }
 // 관절 두 곳을 한 블록으로 잇고, 끝을 조금 겹쳐 굽힐 때 틈을 막는다.
 function limb(x,y,z,X,Y,Z,width,color){
  const dx=X-x;
  let dy=Y-y,dz=Z-z;
  if(pitch){
   const c=Math.cos(pitch),s=Math.sin(pitch);
   const up=dy*c-dz*s;dz=dy*s+dz*c;dy=up
  }
  const horizontal=dx*dx+dz*dz;
  const length=Math.sqrt(horizontal+dy*dy)+width*.45;
  box((x+X)/2,(y+Y-length)/2,(z+Z)/2,width,length,width,color,0,
   Math.atan2(dx,dz),Math.atan2(Math.sqrt(horizontal),dy))
 }
 const lounge=depth===6; // 건물을 앞으로 넓히기 전까지는 가운데 라운지를 둔다
 const ink='#28344b',paper='#fff1d7',wood='#d49b6f';
 function plant(x,z){
  fixtures.push({x,z,type:"물 주기"});
  box(x,.02,z,.56,.52,.56,'#e79267');box(x,.54,z,.65,.12,.65,paper);
  for(let i=-1;i<2;i++)box(x+i*.2,.66,z,.28,i?.54:.92,.38,i?'#50af83':'#8ad779')
 }
 // Each person has a stable rhythm, independent of frame rate and camera movement.
 function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t)
 }
 function human(x,z,shirt,hair,glasses,id,atDesk,step,breakTime,styleKey){
  const phase=id*2.39996;
  const breath=.041*Math.sin(clock*(1.46+.23*Math.sin(phase))+phase);
  const slot=Math.floor(clock/8),cycle=clock%8;
  const style=(slot+Math.floor(slot/total))%3;
  const strength=atDesk&&order[slot%total]===id?smooth(cycle/1.2)*smooth((5-cycle)/1.3):0;
  const stretch=style===2?strength:0,fold=style===0?strength:0;
  const twist=fold*.73*Math.sin((cycle-.38)*1.48);
  const rise=style===1?strength:0;
  const look=rise*smooth((cycle-.9)/1.05)*smooth((4.1-cycle)/.95);
  const work=(clock+phase*3)%(6.8+id%4);
  const typing=atDesk?(1-strength)*smooth(work/.42)*smooth((4.5-work)/.55):0;
  const blink=(clock+phase)%(3.4+id%5*.49)<.14;
  const stride=performer.stride||0,swing=step*Math.sin(stride);
  const conference=performer.meeting||performer.sit||breakTime!==null;
  const sitting=conference?1:atDesk?1-rise:0;
  const base=.12+.08*sitting+step*.042*Math.cos(2*stride);
  const drinkTime=breakTime??(performer.sit?performer.sit%6.5:(clock+(performer.chair||0)*5)%27);
  const drink=conference?smooth((drinkTime-1)/1.2)*smooth((4.6-drinkTime)/1.3):0;
  const reach=performer.sit?1:conference?smooth(drinkTime/.95)*smooth((5.6-drinkTime)/.95):0;
  const cupX=.34-.18*drink,cupZ=(performer.sit?.56:.8)-(performer.sit?.1:.34)*drink,cupY=.83+.31*drink;
  if(step)x+=.035*Math.sin(stride);
  z+=.46*rise;
  const lift=breath+.14*stretch+.39*rise;
  const lean=.065*typing-.105*stretch+.1*(rise-look);
  const sway=stretch*.055*Math.sin(cycle*2.1);
  for(const s of [-1,1]){
   if(step){
    const h=.14*Math.max(0,s*Math.cos(stride))**1.5;
    const foot=s*.215*swing,leg=x+s*.155;
    limb(leg,.21+h,z+foot,leg,base+.51,z,.245,ink);
    box(leg,.105+h,z+.05+foot,.255,.16,.35,'#202b3e');continue
   }
   const knee=.49*sitting,hip=base+.48+.39*rise;
   const kneeY=.57+.05*rise;
   const leg=x+s*.155;
   if(sitting===1){
    box(leg,.5,z+.19,.25,.17,.82,ink)
   }else if(rise){
    limb(leg,kneeY,z+knee,leg,hip,z,.24,ink)
   }
   box(leg,.19,z+knee,.245,kneeY-.12,.245,ink);
   box(leg,.105,z+knee+.065,.255,.16,.35,'#202b3e')
  }
  const handTone=performer.robot?'#94a3b8':'#ffd1aa';
  pose(twist+.085*swing,-.22*look+.62*(performer.bow||0),base+.48+.39*rise);
  box(x,base+.48+.39*rise,z+lean*.5,.64,.61+lift-.39*rise,.4,shirt);
  if(performer.robot){
   for(let i=0;i<3;i++)box(x+(i-1)*.13,base+.76+.39*rise,z+.21+lean*.5,.09,.09,.03,['#f59e0b','#10b981','#38bdf8'][i])
  }else box(x,base+.5+.39*rise,z+.21+lean*.5,.06,.4+lift,.02,paper);
  for(const s of [-1,1]){
   if(atDesk){
    const tap=typing*(.5+.5*s*Math.sin(clock*(14+id%6)+phase));
    const shoulderX=x+s*.37,shoulderY=base+.94+lift;
    const elbowX=shoulderX+s*(.08+.23*Math.sin(stretch*Math.PI)-.26*fold+.11*rise);
    const elbowY=shoulderY-.21+.68*stretch+.04*tap-.13*rise+.1*s*fold;
    const elbowZ=z+.24+lean-.32*stretch+.18*fold-.46*rise;
    const handX=x+s*(.28+.24*stretch-.61*fold+.05*rise+.04*typing*Math.sin(clock*5+phase))+sway;
    const handY=.96+.125*tap+1.13*stretch+(.18+.035*s)*fold+.15*rise;
    const handZ=z+.77+.08*tap-.85*stretch-.55*fold-.84*rise;
    limb(shoulderX,shoulderY,z+lean,elbowX,elbowY,elbowZ,.235,shirt);
    limb(elbowX,elbowY,elbowZ,handX,handY,handZ,.20,shirt);
    box(handX,handY-.1,handZ,.22,.2,.22,handTone)
   }else{
    if(gesture&&s===1){
     if(performer.action==='인사'){ // 팔을 머리 위로 들면 기지개처럼 보여서, 팔꿈치를 굽혀 얼굴 옆에서 작게 흔든다
      const ex=x+.37+.2*gesture,ey=base+.62+.08*gesture,ez=z+.14*gesture;
      const hx=ex+.03+.09*Math.sin(clock*9)*gesture,hy=ey-.3+.72*gesture,hz=z+.3*gesture;
      limb(x+.37,base+.9,z,ex,ey,ez,.22,shirt);
      limb(ex,ey,ez,hx,hy,hz,.2,shirt);
      box(hx,hy-.05,hz,.22,.2,.22,handTone);
      continue
     }
     const high=performer.action==='하이파이브';
     const dx=high ? .37*(1-gesture):.43+.13*Math.sin(clock*10)*gesture;
     const hy=base+.9+.75*gesture-.23*(1-gesture),hz=z+(high ? .51:.28);
     limb(x+.37,base+.9,z,x+dx,hy,hz,.22,shirt);
     box(x+dx,hy-.1,hz,.22,.2,.22,handTone)
     continue
    }
    if(s===1&&performer.smoke){ // 담배: 손을 입가로 가져갔다가 내린다
     const up=performer.smoke-1,hx=x+.5-.3*up,hy=base+.62+.5*up,hz=z+.28+.22*up;
     limb(x+.39,base+.94,z,x+.52,base+.66+.1*up,z+.16,.225,shirt);
     limb(x+.52,base+.66+.1*up,z+.16,hx,hy,hz,.2,shirt);
     box(hx,hy-.1,hz,.2,.19,.2,handTone);
     box(hx-.05,hy+.06,hz+.13,.05,.05,.2,'#fdfdf8');box(hx-.05,hy+.06,hz+.25,.055,.055,.05,'#ff7a3c');
     continue
    }
    if(s===1&&performer.coffee){
     const pickup=performer.coffee;
     const hy=base+.78+.08*pickup,hz=z+.41+.16*pickup;
     limb(x+.39,base+.94,z,x+.44,base+.66,z+.12,.225,shirt);
     limb(x+.44,base+.66,z+.12,x+.44,hy,hz,.2,shirt);
     box(x+.44,hy-.1,hz,.21,.2,.21,handTone);
     mug(x+.30,hy-.09,hz,performer.fill);
     continue
    }
    const r=s===1?reach:0;
    const handX=x+s*.41+(cupX+.13-.41)*r;
    const handY=(base+.39+.065*swing*swing)*(1-r)+(cupY+.08)*r;
    const handZ=z+(.06-s*.31*swing)*(1-r)+cupZ*r;
    const armX=x+s*.4;
    if(r){
     const elbowZ=z+.3*r,elbowY=base+.7+.19*r+.08*r*drink;
     limb(armX,base+.94,z,armX,elbowY,elbowZ,.235,shirt);
     limb(armX,elbowY,elbowZ,handX,handY+.08,handZ,.2,shirt)
    }else limb(armX,base+.94,z,handX,handY+.08,handZ,.225,shirt);
    box(handX,handY-.02,handZ,.22,.2,.22,handTone)
   }
  }
  if(conference)mug(cupX,cupY,cupZ,1);
  x+=sway;z+=lean;
  const head=base+lift+.015*typing*Math.sin(clock*6+phase);
  if(look){
   z-=.61*Math.sin(.22*look);
   pose(0,-.79*look,head+1.09)
  }else if(atDesk&&glanceId===id){
   const elapsed=clock-glanceStart;
   const amount=smooth(elapsed/.44)*smooth((1.95-elapsed)/.52);
   if(amount>0)pose(performer.monitorSide*.35*amount,.12*amount,head+1.12)
  }
  if(performer.robot){
   // 3두뇌 코딩 로봇 (클로드·챗GPT·제미나이 LED 바이저 + 안테나)
   box(x,head+1.12,z,.68,.56,.58,'#dce7f5');
   box(x,head+1.68,z,.54,.06,.46,'#94a3b8');
   box(x,head+1.74,z,.07,.2,.07,'#64748b');
   box(x,head+1.94,z,.14,.14,.14,blink?'#f59e0b':'#38bdf8');
   for(const s of [-1,1])box(x+s*.38,head+1.32,z,.1,.2,.22,'#64748b');
   box(x,head+1.26,z+.28,.58,.24,.06,'#1b263b');
   for(let i=0;i<3;i++)box(x+(i-1)*.16,head+1.34+(blink?.02:0),z+.32,.1,blink?.03:.11,.04,['#f59e0b','#10b981','#38bdf8'][i]);
   pose();return
  }
  const [cheek,jaw,chin,bottom]=performer.face;
  const skinTone='#ffd1aa',mid=(bottom+1.25)/2;
  box(x,head+bottom,z+.01,chin,mid-bottom,.49,skinTone);
  box(x,head+mid,z+.008,jaw,1.25-mid,.574,skinTone);
  box(x,head+1.25,z,cheek,.21,.59,skinTone);
  box(x,head+1.46,z,Math.min(.7,cheek-.035),.24,.576,skinTone);
  for(const side of [-1,1])box(x+side*cheek*.5,head+1.295,z-.025,.084,.119,.135,skinTone);
  const bob=styleKey==='단발',long=styleKey==='긴',crop=styleKey==='스포츠';
  const drop=long?.81:bob?.36:0;
  const crown=cheek+.075;
  box(x,head+1.66,z,crown,crop?.055:.12,.65,hair);
  box(x,head+(crop?1.715:1.78),z,crown-.14,crop?.04:.075,.53,hair);
  box(x,head+1.25-drop,z-.28,crown-.04,.47+drop,.16,hair);
  if(styleKey==='묶은'){
   const bounce=.055*swing;
   box(x,head+1.56,z-.41,.24,.19,.17,shirt);
   box(x+bounce,head+1.28,z-.52,.31,.5,.23,hair);
   box(x+2*bounce,head+.96,z-.53,.24,.36,.19,hair)
  }else if(styleKey==='올림'){
   box(x,head+1.81,z-.16,.33,.09,.32,shirt);
   box(x,head+1.88,z-.16,.42,.24,.39,hair);
   box(x,head+2.12,z-.16,.29,.055,.28,hair)
  }else if(styleKey==='파마'){
   for(let j=-2;j<=2;j++){
    box(x+j*.16,head+1.57+.06*(j%2===0),z+.26,.19,.25,.2,hair);
    box(x+j*.16,head+1.79,z-.05,.2,j%2?.17:.1,.55,hair)
   }
  }else if(styleKey==='가르마'){
   box(x-.135,head+1.59,z+.295,.49,.21,.1,hair);
   box(x+.26,head+1.55,z+.29,.21,.23,.1,hair)
  }else if(!crop)box(x-.14,head+1.58,z+.29,.36,.14,.08,hair);
  if(glasses)box(x,head+1.39,z+.34,.085,.031,.033,glasses);
  for(const s of [-1,1]){
   box(x+s*(crown-.095)/2,head+1.43-drop,z,.095,.28+drop,.58,hair);
   if(long||bob)box(x+s*(crown-.11)/2,head+1.43-drop,z+.22,.11,.32+drop,.19,hair);
   const eye=x+s*.15;
   if(glasses){
    for(const edge of [-1,1]){
     box(eye,head+1.367+edge*.092,z+.34,.255,.031,.035,glasses);
     box(eye+edge*.113,head+1.295,z+.34,.03,.175,.035,glasses)
    }
    box(x+s*.317,head+1.414,z+.34,.1,.033,.034,glasses);
    box(x+s*.36,head+1.414,z+.16,.033,.033,.36,glasses)
   }
   box(eye,head+1.33+(blink ? .04:0),z+.335,.08,blink ? .022:.105,.035,'#30283b')
  }
  box(x,head+mid+.012,z+.306,.12,.04,.03,'#ad624f');pose()
 }
 function mug(x,y,z,fill){
  box(x,y,z,.23,.23,.23,paper);
  box(x,y+.23,z,.18,.012,.18,fill?'#6f3926':'#d5c8b5');
  box(x+.14,y+.06,z,.09,.11,.06,paper)
 }
 function seat(x,z,p,i,c){
  box(x,.02,z,.17,.44,.17,ink);
  box(x,.4,z-.04,.83,.10,.69,'#47566a');
  box(x,.5,z-.35,.79,.51,.12,'#43536b');
  const id=personId++;
  const [gender,cut,color,frame]=autoLook(p.이름);
  const look={성별:gender,머리:cut,머리색:p.머리||color,안경:!!frame,안경테:frame||'#34405d',
   ...(id===0?company?.대표외모:p.이름===secretary?company?.비서?.외모:p.외모)};
  const face=faceProfiles[look.얼굴형]||faceProfiles[faceTypes[id%faceTypes.length]];
  const actor={name:p.이름,face,robot:!!p.로봇,team:rooms.indexOf(mainRoom(rooms.find(r=>r.people.includes(p))))};actor.home=placement;staff.push(actor);
  const person=(step=0,breakTime=null,atDesk=true)=>{
   if(!actor.meeting&&!newYear.active&&!dayCycle.present(actor.name))return;
   gesture=actor.wave||0;performer=actor;
   if(actor.trip){placement=actor.trip;step=actor.step;atDesk=false;breakTime=null;ground=actor.trip[3]||0}
   if(step&&actor.x!=null)actor.stride=(actor.stride||0)+Math.hypot(placement[0]-actor.x,placement[1]-actor.z)*Math.PI*2/1.35;
   actor.x=placement[0];actor.z=placement[1];actor.atDesk=atDesk;
   if(atDesk&&actor.deskMug)mug(-.79,.83,.89,1);
   human(x,z,p.옷||c,look.머리색,look.안경&&look.안경테,id,atDesk,step,breakTime,look.머리);
   ground=0;
  };
  const [hx,hz]=placement;
  if(Math.abs(hz)>cell&&Math.abs(hz)<cell*2&&lounge){
   walkers[hz>0?1:0].push({home:placement,person,name:p.이름,actor})
  }else stationary.push({home:placement,person});
  for(let a of [-1,1])box(x+a*.91,.025,z+1.16,.095,.7,.72,ink);
  box(x,.72,z+1.15,2.1,.105,1.07,wood);
  if(p.팀장){
   box(x,.73,z+1.69,2.1,.085,.035,'#f7c756');
   box(x-.76,.83,z+1.52,.43,.17,.09,ink);
   box(x-.76,.87,z+1.57,.32,.08,.025,'#f7c756')
  }
  box(x,.83,z+.84,.97,.045,.34,ink);
  for(let row=0;row<3;row++)for(let col=0;col<8;col++)
   box(x+(col-3.5)*.115,.875,z+.74+row*.1,.093,.018,.073,row===2?'#9eacbe':paper);
  for(const side of [-1,1]){
   const mx=x+side*.49;
   box(mx,.83,z+1.39,.38,.05,.23,ink);
   box(mx,.87,z+1.39,.093,.19,.09,ink);
   box(mx,1.02,z+1.39,.91,.56,.105,ink);
   box(mx,1.075,z+1.33,.81,.45,.025,side<0?'#bcecff':'#234464');
   if(side<0){
    for(let j=0;j<3;j++)box(mx-.07,1.14+j*.12,z+1.31,.51-j*.073,.05,.018,j===1?'#539fba':'#3768a6')
   }else{
    for(let j=0;j<4;j++)box(mx-.26+j*.17,1.13,z+1.31,.11,[.12,.23,.18,.32][j],.02,j===3?'#ffd484':'#69e2c2')
   }
   box(mx,1.25,z+1.45,.12,.075,.018,'#92a1bc')
  }
  box(x+.84,.83,z+.9,.18,.22,.18,c)
 }
 function shelf(x,z,accent){
  box(x,.11,z,2.15,1.86,.55,'#865840');
  for(let j=0;j<2;j++){
   box(x,.21+j*.85,z+.3,1.98,.74,.08,'#553b39');
   for(let n=0;n<7;n++){
    const color=[accent,'#e8995c','#488bb3',paper,'#669d81'][(n+j)%5];
    box(x-.81+n*.27,.24+j*.85,z+.39,.21,.46+((n+j)%3)*.08,.18,color)
   }
  }
  box(x,1.97,z,2.24,.1,.73,wood)
 }
 function board(x,z,accent,swatches){
  box(x,.12,z,2.56,2.05,.16,ink);
  box(x,.42,z+.1,2.38,1.61,.08,paper);
  for(let i=0;i<5;i++){
   const tint=[accent,'#f07f70','#74c9b1','#699fea','#db88b9'][i];
   if(swatches){
    box(x-.88+i*.44,.64,z+.16,.38,.52,.04,tint);
    box(x-.88+i*.44,1.29,z+.16,.38,.52,.04,[paper,ink,wood,accent,'#8d80c5'][i])
   }else box(x-.86+i*.43,.66,z+.16,.27,.24+((i*3)%5)*.22,.04,tint)
  }
 }
 function cabinet(x,z,c,printerTeam){
  box(x,.1,z,1.66,1.21,.84,'#846754');
  for(let j=0;j<3;j++){
   box(x,.16+j*.38,z+.44,1.53,.32,.06,c);
   box(x,.29+j*.38,z+.49,.39,.06,.06,ink)
  }
  box(x,1.31,z,1.82,.09,.93,wood);
  if(printerTeam){
   fixtures.push({x,z,type:'출력',team:rooms.indexOf(mainRoom(printerTeam))});
   box(x,1.4,z,1.23,.51,.72,'#e8eced');
   box(x,1.55,z+.38,.91,.16,.04,ink);
   box(x,1.56,z+.53,.73,.035,.3,paper);
   box(x,1.91,z,1.12,.07,.6,ink)
  }else{
   box(x,1.4,z,.8,.14,.55,paper);box(x+.11,1.54,z,.75,.09,.52,c)
  }
 }
 const hasTeam=(r,k)=>r.이름.includes(k)||!!r.teams?.some(t=>t.includes(k));
 // 오락실(1×2칸): 오락기 여섯 대와 운전 오락기 한 대. 화면 그림은 색 블록으로만 만든다 (대표님 2027-01-01)
 function arcadeRoom(x,z){
  const tones=['#ef5953','#2797da','#f6b348','#199983','#e06bac','#8b6cf0'];
  const game=(a,b,i)=>{
   const c=tones[i%tones.length];
   box(a,.1,b,1,.86,.86,c);box(a,.96,b-.16,1,1.02,.54,ink);
   box(a,.9,b+.28,1,.1,.5,'#34405d');
   box(a-.25,1,b+.32,.07,.17,.07,paper);box(a-.25,1.15,b+.32,.13,.1,.13,'#ef5953');
   for(let j=0;j<3;j++)box(a+.06+j*.16,1,b+.32,.1,.04,.1,['#ffd45e','#49e5aa','#69c6f5'][j]);
   box(a,1.1,b+.12,.82,.66,.04,'#0e1530');
   for(let j=0;j<4;j++)box(a-.27+(j*(i+2))%4*.18,1.18+j*.13,b+.15,.15,.08,.02,['#7cf7c4','#ffd45e','#ff7fb0','#7fd3ff'][(i+j)%4]);
   box(a,1.98,b-.08,1.04,.3,.66,c);box(a,2.05,b+.26,.84,.16,.03,'#fff3b8');
   box(a,.38,b+.44,.34,.3,.03,ink)
  };
  const stool=(a,b,i)=>{box(a,.1,b,.16,.4,.16,ink);box(a,.5,b,.52,.12,.52,tones[i%6])};
  for(const [a,i] of [[-1.55,0],[1.55,3]])game(x+a,z-4.1,i);
  for(let i=0;i<3;i++){game(x+(i-1)*1.35,z-1.3,i+1);stool(x+(i-1)*1.35,z-.1,i+2)}
  game(x-1.3,z+2.2,5);stool(x-1.3,z+3.4,1);
  // 운전 오락기: 빨간 차 모양 좌석과 운전대
  const a=x+1.05,b=z+2.75;
  box(a,.1,b+.2,1.6,.38,2.9,'#d8343b');box(a,.48,b-.95,1.6,1.2,.6,'#d8343b');
  box(a,1.02,b-.62,1.3,.6,.05,'#8fd3ff');box(a,1.02,b-.58,.5,.3,.03,'#59616e');box(a,1.4,b-.58,1.3,.08,.03,paper);
  box(a,.82,b-.35,.5,.1,.14,ink);box(a,.66,b-.35,.1,.4,.1,ink);
  box(a,.48,b+.75,.9,.22,.8,ink);box(a,.6,b+1.2,.9,.85,.2,ink);
  for(const s of [-1,1])for(const t of [-.8,1.2])box(a+s*.82,.05,b+t,.14,.42,.52,'#20242e');
  plant(x-1.75,z+4.4)
 }
 function equip(r){
  const {x,z,색:c,이름:name}=r;
  if(r.오락실)return arcadeRoom(x,z);
  if(r.w===1){
   if(r.외부){ // 우측 하단 외부 전문가 절반 크기(1×2) 독립 스튜디오 (북쪽 출입구, 동쪽 컬러 보드)
    cabinet(x-1.29,z+4.05,c,false);shelf(x+.92,z+4.05,c);plant(x+1.55,z-4.05);
    box(x+2.16,.45,z-.8,.12,1.65,2.1,ink);box(x+2.09,.55,z-.8,.06,1.45,1.92,paper);
    for(let i=0;i<4;i++)box(x+2.04,.82,z-1.43+i*.42,.04,.9,.34,[c,'#f28482','#69c6f5','#ffd166'][i]);
   }else if(name==='대표실'){cabinet(x-1.32,z+3.93,c,false);plant(x+1.78,z+4.06)}
   else if(r.row===0){ // 위쪽 작은 방은 문이 앞에 있어서, 가구를 양옆 벽에 붙여 문을 비운다
    placement=[x-1.93,z+4,1];cabinet(0,0,c,r);Object.assign(fixtures.at(-1),{x:x-1.93,z:z+4});
    placement=[x+2.02,z+3.8,3];shelf(0,0,c);placement=null
   }else {cabinet(x-1.29,z+4.1,c,r);shelf(x+.92,z+4.09,c)}
   return
  }
  const back=z-4.29;
  shelf(x-3.51,back,c);
  if(hasTeam(r,'게임')){
   box(x+3.43,.1,back,.23,1.44,.23,ink);
   box(x+3.43,1.32,back,2.54,2.02,.22,'#27394f');
  }else if(hasTeam(r,'프로그램')||name.includes('개발')){ // 서버 선반과 불빛 (비서·개발실 / 개발로봇)
   for(const side of [0,1]){
    const rx=x+2.75+side*1.35;
    box(rx,.1,back,1.2,2.25,.62,ink);
    for(let j=0;j<6;j++){
     box(rx,.25+j*.34,back+.32,1.02,.26,.05,'#3b4c68');
     for(let i=0;i<3;i++)box(rx-.36+i*.16,.34+j*.34,back+.36,.08,.08,.03,['#49e5aa',c,'#ffd45e'][(i+j+side)%3])
    }
   }
  }else if(hasTeam(r,'홍보')&&!hasTeam(r,'세일즈')){
   box(x+3.43,.12,back,2.5,1.92,.29,ink);
   box(x+3.43,.34,back+.17,2.22,1.5,.06,'#344b86');
   for(let i=0;i<6;i++)box(x+2.61+i*.32,.49+(i%3)*.28,back+.22,.29,.24,.06,i%2?c:'#89efd8');
   box(x+3.43,1.59,back+.22,1.67,.08,.06,paper)
  }else board(x+3.48,back,c,hasTeam(r,'디자인'));
  cabinet(x-3.96,z+2.75,c,name==='대표실'?false:r);
  plant(x+4.22,z+3.82);
  if(!hasTeam(r,'게임')){
   if(hasTeam(r,'연구'))shelf(x+3.7,z,c);
   else if(hasTeam(r,'홍보')&&!hasTeam(r,'세일즈')){
    box(x+4,.11,z,.19,1.26,.19,ink);box(x+4,1.37,z,.91,.65,.42,ink);
    box(x+4,1.48,z+.27,.42,.42,.17,'#91c7ec')
   }else{
    const compact=r.people.length>=6;
    box(x+4,.1,z+(compact?.65:0),.91,.92,compact?1.36:1.94,wood);
    for(let i=0;i<3;i++)box(x+4,1.02,z+(compact?.22+i*.43:-.58+i*.55),.66,.08,.42,[paper,c,'#729beb'][i])
   }
  }
 }
 const span=cols*cell,deep=depth*cell;
 box(0,-.68,0,span+.36,.56,deep+.36,'#45546b');
 box(0,-.12,0,span,.12,deep,'#f6e3bc');
 for(let i=1;i<cols;i++)box((i-cols/2)*cell,.001,0,.05,.008,deep,'#c9af8b');
 for(let i=1;i<depth;i++)box(0,.001,(i-depth/2)*cell,span,.008,.05,'#c9af8b');
 // 중앙 라운지
 if(lounge){
  box(0,.02,0,8,.04,4.5,'#619494');
  box(0,.061,0,7.65,.02,4.15,'#9dd5c4');
  // 회의와 휴식에 같은 가구를 사용하고 이동 경로에도 반영한다.
  box(0,.72,0,4.95,.11,1.46,wood);
  for(const side of [-1,1]){
   box(side*1.95,.09,0,.19,.63,.78,ink);
   box(side*1.18,.83,0,.73,.05,.58,paper);
   for(let j=0;j<4;j++){
    const cx=side*1.18+(j%2-.5)*.31,cz=j<2?-.14:.14;
    box(cx,.88,cz,.24,.08,.22,j%2?'#dc9143':'#834329');
    box(cx+.04,.96,cz,.06,.02,.06,'#552a23')
   }
  }
  for(const seat of eduMeeting.slots){
   placement=seat;
   box(0,.08,0,.19,.35,.19,ink);box(0,.4,-.04,.84,.1,.69,'#547384');
   box(0,.5,-.39,.84,.66,.15,'#375265')
  }
  placement=null;
  // 중앙 라운지 커피포트와 머그잔 선반
  const bar=-4.6;
  fixtures.push({x:bar,z:0,type:'커피 받기',standZ:1});
  box(bar,.03,0,1.59,.72,.84,'#885437');
  box(bar,.75,0,1.76,.09,1.02,wood);
  box(bar-.3,.84,-.06,.76,.09,.67,ink);
  box(bar-.3,.93,-.06,.61,.58,.53,'#bce4e2');
  box(bar-.3,.94,.22,.52,.36,.04,'#6f3926');
  box(bar-.3,1.51,-.06,.72,.12,.64,ink);
  box(bar-.3,1.63,-.06,.23,.1,.19,wood);
  box(bar-.3,1.31,.37,.16,.1,.41,ink);
  box(bar-.3,1.23,.55,.13,.1,.13,ink);
  box(bar-.03,1.42,.22,.07,.07,.04,'#49e5aa');
  for(const j of [0,1,2])mug(bar+.34,.84+j*.21,-.12,0);
  mug(bar+.49,.84,.24,0);
  for(const side of [-1,1]){
   plant(side*4.65,side*1.68)
  }
 }
 // 복도 밖 화장실 출구 (왼쪽 복도 끝 — 복도 안은 탁 트인 통행로로 비우고 밖으로 다녀온다)
 const exitX=-cols*cell/2,signX=exitX+.22,signZ=-1.45;
 fixtures.push({x:exitX+.8,z:0,standZ:0,type:'화장실',outX:exitX-1.6,signX,signZ});
 box(exitX+.55,.015,0,1.1,.03,2.4,'#dce8ef');
 box(signX,.02,signZ,.12,1.55,.12,'#7ca2be');
 box(signX+.04,1.35,signZ,.08,.42,.82,paper);
 box(signX+.09,1.35,signZ-.18,.04,.22,.18,'#4d8fd6');
 box(signX+.09,1.35,signZ+.18,.04,.22,.18,'#e87a90');
 const grid=v=>Math.round(v/.2)*.2; // 걷는 칸에 맞춘다
 // 아직 주인이 없는 자리는 작은 정원으로 둔다. 새 팀이 생기면 그 팀 방이 된다.
 // 쉬는 직원이 나와 벤치에서 커피를 마시고, 담배를 켠 직원은 재떨이 앞에 선다 (대표님 2026-12-29)
 const joined=(r,dc,dr)=>r.한방&&bays.some(m=>m.col===r.col+dc&&m.row===r.row+dr); // 나란히 빌린 칸 사이에는 벽이 없다
 const fullTaken=(c,r)=>rooms.some(m=>m.row===r&&m.w===2&&m.col===c);
 const free=slots.filter(([c,r])=>r!==2&&!fullTaken(c,r));
 const garden=free.findLast(([c,r])=>!rooms.some(m=>m.w===1&&m.row===r&&(m.col===c||m.col===c+1)));
 for(const spot of free){
  const [col,row]=spot;
  const leftExt=rooms.some(m=>m.row===row&&m.w===1&&m.col===col);
  const rightExt=rooms.some(m=>m.row===row&&m.w===1&&m.col===col+1);
  if(leftExt&&rightExt)continue;
  if(leftExt||rightExt){
   const freeCol=leftExt?col+1:col;
   const hx=(freeCol+.5-cols/2)*cell,hz=(row+1-depth/2)*cell;
   box(hx,.01,hz,cell-.6,.05,2*cell-.6,'#7fbf7a');
   for(const pz of [-1.5,1.5])box(hx,.06,hz+pz,1.4,.03,1.0,'#e9dcc0');
   for(const [px,pz] of [[-1.5,-3.6],[1.5,-3.6],[-1.5,3.6],[1.5,3.6]])plant(hx+px,hz+pz);
   box(hx,.36,hz,2.2,.12,.7,wood);
   for(const leg of [-1,1])box(hx+leg*.85,.05,hz,.16,.31,.6,ink);
   fixtures.push({x:grid(hx),z:hz,standZ:grid(hz-1),type:'정원 커피',out:true,face:0});
   continue
  }
  const x=(col+1-cols/2)*cell,z=(row+1-depth/2)*cell;
  if(oneRoom&&spot!==garden){ // 아직 아무도 빌리지 않은 빈 칸
   box(x,.01,z,2*cell-.36,.05,2*cell-.48,'#b9bdc4');
   for(const side of [-1,1]){
    box(x+side*(cell-.24),.06,z,.12,.4,2*cell-.48,'#9aa3af');
    for(const end of [-1,1])box(x+side*(cell/2+.27),.06,z+end*(cell-.3),cell-1.16,.3,.12,'#9aa3af')
   }
   box(x,.06,z,.14,1.2,.14,ink);box(x,1.1,z,1.9,.95,.1,'#ffd45e');box(x,1.25,z+.06,1.5,.14,.03,ink);box(x,1.6,z+.06,1.5,.2,.03,ink);
   continue
  }
  box(x,.01,z,2*cell-.6,.05,2*cell-.6,'#7fbf7a');
  for(let i=0;i<4;i++)box(x-3.3+i*2.2,.06,z,1.5,.03,1.1,'#e9dcc0');
  for(const [px,pz] of [[-3.9,-3.6],[0,-3.9],[3.9,-3.6],[-3.9,3.6],[0,3.9],[3.9,3.6]])plant(x+px,z+pz);
  for(const side of [-1,1]){
   box(x,.36,z+side*2,2.6,.12,.7,wood);
   for(const leg of [-1,1])box(x+leg*1.05,.05,z+side*2,.16,.31,.6,ink);
   for(const at of [-.6,.6])fixtures.push({x:grid(x+at),z:z+side*2,standZ:grid(z+side),type:'정원 커피',out:true,face:side>0?2:0})
  }
  for(const at of [-1,1])fixtures.push({x:grid(x+3+at*.8),z:z,standZ:grid(z),type:'담배',out:true,ash:[x+3,z],face:at>0?3:1})
 }
 rooms.forEach((r,id)=>{
  if(r.가상)return;
  const {x,z}=r,c=r.색||'#9edcec',w=r.w*cell-.36,d=r.h*cell-.48;
  box(x,.01,z,w,.05,d,'#ce9973');
  box(x,.06,z,w-.16,.02,d-.16,c);
  box(x,.08,z,w-.47,.015,d-.47,id%2?'#f5dbb6':'#ebe1cd');
  for(let i=1;i<r.w*4;i++)box(x+(i-r.w*2),.096,z,.018,.008,d-.49,'#d9bd99');
  for(const side of [-1,1]){
   const edge=x+side*(w/2-.06);
   if(joined(r,side*2,0)){}else if(r.row===2&&side===-Math.sign(x)){
    for(const end of [-1,1])box(edge,.06,z+end*2.91,.12,.55,4.05,c)
   }else{
    box(edge,.06,z,.12,.48,d,'#94aabc');box(edge,.54,z,.14,.09,d,c)
   }
   for(const end of [-1,1])if(!joined(r,0,end*2))box(x+side*(w/4+.36),.08,z+end*(d/2-.06),w/2-.8,.31,.12,c)
  }
  if(r.row!==2&&!joined(r,0,Math.sign(z)*2)){
   const side=Math.sign(z),back=z+side*(d/2-.08);
   box(x,0,back,w,2.38,.12,'#c2d6df',side*2);
   for(let j=0;j<r.w;j++){
    const cx=x+(j-(r.w-1)/2)*cell;
    fixtures.push({x:cx,z:back-side*.7,type:"창밖 보기"});
    box(cx,.67,back-side*.09,3.25,1.45,.09,ink,side*2);
    box(cx,.76,back-side*.16,3.08,1.27,.06,'#92d6e8',side*2);
    box(cx,.73,back-side*.21,.09,1.36,.06,paper,side*2)
   }
  }
  const count=r.people.length;
  equip(r);
  if(r.w===2){
   if(hasTeam(r,'게임')){
    box(x+4.1,.1,z,.78,1.91,.8,'#7561ae');
    box(x+4.1,1,z+.41,.62,.66,.06,ink);
    box(x+4.1,1.14,z+.45,.43,.35,.03,'#78f9bd')
   }
  }
  const boss3=rooms[0].people[0],designated=r.외부||r.한방?-1:r.people.findIndex(p=>p.팀장===true);
  const lead=id===0||r.외부?-1:designated>=0?designated:live?-1:0;
  const members=count-(lead>=0?1:0);
  let memberIndex=0;
  if(r===bays[0]){placement=[x-4.14,z,1];seat(0,0,boss3,0,boss3.옷);placement=null}
  r.people.forEach((p,i)=>{
   let a=0,b=0,q=0;
   if(!id){
    a=(i-(count-1)/2)*2.6;b=-1.2;q=0;
   }else if(r.외부){
    a=(i-(count-1)/2)*2.1;b=.9;q=2;
   }else if(r.한방){ // 세 명씩 마주 보는 두 줄. 첫 칸은 왼쪽에 대표 자리가 있다
    const second=i>=3,n=second?count-3:Math.min(3,count);
    a=(r===bays[0]?.86:0)+(i%3-(n-1)/2)*2.36;b=second?2.87:-2.87;q=second?2:0
   }else if(i===lead){
    // A separate desk faces the centre, along the longest available axis.
    if(r.w===1){b=-3.78;q=0}
    else{a=-4.14;q=1}
   }else{
    const j=memberIndex++;
    if(r.w===1){
     a=-.65;b=(lead>=0 ? .72:0)+(j-(members-1)/2)*2.36;q=1
    }else if(lead<0&&members<=2){
     a=(j-(members-1)/2)*2.6;b=-2.05;q=0;
    }else{
     const n=Math.ceil(members/2),second=j>=n;
    a=(lead<0?0:count===6?.43:.86)+(j%n-((second?members-n:n)-1)/2)*2.36;
    b=second?2.87:count===6&&z<0?-2.5:-2.87;q=second?2:0
    }
   }
   placement=[x+a,z+b,q];seat(0,0,p,i,p.옷);placement=null
  })
 });
 building=false;
 for(const sign of [-1,1])obstacles.push([sign*6.35,-sign*2.23,1.85,1.85]);
 const life=dailyLife(staff,obstacles,fixtures,box);
 let progress=0,round=0,pause=1.6,direction=1,rest=0,clock=0;
 // 한 번에 한 명씩, 양쪽 모니터를 번갈아 본다.
 let glanceId=-1,glanceStart=0,nextGlance=3,glanceIndex=0;
 function glanceAtMonitor(){
  if(glanceId>=0&&(!staff[glanceId].atDesk||clock-glanceStart>=1.95))glanceId=-1;
  if(clock<nextGlance||!staff.length)return;
  const id=order[glanceIndex++%staff.length],actor=staff[id];
  const slot=Math.floor(clock/8);
  nextGlance=clock+2.15+Math.random()*.65;
  if(!actor.atDesk||actor.trip||actor.reserved||!dayCycle.present(actor.name))return;
  if(order[slot%total]===id||order[Math.floor((clock+2)/8)%total]===id)return;
  actor.monitorSide=actor.monitorSide?-actor.monitorSide:(Math.random()<.5?-1:1);
  glanceId=id;glanceStart=clock
 }
 let requested=-1;
 // 라운지로 가는 길도 다른 직원처럼 벽과 가구를 피해 문으로 다닌다.
 const loungePaths=new Map();
 function loungePath(a,side){
  if(!loungePaths.has(a)){
   const [sx,sz]=eduMeeting.slots[side?3:6];
   loungePaths.set(a,[...life.route(a.actor,sx,sz)||[a.home],[sx,sz]])
  }
  return loungePaths.get(a)
 }
 function participant(group){return group[(round+Math.floor(group.length/2))%group.length]}
 return (dt,draw)=>{
  clock+=dt;draw.chat=null;
  placement=null;
  seasonDisplay(box,clock);
  if(dayCycle.away||eduMeeting.active){progress=0;pause=3;direction=1;rest=0;draw.visit=null}
  const pair=walkers.map(participant);
  const blocked=dayCycle.away||officeBusy||pair.some(a=>!a||life.actions.has(a.actor)||a.actor.partner);
  if(blocked&&progress>0)direction=-1;
  if(progress===1&&direction===1){
   rest+=dt;
   if(rest>13)direction=-1
  }
  if(pause>0)pause-=dt;
  else if(!blocked||progress>0){
   progress=Math.max(0,Math.min(1,progress+direction*dt/(officeBusy?1.6:Math.max(4.4,...pair.map((a,side)=>a?loungePath(a,side).length*.1:0)))));
   if(progress===0&&direction===-1){direction=1;round++;pause=5;rest=0}
  }
  if(progress>.7&&direction===1&&requested!==round&&walkers.every(g=>g.length)){
   requested=round;
   draw.visit={round,names:walkers.map(g=>participant(g).name)}
  }
  for(const p of staff)p.reserved=false;
  if(progress>0)for(const a of pair)if(a)a.actor.reserved=true;
  if(newYear.active)newYear.pose(staff,box,dt);
  else if(!eduMeeting.active){for(const p of staff)p.bow=0;life.tick(dt)}
  for(const p of staff){
   const slot=eduMeeting.active&&eduMeeting.seats.get(p.name);
   if(slot){p.meeting=true;p.chair=eduMeeting.slots.indexOf(slot);p.trip=slot;p.wave=p.step=0;p.action='회의 중'}
   else if(p.meeting){p.meeting=false;p.trip=null;p.action=''}
  }
  if(dayCycle.away){
   for(const p of staff)if(dayCycle.here.has(p.name)){
    const [sx,sz,q]=p.home;placement=p.home;
    box(.83,.84,1.11,.09,.65,.09,ink);
    box(.83,1.49,1.11,.32,.18,.32,'#ffe391');
    box(.83,1.43,1.11,.23,.07,.23,'#fff9c6')
   }
   placement=null
  }
  glanceAtMonitor();
  draw.moving=true;draw.staff=staff.filter(p=>p.meeting||newYear.active||dayCycle.present(p.name));
  for(const {home,person} of stationary){placement=home;person()}
  walkers.forEach((group,side)=>{
   const index=(round+Math.floor(group.length/2))%group.length;
   group.forEach(({home,person,name},i)=>{
    if(i!==index||progress===0){
     placement=home;person();return
    }
    const path=loungePath(group[i],side);
    const lengths=path.slice(1).map(([a,b],j)=>Math.hypot(a-path[j][0],b-path[j][1]));
    let remaining=progress*lengths.reduce((a,b)=>a+b,0),j=0;
    while(j<lengths.length-1&&remaining>=lengths[j])remaining-=lengths[j++];
    const [ax,az]=path[j],dx=path[j+1][0]-ax,dz=path[j+1][1]-az;
    const t=remaining/(lengths[j]||1),px=ax+dx*t,pz=az+dz*t;
    const seated=progress===1;
    placement=[px,pz,seated?(side?2:0):dx?(dx*direction>0?1:3):(dz*direction>0?0:2)];
    person(seated?0:1,seated?rest-side*6:null,false);
    if(seated&&rest<12&&direction===1&&side===Math.floor(rest/6)&&!newYear.active)draw.chat={round,side,x:px,z:pz,name}
   })
  });
  placement=null
 }
}
function makeRenderer(canvas){
 const g=canvas.getContext('webgl2',{antialias:false,alpha:true});
 if(!g)throw Error('WebGL2 미지원');
 const program=g.createProgram();
 function shader(type,src){
  const sh=g.createShader(type);g.shaderSource(sh,'#version 300 es\n'+src);g.compileShader(sh);
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));g.attachShader(program,sh)
 }
 shader(g.VERTEX_SHADER,`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 size;
 layout(location=2) in vec3 tint;
 layout(location=3) in float kind;
 layout(location=4) in vec3 rotation;
 uniform vec3 lightTone;
 uniform vec4 camera;uniform vec4 screen;
 out vec3 rgb;
 void main(){
  int face=gl_VertexID/6;
  int k=gl_VertexID%6;
  vec2 uv=vec2(k==1||k==2||k==4?0.5:-0.5,k==2||k==4||k==5?0.5:-0.5);
  float side=face%2==0?0.5:-0.5;
  vec3 local=face<2?vec3(side,uv):face<4?vec3(uv.x,side,uv.y):vec3(uv,side);
  vec3 offset=local*size;
  if(rotation.y!=0.0){
   vec2 forward=rotation.z==0.0?vec2(0,1):rotation.z==1.0?vec2(1,0):rotation.z==2.0?vec2(0,-1):vec2(-1,0);
   float f=dot(offset.xz,forward),c=cos(rotation.y),s=sin(rotation.y);
   offset.xz+=forward*(offset.y*s+f*(c-1.0));
   offset.y=offset.y*c-f*s;
  }
  if(rotation.x!=0.0){
   float c=cos(rotation.x),s=sin(rotation.x);
   offset.xz=mat2(c,-s,s,c)*offset.xz;
  }
  vec3 p=pos+offset;
  if(abs(kind)>1.5&&kind*camera.x>0.0){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 v=p.xz-screen.xy;
  float h=dot(v,vec2(camera.x,-camera.y));
  float d=dot(v,camera.yx);
  gl_Position=vec4(h*screen.z,(p.y*camera.z-d*camera.w-0.9)*screen.w,-(p.y*camera.w+d*camera.z)/128.,1.);
  rgb=tint*lightTone*(face==2?1.0:face<2?0.73:0.86);
 }`);
 shader(g.FRAGMENT_SHADER,'precision mediump float;in vec3 rgb;out vec4 outColor;void main(){outColor=vec4(rgb,1.0);}');
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));g.useProgram(program);
 const u=name=>g.getUniformLocation(program,name),cam=u('camera'),screen=u('screen'),sun=u('lightTone');
 let list=[];
 const colors=new Map();
 function box(x,y,z,w,h,d,c,k=0,turn=0,bend=0,q=0){
  let n=colors.get(c);
  if(n===undefined){
   n=/^#[0-9a-f]{6}$/i.test(c)?parseInt(c.slice(1),16):0x537489;
   colors.set(c,n)
  }
  list.push(x,y+h/2,z,w,h,d,(n>>16)/255,(n>>8&255)/255,(n&255)/255,k,turn,bend,q)
 }
 function upload(dynamic=false){
  const vao=g.createVertexArray();g.bindVertexArray(vao);const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer);
  g.bufferData(g.ARRAY_BUFFER,new Float32Array(list),g.STATIC_DRAW);
  for(let i=0;i<5;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===3?1:3,g.FLOAT,false,52,i===4?40:i*12);g.vertexAttribDivisor(i,1)}
  let count=list.length/13;list=[];
  let data;
  return ()=>{
   g.bindVertexArray(vao);
   if(dynamic){
    count=list.length/13;g.bindBuffer(g.ARRAY_BUFFER,buffer);
    if(!data||data.length<list.length)data=new Float32Array(list.length+1024);
    data.set(list);
    g.bufferData(g.ARRAY_BUFFER,data,g.DYNAMIC_DRAW,0,list.length);list.length=0
   }
   g.drawArraysInstanced(g.TRIANGLES,0,36,count)}
 }
 const animate=buildOffice(box),office=upload(),people=upload(true);
 g.enable(g.DEPTH_TEST);
 return function draw(angle,tilt,x,z,zoom,dt){
  const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;
  const ratio=Math.min(1.35,1600/W,1200/H),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;g.viewport(0,0,w,h)}
  const a=Math.cos(angle),b=Math.sin(angle),c=Math.cos(tilt),d=Math.sin(tilt);
  const wide=cols*cell+.5,deep=depth*cell+.5,extent=wide*Math.abs(a)+deep*Math.abs(b),back=wide*Math.abs(b)+deep*Math.abs(a);
  const scale=zoom*Math.min(W/(extent+1),H/(back*d+4),W/9,H/9);
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.uniform4f(cam,a,b,c,d);g.uniform4f(screen,x,z,scale*2/W,scale*2/H);
  canvas.worldScale=scale;
  const light=[[1,.85,.76],[1,.99,.93],[1,1,1],[1,.79,.67],[.54,.63,.85]][dayCycle.phase];
  g.uniform3fv(sun,dayCycle.all?[1.09,1.07,1.03]:light);office();
  g.uniform3f(sun,1,1,1);animate(dt,draw);people();
  return (px,py,pz)=>[W/2+((px-x)*a-(pz-z)*b)*scale,H/2+(((px-x)*b+(pz-z)*a)*d-py*c+.9)*scale]
 }
}
