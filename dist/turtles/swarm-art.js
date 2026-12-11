import {ANIMALS} from './animals.js';
export function drawSwarm(c,f){
 const a=ANIMALS[f.animal||({crunch:'trex',rainbow:'unicorn'})[f.type]];if(!a)return;
 const t=f.duration-f.left,colors=a.palette,shape=a.swarm;
 c.save();c.scale(2,2);c.beginPath();c.rect(0,33,256,178);c.clip();
 c.globalAlpha=Math.min(1,t/.18,f.left/.35);
 const polygon=points=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke();};
 for(let i=0;i<72;i++){
  const speed=110+(i%5)*17,direction=['moon','bubble','ice'].includes(shape)?-1:1;
  const x=((i*59+t*speed*direction)%340+340)%340-42,y=43+(i*37)%160+Math.sin(t*6+i)*8,size=3+i%5;
  c.strokeStyle=colors[(i+1)%3]+'88';c.lineWidth=2;c.beginPath();c.moveTo(x-direction*19,y+Math.sin(i)*5);c.lineTo(x,y);c.stroke();
  c.save();c.translate(x,y);c.rotate(Math.sin(t*3+i)*.6);c.fillStyle=colors[i%3];c.strokeStyle='#fff9df';c.lineWidth=.8;
  if(['fang','horn','claw'].includes(shape))polygon([[-size,-size],[size,-size*.5],[size*.2,size*1.8],[-size*.4,size*.4]]);
  else if(['gem','plate','ice'].includes(shape))polygon([[0,-size*1.6],[size,0],[0,size*1.6],[-size,0]]);
  else if(shape==='bolt')polygon([[0,-size*2],[-size,size*.2],[0,0],[-size*.3,size*2],[size,-size*.3],[0,-size*.1]]);
  else if(shape==='wing'||shape==='leaf')polygon([[-size*2,-size],[-size*.4,0],[0,-size],[size*.5,0],[size*2,-size],[size,size],[0,size*.5],[-size,size]]);
  else if(shape==='serpent'){
   c.strokeStyle=colors[i%3];c.lineWidth=4;c.beginPath();for(let j=0;j<7;j++){const xx=j*3-10,yy=Math.sin(j+t*12+i)*size;j?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.stroke();c.fillStyle='#fff';c.fillRect(7,-1,2,2);
  }else if(shape==='bubble'||shape==='moon'){
   c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=shape==='moon'?'#263b75':'#fff9df';c.beginPath();c.arc(2,-2,size*.6,0,Math.PI*2);c.fill();
  }else{
   polygon(Array.from({length:10},(_,j)=>{const angle=j*Math.PI/5,r=j%2?size*.4:size;return [Math.sin(angle)*r,Math.cos(angle)*r];}));
  }
  c.restore();
 }
 c.restore();
}
