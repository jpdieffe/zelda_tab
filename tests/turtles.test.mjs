import test from 'node:test';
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

function finishQuestions(e){
 assert.equal(e.startQuestions(),true);assert.equal(e.paused,true);
 e.questionAction('jj','next',e.questions.token());
 for(const role of ['jj','michelle']){
  const q=e.questions.round.questions[e.questions.round.index];
  assert.equal(e.questionAction(role,'answer',e.questions.token(),q.choices.indexOf(q.answer)),true);
  assert.equal(e.questionAction(role,'next',e.questions.token()),true);
 }
}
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
test('giant contact queues lethal native damage, without writing enemy HP or hitting distant lanes',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=engine();finishQuestions(e);enemy(r,{x:140,y:180});
  if(role==='jj'){put(r,0x478,110);put(r,0x47c,180);e.michelle.x=20;}else{e.michelle.x=110;e.michelle.y=180;put(r,0x478,20);}
  e.step(.05);assert.equal(word(r,0x91a),16);assert.equal(word(r,0x926),16);assert.equal(word(r,0x916),1);
 }
 const {e,r}=engine();finishQuestions(e);enemy(r,{x:140,y:130});e.michelle.x=140;e.michelle.y=190;put(r,0x478,140);put(r,0x47c,190);e.step(.05);assert.equal(word(r,0x916),0);
});
test('lock-on fire and laser hit distant enemies, respect cooldown and cannot run paused or expired',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=engine();finishQuestions(e);e.animalForms={jj:'trex',michelle:'unicorn'};const target=enemy(r,{x:220,y:180,z:-40});e.world=readWorld(r);e.michelle.x=20;put(r,0x478,20);
  assert.equal(e.action(role,'power'),true);assert.equal(word(r,target.slot+0x56),role==='jj'?12:16);assert.equal(word(r,target.slot+0x4a),16);assert.equal(e.effects.at(-1).type,role==='jj'?'fire':'laser');assert.equal(e.action(role,'power'),false);
  e.pause(true);e.powerCooldowns[role]=0;assert.equal(e.action(role,'power'),false);e.pause(false);e.powers[role]=0;assert.equal(e.action(role,'power'),false);
 }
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

test('both children can choose every animal; changing animals cannot extend rewards or bypass cooldowns',()=>{
 const {e}=engine();for(const role of ['jj','michelle']){
  const seen=new Set();e.powers[role]=12;e.powerCooldowns[role]=.5;
  for(let i=0;i<Object.keys(ANIMALS).length;i++){seen.add(e.animalForms[role]);assert.equal(e.action(role,'animal'),true);}
  assert.equal(seen.size,6);assert.equal(e.powers[role],12);assert.equal(e.powerCooldowns[role],.5);
 }
 assert.equal(e.action('dad','animal'),false);e.startQuestions();const before={...e.animalForms};assert.equal(e.action('jj','animal'),false);assert.deepEqual(e.animalForms,before);
 for(const role of ['jj','michelle']){assert.ok(e.questions.snapshot().prompt.includes(ANIMALS[e.questions.round.forms[role]].name));assert.notEqual(e.questions.round.forms[role],before[role]);}
});

test('animal close attacks and specials have independent effects, ranges and cooldowns',()=>{
 for(const id of Object.keys(ANIMALS)){
  const {e,r}=engine();e.animalForms.michelle=id;e.powers.michelle=45;e.michelle.x=30;e.michelle.y=180;
  const target=enemy(r,{x:200,y:180});e.world=readWorld(r);
  assert.equal(e.action('michelle','attack'),true);assert.equal(e.effects.at(-1).type,ANIMALS[id].altEffect||'melee');assert.equal(word(r,target.slot+0x46),0,'close swings and the opening cinematic do not hit distant enemies');
  assert.equal(e.action('michelle','attack'),false);assert.equal(e.action('michelle','power'),true);assert.equal(e.effects.at(-1).type,ANIMALS[id].effect);
  assert.equal(word(r,target.slot+0x56),id==='gorilla'?0:ANIMALS[id].damage);
  assert.equal(e.action('michelle','power'),false);
 }
});

