'use strict';
const A={}, background=document.createElement('canvas');
let q;
const sand='#fff9eb',coffee='#523221',coral='#df4e49',dark='#ad3b37',red='#e14c49',cream='#fffdf7';
const serif='GardenTitle,serif',sans='system-ui',en='Arial,sans-serif',pen='GardenInk';
function use(c){
 q=c.getContext('2d');
 q.setTransform(2,0,0,2,0,0);
 q.imageSmoothingEnabled=true;
}
async function preload(){
 const images='arch blossom bouquet branch-left branch-right bunny bush field heart hop hug petal pond rays ring rose tulip'.split(' ');
 const poses=['idle','fall','run-1','run-2','run-3','run-4'];
 images.push(waiting.wait,waiting.greet,runner.greet,runner.proposal||waiting.proposal,
   ...poses.map(pose=>runner.prefix+pose));
 await Promise.all(images.map(id=>new Promise((resolve,reject)=>{
  const image=A[id]=new Image();
  image.onload=resolve;image.onerror=reject;
  image.src='art/'+id+'.webp';
 })));
}
function stack(f){q.save();f();q.restore()}
function alpha(a,f){if(a>.001)stack(()=>{q.globalAlpha*=clamp(a);f()})}
function rect(x,y,w,h,r,color){
 q.beginPath();q.roundRect(x,y,w,h,r);q.fillStyle=color;q.fill();
}
function dot(x,y,w,c,h=w){if(w>0&&h>0){q.beginPath();q.ellipse(x,y,w,h,0,0,2*PI);q.fillStyle=c;q.fill()}}
function line(L,color,sw=2,dash=[]){q.beginPath();q.lineJoin=q.lineCap='round';q.lineWidth=sw;q.setLineDash(dash);q.strokeStyle=color;for(let i=0;i<L.length;i++)i?q.lineTo(...L[i]):q.moveTo(...L[i]);q.stroke();q.setLineDash([])}
function txt(str,x,y,size,col,font=sans){
 q.save();q.font='bold '+size+'px '+font;q.fillStyle=col;
 q.textAlign='center';q.textBaseline='alphabetic';q.fillText(str,x,y);q.restore();
}
function pic(k,x,y,w,h,flip=false,ang=0,foot=false){
 let m=A[k];if(!m)throw k
 w=w||h*m.width/m.height;h=h||w*m.height/m.width
 q.save();q.translate(x,y);if(ang)q.rotate(ang);if(flip)q.scale(-1,1);q.drawImage(m,-w*.5,-h*(foot?1:.5),w,h);q.restore()
}
function shade(x,y,w,h,opacity=.18){dot(x,y,w,'rgba(99,69,24,'+opacity+')',h)}
function spark(x,y,r,col){
 q.beginPath();q.moveTo(x,y-r);q.quadraticCurveTo(x+.05*r,y-.04*r,x+.8*r,y);q.quadraticCurveTo(x+.05*r,y+.04*r,x,y+r);q.quadraticCurveTo(x-.05*r,y+.04*r,x-.8*r,y);q.quadraticCurveTo(x-.05*r,y-.04*r,x,y-r);q.fillStyle=col;q.fill()
}
function drawBackground(v){
 background.width=816;background.height=1064;
 use(background);

 pic('field',204,266,408,532,v.mirror)
 // Keep the timer clear of the two buds at the top of either field orientation.
 const grass=document.createElement('canvas')
 grass.width=144;grass.height=72
 const patch=grass.getContext('2d')
 patch.drawImage(background,336,64,144,72,0,0,144,72)
 patch.globalCompositeOperation='destination-in'
 patch.translate(72,10)
 patch.scale(72,54)
 const fade=patch.createRadialGradient(0,0,0,0,0,1)
 fade.addColorStop(.7,'#000')
 fade.addColorStop(1,'transparent')
 patch.fillStyle=fade
 patch.fillRect(-1,-1,2,2)
 q.drawImage(grass,168,0,72,36)
 if(v.arch)pic('arch',...v.arch)
 for(let [key,x,y,w] of v.props){
  let h=A[key].height*w/A[key].width
  shade(x,y+h*.37,w*.45,h*.17,.145)
  pic(key,x,y,w)
 }
 function paw(x,y){
  dot(x,y,2.12,'#875a3355',1.9);dot(x-1,y-3,1.2,'#875a3355');dot(x+2,y-3,1.3,'#875a3355')
 }
 for(const lane of v.rabbits){
  if(lane.around!==undefined){
   for(let j=0;j<20;j++){
    const a=j*PI/10,[x,y]=orbit(lane,v.props,a);
    stack(()=>{q.translate(x,y+12);q.rotate(atan2(lane.ry*cos(a),-lane.rx*sin(a)));paw(0,0)})
   }
  }else{
   const [z,,,xs=26,xe=385]=lane;
   for(let x=xs;x<xe;x+=18)paw(x,z+13+1.5*sin(x/21))
  }
 }
 use(board)
}
function sprinkle(t,count=13){
 for(let j=0;j<count;j++){
 let x=(43*j+16*sin(j+t*1.8)+49*t+480)%484-37,y=(j*155+45*t+j*j*2+45)%585-25
 alpha(.76,()=>pic('petal',x,y,7+j%5,4+4*abs(cos(j+t*2.3)),false,1.5*t+j))
 }
}

