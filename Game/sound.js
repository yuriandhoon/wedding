'use strict';
// 효과음은 미리 준비하고 배경음은 화면에 따라 불러옵니다.
const sound=(()=>{
  // 각 음원의 기본 볼륨에 곱하는 전체 배율입니다.
  const musicVolume=1, effectsVolume=1;
  const cache=new Map();
  // The invitation opens a context in its click event, before the iframe loads.
  let ctx=window.frameElement?.gardenAudio, active=null, scene='', generation=0;
  let pageAway=false;
  const muteButton=document.getElementById('mute');
  let muted=false, master;
  function output(){
    if(!master){
      master=ctx.createGain();
      master.gain.value=muted?0:1;
      master.connect(ctx.destination);
    }
    return master;
  }
  muteButton.onclick=()=>{
    muted=!muted;
    muteButton.setAttribute('aria-pressed',String(muted));
    muteButton.title=muted?'음소거 해제':'음소거';
    if(!muted)unlock();
    if(master)fade(master,muted?0:1,.008);
  };
  const hidden=()=>document.hidden||pageAway;
  function unlock(){
    if(hidden())return;
    try{
      if(!ctx)preloadEffects();
      if(!ctx)return;
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
      if(scene&&!generation)mix();
    }catch{return;}
  }
  async function decode(file){
    const response=await fetch('audio/'+file);
    if(!response.ok)throw new Error('음원을 불러올 수 없습니다. '+file);
    return ctx.decodeAudioData(await response.arrayBuffer());
  }
  function clip(file){
    if(!cache.has(file)){
      cache.set(file,decode(file).catch(()=>{
        cache.delete(file);
        return null;
      }));
    }
    return cache.get(file);
  }
  function fade(node,value,seconds){
    const t=ctx.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setTargetAtTime(value,t,seconds);
  }
  async function mix(){
    if(!ctx||ctx.state==='closed')return;
    const ticket=++generation;
    if(active){
      fade(active.gain,0,.065);
      active.src.stop(ctx.currentTime+.36);
      active=null;
    }
    const playing=scene==='play';
    const buffer=await clip(playing?'garden.mp3':'main.mp3');
    if(!buffer||ticket!==generation||ctx.state==='closed')return;
    const gain=ctx.createGain(),src=ctx.createBufferSource();
    gain.gain.value=0;
    gain.connect(output());
    src.buffer=buffer;
    src.loop=playing;
    src.connect(gain);
    src.onended=()=>{
      gain.disconnect();
      if(active?.src===src)active=null;
    };
    active={src,gain};
    src.start();
    fade(gain,musicVolume*(playing ? .53 : .6),.05);
  }
  const cues={
    tap:['tap',.29,1.08], run:['tap',.35,1.38],
    pick:['pick',.46,1], crash:['bump',.25,.73],
    wrong:['miss',.35,.92], lost:['miss',.27,.62],
    win:['pass',.32,1], finale:['pick',.31,.8]
  };
  function preloadEffects(){
    if(!ctx){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try{ctx=new Context();}catch{return;} // 첫 터치에서 다시 시도합니다.
    }
    for(const [key] of Object.values(cues))clip(key+'.wav');
  }
  preloadEffects();
  async function play(cue,number=0){
    if(!ctx||muted||hidden())return;
    const [key,level,rate]=cues[cue];
    const buffer=await clip(key+'.wav');
    if(!buffer||muted||hidden()||ctx.state==='closed')return;
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=buffer;
    src.playbackRate.value=rate*(cue==='pick'?[1,1.12,1.25,1.33,1.5,1.67][number%6]:1);
    gain.gain.value=effectsVolume*level;
    src.connect(gain);gain.connect(output());
    src.start();
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button||button===muteButton)return;
    unlock();
    if(!button.closest('#message'))play('tap');
  },true);
  document.addEventListener('pointerdown',e=>{
    if(e.target.closest('#mute'))return;
    if(!ctx||ctx.state!=='running')unlock();
  },true);
  function visibility(){
    if(!ctx)return;
    if(hidden())ctx.suspend().catch(()=>{});
    else unlock();
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',()=>{pageAway=true;visibility()});
  window.addEventListener('pageshow',()=>{pageAway=false;visibility()});
  return {
    play,
    screen(id){if(scene!==id){scene=id;mix()}}
  };
})();
