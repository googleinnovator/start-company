// Read only the already loaded office lists. The lines stay in the lounge.
const officeDialogue=(()=>{
 let projects=[],visit=0;
 const recent=[],responses=[];
 window.addEventListener('office-projects',e=>{projects=e.detail});
 function title(value){
  const s=String(value||'').replace(/^[⚠️📌★\s]+/gu,'').replace(/^(중요|긴급)\s*[:：]\s*/u,'')
   .replace(/\([^()]*\)/g,'').replace(/\b[\w.-]+\.(?:html?|xlsx?|docx?|pdf|md)\b/gi,'').replace(/\s+/g,' ').trim();
  if(!s||/@|https?:|[\\\/]|01\d[- ]?\d{3,4}[- ]?\d{4}|비밀번호|개인정보|계좌|인증키|API.?키|비공개|기밀|급여|주민등록/i.test(s))return '';
  const text=s.split(/ : | 남은 일[:：]| — | → |[。;\n]/)[0].trim();
  if(text.length<=44)return text;
  const short=text.replace(/^.{1,32}계정으로 /,'').replace(/\s*\d+-\d+(?:·\d+-\d+)*/g,'').trim();
  if(short.length<=44)return short;
  const parts=short.split(/[:：,·]| 그리고 | 먼저 /).map(x=>x.trim());
  return parts.find(x=>x.length>=6&&x.length<=40)||''
 }
 function day(date){return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000}
 function distance(s,now){
  if(!/^\d{4}-\d\d-\d\d$/.test(s))return NaN;
  const d=new Date(s+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?+d/86400000-day(now):NaN
 }
 const seasons=[
  ['올해 꼭 줄이고 싶은 반복 업무가 뭘까요?','가장 자주 하는 일 세 개부터 적어 봐요.'],
  ['작년에 미뤄 둔 일을 다시 볼까요?','지금도 필요한 것만 남기고 정리해 봐요.'],
  ['봄맞이로 자료 폴더를 정리해 볼까요?','자주 여는 파일부터 이름을 맞춰 봐요.'],
  ['1분기에 들어온 문의를 다시 볼까요?','반복된 질문 세 개만 골라 짧은 안내로 만들어요.'],
  ['가정의 달엔 어떤 이야기가 좋을까요?','고객이 가족과 나눌 만한 것을 찾아봐요.'],
  ['상반기를 돌아볼 때 뭘 비교할까요?','처음 목표와 실제 결과를 나란히 놓아 보죠.'],
  ['여름휴가 전에 미리 챙길 일이 있을까요?','쉬는 동안 답할 사람부터 정해 둬요.'],
  ['하반기 계획을 한번 열어 볼까요?','날짜가 지난 것부터 고쳐 봐요.'],
  ['추석 전에 보낼 인사를 준비할까요?','받는 분마다 한 줄씩 다르게 써 보면 어때요?'],
  ['올해 가장 잘된 일이 뭐였을까요?','왜 잘됐는지 한 줄로 남겨 두죠.'],
  ['내년에 새로 해 보고 싶은 일이 있을까요?','작게 먼저 해 볼 방법부터 찾아봐요.'],
  ['올해 한 일 중 내년에도 살릴 건 뭘까요?','다시 쓸 수 있게 순서를 적어 두면 어때요?']
 ];
 const alternatives=[
  ['이번 달이 가기 전에 놓친 회신이 있을까요?','답을 기다리는 건과 우리가 답할 건을 나눠 봐요.'],
  ['다음 달 첫 주에는 뭘 미리 챙길까요?','날짜가 정해진 일부터 맞춰 보면 좋겠어요.'],
  ['요즘 각 팀에서 따로 만드는 자료가 있을까요?','공통 안내문부터 찾아서 한 곳에 모아 보면 어때요?'],
  ['이번 달에 두 번 이상 받은 질문이 있을까요?','다음 안내문 첫 줄에 그 답을 넣어 봐요.']
 ];
 const advice=[
  [/게임|체험판|플레이|앱|프로그램/,['처음 하는 사람이 설명 없이 어디까지 가는지 보면 어때요?','작은 휴대폰에서 버튼이 잘 눌리는지도 볼까요?']],
  [/로고|시안|디자인|색상|포스터/,['휴대폰 크기로 줄여도 글자가 잘 읽히는지 볼까요?','밝은 배경과 어두운 배경에 나란히 놓고 비교해 봐요.']],
  [/홍보|라이브|모집|홈페이지|신청/,['처음 보는 사람도 신청 버튼을 바로 찾을 수 있을까요?','휴대폰 첫 화면에 대상과 날짜가 보이면 좋겠어요.']],
  [/정산|입금|영수증|세금/,['날짜별로 증빙이 빠진 건 없는지 먼저 볼까요?','같은 내역이 두 번 잡히지 않았는지 대조해 봐요.']],
  [/구독|갱신|견적/,['갱신일이 가까운 곳부터 따로 표시해 볼까요?','수량과 적용 기간을 한 줄씩 대조해 보면 좋겠어요.']],
  [/연구|논문|통계|분석|보고서/,['핵심 주장 옆에 근거 자료를 붙여 보면 어때요?','결론이 달라질 만한 예외도 하나 찾아볼까요?']],
  [/실습|강의|연수|교육|교안|시험|과정|문항|급 /,['처음 배우는 분이 막힐 만한 단계에 예시를 넣어 봐요.','직접 따라 해 봐도 같은 화면이 나오는지 확인할까요?']]
 ];
 function reply(topic,team){
  const matched=advice.find(([re])=>re.test(topic))?.[1]||[];
  const specialty=[
   [/디자인|그림|영상/,'비교하기 쉽게 한 장짜리 시안으로 정리하면 어때요?'],
   [/연구|조사|분석/,'판단에 필요한 숫자 하나만 먼저 골라 볼까요?'],
   [/홍보|마케팅|콘텐츠|글/,'처음 듣는 분도 이해할 수 있게 한 문장으로 줄여 볼까요?'],
   [/교육|강의/,'실제 사용 예를 하나 넣으면 설명이 더 쉬울 것 같아요.'],
   [/영업|세일즈|고객|상담/,'고객이 가장 먼저 물어볼 질문부터 뽑아 볼까요?'],
   [/개발|프로그램|게임/,'중간에 꺼져도 이어서 할 수 있는지부터 볼까요?']
  ].find(([re])=>re.test(team||''))?.[1];
  const options=[...matched,specialty,'다른 팀이 이어받을 때 필요한 자료도 같이 적어 두면 어때요?','결정이 필요한 부분만 따로 표시해서 같이 보죠.','예전에 비슷한 작업을 한 팀에 먼저 물어볼까요?'].filter(Boolean);
  const line=options.find(v=>!responses.includes(v))||options[0];
  responses.unshift(line);responses.length=Math.min(4,responses.length);return line
 }
 const talk=(teams,tasks,now=new Date())=>{
  const n=visit++,pool=[];
  function add(kind,team,subject,days,dir){
   const label=title(subject);
   if(label)pool.push({kind,team,label,days,rank:teams.includes(team)?0:1,source:{team,name:subject,dir,project:kind==='project'}})
  }
  for(const group of projects)for(const item of group.list||[]){
   if(!item||/취소|중지|폐기|완료$|^끝|종료/.test(item.상태))continue;
   const days=distance(item.날짜,now);
   if(days>=-60&&days<=0)add('project',group.이름,item.이름,days,group.폴더+'/작업')
  }
  for(const item of tasks||[]){
   if(!item||/미룸|중지|완료|취소|보류/.test(item.상태))continue;
   const days=distance(item.마감,now);
   add(days>=0&&days<=14?'due':'task',item.팀,item.일,days,item._dir)
  }
  const seasonal=()=>{
   const i=Math.floor(n/4);
   if(i%5===0)return seasons[now.getMonth()];
   return alternatives[(i%5-1+(now.getDate()>=23?0:2))%4]
  };
  const fresh=pool.filter(t=>!recent.includes(t.label));
  const due=fresh.filter(t=>t.kind==='due').sort((a,b)=>a.days-b.days||a.rank-b.rank);
  const kind=['project','task','season','project','task','project','season','task'][n%8];
  const urgent=due.find(t=>t.days<=3&&t.rank===0);
  if(!urgent&&kind==='season')return {lines:seasonal(),first:0};
  const sorted=fresh.sort((a,b)=>a.rank-b.rank||Number(b.kind===kind)-Number(a.kind===kind)||
    (a.kind==='project'&&b.kind==='project'?b.days-a.days:0));
  const chosen=urgent||(kind==='task'&&due.find(t=>t.rank===0))||sorted[0];
  if(!chosen){recent.splice(0,Math.max(1,Math.floor(recent.length/2)));return {lines:n%5===0?seasons[now.getMonth()]:alternatives[n%4],first:0}}
  const {label,days,team}=chosen;
  recent.unshift(label);if(recent.length>18)recent.pop();
  const side=teams.indexOf(team)===1?1:0;
  const subject=(teams.includes(team)?'':(team||'회사')+'의 ')+'「'+label+'」';
  let question;
  if(chosen.kind==='due'){
   const when=days===0?'오늘':days===1?'내일':days+'일 뒤';
   question=subject+' 마감이 '+when+'예요. 마지막으로 뭘 볼까요?'
  }else if(chosen.kind==='project'){
   question=subject+['에서 다음에도 쓸 만한 게 뭘까요?', ' 얘기인데요. 한 가지만 더 다듬는다면요?', ' 기억나요? 다음엔 뭘 바꿔 볼까요?'][n%3]
  }else{
   question=subject+[' 건은 어디부터 손대면 좋을까요?', ' 건이 남았는데, 좋은 방법 없을까요?', ' 건에서 빠뜨리기 쉬운 게 뭘까요?'][n%3]
  }
  return {lines:[question,reply(label,teams[1-side])],first:side,source:chosen.source}
 }
 talk.title=title; // 평면도의 남은 일도 같은 규칙으로 거른다
 return talk
})();
