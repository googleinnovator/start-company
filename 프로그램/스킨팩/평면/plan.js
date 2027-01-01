// 2D 평면도: 방마다 직원이 지금 하는 일, 하고 싶은 일, 남은 일을 글로 보여 준다.
let planWork=null,planTodo={};
function plan(){
 const put=(tag,cls,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;parent.append(e);return e};
 const set=(e,text)=>{if(e.textContent!==text)e.textContent=text;e.hidden=!text};
 const cards=rooms.flatMap((r,i)=>{
  if(r.가상||r.덧칸)return [];
  const card=put('section','room',$('#flat'));card.style.setProperty('--c',r.색);card.dataset.room=i;if(r.한방)card.classList.add('open');
  const title=put('button','title',card);title.onclick=()=>choose(i);
  put('b','',title).textContent=r.이름;
  const count=put('small','',title);
  if(r.오락실){const go=put('button','line',put('div','who',card));go.textContent='🕹️ 누르면 게임 목록이 열립니다';go.onclick=()=>choose(i)}
  const people=(r.모두||r.people).map(p=>{
   const row=put('div','who',card),name=put('button','name',row),state=put('em','',row),line=put('button','line',row);
   name.textContent=p.이름;name.dataset.person=p.이름;name.style.borderLeft='7px solid '+p.옷;
   if(parent!==window&&p!==rooms[0].people[0]&&!r.외부){name.title='누르면 '+p.이름+'에게 명령합니다';name.onclick=()=>parent.postMessage({type:'staff-order',name:p.이름},'*')}else name.disabled=true;
   line.onclick=()=>{if(row.idea)parent.postMessage({type:'suggestion-draft',name:p.이름,kind:row.idea[1],text:row.idea[2]},'*')};
   return {name:p.이름,row,state,line}
  });
  return {r,count,people,todo:put('ul','',card)}
 });
 function paint(){
  if($('#flat').hidden)return;
  for(const {r,count,people,todo} of cards){
   const keys=r.teams?.length?[r.이름,...r.teams]:[r.이름];
   const items=keys.flatMap(k=>planTodo[k]?.items||[]);
   const n=keys.reduce((s,k)=>s+(planTodo[k]?.n||0),0);
   set(count,n?'남은 일 '+n+'건':'');
   for(const {name,row,state,line} of people){
    const boss=name===rooms[0].people[0].이름,job=planWork?.find(j=>j.name===name),off=!job&&!dayCycle.present(name);
    const idea=!job&&!off&&!boss&&window.officeSuggestions?.lines?.find(l=>l[0]===name);
    const support=dayCycle.support?.get(name);
    row.dataset.mode=job?'work':off?'off':'idle';
    set(state,off||boss?'':job?'작업 중':support||(dayCycle.called&&name===secretary?'호출 대기':planWork?'대기 중':'상태 미확인'));
    set(line,job?job.task||'업무 진행 중':idea?idea[1]+' · '+idea[2]:'');
    row.idea=idea&&parent!==window&&['해 보고 싶은 일','대표 제안'].includes(idea[1])?idea:null;
    line.disabled=!row.idea;line.title=row.idea?'누르면 이 일로 명령할 수 있습니다':''
   }
   const texts=items.map(t=>(t.마감?t.마감.slice(5).replace('-','/')+' · ':'')+t.일);
   if(todo.dataset.now!==texts.join('\n')){
    todo.dataset.now=texts.join('\n');todo.replaceChildren();
    for(const t of texts)put('li','',todo).textContent=t
   }
   todo.hidden=!texts.length
  }
 }
 setInterval(paint,1000);
 return paint
}
