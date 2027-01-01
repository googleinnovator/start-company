// Walkable cells are derived from the same furniture and walls used by the renderer.
const smokers=new Set(window.BREAKS?.담배||[]),smokeNow=[]; // 쉴 때 담배를 피우는 직원, 방금 켜서 바로 나갈 직원
function dailyLife(staff,obstacles,fixtures,box){
 const mid=Math.round(cols*cell/2/.2),size=mid*2+1,step=.2,n=size*size,solid=new Uint8Array(n);
 const node=(x,z)=>Math.round(x/step)+mid+(Math.round(z/step)+mid)*size;
 const point=k=>[(k%size-mid)*step,(Math.floor(k/size)-mid)*step];
 for(const [x,z,w,d] of obstacles){
  const x0=Math.ceil((x-w/2-.32)/step),x1=Math.floor((x+w/2+.32)/step);
  const z0=Math.ceil((z-d/2-.32)/step),z1=Math.floor((z+d/2+.32)/step);
  // 1 = 몸이 스치는 칸, 2 = 벽이나 가구 속
  for(let i=Math.max(-mid,x0);i<=Math.min(mid,x1);i++)
   for(let j=Math.max(-mid,z0);j<=Math.min(mid,z1);j++){
    const v=i+mid+(j+mid)*size,core=Math.abs(i*step-x)<w/2+.12&&Math.abs(j*step-z)<d/2+.12;
    solid[v]=Math.max(solid[v],core?2:1)
   }
 }
 const prev=new Int32Array(n),queue=new Int32Array(n);
 function route(actor,tx,tz,tight=false,from=null){ // tight: 넓은 길이 없으면 가구 사이 좁은 틈으로
  const [sx,sz]=from||actor.home,begin=node(sx,sz);
  prev.fill(-1);
  let head=0,end=1,best=begin,min=Infinity;
  queue[0]=begin;prev[begin]=begin;
  while(head<end){
   const k=queue[head++],[x,z]=point(k),dist=(x-tx)**2+(z-tz)**2;
   if(dist<min){min=dist;best=k;if(dist<.008)break}
   for(const v of [k+1,k-1,k-size,k+size]){
    if(prev[v]!==-1)continue;
    const [a,b]=point(v);
    if(Math.abs(a)>cols*cell/2-.5||Math.abs(b)>depth*cell/2-.5)continue;
    const far=Math.hypot(a-sx,b-sz);
    if(!tight&&solid[v]&&far>.84||solid[v]===2&&far>.5)continue; // 자기 의자에서는 나오되 벽은 못 지난다
    prev[v]=k;queue[end++]=v
   }
  }
  if(min>2.7||best===begin)return tight?null:route(actor,tx,tz,true,from);
  const path=[];
  for(let k=best;k!==begin;k=prev[k])path.push(point(k));
  path.push([sx,sz]);return path.reverse()
 }
 const button=document.createElement('button'),note=document.createElement('div');
 button.id='outing';button.textContent='대표 산책';button.title='누르면 대표가 산책·복도 운동·사무실 점검·커피·팀 방문을 다녀옵니다';
 document.querySelector('header').append(button);note.id='event-note';note.hidden=true;
 document.querySelector('#view').append(note);
 const actions=new Map(),boss=staff[0];
 let now=0,next=3,nextOut=2,nextBoss=8+Math.random()*8,lastBoss='',kind=0,visit=0,noticeUntil=0,priority=0;
 const idle=p=>p.team!==0&&!p.reserved&&!actions.has(p)&&!p.partner&&!dayCycle.here.has(p.name);
 const bossFree=()=>dayCycle.present(boss.name)&&!boss.reserved&&!actions.has(boss)&&!boss.partner&&!dayCycle.here.has(boss.name);
 function say(text,time=3,rank=0){
  if(now<noticeUntil&&priority>rank)return;
  priority=rank;noticeUntil=now+time;note.textContent=text;note.hidden=false
 }
 function start(p,target,type,friend=null,customPath=null){
  const path=customPath||route(p,target.x,target.standZ??target.z);
  if(!path)return false;
  if(!customPath&&target.standZ!=null&&Math.hypot(path.at(-1)[0]-target.x,path.at(-1)[1]-target.standZ)>.1)return false;
  // 인사는 바짝 붙지 않고 1.8칸 떨어져서 한다
  if(type==='인사')while(path.length>3&&Math.hypot(path.at(-2)[0]-target.x,path.at(-2)[1]-target.z)<1.8)path.pop();
  const act={type,target,friend,path,dist:0,stay:0,back:false};
  actions.set(p,act);if(friend)friend.partner=act;
  if(p===boss){button.textContent='자리로';button.classList.add('on')}
  return true
 }
 function finish(p,a){
  if(a.friend){a.friend.partner=null;a.friend.wave=0}
  p.action='';p.wave=0;p.trip=null;actions.delete(p);
  if(p===boss){button.textContent='대표 산책';button.classList.remove('on')}
 }
 // 제4의 벽 건강 멘트: 현실의 대표님께 스트레칭·물 마시기·걷기를 권한다
 const fourthWall=[
  '복도 걷기 운동 중입니다! 모니터 앞 대표님도 잠깐 일어나 허리를 쭉 펴 보시겠습니까? 🚶‍♂️',
  '저만 걸으면 반칙입니다—현실의 대표님도 1분만 일어나 스트레칭해 보십시오! 🙆‍♂️',
  '오래 앉아 계셨습니다. 물 한 잔 드시고 어깨를 가볍게 돌려 보십시오 💧',
  '잠깐 눈을 쉬고 기지개 한 번 켜십시오! 허리 펴고 다시 시작해 봅시다 💪',
  '사무실은 제가 둘러보고 오겠습니다. 대표님은 잠깐 자리에서 일어나 걸어 보십시오!'
 ];
 let wallIdx=0,inspectIdx=0;
 const nudge=()=>fourthWall[wallIdx++%fourthWall.length];
 function bossSay(text,secs=12){boss.speech=text;boss.speechUntil=now+secs}
 const toured=[]; // 대표 산책: 팀을 고르면 방문(비어 있으면 점검), 전체 화면이나 자율 행동 때는 복도 운동·사무실 점검·커피·화장실·창밖·정원·인사를 섞어 다녀온다
 function useFixture(p,type){
  const taken=new Set([...actions.values()].map(a=>a.target));
  return fixtures.filter(f=>f.type===type&&!taken.has(f)&&(f.team==null||f.team===p.team)).sort((a,b)=>Math.hypot(a.x-p.home[0],a.z-p.home[1])-Math.hypot(b.x-p.home[0],b.z-p.home[1])).slice(0,4).some(f=>start(p,f,type))
 }
 function bossGreet(onlySelected,quiet=false){
  const candidates=staff.filter(p=>p.team>0&&dayCycle.present(p.name)&&!p.reserved&&!actions.has(p)&&!p.partner&&(!onlySelected||p.team===selected));
  const teamSeen=p=>toured.findLastIndex(t=>t.team===p.team),luck=new Map(candidates.map(p=>[p,Math.random()]));
  for(const p of candidates.sort((a,b)=>teamSeen(a)-teamSeen(b)||toured.lastIndexOf(a)-toured.lastIndexOf(b)||luck.get(a)-luck.get(b))){
   const [x,z]=p.home;
   if(start(boss,{x,z},'인사',p)){toured.push(p);if(!quiet)say(p.name+' 자리로 이동합니다.',2,3);return true}
  }
  return false
 }
 function bossInspect(roomIdx=-1,manual=false){
  const list=roomIdx>0&&rooms[roomIdx]?[rooms[roomIdx]]:rooms.slice(1).filter(r=>!r.오락실);
  if(!list.length)return false;
  const r=list[roomIdx>0?0:inspectIdx++%list.length];
  if(!start(boss,{x:r.x,z:r.z,label:r.이름},'사무실 점검'))return false;
  if(manual){
   const msg=dayCycle.away?r.이름+'이 조용합니다. 혼자 둘러보고 오겠습니다. 대표님도 잠깐 스트레칭해 보십시오!':r.이름+'을 둘러보며 점검합니다.';
   say(msg,4.5,3);if(dayCycle.away)bossSay(msg,12);
  }
  return true
 }
 function bossExercise(){
  const a=boss.home[0]<0?[-14,0]:[14,0],b=[-a[0],0];
  const p1=route(boss,a[0],a[1]),p2=p1&&route(boss,b[0],b[1],false,p1.at(-1));
  if(!p1||!p2)return false;
  if(!start(boss,{x:b[0],z:b[1]},'복도 운동',null,p1.concat(p2.slice(1))))return false;
  const msg=nudge();say(msg,5.5,3);bossSay(msg,12);
  return true
 }
 const bossCue={'커피 받기':'차를 한 잔 받으러','화장실':'화장실에','정원 커피':'정원에 차 마시러','창밖 보기':'창밖을 보러','물 주기':'화분에 물을 주러','담배':'잠깐 바람 쐬러'};
 function bossRoam(manual=false){
  if(manual&&selected>0){
   if(bossGreet(true,false)||bossInspect(selected,true))return true
  }
  const pool=['복도 운동','사무실 점검','커피 받기','화장실','정원 커피','창밖 보기','물 주기','인사'];
  if(smokers.has(boss.name))pool.push('담배');
  const order=pool.sort(()=>Math.random()-.5);
  const prev=order.indexOf(lastBoss);if(prev>=0)order.push(...order.splice(prev,1));
  for(const type of order){
   if(type==='인사'){if(bossGreet(false,!manual)){lastBoss=type;return true}}
   else if(type==='복도 운동'){if(bossExercise()){lastBoss=type;return true}}
   else if(type==='사무실 점검'){if(bossInspect(-1,manual)){lastBoss=type;return true}}
   else if(useFixture(boss,type)){
    lastBoss=type;
    if(manual){
     if(Math.random()<.55){const msg=nudge();say(msg,4.5,3);bossSay(msg,12)}
     else say('대표님이 '+(bossCue[type]||type)+' 갑니다.',4.5,3);
    }
    return true
   }
  }
  return false
 }
 function visitTeam(){
  if(actions.has(boss)){actions.get(boss).back=true;return}
  if(!bossRoam(true))say('지금 이동할 곳을 찾지 못했습니다.',3,3)
 }
 button.onclick=visitTeam;
 function routine(type){
  const workers=staff.filter(idle);
  for(let k=0;k<workers.length;k++){
   const p=workers[(visit+k)%workers.length];
   if(type==='질문'){
    for(const q of workers.filter(q=>q.team!==p.team).sort((a,b)=>Math.hypot(a.home[0]-p.home[0],a.home[1]-p.home[1])-Math.hypot(b.home[0]-p.home[0],b.home[1]-p.home[1]))){
     if(start(p,{x:q.home[0],z:q.home[1]},type,q))return true
    }
   }else{
    const list=fixtures.filter(f=>f.type===type&&![...actions.values()].some(a=>a.target===f)&&(f.team==null||f.team===p.team)).sort((a,b)=>Math.hypot(a.x-p.home[0],a.z-p.home[1])-Math.hypot(b.x-p.home[0],b.z-p.home[1]));
    for(const t of list)if(start(p,t,type))return true
   }
  }
  return false
 }
 // 정원으로 나가기: 가까운 빈자리부터
 const resting=()=>[...actions.values()].filter(a=>a.target.out).length;
 function outside(p,type){
  const taken=new Set([...actions.values()].map(a=>a.target));
  return fixtures.filter(f=>f.type===type&&!taken.has(f)).sort((a,b)=>Math.hypot(a.x-p.home[0],a.z-p.home[1])-Math.hypot(b.x-p.home[0],b.z-p.home[1])).slice(0,4).some(f=>start(p,f,type))
 }
 function goOut(){
  const want=staff.find(p=>p.name===smokeNow[0]);
  if(!want||!smokers.has(want.name))smokeNow.shift();else if(idle(want)){smokeNow.shift();return outside(want,'담배')}
  const free=staff.filter(idle),p=free[Math.floor(Math.random()*free.length)];
  return !!p&&outside(p,smokers.has(p.name)&&Math.random()<.6?'담배':'정원 커피')
 }
 // 걷는 사람들의 자리와 방향. 라운지로 가는 사람(reserved)은 늘 먼저 지나간다.
 let crowd=[];
 function lookAround(){
  crowd=[];
  staff.forEach((p,id)=>{
   const a=actions.get(p);
   if(a?.pos)crowd.push({p,pos:a.pos,dir:a.dir,rank:id+1});
   else if(p.reserved&&!p.atDesk&&p.x!=null){
    const [lx,lz]=p.last||[p.x,p.z],d=Math.hypot(p.x-lx,p.z-lz);
    crowd.push({p,pos:[p.x,p.z],dir:d>.001?[(p.x-lx)/d,(p.z-lz)/d]:[0,0],rank:0})
   }
   p.last=[p.x,p.z]
  })
 }
 const faces=(b,ux,uz)=>b.dir[0]*ux+b.dir[1]*uz<-.5;
 // 같은 쪽으로 가거나 가로지르는 사람이 앞에 있으면 잠깐 기다린다.
 function blocked(p,a,dt){
  if(!a.pos||!a.back&&a.dist>=a.path.length-1)return false;
  if(a.pass>0){a.pass-=dt;return false}
  const me=staff.indexOf(p)+1,[x,z]=a.pos,[ux,uz]=a.dir;
  const wait=crowd.some(b=>{
   if(b.p===p||faces(b,ux,uz))return false;
   const dx=b.pos[0]-x,dz=b.pos[1]-z,d=Math.hypot(dx,dz);
   if(d>.95)return false;
   if(d<.4)return b.rank<me;
   return ux*dx+uz*dz>.1&&(b.rank<me||b.dir[0]*dx+b.dir[1]*dz>=-.1)
  });
  a.wait=wait?(a.wait||0)+dt:0;
  if(a.wait>2.5){a.wait=0;a.pass=1.5;return false}
  return wait
 }
 const face=(dx,dz)=>Math.abs(dx)>Math.abs(dz)?dx>0?1:3:dz>0?0:2;
 function tick(dt){
  now+=dt;
  if(now>=noticeUntil)note.hidden=true;
  if(boss.speech&&now>=boss.speechUntil)boss.speech='';
  if(dayCycle.away)dayCycle.finished.length=0;
  for(const p of staff){p.wave=0;p.trip=null;p.action='';p.coffee=p.sit=p.smoke=0;if(p.deskMug<=now)p.deskMug=0}
  if(dayCycle.finished.length){
   const p=staff.find(a=>a.name===dayCycle.finished[0]);
   if(!p)dayCycle.finished.shift();
   else if(!p.reserved&&!p.partner&&!actions.has(p)&&!dayCycle.here.has(p.name)){
    const peers=staff.filter(q=>q!==p&&idle(q)).sort((a,b)=>Math.hypot(a.home[0]-p.home[0],a.home[1]-p.home[1])-Math.hypot(b.home[0]-p.home[0],b.home[1]-p.home[1]));
    for(const q of peers)if(start(p,{x:q.home[0],z:q.home[1]},'하이파이브',q))break;
    dayCycle.finished.shift()
   }
  }
  if(!dayCycle.away&&(now>=nextOut||smokeNow.length&&idle(staff.find(p=>p.name===smokeNow[0])||staff[0]))&&resting()<5){goOut();nextOut=now+4+Math.random()*6}
  if(bossFree()&&now>=nextBoss){bossRoam(false);nextBoss=now+18+Math.random()*16}
  if(!dayCycle.away&&now>=next&&actions.size-resting()<2){
   routine(['커피 받기','출력','물 주기','창밖 보기','질문','화장실'][kind++%6]);visit+=7;next=now+12+Math.random()*5
  }
  lookAround();
  for(const [p,a] of actions){
   const {friend:q,type,path,target}=a;
   if(!dayCycle.present(p.name)||(q&&!dayCycle.present(q.name))||dayCycle.here.has(p.name)||(q&&dayCycle.here.has(q.name)&&p!==boss)){
    finish(p,a);continue
   }
   const end=path.length-1;
   const wait=blocked(p,a,dt);
   if(!wait)a.dist=Math.min(end,a.dist+dt*(a.back?-1:1)*10);
   if(a.dist<=0&&a.back){
    if(type==='커피 받기')p.deskMug=now+90;
    finish(p,a);continue
   }
   const i=Math.max(0,Math.min(end-1,Math.floor(a.dist))),k=a.dist-i;
   const [ax,az]=path[i],[bx,bz]=path[i+1],sign=a.back?-1:1;
   const there=a.dist>=end&&!a.back;
   let x=ax+(bx-ax)*k,z=az+(bz-az)*k;
   const len=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/len*sign,uz=(bz-az)/len*sign;
   // 오른쪽으로 걷고, 마주 오는 사람이 있으면 어깨가 닿지 않을 만큼 더 비킨다.
   const rx=-uz,rz=ux,ends=Math.max(0,Math.min(1,a.dist/5,(end-a.dist)/5));
   let side=.34*ends,room=1;
   if(!there)for(const b of crowd)if(b.p!==p&&(faces(b,ux,uz)||a.pass>0)){
    const dx=b.pos[0]-x,dz=b.pos[1]-z,along=dx*ux+dz*uz,across=dx*rx+dz*rz;
    if(along>-.6&&along<2.6&&Math.abs(across)<1){side=Math.max(side,Math.min(.75,across+.72));room=2}
   }
   while(side>0&&solid[node(x+rx*side,z+rz*side)]>=room)side-=.1;
   side=Math.max(0,side);
   const go=Math.min(1,dt*7);
   a.lane??=[0,0];a.lane[0]+=(rx*side-a.lane[0])*go;a.lane[1]+=(rz*side-a.lane[1])*go;
   if(!there&&solid[node(x+a.lane[0],z+a.lane[1])]<2){x+=a.lane[0];z+=a.lane[1]}
   a.pos=[x,z];a.dir=there?[0,0]:[ux,uz];
   const dir=there?face(target.x-x,target.z-z):face((bx-ax)*(a.back?-1:1),(bz-az)*(a.back?-1:1));
   p.trip=[x,z,dir];p.action=a.back?'복귀 중':type;p.step=there||wait?0:1;
   if(type==='커피 받기'&&(there||a.back)){
    p.coffee=a.back?.01:1;
    p.fill=a.stay>1.1;
    if(a.back)p.action='커피 들고 복귀 중';
    else if(a.stay>.55&&a.stay<2.85)box(target.x-.3,1.11,.55,.046,.13,.046,'#774025')
   }
   if(type==='정원 커피'){p.coffee=.01;p.fill=!a.back;p.action=a.back?'복귀 중':'정원에서 커피 한 잔'}
   if(type==='담배')p.action=a.back?'복귀 중':there?'담배 한 대':'잠깐 바람 쐬러';
   if(!there)continue;
   if(!a.stay){
    const text=type==='인사'?q.name+' · 대표님, 안녕하세요!':type==='하이파이브'?p.name+' · 업무 완료! '+q.name+' 님, 수고했습니다!':type==='질문'?p.name+' → '+q.name+' · 이 자료, 잠깐 같이 볼까요?':type==='화장실'?p.name+' · 화장실 다녀오는 중':type==='복도 운동'?nudge():type==='사무실 점검'?(target.label?target.label+' 점검 중 · 이상 없습니다!':p.name+' · 사무실 점검 중'):p.name+' · '+(p.action||type);
    if(type==='복도 운동')bossSay(text,12);
    say(text,type==='복도 운동'?5.5:3.4,q||type==='복도 운동'?3:1)
   }
   a.stay+=dt;
   if(target.out){
    if(type==='정원 커피'){p.trip=[target.x,target.z,target.face];p.sit=a.stay;p.coffee=0}
    else{
     const t=a.stay%4.2,up=Math.max(0,Math.min(1,t/.6,(2-t)/.6)),[ax,az]=target.ash,s=target.face===1?1:-1;
     p.trip=[x,z,target.face];p.smoke=1+up;
     box(ax,.06,az,.34,.72,.34,'#5b6678');box(ax,.78,az,.4,.06,.4,'#d8dde4');
     if(t>1.8)for(let j=0;j<4;j++){const u=t-1.8-j*.22;if(u>0&&u<1.8)box(x+s*(.42+u*.28),1.42+u*.55+j*.03,z+Math.sin(j*2+u)*.12,.1+u*.07,.1+u*.06,.1+u*.07,'#dfe5ea')}
    }
   }else if(q){
    q.trip=[q.home[0],q.home[1],(dir+2)%4];q.step=0;q.action=type;
    q.wave=p.wave=Math.sin(Math.min(1,a.stay/3.5)*Math.PI);
    if(type==='질문'&&!a.answered&&a.stay>2.5){say(q.name+' · 좋아요. 어느 부분부터 볼까요?',2.2,3);a.answered=true}
    if(type==='하이파이브'&&a.stay>1.35&&a.stay<2.1){
     for(let j=0;j<5;j++)box((x+q.home[0])/2+Math.cos(j*1.26)*.4,1.95+Math.sin(j*1.26)*.31,(z+q.home[1])/2,.11,.11,.11,'#ffe24e')
    }
   }else if(type==='출력'){
    box(target.x,1.58,target.z+.5+Math.min(.34,a.stay*.16),.65,.045,.57,'#fffdf1');
    box(target.x+.48,1.68,target.z+.38,.11,.09,.04,Math.sin(now*12)>0?'#34efac':'#163c50')
   }else if(type==='물 주기'){
    const u=x*.55+target.x*.45,v=z*.55+target.z*.45;
    box(u,.96,v,.36,.35,.34,'#62c8dc');
    for(let j=0;j<4;j++){const t=(now*1.5+j/4)%1;box(u+(target.x-u)*t,1.19-.58*t*t,v+(target.z-v)*t,.07,.09,.07,'#4daaf7')}
   }else if(type==='화장실'){
    p.trip=[target.outX??target.x-1.6,target.z,3];
    box(target.signX??target.x,1.76,target.signZ??target.z,.16,.16,.16,'#ef5953')
   }
   if(a.stay>(target.out?a.long??=13+Math.random()*9:type==='질문'?4.8:type==='화장실'?4.5:3.6))a.back=true
  }
 }
 return {tick,actions,route,routine}
}