test('fire and laser extend past a close target in either direction and pierce its lane',()=>{
 for(const id of ['trex','unicorn','dragon'])for(const face of [-1,1]){
  const {e,r}=engine();e.animalForms.michelle=id;e.powers.michelle=45;Object.assign(e.michelle,{x:128,y:180,face});
  enemy(r,{x:128+face*20});
  for(const [i,y]of [180,210].entries()){const slot=0x940+i*0x70;put(r,slot,0x1234);put(r,slot+0x14,352);put(r,slot+8,128+face*100);put(r,slot+12,y);put(r,slot+0x4a,32);}
  e.world=readWorld(r);e.action('michelle','power');const f=e.effects.at(-1);
  assert.ok(face===1?f.to.x>=288:f.to.x<=-32);assert.ok((f.to.x-f.from.x)*face>=150,'beam never folds backward toward a close enemy');
  assert.equal(word(r,0x916),1);assert.equal(word(r,0x986),1,'pierces enemy behind the first');assert.equal(word(r,0x9f6),0,'other lane is safe');
 }
 assert.deepEqual(beamEnd({x:100,y:80},null,1),{x:288,y:80});
 for(const face of [-1,1]){const from={x:face===1?294:-38,y:100};assert.ok((beamEnd(from,null,face).x-from.x)*face>=150,'even an offscreen muzzle keeps firing forward');}
});

test('crunch kills across all lanes at jaw closure; rainbow sweeps left to right and heals the entire team',()=>{
 for(const id of ['trex','unicorn'])for(const role of ['jj','michelle']){
  const {e,r}=engine();e.animalForms[role]=id;e.powers[role]=45;
  put(r,0x44a,8);put(r,0x4ba,12);e.michelle.hp=4;enemy(r,{x:35,y:145,z:-40});
  const slot=0x940;put(r,slot,0x1234);put(r,slot+0x14,358);put(r,slot+8,225);put(r,slot+12,205);put(r,slot+0x4a,100);e.world=readWorld(r);
  assert.equal(e.action(role,'attack'),true);const f=e.effects.at(-1),cooldown=id==='trex'?4:5;
  assert.equal(e.meleeCooldowns[role],cooldown);assert.equal(e.snapshot().meleeCooldowns[role],cooldown);
  assert.equal(e.action(role,'attack'),false);e.stepScreenPowers();assert.equal(word(r,0x916),0);
  if(id==='unicorn')assert.deepEqual([word(r,0x44a),word(r,0x4ba),e.michelle.hp],[48,80,64]);
  else assert.deepEqual([word(r,0x44a),word(r,0x4ba),e.michelle.hp],[8,12,4]);
  f.left=f.duration-.4;e.stepScreenPowers();assert.equal(word(r,0x926),16,'lethal damage includes airborne enemies');
  assert.equal(word(r,slot+0x46),id==='trex'?1:0,'rainbow has not reached the far right yet');
  f.left=.25;e.stepScreenPowers();assert.equal(word(r,slot+0x56),100,'full screen hit is lethal even against high HP');
  assert.equal(word(r,slot+0x4a),100,'native death routine still owns HP and stage progression');
  e.stepPowers(cooldown-.01);assert.equal(e.action(role,'attack'),false);assert.equal(e.attackAnimations[role],0);
  e.stepPowers(.02);assert.equal(e.action(role,'attack'),true);
 }
});

test('screen powers retry recovering enemies, finish after transformation expiry and stop across stages or restores',async()=>{
 const {e,r}=engine();e.powers.michelle=.1;e.animalForms.michelle='trex';const target=enemy(r,{x:220,y:145});put(r,target.slot+0x5a,10);e.world=readWorld(r);
 e.action('michelle','attack');const f=e.effects.at(-1);f.left=.7;e.stepScreenPowers();assert.equal(word(r,target.slot+0x46),0);
 e.stepPowers(.2);assert.ok(e.effects.includes(f),'activated power can finish');put(r,target.slot+0x5a,0);e.stepScreenPowers();assert.equal(word(r,target.slot+0x46),1);
 put(r,target.slot+0x46,0);e.pause(true);e.step(.05);assert.equal(f.left,.7);assert.equal(e.action('michelle','attack'),false);e.pause(false);
 put(r,0x82,1);e.step(.05);assert.ok(!e.effects.includes(f));assert.equal(word(r,target.slot+0x46),0);
 e.powers.michelle=40;e.meleeCooldowns.michelle=0;e.action('michelle','attack');await e.restoreFamily();assert.equal(e.effects.length,0);assert.equal(e.meleeCooldowns.michelle,0);
});

test('screen powers kill active ambush soldiers but do not erase soldiers waiting offscreen',()=>{
 const {e}=engine();e.ambush.start(e.world);e.powers.michelle=45;e.animalForms.michelle='unicorn';
 for(const [i,t]of e.ambush.units.entries())Object.assign(t,{x:30+i*4,y:180,delay:i<40?0:999});
 e.action('michelle','attack');e.effects.at(-1).left=.1;e.stepScreenPowers();assert.equal(e.ambush.remaining,10);
});

