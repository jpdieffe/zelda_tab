import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeEngine} from '../dist/turtles/native-engine.js';
import {NativeBossDriver} from '../dist/turtles/native-boss-driver.js';
import {put,word,readWorld,stateBlock} from '../dist/turtles/native-memory.js';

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

test('Autopilot protects only Dad, preserves healing and hands health back to manual play',()=>{
 const e=setup(),r=e.ram;
 e.setAutopilot(false);e.connect('jj',true);
 for(const a of [0x410,0x480,0x44e,0x4be,0x45a,0x4ca,0x4de])put(r,a,0);
 put(r,0x1aa0,2);put(r,0x44a,13);e.step(.01);
 const hit=role=>e.bossHurt({...e.world[role],role},{x:119});
 e.setAutopilot(true);
 assert.equal(hit('dad'),false);assert.equal(hit('jj'),true);
 assert.equal(e.isShielded('dad'),false);assert.equal(e.shieldCooldowns.dad,0);
 e.ambush.start(e.world,{count:1});
 Object.assign(e.ambush.units[0],{x:105,y:180,delay:0});
 advance(e,.05);
 assert.equal(word(r,0x44e),0);assert.equal(word(r,0x44a),13);
 put(r,0x44a,5);e.step(.01);assert.equal(e.world.dad.hp,13);
 put(r,0x44a,0);e.step(.01);assert.equal(e.world.dad.hp,13);
 e.healTeam();e.step(.01);put(r,0x44a,40);e.step(.01);
 assert.equal(e.world.dad.hp,48);assert.equal(word(r,0x1aa0),2);
 e.ambush.clear();e.input('dad',{x:1,y:0});
 assert.equal(hit('dad'),true);
 put(r,0x44e,0);put(r,0x44a,40);advance(e,.2);assert.equal(e.world.dad.hp,40);
 e.input('dad',{x:0,y:0});advance(e,1.5);
 assert.equal(hit('dad'),false);assert.equal(e.world.dad.hp,40);
 e.setAutopilot(false);assert.equal(hit('dad'),true);
 put(r,0x44a,32);put(r,0x1aa0,1);advance(e,.1);
 assert.equal(e.world.dad.hp,32);assert.equal(word(r,0x1aa0),1);
});

test('extra protection leaves saves, native recovery and shield timers intact',()=>{
 const e=setup(),r=e.ram;
 e.setAutopilot(false);put(r,0x46e,2);put(r,0x44a,9);e.setAutopilot(true);
 e.gm.getState=()=>{const state=start.slice();stateBlock(state,'RAM',131072).set(r);return state;};
 const copy=stateBlock(e.save().state,'RAM',131072);
 assert.equal(word(copy,0x46e),2);assert.equal(word(copy,0x44a),9);
 assert.ok(word(r,0x46e)>2);
 put(r,0x46e,word(r,0x46e)-1);e.action('dad','jump');
 assert.equal(word(r,0x46e),1);
 put(r,0x46e,37);advance(e,1.6);e.setAutopilot(false);
 assert.equal(word(r,0x46e),37);
 put(r,0x46e,0);e.setAutopilot(true);e.action('dad','shield');
 assert.ok(e.isShielded('dad'));assert.ok(word(r,0x46e)>0);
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

test('Autopilot advances JJ with the camera without pulling Michelle back from her chosen position',()=>{
 const e=setup();
 e.connect('jj',true);e.connect('michelle',true);
 put(e.ram,0x408,190);put(e.ram,0x478,20);
 Object.assign(e.michelle,{x:90,y:180});
 e.input('michelle',{x:-1,y:0});advance(e,.4);
 assert.ok(e.inputs.dad.x>0);assert.equal(e.world.jj.x,150);
 assert.ok(e.michelle.x<60);
 const x=e.michelle.x;
 e.input('michelle',{x:0,y:0});advance(e,.2);
 assert.equal(e.michelle.x,x);
 e.input('dad',{x:1,y:0});advance(e,.01);
 assert.equal(e.michelle.x,138,'Dad can still bring the team along manually');
});

test('Michelle can turn right and catch up when Autopilot scrolls faster than her walking speed',()=>{
 const e=setup(),r=e.ram,p=e.michelle;
 e.connect('jj',true);e.connect('michelle',true);
 put(r,0x82,8);put(r,0x408,204);advance(e,.2);
 p.x=10;
 for(let i=0;i<60;i++){
  put(r,0x17a0,Math.round(i*1.75));
  e.input('michelle',{x:1,y:0});e.step(1/60);
 }
 assert.ok(p.x>90&&p.x<100);
 const x=p.x;
 e.input('michelle',{x:0,y:0});put(r,0x17a0,word(r,0x17a0)+2);e.step(1/60);
 assert.equal(p.x,x-2,'when she stops, the floor still scrolls normally');
});

test('Starbase background swaps let Michelle steer, jump and land a staff hit during three-player Autopilot',()=>{
 const e=setup(),r=e.ram,p=e.michelle;
 e.connect('jj',true);e.connect('michelle',true);
 put(r,0x82,8);put(r,0x17a0,0x80);
 enemy(e,224,180,0x152);put(r,0x8e6,1);
 e.step(.01);
 Object.assign(p,{x:90,y:180,invulnerable:3});
 function frames(count){
  for(let i=0;i<count;i++){
   put(r,0x17a0,word(r,0x17a0)===0x80?0xf80:0x80);
   e.step(1/60);
  }
 }
 e.input('michelle',{x:-1,y:0});
 assert.ok(e.action('michelle','jump'));frames(20);
 assert.ok(p.z<-37);assert.ok(p.x<65);assert.ok(e.inputs.dad.x>0);
 e.input('michelle',{x:0,y:0});frames(20);
 assert.equal(p.jump,0);assert.equal(p.z,0);
 enemy(e,96,180,352,0x940);
 assert.ok(e.action('michelle','attack'));frames(12);
 assert.ok(p.attack>0&&p.hit);assert.equal(word(r,0x940+0x56),4);
 frames(10);assert.equal(p.attack,0);
 e.equipPower('michelle','dragon');e.input('michelle',{x:0,y:-1});frames(15);
 assert.ok(p.y<165);assert.ok(e.action('michelle','power'));
 frames(30);assert.ok(e.powerCooldowns.michelle>0);
});

test('Only a level change resets Michelle, and ordinary scrolling still works across a coordinate wrap',()=>{
 const e=setup(),r=e.ram,p=e.michelle;
 e.connect('michelle',true);put(r,0x17a0,65534);e.step(.01);
 Object.assign(p,{x:80,y:180});
 e.action('michelle','jump');put(r,0x17a0,1);put(r,0x17b0,1024);e.step(.05);
 assert.equal(p.x,77);assert.equal(p.y,180);assert.ok(p.jump>0);
 put(r,0x82,1);e.step(.05);
 assert.equal(p.x,135);assert.equal(p.y,180);assert.equal(p.jump,0);assert.equal(p.z,0);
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
 // Turning Autopilot on after a manual knockout must wait for the normal respawn.
 e.setAutopilot(false);e.pause(false);put(e.ram,0x44a,0);e.setAutopilot(true);
 advance(e,.5);assert.equal(e.keys[0].size,0);assert.equal(e.world.dad.hp,0);
 put(e.ram,0x44a,48);advance(e,.25);assert.ok(e.keys[0].size);
 put(e.ram,0x70,3);advance(e,.2);assert.equal(e.keys[0].size,0);
});
