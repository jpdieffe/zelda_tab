import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeEngine} from '../dist/turtles/native-engine.js';
import {NativeBossDriver} from '../dist/turtles/native-boss-driver.js';
import {put,readWorld,stateBlock} from '../dist/turtles/native-memory.js';

const start=new Uint8Array(readFileSync(new URL('../dist/turtles/assets/family-start.bin',import.meta.url)));
function setup(){
 const e=new NativeEngine(null,null),r=stateBlock(start,'RAM',131072).slice();
 r.fill(0,0x8d0,0xcc0);
 put(r,0x408,100);put(r,0x40c,180);put(r,0x46e,0);
 e.gm={Module:{HEAPU8:r},simulateInput(){},toggleMainLoop(){},getState:()=>start.slice()};
 e.ramPointer=0;e.ready=true;e.captureEnemies=()=>{};e.world=readWorld(r);
 e.bosses.sync(r);e.setAutopilot(true);e.autopilot.random=()=>.5;
 return e;
}
function enemy(e,x,y,type=352,slot=0x8d0){
 for(const [offset,value]of [[0,123],[8,x],[12,y],[0x14,type],[0x4a,16]])put(e.ram,slot+offset,value);
}
function advance(e,seconds){
 for(let i=0;i<Math.round(seconds*100);i++)e.step(.01);
}

test('Dad has a local, session-only toggle and can take control without releasing the other pad',()=>{
 assert.equal(new NativeEngine(null,null).autopilot,null);
 const e=setup();e.connect('jj',true);e.input('jj',{x:-1,y:0});
 advance(e,.2);assert.ok(e.keys[0].has(7));assert.ok(e.keys[1].has(6));
 e.input('dad',{x:0,y:0});advance(e,.05);assert.ok(e.keys[0].has(7));
 e.input('dad',{x:-1,y:0});advance(e,.02);
 assert.deepEqual([...e.keys[0]],[6]);
 e.input('dad',{x:0,y:0});advance(e,1);assert.equal(e.keys[0].size,0);
 advance(e,.8);assert.ok(e.keys[0].has(7));
 assert.equal('autopilot' in e.snapshot(),false);
 assert.equal('autopilot' in e.save().family,false);
 e.setAutopilot(false);
 assert.equal(e.keys[0].size,0);assert.ok(e.keys[1].has(6));
 advance(e,.5);assert.equal(e.keys[0].size,0);
});

test('turns and closes lanes before striking, then respects attack recovery and a manual jump',()=>{
 const e=setup();enemy(e,70,150);
 advance(e,.2);assert.deepEqual([...e.keys[0]],[6,4]);
 put(e.ram,0x404,0x2020);put(e.ram,0x40c,150);
 advance(e,.12);assert.ok(e.keys[0].has(1));assert.ok(e.cooldowns.dad>0);
 advance(e,.24);assert.equal(e.keys[0].has(1),false);
 advance(e,.17);assert.equal(e.keys[0].has(1),false);
 advance(e,.1);assert.ok(e.keys[0].has(1));
 e.action('dad','jump');advance(e,.01);
 assert.deepEqual([...e.keys[0]],[0]);
 advance(e,.9);assert.equal(e.keys[0].size,0);
});

test('ignores scenery and offscreen actors, holds station on riding levels, escapes a blocked lane',()=>{
 const e=setup();enemy(e,80,180,0x18);enemy(e,-10,182,352,0x940);
 advance(e,.2);assert.deepEqual([...e.keys[0]],[7]);
 advance(e,.95);assert.ok(e.keys[0].has(4)||e.keys[0].has(5));
 for(const level of [2,7]){
  e.release();put(e.ram,0x82,level);advance(e,.2);
  assert.equal(e.keys[0].size,0);
 }
});

test('breaks grabs with fresh inputs and lets throws finish',()=>{
 const e=setup();put(e.ram,0x416,3);
 advance(e,.2);assert.deepEqual([...e.keys[0]],[7]);
 advance(e,.13);assert.deepEqual([...e.keys[0]],[6]);
 put(e.ram,0x416,39);advance(e,.15);assert.equal(e.keys[0].size,0);
});

