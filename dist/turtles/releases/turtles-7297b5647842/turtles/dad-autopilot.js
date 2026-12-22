import {enemyKey} from './directional-hits.js';
import {companionMinY,ridingStage} from './native-memory.js';

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const direction=(delta,tolerance)=>Math.abs(delta)>tolerance?Math.sign(delta):0;
const distance=(a,b)=>Math.hypot(a.x-b.x,1.6*(a.y-b.y));
const idle={x:0,y:0,attack:false};

// The native enemy table also holds scenery, projectiles and pickups. Walking
// up to an elevator or a wrecking ball and repeatedly attacking stalls the team.
const props=new Set([0x08,0x0e,0x14,0x18,0x2c,0x30,0x34,0x36,0x5c,0x74,0x7e,0x96,
 0xb6,0xc8,0xda,0xf0,0x106,0x112]);
const obstacles=new Set([0x0a,0x0c,0x1c,0x1e,0x20,0x22,0x24,0x28,0x2a,0x2e,0x32,
 0x64,0x66,0x68,0x70,0x82,0x8c,0x92,0x94,0x9e,0xbc,0xd6,0x104,0x118,0x11a,0x11c,0x11e,0x120]);

// Look a short way along each moving shot, ignoring shots already passing by.
function approaching(p,shot){
 const dx=p.x-shot.x,dy=p.y-shot.y,{vx,vy}=shot;
 const t=clamp((dx*vx+dy*vy)/(vx*vx+vy*vy||1),0,.29);
 return Math.abs(dx-vx*t)<15&&Math.abs(dy-vy*t)<13;
}
function danger(e,p){
 const {bosses,pretzel}=e;
 for(const b of bosses.records.values()){
  if(b.special&&b.special.age>2.62&&b.special.age<3)return 'storm';
 }
 if(bosses.blasts.some(b=>Math.abs(distance(p,b)-145*b.age)<42))return 'storm';
 if(bosses.missiles.some(s=>approaching(p,s))||pretzel.shards.some(s=>approaching(p,s)))return 'shot';
 if(pretzel.boss&&(pretzel.phase==='warning'||pretzel.phase==='roll'))return 'roll';
}

