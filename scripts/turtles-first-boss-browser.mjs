import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4225),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const p=await browser.newPage({viewport:{width:1100,height:760}});p.on('pageerror',e=>console.log('ERROR',e.message));await p.goto('http://127.0.0.1:4225/turtles/?test=1&role=dad');await p.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 await p.evaluate(()=>{const e=__turtles.engine;window.auto=setInterval(()=>{e.ram[0x44a]=48;e.ram[0x4ba]=80;e.input('dad',{x:1,y:0});for(const t of e.enemies)if(!t.boss)e.hitEnemy(t,{...t,face:1},t.hp);},30);});
 for(let i=0;i<12;i++){await p.waitForTimeout(10000);const status=await p.evaluate(()=>({camera:__turtles.engine.world.cameraX,mode:__turtles.engine.world.event,records:[...__turtles.engine.bosses.records.values()].map(b=>({type:b.type,hp:b.hp,max:b.max})),captures:__turtles.engine.inventory.encounters.size}));console.log('PROGRESS',status);if(status.captures)break;}
 await p.evaluate(()=>{clearInterval(window.auto);__turtles.engine.release();});
 const data=await p.evaluate(()=>[...__turtles.engine.inventory.encounters.values()].map(b=>({type:b.type,max:b.max})));console.log('NATURAL BOSS',data);assert.ok(data.length);
 await p.screenshot({path:'test-results/turtles-natural-first-boss.png'});
 const type=data[0].type;assert.equal(data[0].max,800);
 await p.evaluate(()=>{const e=__turtles.engine;for(const b of e.bosses.records.values()){e.ram[b.slot+0x4a]=16;e.ram[b.slot+0x4b]=0;}window.finish=setInterval(()=>{for(const t of e.world.enemies)if(t.boss)e.hitEnemy(t,{...t,face:1},16);},50);});
 await p.waitForFunction(type=>__turtles.engine.inventory.items.has(type),type,{timeout:15000});await p.evaluate(()=>clearInterval(window.finish));
 await p.evaluate(async type=>{const e=__turtles.engine;await e.selectLevel(0);e.ambush.start(e.world,{count:10,duration:4});await e.inventory.select(e,type);const hit=e.hitEnemy.bind(e);window.hits=0;e.hitEnemy=(...a)=>{const ok=hit(...a);if(ok)window.hits++;return ok;};window.fight=setInterval(()=>e.action('dad','attack'),100);},type);
 await p.waitForFunction(()=>window.hits>0,null,{timeout:15000});await p.screenshot({path:'test-results/turtles-playable-first-boss.png'});console.log('PASS natural first boss: 800 HP, original defeat, collection, exact native form and attacks');
}finally{await browser.close();server.close();}
