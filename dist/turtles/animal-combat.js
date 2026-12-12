import {ANIMALS,animalFor} from './animals.js';
import {newAnimalAttack,attackContact} from './animal-animation.js';
import {put,word,companionMinY} from './native-memory.js';
export const SPECIAL_RECHARGE=7;
export const SPECIALS={
 trex:{shape:'fireball',count:1,speed:155,size:11,color:'#ff792e'},
 unicorn:{shape:'rainbow',count:1,speed:310,size:7,color:'#f89cfa',pierce:true},
 dragon:{shape:'flame',count:5,speed:145,size:8,color:'#62f4aa',spacing:.09},
 tiger:{shape:'bolt',count:1,speed:270,size:12,color:'#8eefff'},
 phoenix:{shape:'feather',count:3,speed:170,size:9,color:'#ff9656',spread:13},
 gorilla:{shape:'rock',count:1,speed:125,size:13,color:'#a2a9b8'},
 triceratops:{shape:'horn',count:3,speed:200,size:10,color:'#c2ffe0',spacing:.12},
 stegosaurus:{shape:'plate',count:2,speed:140,size:11,color:'#ff7dc9',spread:9},
 ankylosaurus:{shape:'club',count:1,speed:110,size:14,color:'#b29cff'},
 brachiosaurus:{shape:'leaf',count:4,speed:130,size:8,color:'#8effa2',spread:8},
 raptor:{shape:'claw',count:2,speed:210,size:11,color:'#65f5ee',spread:7},
 pterodactyl:{shape:'cyclone',count:1,speed:135,size:15,color:'#c4b6ff'},
 mammoth:{shape:'ice',count:3,speed:165,size:10,color:'#b3efff',spread:12},
 sabertooth:{shape:'fang',count:2,speed:195,size:12,color:'#ffd76b',spread:8},
 wolf:{shape:'moon',count:1,speed:145,size:13,color:'#c6d3ff'},
 bear:{shape:'honey',count:3,speed:105,size:10,color:'#ffc54e',spacing:.13},
 cobra:{shape:'venom',count:2,speed:230,size:6,color:'#8aff69',spacing:.12},
 octopus:{shape:'bubble',count:4,speed:90,size:10,color:'#92eaff',spread:9},
};
export function forwardTarget(enemies,p,face,origin=p.x){return enemies.filter(e=>e.hp>0&&!e.dead&&e.x>=0&&e.x<=256&&face*(e.x-origin)>=0&&face*(e.x-p.x)>=-3).sort((a,b)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.6)-Math.hypot(b.x-p.x,(b.y-p.y)*1.6))[0];}
const key=e=>e.ambush?e:e.slot+':'+e.type;
const actor=(e,role)=>role==='jj'?e.world.jj:e.michelle;
function place(e,role,p){if(role!=='jj')return;for(const [offset,n]of [[8,p.x],[12,p.y],[16,p.z||0]])put(e.ram,0x470+offset,Math.round(n));put(e.ram,0x476,0);put(e.ram,0x47a,0);const f=word(e.ram,0x474);put(e.ram,0x474,p.face<0?f|0x2020:f&~0x2020);}
export class AnimalCombat{
 constructor(){this.clear();}
 clear(){this.melees={};this.casts={};this.projectiles=[];}
 cancel(role){delete this.melees[role];delete this.casts[role];this.projectiles=this.projectiles.filter(p=>p.role!==role);}
 locked(role){return !!(this.melees[role]||this.casts[role]);}
 scroll(dx,dy){for(const m of Object.values(this.melees)){m.from.x-=dx;m.from.y-=dy;}for(const p of this.projectiles){p.x-=dx;p.origin-=dx;p.y-=dy;}}
 busy(role){return !!this.melees[role]?.dashing;}
 melee(e,role){
  if(e.meleeCooldowns[role]||e.animalAttacks[role]||this.melees[role])return false;
  const p=actor(e,role);if(p.dead||p.respawn)return false;
  const target=e.enemies.filter(t=>t.hp>0&&t.x>=8&&t.x<=248&&t.y>=companionMinY(e.world)-12&&Math.abs(t.z||0)<=30).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  const face=target?Math.sign(target.x-p.x)||p.face:p.face;
  p.face=face;place(e,role,p);e.meleeCooldowns[role]=1.1;
  this.melees[role]={level:e.world.level,target:target?key(target):null,from:{x:p.x,y:p.y},face,age:0,duration:target?Math.max(.08,Math.min(.23,Math.hypot(target.x-p.x,target.y-p.y)/900)):0,dashing:!!target,hit:false};
  if(!target)e.animalAttacks[role]=newAnimalAttack('melee',e.animalForms[role],e.world.level);
  return true;
 }
 special(e,role){
  if(!e.powers[role]||e.isGiant(role)||e.powerCooldowns[role]||e.animalAttacks[role]||this.melees[role])return false;
  const p=actor(e,role);if(p.dead||p.respawn)return false;
  const animal=e.animalForms[role];e.powerCooldowns[role]=SPECIAL_RECHARGE;e.animalAttacks[role]=newAnimalAttack('special',animal,e.world.level);
  this.casts[role]={animal,face:p.face,level:e.world.level};return true;
 }
 step(e,dt){
  for(const [role,m]of Object.entries(this.melees)){
   const p=actor(e,role),a=e.animalAttacks[role];
   if(!e.powers[role]||!e.connected[role]||p.dead||p.respawn||m.level!==e.world.level){delete this.melees[role];continue;}
   const target=e.enemies.find(t=>key(t)===m.target);
   if(m.dashing){
    m.age+=dt;const t=Math.min(1,m.age/m.duration),u=t*t*(3-2*t);
    if(target){p.x=Math.max(10,Math.min(246,m.from.x+(target.x-m.face*22-m.from.x)*u));p.y=Math.max(companionMinY(e.world),Math.min(212,m.from.y+(target.y-m.from.y)*u));p.face=m.face;p.z=0;place(e,role,p);}
    if(t===1||!target){m.dashing=false;e.animalAttacks[role]=newAnimalAttack('melee',e.animalForms[role],e.world.level);}
   }else if(!a)delete this.melees[role];
   else if(!m.hit&&a.elapsed>=attackContact('melee')&&a.elapsed<.7){for(const t of e.enemies)if(Math.abs(t.x-p.x)<=45&&Math.abs(t.y-p.y)<=18&&m.face*(t.x-p.x)>=-4){if(e.hitEnemy(t,p,animalFor(e.animalForms[role]).damage)){m.hit=true;break;}}}
  }
  for(const [role,cast]of Object.entries(this.casts)){
   const a=e.animalAttacks[role];if(!a||!e.powers[role]||!e.connected[role]||cast.level!==e.world.level){delete this.casts[role];continue;}
   if(a.elapsed<attackContact('special'))continue;
   const p=actor(e,role),spec=SPECIALS[cast.animal],mouth=animalFor(cast.animal).mouth||[30,50];
   for(let i=0;i<spec.count;i++)this.projectiles.push({...spec,animal:cast.animal,role,level:cast.level,face:cast.face,origin:p.x,x:p.x+cast.face*Math.min(28,mouth[0]),y:p.y,z:-Math.min(55,mouth[1]),age:0,delay:i*(spec.spacing||0),lane:(i-(spec.count-1)/2)*(spec.spread||0),life:3.5,hits:new Set()});
   delete this.casts[role];
  }
  for(const p of this.projectiles){
   if(p.level!==e.world.level||!e.connected[p.role]){p.life=0;continue;}if(p.delay>0){p.delay-=dt;continue;}
   p.age+=dt;p.life-=dt;const target=forwardTarget(e.enemies,p,p.face,p.origin),oldX=p.x;
   if(target){const dx=target.x-p.x,dy=target.y+p.lane*.2-p.y,dz=(target.z||0)-12-p.z,d=Math.hypot(dx,dy,dz)||1,step=Math.min(d,p.speed*dt);p.x+=p.face*Math.max(.15,Math.abs(dx)/d)*step;p.y+=dy/d*step;p.z+=dz/d*step;}
   else{p.x+=p.face*p.speed*dt;p.y+=Math.sin(p.age*5)*p.lane*dt;p.z+=(-15-p.z)*dt*3;}
   for(const t of e.enemies){const close=p.age<=dt&&p.face*(t.x-p.origin)>=0&&p.face*(t.x-p.origin)<=38&&Math.abs(t.y-p.y)<=18;if(p.hits.has(key(t))||p.face*(t.x-p.origin)<0||!close&&(Math.abs(t.y-p.y)>16||Math.abs((t.z||0)-12-p.z)>24||t.x<Math.min(oldX,p.x)-10||t.x>Math.max(oldX,p.x)+10))continue;
    if(e.hitEnemy(t,{x:t.x,y:p.y,z:(t.z||0),face:p.face},animalFor(p.animal).damage)){p.hits.add(key(t));if(!p.pierce){p.life=0;break;}}
   }
  }
  this.projectiles=this.projectiles.filter(p=>p.life>0&&p.x>-40&&p.x<296);
 }
 draw(c,time){
  c.save();c.scale(2,2);
  for(const p of this.projectiles){if(p.delay>0)continue;c.save();c.translate(p.x,p.y+p.z);c.scale(p.face,1);drawProjectile(c,p,time);c.restore();}
  c.restore();
 }
}
function drawProjectile(c,p,time){
 const s=p.size;c.fillStyle=p.color;c.strokeStyle='#f5ffff';c.lineWidth=1.4;c.lineCap='round';c.lineJoin='round';
 const poly=pts=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*s,y*s):c.moveTo(x*s,y*s));c.closePath();c.fill();c.stroke();};
 if(p.shape==='rainbow'){for(const [i,color]of ['#ff7d9d','#ffd76b','#80efab','#81ceff','#c5a6ff'].entries()){c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(-35,i*2-4);c.lineTo(8,i*2-4);c.stroke();}return;}
 if(p.shape==='bolt'){c.strokeStyle=p.color;c.lineWidth=4;c.beginPath();c.moveTo(-30,-3);c.lineTo(-15,7);c.lineTo(-12,-7);c.lineTo(0,4);c.lineTo(10,0);c.stroke();return;}
 if(p.shape==='cyclone'){for(let i=0;i<5;i++){c.beginPath();c.ellipse(Math.sin(time*14+i)*3,i*5-12,4+i*2,2,0,0,Math.PI*2);c.stroke();}return;}
 if(p.shape==='flame'||p.shape==='fireball'){c.beginPath();c.moveTo(-s*2,-s);c.quadraticCurveTo(-s,0,-s*1.8,s);c.quadraticCurveTo(s*1.8,s,s,0);c.quadraticCurveTo(s,-s,-s*2,-s);c.fill();c.fillStyle='#ffed90';c.beginPath();c.ellipse(0,0,s*.7,s*.35,0,0,Math.PI*2);c.fill();return;}
 if(p.shape==='bubble'){c.globalAlpha=.7;c.beginPath();c.arc(0,Math.sin(p.age*8)*3,s,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.arc(-2,-2,s*.6,3.3,4.7);c.stroke();return;}
 if(p.shape==='moon'){c.beginPath();c.arc(0,0,s,0,Math.PI*2);c.fill();c.fillStyle='#6174bd';c.beginPath();c.arc(-s*.4,-s*.3,s*.7,0,Math.PI*2);c.fill();return;}
 if(p.shape==='honey'||p.shape==='venom'){c.beginPath();c.ellipse(0,Math.sin(p.age*8)*3,s*1.3,s*.7,0,0,Math.PI*2);c.fill();c.fillStyle='#fff9b0';c.fillRect(0,-3,4,2);return;}
 c.rotate(p.shape==='plate'||p.shape==='club'?time*9:0);
 if(p.shape==='club'){poly(Array.from({length:16},(_,i)=>{const r=i%2?.7:1.2;return [Math.cos(i*Math.PI/8)*r,Math.sin(i*Math.PI/8)*r];}));}
 else if(p.shape==='rock')poly([[-1,-.5],[-.4,-1],[.7,-.7],[1,.4],[.2,1],[-.8,.6]]);
 else if(p.shape==='ice'||p.shape==='horn')poly([[-1,-.35],[1.6,0],[-1,.35],[-.5,0]]);
 else if(p.shape==='plate')poly([[-1,-.2],[0,-1.3],[1,.2],[0,1.2]]);
 else if(p.shape==='fang'||p.shape==='claw'){poly([[-1,-.8],[.6,-.5],[1.2,1],[-.2,.3]]);if(p.shape==='claw'){c.translate(-s*.6,0);poly([[-1,-.8],[.6,-.5],[1.2,1],[-.2,.3]]);}}
 else{c.rotate(p.shape==='feather'?-.3:.3);c.beginPath();c.ellipse(0,0,s*1.4,s*.5,0,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.moveTo(-s,0);c.lineTo(s,0);c.stroke();}
}
