import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4215),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const page=await browser.newPage({viewport:{width:851,height:393},hasTouch:true}),guest=await browser.newPage(),errors=[];
 for(const p of [page,guest])p.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4215/turtles/?test=1');await page.waitForFunction(()=>window.__turtles);await page.locator('[data-role=dad]').click();await page.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:90000});
 await page.waitForFunction(()=>window.__turtles.connection.peer.open);const code=(await page.locator('#room').textContent()).replace('CODE ','');
 await guest.goto('http://127.0.0.1:4215/turtles/?test=1');await guest.waitForFunction(()=>window.__turtles);await guest.locator('[data-role=jj]').click();await guest.locator('#code').fill(code);await guest.locator('#join-form button').click();await guest.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});assert.equal(await guest.locator('#level-select').isVisible(),false);
 await page.evaluate(()=>__turtles.engine.pause(false));await page.locator('#level-select').click();await page.locator('#level-dialog button[value=cancel]').click();await page.waitForFunction(()=>!__turtles.engine.paused);
 for(const level of (process.env.TURTLES_LEVELS?process.env.TURTLES_LEVELS.split(',').map(Number):[0,1,3,4,5,6,7,8,9,2])){
  await page.locator('#level-select').click();await page.locator('#level-choice').selectOption(String(level));await page.locator('#level-go').click();
  await page.waitForFunction(level=>!document.getElementById('level-dialog').open&&__turtles.engine.world.level===level&&__turtles.engine.world.active,level,{timeout:25000});
  assert.ok(await page.evaluate(()=>__turtles.connection.has('jj')));assert.equal(await page.locator('#room').textContent(),'CODE '+code);console.log('PASS Dad level selector loads and saves stage',level+1,'without dropping JJ');
 }
 await page.screenshot({path:'test-results/boss-level-selector-phone.png'});
 await page.evaluate(async()=>{const e=__turtles.engine,{stateBlock,put}=await import(new URL('./native-memory.js',document.baseURI)),state=new Uint8Array(await (await fetch('./assets/family-start.bin')).arrayBuffer()),r=stateBlock(state,'RAM',131072);put(r,0x82,2);put(r,0x8a,2);for(const a of [0x84,0x86,0x72,0x74,0x76,0x78,0x1870])put(r,a,0);put(r,0x70,5);e.connect('michelle',true);await e.restore({state});});
 await page.waitForFunction(()=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&e.state===4),null,{timeout:25000});
 assert.equal(await page.evaluate(()=>__turtles.engine.world.enemies.find(e=>e.type===0x14a).hp),800);
 for(const role of ['jj','michelle']){
  await page.waitForFunction(()=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&[4,7].includes(e.state)&&!e.cooldown&&!e.hit),null,{timeout:15000});
  const before=await page.evaluate(role=>{const e=__turtles.engine;e.animalForms[role]='dragon';e.powers[role]=45;e.powerCooldowns[role]=0;const hp=e.world.enemies.find(e=>e.type===0x14a).hp;e.action(role,'power');return hp;},role);
  await page.waitForFunction(hp=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&e.hp<hp),before,{timeout:5000});
  const after=await page.evaluate(()=>__turtles.engine.world.enemies.find(e=>e.type===0x14a).hp);assert.ok(after>=before-16);console.log('PASS reduced-health native boss survives',role,'animal attack',before,'->',after);
 }
 await page.evaluate(()=>{const e=__turtles.engine;e.powers={jj:0,michelle:0};e.effects=[];const b=e.bosses.records.get(0x8d0);e.ram[0x91a]=(b.max/2)&255;e.ram[0x91b]=(b.max/2)>>8;});
 await page.waitForFunction(()=>__turtles.engine.bosses.rush.units.length===150);
 const wave=await page.evaluate(()=>{const b=__turtles.engine.bosses;return {remaining:b.rushLeft,sides:[...new Set(b.rush.units.map(u=>u.side))],last:b.rush.units.at(-1).delay};});assert.ok(wave.remaining>59);assert.deepEqual(wave.sides,[1,-1]);assert.ok(wave.last>59);
 await page.waitForTimeout(2000);assert.ok(await page.evaluate(()=>__turtles.engine.bosses.rush.targets.some(u=>u.side<0)));console.log('PASS half-health native boss starts 60-second reinforcements from both sides');
 await page.evaluate(async()=>{const e=__turtles.engine,{storeSave,getSave}=await import(new URL('./native-storage.js',document.baseURI));await storeSave(e.save());window.bossSave=await getSave();window.bossHP=e.bosses.records.get(0x8d0).hp;});
 await page.evaluate(async()=>{await __turtles.engine.restore(window.bossSave);});
 assert.equal(await page.evaluate(()=>__turtles.engine.bosses.records.get(0x8d0).max),800);assert.ok(await page.evaluate(()=>__turtles.engine.bosses.records.get(0x8d0).hp<=window.bossHP));assert.ok(await page.evaluate(()=>__turtles.engine.bosses.rush.units.length===150));console.log('PASS boss HP and half-health wave survive native save/load without multiplying again');
 // Recreate an older 4800-HP save and restore it through the real emulator.
 await page.evaluate(async()=>{
  const e=__turtles.engine,{stateBlock,put,word}=await import(new URL('./native-memory.js',document.baseURI)),saved=structuredClone(window.bossSave),r=stateBlock(saved.state,'RAM',131072);
  delete saved.family.bosses.healthVersion;
  for(const b of saved.family.bosses.records){b.max*=6;b.hp*=6;put(r,b.slot+0x4a,word(r,b.slot+0x4a)*6);}
  await e.restore(saved);
 });
 assert.equal(await page.evaluate(()=>__turtles.engine.bosses.records.get(0x8d0).max),800);
 assert.ok(await page.evaluate(()=>__turtles.engine.bosses.records.get(0x8d0).hp<=window.bossHP));
 assert.ok(await page.evaluate(()=>__turtles.engine.bosses.records.get(0x8d0).hp>window.bossHP-32));
 assert.equal(await page.evaluate(()=>__turtles.engine.save().family.bosses.healthVersion),2);
 console.log('PASS old 4800-HP save migrates to 800 HP while retaining damage and reinforcements');
 await page.evaluate(()=>{__turtles.engine.bosses.records.get(0x8d0).clock=29.95;});
 await page.waitForFunction(()=>__turtles.engine.bosses.records.get(0x8d0).special?.age>2.1);
 await page.screenshot({path:'test-results/boss-giant-screen.png'});
 await page.waitForFunction(()=>__turtles.engine.bosses.missiles.length>=12);
 await page.screenshot({path:'test-results/boss-missile-explosion.png'});
 await page.evaluate(()=>{const e=__turtles.engine,m=e.bosses.missiles.find(m=>m.y>110&&m.y<205);Object.assign(e.michelle,{x:m.x,y:m.y,hp:64,invulnerable:0,jump:0,z:0});window.missileHP=64;});
 await page.waitForFunction(()=>__turtles.engine.michelle.hp<window.missileHP,null,{timeout:2000});console.log('PASS giant boss, explosion, missile volley, and live player damage');
 await page.evaluate(()=>{const e=__turtles.engine;e.bosses.rush.clear();e.bosses.missiles=[];e.bosses.blasts=[];e.bosses.records.get(0x8d0).special=null;e.ram[0x91a]=16;e.ram[0x91b]=0;e.powers.jj=45;e.animalForms.jj='dragon';});
 await page.waitForFunction(()=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&[4,7].includes(e.state)&&!e.cooldown&&!e.hit),null,{timeout:15000});
 await page.evaluate(()=>{const e=__turtles.engine;e.powerCooldowns.jj=0;e.action('jj','power');});
 await page.waitForFunction(()=>__turtles.engine.ram[0x91a]===0&&__turtles.engine.ram[0x91b]===0,null,{timeout:6000});console.log('PASS stronger boss still dies through the original native damage routine');
 assert.deepEqual(errors,[]);
}catch(error){for(const p of browser.contexts().flatMap(c=>c.pages()))console.log('Failure',await p.evaluate(()=>{const e=window.__turtles?.engine;return {status:document.getElementById('status')?.textContent,message:document.getElementById('level-message')?.textContent,level:document.getElementById('level-choice')?.value,world:e?.world,paused:e?.paused,resetting:e?.resetting};}).catch(()=>null));throw error;}finally{await browser.close();server.close();}