test('strikes the near edge of the Rat King boat and jumps to reach flying bosses',()=>{
 const e=setup();put(e.ram,0x82,2);
 enemy(e,188,180,0x14a);enemy(e,130,204,0x66,0x940);
 advance(e,.2);assert.ok(e.keys[0].has(1));
 e.setAutopilot(false);assert.equal(e.attackPulse.dad,0);assert.equal(e.keys[0].size,0);
 const sky=setup();enemy(sky,130,180,0x144);put(sky.ram,0x8e0,-85);
 advance(sky,.2);assert.ok(sky.keys[0].has(0));
 put(sky.ram,0x410,-80);advance(sky,.14);assert.ok(sky.keys[0].has(1));
});

test('an ambush in reach of a teammate gets priority over a slightly closer opponent',()=>{
 const e=setup();e.connect('michelle',true);
 Object.assign(e.michelle,{x:48,y:180});enemy(e,144,180);
 e.ambush.start(e.world,{count:2});
 Object.assign(e.ambush.units[0],{queued:false,x:48,y:180});
 advance(e,.2);assert.ok(e.keys[0].has(6));
 assert.equal(e.autopilot.target.key,e.ambush.units[0]);
});

test('answers boss warnings, incoming shots and the pretzel charge with normal defenses',()=>{
 const e=setup();
 e.bosses.blasts.push({x:128,y:156,age:0});
 advance(e,.2);assert.ok(e.isShielded('dad'));assert.equal(e.keys[0].size,0);
 advance(e,3.1);assert.ok(!e.isShielded('dad'));assert.ok(e.shieldCooldowns.dad>0);
 put(e.ram,0x46e,0); // The emulator normally counts down the shell's last protected frames.
 e.bosses.missiles.push({x:144,y:180,vx:-100,vy:0,life:1});
 advance(e,.24);assert.ok(e.jumpPulse.dad>0||e.autopilot.jumpWait>0);
 e.bosses.missiles=[];e.release();
 e.pretzel.start(e.world,['jj']);e.pretzel.phase='warning';e.pretzel.time=.9;
 advance(e,.2);assert.ok(e.keys[0].has(4)||e.keys[0].has(5));
 put(e.ram,0x40c,200);advance(e,.2);assert.equal(e.keys[0].size,0);
});

test('a selected boss aims ranged shots and uses the charged storm against groups',()=>{
 const e=setup(),driver=e.inventory.driver=new NativeBossDriver({type:'pretzel'});
 Object.assign(driver,{face:1,level:e.world.level,stormWait:0});
 enemy(e,10,180);enemy(e,14,171,352,0x940);enemy(e,18,179,352,0x9b0);
 advance(e,.2);assert.equal(driver.shots.length,1);assert.equal(driver.shots[0].face,-1);
 assert.ok(driver.stormWait>0);assert.equal(e.shields.dad,0);
});

test('questions, pause, death and inactive scenes clear gestures and never send Start',()=>{
 const e=setup();e.connect('jj',true);
 e.gm.simulateInput=(_,key)=>assert.notEqual(key,3);
 advance(e,.2);assert.ok(e.keys[0].size);
 assert.ok(e.startQuestions());advance(e,1);assert.equal(e.keys[0].size,0);
 assert.ok(e.questions.round);e.cancelQuestions();advance(e,.2);assert.ok(e.keys[0].size);
 e.pause(true);advance(e,1);assert.equal(e.keys[0].size,0);
 e.pause(false);put(e.ram,0x44a,0);advance(e,.5);assert.equal(e.keys[0].size,0);
 put(e.ram,0x44a,48);advance(e,.25);assert.ok(e.keys[0].size);
 put(e.ram,0x70,3);advance(e,.2);assert.equal(e.keys[0].size,0);
});
