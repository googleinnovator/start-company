'use strict';
const $=s=>document.querySelector(s), company=window.COMPANY, live=!!company;
const teams=(company?.팀||[]).filter(t=>t?.이름);
const topFloor=live&&company.규모?.includes('작은')?1:live&&/^[23]/.test(company.규모)?Number(company.규모[0]):Math.min(6,Math.max(4,Math.max(...teams.map(t=>+t.층||0))+1));
const secretary=company?.비서?.이름||'';
const rooms=[{이름:'대표실',색:'#ffcd76',층:topFloor,직원:[{이름:company?.대표||'대표님'}]},...teams];
const cols=8,depth=6+2*Math.max(0,Math.ceil((teams.length-9)/4)),cell=5.2; // 건물 바닥: 가로 8칸, 세로는 팀이 9개를 넘으면 늘어난다
const uniforms=['#375bbd','#f6b348','#ef5953','#199983','#a36fe4','#e8ac36','#2797da','#e06bac','#adc443','#6e64ce','#f28a42','#28b7b2','#cc4579','#5693eb','#8bba60','#9e5949','#e284be','#16849d','#e9bc56','#885ea9','#77c58b','#df6951','#4674a4','#d59ae8','#c19942','#179eab','#b85160','#859ae2','#fc946c','#628e42','#be75c1','#4bafdb','#db7093'];
const slots=[[0,0],[2,0],[4,0],[6,0],[0,4],[2,4],[4,4],[6,2],[6,4]]; // 위 4 · 아래 3 · 대표실 맞은편 1 · 마지막은 다음 팀 자리
for(let row=6;row<depth;row+=2)for(let col=0;col<8;col+=2)slots.push([col,row]); // 열째 팀부터는 앞쪽으로 넓힌다
let shirt=2;
const ordered=rooms.slice(1).sort((a,b)=>Number(b.직원.length>3)-Number(a.직원.length>3));
rooms.forEach((r,id)=>{
 r.people=(r.직원||[]).filter(e=>e?.이름).map(e=>({...e,옷:uniforms[id?shirt++%uniforms.length:0]}));
 if(!id&&secretary)r.people.push({이름:secretary,옷:uniforms[1],머리:'#51392d'});
 r.w=r.people.length<=3?1:2;
 r.h=2;
 const [col,row]=id?slots[ordered.indexOf(r)]||[0,6+(id-slots.length-1)*2]:[0,2];
 r.col=row===2&&id?cols-r.w:col;r.row=row;
 r.x=(r.col+r.w/2-cols/2)*cell;
 r.z=(row+r.h/2-depth/2)*cell;
});
const total=rooms.reduce((n,r)=>n+r.people.length,0);
let selected=-1;
