import {enemyKey,hitLane} from './directional-hits.js';

export const TURTLE_WEAPONS={
 stomp:{name:'Stomp Laser',icon:'💥',melee:'STOMP',hint:'Stomp to send swirling pink lasers both ways!',reload:.68},
 porcupine:{name:'Porcupine Gun',icon:'🦔',melee:'FIRE',hint:'Hold fire to shoot porcupines. They aim for enemies!',reload:.34},
};
const actor=(e,role)=>role==='jj'?e.world.jj:e.michelle;
const visible=t=>t.hp>0&&!t.dead&&t.x>=0&&t.x<=256&&t.y>=40&&t.y<=230;
const distance=(p,t)=>Math.hypot(t.x-p.x,t.y-p.y,(t.z||0)-p.z);
const impact=.17;
function aim(enemies,p,key){
 const targets=enemies.filter(visible);
 return targets.find(t=>enemyKey(t)===key)||
  targets.reduce((best,t)=>!best||distance(p,t)<distance(p,best)?t:best,null);
}

export class TurtleWeapons{
 constructor(){this.clear();}
 clear(){this.poses={};this.shots=[];}
 cancel(role){delete this.poses[role];this.shots=this.shots.filter(s=>s.role!==role);}
 scroll(dx,dy){for(const s of this.shots){s.x-=dx;s.origin-=dx;s.y-=dy;}}
 attack(e,role){
  const p=actor(e,role),id=e.animalForms[role];
  if(p.dead||!p.hp||p.respawn||e.meleeCooldowns[role]||this.poses[role]?.waiting)return false;
  const pose={role,id,level:e.world.level,age:0,face:p.face};
  this.poses[role]=pose;
  e.meleeCooldowns[role]=TURTLE_WEAPONS[id].reload;
  if(id==='porcupine'){
   const t=aim(e.enemies,p);
   if(t)pose.face=Math.sign(t.x-p.x)||p.face;
   // Start at the muzzle, or closer for enemies already inside the barrel.
   const x=p.x+pose.face*(t?Math.min(27,Math.abs(t.x-p.x)):27);
   this.shots.push({...pose,x,origin:x,y:p.y,z:p.z||0,target:t&&enemyKey(t)});
  }
  return true;
 }
 step(e,dt){
  const valid=s=>e.connected[s.role]&&e.powers[s.role]&&e.animalForms[s.role]===s.id&&
   s.level===e.world.level&&!actor(e,s.role).dead&&!actor(e,s.role).respawn;
  for(const [role,pose] of Object.entries(this.poses)){
   if(!valid(pose)||e.isShielded(role)){delete this.poses[role];continue;}
   // A press in mid-jump queues a stomp for landing.
   if(pose.id==='stomp'&&pose.age<impact){
    pose.waiting=Math.abs(actor(e,role).z||0)>4;
    if(pose.waiting)continue;
   }
   const prev=pose.age;
   pose.age+=dt;
   if(pose.id==='stomp'&&prev<impact&&pose.age>=impact){
    const p=actor(e,role);
    for(const face of [-1,1])this.shots.push({...pose,face,x:p.x,origin:p.x,y:p.y,age:0,hits:new Set()});
   }
   if(pose.age>=.42)delete this.poses[role];
  }
  this.shots=this.shots.filter(s=>{
   if(!valid(s))return false;
   s.age+=dt;
   if(s.id==='stomp'){
    const before=s.face*(s.x-s.origin);
    s.x+=s.face*270*dt;
    hitLane(e,s,before-52,before+270*dt+8,23,16,26);
    return s.x>=-60&&s.x<=316&&s.age<1.4;
   }
   const t=aim(e.enemies,s,s.target);
   if(t){
    s.target=enemyKey(t);
    const d=distance(s,t),k=Math.min(1,230*dt/(d||1));
    s.face=Math.sign(t.x-s.x)||s.face;
    s.x+=(t.x-s.x)*k;s.y+=(t.y-s.y)*k;s.z+=((t.z||0)-s.z)*k;
    if(d<=230*dt+9&&e.hitEnemy(t,s,12))return false;
   }else s.x+=s.face*230*dt;
   return s.x>=-18&&s.x<=274&&s.age<1.8;
  });
 }
 drawTurtle(c,p,image,id){
  const pose=this.poses[p.role],age=pose?.age,stomp=pose?.id==='stomp';
  const face=pose?.face||p.face;
  c.save();c.translate(Math.round(p.x)*2,Math.round(p.y+p.z)*2);c.scale(face*2,2);
  if(stomp&&!pose.waiting){
   if(age<impact){
    const lift=Math.sin(Math.PI*age/impact);
    c.translate(0,-lift*12);c.rotate(-lift*.14);
   }else{
    const t=(age-impact)/.25;
    c.strokeStyle='#ff76d9';c.lineWidth=3*(1-t);
    c.beginPath();c.ellipse(0,0,8+38*t,2+8*t,0,0,2*Math.PI);c.stroke();
    for(let i=0;i<7;i++){c.fillStyle=i%2?'#fff6fe':'#ff44bb';c.fillRect((i-3)*(4+7*t),-3-(i%3+1)*8*Math.sin(t*Math.PI),3,3);}
    c.scale(1,1-.24*Math.sin(Math.PI*Math.min(1,t*2)));
   }
  }
  c.drawImage(image,-64,-96);
  if(id==='porcupine')drawGun(c,age);
  c.restore();
 }
 draw(c){
  c.save();c.scale(2,2);
  for(const s of this.shots){
   c.save();c.translate(s.x,s.y+(s.z||0)-(s.id==='stomp'?12:21));c.scale(s.face,1);
   if(s.id==='stomp')drawLaser(c,s);
   else drawPorcupine(c,s.age);
   c.restore();
  }
  c.restore();
 }
}

