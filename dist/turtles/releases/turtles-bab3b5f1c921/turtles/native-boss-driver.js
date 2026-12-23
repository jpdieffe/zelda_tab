import {pretzelAvatar,drawSnack} from './pretzel-art.js';
import {bossAvatar} from './boss-avatar.js';
import {BossBattles} from './boss-battles.js';
import {hitLane} from './directional-hits.js';

export const STORM_RECHARGE=30;
const attacks={
 pretzel:['TWIST','#ff6337','pretzel'],
 0xfe:['CANNON','#ff8133','bolt'],
 0x144:['RAY GUN','#ffcd32','bolt'],
 0x146:['ROCKET FIST','#51edff','rocket'],
 0x148:['SHELL DISC','#c5ff47','disc'],
 0x14a:['TORPEDO','#ff4d4d','rocket'],
 0x14e:['BLASTER','#ff9970','bolt'],
 0x150:['SLASH','#b588ff','slash'],
 0x152:['UFO RAY','#33eeff','bolt'],
 0x56:['CLAW WAVE','#ffbe57','slash'],
 0x1a0:['CLAW WAVE','#ffbe57','slash'],
 0x1a2:['KNIFE','#96ebff','slash'],
 0x1a8:['CANNON','#ff9955','rocket'],
 0x1ac:['SONIC DISC','#ff78c9','disc'],
 0x1ae:['FIRE WAVE','#6bff79','slash'],
};

// Raphael remains the live controller and collision body, including on riding
// stages. This driver only owns the overlay and the attacks Dad actually fires.
export class NativeBossDriver{
 constructor(item){
  this.item=item;
  [this.label,this.color,this.kind]=attacks[item.type];
  this.shots=[];this.cooldown=0;this.stormWait=STORM_RECHARGE;
  this.specials=new BossBattles();
  this.storm={type:item.type,manual:true,hp:1,special:null};
  this.specials.records.set(0x400,this.storm);
 }
 start(e){
  this.frames=this.item.type==='pretzel'?pretzelAvatar():bossAvatar(this.item);
  this.forms={[this.item.type]:{frames:this.frames,bossCrop:{x:0,y:0,w:128,h:120}}};
  this.face=e.world.dad.face;this.level=e.world.level;
 }
 steer(e){
  const input=e.inputs.dad;
  if(performance.now()-input.at<700&&Math.abs(input.x)>.25)this.face=Math.sign(input.x);
 }
 action(e,type){
  const p=e.world.dad;
  if(!p.type||p.dead||!p.hp)return false;
  if(type==='power'){
   if(this.stormWait>0||this.storm.special)return false;
   this.stormWait=STORM_RECHARGE;this.storm.special={age:0,volley:0};
   e.say('Dad’s missile storm!',4);return true;
  }
  if(type!=='attack'||this.cooldown>0)return false;
  this.steer(e);
  this.cooldown=.32;
  this.shots.push({origin:p.x,x:p.x,y:p.y,z:p.z,face:this.face,age:0,hits:new Set()});
  return true;
 }
 scroll(dx,dy){
  for(const s of this.shots){s.origin-=dx;s.x-=dx;s.y-=dy;}
 }
 step(e,dt){
  const dad=e.world.dad;
  if(this.level!==e.world.level||dad.dead||!dad.type){
   this.stop();this.level=e.world.level;this.face=dad.face;return;
  }
  this.steer(e);
  this.cooldown=Math.max(0,this.cooldown-dt);
  this.stormWait=Math.max(0,this.stormWait-dt);
  this.shots=this.shots.filter(s=>{
   const before=(s.x-s.origin)*s.face;
   s.age+=dt;s.x+=s.face*325*dt;
   hitLane(e,s,before-16,before+325*dt+15,19,16,32,s.z);
   return s.x>=-25&&s.x<=281&&s.age<1;
  });
  if(this.specials.danger){
   // Keep each wave unit's identity when forwarding a missile hit.
   const targets=e.enemies.map(t=>({...t,target:t,role:t.ambush?'wave'+e.waves.findIndex(w=>w.owns(t))+':'+t.id:t.slot}));
   this.specials.step(dt,e.world,e.ram,targets,(p,source)=>
    e.hitEnemy(p.target,{...p,face:source.x<p.x?1:-1},16));
  }
 }
 draw(c,e){
  const p=e.world.dad;
  if(!p.type||p.dead||!e.world.active)return;
  const flying=[0x144,0x152].includes(this.item.type),n=this.frames.length;
  const data=e.inputs.dad,moving=performance.now()-data.at<700&&(data.x||data.y);
  const attack=this.cooldown>.13;
  const frame=attack?n-1:(moving||flying)?Math.floor(e.time*10)%Math.max(1,n-1):0;
  const bob=Math.sin(e.time*(moving?16:5))*(flying?3:moving?1.8:.6);
  c.save();c.beginPath();c.rect(0,64,512,358);c.clip();c.scale(2,2);
  c.save();c.translate(p.x,p.y);c.scale(this.face,1);
  c.fillStyle='#12082670';c.beginPath();c.ellipse(0,0,23,5,0,0,Math.PI*2);c.fill();
  const foot=({0x14a:126,0x14e:122,0x152:94,0xfe:101})[this.item.type]||96;
  c.translate(0,p.z+bob-(flying?9:0));
  if(attack)c.rotate(-.09*Math.sin((.32-this.cooldown)*16));
  if([0x14a,0x14e,0xfe].includes(this.item.type))c.scale(.8,.8);
  c.drawImage(this.frames[frame],-64,-foot);c.restore();
  // A small arrow makes the firing direction visible on symmetrical vehicles.
  c.save();c.translate(p.x,p.y+p.z-4);c.scale(this.face,1);c.fillStyle='#ff605d';
  c.beginPath();c.moveTo(18,-4);c.lineTo(26,0);c.lineTo(18,4);c.fill();c.strokeStyle='#fff';c.stroke();c.restore();
  for(const s of this.shots){
   c.save();c.translate(s.x,s.y+s.z-26);c.scale(s.face,1);this.drawShot(c,s.age);c.restore();
  }
  c.restore();this.specials.draw(c,this.forms,{hud:false});
 }
 drawShot(c,age){
  c.fillStyle=this.color+'88';c.fillRect(-26,-3,27,6);
  c.strokeStyle=this.color;c.fillStyle=this.color;c.lineWidth=4;
  if(this.kind==='pretzel')drawSnack(c,age,true);
  else if(this.kind==='slash'){
   for(let i=0;i<2;i++){c.beginPath();c.arc(-13-7*i,0,20,-1.25,1.25);c.stroke();c.lineWidth=2;c.strokeStyle='#fff';}
  }else if(this.kind==='disc'){
   c.rotate(age*19);c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.stroke();
   c.fillStyle='#fff';c.fillRect(-13,-1,26,2);c.fillRect(-1,-13,2,26);
  }else if(this.kind==='rocket'){
   c.fillStyle='#ffbc33';c.fillRect(-17,-3,9,6);c.fillStyle='#263045';c.fillRect(-10,-6,16,12);
   c.fillStyle='#d4ebff';c.fillRect(-8,-4,14,8);c.fillStyle=this.color;c.fillRect(4,-5,5,10);c.fillRect(9,-3,3,6);
  }else{
   c.beginPath();c.ellipse(0,0,14,7,0,0,2*Math.PI);c.fill();c.fillStyle='#fff';c.fillRect(-12,-2,21,4);
  }
 }
 stop(){
  this.shots=[];this.cooldown=0;this.storm.special=null;
  this.specials.missiles=[];this.specials.blasts=[];this.specials.hurt={};
 }
}
