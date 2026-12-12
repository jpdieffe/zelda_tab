import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BossBattles} from '../dist/turtles/boss-battles.js';
import {BOSSES,LEVELS} from '../dist/turtles/boss-info.js';
import {word,put,stateBlock,readWorld,queueCompanionHit,romOffset} from '../dist/turtles/native-memory.js';
const start=new Uint8Array(readFileSync(new URL('../dist/turtles/assets/family-start.bin',import.meta.url)));
const rom=new Uint8Array(readFileSync(new URL('../dist/turtles/turtles-in-time.sfc',import.meta.url)));
function fixture(type=0x144){const r=stateBlock(start,'RAM',131072).slice();r.fill(0,0x8d0,0x1100);for(const [a,v]of [[0x32,6],[0x70,10],[0x6a,0],[0x1870,0],[0x82,0],[0x8d0,0x1234],[0x8e4,type],[0x8e6,3],[0x8d8,180],[0x8dc,170],[0x91a,128]])put(r,a,v);return r;}
test('boss IDs resolve to the original ROM routines, excluding collision helpers',()=>{
 const routines={0xfe:0x863d,0x144:0x8551,0x146:0x85c1,0x148:0x8585,0x14a:0x859d,0x14e:0x8569,0x150:0x8601,0x152:0x8611,0x56:0x8589,0x1a0:0x8589,0x1a2:0x85f5,0x1a8:0x85e1,0x1ac:0x85e9,0x1ae:0x8625};
 for(const type of Object.keys(BOSSES).map(Number))assert.equal(word(rom,romOffset(0x01a549)+type-2)+1,routines[type]);
 assert.equal(BOSSES[0x14c],undefined);assert.equal(BOSSES[0x154],undefined);assert.equal(LEVELS.length,10);
});
test('Neon Night-Riders hoverboard combat stays playable while menus and paused scenes stay blocked',()=>{
 const r=fixture();for(const event of [22,23,24]){put(r,0x82,7);put(r,0x70,event);assert.equal(readWorld(r).active,true);put(r,0x6a,1);assert.equal(readWorld(r).active,false);put(r,0x6a,0);}
 put(r,0x82,0);put(r,0x70,22);assert.equal(readWorld(r).active,false);
});
test('every boss gets the reduced health boost once, survives a whole-health animal hit, and saves without multiplying again',()=>{
 for(const type of Object.keys(BOSSES).map(Number)){
  const r=fixture(type),b=new BossBattles();b.sync(r);assert.equal(word(r,0x91a),1067,BOSSES[type]);
  b.sync(r);assert.equal(word(r,0x91a),1067);
  const target=readWorld(r).enemies[0];assert.equal(target.boss,true);
  if(type!==0x14a){assert.equal(queueCompanionHit(r,target,target,target.hp),true);assert.equal(word(r,0x926),16);}
  put(r,0x91a,767);b.sync(r);const restored=new BossBattles();restored.restore(b.save(),readWorld(r),r);restored.sync(r);assert.equal(word(r,0x91a),767);assert.equal(restored.records.get(0x8d0).max,1067);
 }
});
test('boss initialization, ordinary enemies, slot reuse, and level changes do not get health multiplied accidentally',()=>{
 const r=fixture(),b=new BossBattles();put(r,0x8e6,0);b.sync(r);assert.equal(word(r,0x91a),128);put(r,0x8e6,1);b.sync(r);assert.equal(word(r,0x91a),1067);
 put(r,0x8e4,352);put(r,0x91a,16);b.sync(r);assert.equal(word(r,0x91a),16);assert.equal(b.records.size,0);
 put(r,0x8e4,0x146);put(r,0x91a,96);b.sync(r);assert.equal(word(r,0x91a),800);put(r,0x82,1);put(r,0x8e4,0);b.sync(r);assert.equal(b.records.size,0);assert.equal(b.rush.units.length,0);
});

