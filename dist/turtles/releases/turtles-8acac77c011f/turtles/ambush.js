import {companionMinY,ridingStage} from './native-memory.js';
import {spawnNativeSoldier,syncNativeSoldier} from './native-reinforcements.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.6);
export const MAX_REINFORCEMENTS=4;
const ENTRY_INTERVAL=.4;

// One admission decision per tick for every bonus wave combined. Sync *all*
// previous owners before a freed slot can be assigned to another soldier.
export class ReinforcementQueue{
 constructor(){this.wait=0;this.next=0;this.retryNative=0;}
 step(waves,dt,world,players,hurt,native,challenger=null){
  const owners=new Set(),standalone=[];
  this.retryNative=Math.max(0,this.retryNative-dt);
  // A wheel boss also counts toward the bonus fighter limit.
  let active=challenger?1:0;
  if(challenger)standalone.push(challenger);
  for(const wave of waves){
   if(wave.level===null)continue;
   if(wave.level!==world.level){wave.clear();continue;}
   for(const u of wave.units){
    if(u.nativeSlot){
     if(!native||owners.has(u.nativeSlot)){
      u.nativeSlot=null;u.queued=u.hp>0;
     }else{
      syncNativeSoldier(native.ram,u,dt,companionMinY(world));
      if(u.nativeSlot)owners.add(u.nativeSlot);
      else if(u.hp>0)this.retryNative=2;
     }
    }
    if(u.nativeSlot)active++;
    else if(!u.queued&&u.hp>0){active++;standalone.push(u);}
   }
  }
  this.wait=Math.max(0,this.wait-dt);
  // Keep room for the stage's own actors even when multiple waves overlap.
  const stage=world.enemies.filter(t=>!owners.has(t.slot)).length;
  if(this.wait<=1e-6&&active<MAX_REINFORCEMENTS&&active+stage<6&&players.some(p=>!p.dead&&!p.respawn)){
   for(let n=0;n<waves.length;n++){
    const i=(this.next+n)%waves.length,wave=waves[i];
    const unit=wave.units.find(u=>u.queued&&u.hp>0&&u.delay<=0);
    if(!unit)continue;
    if(native){
     const entry=entryPoint(unit,world,players,standalone);
     if(!entry)continue;
     Object.assign(unit,entry);
     // A room script can repeatedly erase extra soldiers. Give it a
     // short break before trying native slots again. Ordinary congestion
     // just waits off screen, so a full room never generates a pile-up.
     if(unit.standalone||this.retryNative)unit.standalone=true;
     else if(!spawnNativeSoldier(native.ram,native.rom,unit)){
      unit.x=unit.side<0?-24:280;
      continue;
     }
    }
    unit.queued=false;
    this.wait=ENTRY_INTERVAL;this.next=(i+1)%waves.length;
    break;
   }
  }
  for(const wave of waves)wave.step(dt,world,players,hurt);
 }
}

function entryPoint(unit,world,players,standalone){
 const top=Math.min(198,companionMinY(world)+6),bottom=206;
 const span=bottom-top,lanes=4;
 // Keep attackers apart and avoid dropping them directly on a player.
 for(const side of unit.bothSides?[unit.side,-unit.side]:[unit.side]){
  const x=side<0?8:248;
  for(let i=0;i<lanes;i++){
   const y=Math.round(top+span*((unit.id+i)%lanes)/(lanes-1));
   if(players.some(p=>!p.dead&&!p.respawn&&Math.abs(x-p.x)<30&&Math.abs(y-p.y)<20))continue;
   const occupied=p=>Math.abs(x-p.x)<24&&Math.abs(y-p.y)<14;
   if(world.enemies.some(occupied)||standalone.some(occupied))continue;
   return {x,y,z:0,face:-side};
  }
 }
 return null;
}

