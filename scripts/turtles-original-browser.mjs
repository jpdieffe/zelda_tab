import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const live=process.env.TURTLES_TEST_URL,server=live?null:serve(4199),base=live||'http://127.0.0.1:4199/';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
const errors=[],shot=(p,name)=>p.screenshot({path:fileURLToPath(new URL('../test-results/turtles-original-'+name+'.png',import.meta.url))});
try{
 const dad=await browser.newPage({viewport:{width:900,height:440},hasTouch:true}),jj=await browser.newPage({viewport:{width:1180,height:760},hasTouch:true}),michelle=await browser.newPage({viewport:{width:851,height:393},hasTouch:true});
 for(const p of [dad,jj,michelle])p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
 const url=new URL('turtles/?test=1',base).href;await dad.goto(url);await dad.locator('button[data-role=dad]').click();
 await dad.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 assert.deepEqual(await dad.evaluate(()=>[window.__turtles.engine.world.dad.type,window.__turtles.engine.world.jj.type]),[8,2]);
 await dad.waitForFunction(()=>window.__turtles.connection.peer.open,null,{timeout:30000});const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 for(const [page,role]of [[jj,'jj'],[michelle,'michelle']]){await page.goto(url);await page.locator(`button[data-role=${role}]`).click();await page.locator('#code').fill(code);await page.locator('#join-form button').click();await page.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});}
 await dad.waitForFunction(()=>window.__turtles.engine.connected.jj&&window.__turtles.engine.connected.michelle);
 await dad.waitForTimeout(700);await shot(jj,'native-start');await shot(michelle,'phone');
 console.log('PASS original SNES ROM, correct native turtles, both guest video streams');
 const before=await dad.evaluate(()=>window.__turtles.engine.michelle.x);const box=await michelle.locator('[data-direction=right]').boundingBox();await michelle.mouse.move(box.x+box.width/2,box.y+box.height/2);await michelle.mouse.down();await dad.waitForFunction(x=>window.__turtles.engine.michelle.x>x+15,before);await michelle.mouse.up();
 await dad.evaluate(()=>{const e=window.__turtles.engine;e.ram[0x44a]=12;e.ram[0x4ba]=20;});await michelle.locator('#heal').tap();await dad.waitForFunction(()=>window.__turtles.engine.ram[0x44a]===44&&window.__turtles.engine.ram[0x4ba]===52);
 await michelle.locator('#transform').tap();await dad.waitForFunction(()=>!!window.__turtles.engine.disguise);await jj.waitForFunction(()=>!!window.__turtles.state.disguise);await jj.waitForTimeout(500);await shot(jj,'disguises');
 await michelle.locator('#turtle-forms').tap();await dad.waitForFunction(()=>!window.__turtles.engine.disguise);
 // Move with real native inputs until the first Foot Soldiers arrive.
 await dad.evaluate(()=>{const e=window.__turtles.engine;window.keepSafe=setInterval(()=>{e.ram[0x44a]=48;e.ram[0x4ba]=80;},100);});
 await dad.keyboard.press('Tab');await dad.locator('#screen').click();await dad.keyboard.down('ArrowRight');
 await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.some(e=>e.type>=0x130&&e.hp>0&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit),null,{timeout:15000});await dad.keyboard.up('ArrowRight');
 await dad.evaluate(()=>{const e=window.__turtles.engine,target=e.world.enemies.find(e=>e.type>=0x130&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit);e.michelle.x=target.x-30;e.michelle.y=target.y;e.michelle.cooldown=0;window.hitTarget={slot:target.slot,hp:target.hp};});
 const attackBox=await michelle.locator('#attack').boundingBox();await michelle.mouse.move(attackBox.x+attackBox.width/2,attackBox.y+attackBox.height/2);await michelle.mouse.down();await dad.waitForFunction(()=>{const e=window.__turtles.engine,t=window.hitTarget;return e.ram[t.slot+0x4a]<t.hp;},null,{timeout:8000});await michelle.mouse.up();
 console.log('PASS Michelle native damage, movement, healing and disguises');
 await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.some(e=>e.type>=0x130&&e.hp>0&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit),null,{timeout:10000});
 await dad.evaluate(()=>{const e=window.__turtles.engine,t=e.world.enemies.find(e=>e.type>=0x130&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit),put=(a,n)=>{e.ram[a]=n&255;e.ram[a+1]=(n>>8)&255;};put(0x478,Math.max(16,t.x-30));put(0x47c,t.y);e.cooldowns.jj=0;window.jjTarget={slot:t.slot,hp:t.hp};});
 const jjAttack=await jj.locator('#attack').boundingBox();await jj.mouse.move(jjAttack.x+jjAttack.width/2,jjAttack.y+jjAttack.height/2);await jj.mouse.down();await dad.waitForFunction(()=>{const e=window.__turtles.engine,t=window.jjTarget;return e.ram[t.slot+0x4a]<t.hp;},null,{timeout:10000});await jj.mouse.up();
 assert.equal(await dad.evaluate(()=>window.__turtles.engine.ram[0x1ae0]),9);
 console.log('PASS JJ assisted original sword damage and replenished native lives');

 await shot(jj,'native-combat');await dad.locator('#pause').tap();await jj.waitForFunction(()=>window.__turtles.state.paused);const frame=await dad.evaluate(()=>window.__turtles.engine.gm.functions.getFrameNum());await dad.waitForTimeout(250);assert.equal(await dad.evaluate(()=>window.__turtles.engine.gm.functions.getFrameNum()),frame);await dad.locator('#pause').tap();
 await dad.locator('#save').tap();await dad.waitForFunction(()=>window.__turtles.engine.notice.includes('saved'));
 for(const p of [dad,jj,michelle])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),'controls fit landscape');
 await michelle.setViewportSize({width:390,height:844});await shot(michelle,'portrait');assert.ok(await michelle.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));
 await dad.reload();await dad.locator('button[data-role=dad]').click();await dad.waitForFunction(()=>window.__turtles.engine?.ready,null,{timeout:100000});assert.match(await dad.locator('#status').textContent(),/restored|Waiting|connected/);
 console.log('PASS pause, responsive controls, native save and reload');assert.deepEqual(errors,[]);
}catch(error){console.error(error);throw error;}finally{await browser.close();server?.close();}