test('Baxter starts at 800 HP and old saves retain their damage percentage after a single migration',()=>{
 const fresh=fixture(),boss=new BossBattles();put(fresh,0x91a,96);boss.sync(fresh);assert.equal(word(fresh,0x91a),800);assert.equal(boss.records.get(0x8d0).max,800);
 for(const [oldHP,newHP]of [[4800,800],[3600,600],[2400,400],[1200,200],[1,1],[0,0],[65535,65535]]){
  const r=fixture(),b=new BossBattles();put(r,0x91a,oldHP);
  const saved={level:0,records:[{slot:0x8d0,type:0x144,max:4800,hp:4800,half:true,clock:12}]};
  b.restore(saved,readWorld(r),r);b.sync(r);assert.equal(word(r,0x91a),newHP);assert.equal(b.records.get(0x8d0).max,800);assert.equal(b.records.get(0x8d0).clock,12);assert.equal(b.records.get(0x8d0).half,true);assert.equal(saved.records[0].max,4800);
  for(let i=0;i<3;i++){const next=b.save();assert.equal(next.healthVersion,2);b.restore(next,readWorld(r),r);b.sync(r);assert.equal(word(r,0x91a),newHP);assert.equal(b.records.get(0x8d0).max,800);}
 }
});
test('half health starts one 60-second stream on both sides; later arrivals survive screen attacks and save/load',()=>{
 const r=fixture(),b=new BossBattles();b.sync(r);const w=readWorld(r);let notices=0;const step=dt=>b.step(dt,w,r,[],()=>false,()=>notices++);
 put(r,0x91a,533);b.sync(r);step(.01);assert.equal(notices,1);assert.equal(b.rush.units.length,150);assert.equal(b.rushLeft,60);assert.equal(b.rush.units.at(-1).delay,60);assert.equal(new Set(b.rush.units.map(u=>u.side)).size,2);
 for(let i=0;i<1199;i++){step(.05);b.rush.step(.05,w,[],()=>{});for(const e of b.rush.targets)b.rush.hit(e,e,100);}
 assert.ok(b.rush.units.some(u=>u.delay>0));assert.ok(b.rush.remaining>0);assert.equal(b.rush.units.length,150);
 const restored=new BossBattles();restored.restore(b.save(),w,r);restored.sync(r);assert.equal(restored.records.get(0x8d0).half,true);assert.equal(restored.rush.units.length,150);assert.ok(restored.rushLeft>0);
 for(let i=0;i<3;i++){step(.05);b.rush.step(.05,w,[],()=>{});}assert.equal(b.rushLeft,0);assert.ok(b.rush.units.every(u=>u.delay===0));
});
test('giant move repeats every 30 active seconds, freezes position, explodes, launches damaging missiles, and respects jumps',()=>{
 const r=fixture(),b=new BossBattles();b.sync(r);const w=readWorld(r),record=b.records.get(0x8d0);let damage=0;
 const step=(dt,players=[])=>b.step(dt,w,r,players,()=>{damage++;return true;},()=>{});
 for(let i=0;i<599;i++)step(.05);assert.equal(record.special,null);step(.06);assert.ok(record.special);const x=record.special.x;put(r,0x8d8,250);step(.05);assert.equal(word(r,0x8d8),x);
 for(let i=0;i<60;i++)step(.05);assert.ok(b.blasts.length);assert.ok(b.missiles.length>=12);const m=b.missiles[0];step(.001,[{role:'jj',x:m.x,y:m.y,z:-30}]);assert.equal(damage,0);step(.001,[{role:'jj',x:m.x,y:m.y,z:0}]);assert.equal(damage,1);
 step(1,[{role:'jj',x:0,y:0,z:0}]);for(let i=0;i<500;i++)step(.05);assert.equal(record.special,null);while(record.clock<29.96)step(.01);step(.05);assert.ok(record.special);
 const time=record.clock;b.step(1,{...w,active:false},r,[],()=>false,()=>{});assert.equal(record.clock,time);
});