function seasonDisplay(box,time){
 const season=dayCycle.season;
 for(const sign of [-1,1]){
  const x=sign*6.35,z=-sign*2.23;
  box(x,.03,z,1.2,.2,1.2,'#ac7650');
  box(x,.23,z,.2,1.75,.2,'#915b40');
  if(season===0||season===2){
   const tones=season===0?['#fa97bc','#ffd9df','#fdb4d5']:['#da542e','#f28c38','#ffbf3d'];
   for(let i=0;i<9;i++)box(x+.54*Math.cos(i*2.38),1.45+i*.1,z+.52*Math.sin(i*2.38),.93,.73,.93,tones[i%3]);
   for(let i=0;i<5;i++){
    const t=(time*.21+i/5)%1;
    box(x+Math.sin(time+i)*.33+Math.cos(i)*.93,2.1-2*t,z+Math.sin(i)*.86,.12,.065,.12,tones[i%3])
   }
   if(season===2){box(x+.4,.25,z+.42,.57,.43,.56,'#fb8526');box(x+.4,.68,z+.42,.11,.1,.1,'#59744a')}
  }else if(season===1){
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const dist=Math.abs(i)+Math.abs(j);
    if(dist<=3)box(x+i*.4,2.3-dist*.15,z+j*.4,.42,.18,.42,(i+j)%2?'#ffbe52':'#fff3c4')
   }
   for(let i=0;i<5;i++)box(x+.38*Math.cos(i*1.3),.25,z+.38*Math.sin(i*1.3),.25,.5+i*.09,.27,'#45ba7c')
  }else{
   for(let i=0;i<4;i++){
    const w=1.9-i*.39;
    box(x,.52+i*.51,z,w,.58,w,i%2?'#237465':'#1d5e56');
    for(let j=0;j<4;j++)box(x+[0,1,0,-1][j]*w*.51,.72+i*.51,z+[1,0,-1,0][j]*w*.51,.16,.16,.16,Math.sin(time*3+i+j)>0?'#fff7a4':'#ff7563')
   }
   box(x,2.63,z,.38,.38,.38,'#ffdd5f')
  }
 }
}