test('chain lightning hits at most three enemies; shockwave stays local',()=>{
 for(const id of ['tiger','gorilla']){
  const {e,r}=engine();e.animalForms.michelle=id;e.powers.michelle=45;e.michelle.x=30;e.michelle.y=180;
  for(let i=0;i<4;i++){const slot=0x8d0+i*0x70;put(r,slot,0x1234);put(r,slot+0x14,352);put(r,slot+8,50+i*60);put(r,slot+12,180);put(r,slot+0x4a,40);}
  e.world=readWorld(r);e.action('michelle','power');assert.deepEqual(e.world.enemies.map(t=>word(r,t.slot+0x46)),id==='tiger'?[1,1,1,0]:[1,1,0,0]);
 }
});

test('animal preferences survive saves, invalid names fall back safely, and rewards never reload',async()=>{
 const {e}=engine();e.powers.michelle=30;e.meleeCooldowns.michelle=.4;
 await e.restoreFamily({animalForms:{jj:'dragon',michelle:'gorilla'}});assert.deepEqual(e.animalForms,{jj:'dragon',michelle:'gorilla'});assert.equal(e.powers.michelle,0);assert.equal(e.meleeCooldowns.michelle,0);
 e.startQuestions();assert.notEqual(e.questions.round.forms.jj,'dragon');assert.notEqual(e.questions.round.forms.michelle,'gorilla');e.cancelQuestions();assert.deepEqual(e.animalForms,{jj:'dragon',michelle:'gorilla'});
 await e.restoreFamily({animalForms:{jj:'__proto__',michelle:'bad'}});assert.deepEqual(e.animalForms,{jj:'trex',michelle:'unicorn'});
});

test('reset loads a fresh native game after async restore and clears powers without dropping players',async t=>{
 const {e,r}=engine();e.powers.jj=30;e.startQuestions();put(r,0x82,5);put(r,0x44a,0);e.world=readWorld(r);
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>start.slice().buffer}));
 e.gm.loadState=async state=>{await new Promise(resolve=>setTimeout(resolve,5));r.set(stateBlock(state,'RAM',131072));};
 assert.equal(await e.reset(),true);assert.equal(e.world.level,0);assert.ok(e.world.dad.hp>0);assert.equal(e.michelle.hp,64);
 assert.equal(word(r,0x1aa0)+1,25);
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

test('Michelle reaches the full upper street independently of Dad and keeps normal up/down movement',()=>{
 const {e,r}=engine();put(r,0x40c,212);e.michelle.y=200;
 for(let i=0;i<60;i++){e.input('michelle',{x:0,y:-1});e.step(.05);}
 assert.equal(e.michelle.y,144);assert.equal(word(r,0x40c),212);
 for(let i=0;i<60;i++){e.input('michelle',{x:0,y:1});e.step(.05);}
 assert.equal(e.michelle.y,212);
});

test('full-team health is earned once after both answers and never changes lives',()=>{
 const {e,r}=engine();put(r,0x44a,8);put(r,0x4ba,12);put(r,0x1aa0,19);e.michelle.hp=4;e.world=readWorld(r);
 assert.equal(e.action('jj','reward'),false);assert.equal(e.action('dad','reward'),true);assert.equal(e.rewardChoice,'heal');
 e.startQuestions();assert.match(e.questions.snapshot().prompt,/health/);e.questionAction('dad','next',e.questions.token());
 const q=e.questions.round.questions[0];e.questionAction('dad','answer',e.questions.token(),q.choices.indexOf(q.answer));e.questionAction('dad','next',e.questions.token());
 assert.equal(word(r,0x44a),8);assert.equal(e.michelle.hp,4);
 const m=e.questions.round.questions[1];e.questionAction('dad','answer',e.questions.token(),m.choices.indexOf(m.answer));const token=e.questions.token();e.questionAction('dad','next',token);
 assert.deepEqual([word(r,0x44a),word(r,0x4ba),e.michelle.hp],[48,80,64]);assert.equal(word(r,0x1aa0),19);assert.equal(e.questionAction('dad','next',token),false);assert.deepEqual(e.powers,{jj:0,michelle:0});
});