function pathLine(g){
 const {route:p,state,travel,t}=g;
 if(!p||p.length<3)return;
 const progress=state==='failed'?0:travel;
 const {points,lengths}=p;
 let pts=points;
 if(progress>0){
  const split=segmentEnd(lengths,progress);
  const here=at(p,progress,split);
  line([...points.slice(0,split),here],'#ce675984',4,[6,9]);
  if(progress>=p.length)return;
  pts=[here,...points.slice(split)];
 }
 const [x,y]=points[points.length-1];
 line(pts,'#fffcedd9',8.25,[10,11]);
 line(pts,red,5.5,[10,11]);
 if(p.issue){
  dot(x,y,12,'#ab3633');
  line([[x-4,y-4],[x+4,y+4]],cream,2.6);line([[x+4,y-4],[x-4,y+4]],cream,2.6);
 }else if(p.finish && p.length-progress>22){
  if(p.arrowAngle===undefined){
   const [X,Y]=at(p,p.length-18);
   p.arrowAngle=atan2(y-Y,x-X);
  }
  stack(()=>{q.translate(x,y);q.rotate(p.arrowAngle);let a=1+.07*sin(t*8);q.scale(a,a);
   line([[-8,-8],[3,0],[-8,8]],'#fffdf1',9);line([[-8,-8],[3,0],[-8,8]],red,6);
  });
 }else if(state==='drawing'){
  dot(x,y,8,cream);dot(x,y,5,coral);
 }
}
function bloom(t,x,y,amount=11){
 if(t<0||t>1.08)return
 for(let k=0;k<amount;k++){
 let a=k*PI*2/amount-PI/2,r=(22+44*(1-(1-t)**2))*(1+(k%4)/4)
 alpha(1-smooth((t-.32)/.65),()=>{let X=x+cos(a)*r,Y=y+sin(a)*r+t*25;if(k%3===0)spark(X,Y,7,'#fffbda');else pic(k%2?'petal':'blossom',X,Y,8+k%6,0,false,1+a+t*5)})
 }
}
function indicator(x,y,t){
 let r=(t*1.3)%1;alpha(1-r,()=>{q.beginPath();q.arc(x,y,24+r*22,0,2*PI);q.lineWidth=3;q.strokeStyle='#ea5e45';q.stroke()})
}
function pickup(o,index,t,blocked,picked,marked){
 let [k,x,y]=o
 let df=picked===undefined?-1:(t-picked)*1.4,heart=k==='heart'
 let h=(heart?33:42)+1.3*sin(t*4)
 function render(x,y,s=1){
  stack(()=>{
   q.shadowColor='#fffef3';q.shadowBlur=6;pic(k,x,y,0,h*s)
  })
  if(!heart){dot(x+15,y+14,8.8,blocked?'#a69077':'#ad6642');txt(''+(index+1),x+15,y+18,11,'#fff9ee',en)}
 }
 if(df<0){
  shade(x,y+13,13,3,.12)
  alpha(blocked?.64:1,()=>render(x,y-4+2*sin(t*4)))
  if(marked){
   dot(x+10,y+8,8.4,'#477646');line([[x+6,y+8],[x+9,y+11],[x+14,y+5]],cream,2);
  }else if(!blocked)spark(x+16,y-20,5+2*sin(t*6),'#fff')
 }else if(df<.46){
  alpha(1-df/.46,()=>render(x,y-5-68*df,1-.65*df))
  bloom(df*2.1,x,y,7)
 }
}
function nameTag(x,y,s,fill){
 rect(x-18,y-10,36,19,9.5,fill)
 txt(s,x,y+4,11,cream,sans)
}

