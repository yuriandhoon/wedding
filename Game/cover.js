'use strict';
// Opening and last-heart scenes reuse the same hand-drawn sprites as the game.
const illustration=document.getElementById('illustration');
function windowPath(){
  q.beginPath();
  q.moveTo(31,300);
  q.lineTo(31,188);
  q.bezierCurveTo(31,85,109,10,216,10);
  q.bezierCurveTo(323,10,401,85,401,188);
  q.lineTo(401,300);
  q.quadraticCurveTo(401,330,371,330);
  q.lineTo(61,330);
  q.quadraticCurveTo(31,330,31,300);
  q.closePath();
}
function coverArt(t,over){
  use(illustration);
  q.clearRect(0,0,432,360);
  stack(()=>{
    windowPath();
    q.clip();
    pic('field',216,177,376);
    // Side flowers sit behind the route, with the characters drawn on top.
    pic('bush',42,177,91);
    pic('rose',371,244,85);
    pic('tulip',401,270,57);
    if(!over){
      pic('arch',277,123,185);
      shade(275,202,36,7,.15);
      pic(isJihoon?'bride-open':'open',276,205+1.25*sin(t*3),0,117,true,0,true);
      pic('rays',227,110+2*sin(t*3.5),25,0,false,-.42);
      pic('heart',182,87+4*sin(t*3),31+1.5*sin(t*3),0,false,-.19);
      spark(158,68,7,'#fffdf2');
      spark(202,100,6,'#fffdf2');
      for(const [color,w] of [['#fffbe6',10],['#e65548',5.8]]){
        q.beginPath();q.strokeStyle=color;q.lineWidth=w;q.lineCap='round';
        q.moveTo(173,283);
        q.bezierCurveTo(253,312,292,268,241,252);
        q.bezierCurveTo(182,232,203,199,233,198);
        q.setLineDash([9,12]);q.lineDashOffset=-(t*19%21);q.stroke();
      }
      q.setLineDash([]);
      line([[224,189],[234,198],[226,209]],'#fffbe6',10);
      line([[224,189],[234,198],[226,209]],'#e65548',5.8);
      shade(126,290,45,7,.14);
      pic(actorArt+'run-2',110+1.7*sin(3*t),299-3*abs(sin(t*3)),0,156,false,.02*sin(t*3),true);
      pic('rays',167,152+2*sin(t*3),21,0,true,.15);
      shade(319,306,24,4,.16);
      pic('bunny',319,307,0,56+1.1*sin(t*3.8),true,0,true);
    }else{
      pic('bush',361,126,106);
      pic('tulip',87,117,76);
      shade(181,277,91,12,.14);
      pic(actorArt+'fall',167,296,0,235,false,0,true);
      shade(302,271,34,7,.15);
      pic('bunny',301,273,0,97+2*sin(t*3),true,0,true);
      pic('rays',254,168+sin(t*3)*2,29,0,true,.38);
      pic('petal',250,80+sin(t*2)*5,16,0,false,.8);
      pic('bouquet',265,296,51,0,false,1.15);
    }
    sprinkle(t,22);
  });
  windowPath();
  q.strokeStyle='#bb9163';q.lineWidth=1.7;q.stroke();
  pic('rose',48,306,91);
  pic('bush',82,329,62);
  pic('tulip',29,318,52);
  pic('bush',390,319,79);
  pic('tulip',378,299,80);
  pic('blossom',344,332,29,0,false,.33);
  pic('blossom',104,335,23,0,false,-.2);
  pic('petal',60+5*sin(t*1.3),92+4*sin(t*1.7),14,0,false,t*.9);
  pic('petal',373+4*sin(t*2),67+7*sin(t*1.9),16,0,false,-t*.85);
}

