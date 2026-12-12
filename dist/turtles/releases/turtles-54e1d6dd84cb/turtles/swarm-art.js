import {ANIMALS} from './animals.js';
const ground=new Set(['gorilla','brachiosaurus','ankylosaurus','bear','mammoth','triceratops']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function drawSwarm(c,f){
 const id=f.animal||({crunch:'trex',rainbow:'unicorn'})[f.type],a=ANIMALS[id];if(!a)return;
 const t=f.duration-f.left;if(t<0)return;const colors=a.palette,shape=f.action==='special'&&a.effect==='fire'?'flame':f.action==='melee'&&['dragon','raptor','bear','sabertooth'].includes(id)?'claw':a.swarm,face=f.from?.face||1;
 const ox=f.from?.x??128,oy=f.from?.y??185,stomp=ground.has(id),sx=ox+face*(stomp?12:39),sy=clamp(oy-(stomp?4:id==='unicorn'?88:53),43,205);
 c.save();c.scale(2,2);c.beginPath();c.rect(0,33,256,178);c.clip();
 const fade=Math.min(1,f.left/.45),launch=Math.max(0,1-t/.5);
 if(t<.55){
  c.globalAlpha=launch*.8;const glow=c.createRadialGradient(sx,sy,0,sx,sy,22+t*20);glow.addColorStop(0,'#fff7d9');glow.addColorStop(.35,colors[0]+'bb');glow.addColorStop(1,colors[1]+'00');c.fillStyle=glow;c.fillRect(sx-40,sy-40,80,80);
  for(let i=0;i<3;i++){c.strokeStyle=colors[i];c.lineWidth=2-i*.45;c.beginPath();c.ellipse(sx,sy,8+t*125+i*5,(stomp?3:8)+t*(stomp?34:75)+i*3,0,0,Math.PI*2);c.stroke();}
 }
 for(let i=0;i<48;i++){
  const age=t-(i%12)*.018-Math.floor(i/16)*.13;if(age<0)continue;
  const u=clamp(age/(.7+(i%5)*.13),0,1),tx=(i*79)%280-12,ty=43+(i*47)%162;
  const point=v=>({x:(1-v)**2*sx+2*(1-v)*v*(sx+face*75)+v*v*tx,y:(1-v)**2*sy+2*(1-v)*v*(sy-35-(i%3)*12)+v*v*ty});
  const p=point(u),tail=point(Math.max(0,u-.1)),size=2.8+i%4;
  c.globalAlpha=fade*clamp(1-(age-1.25)/.65,0,1);if(c.globalAlpha<=0)continue;
  c.lineCap='round';c.strokeStyle=colors[(i+1)%3]+'77';c.lineWidth=size*.8;c.beginPath();c.moveTo(tail.x,tail.y);c.quadraticCurveTo((tail.x+p.x)/2,tail.y,p.x,p.y);c.stroke();
  c.save();c.translate(p.x,p.y);c.rotate((p.x>=sx?1:-1)*u*.8+Math.sin(i)*.3);
  const grad=c.createLinearGradient(-size,-size,size,size);grad.addColorStop(0,'#fff8df');grad.addColorStop(.35,colors[i%3]);grad.addColorStop(1,colors[(i+1)%3]);c.fillStyle=grad;c.strokeStyle=colors[(i+2)%3];c.lineWidth=.7;
  const polygon=pts=>{c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke();};
  if(shape==='flame'){c.fillStyle=i%2?'#ffb348':'#ff7849';c.beginPath();c.moveTo(-size*1.6,size*.5);c.bezierCurveTo(-size,-size*2,size*.2,-size*.2,size*1.8,-size);c.quadraticCurveTo(size*1.3,size*1.8,0,size);c.closePath();c.fill();c.fillStyle='#fff2a8';c.beginPath();c.ellipse(0,size*.4,size*.7,size*.35,-.4,0,Math.PI*2);c.fill();}
  else if(['fang','horn','claw'].includes(shape)){c.beginPath();c.moveTo(-size,-size);c.quadraticCurveTo(size*2,-size,size*.3,size*2);c.quadraticCurveTo(0,0,-size,-size);c.fill();c.stroke();}
  else if(['gem','plate','ice'].includes(shape)){polygon([[0,-size*1.6],[size,-size*.3],[size*.7,size],[0,size*1.5],[-size,size*.2],[-size*.7,-size]]);c.strokeStyle='#ffffffaa';c.beginPath();c.moveTo(0,-size*1.5);c.lineTo(0,size*1.4);c.lineTo(-size,0);c.stroke();}
  else if(shape==='bolt')polygon([[0,-size*2],[-size,size*.2],[0,0],[-size*.3,size*2],[size,-size*.3],[0,-size*.1]]);
  else if(shape==='wing'||shape==='leaf'){c.beginPath();c.moveTo(-size*2,-size);c.quadraticCurveTo(0,size*2,size*2,-size);c.quadraticCurveTo(size*.4,-size*.4,0,size*.4);c.quadraticCurveTo(-size,-size*.6,-size*2,-size);c.fill();c.stroke();}
  else if(shape==='serpent'){c.strokeStyle=colors[i%3];c.lineWidth=3;c.beginPath();c.moveTo(-size*2,0);c.bezierCurveTo(-size,-size*2,size,size*2,size*2,0);c.stroke();c.fillStyle='#fff4bf';c.beginPath();c.arc(size*2,0,1.5,0,Math.PI*2);c.fill();}
  else if(shape==='bubble'||shape==='moon'){c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.fill();c.stroke();c.strokeStyle='#ffffffcc';c.beginPath();c.arc(-.5,-.5,size*.65,Math.PI,Math.PI*1.5);c.stroke();}
  else polygon(Array.from({length:10},(_,j)=>{const angle=j*Math.PI/5,r=j%2?size*.4:size;return [Math.sin(angle)*r,Math.cos(angle)*r];}));
  c.restore();
 }
 c.restore();
}
