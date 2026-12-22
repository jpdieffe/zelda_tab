import {WHEEL_REWARDS} from '../dist/turtles/rampage-questions.js';
﻿import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {NativeEngine,validateState,prepareFamilyState} from '../dist/turtles/native-engine.js';
import {ANIMALS,AnimalRewards} from '../dist/turtles/animals.js';
import {beamEnd} from '../dist/turtles/screen-powers.js';
import {ROM_SHA256,word,put,stateBlock,findMemory,readWorld,queueCompanionHit,queuePlayerHit,rasterSprite,turtlePalette,turtlePieces} from '../dist/turtles/native-memory.js';
const start=new Uint8Array(readFileSync(new URL('../dist/turtles/assets/family-start.bin',import.meta.url)));
const rom=new Uint8Array(readFileSync(new URL('../dist/turtles/turtles-in-time.sfc',import.meta.url)));
function fixture(){const r=stateBlock(start,'RAM',131072).slice();put(r,0x32,6);put(r,0x70,10);put(r,0x6a,0);put(r,0x1870,0);for(let s=0x8d0;s<0xcc0;s+=0x70)r.fill(0,s,s+0x70);return r;}
function enemy(r,{x=140,y=180,z=0}={}){const slot=0x8d0;put(r,slot,0x1234);put(r,slot+0x14,352);put(r,slot+8,x);put(r,slot+12,y);put(r,slot+16,z);put(r,slot+0x4a,16);return readWorld(r).enemies[0];}
function engine(){const e=new NativeEngine(null,null),r=fixture(),events=[];e.ramPointer=0;e.ready=true;e.gm={Module:{HEAPU8:r},simulateInput:(...args)=>events.push(args),toggleMainLoop:value=>events.push(['loop',value])};e.captureEnemies=()=>{};e.world=readWorld(r);e.connect('jj',true);e.connect('michelle',true);return {e,r,events};}

test('both children walk only while moving; body attacks pause, recover and clear with power expiry',()=>{
 for(const role of ['jj','michelle']){
  const {e}=engine();e.powers[role]=45;e.animalForms[role]='gorilla';assert.equal(e.animalPose(role).kind,'idle');e.input(role,{x:1,y:0});e.step(.05);assert.equal(e.animalPose(role).kind,'walk');assert.ok(e.animalPose(role).walk>0);
  e.input(role,{x:0,y:0});e.step(.05);assert.equal(e.animalPose(role).kind,'idle');assert.equal(e.action(role,'attack'),true);assert.equal(e.animalPose(role).kind,'melee');assert.equal(e.action(role,'power'),false);
  const elapsed=e.animalPose(role).elapsed;e.pause(true);e.step(.05);assert.equal(e.animalPose(role).elapsed,elapsed);e.pause(false);e.stepPowers(1);e.animalCombat.step(e,0);assert.equal(e.animalPose(role).kind,'idle');assert.equal(e.action(role,'power'),true);assert.equal(e.animalPose(role).kind,'special');e.powers[role]=.01;e.stepPowers(.02);assert.equal(e.animalAttacks[role],null);
 }
});

