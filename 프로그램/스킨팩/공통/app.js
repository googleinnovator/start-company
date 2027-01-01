const canvas=$('#scene'),skin=$('#skin'),tags=$('#tags'),out=$('output');
$('#motto small').textContent=company?.이름||'우리 회사';$('#motto strong').textContent=company?.사훈||(company?.단계==='완공'?'':'🏗️ 짓는 중');
const fitTilt=()=>Math.max(.55,Math.min(1.16,Math.asin(Math.min(.92,canvas.clientHeight/Math.max(1,canvas.clientWidth)*.79*cols/depth))));
let manualTilt=false;
const START=.28; // 처음 보는 각도: 대표님이 고른 화면
let render,angle=START,tilt=.69,x=0,z=0,zoom=1,gx=0,gz=0,gzoom=1,dirty=true;
let targetAngle=angle,drag=null,tiltTo=null;
let newYear={active:false}; // 새해인사.js 가 채운다
$('#count').textContent=teams.length+'팀 · '+cols+'×'+depth+' · '+total+'명';
if(parent===window){
 const infoLink=document.createElement('a');
 {infoLink.href='../../index.html';infoLink.textContent='대화·명령 열기'}
 $('header').append(infoLink)
}
// 🚬 직원마다 켜고 끈다. 처음에는 모두 꺼져 있다. 메모리/휴게.js 에 저장
async function setSmoke(name,on){
 const r=await fetch('http://127.0.0.1:8778/smoke',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({직원:name,켬:on})});
 if(!r.ok)throw Error((await r.json()).error);
 if(on){smokers.add(name);smokeNow.push(name)}else smokers.delete(name)
}
// 오락실: 방이나 오락기를 누르면 게임 목록이 옆에 열린다
let arcadeBox=null;
function showArcade(on){
 if(!arcadeBox){
  if(!on)return;
  arcadeBox=document.createElement('div');arcadeBox.id='arcade-box';
  const list=document.createElement('iframe');list.title='오락실 게임 목록';list.src='../확장팩/오락실/오락실.html?v='+Date.now();
  btn('✕ 닫기',()=>showArcade(false),arcadeBox);arcadeBox.append(list);$('#view').append(arcadeBox)
 }
 arcadeBox.hidden=!on
}
function choose(i,notify=true){
 selected=i;const r=rooms[i];
 const spread=r?.한방?bays:[r],mid=k=>spread.reduce((n,b)=>n+b[k],0)/spread.length;
 gx=r?mid('x'):0;gz=r?mid('z'):0;gzoom=r?Math.max(1.1,2.45/Math.sqrt(spread.length)):1;
 [...$('nav').children].forEach((b,j)=>b.classList.toggle('on',i+1===j));
 const info=$('#info');
 info.textContent=r?r.이름+' · '+(r.한방?bays.length+'칸':r.w+'×'+r.h):'드래그 이동　휠 확대·축소　Shift + 드래그 회전　Space 전체';
 if(r)for(const person of r.모두||r.people){
  const name=document.createElement('button');name.textContent=person.이름;name.className='staff-name';name.dataset.person=person.이름;name.onclick=()=>staffStatus.pick(person.이름);
  name.style.cssText='border-left:7px solid '+person.옷+';padding-left:4px';info.append(name);
  if(!person.로봇){const puff=document.createElement('button'),paint=()=>{const on=smokers.has(person.이름);puff.textContent=on?'🚬 켬':'🚬';puff.style.opacity=on?1:.6;puff.setAttribute('aria-pressed',on);puff.title=person.이름+(on?' · 쉴 때 담배를 피웁니다. 누르면 끕니다':' · 담배 안 피웁니다. 누르면 켭니다')};puff.className='staff-name';paint();puff.onclick=()=>setSmoke(person.이름,!smokers.has(person.이름)).then(paint,()=>{$('#info').dataset.note='1';out.textContent='담배 설정을 저장하지 못했습니다. 서버실행이 켜져 있는지 봐 주십시오';setTimeout(()=>{delete $('#info').dataset.note},4000)});info.append(puff)}
 }
 showArcade(!!r?.오락실);
 if(r?.오락실&&canvas.clientWidth>900){gx+=3.2*Math.cos(targetAngle);gz-=3.2*Math.sin(targetAngle)} // 목록에 가리지 않게 방을 왼쪽으로
 if(r?.오락실)btn('🕹️ 게임 고르기',()=>showArcade(true),info);
 if(r&&!r.오락실&&notify&&parent!==window)parent.postMessage({type:'tycoon-room',room:r.이름},'*');
 if(r&&!r.외부&&!r.오락실&&live&&parent===window){let a=document.createElement('a');a.href='../../index.html?팀='+encodeURIComponent(r.teams?.[0]||r.이름);a.textContent='기존 업무 열기';info.append(a)}
 if(!$('#flat').hidden)$('#flat').querySelector('[data-room="'+Math.max(0,i)+'"]')?.scrollIntoView({block:'start',behavior:'smooth'});
 dirty=true
}
function btn(label,fn,el){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;el.append(b);return b
}
btn('전체',()=>choose(-1),$('nav'));
const labels=rooms.map((r,i)=>{
 btn(r.이름,()=>choose(i),$('nav')).hidden=!!(r.가상||r.덧칸);
 const b=btn(r.이름,()=>choose(i),tags);b.style.setProperty('--c',r.색);return b
});

