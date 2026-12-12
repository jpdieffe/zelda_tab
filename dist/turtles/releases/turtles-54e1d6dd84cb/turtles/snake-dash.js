const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const snakeKey=e=>e.ambush?e:e.slot+':'+e.type;
export function closestSnakeTarget(enemies,p,visited=new Set(),minY=64){
 return enemies.filter(e=>e.hp>0&&!e.dead&&!visited.has(snakeKey(e))&&e.x>=10&&e.x<=246&&e.y>=minY-12&&e.y<=224&&Math.abs(e.z||0)<=30&&!e.hit&&!e.cooldown)
  .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]||null;
}
export function snakeLeg(p,target){return {from:{x:p.x,y:p.y},target:snakeKey(target),to:{x:target.x,y:target.y},age:0,duration:clamp(Math.hypot(target.x-p.x,target.y-p.y)/850,.10,.28),arrived:0};}
export function snakePosition(leg,target,dt,minY){
 leg.age+=dt;leg.to={x:target.x,y:target.y};
 const t=clamp(leg.age/leg.duration,0,1),ease=t*t*(3-2*t),dx=leg.to.x-leg.from.x,dy=leg.to.y-leg.from.y,d=Math.hypot(dx,dy)||1;
 const bend=Math.sin(t*Math.PI*2)*Math.min(12,d*.12);
 return {x:clamp(leg.from.x+dx*ease-dy/d*bend,10,246),y:clamp(leg.from.y+dy*ease+dx/d*bend,minY,212),done:t===1};
}
export function drawSnakeTrail(c,trail){
 if(trail.length<2)return;c.save();c.scale(2,2);c.lineCap='round';c.lineJoin='round';
 for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i],t=i/trail.length;c.globalAlpha=t*.65;c.strokeStyle='#123d40';c.lineWidth=2+t*7;c.beginPath();c.moveTo(a.x,a.y-3);c.lineTo(b.x,b.y-3);c.stroke();c.strokeStyle=i%2?'#74f0ad':'#d5ffb0';c.lineWidth=1+t*3;c.stroke();}
 c.restore();
}
