(()=>{
 const stage=document.getElementById('iStage'),toggle=document.createElement('select'),win=document.createElement('iframe'),style=document.createElement('style');
 if(!stage)return;
 style.textContent='#iStage.ty{aspect-ratio:auto;height:auto;display:flex;flex-wrap:wrap;gap:6px;background:#152034;align-items:flex-start}#iStage.ty>.nametag,#iStage.ty>.lbl,#iStage.ty>canvas{visibility:hidden}#iStage.ty>.bubble{top:64px!important;left:8px!important;max-width:78%;pointer-events:none;z-index:12}#iStage.ty>#aiteam-mon,#iStage.ty>#aiteam-workmon{position:static;flex:1;max-height:145px;overflow:auto}#iStage.ty>iframe{position:relative!important;flex:0 0 100%;order:-1;height:max(510px,66vh)!important}#iStage>iframe[hidden]{display:none!important}';
 style.textContent+=`
 #inside{grid-template-columns:minmax(0,1fr) 360px;align-items:start}
 #inside>*{min-width:0}
 #inside .side{height:clamp(470px,78dvh,760px);max-height:none;overflow-wrap:anywhere}
 #inside .dates{max-height:36%;padding:9px;gap:6px}

 #inside .log{flex:1;min-height:0}
 #inside .view-switch{display:none}
 #aiteam-chat,#aiteam-box{width:min(360px,calc(100vw - 24px));right:12px;max-height:calc(100dvh - 84px)}
 #aiteam-chat{height:min(660px,78dvh)}
 #aiteam-chat select,#aiteam-box select{min-width:0}
 @media(max-width:820px){
   main{padding:8px}
   header{gap:5px;padding:8px;overflow-wrap:anywhere}
   header>*{max-width:100%}
   #inside{grid-template-columns:minmax(0,1fr);gap:8px}
   #inside .view-switch{display:flex;gap:4px;background:var(--panel);padding:4px;border-radius:10px}
   .view-switch button{flex:1;padding:9px;border:0;border-radius:7px}
   .view-switch [aria-pressed=true]{background:var(--accent);color:#161b26;font-weight:bold}
   #inside[data-pane=office]>.side,#inside[data-pane=log]>.office-pane{display:none}
   #inside .side{height:72dvh}
   #iStage.ty>iframe{height:clamp(410px,69dvh,650px)!important}
   #iStage.ty>#aiteam-mon,#iStage.ty>#aiteam-workmon{min-width:0}
   .controls{flex-wrap:wrap}
 }`;
 style.textContent+=`
 #iStage.ty>canvas,#iStage.ty>.lbl,#iStage.ty>.nametag{display:none!important}
 #iStage.ty>iframe{height:var(--office-height,70dvh)!important}
 #iStage.ty>.bubble{position:static!important;order:0;flex:1 0 100%;max-width:100%;transform:none;margin:0;font-size:14px}
 #iStage.ty>#aiteam-mon,#iStage.ty>#aiteam-workmon{order:1}
 #inside .side{height:calc(var(--office-height,78dvh) + 93px)}
 #inside .side .log{padding-bottom:68px}
 #inside .office-pane select{background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:7px;cursor:pointer}
 #inside[data-pane=log] .side{height:var(--log-height,74dvh)}
 @media(min-width:821px){#inside[data-pane=log] .side{height:calc(var(--office-height,78dvh) + 93px)}}
 `;
 style.textContent+=`
 #office-mon{display:flex;flex:1;min-width:0;flex-wrap:wrap;gap:6px;justify-content:flex-end}
 #office-mon>div{position:static;width:auto;min-width:0;max-height:none;border-width:1px;box-shadow:none;padding:4px 8px;overflow:hidden}
 #office-mon>div[style*="block"]{display:flex!important;align-items:center;gap:6px;white-space:nowrap}
 #office-mon br,#office-mon #aiteam-mon>small{display:none}
 #office-mon i{width:36px;margin:0}
 #office-mon .mon-conc{display:none}
 .controls>#aiteam-workmon{position:static;flex:1 1 300px;width:auto;min-width:0;max-height:140px;border-width:1px;box-shadow:none;padding:5px 9px;font:13px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}
 .controls>#aiteam-workmon.idle{display:none!important}
 .controls>#aiteam-workmon br{display:none}
 .controls>#aiteam-workmon .wm-row{margin:0;padding:0;border:0}
 .controls>#aiteam-workmon small{margin-right:6px}
 `;
 // 화면을 넓게: 남는 높이를 모두 쓰고, 말풍선은 사무실 위에 겹쳐서 화면이 밀리지 않게
 style.textContent+=`
 #inside{grid-template-columns:minmax(0,1fr) clamp(340px,24vw,460px)}
 #inside .dates{max-height:none;padding:8px;gap:6px}
 #iStage.ty>.bubble{position:absolute!important;top:auto!important;bottom:52px;left:8px!important;right:8px;max-width:none;z-index:12}
 @media(min-width:821px){#inside .side,#inside[data-pane=log] .side{height:var(--side-height,78dvh)}}
 @media(max-width:820px){#inside{grid-template-columns:minmax(0,1fr)}#iStage.ty>.bubble{bottom:92px}}
 `;
 style.textContent+='body.sk3 #floorSel{display:none!important}'; // 3D 화면은 아래 팀 단추로 고르니 위 선택 상자를 숨긴다
 document.head.append(style);
 const inside=document.getElementById('inside'),switcher=document.createElement('div');
 function fit(){
  if(!inside.offsetWidth)return;
  const top=inside.getBoundingClientRect().top+scrollY,high=el=>el?.offsetHeight||0;
  const site=document.getElementById('panel'),tabs=high(switcher)+(high(switcher)?8:0)+(site&&inside.contains(site)?high(site)+8:0),foot=high(document.querySelector('footer'));
  const side=innerHeight-top-tabs-foot-6;
  // 사무실 = 남은 높이 - 위 단추줄 - 아래 재생 단추줄 - 테두리
  inside.style.setProperty('--office-height',Math.max(400,side-high(stage.previousElementSibling)-high(stage.nextElementSibling)-14)+'px');
  inside.style.setProperty('--side-height',Math.max(470,side)+'px');
  inside.style.setProperty('--log-height',Math.max(330,side)+'px')
 }
 new ResizeObserver(fit).observe(document.querySelector('header'));
 new ResizeObserver(fit).observe(switcher);
 if(stage.nextElementSibling)new ResizeObserver(fit).observe(stage.nextElementSibling);
 window.addEventListener('resize',fit);
 new ResizeObserver(fit).observe(document.getElementById('panel'));

 stage.parentElement.classList.add('office-pane');
 switcher.className='view-switch';
 switcher.setAttribute('role','group');
 switcher.setAttribute('aria-label','보기 선택');
 inside.prepend(switcher);
 inside.dataset.pane='office';
 for(const [id,label] of [['office','회사'],['log','대화 기록']]){
  const button=document.createElement('button');
  button.textContent=label;
  button.setAttribute('aria-pressed',String(id==='office'));
  button.onclick=()=>{
   inside.dataset.pane=id;
   for(const item of switcher.children)item.setAttribute('aria-pressed',String(item===button));
  };
  switcher.append(button);
 }
 win.title='3D 사무실';win.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;z-index:1';win.hidden=true;
 toggle.setAttribute('aria-label','사무실 스킨');
 toggle.innerHTML='<option value="3">3D 블록</option><option value="1">2D 도트</option><option value="2">2D 평면도</option>';
 const key='edv.office.skin.v3';
 toggle.value=officeSkin();
 const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;gap:6px;padding:6px 0;flex-wrap:wrap';stage.before(bar);bar.append(toggle);
 const monitor=document.createElement('div');monitor.id='office-mon';bar.append(monitor);new ResizeObserver(fit).observe(bar);
 const talk=document.createElement('button');
 toggle.after(talk);
 const flow=document.createElement('button');flow.textContent='🔀 업무흐름도';flow.title='카드와 화살표로 일하는 순서를 그립니다';
 flow.onclick=()=>document.getElementById('aiteam-flowbtn')?.click();talk.after(flow);
 // 2D 도트에는 오락실 방이 없고, 방이 가득 찬 회사에는 3D에도 없어서 단추로도 연다
 const arcade=document.createElement('button');arcade.textContent='🕹️ 오락실';arcade.title='무료로 공개된 게임과 오픈소스 게임';
 arcade.onclick=()=>window.open('프로그램/확장팩/오락실/오락실.html','_blank');flow.after(arcade);
 // 사무실 하나에 모두 모으거나, 팀마다 층(건물)·방(평면도, 3D)으로 나눈다
 const layout=document.createElement('select');layout.setAttribute('aria-label','사무실 배치');toggle.after(layout);
 layout.onchange=()=>{officeLayout(toggle.value==='1',layout.value);window.setOneFloor?.(on,true);last=-1;if(toggle.value!=='1')load();sync()};
 function load(){ready=false;win.src='프로그램/스킨팩/index.html?one='+(officeLayout(false)==='one'?1:0)+'&slot='+(+C.사무실칸||C.단계!=='완공'&&+keep('edv.office.slot')||1)+'&rev='+Date.now()}
 talk.onclick=()=>{
  if(C.단계!=='완공')return window.aiteamChat?.(null);
  const target=document.getElementById('aiteam-btn');
  if(!target)return alert('명령 창을 불러오지 못했습니다.');
  if(document.getElementById('aiteam-box')?.style.display!=='flex')target.click();
  document.getElementById('aiteam-text')?.focus();
 };
 const secretary=()=>C.비서?.이름||'비서';
 let on=toggle.value!=='1',ready=false,last=-1;
 function send(type,data){if(ready)win.contentWindow.postMessage({type,...data},'*')}
 let busy=true,checking=false,work=null;
 let known=null,roster=[];
 // 평면도에 보일 팀별 남은 일: 건수와 마감이 가까운 두 가지 (연락처·계좌 같은 말이 든 줄은 officeDialogue.title 이 거른다)
 function todoByTeam(){
  const teams={},today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  for(const t of TODO){const g=teams[t.팀]||={n:0,items:[]};g.n++;const 일=officeDialogue.title(t.일);if(일)g.items.push({일,마감:/^\d{4}-\d\d-\d\d$/.test(t.마감)?t.마감:''})}
  const rank=t=>!t.마감?'9':t.마감>=today?t.마감:'8';
  for(const g of Object.values(teams))g.items=g.items.sort((a,b)=>rank(a).localeCompare(rank(b))).slice(0,2);
  return teams
 }
 function report(value,jobs=work,finished=[]){
  busy=value;work=jobs;send('office-busy',{busy,work,finished,roster,todo:todoByTeam()})
 }
 async function checkWork(){
  if(checking||win.hidden||toggle.value==='1'||document.hidden)return;
  checking=true;
  try{
   const response=await fetch('http://127.0.0.1:8778/',{cache:'no-store',signal:AbortSignal.timeout(2200)});
   const data=await response.json();
   if(!response.ok||!Array.isArray(data.working))throw Error('상태 미확인');
   const jobs=data.working.map(w=>({name:w.직원,task:String(w.일||'').replace(/https?:\/\/\S+|\S+@\S+|01\d[- ]?\d{3,4}[- ]?\d{4}/gi,'…').slice(0,72)}));
   const orders=Array.isArray(data.orders)?data.orders:[];
   const finished=[];
   const next=new Map();
   orders.forEach((o,i)=>{
    const key=JSON.stringify([i,o.at,o.text]);
    const old=known?.get(key);
    const names=old?.names||new Set();
    for(const w of jobs)if(w.task&&o.text?.trim().startsWith(w.task))names.add(w.name);
    if(o.상태==='끝'&&old&&old.state!=='끝'){
     const assigned=[...names].filter(n=>n!==secretary());
     finished.push(...(assigned.length?assigned:[secretary()]))
    }
    next.set(key,{state:o.상태,names})
   });
   roster=orders.filter(o=>['대기','하는 중'].includes(o.상태)).flatMap(o=>{
    if(o.담당?.length)return o.담당;
    return (C.팀||[]).filter(team=>String(o.text).includes(team.이름)).map(team=>team.이름)
   });
   known=next;
   report(!!(data.running||jobs.length||data.orders?.some(o=>['대기','하는 중'].includes(o.상태))),jobs,finished)
  }catch{roster=[];report(false,null)}
  finally{checking=false}
 }
 setInterval(checkWork,3000);
 document.addEventListener('click',e=>{
  if(e.target.closest('#briefBtn,#aiteam-chatbtn,#aiteam-send,#aiteam-chat-send')||e.target===talk)send('call-secretary',{brief:!!e.target.closest('#briefBtn')});
  if(e.target.closest('#aiteam-send')&&document.getElementById('aiteam-text')?.value.trim())report(true,[...(work||[]),{name:secretary(),task:'요청 접수 중'}])
 },true);
 function sync(){
  flow.hidden=C.단계!=='완공';arcade.hidden=flow.hidden||C.오락실===false;
  const building=toggle.value==='1';layout.hidden=!(C.팀||[]).length;
  layout.innerHTML='<option value="one">사무실 하나</option><option value="split">'+(building?'팀마다 한 층':'팀마다 방 하나')+'</option>';layout.value=officeLayout(building);
  talk.textContent=C.단계==='완공'?secretary()+'에게 명령':'💬 이어서 회사 차리기';
  requestAnimationFrame(fit);
  const active=ready&&on&&view==='inside'&&!roomAt(curFloor)?.guest;
  win.hidden=!active;stage.classList.toggle('ty',active);document.body.classList.toggle('sk3',active&&toggle.value==='3');

  if(active){report(busy);checkWork()}
  send('tycoon-visibility',{active,skin:toggle.value});
  if(active&&ready&&curFloor!==last){last=curFloor;const r=roomAt(curFloor);send('tycoon-floor',{room:r?.boss?'대표실':r?.teams[0]?.이름})}
 }
 let shown=toggle.value;
 toggle.onchange=()=>{
  // 건물에는 층이 있고 3D에는 없다. 처음 옮길 때 어떻게 옮길지 묻는다
  if(shown==='1'&&toggle.value==='3'&&C.단계==='완공'&&(C.팀||[]).length&&officeLayout(false)==='split'&&!keep('edv.office.rooms:'+C.이름)){const to=toggle.value;toggle.value=shown;return askMove(one=>{officeLayout(false,one);load();toggle.value=to;toggle.onchange()})}
  shown=toggle.value;on=toggle.value!=='1';try{localStorage.setItem(key,toggle.value)}catch{}window.setOneFloor?.(on);last=-1;sync()};
 function askMove(done){
  const box=document.createElement('dialog');box.style.cssText='max-width:420px;border:0;border-radius:12px;padding:18px;font:15px/1.5 system-ui,sans-serif;color:#1c2433;background:#fff';
  box.innerHTML='<b>3D 사무실로 어떻게 옮기시겠습니까?</b><p style="margin:8px 0">3D에는 층이 없습니다. 직원과 기록은 그대로이고, 나중에 위의 선택 상자에서 바꿀 수 있습니다.</p>';
  for(const [v,text] of [['split','층마다 방 하나씩으로 옮기기'],['one','큰 사무실 하나에 모두 모으기'],['','취소']]){
   const b=document.createElement('button');b.textContent=text;b.style.cssText='display:block;width:100%;margin-top:7px;padding:10px;border:0;border-radius:8px;font:inherit;cursor:pointer;color:'+(v?'#fff;background:#2b5cff':'#333;background:#e6e9ef');
   b.onclick=()=>{box.close();box.remove();if(v)done(v)};box.append(b)
  }
  box.addEventListener('cancel',()=>setTimeout(()=>box.remove()));document.body.append(box);box.showModal()
 }
 // 처음 안내판에서 시작 화면을 고르면 그 화면으로 맞춘다
 window.officeSkinChanged=()=>{toggle.value=shown=officeSkin();on=toggle.value!=='1';window.setOneFloor?.(on);last=-1;load();sync()};
 // 할 일·작업을 눌러 명령하기: 끝난 것이 확인된 일만 목록에서 내린다
 let loungeTask=null;
 function fillOrder(message){
  const input=document.getElementById('aiteam-text'),button=document.getElementById('aiteam-btn');
  if(!input||!button)return alert('명령 창을 불러오지 못했습니다.');
  if(input.value.trim()&&input.value!==message&&!confirm('작성 중인 명령을 이 일로 바꾸시겠습니까? 취소하면 기존 내용을 유지합니다.'))return;
  if(document.getElementById('aiteam-box')?.style.display!=='flex')button.click();
  input.value=message;input.style.height='170px';input.focus();
  const line=message.indexOf('\n');input.setSelectionRange(line+1,message.indexOf('\n',line+1));
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }
 window.openTask=({team,name,dir,project})=>fillOrder('['+team+'] '+name+'\n지금 어디까지 됐는지 확인하고, 이어서 할 수 있는 일을 해 주세요.\n(이 일이 실제로 끝난 것이 확인되면 '+
  (project?dir+'/프로젝트목록.js 에서 이 일의 상태를 "완료"로 바꾸고, 같은 일이 '+dir+'/할일목록.js 에 있으면 그 줄도 빼고 ':dir+'/할일목록.js 에서 이 줄을 빼고 ')+
  '업무일지에 한 줄 적는다. 보내기·제출·결제나 대표님 확인이 남았으면 내리지 말고 무엇이 남았는지 보고한다.)');
 function openSuggestion({name,kind,text}){
  const team=C.팀.find(t=>t.직원?.some(p=>p.이름===name))?.이름||(name===C.비서?.이름?'비서실':'');
  if(!team||!['해 보고 싶은 일','대표 제안'].includes(kind)||typeof text!=='string'||!text.trim()||text.length>160)return;
  const input=document.getElementById('aiteam-text'),button=document.getElementById('aiteam-btn');
  if(!input||!button)return alert('명령 창을 불러오지 못했습니다.');
  const message='['+team+' · '+name+'] 다음 제안을 '+name+' 담당으로 진행해 주세요.\n“'+text+'”\n결과와 확인이 필요한 사항을 보고해 주세요.';
  if(input.value.trim()&&input.value!==message&&!confirm('작성 중인 명령을 '+name+'의 제안으로 바꾸시겠습니까? 취소하면 기존 내용을 유지합니다.'))return;
  if(document.getElementById('aiteam-box')?.style.display!=='flex')button.click();
  input.value=message;
  input.style.height='136px';
  input.focus();input.setSelectionRange(message.length,message.length);
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }
 window.addEventListener('message',e=>{
  if(e.source!==win.contentWindow)return;
  if(e.data?.type==='staff-order'&&on&&!win.hidden&&C.단계==='완공'){
   const input=document.getElementById('aiteam-text'),name=String(e.data.name).slice(0,40);
   if(input&&!input.value.trim())input.value=name+'에게: ';
   talk.onclick();input?.setSelectionRange(input.value.length,input.value.length)
  }
  if(e.data?.type==='suggestion-draft'&&ready&&on&&!win.hidden)openSuggestion(e.data);
  if(e.data?.type==='lounge-visit'&&ready&&on&&!win.hidden){
   const {round,names}=e.data;
   const teams=names.map(name=>C.팀.find(t=>t.직원?.some(p=>p.이름===name))?.이름);
   const lines=officeDialogue(teams,TODO);loungeTask=lines.source&&{...lines.source,round};
   send('lounge-lines',{round,...lines})
  }
  if(e.data?.type==='lounge-command'&&loungeTask&&loungeTask.round===e.data.round)openTask(loungeTask);
  if(e.data?.type==='tycoon-fallback'){toggle.value='2';toggle.onchange()}
  if(e.data?.type==='tycoon-ready'){ready=true;last=-1;sync()}
  if(e.data?.type==='tycoon-room'&&on&&view==='inside'){
   const i=e.data.room==='대표실'?bossF:floors.findIndex(f=>f.teams.some(t=>t.이름===e.data.room));
   if(i>=0&&i!==curFloor)goFloor(i)
  }
 });
 load();stage.append(win);
 const shape=()=>JSON.stringify({...C,진행:0,지금질문:'',최근답:''}); // 질문만 바뀐 때는 3D 화면을 다시 열지 않는다
 let prev=shape();
 setInterval(()=>{const now=shape();if(prev!==now){prev=now;if(toggle.value!==officeSkin())officeSkinChanged();else{load();sync()}}},2500);
 window.addEventListener('office-view',sync);
 window.addEventListener('office-home',()=>send('tycoon-home'));
 
 sync()
})();