export function drawWeaponIcon(c,id){
 c.save();
 if(id==='stomp'){
  c.translate(36,22);c.scale(.58,.76);
  drawLaser(c,{x:52,origin:0,face:1,age:0});
 }else{
  c.translate(25,24);c.scale(1.42,1.42);
  drawPorcupine(c,0);
 }
 c.restore();
}
function drawGun(c,age){
 const kick=age<.12?1-age/.12:0;
 c.translate(6-4*kick,-22);
 // Brass barrel, striped muzzle and a green hand on the grip.
 c.fillStyle='#1d122d';c.fillRect(0,-6,21,12);c.fillRect(17,-8,8,16);c.fillRect(1,4,7,7);
 c.fillStyle='#91472a';c.fillRect(1,-4,17,8);c.fillRect(19,-6,4,12);
 c.fillStyle='#ffb53f';c.fillRect(1,-4,16,4);c.fillRect(19,-6,4,8);
 c.fillStyle='#ffefaa';c.fillRect(3,-4,11,2);c.fillRect(19,-5,4,2);
 c.fillStyle='#26334c';for(let i=0;i<3;i++)c.fillRect(6+4*i,-2,2,4);
 c.fillStyle='#315e2c';c.fillRect(-2,1,9,7);c.fillStyle='#a8e459';c.fillRect(-2,1,7,4);
 if(kick){c.fillStyle='#fff895';c.fillRect(26,-2,11*kick,4);c.fillRect(28,-5,3,10);}
}
function drawLaser(c,s){
 const len=Math.min(52,s.face*(s.x-s.origin));
 c.lineCap='round';
 for(const [color,width] of [['#f8009c55',21],['#ff1595',10],['#ffb9ec',6],['#fffaff',3]]){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(-len,0);c.lineTo(0,0);c.stroke();
 }
 for(const phase of [0,Math.PI]){
  c.beginPath();
  for(let x=-len;x<=0;x+=1)c.lineTo(x,Math.sin(x*.23-s.age*24+phase)*9);
  c.strokeStyle='#c5007b';c.lineWidth=4;c.stroke();c.strokeStyle=phase?'#ff78df':'#fff4ff';c.lineWidth=2;c.stroke();
 }
 c.fillStyle='#fff';c.fillRect(-2,-10,3,20);c.fillRect(-8,-2,15,4);
}
function drawPorcupine(c,age){
 c.translate(0,Math.sin(age*32)*1.5);
 const oval=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();};
 c.fillStyle='#ffe99499';c.fillRect(-25,-2,17,2);c.fillRect(-20,3,12,2);
 for(let i=0;i<9;i++){
  c.save();c.rotate(-.25+i*.25);
  c.beginPath();c.moveTo(-5,-4);c.lineTo(-15-(i%2)*2,-3);c.lineTo(-6,1);c.closePath();
  c.lineWidth=1.4;c.strokeStyle='#30172d';c.stroke();c.fillStyle=i%2?'#e28a48':'#fff1cc';c.fill();c.restore();
 }
 oval(-2,0,10,8,'#30172d');oval(-2,0,8,7,'#8e472c');
 oval(4,1,7,6,'#ffbd75');oval(7,3,5,3,'#fff0c3');oval(11,1,2,2,'#30172d');
 oval(5,-1,2,2.5,'#30172d');oval(5,-2,.8,.8,'white');oval(0,-4,2,2,'#de7b51');
 oval(-5,7,3,1.8,'#401f25');oval(4,7,3,1.8,'#401f25');
}