test('level selection validates IDs, embeds the stage before native loading, clears temporary combat and retains connected children',async()=>{
 const {e,r}=engine(),fetch=globalThis.fetch;let loads=0;
 e.powers.jj=20;e.ambush.start(e.world);e.bosses.missiles.push({x:100});
 e.gm.loadState=async state=>{loads++;const ram=stateBlock(state,'RAM',131072);assert.equal(word(ram,0x82),9);assert.equal(word(ram,0x70),5);r.set(ram);put(r,0x70,10);};
 globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>start.slice().buffer});
 try{
  for(const id of [-1,10,1.5,'2',NaN])assert.equal(await e.selectLevel(id),false);
  assert.equal(loads,0);assert.equal(await e.selectLevel(9),true);assert.equal(loads,1);assert.equal(e.world.level,9);assert.equal(e.paused,false);assert.equal(e.resetting,false);assert.equal(e.powers.jj,0);assert.equal(e.ambush.remaining,0);assert.equal(e.bosses.missiles.length,0);assert.ok(e.connected.jj&&e.connected.michelle);
  assert.equal(e.action('jj','level'),false);
 }finally{globalThis.fetch=fetch;}
});
test('supplied original ROM and clean family start select Raphael and Leonardo',()=>{assert.equal(createHash('sha256').update(rom).digest('hex'),ROM_SHA256);assert.equal(validateState(start),true);const w=readWorld(stateBlock(start,'RAM',131072));assert.deepEqual([w.dad.type,w.jj.type,w.level],[8,2,0]);assert.ok(w.active);assert.deepEqual([...rom.slice(0x1205,0x1209)],[0xb4,0,0x10,0xf8]);});
test('invalid, truncated and foreign native saves are rejected',()=>{assert.throws(()=>validateState(new Uint8Array(200)));assert.throws(()=>validateState(new Uint8Array(2_000_001)));const wrong=start.slice();put(stateBlock(wrong,'RAM',131072),0x414,2);assert.throws(()=>validateState(wrong));});
test('memory attachment excludes snapshot copies and reports ambiguous live regions',()=>{const data=new Uint8Array(512);for(let i=300;i<400;i++)data[i]=i&255;const heap=new Uint8Array(3000);heap.set(data,100);heap.set(data,1000);assert.deepEqual(findMemory(heap,data,1000,512),[100]);assert.deepEqual(findMemory(heap,data),[100,1000]);assert.throws(()=>findMemory(heap,new Uint8Array(512)));});
test('companion hit queues native damage without editing HP; refuses stale, airborne and blocked targets',()=>{const r=fixture(),target=enemy(r),source={x:110,y:180,z:0,face:1};assert.equal(queueCompanionHit(r,target,source),true);assert.equal(word(r,target.slot+0x4a),16);assert.equal(word(r,target.slot+0x56),4);assert.equal(word(r,target.slot+0x58),0x6a0);assert.equal(queueCompanionHit(r,target,source),false);put(r,target.slot+0x46,0);assert.equal(queueCompanionHit(r,{...target,type:358},source),false);assert.equal(queueCompanionHit(r,target,{...source,x:0}),false);put(r,target.slot+16,-40);assert.equal(queueCompanionHit(r,target,source),false);assert.equal(queueCompanionHit(r,target,{...source,z:-35}),true);});
test('native pause, scripted scenes and menus reject family hits',()=>{for(const [address,value]of [[0x6a,1],[0x1870,1],[0x32,2],[0x70,3]]){const r=fixture(),target=enemy(r);put(r,address,value);assert.equal(queueCompanionHit(r,target,{x:140,y:180}),false);}const r=fixture();put(r,0x70,24);assert.equal(readWorld(r).active,true);});
test('JJ assisted attack sends a step first and then the original attack button',()=>{const {e,r,events}=engine();put(r,0x478,80);put(r,0x47c,180);enemy(r,{x:140});e.world=readWorld(r);assert.equal(e.action('jj','attack'),true);e.step(.05);assert.ok(events.some(v=>v[0]===1&&v[1]===7&&v[2]===1));assert.ok(!events.some(v=>v[0]===1&&v[1]===1&&v[2]===1));for(let i=0;i<3;i++)e.step(.05);assert.ok(events.some(v=>v[0]===1&&v[1]===1&&v[2]===1));e.pause(true);assert.equal(e.action('jj','attack'),false);assert.equal(e.keys[1].size,0);});
test('infinite spare lives leave native HP and invulnerability untouched',()=>{const {e,r}=engine();put(r,0x1ae0,0);put(r,0x4ba,12);put(r,0x4de,7);e.step(.05);assert.equal(word(r,0x1ae0),9);assert.equal(word(r,0x4ba),12);assert.equal(word(r,0x4de),7);});

test('Dad receives 25 total lives in new and older adventures, with ordinary life loss preserved',async()=>{
 const {e,r}=engine(),original=start.slice(),originalRAM=stateBlock(original,'RAM',131072);put(originalRAM,0x44a,20);put(originalRAM,0x46e,7);
 r.set(stateBlock(prepareFamilyState(original),'RAM',131072));assert.equal(word(r,0x1aa0)+1,25);assert.equal(word(r,0x44a),20);assert.equal(word(r,0x46e),7);assert.notEqual(word(originalRAM,0x1aa0),24,'original save stays untouched');
 r.set(stateBlock(prepareFamilyState(original,{michelle:{x:150,y:180,hp:32}}),'RAM',131072));assert.equal(word(r,0x1aa0)+1,25);
 put(r,0x1aa0,23);e.step(.05);assert.equal(word(r,0x1aa0)+1,24);
 e.gm.getState=()=>{const state=original.slice();stateBlock(state,'RAM',131072).set(r);return state;};const saved=e.save();assert.equal(saved.family.dadLivesGranted,true);
 r.set(stateBlock(prepareFamilyState(saved.state,saved.family),'RAM',131072));await e.restoreFamily(saved.family);assert.equal(word(r,0x1aa0)+1,24);
});