export class Ambush{
 constructor(){this.clear();}
 clear(){this.units=[];this.level=null;this.previous=null;this.completed=false;}
 get remaining(){let n=0;for(const u of this.units)if(u.hp>0)n++;return n;}
 get targets(){return this.units.filter(e=>!e.queued&&!e.nativeSlot&&e.hp>0&&e.delay<=0&&e.x>=0&&e.x<=256);}
 owns(t){return this.units.some(u=>!u.queued&&u.hp>0&&(u===t||u.nativeSlot&&u.nativeSlot===t.slot&&u.type===t.type));}
 start(world,{count=50,duration=30,bothSides=false,append=false}={}){
  if(this.remaining&&!append)return false;if(!append)this.clear();this.completed=false;this.level=world.level;this.previous=world;
  const top=companionMinY(world);
  const offset=this.units.length;
  for(let i=0;i<count;i++){
   const side=bothSides&&i%2?-1:1;
   this.units.push({
    ambush:true,id:offset+i,queued:true,side,bothSides,type:[352,358,362][i%3],
    x:side<0?-24:280,y:top+8+(i*17)%Math.max(1,200-top),z:0,hp:12,face:-side,
    delay:i*duration/Math.max(1,count-1),strikeCooldown:0,hit:0,attack:0,fade:0,walk:i*.7,speed:39+i%5*4
   });
  }
  return true;
 }
 moveTo(world){
  // Level changes discard the old native actors, never outstanding defeats.
  this.level=world.level;this.previous=world;
  for(const u of this.units){
   u.nativeSlot=null;u.queued=u.hp>0;u.standalone=false;u.fade=0;
   if(u.queued)u.x=u.side<0?-24:280;
  }
 }
 restore(world,units){
  this.clear();
  if(!Array.isArray(units)||units.length>600)return;
  this.level=world.level;this.previous=world;
  this.units=units.filter(u=>u&&[352,358,362].includes(u.type)&&['x','y','hp','delay','speed'].every(k=>Number.isFinite(u[k]))).map((u,id)=>{
   const s=u.nativeSlot;
   const nativeSlot=!u.retired&&Number.isInteger(s)&&s>=0x8d0&&s<0xcc0&&(s-0x8d0)%0x70===0?s:null;
   return {...u,id,ambush:true,nativeSlot,queued:!nativeSlot&&u.hp>0,side:u.side<0?-1:1};
  });
 }
 hit(target,source,damage=4){
  const e=this.units.find(e=>e===target);if(!e||e.queued||e.nativeSlot||e.hp<=0||e.delay>0||e.hit||Math.abs(e.x-source.x)>48||Math.abs(e.y-source.y)>18||Math.abs(e.z-(source.z||0))>30)return false;
  e.hp=Math.max(0,e.hp-damage);e.hit=.24;e.x+=source.face<0?-7:7;if(!e.hp)e.fade=.35;return true;
 }
 step(dt,world,players,hurt){
  if(this.level===null)return;
  if(world.level!==this.level){this.clear();return;}
  const old=this.previous;this.previous=world;
  const dx=old&&!ridingStage(world.level)?((world.cameraX-old.cameraX+32768)&65535)-32768:0;
  const dy=old&&!ridingStage(world.level)?((world.cameraY-old.cameraY+32768)&65535)-32768:0;
  for(const e of this.units){
   if(e.nativeSlot)continue;
   e.fade=Math.max(0,e.fade-dt);if(e.hp<=0)continue;
   if(e.delay>0){e.delay=Math.max(0,e.delay-dt);if(e.delay===0)e.x=e.side<0?-24:280;continue;}
   if(e.queued)continue;
   e.x-=Math.abs(dx)<120?dx:0;e.y-=Math.abs(dy)<120?dy:0;
   e.hit=Math.max(0,e.hit-dt);e.strikeCooldown=Math.max(0,e.strikeCooldown-dt);e.attack=Math.max(0,e.attack-dt);
   const target=players.filter(p=>!p.dead&&!p.respawn).reduce((best,p)=>!best||distance(e,p)<distance(e,best)?p:best,null);
   if(!target)continue;
   e.face=target.x<e.x?-1:1;e.walk+=dt*9;
   if(!e.hit){
    if(e.x<8||e.x>248)e.x+=Math.sign(128-e.x)*e.speed*dt;
    else if(Math.abs(target.x-e.x)>15)e.x+=Math.sign(target.x-e.x)*Math.min(Math.abs(target.x-e.x)-15,e.speed*dt);
    e.y+=clamp(target.y-e.y,-dt*32,dt*32);
    if(!e.strikeCooldown&&Math.abs(target.x-e.x)<24&&Math.abs(target.y-e.y)<13&&Math.abs(target.z)<15){e.attack=.25;e.strikeCooldown=1.3;if(!target.protected)hurt(target,e);}
   }
   e.x=clamp(e.x,-16,340);e.y=clamp(e.y,companionMinY(world),212);
  }
  if(this.units.length&&!this.remaining)this.completed=true;
 }
 draw(c,time,forms){
  for(const e of this.units.filter(e=>!e.queued&&!e.nativeSlot&&e.delay<=0&&(e.hp>0||e.fade)&&e.x<=288).sort((a,b)=>a.y-b.y)){
   const frames= forms[e.type]?.frames||forms[352]?.frames;if(!frames?.length)continue;
   c.save();c.globalAlpha=e.hp>0?1:e.fade/.35;c.translate(Math.round(e.x)*2,Math.round(e.y)*2);
   c.fillStyle='#090f2266';c.beginPath();c.ellipse(0,0,20,6,0,0,Math.PI*2);c.fill();c.scale(e.face<0?-2:2,2);
   c.drawImage(frames[Math.floor(e.walk)%frames.length],-64,-96-(e.hp<=0?(1-e.fade/.35)*12:0));
   if(e.hit>0){c.fillStyle='#fff2a8';c.fillRect(-4,-30,8,3);c.fillRect(-1,-33,3,9);}
   if(e.attack>0){c.strokeStyle='#ffbd7a';c.lineWidth=2;c.beginPath();c.arc(15,-22,10,-1,1);c.stroke();}
   c.restore();
  }
 }
}
