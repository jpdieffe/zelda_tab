import {drawIllustratedAnimal} from './illustrated-animals.js';
export function drawRampage(c,animal,p,time,firing=false,attacking=false,pose=null){
 return drawIllustratedAnimal(c,animal,p,time,pose||{kind:attacking?'melee':firing?'special':'idle',elapsed:.5,walk:time});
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