test('loading an older save grants Dad lives after the asynchronous native restore completes',async()=>{
 const {e,r}=engine();e.gm.loadState=async state=>{await new Promise(resolve=>setTimeout(resolve,5));r.set(stateBlock(state,'RAM',131072));};
 await e.restore({state:start.slice(),family:{}});assert.equal(word(r,0x1aa0)+1,25);assert.equal(e.paused,false);
});
test('Michelle natural-form powers are disabled on the host, including stale clients',()=>{const {e,r}=engine();put(r,0x44a,12);put(r,0x4ba,20);for(const role of ['dad','jj','michelle'])for(const action of ['heal','transform','turtles','power'])assert.equal(e.action(role,action),false);assert.equal(word(r,0x44a),12);assert.equal(word(r,0x4ba),20);assert.equal(e.disguise,null);});
test('Michelle steps toward enemies, queues native staff hits and respawns without a life counter',()=>{const {e,r}=engine();enemy(r,{x:150,y:180});e.world=readWorld(r);Object.assign(e.michelle,{x:110,y:180,hp:64,invulnerable:2});e.action('michelle','attack');for(let i=0;i<4;i++)e.step(.05);assert.ok(e.michelle.x>110);assert.equal(word(r,0x916),1);Object.assign(e.michelle,{hp:0,respawn:.1});e.step(.05);e.step(.05);assert.equal(e.michelle.hp,64);assert.equal(e.michelle.respawn,0);});
test('restoring old saves clears disguises, powers, questions and transient combat',async()=>{const {e}=engine();e.forms={352:{name:'Foot Soldier'}};e.powers.jj=30;e.startQuestions();Object.assign(e.michelle,{respawn:1,attack:.2,jump:.4});await e.restoreFamily({disguise:'352',michelle:{x:150,y:180,hp:32}});assert.equal(e.disguise,null);assert.deepEqual(e.powers,{jj:0,michelle:0});assert.equal(e.questions.round,null);assert.deepEqual([e.michelle.x,e.michelle.hp,e.michelle.attack,e.michelle.jump,e.michelle.respawn],[150,32,0,0,0]);});
test('native sprite decoder retains exact palette pixels and horizontal flips',()=>{const r=fixture(),vram=new Uint8Array(65536);r[0x1e7e]=0;vram[0]=128;const palette=Array.from({length:16},()=>[0,0,0,0]);palette[1]=[255,30,40,255];let sprite=rasterSprite(r,vram,[{x:0,y:0,tile:0,size:8,prop:0}],palette);assert.deepEqual([...sprite.data.slice((96*128+64)*4,(96*128+64)*4+4)],palette[1]);sprite=rasterSprite(r,vram,[{x:0,y:0,tile:0,size:8,prop:64}],palette);assert.equal(sprite.data[(96*128+71)*4+3],255);assert.equal(sprite.data[(96*128+64)*4+3],0);assert.equal(turtlePalette(rom,6).length,16);assert.ok(turtlePieces(r,rom,0x400).length>0);});

function spinRewards(e,rewards={jj:'dragon',michelle:'unicorn'}){
 while(e.questions.round){const role=e.questions.snapshot().role,id=rewards[role]||'dragon';e.questions.random=()=> (WHEEL_REWARDS.indexOf(id)+.5)/WHEEL_REWARDS.length;assert.equal(e.questions.round.phase,'wheel');e.questionAction(role,'next',e.questions.token());e.questions.step(4);assert.equal(e.questions.round.phase,'reveal');e.questionAction(role,'next',e.questions.token());}
}
function finishQuestions(e){
 assert.equal(e.startQuestions(),true);assert.equal(e.paused,true);
 e.questionAction('jj','next',e.questions.token());
 for(const role of ['jj','michelle']){
  const q=e.questions.round.questions[e.questions.round.index];
  assert.equal(e.questionAction(role,'answer',e.questions.token(),q.choices.indexOf(q.answer)),true);
  assert.equal(e.questionAction(role,'next',e.questions.token()),true);
 }
 spinRewards(e);
}

