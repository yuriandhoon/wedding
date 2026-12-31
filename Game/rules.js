'use strict';
// Board units are independent of the phone's device pixel ratio.
const {sin,cos,PI,hypot,max,min,atan2,abs,floor}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const mix=(a,b,k)=>a+(b-a)*k;
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const radii={rose:.84,pond:.8,tulip:.84,bush:.734};

// Elliptical routes refer to their shrub by its index in props.
function orbit(lane,props,angle){
  const [,x,y]=props[lane.around];
  return [x+lane.rx*cos(angle),y+lane.ry*sin(angle)];
}
function rabbit(lane,t,j,props){
  if(lane.around!==undefined){
    const phase=2*PI*t/lane.period;
    // Compensate for the smaller distance per radian at the two narrow ends.
    const e=(lane.rx-lane.ry)/(lane.rx+lane.ry);
    const angle=phase+.5*e*sin(2*phase)+.3125*e*e*sin(4*phase);
    const [x,ground]=orbit(lane,props,angle);
    const hop=abs(sin(phase*4));
    return [x,ground-6*hop,sin(angle)>0,hop,ground];
  }
  const [y,period,side,from=32,to=376]=lane;
  const cycle=(2*t/period+j*.53+(side<0?1:0))%2;
  const u=1-abs(cycle-1),hop=sin(PI*(u*6%1));
  return [mix(from,to,u),y-11*hop,cycle>=1,hop,y];
}

function pathFrom(start){
  return {points:[start],lengths:[0],length:0,pickups:[],issue:null,finish:false};
}

function segmentEnd(lengths,d){
  let i=0,j=lengths.length-1;
  while(j>i+1){
    const m=(i+j)>>1;
    if(lengths[m]>d)j=m;else i=m;
  }
  return j;
}

function at({points,lengths,length},d,j=segmentEnd(lengths,d)){
  if(d<=0||length===0)return points[0];
  if(d>=length)return points[points.length-1];
  const i=j-1;
  const u=(d-lengths[i])/(lengths[j]-lengths[i]);
  return [mix(points[i][0],points[j][0],u),mix(points[i][1],points[j][1],u)];
}

function obstacle(v,[x,y]){
  return v.props.some(([k,a,b,w])=>{
    const rx=w*.47+6,ry=w*radii[k]*.47+6;
    return ((x-a)/rx)**2 + ((y-b)/ry)**2 <= 1;
  });
}
// Record each item once, in the order the drawn path actually reaches it.
function collect(path,v,p){
  const found=path.pickups;
  if(found.length===v.items.length)return;
  for(let i=0;i<v.items.length;i++){
    const [kind,x,y]=v.items[i];
    if(hypot(x-p[0],y-4-p[1])>(kind==='heart'?22:24))continue;
    if(found.some(item=>item.index===i))return;
    if(kind==='ring'&&!found.length)path.issue='부케를 먼저 챙겨 주세요';
    else found.push({index:i,distance:path.length});
    return;
  }
}
// Build short, swept segments. Even a fast swipe must pass the same tests.
function extendPath(path,v,end,last=false){
  if(path.finish || path.issue)return;
  const origin=path.points[path.points.length-1];
  const d=distance(origin,end);
  if(!d||(!last&&d<3.2))return;
  const count=Math.ceil(d/3);
  for(let i=1;i<=count;i++){
    const p=[mix(origin[0],end[0],i/count),mix(origin[1],end[1],i/count)];
    path.length+=d/count;
    path.points.push(p); path.lengths.push(path.length);
    if(obstacle(v,p))path.issue='꽃과 연못을 피해 다시 그려 주세요';
    else {
      collect(path,v,p);
      if(!path.issue&&distance(p,v.goal)<=60.5){
        const count=path.pickups.length;
        if(count===v.items.length)path.finish=true;
        else if(v.items[0][0]==='heart')path.issue='하트를 모두 모아 주세요';
        else path.issue=count?'반지를 찾아 주세요':'부케를 먼저 챙겨 주세요';
      }
    }
    if(path.issue||path.finish)break;
  }
}
// Sample at most every 2 board units to catch small objects between animation frames.
function inspect(v,path,d,t,next){
  const pos=at(path,d);
  if(v.rabbits.some((lane,j)=>{
    const r=rabbit(lane,t,j,v.props);
    return hypot(pos[0]-r[0],pos[1]-10-r[1])<26;
  }))return 'bunny';
  if(next<path.pickups.length&&d>=path.pickups[next].distance)return 'item';
  return '';
}
