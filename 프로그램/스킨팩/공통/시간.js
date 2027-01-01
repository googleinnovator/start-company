const dayCycle=(()=>{
 const holidays={
  '3-1':['삼일절','🇰🇷','만세'],
  '7-17':['제헌절','⚖','헌법'],
  '8-15':['광복절','🇰🇷','광복','✨'],
  '10-3':['개천절','☀','☁'],
  '10-9':['한글날','ㄱ','ㅎ','ㅏ','ㄴ','글']
 };
 const tag=document.createElement('span'),sky=document.createElement('div');
 tag.id='office-time';sky.id='holiday-sky';sky.setAttribute('aria-hidden','true');
 document.querySelector('header').append(tag);document.querySelector('#view').prepend(sky);
 let last='',jobs=[],busy=false,online=false;
 const day={away:false,phase:1,season:0,here:new Set(),finished:[],evening:false};
 const call=document.createElement('button');
 call.id='call-secretary';
 document.querySelector('header').append(call);
 const muster=document.createElement('button');
 muster.id='all-staff';document.querySelector('header').append(muster);
 const batch=company?.야간소집||0;
 let allUntil=batch;
 try{
  const saved=JSON.parse(localStorage.getItem('edu.allStaff')||'null');
  if(saved&&saved.batch===batch)allUntil=saved.until
 }catch{}
 muster.onclick=()=>{
  const next=new Date();if(next.getHours()>=18)next.setDate(next.getDate()+1);
  next.setHours(9,0,0,0);
  allUntil=day.all?0:+next;
  try{localStorage.setItem('edu.allStaff',JSON.stringify({batch,until:allUntil}))}catch{}
  check();if(day.all)choose(-1)
 };
 const stamp=Number(company?.비서?.호출시각)||0;
 let calledUntil=stamp+3600000,briefUntil=Number(company?.비서?.브리핑지원)||0,roster=[];
 try{
  const saved=JSON.parse(localStorage.getItem('edu.secretary')||'null');
  if(saved&&saved.stamp===stamp){calledUntil=saved.until;if(saved.briefUntil!=null)briefUntil=saved.briefUntil}
 }catch{}
 function summon(on=true,brief=false){
  if(!on)briefUntil=0;else if(brief)briefUntil=Date.now()+900000;
  calledUntil=on?Date.now()+3600000:0;
  try{localStorage.setItem('edu.secretary',JSON.stringify({stamp,until:calledUntil,briefUntil}))}catch{}
  check();
  if(on&&!brief&&typeof choose==='function')choose(0)
 }
 call.onclick=()=>summon(!day.called);
 window.addEventListener('message',e=>{if(e.source===parent&&day.away&&e.data?.type==='call-secretary')summon(true,e.data.brief)});
 day.summon=summon;
 function check(){
  const d=new Date(),month=d.getMonth()+1,h=d.getHours(),key=month+'-'+d.getDate();
  const minutes=String(h).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  const phase=h<6?4:h<9?0:h<12?1:h<17?2:h<19?3:4;
  const night=h<9||h>=18;
  if(company?.단계!=='완공'&&night&&allUntil<Date.now()){ // 회사를 짓는 날 밤에는 모두 남아서 불을 켜 둔다
   const next=new Date(d);if(h>=18)next.setDate(next.getDate()+1);next.setHours(9,0,0,0);allUntil=+next;
   try{localStorage.setItem('edu.allStaff',JSON.stringify({batch,until:allUntil}))}catch{}
  }
  day.all=night&&Date.now()<allUntil;
  muster.hidden=!night;
  muster.textContent=day.all?'전원 소집 해제':'전원 출근';
  muster.title=day.all?'정상 야간 근무로 복귀':'오전 9시까지 전원 출근하고 조명 켜기';
  const away=night&&!day.all;
  day.phase=phase;day.away=away;day.season=Math.floor(((month+9)%12)/3);
  day.here=new Set(jobs.map(w=>w.name));
  day.called=away&&Date.now()<calledUntil;
  call.hidden=!away||!secretary;
  call.textContent=secretary+(day.called?' 호출 해제':' 호출');
  call.title='야간에 한 시간 동안 대표실에 머뭅니다';
  day.support=new Map();
  if(night){
   if(day.called||busy||jobs.length)day.here.add(secretary);
   for(const team of teams){
    const members=team.직원||[];
    const involved=members.some(p=>day.here.has(p.이름)||roster.includes(p.이름))||roster.includes(team.이름);
    for(const p of members){
     if(day.here.has(p.이름))continue;
     if(involved||p.팀장&&day.called&&Date.now()<briefUntil){
      day.here.add(p.이름);
      day.support.set(p.이름,involved?(roster.includes(p.이름)?'배정 대기':'팀 지원 대기'):'브리핑 지원')
     }
    }
   }
  }
  const off=window.HOLIDAYS?.[d.getFullYear()+'-'+String(month).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')]?.쉬는날;
  const holiday=holidays[key]||off&&[off[0],'🎉','✨']; // 공휴일 자료에 있는 날은 모두 이름이 뜬다
  const text=minutes+' · '+(holiday?holiday[0]+' · ':'')+(day.all?'전원 출근 · 조명 켜짐':away?(day.here.size?'시간 외 근무 '+day.here.size+'명':'퇴근'):(['아침','오전','오후','노을','밤'][phase]))+(!online&&parent!==window?' · 연결 대기':'');
  if(last!==text){
   tag.textContent=text;document.body.dataset.phase=phase;
   if(sky.dataset.day!==key){
    sky.replaceChildren();sky.dataset.day=key;
    if(holiday)for(let i=0;i<12;i++){
     const chip=document.createElement('i');chip.style.left=(2+i*8.5)+'%';chip.style.animationDelay=-i*1.71+'s';
     chip.textContent=holiday[1+i%(holiday.length-1)];sky.append(chip)
    }
   }
   last=text
  }
  for(const e of document.querySelectorAll('[data-person]')){
   const off=away&&e.dataset.person!==rooms[0].people[0].이름&&!day.here.has(e.dataset.person);
   e.classList.toggle('off-duty',off);
   e.title=off?'퇴근':''
  }
 }
 day.update=data=>{
  roster=data.roster||[];jobs=data.work||[];online=Array.isArray(data.work);busy=data.busy;
  if(data.finished?.length)day.finished.push(...data.finished);
  check()
 };
 day.present=name=>!day.away||name===rooms[0].people[0].이름||day.here.has(name);
 check();setInterval(check,1000);day.check=check;
 return day
})();