test('either child alone earns each reward after only their own question',()=>{
 for(const role of ['jj','michelle'])for(const reward of ['animal','heal','ambush']){
  const {e}=engine(),absent=role==='jj'?'michelle':'jj',absentName=absent==='jj'?'JJ':'Michelle';e.connect(absent,false);e.rewardChoice=reward;
  assert.deepEqual(e.players,['dad',role]);assert.equal(e.startQuestions(),true);
  const ready=e.questions.snapshot();assert.equal(ready.total,1);assert.equal(ready.role,role);
  for(const text of [ready.prompt,ready.speech,ready.feedback,ready.teamNames])assert.ok(!text.includes(absentName),text);
  const token=e.questions.token();assert.equal(e.questionAction(absent,'next',token),false);assert.equal(e.questionAction(role,'next',token),true);
  const q=e.questions.round.questions[0];assert.equal(q.role,role);
  assert.equal(e.questionAction(role,'answer',e.questions.token(),q.choices.findIndex(c=>c!==q.answer)),true);
  assert.equal(e.questionAction(role,'next',e.questions.token()),true);
  assert.equal(e.questionAction(role,'answer',e.questions.token(),q.choices.indexOf(q.answer)),true);
  assert.equal(e.questions.snapshot().total,1);assert.equal(e.questionAction(role,'next',e.questions.token()),true);
  spinRewards(e,{[role]:reward==='animal'?'dragon':reward});
  assert.equal(e.questions.round,null);assert.equal(e.paused,false);assert.equal(e.powers[absent],0);
  if(reward==='animal')assert.equal(e.powers[role],45);
  if(reward==='ambush')assert.equal(e.ambush.remaining,50);
  if(reward==='heal')assert.equal(e.world.dad.hp,48);
 }
});

test('no children means no questions; departures cancel stale turns and clear attacks',()=>{
 const {e}=engine();e.startQuestions();const oldToken=e.questions.token();
 e.powers.michelle=30;e.michelle.attack=.3;e.effects.push({role:'michelle',type:'swarm'});e.animalCombat.melees.michelle={};
 e.connect('michelle',false);assert.equal(e.questions.round,null);assert.equal(e.paused,false);assert.equal(e.powers.michelle,0);assert.equal(e.michelle.attack,0);assert.equal(e.effects.length,0);assert.equal(e.animalCombat.melees.michelle,undefined);
 e.input('michelle',{x:1,y:1,attack:true});assert.equal(e.inputs.michelle.attack,false);
 e.startQuestions();assert.equal(e.questionAction('jj','next',oldToken),false);assert.equal(e.questions.snapshot().total,1);
 e.connect('jj',false);assert.equal(e.startQuestions(),false);assert.equal(e.paused,false);
 e.connect('michelle',true);assert.equal(e.startQuestions(),true);assert.equal(e.questions.snapshot().role,'michelle');
 e.connect('jj',true);assert.equal(e.questions.snapshot().total,1,'joining waits until the next round');
 e.cancelQuestions();e.startQuestions();assert.equal(e.questions.snapshot().total,2);
});

