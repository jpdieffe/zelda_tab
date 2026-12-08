import {drawAnimal} from './animal-art.js';
// Pixel-sized, limited-palette arcade sprites. Origin is the ground between the feet.
// Integer silhouettes, dark outlines and three-tone shading match the SNES scene.
export function drawRampage(c,animal,p,time,firing=false,attacking=false){
 c.save();c.translate(Math.round(p.x)*2,Math.round(p.y+p.z)*2);c.scale(p.face<0?-2:2,2);
 c.fillStyle='#10192c66';c.beginPath();c.ellipse(0,1,35,6,0,0,Math.PI*2);c.fill();
 if(attacking)c.translate(5,-2);
 const step=Math.sin(time*11)>0?2:-2,bob=Math.abs(Math.sin(time*5))>0.65?-1:0;
 c.translate(0,bob);
 const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const ink='#182438';
 if(!['unicorn','trex'].includes(animal)){drawAnimal(c,animal,time,firing,attacking);c.restore();return;}
 if(animal==='unicorn'){
  // Flowing tail, rear legs, barrel, rising neck and long horse muzzle.
  poly(ink,[[-27,-43],[-43,-45],[-55,-30],[-53,-12],[-45,-18],[-39,-35],[-26,-32]]);
  poly('#8655bd',[[-30,-40],[-42,-41],[-51,-29],[-50,-19],[-45,-26],[-39,-36]]);
  poly('#f48ad5',[[-39,-40],[-46,-30],[-45,-24],[-40,-34],[-30,-36]]);
  box(ink,-25,-24,13,25+step);box('#b8a8d5',-22,-24,7,19+step);box(ink,15,-24,12,25-step);box('#b8a8d5',18,-24,6,19-step);
  poly(ink,[[-35,-41],[-28,-52],[2,-51],[13,-58],[18,-75],[14,-85],[24,-81],[30,-83],[32,-91],[37,-81],[45,-76],[48,-65],[56,-61],[57,-51],[50,-46],[35,-48],[30,-33],[20,-21],[-22,-20],[-34,-27]]);
  poly('#eee5ff',[[-31,-39],[-25,-48],[4,-47],[17,-55],[22,-73],[21,-79],[29,-76],[34,-80],[41,-74],[43,-61],[52,-58],[53,-53],[48,-50],[32,-53],[26,-35],[17,-25],[-23,-24],[-30,-29]]);
  poly('#b8a8d5',[[-30,-32],[-13,-30],[8,-34],[24,-49],[30,-61],[30,-49],[24,-34],[16,-25],[-23,-24],[-30,-28]]);
  poly('#ffffff',[[-25,-43],[-4,-44],[7,-41],[-14,-37],[-27,-37]]);
  poly(ink,[[37,-78],[43,-100],[46,-77]]);poly('#f5cc69',[[40,-79],[43,-94],[43,-78]]);box('#fff5b5',42,-90,1,9);
  poly(ink,[[20,-76],[13,-69],[11,-58],[2,-48],[11,-44],[21,-52],[28,-70]]);
  poly('#8655bd',[[21,-73],[17,-65],[16,-55],[7,-48],[12,-48],[23,-57],[25,-68]]);
  poly('#f48ad5',[[23,-73],[20,-63],[20,-55],[15,-50],[22,-53],[28,-69]]);
  box(ink,36,-69,5,6);box('#80eff9',37,-69,3,3);box('#ffffff',37,-69,1,1);box(ink,50,-56,3,2);
  box(ink,-14,-26,12,27-step);box('#eee5ff',-11,-25,6,20-step);box('#fff',-11,-24,2,16-step);box('#675789',-14,-5-step,12,6);
  box(ink,25,-31,11,30+step);box('#eee5ff',28,-29,5,22+step);box('#fff',28,-29,2,17+step);box('#675789',25,-5+step,12,6);
  box('#f5cc69',25,-53,7,4);box('#80eff9',27,-53,3,3);
  // A braided rainbow mane and animated star highlights.
  for(let i=0;i<5;i++){box(['#fff3b3','#ff9ecb','#c3a0ff','#87d9ff','#b9ffc9'][i],15-i*2,-65+i*4,5,4);}
  for(let i=0;i<3;i++){const x=-22+i*13,y=-37+Math.round(Math.sin(time*4+i)*2);box('#a791df',x,y,5,1);box('#a791df',x+2,y-2,1,5);}
 }else{
  poly(ink,[[-18,-40],[-35,-32],[-52,-34],[-65,-44],[-59,-27],[-43,-17],[-20,-18],[1,-27]]);
  poly('#47894c',[[-19,-36],[-36,-28],[-51,-30],[-58,-35],[-54,-27],[-42,-21],[-22,-22]]);
  box(ink,-2,-27,16,27-step);box('#326649',1,-25,10,20-step);box(ink,-4,-6-step,23,7);
  poly(ink,[[-27,-37],[-20,-54],[-6,-63],[8,-68],[10,-83],[18,-91],[43,-91],[53,-84],[56,-65],[51,-57],[32,-56],[27,-45],[20,-26],[2,-18],[-18,-22]]);
  poly('#60a856',[[-23,-37],[-16,-51],[-3,-59],[13,-65],[14,-81],[20,-87],[41,-87],[49,-81],[51,-68],[46,-62],[29,-61],[23,-45],[16,-29],[1,-22],[-16,-26]]);
  poly('#326649',[[-20,-35],[-13,-44],[-7,-48],[-8,-31],[3,-27],[17,-33],[15,-27],[0,-21],[-17,-25]]);
  poly('#c9d476',[[19,-62],[28,-59],[23,-43],[15,-29],[3,-25],[-4,-31],[8,-35],[15,-46]]);
  poly('#8ac565',[[18,-80],[22,-84],[40,-84],[47,-79],[47,-75],[27,-76]]);
  box(ink,25,-78,7,6);box('#f7cc58',26,-78,4,4);box(ink,28,-78,2,3);box('#fff7d6',26,-78,1,1);box(ink,47,-74,3,2);
  box(ink,31,-66,21,firing?8:3);box('#ed8576',33,-62,16,firing?4:1);
  for(let i=0;i<4;i++)poly('#fff2cc',[[33+i*4,-66],[35+i*4,-66],[34+i*4,-62]]);
  poly(ink,[[14,-49],[23,-48],[28,-39],[22,-36],[18,-41],[11,-40]]);poly('#60a856',[[15,-46],[21,-45],[24,-40],[21,-40],[18,-43],[13,-43]]);
  poly(ink,[[-16,-30],[-3,-30],[2,-21],[-4,-8+step],[8,-6+step],[10,1+step],[-16,1+step],[-19,-7+step],[-14,-18]]);
  poly('#60a856',[[-13,-27],[-5,-27],[-2,-21],[-8,-7+step],[-13,-5+step],[-15,-8+step],[-10,-19]]);
  box('#c9d476',-12,-4+step,17,3);for(let i=0;i<3;i++)box('#fff2cc',-10+i*6,-3+step,3,3);
  for(const [x,y]of [[-15,-43],[-6,-51],[4,-57],[-32,-27]])box('#326649',x,y,4,3);
  for(let i=0;i<5;i++)poly('#91c967',[[-23+i*7,-45-i*4],[-25+i*7,-53-i*4],[-18+i*7,-48-i*4]]);
  box('#bce38a',18,-83,20,2);box('#bce38a',-17,-45,4,7);
 }
 c.restore();
}

