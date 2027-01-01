'use strict';
const $=s=>document.querySelector(s), company=window.COMPANY, live=!!(company&&(company.팀?.length||company.비서?.이름||company.개발로봇?.이름));
const teams=(live?(company.팀||[]):[]).filter(t=>t?.이름).slice().sort((a,b)=>(a.층||0)-(b.층||0));
const topFloor=live&&company.규모?.includes('작은')?1:live&&/^[23]/.test(company.규모)?Number(company.규모[0]):Math.min(6,Math.max(4,Math.max(0,...teams.map(t=>+t.층||0))+1));
const secretary=live?company.비서?.이름:'자비스';
const devBot=live?company.개발로봇:{이름:'트리봇',역할:'3두뇌 코딩 로봇 (클로드·챗GPT·제미나이)',로봇:true,옷:'#38bdf8',머리:'#cbd5e1'};
const coreStaff=[
 ...(secretary?[{이름:secretary,역할:company?.비서?.역할||'비서',옷:company?.비서?.옷||'',머리:company?.비서?.머리||'#51392d'}]:[]),
 ...(devBot?.이름?[{...devBot,로봇:true,옷:devBot.옷||'#38bdf8',머리:devBot.머리||'#cbd5e1'}]:[])
];
// 같은 방: 이름을 쓰는 소규모 팀들은 한 큰 방으로 합쳐 넓고 깔끔하게 배치한다
const grouped=[];
for(const t of teams){
 const roomName=t.방||t.이름;
 let g=grouped.find(x=>x.이름===roomName);
 if(!g){g={이름:roomName,색:t.색||'#9edcec',층:t.층||1,teams:[],직원:[]};grouped.push(g)}
 g.teams.push(t.이름);
 for(const e of (t.직원||[]))if(e?.이름)g.직원.push(e);
}
const query=new URLSearchParams(location.search),oneRoom=query.get('one')==='1',rented=Math.min(8,Math.max(1,+query.get('slot')||1))-1;
const boss={이름:company?.대표||'대표님'},crew=[...coreStaff,...grouped.flatMap(g=>g.직원)];
const bays=[];
if(oneRoom)for(let i=0;i<Math.max(1,Math.ceil(crew.length/6));i++)
 bays.push({이름:'사무실',색:'#7fb8d8',층:1,한방:true,덧칸:i>0,teams:i?[]:['대표실','비서실',...teams.map(t=>t.이름)],직원:crew.slice(i*6,i*6+6)});
const externals=(company?.외부전문가||[]).filter(e=>e?.이름);
const rooms=[
 {이름:'대표실',색:'#ffcd76',층:topFloor,가상:oneRoom,직원:[boss]}, // 사무실 하나일 때 대표 자리는 첫 칸 안에 있다
 ...(oneRoom?bays:[
 ...(coreStaff.length?[{이름:devBot?.이름?'비서·개발실':'비서실',색:'#69c6f5',층:topFloor,teams:['비서실'],직원:coreStaff}]:[]),
 ...grouped]),
 ...externals.slice(0,2).map((e,idx)=>({이름:e.회사||e.이름,색:'#ff9f6b',층:1,외부:true,extSlot:idx,직원:[{이름:e.이름,역할:e.분야||'외부 전문가',옷:'#ff8a5b'}]}))
];
// 오락실: 회사설정.js 에 오락실: false 라고 적으면 없앤다
const hasArcade=live&&company.오락실!==false;
const uniforms=['#375bbd','#f6b348','#ef5953','#199983','#a36fe4','#e8ac36','#2797da','#e06bac','#adc443','#6e64ce','#f28a42','#28b7b2','#cc4579','#5693eb','#8bba60','#9e5949','#e284be','#16849d','#e9bc56','#885ea9','#77c58b','#df6951','#4674a4','#d59ae8','#c19942','#179eab','#b85160','#859ae2','#fc946c','#628e42','#be75c1','#4bafdb','#db7093'];
// 회사 방은 모두 넓은 2×2 큰 방만 사용 (중앙 복도는 순수 통행로). 남는 칸은 정원.
const slots=[[0,0],[2,0],[4,0],[6,0],[0,4],[2,4],[4,4],[6,4]];
const outside=Math.min(2,externals.length),extraRows=Math.max(0,Math.ceil((rooms.length-(oneRoom?1:0)-outside-slots.length+outside)/4));
const cols=8,depth=6+2*extraRows,cell=5.2; // 건물 바닥: 가로 8칸 × 세로 6칸. 방이 더 많으면 앞쪽으로 넓힌다
for(let row=6;row<depth;row+=2)for(let col=0;col<8;col+=2)slots.push([col,row]);
const halls=rooms.length-(oneRoom?1:0)-outside,spare=halls+1<=slots.length-outside;
const arcadeAt=outside>1?[1,4]:!spare?[6,4]:oneRoom&&rented===4?[7,0]:[0,4]; // 5번 칸을 빌렸으면 오른쪽 위로, 방이 가득 차면 외부 전문가 옆 반 칸으로
const arcade=hasArcade&&(outside||spare)?{이름:'오락실',색:'#b06cf0',층:1,오락실:true,직원:[]}:null;
if(arcade)rooms.push(arcade);
const extSlots=[[7,4],[0,4]]; // 외부 전문가 우측 하단 절반 크기(1×2) 독립 사무실
const extPairs=new Set(externals.slice(0,2).map((_,i)=>Math.floor(extSlots[i][0]/2)*2+','+extSlots[i][1]));
const companySlots=slots.filter(([c,r])=>!extPairs.has(c+','+r)&&!(arcade&&c===Math.floor(arcadeAt[0]/2)*2&&r===arcadeAt[1]));
let shirt=2,slotIdx=0;
if(oneRoom){ // 빌린 칸 먼저, 그다음 같은 줄의 가까운 칸
 const [hc,hr]=companySlots.find(s=>s===slots[rented])||companySlots[0];
 companySlots.sort((a,b)=>(Math.abs(a[1]-hr)*9+Math.abs(a[0]-hc))-(Math.abs(b[1]-hr)*9+Math.abs(b[0]-hc)))
}
rooms.forEach((r,id)=>{
 r.people=(r.직원||[]).filter(e=>e?.이름).map(e=>({...e,옷:e.옷||uniforms[id?shirt++%uniforms.length:0]}));
 if(r.가상){r.w=r.h=0;r.col=r.row=-9}
 else if(r.외부){
  r.w=1;r.h=2;
  const [col,row]=extSlots[r.extSlot]||[7,4];
  r.col=col;r.row=row;
 }else if(r.오락실){
  r.w=1;r.h=2;[r.col,r.row]=arcadeAt;
 }else{
  r.w=2;r.h=2;
  const [col,row]=companySlots[slotIdx++];
  r.col=col;r.row=row;
 }
 r.x=(r.col+r.w/2-cols/2)*cell;
 r.z=(r.row+r.h/2-depth/2)*cell;
});
if(oneRoom){
 rooms[0].x=bays[0].x;rooms[0].z=bays[0].z;
 bays[0].모두=[rooms[0],...bays].flatMap(r=>r.people);
}
const mainRoom=r=>r.덧칸?bays[0]:r; // 여러 칸을 써도 사무실은 하나로 센다
const total=rooms.reduce((n,r)=>n+r.people.length,0);
let selected=-1;
