import {companionMinY,ridingStage} from './native-memory.js';
import {spawnNativeSoldier,syncNativeSoldier} from './native-reinforcements.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.6);
// Extra attackers have their own slots so a 50-soldier storm cannot overwrite
// native bosses, pickups, or the original stage's remaining-enemy counter.
export class Ambush{
 constructor(){this.clear();}
 clear(){this.units=[];this.level=null;this.previous=null;this.completed=false;}
 get remaining(){return this.units.filter(e=>e.hp>0).length;}
 get targets(){return this.units.filter(e=>!e.nativeSlot&&e.hp>0&&e.delay<=0&&e.x>=-32&&e.x<=288);}
 start(world,{count=50,duration=30,bothSides=false,append=false}={}){
  if(this.remaining&&!append)return false;if(!append)this.clear();this.completed=false;this.level=world.level;this.previous=world;
  const top=companionMinY(world);
  const offset=this.units.length;this.units.push(...Array.from({length:count},(_,i)=>({ambush:true,id:offset+i,side:bothSides&&i%2?-1:1,type:[352,358,362][i%3],x:bothSides&&i%2?-24:280+i%3*5,y:top+8+(i*17)%Math.max(1,200-top),z:0,hp:12,face:-1,delay:i*duration/(count-1),cooldown:0,strikeCooldown:0,hit:0,attack:0,fade:0,walk:i*.7,speed:39+i%5*4})));
  return true;
 }
 hit(target,source,damage=4){
  const e=this.units.find(e=>e===target);if(!e||e.hp<=0||e.delay>0||e.hit||Math.abs(e.x-source.x)>48||Math.abs(e.y-source.y)>18||Math.abs(e.z-(source.z||0))>30)return false;
  e.hp=Math.max(0,e.hp-damage);e.hit=.24;e.x+=source.face<0?-7:7;if(!e.hp)e.fade=.35;return true;
 }
 step(dt,world,players,hurt,native){
  if(this.level===null)return;
  if(world.level!==this.level){this.clear();return;}
  const old=this.previous;this.previous=world;
  const dx=old&&!ridingStage(world.level)?((world.cameraX-old.cameraX+32768)&65535)-32768:0;
  const dy=old&&!ridingStage(world.level)?((world.cameraY-old.cameraY+32768)&65535)-32768:0;
  for(const e of this.units){
   if(native&&syncNativeSoldier(native.ram,e,dt))continue;
   e.fade=Math.max(0,e.fade-dt);if(e.hp<=0)continue;
   if(e.delay>0){e.delay=Math.max(0,e.delay-dt);if(e.delay===0)e.x=e.side<0?-24:280;continue;}
   e.x-=Math.abs(dx)<120?dx:0;e.y-=Math.abs(dy)<120?dy:0;
   if(native&&e.x>=8&&e.x<=248){spawnNativeSoldier(native.ram,native.rom,e);continue;}
   e.hit=Math.max(0,e.hit-dt);e.strikeCooldown=Math.max(0,e.strikeCooldown-dt);e.attack=Math.max(0,e.attack-dt);
   const target=players.filter(p=>!p.dead&&!p.respawn).reduce((best,p)=>!best||distance(e,p)<distance(e,best)?p:best,null);
   if(!target)continue;
   e.face=target.x<e.x?-1:1;e.walk+=dt*9;
   if(!e.hit){
    if(Math.abs(target.x-e.x)>15)e.x+=Math.sign(target.x-e.x)*Math.min(Math.abs(target.x-e.x)-15,e.speed*dt);
    e.y+=clamp(target.y-e.y,-dt*32,dt*32);
    if(!e.strikeCooldown&&Math.abs(target.x-e.x)<24&&Math.abs(target.y-e.y)<13&&Math.abs(target.z)<15){e.attack=.25;e.strikeCooldown=1.3;if(!target.protected)hurt(target,e);}
   }
   e.x=clamp(e.x,-16,340);e.y=clamp(e.y,companionMinY(world),212);
  }
  if(this.units.length&&!this.remaining)this.completed=true;
 }
 draw(c,time,forms){
  for(const e of [...this.units].sort((a,b)=>a.y-b.y)){
   if(e.nativeSlot||e.delay>0||e.hp<=0&&!e.fade||e.x>288)continue;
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
