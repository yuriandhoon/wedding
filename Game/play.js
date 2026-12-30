'use strict';

const el=id=>document.getElementById(id);
const message=el('message');
const maxLives=3;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let lastTick=0, pointer=null, playable=false;
let lives=maxLives, g={};

function fit(){
  const style=document.documentElement.style;
  const cs=getComputedStyle(document.body);
  const height=innerHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
  const width=min(innerWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),height*0.61364,540);
  style.setProperty('--vh',height+'px');
  style.setProperty('--w',width+'px');
  style.setProperty('--space',max(0,min(width*.048,(height-width*1.64)/3))+'px');
}
fit();
window.addEventListener('resize',fit);
function say(text,warn=false){
  message.className=warn?'warn':'';
  if(message.textContent!==text)message.textContent=text;
}
function action(label,fn,secondary=false){
  const b=document.createElement('button');
  b.textContent=label;
  b.className=secondary?'secondary':'';
  b.onclick=fn;
  message.append(b);
}
function setMode(s){g.state=s;g.changed=g.t;}
function release(){
  const p=pointer;pointer=null;
  if(p!==null&&board.hasPointerCapture(p))board.releasePointerCapture(p);
}
function hearts(id,animate=false){
  const row=el(id);
  if(!row.children.length){
    for(let i=0;i<maxLives;i++)row.append(A.heart.cloneNode());
  }
  [...row.children].forEach((img,i)=>{
    img.alt='';
    img.className=i<lives?'':animate&&i===lives?'empty lost':'empty';
  });
  row.setAttribute('aria-label','남은 하트 '+lives+'개');
}
function loseLife(){
  lives--;
  sound.play(g.state==='failed'?'crash':'wrong');
  hearts('lives',true);
}
function screen(id){
  sound.screen(id);
  for(const s of ['cover','play','end'])el(s).hidden=s!==id;
}
function showCover(over=false){
  release();
  lastTick=0;
  if(!over)lives=maxLives;
  const stage=over?(g.index+1)+'단계 · '+LEVELS[g.index].label:'';
  g={state:over?'over':'intro',t:0};
  screen('cover');
  if(over)sound.play('lost');
  el('title').textContent=over?'아쉬워요!':'결혼합니다';
  el('hint').textContent=over?stage+'\n하트를 모두 썼어요. 다시 도전해 볼까요?':
    `${runner}부터 ${waiting}까지 길을 그려 주세요.\n손을 떼면 ${runnerSubject} 달려가요!`;
  el('start').firstElementChild.textContent=over?'처음부터 다시 도전':'게임 시작';
  el('start').disabled=false;
  hearts('cover-hearts');
  coverArt(0,over);
}
function newGame(){
  if(!playable)return;
  lives=maxLives;
  startLevel(0);
}
function canPlay(){
  return playable&&!el('play').hidden&&lives>0&&g.state!=='won';
}
function reset(){
  if(!canPlay())return;
  release();
  const v=LEVELS[g.index];
  g.route=pathFrom(v.start);
  g.travel=0;g.picked=[];g.taken=0;
  setMode('ready');say(v.help);
}
function startLevel(index){
  if(!playable||!lives||index<0||index>=LEVELS.length)return;
  lastTick=0;
  screen('play');
  g={index,t:0};
  const v=LEVELS[index];
  hearts('lives');
  el('level').textContent=(index+1)+'　'+v.label;
  el('dots').replaceChildren(...LEVELS.map((v,j)=>{
    const dot=document.createElement('i');
    dot.className=index===j?'active':j<index?'done':'';
    return dot;
  }));
  drawBackground(index,v);
  reset();
  paint(g);
}
function onBack(){
  if(!playable)return false;
  if(g.state==='intro')return false;
  if(g.state==='end'||g.state==='over'){showCover();return true;}
  if(!canPlay())return true;
  if(pointer!==null || ['invalid','failed','retry','running'].includes(g.state)){reset();return true;}
  showCover();return true;
}
window.gardenBack=onBack;
el('start').onclick=el('again').onclick=newGame;
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(window.frameElement?.exitGarden)window.frameElement.exitGarden();
    else onBack();
  }
  if(e.key.toLowerCase()==='r')reset();
});
function coord(e){
  const box=board.getBoundingClientRect();
  return [clamp((e.clientX-box.left)*408/box.width,7,401),clamp((e.clientY-box.top)*532/box.height,7,525)];
}
function append(e,last){
  const v=LEVELS[g.index],p=g.route,pt=coord(e);
  if(p.length===0&&distance(pt,v.start)<18)return;
  extendPath(p,v,pt,last);
  if(p.issue)say(p.issue,true);
  else if(p.finish)say(v.rabbits.length?'토끼를 살피고 손을 떼면 출발해요':'손을 떼면 출발해요');
  else if(v.items.length&&p.pickups.length===v.items.length)
    say(`이제 ${waiting}에게 길을 이으세요`);
  else if(p.pickups.length)
    say(g.index===3
      ? `반지를 지나 ${waiting}에게 가세요`
      : '하트 '+p.pickups.length+' / '+v.items.length);
}
function down(e){
  if(!canPlay()||pointer!==null||!e.isPrimary||e.button!==0||!['ready','invalid','failed','retry'].includes(g.state))return;
  e.preventDefault();
  const v=LEVELS[g.index];
  const [x,y]=coord(e);
  if(hypot(x-v.start[0],y-v.start[1]+10)>50){
    if(g.state==='ready')
      say(`${runnerTitle}${isJihoon?"을":"를"} 누른 채로 길을 그려 주세요`);
    return;
  }
  reset();
  pointer=e.pointerId;
  board.setPointerCapture(pointer);
  setMode('drawing');
}
function move(e){
  if(pointer!==e.pointerId)return;
  const samples=e.getCoalescedEvents?.();
  if(samples?.length)for(let point of samples)append(point,false);
  else append(e,false);
}
function cancel(e){
  if(pointer===e.pointerId)reset();
}
function up(e){
  if(e.pointerId!==pointer)return;
  append(e,true);
  release();
  const p=g.route;
  if(!p.finish||p.issue){
    setMode('invalid');
    if(p.issue)loseLife();
    say(p.issue||`${runner}부터 ${waiting}까지 한 번에 이어 주세요`,true);
    return;
  }
  launch();
}
function launch(){
  if(!canPlay()||!g.route.finish||g.route.issue)return;
  g.travel=0;g.picked=[];g.taken=0;
  setMode('running');
  sound.play('run');
  say(LEVELS[g.index].rabbits.length
    ? '토끼를 피해 달려요!'
    : `${waiting}에게 가는 중이에요`);
}
function fail(){
  setMode('failed');loseLife();say('앗, 토끼와 부딪혔어요!',true);
}
function retryButtons(){
  say('');action('같은 길로 출발',launch);action('다시 그리기',reset,true);
}
function win(){
  setMode('won');
  sound.play('win');
  say(['두 사람이 만났어요!','하트 6개를 모두 모았어요!','토끼 세 마리를 피했어요!','우리, 결혼할까요?','두 사람의 인연을 이어 주셔서 감사합니다'][g.index]);
  message.className='won';
}
function advance(dt){
  const v=LEVELS[g.index],p=g.route;
  g.t+=dt;
  const elapsed=g.t-g.changed;
  if(!lives){
    if(elapsed>.85)showCover(true);
    return;
  }
  if(g.state==='running'){
    const speed=pace[g.index],to=min(g.travel+speed*dt,p.length);
    while(g.travel<to){
      g.travel=min(g.travel+2,to);
      const sampleTime=g.t-(to-g.travel)/speed;
      const hit=inspect(v,p,g.travel,sampleTime,g.taken);
      if(hit==='bunny'){fail();return;}
      if(hit==='item'){
        sound.play('pick',g.taken);
        g.picked[p.pickups[g.taken].index]=g.t;g.taken++;
        say(g.index===3?(g.taken===1?'부케를 챙겼어요!':'반지도 찾았어요!'):'하트  '+g.taken+' / '+v.items.length);
      }
    }
    if(g.travel>=p.length)win();
  }else if(g.state==='failed'&&elapsed>.85){
    g.travel=0;g.picked=[];g.taken=0;
    setMode('retry');
    retryButtons();
  }else if(g.state==='won'&&elapsed>(g.index<3?1.55:2.2)){
    if(g.index===4){
      setMode('end');screen('end');sound.play('finale');
    }else startLevel(g.index+1);
  }else if(g.state==='invalid'&&elapsed>1.5)reset();
}
function tick(now){
  if(!document.hidden){
    const dt=lastTick?clamp((now-lastTick)/1000,0,.1):0;
    lastTick=now;
    if(g.state==='intro'||g.state==='over'){
      g.t+=dt;
      if(!reducedMotion.matches)coverArt(g.t,g.state==='over');
    }else{
      advance(dt);
      if(g.state!=='over')paint(g);
    }
  }
  requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
  lastTick=0;
  if(document.hidden&&pointer!==null)reset();
});
// Keep the browser from converting a drawing stroke to a scroll or a delayed tap.
board.addEventListener("touchstart",e=>{if(e.cancelable)e.preventDefault();},{passive:false});
board.addEventListener('pointerdown',down);
board.addEventListener('pointermove',move);
board.addEventListener('pointerup',up);
board.addEventListener('pointercancel',cancel);
board.addEventListener('lostpointercapture',cancel);
board.addEventListener('contextmenu',e=>e.preventDefault());
Promise.all([preload(),document.fonts.load('700 24px GardenTitle'),document.fonts.load('700 32px GardenInk')])
 .then(()=>{playable=true;showCover();requestAnimationFrame(tick);})
 .catch(err=>{el('hint').textContent='그림을 불러오지 못했어요. 다시 열어 주세요.';console.error(err);});

