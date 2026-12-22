import {companionMinY} from './native-memory.js';
import {drawBadPretzel} from './pretzel-art.js';

export const PRETZEL_HP=420;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const left=62,right=194;

// This challenger lives in screen space, outside the original stage's sprite
// slots. It can share the arena with a scripted boss without replacing it.
export class PretzelBattle{
 constructor(){this.clear();}
 clear(){
  this.boss=null;this.riders=new Set();this.shards=[];this.hurt={};
  this.phase='idle';this.time=0;this.burst=null;
 }
 get danger(){return !!this.boss&&(this.phase!=='stalk'||this.shards.length>0);}
 start(world,winners,partner){
  if(!this.boss){
   this.clear();
   this.boss={slot:'pretzel',type:'pretzel',boss:true,hp:PRETZEL_HP,z:0,flash:0};
   const positions=winners.map(role=>role==='jj'?world.jj.x:partner?.x??world.dad.x);
   this.enter(world,positions.reduce((sum,x)=>sum+x,0)/positions.length);
  }
  for(const role of winners)this.riders.add(role);
 }
 enter(world,focus=world.dad.x){
  this.level=world.level;this.shards=[];this.hurt={};this.turn=0;
  this.boss.x=focus<128?right:left;this.boss.y=170;
  this.phase='stalk';this.time=1.45;
 }
 save(){
  return this.boss?.hp>0?{hp:this.boss.hp,riders:[...this.riders]}:null;
 }
 restore(world,saved){
  this.clear();
  if(!Array.isArray(saved?.riders)||!Number.isFinite(saved.hp)||saved.hp<=0)return;
  const riders=['jj','michelle'].filter(r=>saved.riders.includes(r));
  if(!riders.length)return;
  this.start(world,riders);this.boss.hp=Math.min(PRETZEL_HP,saved.hp);
 }
 hit(source,damage){
  const b=this.boss;
  if(!b?.hp||!Number.isFinite(damage)||damage<=0||
     !(Math.abs(b.x-source.x)<=58&&Math.abs(b.y-source.y)<=26&&Math.abs(source.z||0)<=48))return false;
  b.hp=Math.max(0,b.hp-Math.min(24,damage));b.flash=.15;
  return true;
 }
 step(dt,world,players,hurt){
  if(this.burst&&(this.burst.age+=dt)>.8)this.burst=null;
  const b=this.boss;if(!b)return;
  if(!b.hp){
   const burst={x:b.x,y:b.y,age:0},riders=this.riders;
   this.clear();this.burst=burst;return riders;
  }
  if(world.level!==this.level)this.enter(world);
  const alive=players.filter(p=>!p.dead&&p.hp&&!p.respawn);
  if(!alive.length)return;
  const riders=alive.filter(p=>this.riders.has(p.role));
  const team=riders.length?riders:alive,target=team[Math.floor(this.turn/2)%team.length];
  for(const p of alive)this.hurt[p.role]=Math.max(0,(this.hurt[p.role]||0)-dt);
  b.flash=Math.max(0,b.flash-dt);this.time-=dt;
  const furious=b.hp<=PRETZEL_HP/2;
  if(this.phase==='stalk'){
   const y=clamp(target.y,Math.max(115,companionMinY(world)),205);
   b.y+=clamp(y-b.y,-52*dt,52*dt);
   if(this.time<=0){
    // Commit to this lane before charging. Moving, jumping and blocking
    // all work during the warning, even if the boss chose another child.
    this.phase=this.turn%2?'windup':'warning';this.time=.9;
    this.from=b.x;this.to=b.x<128?right:left;
    this.aim=Math.atan2(target.y-b.y,target.x-b.x);
   }
  }else if(this.phase==='warning'&&this.time<=0){
   this.phase='roll';this.time=.82;
  }else if(this.phase==='roll'){
   const progress=clamp(1-this.time/.82,0,1);
   b.x=this.from+(this.to-this.from)*progress;
   for(const p of alive)if(Math.abs(p.x-b.x)<40&&Math.abs(p.y-b.y)<18)this.strike(p,b,hurt);
   if(this.time<=0){this.phase='stalk';this.time=furious?.95:1.4;this.turn++;}
  }else if(this.phase==='windup'&&this.time<=0){
   const count=furious?2:1;
   for(let i=-count;i<=count;i++){
    const a=this.aim+i*.29;
    this.shards.push({x:b.x,y:b.y,vx:Math.cos(a)*105,vy:Math.sin(a)*105,age:0});
   }
   this.phase='stalk';this.time=furious?1.3:1.75;this.turn++;
  }
  this.shards=this.shards.filter(s=>{
   s.age+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
   for(const p of alive)if(Math.abs(s.x-p.x)<14&&Math.abs(s.y-p.y)<11&&Math.abs(p.z||0)<13&&!p.jump){
    this.strike(p,s,hurt);return false;
   }
   return s.age<2.6&&s.x>=-8&&s.x<=264&&s.y>70&&s.y<=228;
  });
 }
 strike(p,source,hurt){
  if(this.hurt[p.role])return;
  // A clean jump clears this pass, even if the turtle lands while the
  // trailing edge of the pretzel is still touching the player's lane.
  if(p.jump||Math.abs(p.z||0)>=13||hurt(p,source))this.hurt[p.role]=1.1;
 }
 draw(c,time){
  const b=this.boss;if(!b&&!this.burst)return;
  c.save();c.beginPath();c.rect(0,64,512,384);c.clip();c.scale(2,2);
  if(b){
   const warning=this.phase==='warning',windup=this.phase==='windup',roll=this.phase==='roll';
   if(warning){
    c.save();c.translate(b.x,b.y);c.scale(Math.sign(this.to-this.from),1);
    c.fillStyle='#ff244747';c.fillRect(-54,-17,240,34);
    c.strokeStyle='#fff481';c.lineWidth=1;c.strokeRect(-54,-17,240,34);
    c.lineWidth=3;
    for(let x=44+(time*60)%25;x<181;x+=25){c.beginPath();c.moveTo(x,-6);c.lineTo(x+6,0);c.lineTo(x,6);c.stroke();}
    c.restore();
   }
   c.save();c.translate(b.x,b.y);
   c.beginPath();c.ellipse(0,1,40,7,0,0,Math.PI*2);c.fillStyle='#240b2b77';c.fill();
   c.translate(0,-33+Math.sin(time*5)*2);
   if(roll)c.rotate(Math.sign(this.to-this.from)*(1-this.time/.82)*Math.PI*2);
   if(warning||windup)c.translate(Math.sin(time*60)*1.7,0);
   if(b.flash)c.scale(1.05,.94);
   drawBadPretzel(c,time,warning||windup,b.flash>.05);c.restore();
   for(const s of this.shards){
    c.save();c.translate(s.x,s.y-19);c.rotate(Math.atan2(s.vy,s.vx));
    c.fillStyle='#ff532788';c.fillRect(-19,-3,20,6);c.rotate(s.age*12);
    c.fillStyle='#fff5b5';c.strokeStyle='#c5082e';c.lineWidth=2;
    c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10);c.restore();
   }
  }
  if(this.burst){
   const {x,y,age}=this.burst;c.globalAlpha=1-age/.8;
   for(let i=0;i<34;i++){
    const a=i*2.4,r=(50+i%7*13)*age;
    c.fillStyle=['#ff2537','#fffbd4','#ffaf19'][i%3];
    c.fillRect(x+Math.cos(a)*r,y-30+Math.sin(a)*r+age*age*90,4,4);
   }
  }
  c.restore();
 }
 drawHUD(c,y){
  if(!this.boss)return;
  const warning=this.phase==='warning'&&this.time>.2?'MOVE!':this.phase==='warning'||this.phase==='roll'?'JUMP!':this.phase==='windup'?'DODGE!':'';
  c.save();c.fillStyle='#380c21f5';c.fillRect(38,y,436,24);
  c.font='bold 12px monospace';c.textAlign='left';c.fillStyle='#fff1bf';
  c.fillText(`BAD PRETZEL   ${this.boss.hp} / ${PRETZEL_HP}`,46,y+12);
  c.fillStyle='#ffeb46';c.fillText(warning,405,y+12);
  c.fillStyle='#79233e';c.fillRect(44,y+16,424,5);
  c.fillStyle='#ff4147';c.fillRect(44,y+16,424*this.boss.hp/PRETZEL_HP,5);c.restore();
 }
}
