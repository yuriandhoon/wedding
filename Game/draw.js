'use strict';
const board=document.getElementById("board"),ending=document.getElementById("ending");
let q=board.getContext("2d"), A={},background=document.createElement("canvas");
const sand='#fff9eb',coffee='#523221',coral='#df4e49',dark='#ad3b37',lilac='#876449',red='#e14c49',cream='#fffdf7';
const serif='GardenTitle,serif',sans='system-ui',en='Arial,sans-serif',pen='GardenInk';
function use(c){
 q=c.getContext('2d');
 q.setTransform(2,0,0,2,0,0);
 q.imageSmoothingEnabled=true;
}
const actorArt=isJihoon?'groom-':'';
async function preload(){
 const images='arch blossom bouquet branch-left branch-right bride bunny bush fall field groom heart hop hug idle open petal pond proposal rays ring rose run-1 run-2 run-3 run-4 tulip'.split(' ');
 if(isJihoon)images.push('groom-run-1','groom-run-2','groom-run-3','groom-run-4','groom-idle','groom-fall','bride-open');
 await Promise.all(images.map(id=>new Promise((resolve,reject)=>{
  const image=A[id]=new Image();
  image.onload=resolve;image.onerror=reject;
  image.src='art/'+id+'.webp';
 })));
}
function stack(f){q.save();f();q.restore()}
function alpha(a,f){if(a>.001)stack(()=>{q.globalAlpha*=clamp(a);f()})}
function rect(x,y,w,h,r,c,b,bw=1){q.beginPath();q.roundRect(x,y,w,h,r);q.fillStyle=c;q.fill();if(b){q.lineWidth=bw;q.strokeStyle=b;q.stroke()}}
function dot(x,y,w,c,h=w){if(w>0&&h>0){q.beginPath();q.ellipse(x,y,w,h,0,0,2*PI);q.fillStyle=c;q.fill()}}
function line(L,color,sw=2,dash=[]){q.beginPath();q.lineJoin=q.lineCap='round';q.lineWidth=sw;q.setLineDash(dash);q.strokeStyle=color;for(let i=0;i<L.length;i++)i?q.lineTo(...L[i]):q.moveTo(...L[i]);q.stroke();q.setLineDash([])}
function txt(str,x,y,size,col=coffee,font=sans,bold=true,align='center',sp=0){
 q.save();q.font=(bold?'bold ':'')+size+'px '+font;q.fillStyle=col;q.textAlign=align;q.textBaseline='alphabetic';q.letterSpacing=sp+'px';q.fillText(str,x,y);q.restore()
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
function drawBackground(i,v){
 background.width=816;background.height=1064;
 use(background);

 pic('field',204,266,408,532,i===1)
 if(i===4){pic('arch',300,91,175,0)}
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
 const pts=[],visited=[];
 for(let s=0;s<p.length;s+=3.5)(s<progress?visited:pts).push(at(p,s));
 if(visited.length>1)line([...visited,at(p,progress)],'#ce675984',4,[6,9]);
 if(!pts.length)return;
 const [x,y]=at(p,p.length);
 pts.push([x,y]);
 line(pts,'#fffcedd9',8.25,[10,11]);
 line(pts,red,5.5,[10,11]);
 if(p.issue){
  dot(x,y,12,'#ab3633');
  line([[x-4,y-4],[x+4,y+4]],cream,2.6);line([[x+4,y-4],[x-4,y+4]],cream,2.6);
 }else if(p.finish && p.length-progress>22){
  let [X,Y]=at(p,p.length-18);
  stack(()=>{q.translate(x,y);q.rotate(atan2(y-Y,x-X));let a=1+.07*sin(t*8);q.scale(a,a);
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

function players(g,v){
 const {route:p,travel,t:ts,state,index:i}=g;
 const T=state==='won'?ts-g.changed:-1, isFail=state==='failed';
 const arrived=T>=0,rev=i===1,side=rev?-1:1;
 let [bx,by]=v.goal,[x,y]=at(p,travel),[x0,y0]=at(p,travel-10),[x1,y1]=at(p,travel+10);
 let dx=x1-x0,dy=y1-y0,mid=bx-28*side;
 if(arrived){
  x=mix(x,bx-56*side,smooth(T/.22));
  y=mix(y,by,smooth(T/.22));
 }
 let contact=arrived&&i===4;

 let end=contact?smooth((T-.02)/.37):0,bob=1.35*sin(ts*4.8)
 if(contact){x=mix(x,mid-14,end);bx=mix(bx,mid+14,end)}
 if(!contact||T<.37){
  shade(bx,by+20,18,4)
  if(isJihoon){
   const cheering=arrived&&i!==3;
   // 대기 그림은 왼쪽, 환영 그림은 오른쪽을 바라봅니다.
   pic(cheering?'bride-open':'bride',bx,by+21+bob*.5,0,70,cheering ? !rev : rev,0,true)
  }
  else if(arrived&&i===3)pic('proposal',bx-4,by+21,0,61,true,0,true)
  else if(arrived)pic('open',bx,by+21+bob*.5,0,69,!rev,0,true)
  else pic('groom',bx,by+21+bob*.5,0,70,rev,0,true)
  if(!arrived&&i!==4)pic('rays',bx-23*side,by-45+sin(ts*5),14+1.2*sin(ts*5),0,rev,rev?.26:-.26)
  let X=x,Y=y+22
  let step=(travel)/18.7,fr=floor(step)%4
  if(travel<=0||isFail){
   if(isFail){
     shade(X,Y+1,22,4)
     pic(actorArt+'fall',X,Y+4,0,isJihoon ? 59 : 76,false,0,true)
     pic('rays',X-20,Y-46,19)
     let u=X+33,V=Y-19
     dot(u,V,12,coral)
     line([[u-4,V-4],[u+4,V+4]],cream,3);line([[u+4,V-4],[u-4,V+4]],cream,3)
   }else{
    shade(X,Y+1,20,4);pic(actorArt+'idle',X,Y+3+bob*.45,0,73,(i===1||i===3),0,true)
   }
  }else if(!arrived){
   let float=abs(sin(step*PI/2))*2.4
   let look=abs(dx)<2?(at(p,travel+18)[0]<x):dx<0
   let angle=min(.23,max(-.23,atan2(dy,abs(dx))*.19))*(look?-1:1)
   shade(X,Y+1,19,4)
   pic(actorArt+'run-'+(1+fr),X,Y+3-float,0,69,look,angle,true)
   if(i===3&&g.taken>0){
     let k=g.taken===2?'ring':'bouquet'
     pic(k,X+(look?-16:16),Y-26-float,0,19,false,0)
   }
  }else{
    shade(X,Y+1,23,4)
    if(isJihoon&&i===3)pic('proposal',X+4,Y+2,0,61,false,0,true)
    else if(isJihoon)pic('open',X,Y+2+bob*.5,0,69,rev,0,true)
    else pic('bride',X,Y+2+bob*.5,0,70,!rev,0,true)
  }
  if(i===0 && state==="ready")alpha(1,()=>{
   nameTag(v.start[0],v.start[1]-64,runner,isJihoon?'#645248':'#b85451');nameTag(bx,by+37,waiting,isJihoon?'#b85451':'#645248')
  })
 }else{
  shade(mid,by+20,34,5)
  pic('hug',mid,by+21,0,80,!isJihoon,0,true)
 }
 if(arrived){
 let k=T-(i===4?.3:0)
 if(k>=0){
 let p=smooth(k/.22),up=by-46-p*19+sin(k*6)*1.2
 if(p>0)pic('heart',mid,up,23*p)
 bloom(k,mid,by-29,15)
 }
 }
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
 rect(0,0,432,668,0,sand)
 pic('branch-left',74,48,200,0,false,-.24);pic('branch-right',372,48,222,0,false,.17)
 txt('Yuri  &  Jihoon',216,124,36,dark,pen)
 txt('저희 결혼합니다',216,178,30,coffee,serif)
 pic('arch',216,354,282)
 shade(216,487,98,13,.11)
 pic('hug',216,490,0,193,true,0,true)
 pic('heart',216,276+sin(t*4)*3,34)
 pic('rose',30,456,103);pic('bush',387,461,115)
 pic('tulip',4,487,81);pic('tulip',422,483,86)
 for(let j=0;j<32;j++){
  let x=(j*99+sin(1.7*t+j)*21+26*t+480)%480-22,y=(j*165+t*(35+j%7*4))%768-40
  if(x>116&&x<316&&y>83&&y<650)continue
  pic('petal',x,y,8+j%9,6+j%5,false,t*1.5+j)
 }
 txt('2027년 4월 18일 일요일 오후 3시',216,555,17.5,coffee,serif)
 txt('서울대학교 호암교수회관',216,589,16.5,lilac)
 pic('blossom',216,631,24)
 line([[155,631],[190,631]],'#d9a78a',1.1);line([[242,631],[277,631]],'#d9a78a',1.1)
}

