import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4223),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[];
try{
 const dad=await browser.newPage({viewport:{width:1000,height:650},hasTouch:true}),jj=await browser.newPage({viewport:{width:900,height:440},hasTouch:true}),michelle=await browser.newPage({viewport:{width:851,height:393},hasTouch:true});
 const pages={dad,jj,michelle},url='http://127.0.0.1:4223/turtles/?test=1';
 for(const page of Object.values(pages))page.on('pageerror',e=>errors.push(e.message));
 await dad.goto(url);await dad.waitForFunction(()=>window.__turtles);await dad.locator('[data-role=dad]').click();await dad.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 await dad.waitForFunction(()=>window.__turtles.connection.peer.open);const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 for(const role of ['jj','michelle']){const page=pages[role];await page.goto(url);await page.waitForFunction(()=>window.__turtles);await page.locator('[data-role='+role+']').click();await page.locator('#code').fill(code);await page.locator('#join-form button').click();await page.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});}
 await dad.evaluate(()=>{const e=window.__turtles.engine,put=(a,v)=>{e.ram[a]=v&255;e.ram[a+1]=v>>8;};put(0x408,60);put(0x40c,190);put(0x478,120);put(0x47c,190);e.michelle.x=180;e.michelle.y=190;});
 for(const page of Object.values(pages))await page.locator('#shield').click();
 await dad.waitForFunction(()=>Object.values(window.__turtles.engine.shields).every(t=>t>0));
 for(const page of Object.values(pages))await page.waitForFunction(()=>document.getElementById('shield').dataset.active==='true');
 await dad.screenshot({path:'test-results/turtles-shell-shields.png'});
 assert.equal(await dad.evaluate(()=>window.__turtles.engine.cache.has('shell:2')&&window.__turtles.engine.cache.has('shell:6')&&window.__turtles.engine.cache.has('shell:8')),true);
 console.log('PASS all three real controllers activate original shell sprites');
 // Isolate each player and strike them through the actual boss attack pipeline.
 for(const [role,page]of Object.entries(pages)){
  await dad.evaluate(role=>{const e=window.__turtles.engine;e.shields={dad:0,jj:0,michelle:0};e.shieldCooldowns[role]=0;e.bosses.missiles=[];e.bosses.blasts=[];e.bosses.hurt={};const p=role==='michelle'?e.michelle:e.world[role];if(role==='michelle'){p.invulnerable=0;p.hp=64;}else{e.ram[p.slot+0x6e]=e.ram[p.slot+0x6f]=0;}window.healthBefore=role==='michelle'?p.hp:e.ram[p.slot+0x4a];},role);
  await page.locator('#shield').click();await dad.waitForFunction(role=>window.__turtles.engine.isShielded(role),role);
  await page.waitForFunction(()=>document.getElementById('shield').dataset.active==='true');
  assert.equal(await page.locator('#attack').isDisabled(),true);assert.equal(await page.locator('#jump').isDisabled(),true);
  const strike=()=>dad.evaluate(role=>{const e=window.__turtles.engine,p=role==='michelle'?e.michelle:e.world[role];e.bosses.hurt={};e.bosses.missiles.push({x:p.x,y:p.y,vx:0,vy:0,life:.25});e.bosses.blasts.push({x:p.x,y:p.y,age:0});},role);
  await strike();await dad.waitForFunction(()=>!window.__turtles.engine.bosses.missiles.length);
  assert.equal(await dad.evaluate(role=>{const e=window.__turtles.engine;return (role==='michelle'?e.michelle.hp:e.ram[e.world[role].slot+0x4a])===window.healthBefore;},role),true);
  await dad.waitForFunction(role=>!window.__turtles.engine.isShielded(role),role,{timeout:5000});
  await page.waitForFunction(()=>document.getElementById('shield').dataset.active==='false');
  assert.equal(await page.locator('#shield').isDisabled(),true);assert.match(await page.locator('#shield small').textContent(),/READY/);
  await dad.waitForTimeout(150);await strike();
  await dad.waitForFunction(role=>{const e=window.__turtles.engine;return (role==='michelle'?e.michelle.hp:e.ram[e.world[role].slot+0x4a])<window.healthBefore;},role,{timeout:3000});
  await page.locator('#shield').waitFor({state:'visible'});await page.waitForFunction(()=>!document.getElementById('shield').disabled,null,{timeout:11000});
  console.log('PASS '+role+': boss blasts/missiles blocked for 3s, damage resumes, shield recharges at 10s');
 }
 for(const role of ['jj','michelle']){
  await dad.evaluate(role=>{const e=window.__turtles.engine;e.powers[role]=45;e.animalForms[role]='dragon';},role);await pages[role].locator('#shield').waitFor({state:'hidden'});
  await dad.evaluate(role=>{window.__turtles.engine.animalForms[role]='ninja';},role);await pages[role].locator('#shield').waitFor({state:'visible'});
  await dad.evaluate(role=>{window.__turtles.engine.powers[role]=0;},role);
 }
 for(const [role,page]of Object.entries(pages))for(const viewport of [{width:390,height:844},{width:851,height:393}]){
  await page.setViewportSize(viewport);
  const layout=await page.evaluate(()=>{const ids=['shield','jump','attack','arrows'],boxes=ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,left:r.left,top:r.top,right:r.right,bottom:r.bottom};});return {width:innerWidth,height:innerHeight,scroll:document.documentElement.scrollWidth,boxes};});
  assert.ok(layout.scroll<=layout.width,role+' horizontal overflow');
  for(const box of layout.boxes)assert.ok(box.left>=0&&box.top>=0&&box.right<=layout.width&&box.bottom<=layout.height,role+' '+box.id+' '+JSON.stringify(layout));
  const pad=layout.boxes.at(-1);for(const box of layout.boxes.slice(0,3))assert.ok(box.left>=pad.right||box.top>=pad.bottom||box.right<=pad.left||box.bottom<=pad.top,role+' actions overlap arrows');
 }
 await michelle.screenshot({path:'test-results/turtles-shield-phone.png'});
 assert.deepEqual(errors,[]);console.log('PASS turtle-only controls, giant turtle, portrait/landscape layouts; no browser errors');
}catch(error){console.log(errors);throw error;}finally{await browser.close();server.close();}
