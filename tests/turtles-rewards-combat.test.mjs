import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeBossDriver,STORM_RECHARGE} from '../dist/turtles/native-boss-driver.js';
import {BOSSES} from '../dist/turtles/boss-info.js';
import {PRETZEL_HP} from '../dist/turtles/pretzel-battle.js';
import {NativeEngine} from '../dist/turtles/native-engine.js';
import {ANIMALS,HOUSEHOLD} from '../dist/turtles/animals.js';
import {playPowerSound} from '../dist/turtles/power-audio.js';
import {SPECIALS,forwardTarget,SPECIAL_RECHARGE} from '../dist/turtles/animal-combat.js';
import {RampageQuestions,WHEEL_REWARDS,REWARD_ICONS,rewardName} from '../dist/turtles/rampage-questions.js';
import {spawnNativeSoldier,syncNativeSoldier} from '../dist/turtles/native-reinforcements.js';
import {word,put,readWorld,stateBlock} from '../dist/turtles/native-memory.js';
import {bossBackground} from '../dist/turtles/boss-background.js';
const state=new Uint8Array(readFileSync(new URL('../dist/turtles/assets/family-start.bin',import.meta.url))),rom=new Uint8Array(readFileSync(new URL('../dist/turtles/turtles-in-time.sfc',import.meta.url)));
function setup(){const r=stateBlock(state,'RAM',131072).slice();r.fill(0,0x8d0,0x14a0);for(const [a,n]of [[0x32,6],[0x70,10],[0x6a,0],[0x1870,0],[0x410,0],[0x480,0]])put(r,a,n);const e=new NativeEngine(null,null);e.ramPointer=0;e.gm={Module:{HEAPU8:r},simulateInput(){},toggleMainLoop(){}};e.ready=true;e.world=readWorld(r);e.captureEnemies=()=>{};e.connect('jj',true);e.connect('michelle',true);return {e,r};}
function enemy(r,slot,x,y=180){for(const [a,n]of [[0,0x1234],[8,x],[12,y],[16,0],[0x14,352],[0x4a,64]])put(r,slot+a,n);return readWorld(r).enemies.find(t=>t.slot===slot);}
function advance(e,seconds){for(let i=0;i<Math.ceil(seconds/.02);i++)e.step(.02);}
function answers(q){q.advance(q.token());for(const role of q.round.questions){const current=q.round.questions[q.round.index];q.answer(q.token(),current.choices.indexOf(current.answer));q.advance(q.token());}}
function spin(e,id){e.questions.random=()=>(WHEEL_REWARDS.indexOf(id)+.5)/WHEEL_REWARDS.length;const role=e.questions.snapshot().role;e.questionAction(role,'next',e.questions.token());e.questions.step(4);e.questionAction(role,'next',e.questions.token());}