const eduMeeting={active:false,seats:new Map(),slots:[[-3.05,0,1],[-1.8,-1.22,0],[.6,-1.22,0],[.6,1.22,2],[-1.8,1.22,2],[3.05,0,3],[-.6,-1.22,0],[1.8,-1.22,0],[-.6,1.22,2],[1.8,1.22,2]]}; // 가운데 탁자 의자 자리
const paintPlan=plan();choose(-1);
function mode(){
 if(skin.value==='3'&&!render)try{render=makeRenderer(canvas)}catch(err){console.error(err);skin.value='2';out.textContent='3D 블록을 못 켜서 2D 평면도로 바꿨습니다'}
 const flat=skin.value==='2';const walk=$('#outing');if(walk)walk.hidden=flat||eduMeeting.active;if($('#meeting'))$('#meeting').hidden=flat;canvas.hidden=tags.hidden=$('aside').hidden=flat;$('#flat').hidden=!flat;paintPlan();
 if(flat&&render)out.textContent='';dirty=true
}
skin.hidden=parent!==window;
skin.onchange=mode;if(!skin.hidden)mode();else canvas.hidden=true;
$('#plus').onclick=()=>gzoom=Math.min(6,gzoom*1.23);
$('#minus').onclick=()=>gzoom=Math.max(.55,gzoom/1.23);
$('#left').onclick=()=>targetAngle-=Math.PI/2;
$('#right').onclick=()=>targetAngle+=Math.PI/2;
$('#home').onclick=()=>{targetAngle=START;manualTilt=false;tilt=fitTilt();choose(-1)};