test('canvas draws only connected turtles, names and health bars',()=>{
 for(const child of ['jj','michelle',null]){
  const {e}=engine(),labels=[],sprites=[];for(const role of ['jj','michelle'])e.connect(role,role===child);
  const context=new Proxy({measureText:text=>({width:text.length*6}),fillText:text=>labels.push(text)}, {get:(target,key)=>key in target?target[key]:()=>{}});
  e.canvas={getContext:()=>context};e.emulator={canvas:{width:512,height:448}};e.gm.getVideoDimensions=()=>4/3;e.sprite=(slot,type)=>{sprites.push(type);return {};};e.don={idle:[{}]};e.bosses.draw=()=>{};e.draw();
  assert.ok(labels.includes('DAD'));assert.ok(sprites.includes(8));
  assert.ok(labels.includes('LIVES '+(word(e.ram,0x1aa0)+1)));
  assert.equal(labels.filter(label=>label==='INFINITE LIVES').length,e.children.length);
  assert.equal(labels.includes('JJ'),child==='jj');assert.equal(labels.includes('JJ · LEO'),child==='jj');assert.equal(sprites.includes(2),child==='jj');
  assert.equal(labels.includes('MICHELLE'),child==='michelle');assert.equal(labels.includes('MICHELLE · DON'),child==='michelle');
 }
});
test('JJ’s number answers change slots on new turns and retries, and stay fixed while answering',()=>{
 const {e}=engine(),quiz=e.questions;
 // Force the underlying deck to put every answer on the same button.
 quiz.deck.random=()=>.99;
 let last;
 for(let i=0;i<22;i++){
  assert.ok(e.startQuestions());e.questionAction('jj','next',quiz.token());
  const [q,math]=quiz.round.questions;
  if(q.kind==='number'){
   const choices=quiz.snapshot().choices,slot=choices.indexOf(q.answer),token=quiz.token();
   assert.equal(choices.length,3);assert.equal(new Set(choices).size,3);
   assert.notEqual(slot,last);assert.deepEqual(quiz.snapshot().choices,choices);
   if(i%4===3){last=slot;e.cancelQuestions();continue;}
   e.questionAction('jj','answer',token,(slot+1)%3);
   assert.equal(quiz.snapshot().phase,'retry');
   e.questionAction('jj','next',quiz.token());
   const retry=quiz.snapshot().choices;
   assert.deepEqual([...retry].sort(),[...choices].sort());
   assert.ok(retry.every((v,index)=>v!==choices[index]));
   assert.equal(e.questionAction('jj','answer',token,slot),false);
   last=retry.indexOf(q.answer);
   assert.ok(e.questionAction('jj','answer',quiz.token(),last));
   assert.equal(quiz.snapshot().phase,'feedback');
   e.questionAction('jj','next',quiz.token());
   assert.deepEqual(quiz.snapshot().choices,Array.from({length:10},(_,i)=>String(11+i)));
   assert.equal(math.kind,'math');
  }
  e.cancelQuestions();
 }
 assert.notEqual(last,undefined);
});
test('questions pause native play; retries earn both powers; stale and wrong-role answers fail',()=>{
 const {e}=engine();assert.equal(e.startQuestions(),true);assert.equal(e.startQuestions(),false);e.pause(false);assert.equal(e.paused,true);
 let token=e.questions.token();assert.equal(e.questionAction('michelle','next',token),false);e.questionAction('jj','next',token);assert.equal(e.questionAction('jj','next',token),false);
 const q=e.questions.round.questions[0];token=e.questions.token();
 assert.equal(e.questionAction('michelle','answer',token,q.choices.indexOf(q.answer)),false);
 assert.equal(e.questionAction('jj','answer',token,999),false);
 assert.equal(e.questionAction('jj','answer',token,q.choices.findIndex(c=>c!==q.answer)),true);
 assert.equal(e.questions.round.phase,'retry');assert.equal(e.powers.jj,0);
 e.questionAction('jj','next',e.questions.token());e.questionAction('jj','answer',e.questions.token(),q.choices.indexOf(q.answer));e.questionAction('jj','next',e.questions.token());
 const m=e.questions.round.questions[1];e.questionAction('michelle','answer',e.questions.token(),m.choices.indexOf(m.answer));e.questionAction('michelle','next',e.questions.token());
 spinRewards(e);
 assert.deepEqual(e.powers,{jj:45,michelle:45});assert.equal(e.paused,false);assert.equal(e.questions.round,null);
 assert.equal(e.questionAction('jj','answer',token,0),false);
});
test('powers last 45 active seconds, stop during pause/scenes, and require a fresh round',()=>{
 const {e,r}=engine();finishQuestions(e);e.pause(true);e.step(1);assert.equal(e.powers.jj,45);e.pause(false);
 put(r,0x70,3);e.step(.05);assert.equal(e.powers.jj,45);put(r,0x70,10);
 for(let i=0;i<899;i++)e.step(.05);assert.ok(e.powers.jj>0&&e.powers.jj<.051);
 e.step(.05);e.step(.05);assert.equal(e.powers.jj,0);assert.equal(e.powers.michelle,0);assert.equal(e.action('jj','power'),false);
 finishQuestions(e);assert.equal(e.powers.jj,45);
});
test('cancel and completion preserve an existing manual pause',()=>{
 const {e}=engine();e.pause(true);e.startQuestions();e.cancelQuestions();assert.equal(e.paused,true);assert.equal(e.powers.jj,0);
 finishQuestions(e);assert.equal(e.paused,true);e.pause(false);assert.equal(e.paused,false);
});
test('surfing movement escapes the left edge with or without a transformation, including scroll wrap',()=>{
 for(const level of [2,7])for(const powered of [false,true]){
  const {e,r}=engine();put(r,0x82,level);put(r,0x17a0,65530);e.world=readWorld(r);e.previousWorld=e.world;e.michelle.x=10;e.michelle.y=180;e.powers.michelle=powered?45:0;
  for(let i=0;i<60;i++){put(r,0x17a0,65530+i*8);e.input('michelle',{x:1,y:0});e.step(1/60);}
  assert.ok(e.michelle.x>90,'scenery cannot overpower right input');
  const x=e.michelle.x;for(let i=0;i<30;i++){put(r,0x17a0,500+i*8);e.input('michelle',{x:-1,y:0});e.step(1/60);}
  assert.ok(e.michelle.x<x-40,'left input works too');
  e.powers.michelle=.01;e.step(.02);e.input('michelle',{x:1,y:0});const before=e.michelle.x;e.step(.05);assert.ok(e.michelle.x>before,'returning to turtle keeps steering');
 }
});

