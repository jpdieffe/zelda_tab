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
 console.log('Opening original game');const url=new URL('turtles/?test=1',base).href;await dad.goto(url);await dad.waitForFunction(()=>window.__turtles);await dad.locator('button[data-role=dad]').click();
 await dad.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 console.log('Native engine ready');assert.deepEqual(await dad.evaluate(()=>[window.__turtles.engine.world.dad.type,window.__turtles.engine.world.jj.type]),[8,2]);
 assert.equal(await dad.evaluate(()=>window.__turtles.engine.ram[0x1aa0]),24);
 await dad.waitForFunction(()=>window.__turtles.connection.peer.open,null,{timeout:30000});const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 console.log('Host code',code);for(const [page,role]of [[jj,'jj'],[michelle,'michelle']]){console.log('Joining',role);await page.goto(url);await page.waitForFunction(()=>window.__turtles);await page.locator(`button[data-role=${role}]`).click();await page.locator('#code').fill(code);await page.locator('#join-form button').click();await page.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});}
 await dad.waitForFunction(()=>window.__turtles.engine.connected.jj&&window.__turtles.engine.connected.michelle);
 await dad.waitForTimeout(700);await shot(jj,'native-start');await shot(michelle,'phone');
 console.log('PASS original SNES ROM, correct native turtles, both guest video streams');
 const before=await dad.evaluate(()=>window.__turtles.engine.michelle.x);const box=await michelle.locator('[data-direction=right]').boundingBox();await michelle.mouse.move(box.x+box.width/2,box.y+box.height/2);await michelle.mouse.down();await dad.waitForFunction(x=>window.__turtles.engine.michelle.x>x+15,before);await michelle.mouse.up();
 assert.equal(await michelle.locator('#heal').isVisible(),false);assert.equal(await michelle.locator('#transform').isVisible(),false);
 // Move with real native inputs until the first Foot Soldiers arrive.
 await dad.evaluate(()=>{const e=window.__turtles.engine;window.keepSafe=setInterval(()=>{e.ram[0x44a]=48;e.ram[0x4ba]=80;},100);});
 await dad.keyboard.press('Tab');await dad.locator('#screen').click();await dad.keyboard.down('ArrowRight');
 await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.some(e=>e.type>=0x130&&e.hp>0&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit),null,{timeout:15000});await dad.keyboard.up('ArrowRight');
 await dad.evaluate(()=>{const e=window.__turtles.engine,target=e.world.enemies.find(e=>e.type>=0x130&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit);window.combatState=e.gm.getState();window.combatTarget={slot:target.slot,hp:target.hp};e.michelle.x=target.x-30;e.michelle.y=target.y;e.michelle.cooldown=0;window.hitTarget={slot:target.slot,hp:target.hp};});
 const attackBox=await michelle.locator('#attack').boundingBox();await michelle.mouse.move(attackBox.x+attackBox.width/2,attackBox.y+attackBox.height/2);await michelle.mouse.down();await dad.waitForFunction(()=>{const e=window.__turtles.engine,t=window.hitTarget;return e.ram[t.slot+0x4a]<t.hp;},null,{timeout:8000});await michelle.mouse.up();
 console.log('PASS Michelle native staff damage and movement; old powers hidden');
 await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.some(e=>e.type>=0x130&&e.hp>0&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit),null,{timeout:10000});
 await dad.evaluate(()=>{const e=window.__turtles.engine,t=e.world.enemies.find(e=>e.type>=0x130&&Math.abs(e.z)<10&&!e.cooldown&&!e.hit),put=(a,n)=>{e.ram[a]=n&255;e.ram[a+1]=(n>>8)&255;};put(0x478,Math.max(16,t.x-30));put(0x47c,t.y);e.cooldowns.jj=0;window.jjTarget={slot:t.slot,hp:t.hp};});
 const jjAttack=await jj.locator('#attack').boundingBox();await jj.mouse.move(jjAttack.x+jjAttack.width/2,jjAttack.y+jjAttack.height/2);await jj.mouse.down();await dad.waitForFunction(()=>{const e=window.__turtles.engine,t=window.jjTarget;return e.ram[t.slot+0x4a]<t.hp;},null,{timeout:10000});await jj.mouse.up();
 assert.equal(await dad.evaluate(()=>window.__turtles.engine.ram[0x1ae0]),9);
 console.log('PASS JJ assisted original sword damage and replenished native lives');


 // Dad starts a synchronized round. A retry still earns the transformation.
 await dad.locator('#questions').tap();await jj.locator('#quiz-next').waitFor({state:'visible'});
 const frozen=await dad.evaluate(()=>window.__turtles.engine.gm.functions.getFrameNum());await dad.waitForTimeout(150);assert.equal(await dad.evaluate(()=>window.__turtles.engine.gm.functions.getFrameNum()),frozen);
 await jj.locator('#quiz-next').tap();await jj.waitForFunction(()=>window.__turtles.state.question?.phase==='question');
 const wrong=await dad.evaluate(()=>{const q=window.__turtles.engine.questions.round.questions[0];return q.choices.findIndex(c=>c!==q.answer);});
 await jj.locator('.quiz-choice').nth(wrong).tap();await jj.waitForFunction(()=>window.__turtles.state.question?.phase==='retry');await jj.locator('#quiz-next').tap();
 await jj.waitForFunction(()=>window.__turtles.state.question?.phase==='question');
 const correct=await dad.evaluate(()=>{const q=window.__turtles.engine.questions.round.questions[0];return q.choices.indexOf(q.answer);});await jj.locator('.quiz-choice').nth(correct).tap();
 await jj.waitForFunction(()=>window.__turtles.state.question?.phase==='feedback');await jj.locator('#quiz-feedback').filter({hasText:'earned'}).waitFor();await shot(jj,'question-reward');await jj.locator('#quiz-next').tap();
 await michelle.waitForFunction(()=>window.__turtles.state.question?.role==='michelle'&&window.__turtles.state.question?.phase==='question');
 const math=await dad.evaluate(()=>{const q=window.__turtles.engine.questions.round.questions[1];return q.choices.indexOf(q.answer);});await michelle.locator('.quiz-choice').nth(math).tap();await michelle.waitForFunction(()=>window.__turtles.state.question?.phase==='feedback');await michelle.locator('#quiz-next').tap();
 await dad.waitForFunction(()=>window.__turtles.engine.powers.jj>43&&window.__turtles.engine.powers.michelle>43&&!window.__turtles.engine.paused);
 await jj.locator('#power-attack').waitFor({state:'visible'});await michelle.locator('#power-attack').waitFor({state:'visible'});
 for(const [page,role]of [[jj,'jj'],[michelle,'michelle']]){
  const label=await dad.evaluate(async role=>{const {ANIMALS}=await import(new URL('animals.js',window.__turtles.engine.constructor.moduleURL||document.querySelector('script[type=module]').src));return ANIMALS[window.__turtles.engine.animalForms[role]].special;},role);
  assert.ok((await page.locator('#power-attack').textContent()).includes(label));
 }
 const assigned=await dad.evaluate(()=>({...window.__turtles.engine.animalForms}));
 for(const page of [dad,jj,michelle])assert.equal(await page.locator('#choose-animal').count(),0);
 for(const page of [jj,michelle])await page.evaluate(()=>window.__turtles.connection.send({type:'action',action:'animal'}));
 await dad.waitForTimeout(250);assert.deepEqual(await dad.evaluate(()=>window.__turtles.engine.animalForms),assigned);
 console.log('PASS no manual animal controls; stale guest switch commands cannot change random rewards');
 const pad=await jj.locator('#arrows').boundingBox(),buttons=await jj.locator('.actions').boundingBox();assert.ok(Math.abs(pad.x+pad.width/2-590)<2,'JJ arrows centered');assert.ok(buttons.x-pad.x-pad.width<=16,'actions next to arrows');
 await dad.evaluate(()=>{const e=window.__turtles.engine;const put=(a,v)=>{e.ram[a]=v&255;e.ram[a+1]=(v>>8)&255;};put(0x478,78);put(0x47c,190);put(0x480,0);e.michelle.x=180;e.michelle.y=190;});
 await jj.waitForTimeout(200);await shot(jj,'rampage');console.log('PASS synchronized questions, retries, 45-second transformations and centered controls');
 // Fire each power through a real guest connection at an original enemy.
 await dad.evaluate(()=>{window.__turtles.engine.animalForms={jj:'trex',michelle:'unicorn'};});
 await jj.locator('#power-attack').filter({hasText:'FIRE BREATH'}).waitFor();await michelle.locator('#power-attack').filter({hasText:'LASER'}).waitFor();
 for(const [page,role]of [[jj,'jj'],[michelle,'michelle']]){
  await dad.evaluate(async()=>{const e=window.__turtles.engine;await e.restore({state:new Uint8Array(window.combatState),family:{dadLivesGranted:true}});e.pause(true);e.ram[0x478]=16;e.ram[0x479]=0;e.ram[0x47c]=208;e.ram[0x47d]=0;e.ram[0x480]=e.ram[0x481]=0;e.michelle.x=16;e.michelle.y=208;e.previousWorld=null;e.step(0);});
  await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.some(e=>e.slot===window.combatTarget.slot&&e.hp===window.combatTarget.hp&&!e.cooldown&&!e.hit),null,{timeout:5000});
  await dad.evaluate(role=>{const e=window.__turtles.engine;for(const t of e.world.enemies){e.ram[t.slot+8]=180;e.ram[t.slot+9]=0;e.ram[t.slot+12]=170;e.ram[t.slot+13]=0;e.ram[t.slot+16]=e.ram[t.slot+17]=0;}e.step(0);window.powerTargets=e.world.enemies.map(t=>({slot:t.slot,hp:t.hp}));e.powerCooldowns[role]=0;e.powers={jj:45,michelle:45};e.pause(false);},role);
  console.log('Testing power',role);await page.locator('#power-attack').tap();await dad.waitForFunction(()=>{const e=window.__turtles.engine;return window.powerTargets.some(t=>(e.ram[t.slot+0x4a]|e.ram[t.slot+0x4b]<<8)<t.hp);},null,{timeout:5000});
 }
 console.log('PASS screen swarms cause original enemy damage');
 for(const role of ['jj','michelle']){
  await dad.evaluate(async role=>{const e=window.__turtles.engine;await e.restore({state:new Uint8Array(window.combatState),family:{dadLivesGranted:true}});e.pause(true);e.previousWorld=null;const r=e.ram,word=a=>r[a]|r[a+1]<<8,put=(a,v)=>{r[a]=v&255;r[a+1]=(v>>8)&255;};let slot=0x8d0;while(slot<0xcc0&&(!word(slot+0x14)||!word(slot+0x4a)))slot+=0x70;window.stompTarget=slot;const x=word(slot+8),y=word(slot+12);put(slot+16,0);put(0x478,role==='jj'?x:16);put(0x47c,role==='jj'?y:208);put(0x480,0);e.michelle.x=role==='michelle'?x:16;e.michelle.y=role==='michelle'?y:208;e.michelle.z=0;e.michelle.jump=0;e.powers={jj:45,michelle:45};e.pause(false);e.step(.001);},role);
  await dad.waitForFunction(()=>{const r=window.__turtles.engine.ram,s=window.stompTarget;return (r[s+0x4a]|r[s+0x4b]<<8)===0;},null,{timeout:5000});
 }
 console.log('PASS both giants stomp original enemies to defeat');
 await jj.setViewportSize({width:390,height:844});await jj.waitForTimeout(100);await shot(jj,'compact-powered');
 for(const selector of ['#arrows','.actions']){const box=await jj.locator(selector).boundingBox();assert.ok(box.x>=0&&box.x+box.width<=390,'powered controls fit portrait');}
 await jj.setViewportSize({width:1180,height:760});

 // Expiry restores the natural form and removes the extra buttons everywhere.
 await dad.evaluate(()=>{window.__turtles.engine.powers={jj:.15,michelle:.15};});await jj.locator('#power-attack').waitFor({state:'hidden'});await michelle.locator('#power-attack').waitFor({state:'hidden'});
 assert.equal(await dad.evaluate(()=>window.__turtles.engine.powers.jj),0);
 await shot(jj,'native-combat');await dad.locator('#pause').tap();await jj.waitForFunction(()=>window.__turtles.state.paused);const frame=await dad.evaluate(()=>window.__turtles.engine.gm.functions.getFrameNum());await dad.waitForTimeout(250);assert.equal(await dad.evaluate(()=>window.__turtles.engine.gm.functions.getFrameNum()),frame);await dad.locator('#pause').tap();
 await dad.locator('#save').tap();await dad.waitForFunction(()=>window.__turtles.engine.notice.includes('saved'));
 for(const p of [dad,jj,michelle])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),'controls fit landscape');
 await michelle.setViewportSize({width:390,height:844});await shot(michelle,'portrait');assert.ok(await michelle.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));

 assert.equal(await jj.locator('#reset-game').isVisible(),false);assert.equal(await michelle.locator('#reset-game').isVisible(),false);
 const roomBefore=await dad.locator('#room').textContent();
 await dad.evaluate(()=>{window.__turtles.engine.powers.jj=20;});
 dad.once('dialog',dialog=>dialog.dismiss());await dad.locator('#reset-game').tap();assert.ok(await dad.evaluate(()=>window.__turtles.engine.powers.jj>0),'cancel preserves the adventure');
 dad.once('dialog',dialog=>dialog.accept());await dad.locator('#reset-game').tap();
 await dad.waitForFunction(()=>document.getElementById('status').textContent==='New game started and saved.');
 assert.deepEqual(await dad.evaluate(()=>{const e=window.__turtles.engine;return [e.world.level,e.powers.jj,e.powers.michelle,e.michelle.hp];}),[0,0,0,64]);
 assert.equal(await dad.evaluate(()=>window.__turtles.engine.ram[0x1aa0]),24);
 assert.equal(await dad.locator('#room').textContent(),roomBefore);assert.ok(await dad.evaluate(()=>window.__turtles.connection.has('jj')&&window.__turtles.connection.has('michelle')));
 const savedLevel=await dad.evaluate(async()=>{const {getSave}=await import('./native-storage.js?v=original-1');return (await getSave()).level;});assert.equal(savedLevel,0);
 console.log('PASS Dad-only reset, cancel, fresh save and retained player connections');
 await dad.reload();await dad.waitForFunction(()=>window.__turtles);await dad.locator('button[data-role=dad]').click();await dad.waitForFunction(()=>window.__turtles.engine?.ready,null,{timeout:100000});assert.match(await dad.locator('#status').textContent(),/restored|Waiting|connected/);
 console.log('PASS pause, responsive controls, native save and reload');
 const beforeUpdate=dad.url();await dad.evaluate(()=>{const e=window.__turtles.engine;window.originalSave=e.save;e.save=()=>{throw Error('Save unavailable for test.');};});
 await dad.locator('#update-game').tap();await dad.waitForFunction(()=>document.getElementById('update-status').textContent.includes('Update cancelled'));
 assert.equal(dad.url(),beforeUpdate);assert.equal(await dad.evaluate(()=>window.__turtles.engine.paused),false);
 // Simulate a save made by the older, limited-lives release.
 await dad.evaluate(()=>{const e=window.__turtles.engine;e.save=window.originalSave;e.pause(true);e.ram[0x1aa0]=4;e.ram[0x1aa1]=0;});
 await dad.locator('#update-game').tap();await dad.waitForURL(url=>url.pathname.includes('/releases/')&&url.searchParams.has('update'));await dad.waitForFunction(()=>window.__turtles);
 const savedLives=await dad.evaluate(async()=>{const {getSave}=await import(new URL('native-storage.js?v=original-1',document.baseURI));const {stateBlock,word}=await import(new URL('native-memory.js?v=rampage-1',document.baseURI));return word(stateBlock((await getSave()).state,'RAM',131072),0x1aa0);});assert.equal(savedLives,4);
 await dad.locator('button[data-role=dad]').click();await dad.waitForFunction(()=>window.__turtles.engine?.ready,null,{timeout:100000});assert.equal(await dad.evaluate(()=>window.__turtles.engine.ram[0x1aa0]),24);
 console.log('PASS Update game saves before refresh, restores progress and cancels on save failure');assert.deepEqual(errors,[]);
}catch(error){for(const page of browser.contexts().flatMap(c=>c.pages())){const state=await page.evaluate(()=>{const e=window.__turtles?.engine;return e?{active:e.world?.active,powers:e.powers,jj:e.world?.jj,michelle:e.michelle,enemies:e.world?.enemies,effects:e.effects,targets:window.powerTargets}:null;}).catch(()=>null);if(state)console.log('Failure state',JSON.stringify(state));}console.error(error);throw error;}finally{await browser.close();server?.close();}
