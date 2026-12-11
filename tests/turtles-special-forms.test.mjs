import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeEngine} from '../dist/turtles/native-engine.js';
import {installGiantDamage,setGiantDamage} from '../dist/turtles/giant-turtle.js';
import {closestSnakeTarget} from '../dist/turtles/snake-dash.js';
import {put,word,readWorld,stateBlock,romOffset} from '../dist/turtles/native-memory.js';
const start=new Uint8Array(readFileSync(new URL('../dist/turtles/assets/family-start.bin',import.meta.url)));
const rom=new Uint8Array(readFileSync(new URL('../dist/turtles/turtles-in-time.sfc',import.meta.url)));
function setup(role='michelle',form='cobra'){
 const e=new NativeEngine(null,null),r=stateBlock(start,'RAM',131072).slice();
 put(r,0x32,6);put(r,0x70,10);put(r,0x6a,0);put(r,0x1870,0);r.fill(0,0x8d0,0xcc0);put(r,0x478,20);put(r,0x47c,180);put(r,0x480,0);
 e.gm={Module:{HEAPU8:r},simulateInput(){},toggleMainLoop(){}};e.ramPointer=0;e.ready=true;e.captureEnemies=()=>{};e.world=readWorld(r);e.connect(role,true);e.powers[role]=45;e.animalForms[role]=form;Object.assign(e.michelle,{x:20,y:180});return {e,r};
}
function target(r,i,x,y=180){const s=0x8d0+i*0x70;for(const [a,v]of [[0,0x1234],[0x14,352],[8,x],[12,y],[0x4a,64]])put(r,s+a,v);return s;}
test('giant native collision hooks double only JJ damage in both directions and restore exactly',()=>{
 const live=rom.slice();installGiantDamage(rom,live);setGiantDamage(live,true);
 // Execute the tiny 16-bit hook instruction subset with both source registers.
 function run(address,source,damage){let pc=romOffset(address),a=0,zero=false;for(let steps=0;steps<20;steps++){
  const op=live[pc++];if(op===0xb5){pc++;a=damage;}else if(op===0xb9){pc+=2;a=damage;}
  else if(op===0x29){a&=word(live,pc);pc+=2;}else if(op===0xe0||op===0xc0){zero=source===word(live,pc);pc+=2;}
  else if(op===0xd0){const offset=live[pc++];if(!zero)pc+=offset;}else if(op===0x0a)a=(a*2)&65535;else if(op===0x6b)return a;else assert.fail('unexpected opcode '+op);
 }assert.fail('hook did not return');}
 for(const address of [0x01fe20,0x01fe40])for(const damage of [1,4,8,12]){assert.equal(run(address,0x6a0,damage),damage*2);assert.equal(run(address,0x5c0,damage),damage);assert.equal(run(address,0x8d0,damage),damage);}
 assert.equal(live[romOffset(0x0383bd)],0x22);assert.equal(live[romOffset(0x0383e2)],0x22);setGiantDamage(live,false);
 for(const [address,length]of [[0x0383bd,5],[0x0383e2,6]])assert.deepEqual(live.slice(romOffset(address),romOffset(address)+length),rom.slice(romOffset(address),romOffset(address)+length));
 const foreign=rom.slice();foreign[romOffset(0x0383bd)]=0;assert.throws(()=>installGiantDamage(foreign,foreign.slice()),/Unsupported/);
});
test('giant keeps ordinary attack and jump controls, doubles Michelle staff damage, and cannot auto-stomp',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=setup(role,'ninja'),slot=target(r,0,40);e.world=readWorld(r);e.stepPowers(.01);assert.equal(word(r,slot+0x46),0);assert.equal(e.action(role,'power'),false);
  assert.equal(e.action(role,'attack'),true);assert.equal(e.animalAttacks[role],null);assert.equal(e.effects.length,0);assert.equal(e.action(role,'jump'),true);
  if(role==='michelle'){e.michelle.jump=0;e.step(.05);e.step(.05);e.step(.05);e.step(.05);assert.equal(word(r,slot+0x56),8);}
  else assert.ok(e.assist.jj);
  e.powers[role]=.01;e.stepPowers(.02);assert.equal(e.isGiant(role),false);assert.equal(e.giantDamageEnabled,false);
 }
});
test('snake bite moves smoothly to the closest enemy and damages only on arrival for either child',()=>{
 for(const role of ['jj','michelle']){
  const {e,r}=setup(role),near=target(r,0,160,195),far=target(r,1,235,150);e.world=readWorld(r);
  assert.equal(e.action(role,'attack'),true);assert.equal(e.snakeDashes[role].leg.target,near+':352');e.step(.02);
  const p=role==='jj'?e.world.jj:e.michelle;assert.ok(p.x>20&&p.x<160);assert.equal(word(r,near+0x46),0);assert.equal(e.action(role,'jump'),false);
  for(let i=0;i<30;i++)e.step(.02);assert.equal(word(r,near+0x56),16);assert.equal(word(r,far+0x46),0);assert.equal(e.snakeDashes[role],null);
  if(role==='jj')assert.equal(word(r,0x478),160);else assert.equal(e.michelle.x,160);
 }
});
test('snake chain visits nearest remaining targets once, including streamed soldiers, with a six-hit limit',()=>{
 for(const role of ['jj','michelle']){
  const {e}=setup(role);e.ambush.start(e.world);for(const [i,t]of e.ambush.units.entries())Object.assign(t,{x:50+i*25,y:180,delay:i<7?0:99});
  assert.equal(e.action(role,'power'),true);assert.equal(e.action(role,'attack'),false);
  for(let i=0;i<100;i++)e.stepSnakeDashes(.02);
  assert.equal(e.ambush.units.filter(t=>t.hp===0).length,6);assert.ok(e.ambush.units[6].hp>0);assert.equal(e.snakeDashes[role],null);assert.equal(e.ambush.units[7].delay,99);
 }
});
test('snake skips unavailable targets, handles empty scenes and despawns, and clears on expiry, stages, disconnect or restore',async()=>{
 assert.equal(closestSnakeTarget([{hp:2,x:290,y:180},{hp:2,x:80,y:180,z:-70},{hp:2,x:90,y:180,hit:1}],{x:20,y:180}),null);
 for(const reason of ['expiry','stage','disconnect','restore','despawn']){
  const {e,r}=setup();assert.equal(e.action('michelle','attack'),false);assert.equal(e.meleeCooldowns.michelle,0);
  target(r,0,200);e.world=readWorld(r);e.action('michelle','power');e.step(.02);const x=e.michelle.x;e.pause(true);e.step(.05);assert.equal(e.michelle.x,x);e.pause(false);
  if(reason==='expiry')e.powers.michelle=0;else if(reason==='stage')put(r,0x82,1);else if(reason==='disconnect')e.connect('michelle',false);else if(reason==='restore')await e.restoreFamily();else put(r,0x8e4,0);
  e.step(.02);assert.equal(e.snakeDashes.michelle,null,reason);assert.equal(word(r,0x926),0);
 }
});