test('ordinary scrolling still follows the scene and stage transitions clear old attacks',()=>{
 const {e,r}=engine();e.previousWorld=readWorld(r);e.michelle.x=150;put(r,0x17a0,e.previousWorld.cameraX+12);e.step(.01);assert.equal(e.michelle.x,138);
 Object.assign(e.michelle,{attack:.3,jump:.5,z:-20});e.powers.michelle=25;put(r,0x82,2);e.step(.01);
 assert.equal(e.michelle.attack,0);assert.equal(e.michelle.jump,0);assert.equal(e.michelle.z,0);assert.ok(e.powers.michelle>24);
});

test('manual animal switching is rejected for all roles before, during and after rewards',()=>{
 const {e}=engine();for(const phase of ['before','powered','questions']){
  if(phase==='powered')finishQuestions(e);if(phase==='questions')e.startQuestions();
  const before={...e.animalForms},powers={...e.powers};
  for(const role of ['dad','jj','michelle'])assert.equal(e.action(role,'animal'),false);
  assert.deepEqual(e.animalForms,before);assert.deepEqual(e.powers,powers);
 }
});

test('animal preferences survive saves, invalid names fall back safely, and rewards never reload',async()=>{
 const {e}=engine();e.powers.michelle=30;e.meleeCooldowns.michelle=.4;
 await e.restoreFamily({animalForms:{jj:'dragon',michelle:'gorilla'}});assert.deepEqual(e.animalForms,{jj:'dragon',michelle:'gorilla'});assert.equal(e.powers.michelle,0);assert.equal(e.meleeCooldowns.michelle,0);
 e.startQuestions();assert.equal(e.questions.round.forms,undefined);assert.deepEqual(e.questions.round.rewards,{});e.cancelQuestions();assert.deepEqual(e.animalForms,{jj:'dragon',michelle:'gorilla'});
 await e.restoreFamily({animalForms:{jj:'__proto__',michelle:'bad'}});assert.deepEqual(e.animalForms,{jj:'trex',michelle:'unicorn'});
});

test('reset loads a fresh native game after async restore and clears powers without dropping players',async t=>{
 const {e,r}=engine();e.powers.jj=30;e.startQuestions();put(r,0x82,5);put(r,0x44a,0);e.world=readWorld(r);
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>start.slice().buffer}));
 e.gm.loadState=async state=>{await new Promise(resolve=>setTimeout(resolve,5));r.set(stateBlock(state,'RAM',131072));};
 assert.equal(await e.reset(),true);assert.equal(e.world.level,0);assert.ok(e.world.dad.hp>0);assert.equal(e.michelle.hp,64);
 assert.equal(word(r,0x1aa0),24);
 assert.deepEqual(e.powers,{jj:0,michelle:0});assert.equal(e.questions.round,null);assert.equal(e.resetting,false);
 assert.deepEqual(e.connected,{dad:true,jj:true,michelle:true});assert.equal(e.paused,true);
});
test('failed reset download preserves the current adventure and releases the reset lock',async t=>{
 const {e,r}=engine();put(r,0x82,5);e.powers.jj=20;
 t.mock.method(globalThis,'fetch',async()=>({ok:false}));
 await assert.rejects(e.reset(),/Could not load a fresh game/);
 assert.equal(word(r,0x82),5);assert.equal(e.powers.jj,20);assert.equal(e.resetting,false);assert.equal(e.paused,false);
});