function pan(dx,dy){
 const scale=canvas.worldScale||1;
 const h=dx/scale,v=dy/(scale*Math.sin(tilt));
 const bound=(n,size)=>Math.max(-size*cell/2,Math.min(size*cell/2,n));
 x=gx=bound(x-h*Math.cos(angle)-v*Math.sin(angle),cols);
 z=gz=bound(z+h*Math.sin(angle)-v*Math.cos(angle),depth);
 dirty=true
}
canvas.onwheel=e=>{
 e.preventDefault();
 const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
 const delta=Math.max(-400,Math.min(400,e.deltaY*unit));
 gzoom=Math.max(.55,Math.min(6,gzoom*Math.exp(-delta*.0018)))
};
// 끌지 않고 오락기를 누른 것만 오락실을 연다
let lastProject=null;
function overArcade(e){
 const r=rooms.find(r=>r.오락실);if(!r||!lastProject)return false;
 const box=canvas.getBoundingClientRect(),px=e.clientX-box.left,py=e.clientY-box.top,w=r.w*cell/2-.3,h=r.h*cell/2-.3;
 const pts=[];for(const a of [-w,w])for(const b of [-h,h])for(const y of [0,2.3])pts.push(lastProject(r.x+a,y,r.z+b));
 // 방 상자의 바깥 테두리 안인지: 모든 점이 한쪽에 오는 변을 기준으로 본다
 for(const p of pts)for(const q of pts){
  const side=t=>(q[0]-p[0])*(t[1]-p[1])-(q[1]-p[1])*(t[0]-p[0]);
  if(Math.hypot(q[0]-p[0],q[1]-p[1])>1&&pts.every(t=>side(t)>=-.01)&&side([px,py])<0)return false
 }
 return true
}
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId||e.button||Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>6||!overArcade(e))return;
 const i=rooms.findIndex(r=>r.오락실);if(selected===i)showArcade(true);else choose(i)
};
canvas.onpointerdown=e=>{
 if(drag)return;
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,rotate:e.shiftKey};
 canvas.style.cursor='grabbing'
};
canvas.onpointermove=e=>{
 if(!drag){canvas.style.cursor=overArcade(e)?'pointer':'grab';return}
 if(drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.x=e.clientX;drag.y=e.clientY;
 if(drag.rotate){
  manualTilt=true;
  angle=targetAngle=angle+dx*.008;
  tilt=Math.max(.22,Math.min(1.42,tilt+dy*.006));dirty=true
 }else pan(dx,dy)
};
canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor='grab'};
window.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,textarea'))return;
 if(e.code==='KeyQ')$('#left').click();if(e.code==='KeyE')$('#right').click();if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();$('#home').click()}
});
new ResizeObserver(()=>{
 if(!manualTilt&&canvas.clientWidth&&canvas.clientHeight)tilt=fitTilt();
 dirty=true
}).observe(canvas);
let last=0,active=true,officeBusy=parent!==window,chatW=0,chatH=0;
const chatter=document.createElement('div');chatter.id='chatter';tags.append(chatter);
chatter.onclick=()=>{if(chatter.classList.contains('order'))parent.postMessage({type:'lounge-command',round:dialogue.round},'*')};
let dialogue=null;
function place(el,p){
 el.style.left=p[0]+'px';el.style.top=p[1]+'px'
}
function frame(now){
 requestAnimationFrame(frame);
 if(!active||document.hidden||canvas.hidden){last=now;return}
 const movingCam=drag||Math.abs(x-gx)+Math.abs(z-gz)+Math.abs(zoom-gzoom)+Math.abs(angle-targetAngle)>.001;
 if(now-last<(movingCam?40:66))return;
 const dt=Math.min(.15,(now-last)/1000);last=now;
 const move=Math.abs(x-gx)+Math.abs(z-gz)+Math.abs(zoom-gzoom)+Math.abs(angle-targetAngle)>.001;
 if(!dirty&&!move&&!render?.moving)return;
 dirty=false;

 const k=1-Math.exp(-dt*10);x+=(gx-x)*k;z+=(gz-z)*k;zoom+=(gzoom-zoom)*k;angle+=(targetAngle-angle)*k;
 if(tiltTo!==null){tilt+=(tiltTo-tilt)*k;if(!newYear.active&&Math.abs(tiltTo-tilt)<.003)tiltTo=null}
 const project=render(angle,tilt,x,z,zoom,dt);if(!project)return;lastProject=project;
 rooms.forEach((r,i)=>{
  const b=labels[i];b.hidden=r.가상||r.덧칸||selected>=0&&i!==selected||canvas.clientWidth<275&&selected<0;
  if(!b.hidden)place(b,project(r.x,1.7,r.z-2.65))
 });

 if(render.visit){
  const {round,names}=render.visit;render.visit=null;chatter.classList.remove('order');
  dialogue={round,names,first:0,lines:['요즘 되풀이되는 일이 있을까요?','한 번 적어 두고 같이 줄여 봐요.']};
  if(parent!==window)parent.postMessage({type:'lounge-visit',round,names},'*')
 }
 const chat=render.chat;
 chatter.hidden=!chat||chat.round!==dialogue?.round;
 if(!chatter.hidden){
  const flip=dialogue.first===1;
  const [cx,cy]=project(flip?-chat.x:chat.x,2.1,flip?-chat.z:chat.z);
  const text=dialogue.names[flip?1-chat.side:chat.side]+' · '+dialogue.lines[chat.side];
  if(chatter.textContent!==text||!chatW){chatter.textContent=text;chatW=chatter.offsetWidth;chatH=chatter.offsetHeight}
  const pad=chatW/2+6;
  const anchor=Math.max(pad,Math.min(canvas.clientWidth-pad,cx));
  chatter.hidden=cx<0||cx>canvas.clientWidth||cy<0||cy>canvas.clientHeight;
  chatter.style.setProperty('--tip',(cx-anchor)+'px');
  place(chatter,[anchor,Math.max(chatH+5,cy)])
 }
 staffStatus.show(render.staff,project,selected,!chatter.hidden||eduMeeting.active,now);
 if(!$('#info').dataset.note)out.textContent='';
}
requestAnimationFrame(frame);
window.addEventListener('message',e=>{
 if(e.source!==parent||parent===window)return;
 if(e.data?.type==='lounge-lines'&&dialogue&&dialogue.round===e.data.round){dialogue.lines=e.data.lines;dialogue.first=e.data.first;chatter.classList.toggle('order',!!e.data.source);chatter.title=e.data.source?'누르면 이 일로 명령할 수 있습니다':''}
 if(e.data?.type==='office-busy'){officeBusy=e.data.busy;staffStatus.update(e.data.work);dayCycle.update(e.data);planWork=e.data.work;planTodo=e.data.todo||{};paintPlan();dirty=true}
 if(e.data?.type==='tycoon-visibility'){
  active=!!e.data.active;dirty=true;
  if(active){
   skin.value=e.data.skin;mode();
   if(skin.value!==e.data.skin)parent.postMessage({type:'tycoon-fallback'},'*')
  }
 }
 if(e.data?.type==='tycoon-floor'&&selected>=0&&rooms[selected]?.이름!==e.data.room)choose(rooms.findIndex(r=>r.이름===e.data.room||r.teams?.includes(e.data.room)),false);
 if(e.data?.type==='tycoon-home')$('#home').click()
});
if(parent!==window)parent.postMessage({type:'tycoon-ready'},'*');
