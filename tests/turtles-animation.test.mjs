import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {ANIMALS} from '../dist/turtles/animals.js';
import {SPRITE_ASSETS} from '../dist/turtles/sprite-assets.js';
import {animalFrame,attackContact,attackDuration} from '../dist/turtles/animal-animation.js';
test('every illustrated animal has a complete, immutable 18-pose transparent artwork atlas',()=>{
 assert.deepEqual(Object.keys(SPRITE_ASSETS).sort(),Object.keys(ANIMALS).filter(id=>!ANIMALS[id].native).sort());
 for(const [id,a]of Object.entries(SPRITE_ASSETS)){
  assert.equal(a.frames.length,18,id);assert.match(a.file,/\-[a-f0-9]{12}\.webp$/);
  const path=new URL('../dist/turtles/assets/'+a.file,import.meta.url);assert.ok(existsSync(path));const bytes=readFileSync(path);assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length<800000,'tablet-sized compressed asset');
  for(const f of a.frames){assert.ok(f.w>20&&f.h>20);assert.ok(f.x>=f.cellX&&f.x+f.w<=f.cellX+256);assert.ok(f.y>=f.cellY&&f.y+f.h<=f.cellY+342,id+' pose must fit its cell');}
 }
});
test('walk cycles use six poses and return smoothly; idle never cycles walking feet',()=>{
 assert.deepEqual(Array.from({length:6},(_,i)=>animalFrame({kind:'walk',walk:i/10+.001})),[0,1,2,3,4,5]);assert.equal(animalFrame({kind:'walk',walk:.601}),0);
 for(const t of [0,.25,1,15])assert.equal(animalFrame({kind:'idle',walk:t}),0);
});
test('both attack sequences reach the authored impact pose at the damage cue, then recover',()=>{
 for(const kind of ['melee','special']){const base=kind==='melee'?6:12;assert.equal(animalFrame({kind,elapsed:0}),base);assert.equal(animalFrame({kind,elapsed:attackContact(kind)-.001}),base+2);assert.equal(animalFrame({kind,elapsed:attackContact(kind)+.001}),base+3);assert.equal(animalFrame({kind,elapsed:attackDuration(kind)-.001}),base+5);}
});