test('Dad moving right pulls both connected children forward without changing their lanes or health',()=>{
 const {e,r}=engine();put(r,0x408,190);put(r,0x478,20);put(r,0x47c,150);e.michelle.x=10;e.michelle.y=180;
 e.input('dad',{x:1,y:0});e.input('jj',{x:-1,y:0});e.input('michelle',{x:-1,y:0});e.step(.05);
 assert.equal(e.world.jj.x,150);assert.equal(word(r,0x478),150);assert.equal(e.michelle.x,138);assert.equal(e.world.jj.y,150);assert.equal(e.michelle.y,180);
 assert.equal(e.michelle.hp,64);put(r,0x478,20);e.michelle.x=10;e.inputs.dad.at=-1000;e.step(.05);assert.equal(word(r,0x478),20);assert.equal(e.michelle.x,10,'stale right input cannot drag anyone');
 e.input('dad',{x:1,y:0});e.pause(true);e.step(.05);assert.equal(word(r,0x478),20);assert.equal(e.michelle.x,10);
});

test('Michelle can hold a lane and steer away while Dad moves right against an on- or off-screen boss',()=>{
 const {e,r}=engine();
 put(r,0x408,200);put(r,0x40c,128);put(r,0x478,20);put(r,0x47c,180);
 enemy(r,{x:233,y:175});put(r,0x8e4,0x144);put(r,0x8e6,3);
 Object.assign(e.michelle,{x:61,y:128});
 e.input('dad',{x:1,y:0});e.step(.05);
 assert.equal(e.michelle.x,61);assert.equal(e.world.jj.x,160,'JJ keeps his travel assist');
 put(r,0x40c,202);put(r,0x8d8,330);e.step(.05);
 assert.ok(!e.world.enemies.some(t=>t.boss));
 assert.equal(e.michelle.y,128,'Dad changing lanes must not move Michelle');
 e.input('michelle',{x:-1,y:0});e.step(.05);
 assert.equal(e.michelle.x,56.75);assert.equal(e.michelle.face,-1);
 put(r,0x91a,0);e.step(.05);
 assert.equal(e.michelle.x,148,'catch-up returns after the boss falls');
});

test('Bad Pretzel lets Michelle move independently through stalking and charging, even with Dad on Autopilot',()=>{
 const {e,r}=engine();
 put(r,0x408,124);put(r,0x40c,182);e.world=readWorld(r);
 Object.assign(e.michelle,{x:34,y:180});
 e.pretzel.start(e.world,['michelle'],e.michelle);
 e.setAutopilot(true);e.autopilot.random=()=>.5;
 for(let i=0;i<8;i++)e.step(.05);
 assert.ok(e.inputs.dad.x>0);assert.equal(e.michelle.x,34);
 e.equipPower('michelle','toaster');e.pretzel.phase='roll';e.pretzel.from=194;e.pretzel.to=62;e.pretzel.time=.82;
 e.input('dad',{x:1,y:0});e.input('michelle',{x:-1,y:0});e.step(.05);
 assert.equal(e.michelle.x,29.75);
 e.pretzel.boss.hp=0;e.step(.05);assert.equal(e.michelle.x,72);
});

test('Michelle reaches the full upper street independently of Dad and keeps normal up/down movement',()=>{
 const {e,r}=engine();put(r,0x40c,212);e.michelle.y=200;
 for(let i=0;i<60;i++){e.input('michelle',{x:0,y:-1});e.step(.05);}
 assert.equal(e.michelle.y,144);assert.equal(word(r,0x40c),212);
 for(let i=0;i<60;i++){e.input('michelle',{x:0,y:1});e.step(.05);}
 assert.equal(e.michelle.y,212);
});

