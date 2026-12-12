import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeEngine} from '../dist/turtles/native-engine.js';
import {SHIELD_SECONDS,SHIELD_RECHARGE,shellPixels} from '../dist/turtles/shell-shield.js';
import {word,put,readWorld,stateBlock,romOffset} from '../dist/turtles/native-memory.js';
const start=new Uint8Array(readFileSync(new URL('../dist/turtles/assets/family-start.bin',import.meta.url)));
const rom=new Uint8Array(readFileSync(new URL('../dist/turtles/turtles-in-time.sfc',import.meta.url)));
function setup(){
 const e=new NativeEngine(null,null),r=stateBlock(start,'RAM',131072).slice();r.fill(0,0x8d0,0xcc0);
 for(const [a,v]of [[0x32,6],[0x70,10],[0x6a,0],[0x1870,0],[0x410,0],[0x480,0],[0x46e,0],[0x4de,0],[0x44e,0],[0x4be,0],[0x45a,0],[0x4ca,0]])put(r,a,v);
 e.gm={Module:{HEAPU8:r},simulateInput(){},toggleMainLoop(){},getState:()=>start.slice()};e.ramPointer=0;e.ready=true;e.captureEnemies=()=>{};e.world=readWorld(r);
 e.connect('jj',true);e.connect('michelle',true);e.michelle.invulnerable=0;
 return {e,r};
}
const player=(e,role)=>({... (role==='michelle'?e.michelle:e.world[role]),role});
function advance(e,seconds){for(let i=0;i<Math.round(seconds*100);i++)e.step(.01);}

test('original curled shell is decoded from the ROM, grounded, and colored for each turtle',()=>{
 assert.equal(word(rom,romOffset(0x01d0fe)+10*3),0x8019);
 const frames=[2,6,8].map(type=>shellPixels(rom,type));
 for(const frame of frames){const pixels=[];for(let i=3;i<frame.data.length;i+=4)if(frame.data[i])pixels.push((i-3)/4);
  assert.ok(pixels.length>300);assert.ok(pixels.length<1000);assert.equal(frame.originY,Math.max(...pixels.map(i=>Math.floor(i/128)))+1);
  assert.ok(Math.max(...pixels.map(i=>Math.floor(i/128)))-Math.min(...pixels.map(i=>Math.floor(i/128)))<30,'compact shell, not standing turtle');
 }
 assert.notDeepEqual(frames[0].data,frames[1].data);assert.notDeepEqual(frames[1].data,frames[2].data);
});

test('all three players get a three-second shell with ten seconds between activations',()=>{
 assert.equal(SHIELD_SECONDS,3);assert.equal(SHIELD_RECHARGE,10);
 for(const role of ['dad','jj','michelle']){
  const {e}=setup();assert.equal(e.action(role,'shield'),true);assert.equal(e.snapshot().shields[role],3);assert.equal(e.snapshot().shieldCooldowns[role],10);
  advance(e,1);assert.equal(e.action(role,'shield'),false);assert.ok(e.shieldCooldowns[role]<9.01);
  advance(e,1.99);assert.equal(e.isShielded(role),true);advance(e,.02);assert.equal(e.isShielded(role),false);
  advance(e,6.98);assert.equal(e.action(role,'shield'),false);advance(e,.02);assert.equal(e.action(role,'shield'),true);
 }
});