export function drawLockOn(c,f,time){
 const {from,to}=f,age=1-f.left/(f.duration||.42);c.save();c.scale(2,2);c.lineCap='round';c.globalAlpha=Math.min(1,f.left*9);
 const line=(points,color,width)=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const spark=(p,color,size=5)=>{c.fillStyle=color;c.fillRect(p.x-size,p.y-1,size*2,2);c.fillRect(p.x-1,p.y-size,2,size*2);};
 if(f.type==='melee'){
  c.translate(from.x,from.y);c.scale(f.face,1);
  if(f.animal==='gorilla'){
   c.strokeStyle='#bceeff';c.lineWidth=3;c.beginPath();c.arc(10,10,10+age*25,0,Math.PI*2);c.stroke();
   for(let i=0;i<6;i++)spark({x:10+Math.cos(i)*age*34,y:10+Math.sin(i)*age*24},'#fff2bd',3);
  }else if(f.animal==='trex'){
   for(const side of [-1,1]){line([{x:-8,y:side*17},{x:24,y:side*(12-age*8)}],'#fff2c1',4);for(let i=0;i<4;i++)line([{x:i*7,y:side*13},{x:i*7+3,y:side*(4+age*4)}],'#fff2c1',3);}
  }else if(f.animal==='unicorn'){
   line([{x:-15,y:15},{x:42,y:-12}],'#f59bea',9);line([{x:-15,y:15},{x:42,y:-12}],'#fff7c9',3);spark({x:42,y:-12},'#a9ffff',9);
  }else{
   for(let i=0;i<3;i++){c.beginPath();c.moveTo(-12+i*8,-27);c.quadraticCurveTo(44+i*3,-12,8+i*8,20);c.strokeStyle=i===1?'#fff9d4':'#9beaff';c.lineWidth=3;c.stroke();}
  }
 }else if(f.type==='fire'){
  // A widening, turbulent flame plume, never a straight beam.
  const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
  c.translate(from.x,from.y);c.rotate(Math.atan2(dy,dx));
  for(const [layer,color]of ['#db4032','#ff8735','#ffe07c'].entries()){
   c.beginPath();c.moveTo(0,-2);
   for(let i=1;i<=12;i++){const t=i/12,width=(4+t*17)*(1-layer*.27),flicker=Math.sin(time*32+i*2.7)*5;c.lineTo(length*t+(i%2?6:-3),-width-flicker*(1-layer*.2));}
   c.lineTo(length+13-layer*5,0);
   for(let i=12;i>0;i--){const t=i/12,width=(4+t*17)*(1-layer*.27);c.lineTo(length*t+(i%2?-4:7),width+Math.cos(time*27+i*3)*4);}
   c.lineTo(0,2);c.closePath();c.fillStyle=color;c.fill();
  }
  for(let i=0;i<9;i++){const t=(age+i/9)%1,x=length*t,y=Math.sin(i*17+time*8)*(10+t*20);spark({x,y},i%2?'#ffad4b':'#fff2b1',2);}
 }else if(f.type==='laser'){
  line([from,to],'#5236a5',11);line([from,to],'#e88cf8',7);line([from,to],'#a4f7ff',4);line([from,to],'#fff',1.5);
  for(let i=0;i<4;i++){const t=(age+i/4)%1;spark({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t},['#ffa2cc','#ffea9b','#b8ffcb','#d4b4ff'][i],5);}
  c.strokeStyle='#aefaff';c.lineWidth=2;c.beginPath();c.arc(to.x,to.y,7+age*9,0,Math.PI*2);c.stroke();
 }else if(f.type==='lightning'){
  let start=from;for(const end of f.points?.length?f.points:[to]){
   const pts=[start];for(let i=1;i<9;i++){const t=i/9;pts.push({x:start.x+(end.x-start.x)*t+Math.sin(i*8+time*40)*5,y:start.y+(end.y-start.y)*t+(i%2?8:-8)});}pts.push(end);
   line(pts,'#487bcb',9);line(pts,'#8af7ff',4);line(pts,'#fffad0',1.5);spark(end,'#fff6a1',11);start=end;
  }
 }else if(f.type==='feather'){
  for(const [i,end]of (f.points?.length?f.points:[to]).entries()){
   const t=Math.min(1,age*2),x=from.x+(end.x-from.x)*t,y=from.y+(end.y-from.y)*t-Math.sin(t*Math.PI)*35;
   line([{x:x-18,y:y-12},{x,y}],'#e65d5d',12);line([{x:x-12,y:y-9},{x,y}],'#ffbf54',7);spark({x,y},'#fff4ae',8);spark({x:x-22-i*3,y:y-14},'#f89b55',3);
  }
 }else if(f.type==='shockwave'){
  for(let i=0;i<3;i++){c.strokeStyle=['#e5faff','#8bd8ff','#5a86cb'][i];c.lineWidth=3-i*.7;c.beginPath();c.ellipse(from.x,from.y,12+age*104+i*7,4+age*32+i*3,0,0,Math.PI*2);c.stroke();}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;spark({x:from.x+Math.cos(a)*age*108,y:from.y+Math.sin(a)*age*34},'#b5d5e8',3);}
 }
 c.restore();
}

export function drawSurfboard(c,p,time,giant=false,hover=false){
 c.save();c.translate(Math.round(p.x)*2,Math.round(p.y+p.z)*2+7);c.scale(p.face<0?-2:2,2);
 const width=giant?54:27,bob=Math.round(Math.sin(time*9));c.translate(0,bob);
 c.fillStyle=hover?'#86eaff':'#b4f5f5';for(let i=0;i<5;i++){const x=-width-5-i*7,y=4+Math.sin(time*16+i)*3;c.fillRect(x,y,6,2);}
 c.beginPath();c.moveTo(-width-8,-3);c.lineTo(width+9,-5);c.lineTo(width+2,3);c.lineTo(-width+2,7);c.closePath();c.fillStyle='#1b2949';c.fill();c.strokeStyle='#151b31';c.lineWidth=2;c.stroke();
 c.fillStyle=hover?'#83d6f4':'#aa79e0';c.fillRect(-width+1,-2,width*2,5);c.fillStyle='#ecd3ff';c.fillRect(-width+5,-2,width*2-8,1);c.fillStyle='#ffe39b';c.fillRect(-4,-2,8,5);
 c.restore();
}
