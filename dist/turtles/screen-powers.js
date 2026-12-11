import {drawSwarm} from './swarm-art.js';
// Effects use the original game's 256 x 224 coordinates.
export function beamEnd(from,target,face){
 const x=face<0?Math.min(-32,from.x-150):Math.max(288,from.x+150),run=Math.max(48,target?(target.x-from.x)*face:150);
 const slope=target?Math.max(-.28,Math.min(.28,(target.y-from.y)/run)):0;
 return {x,y:from.y+Math.abs(x-from.x)*slope};
}
export function screenPowerReach(effect){
 const elapsed=effect.duration-effect.left;
 if(effect.type==='swarm')return elapsed>=.18?256:-Infinity;
 if(effect.type==='crunch')return elapsed>=.36?288:-Infinity;
 if(effect.type==='rainbow')return Math.min(288,-32+320*Math.max(0,elapsed-.08)/.95);
 return -Infinity;
}
export function drawScreenPower(c,f,time){
 drawSwarm(c,f);if(f.type==='swarm')return;
 const elapsed=f.duration-f.left,reach=screenPowerReach(f);
 c.save();c.scale(2,2);c.beginPath();c.rect(0,32,256,179);c.clip();
 const poly=(points,fill,stroke='#392b38')=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=2;c.stroke();};
 if(f.type==='crunch'){
  const shut=Math.min(1,elapsed/.4),open=Math.max(0,(elapsed-.64)/.46),bite=Math.max(0,shut-open);
  c.fillStyle=`rgba(58,12,26,${.12+bite*.18})`;c.fillRect(0,32,256,179);
  const top=12+bite*66,bottom=232-bite*66;
  c.fillStyle='#5b2935';c.fillRect(0,32,256,Math.max(0,top-26));c.fillRect(0,bottom+4,256,224-bottom);
  for(let i=0;i<9;i++){
   const x=i*32-12;
   poly([[x,top-8],[x+29,top-8],[x+23,top+21],[x+16,top+47],[x+7,top+23]],'#fff4cc');
   poly([[x+15,bottom+8],[x+44,bottom+8],[x+37,bottom-20],[x+30,bottom-46],[x+22,bottom-19]],'#f2dfae');
   c.fillStyle='#fffef1';c.fillRect(x+9,top-4,5,20);c.fillRect(x+26,bottom-9,4,13);
  }
  for(let i=0;i<3;i++)for(const side of [-1,1]){
   const x=side<0?-12+bite*12:268-bite*12,y=65+i*43;
   poly([[x,y-15],[x-side*30,y],[x,y+17]],'#fff4cc');
  }
  if(elapsed>=.36&&elapsed<.7){
   c.strokeStyle='#ffe990';c.lineWidth=3;
   for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(128+Math.cos(a)*43,122+Math.sin(a)*16);c.lineTo(128+Math.cos(a)*76,122+Math.sin(a)*37);c.stroke();}
   c.font='bold 22px monospace';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#42252e';c.strokeText('CRUNCH!',128,129);c.fillStyle='#fff4c2';c.fillText('CRUNCH!',128,129);
  }
 }else if(f.type==='rainbow'){
  const colors=['#ff627c','#ffae59','#ffe67e','#81f3b0','#77ddff','#a497ff','#ef9eec'];
  c.globalAlpha=Math.min(1,f.left/.3);
  for(let i=0;i<7;i++){
   const y=32+i*25.6,gradient=c.createLinearGradient(Math.max(-100,reach-180),0,Math.max(-99,reach),0);
   gradient.addColorStop(0,colors[i]+'08');gradient.addColorStop(.75,colors[i]+'99');gradient.addColorStop(1,colors[i]);
   c.fillStyle=gradient;c.fillRect(0,y,Math.max(0,reach),26);
   c.fillStyle='#fff9e9';c.fillRect(reach-3,y,3,26);
  }
  for(let i=0;i<28;i++){
   const x=reach-((i*29+elapsed*45)%170),y=43+(i*43)%157,size=2+Math.sin(time*14+i)*1.3;
   if(x<0)continue;c.fillStyle=colors[i%7];c.fillRect(x-size,y-1,size*2,2);c.fillRect(x-1,y-size,2,size*2);
  }
  c.fillStyle='#fff8ec';c.font='bold 16px monospace';c.textAlign='center';
  if(reach>80){c.strokeStyle='#654691';c.lineWidth=3;c.strokeText('RAINBOW POWER!',128,111);c.fillText('RAINBOW POWER!',128,111);c.font='bold 11px monospace';c.fillText('FULL TEAM HEALTH',128,129);}
 }
 c.restore();
}
