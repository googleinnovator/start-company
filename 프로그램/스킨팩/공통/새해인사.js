// 새해 인사: 3D 블록에서 직원 모두가 건물 앞에 모여 정면을 보고 인사한다.
// 버튼은 12/20~2/10에 보이고, 1/1~1/7에는 하루에 한 번 화면을 열 때 저절로 나온다.
newYear=(()=>{
 const button=document.createElement('button'),sign=document.createElement('div'),LONG=10.5,span=Math.ceil((total-1)/3)*1.38+1.2; // span: 석 줄로 섰을 때 한 줄 너비
 button.id='new-year';button.textContent='🎊 새해 인사';button.title='직원 모두가 정면을 보고 새해 인사를 합니다';
 sign.id='new-year-sign';sign.hidden=true;
 document.querySelector('header').append(button);document.querySelector('#view').append(sign);
 const show={active:false,t:0,tilt:.4};
 const day=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()]};
 show.season=()=>{const [,m,d]=day();return m===12&&d>=20||m===1||m===2&&d<=10};
 show.start=()=>{
  if(show.active)return show.stop();
  if(eduMeeting.active||!render||canvas.hidden)return;
  choose(-1);
  const [y,m]=day(),W=canvas.clientWidth,H=canvas.clientHeight,wide=cols*cell+.5,deep=depth*cell+.5;
  const base=Math.min(W/(wide+1),H/(deep*Math.sin(show.tilt)+4),W/9,H/9);
  gx=0;gz=16.4;gzoom=Math.min(W/(span+.7),H/8.2)/base;targetAngle=0;tiltTo=show.tilt;
  sign.replaceChildren(...[[(m>6?y+1:y)+'년','small'],['새해 복 많이 받으세요~','strong'],[(company?.이름||'우리 회사')+' 직원 일동','small']].map(([text,tag])=>{const e=document.createElement(tag);e.textContent=text;return e}));
  show.t=0;show.active=true;sign.hidden=false;tags.style.visibility='hidden';button.classList.add('on')
 };
 show.stop=()=>{
  if(!show.active)return;
  show.active=false;sign.hidden=true;tags.style.visibility='';button.classList.remove('on');
  targetAngle=START;manualTilt=false;tiltTo=fitTilt();choose(-1)
 };
 const ease=(a,b)=>{const k=Math.max(0,Math.min(1,(show.t-a)/(b-a)));return k*k*(3-2*k)};
 // 직원 자리와 동작: 비서가 앞줄 가운데, 뒷줄일수록 한 단씩 높다
 show.pose=(staff,box,dt)=>{
  show.t+=dt;
  if(show.t>LONG)return show.stop();
  const t=show.t,crew=staff.filter(p=>p!==staff[0]),lead=crew.findIndex(p=>p.name===secretary),size=Math.ceil(crew.length/3);
  const first=crew.length-2*size;
  if(lead>=0)crew.splice(Math.floor(first/2),0,...crew.splice(lead,1));
  box(0,.0,20.4,span+1,.05,6.4,'#b8323f');
  for(const r of [1,2])box(0,.05,20.9-r*1.45,span+.4,r*.62,1.45,r===1?'#d9a441':'#c48a2f');
  crew.forEach((p,i)=>{
   const r=i<first?0:i<first+size?1:2,n=r?size:first,j=r?(i-first)%size:i;
   const x=(j-(n-1)/2)*1.38,hop=.42*Math.max(0,Math.sin((t-.5-Math.abs(x)*.09)*4.6))*(t<1.9||t>7.2?1:0);
   p.trip=[x,[21.6,19.45,18][r],0,r*.62+hop];p.step=0;p.coffee=p.sit=p.smoke=0;p.action='인사';
   p.bow=ease(2.2,2.9)-ease(4,4.7);
   p.wave=ease(5,5.5)-ease(9.6,10.2)
  });
  const paper=['#ffd45e','#ff7f8f','#6fd6c2','#8fb7ff','#ffffff'];
  for(let i=0;i<70;i++){
   const fall=(t*.23+i*.618)%1;
   box(Math.sin(i*12.9)*8.6+Math.sin(t*2+i)*.3,7.2*(1-fall),17+(i*.37)%5.6,.14,.05,.14,paper[i%5])
  }
 };
 button.onclick=show.start;
 canvas.addEventListener('pointerdown',show.stop);
 setInterval(()=>{
  button.hidden=!show.season()||canvas.hidden||eduMeeting.active;
  if(canvas.hidden)show.stop();
  const [y,m,d]=day(),key=[y,m,d].join('-');
  if(m!==1||d>7||show.active||!active||document.hidden||button.hidden||!render)return;
  try{if(localStorage.getItem('edu.newYear')===key)return;localStorage.setItem('edu.newYear',key)}catch{return}
  show.start()
 },1000);
 return show
})();
