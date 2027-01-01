'use strict';

const message=el('message');
const maxLives=5;
const timer=el('timer');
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
function hearts(id){
  const row=el(id);
  if(!row.children.length){
    const count=id==='cover-hearts'?3:maxLives;
    for(let i=0;i<count;i++)row.append(A.heart.cloneNode());
  }
  [...row.children].forEach((img,i)=>{
    img.alt='';
    img.className=i<lives?'':'empty';
  });
}
function loseLife(){
  lives--;
  sound.play(g.state==='failed'?'crash':'wrong');
  hearts('lives');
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
  el('title').classList.toggle('retry-title',over);
  el('title').textContent=over?'아쉬워요!':'결혼합니다';
  el('hint').textContent=over?stage+'\n하트를 모두 썼어요. 다시 도전해 볼까요?':
    `${runner.name}부터 ${waiting.name}까지 길을 그려 주세요.\n손을 떼면 ${runner.subject} 달려가요!`;
  el('start').firstElementChild.textContent=over?'처음부터 다시 도전':'게임 시작';
  el('start').disabled=false;
  hearts('cover-hearts');
  coverArt(0,over);
}
let startedAt, displayedSeconds;
function showTime(ms){
  const seconds=floor(ms/1000);
  if(seconds!==displayedSeconds){
    displayedSeconds=seconds;
    timer.textContent=seconds;
  }
}
function newGame(){
  if(!playable)return;
  startedAt=performance.now();
  showTime(0);
  lives=maxLives;
  startLevel(0);
}
function canPlay(){
  return playable&&!el('play').hidden&&lives>0&&g.state!=='won';
}
function resetMovement(){
  g.travel=0;
  g.picked=[];
  g.taken=0;
}
function reset(){
  if(!canPlay())return;
  release();
  const v=LEVELS[g.index];
  g.route=pathFrom(v.start);
  resetMovement();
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
  el('dots').replaceChildren(...LEVELS.map((_,j)=>{
    const dot=document.createElement('i');
    dot.className=index===j?'active':j<index?'done':'';
    return dot;
  }));
  drawBackground(v);
  reset();
  paint(g);
}
el('start').onclick=newGame;
el('back-to-cover').onclick=()=>{
  showCover();
  el('start').focus();
};
el('ranking').onclose=()=>{if(playable)showCover();};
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
    say(`이제 ${waiting.name}에게 길을 이으세요`);
  else if(p.pickups.length)
    say(v.proposal
      ? `반지를 지나 ${waiting.name}에게 가세요`
      : '하트 '+p.pickups.length+' / '+v.items.length);
}
function down(e){
  if(!canPlay()||pointer!==null||!e.isPrimary||e.button!==0||!['ready','invalid','failed','retry'].includes(g.state))return;
  e.preventDefault();
  const v=LEVELS[g.index];
  const [x,y]=coord(e);
  if(hypot(x-v.start[0],y-v.start[1]+10)>50){
    if(g.state==='ready')
      say(`${runner.target} 누른 채로 길을 그려 주세요`);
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
    say(p.issue||`${runner.name}부터 ${waiting.name}까지 한 번에 이어 주세요`,true);
    return;
  }
  launch();
}
function launch(){
  if(!canPlay()||!g.route.finish||g.route.issue)return;
  resetMovement();
  setMode('running');
  sound.play('run');
  say(LEVELS[g.index].rabbits.length
    ? '토끼를 피해 달려요!'
    : `${waiting.name}에게 가는 중이에요`);
}
function fail(){
  setMode('failed');loseLife();say('앗, 토끼와 부딪혔어요!',true);
}
function retryButtons(){
  say('');action('같은 길로 출발',launch);action('다시 그리기',reset,true);
}
function win(){
  if(g.index===LEVELS.length-1){
    const timeMs=Math.round(performance.now()-startedAt);
    showTime(timeMs);
    document.dispatchEvent(new CustomEvent('finish',{detail:timeMs}));
  }
  setMode('won');
  sound.play('win');
  say(LEVELS[g.index].success);
  message.className='won';
}
function advance(dt){
  const v=LEVELS[g.index],p=g.route;
  g.t+=dt;
  const elapsed=g.t-g.changed;
  const finalLevel=g.index===LEVELS.length-1;
  if(!lives){
    if(elapsed>.85)showCover(true);
    return;
  }
  if(g.state==='running'){
    const speed=v.speed,to=min(g.travel+speed*dt,p.length);
    while(g.travel<to){
      g.travel=min(g.travel+2,to);
      const sampleTime=g.t-(to-g.travel)/speed;
      const hit=inspect(v,p,g.travel,sampleTime,g.taken);
      if(hit==='bunny'){fail();return;}
      if(hit==='item'){
        sound.play('pick',g.taken);
        g.picked[p.pickups[g.taken].index]=g.t;g.taken++;
        say(v.proposal?(g.taken===1?'부케를 챙겼어요!':'반지도 찾았어요!'):'하트  '+g.taken+' / '+v.items.length);
      }
    }
    if(g.travel>=p.length)win();
  }else if(g.state==='failed'&&elapsed>.85){
    resetMovement();
    setMode('retry');
    retryButtons();
  }else if(g.state==='won'&&elapsed>=(finalLevel?2.2:1.5)){
    if(finalLevel){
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
      coverArt(g.t,g.state==='over');
    }else{
      if(lives && g.state!=='end' && !(g.state==='won' && g.index===LEVELS.length-1)){
        showTime(performance.now()-startedAt);
      }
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