test('ambush punches use native damage and protect jumping, powered, invulnerable and disconnected players',()=>{
 const {e,r}=engine();put(r,0x408,110);put(r,0x40c,180);put(r,0x46e,0);e.world=readWorld(r);e.ambush.start(e.world);
 Object.assign(e.ambush.units[0],{x:125,y:180,delay:0});e.step(.01);assert.equal(word(r,0x44a),48,'native loop applies damage later');assert.equal(word(r,0x44e),1);assert.equal(word(r,0x456),4);
 put(r,0x44e,0);put(r,0x46e,20);assert.equal(queuePlayerHit(r,0x400,{x:125}),false);put(r,0x46e,0);put(r,0x410,-30);assert.equal(queuePlayerHit(r,0x400,{x:125}),false);
 const hp=e.michelle.hp;e.connect('michelle',false);Object.assign(e.ambush.units[1],{x:e.michelle.x+5,y:e.michelle.y,delay:0});e.step(.05);assert.equal(e.michelle.hp,hp);
});

test('ambushes clear across stages and restores; healing waits for native respawn',async()=>{
 const {e,r}=engine();e.ambush.start(e.world);put(r,0x82,1);e.step(.01);assert.equal(e.ambush.remaining,0);
 e.ambush.start(e.world);await e.restoreFamily();assert.equal(e.ambush.remaining,0);
 put(r,0x4ba,0);e.world=readWorld(r);e.healTeam();assert.equal(word(r,0x4ba),0);assert.equal(e.pendingHeal.jj,true);
 put(r,0x4ba,20);e.step(.01);assert.equal(word(r,0x4ba),80);assert.equal(e.pendingHeal.jj,undefined);
});


test('Rat King hits go to the linked boat receiver, preserving native boss HP and recovery',()=>{
 const {r}=engine(),parent=0x8d0,hull=parent+0x3f0;r.fill(0,hull,hull+0x70);put(r,0x19f8,0);
 for(const [address,value]of [[parent,0x1234],[parent+0x14,0x14a],[parent+0x16,4],[parent+0x4a,128],[parent+0x40,hull],[parent+8,230],[parent+12,170],[parent+16,-48],[hull+0x14,0x14c],[hull+0x40,parent],[hull+8,198],[hull+12,170],[hull+16,16]])put(r,address,value);
 const boss=readWorld(r).enemies.find(e=>e.type===0x14a);assert.equal(boss.hitSlot,hull);assert.equal(boss.z,16);
 assert.equal(queueCompanionHit(r,boss,{x:198,y:170,z:0},999),true);assert.equal(word(r,hull+0x46),1);assert.equal(word(r,hull+0x56),16);assert.equal(word(r,parent+0x46),0);assert.equal(word(r,parent+0x4a),128);
 assert.equal(queueCompanionHit(r,boss,boss),false);put(r,hull+0x46,0);put(r,parent+0x5a,10);assert.equal(queueCompanionHit(r,boss,boss),false);put(r,parent+0x5a,0);
 put(r,parent+0x16,3);assert.equal(queueCompanionHit(r,boss,boss),false);put(r,parent+0x16,7);put(r,parent,0);assert.ok(readWorld(r).enemies.some(e=>e.boss),'boat stays targetable while the rider sprite hides');
 assert.equal(queueCompanionHit(r,boss,boss),true);put(r,hull+0x46,0);put(r,hull+0x40,0);assert.equal(queueCompanionHit(r,boss,boss),false,'stale links cannot redirect damage');
});
test('50 attackers stream from the right over 30 active seconds even under continuous screen clears',()=>{
 const {e}=engine();e.ambush.start(e.world);const appeared=new Set();
 for(let frame=0;frame<620;frame++){
  e.step(.05);
  for(const t of e.ambush.units)if(t.delay===0){if(!appeared.has(t.id))assert.ok(t.x>=256,'new arrivals start beyond the right edge');appeared.add(t.id);}
  for(const t of e.ambush.targets)if(t.x<=256)e.hitEnemy(t,{...t,face:1},999);
  if(frame===199)assert.ok(appeared.size>=16&&appeared.size<=17);
  if(frame===399)assert.ok(appeared.size>=32&&appeared.size<=33);
  if(frame<590)assert.ok(e.ambush.remaining>0,'future arrivals cannot be cleared early');
 }
 assert.equal(appeared.size,50);
});
