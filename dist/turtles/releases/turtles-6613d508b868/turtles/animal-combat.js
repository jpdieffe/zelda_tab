import {hitLane} from './directional-hits.js';
import {animalFor} from './animals.js';
import {newAnimalAttack,attackContact} from './animal-animation.js';
import {put,word,companionMinY} from './native-memory.js';
export const SPECIAL_RECHARGE=7;
function beam(shape,color,inner,size=38){return {shape,color,inner,size,speed:530,pierce:true};}
export const SPECIALS={
 trex:beam('fireball','#ff381b','#ffbf19',42),
 unicorn:beam('rainbow','#ff47d3','#81ecff'),
 dragon:beam('flame','#08b984','#b0ff51',42),
 tiger:beam('bolt','#1261ff','#69faff'),
 phoenix:beam('feather','#ff234b','#ff912b'),
 gorilla:beam('rock','#5c34ec','#68b9ff',44),
 triceratops:beam('horn','#34df98','#fff570'),
 stegosaurus:beam('plate','#d71884','#ff9fd4'),
 ankylosaurus:beam('club','#6520ff','#df91ff',44),
 brachiosaurus:beam('leaf','#09af55','#aff877'),
 raptor:beam('claw','#00b2b5','#4efaff'),
 pterodactyl:beam('cyclone','#693fff','#9ee5ff'),
 mammoth:beam('ice','#267aff','#b1ffff',42),
 sabertooth:beam('fang','#ff6426','#fff06e'),
 wolf:beam('moon','#464af7','#a9c5ff'),
 bear:beam('honey','#f07d12','#ffe32e'),
 cobra:beam('venom','#1db523','#c5ff3c',35),
 octopus:beam('bubble','#006ced','#24ecff',42),
};
export function forwardTarget(enemies,p,face,origin=p.x){return enemies.filter(e=>e.hp>0&&!e.dead&&e.x>=0&&e.x<=256&&face*(e.x-origin)>=0&&face*(e.x-p.x)>=-3).sort((a,b)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.6)-Math.hypot(b.x-p.x,(b.y-p.y)*1.6))[0];}
const actor=(e,role)=>role==='jj'?e.world.jj:e.michelle;
function place(e,role,p){if(role!=='jj')return;for(const [offset,n]of [[8,p.x],[12,p.y],[16,p.z||0]])put(e.ram,0x470+offset,Math.round(n));put(e.ram,0x476,0);put(e.ram,0x47a,0);const f=word(e.ram,0x474);put(e.ram,0x474,p.face<0?f|0x2020:f&~0x2020);}
export class AnimalCombat{
 constructor(){this.clear();}
 clear(){this.melees={};this.casts={};this.projectiles=[];}
 cancel(role){delete this.melees[role];delete this.casts[role];this.projectiles=this.projectiles.filter(p=>p.role!==role);}
 locked(role){return !!(this.melees[role]||this.casts[role]);}
 scroll(dx,dy){for(const cast of Object.values(this.casts)){cast.x-=dx;cast.y-=dy;}for(const p of this.projectiles){p.x-=dx;p.origin-=dx;p.y-=dy;}}
 busy(role){return !!this.melees[role]?.dashing;}
 melee(e,role){
  const p=actor(e,role);if(p.dead||p.respawn)return false;
  const target=e.enemies.filter(t=>t.hp>0&&t.x>=8&&t.x<=248&&t.y>=companionMinY(e.world)-12&&Math.abs(t.z||0)<=30).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  const face=target?Math.sign(target.x-p.x)||p.face:p.face;
  // Yellow connects on the input frame; its recovery pose never blocks another press.
  p.face=face;if(target){p.x=Math.max(10,Math.min(246,target.x-face*22));p.y=Math.max(companionMinY(e.world),Math.min(212,target.y));p.z=0;}
  place(e,role,p);e.meleeCooldowns[role]=0;
  e.animalAttacks[role]={...newAnimalAttack('melee',e.animalForms[role],e.world.level),elapsed:attackContact('melee')};
  this.melees[role]={level:e.world.level};
  for(const t of e.enemies)if(Math.abs(t.x-p.x)<=45&&Math.abs(t.y-p.y)<=18&&face*(t.x-p.x)>=-4&&e.hitEnemy(t,p,animalFor(e.animalForms[role]).damage))break;
  return true;
 }
 special(e,role){
  if(!e.powers[role]||!SPECIALS[e.animalForms[role]]||e.powerCooldowns[role]||e.animalAttacks[role]||this.melees[role])return false;
  const p=actor(e,role);if(p.dead||p.respawn)return false;
  const animal=e.animalForms[role];e.powerCooldowns[role]=SPECIAL_RECHARGE;e.animalAttacks[role]=newAnimalAttack('special',animal,e.world.level);
  const data=e.inputs?.[role];
  const face=data&&performance.now()-data.at<700&&Math.abs(data.x)>.25?Math.sign(data.x):p.face;
  if(p.face!==face){p.face=face;place(e,role,p);}
  this.casts[role]={animal,face,x:p.x,y:p.y,z:p.z||0,level:e.world.level,elapsed:0};return true;
 }
 step(e,dt){
  for(const [role,m]of Object.entries(this.melees)){
   const p=actor(e,role),a=e.animalAttacks[role];
   if(!e.powers[role]||!e.connected[role]||p.dead||p.respawn||m.level!==e.world.level){delete this.melees[role];continue;}
   if(!a)delete this.melees[role];
  }
  for(const [role,cast]of Object.entries(this.casts)){
   const p=actor(e,role);if(!e.powers[role]||!e.connected[role]||p.dead||p.respawn||e.animalForms[role]!==cast.animal||cast.level!==e.world.level){delete this.casts[role];continue;}
   cast.elapsed+=dt;if(cast.elapsed<attackContact('special'))continue;
   const spec=SPECIALS[cast.animal],mouth=animalFor(cast.animal).mouth;
   const muzzle=cast.animal==='cobra'?14:mouth[0],height=cast.animal==='cobra'?16:Math.min(63,mouth[1]);
   this.projectiles.push({...spec,...cast,role,muzzle,origin:cast.x,x:cast.x+cast.face*muzzle,
    z:cast.z-height,age:0,life:1.28,hits:new Set()});
   delete this.casts[role];
  }
  for(const p of this.projectiles){
   if(p.level!==e.world.level||!e.connected[p.role]||!e.powers[p.role]||e.animalForms[p.role]!==p.animal){p.life=0;continue;}
   p.age+=dt;p.life-=dt;
   // Keep the full column on screen after its leading edge clears the far side.
   const length=Math.min(320,p.face*(p.x-p.origin)+p.speed*dt);
   p.x=p.origin+p.face*length;
   if(p.life>0)hitLane(e,p,0,length+p.size,p.size,animalFor(p.animal).damage,p.size,-12);
  }
  this.projectiles=this.projectiles.filter(p=>p.life>0);
 }
 draw(c,time){
  c.save();c.beginPath();c.rect(0,64,512,384);c.clip();c.scale(2,2);
  for(const p of this.projectiles){c.save();c.translate(p.x,p.y+p.z);c.scale(p.face,1);drawBlast(c,p,time);c.restore();}
  c.restore();
 }
}
function drawBlast(c,p,time){
 const length=Math.max(0,p.face*(p.x-p.origin)-p.muzzle),s=p.size,phase=p.age*18;
 const rainbow=p.shape==='rainbow',fire=['flame','fireball','feather'].includes(p.shape);
 c.globalAlpha=Math.min(1,(p.life??1)*4);
 // A narrow emitter at the mouth fans out into the full-width beam.
 c.beginPath();c.moveTo(-length,-7);c.lineTo(-length+40,-s*1.3);
 c.lineTo(s*1.4,-s*1.3);c.lineTo(s*1.4,s*1.3);c.lineTo(-length+40,s*1.3);c.lineTo(-length,7);c.closePath();c.clip();
 const glow=c.createLinearGradient(0,-s,0,s);
 const colors=rainbow?['#ff438000','#ff245f','#ff8c26','#fff45e','#5aff9a','#3bdcff','#5562ff','#c054ff','#c054ff00']:
  [p.color+'00',p.color,p.inner,'#fffeeb','#ffffff','#fffeeb',p.inner,p.color,p.color+'00'];
 colors.forEach((color,i)=>glow.addColorStop(i/(colors.length-1),color));
 c.fillStyle=glow;c.beginPath();c.moveTo(-length,-s);c.lineTo(0,-s);
 c.ellipse(0,0,s,s,0,-Math.PI/2,Math.PI/2);c.lineTo(-length,s);c.closePath();c.fill();
 // Flowing edges and white-hot core. The particles travel away from the caster.
 c.lineCap='round';
 for(const side of [-1,1]){
  c.strokeStyle=p.inner;c.lineWidth=3;c.beginPath();
  for(let x=-length;x<=0;x+=3)c.lineTo(x,side*(s*.78+Math.sin(x*.12-phase)*3));
  c.stroke();
 }
 c.fillStyle=rainbow?'#ffffff96':'#fff';c.fillRect(-length,-2,length+s*.8,4);
 c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.ellipse(0,0,s*.86,s*.87,0,-1.6,1.6);c.stroke();
 for(let i=0;i<20;i++){
  const x=-length+((p.age*320+i*43)%(length+s)),side=i%2?1:-1;
  const y=side*(s*(.36+(i%7)*.10)+Math.sin(phase+i)*3);
  c.strokeStyle=i%3?'#ffffffbf':p.inner;c.fillStyle=i%2?p.inner:p.color;
  c.lineWidth=1.5;c.beginPath();
  if(p.shape==='bubble'||p.shape==='honey'){
   c.arc(x,y,2+i%5,0,2*Math.PI);c.stroke();
  }else if(fire){
   c.moveTo(x-26,y);c.quadraticCurveTo(x-8,y-side*10,x+6,y);c.lineTo(x-4,y+side*4);c.fill();
  }else{
   c.moveTo(x-26,y);
   if(p.shape==='bolt'||p.shape==='claw'){c.lineTo(x-12,y-side*6);c.lineTo(x-16,y+side*6);}
   c.lineTo(x,y+Math.sin(time*14+i)*3);c.stroke();
   if(i%4===0){c.fillStyle='#fff';c.fillRect(x-1,y-5,2,10);c.fillRect(x-5,y-1,10,2);}
  }
 }
}