test('shell blocks boss explosions and missiles, with ordinary damage resuming afterward',()=>{
 for(const role of ['dad','jj','michelle'])for(const attack of ['blast','missile']){
  const {e,r}=setup(),p=player(e,role),hp=p.hp;
  const hit=()=>{
   e.bosses.hurt={};e.bosses.blasts=attack==='blast'?[{x:p.x,y:p.y,age:0}]:[];
   e.bosses.missiles=attack==='missile'?[{x:p.x,y:p.y,vx:0,vy:0,life:1}]:[];
   e.bosses.step(.001,e.world,r,[p],(p,source)=>e.bossHurt(p,source),()=>{});
  };
  assert.equal(e.action(role,'shield'),true);hit();assert.equal(player(e,role).hp,hp);
  if(role!=='michelle'){assert.equal(word(r,p.slot+0x4e),0);assert.ok(word(r,p.slot+0x6e)>0);}
  advance(e,3.01);if(role!=='michelle')put(r,p.slot+0x6e,0);hit();
  if(role==='michelle')assert.equal(e.michelle.hp,hp-8);else{assert.equal(word(r,p.slot+0x4e),1);assert.equal(word(r,p.slot+0x56),8);}
 }
});

test('shield stops movement, attacks and jumping; Michelle also blocks contact damage and reinforcements',()=>{
 for(const role of ['dad','jj','michelle']){
  const {e}=setup();e.action(role,'attack');e.action(role,'jump');e.action(role,'shield');
  e.input(role,{x:1,y:1,attack:true});advance(e,.2);
  assert.equal(e.action(role,'attack'),false);assert.equal(e.beginAttack(role),false);assert.equal(e.action(role,'jump'),false);
  if(role==='michelle')assert.equal(e.michelle.attack,0);else assert.equal(e.keys[role==='dad'?0:1].size,0);
 }
 const {e,r}=setup();Object.assign(e.michelle,{x:140,y:180});
 for(const [a,v]of [[0x8d0,0x1234],[0x8e4,352],[0x8d8,140],[0x8dc,180],[0x91a,16]])put(r,a,v);
 e.world=readWorld(r);e.ambush.start(e.world);Object.assign(e.ambush.units[0],{x:140,y:180,delay:0,strikeCooldown:0});
 e.action('michelle','shield');advance(e,.5);assert.equal(e.michelle.hp,64);assert.equal(e.michelle.x,140);
});

test('pause and scenes freeze recharge; animal forms, dead players and disconnected players cannot shield',()=>{
 const {e,r}=setup();e.action('jj','shield');e.pause(true);advance(e,1);assert.equal(e.shields.jj,3);assert.equal(e.shieldCooldowns.jj,10);assert.equal(e.action('dad','shield'),false);
 e.pause(false);put(r,0x70,3);advance(e,1);assert.equal(e.shieldCooldowns.jj,10);assert.equal(e.action('dad','shield'),false);put(r,0x70,10);e.world=readWorld(r);
 e.connect('jj',false);assert.equal(e.isShielded('jj'),false);assert.equal(e.action('jj','shield'),false);e.connect('jj',true);assert.equal(e.action('jj','shield'),false,'reconnecting cannot reset recharge');
 e.powers.michelle=45;e.animalForms.michelle='dragon';assert.equal(e.action('michelle','shield'),false);
 e.animalForms.michelle='ninja';assert.equal(e.action('michelle','shield'),true,'giant ninja is still a turtle');
 put(r,0x44a,0);e.world=readWorld(r);assert.equal(e.action('dad','shield'),false);
});

test('save/load preserves recharge without restoring active shields; transitions and transformations clear shells',async()=>{
 const {e,r}=setup();e.action('dad','shield');advance(e,1);const saved=e.save();
 await e.restoreFamily(saved.family);assert.equal(e.isShielded('dad'),false);assert.ok(e.shieldCooldowns.dad>8.99);assert.equal(e.action('dad','shield'),false);
 e.action('jj','shield');e.powers.jj=45;e.animalForms.jj='dragon';e.step(.01);assert.equal(e.shields.jj,0);assert.equal(e.snapshot().shields.jj,0);
 e.action('michelle','shield');put(r,0x82,1);e.step(.01);assert.equal(e.shields.michelle,0);
 await e.restoreFamily({shieldCooldowns:{dad:Infinity,jj:-3,michelle:900}});assert.deepEqual(e.shieldCooldowns,{dad:0,jj:0,michelle:10});
});
