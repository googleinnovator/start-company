function briefingTasks(box,items,close){
 const key='edu.brief.tasks.v1',root=document.createElement('section');
 root.className='brief-tasks';box.append(root);
 let saved={},view='할 일',undo=null,warning='';
 try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
 const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const id=r=>JSON.stringify([r.팀,r.일,r.마감||'']);
 const el=(tag,text,host=root)=>{const node=document.createElement(tag);node.textContent=text;host.append(node);return node};
 const button=(host,t,fn)=>{const b=el('button',t,host);b.type='button';b.onclick=fn;return b};
 function save(){
  try{localStorage.setItem(key,JSON.stringify(saved))}catch{warning='저장 공간을 확인해 주십시오. 변경은 이 창에만 적용됩니다.'}
  draw()
 }
 function update(r,v){
  const k=id(r);undo={k,before:saved[k],view};
  if(v)saved[k]=v;else delete saved[k];
  save()
 }
 function draft(r){
  const input=document.getElementById('aiteam-text');
  if(!input)return;
  if(input.value.trim()&&!confirm('작성 중인 명령을 이 업무로 바꾸시겠습니까?'))return;
  close();
  if(document.getElementById('aiteam-box').style.display!=='flex')document.getElementById('aiteam-btn').click();
  input.value='['+r.팀+'] '+r.일+(r.마감?' (기존 마감 '+r.마감+')':'')+'\n현재 진행 상황과 제가 결정할 일을 확인해 주세요.';
  input.focus();input.select()
 }
 function draw(){
  root.replaceChildren();
  const now=new Date(),today=date(now);now.setDate(now.getDate()+1);
  const tomorrow=date(now);
  const group=r=>saved[id(r)]==='done'?'완료':saved[id(r)]>today?'미룸':'할 일';
  const tabs=el('div','');tabs.className='brief-tabs';
  for(const name of ['할 일','미룸','완료']){
   const count=items.filter(r=>group(r)===name).length;
   const b=button(tabs,name+' '+count,()=>{view=name;draw()});
   b.setAttribute('aria-pressed',String(name===view))
  }
  if(undo)button(tabs,'↶ 실행 취소',()=>{const u=undo;undo=null;view=u.view;saved[u.k]=u.before;save()});
  el('small',warning||'체크와 미루기는 이 브라우저에 저장됩니다. 팀 원본은 ‘남은 일’에서 처리하십시오.');
  const list=items.filter(r=>group(r)===view);
  if(!list.length)el('p',view==='할 일'?'남은 브리핑 항목이 없습니다.':'표시할 항목이 없습니다.');
  for(const r of list){
   const row=el('div','');row.className='brief-task';
   const check=el('input','',row);check.type='checkbox';check.checked=view==='완료';
   check.setAttribute('aria-label',r.일+' 완료');check.onchange=()=>update(r,check.checked?'done':null);
   const content=el('div','',row);
   const due=el('small',[r.팀,r.마감||'마감 없음',view==='미룸'?saved[id(r)]+' 다시 보기':r.마감&&r.마감<today&&view!=='완료'?'기한 지남':r.마감===today?'오늘':''].filter(Boolean).join(' · '),content);
   if(r.마감&&r.마감<=today&&view==='할 일')due.style.color='var(--accent)';
   el('div',r.일,content);
   if(view!=='완료'){
    const actions=el('div','',row);
    if(view==='미룸')button(actions,'다시 보기',()=>update(r,null));
    else button(actions,'내일',()=>update(r,tomorrow));
    button(actions,'비서에게 요청',()=>draft(r))
   }
  }
 }
 draw()
}

