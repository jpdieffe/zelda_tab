import {BOSSES,isBoss} from './boss-info.js';
import {word,put,readPlayer} from './native-memory.js';
import {Ambush} from './ambush.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Reduce the original family boost sixfold: Baxter's native 96 HP becomes 800.
const HEALTH_VERSION=2,healthScale=50/6;
export class BossBattles{
 constructor(){this.clear();}
 clear(){this.level=null;this.records=new Map();this.rush=new Ambush();this.rushLeft=0;this.missiles=[];this.blasts=[];this.hurt={};}
 // Run before companion attacks, including bosses entering from off screen.
 sync(r){
  const level=word(r,0x82);if(this.level!==level){this.clear();this.level=level;}
  for(let slot=0x8d0;slot<0xcc0;slot+=0x70){
   const p=readPlayer(r,slot),old=this.records.get(slot);
   if(!isBoss(p.type)){this.records.delete(slot);continue;}
   if(old&&old.type===p.type){old.hp=p.hp;continue;}
   // State zero is native initialization; Krang sets his difficulty HP there.
   if(!p.state||!p.hp||p.hp>0x7fff)continue;
   const max=clamp(Math.round(p.hp*healthScale),1,32767);put(r,slot+0x4a,max);
   this.records.set(slot,{slot,type:p.type,max,hp:max,half:false,clock:0,special:null});
  }
 }
 step(dt,world,r,players,hurt,announce){
  if(!world.active)return;
  const running=this.rushLeft>0;
  this.rushLeft=Math.max(0,this.rushLeft-dt);
  // The boss calls for help for one minute. Discard overdue requests at
  // the end of the timer, leaving anyone already fighting on the field.
  if(running&&!this.rushLeft)this.rush.units=this.rush.units.filter(u=>!u.queued);
  for(const role of Object.keys(this.hurt))this.hurt[role]=Math.max(0,this.hurt[role]-dt);
  for(const b of this.records.values()){
   if(!b.hp||b.hp>0x7fff){b.special=null;continue;}
   if(!b.manual&&!b.half&&b.hp<=b.max/2){
    b.half=true;this.rush.start(world,{count:150,duration:60,bothSides:true,append:true});this.rushLeft=60;
    announce('Half health! Enemies from BOTH sides for 60 seconds!',5);
   }
   if(!b.manual){
    b.clock+=dt;
    if(b.clock>=30&&!b.special){
     const p=readPlayer(r,b.slot);
     b.clock-=30;b.special={age:0,x:p.x,y:p.y,z:p.z,volley:0};
     announce(BOSSES[b.type]+' is growing! Get ready to dodge!',4);
    }
   }
   if(!b.special)continue;
   const s=b.special;s.age+=dt;
   if(!b.manual&&s.age<3){put(r,b.slot+8,s.x);put(r,b.slot+12,s.y);put(r,b.slot+16,s.z);}
   if(s.age>=3&&s.volley===0){this.blasts.push({x:128,y:156,age:0});}
   while(s.volley<3&&s.age>=3+s.volley*.45){
    for(let i=0;i<12;i++){
     const angle=Math.PI*2*i/12+s.volley*.17;
     this.missiles.push({x:128,y:150,vx:Math.cos(angle)*85,vy:Math.sin(angle)*48,life:4.5});
    }
    s.volley++;
   }
   if(s.age>=6)b.special=null;
  }
  const strike=(p,source)=>{if(!this.hurt[p.role]&&!p.dead&&!p.respawn&&Math.abs(p.z||0)<15&&hurt(p,source)){this.hurt[p.role]=1;return true;}return false;};
  for(const blast of this.blasts){blast.age+=dt;const radius=blast.age*145;for(const p of players)if(Math.abs(Math.hypot(p.x-blast.x,(p.y-blast.y)*1.6)-radius)<14)strike(p,blast);}
  this.blasts=this.blasts.filter(b=>b.age<1.2);
  for(const m of this.missiles){m.x+=m.vx*dt;m.y+=m.vy*dt;m.life-=dt;for(const p of players)if(Math.abs(p.x-m.x)<12&&Math.abs(p.y-m.y)<11&&strike(p,m)){m.life=0;break;}}
  this.missiles=this.missiles.filter(m=>m.life>0&&m.x>-30&&m.x<286&&m.y>50&&m.y<245);
 }
 get danger(){return this.missiles.length>0||this.blasts.length>0||[...this.records.values()].some(b=>b.special);}
 save(){return {healthVersion:HEALTH_VERSION,level:this.level,records:[...this.records.values()].map(b=>({...b,special:null})),rushLeft:this.rushLeft,rush:this.rush.units.map(u=>({...u}))};}
 restore(data,world,r){
  this.clear();this.level=world.level;
  if(data?.level!==world.level)return;
  for(const b of data.records||[]){
   if(!Number.isInteger(b.slot)||b.slot<0x8d0||b.slot>=0xcc0||(b.slot-0x8d0)%0x70||!isBoss(b.type)||word(r,b.slot+0x14)!==b.type||!Number.isFinite(b.max)||b.max<1||b.max>32767)continue;
   const max=data.healthVersion===HEALTH_VERSION?b.max:Math.max(1,Math.round(b.max/6));
   let hp=word(r,b.slot+0x4a);
   // Preserve damage already dealt, and never revive a defeated native boss.
   if(data.healthVersion!==HEALTH_VERSION&&hp>0&&hp<=0x7fff){hp=clamp(Math.round(hp*max/b.max),1,max);put(r,b.slot+0x4a,hp);}
   this.records.set(b.slot,{slot:b.slot,type:b.type,max,hp,half:b.half===true,clock:clamp(Number(b.clock)||0,0,30),special:null});
  }
  this.rush.restore(world,data.rush);
  this.rushLeft=clamp(Number(data.rushLeft)||0,0,60);
  if(!this.rushLeft)this.rush.units=this.rush.units.filter(u=>!u.queued);
 }
 draw(c,forms,{hud=true}={}){
  for(const b of this.records.values()){
   const s=b.special;if(!s||!b.hp)continue;
   const image=s.image||=forms[b.type]?.frames?.[0],growth=Math.min(1,s.age/2);
   if(s.age<3.8){
    c.save();c.globalAlpha=s.age<3?1:Math.max(0,1-(s.age-3)/.8);c.fillStyle='#341d5aaa';c.fillRect(0,64,512,358);
    if(image){const crop=s.crop||=forms[b.type].bossCrop||{x:24,y:24,w:80,h:90};const w=crop.w*2+(500-crop.w*2)*growth,h=crop.h*2+(350-crop.h*2)*growth;c.drawImage(image,crop.x,crop.y,crop.w,crop.h,256-w/2,246-h/2,w,h);}
    c.fillStyle='#fff5a6';c.font='bold 20px monospace';c.textAlign='center';c.fillText(s.age<2?'BOSS GROWING!':s.age<3?'BRACE FOR BLAST!':'MISSILE STORM!',256,101);c.restore();
   }
  }
  for(const b of this.blasts){c.save();c.strokeStyle='#ffb547';c.lineWidth=16*(1-b.age/1.2);c.globalAlpha=1-b.age/1.2;c.beginPath();c.ellipse(b.x*2,b.y*2,b.age*290,b.age*180,0,0,Math.PI*2);c.stroke();c.restore();}
  for(const m of this.missiles){c.save();c.translate(m.x*2,m.y*2);c.rotate(Math.atan2(m.vy,m.vx));c.fillStyle='#ff794a';c.beginPath();c.moveTo(-18,-4);c.lineTo(-28,0);c.lineTo(-18,4);c.fill();c.fillStyle='#f1f7ff';c.fillRect(-16,-4,18,8);c.fillStyle='#ff3b7e';c.beginPath();c.moveTo(2,-5);c.lineTo(10,0);c.lineTo(2,5);c.fill();c.restore();}
  if(!hud)return;
  let y=87;
  for(const b of this.records.values())if(b.hp>0&&b.hp<=0x7fff){c.fillStyle='#151725e8';c.fillRect(16,y,480,24);c.fillStyle='#64283c';c.fillRect(20,y+16,472,5);c.fillStyle='#ff6397';c.fillRect(20,y+16,472*clamp(b.hp/b.max,0,1),5);c.fillStyle='#fff0c4';c.font='bold 11px monospace';c.textAlign='left';c.fillText(`${BOSSES[b.type].toUpperCase()}  ${b.hp} / ${b.max}`,22,y+12);y+=26;}
  if(this.rushLeft>0){c.fillStyle='#1d102de8';c.fillRect(80,393,352,24);c.fillStyle='#ffdd80';c.font='bold 13px monospace';c.textAlign='center';c.fillText(`BOTH SIDES! ${Math.ceil(this.rushLeft)}s`,256,410);}
  return y;
 }
}
