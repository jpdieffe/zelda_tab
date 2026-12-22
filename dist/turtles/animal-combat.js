import {animalFor,HOUSEHOLD} from './animals.js';
import {comboAttack,COMBO,newAnimalAttack,attackContact} from './animal-animation.js';
import {put,word,companionMinY} from './native-memory.js';
import {SPECIALS,advanceSpecial,drawSpecial} from './animal-specials.js';
import {playPowerSound} from './power-audio.js';
export {SPECIALS};
export const SPECIAL_RECHARGE=7;
export function forwardTarget(enemies,p,face,origin=p.x){return enemies.filter(e=>e.hp>0&&!e.dead&&e.x>=0&&e.x<=256&&face*(e.x-origin)>=0&&face*(e.x-p.x)>=-3).sort((a,b)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.6)-Math.hypot(b.x-p.x,(b.y-p.y)*1.6))[0];}
const actor=(e,role)=>role==='jj'?e.world.jj:e.michelle;
function place(e,role,p){if(role!=='jj')return;for(const [offset,n]of [[8,p.x],[12,p.y],[16,p.z||0]])put(e.ram,0x470+offset,Math.round(n));put(e.ram,0x476,0);put(e.ram,0x47a,0);const f=word(e.ram,0x474);put(e.ram,0x474,p.face<0?f|0x2020:f&~0x2020);}
export class AnimalCombat{
 constructor(){this.clear();}
 clear(){this.melees={};this.casts={};this.projectiles=[];}
 cancel(role){delete this.melees[role];delete this.casts[role];this.projectiles=this.projectiles.filter(p=>p.role!==role);}
 locked(role){return !!(this.melees[role]?.active||this.casts[role]);}
 scroll(dx,dy){for(const cast of Object.values(this.casts)){cast.x-=dx;cast.y-=dy;}for(const p of this.projectiles){p.x-=dx;p.origin-=dx;p.y-=dy;}}
 busy(role){return !!this.melees[role]?.dashing;}
 melee(e,role,held=false){
  const p=actor(e,role);if(p.dead||!p.hp||p.respawn)return false;
  const animal=e.animalForms[role],level=e.world.level;
  let chain=this.melees[role];
  if(!chain||chain.animal!==animal||chain.level!==level){
   chain=this.melees[role]={animal,level,last:0,queue:[],window:0};
  }
  const playing=e.animalAttacks[role]?.kind==='melee';
  // A held button is sampled every frame. Only real presses can buffer a
  // follow-up during an active move, up to one full five-hit chain.
  if(held&&(playing||chain.queue.length||this.casts[role]))return false;
  if(chain.queue.length>=COMBO.length-1)return false;
  const combo=chain.last%COMBO.length+1;
  chain.last=combo;chain.window=.65;chain.active=true;
  const connected=this.strike(e,role,combo);
  if(playing)chain.queue.push({combo,connected});
  else e.animalAttacks[role]=comboAttack(animal,level,combo);
  return true;
 }
 strike(e,role,combo){
  const p=actor(e,role);
  const target=e.enemies.filter(t=>t.hp>0&&t.x>=8&&t.x<=248&&t.y>=companionMinY(e.world)-12&&Math.abs(t.z||0)<=30).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  const face=target?Math.sign(target.x-p.x)||p.face:p.face;
  // Yellow connects on the input frame; its recovery pose never blocks another press.
  p.face=face;if(target){p.x=Math.max(10,Math.min(246,target.x-face*22));p.y=Math.max(companionMinY(e.world),Math.min(212,target.y));p.z=0;}
  place(e,role,p);e.meleeCooldowns[role]=0;
  const damage=animalFor(e.animalForms[role]).damage;
  for(const t of e.enemies)if(Math.abs(t.x-p.x)<=45&&Math.abs(t.y-p.y)<=18&&face*(t.x-p.x)>=-4&&e.hitEnemy(t,p,combo===COMBO.length?damage*1.5:damage))return true;
  return false;
 }
 special(e,role){
  const pose=e.animalAttacks[role];
  if(!e.powers[role]||!SPECIALS[e.animalForms[role]]||e.powerCooldowns[role]||this.casts[role])return false;
  if(pose&&(pose.kind!=='melee'||pose.elapsed===0))return false;
  delete this.melees[role];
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
   if(!e.powers[role]||!e.connected[role]||p.dead||p.respawn||m.level!==e.world.level||m.animal!==e.animalForms[role]){
    delete this.melees[role];if(a?.kind==='melee')e.animalAttacks[role]=null;continue;
   }
   m.window-=dt;m.active=!!(a||m.queue.length);
   if(!a&&m.queue.length){
    const {combo,connected}=m.queue.shift();
    // Retry a buffered hit if the target was recovering at button-down.
    if(!connected)this.strike(e,role,combo);
    e.animalAttacks[role]=comboAttack(m.animal,m.level,combo);
    m.window=.65;
   }else if(!a&&m.window<=0)delete this.melees[role];
  }
  for(const [role,cast]of Object.entries(this.casts)){
   const p=actor(e,role);if(!e.powers[role]||!e.connected[role]||p.dead||p.respawn||e.animalForms[role]!==cast.animal||cast.level!==e.world.level){delete this.casts[role];continue;}
   cast.elapsed+=dt;if(cast.elapsed<attackContact('special'))continue;
   const spec=SPECIALS[cast.animal],mouth=animalFor(cast.animal).mouth;
   if(HOUSEHOLD[cast.animal]||['sonic','flame','honey'].includes(spec.shape))playPowerSound(e.gm?.Module?.AL?.currentCtx,spec.shape);
   const [muzzle,height]=mouth;
   this.projectiles.push({...spec,...cast,role,muzzle,origin:cast.x,x:cast.x+cast.face*muzzle,
    z:cast.z-height,age:0,life:1.28,hits:new Set()});
   delete this.casts[role];
  }
  for(const p of this.projectiles){
   if(p.level!==e.world.level||!e.connected[p.role]||!e.powers[p.role]||e.animalForms[p.role]!==p.animal){p.life=0;continue;}
   advanceSpecial(e,p,dt);
  }
  this.projectiles=this.projectiles.filter(p=>p.life>0);
 }
 draw(c,time){
  c.save();c.beginPath();c.rect(0,64,512,384);c.clip();c.scale(2,2);
  for(const p of this.projectiles){c.save();c.translate(p.origin,p.y+p.z);c.scale(p.face,1);drawSpecial(c,p);c.restore();}
  c.restore();
 }
}