// Decide on a controller gesture a few times per second. All actions go
// through Dad's ordinary controller, including its recovery and charge times.
export class DadAutopilot{
 constructor(random=Math.random){this.random=random;this.reset();}
 reset(){
  this.manual=0;this.wait=.16;this.motion=idle;this.target=null;this.previous=null;
  this.laneTime=0;this.jumpWait=0;this.stuck=0;this.noDamage=0;
 }
 scan(enemies,p,team,top){
  let best=Infinity,target=null,close=0,count=0,obstacle=false;
  for(const t of enemies){
   if(!t.hp||t.dead||t.queued||t.x<0||t.x>256||props.has(t.type))continue;
   if(obstacles.has(t.type)){
    if(Math.abs(t.x-p.x)<42&&Math.abs(t.y-p.y)<15)obstacle=true;
    continue;
   }
   if(t.z>28||t.z<(t.boss?-105:-72)||t.y>222||t.y<top-28)continue;
   const d=distance(p,t);
   count++;
   if(d<44&&Math.abs(t.z)<20)close++;
   // Prefer a finish or a reach toward a teammate under pressure. Stick to
   // a target through a short recoil instead of turning on every crossing.
   let score=d+(t.hit||t.cooldown?18:0)+(Math.abs(t.z)>30?28:0);
   if(enemyKey(t)===this.target?.key)score-=22;
   if(t.hp<=5)score-=12;
   if(t.boss)score-=15;
   if(team.some(c=>distance(c,t)<33))score-=17;
   if(score<best){best=score;target=t;}
  }
  return {target,close,count,obstacle};
 }
 step(e,dt){
  this.manual=Math.max(0,this.manual-dt);
  if(this.manual>0)return null;
  const w=e.world,p=w.dad;
  if(p.dead||!p.type||e.isShielded('dad')){
   this.reset();return idle;
  }
  this.laneTime-=dt;this.jumpWait-=dt;this.wait-=dt;
  if(this.wait>0)return this.motion;
  this.wait=.09+this.random()*.075;
  // Native state 3 counts fresh button presses to break a grab. During
  // Raphael's own throw (39), let the animation finish before aiming again.
  if(p.state===3||p.state===39){
   this.previous=this.target=null;this.stuck=0;
   return this.move(p.state===39?0:this.motion.x>0?-1:1,0);
  }
  const last=this.previous,elapsed=last?e.time-last.time:0;
  const moving=this.motion.x||this.motion.y;
  const blocked=last&&moving&&Math.abs(p.x-last.x)<2&&Math.abs(p.y-last.y)<2&&w.cameraX===last.camera;
  this.stuck=blocked?this.stuck+elapsed:0;
  this.previous={x:p.x,y:p.y,camera:w.cameraX,time:e.time};

  const driver=e.inventory.driver,top=companionMinY(w);
  const team=e.children.map(role=>role==='jj'?w.jj:e.michelle).filter(c=>!c.dead&&!c.respawn);
  const {target,close,count,obstacle}=this.scan(e.enemies,p,team,top);
  const previous=this.target;
  this.target=target&&{key:enemyKey(target),x:target.x,y:target.y,hp:target.hp};
  const tracking=target&&previous?.key===this.target.key;
  this.noDamage=tracking&&target.hp===previous.hp?this.noDamage+elapsed:0;
  const threat=danger(e,p),grounded=Math.abs(p.z)<3;
  const canJump=grounded&&this.jumpWait<=0&&!e.attackPulse.dad;
  const dodge=p.y>(top+208)/2?-1:1;
  if(!driver&&grounded&&!e.shieldCooldowns.dad&&
     (threat==='storm'||(!p.invulnerable&&p.hp<=12&&close>=2))){
   return this.move(0,0,false,'shield');
  }
  if(threat==='roll'){
   const lane=e.pretzel.boss.y;
   if(Math.abs(p.y-lane)>22)return this.move(0,0);
   const escape=lane<top+24?1:lane>184?-1:Math.sign(p.y-lane)||dodge;
   return this.move(0,escape,false,e.pretzel.phase==='roll'&&canJump?'jump':null);
  }
  if((threat||obstacle)&&!p.invulnerable){
   if(canJump)return this.move(this.motion.x,0,false,'jump');
   if(grounded)return this.move(0,dodge);
  }
  // Break out of a corner, or come back at a guarded opponent from another
  // angle. Hold the detour long enough to clear a whole lane.
  if(this.stuck>.85||this.noDamage>3.6){
   this.stuck=this.noDamage=0;this.wait=.31+this.random()*.14;
   return this.move(p.x>175?-1:1,dodge,false,canJump?'jump':null);
  }
  if(!target){
   if(previous&&this.random()<.45){
    this.wait=.16+this.random()*.21;
    return this.move(0,0);
   }
   if(this.laneTime<=0){
    const center=team.length?team[0].y:175;
    this.lane=clamp(center+this.random()*32-16,top+6,201);
    this.laneTime=1.8+this.random()*2;
   }
   // In the two riding stages the scenery advances without Dad walking.
   return this.move(ridingStage(w.level)?direction(96-p.x,14):1,direction(this.lane-p.y,9));
  }
  return this.engage(e,target,tracking?previous:null,elapsed,canJump,count);
 }
 engage(e,target,previous,elapsed,canJump,count){
  const w=e.world,p=w.dad,driver=e.inventory.driver;
  const face=driver?.face??p.face;
  // Estimate one short step of travel, limiting the lead after a knockback.
  const lead=previous?Math.min(1.5,.11/elapsed):0;
  const dx=target.x-p.x,range=Math.abs(dx),side=Math.sign(dx)||face;
  const dy=target.y-p.y+clamp(lead*(target.y-(previous?.y??target.y)),-6,6);
  const gap=range+side*clamp(lead*(target.x-(previous?.x??target.x)),-10,10);
  const y=direction(dy,7),turn=face!==side&&range>3;
  const aligned=Math.abs(dy)<=12,high=Math.abs(target.z-p.z)>28;
  const storm=driver&&!driver.stormWait&&!driver.storm.special&&(target.boss||count>=3);
  if(canJump&&aligned&&((high&&range<55)||(!driver&&!ridingStage(w.level)&&gap>65&&gap<106&&this.random()<.17))){
   return this.move(gap>32?side:0,0,false,'jump');
  }
  if(driver){
   // Aim the selected boss's ranged attack down the lane without chasing
   // the opponent into melee range. The driver can turn and fire together.
   return this.move(turn||gap>150?side:0,y,aligned&&!high&&!driver.cooldown,storm?'power':null);
  }
  // The Rat King's boat stops riders well before its center. Strike at
  // the near edge of the hull instead of waiting to get within sai range.
  const reach=target.type===0x14a?94:target.type==='pretzel'?60:37;
  const attack=aligned&&!high&&!turn&&gap<=reach+6&&!e.cooldowns.dad&&!e.jumpPulse.dad;
  return this.move(turn||gap>reach-8?side:0,y,attack);
 }
 move(x,y,attack=false,action=null){
  this.motion={x,y,attack:false};
  if(action==='jump')this.jumpWait=1.1+this.random()*.65;
  return {x,y,attack,action};
 }
}