// 만남 장면에서 두 사람이 바라보는 방향을 기준으로 그림을 뒤집습니다.
function drawGreeting(person,x,y,left,bob,v){
 if(v.proposal && person.proposal){
  pic(person.proposal,x+(left?-4:4),y,0,61,left,0,true);
 }else{
  pic(person.greet,x,y+bob*.5,0,person.greetHeight,person.greetLeft!==left,0,true);
 }
}

function drawWaiting(v,x,y,t,bob,arrived){
 shade(x,y+20,18,4);
 if(arrived)return drawGreeting(waiting,x,y+21,!v.mirror,bob,v);
 pic(waiting.wait,x,y+21+bob*.5,0,70,v.mirror,0,true);
 if(!v.hug){
  const wave=sin(t*5);
  pic('rays',x+(v.mirror?23:-23),y-45+wave,14+1.2*wave,0,v.mirror,v.mirror ? .26 : -.26);
 }
}

function drawFall(x,y){
 shade(x,y+1,22,4);
 pic(runner.prefix+'fall',x,y+4,0,runner.fallHeight,false,0,true);
 pic('rays',x-20,y-46,19);
 const a=x+33,b=y-19;
 dot(a,b,12,coral);
 line([[a-4,b-4],[a+4,b+4]],cream,3);
 line([[a+4,b-4],[a-4,b+4]],cream,3);
}

function drawRunner(g,v,x,y,bob,arrived){
 const {route,travel}=g;
 if(g.state==='failed')return drawFall(x,y);
 if(travel<=0){
  shade(x,y+1,20,4);
  return pic(runner.prefix+'idle',x,y+3+bob*.45,0,73,v.faceLeft,0,true);
 }
 if(arrived){
  shade(x,y+1,23,4);
  return drawGreeting(runner,x,y+2,!!v.mirror,bob,v);
 }
 const [x0,y0]=at(route,travel-10), [x1,y1]=at(route,travel+10);
 const dx=x1-x0,dy=y1-y0;
 const left=abs(dx)<2?at(route,travel+18)[0]<x:dx<0;
 const angle=clamp(atan2(dy,abs(dx))*.19,-.23,.23)*(left?-1:1);
 const step=travel/18.7, lift=abs(sin(step*PI/2))*2.4;
 shade(x,y+1,19,4);
 pic(runner.prefix+'run-'+(1+floor(step)%4),x,y+3-lift,0,69,left,angle,true);
 if(v.proposal && g.taken>0){
  pic(g.taken===2?'ring':'bouquet',x+(left?-16:16),y-26-lift,0,19);
 }
}

function drawCelebration(t,x,y){
 if(t<0)return;
 const rise=smooth(t/.22);
 if(rise>0)pic('heart',x,y-46-rise*19+sin(t*6)*1.2,23*rise);
 bloom(t,x,y-29,15);
}

