const staffStatus=(()=>{
 const bubble=document.createElement('div'),head=document.createElement('b'),line=document.createElement('span');
 bubble.id='staff-bubble';bubble.hidden=true;bubble.append(head,line);
 document.querySelector('#tags').append(bubble);
 const bossBubble=document.createElement('div');
 bossBubble.id='boss-bubble';bossBubble.hidden=true;
 bossBubble.style.cssText='position:absolute;transform:translate(-50%,-100%);pointer-events:none;z-index:5;max-width:260px;padding:7px 11px;border-radius:12px;background:#1e293bf2;color:#fff7d6;border:1.5px solid #f7c756;box-shadow:0 6px 18px rgba(0,0,0,.3);font-size:12.5px;line-height:1.4;white-space:normal;word-break:keep-all';
 document.querySelector('#tags').append(bossBubble);
 let bossW=0,bossH=0;
 const action=document.createElement('strong');
 action.textContent='업무 지시하기 ↗';action.hidden=true;bubble.append(action);
 let draft=null,holdUntil=0;
 // Keep the proposal under the pointer steady as the automatic rotation advances.
 function hold(){
  if(draft)holdUntil=performance.now()+8000
 }
 bubble.onpointerenter=hold;
 bubble.onpointerdown=hold;
 bubble.onfocus=hold;
 bubble.onpointerleave=()=>{if(document.activeElement!==bubble)holdUntil=0};
 bubble.onblur=()=>{holdUntil=0};
 bubble.onclick=()=>{
  if(!draft||bubble.hidden)return;
  parent.postMessage({type:'suggestion-draft',...draft},'*');
  bubble.blur();holdUntil=0
 };
 bubble.onkeydown=e=>{
  if(!draft||!['Enter',' '].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat)bubble.click()
 };
 let jobs=null,picked='',until=0,points=[],down=null,serial=0,change=0,autoName='',idea=null,bubW=0,bubH=0;
 const people=()=>[];
 const pick=name=>{picked=name;until=performance.now()+8500};
 const scene=document.querySelector('#scene');
 scene.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
 scene.addEventListener('pointerup',e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
  const rect=scene.getBoundingClientRect();
  const dist=p=>Math.hypot(e.clientX-rect.left-p.cx,e.clientY-rect.top-p.cy);
  const hit=points.filter(p=>dist(p)<Math.max(17,scene.worldScale*.86)).sort((a,b)=>dist(a)-dist(b))[0];
  if(hit)pick(hit.name);else until=0
 });
 function update(next){
  if(JSON.stringify(jobs)!==JSON.stringify(next)){change=0;serial=0}
  jobs=next
 }
 const active=p=>jobs?.find(job=>job.name===p.name);
 function show(staff,project,selected,chat,now){
  const W=scene.clientWidth,H=scene.clientHeight;
  // 대표 머리 위를 따라다니는 제4의 벽 말풍선
  const bossActor=staff.find(p=>p.team===0);
  if(bossActor?.speech){
   const [bx,by]=project(bossActor.x,2.35,bossActor.z);
   if(bossBubble.textContent!==bossActor.speech||bossBubble.hidden){
    bossBubble.textContent=bossActor.speech;bossBubble.hidden=false;
    bossW=bossBubble.offsetWidth;bossH=bossBubble.offsetHeight
   }
   const bh=bossW/2+6;
   bossBubble.style.left=Math.max(bh,Math.min(W-bh,bx))+'px';
   bossBubble.style.top=Math.max(bossH+8,Math.min(H-8,by-6))+'px';
  }else bossBubble.hidden=true;
  points=staff.filter(p=>p.team!==0||p.name===secretary).map(p=>{
   const [cx,cy]=project(p.x,1.35,p.z);
   return {name:p.name,team:p.team,atDesk:p.atDesk,action:p.action,cx,cy}
  }).filter(p=>p.cx>0&&p.cy>0&&p.cx<W&&p.cy<H);
  if(!bubble.hidden&&draft&&now<holdUntil&&draft.room===selected&&points.some(p=>p.name===draft.name&&!active(p)))return;
  const manual=now<until&&points.find(p=>p.name===picked);
  if(!manual&&chat){bubble.hidden=true;return}
  const pool=points.filter(p=>p.atDesk&&(selected<0||p.team===selected));
  if(!pool.length&&!manual){bubble.hidden=true;return}
  if(now>=change||!pool.some(p=>p.name===autoName)){
   const working=pool.filter(active),ideas=people().filter(row=>pool.some(p=>p.name===row[0]&&!active(p)));
   idea=null;
   if(working.length&&serial%3!==2)autoName=working[serial%working.length].name;
   else if(ideas.length&&(serial%2===0||working.length)){
    idea=ideas[Math.floor(serial/2)%ideas.length];autoName=idea[0]
   }else autoName=pool[Math.floor(serial/2)%pool.length]?.name;
   serial++;change=now+6500
  }
  const p=manual||pool.find(p=>p.name===autoName);
  if(!p){bubble.hidden=true;return}
  const job=active(p),suggestion=manual?people().find(row=>row[0]===p.name):idea;
  const called=dayCycle.called&&p.name===secretary&&!job;
  const support=dayCycle.support?.get(p.name);
  const status=support|| (dayCycle.all&&!job?'전원 출근':called?'호출 대기':p.action|| (job?'작업 중':!jobs?'상태 미확인':p.atDesk?'대기 중':'휴식 중'));
  const caption=p.name+' · '+status+'';
  const message=support?(support==='브리핑 지원'?'팀 기록을 확인할 수 있도록 대기 중입니다.':'담당 업무가 시작되면 여기에 표시됩니다.'):dayCycle.all&&!job&&!suggestion?'출근했습니다. 업무 배정을 기다리고 있습니다.':called?'대표님, 부르셨습니까? 출근 브리핑을 확인해 주십시오.':job?job.task||'업무 진행 중':suggestion?suggestion[1]+' · '+suggestion[2]:!jobs?'도우미 연결을 확인해 주십시오.':p.atDesk?'지금은 배정된 일이 없습니다.':'잠시 라운지에 다녀올게요.';
  const actionable=parent!==window&&!job&&!called&&!support&&suggestion&&['해 보고 싶은 일','대표 제안'].includes(suggestion[1]);
  const changed=head.textContent!==caption||line.textContent!==message||!!draft!==!!actionable;
  if(changed){
   head.textContent=caption;line.textContent=message;
   bubble.dataset.mode=job?'work':actionable?'idea':'idle';
   draft=actionable?{name:p.name,kind:suggestion[1],text:suggestion[2],room:selected}:null;
   holdUntil=0;
   action.hidden=!draft;
   if(draft){
    bubble.tabIndex=0;bubble.setAttribute('role','button');
    bubble.setAttribute('aria-label',p.name+' 제안으로 업무 지시하기 · '+suggestion[2])
   }else{
    bubble.removeAttribute('tabindex');bubble.removeAttribute('role');bubble.removeAttribute('aria-label')
   }
  }
  const wasHidden=bubble.hidden;
  bubble.hidden=false;
  if(changed||wasHidden||!bubW){bubW=bubble.offsetWidth;bubH=bubble.offsetHeight}
  const half=bubW/2+4;
  const left=Math.max(half,Math.min(W-half,p.cx));
  const below=p.cy<bubH+scene.worldScale+12;
  bubble.classList.toggle('below',below);
  bubble.style.left=left+'px';
  bubble.style.top=(p.cy+(below?1:-1)*(.78*scene.worldScale+7))+'px';
  bubble.style.setProperty('--tip',Math.max(10,Math.min(bubW-10,p.cx-left+bubW/2))+'px')
 }
 return {show,pick,update}
})();
