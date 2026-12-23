import {PretzelBattle} from './pretzel-battle.js';
import {DadAutopilot} from './dad-autopilot.js';
import {drawMount} from './pretzel-art.js';
import {NativeReinforcementArt} from './native-reinforcements.js';
import {BossInventory} from './boss-inventory.js';
import {HEART_GOAL,TURTLE_WEAPONS,TurtleWeapons} from './turtle-weapons.js';
import {AnimalCombat} from './animal-combat.js';
import {loadAnimalSprites} from './illustrated-animals.js';
import {installGiantDamage,setGiantDamage,giantTurtle} from './giant-turtle.js';
import {BossBattles} from './boss-battles.js';
import {LEVELS} from './boss-info.js';
import {ROM_SHA256,romOffset,word,put,readWorld,queueCompanionHit,stateBlock,findMemory,turtlePieces,turtlePalette,rasterSprite,enemyPieces,enemyPalettes} from './native-memory.js?v=rampage-1';
import {RampageQuestions} from './rampage-questions.js?v=rampage-1';
import {drawRampage,drawSurfboard} from './rampage-art.js?v=rampage-1';
import {cameraScroll,ridingStage,companionMinY,queuePlayerHit,readWeapon} from './native-memory.js';
import {ANIMALS,DEFAULT_ANIMALS,animalFor,AnimalRewards} from './animals.js';
import {Ambush,ReinforcementQueue} from './ambush.js';
import {TEAM_REWARDS,nextReward} from './team-rewards.js';
import {SHIELD_SECONDS,SHIELD_RECHARGE,shellPixels} from './shell-shield.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const input=()=>({x:0,y:0,attack:false,at:0});
const TYPES={dad:8,jj:2};
const POWER_SECONDS=45;
const GUARD_FRAMES=4;
// Remove only the frames we added. A previous hit or a real shield can
// provide its own immunity, and the native timer ticks between browser frames.
function finishPilotFrame(ram,guard){
 if(word(ram,0x82)!==guard.level||word(ram,0x414)!==TYPES.dad)return;
 const timer=word(ram,0x46e);
 if(timer<=GUARD_FRAMES)put(ram,0x46e,Math.max(0,timer-guard.extra));
 // Guard direct health changes too, including a drop to zero on this life.
 // Keep healing and never carry health to another life or stage.
 const hp=word(ram,0x44a);
 if(hp<guard.hp&&word(ram,0x1aa0)===guard.spares)put(ram,0x44a,guard.hp);
}
export class NativeEngine{
 autopilot=null;
 pilotGuard=null;
 questions=new RampageQuestions();
 animalCombat=new AnimalCombat();
 weapons=new TurtleWeapons();
 pretzel=new PretzelBattle();
 inventory=new BossInventory();
 powers={jj:0,michelle:0};
 powerCooldowns={jj:0,michelle:0};
 animalForms={...DEFAULT_ANIMALS};
 animalRewards=new AnimalRewards();
 meleeCooldowns={jj:0,michelle:0};
 attackAnimations={jj:0,michelle:0};
 animalAttacks={jj:null,michelle:null};
 animalMotion={jj:{walk:0,moving:false},michelle:{walk:0,moving:false}};
 giantDamageEnabled=false;
 rewardChoice='animal';
 ambush=new Ambush();
 heartWave=new Ambush();
 heartWinners=new Set();
 reinforcements=new ReinforcementQueue();
 bosses=new BossBattles();
 ambushHurtCooldowns={dad:0,jj:0,michelle:0};
 ambushHitCooldowns={dad:0,jj:0};
 pendingHeal={};
 shields={dad:0,jj:0,michelle:0};
 shieldCooldowns={dad:0,jj:0,michelle:0};
 resetting=false;
 constructor(frame,canvas){this.frame=frame;this.canvas=canvas;this.ready=false;this.paused=false;this.inputs={dad:input(),jj:input(),michelle:input()};this.connected={dad:true,jj:false,michelle:false};this.keys=[new Set(),new Set()];this.assist={jj:null};this.cooldowns={dad:0,jj:0};this.jumpPulse={dad:0,jj:0};this.attackPulse={dad:0,jj:0};this.healCooldown=0;this.transformCooldown=0;this.disguise=null;this.time=0;this.michelle={x:120,y:190,z:0,hp:64,respawn:0,invulnerable:0,attack:0,cooldown:0,jump:0,face:1,walk:0};this.effects=[];this.forms={};this.notice='';this.noticeLeft=0;this.cache=new Map();this.nativeSprites={};this.previousWorld=null;}
 get ram(){return this.gm.Module.HEAPU8.subarray(this.ramPointer,this.ramPointer+131072);}
 get vram(){return this.gm.Module.HEAPU8.subarray(this.vramPointer,this.vramPointer+65536);}
 async start(saved){
  const response=await fetch('./turtles-in-time.sfc');if(!response.ok)throw Error('The original game could not download. Reload to retry.');this.rom=new Uint8Array(await response.arrayBuffer());
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',this.rom)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==ROM_SHA256)throw Error('The original game file did not match. Reload to retry.');
  this.emulator=this.frame.contentWindow.EJS_emulator;this.gm=this.emulator.gameManager;
  this.gm.functions.setKeyboardEnabled(0);
  const familyStart=new Uint8Array(await(await fetch('./assets/family-start.bin')).arrayBuffer()),initial=saved?.state||familyStart;validateState(initial);
  this.gm.loadState(prepareFamilyState(initial,saved?.family));this.gm.toggleMainLoop(1);await wait(220);
  this.gm.toggleMainLoop(0);const [size,start]=this.gm.functions.saveStateInfo().split('|').map(Number),state=this.gm.Module.HEAPU8.slice(start,start+size);
  const heap=this.gm.Module.HEAPU8,ram=findMemory(heap,stateBlock(state,'RAM',131072),start,size),vram=findMemory(heap,stateBlock(state,'VRA',65536),start,size),rom=findMemory(heap,this.rom);
  if(ram.length!==1||vram.length!==1||rom.length!==1)throw Error('Could not safely connect to the original game. Reload to retry.');
  this.ramPointer=ram[0];this.vramPointer=vram[0];this.romPointer=rom[0];
  installGiantDamage(this.rom,heap.subarray(this.romPointer,this.romPointer+this.rom.length));
  this.reinforcementArt=new NativeReinforcementArt(this.rom,familyStart,heap.subarray(this.romPointer,this.romPointer+this.rom.length));
  // CODE_009205 only submits native player sprites to OAM. Keep the native
  // simulation, collisions and weapons intact; composite those exact sprites
  // ourselves so disguise changes never leave a second turtle underneath.
  const expected=[0xb4,0x00,0x10,0xf8];if(!expected.every((b,i)=>this.rom[0x1205+i]===b))throw Error('Unsupported original sprite routine.');
  heap.set([0x18,0xc2,0x20,0x6b],this.romPointer+0x1205);
  // The native bars assume <=255 HP and index sprite frames from HP. Our
  // full-range boss HUD replaces these two display-only submissions.
  for(const [address,first]of [[0x029755,0x8c],[0x029770,0xda]]){const offset=romOffset(address);if(this.rom[offset]!==first)throw Error('Unsupported boss HUD routine.');heap[this.romPointer+offset]=0x6b;}
  const don=await(await fetch('./assets/donatello.json')).json(),enemies=await(await fetch('./assets/enemies.json')).json();
  this.don={};for(const [name,files]of Object.entries(don))this.don[name]=await Promise.all(files.map(loadImage));
  for(const [type,files]of Object.entries(enemies))if(files.length)this.forms[type]={name:formName(Number(type)),frames:await Promise.all(files.map(loadImage))};
  if(!Object.keys(this.forms).length)this.forms.foot={name:'Foot Soldier',frames:[await loadImage('foot-original.png')]};
  await loadAnimalSprites();await this.inventory.load();
  this.world=readWorld(this.ram);await this.restoreFamily(saved?.family);
  this.ready=true;this.gm.toggleMainLoop(1);this.say(saved?'Original adventure restored.':'Original Turtles in Time · Cowabunga!',4);
 }
 async restoreFamily(family){
  this.inventory.stop();
  this.shields={dad:0,jj:0,michelle:0};
  for(const role of ['dad','jj','michelle'])this.shieldCooldowns[role]=Number.isFinite(family?.shieldCooldowns?.[role])?clamp(family.shieldCooldowns[role],0,SHIELD_RECHARGE):0;
  this.animalCombat.clear();this.weapons.clear();this.syncGiantDamage(false);
  this.disguise=null;this.previousWorld=null;this.cache.clear();
  this.ambush.clear();this.bosses.restore(family?.bosses,this.world,this.ram);
  this.reinforcements=new ReinforcementQueue();
  this.pretzel.restore(this.world,family?.pretzel);
  this.heartWave.clear();this.heartWinners.clear();
  const heart=family?.heart;
  if(heart?.level===this.world.level&&heart.units?.length===HEART_GOAL&&Array.isArray(heart.winners)){
   this.heartWave.restore(this.world,heart.units);
   if(this.heartWave.units.length===HEART_GOAL&&this.heartWave.remaining){
    for(const role of ['jj','michelle'])if(heart.winners.includes(role))this.heartWinners.add(role);
   }
   if(!this.heartWinners.size)this.heartWave.clear();
  }
  if(family?.ambush?.level===this.world.level)this.ambush.restore(this.world,family.ambush.units);
  this.reinforcementArt?.sync(this.ram,this.waves);this.pendingHeal={};this.ambushHurtCooldowns={dad:0,jj:0,michelle:0};this.ambushHitCooldowns={dad:0,jj:0};
  this.rewardChoice=Object.hasOwn(TEAM_REWARDS,family?.rewardChoice)?family.rewardChoice:'animal';
  Object.assign(this.michelle,{x:clamp(this.world.dad.x+96,16,240),y:clamp(this.world.dad.y+12,110,208),z:0,hp:64,respawn:0,invulnerable:2,attack:0,cooldown:0,jump:0});
  for(const [type,data]of Object.entries(family?.forms||{})){if(this.forms[type]||typeof data!=='string'||!data.startsWith('data:image/png;base64,')||data.length>200000)continue;try{const image=new Image();image.src=data;await image.decode();if(image.width===128&&image.height===128)this.forms[type]={name:formName(Number(type)),frames:[image],savedImage:data};}catch{}}
  // Old disguises and temporary rewards never reactivate through a save.
  this.questions.round=null;this.powers={jj:0,michelle:0};this.powerCooldowns={jj:0,michelle:0};this.meleeCooldowns={jj:0,michelle:0};this.attackAnimations={jj:0,michelle:0};this.animalAttacks={jj:null,michelle:null};this.animalMotion={jj:{walk:0,moving:false},michelle:{walk:0,moving:false}};this.effects=[];
  this.animalForms={...DEFAULT_ANIMALS};for(const role of ['jj','michelle'])if(Object.hasOwn(ANIMALS,family?.animalForms?.[role]))this.animalForms[role]=family.animalForms[role];
  for(const role of this.children)this.resumeChallenge(role);
  const m=family?.michelle;if(m&&Number.isFinite(m.x)&&Number.isFinite(m.y))Object.assign(this.michelle,{x:clamp(m.x,8,248),y:clamp(m.y,110,208),hp:Number.isFinite(m.hp)?clamp(m.hp,1,64):64});
 }
 async restore(saved){const state=prepareFamilyState(saved.state,saved.family);this.pause(true);try{await this.gm.loadState(state);this.gm.toggleMainLoop(1);await wait(250);this.gm.toggleMainLoop(0);this.world=readWorld(this.ram);await this.restoreFamily(saved.family);this.healCooldown=0;this.transformCooldown=0;this.say('Original adventure restored.');}finally{this.pause(false);}}
 async selectLevel(level){
  if(!Number.isInteger(level)||level<0||level>=LEVELS.length||!this.ready||this.resetting)return false;
  this.resetting=true;this.cancelQuestions();this.pause(true);
  try{
   const response=await fetch('./assets/family-start.bin');if(!response.ok)throw Error('Could not open that level.');
   const state=prepareFamilyState(new Uint8Array(await response.arrayBuffer()));
   // Set the stage inside the snapshot: a delayed native load must not
   // overwrite a stage selection made directly in live RAM.
   const r=stateBlock(state,'RAM',131072);put(r,0x82,level);for(const a of [0x84,0x86,0x8a,0x72,0x74,0x76,0x78,0x1870])put(r,a,0);put(r,0x70,5);
   await this.gm.loadState(state);await wait(250);this.gm.toggleMainLoop(0);
   this.bosses.clear();this.world=readWorld(this.ram);await this.restoreFamily();this.time=0;this.gm.toggleMainLoop(1);
   const deadline=performance.now()+15000;
   while(performance.now()<deadline){await wait(50);this.world=readWorld(this.ram);if(this.world.active&&this.world.level===level){this.say('Level '+(level+1)+': '+LEVELS[level],5);return true;}}
   throw Error('That level is still loading. Try again.');
  }finally{this.resetting=false;this.pause(false);}
 }
 async reset(){
  if(!this.ready||this.resetting)return false;
  this.resetting=true;const wasPaused=this.paused;this.pause(true);
  try{
   const response=await fetch('./assets/family-start.bin');
   if(!response.ok)throw Error('Could not load a fresh game. Please try Reset Game again.');
   const state=new Uint8Array(await response.arrayBuffer());validateState(state);
   await this.gm.loadState(prepareFamilyState(state));this.gm.toggleMainLoop(1);
   // EmulatorJS applies saves asynchronously and restarts its native loop.
   await wait(250);this.gm.toggleMainLoop(0);this.world=readWorld(this.ram);
   await this.restoreFamily();this.cooldowns={dad:0,jj:0};this.healCooldown=0;this.transformCooldown=0;this.time=0;
   this.say('New game! Back to level 1.',4);return true;
  }finally{this.resetting=false;this.pause(wasPaused);}
 }
 say(text,seconds=2.5){this.notice=text;this.noticeLeft=seconds;}
 get children(){return ['jj','michelle'].filter(role=>this.connected[role]);}
 get players(){return ['dad',...this.children];}
 connect(role,value){
  if(!this.inputs[role])return;const joined=value&&!this.connected[role];this.connected[role]=value;this.inputs[role]=input();if(role==='jj')this.assist.jj=null;
  if(joined&&role==='michelle'&&this.world)Object.assign(this.michelle,{x:clamp(this.world.dad.x+30,16,240),y:this.world.dad.y});
  if(joined)this.resumeChallenge(role);
  if(value||role==='dad')return;
  this.shields[role]=0;
  this.powers[role]=0;this.powerCooldowns[role]=0;this.meleeCooldowns[role]=0;this.attackAnimations[role]=0;this.animalAttacks[role]=null;this.animalCombat.cancel(role);this.weapons.cancel(role);this.effects=this.effects.filter(f=>f.role!==role);
  if(role==='jj'){this.attackPulse.jj=0;this.jumpPulse.jj=0;this.syncGiantDamage(false);if(this.ready)this.applyKeys(1,new Set());}
  else Object.assign(this.michelle,{attack:0,jump:0,z:0});
  if(this.questions.round?.questions.some(q=>q.role===role)){this.cancelQuestions();this.say('Team changed. Start Questions again for the players here.',4);}
 }
 get autopilotActive(){return !!this.autopilot&&!this.autopilot.manual;}
 protectPilot(){
  if(!this.autopilotActive||!this.ready||this.paused||this.resetting||!this.world?.active)return;
  const r=this.ram,hp=word(r,0x44a);
  if(!hp||word(r,0x414)!==TYPES.dad)return;
  this.pilotGuard={level:this.world.level,hp,spares:word(r,0x1aa0),extra:Math.max(0,GUARD_FRAMES-word(r,0x46e))};
  this.protectShell('dad');
 }
 releasePilot(){
  if(!this.pilotGuard)return;
  finishPilotFrame(this.ram,this.pilotGuard);
  this.pilotGuard=null;
 }
 releaseDad(){
  this.releasePilot();
  this.inputs.dad=input();this.attackPulse.dad=this.jumpPulse.dad=0;
  if(this.ready)this.applyKeys(0,new Set());
 }
 setAutopilot(enabled){
  this.releaseDad();
  this.autopilot=enabled?new DadAutopilot():null;
  if(enabled)this.protectPilot();
 }
 takeControl(){
  if(!this.autopilot)return;
  if(!this.autopilot.manual){this.releaseDad();this.autopilot.reset();}
  this.autopilot.manual=1.5;
 }
 input(role,data){
  if(!this.inputs[role]||!this.connected[role]||!Number.isFinite(data.x)||!Number.isFinite(data.y))return;
  if(role==='dad'&&this.autopilot){
   if(data.x||data.y||data.attack===true)this.takeControl();
   else if(!this.autopilot.manual)return; // Neutral phone heartbeats aren't a takeover.
  }
  const x=clamp(data.x,-1,1),y=clamp(data.y,-1,1),d=Math.max(1,Math.hypot(x,y));
  this.inputs[role]={x:x/d,y:y/d,attack:data.attack===true,at:performance.now()};
 }
 get waves(){return [this.ambush,this.bosses.rush,this.heartWave];}
 get bonusEnemies(){
  const targets=this.waves.flatMap(w=>w.targets);
  if(this.pretzel.boss?.hp)targets.push(this.pretzel.boss);
  return targets;
 }
 get enemies(){return [...(this.world?.enemies||[]),...this.bonusEnemies];}
 ridingPretzel(role){
  return this.connected[role]&&(this.weapon(role)===TURTLE_WEAPONS.pretzel||
   this.pretzel.riders.has(role)&&!this.isAnimal(role)&&!this.isGiant(role));
 }
 nearest(p){return this.enemies.reduce((best,e)=>!best||distance(p,e)<distance(p,best)?e:best,null);}
 isGiant(role){return giantTurtle(this.powers,this.animalForms,role);}
 weapon(role){return this.powers[role]&&TURTLE_WEAPONS[this.animalForms[role]];}
 isAnimal(role){return !!this.powers[role]&&!this.isGiant(role)&&!this.weapon(role);}
 isShielded(role){return this.shields[role]>0&&this.connected[role]&&!this.isAnimal(role);}
 startShield(role){
  const p=role==='michelle'?this.michelle:this.world[role];
  if(!p||p.dead||p.respawn||!p.hp||this.shieldCooldowns[role]>0||this.isAnimal(role))return false;
  this.shields[role]=SHIELD_SECONDS;this.shieldCooldowns[role]=SHIELD_RECHARGE;this.inputs[role]=input();
  if(role==='michelle')Object.assign(p,{attack:0,jump:0,z:0,dx:0,dy:0});
  else{this.attackPulse[role]=this.jumpPulse[role]=0;if(role==='jj')this.assist.jj=null;this.applyKeys(role==='dad'?0:1,new Set());}
  this.protectShell(role);return true;
 }
 protectShell(role){
  if(role==='michelle')return;
  const slot=this.world[role].slot;
  // Keep the native collision system from damaging the tucked-in turtle.
  // Refresh only a few frames; ordinary vulnerability resumes after the shield.
  put(this.ram,slot+0x6e,Math.max(word(this.ram,slot+0x6e),GUARD_FRAMES));
 }
 stepShields(dt){
  for(const role of ['dad','jj','michelle']){
   this.shieldCooldowns[role]=Math.max(0,this.shieldCooldowns[role]-dt);
   const p=role==='michelle'?this.michelle:this.world[role];
   if(!this.connected[role]||p.dead||p.respawn||!p.hp||this.isAnimal(role)||this.previousWorld&&this.previousWorld.level!==this.world.level)this.shields[role]=0;
   this.shields[role]=Math.max(0,this.shields[role]-dt);
   if(this.isShielded(role))this.protectShell(role);
  }
 }
 syncGiantDamage(enabled=this.isGiant('jj')){
  if(this.rom&&Number.isInteger(this.romPointer))setGiantDamage(this.gm.Module.HEAPU8.subarray(this.romPointer,this.romPointer+this.rom.length),enabled);
  this.giantDamageEnabled=enabled;
 }
 hitEnemy(target,source,damage=4){if(!this.world?.active)return false;
  if(target===this.pretzel.boss)return this.pretzel.hit(source,damage);
  return target.ambush?this.waves.some(w=>w.hit(target,source,damage)):queueCompanionHit(this.ram,target,source,damage);}
 healTeam(){
  for(const [role,max]of [['dad',48],['jj',80]]){const p=this.world[role];if(p.dead)this.pendingHeal[role]=true;else{put(this.ram,p.slot+0x4a,max);p.hp=max;}}
  Object.assign(this.michelle,{hp:64,respawn:0,invulnerable:1.5});this.effects.push({type:'heal',left:1.2});this.say('Full health for the whole team!',4);
 }
 followDad(bossFight){
  const w=this.world,data=this.inputs.dad;
  if(w.dad.dead||performance.now()-data.at>=700||data.x<=.25)return;
  const x=clamp(w.dad.x-40,10,246);
  if(!this.isShielded('jj')&&!this.animalCombat.locked('jj')&&!w.jj.dead&&w.jj.type&&w.jj.x<x){put(this.ram,0x478,x);put(this.ram,0x476,0);w.jj.x=x;this.assist.jj=null;}
  // Only JJ can hold back the native camera. Let Michelle choose her
  // position during Autopilot and boss fights, even when Dad walks right.
  if(bossFight||this.autopilotActive)return;
  if(!this.isShielded('michelle')&&!this.animalCombat.locked('michelle')&&!this.michelle.respawn)this.michelle.x=Math.max(this.michelle.x,clamp(w.dad.x-52,10,246));
 }
 stepAmbush(dt){
  for(const role of ['dad','jj','michelle'])this.ambushHurtCooldowns[role]=Math.max(0,this.ambushHurtCooldowns[role]-dt);
  for(const role of ['dad','jj']){
   if(!this.connected[role]||this.isShielded(role))continue;
   const p=this.world[role];this.ambushHitCooldowns[role]=Math.max(0,this.ambushHitCooldowns[role]-dt);
   if(this.pendingHeal[role]&&!p.dead&&p.type){put(this.ram,p.slot+0x4a,role==='dad'?48:80);delete this.pendingHeal[role];}
   const weapon=readWeapon(this.ram,role);
   if(weapon&&!p.dead&&!this.ambushHitCooldowns[role]){for(const target of this.bonusEnemies)if(Math.abs(target.x-weapon.x)<=Math.min(58,weapon.range+(target===this.pretzel.boss?34:10)))this.hitEnemy(target,{...weapon,face:p.face},weapon.damage*(this.isGiant(role)?2:1));this.ambushHitCooldowns[role]=.3;}
  }
  const players=['dad','jj','michelle'].filter(role=>this.connected[role]).map(role=>({... (role==='michelle'?this.michelle:this.world[role]),role,protected:!!this.powers[role]}));
  this.reinforcements.step(this.waves,dt,this.world,players,(p,enemy)=>{
   if(this.isShielded(p.role)||this.ambushHurtCooldowns[p.role]||p.invulnerable)return;
   if(p.role==='michelle'){
    const m=this.michelle;if(m.jump)return;m.hp=Math.max(0,m.hp-4);m.invulnerable=1;if(!m.hp){m.respawn=1;m.attack=0;}
   }else if(!queuePlayerHit(this.ram,p.slot,enemy))return;
   this.ambushHurtCooldowns[p.role]=.8;
  },this.rom?{ram:this.ram,rom:this.rom}:null,this.pretzel.boss);
  if(this.heartWave.completed){
   this.heartWave.clear();
   this.finishChallenge('pinkHeart',this.heartWinners);
   this.heartWinners.clear();
   this.say(`Pink Heart! All ${HEART_GOAL} defeated! Cowabunga!`,5);
  }
  if(this.ambush.completed){this.say(`All ${this.ambush.units.length} Foot Soldiers defeated! Cowabunga!`,5);this.ambush.clear();}
 }
 resumeChallenge(role){
  if(this.heartWinners.has(role)&&this.heartWave.remaining)this.equipPower(role,'pinkHeart');
  else if(this.pretzel.riders.has(role)&&this.pretzel.boss?.hp)this.equipPower(role,'pretzel');
  else return false;
  return true;
 }
 finishChallenge(id,winners){
  for(const role of winners)if(this.animalForms[role]===id){
   this.powers[role]=this.meleeCooldowns[role]=0;this.weapons.cancel(role);
   if(this.connected[role])this.resumeChallenge(role);
  }
 }
 equipPower(child,reward){
  this.animalCombat.cancel(child);this.weapons.cancel(child);
  this.animalForms[child]=reward;
  this.powers[child]=reward==='pinkHeart'?this.heartWave.remaining:POWER_SECONDS;
  this.powerCooldowns[child]=this.meleeCooldowns[child]=this.attackAnimations[child]=0;
  this.animalAttacks[child]=null;
  if(child==='michelle')Object.assign(this.michelle,{attack:0,cooldown:0,dx:0,dy:0});
  else{this.assist.jj=null;this.attackPulse.jj=0;}
 }
 startQuestions(){
  if(!this.ready||!this.world?.active||this.world.dad.dead||this.questions.round)return false;
  const children=this.children;if(!children.length){this.say('JJ or Michelle can join to answer questions.');return false;}
  this.questionWasPaused=this.paused;this.questions.start(null,null,children);this.pause(true);return true;
 }
 questionAction(role,type,token,index){
  const r=this.questions.round;if(!r||!this.connected[role])return false;
  // Both children can use JJ's shared tablet; Michelle's phone answers her own turn.
  if(!['dad','jj'].includes(role)&&!(role==='michelle'&&this.questions.snapshot().role==='michelle'&&(r.phase!=='ready'||r.questions.length===1)))return false;
  if(type==='answer')return this.questions.answer(token,index);
  if(type==='respin')return this.questions.respin(token);
  if(type!=='next')return false;
  const earned=this.questions.advance(token);if(!earned)return false;
  if(earned.length){
   const riders=earned.filter(child=>r.rewards[child]==='pretzel');
   if(riders.length)this.pretzel.start(this.world,riders,this.michelle);
   const hearts=earned.filter(child=>r.rewards[child]==='pinkHeart');
   if(hearts.length||earned.some(child=>r.rewards[child]==='heal'))this.healTeam();
   if(hearts.length){
    // One shared challenge. A second winner joins the current fight.
    this.heartWave.start(this.world,{count:HEART_GOAL,duration:(HEART_GOAL-1)*.55,bothSides:true});
    for(const child of hearts)this.heartWinners.add(child);
   }
   for(const child of earned){
    const reward=r.rewards[child];
    if(reward==='ambush'){this.ambush.start(this.world,{append:true,duration:30});this.say('Skull! Incoming Foot Soldiers!',5);}
    else if(ANIMALS[reward]||TURTLE_WEAPONS[reward])this.equipPower(child,reward);
   }
   if(riders.length)this.say('Bad Pretzel! Hold yellow to toss. Jump the red lane!',5);
   if(hearts.length)this.say(`Full health! Pink Heart • ${this.heartWave.remaining} to defeat!`,5);
   this.syncGiantDamage();this.pause(this.questionWasPaused);
  }
  return true;
 }
 cancelQuestions(){if(!this.questions.round)return;this.questions.round=null;this.pause(this.questionWasPaused);}
 powerAttack(role){return this.isAnimal(role)&&this.animalCombat.special(this,role);}
 animalAttack(role,held){return this.animalCombat.melee(this,role,held);}
 animalPose(role){const dash=this.animalCombat.busy(role);if(dash)return {kind:'walk',walk:this.time*3};const a=this.animalAttacks[role],m=this.animalMotion[role];return a||{kind:m?.moving?'walk':'idle',walk:m?.walk||0};}
 stepPowers(dt){
  for(const role of ['jj','michelle']){
   this.powerCooldowns[role]=Math.max(0,this.powerCooldowns[role]-dt);
   this.meleeCooldowns[role]=Math.max(0,this.meleeCooldowns[role]-dt);
   this.attackAnimations[role]=Math.max(0,this.attackAnimations[role]-dt);
   const animation=this.animalAttacks[role];if(animation){animation.elapsed+=dt;if(animation.elapsed>=animation.duration||animation.level!==this.world.level||!this.powers[role])this.animalAttacks[role]=null;}
   const motion=this.animalMotion[role],data=this.inputs[role];motion.moving=!!(this.connected[role]&&performance.now()-data.at<700&&Math.hypot(data.x,data.y)>.1);if(motion.moving&&!this.animalAttacks[role])motion.walk+=dt;
   if(!this.powers[role])continue;
   // The fight is free. Its riders start spending their time when Bad Pretzel falls.
   const id=this.animalForms[role];
   if(id==='pinkHeart')this.powers[role]=this.heartWave.remaining;
   else if(id!=='pretzel'||!this.pretzel.riders.has(role))this.powers[role]=Math.max(0,this.powers[role]-dt);
   if(!this.powers[role]){
    this.animalAttacks[role]=null;this.animalCombat.cancel(role);this.weapons.cancel(role);
    this.meleeCooldowns[role]=this.powerCooldowns[role]=0;
    this.effects=this.effects.filter(f=>f.role!==role);
    if(this.resumeChallenge(role))continue;
    const name=role==='jj'?'JJ':'Michelle',weapon=TURTLE_WEAPONS[this.animalForms[role]];
    this.say(weapon?`${name}’s ${weapon.name} ran out!`:`${name} is a turtle again. Dad can start more questions!`);continue;
   }
   if(!this.connected[role])continue;
   const p=role==='jj'?this.world.jj:this.michelle;if(p.dead||p.respawn)continue;
   if(!this.bosses.danger&&!this.pretzel.danger&&!this.isShielded(role)){if(role==='jj')put(this.ram,0x4de,2);else p.invulnerable=Math.max(p.invulnerable,.1);}

  }
  if(this.giantDamageEnabled!==this.isGiant('jj'))this.syncGiantDamage();
 }
 action(role,type,automatic=false){
  if(!this.ready||this.resetting||!this.connected[role]||this.paused)return false;
  if(role==='dad'&&!automatic)this.takeControl();
  if(type==='start'&&role==='dad'){this.gm.simulateInput(0,3,1);setTimeout(()=>this.gm.simulateInput(0,3,0),120);return true;}
  if(!this.world?.active)return false;
  if(type==='reward')return false;
  if(role==='dad'&&this.inventory.driver&&type!=='jump')return this.inventory.driver.action(this,type);
  if(type==='shield')return this.startShield(role);
  if(this.isShielded(role))return false;
  if(['heal','transform','turtles'].includes(type))return false;
  if(type==='power')return this.powerAttack(role);
  if(type==='jump'){
   if(this.animalCombat.locked(role))return false;
   if(role==='michelle'){if(!this.michelle.jump)this.michelle.jump=.65;}
   else this.jumpPulse[role]=.12;return true;
  }
  if(type==='attack')return this.beginAttack(role);
  return false;
 }
 beginAttack(role,held=false){
  if(role==='dad'&&this.inventory.driver)return this.inventory.driver.action(this,'attack');
  if(this.isShielded(role))return false;
  if(this.weapon(role))return this.weapons.attack(this,role);
  if(this.isAnimal(role))return this.animalAttack(role,held);
  if(role==='michelle'){
   const p=this.michelle;if(p.cooldown||p.respawn)return false;const e=this.nearest(p);p.attack=.32;p.cooldown=.5;p.hit=false;p.dx=p.dy=0;
   if(e){const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1,step=Math.min(18,Math.max(0,d-22));p.dx=dx/d*step/.16;p.dy=dy/d*step/.16;p.face=dx<0?-1:1;}return true;
  }
  const p=this.world[role];if(this.cooldowns[role]||p.dead||!p.type)return false;this.cooldowns[role]=.44;
  if(role==='jj'){const e=this.nearest(p),dx=e?e.x-p.x:0,dy=e?e.y-p.y:0,d=Math.hypot(dx,dy)||1;this.assist.jj={left:.17,x:d>22?dx/d:0,y:Math.abs(dy)>6?dy/d:0};if(e&&Math.abs(dx)>2){const flags=word(this.ram,0x474);put(this.ram,0x474,dx<0?flags|0x2020:flags&~0x2020);}}
  else this.attackPulse.dad=.12;return true;
 }
 applyKeys(player,keys){for(const key of this.keys[player])if(!keys.has(key))this.gm.simulateInput(player,key,0);for(const key of keys)if(!this.keys[player].has(key))this.gm.simulateInput(player,key,1);this.keys[player]=keys;}
 release(){
  this.autopilot?.reset();this.releaseDad();
  this.inputs.jj=input();this.inputs.michelle=input();this.assist.jj=null;
  this.attackPulse.jj=this.jumpPulse.jj=0;
  if(this.ready)this.applyKeys(1,new Set());
 }
 pause(value){if(!value&&this.questions.round)return;this.release();this.paused=value;if(!value)this.protectPilot();this.gm?.toggleMainLoop(value?0:1);}
 step(seconds){
  this.releasePilot();
  if(!this.ready)return;this.questions.step(Math.min(.05,Math.max(0,seconds)));if(!this.paused&&!this.resetting)this.bosses.sync(this.ram);this.world=readWorld(this.ram);if(this.paused||this.resetting)return;
  const dt=Math.min(.05,Math.max(0,seconds)),w=this.world;this.time+=dt;this.noticeLeft=Math.max(0,this.noticeLeft-dt);
  if(this.ambush.level!==null&&this.ambush.level!==w.level)this.ambush.clear();
  if(this.heartWave.level!==null&&this.heartWave.level!==w.level)this.heartWave.moveTo(w);
  if(!w.active){this.release();return;}
  this.stepShields(dt);
  // Only JJ has unlimited native spare lives.
  put(this.ram,0x1ae0,9);
  this.healCooldown=Math.max(0,this.healCooldown-dt);this.transformCooldown=Math.max(0,this.transformCooldown-dt);
  this.effects=this.effects.filter(f=>(f.level===undefined||f.level===w.level)&&(f.left-=dt)>0);
  for(const role of ['dad','jj']){
   this.cooldowns[role]=Math.max(0,this.cooldowns[role]-dt);this.attackPulse[role]=Math.max(0,this.attackPulse[role]-dt);this.jumpPulse[role]=Math.max(0,this.jumpPulse[role]-dt);
   if(role==='dad'&&this.autopilot){
    const command=this.autopilot.step(this,dt);
    if(w.dad.dead||!w.dad.type){this.releaseDad();continue;}
    if(command){
     const {x,y,attack,action}=command;
     this.inputs.dad={x,y,attack,at:performance.now()};
     if(action)this.action('dad',action,true);
     this.protectPilot();
    }
   }
   const data=!this.isShielded(role)&&performance.now()-this.inputs[role].at<700?this.inputs[role]:input();
   if(data.attack)this.beginAttack(role,true);let {x,y}=data;
   if(role==='jj'&&this.assist.jj){const a=this.assist.jj;x=a.x;y=a.y;a.left-=dt;if(a.left<=0){this.assist.jj=null;this.attackPulse.jj=.12;}}
   // An absent JJ stays alongside Dad and does not hold the native camera back.
   if(role==='jj'&&!this.connected.jj){x=Math.abs(w.dad.x-w.jj.x)>38?Math.sign(w.dad.x-w.jj.x):0;y=Math.abs(w.dad.y-w.jj.y)>12?Math.sign(w.dad.y-w.jj.y):0;}
   const keys=new Set();if(x<-.25)keys.add(6);if(x>.25)keys.add(7);if(y<-.25)keys.add(4);if(y>.25)keys.add(5);if(this.attackPulse[role]>0)keys.add(1);if(this.jumpPulse[role]>0)keys.add(0);this.applyKeys(role==='dad'?0:1,this.animalCombat.locked(role)?new Set():keys);
  }
  const p=this.michelle,old=this.previousWorld;
  if(old&&old.level!==w.level){
   p.x=clamp(w.dad.x+35,16,240);p.y=w.dad.y;p.attack=0;p.jump=0;p.z=0;this.cache.clear();
  }
  const {dx,dy}=cameraScroll(old,w);
  if(dx||dy){
   p.x-=dx;p.y-=dy;
   this.animalCombat.scroll(dx,dy);this.weapons.scroll(dx,dy);this.inventory.driver?.scroll(dx,dy);
  }
  this.previousWorld=w;
  const bossFight=w.bossActive||this.pretzel.boss?.hp>0||this.bosses.danger;
  // Keep an upper lane Michelle has already reached when the others move down.
  // Measure it before applying her input so she still respects the arena edge.
  const michelleTop=companionMinY(w,bossFight?p.y:undefined);
  p.cooldown=Math.max(0,p.cooldown-dt);p.invulnerable=Math.max(0,p.invulnerable-dt);
  if(p.respawn){p.respawn=Math.max(0,p.respawn-dt);if(!p.respawn){p.hp=64;p.invulnerable=2;p.x=clamp(w.dad.x+30,16,240);p.y=w.dad.y;}}
  else{
   const data=!this.isShielded('michelle')&&this.connected.michelle&&performance.now()-this.inputs.michelle.at<700?this.inputs.michelle:input();if(data.attack)this.beginAttack('michelle',true);
   if(p.attack>0){const before=p.attack;p.attack=Math.max(0,p.attack-dt);if(before>.16){const d=Math.min(dt,before-.16);p.x+=p.dx*d;p.y+=p.dy*d;}if(!p.hit&&p.attack<=.16){p.hit=true;for(const e of this.enemies)if(this.hitEnemy(e,p,this.isGiant('michelle')?8:4))this.effects.push({type:'hit',x:e.x,y:e.y+e.z-22,left:.2});}}
   else if(!this.animalCombat.locked('michelle')){
    // Autopilot can scroll faster than Michelle walks. Match the camera
    // while she steers with it so she can catch up from the screen edge.
    if(this.autopilotActive&&data.x*dx>0)p.x+=dx;
    p.x+=data.x*85*dt;p.y+=data.y*65*dt;
    if(data.x)p.face=Math.sign(data.x);if(data.x||data.y)p.walk+=dt*10;
   }
   if(p.jump){p.jump=Math.max(0,p.jump-dt);p.z=-Math.sin(p.jump/.65*Math.PI)*38;}else p.z=0;
   if(this.connected.michelle&&!this.isShielded('michelle')&&!this.powers.michelle&&!p.invulnerable&&!p.jump){const e=w.enemies.find(e=>Math.abs(e.x-p.x)<14&&Math.abs(e.y-p.y)<12);if(e){p.hp=Math.max(0,p.hp-8);p.invulnerable=1;p.x+=p.x<e.x?-10:10;if(!p.hp){p.respawn=1;p.attack=0;}}}
  }
  p.x=clamp(p.x,10,246);p.y=clamp(p.y,michelleTop,212);
  this.followDad(bossFight);
  this.stepPowers(dt);this.animalCombat.step(this,dt);this.weapons.step(this,dt);
  this.stepAmbush(dt);this.reinforcementArt?.sync(this.ram,this.waves);
  const players=this.players.map(role=>({...(role==='michelle'?this.michelle:w[role]),role}));
  const hurt=(p,source)=>this.bossHurt(p,source);
  this.bosses.step(dt,w,this.ram,players,hurt,(text,seconds)=>this.say(text,seconds));
  this.inventory.driver?.step(this,dt);
  const winners=this.pretzel.step(dt,w,players,hurt);
  if(winners){
   this.inventory.collectPretzel(this);
   const bonus=[...winners].some(role=>this.ridingPretzel(role))?` Keep riding for ${POWER_SECONDS}s!`:'';
   this.say(`Bad Pretzel defeated!${bonus} Dad unlocked Bad Pretzel!`,5);
  }
  if(this.gm.getState)this.inventory.observe(this);
  this.captureEnemies();
 }
 bossHurt(p,source){
  if(this.isShielded(p.role))return false;
  if(p.role!=='michelle')return queuePlayerHit(this.ram,p.slot,source,8);
  const m=this.michelle;if(m.invulnerable||m.jump||m.respawn)return false;m.hp=Math.max(0,m.hp-8);m.invulnerable=1;if(!m.hp){m.respawn=1;m.attack=0;}return true;
 }
 captureEnemies(){if(Math.floor(this.time*4)===this.captureTick)return;this.captureTick=Math.floor(this.time*4);for(const e of this.world.enemies){const key=String(e.type);if(this.forms[key]&&!e.boss)continue;const sprite=rasterSprite(this.ram,this.vram,enemyPieces(this.ram,e.slot),enemyPalettes(this.ram));if(!sprite.data.some((v,i)=>i%4===3&&v))continue;const visible=[];for(let i=3;i<sprite.data.length;i+=4)if(sprite.data[i])visible.push((i-3)/4);const xs=visible.map(i=>i%128),ys=visible.map(i=>Math.floor(i/128)),x=Math.min(...xs),y=Math.min(...ys);this.forms[key]={name:formName(e.type),frames:[spriteCanvas(sprite)],dynamic:true,bossCrop:{x,y,w:Math.max(...xs)-x+1,h:Math.max(...ys)-y+1}};}}
 sprite(slot,type){const vram=this.vram,base=0xc000+(slot===0x470?0x600:0);let hash=2166136261;for(let i=base;i<base+0x600;i++)hash=Math.imul(hash^vram[i],16777619);const key=slot+':'+(word(this.ram,slot)|32768)+':'+type+':'+hash;let canvas=this.cache.get(key);if(!canvas){canvas=spriteCanvas(rasterSprite(this.ram,vram,turtlePieces(this.ram,this.rom,slot),turtlePalette(this.rom,type)));this.cache.set(key,canvas);if(this.cache.size>160)this.cache.delete(this.cache.keys().next().value);}return canvas;}
 shellSprite(type){const key='shell:'+type;let shell=this.cache.get(key);if(!shell){const pixels=shellPixels(this.rom,type);shell={image:spriteCanvas(pixels),originY:pixels.originY};this.cache.set(key,shell);}return shell;}
 draw(){
  const c=this.canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#000';c.fillRect(0,0,512,448);if(!this.ready)return;
  const source=this.emulator.canvas,aspect=this.gm.getVideoDimensions('aspect')||4/3,sw=Math.min(source.width,source.height*aspect),sh=sw/aspect;
  c.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,0,0,512,448);
  const w=this.world;if(w?.mode===6&&[9,10,11,22,23,24].includes(w.event)){
   for(const wave of this.waves)wave.draw(c,this.time,this.forms);
   this.reinforcementArt?.draw(c,this.ram);
   this.pretzel.draw(c,this.time);
   const actors=this.players.map(role=>({... (role==='michelle'?this.michelle:w[role]),role})).sort((a,b)=>a.y-b.y);
   for(const p of actors){if(p.role==='dad'&&this.inventory.driver)continue;if(p.role==='michelle'&&p.respawn||p.role!=='michelle'&&(!p.type||!p.frame))continue;
    if(this.ridingPretzel(p.role)&&!p.dead)p.z-=drawMount(c,p,this.time);
    else if(p.role==='michelle'&&ridingStage(w.level))drawSurfboard(c,p,this.time,!!this.powers.michelle&&!this.weapon('michelle'),w.level===7);
    let image,flip=false,originY=96;
    if(this.isShielded(p.role)){const shell=this.shellSprite(p.role==='michelle'?6:TYPES[p.role]);image=shell.image;originY=shell.originY;flip=p.face<0;}
    else if(this.isAnimal(p.role)){drawRampage(c,this.animalForms[p.role],p,this.time,false,false,this.animalPose(p.role));}
    else if(this.disguise&&this.forms[this.disguise]){const f=this.forms[this.disguise].frames;image=f[Math.floor(this.time*8)%f.length];flip=p.face<0;}
    else if(p.role==='michelle'){const group=p.attack?'attack':p.jump?'jump':this.inputs.michelle.x||this.inputs.michelle.y?'walk':'idle',f=this.don[group];image=f[Math.floor((group==='walk'?p.walk:this.time*12))%f.length];flip=p.face<0;}
    else{image=this.sprite(p.slot,TYPES[p.role]);flip=p.face<0;}
    if(image&&this.weapon(p.role)&&!this.isShielded(p.role))this.weapons.drawTurtle(c,p,image,this.animalForms[p.role]);
    else if(image){c.save();c.translate(Math.round(p.x)*2,Math.round(p.y+p.z)*2);const size=this.isGiant(p.role)?4:2;c.scale(flip?-size:size,size);c.drawImage(image,-64,-originY);c.restore();}
    const color=p.role==='dad'?'#ff7777':p.role==='jj'?'#7ac1ff':'#dcabff';
    const tall=this.isGiant(p.role)||this.isAnimal(p.role);
    const labelY=(p.y+p.z)*2-(tall?(this.animalForms[p.role]==='cobra'?80:210):108);
    c.font='bold 12px monospace';c.textAlign='center';c.fillStyle='#10121c';
    const combo=this.animalAttacks[p.role]?.combo;
    const name=(p.role==='dad'?'DAD':p.role==='jj'?'JJ':'MICHELLE')+(combo?'  '+combo+'/5':''),width=c.measureText(name).width+8;
    c.fillRect(p.x*2-width/2,labelY,width,16);c.fillStyle=combo===5?'#ffdf47':color;c.fillText(name,p.x*2,labelY+12);
   }
   c.fillStyle='#101423';c.fillRect(0,0,512,64);c.textAlign='left';
   for(const [i,role]of this.players.entries()){const p=role==='michelle'?this.michelle:w[role],max=role==='dad'?48:role==='jj'?80:64,color=role==='dad'?'#f77171':role==='jj'?'#75b9ff':'#cd9cf7',x=8+i*170;c.fillStyle=color;c.font='bold 12px monospace';c.fillText(role==='dad'?(this.inventory.driver?'DAD · BOSS':'DAD · RAPH'):role==='jj'?'JJ · LEO':'MICHELLE · DON',x,15);c.fillStyle='#394253';c.fillRect(x,23,150,8);c.fillStyle=color;c.fillRect(x,23,150*clamp(p.hp/max,0,1),8);c.font='10px monospace';c.fillText(this.powers[role]?this.animalForms[role]==='pretzel'&&this.pretzel.riders.has(role)?'PRETZEL RIDE':this.animalForms[role]==='pinkHeart'?'PINK HEART':`${(this.weapon(role)||animalFor(this.animalForms[role])).name.toUpperCase()} ${Math.ceil(this.powers[role])}s`:role==='dad'?(this.inventory.driver?this.inventory.selectedName:`LIVES ${word(this.ram,0x1aa0)+1}`):'INFINITE LIVES',x,46);}
   for(const f of this.effects){c.fillStyle=f.type==='hit'?'#fff1a5':f.type==='heal'?'#ffa8c7':'#dbaaff';c.font='bold 25px monospace';c.textAlign='center';if(f.type==='hit')c.fillText('✦',f.x*2,f.y*2);else for(const p of actors)c.fillText(f.type==='heal'?'♥':'✦',p.x*2,p.y*2-100-(1-f.left)*30);}
  }
  const heart=this.heartWave.remaining,skull=this.ambush.remaining;
  if(heart||skull){
   const text=[heart&&`PINK HEART  ${HEART_GOAL-heart}/${HEART_GOAL}`,skull&&`AMBUSH  ${skull} LEFT`].filter(Boolean).join('   •   ');
   c.font='bold 12px monospace';c.textAlign='center';
   const width=Math.ceil(c.measureText(text).width)+28;
   c.fillStyle='#291a31ee';c.fillRect(256-width/2,66,width,20);c.fillStyle=heart?'#ffade0':'#ffd999';c.fillText(text,256,80);
  }
  this.inventory.driver?.draw(c,this);
  this.animalCombat.draw(c,this.time);
  this.weapons.draw(c);
  const hudY=this.bosses.draw(c,this.forms);
  this.pretzel.drawHUD(c,hudY);
  if(this.noticeLeft){c.fillStyle='#091524dd';c.fillRect(0,422,512,26);c.font='12px monospace';c.textAlign='center';c.fillStyle='#f4eabb';c.fillText(this.notice,256,439);}
  if(this.paused){c.fillStyle='#07131cd9';c.fillRect(55,170,402,82);c.textAlign='center';c.fillStyle='#e8edb2';c.font='bold 24px monospace';c.fillText('PAUSED',256,206);c.font='12px monospace';c.fillText('Dad: tap Resume',256,232);}
 }
 snapshot(){return {inventory:this.inventory.snapshot(),ready:this.ready,paused:this.paused,active:!!this.world?.active,level:this.world?.level||0,healCooldown:this.healCooldown,transformCooldown:this.transformCooldown,disguise:this.disguise?this.forms[this.disguise]?.name:null,notice:this.notice,noticeLeft:this.noticeLeft,dadDead:!!this.world?.dad.dead,rewardChoice:this.rewardChoice,ambushRemaining:this.ambush.remaining,heartRemaining:this.heartWave.remaining,pretzelHP:this.pretzel.boss?.hp||0,pretzelRiders:[...this.pretzel.riders],powers:{...this.powers},animalForms:{...this.animalForms},powerCooldowns:{...this.powerCooldowns},meleeCooldowns:{...this.meleeCooldowns},shields:Object.fromEntries(Object.keys(this.shields).map(role=>[role,this.isShielded(role)?this.shields[role]:0])),shieldCooldowns:{...this.shieldCooldowns},question:this.questions.snapshot(),children:{...this.connected}};}
 save(){if(!this.ready||!this.world?.active||this.world.dad.dead)throw Error('Wait until Dad is safely playing before saving.');return {version:2,rom:ROM_SHA256,state:this.saveState(),date:Date.now(),level:this.world.level,family:{pretzel:this.pretzel.save(),heart:this.heartWave.remaining?{level:this.heartWave.level,units:this.heartWave.units.map(u=>({...u})),winners:[...this.heartWinners]}:null,ambush:{level:this.ambush.level,units:this.ambush.units.map(u=>({...u}))},bosses:this.bosses.save(),shieldCooldowns:{...this.shieldCooldowns},dadLivesGranted:true,rewardChoice:this.rewardChoice,animalForms:{...this.animalForms},forms:Object.fromEntries(Object.entries(this.forms).filter(([,f])=>f.dynamic||f.savedImage).map(([k,f])=>[k,f.savedImage||f.frames[0].toDataURL('image/png')])),disguise:this.disguise,michelle:{x:this.michelle.x,y:this.michelle.y,hp:this.michelle.hp}}};}
 saveState(){
  const state=this.gm.getState();
  // Autopilot is a session setting. Strip its protection from the saved copy.
  if(this.pilotGuard)finishPilotFrame(stateBlock(state,'RAM',131072),this.pilotGuard);
  return state;
 }
 stop(){this.inventory.stop();this.release();this.gm?.toggleMainLoop(0);this.ready=false;}
}
export function validateState(state){if(!(state instanceof Uint8Array)||state.length>2_000_000)throw Error('Invalid Turtles save.');const r=stateBlock(state,'RAM',131072);if(word(r,0x32)!==6||word(r,0x82)>15||word(r,0x414)!==8||word(r,0x484)!==2)throw Error('This is not a family Turtles in Time save.');return true;}
export function prepareFamilyState(state,family){
 validateState(state);const prepared=state.slice();
 // Patch the snapshot before the emulator applies it asynchronously. Native RAM
 // counts spares: 24 plus the current turtle is 25. Upgrade old saves only once.
 if(family?.dadLivesGranted!==true)put(stateBlock(prepared,'RAM',131072),0x1aa0,24);
 return prepared;
}
function spriteCanvas(sprite){const c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').putImageData(new ImageData(sprite.data,128,128),0,0);return c;}
async function loadImage(file){const image=new Image();image.src='./assets/'+file;await image.decode();return image;}
function distance(a,b){return Math.hypot(a.x-b.x,(a.y-b.y)*1.6);}
function formName(type){return ({24:'Foot Soldier',26:'Foot Soldier',352:'Purple Foot Soldier',354:'Foot Soldier',356:'Foot Soldier',358:'Red Foot Soldier',360:'Foot Soldier',362:'Blue Foot Soldier'})[type]||'Bad guy';}
