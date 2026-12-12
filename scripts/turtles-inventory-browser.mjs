import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4222),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:760}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
 await page.goto('http://127.0.0.1:4222/turtles/?test=1&role=dad');await page.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 await page.evaluate(async()=>{const e=__turtles.engine,{stateBlock,put}=await import(new URL('./native-memory.js',document.baseURI)),state=new Uint8Array(await(await fetch('./assets/family-start.bin')).arrayBuffer()),r=stateBlock(state,'RAM',131072);put(r,0x82,2);put(r,0x8a,2);for(const a of [0x84,0x86,0x72,0x74,0x76,0x78,0x1870])put(r,a,0);put(r,0x70,5);await e.restore({state});window.safe=setInterval(()=>{e.ram[0x44a]=48;e.ram[0x4ba]=80;},100);});
 await page.waitForFunction(()=>__turtles.engine.inventory.encounters.size>0,null,{timeout:25000});
 console.log('encounter captured',await page.evaluate(()=>[...__turtles.engine.inventory.encounters.values()].map(x=>({type:x.type,slot:x.slot,size:x.state.length}))));
 await page.evaluate(()=>{const e=__turtles.engine,b=[...e.bosses.records.values()][0];e.ram[b.slot+0x4a]=e.ram[b.slot+0x4b]=0;});
 await page.waitForFunction(()=>__turtles.engine.inventory.items.has(0x14a));console.log('PASS defeat stores native boss encounter in inventory');
 await page.evaluate(async()=>{await __turtles.engine.selectLevel(0);__turtles.engine.ambush.start(__turtles.engine.world,{count:8,duration:2});});
 await page.waitForFunction(()=>__turtles.engine.ambush.units.some(u=>u.nativeSlot),null,{timeout:10000});
 await page.locator('#boss-inventory').click();await page.locator('#boss-options button').filter({hasText:'Rat King'}).click();
 await page.waitForFunction(()=>__turtles.engine.inventory.driver?.sprites.length>0,null,{timeout:5000});
 console.log('driver',await page.evaluate(()=>{const d=__turtles.engine.inventory.driver;return {sprites:d.sprites.map(s=>({type:s.p.type,frame:s.p.frame})),offset:d.offset,entryByte:d.entryByte,ram:[...d.ram.slice(0x8d0,0x8f0)]};}));
 await page.evaluate(()=>{const e=__turtles.engine,hit=e.hitEnemy.bind(e);window.bossHits=0;e.hitEnemy=(...args)=>{const yes=hit(...args);if(yes)window.bossHits++;return yes;};window.fight=setInterval(()=>__turtles.engine.action('dad','attack'),100);});
 await page.waitForTimeout(12000);await page.screenshot({path:'test-results/turtles-collected-boss.png'});
 console.log('boss hits',await page.evaluate(()=>window.bossHits));
 console.log('after attacks',await page.evaluate(()=>{const e=__turtles.engine,d=e.inventory.driver;return {sprites:d.sprites.map(s=>({type:s.p.type,frame:s.p.frame})),nativeHP:[d.ram[0x44a],d.ram[0x4ba]],enemyHP:e.world.enemies.map(t=>({slot:t.slot,hp:t.hp})),bossState:d.ram[d.item.slot+0x16],active:e.world.active};}));
 assert.ok(await page.evaluate(()=>window.bossHits>0),'native boss attacks damage real enemies');
 await page.evaluate(async()=>{clearInterval(window.fight);await __turtles.engine.inventory.select(__turtles.engine,null);});
 assert.equal(await page.evaluate(()=>__turtles.engine.inventory.driver),null);
 await page.reload();await page.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});assert.ok(await page.evaluate(()=>__turtles.engine.inventory.items.has(0x14a)));await page.locator('#boss-inventory').click();assert.equal(await page.locator('#boss-options button').filter({hasText:'Rat King'}).count(),1);console.log('PASS collected boss persists after reload and is available in Dad inventory');assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