test('both kids can win each of the seven household fighters and use its own special for 45 seconds',()=>{
 const ids=['toaster','washer','vacuum','paper','duck','fan','clock'];
 assert.deepEqual(Object.keys(HOUSEHOLD),ids);
 assert.equal(WHEEL_REWARDS.length,42);
 assert.equal(new Set(WHEEL_REWARDS).size,42);
 for(const [i,id] of ids.entries()){
  const {e}=setup(),second=ids[(i+1)%ids.length];
  e.startQuestions();answers(e.questions);
  spin(e,id);assert.equal(e.powers.jj,0);
  spin(e,second);
  for(const [role,form] of [['jj',id],['michelle',second]]){
   assert.equal(rewardName(form),HOUSEHOLD[form].name);
   assert.equal(REWARD_ICONS[WHEEL_REWARDS.indexOf(form)],HOUSEHOLD[form].icon);
   assert.equal(e.snapshot().animalForms[role],form);
   assert.equal(e.powers[role],45);
   assert.ok(e.action(role,'power'));
  }
  advance(e,.5);
  assert.deepEqual(e.animalCombat.projectiles.map(p=>p.shape),[HOUSEHOLD[id].effect,HOUSEHOLD[second].effect]);
  e.stepPowers(45);
  assert.deepEqual(e.powers,{jj:0,michelle:0});assert.equal(e.animalCombat.projectiles.length,0);
 }
});
test('no animal or reward is selected or announced before all correct answers',()=>{const q=new RampageQuestions(()=>{throw Error('Randomness used before spin');});q.start({jj:'trex',michelle:'unicorn'},'ambush');for(const phase of ['ready','question','retry','feedback']){q.round.phase=phase;const s=JSON.stringify(q.snapshot());assert.ok(!/T-rex|unicorn|ambush|forms/.test(s));assert.deepEqual(q.round.rewards,{});}q.round.phase='ready';answers(q);assert.equal(q.round.phase,'wheel');assert.equal(q.round.result,undefined);});
test('wheel contains every form, turtle weapons and Pretzel Ride, a red heart and a skull; every slice can be awarded only after a spin',()=>{assert.deepEqual(WHEEL_REWARDS,[...Object.keys(ANIMALS),'stomp','porcupine','pretzel','pinkHeart','heal','ambush']);assert.equal(REWARD_ICONS.length,WHEEL_REWARDS.length);for(const [index,id]of WHEEL_REWARDS.entries()){const q=new RampageQuestions(()=>(index+.5)/WHEEL_REWARDS.length);q.start(null,null,['michelle']);answers(q);const stale=q.token();q.advance(stale);assert.equal(q.round.phase,'spinning');assert.equal(q.advance(stale),null);assert.equal(q.advance(q.token()),null);assert.deepEqual(q.round.rewards,{});q.step(3.5);assert.equal(q.round.phase,'reveal');const round=q.round;assert.equal(round.result,id);assert.deepEqual(round.rewards,{});assert.deepEqual(q.advance(q.token()),['michelle']);assert.equal(round.rewards.michelle,id);assert.equal(q.round,null);}});
test('repeat spins skip the last prize and keep the question and turn until accepted',()=>{
 for(const [i,id]of WHEEL_REWARDS.entries()){
  const q=new RampageQuestions(()=>(i+.5)/WHEEL_REWARDS.length);
  q.start(null,null,['michelle']);answers(q);const round=q.round;
  assert.equal(q.respin(q.token()),false);q.advance(q.token());q.step(4);
  assert.equal(round.result,id);
  for(let n=0;n<3;n++){
   const token=q.token(),previous=round.result;
   assert.equal(q.respin(token),true);
   assert.equal(q.respin(token),false);assert.equal(q.respin(q.token()),false);
   assert.equal(q.advance(token),null);assert.equal(q.advance(q.token()),null);
   q.step(3);assert.equal(round.phase,'spinning');q.step(.5);
   assert.equal(round.phase,'reveal');assert.notEqual(round.result,previous);
   assert.equal(q.respin(token),false);assert.equal(q.advance(token),null);
   assert.deepEqual(round.rewards,{});assert.equal(q.snapshot().role,'michelle');
  }
  assert.deepEqual(q.advance(q.token()),['michelle']);assert.deepEqual(round.rewards,{michelle:round.result});
 }
});
test('each child gets five spins including the first, even when changing devices',()=>{
 const {e}=setup(),q=e.questions;
 let draws=0;q.random=()=>{draws++;return 0;};
 e.startQuestions();answers(q);
 for(const role of ['jj','michelle']){
  assert.equal(q.snapshot().role,role);
  assert.deepEqual(q.snapshot().wheel,{spins:0,limit:5,index:null});
  for(let spin=1;spin<=5;spin++){
   const token=q.token(),action=spin===1?'next':'respin';
   assert.ok(e.questionAction(spin%2?role:'dad',action,token));
   assert.equal(e.questionAction('jj',action,token),false);
   assert.equal(q.snapshot().wheel.spins,spin);
   q.step(4);
   assert.equal(q.snapshot().phase,'reveal');
   assert.equal(q.snapshot().wheel.spins,spin);
  }
  const final=q.snapshot();
  for(const device of [role,'jj','dad'])assert.equal(e.questionAction(device,'respin',final.token),false);
  assert.deepEqual(q.snapshot(),final);
  assert.equal(e.questionAction(role,'next',final.token),true);
 }
 assert.equal(draws,10);assert.equal(e.paused,false);
 e.connect('jj',false);e.startQuestions();answers(q);
 assert.equal(q.snapshot().role,'michelle');assert.equal(q.snapshot().wheel.spins,0);
 assert.ok(e.questionAction('michelle','next',q.token()));q.step(4);
 assert.ok(e.questionAction('michelle','next',q.token()));assert.equal(e.paused,false);
});
test('discarding wheel events never starts them or changes the first child’s prize',()=>{
 const {e,r}=setup();put(r,0x44a,7);e.world=readWorld(r);
 e.startQuestions();const q=e.questions;answers(q);
 const draw=(role,action,id)=>{
  const bag=WHEEL_REWARDS.filter(x=>action==='next'||x!==q.round.result);
  q.random=()=>(bag.indexOf(id)+.5)/bag.length;
  assert.equal(e.questionAction(role,action,q.token()),true);q.step(4);
  assert.equal(q.round.result,id);assert.equal(q.snapshot().role,role);
  assert.equal(e.paused,true);assert.deepEqual(e.powers,{jj:0,michelle:0});
 };
 draw('jj','next','ambush');
 assert.equal(e.questionAction('michelle','respin',q.token()),false);
 draw('jj','respin','dragon');e.questionAction('jj','next',q.token());
 draw('michelle','next','pretzel');draw('michelle','respin','pinkHeart');
 draw('michelle','respin','heal');draw('michelle','respin','raptor');
 assert.deepEqual(q.round.rewards,{jj:'dragon'});
 assert.equal(e.questionAction('michelle','next',q.token()),true);
 assert.equal(e.paused,false);assert.deepEqual(e.animalForms,{jj:'dragon',michelle:'raptor'});
 assert.equal(e.pretzel.boss,null);assert.equal(e.heartWave.units.length,0);
 assert.equal(e.ambush.units.length,0);assert.equal(word(r,0x44a),7);
});
test('both kids spin after both questions, and powers start together after the last reveal',()=>{const {e}=setup();e.startQuestions();answers(e.questions);spin(e,'dragon');assert.deepEqual(e.powers,{jj:0,michelle:0});assert.equal(e.questions.snapshot().role,'michelle');spin(e,'octopus');assert.deepEqual(e.powers,{jj:45,michelle:45});assert.deepEqual(e.animalForms,{jj:'dragon',michelle:'octopus'});assert.equal(e.paused,false);});
test('heart heals the team and skull streams enemies for thirty seconds; cancelling grants nothing',()=>{const {e,r}=setup();put(r,0x44a,8);put(r,0x4ba,12);put(r,0x1aa0,17);e.michelle.hp=4;e.world=readWorld(r);e.startQuestions();answers(e.questions);spin(e,'heal');assert.equal(word(r,0x44a),8);spin(e,'ambush');assert.equal(word(r,0x44a),48);assert.equal(word(r,0x4ba),80);assert.equal(e.michelle.hp,64);assert.equal(word(r,0x1aa0),17);assert.equal(e.ambush.units.length,50);assert.equal(e.ambush.units.at(-1).delay,30);e.startQuestions();answers(e.questions);e.questionAction('jj','next',e.questions.token());e.cancelQuestions();assert.equal(e.ambush.units.length,50);});
test('yellow hits immediately and accepts repeated presses for every animal and child',()=>{for(const role of ['jj','michelle'])for(const id of Object.keys(SPECIALS)){const {e,r}=setup();e.powers[role]=45;e.animalForms[role]=id;put(r,0x478,220);put(r,0x47c,180);Object.assign(e.michelle,{x:220,y:180,face:1});const t=enemy(r,0x8d0,80),far=enemy(r,0x940,12,145);e.world=readWorld(r);assert.equal(e.action(role,'attack'),true);const p=role==='jj'?e.world.jj:e.michelle;assert.ok(p.x<150,id+' zipped immediately');assert.equal(p.face,-1);assert.equal(e.animalPose(role).kind,'melee');assert.equal(word(r,t.slot+0x46),1,id+' hits without advancing time');assert.equal(e.meleeCooldowns[role],0);put(r,t.slot+0x46,0);assert.equal(e.action(role,'attack'),true,'recovery never blocks the next press');assert.equal(word(r,t.slot+0x46),1);assert.equal(word(r,far.slot+0x46),0,'distant enemies untouched');assert.equal(e.animalCombat.projectiles.length,0);}});
test('five fast taps buffer a complete yellow combo on every form, then movement and first move return',()=>{
 for(const [id,animal]of Object.entries(ANIMALS)){
  if(animal.native)continue;
  for(const role of ['jj','michelle']){
   const {e}=setup();e.equipPower(role,id);
   for(let i=0;i<5;i++)assert.ok(e.action(role,'attack'));
   const steps=[];
   for(let frame=0;frame<75;frame++){
    const move=e.animalPose(role).combo;
    if(move&&steps.at(-1)!==move)steps.push(move);
    e.step(.02);
   }
   assert.deepEqual(steps,[1,2,3,4,5],id);
   assert.equal(e.animalPose(role).kind,'idle');assert.equal(e.animalCombat.locked(role),false);
   advance(e,.5);assert.ok(e.action(role,'attack'));assert.equal(e.animalPose(role).combo,1);
  }
 }
});
test('held yellow uses animation timing, keeps both combos independent and resets on a stage change',()=>{
 const {e,r}=setup();
 e.equipPower('jj','raptor');e.equipPower('michelle','bear');
 for(let i=0;i<35;i++){
  e.input('jj',{x:0,y:0,attack:true});e.step(.01);
 }
 assert.equal(e.animalPose('jj').combo,2);assert.equal(e.animalPose('michelle').kind,'idle');
 assert.ok(e.animalPose('jj').elapsed>.05);
 e.action('michelle','attack');e.action('michelle','attack');e.action('michelle','attack');
 assert.equal(e.animalPose('michelle').combo,1);
 e.pause(true);advance(e,1);assert.equal(e.animalPose('michelle').combo,1);
 e.pause(false);advance(e,.23);assert.equal(e.animalPose('michelle').combo,2);
 put(r,0x82,1);e.step(.02);
 assert.equal(e.animalPose('michelle').kind,'idle');assert.equal(e.animalCombat.melees.michelle,undefined);
 e.action('michelle','attack');e.connect('michelle',false);assert.equal(e.animalCombat.melees.michelle,undefined);
});
test('one damage event per queued move and a stronger fifth strike',()=>{
 const {e}=setup();e.equipPower('michelle','kangaroo');
 e.pretzel.start(e.world,['jj']);const before=e.pretzel.boss.hp;
 for(let i=0;i<5;i++)e.action('michelle','attack');
 advance(e,1.3);
 assert.equal(before-e.pretzel.boss.hp,18*4+24);
});
test('blue spells use different active areas and travel speeds, with a four-pulse audible roar',()=>{
 assert.equal(SPECIALS.bear.mode,'sticky');assert.equal(SPECIALS.dragon.mode,'fan');
 assert.equal(SPECIALS.raptor.mode,'pulse');assert.equal(SPECIALS.raptor.shape,'sonic');
 assert.ok(new Set(Object.values(SPECIALS).map(s=>s.speed)).size>10);
 const times=[],parameter={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}};
 const audioCtx={currentTime:1,createOscillator:()=>({frequency:parameter,connect(){},start(t){times.push(t);},stop(){}}),createGain:()=>({gain:parameter,connect(){}})};
 assert.ok(playPowerSound({audioCtx,gain:{}},'sonic'));assert.equal(times.length,12);
 assert.equal(playPowerSound(undefined,'sonic'),false);
 for(const [id,expected]of [['bear',true],['dragon',true],['wolf',false]]){
  const {e,r}=setup();Object.assign(e.michelle,{x:20,y:180,face:1});
  e.equipPower('michelle',id);e.action('michelle','power');advance(e,.78);
  const t=enemy(r,0x8d0,80);advance(e,.1);
  assert.equal(word(r,t.slot+0x46)>0,expected,id);
  // Once the animal lifts its head the tail travels away with the blast.
  advance(e,.24);const late=enemy(r,0x940,80);advance(e,.1);
  assert.equal(word(r,late.slot+0x46),0,id+' leaves no invisible damage behind');
 }
});
test('standing near an enemy does not auto-kill or heal; only attack contact does damage',()=>{const {e,r}=setup();e.powers.michelle=45;e.animalForms.michelle='unicorn';Object.assign(e.michelle,{x:100,y:180,hp:20});const t=enemy(r,0x8d0,120);e.world=readWorld(r);advance(e,.5);assert.equal(word(r,t.slot+0x46),0);assert.equal(e.michelle.hp,20);e.action('michelle','attack');advance(e,.8);assert.equal(word(r,t.slot+0x46),1);assert.equal(e.michelle.hp,20);});
test('every animal has a distinct special and a seven-second special recharge',()=>{assert.equal(SPECIAL_RECHARGE,7);assert.equal(new Set(Object.values(SPECIALS).map(s=>s.shape)).size,35);assert.equal(new Set(Object.values(SPECIALS).map(s=>s.draw)).size,35);for(const [id,spec]of Object.entries(SPECIALS)){const {e,r}=setup();e.powers.michelle=45;e.animalForms.michelle=id;Object.assign(e.michelle,{x:30,y:180,face:1});const ahead=enemy(r,0x8d0,185),behind=enemy(r,0x940,10);e.world=readWorld(r);assert.equal(e.action('michelle','power'),true);assert.equal(e.powerCooldowns.michelle,7);advance(e,.4);assert.equal(word(r,ahead.slot+0x46),0);assert.equal(e.animalCombat.projectiles.length,0);advance(e,1.7);assert.equal(word(r,ahead.slot+0x46),1,id+' beam hits ahead');assert.equal(word(r,behind.slot+0x46),0,id+' cannot hit behind');assert.equal(word(r,ahead.slot+0x4a),64,'native engine owns HP');assert.equal(e.action('michelle','power'),false);const wait=e.powerCooldowns.michelle;e.pause(true);advance(e,2);assert.equal(e.powerCooldowns.michelle,wait);e.pause(false);advance(e,5);assert.equal(e.powerCooldowns.michelle,0);assert.equal(e.action('michelle','power'),true);assert.equal(ANIMALS[id].cooldown,7);}});
test('directional targeting never reverses or locks behind the launch origin',()=>{const enemies=[{hp:8,x:20,y:180},{hp:8,x:100,y:180},{hp:8,x:200,y:180}];assert.equal(forwardTarget(enemies,{x:120,y:180},1,120).x,200);assert.equal(forwardTarget(enemies,{x:80,y:180},-1,120).x,20);assert.equal(forwardTarget(enemies,{x:220,y:180},1,120),undefined);});
test('stage changes, restore, disconnect and expired powers cancel unfinished casts',async()=>{for(const action of ['stage','restore','disconnect','expire']){const {e,r}=setup();e.powers.jj=45;e.animalForms.jj='cobra';enemy(r,0x8d0,230);e.world=readWorld(r);e.action('jj','power');assert.ok(e.animalCombat.casts.jj);if(action==='stage')put(r,0x82,1);if(action==='restore')await e.restoreFamily();if(action==='disconnect')e.connect('jj',false);if(action==='expire')e.powers.jj=.01;e.step(.02);assert.equal(e.animalCombat.casts.jj,undefined);assert.equal(word(r,0x916),0);}});
test('every blue blast pierces a wide lane in either direction without hitting behind or bending',()=>{for(const role of ['jj','michelle'])for(const id of Object.keys(SPECIALS))for(const face of [-1,1]){const {e,r}=setup(),x=face>0?40:216;e.powers[role]=45;e.animalForms[role]=id;put(r,0x478,x);put(r,0x47c,170);put(r,0x474,face<0?0x2020:0);Object.assign(e.michelle,{x,y:170,face});const near=enemy(r,0x8d0,x+face*45,145),far=enemy(r,0x940,x+face*125,200),behind=enemy(r,0x9b0,x-face*20,170),outside=enemy(r,0xa20,x+face*80,100);e.world=readWorld(r);assert.equal(e.action(role,'power'),true);advance(e,.5);assert.equal(e.animalCombat.projectiles.length,1);const blast=e.animalCombat.projectiles[0];assert.ok(blast.size>=34);assert.equal(blast.pierce,true);advance(e,.9);assert.equal(blast.y,170,'fixed lane');assert.equal(blast.face,face);assert.equal(word(r,near.slot+0x46),1,id+' hits wide near target');assert.equal(word(r,far.slot+0x46),1,id+' pierces to far target');assert.equal(word(r,behind.slot+0x46),0);assert.equal(word(r,outside.slot+0x46),0);}});
test('yellow remains instant during a blue windup without cancelling the blast',()=>{const {e,r}=setup();e.powers.michelle=45;Object.assign(e.michelle,{x:40,y:180,face:1});const t=enemy(r,0x8d0,100);e.world=readWorld(r);assert.equal(e.action('michelle','power'),true);assert.equal(e.action('michelle','attack'),true);assert.equal(word(r,t.slot+0x46),1);advance(e,.5);assert.equal(e.animalCombat.projectiles.length,1);});
test('reinforcements initialize original collision data, reserve slots, and hand off all native behavior',()=>{const {e,r}=setup();e.rom=rom;const reserved=enemy(r,0x8d0,200);put(r,0x8e4,0x144);const before=r.slice(0x8d0,0x940);const unit={type:352,x:238,y:180,face:-1,hp:12};const slot=spawnNativeSoldier(r,rom,unit);assert.ok(slot>0x8d0);assert.equal(word(r,slot+0x14),352);assert.equal(word(r,slot+0x16),0);assert.ok(word(r,slot+0x44));assert.ok(word(r,slot+0x4a));assert.deepEqual(r.slice(0x8d0,0x940),before);put(r,slot+8,120);put(r,slot+0x4a,4);syncNativeSoldier(r,unit,.2);assert.equal(unit.x,120);assert.equal(unit.hp,4);put(r,slot+0x4a,0);syncNativeSoldier(r,unit,.02);assert.equal(unit.hp,0);while(spawnNativeSoldier(r,rom,{type:358,x:8,y:180,face:1,hp:12}));let free=0;for(let s=0x8d0;s<0xcc0;s+=0x70)if(!word(r,s+0x14))free++;assert.equal(free,2);});
test('native boss background decoder keeps transparent pixels, original colors and flips',()=>{const r=new Uint8Array(131072),v=new Uint8Array(65536);r[0x1e86]=16;r[0x1ece]=0;put(r,0x17d0,1);put(r,0x3202,31);v[0]=128;const bg=bossBackground(r,v);assert.deepEqual([...bg.slice(0,4)],[255,0,0,255]);assert.equal(bg[7],0);put(v,8192,0x4000);const flip=bossBackground(r,v);assert.equal(flip[3],0);assert.equal(flip[7*4+3],255);});

