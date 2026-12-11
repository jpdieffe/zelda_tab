import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4206),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:900,height:440},hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4206/turtles/?test=1');await page.waitForFunction(()=>window.__turtles);await page.locator('[data-role=dad]').click();await page.waitForFunction(()=>window.__turtles.engine?.ready,null,{timeout:100000});
 await page.evaluate(()=>{const e=window.__turtles.engine;e.connect('jj',true);e.connect('michelle',true);window.initial=e.gm.getState();});
 await page.evaluate(()=>{const e=window.__turtles.engine;window.move=setInterval(()=>e.input('dad',{x:1,y:0}),50);});
 await page.waitForFunction(()=>window.__turtles.engine.world.cameraX>50,null,{timeout:10000});
 const carried=await page.evaluate(()=>{clearInterval(window.move);const e=window.__turtles.engine;e.input('dad',{x:0,y:0});return {dad:e.world.dad.x,jj:e.world.jj.x,michelle:e.michelle.x,camera:e.world.cameraX};});
 assert.ok(carried.dad-carried.jj<=45);assert.ok(carried.dad-carried.michelle<=57);console.log('PASS Dad alone advances native camera and carries both connected children',carried);
 await page.evaluate(()=>{const e=window.__turtles.engine;e.ram[0x40c]=212;e.ram[0x40d]=0;e.michelle.y=205;window.move=setInterval(()=>e.input('michelle',{x:0,y:-1}),50);});
 await page.waitForFunction(()=>window.__turtles.engine.michelle.y<=144,null,{timeout:4000});await page.evaluate(()=>{clearInterval(window.move);window.__turtles.engine.input('michelle',{x:0,y:0});});console.log('PASS Michelle reaches upper street with Dad at bottom');
 // Long presses and double taps on the phone's nested button labels cannot select text.
 const selection=await page.evaluate(()=>{
  const label=document.querySelector('#jump small'),event=new Event('selectstart',{bubbles:true,cancelable:true});label.dispatchEvent(event);
  const menu=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});label.dispatchEvent(menu);
  const input=document.getElementById('code'),edit=new Event('selectstart',{bubbles:true,cancelable:true});input.dispatchEvent(edit);
  return {userSelect:getComputedStyle(label).userSelect,selectionBlocked:event.defaultPrevented,menuBlocked:menu.defaultPrevented,inputEditable:!edit.defaultPrevented};
 });assert.deepEqual(selection,{userSelect:'none',selectionBlocked:true,menuBlocked:true,inputEditable:true});
 await page.locator('#jump').dblclick();assert.equal(await page.evaluate(()=>getSelection().toString()),'');console.log('PASS phone button text and callouts disabled; join code remains editable');
 // Earn each reward through the actual question UI.
 async function earn(){
  await page.locator('#questions').click();await page.locator('#quiz-next').click();
  for(let i=0;i<2;i++){
   await page.waitForFunction(()=>window.__turtles.engine.questions.round?.phase==='question');
   const answer=await page.evaluate(()=>{const r=window.__turtles.engine.questions.round,q=r.questions[r.index];return q.choices.indexOf(q.answer);});
   await page.locator('.quiz-choice').nth(answer).click();await page.locator('#quiz-next').click();
  }
  await page.waitForFunction(()=>!window.__turtles.engine.questions.round);
 }
 await page.evaluate(()=>{const e=window.__turtles.engine;for(const [a,v]of [[0x44a,8],[0x4ba,12]]){e.ram[a]=v;e.ram[a+1]=0;}e.michelle.hp=4;});
 await page.locator('#reward-choice').click();await page.locator('#reward-choice').filter({hasText:'Full-team health'}).waitFor();await earn();
 const health=await page.evaluate(()=>{const e=window.__turtles.engine;return [e.ram[0x44a],e.ram[0x4ba],e.michelle.hp];});assert.deepEqual(health,[48,80,64]);console.log('PASS earned full-team health in the real game');
 await page.locator('#reward-choice').click();await page.locator('#reward-choice').filter({hasText:'50-enemy ambush'}).waitFor();await earn();assert.equal(await page.evaluate(()=>window.__turtles.engine.ambush.remaining),50);
 await page.evaluate(()=>{const e=window.__turtles.engine;e.ram[0x46e]=255;e.ram[0x46f]=255;window.waveStart=performance.now();});
 await page.waitForFunction(()=>window.__turtles.engine.ambush.targets.length>=5,null,{timeout:6000});
 assert.ok(await page.evaluate(()=>window.__turtles.engine.ambush.units.filter(t=>t.delay>0).length)>40,'most soldiers are still waiting');
 await page.waitForFunction(()=>window.__turtles.engine.ambush.units.every(t=>t.delay===0),null,{timeout:35000});
 assert.ok(await page.evaluate(()=>performance.now()-window.waveStart)>=28500,'real arrivals span about 30 seconds');
 await page.screenshot({path:fileURLToPath(new URL('../test-results/turtles-team-ambush.png',import.meta.url))});
 console.log('PASS 50-enemy reward streams from the right over 30 seconds');
 // Isolate one storm soldier to exercise actual SNES sword/sai damage.
 for(const role of ['dad','jj','michelle']){
  await page.evaluate(role=>{
   const e=window.__turtles.engine,r=e.ram,put=(a,v)=>{r[a]=v&255;r[a+1]=v>>8;};
   for(const t of e.ambush.units){t.delay=999;t.hp=12;t.hit=0;}const t=e.ambush.units[0];Object.assign(t,{delay:0,x:140,y:180,strikeCooldown:100});
   put(0x408,role==='dad'?115:20);put(0x40c,180);put(0x410,0);put(0x404,0);put(0x46e,100);put(0x478,role==='jj'?115:20);put(0x47c,180);put(0x480,0);put(0x474,0);put(0x4de,100);
   Object.assign(e.michelle,{x:role==='michelle'?115:20,y:180,invulnerable:10,attack:0,cooldown:0});e.powers={jj:0,michelle:0};e.cooldowns={dad:0,jj:0};
   window.swing=setInterval(()=>e.action(role,'attack'),100);
  },role);
  await page.waitForFunction(()=>window.__turtles.engine.ambush.units[0].hp<12,null,{timeout:5000});await page.evaluate(()=>clearInterval(window.swing));console.log('PASS '+role+' ordinary attack damages storm soldiers');
 }
 await page.evaluate(()=>{
  const e=window.__turtles.engine,r=e.ram,put=(a,v)=>{r[a]=v&255;r[a+1]=v>>8;};put(0x44a,48);put(0x46e,0);put(0x44e,0);put(0x408,110);put(0x40c,180);put(0x410,0);e.ambushHurtCooldowns.dad=0;
  Object.assign(e.ambush.units[0],{hp:12,hit:0,x:126,y:180,delay:0,strikeCooldown:0});
 });await page.waitForFunction(()=>window.__turtles.engine.ram[0x44a]<48,null,{timeout:3000});console.log('PASS storm soldiers damage Dad through native combat');
 // Defeat all 50 with earned powers, including soldiers still entering.
 await page.evaluate(()=>{
  const e=window.__turtles.engine;e.powers.michelle=45;e.animalForms.michelle='tiger';
  window.clearStorm=setInterval(()=>{const t=e.ambush.units.find(t=>t.hp>0);if(!t)return;Object.assign(t,{delay:0,x:200,y:180,hit:0});e.powerCooldowns.michelle=0;e.action('michelle','power');},50);
 });await page.waitForFunction(()=>!window.__turtles.engine.ambush.remaining,null,{timeout:10000});await page.evaluate(()=>clearInterval(window.clearStorm));console.log('PASS entire storm defeated with animal powers');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));assert.deepEqual(errors,[]);
}catch(error){for(const page of browser.contexts().flatMap(c=>c.pages()))console.log(await page.evaluate(()=>{const e=window.__turtles?.engine;return e?{world:e.world,ambush:e.ambush.units.slice(0,3),michelle:e.michelle,question:e.questions.snapshot()}:null;}));throw error;}finally{await browser.close();server.close();}