function players(g,v){
 const arrived=g.state==='won', elapsed=arrived?g.t-g.changed:0;
 const side=v.mirror?-1:1, bob=1.35*sin(g.t*4.8);
 let [bx,by]=v.goal;
 const mid=bx-28*side;
 if(v.hug && elapsed>=.37){
  shade(mid,by+20,34,5);
  pic('hug',mid,by+21,0,80,runner.flipHug,0,true);
 }else{
  let [x,y]=at(g.route,g.travel);
  if(arrived){
   const approach=smooth(elapsed/.22);
   x=mix(x,bx-56*side,approach);
   y=mix(y,by,approach);
   if(v.hug){
    const close=smooth((elapsed-.02)/.37);
    x=mix(x,mid-14,close);
    bx=mix(bx,mid+14,close);
   }
  }
  drawWaiting(v,bx,by,g.t,bob,arrived);
  drawRunner(g,v,x,y+22,bob,arrived);
  if(v.showNames && g.state==='ready'){
   nameTag(v.start[0],v.start[1]-64,runner.name,runner.color);
   nameTag(bx,by+37,waiting.name,waiting.color);
  }
 }
 if(arrived)drawCelebration(elapsed-(v.hug ? .3 : 0),mid,by);
}

function paint(g){
 if(g.state==='end'){use(ending);finale(g.t-g.changed);return;}
 use(board);
 const v=LEVELS[g.index];
 q.drawImage(background,0,0,408,532);
 sprinkle(g.t);
 pathLine(g);
 for(const [j,lane] of v.rabbits.entries()){
  let [x,y,rev,a,ground]=rabbit(lane,g.t,j,v.props);
  shade(x,ground+13,14,3.7,.16);
  pic(a>.42?'hop':'bunny',x,y,0,a>.42?28:32,rev);
 }
 const preview=['drawing','invalid'].includes(g.state), count=preview?g.route.pickups.length:g.taken;
 v.items.forEach((o,j)=>{
   const marked=preview&&g.route.pickups.some(item=>item.index===j);
   pickup(o,j,g.t,o[0]==='ring'&&count===0,g.picked[j],marked);
 });
 if(g.state==='ready')indicator(...v.start,g.t);
 if(g.state==='drawing' && !g.route.issue && !g.route.finish && count===v.items.length){
   const [x,y]=v.goal;
   dot(x,y-9,38,'#fff8cc52');
   q.beginPath();q.arc(x,y-9,37+sin(g.t*5)*1.7,0,PI*2);q.lineWidth=2;q.strokeStyle='#fff8cf';q.stroke();
 }
 players(g,v);
}
function finale(t){
 rect(0,0,432,636,0,sand)
 pic('branch-left',67,48,194,0,false,-.18);pic('branch-right',376,48,208,0,false,.14)
 txt(coupleNames,216,94,40,dark,pen)
 txt('저희 결혼합니다',216,147,33,coffee,serif)
 pic('arch',216,330,325)
 shade(216,484,112,13,.11)
 pic('hug',216,487,0,224,true,0,true)
 pic('heart',216,239+sin(t*4)*3,39)
 pic('rose',30,456,103);pic('bush',387,461,115)
 pic('tulip',4,487,81);pic('tulip',422,483,86)
 for(let j=0;j<32;j++){
  let x=(j*99+sin(1.7*t+j)*21+26*t+480)%480-22,y=(j*165+t*(35+j%7*4))%768-40
  if(y>610 || (x>50&&x<382&&y>52))continue
  pic('petal',x,y,8+j%9,6+j%5,false,t*1.5+j)
 }
 txt('2027년 4월 18일 일요일 오후 3시',216,534,21,coffee,serif)
 txt('서울대학교 호암교수회관',216,571,21,coffee,serif)
 pic('blossom',216,608,24)
 line([[155,608],[190,608]],'#d9a78a',1.1);line([[242,608],[277,608]],'#d9a78a',1.1)
}