test('ambush reward creates exactly 50 attackers without taking native enemy slots; retries and cancel grant nothing',()=>{
 const {e,r}=engine();e.rewardChoice='ambush';e.startQuestions();assert.match(e.questions.snapshot().prompt,/50 Foot Soldiers/);e.cancelQuestions();assert.equal(e.ambush.remaining,0);
 const native=r.slice(0x8d0,0xcc0);finishQuestions(e);assert.equal(e.ambush.remaining,50);assert.equal(new Set(e.ambush.units.map(v=>v.id)).size,50);assert.deepEqual(r.slice(0x8d0,0xcc0),native);
 assert.equal(e.startQuestions(),false,'cannot stack an unfinished ambush');
 e.pause(true);const units=JSON.stringify(e.ambush.units);e.step(.05);assert.equal(JSON.stringify(e.ambush.units),units);e.pause(false);
 for(let i=0;i<100;i++)e.step(.05);assert.ok(e.ambush.targets.length>20,'the whole swarm enters');
 for(const t of e.ambush.targets)e.hitEnemy(t,{...t,face:1},99);
 for(let i=0;i<200&&e.ambush.remaining;i++){e.step(.05);for(const t of e.ambush.targets)e.hitEnemy(t,{...t,face:1},99);}
 e.step(.05);assert.equal(e.ambush.remaining,0);assert.match(e.notice,/50 Foot Soldiers defeated/);
});

test('ordinary weapons, animal melee, fire, lasers and stomps can defeat ambush soldiers',()=>{
 for(const role of ['dad','jj','michelle']){
  const {e,r}=engine();e.ambush.start(e.world);const t=e.ambush.units[0];Object.assign(t,{x:130,y:180,delay:0});
  if(role==='michelle'){Object.assign(e.michelle,{x:110,y:180,attack:.17,hit:false,dx:0,dy:0});}
  else{const slot=role==='dad'?0x400:0x470,weapon=role==='dad'?0x5c0:0x6a0;put(r,slot+8,110);put(r,slot+12,180);put(r,slot+4,0);put(r,weapon+8,140);put(r,weapon+12,180);put(r,weapon+16,-16);put(r,weapon+0x18,24);put(r,weapon+0x44,1);put(r,weapon+0x48,5<<8);}
  e.step(.02);assert.ok(t.hp<12,role+' regular attack damages soldiers');
 }
 for(const id of Object.keys(ANIMALS)){
  const {e}=engine();e.ambush.start(e.world);const t=e.ambush.units[0];Object.assign(t,{x:130,y:180,delay:0});Object.assign(e.michelle,{x:110,y:180});e.animalForms.michelle=id;e.powers.michelle=45;
  assert.equal(e.action('michelle','attack'),true);if(ANIMALS[id].altEffect){const f=e.effects.at(-1);f.left=.1;e.stepScreenPowers();}assert.ok(t.hp<12);
  t.hp=12;t.hit=0;t.x=200;assert.equal(e.action('michelle','power'),true);assert.ok(t.hp<12,id+' special damages the storm');
  t.hp=12;t.hit=0;t.x=120;e.step(.05);assert.equal(t.hp,0,id+' stomp defeats a soldier');
 }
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


test('both children receive all six animals before repeating, without consecutive repeat rewards',()=>{
 for(const random of [()=>0,()=>.999999,Math.random]){
  const {e}=engine();e.animalRewards=new AnimalRewards(random);
  for(let cycle=0;cycle<3;cycle++){
   const seen={jj:new Set(),michelle:new Set()};
   for(let i=0;i<6;i++){
    const previous={...e.animalForms};finishQuestions(e);
    for(const role of ['jj','michelle']){assert.notEqual(e.animalForms[role],previous[role]);seen[role].add(e.animalForms[role]);assert.equal(e.powers[role],45);}
   }
   for(const values of Object.values(seen))assert.deepEqual([...values].sort(),Object.keys(ANIMALS).sort());
  }
 }
});
test('previewed animal rewards stay fixed through retries and apply only on completion',()=>{
 const {e}=engine(),previous={...e.animalForms};e.powers.jj=12;
 e.startQuestions();const planned={...e.questions.round.forms};
 assert.deepEqual(e.animalForms,previous);assert.equal(e.startQuestions(),false);assert.deepEqual(e.questions.round.forms,planned);
 e.questionAction('jj','next',e.questions.token());
 const q=e.questions.round.questions[0];e.questionAction('jj','answer',e.questions.token(),q.choices.findIndex(c=>c!==q.answer));
 e.questionAction('jj','next',e.questions.token());assert.deepEqual(e.questions.round.forms,planned);
 for(const role of ['jj','michelle']){const q=e.questions.round.questions[e.questions.round.index];e.questionAction(role,'answer',e.questions.token(),q.choices.indexOf(q.answer));e.questionAction(role,'next',e.questions.token());}
 assert.deepEqual(e.animalForms,planned);
 const awarded={...e.animalForms};e.startQuestions();e.cancelQuestions();assert.deepEqual(e.animalForms,awarded);
});