test('two Pretzel Ride winners stay turtles, share a boss and keep jump and shield',()=>{
 const {e}=setup();e.startQuestions();answers(e.questions);spin(e,'pretzel');
 assert.equal(e.pretzel.boss,null);
 spin(e,'pretzel');
 assert.equal(e.snapshot().pretzelHP,PRETZEL_HP);
 assert.equal(e.enemies.filter(t=>t===e.pretzel.boss).length,1);
 for(const role of ['jj','michelle']){
  assert.ok(e.ridingPretzel(role));assert.ok(!e.isAnimal(role)&&!e.isGiant(role));
  assert.equal(e.weapon(role).name,'Pretzel Ride');assert.ok(!e.action(role,'power'));
  assert.ok(e.action(role,'attack'));assert.ok(!e.action(role,'attack'));
  assert.ok(e.action(role,'jump'));assert.ok(e.action(role,'shield'));assert.ok(!e.action(role,'attack'));
 }
 assert.equal(e.weapons.shots.length,2);advance(e,1);
 assert.equal(e.pretzel.boss.hp,PRETZEL_HP-24);
 const boss=e.pretzel.boss;e.startQuestions();answers(e.questions);spin(e,'pretzel');spin(e,'heal');
 assert.equal(e.pretzel.boss,boss);assert.equal(boss.hp,PRETZEL_HP-24);
});
test('Bad Pretzel locks the lane, respects jump and shield, and throws a larger volley below half health',()=>{
 for(const defense of ['none','move','jump','shield']){
  const {e}=setup();e.connect('jj',false);Object.assign(e.michelle,{x:120,y:185});
  e.startQuestions();answers(e.questions);spin(e,'pretzel');
  advance(e,1.6);assert.equal(e.pretzel.phase,'warning');assert.equal(e.pretzel.boss.y,185);
  const remaining=e.pretzel.time;e.pause(true);advance(e,2);assert.equal(e.pretzel.time,remaining);e.pause(false);
  if(defense==='move')e.michelle.y=150;
  advance(e,.78);
  if(['jump','shield'].includes(defense))assert.ok(e.action('michelle',defense));
  advance(e,.84);assert.equal(e.michelle.hp,defense==='none'?56:64,defense);
  if(defense==='move')e.pretzel.boss.hp=PRETZEL_HP/2;
  for(let i=0;i<180&&!e.pretzel.shards.length;i++)e.step(.02);
  assert.equal(e.pretzel.shards.length,defense==='move'?5:3);
 }
});
test('a solo rider can beat the boss with yellow and unlock it for Dad without using a native slot',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=setup();e.connect(role==='jj'?'michelle':'jj',false);
  const before=r.slice(0x8d0,0xcc0);e.startQuestions();answers(e.questions);spin(e,'pretzel');
  const boss=e.pretzel.boss;
  for(let i=0;i<600&&e.pretzel.boss;i++){e.input(role,{x:0,y:0,attack:true});e.step(.05);}
  assert.equal(boss.hp,0);assert.equal(e.pretzel.boss,null);assert.equal(e.pretzel.shards.length,0);
  assert.ok(e.ridingPretzel(role));assert.equal(e.weapon(role).name,'Pretzel Ride');
  assert.equal(e.powers[role],45);assert.equal(e.snapshot().pretzelHP,0);
  assert.equal(e.hitEnemy(boss,boss,4),false);assert.deepEqual(r.slice(0x8d0,0xcc0),before);
  assert.deepEqual(e.inventory.snapshot().items,[{name:'Bad Pretzel',type:'pretzel'}]);
  e.input(role,{x:0,y:0,attack:false});advance(e,2);
  const foe=enemy(r,0x8d0,140);e.world=readWorld(r);
  assert.ok(e.action(role,'attack'));assert.equal(e.weapons.shots[0].id,'pretzel');
  advance(e,1);assert.equal(word(r,foe.slot+0x56),12);
  e.pause(true);const remaining=e.powers[role];advance(e,5);assert.equal(e.powers[role],remaining);
  e.pause(false);advance(e,41.9);assert.ok(e.ridingPretzel(role));
  assert.ok(e.action(role,'attack'));advance(e,.2);
  assert.ok(!e.ridingPretzel(role)&&!e.weapon(role));assert.equal(e.weapons.shots.length,0);assert.ok(e.action(role,'attack'));
 }
});
test('both riders get a full ride after a long fight and a new boss only pauses its own rider’s timer',()=>{
 const {e}=setup();e.startQuestions();answers(e.questions);spin(e,'pretzel');spin(e,'pretzel');
 advance(e,46);const boss=e.pretzel.boss;boss.hp=1;e.hitEnemy(boss,boss,12);e.step(.02);
 assert.deepEqual(e.powers,{jj:45,michelle:45});assert.ok(e.children.every(role=>e.ridingPretzel(role)));
 advance(e,2);e.startQuestions();answers(e.questions);spin(e,'heal');spin(e,'pretzel');
 advance(e,44);assert.ok(!e.ridingPretzel('jj'));assert.ok(e.ridingPretzel('michelle'));
 assert.equal(e.powers.michelle,45);assert.ok(e.pretzel.boss);
});
test('the ride and damaged boss survive pause, reconnect, stage changes and saves with no expired attacks',async()=>{
 const {e,r}=setup();e.startQuestions();answers(e.questions);spin(e,'pretzel');spin(e,'ambush');
 advance(e,4);assert.ok(e.ambush.targets.length<=3);
 const boss=e.pretzel.boss;assert.ok(e.hitEnemy(boss,boss,12));const hp=boss.hp;
 assert.ok(e.action('jj','attack'));e.connect('jj',false);assert.ok(!e.ridingPretzel('jj'));
 e.connect('jj',true);assert.ok(e.ridingPretzel('jj'));assert.equal(e.weapons.shots.length,0);
 e.pretzel.shards.push({x:10,y:10,age:0,vx:0,vy:0});put(r,0x82,2);e.step(.02);
 assert.equal(e.pretzel.shards.length,0);assert.equal(e.pretzel.boss.hp,hp);assert.equal(e.ambush.remaining,0);
 e.gm.getState=()=>state.slice();const saved=e.save().family;
 await e.restoreFamily(saved);assert.equal(e.pretzel.boss.hp,hp);assert.ok(e.ridingPretzel('jj'));assert.ok(!e.ridingPretzel('michelle'));
 advance(e,46);assert.equal(e.pretzel.boss.hp,hp);assert.equal(e.weapon('jj').name,'Pretzel Ride');
 await e.restoreFamily();assert.equal(e.pretzel.boss,null);assert.equal(e.pretzel.riders.size,0);
});
test('the boss takes team hits and a pretzel win cannot reset a Pink Heart challenge',()=>{
 const {e,r}=setup();e.startQuestions();answers(e.questions);spin(e,'pinkHeart');spin(e,'stomp');
 e.startQuestions();answers(e.questions);spin(e,'pretzel');spin(e,'heal');
 const boss=e.pretzel.boss;
 for(const [offset,value]of [[8,boss.x],[12,boss.y],[16,0],[0x44,1],[0x49,8]])put(r,0x5c0+offset,value);
 e.step(.02);assert.equal(boss.hp,PRETZEL_HP-8,'Dad can strike the boss with his sai');
 Object.assign(e.michelle,{x:120,y:boss.y});assert.ok(e.action('michelle','attack'));advance(e,.55);
 assert.ok(boss.hp<=PRETZEL_HP-24,'a teammate can hit it with Stomp Laser');
 boss.hp=1;assert.ok(e.hitEnemy(boss,boss,12));e.step(.02);
 assert.equal(e.weapon('jj').name,'Pretzel Ride');assert.equal(e.heartWave.remaining,100);
 const wave=e.heartWave.units;advance(e,45.1);
 assert.equal(e.heartWave.units,wave);assert.ok(e.heartWave.remaining>0);
 assert.equal(e.weapon('jj').name,'Pink Heart');assert.equal(e.powers.jj,e.heartWave.remaining);assert.ok(!e.ridingPretzel('jj'));
});
test('Pink Heart heals everyone once after both spins and the winners share one challenge',()=>{
 const {e,r}=setup();put(r,0x44a,5);put(r,0x4ba,8);e.michelle.hp=3;e.world=readWorld(r);
 e.startQuestions();answers(e.questions);spin(e,'pinkHeart');
 assert.equal(e.heartWave.remaining,0);assert.equal(e.michelle.hp,3);
 spin(e,'pinkHeart');
 assert.deepEqual([word(r,0x44a),word(r,0x4ba),e.michelle.hp],[48,80,64]);
 assert.equal(e.effects.filter(f=>f.type==='heal').length,1);
 assert.equal(e.snapshot().heartRemaining,100);assert.equal(e.heartWave.units.length,100);
 for(const role of e.children){
  assert.equal(e.weapon(role).name,'Pink Heart');assert.ok(!e.isAnimal(role)&&!e.action(role,'power'));
  assert.ok(e.action(role,'jump'));assert.ok(e.action(role,'shield'));assert.ok(!e.action(role,'attack'));
 }
 advance(e,46);
 assert.equal(e.heartWave.remaining,100);assert.equal(e.heartWave.targets.length,4);
 assert.ok(e.children.every(role=>e.weapon(role).name==='Pink Heart'));
});
test('either child can fire hearts behind them and retarget across lanes when a foe disappears',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=setup();e.connect(role==='jj'?'michelle':'jj',false);
  put(r,0x478,160);put(r,0x47c,165);put(r,0x474,0);Object.assign(e.michelle,{x:160,y:165,face:1});
  const a=enemy(r,0x8d0,90,165),b=enemy(r,0x940,240,204);
  e.world=readWorld(r);e.startQuestions();answers(e.questions);spin(e,'pinkHeart');
  assert.ok(e.action(role,'attack'));assert.ok(!e.action(role,'attack'));
  const shot=e.weapons.shots[0];assert.equal(shot.face,-1);assert.equal(shot.id,'pinkHeart');
  advance(e,.08);put(r,a.slot+0x14,0);advance(e,.1);assert.equal(shot.face,1);assert.ok(shot.y>165);
  advance(e,.5);assert.equal(word(r,b.slot+0x56),24);assert.equal(e.heartWave.remaining,100);
 }
});
test('hearts favor visible challenge fighters over a closer boss or a boss projectile',()=>{
 const {e,r}=setup();e.rom=rom;e.startQuestions();answers(e.questions);spin(e,'heal');spin(e,'pinkHeart');
 Object.assign(e.michelle,{x:128,y:176});enemy(r,0x8d0,110,176);put(r,0x8e4,0x1ae);
 enemy(r,0x940,114,176);put(r,0x954,0xdc);
 e.step(.02);const u=e.heartWave.units[0];assert.ok(u.nativeSlot);
 put(r,u.nativeSlot,0x1234);e.world=readWorld(r);e.action('michelle','attack');
 assert.equal(e.weapons.shots[0].target,u.nativeSlot+':'+u.type);
});
test('heart attacks defeat 100 distinct fighters, then return yellow and clear the last shots',()=>{
 const {e}=setup();e.startQuestions();answers(e.questions);spin(e,'heal');spin(e,'pinkHeart');
 const wave=e.heartWave.units,seen=new Set();let time=0;
 while(e.heartWave.remaining&&time<120){
  e.input('michelle',{x:0,y:0,attack:true});e.step(.05);time+=.05;
  for(const u of wave)if(!u.queued&&u.hp>0)seen.add(u.id);
  assert.ok(e.heartWave.targets.length<=4);
 }
 assert.ok(time>45&&time<120);assert.equal(seen.size,100);assert.ok(wave.every(u=>u.hp===0));
 assert.equal(e.heartWave.remaining,0);assert.equal(e.heartWinners.size,0);assert.equal(e.weapons.shots.length,0);
 assert.ok(!e.weapon('michelle'));assert.match(e.notice,/All 100/);assert.ok(e.action('michelle','attack'));assert.ok(e.michelle.attack>0);
});
test('heart progress survives a stage transition, reconnect, save, repeat win and timed reward',async()=>{
 const {e,r}=setup();e.startQuestions();answers(e.questions);spin(e,'pinkHeart');spin(e,'ambush');
 advance(e,3);const t=e.heartWave.targets[0];
 assert.ok(e.hitEnemy(t,t,20));assert.equal(e.heartWave.remaining,99);
 e.connect('jj',false);assert.ok(!e.weapon('jj'));put(r,0x82,1);e.step(.02);
 assert.equal(e.heartWave.remaining,99);assert.equal(e.ambush.remaining,0);
 e.gm.getState=()=>state.slice();e.michelle.hp=31;const saved=e.save();
 await e.restoreFamily(saved.family);
 assert.equal(e.michelle.hp,31);assert.equal(e.heartWave.remaining,99);
 e.connect('jj',true);assert.equal(e.weapon('jj').name,'Pink Heart');
 e.startQuestions();answers(e.questions);spin(e,'stomp');spin(e,'pinkHeart');
 assert.equal(e.heartWave.remaining,99);assert.equal(e.weapon('jj').name,'Stomp Laser');
 e.powers.jj=.01;e.step(.02);assert.equal(e.weapon('jj').name,'Pink Heart');
 await e.restoreFamily();assert.equal(e.heartWave.remaining,0);assert.equal(e.heartWinners.size,0);
 assert.ok(e.children.every(role=>!e.weapon(role)));
});
test('the stage prompt cannot soak up homing shots or occupy the combat budget',()=>{
 const {e,r}=setup();const sign=enemy(r,0x8d0,208,176);
 put(r,sign.slot+0x14,0xc4);put(r,sign.slot+0x4a,48);
 const foe=enemy(r,0x940,20,176);e.world=readWorld(r);
 assert.deepEqual(e.world.enemies.map(t=>t.slot),[foe.slot]);
 Object.assign(e.michelle,{x:190,y:176});e.equipPower('michelle','porcupine');
 assert.ok(e.action('michelle','attack'));assert.equal(e.weapons.shots[0].face,-1);
});
test('blocked reinforcements stay off screen, untargetable and cannot overwrite stage actors',()=>{
 const {e,r}=setup();e.rom=rom;
 for(let i=0;i<9;i++)enemy(r,0x8d0+i*0x70,90+i*5);
 const before=r.slice(0x8d0,0xcc0);e.ambush.start(e.world);advance(e,4);
 assert.deepEqual(r.slice(0x8d0,0xcc0),before);assert.equal(e.ambush.targets.length,0);
 assert.ok(e.ambush.units.every(u=>u.queued&&u.x>256));assert.equal(e.ambush.remaining,50);
 const u=e.ambush.units[0];assert.ok(!e.hitEnemy(u,u,100));
 r.fill(0,0x8d0,0xcc0);advance(e,.2);assert.equal(e.ambush.units.filter(t=>t.nativeSlot).length,1);
 advance(e,4);assert.equal(e.ambush.units.filter(t=>t.nativeSlot).length,4);
 assert.equal(e.ambush.remaining,50);
});
test('a lost slot is retried, a stranded thrower returns and a recycled slot cannot revive a defeat',()=>{
 const {e,r}=setup();e.rom=rom;e.ambush.start(e.world,{count:3,duration:0});e.step(.02);
 const u=e.ambush.units[0],slot=u.nativeSlot;
 put(r,slot+8,-31);advance(e,1);assert.equal(u.x,-31);advance(e,1.2);assert.equal(u.x,10);
 put(r,slot+0x14,196);const other=r.slice(slot,slot+0x70);e.step(.02);
 assert.ok(u.queued&&!u.nativeSlot);assert.equal(e.ambush.remaining,3);
 advance(e,1);assert.ok(e.ambush.targets.includes(u));assert.deepEqual(r.slice(slot,slot+0x70),other);
 assert.ok(e.hitEnemy(u,u,24));assert.equal(e.ambush.remaining,2);
 const v=e.ambush.units[1],reused=v.nativeSlot;assert.ok(reused);
 put(r,reused+0x4a,0);e.step(.02);assert.equal(e.ambush.remaining,1);
 put(r,reused+0x4a,16);e.step(.02);assert.ok(!v.nativeSlot);assert.equal(v.hp,0);assert.equal(e.ambush.remaining,1);
});
test('overlapping skull, boss and heart waves take turns, cap at four and retire only the expired rush queue',()=>{
 const {e}=setup();e.rom=rom;e.startQuestions();answers(e.questions);spin(e,'ambush');spin(e,'pinkHeart');
 e.bosses.sync(e.ram);e.bosses.rush.start(e.world,{count:30,duration:2,bothSides:true});e.bosses.rushLeft=3;
 advance(e,2.5);
 const active=()=>e.waves.flatMap(w=>w.units.filter(t=>t.nativeSlot));
 assert.ok(e.waves.every(w=>w.units.some(u=>u.nativeSlot)));assert.equal(active().length,4);
 assert.equal(new Set(active().map(t=>t.nativeSlot)).size,4);
 advance(e,1);assert.equal(active().length,4);assert.ok(e.bosses.rush.units.every(t=>!t.queued));
 assert.equal(e.ambush.remaining,50);assert.equal(e.heartWave.remaining,100);
});
test('both timed weapon rewards keep normal turtle controls and take over only yellow',()=>{
 for(const role of ['jj','michelle'])for(const id of ['stomp','porcupine']){
  const {e}=setup();
  e.connect(role==='jj'?'michelle':'jj',false);
  e.startQuestions();answers(e.questions);spin(e,id);
  assert.equal(e.powers[role],45);assert.equal(e.animalForms[role],id);
  assert.ok(!e.isGiant(role)&&!e.isAnimal(role));
  assert.equal(e.action(role,'power'),false);
  assert.equal(e.action(role,'attack'),true);
  assert.equal(e.action(role,'attack'),false,'one press cannot double fire');
  assert.equal(e.assist.jj,null);assert.equal(e.animalAttacks[role],null);
  assert.equal(e.michelle.attack,0);
  assert.equal(e.action(role,'jump'),true);
  assert.equal(e.action(role,'shield'),true);
  assert.equal(e.action(role,'attack'),false);
 }
});
test('laser impact launches two piercing pink waves from the turtle’s feet',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=setup();
  put(r,0x478,128);put(r,0x47c,180);Object.assign(e.michelle,{x:128,y:180});
  const slots=[36,80,170,220].map((x,i)=>enemy(r,0x8d0+0x70*i,x).slot);
  const outside=enemy(r,0xa90,145,135);
  e.world=readWorld(r);e.powers[role]=45;e.animalForms[role]='stomp';
  assert.ok(e.action(role,'attack'));advance(e,.14);assert.equal(e.weapons.shots.length,0);
  e.pause(true);advance(e,1);e.pause(false);assert.equal(e.weapons.shots.length,0);
  advance(e,.06);
  assert.deepEqual(e.weapons.shots.map(s=>[s.origin,s.face]),[[128,-1],[128,1]]);
  advance(e,.42);
  for(const slot of slots)assert.equal(word(r,slot+0x56),16);
  assert.equal(word(r,outside.slot+0x46),0);
  assert.equal(e.weapon(role).name,'Stomp Laser');
 }
});
test('porcupines target the nearest visible foe behind either turtle, track and retarget',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=setup();
  put(r,0x478,160);put(r,0x47c,180);put(r,0x474,0);Object.assign(e.michelle,{x:160,y:180,face:1});
  const left=enemy(r,0x8d0,100,158),right=enemy(r,0x940,240);
  e.world=readWorld(r);e.powers[role]=45;e.animalForms[role]='porcupine';
  assert.ok(e.action(role,'attack'));
  const s=e.weapons.shots[0];assert.equal(s.face,-1);
  put(r,left.slot+12,130);advance(e,.08);assert.ok(s.y<170&&s.x<133);
  put(r,left.slot+0x4a,0);advance(e,.08);assert.equal(s.face,1);
  advance(e,.6);assert.equal(word(r,right.slot+0x56),12);
  assert.equal(e.weapons.shots.length,0);
  assert.equal(e.world.jj.x,160);assert.equal(e.michelle.x,160);
 }
});
test('weapon effects and windups never outlive a reward, player or stage',async()=>{
 for(const id of ['stomp','porcupine'])for(const event of ['expiry','disconnect','stage','replacement','restore']){
  const {e,r}=setup();e.powers.jj=45;e.animalForms.jj=id;e.action('jj','attack');
  advance(e,.2);assert.ok(e.weapons.shots.length);
  if(event==='expiry')e.powers.jj=.01;
  if(event==='disconnect')e.connect('jj',false);
  if(event==='stage')put(r,0x82,1);
  if(event==='replacement'){e.startQuestions();answers(e.questions);spin(e,'dragon');spin(e,'stomp');}
  if(event==='restore')await e.restoreFamily();
  advance(e,.04);assert.equal(e.weapons.shots.length,0);assert.equal(e.weapons.poses.jj,undefined);
 }
});
function playingBoss(type){
 const {e,r}=setup();put(r,0x408,128);put(r,0x40c,176);put(r,0x404,0);
 e.world=readWorld(r);
 // The browser tests exercise artwork decoding with real collected encounters.
 const d=e.inventory.driver=Object.assign(new NativeBossDriver({type}),{face:1,level:e.world.level});
 return {e,r,d};
}
test('every collected boss fires on command with native steering and no enemy movement',()=>{
 for(const type of [...Object.keys(BOSSES).map(Number),'pretzel']){
  const {e,r,d}=playingBoss(type),left=enemy(r,0x8d0,64),right=enemy(r,0x940,192);
  const before=r.slice(0x400,0x470);
  advance(e,.5);assert.equal(d.shots.length,0);
  e.input('dad',{x:-1,y:0});assert.ok(e.action('dad','attack'),d.label);
  advance(e,.02);assert.ok(e.keys[0].has(6));assert.ok(!e.keys[0].has(1));
  assert.equal(d.shots[0].face,-1);
  e.input('dad',{x:1,y:0});advance(e,.24);assert.ok(e.keys[0].has(7));
  assert.equal(word(r,left.slot+0x46),1);assert.equal(word(r,right.slot+0x46),0);
  e.input('dad',{x:0,y:0});advance(e,1);assert.equal(d.shots.length,0);
  assert.deepEqual(r.slice(0x400,0x470),before,'the driver never writes to Raphael');
  e.input('dad',{x:1,y:0,attack:true});advance(e,.6);
  assert.equal(word(r,right.slot+0x46),1);assert.ok(d.shots.length);
  e.input('dad',{x:0,y:0});advance(e,1);assert.equal(d.shots.length,0);
 }
});
test('a charged boss never auto-casts or triggers enemy reinforcements, even at low HP',()=>{
 const {e,r,d}=playingBoss(0x14a);put(r,0x44a,8);advance(e,STORM_RECHARGE+1);
 assert.equal(d.stormWait,0);assert.equal(d.storm.special,null);assert.equal(d.specials.rush.remaining,0);
 assert.equal(e.action('dad','power'),true);assert.equal(e.action('dad','power'),false);
 put(r,0x408,175);advance(e,.25);assert.equal(word(r,0x408),175,'no position lock during storm');
 e.pause(true);const wait=d.stormWait;advance(e,1);assert.equal(d.stormWait,wait);e.pause(false);
 advance(e,3);assert.ok(d.specials.missiles.length);
 e.input('dad',{x:-1,y:0,attack:true});advance(e,.04);
 const before=r.slice(0x400,0x470);
 assert.equal(e.inventory.select(e,null),true);
 assert.deepEqual(r.slice(0x400,0x470),before);
 assert.equal(d.shots.length,0);assert.equal(d.specials.danger,false);
 assert.equal(e.inventory.driver,null);assert.equal(e.keys[0].size,0);
 assert.equal(e.action('dad','attack'),true);assert.equal(e.action('dad','jump'),true);
 e.input('dad',{x:1,y:0});advance(e,.02);assert.deepEqual([...e.keys[0]],[7,1,0]);
});
